import { NextFunction, Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/error.utils";
import { safeJsonParse } from "../utils/safeJsonParse.utils";
import { deleteFromCloudinary, uploadToCloudinary } from "../config/cloudinary.config";
import * as orderService from "../services/order.service";
import { isValidImageBuffer } from "../middlewares/upload.middleware";

// User Controller function
/**
 * @desc Create New Order
 * @route POST /api/v1/orders/new
 * @access Public / Private (Optional Auth — Guest & User)
 */
export const newOrder = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const body = req.body ?? {};
    const shippingInfo = safeJsonParse(body.shippingInfo);
    const orderItems = safeJsonParse(body.orderItems);
    const rawPaymentInfo = safeJsonParse(body.paymentInfo);
    const paymentInfo =
        rawPaymentInfo && typeof rawPaymentInfo === "object" && !Array.isArray(rawPaymentInfo)
            ? rawPaymentInfo
            : {};

    if (!shippingInfo || typeof shippingInfo !== "object" || Array.isArray(shippingInfo) || !orderItems || !Array.isArray(orderItems) || orderItems.length === 0) {
        return next(new AppError("The information is incomplete. (Invalid Order Data)", 400));
    }

    // Only accept payment reference ID from client; slip metadata must come from server upload.
    const rawClientPaymentId = (paymentInfo as Record<string, unknown>).id;
    if (rawClientPaymentId !== undefined && rawClientPaymentId !== null && typeof rawClientPaymentId !== "string") {
        return next(new AppError("Invalid paymentInfo.id: must be a string", 400));
    }
    const clientPaymentId: string | undefined =
        typeof rawClientPaymentId === "string" && rawClientPaymentId.trim().length > 0
            ? rawClientPaymentId.trim()
            : undefined;

    if (clientPaymentId && clientPaymentId.toLowerCase().startsWith("manual:") && !req.file?.buffer) {
        return next(new AppError("Payment slip image is required for manual bank transfer orders", 400));
    }

    if (req.file?.buffer && !isValidImageBuffer(req.file.buffer)) {
        return next(new AppError("Invalid payment slip file: must be a valid JPEG, PNG, WebP, or GIF image", 400));
    }

    const basePaymentInfo = {
        ...(clientPaymentId ? { id: clientPaymentId } : {}),
    };

    // Validate payload, products, and stock BEFORE uploading to Cloudinary to avoid wasted bandwidth/orphaned files.
    await orderService.validateOrderBeforeUploadService(
        {
            shippingInfo,
            orderItems,
            paymentInfo: basePaymentInfo,
            itemsPrice: 0,
            totalPrice: 0,
        },
        req.userId
    );

    let slipUrl: string | undefined = undefined;
    let slipPublicId: string | undefined = undefined;

    // Payment Slip File Upload Processing
    if (req.file && req.file.buffer) {
        const result = await uploadToCloudinary(req.file.buffer, "payment_slips");
        slipUrl = result.secure_url || result.url;
        slipPublicId = result.public_id;
    }

    const finalPaymentInfo = {
        ...basePaymentInfo,
        ...(slipUrl ? { slipUrl, slipPublicId } : {}),
    };

    try {
        const order = await orderService.createOrderService(
            {
                shippingInfo,
                orderItems,
                paymentInfo: finalPaymentInfo,
                itemsPrice: 0,
                totalPrice: 0,
            },
            req.userId
        );

        res.status(201).json({
            success: true,
            order,
        });
    } catch (error) {
        if (slipPublicId) {
            await deleteFromCloudinary(slipPublicId);
        }
        throw error;
    }
});

/**
 * @desc Get Single Order Details
 * @route GET /api/v1/orders/:id
 * @access Private (User/Admin)
 */
export const getSingleOrder = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const order = await orderService.getSingleOrderService(
        req.params.id,
        req.userId?.toString(),
        req.user?.role
    );

    res.status(200).json({
        success: true,
        order,
    });
});

/**
 * @desc Get Logged in User Orders (My Orders)
 * @route GET /api/v1/orders/my/orders
 * @access Private (User)
 */
export const myOrders = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const orders = await orderService.getUserOrdersService(req.userId as string);

    res.status(200).json({
        success: true,
        orders,
    });
});

// Admin Controller function
/**
 * @desc Get All Orders
 * @route GET /api/v1/orders/admin/all
 * @access Private (Admin)
 */
export const getAllOrders = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const page = typeof req.query.page === "string" ? parseInt(req.query.page, 10) : NaN;
    const limit = typeof req.query.limit === "string" ? parseInt(req.query.limit, 10) : NaN;
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const keyword = typeof req.query.keyword === "string" ? req.query.keyword : undefined;
    const paymentStatus = typeof req.query.paymentStatus === "string" ? req.query.paymentStatus : undefined;

    const result = await orderService.getAllOrdersAdminService({
        page,
        limit,
        status,
        keyword,
        paymentStatus,
    });

    res.status(200).json({
        success: true,
        ...result,
    });
});

/**
 * @desc Update Order Status (Processing -> Shipped -> Delivered / Cancelled)
 * @route PUT /api/v1/orders/admin/:id
 * @access Private (Admin)
 */
export const updateOrder = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { status, courierName, trackingNumber, cancellationReason } = req.body ?? {};

    const order = await orderService.updateOrderStatusAdminService(req.params.id, {
        status,
        courierName,
        trackingNumber,
        cancellationReason,
    });

    res.status(200).json({
        success: true,
        message: `Order status updated to ${status}`,
        data: order,
    });
});

/**
 * @desc Delete Order (Admin)
 * @route DELETE /api/v1/orders/admin/:id
 * @access Private (Admin)
 */
export const deleteOrder = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const deletedOrder = await orderService.deleteOrderService(req.params.id);

    // Clean up orphaned payment slips only for Cancelled orders; keep Delivered slips for audit/accounting records.
    if (deletedOrder.orderStatus === 'Cancelled' && deletedOrder.slipPublicId) {
        await deleteFromCloudinary(deletedOrder.slipPublicId);
    }

    res.status(200).json({
        success: true,
        message: 'Order Deleted Successfully',
    });
});

/**
 * @desc    Verify Payment Status (Admin) & Send Email Notification
 * @route   PUT /api/v1/orders/admin/:id/verify-payment
 * @access  Private (Admin)
 */
// Admin Payment Verification Endpoint
export const verifyPayment = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { paymentStatus, rejectionReason } = req.body ?? {};

    if (!['succeeded', 'failed'].includes(paymentStatus)) {
        return next(new AppError("Invalid payment status value.", 400));
    }

    const { order, emailStatus } = await orderService.verifyPaymentService(
        req.params.id,
        paymentStatus,
        rejectionReason
    );

    res.status(200).json({
        success: true,
        message: `Payment status updated to ${paymentStatus}`,
        order,
        emailStatus,
    });
});

/**
 * @desc Track Guest/User Order using Order ID and Phone Number
 * @route POST /api/v1/orders/track
 * @access Public
 */
export const trackOrder = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { orderCode, phoneNo } = req.body ?? {};

    if (typeof orderCode !== "string" || typeof phoneNo !== "string" || !orderCode.trim() || !phoneNo.trim()) {
        return next(new AppError("Please provide both Order ID and Phone Number", 400));
    }

    const order = await orderService.trackOrderService(orderCode, phoneNo);

    res.status(200).json({
        success: true,
        order,
    });
});