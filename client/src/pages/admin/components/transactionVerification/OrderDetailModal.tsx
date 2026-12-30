import { format } from "date-fns";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
    Package,
    User,
    MapPin,
    CreditCard,
    Phone,
    Mail,
    Banknote,
    Smartphone,
    ExternalLink,
    CheckCircle2,
    Clock,
    Truck,
} from "lucide-react";
import { formatPrice } from "@/utils/formatCurrency";
import {
    formatAdminOrderCode,
    getEffectiveSettlementStatus,
    getPaymentStatusLabel,
    getSettlementMethodLabel,
    isCodOrder,
} from "@/utils/orderHelpers";
import type { IAdminOrder } from "@/types/order.types";

interface OrderDetailModalProps {
    order: IAdminOrder | null;
    isOpen: boolean;
    onClose: () => void;
    onPreviewSlip?: (slipUrl: string) => void;
}

const formatReadableDateTime = (value?: string): string => {
    if (!value) return "N/A";
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return value;
    return format(parsed, "MMM d, yyyy · h:mm a");
};

export const OrderDetailModal = ({
    order,
    isOpen,
    onClose,
    onPreviewSlip,
}: OrderDetailModalProps) => {
    if (!order) return null;

    const isCOD = isCodOrder(order.paymentInfo?.id);
    const displayOrderCode = formatAdminOrderCode(order.orderCode, order._id);
    const effectiveSettlement = getEffectiveSettlementStatus(order);
    const settlementLabel = getSettlementMethodLabel(order);
    const settledAt =
        order.settlementInfo?.receivedAt ||
        (effectiveSettlement === "received" ? order.paidAt || order.deliveredAt : undefined);

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="w-[calc(100%-2rem)] sm:max-w-3xl max-h-[90vh] overflow-y-auto overflow-x-hidden bg-slate-900 border-slate-800 text-slate-100 p-5 sm:p-6 rounded-2xl shadow-2xl">
                {/* Modal Header */}
                <DialogHeader className="min-w-0 flex flex-row flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4 pr-10 text-left">
                    <div className="min-w-0">
                        <DialogTitle className="text-xl font-bold text-white flex items-center gap-2">
                            <Package className="size-5 text-blue-400 shrink-0" /> Order Details
                        </DialogTitle>
                        <p className="text-xs font-mono text-slate-300 mt-1">
                            Order Number: <span className="font-bold text-white">{displayOrderCode}</span>
                            {" · "}
                            <span className="font-sans text-slate-400">
                                Placed {formatReadableDateTime(order.createdAt)}
                            </span>
                        </p>
                    </div>
                    <Badge
                        className={`shrink-0 ${
                            order.orderStatus === "Delivered"
                                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                : order.orderStatus === "Shipped"
                                  ? "bg-purple-500/10 text-purple-400 border-purple-500/20"
                                  : order.orderStatus === "Cancelled"
                                    ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                                    : "bg-blue-500/10 text-blue-400 border-blue-500/20"
                        }`}
                    >
                        {order.orderStatus}
                    </Badge>
                </DialogHeader>

                <div className="min-w-0 space-y-6 pt-2">
                    {/* Customer & Delivery Address Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Customer Info */}
                        <div className="min-w-0 p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                <User className="size-3.5 text-blue-400 shrink-0" /> Customer
                            </h4>
                            <div className="text-sm space-y-1">
                                <p className="font-bold text-white break-words">
                                    {order.user?.fullName || order.user?.name || "Customer"}
                                </p>
                                <p className="text-slate-300 text-xs flex items-center gap-1.5">
                                    <Phone className="size-3.5 text-slate-500 shrink-0" />{" "}
                                    {order.shippingInfo?.phoneNo || "N/A"}
                                </p>
                                <p className="text-slate-400 text-xs flex items-center gap-1.5 break-all">
                                    <Mail className="size-3.5 text-slate-500 shrink-0" />{" "}
                                    {order.user?.email || "N/A"}
                                </p>
                            </div>
                        </div>

                        {/* Delivery Address */}
                        <div className="min-w-0 p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                <MapPin className="size-3.5 text-amber-400 shrink-0" /> Delivery Address
                            </h4>
                            <div className="text-xs text-slate-300 space-y-1 break-words">
                                <p className="font-medium text-white">{order.shippingInfo?.address}</p>
                                <p className="text-slate-400">
                                    {order.shippingInfo?.city}
                                    {order.shippingInfo?.postalCode
                                        ? `, ${order.shippingInfo.postalCode}`
                                        : ""}
                                </p>
                                <p className="text-slate-400">{order.shippingInfo?.country}</p>
                                {order.trackingInfo?.courierName && (
                                    <div className="pt-1.5 mt-1.5 border-t border-slate-800/80 flex flex-wrap items-center gap-1.5 text-purple-300">
                                        <Truck className="size-3.5 shrink-0" />
                                        <span className="font-semibold">
                                            {order.trackingInfo.courierName}
                                        </span>
                                        {order.trackingInfo.trackingNumber && (
                                            <span className="font-mono text-slate-300">
                                                · #{order.trackingInfo.trackingNumber}
                                            </span>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Order Items Table */}
                    <div className="min-w-0 space-y-3">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <Package className="size-3.5 text-emerald-400 shrink-0" /> Ordered Items (
                            {order.orderItems?.length || 0})
                        </h4>

                        <div className="rounded-xl border border-slate-800 overflow-hidden bg-slate-950/40">
                            <div className="divide-y divide-slate-800/80">
                                {order.orderItems?.map((item, index) => (
                                    <div
                                        key={item.product || index}
                                        className="p-3.5 flex items-center justify-between gap-4 hover:bg-slate-900/40 transition-colors"
                                    >
                                        <div className="flex items-center gap-3 min-w-0 flex-1">
                                            <img
                                                src={item.image}
                                                alt={item.name}
                                                className="size-12 object-cover rounded-lg border border-slate-800 bg-slate-900 shrink-0"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <p className="font-semibold text-sm text-white truncate">
                                                    {item.name}
                                                </p>
                                                <p className="text-xs text-slate-400">
                                                    Price each: {formatPrice(item.price)}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="text-right shrink-0">
                                            <span className="text-xs font-semibold text-slate-400 block">
                                                Qty: {item.quantity}
                                            </span>
                                            <span className="text-sm font-bold text-blue-400">
                                                {formatPrice(item.price * item.quantity)}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Payment & Price Summary */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                        {/* Payment Info */}
                        <div className="min-w-0 p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                                <CreditCard className="size-3.5 text-cyan-400 shrink-0" /> Payment Info
                            </h4>
                            <div className="text-xs space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-slate-400">Method:</span>
                                    {isCOD ? (
                                        <span className="text-emerald-400 font-bold flex items-center gap-1">
                                            <Banknote className="size-3.5 shrink-0" /> Cash on Delivery
                                        </span>
                                    ) : (
                                        <span className="text-blue-400 font-bold flex items-center gap-1">
                                            <Smartphone className="size-3.5 shrink-0" /> Online Transfer
                                        </span>
                                    )}
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-slate-400">Approval:</span>
                                    <span className="font-semibold text-white">
                                        {getPaymentStatusLabel(order.paymentInfo?.status, isCOD)}
                                    </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-slate-400">How Paid:</span>
                                    <span className="font-medium text-slate-200">{settlementLabel}</span>
                                </div>
                                {order.paymentInfo?.status === "succeeded" &&
                                    order.orderStatus !== "Cancelled" && (
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-slate-400">Money Status:</span>
                                            {effectiveSettlement === "received" ? (
                                                <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                                                    <CheckCircle2 className="size-3.5 shrink-0" />
                                                    Money Received
                                                </span>
                                            ) : (
                                                <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                                                    <Clock className="size-3.5 shrink-0" />
                                                    Waiting for COD Cash
                                                </span>
                                            )}
                                        </div>
                                    )}
                                {effectiveSettlement === "received" && settledAt && (
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-slate-400">Cash Received On:</span>
                                        <span className="text-slate-200">
                                            {formatReadableDateTime(settledAt)}
                                        </span>
                                    </div>
                                )}
                                {order.settlementInfo?.reference && (
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-slate-400">Reference:</span>
                                        <span className="font-mono text-slate-200 break-all">
                                            {order.settlementInfo.reference}
                                        </span>
                                    </div>
                                )}
                                {order.settlementInfo?.note && (
                                    <div className="text-xs text-slate-300">
                                        <span className="text-slate-400">Note: </span>
                                        <span className="break-words">{order.settlementInfo.note}</span>
                                    </div>
                                )}
                                {order.orderStatus === "Cancelled" && order.cancellationReason && (
                                    <div className="pt-1.5 mt-1.5 border-t border-slate-800/80 text-xs">
                                        <span className="text-rose-400 font-semibold">
                                            Cancellation Reason:{" "}
                                        </span>
                                        <span className="text-slate-300 break-words">
                                            {order.cancellationReason}
                                        </span>
                                    </div>
                                )}
                                {order.paymentInfo?.slipUrl && onPreviewSlip && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => onPreviewSlip(order.paymentInfo!.slipUrl!)}
                                        className="mt-2 text-xs border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 gap-1.5 rounded-lg cursor-pointer"
                                    >
                                        <ExternalLink className="size-3.5" /> View Payment Slip
                                    </Button>
                                )}
                            </div>
                        </div>

                        {/* Price Breakdown */}
                        <div className="min-w-0 p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
                            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                                Price Summary
                            </h4>
                            <div className="text-xs space-y-2 pt-1">
                                <div className="flex justify-between gap-2 text-slate-400">
                                    <span>Items Subtotal</span>
                                    <span className="font-mono text-slate-200">
                                        {formatPrice(order.itemsPrice || order.totalPrice)}
                                    </span>
                                </div>
                                <Separator className="bg-slate-800 my-1" />
                                <div className="flex justify-between gap-2 text-sm font-bold text-white pt-1">
                                    <span>Total</span>
                                    <span className="font-mono text-blue-400 text-base">
                                        {formatPrice(order.totalPrice)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};
