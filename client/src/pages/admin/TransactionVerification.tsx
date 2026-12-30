import { useState, useMemo, useCallback } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
    useBulkSettleCodOrdersMutation,
    useGetAllOrdersAdminQuery,
    useSettleCodOrderMutation,
    useVerifyPaymentMutation,
} from "@/features/orders/orderApiSlice";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CreditCard, AlertCircle, ArrowLeft, Focus, X } from "lucide-react";
import { toast } from "sonner";

import { TransactionFilterHeader } from "./components/transactionVerification/TransactionFilterHeader";
import { TransactionCard } from "./components/transactionVerification/TransactionCard";
import { RejectReasonModal } from "./components/transactionVerification/RejectReasonModal";
import { SlipImageModal } from "./components/transactionVerification/SlipImageModal";
import { OrderDetailModal } from "./components/transactionVerification/OrderDetailModal";
import { OrderFilterSummaryBar } from "./components/shared/OrderFilterSummaryBar";
import { BulkSettleActionBar } from "./components/transactionVerification/BulkSettleActionBar";
import {
    SettleCodModal,
    type SettleCodSubmitPayload,
} from "./components/transactionVerification/SettleCodModal";
import Pagination from "@/components/common/Pagination";
import { useDebounce } from "@/hooks/useDebounce";
import type {
    IAdminOrder,
    IGetAllOrdersAdminParams,
    PaymentMethodFilter,
    SettlementStatusFilter,
} from "@/types/order.types";
import { getApiErrorMessage } from "@/utils/errorHelpers";
import {
    DEFAULT_MANAGE_ORDERS_PATH,
    deriveTransactionViewTab,
    formatAdminOrderCode,
    isCodOrderSettleable,
    parseManageOrdersReturnPath,
    type ManageOrdersLocationState,
    type OrderStatusFilter,
    type TransactionStatusFilter,
    type TransactionViewTab,
} from "@/utils/orderHelpers";
import {
    formatDateRangeLabel,
    sanitizeDateParam,
    toLocalEndOfDayIso,
    toLocalStartOfDayIso,
    type DateRangeValue,
} from "@/utils/dateFilter";

const VALID_PAYMENT_METHODS: readonly PaymentMethodFilter[] = ["all", "cod", "online"];
const VALID_ORDER_STATUSES: readonly OrderStatusFilter[] = [
    "all",
    "Processing",
    "Shipped",
    "Delivered",
    "Cancelled",
];
const VALID_STATUSES: readonly TransactionStatusFilter[] = [
    "all",
    "pending",
    "succeeded",
    "failed",
];
const VALID_SETTLEMENT_FILTERS: readonly SettlementStatusFilter[] = [
    "all",
    "received",
    "pending",
];
const VALID_LIMITS = [10, 20, 50] as const;

const clearFocusParams = (params: URLSearchParams) => {
    params.delete("orderId");
    params.delete("returnTo");
};

const TransactionVerification = () => {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const focusedOrderId = searchParams.get("orderId")?.trim() || "";
    const explicitReturnTo = parseManageOrdersReturnPath(searchParams.get("returnTo"));
    const backToOrdersUrl = explicitReturnTo ?? DEFAULT_MANAGE_ORDERS_PATH;

    const rawStatus = searchParams.get("status") as TransactionStatusFilter | null;
    const filterStatus: TransactionStatusFilter =
        rawStatus && VALID_STATUSES.includes(rawStatus) ? rawStatus : "pending";

    const rawPaymentMethod = searchParams.get("paymentMethod") as PaymentMethodFilter | null;
    const paymentMethod: PaymentMethodFilter =
        rawPaymentMethod && VALID_PAYMENT_METHODS.includes(rawPaymentMethod)
            ? rawPaymentMethod
            : "all";

    const rawOrderStatus = searchParams.get("orderStatus") as OrderStatusFilter | null;
    const orderStatus: OrderStatusFilter =
        rawOrderStatus && VALID_ORDER_STATUSES.includes(rawOrderStatus)
            ? rawOrderStatus
            : "all";

    const rawSettlementStatus = searchParams.get(
        "settlementStatus"
    ) as SettlementStatusFilter | null;
    const settlementStatus: SettlementStatusFilter =
        rawSettlementStatus && VALID_SETTLEMENT_FILTERS.includes(rawSettlementStatus)
            ? rawSettlementStatus
            : "all";

    const activeTab = useMemo(
        () => deriveTransactionViewTab(filterStatus, settlementStatus),
        [filterStatus, settlementStatus]
    );

    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const rawLimit = Number(searchParams.get("limit")) || 20;
    const limit = VALID_LIMITS.includes(rawLimit as (typeof VALID_LIMITS)[number])
        ? rawLimit
        : 20;
    const searchTerm = searchParams.get("keyword") || "";

    const rawStartDate = sanitizeDateParam(searchParams.get("startDate"));
    const rawEndDate = sanitizeDateParam(searchParams.get("endDate"));
    const [startDate, endDate] =
        rawStartDate && rawEndDate && rawStartDate > rawEndDate
            ? [rawEndDate, rawStartDate]
            : [rawStartDate, rawEndDate];

    const debouncedSearchTerm = useDebounce(searchTerm, 300);
    const effectiveKeyword = searchTerm.trim() ? debouncedSearchTerm.trim() : "";

    const startDateIso = useMemo(
        () => (startDate ? toLocalStartOfDayIso(startDate) : undefined),
        [startDate]
    );
    const endDateIso = useMemo(
        () => (endDate ? toLocalEndOfDayIso(endDate) : undefined),
        [endDate]
    );
    const dateRangeLabel = useMemo(
        () => formatDateRangeLabel(startDate, endDate),
        [startDate, endDate]
    );

    const [selectedOrderMap, setSelectedOrderMap] = useState<Map<string, IAdminOrder>>(
        () => new Map()
    );
    const [settleModalOrders, setSettleModalOrders] = useState<IAdminOrder[] | null>(null);

    const clearSelection = useCallback(() => {
        setSelectedOrderMap(new Map());
    }, []);

    const clearFocusedOrder = useCallback(() => {
        setSearchParams(
            (prev) => {
                if (!prev.has("orderId") && !prev.has("returnTo")) return prev;
                const next = new URLSearchParams(prev);
                clearFocusParams(next);
                return next;
            },
            { replace: true }
        );
    }, [setSearchParams]);

    const returnToOrdersOrClearFocus = useCallback(
        (orderId: string) => {
            if (focusedOrderId !== orderId) return;
            if (explicitReturnTo) {
                navigate(explicitReturnTo, {
                    state: { highlightOrderId: orderId } satisfies ManageOrdersLocationState,
                });
                return;
            }
            clearFocusedOrder();
        },
        [focusedOrderId, explicitReturnTo, navigate, clearFocusedOrder]
    );

    const handleSearchChange = useCallback(
        (value: string) => {
            setSearchParams(
                (prev) => {
                    const next = new URLSearchParams(prev);
                    clearFocusParams(next);
                    if (value) {
                        next.set("keyword", value);
                    } else {
                        next.delete("keyword");
                    }
                    next.set("page", "1");
                    return next;
                },
                { replace: true }
            );
        },
        [setSearchParams]
    );

    const handleTabChange = useCallback(
        (nextTab: Exclude<TransactionViewTab, "confirmed">) => {
            clearSelection();
            setSearchParams(
                (prev) => {
                    const next = new URLSearchParams(prev);
                    clearFocusParams(next);
                    next.delete("status");
                    next.delete("settlementStatus");

                    switch (nextTab) {
                        case "waiting_cod_cash":
                            next.set("status", "succeeded");
                            next.set("settlementStatus", "pending");
                            if (next.get("paymentMethod") === "online") {
                                next.delete("paymentMethod");
                            }
                            if (next.get("orderStatus") === "Cancelled") {
                                next.delete("orderStatus");
                            }
                            break;
                        case "money_received":
                            next.set("status", "succeeded");
                            next.set("settlementStatus", "received");
                            if (next.get("orderStatus") === "Cancelled") {
                                next.delete("orderStatus");
                            }
                            break;
                        case "rejected":
                            next.set("status", "failed");
                            break;
                        case "all":
                            next.set("status", "all");
                            break;
                        case "waiting_approval":
                        default:
                            break;
                    }

                    next.set("page", "1");
                    return next;
                },
                { replace: true }
            );
        },
        [setSearchParams, clearSelection]
    );

    const handleQuickSettlementFilter = useCallback(
        (nextSettlement: SettlementStatusFilter) => {
            if (nextSettlement === "received") {
                handleTabChange("money_received");
            } else if (nextSettlement === "pending") {
                handleTabChange("waiting_cod_cash");
            } else {
                handleTabChange("all");
            }
        },
        [handleTabChange]
    );

    const handlePaymentMethodChange = useCallback(
        (method: PaymentMethodFilter) => {
            clearSelection();
            setSearchParams(
                (prev) => {
                    const next = new URLSearchParams(prev);
                    clearFocusParams(next);
                    if (method === "all") {
                        next.delete("paymentMethod");
                    } else {
                        next.set("paymentMethod", method);
                    }
                    next.set("page", "1");
                    return next;
                },
                { replace: true }
            );
        },
        [setSearchParams, clearSelection]
    );

    const handleOrderStatusChange = useCallback(
        (nextOrderStatus: OrderStatusFilter) => {
            clearSelection();
            setSearchParams(
                (prev) => {
                    const next = new URLSearchParams(prev);
                    clearFocusParams(next);
                    if (nextOrderStatus === "all") {
                        next.delete("orderStatus");
                    } else {
                        next.set("orderStatus", nextOrderStatus);
                        if (nextOrderStatus === "Cancelled" && next.has("settlementStatus")) {
                            next.delete("settlementStatus");
                            next.set("status", "all");
                        }
                    }
                    next.set("page", "1");
                    return next;
                },
                { replace: true }
            );
        },
        [setSearchParams, clearSelection]
    );

    const handleDateRangeChange = useCallback(
        ({ startDate: nextStart, endDate: nextEnd }: DateRangeValue) => {
            clearSelection();
            setSearchParams(
                (prev) => {
                    const next = new URLSearchParams(prev);
                    clearFocusParams(next);
                    if (nextStart) {
                        next.set("startDate", nextStart);
                    } else {
                        next.delete("startDate");
                    }
                    if (nextEnd) {
                        next.set("endDate", nextEnd);
                    } else {
                        next.delete("endDate");
                    }
                    next.set("page", "1");
                    return next;
                },
                { replace: true }
            );
        },
        [setSearchParams, clearSelection]
    );

    const handleLimitChange = useCallback(
        (nextLimit: number) => {
            setSearchParams(
                (prev) => {
                    const next = new URLSearchParams(prev);
                    clearFocusParams(next);
                    next.set("limit", String(nextLimit));
                    next.set("page", "1");
                    return next;
                },
                { replace: true }
            );
        },
        [setSearchParams]
    );

    const handlePageChange = useCallback(
        (nextPage: number) => {
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                next.set("page", String(nextPage));
                return next;
            });
        },
        [setSearchParams]
    );

    const handleResetFilters = useCallback(() => {
        clearSelection();
        setSearchParams(new URLSearchParams({ limit: String(limit), page: "1" }), {
            replace: true,
        });
    }, [setSearchParams, limit, clearSelection]);

    const queryParams = useMemo<IGetAllOrdersAdminParams>(() => {
        if (focusedOrderId) {
            return { keyword: focusedOrderId, limit: 1 };
        }
        return {
            page,
            limit,
            ...(effectiveKeyword ? { keyword: effectiveKeyword } : {}),
            ...(orderStatus !== "all" ? { status: orderStatus } : {}),
            ...(filterStatus !== "all" ? { paymentStatus: filterStatus } : {}),
            ...(paymentMethod !== "all" ? { paymentMethod } : {}),
            ...(settlementStatus !== "all" ? { settlementStatus } : {}),
            ...(startDateIso ? { startDate: startDateIso } : {}),
            ...(endDateIso ? { endDate: endDateIso } : {}),
        };
    }, [
        focusedOrderId,
        page,
        limit,
        effectiveKeyword,
        orderStatus,
        filterStatus,
        paymentMethod,
        settlementStatus,
        startDateIso,
        endDateIso,
    ]);

    const { data, isLoading, isFetching, isError, error } =
        useGetAllOrdersAdminQuery(queryParams);
    const [verifyPayment] = useVerifyPaymentMutation();
    const [settleCodOrder, { isLoading: isSettlingSingle }] = useSettleCodOrderMutation();
    const [bulkSettleCodOrders, { isLoading: isSettlingBulk }] =
        useBulkSettleCodOrdersMutation();
    const isSettling = isSettlingSingle || isSettlingBulk;

    const [verifyingOrderId, setVerifyingOrderId] = useState<string | null>(null);
    const [selectedOrderForReject, setSelectedOrderForReject] = useState<IAdminOrder | null>(null);
    const [rejectionReason, setRejectionReason] = useState("");
    const [previewSlipUrl, setPreviewSlipUrl] = useState<string | null>(null);
    const [selectedOrderForDetails, setSelectedOrderForDetails] = useState<IAdminOrder | null>(
        null
    );

    const orders = useMemo(() => data?.orders || [], [data?.orders]);

    const displayedOrders = useMemo(() => {
        if (focusedOrderId) {
            return orders.filter((order) => order._id === focusedOrderId);
        }
        return orders;
    }, [orders, focusedOrderId]);

    const settleableOnPage = useMemo(
        () => displayedOrders.filter((order) => isCodOrderSettleable(order)),
        [displayedOrders]
    );

    const allOnPageSelected = useMemo(
        () =>
            settleableOnPage.length > 0 &&
            settleableOnPage.every((order) => selectedOrderMap.has(order._id)),
        [settleableOnPage, selectedOrderMap]
    );

    const selectedOrdersList = useMemo(
        () => Array.from(selectedOrderMap.values()),
        [selectedOrderMap]
    );

    const selectedTotalAmount = useMemo(
        () => selectedOrdersList.reduce((sum, order) => sum + (order.totalPrice || 0), 0),
        [selectedOrdersList]
    );

    const handleToggleSelectOrder = useCallback((order: IAdminOrder) => {
        setSelectedOrderMap((prev) => {
            const next = new Map(prev);
            if (next.has(order._id)) {
                next.delete(order._id);
            } else {
                next.set(order._id, order);
            }
            return next;
        });
    }, []);

    const handleToggleSelectAllOnPage = useCallback(() => {
        setSelectedOrderMap((prev) => {
            const next = new Map(prev);
            const allSelected =
                settleableOnPage.length > 0 &&
                settleableOnPage.every((order) => next.has(order._id));
            if (allSelected) {
                settleableOnPage.forEach((order) => next.delete(order._id));
            } else {
                settleableOnPage.forEach((order) => next.set(order._id, order));
            }
            return next;
        });
    }, [settleableOnPage]);

    const handleOpenSingleSettle = useCallback((order: IAdminOrder) => {
        setSettleModalOrders([order]);
    }, []);

    const handleOpenBulkSettle = useCallback(() => {
        if (selectedOrdersList.length === 0) return;
        setSettleModalOrders(selectedOrdersList);
    }, [selectedOrdersList]);

    const handleConfirmSettle = useCallback(
        async (payload: SettleCodSubmitPayload) => {
            if (!settleModalOrders || settleModalOrders.length === 0) return;

            try {
                if (settleModalOrders.length === 1) {
                    const target = settleModalOrders[0];
                    await settleCodOrder({ id: target._id, ...payload }).unwrap();
                    toast.success(
                        `Marked cash received for ${formatAdminOrderCode(
                            target.orderCode,
                            target._id
                        )}`
                    );
                    setSelectedOrderMap((prev) => {
                        if (!prev.has(target._id)) return prev;
                        const next = new Map(prev);
                        next.delete(target._id);
                        return next;
                    });
                    setSettleModalOrders(null);
                    returnToOrdersOrClearFocus(target._id);
                    return;
                } else {
                    const orderIds = settleModalOrders.map((order) => order._id);
                    const result = await bulkSettleCodOrders({
                        orderIds,
                        ...payload,
                    }).unwrap();
                    toast.success(
                        `Marked cash received for ${result.settledCount} COD orders`
                    );
                    clearSelection();
                }
                setSettleModalOrders(null);
            } catch (err: unknown) {
                toast.error(
                    getApiErrorMessage(err, "Could not save cash payment. Please try again.")
                );
            }
        },
        [
            settleModalOrders,
            settleCodOrder,
            bulkSettleCodOrders,
            clearSelection,
            returnToOrdersOrClearFocus,
        ]
    );

    const totalTransactions = data?.total || 0;
    const totalAmount = data?.totalAmount || 0;
    const confirmedAmount = data?.confirmedAmount;
    const confirmedCount = data?.confirmedCount;
    const receivedAmount = data?.receivedAmount;
    const receivedCount = data?.receivedCount;
    const pendingCodAmount = data?.pendingCodAmount;
    const pendingCodCount = data?.pendingCodCount;
    const totalPages = data?.totalPages || 1;

    const hasSearchOrSubFilters = Boolean(
        searchTerm.trim() ||
            paymentMethod !== "all" ||
            orderStatus !== "all" ||
            startDate ||
            endDate
    );

    const hasActiveFilters = Boolean(
        hasSearchOrSubFilters ||
            filterStatus !== "pending" ||
            settlementStatus !== "all"
    );

    const startItem = totalTransactions > 0 ? (page - 1) * limit + 1 : 0;
    const endItem = Math.min(page * limit, totalTransactions);

    const handleApprove = useCallback(
        async (orderId: string) => {
            try {
                setVerifyingOrderId(orderId);
                await verifyPayment({ id: orderId, paymentStatus: "succeeded" }).unwrap();
                toast.success("Order approved!");
                returnToOrdersOrClearFocus(orderId);
            } catch (err: unknown) {
                toast.error(getApiErrorMessage(err, "Could not approve order. Please try again."));
            } finally {
                setVerifyingOrderId(null);
            }
        },
        [verifyPayment, returnToOrdersOrClearFocus]
    );

    const handleRejectSubmit = useCallback(async () => {
        if (!selectedOrderForReject) return;

        const cleanReason = rejectionReason.trim();
        if (!cleanReason) {
            toast.error("Please write a reason for rejection");
            return;
        }

        const rejectedOrderId = selectedOrderForReject._id;

        try {
            setVerifyingOrderId(rejectedOrderId);
            await verifyPayment({
                id: rejectedOrderId,
                paymentStatus: "failed",
                rejectionReason: cleanReason,
            }).unwrap();

            toast.success("Order rejected and email sent to the customer.");
            setSelectedOrderForReject(null);
            setRejectionReason("");
            returnToOrdersOrClearFocus(rejectedOrderId);
        } catch (err: unknown) {
            toast.error(getApiErrorMessage(err, "Could not reject order. Please try again."));
        } finally {
            setVerifyingOrderId(null);
        }
    }, [selectedOrderForReject, rejectionReason, verifyPayment, returnToOrdersOrClearFocus]);

    const handleCloseRejectModal = useCallback(() => {
        if (verifyingOrderId) return;
        setSelectedOrderForReject(null);
        setRejectionReason("");
    }, [verifyingOrderId]);

    if (isLoading) {
        return (
            <div className="space-y-6 p-6 max-w-7xl mx-auto">
                <Skeleton className="h-10 w-64 bg-slate-800/60 rounded-xl" />
                <Skeleton className="h-32 w-full bg-slate-800/60 rounded-2xl" />
                <Skeleton className="h-48 w-full bg-slate-800/60 rounded-2xl" />
            </div>
        );
    }

    if (isError) {
        return (
            <div className="p-12 text-center text-rose-400 flex flex-col items-center gap-3 bg-slate-900/50 rounded-2xl border border-slate-800 max-w-7xl mx-auto mt-6">
                <AlertCircle className="size-10" />
                <p className="text-base font-medium">
                    {getApiErrorMessage(
                        error,
                        "Could not load transactions right now. Please try again."
                    )}
                </p>
            </div>
        );
    }

    const focusedOrder = focusedOrderId
        ? displayedOrders.find((order) => order._id === focusedOrderId)
        : undefined;

    const emptyStateDescription = focusedOrderId
        ? "The selected order could not be found."
        : !hasSearchOrSubFilters && activeTab === "waiting_approval"
          ? "All caught up! No orders are waiting for approval right now."
          : !hasSearchOrSubFilters && activeTab === "waiting_cod_cash"
            ? "No COD orders are waiting for cash right now."
            : "No transactions match your current search or filter.";

    return (
        <div className="space-y-5 p-6 text-slate-100 max-w-7xl mx-auto">
            <div>
                <h1 className="text-3xl font-extrabold tracking-tight text-white">
                    Transactions
                </h1>
                <p className="text-slate-400 mt-1 text-sm">
                    Check payment slips, confirm Cash on Delivery orders, and record COD cash received.
                </p>
            </div>

            <TransactionFilterHeader
                searchTerm={searchTerm}
                onSearchChange={handleSearchChange}
                activeTab={activeTab}
                onTabChange={handleTabChange}
                paymentMethod={paymentMethod}
                onPaymentMethodChange={handlePaymentMethodChange}
                orderStatus={orderStatus}
                onOrderStatusChange={handleOrderStatusChange}
                startDate={startDate}
                endDate={endDate}
                onDateRangeChange={handleDateRangeChange}
                limit={limit}
                onLimitChange={handleLimitChange}
                hasActiveFilters={hasActiveFilters}
                onResetFilters={handleResetFilters}
            />

            {focusedOrderId ? (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-200">
                    <div className="flex items-center gap-2.5 text-xs sm:text-sm min-w-0">
                        <Focus className="size-4 text-amber-400 shrink-0" />
                        <span className="truncate">
                            Showing order{" "}
                            <span className="font-mono font-bold text-white">
                                {formatAdminOrderCode(focusedOrder?.orderCode, focusedOrderId)}
                            </span>{" "}
                            from Manage Orders
                        </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className="border-amber-500/30 bg-slate-950/60 text-slate-200 hover:bg-slate-900 hover:text-white rounded-xl gap-1.5 text-xs"
                        >
                            <Link
                                to={backToOrdersUrl}
                                state={
                                    { highlightOrderId: focusedOrderId } satisfies ManageOrdersLocationState
                                }
                            >
                                <ArrowLeft className="size-3.5" /> Back to Orders
                            </Link>
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={clearFocusedOrder}
                            className="text-amber-300 hover:text-white hover:bg-amber-500/20 rounded-xl gap-1.5 text-xs cursor-pointer"
                        >
                            <X className="size-3.5" /> View All Transactions
                        </Button>
                    </div>
                </div>
            ) : (
                <>
                    <OrderFilterSummaryBar
                        totalCount={totalTransactions}
                        itemLabel={{ singular: "transaction", plural: "transactions" }}
                        totalAmount={totalAmount}
                        confirmedAmount={confirmedAmount}
                        confirmedCount={confirmedCount}
                        receivedAmount={receivedAmount}
                        receivedCount={receivedCount}
                        pendingCodAmount={pendingCodAmount}
                        pendingCodCount={pendingCodCount}
                        showConfirmedBreakdown={
                            filterStatus !== "pending" &&
                            filterStatus !== "failed" &&
                            orderStatus !== "Cancelled"
                        }
                        activeSettlementFilter={settlementStatus}
                        onSelectSettlementFilter={handleQuickSettlementFilter}
                        dateRangeLabel={dateRangeLabel}
                        hasActiveFilters={hasActiveFilters}
                        onResetFilters={handleResetFilters}
                        showResetButton={false}
                        isFetching={isFetching}
                    />

                    <BulkSettleActionBar
                        settleableOnPageCount={settleableOnPage.length}
                        selectedCount={selectedOrdersList.length}
                        selectedTotalAmount={selectedTotalAmount}
                        allOnPageSelected={allOnPageSelected}
                        onToggleSelectAllOnPage={handleToggleSelectAllOnPage}
                        onClearSelection={clearSelection}
                        onOpenBulkSettle={handleOpenBulkSettle}
                        showIdleHelper={settlementStatus === "pending"}
                    />
                </>
            )}

            {isFetching ? (
                <div className="space-y-4">
                    <Skeleton className="h-44 w-full bg-slate-800/60 rounded-2xl animate-pulse" />
                    <Skeleton className="h-44 w-full bg-slate-800/60 rounded-2xl animate-pulse" />
                </div>
            ) : displayedOrders.length === 0 ? (
                <Card className="p-12 text-center text-slate-400 bg-slate-900/40 border-slate-800 rounded-2xl">
                    <CreditCard className="size-12 mx-auto mb-3 text-slate-600" />
                    <p className="text-lg font-semibold text-slate-200">No transactions found</p>
                    <p className="text-sm text-slate-400 mt-1">{emptyStateDescription}</p>
                    {focusedOrderId ? (
                        <div className="mt-4">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={clearFocusedOrder}
                                className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 rounded-xl text-xs cursor-pointer"
                            >
                                View All Transactions
                            </Button>
                        </div>
                    ) : (
                        hasActiveFilters && (
                            <div className="mt-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleResetFilters}
                                    className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 rounded-xl text-xs cursor-pointer"
                                >
                                    Reset Filters
                                </Button>
                            </div>
                        )
                    )}
                </Card>
            ) : (
                <div className="space-y-4">
                    {displayedOrders.map((order) => (
                        <TransactionCard
                            key={order._id}
                            order={order}
                            isVerifying={verifyingOrderId === order._id}
                            isHighlighted={order._id === focusedOrderId}
                            isSelected={selectedOrderMap.has(order._id)}
                            onToggleSelect={handleToggleSelectOrder}
                            onApprove={handleApprove}
                            onRejectClick={setSelectedOrderForReject}
                            onSettleCodClick={handleOpenSingleSettle}
                            onPreviewSlip={setPreviewSlipUrl}
                            onViewDetails={setSelectedOrderForDetails}
                        />
                    ))}
                </div>
            )}

            {/* Pagination Footer Section */}
            {!focusedOrderId && !isLoading && totalTransactions > 0 && (
                <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="text-xs font-medium text-slate-400">
                        Showing <span className="text-white font-bold">{startItem}</span> to{" "}
                        <span className="text-white font-bold">{endItem}</span> of{" "}
                        <span className="text-white font-bold">{totalTransactions}</span>{" "}
                        {totalTransactions === 1 ? "transaction" : "transactions"}
                    </div>

                    <Pagination
                        currentPage={page}
                        totalPages={totalPages}
                        onPageChange={handlePageChange}
                    />
                </div>
            )}

            {selectedOrderForReject && (
                <RejectReasonModal
                    isOpen={!!selectedOrderForReject}
                    order={selectedOrderForReject}
                    rejectionReason={rejectionReason}
                    onReasonChange={setRejectionReason}
                    isVerifying={verifyingOrderId === selectedOrderForReject._id}
                    onSubmit={handleRejectSubmit}
                    onClose={handleCloseRejectModal}
                />
            )}

            {settleModalOrders && settleModalOrders.length > 0 && (
                <SettleCodModal
                    key={settleModalOrders.map((o) => o._id).join(",")}
                    orders={settleModalOrders}
                    isOpen={true}
                    isSettling={isSettling}
                    onClose={() => setSettleModalOrders(null)}
                    onConfirm={handleConfirmSettle}
                />
            )}

            {previewSlipUrl && (
                <SlipImageModal
                    imageUrl={previewSlipUrl}
                    isOpen={!!previewSlipUrl}
                    onClose={() => setPreviewSlipUrl(null)}
                />
            )}

            {selectedOrderForDetails && (
                <OrderDetailModal
                    order={selectedOrderForDetails}
                    isOpen={!!selectedOrderForDetails}
                    onClose={() => setSelectedOrderForDetails(null)}
                    onPreviewSlip={setPreviewSlipUrl}
                />
            )}
        </div>
    );
};

export default TransactionVerification;
