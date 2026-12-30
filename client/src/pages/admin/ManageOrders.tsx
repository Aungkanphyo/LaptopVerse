import { useState, useCallback, useMemo, useEffect } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
    useGetAllOrdersAdminQuery,
    useUpdateOrderStatusAdminMutation,
} from "@/features/orders/orderApiSlice";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ShoppingBag, AlertCircle } from "lucide-react";
import { toast } from "sonner";

import { OrderCard } from "./components/manageOrders/OrderCard";
import { ManageOrdersFilterBar } from "./components/manageOrders/ManageOrdersFilterBar";
import { UpdateStatusModal } from "./components/manageOrders/UpdateStatusModal";
import { OrderDetailModal } from "./components/transactionVerification/OrderDetailModal";
import { OrderFilterSummaryBar } from "./components/shared/OrderFilterSummaryBar";
import Pagination from "@/components/common/Pagination";
import { useDebounce } from "@/hooks/useDebounce";
import type {
    CodSettlementInputType,
    IAdminOrder,
    OrderStatus,
} from "@/types/order.types";
import { getApiErrorMessage } from "@/utils/errorHelpers";
import type {
    ManageOrdersLocationState,
    OrderStatusFilter,
    PaymentStatusFilter,
} from "@/utils/orderHelpers";
import {
    formatDateRangeLabel,
    sanitizeDateParam,
    toLocalEndOfDayIso,
    toLocalStartOfDayIso,
    type DateRangeValue,
} from "@/utils/dateFilter";

const VALID_ORDER_STATUSES: readonly OrderStatusFilter[] = [
    "all",
    "Processing",
    "Shipped",
    "Delivered",
    "Cancelled",
];

const VALID_PAYMENT_FILTERS: readonly PaymentStatusFilter[] = [
    "all",
    "succeeded",
    "pending",
    "failed",
];

const VALID_LIMITS = [5, 10, 20, 50] as const;
const ORDER_HIGHLIGHT_DURATION_MS = 4000;

const ManageOrders = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const currentOrdersUrl = `${location.pathname}${location.search}`;
    const incomingHighlightOrderId =
        (location.state as ManageOrdersLocationState | null)?.highlightOrderId?.trim() || null;

    const [highlightedOrderId, setHighlightedOrderId] = useState<string | null>(
        () => incomingHighlightOrderId
    );
    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const rawLimit = Number(searchParams.get("limit")) || 10;
    const limit = VALID_LIMITS.includes(rawLimit as (typeof VALID_LIMITS)[number])
        ? rawLimit
        : 10;
    const keyword = searchParams.get("keyword") || "";

    const rawStatus = searchParams.get("status") || "all";
    const filterStatus: OrderStatusFilter = VALID_ORDER_STATUSES.includes(
        rawStatus as OrderStatusFilter
    )
        ? (rawStatus as OrderStatusFilter)
        : "all";

    const rawPaymentStatus = searchParams.get("paymentStatus") || "all";
    const filterPaymentStatus: PaymentStatusFilter = VALID_PAYMENT_FILTERS.includes(
        rawPaymentStatus as PaymentStatusFilter
    )
        ? (rawPaymentStatus as PaymentStatusFilter)
        : "all";

    const rawStartDate = sanitizeDateParam(searchParams.get("startDate"));
    const rawEndDate = sanitizeDateParam(searchParams.get("endDate"));
    const [startDate, endDate] =
        rawStartDate && rawEndDate && rawStartDate > rawEndDate
            ? [rawEndDate, rawStartDate]
            : [rawStartDate, rawEndDate];

    const debouncedKeyword = useDebounce(keyword, 300);
    const effectiveKeyword = keyword.trim() ? debouncedKeyword.trim() : "";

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

    const { data, isLoading, isFetching, isError, error } = useGetAllOrdersAdminQuery({
        page,
        limit,
        keyword: effectiveKeyword || undefined,
        status: filterStatus === "all" ? undefined : filterStatus,
        paymentStatus: filterPaymentStatus === "all" ? undefined : filterPaymentStatus,
        startDate: startDateIso,
        endDate: endDateIso,
    });
    const [updateOrderStatus, { isLoading: isUpdating }] = useUpdateOrderStatusAdminMutation();

    const [selectedOrderForStatus, setSelectedOrderForStatus] = useState<IAdminOrder | null>(null);
    const [selectedOrderForDetails, setSelectedOrderForDetails] = useState<IAdminOrder | null>(
        null
    );

    useEffect(() => {
        if (!incomingHighlightOrderId) return;
        navigate(currentOrdersUrl, { replace: true, state: null });
    }, [incomingHighlightOrderId, currentOrdersUrl, navigate]);

    useEffect(() => {
        if (isLoading || isFetching || !highlightedOrderId) return;
        const timerId = window.setTimeout(() => {
            setHighlightedOrderId(null);
        }, ORDER_HIGHLIGHT_DURATION_MS);
        return () => window.clearTimeout(timerId);
    }, [isLoading, isFetching, highlightedOrderId]);

    const handleSearchChange = useCallback(
        (value: string) => {
            setHighlightedOrderId(null);
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                if (value) {
                    next.set("keyword", value);
                } else {
                    next.delete("keyword");
                }
                next.set("page", "1");
                return next;
            });
        },
        [setSearchParams]
    );

    const handleStatusFilter = useCallback(
        (status: OrderStatusFilter) => {
            setHighlightedOrderId(null);
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                if (status === "all") {
                    next.delete("status");
                } else {
                    next.set("status", status);
                }
                next.set("page", "1");
                return next;
            });
        },
        [setSearchParams]
    );

    const handlePaymentStatusChange = useCallback(
        (paymentStatus: PaymentStatusFilter) => {
            setHighlightedOrderId(null);
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                if (paymentStatus === "all") {
                    next.delete("paymentStatus");
                } else {
                    next.set("paymentStatus", paymentStatus);
                }
                next.set("page", "1");
                return next;
            });
        },
        [setSearchParams]
    );

    const handleDateRangeChange = useCallback(
        ({ startDate: nextStart, endDate: nextEnd }: DateRangeValue) => {
            setHighlightedOrderId(null);
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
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
            });
        },
        [setSearchParams]
    );

    const handleLimitChange = useCallback(
        (newLimit: number) => {
            setHighlightedOrderId(null);
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                next.set("limit", String(newLimit));
                next.set("page", "1");
                return next;
            });
        },
        [setSearchParams]
    );

    const handlePageChange = useCallback(
        (newPage: number) => {
            setHighlightedOrderId(null);
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                next.set("page", newPage.toString());
                return next;
            });
        },
        [setSearchParams]
    );

    const handleResetFilters = useCallback(() => {
        setHighlightedOrderId(null);
        setSearchParams(new URLSearchParams({ limit: String(limit), page: "1" }));
    }, [setSearchParams, limit]);

    const handleUpdateStatusSubmit = useCallback(
        async (payload: {
            id: string;
            status: OrderStatus;
            courierName?: string;
            trackingNumber?: string;
            cancellationReason?: string;
            codSettlementType?: CodSettlementInputType;
            settlementReference?: string;
            settlementNote?: string;
        }) => {
            try {
                await updateOrderStatus(payload).unwrap();
                const upfrontNote =
                    payload.status === "Shipped" && payload.codSettlementType === "cod_upfront"
                        ? " (COD cash marked as received)"
                        : "";
                toast.success(`Order updated to ${payload.status}${upfrontNote}`);
                setSelectedOrderForStatus(null);
            } catch (err: unknown) {
                toast.error(getApiErrorMessage(err, "Could not update order status"));
            }
        },
        [updateOrderStatus]
    );

    const orders = useMemo(() => data?.orders || [], [data?.orders]);
    const totalOrders = data?.total || 0;
    const totalAmount = data?.totalAmount || 0;
    const confirmedAmount = data?.confirmedAmount;
    const confirmedCount = data?.confirmedCount;
    const totalPages = data?.totalPages || 1;

    const hasActiveFilters = Boolean(
        keyword.trim() ||
            filterStatus !== "all" ||
            filterPaymentStatus !== "all" ||
            startDate ||
            endDate
    );

    const startItem = totalOrders > 0 ? (page - 1) * limit + 1 : 0;
    const endItem = Math.min(page * limit, totalOrders);

    if (isLoading) {
        return (
            <div className="space-y-6 p-6 max-w-7xl mx-auto">
                <Skeleton className="h-10 w-64 bg-slate-800/60 rounded-xl" />
                <Skeleton className="h-32 w-full bg-slate-800/60 rounded-2xl" />
                <Skeleton className="h-44 w-full bg-slate-800/60 rounded-2xl" />
            </div>
        );
    }

    if (isError) {
        return (
            <div className="p-12 text-center text-rose-400 flex flex-col items-center gap-3 bg-slate-900/50 rounded-2xl border border-slate-800 max-w-7xl mx-auto mt-6">
                <AlertCircle className="size-10" />
                <p className="text-base font-medium">
                    {getApiErrorMessage(error, "Could not load orders right now. Please try again.")}
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-5 p-6 text-slate-100 max-w-7xl mx-auto">
            <div>
                <h1 className="text-3xl font-extrabold tracking-tight text-white">Manage Orders</h1>
                <p className="text-slate-400 mt-1 text-sm">
                    View customer orders and manage delivery progress from processing to delivery.
                </p>
            </div>

            {/* Delivery Stage & Search Filter Bar */}
            <ManageOrdersFilterBar
                keyword={keyword}
                filterStatus={filterStatus}
                paymentStatus={filterPaymentStatus}
                startDate={startDate}
                endDate={endDate}
                limit={limit}
                hasActiveFilters={hasActiveFilters}
                onSearchChange={handleSearchChange}
                onStatusChange={handleStatusFilter}
                onPaymentStatusChange={handlePaymentStatusChange}
                onDateRangeChange={handleDateRangeChange}
                onLimitChange={handleLimitChange}
                onResetFilters={handleResetFilters}
            />

            {/* Order Totals Summary Strip */}
            <OrderFilterSummaryBar
                totalCount={totalOrders}
                itemLabel={{ singular: "order", plural: "orders" }}
                totalAmount={totalAmount}
                confirmedAmount={confirmedAmount}
                confirmedCount={confirmedCount}
                showConfirmedBreakdown={
                    filterStatus !== "Cancelled" && filterPaymentStatus !== "failed"
                }
                dateRangeLabel={dateRangeLabel}
                hasActiveFilters={hasActiveFilters}
                onResetFilters={handleResetFilters}
                showResetButton={false}
                isFetching={isFetching}
            />

            {/* Order Cards List */}
            {isFetching ? (
                <div className="space-y-4">
                    {Array.from({ length: Math.min(limit, 5) }).map((_, i) => (
                        <Skeleton
                            key={i}
                            className="h-40 w-full bg-slate-800/60 rounded-2xl animate-pulse"
                        />
                    ))}
                </div>
            ) : orders.length === 0 ? (
                <Card className="p-12 text-center text-slate-400 bg-slate-900/40 border-slate-800 rounded-2xl">
                    <ShoppingBag className="size-12 mx-auto mb-3 text-slate-600" />
                    <p className="text-lg font-semibold text-slate-200">No orders found</p>
                    <p className="text-sm text-slate-400 mt-1">
                        {hasActiveFilters
                            ? "No orders match your current search or filter."
                            : "Customer orders will appear here once placed."}
                    </p>
                    {hasActiveFilters && (
                        <div className="mt-4">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={handleResetFilters}
                                className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 rounded-xl text-xs cursor-pointer"
                            >
                                Show All Orders
                            </Button>
                        </div>
                    )}
                </Card>
            ) : (
                <div className="space-y-4">
                    {orders.map((order) => (
                        <OrderCard
                            key={order._id}
                            order={order}
                            returnTo={currentOrdersUrl}
                            isHighlighted={order._id === highlightedOrderId}
                            onUpdateStatus={setSelectedOrderForStatus}
                            onViewDetails={setSelectedOrderForDetails}
                        />
                    ))}
                </div>
            )}

            {/* Pagination Footer Section */}
            {!isLoading && totalOrders > 0 && (
                <div className="p-4 bg-slate-900/60 border border-slate-800 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="text-xs font-medium text-slate-400">
                        Showing <span className="text-white font-bold">{startItem}</span> to{" "}
                        <span className="text-white font-bold">{endItem}</span> of{" "}
                        <span className="text-white font-bold">{totalOrders}</span>{" "}
                        {totalOrders === 1 ? "order" : "orders"}
                    </div>

                    <Pagination
                        currentPage={page}
                        totalPages={totalPages}
                        onPageChange={handlePageChange}
                    />
                </div>
            )}

            {/* Status Update Modal */}
            {selectedOrderForStatus && (
                <UpdateStatusModal
                    key={selectedOrderForStatus?._id}
                    order={selectedOrderForStatus}
                    returnTo={currentOrdersUrl}
                    isOpen={!!selectedOrderForStatus}
                    isUpdating={isUpdating}
                    onClose={() => setSelectedOrderForStatus(null)}
                    onSubmit={handleUpdateStatusSubmit}
                />
            )}

            {/* Full Order Detail Modal */}
            {selectedOrderForDetails && (
                <OrderDetailModal
                    order={selectedOrderForDetails}
                    isOpen={!!selectedOrderForDetails}
                    onClose={() => setSelectedOrderForDetails(null)}
                />
            )}
        </div>
    );
};

export default ManageOrders;
