import { useState, useEffect, useRef, memo } from "react";
import { format } from "date-fns";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    CheckCircle2,
    XCircle,
    Clock,
    User,
    Image as ImageIcon,
    Eye,
    Loader2,
    AlertCircle,
    Banknote,
    Smartphone,
    FileText,
    Package,
    Sparkles,
    Truck,
    CheckSquare,
    Square,
    Phone,
    Calendar,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
    formatAdminOrderCode,
    getEffectiveSettlementStatus,
    getSettlementMethodLabel,
    isCodOrder,
    isCodOrderSettleable,
} from "@/utils/orderHelpers";
import type { IAdminOrder } from "@/types/order.types";
import { formatPrice } from "@/utils/formatCurrency";

interface TransactionCardProps {
    order: IAdminOrder;
    isVerifying: boolean;
    isHighlighted?: boolean;
    isSelected?: boolean;
    onToggleSelect?: (order: IAdminOrder) => void;
    onApprove: (orderId: string) => void;
    onRejectClick: (order: IAdminOrder) => void;
    onSettleCodClick?: (order: IAdminOrder) => void;
    onPreviewSlip: (slipUrl: string) => void;
    onViewDetails: (order: IAdminOrder) => void;
}

const formatDate = (dateString?: string | Date): string => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return Number.isNaN(date.getTime()) ? "N/A" : format(date, "MMM d, yyyy · h:mm a");
};

const PaymentMethodBadge = ({ isCOD, provider }: { isCOD: boolean; provider?: string }) => {
    if (isCOD) {
        return (
            <Badge className="bg-slate-800/90 text-slate-200 border-slate-700 flex items-center gap-1.5 w-fit">
                <Banknote className="size-3.5 text-emerald-400" /> Cash on Delivery
            </Badge>
        );
    }

    return (
        <Badge className="bg-blue-500/10 text-blue-300 border-blue-500/25 flex items-center gap-1.5 w-fit">
            <Smartphone className="size-3.5" />
            {provider ? `Online Transfer (${provider})` : "Online Transfer"}
        </Badge>
    );
};

/**
 * Single plain-English status badge so users don't have to parse conflicting
 * combinations like "COD Confirmed" + "Awaiting Settlement (Processing)".
 */
const renderTransactionStatusBadge = (
    order: IAdminOrder,
    isCOD: boolean,
    effectiveSettlement: ReturnType<typeof getEffectiveSettlementStatus>
) => {
    const paymentStatus = order.paymentInfo?.status;

    if (paymentStatus === "failed") {
        return (
            <Badge className="bg-rose-500/10 text-rose-400 border-rose-500/20 flex items-center gap-1.5 w-fit">
                <XCircle className="size-3.5" />
                {isCOD ? "COD Rejected" : "Payment Rejected"}
            </Badge>
        );
    }

    if (paymentStatus !== "succeeded") {
        return (
            <Badge className="bg-amber-500/10 text-amber-300 border-amber-500/25 flex items-center gap-1.5 w-fit">
                <Clock className="size-3.5" />
                {isCOD ? "Needs Confirmation" : "Waiting for Approval"}
            </Badge>
        );
    }

    if (order.orderStatus === "Cancelled") {
        return (
            <Badge className="bg-rose-500/10 text-rose-300 border-rose-500/20 flex items-center gap-1.5 w-fit">
                <XCircle className="size-3.5" /> Order Cancelled
            </Badge>
        );
    }

    if (!isCOD) {
        return (
            <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 flex items-center gap-1.5 w-fit">
                <CheckCircle2 className="size-3.5" /> Paid
            </Badge>
        );
    }

    if (effectiveSettlement === "received") {
        return (
            <Badge className="bg-teal-500/10 text-teal-300 border-teal-500/25 flex items-center gap-1.5 w-fit">
                <CheckCircle2 className="size-3.5" /> Cash Received
            </Badge>
        );
    }

    return (
        <Badge className="bg-amber-500/15 text-amber-300 border-amber-500/30 flex items-center gap-1.5 w-fit">
            <Clock className="size-3.5" /> Waiting for COD Cash
        </Badge>
    );
};

const renderDeliveryStageBadge = (order: IAdminOrder) => {
    if (order.paymentInfo?.status !== "succeeded" || order.orderStatus === "Cancelled") {
        return null;
    }

    switch (order.orderStatus) {
        case "Delivered":
            return (
                <Badge className="bg-emerald-500/10 text-emerald-300 border-emerald-500/20 flex items-center gap-1 w-fit">
                    <CheckCircle2 className="size-3" /> Delivered
                </Badge>
            );
        case "Shipped":
            return (
                <Badge className="bg-purple-500/10 text-purple-300 border-purple-500/20 flex items-center gap-1 w-fit">
                    <Truck className="size-3" /> Shipped
                </Badge>
            );
        default:
            return (
                <Badge className="bg-blue-500/10 text-blue-300 border-blue-500/20 flex items-center gap-1 w-fit">
                    <Package className="size-3" /> Processing
                </Badge>
            );
    }
};

export const TransactionCard = memo(
    ({
        order,
        isVerifying,
        isHighlighted = false,
        isSelected = false,
        onToggleSelect,
        onApprove,
        onRejectClick,
        onSettleCodClick,
        onPreviewSlip,
        onViewDetails,
    }: TransactionCardProps) => {
        const [imgError, setImgError] = useState(false);
        const cardRef = useRef<HTMLDivElement>(null);

        useEffect(() => {
            if (isHighlighted && cardRef.current) {
                cardRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
            }
        }, [isHighlighted]);

        const rawPaymentId = order.paymentInfo?.id || "";
        const isCOD = isCodOrder(rawPaymentId);
        const displayOrderCode = formatAdminOrderCode(order.orderCode, order._id);
        const effectiveSettlement = getEffectiveSettlementStatus(order);
        const canSettleCod = isCodOrderSettleable(order);
        const settlementMethodLabel = getSettlementMethodLabel(order);

        // Extract provider name from paymentInfo.id (e.g. "manual:KPay:12345" -> "KPay")
        const paymentParts = rawPaymentId.split(":");
        const providerName =
            paymentParts.length >= 2 && paymentParts[0] === "manual" ? paymentParts[1] : undefined;

        const settledTimestamp =
            order.settlementInfo?.receivedAt ||
            (effectiveSettlement === "received" ? order.paidAt || order.deliveredAt : undefined);

        return (
            <Card
                ref={cardRef}
                className={cn(
                    "backdrop-blur-md overflow-hidden rounded-2xl transition-all",
                    isHighlighted
                        ? "border-amber-400/70 bg-slate-900/90 ring-2 ring-amber-400/30 shadow-xl shadow-amber-500/10"
                        : isSelected
                          ? "border-emerald-500/60 bg-slate-900/85 ring-1 ring-emerald-500/30 shadow-md"
                          : "border-slate-800 bg-slate-900/60 shadow-md hover:border-slate-700"
                )}
            >
                {/* Header */}
                <CardHeader
                    className={cn(
                        "border-b py-3 px-5 sm:px-6 flex flex-row flex-wrap items-center justify-between gap-2",
                        isHighlighted
                            ? "bg-amber-500/10 border-amber-500/30"
                            : "bg-slate-950/50 border-slate-800/80"
                    )}
                >
                    <div className="flex items-center gap-2.5 flex-wrap">
                        {canSettleCod && onToggleSelect && (
                            <button
                                type="button"
                                onClick={() => onToggleSelect(order)}
                                title="Select multiple COD orders to mark cash received together"
                                aria-label={
                                    isSelected
                                        ? `Deselect ${displayOrderCode}`
                                        : `Select ${displayOrderCode} to mark cash received`
                                }
                                aria-pressed={isSelected}
                                className={cn(
                                    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium transition-all cursor-pointer",
                                    isSelected
                                        ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-200"
                                        : "bg-slate-900/80 border-slate-700/80 text-slate-300 hover:border-emerald-500/40 hover:text-emerald-300"
                                )}
                            >
                                {isSelected ? (
                                    <CheckSquare className="size-3.5 text-emerald-400" />
                                ) : (
                                    <Square className="size-3.5 text-slate-400" />
                                )}
                                <span>{isSelected ? "Selected" : "Select"}</span>
                            </button>
                        )}
                        {isHighlighted && (
                            <Badge className="bg-amber-500/20 text-amber-300 border-amber-400/40 flex items-center gap-1 w-fit">
                                <Sparkles className="size-3" /> Selected Order
                            </Badge>
                        )}
                        <span className="font-mono text-sm font-bold text-white tracking-tight">
                            {displayOrderCode}
                        </span>
                        <PaymentMethodBadge isCOD={isCOD} provider={providerName} />
                        {renderTransactionStatusBadge(order, isCOD, effectiveSettlement)}
                        {renderDeliveryStageBadge(order)}
                    </div>

                    <div className="flex items-center gap-3">
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => onViewDetails(order)}
                            className="text-xs text-blue-400 hover:text-blue-300 hover:bg-blue-950/40 gap-1.5 rounded-lg h-7 px-2.5 cursor-pointer"
                        >
                            <FileText className="size-3.5" /> View Details
                        </Button>
                        <span className="flex items-center gap-1.5 text-xs text-slate-400">
                            <Calendar className="size-3.5 text-slate-500" />
                            {formatDate(order.createdAt)}
                        </span>
                    </div>
                </CardHeader>

                <CardContent className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Customer & Total */}
                    <div className="space-y-1.5 border-r-0 md:border-r border-slate-800 pr-0 md:pr-4">
                        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <User className="size-3.5 text-blue-400" /> Customer
                        </div>
                        <p className="font-bold text-sm text-white truncate">
                            {order.user?.fullName || order.user?.name || "Customer"}
                        </p>
                        {order.shippingInfo?.phoneNo && (
                            <p className="text-xs text-slate-300 flex items-center gap-1.5">
                                <Phone className="size-3 text-slate-500 shrink-0" />
                                <span>{order.shippingInfo.phoneNo}</span>
                            </p>
                        )}
                        {order.user?.email && (
                            <p className="text-xs text-slate-400 truncate">{order.user.email}</p>
                        )}
                        <p className="text-sm font-bold pt-2 border-t border-slate-800/60 text-slate-300">
                            Total:{" "}
                            <span className="text-blue-400 font-extrabold">
                                {formatPrice(order.totalPrice || 0)}
                            </span>
                        </p>
                    </div>

                    {/* Payment Slip or COD Info */}
                    <div className="space-y-2 border-r-0 md:border-r border-slate-800 pr-0 md:pr-4">
                        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            {isCOD ? (
                                <>
                                    <Banknote className="size-3.5 text-emerald-400" /> Cash on Delivery Info
                                </>
                            ) : (
                                <>
                                    <ImageIcon className="size-3.5 text-emerald-400" /> Payment Slip
                                </>
                            )}
                        </div>

                        {isCOD ? (
                            <div
                                className={cn(
                                    "p-3 rounded-xl space-y-1.5 border",
                                    effectiveSettlement === "received"
                                        ? "bg-teal-950/20 border-teal-500/25"
                                        : canSettleCod
                                          ? "bg-amber-950/20 border-amber-500/25"
                                          : "bg-slate-950/50 border-slate-800"
                                )}
                            >
                                <div className="flex items-center gap-2 text-xs font-bold text-slate-100">
                                    <Banknote className="size-4 shrink-0 text-emerald-400" />
                                    <span>{settlementMethodLabel}</span>
                                </div>
                                {order.trackingInfo?.courierName && (
                                    <p className="text-[11px] text-purple-300 flex items-center gap-1.5">
                                        <Truck className="size-3 shrink-0" />
                                        <span className="font-semibold">
                                            {order.trackingInfo.courierName}
                                        </span>
                                        {order.trackingInfo.trackingNumber
                                            ? ` · #${order.trackingInfo.trackingNumber}`
                                            : ""}
                                    </p>
                                )}
                                {order.settlementInfo?.reference && (
                                    <p className="text-[11px] text-teal-300 font-mono break-all">
                                        Reference: {order.settlementInfo.reference}
                                    </p>
                                )}
                                <p className="text-[11px] text-slate-400 leading-snug">
                                    {order.paymentInfo?.status === "failed"
                                        ? "This COD order was rejected."
                                        : order.orderStatus === "Cancelled"
                                          ? "This order was cancelled."
                                          : effectiveSettlement === "received"
                                            ? `Cash received on ${formatDate(settledTimestamp)}`
                                            : canSettleCod
                                              ? `Delivery status: ${order.orderStatus}. Click "Mark Cash Received" once you get the money.`
                                              : "Customer will pay cash on delivery. Please confirm this order before shipping."}
                                </p>
                            </div>
                        ) : order.paymentInfo?.slipUrl && !imgError ? (
                            <button
                                type="button"
                                onClick={() => onPreviewSlip(order.paymentInfo!.slipUrl!)}
                                aria-label="View payment slip image"
                                className="group relative block text-left overflow-hidden rounded-xl border border-slate-800 bg-slate-950 p-1 hover:border-blue-500 transition-all w-40 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                            >
                                <img
                                    src={order.paymentInfo.slipUrl}
                                    alt="Payment Slip"
                                    onError={() => setImgError(true)}
                                    className="h-16 w-full object-cover rounded-lg group-hover:scale-105 transition-transform"
                                />
                                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[11px] font-bold text-white gap-1">
                                    <Eye className="size-3.5" /> Click to View Slip
                                </div>
                            </button>
                        ) : (
                            <div className="text-xs text-amber-400/90 italic p-3 bg-amber-950/20 rounded-xl border border-amber-500/20 flex items-center gap-2">
                                <AlertCircle className="size-4 shrink-0 text-amber-400" />
                                <span>
                                    {imgError ? "Could not load slip image" : "No payment slip uploaded"}
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col justify-center items-stretch md:items-end gap-2.5">
                        {order.paymentInfo?.status === "pending" ? (
                            <>
                                <Button
                                    onClick={() => onApprove(order._id)}
                                    disabled={isVerifying}
                                    className="bg-emerald-600 hover:bg-emerald-500 text-white gap-2 rounded-xl transition-all shadow-md shadow-emerald-950/20 cursor-pointer"
                                >
                                    {isVerifying ? (
                                        <Loader2 className="size-4 animate-spin" />
                                    ) : (
                                        <CheckCircle2 className="size-4" />
                                    )}
                                    {isCOD ? "Confirm COD Order" : "Approve Payment"}
                                </Button>

                                <Button
                                    variant="outline"
                                    onClick={() => onRejectClick(order)}
                                    disabled={isVerifying}
                                    className="border-rose-500/30 text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 bg-slate-950/40 gap-2 rounded-xl transition-all cursor-pointer"
                                >
                                    <XCircle className="size-4" />
                                    {isCOD ? "Reject Order" : "Reject Payment"}
                                </Button>
                            </>
                        ) : canSettleCod && onSettleCodClick ? (
                            <Button
                                type="button"
                                onClick={() => onSettleCodClick(order)}
                                disabled={isVerifying}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white gap-2 rounded-xl transition-all shadow-md shadow-emerald-950/20 cursor-pointer"
                            >
                                <Banknote className="size-4" />
                                Mark Cash Received
                            </Button>
                        ) : (
                            <div className="text-xs text-slate-400 text-center md:text-right">
                                {order.paymentInfo?.status === "failed"
                                    ? `Rejected on ${formatDate(order.updatedAt || order.createdAt)}`
                                    : effectiveSettlement === "received" && settledTimestamp
                                      ? `Money received on ${formatDate(settledTimestamp)}`
                                      : `Approved on ${formatDate(order.updatedAt || order.createdAt)}`}
                            </div>
                        )}
                    </div>
                </CardContent>
            </Card>
        );
    }
);

TransactionCard.displayName = "TransactionCard";
