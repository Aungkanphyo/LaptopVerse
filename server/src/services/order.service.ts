import mongoose from "mongoose";
import Order, {
    IOrder,
    IPopulatedOrder,
    OrderStatus,
    PAYMENT_STATUSES,
    PaymentStatus,
    SettlementMethod,
} from "../models/order.model";
import Product from "../models/product.model";
import { AppError } from "../utils/error.utils";
import { withTransaction } from "../utils/transaction.util";
import User from "../models/user.model";
import sendEmail from "../utils/sendEmail";
import { getPaymentApprovedTemplate, getPaymentRejectedTemplate } from "../utils/emailTemplates";
import { getIO, type StockUpdatePayload } from "../config/socket.config";
import { logger } from "../utils/logger";
import Counter from "../models/counter.model";
import {
    buildSettlementStatusMatch,
    getEffectiveSettlementStatus,
    IS_CASH_RECEIVED_EXPR,
    IS_CONFIRMED_ORDER_EXPR,
    IS_PENDING_SETTLEMENT_EXPR,
    isCodPaymentId,
} from "../utils/settlement.utils";

// Helper function
const generateOrderCode = async (session?: mongoose.ClientSession): Promise<string> => {
    const fetchNextSequence = () =>
        Counter.findOneAndUpdate(
            { _id: "order" },
            { $inc: { sequence: 1 } },
            {
                returnDocument: "after",
                upsert: true,
                session,
            }
        );

    let counter;
    try {
        counter = await fetchNextSequence();
    } catch (error: any) {
        // Retry once if simultaneous cold-start upserts collide on _id: "order"
        if (error?.code === 11000) {
            counter = await fetchNextSequence();
        } else {
            throw error;
        }
    }

    if (!counter) {
        throw new AppError("Failed to generate order sequence", 500);
    }

    const dateStr = new Date()
        .toISOString()
        .slice(2, 10)
        .replace(/-/g, "");
    const sequenceStr = String(counter.sequence).padStart(4, "0");

    return `LV-${dateStr}-${sequenceStr}`;
};

// Service Layer Interfaces (DTOs)
export interface ICreateOrderInput {
    shippingInfo: any;
    orderItems: Array<{
        name: string;
        quantity: number;
        price: number;
        image: string;
        product: string;
    }>;
    paymentInfo: {
        id?: string;
        status?: string;
        slipUrl?: string;
        slipPublicId?: string;
    };
    itemsPrice: number;
    totalPrice: number;
}

export interface IAdminOrderQueryParams {
    page?: number;
    limit?: number;
    status?: string;
    keyword?: string;
    paymentStatus?: string;
    paymentMethod?: string;
    settlementStatus?: string;
    startDate?: string;
    endDate?: string;
}

export type CodSettlementInputType = Extract<SettlementMethod, 'cod_upfront' | 'cod_deferred'>;

export interface IUpdateOrderStatusInput {
    status: OrderStatus;
    courierName?: string;
    trackingNumber?: string;
    cancellationReason?: string;
    codSettlementType?: CodSettlementInputType;
    settlementReference?: string;
    settlementNote?: string;
}

export interface ISettleCodInput {
    reference?: string;
    note?: string;
    receivedAt?: string;
}

export interface IBulkSettleCodInput extends ISettleCodInput {
    orderIds: string[];
}

export type EmailNotificationStatus = 'sent' | 'no_email' | 'failed';

export interface IVerifyPaymentResult {
    order: IPopulatedOrder;
    emailStatus: EmailNotificationStatus;
}

const ALLOWED_STATUSES: OrderStatus[] = ['Processing', 'Shipped', 'Delivered', 'Cancelled'];

const ALLOWED_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
    Processing: ['Shipped', 'Cancelled'],
    Shipped: ['Delivered', 'Cancelled'],
    Delivered: [],
    Cancelled: [],
};

interface ISanitizedShippingInfo {
    address: string;
    city: string;
    phoneNo: string;
    postalCode: string;
    country: string;
}

interface IAggregatedOrderItem {
    productId: string;
    quantity: number;
    fallbackImage?: string;
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const normalizeOptionalString = (value: unknown, fieldName: string): string | undefined => {
    if (value === undefined || value === null) return undefined;
    if (typeof value !== 'string') {
        throw new AppError(`Invalid ${fieldName}: must be a string`, 400);
    }
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
};

const sanitizeShippingInfo = (shippingInfo: unknown): ISanitizedShippingInfo => {
    if (!isPlainObject(shippingInfo)) {
        throw new AppError('Shipping information is required', 400);
    }

    const requiredFields: Array<keyof ISanitizedShippingInfo> = [
        'address',
        'city',
        'phoneNo',
        'postalCode',
        'country',
    ];

    const sanitized = {} as ISanitizedShippingInfo;
    for (const field of requiredFields) {
        const value = normalizeOptionalString(shippingInfo[field], `shippingInfo.${field}`);
        if (!value) {
            throw new AppError(`Shipping ${field} is required`, 400);
        }
        sanitized[field] = value;
    }

    return sanitized;
};

const aggregateOrderItems = (orderItems: unknown): IAggregatedOrderItem[] => {
    if (!Array.isArray(orderItems) || orderItems.length === 0) {
        throw new AppError('Order must contain at least one item', 400);
    }

    const itemMap = new Map<string, IAggregatedOrderItem>();

    for (const rawItem of orderItems) {
        if (!isPlainObject(rawItem)) {
            throw new AppError('Invalid order item format', 400);
        }

        const productId = typeof rawItem.product === 'string' ? rawItem.product.trim() : '';
        if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
            throw new AppError(`Invalid product ID: ${String(rawItem.product ?? '')}`, 400);
        }

        const quantity = rawItem.quantity;
        if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1) {
            throw new AppError('Order item quantity must be a positive integer', 400);
        }

        const fallbackImage = typeof rawItem.image === 'string' ? rawItem.image.trim() : undefined;
        const existing = itemMap.get(productId);
        if (existing) {
            existing.quantity += quantity;
            if (!existing.fallbackImage && fallbackImage) {
                existing.fallbackImage = fallbackImage;
            }
        } else {
            itemMap.set(productId, {
                productId,
                quantity,
                fallbackImage,
            });
        }
    }

    return Array.from(itemMap.values());
};

const isValidHttpUrl = (value: string): boolean => {
    try {
        const parsed = new URL(value);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
        return false;
    }
};

const MAX_PAYMENT_ID_LENGTH = 120;
const MAX_REJECTION_REASON_LENGTH = 500;
const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/;

const sanitizePaymentInfo = (paymentInfo: unknown) => {
    if (paymentInfo !== undefined && paymentInfo !== null && !isPlainObject(paymentInfo)) {
        throw new AppError('Invalid payment information format', 400);
    }

    const info = isPlainObject(paymentInfo) ? paymentInfo : {};
    const id = normalizeOptionalString(info.id, 'paymentInfo.id');
    const slipUrl = normalizeOptionalString(info.slipUrl, 'paymentInfo.slipUrl');
    const slipPublicId = normalizeOptionalString(info.slipPublicId, 'paymentInfo.slipPublicId');

    if (id && (id.length > MAX_PAYMENT_ID_LENGTH || CONTROL_CHAR_REGEX.test(id))) {
        throw new AppError(
            `Invalid paymentInfo.id: must be at most ${MAX_PAYMENT_ID_LENGTH} characters without control characters`,
            400
        );
    }

    if (slipUrl && !isValidHttpUrl(slipUrl)) {
        throw new AppError('Invalid paymentInfo.slipUrl: must be a valid HTTP(S) URL', 400);
    }

    // Never trust client-supplied payment completion status; payment is verified server-side.
    return {
        ...(id ? { id } : {}),
        status: 'pending' as PaymentStatus,
        ...(slipUrl ? { slipUrl } : {}),
        ...(slipPublicId ? { slipPublicId } : {}),
    };
};

let stockEmitSequence = 0;
const lastEmittedStockSeq = new Map<string, number>();

const emitStockUpdates = (products: StockUpdatePayload['products']): void => {
    if (products.length === 0) return;

    try {
        logger.debug(
            { payload: products },
            '📢 [Socket.io Server] Emitting stock:updated event'
        );
        getIO().emit('stock:updated', { products });
    } catch (socketErr) {
        logger.error(socketErr, '❌ [Socket.io Server] Emission failed');
    }
};

const emitLatestStockUpdates = async (productIds: string[]): Promise<void> => {
    const uniqueIds = [...new Set(productIds)];
    if (uniqueIds.length === 0) return;

    const currentSeq = ++stockEmitSequence;

    try {
        const freshProducts = await Product.find({ _id: { $in: uniqueIds } })
            .select('_id stock')
            .lean();

        const productsToEmit: StockUpdatePayload['products'] = [];

        for (const p of freshProducts) {
            const id = p._id.toString();
            const lastSeq = lastEmittedStockSeq.get(id) ?? 0;

            if (currentSeq < lastSeq) continue;

            lastEmittedStockSeq.set(id, currentSeq);
            productsToEmit.push({
                productId: id,
                newStock: p.stock,
            });
        }

        emitStockUpdates(productsToEmit);
    } catch (err) {
        logger.error(err, '❌ [Socket.io Server] Failed to fetch latest stock for emission');
    }
};

const restoreOrderStockInSession = async (
    orderId: string,
    orderItems: IOrder['orderItems'],
    session: mongoose.ClientSession
): Promise<string[]> => {
    const restoreMap = new Map<string, number>();
    for (const item of orderItems) {
        const productId = item.product.toString();
        restoreMap.set(productId, (restoreMap.get(productId) ?? 0) + item.quantity);
    }

    const bulkRestores = Array.from(restoreMap.entries()).map(([productId, quantity]) => ({
        updateOne: {
            filter: { _id: productId },
            update: { $inc: { stock: quantity } },
        },
    }));

    if (bulkRestores.length === 0) {
        return [];
    }

    const bulkRestoreRes = await Product.bulkWrite(bulkRestores, { session });
    if (bulkRestoreRes.matchedCount !== bulkRestores.length) {
        logger.warn(
            {
                orderId,
                expectedCount: bulkRestores.length,
                matchedCount: bulkRestoreRes.matchedCount,
            },
            'Some products were missing during stock restoration'
        );
    }

    return Array.from(restoreMap.keys());
};

/**
 * @desc Pre-flight order validation and stock check before uploading payment slip assets
 */
export const validateOrderBeforeUploadService = async (
    orderData: ICreateOrderInput,
    userId?: string
): Promise<void> => {
    if (!isPlainObject(orderData)) {
        throw new AppError('Invalid order payload', 400);
    }

    if (userId !== undefined && userId !== '' && !mongoose.Types.ObjectId.isValid(userId)) {
        throw new AppError('Invalid user ID format', 400);
    }

    sanitizeShippingInfo(orderData.shippingInfo);
    const aggregatedItems = aggregateOrderItems(orderData.orderItems);
    sanitizePaymentInfo(orderData.paymentInfo);
    const productIds = aggregatedItems.map((item) => item.productId);

    const dbProducts = await Product.find({ _id: { $in: productIds } })
        .select('_id name stock images')
        .lean();
    const productMap = new Map(dbProducts.map((p) => [p._id.toString(), p]));

    for (const item of aggregatedItems) {
        const product = productMap.get(item.productId);
        if (!product) {
            throw new AppError(`Product not found with ID: ${item.productId}`, 404);
        }
        if (product.stock < item.quantity) {
            throw new AppError(`Insufficient stock for product: ${product.name}`, 400);
        }
        const itemImage = product.images?.[0]?.url || item.fallbackImage;
        if (!itemImage) {
            throw new AppError(`Product image is missing for product: ${product.name}`, 400);
        }
    }
};

export const createOrderService = async (orderData: ICreateOrderInput, userId?: string): Promise<IOrder> => {
    if (!isPlainObject(orderData)) {
        throw new AppError('Invalid order payload', 400);
    }

    if (userId !== undefined && userId !== '' && !mongoose.Types.ObjectId.isValid(userId)) {
        throw new AppError('Invalid user ID format', 400);
    }

    const sanitizedShippingInfo = sanitizeShippingInfo(orderData.shippingInfo);
    const aggregatedItems = aggregateOrderItems(orderData.orderItems);
    const sanitizedPaymentInfo = sanitizePaymentInfo(orderData.paymentInfo);
    const productIds = aggregatedItems.map((item) => item.productId);

    // Generate sequence outside the transaction to avoid global write-lock contention on Counter
    const orderCode = await generateOrderCode();

    const order = await withTransaction(async (session) => {
        const dbProducts = await Product.find({ _id: { $in: productIds } }).session(session);
        const productMap = new Map(dbProducts.map((p) => [p._id.toString(), p]));

        let calculatedItemsPrice = 0;
        const bulkStockOperations: any[] = [];
        const sanitizedOrderItems: Array<{
            name: string;
            quantity: number;
            price: number;
            image: string;
            product: mongoose.Types.ObjectId;
        }> = [];

        // Checking stock availability for each product and performing atomic stock deduction
        for (const item of aggregatedItems) {
            const product = productMap.get(item.productId);

            if (!product) {
                throw new AppError(`Product not found with ID: ${item.productId}`, 404);
            }

            if (product.stock < item.quantity) {
                throw new AppError(`Insufficient stock for product: ${product.name}`, 400);
            }

            const itemImage = product.images?.[0]?.url || item.fallbackImage;
            if (!itemImage) {
                throw new AppError(`Product image is missing for product: ${product.name}`, 400);
            }

            // Prevent price/metadata tampering by using authoritative DB product data
            calculatedItemsPrice += product.price * item.quantity;
            sanitizedOrderItems.push({
                name: product.name,
                quantity: item.quantity,
                price: product.price,
                image: itemImage,
                product: product._id,
            });

            // Use conditional atomic update to prevent stock discrepancies under high concurrency
            bulkStockOperations.push({
                updateOne: {
                    filter: { _id: item.productId, stock: { $gte: item.quantity } },
                    update: { $inc: { stock: -item.quantity } },
                },
            });
        }

        const bulkWriteRes = await Product.bulkWrite(bulkStockOperations, { session });
        if (bulkWriteRes.modifiedCount !== aggregatedItems.length) {
            throw new AppError("Stock conflict during order creation. Please try again.", 409);
        }

        const finalTotalPrice = calculatedItemsPrice;
        const [createdOrder] = await Order.create(
            [
                {
                    orderCode,
                    shippingInfo: sanitizedShippingInfo,
                    orderItems: sanitizedOrderItems,
                    paymentInfo: sanitizedPaymentInfo,
                    settlementInfo: { status: 'pending' },
                    itemsPrice: calculatedItemsPrice,
                    totalPrice: finalTotalPrice,
                    user: userId ? new mongoose.Types.ObjectId(userId) : undefined,
                },
            ],
            { session }
        );

        return createdOrder;
    });
    await emitLatestStockUpdates(productIds);

    return order;
};

/**
 * @desc Track Order Status for Guests (Requires Order ID & Phone Number for Verification)
 */
export const trackOrderService = async (orderCode: string, phoneNo: string): Promise<IOrder> => {
    const normalizedOrderCode = orderCode.trim().toUpperCase();
    const normalizedPhoneNo = phoneNo.trim();
    if (!normalizedOrderCode || !normalizedPhoneNo) {
        throw new AppError('Order Code and Phone Number are required', 400);
    }

    const order = await Order.findOne({
        orderCode: normalizedOrderCode,
        "shippingInfo.phoneNo": normalizedPhoneNo,
    })
        .select('orderCode orderStatus paymentInfo.id paymentInfo.status totalPrice trackingInfo orderItems createdAt deliveredAt')
        .lean();

    if (!order) {
        throw new AppError('Order not found with the provided details', 404);
    }

    return order as unknown as IOrder;
};

/**
 * @desc Get Single Order with Authorization Checks
 */
export const getSingleOrderService = async (
    orderId: string,
    currentUserId?: string,
    currentUserRole?: string
): Promise<IOrder> => {
    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
        throw new AppError('Invalid order ID format', 400);
    }

    const order = await Order.findById(orderId).populate('user', 'name email').lean();

    if (!order) {
        throw new AppError('Order not found with this ID', 404);
    }

    const orderUser = order.user as any;
    const orderOwnerId = orderUser?._id ? orderUser._id.toString() : orderUser?.toString();

    // Authorization check
    const isOwner = Boolean(orderOwnerId && currentUserId && orderOwnerId === currentUserId);
    const isAdminOrManager = currentUserRole === 'admin' || currentUserRole === 'manager';

    if (!isOwner && !isAdminOrManager) {
        throw new AppError('You are not authorized to view this order details.', 403);
    }

    return order as unknown as IOrder;
};

/**
 * @desc Get Orders of Logged-in User
 */
export const getUserOrdersService = async (userId: string): Promise<IOrder[]> => {
    return await Order.find({ user: userId }).sort({ createdAt: -1 }).lean();
};

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

const parseAdminDateFilter = (
    rawValue: string,
    fieldName: 'startDate' | 'endDate',
    boundary: 'start' | 'end'
): Date => {
    const trimmed = rawValue.trim();
    const dateOnlyMatch = DATE_ONLY_REGEX.exec(trimmed);

    if (dateOnlyMatch) {
        const year = Number(dateOnlyMatch[1]);
        const month = Number(dateOnlyMatch[2]);
        const day = Number(dateOnlyMatch[3]);
        const candidate =
            boundary === 'start'
                ? new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0))
                : new Date(Date.UTC(year, month - 1, day, 23, 59, 59, 999));

        if (
            candidate.getUTCFullYear() !== year ||
            candidate.getUTCMonth() !== month - 1 ||
            candidate.getUTCDate() !== day
        ) {
            throw new AppError(`Invalid ${fieldName} date format`, 400);
        }

        return candidate;
    }

    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) {
        throw new AppError(`Invalid ${fieldName} date format`, 400);
    }

    return parsed;
};

/**
 * @desc Get Paginated & Filtered Orders for Admin Management
 */
export const getAllOrdersAdminService = async (params: IAdminOrderQueryParams) => {
    const rawPage = Number.isFinite(params.page) ? Math.floor(params.page as number) : 1;
    const rawLimit = Number.isFinite(params.limit) ? Math.floor(params.limit as number) : 10;
    const page = Math.max(1, rawPage);
    const limit = Math.min(100, Math.max(1, rawLimit));
    const skip = (page - 1) * limit;

    const status = typeof params.status === 'string' ? params.status.trim() : undefined;
    const paymentStatus = typeof params.paymentStatus === 'string' ? params.paymentStatus.trim() : undefined;
    const paymentMethod = typeof params.paymentMethod === 'string' ? params.paymentMethod.trim().toLowerCase() : undefined;
    const settlementStatus = typeof params.settlementStatus === 'string' ? params.settlementStatus.trim().toLowerCase() : undefined;
    const startDateRaw = typeof params.startDate === 'string' ? params.startDate.trim() : undefined;
    const endDateRaw = typeof params.endDate === 'string' ? params.endDate.trim() : undefined;
    const keyword = (typeof params.keyword === 'string' ? params.keyword : '').trim().slice(0, 100);
    const matchStage: Record<string, any> = {};
    const andConditions: Record<string, any>[] = [];

    if (paymentStatus && paymentStatus !== 'all') {
        if (!PAYMENT_STATUSES.includes(paymentStatus as PaymentStatus)) {
            throw new AppError('Invalid paymentStatus filter', 400);
        }
        matchStage['paymentInfo.status'] = paymentStatus;
    }

    if (paymentMethod && paymentMethod !== 'all') {
        if (paymentMethod === 'cod') {
            matchStage['paymentInfo.id'] = /^cod/i;
        } else if (paymentMethod === 'online') {
            matchStage['paymentInfo.id'] = { $not: /^cod/i };
        } else {
            throw new AppError('Invalid paymentMethod filter', 400);
        }
    }

    if (status && status !== 'all') {
        if (!ALLOWED_STATUSES.includes(status as OrderStatus)) {
            throw new AppError('Invalid order status filter', 400);
        }
        matchStage.orderStatus = status;
    }

    if (settlementStatus && settlementStatus !== 'all') {
        if (settlementStatus !== 'received' && settlementStatus !== 'pending') {
            throw new AppError('Invalid settlementStatus filter', 400);
        }
        andConditions.push(buildSettlementStatusMatch(settlementStatus));
    }

    if (startDateRaw || endDateRaw) {
        const createdAtFilter: Record<string, Date> = {};
        if (startDateRaw) {
            createdAtFilter.$gte = parseAdminDateFilter(startDateRaw, 'startDate', 'start');
        }
        if (endDateRaw) {
            createdAtFilter.$lte = parseAdminDateFilter(endDateRaw, 'endDate', 'end');
        }
        if (
            createdAtFilter.$gte &&
            createdAtFilter.$lte &&
            createdAtFilter.$gte > createdAtFilter.$lte
        ) {
            throw new AppError('startDate cannot be after endDate', 400);
        }
        matchStage.createdAt = createdAtFilter;
    }

    if (keyword) {
        const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const keywordRegex = new RegExp(escapedKeyword, 'i');

        // Validates ObjectId for direct index lookup on _id to avoid COLLSCAN
        const isObjectId = mongoose.Types.ObjectId.isValid(keyword);

        const searchConditions: any[] = [
            { orderCode: keywordRegex },
            { 'paymentInfo.id': keywordRegex },
            { 'trackingInfo.courierName': keywordRegex },
            { 'trackingInfo.trackingNumber': keywordRegex },
            { 'shippingInfo.phoneNo': keywordRegex },
            { 'shippingInfo.city': keywordRegex },
            { 'shippingInfo.address': keywordRegex },
            { 'orderItems.name': keywordRegex }
        ];

        if (isObjectId) {
            searchConditions.push({ _id: new mongoose.Types.ObjectId(keyword) });
        } else {
            const matchingUsers = await User.find({
                $or: [{ fullName: keywordRegex }, { name: keywordRegex }, { email: keywordRegex }]
            }).select('_id').lean();

            if (matchingUsers.length > 0) {
                searchConditions.push({ user: { $in: matchingUsers.map(u => u._id) } });
            }
        }

        andConditions.push({ $or: searchConditions });
    }

    if (andConditions.length > 0) {
        matchStage.$and = andConditions;
    }

    // Fetches countDocuments, find, and aggregate in a single MongoDB $facet query instead of multiple requests
    const aggregationResult = await Order.aggregate([
        { $match: matchStage },
        {
            $facet: {
                metadata: [
                    {
                        $group: {
                            _id: null,
                            totalOrders: { $sum: 1 },
                            totalSum: { $sum: "$totalPrice" },
                            confirmedAmount: {
                                $sum: {
                                    $cond: [IS_CONFIRMED_ORDER_EXPR, "$totalPrice", 0],
                                },
                            },
                            confirmedCount: {
                                $sum: {
                                    $cond: [IS_CONFIRMED_ORDER_EXPR, 1, 0],
                                },
                            },
                            receivedAmount: {
                                $sum: {
                                    $cond: [IS_CASH_RECEIVED_EXPR, "$totalPrice", 0],
                                },
                            },
                            receivedCount: {
                                $sum: {
                                    $cond: [IS_CASH_RECEIVED_EXPR, 1, 0],
                                },
                            },
                            pendingCodAmount: {
                                $sum: {
                                    $cond: [IS_PENDING_SETTLEMENT_EXPR, "$totalPrice", 0],
                                },
                            },
                            pendingCodCount: {
                                $sum: {
                                    $cond: [IS_PENDING_SETTLEMENT_EXPR, 1, 0],
                                },
                            },
                        },
                    }
                ],
                orders: [
                    { $sort: { createdAt: -1 } }, { $skip: skip },
                    { $limit: limit },
                    {
                        $lookup: {
                            from: "users",
                            localField: "user",
                            foreignField: "_id",
                            as: "user"
                        }
                    },
                    { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
                    {
                        $project: {
                            "user.password": 0,
                            "user.role": 0,
                        }
                    }
                ]
            }
        }
    ]);

    const facetData = aggregationResult[0];
    const metadata = facetData.metadata[0] || {
        totalOrders: 0,
        totalSum: 0,
        confirmedAmount: 0,
        confirmedCount: 0,
        receivedAmount: 0,
        receivedCount: 0,
        pendingCodAmount: 0,
        pendingCodCount: 0,
    };
    const orders = facetData.orders;

    const totalOrders = metadata.totalOrders;
    const totalAmount = metadata.totalSum;
    const confirmedAmount = metadata.confirmedAmount ?? 0;
    const confirmedCount = metadata.confirmedCount ?? 0;
    const receivedAmount = metadata.receivedAmount ?? 0;
    const receivedCount = metadata.receivedCount ?? 0;
    const pendingCodAmount = metadata.pendingCodAmount ?? 0;
    const pendingCodCount = metadata.pendingCodCount ?? 0;
    const totalPages = Math.ceil(totalOrders / limit) || 1;

    return {
        orders,
        count: orders.length,
        total: totalOrders,
        totalPages,
        page,
        limit,
        totalAmount,
        confirmedAmount,
        confirmedCount,
        receivedAmount,
        receivedCount,
        pendingCodAmount,
        pendingCodCount,
    };
};

/**
 * @desc Update Order Status & Handle Stock Restoration on Order Cancellation
 */
export const updateOrderStatusAdminService = async (
    orderId: string,
    updateData: IUpdateOrderStatusInput
): Promise<IOrder> => {
    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
        throw new AppError('Invalid order ID format', 400);
    }

    if (!isPlainObject(updateData)) {
        throw new AppError('Invalid update payload', 400);
    }

    const { status } = updateData;
    // Validate Status Enum
    if (!status || !ALLOWED_STATUSES.includes(status)) {
        throw new AppError('Please provide a valid order status', 400);
    }

    const normalizedCourierName = normalizeOptionalString(updateData.courierName, 'courierName');
    const normalizedTrackingNumber = normalizeOptionalString(updateData.trackingNumber, 'trackingNumber');
    const normalizedCancellationReason = normalizeOptionalString(updateData.cancellationReason, 'cancellationReason');
    const normalizedSettlementReference = normalizeOptionalString(
        updateData.settlementReference,
        'settlementReference'
    );
    const normalizedSettlementNote = normalizeOptionalString(
        updateData.settlementNote,
        'settlementNote'
    );

    if (
        updateData.codSettlementType !== undefined &&
        updateData.codSettlementType !== 'cod_upfront' &&
        updateData.codSettlementType !== 'cod_deferred'
    ) {
        throw new AppError('Invalid codSettlementType value', 400);
    }

    if (normalizedSettlementReference && normalizedSettlementReference.length > MAX_PAYMENT_ID_LENGTH) {
        throw new AppError(
            `settlementReference cannot exceed ${MAX_PAYMENT_ID_LENGTH} characters`,
            400
        );
    }

    if (normalizedSettlementNote && normalizedSettlementNote.length > MAX_REJECTION_REASON_LENGTH) {
        throw new AppError(
            `settlementNote cannot exceed ${MAX_REJECTION_REASON_LENGTH} characters`,
            400
        );
    }

    const { order: updatedOrder, restoredProductIds } = await withTransaction(async (session) => {
        const order = await Order.findById(orderId).session(session);
        if (!order) {
            throw new AppError('Order not found with this ID', 404);
        }

        // Prevent modification of finalized orders
        if (['Delivered', 'Cancelled'].includes(order.orderStatus)) {
            throw new AppError(`${order.orderStatus} orders cannot be modified`, 400);
        }

        if (order.orderStatus === status) {
            throw new AppError(`Order is already in ${status} status`, 400);
        }

        const allowedNextStatuses = ALLOWED_STATUS_TRANSITIONS[order.orderStatus] ?? [];
        if (!allowedNextStatuses.includes(status)) {
            throw new AppError(
                `Cannot transition order from ${order.orderStatus} to ${status}`,
                400
            );
        }

        if (order.paymentInfo?.status !== 'succeeded') {
            throw new AppError(
                `Cannot update order status while payment status is ${order.paymentInfo?.status || 'unknown'}. Please approve or reject payment in Transaction Verification first.`,
                400
            );
        }

        let productIdsToEmit: string[] = [];
        const isCod = isCodPaymentId(order.paymentInfo?.id);

        if (status === 'Cancelled') {
            productIdsToEmit = await restoreOrderStockInSession(orderId, order.orderItems, session);
            order.cancellationReason = normalizedCancellationReason || 'Cancelled by Admin';
            order.settlementInfo = {
                ...(order.settlementInfo?.method ? { method: order.settlementInfo.method } : {}),
                status: 'cancelled',
                ...(order.settlementInfo?.reference ? { reference: order.settlementInfo.reference } : {}),
                ...(order.settlementInfo?.note ? { note: order.settlementInfo.note } : {}),
            };
        }

        if (status === 'Shipped') {
            const courierName = normalizedCourierName ?? normalizeOptionalString(order.trackingInfo?.courierName, 'courierName');
            const trackingNumber = normalizedTrackingNumber ?? normalizeOptionalString(order.trackingInfo?.trackingNumber, 'trackingNumber');

            // Keep missing trackingNumber undefined so the sparse index excludes it
            order.trackingInfo = {
                ...(courierName ? { courierName } : {}),
                ...(trackingNumber ? { trackingNumber } : {}),
            };

            if (isCod) {
                const codType = updateData.codSettlementType ?? 'cod_deferred';
                if (codType === 'cod_upfront') {
                    const now = new Date();
                    order.settlementInfo = {
                        method: 'cod_upfront',
                        status: 'received',
                        receivedAt: now,
                        ...(normalizedSettlementReference
                            ? { reference: normalizedSettlementReference }
                            : {}),
                        ...(normalizedSettlementNote ? { note: normalizedSettlementNote } : {}),
                    };
                    order.paidAt = order.paidAt || now;
                } else if (order.settlementInfo?.status !== 'received') {
                    order.settlementInfo = {
                        method: 'cod_deferred',
                        status: 'pending',
                    };
                }
            }
        }

        if (status === 'Delivered') {
            order.deliveredAt = new Date();
            // Ensure COD orders keep an explicit settlement status even if shipped before this feature existed
            if (isCod && !order.settlementInfo?.status) {
                order.settlementInfo = {
                    method: 'cod_deferred',
                    status: 'pending',
                };
            }
        }

        order.orderStatus = status;
        await order.save({ session });
        return { order, restoredProductIds: productIdsToEmit };
    });

    // Broadcast latest post-commit stock sequentially after transaction commits
    if (restoredProductIds.length > 0) {
        await emitLatestStockUpdates(restoredProductIds);
    }

    return updatedOrder;
};

/**
 * @desc Verify Payment Status & Send Email Notification
 */
export const verifyPaymentService = async (
    orderId: string,
    paymentStatus: 'succeeded' | 'failed',
    rejectionReason?: string
): Promise<IVerifyPaymentResult> => {
    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
        throw new AppError('Invalid order ID format', 400);
    }

    if (paymentStatus !== 'succeeded' && paymentStatus !== 'failed') {
        throw new AppError('Invalid payment status', 400);
    }

    const normalizedRejectionReason = normalizeOptionalString(
        rejectionReason,
        'rejectionReason'
    );

    if (normalizedRejectionReason && normalizedRejectionReason.length > MAX_REJECTION_REASON_LENGTH) {
        throw new AppError(
            `rejectionReason cannot exceed ${MAX_REJECTION_REASON_LENGTH} characters`,
            400
        );
    }

    const { order: updatedOrder, restoredProductIds } = await withTransaction(
        async (session) => {
            const order = await Order.findById(orderId)
                .populate<{ user?: { fullName: string; email: string } }>(
                    'user',
                    'fullName email'
                )
                .session(session);

            if (!order) {
                throw new AppError('Order not found', 404);
            }

            if (order.paymentInfo.status !== 'pending') {
                throw new AppError(
                    `This order verification has already been marked as ${order.paymentInfo.status}`,
                    400
                );
            }

            if (['Delivered', 'Cancelled'].includes(order.orderStatus)) {
                throw new AppError(`${order.orderStatus} orders cannot be verified`, 400);
            }

            let productIdsToEmit: string[] = [];
            const isCod = isCodPaymentId(order.paymentInfo?.id);
            order.paymentInfo.status = paymentStatus;

            if (paymentStatus === 'succeeded') {
                if (isCod) {
                    // COD approval authorizes shipping; cash is only received upon upfront advance or courier payout
                    order.settlementInfo = {
                        status: 'pending',
                    };
                } else {
                    const now = new Date();
                    order.paidAt = now;
                    order.settlementInfo = {
                        method: 'online',
                        status: 'received',
                        receivedAt: now,
                    };
                }
            } else {
                // Rejection cancels the order and restores deducted stock atomically
                productIdsToEmit = await restoreOrderStockInSession(orderId, order.orderItems, session);
                order.orderStatus = 'Cancelled';
                order.cancellationReason =
                    normalizedRejectionReason || 'Rejected during transaction verification';
                order.settlementInfo = {
                    status: 'cancelled',
                };
            }

            await order.save({ session });

            return { order, restoredProductIds: productIdsToEmit };
        }
    );

    if (restoredProductIds.length > 0) {
        await emitLatestStockUpdates(restoredProductIds);
    }

    const orderDisplayId = updatedOrder.orderCode || updatedOrder._id.toString();
    const userEmail = updatedOrder.user?.email;
    const userName = updatedOrder.user?.fullName || 'Customer';
    const isCod =
        !updatedOrder.paymentInfo?.slipUrl &&
        (!updatedOrder.paymentInfo?.id ||
            updatedOrder.paymentInfo.id.toUpperCase().includes('COD'));

    let emailStatus: EmailNotificationStatus = 'no_email';

    if (userEmail) {
        try {
            if (paymentStatus === 'succeeded') {
                await sendEmail({
                    email: userEmail,
                    subject: isCod
                        ? `Order Confirmed - #${orderDisplayId}`
                        : `Payment Confirmed - Order #${orderDisplayId}`,
                    html: getPaymentApprovedTemplate(userName, orderDisplayId, updatedOrder.totalPrice, isCod),
                });
            } else {
                await sendEmail({
                    email: userEmail,
                    subject: isCod
                        ? `Order Cancelled - #${orderDisplayId}`
                        : `Payment Verification Rejected - Order #${orderDisplayId}`,
                    html: getPaymentRejectedTemplate(userName, orderDisplayId, normalizedRejectionReason, isCod),
                });
            }
            emailStatus = 'sent';
        } catch (error) {
            logger.error(
                { err: error, orderId: orderDisplayId, userEmail },
                '❌ Payment notification email failed to send'
            );
            emailStatus = 'failed';
        }
    }

    return {
        order: updatedOrder as unknown as IPopulatedOrder,
        emailStatus,
    };
};

const MAX_BULK_SETTLE_BATCH = 100;

const parseSettlementPayload = (input?: ISettleCodInput) => {
    if (input !== undefined && input !== null && !isPlainObject(input)) {
        throw new AppError('Invalid settlement payload', 400);
    }

    const raw = isPlainObject(input) ? input : {};
    const reference = normalizeOptionalString(raw.reference, 'reference');
    const note = normalizeOptionalString(raw.note, 'note');
    const receivedAtRaw = normalizeOptionalString(raw.receivedAt, 'receivedAt');

    if (reference && (reference.length > MAX_PAYMENT_ID_LENGTH || CONTROL_CHAR_REGEX.test(reference))) {
        throw new AppError(
            `reference cannot exceed ${MAX_PAYMENT_ID_LENGTH} characters without control characters`,
            400
        );
    }

    if (note && note.length > MAX_REJECTION_REASON_LENGTH) {
        throw new AppError(`note cannot exceed ${MAX_REJECTION_REASON_LENGTH} characters`, 400);
    }

    let receivedAt = new Date();
    if (receivedAtRaw) {
        const parsed = parseAdminDateFilter(receivedAtRaw, 'startDate', 'start');
        // Keep current time-of-day if caller passed a date-only string
        if (DATE_ONLY_REGEX.test(receivedAtRaw)) {
            receivedAt = new Date(`${receivedAtRaw}T12:00:00.000Z`);
        } else {
            receivedAt = parsed;
        }
    }

    return { reference, note, receivedAt };
};

/**
 * @desc Mark Cash Received for a single Confirmed COD Order
 */
export const settleCodOrderService = async (
    orderId: string,
    payload?: ISettleCodInput
): Promise<IOrder> => {
    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
        throw new AppError('Invalid order ID format', 400);
    }

    const { reference, note, receivedAt } = parseSettlementPayload(payload);

    return await withTransaction(async (session) => {
        const order = await Order.findById(orderId).session(session);
        if (!order) {
            throw new AppError('Order not found with this ID', 404);
        }

        if (!isCodPaymentId(order.paymentInfo?.id)) {
            throw new AppError('Only Cash on Delivery orders can be settled manually', 400);
        }

        if (order.orderStatus === 'Cancelled') {
            throw new AppError('Cancelled orders cannot be settled', 400);
        }

        if (order.paymentInfo?.status !== 'succeeded') {
            throw new AppError(
                'Please confirm this COD order in Transaction Verification before marking cash as received',
                400
            );
        }

        if (getEffectiveSettlementStatus(order) === 'received') {
            throw new AppError('Cash has already been marked as received for this order', 400);
        }

        const resolvedMethod: SettlementMethod =
            order.settlementInfo?.method === 'cod_upfront' ||
            order.settlementInfo?.method === 'cod_deferred'
                ? order.settlementInfo.method
                : order.orderStatus === 'Processing'
                  ? 'cod_upfront'
                  : 'cod_deferred';

        order.settlementInfo = {
            method: resolvedMethod,
            status: 'received',
            receivedAt,
            ...(reference ? { reference } : {}),
            ...(note ? { note } : {}),
        };
        order.paidAt = receivedAt;

        await order.save({ session });
        return order;
    });
};

/**
 * @desc Atomically mark Cash Received for multiple Confirmed COD Orders (e.g., weekly courier payout)
 */
export const bulkSettleCodOrdersService = async (
    payload: IBulkSettleCodInput
): Promise<{
    settledCount: number;
    settledAmount: number;
    orderIds: string[];
}> => {
    if (!isPlainObject(payload) || !Array.isArray(payload.orderIds) || payload.orderIds.length === 0) {
        throw new AppError('Please select at least one COD order to settle', 400);
    }

    const uniqueIds = Array.from(
        new Set(
            payload.orderIds
                .filter((id): id is string => typeof id === 'string')
                .map((id) => id.trim())
                .filter(Boolean)
        )
    );

    if (uniqueIds.length === 0) {
        throw new AppError('Please select at least one valid COD order to settle', 400);
    }

    if (uniqueIds.length > MAX_BULK_SETTLE_BATCH) {
        throw new AppError(
            `You can settle at most ${MAX_BULK_SETTLE_BATCH} orders in a single batch`,
            400
        );
    }

    const invalidId = uniqueIds.find((id) => !mongoose.Types.ObjectId.isValid(id));
    if (invalidId) {
        throw new AppError(`Invalid order ID format: ${invalidId}`, 400);
    }

    const { reference, note, receivedAt } = parseSettlementPayload(payload);

    return await withTransaction(async (session) => {
        const orders = await Order.find({ _id: { $in: uniqueIds } }).session(session);
        if (orders.length !== uniqueIds.length) {
            throw new AppError('One or more selected orders could not be found', 404);
        }

        let settledAmount = 0;
        const bulkOps: any[] = [];

        for (const order of orders) {
            const label = order.orderCode || order._id.toString();

            if (!isCodPaymentId(order.paymentInfo?.id)) {
                throw new AppError(`Order ${label} is not a Cash on Delivery order`, 400);
            }
            if (order.orderStatus === 'Cancelled') {
                throw new AppError(`Cancelled order ${label} cannot be settled`, 400);
            }
            if (order.paymentInfo?.status !== 'succeeded') {
                throw new AppError(`Order ${label} must be confirmed before settling cash`, 400);
            }
            if (getEffectiveSettlementStatus(order) === 'received') {
                throw new AppError(`Cash has already been received for order ${label}`, 400);
            }

            const resolvedMethod: SettlementMethod =
                order.settlementInfo?.method === 'cod_upfront' ||
                order.settlementInfo?.method === 'cod_deferred'
                    ? order.settlementInfo.method
                    : order.orderStatus === 'Processing'
                      ? 'cod_upfront'
                      : 'cod_deferred';

            settledAmount += order.totalPrice || 0;

            bulkOps.push({
                updateOne: {
                    filter: { _id: order._id },
                    update: {
                        $set: {
                            paidAt: receivedAt,
                            settlementInfo: {
                                method: resolvedMethod,
                                status: 'received',
                                receivedAt,
                                ...(reference ? { reference } : {}),
                                ...(note ? { note } : {}),
                            },
                        },
                    },
                },
            });
        }

        await Order.bulkWrite(bulkOps, { session });

        return {
            settledCount: orders.length,
            settledAmount,
            orderIds: uniqueIds,
        };
    });
};