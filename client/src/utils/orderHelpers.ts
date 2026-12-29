import type { PaymentMethodFilter } from "@/types/order.types";

/**
 * Checks whether an order uses Cash on Delivery based on its payment ID prefix.
 */
export const isCodOrder = (paymentId?: string): boolean =>
    (paymentId || "").toLowerCase().startsWith("cod");

/**
 * Builds a deep-link URL to the Transaction Verification page focused on a specific order.
 */
export const buildTransactionVerificationUrl = (
    orderId: string,
    paymentId?: string
): string => {
    const paymentMethod: PaymentMethodFilter = isCodOrder(paymentId) ? "cod" : "online";
    const params = new URLSearchParams({
        orderId,
        paymentMethod,
    });
    return `/admin/transactions?${params.toString()}`;
};
