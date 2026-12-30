import { memo, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
    Package,
    Truck,
    CheckCircle2,
    XCircle,
    User,
    MapPin,
    Calendar,
    FileText,
    ShieldCheck,
    ShieldX,
    Clock,
    Banknote,
    Phone,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/utils/formatCurrency";
import {
    buildTransactionVerificationUrl,
    formatAdminOrderCode,
    getEffectiveSettlementStatus,
    isCodOrder,
    isCodOrderSettleable,
} from "@/utils/orderHelpers";
import type { IAdminOrder } from "@/types/order.types";

interface OrderCardProps {
    order: IAdminOrder;
    returnTo?: string;
    isHighlighted?: boolean;
    onUpdateStatus: (order: IAdminOrder) => void;
    onViewDetails: (order: IAdminOrder) => void;
}

const formatOrderDate = (dateValue: string): string => {
    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) return dateValue;
    return format(parsed, "MMM d, yyyy · h:mm a");
};

const renderOrderStatusBadge = (status: string) => {
    switch (status) {
        case "Delivered":
            return (
                <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 flex items-center gap-1.5">
                    <CheckCircle2 className="size-3.5" /> Delivered
                </Badge>
            );
        case "Shipped":
            return (
                <Badge className="bg-purple-500/10 text-purple-400 border-purple-500/20 flex items-center gap-1.5">
                    <Truck className="size-3.5" /> Shipped
                </Badge>
            );
        case "Cancelled":
            return (
                <Badge className="bg-rose-500/10 text-rose-400 border-rose-500/20 flex items-center gap-1.5">
                    <XCircle className="size-3.5" /> Cancelled
                </Badge>
            );
        default:
            return (
                <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/20 flex items-center gap-1.5">
                    <Package className="size-3.5" /> Processing
                </Badge>
            );
    }
};

/**
 * Renders a single clear, plain-English payment badge so users immediately know
 * both the payment method (Online vs COD) and whether money has been received.
 */
const renderPaymentBadge = (order: IAdminOrder, isCOD: boolean) => {
    const paymentStatus = order.paymentInfo?.status;

    if (paymentStatus === "failed") {
        return (
            <Badge className="bg-rose-500/10 text-rose-400 border-rose-500/20 flex items-center gap-1">
                <ShieldX className="size-3" />
                {isCOD ? "COD Rejected" : "Payment Rejected"}
            </Badge>
        );
    }

    if (paymentStatus !== "succeeded") {
        return (
            <Badge className="bg-amber-500/10 text-amber-300 border-amber-500/25 flex items-center gap-1">
                <Clock className="size-3" />
                {isCOD ? "COD · Needs Confirmation" : "Payment Needs Approval"}
            </Badge>
        );
    }

    // Confirmed orders
    if (!isCOD) {
        return (
            <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 flex items-center gap-1">
                <ShieldCheck className="size-3" /> Paid
            </Badge>
        );
    }

    if (order.orderStatus === "Cancelled") {
        return (
            <Badge className="bg-slate-800/80 text-slate-300 border-slate-700 flex items-center gap-1">
                <Banknote className="size-3" /> Cash on Delivery
            </Badge>
        );
    }

    const settlementStatus = getEffectiveSettlementStatus(order);
    if (settlementStatus === "received") {
        return (
            <Badge className="bg-teal-500/10 text-teal-300 border-teal-500/25 flex items-center gap-1">
                <CheckCircle2 className="size-3" /> COD · Cash Received
            </Badge>
        );
    }

    return (
        <Badge className="bg-amber-500/15 text-amber-300 border-amber-500/30 flex items-center gap-1">
            <Clock className="size-3" /> COD · Waiting for Cash
        </Badge>
    );
};

export const OrderCard = memo(
    ({
        order,
        returnTo,
        isHighlighted = false,
        onUpdateStatus,
        onViewDetails,
    }: OrderCardProps) => {
        const cardRef = useRef<HTMLDivElement>(null);

        useEffect(() => {
            if (isHighlighted && cardRef.current) {
                cardRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
            }
        }, [isHighlighted]);

        const isPaymentRejected = order.paymentInfo?.status === "failed";
        const isFinalized =
            order.orderStatus === "Delivered" ||
            order.orderStatus === "Cancelled" ||
            isPaymentRejected;
        const isPaymentVerified = order.paymentInfo?.status === "succeeded";
        const isCOD = isCodOrder(order.paymentInfo?.id);
        const canSettleCod = isCodOrderSettleable(order);
        const displayOrderCode = formatAdminOrderCode(order.orderCode, order._id);
        const reviewTransactionUrl = buildTransactionVerificationUrl(
            order._id,
            order.paymentInfo?.id,
            { mode: "verify", returnTo }
        );
        const settleCodUrl = buildTransactionVerificationUrl(
            order._id,
            order.paymentInfo?.id,
            { mode: "settle", returnTo }
        );

        return (
            <Card
                ref={cardRef}
                className={cn(
                    "backdrop-blur-md shadow-md overflow-hidden rounded-2xl transition-all",
                    isHighlighted
                        ? "border-blue-400/70 bg-slate-900/90 ring-2 ring-blue-400/30 shadow-xl shadow-blue-500/10"
                        : "border-slate-800 bg-slate-900/60 hover:border-slate-700"
                )}
            >
                <CardHeader
                    className={cn(
                        "border-b py-3 px-5 sm:px-6 flex flex-row flex-wrap items-center justify-between gap-2 transition-colors",
                        isHighlighted
                            ? "bg-blue-500/10 border-blue-500/30"
                            : "bg-slate-950/50 border-slate-800/80"
                    )}
                >
                    <div className="flex items-center gap-2.5 flex-wrap">
                        <span className="font-mono text-sm font-bold text-white tracking-tight">
                            {displayOrderCode}
                        </span>
                        {renderOrderStatusBadge(order.orderStatus)}
                        {renderPaymentBadge(order, isCOD)}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        <Calendar className="size-3.5 text-slate-500" />
                        <span>{formatOrderDate(order.createdAt)}</span>
                    </div>
                </CardHeader>

                <CardContent className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-4 gap-6">
                    {/* Customer Details */}
                    <div className="space-y-1.5 border-r-0 md:border-r border-slate-800 pr-0 md:pr-4">
                        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <User className="size-3.5 text-blue-400" /> Customer
                        </div>
                        <p className="font-bold text-white text-sm truncate">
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
                    </div>

                    {/* Delivery Address */}
                    <div className="space-y-1.5 border-r-0 md:border-r border-slate-800 pr-0 md:pr-4">
                        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <MapPin className="size-3.5 text-amber-400" /> Delivery Address
                        </div>
                        <p className="text-xs text-slate-300 font-medium line-clamp-2">
                            {order.shippingInfo?.address}, {order.shippingInfo?.city}
                        </p>
                        {order.trackingInfo?.courierName && (
                            <p className="text-xs text-purple-300 pt-1">
                                Courier:{" "}
                                <span className="font-semibold">
                                    {order.trackingInfo.courierName}
                                </span>
                                {order.trackingInfo.trackingNumber
                                    ? ` · #${order.trackingInfo.trackingNumber}`
                                    : ""}
                            </p>
                        )}
                    </div>

                    {/* Items & Total */}
                    <div className="space-y-1.5 border-r-0 md:border-r border-slate-800 pr-0 md:pr-4">
                        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <Package className="size-3.5 text-emerald-400" /> Items (
                            {order.orderItems?.length || 0})
                        </div>
                        <p className="text-xs text-slate-300 truncate">
                            {order.orderItems?.[0]?.name}{" "}
                            {order.orderItems.length > 1
                                ? `+${order.orderItems.length - 1} more`
                                : ""}
                        </p>
                        <p className="text-sm font-bold text-blue-400 pt-1">
                            Total: {formatPrice(order.totalPrice)}
                        </p>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col justify-center items-stretch md:items-end gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onViewDetails(order)}
                            className="border-slate-800 bg-slate-950/60 text-slate-300 hover:text-white hover:bg-slate-800 rounded-xl gap-1.5 text-xs cursor-pointer"
                        >
                            <FileText className="size-3.5" /> View Details
                        </Button>

                        {!isFinalized &&
                            (isPaymentVerified ? (
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => onUpdateStatus(order)}
                                    className="bg-purple-600 hover:bg-purple-500 text-white rounded-xl gap-1.5 text-xs shadow-md shadow-purple-950/20 cursor-pointer"
                                >
                                    <Truck className="size-3.5" /> Update Status
                                </Button>
                            ) : (
                                <Button
                                    asChild
                                    size="sm"
                                    className="bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 shadow-none rounded-xl gap-1.5 text-xs"
                                >
                                    <Link to={reviewTransactionUrl}>
                                        {isCOD ? (
                                            <>
                                                <Banknote className="size-3.5" /> Confirm COD Order
                                            </>
                                        ) : (
                                            <>
                                                <ShieldCheck className="size-3.5" /> Check Payment
                                            </>
                                        )}
                                    </Link>
                                </Button>
                            ))}

                        {canSettleCod && (
                            <Button
                                asChild
                                size="sm"
                                className="bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 shadow-none rounded-xl gap-1.5 text-xs"
                            >
                                <Link to={settleCodUrl}>
                                    <Banknote className="size-3.5" /> Record COD Cash
                                </Link>
                            </Button>
                        )}
                    </div>
                </CardContent>
            </Card>
        );
    }
);

OrderCard.displayName = "OrderCard";
