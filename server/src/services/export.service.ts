import Order from "../models/order.model";
import { Transform } from "stream";
import { AppError } from "../utils/error.utils";
import {
    getEffectiveSettlementMethod,
    getEffectiveSettlementStatus,
    isCodPaymentId,
} from "../utils/settlement.utils";

const formatSettlementTypeLabel = (method?: string, isCod = false): string => {
    switch (method) {
        case "online":
            return "Online Transfer";
        case "cod_upfront":
            return "COD (Courier Upfront)";
        case "cod_deferred":
            return "COD (Courier Deferred)";
        default:
            return isCod ? "COD" : "Online Transfer";
    }
};

const sanitizeCsvCell = (value: unknown): string => {
    const str = value === undefined || value === null ? '' : String(value);
    return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
};

const parseValidDate = (value: string, fieldName: string): Date => {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
        throw new AppError(`Invalid ${fieldName} date format`, 400);
    }
    return parsed;
};

export const getOrderExportStream = (startDate?: string, endDate?: string) => {
    const query: Record<string, any> = {
        orderStatus: { $ne: 'Cancelled' },
        'paymentInfo.status': 'succeeded',
    };

    if (startDate || endDate) {
        const dateFilter: Record<string, Date> = {};
        if (startDate) {
            dateFilter.$gte = parseValidDate(startDate, 'startDate');
        }
        if (endDate) {
            dateFilter.$lte = parseValidDate(endDate, 'endDate');
        }
        if (dateFilter.$gte && dateFilter.$lte && dateFilter.$gte > dateFilter.$lte) {
            throw new AppError('startDate cannot be after endDate', 400);
        }
        query.createdAt = dateFilter;
    }

    const mongooseCursor = Order.find(query)
        .populate('user', 'fullName email') // Populate user details
        .sort({ createdAt: -1 }) // Sort by creation date (newest first)
        .lean() // Use lean for faster read-only queries
        .cursor({ batchSize: 1000 }); // Set batch size for efficient streaming

    const transformer = new Transform({
        objectMode: true,
        transform(order, encoding, callback) {
            const isCod = isCodPaymentId(order.paymentInfo?.id);
            const cashStatus = getEffectiveSettlementStatus(order);
            const settlementMethod = getEffectiveSettlementMethod(order);
            const settledDateRaw =
                order.settlementInfo?.receivedAt ||
                (cashStatus === "received" ? order.paidAt || order.deliveredAt : undefined);
            const settledDate =
                settledDateRaw && !Number.isNaN(new Date(settledDateRaw).getTime())
                    ? new Date(settledDateRaw).toISOString().split("T")[0]
                    : "";

            callback(null, {
                'Order ID': sanitizeCsvCell(order._id.toString()),
                'Order Code': sanitizeCsvCell(order.orderCode || 'N/A'),
                'Customer Name': sanitizeCsvCell(order.user?.fullName || 'N/A'),
                'Customer Email': sanitizeCsvCell(order.user?.email || 'N/A'),
                'Total Price': order.totalPrice,
                'Status': sanitizeCsvCell(order.orderStatus),
                'Payment Method': isCod ? 'Cash on Delivery' : 'Online Transfer',
                'Settlement Type': sanitizeCsvCell(formatSettlementTypeLabel(settlementMethod, isCod)),
                'Cash Status': cashStatus === 'received' ? 'Cash Received' : 'Pending COD',
                'Settled Date': settledDate,
                'Settlement Ref': sanitizeCsvCell(order.settlementInfo?.reference || ''),
                'Courier': sanitizeCsvCell(order.trackingInfo?.courierName || ''),
                'Address': sanitizeCsvCell(order.shippingInfo?.address || 'N/A'),
                'City': sanitizeCsvCell(order.shippingInfo?.city || 'N/A'),
                'Phone': sanitizeCsvCell(order.shippingInfo?.phoneNo),
                'Date': order.createdAt.toISOString().split('T')[0], // Format date as YYYY-MM-DD
            })
        }
    });

    return { mongooseCursor, transformer };
};