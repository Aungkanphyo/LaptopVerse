import type {
    IOrder,
    OrderStatus,
    PaymentMethodFilter,
    PaymentStatus,
    SettlementStatus,
    SettlementStatusFilter,
} from "@/types/order.types";

export type OrderStatusFilter = "all" | OrderStatus;
export type PaymentStatusFilter = "all" | PaymentStatus;

export type TransactionStatusFilter = "all" | PaymentStatus;

/**
 * Single plain-English workflow tab for the Transactions page, combining
 * payment verification status and COD cash collection status.
 */
export type TransactionViewTab =
    | "waiting_approval"
    | "waiting_cod_cash"
    | "money_received"
    | "rejected"
    | "all"
    | "confirmed";

export const deriveTransactionViewTab = (
    status: TransactionStatusFilter,
    settlementStatus: SettlementStatusFilter
): TransactionViewTab => {
    if (settlementStatus === "pending") return "waiting_cod_cash";
    if (settlementStatus === "received") return "money_received";
    if (status === "pending") return "waiting_approval";
    if (status === "failed") return "rejected";
    if (status === "succeeded") return "confirmed";
    return "all";
};

/**
 * Checks whether an order uses Cash on Delivery based on its payment ID prefix.
 */
export const isCodOrder = (paymentId?: string): boolean =>
    (paymentId || "").trim().toLowerCase().startsWith("cod");

/**
 * Resolves an order's effective cash settlement status, mirroring the backend rule
 * so both new tracked orders and historical legacy orders display consistently.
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
    if (
        explicitStatus === "received" ||
        explicitStatus === "pending" ||
        explicitStatus === "cancelled"
    ) {
        return explicitStatus;
    }

    if (!isCodOrder(order.paymentInfo?.id)) {
        return "received";
    }

    return order.orderStatus === "Delivered" ? "received" : "pending";
};

/**
 * Returns true if the order is an active confirmed COD order still awaiting cash receipt.
 */
export const isCodOrderSettleable = (
    order: Pick<IOrder, "orderStatus" | "paymentInfo" | "settlementInfo">
): boolean =>
    isCodOrder(order.paymentInfo?.id) &&
    order.orderStatus !== "Cancelled" &&
    order.paymentInfo?.status === "succeeded" &&
    getEffectiveSettlementStatus(order) === "pending";

/**
 * Formats an order identifier for human display, preferring the readable order code
 * (e.g. "LV-261229-0017") over raw database ObjectIds.
 */
export const formatAdminOrderCode = (orderCode?: string, fallbackId?: string): string => {
    const trimmedCode = orderCode?.trim();
    if (trimmedCode) return trimmedCode;
    const trimmedId = fallbackId?.trim();
    if (!trimmedId) return "Order";
    return `#${trimmedId.slice(-8).toUpperCase()}`;
};

/**
 * Converts internal payment status values ("succeeded", "pending", "failed")
 * into clear, plain-English labels.
 */
export const getPaymentStatusLabel = (paymentStatus?: string, isCOD = false): string => {
    switch (paymentStatus) {
        case "succeeded":
            return isCOD ? "COD Confirmed" : "Paid";
        case "failed":
            return isCOD ? "COD Rejected" : "Payment Rejected";
        default:
            return isCOD ? "Waiting for Confirmation" : "Waiting for Approval";
    }
};

export type CustomerPaymentBadgeTone = "success" | "danger" | "warning";

export interface CustomerPaymentStatusMeta {
    readonly label: string;
    readonly tone: CustomerPaymentBadgeTone;
}

/**
 * Formats a customer-facing payment method label from an order's payment ID.
 */
export const formatCustomerPaymentMethod = (paymentId?: string): string => {
    if (!paymentId) return "Online Transfer";
    if (isCodOrder(paymentId)) return "Cash on Delivery";
    const manualMatch = paymentId.trim().match(/^manual:([^:]+)/i);
    if (manualMatch?.[1]) return `Online Transfer (${manualMatch[1]})`;
    return "Online Transfer";
};

/**
 * Resolves the customer-facing payment/confirmation badge label and tone.
 * Online payments reflect payment verification, whereas COD orders reflect
 * order confirmation since cash is collected upon delivery.
 */
export const getCustomerPaymentStatusMeta = (
    paymentStatus?: PaymentStatus | string,
    isCod = false
): CustomerPaymentStatusMeta => {
    switch (paymentStatus) {
        case "succeeded":
            return {
                label: isCod ? "Order Confirmed" : "Payment Verified",
                tone: "success",
            };
        case "failed":
            return {
                label: isCod ? "Order Rejected" : "Payment Rejected",
                tone: "danger",
            };
        default:
            return {
                label: isCod ? "Pending Confirmation" : "Pending Verification",
                tone: "warning",
            };
    }
};

/**
 * Returns a human-readable label for how cash is collected for an order.
 */
export const getSettlementMethodLabel = (
    order: Pick<IOrder, "paymentInfo" | "settlementInfo">
): string => {
    switch (order.settlementInfo?.method) {
        case "online":
            return "Online Transfer";
        case "cod_upfront":
            return "Cash on Delivery (Paid Upfront by Courier)";
        case "cod_deferred":
            return "Cash on Delivery (Paid After Delivery)";
        default:
            return isCodOrder(order.paymentInfo?.id) ? "Cash on Delivery" : "Online Transfer";
    }
};

export type TransactionDeepLinkMode = "verify" | "settle";

export interface TransactionVerificationLinkOptions {
    mode?: TransactionDeepLinkMode;
    returnTo?: string;
}

export interface ManageOrdersLocationState {
    highlightOrderId?: string;
}

export const DEFAULT_MANAGE_ORDERS_PATH = "/admin/orders";

const SAFE_MANAGE_ORDERS_PATH_REGEX = /^\/admin\/orders(?:[?#].*)?$/;

/**
 * Validates that a return path points strictly to the Manage Orders route
 * (preventing open redirects or malformed paths). Returns null if absent or invalid.
 */
export const parseManageOrdersReturnPath = (rawPath?: string | null): string | null => {
    if (!rawPath) return null;
    const trimmed = rawPath.trim();
    if (!trimmed || trimmed.includes("\\")) return null;
    if (!SAFE_MANAGE_ORDERS_PATH_REGEX.test(trimmed)) return null;
    return trimmed;
};

/**
 * Builds a deep-link URL to the Transactions page focused on a specific order.
 * - mode="settle" aligns the underlying tab parameters to "Waiting for COD Cash"
 *   so exiting focus mode lands directly on unsettled COD orders.
 * - returnTo preserves the caller's Manage Orders filters/pagination for seamless return.
 */
export const buildTransactionVerificationUrl = (
    orderId: string,
    paymentId?: string,
    options: TransactionVerificationLinkOptions = {}
): string => {
    const { mode = "verify", returnTo } = options;
    const paymentMethod: PaymentMethodFilter = isCodOrder(paymentId) ? "cod" : "online";
    const params = new URLSearchParams({
        orderId,
        paymentMethod,
    });
    if (mode === "settle") {
        params.set("status", "succeeded");
        params.set("settlementStatus", "pending");
    }
    const safeReturnTo = parseManageOrdersReturnPath(returnTo);
    if (safeReturnTo) {
        params.set("returnTo", safeReturnTo);
    }
    return `/admin/transactions?${params.toString()}`;
};
