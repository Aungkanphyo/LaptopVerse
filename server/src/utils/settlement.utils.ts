import type { IOrder, SettlementMethod, SettlementStatus } from "../models/order.model";

export const COD_PAYMENT_ID_REGEX = /^cod/i;

/**
 * Checks whether an order uses Cash on Delivery based on its payment ID prefix.
 */
export const isCodPaymentId = (paymentId?: string | null): boolean =>
    typeof paymentId === "string" && COD_PAYMENT_ID_REGEX.test(paymentId.trim());

/**
 * Resolves an order's effective cash settlement status in JS, supporting both
 * newly tracked orders (with `settlementInfo.status`) and legacy historical orders.
 *
 * Legacy fallback:
 * - Cancelled or non-succeeded payment -> 'cancelled' / 'pending'
 * - Legacy online order (payment succeeded, not cancelled) -> 'received'
 * - Legacy COD order already Delivered -> 'received'
 * - Legacy COD order still Processing/Shipped -> 'pending'
 */
export const getEffectiveSettlementStatus = (
    order: Pick<IOrder, "orderStatus" | "paymentInfo" | "settlementInfo">
): SettlementStatus => {
    if (order.orderStatus === "Cancelled" || order.paymentInfo?.status === "failed") {
        return "cancelled";
    }

    if (order.paymentInfo?.status !== "succeeded") {
        return "pending";
    }

    const explicitStatus = order.settlementInfo?.status;
    if (explicitStatus === "received" || explicitStatus === "pending" || explicitStatus === "cancelled") {
        return explicitStatus;
    }

    const isCod = isCodPaymentId(order.paymentInfo?.id);
    if (!isCod) {
        return "received";
    }

    return order.orderStatus === "Delivered" ? "received" : "pending";
};

/**
 * Resolves a human-friendly settlement method for exports/display.
 */
export const getEffectiveSettlementMethod = (
    order: Pick<IOrder, "paymentInfo" | "settlementInfo">
): SettlementMethod | undefined => {
    if (order.settlementInfo?.method) {
        return order.settlementInfo.method;
    }
    return isCodPaymentId(order.paymentInfo?.id) ? undefined : "online";
};

/**
 * MongoDB aggregation boolean expression: true when an order is confirmed
 * (payment verified/COD confirmed and not Cancelled).
 */
export const IS_CONFIRMED_ORDER_EXPR = {
    $and: [
        { $ne: ["$orderStatus", "Cancelled"] },
        { $eq: ["$paymentInfo.status", "succeeded"] },
    ],
};

/**
 * MongoDB aggregation boolean expression: true when an order is a COD order.
 */
export const IS_COD_ORDER_EXPR = {
    $regexMatch: {
        input: { $ifNull: ["$paymentInfo.id", ""] },
        regex: "^cod",
        options: "i",
    },
};

/**
 * MongoDB aggregation boolean expression: true when cash has actually been received.
 * Matches:
 * 1) Confirmed order with explicit `settlementInfo.status === "received"`, OR
 * 2) Confirmed legacy order (no `settlementInfo.status`) that is either Online or Delivered COD.
 */
export const IS_CASH_RECEIVED_EXPR = {
    $and: [
        IS_CONFIRMED_ORDER_EXPR,
        {
            $or: [
                { $eq: ["$settlementInfo.status", "received"] },
                {
                    $and: [
                        { $eq: [{ $ifNull: ["$settlementInfo.status", null] }, null] },
                        {
                            $or: [
                                { $not: [IS_COD_ORDER_EXPR] },
                                { $eq: ["$orderStatus", "Delivered"] },
                            ],
                        },
                    ],
                },
            ],
        },
    ],
};

/**
 * MongoDB aggregation boolean expression: true when a confirmed order's cash
 * is still pending settlement (Pending COD Receivable).
 */
export const IS_PENDING_SETTLEMENT_EXPR = {
    $and: [IS_CONFIRMED_ORDER_EXPR, { $not: [IS_CASH_RECEIVED_EXPR] }],
};

/**
 * Builds a MongoDB `$match` condition for filtering orders by effective settlement status.
 * Always compose via `$and` to avoid colliding with keyword `$or` filters.
 */
export const buildSettlementStatusMatch = (
    settlementStatus: "received" | "pending"
): Record<string, unknown> => {
    if (settlementStatus === "received") {
        return {
            orderStatus: { $ne: "Cancelled" },
            "paymentInfo.status": "succeeded",
            $or: [
                { "settlementInfo.status": "received" },
                {
                    "settlementInfo.status": { $exists: false },
                    $or: [
                        { "paymentInfo.id": { $not: COD_PAYMENT_ID_REGEX } },
                        { orderStatus: "Delivered" },
                    ],
                },
            ],
        };
    }

    // "pending": Confirmed active COD orders whose cash has not yet reached our hands
    return {
        orderStatus: { $ne: "Cancelled" },
        "paymentInfo.status": "succeeded",
        $or: [
            { "settlementInfo.status": "pending" },
            {
                "settlementInfo.status": { $exists: false },
                "paymentInfo.id": COD_PAYMENT_ID_REGEX,
                orderStatus: { $ne: "Delivered" },
            },
        ],
    };
};
