import { useState, useMemo, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
    useGetAllOrdersAdminQuery,
    useVerifyPaymentMutation,
} from "@/features/orders/orderApiSlice";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CreditCard, AlertCircle, ArrowLeft, Focus, X } from "lucide-react";
import { toast } from "sonner";

import {
    TransactionFilterHeader,
    type FilterStatusType,
} from "./components/transactionVerification/TransactionFilterHeader";
import { TransactionCard } from "./components/transactionVerification/TransactionCard";
import { RejectReasonModal } from "./components/transactionVerification/RejectReasonModal";
import { SlipImageModal } from "./components/transactionVerification/SlipImageModal";
import { OrderDetailModal } from "./components/transactionVerification/OrderDetailModal";
import type { IAdminOrder, IGetAllOrdersAdminParams, PaymentMethodFilter } from "@/types/order.types";
import { getApiErrorMessage } from "@/utils/errorHelpers";

const VALID_PAYMENT_METHODS: PaymentMethodFilter[] = ["all", "cod", "online"];

const TransactionVerification = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const focusedOrderId = searchParams.get("orderId")?.trim() || "";
    const rawPaymentMethod = searchParams.get("paymentMethod") as PaymentMethodFilter | null;
    const paymentMethod: PaymentMethodFilter =
        rawPaymentMethod && VALID_PAYMENT_METHODS.includes(rawPaymentMethod)
            ? rawPaymentMethod
            : "all";

    // State Management
    const [searchTerm, setSearchTerm] = useState("");
    const [filterStatus, setFilterStatus] = useState<FilterStatusType>("pending");

    const clearFocusedOrder = useCallback(() => {
        setSearchParams(
            (prev) => {
                if (!prev.has("orderId")) return prev;
                const next = new URLSearchParams(prev);
                next.delete("orderId");
                return next;
            },
            { replace: true }
        );
    }, [setSearchParams]);

    const handleSearchChange = useCallback(
        (value: string) => {
            if (focusedOrderId) clearFocusedOrder();
            setSearchTerm(value);
        },
        [focusedOrderId, clearFocusedOrder]
    );

    const handleFilterChange = useCallback(
        (status: FilterStatusType) => {
            if (focusedOrderId) clearFocusedOrder();
            setFilterStatus(status);
        },
        [focusedOrderId, clearFocusedOrder]
    );

    const handlePaymentMethodChange = useCallback(
        (method: PaymentMethodFilter) => {
            setSearchParams(
                (prev) => {
                    const next = new URLSearchParams(prev);
                    next.delete("orderId");
                    if (method === "all") {
                        next.delete("paymentMethod");
                    } else {
                        next.set("paymentMethod", method);
                    }
                    return next;
                },
                { replace: true }
            );
        },
        [setSearchParams]
    );

    const queryParams = useMemo<IGetAllOrdersAdminParams>(() => {
        if (focusedOrderId) {
            return { keyword: focusedOrderId, limit: 1 };
        }
        return {
            ...(filterStatus !== "all" ? { paymentStatus: filterStatus } : {}),
            ...(paymentMethod !== "all" ? { paymentMethod } : {}),
            limit: 50,
        };
    }, [focusedOrderId, filterStatus, paymentMethod]);

    const { data, isLoading, isFetching, isError, error } = useGetAllOrdersAdminQuery(queryParams);
    const [verifyPayment] = useVerifyPaymentMutation();

    // Specific Order Processing Tracker
    const [verifyingOrderId, setVerifyingOrderId] = useState<string | null>(null);

    const [selectedOrderForReject, setSelectedOrderForReject] = useState<IAdminOrder | null>(null);
    const [rejectionReason, setRejectionReason] = useState("");
    const [previewSlipUrl, setPreviewSlipUrl] = useState<string | null>(null);

    const orders = useMemo(() => data?.orders || [], [data?.orders]);
    // State to track selected Order for Modal
    const [selectedOrderForDetails, setSelectedOrderForDetails] = useState<IAdminOrder | null>(null);

    // Memoized Filtering Logic
    const filteredOrders = useMemo(() => {
        if (focusedOrderId) {
            return orders.filter((order) => order._id === focusedOrderId);
        }

        const query = searchTerm.toLowerCase().trim();

        return orders.filter((order) => {
            const matchesStatus =
                filterStatus === "all" ? true : order.paymentInfo?.status === filterStatus;

            if (!matchesStatus) return false;
            if (!query) return true;

            const txnRef = order.paymentInfo?.id || "";
            const userName = order.user?.fullName || order.user?.name || "";
            const userEmail = order.user?.email || "";
            const orderId = order._id || "";
            const orderCode = order.orderCode || "";

            return (
                txnRef.toLowerCase().includes(query) ||
                userName.toLowerCase().includes(query) ||
                userEmail.toLowerCase().includes(query) ||
                orderId.toLowerCase().includes(query) ||
                orderCode.toLowerCase().includes(query)
            );
        });
    }, [orders, focusedOrderId, filterStatus, searchTerm]);

    // Action Handlers
    const handleApprove = useCallback(
        async (orderId: string) => {
            try {
                setVerifyingOrderId(orderId);
                await verifyPayment({ id: orderId, paymentStatus: "succeeded" }).unwrap();
                toast.success("Payment verified and approved successfully!");
                if (focusedOrderId === orderId) {
                    clearFocusedOrder();
                }
            } catch (err: unknown) {
                toast.error(getApiErrorMessage(err, "Something went wrong. Please try again."));
            } finally {
                setVerifyingOrderId(null);
            }
        },
        [verifyPayment, focusedOrderId, clearFocusedOrder]
    );

    const handleRejectSubmit = useCallback(async () => {
        if (!selectedOrderForReject) return;

        const cleanReason = rejectionReason.trim();
        if (!cleanReason) {
            toast.error("Please provide a reason for rejection");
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

            toast.success("Payment rejected and notification sent to user.");
            setSelectedOrderForReject(null);
            setRejectionReason("");
            if (focusedOrderId === rejectedOrderId) {
                clearFocusedOrder();
            }
        } catch (err: unknown) {
            toast.error(getApiErrorMessage(err, "Something went wrong. Please try again."));
        } finally {
            setVerifyingOrderId(null);
        }
    }, [selectedOrderForReject, rejectionReason, verifyPayment, focusedOrderId, clearFocusedOrder]);

    const handleCloseRejectModal = useCallback(() => {
        if (verifyingOrderId) return; // Prevent closing while API call is pending
        setSelectedOrderForReject(null);
        setRejectionReason("");
    }, [verifyingOrderId]);

    if (isLoading) {
        return (
            <div className="space-y-6 p-6">
                <Skeleton className="h-10 w-64 bg-slate-800/60 rounded-xl" />
                <Skeleton className="h-48 w-full bg-slate-800/60 rounded-2xl" />
                <Skeleton className="h-48 w-full bg-slate-800/60 rounded-2xl" />
            </div>
        );
    }

    if (isError) {
        return (
            <div className="p-12 text-center text-rose-400 flex flex-col items-center gap-3 bg-slate-900/50 rounded-2xl border border-slate-800">
                <AlertCircle className="size-10" />
                <p className="text-base font-medium">
                    {getApiErrorMessage(error, "Failed to load transaction data. Please try again.")}
                </p>
            </div>
        );
    }

    const focusedOrder = focusedOrderId
        ? filteredOrders.find((order) => order._id === focusedOrderId)
        : undefined;

    return (
        <div className="space-y-8 p-6 text-slate-100 max-w-7xl mx-auto">
            <div>
                <h1 className="text-3xl font-extrabold tracking-tight text-white">Transaction Verifications</h1>
                <p className="text-slate-400 mt-1 text-sm">
                    Review and verify manual payment receipts submitted by customers.
                </p>
            </div>

            <TransactionFilterHeader
                searchTerm={searchTerm}
                onSearchChange={handleSearchChange}
                filterStatus={filterStatus}
                onFilterChange={handleFilterChange}
                paymentMethod={paymentMethod}
                onPaymentMethodChange={handlePaymentMethodChange}
            />

            {focusedOrderId && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 text-amber-200">
                    <div className="flex items-center gap-2.5 text-xs sm:text-sm min-w-0">
                        <Focus className="size-4 text-amber-400 shrink-0" />
                        <span className="truncate">
                            Focused on selected order{" "}
                            <span className="font-mono font-bold text-white">
                                {focusedOrder?.orderCode || `#${focusedOrderId}`}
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
                            <Link to="/admin/orders">
                                <ArrowLeft className="size-3.5" /> Back to Orders
                            </Link>
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={clearFocusedOrder}
                            className="text-amber-300 hover:text-white hover:bg-amber-500/20 rounded-xl gap-1.5 text-xs"
                        >
                            <X className="size-3.5" /> Show All Transactions
                        </Button>
                    </div>
                </div>
            )}

            {isFetching ? (
                <div className="space-y-4">
                    <Skeleton className="h-44 w-full bg-slate-800/60 rounded-2xl animate-pulse" />
                    <Skeleton className="h-44 w-full bg-slate-800/60 rounded-2xl animate-pulse" />
                </div>
            ) : filteredOrders.length === 0 ? (
                <Card className="p-12 text-center text-slate-400 bg-slate-900/40 border-slate-800 rounded-2xl">
                    <CreditCard className="size-12 mx-auto mb-3 text-slate-600" />
                    <p className="text-lg font-semibold text-slate-200">No transactions found</p>
                    <p className="text-sm text-slate-400 mt-1">
                        {focusedOrderId
                            ? "The selected order could not be found."
                            : "There are no orders matching your selected filters."}
                    </p>
                    {focusedOrderId && (
                        <div className="mt-4">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={clearFocusedOrder}
                                className="border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 rounded-xl text-xs"
                            >
                                Show All Transactions
                            </Button>
                        </div>
                    )}
                </Card>
            ) : (
                <div className="space-y-4">
                    {filteredOrders.map((order) => (
                        <TransactionCard
                            key={order._id}
                            order={order}
                            isVerifying={verifyingOrderId === order._id}
                            isHighlighted={order._id === focusedOrderId}
                            onApprove={handleApprove}
                            onRejectClick={setSelectedOrderForReject}
                            onPreviewSlip={setPreviewSlipUrl}
                            onViewDetails={setSelectedOrderForDetails}
                        />
                    ))}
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

            {previewSlipUrl && (
                <SlipImageModal
                    imageUrl={previewSlipUrl}
                    isOpen={!!previewSlipUrl}
                    onClose={() => setPreviewSlipUrl(null)}
                />
            )}

            {/* Render OrderDetailModal */}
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