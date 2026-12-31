import Order, {
    ORDER_STATUSES,
    PAYMENT_STATUSES,
    type IOrder,
    type OrderStatus,
    type PaymentStatus,
    type SettlementStatus,
} from "../models/order.model";
import { AppError } from "../utils/error.utils";
import {
    buildSettlementStatusMatch,
    COD_PAYMENT_ID_REGEX,
    getEffectiveSettlementMethod,
    getEffectiveSettlementStatus,
    isCodPaymentId,
} from "../utils/settlement.utils";

export const ORDER_EXPORT_SCOPES = ["confirmed", "all"] as const;
export type OrderExportScope = (typeof ORDER_EXPORT_SCOPES)[number];

export const ORDER_EXPORT_PAYMENT_METHODS = ["all", "online", "cod"] as const;
export type OrderExportPaymentMethod = (typeof ORDER_EXPORT_PAYMENT_METHODS)[number];

export const ORDER_EXPORT_SETTLEMENT_STATUSES = ["all", "received", "pending"] as const;
export type OrderExportSettlementStatus = (typeof ORDER_EXPORT_SETTLEMENT_STATUSES)[number];

export interface IOrderExportFilters {
    startDate?: string;
    endDate?: string;
    scope?: string;
    status?: string;
    paymentStatus?: string;
    paymentMethod?: string;
    settlementStatus?: string;
}

export interface INormalizedOrderExportFilters {
    scope: OrderExportScope;
    status: "all" | OrderStatus;
    paymentStatus: "all" | PaymentStatus;
    paymentMethod: OrderExportPaymentMethod;
    settlementStatus: OrderExportSettlementStatus;
    startDate?: Date;
    endDate?: Date;
}

export type OrderExportBadgeColumn = "Order Confirmation" | "Order Status" | "Cash Status";

export interface IOrderExportColumnDef {
    readonly key: OrderExportField;
    readonly header: OrderExportField;
    readonly width: number;
    readonly horizontal?: "left" | "center" | "right";
    readonly numFmt?: string;
    readonly wrapText?: boolean;
    readonly isCurrency?: boolean;
    readonly badgeType?: OrderExportBadgeColumn;
}

/**
 * Single source of truth for exported Excel column headers, widths, and formatting.
 * MongoDB `_id` is intentionally excluded in favor of the human-readable `orderCode` (e.g. LV-261230-0001).
 */
export const ORDER_EXPORT_COLUMNS = [
    { key: "Order ID", header: "Order ID", width: 20, horizontal: "center", numFmt: "@" },
    { key: "Date", header: "Date", width: 14, horizontal: "center", numFmt: "@" },
    { key: "Customer Name", header: "Customer Name", width: 22, horizontal: "left" },
    { key: "Customer Email", header: "Customer Email", width: 28, horizontal: "left" },
    { key: "Phone", header: "Phone", width: 16, horizontal: "left", numFmt: "@" },
    {
        key: "Total Price",
        header: "Total Price",
        width: 17,
        horizontal: "right",
        numFmt: "#,##0",
        isCurrency: true,
    },
    {
        key: "Order Confirmation",
        header: "Order Confirmation",
        width: 20,
        horizontal: "center",
        badgeType: "Order Confirmation",
    },
    {
        key: "Order Status",
        header: "Order Status",
        width: 15,
        horizontal: "center",
        badgeType: "Order Status",
    },
    { key: "Payment Method", header: "Payment Method", width: 19, horizontal: "left" },
    { key: "Settlement Type", header: "Settlement Type", width: 24, horizontal: "left" },
    {
        key: "Cash Status",
        header: "Cash Status",
        width: 16,
        horizontal: "center",
        badgeType: "Cash Status",
    },
    { key: "Settled Date", header: "Settled Date", width: 14, horizontal: "center", numFmt: "@" },
    { key: "Settlement Ref", header: "Settlement Ref", width: 20, horizontal: "left", numFmt: "@" },
    { key: "Courier", header: "Courier", width: 18, horizontal: "left" },
    {
        key: "Tracking Number",
        header: "Tracking Number",
        width: 20,
        horizontal: "left",
        numFmt: "@",
    },
    { key: "Address", header: "Address", width: 36, horizontal: "left", wrapText: true },
    { key: "City", header: "City", width: 16, horizontal: "left" },
] as const;

export type OrderExportField = (typeof ORDER_EXPORT_COLUMNS)[number]["key"];
export const ORDER_EXPORT_FIELDS: readonly OrderExportField[] = ORDER_EXPORT_COLUMNS.map(
    (col) => col.key
);
export type OrderExportRow = Record<OrderExportField, string | number>;

export type LeanExportOrder = Omit<IOrder, "user"> & {
    user?: {
        fullName?: string;
        email?: string;
    } | null;
};

const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Prevents spreadsheet formula injection (DDE / Excel macro attacks) on untrusted text cells.
 */
const sanitizeSpreadsheetCell = (value: unknown): string => {
    const str = value === undefined || value === null ? "" : String(value).trim();
    return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
};

const formatDateCell = (value: unknown): string => {
    if (!value) return "";
    const parsed = value instanceof Date ? value : new Date(String(value));
    return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString().split("T")[0];
};

const parseExportDate = (
    rawValue: string,
    fieldName: "startDate" | "endDate",
    boundary: "start" | "end"
): Date => {
    const trimmed = rawValue.trim();
    const dateOnlyMatch = DATE_ONLY_REGEX.exec(trimmed);

    if (dateOnlyMatch) {
        const year = Number(dateOnlyMatch[1]);
        const month = Number(dateOnlyMatch[2]);
        const day = Number(dateOnlyMatch[3]);
        const candidate =
            boundary === "start"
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

const formatPaymentStatusLabel = (status?: PaymentStatus): string => {
    switch (status) {
        case "succeeded":
            return "Confirmed";
        case "failed":
            return "Rejected";
        case "pending":
            return "Pending";
        default:
            return "N/A";
    }
};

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

const formatCashStatusLabel = (
    cashStatus: SettlementStatus,
    paymentStatus?: PaymentStatus
): string => {
    if (cashStatus === "received") return "Cash Received";
    if (cashStatus === "cancelled") return "Cancelled";
    if (paymentStatus !== "succeeded") return "Unverified";
    return "Pending COD";
};

/**
 * Validates and normalizes raw export query parameters into a strictly typed filter object.
 */
export const normalizeOrderExportFilters = (
    raw: IOrderExportFilters = {}
): INormalizedOrderExportFilters => {
    const scopeInput = raw.scope?.trim().toLowerCase() || "confirmed";
    if (!ORDER_EXPORT_SCOPES.includes(scopeInput as OrderExportScope)) {
        throw new AppError(
            `Invalid scope filter. Allowed values: ${ORDER_EXPORT_SCOPES.join(", ")}`,
            400
        );
    }
    const scope = scopeInput as OrderExportScope;

    const statusInput = raw.status?.trim() || "all";
    const status =
        statusInput.toLowerCase() === "all" ? "all" : (statusInput as OrderStatus);
    if (status !== "all" && !ORDER_STATUSES.includes(status)) {
        throw new AppError(
            `Invalid status filter. Allowed values: all, ${ORDER_STATUSES.join(", ")}`,
            400
        );
    }

    const paymentStatusInput = raw.paymentStatus?.trim().toLowerCase() || "all";
    if (
        paymentStatusInput !== "all" &&
        !PAYMENT_STATUSES.includes(paymentStatusInput as PaymentStatus)
    ) {
        throw new AppError(
            `Invalid paymentStatus filter. Allowed values: all, ${PAYMENT_STATUSES.join(", ")}`,
            400
        );
    }
    const paymentStatus = paymentStatusInput as "all" | PaymentStatus;

    const paymentMethodInput = raw.paymentMethod?.trim().toLowerCase() || "all";
    if (
        !ORDER_EXPORT_PAYMENT_METHODS.includes(
            paymentMethodInput as OrderExportPaymentMethod
        )
    ) {
        throw new AppError(
            `Invalid paymentMethod filter. Allowed values: ${ORDER_EXPORT_PAYMENT_METHODS.join(", ")}`,
            400
        );
    }
    const paymentMethod = paymentMethodInput as OrderExportPaymentMethod;

    const settlementStatusInput = raw.settlementStatus?.trim().toLowerCase() || "all";
    if (
        !ORDER_EXPORT_SETTLEMENT_STATUSES.includes(
            settlementStatusInput as OrderExportSettlementStatus
        )
    ) {
        throw new AppError(
            `Invalid settlementStatus filter. Allowed values: ${ORDER_EXPORT_SETTLEMENT_STATUSES.join(", ")}`,
            400
        );
    }
    const settlementStatus = settlementStatusInput as OrderExportSettlementStatus;

    // Guard against contradictory filter combinations
    if (scope === "confirmed" && status === "Cancelled") {
        throw new AppError(
            "Cancelled orders cannot be exported under the 'confirmed' scope. Switch scope to 'all'.",
            400
        );
    }

    if (scope === "confirmed" && (paymentStatus === "pending" || paymentStatus === "failed")) {
        throw new AppError(
            "Only confirmed payments are included under the 'confirmed' scope. Switch scope to 'all'.",
            400
        );
    }

    if (
        settlementStatus !== "all" &&
        (status === "Cancelled" || paymentStatus === "pending" || paymentStatus === "failed")
    ) {
        throw new AppError(
            "Cash settlement filters only apply to confirmed, non-cancelled orders.",
            400
        );
    }

    const startDate = raw.startDate?.trim()
        ? parseExportDate(raw.startDate, "startDate", "start")
        : undefined;
    const endDate = raw.endDate?.trim()
        ? parseExportDate(raw.endDate, "endDate", "end")
        : undefined;

    if (startDate && endDate && startDate > endDate) {
        throw new AppError("startDate cannot be after endDate", 400);
    }

    return {
        scope,
        status,
        paymentStatus,
        paymentMethod,
        settlementStatus,
        startDate,
        endDate,
    };
};

/**
 * Builds the MongoDB filter query from normalized export filters using `$and`
 * so settlement `$or` predicates never collide with other query conditions.
 */
export const buildOrderExportQuery = (
    filters: INormalizedOrderExportFilters
): Record<string, unknown> => {
    const andConditions: Record<string, unknown>[] = [];

    if (filters.scope === "confirmed") {
        andConditions.push({
            orderStatus: { $ne: "Cancelled" },
            "paymentInfo.status": "succeeded",
        });
    }

    if (filters.status !== "all") {
        andConditions.push({ orderStatus: filters.status });
    }

    if (filters.paymentStatus !== "all") {
        andConditions.push({ "paymentInfo.status": filters.paymentStatus });
    }

    if (filters.paymentMethod === "cod") {
        andConditions.push({ "paymentInfo.id": COD_PAYMENT_ID_REGEX });
    } else if (filters.paymentMethod === "online") {
        andConditions.push({ "paymentInfo.id": { $not: COD_PAYMENT_ID_REGEX } });
    }

    if (filters.settlementStatus !== "all") {
        andConditions.push(buildSettlementStatusMatch(filters.settlementStatus));
    }

    if (filters.startDate || filters.endDate) {
        const createdAtFilter: Record<string, Date> = {};
        if (filters.startDate) createdAtFilter.$gte = filters.startDate;
        if (filters.endDate) createdAtFilter.$lte = filters.endDate;
        andConditions.push({ createdAt: createdAtFilter });
    }

    if (andConditions.length === 0) return {};
    if (andConditions.length === 1) return andConditions[0];
    return { $and: andConditions };
};

export const transformOrderToExportRow = (order: LeanExportOrder): OrderExportRow => {
    const isCod = isCodPaymentId(order.paymentInfo?.id);
    const cashStatus = getEffectiveSettlementStatus(order);
    const settlementMethod = getEffectiveSettlementMethod(order);

    const settledDateRaw =
        cashStatus === "received"
            ? order.settlementInfo?.receivedAt || order.paidAt || order.deliveredAt
            : undefined;

    return {
        "Order ID": sanitizeSpreadsheetCell(order.orderCode || "N/A"),
        Date: formatDateCell(order.createdAt),
        "Customer Name": sanitizeSpreadsheetCell(order.user?.fullName || "Guest"),
        "Customer Email": sanitizeSpreadsheetCell(order.user?.email || "N/A"),
        Phone: sanitizeSpreadsheetCell(order.shippingInfo?.phoneNo || "N/A"),
        "Total Price": order.totalPrice ?? 0,
        "Order Confirmation": sanitizeSpreadsheetCell(
            formatPaymentStatusLabel(order.paymentInfo?.status)
        ),
        "Order Status": sanitizeSpreadsheetCell(order.orderStatus || "N/A"),
        "Payment Method": isCod ? "Cash on Delivery" : "Online Transfer",
        "Settlement Type": sanitizeSpreadsheetCell(formatSettlementTypeLabel(settlementMethod, isCod)),
        "Cash Status": formatCashStatusLabel(cashStatus, order.paymentInfo?.status),
        "Settled Date": formatDateCell(settledDateRaw),
        "Settlement Ref": sanitizeSpreadsheetCell(order.settlementInfo?.reference || ""),
        Courier: sanitizeSpreadsheetCell(order.trackingInfo?.courierName || ""),
        "Tracking Number": sanitizeSpreadsheetCell(order.trackingInfo?.trackingNumber || ""),
        Address: sanitizeSpreadsheetCell(order.shippingInfo?.address || "N/A"),
        City: sanitizeSpreadsheetCell(order.shippingInfo?.city || "N/A"),
    };
};

/**
 * Returns a streaming MongoDB cursor and an async row generator for low-memory Excel export.
 */
export const getOrderExportSource = (rawFilters: IOrderExportFilters = {}) => {
    const filters = normalizeOrderExportFilters(rawFilters);
    const query = buildOrderExportQuery(filters);

    const mongooseCursor = Order.find(query)
        .select(
            "orderCode user totalPrice orderStatus paymentInfo.id paymentInfo.status paidAt deliveredAt settlementInfo trackingInfo shippingInfo.address shippingInfo.city shippingInfo.phoneNo createdAt"
        )
        .populate("user", "fullName email")
        .sort({ createdAt: -1 })
        .lean()
        .cursor({ batchSize: 1000 });

    async function* generateRows(): AsyncGenerator<OrderExportRow, void, unknown> {
        try {
            for await (const order of mongooseCursor) {
                yield transformOrderToExportRow(order as unknown as LeanExportOrder);
            }
        } finally {
            await mongooseCursor.close().catch(() => {
                // Ignore close errors if cursor is already closed
            });
        }
    }

    return {
        filters,
        rows: generateRows(),
        closeCursor: () => mongooseCursor.close(),
    };
};
