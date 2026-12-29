import { useState } from "react";
import { Link } from "react-router-dom";
import {
    Check,
    CheckCircle2,
    Clock,
    Copy,
    CreditCard,
    ExternalLink,
    MapPin,
    Phone,
    ShieldCheck,
    Truck,
    XCircle,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import type { IOrder, OrderStatus } from "@/types/order.types";
import { formatPrice } from "@/utils/formatCurrency";
import { copyToClipboard } from "@/features/cart/utils/paymentHelpers";
import { OrderStatusStepper } from "./OrderStatusStepper";

interface CustomerOrderCardProps {
    order: IOrder;
}

const getOrderStatusBadge = (status: OrderStatus) => {
    switch (status) {
        case "Delivered":
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                    <CheckCircle2 className="size-3.5" />
                    Delivered
                </span>
            );
        case "Shipped":
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/25">
                    <Truck className="size-3.5" />
                    Shipped
                </span>
            );
        case "Cancelled":
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/25">
                    <XCircle className="size-3.5" />
                    Cancelled
                </span>
            );
        default:
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-300 border border-indigo-500/25">
                    <Clock className="size-3.5" />
                    Processing
                </span>
            );
    }
};

const getPaymentBadge = (status: string) => {
    switch (status) {
        case "succeeded":
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    <CheckCircle2 className="size-3.5" />
                    Payment Verified
                </span>
            );
        case "failed":
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                    <XCircle className="size-3.5" />
                    Payment Rejected
                </span>
            );
        default:
            return (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                    <Clock className="size-3.5" />
                    Pending Verification
                </span>
            );
    }
};

const formatPaymentMethod = (paymentId?: string): string => {
    if (!paymentId) return "Online Transfer";
    if (/^cod/i.test(paymentId)) return "Cash on Delivery";
    const manualMatch = paymentId.match(/^manual:([^:]+)/i);
    if (manualMatch?.[1]) return `Online Transfer (${manualMatch[1]})`;
    return "Online Transfer";
};

export const CustomerOrderCard = ({ order }: CustomerOrderCardProps) => {
    const [copiedField, setCopiedField] = useState<"order" | "tracking" | null>(null);

    const displayCode = order.orderCode || order._id;
    const placedDate = order.createdAt
        ? format(new Date(order.createdAt), "MMM d, yyyy · h:mm a")
        : "";
    const paymentMethodLabel = formatPaymentMethod(order.paymentInfo?.id);
    const isCod = Boolean(order.paymentInfo?.id && /^cod/i.test(order.paymentInfo.id));

    const handleCopy = async (value: string, field: "order" | "tracking", label: string) => {
        const ok = await copyToClipboard(value);
        if (ok) {
            setCopiedField(field);
            toast.success(`${label} copied`);
            setTimeout(() => setCopiedField(null), 1800);
        } else {
            toast.error(`Failed to copy ${label}`);
        }
    };

    const trackUrl =
        order.orderCode && order.shippingInfo?.phoneNo
            ? `/track-order?orderCode=${encodeURIComponent(order.orderCode)}&phoneNo=${encodeURIComponent(order.shippingInfo.phoneNo)}`
            : null;

    return (
        <article className="rounded-2xl bg-[#0e1322] border border-slate-800/90 hover:border-slate-700/90 transition-colors overflow-hidden shadow-lg">
            {/* Header Strip */}
            <div className="px-5 py-4 bg-slate-900/45 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-medium text-slate-400">Order</span>
                        <span className="font-mono text-sm font-bold text-blue-400 tracking-wide">
                            {displayCode}
                        </span>
                        <button
                            type="button"
                            onClick={() => handleCopy(displayCode, "order", "Order code")}
                            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                            title="Copy Order Code"
                        >
                            {copiedField === "order" ? (
                                <Check className="size-3.5 text-emerald-400" />
                            ) : (
                                <Copy className="size-3.5" />
                            )}
                        </button>
                    </div>
                    {placedDate && (
                        <p className="text-xs text-slate-500">Placed on {placedDate}</p>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {getOrderStatusBadge(order.orderStatus)}
                    {getPaymentBadge(order.paymentInfo?.status || "pending")}
                </div>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
                {/* Visual Order Progress Stepper */}
                <OrderStatusStepper
                    status={order.orderStatus}
                    cancellationReason={order.cancellationReason}
                    deliveredAt={order.deliveredAt}
                />

                {/* Shipping, Courier & Payment Metadata Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    {/* Payment & Ref */}
                    <div className="rounded-xl bg-[#12182b]/70 border border-slate-800/70 p-3.5 space-y-1.5">
                        <div className="flex items-center gap-2 text-slate-300 font-semibold">
                            <CreditCard className="size-3.5 text-blue-400 shrink-0" />
                            <span>{paymentMethodLabel}</span>
                        </div>
                        {order.paymentInfo?.id && !isCod && (
                            <div className="flex items-center gap-1.5 text-slate-400 flex-wrap">
                                <ShieldCheck className="size-3.5 text-slate-500 shrink-0" />
                                <span>Ref:</span>
                                <span className="font-mono text-[11px] bg-slate-900/90 border border-slate-800 px-2 py-0.5 rounded text-slate-300 break-all">
                                    {order.paymentInfo.id}
                                </span>
                            </div>
                        )}
                        {order.trackingInfo?.courierName || order.trackingInfo?.trackingNumber ? (
                            <div className="pt-1.5 mt-1.5 border-t border-slate-800/70 flex items-center justify-between gap-2 flex-wrap">
                                <div className="flex items-center gap-1.5 text-blue-300">
                                    <Truck className="size-3.5 shrink-0" />
                                    <span className="font-medium">
                                        {order.trackingInfo.courierName || "Courier"}
                                    </span>
                                    {order.trackingInfo.trackingNumber && (
                                        <span className="font-mono text-[11px] bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded text-blue-300">
                                            {order.trackingInfo.trackingNumber}
                                        </span>
                                    )}
                                </div>
                                {order.trackingInfo.trackingNumber && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleCopy(
                                                order.trackingInfo!.trackingNumber!,
                                                "tracking",
                                                "Tracking number"
                                            )
                                        }
                                        className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 transition-colors cursor-pointer"
                                        title="Copy Tracking Number"
                                    >
                                        {copiedField === "tracking" ? (
                                            <Check className="size-3.5 text-emerald-400" />
                                        ) : (
                                            <Copy className="size-3.5" />
                                        )}
                                    </button>
                                )}
                            </div>
                        ) : null}
                    </div>

                    {/* Shipping Address */}
                    {order.shippingInfo && (
                        <div className="rounded-xl bg-[#12182b]/70 border border-slate-800/70 p-3.5 space-y-1.5">
                            <div className="flex items-start gap-2 text-slate-300">
                                <MapPin className="size-3.5 text-indigo-400 shrink-0 mt-0.5" />
                                <span className="leading-relaxed">
                                    {[
                                        order.shippingInfo.address,
                                        order.shippingInfo.city,
                                        order.shippingInfo.country,
                                    ]
                                        .filter(Boolean)
                                        .join(", ")}
                                </span>
                            </div>
                            {order.shippingInfo.phoneNo && (
                                <div className="flex items-center gap-2 text-slate-400">
                                    <Phone className="size-3.5 text-slate-500 shrink-0" />
                                    <span className="font-mono">{order.shippingInfo.phoneNo}</span>
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Ordered Items List */}
                <div className="rounded-xl border border-slate-800/80 bg-[#12182b]/60 divide-y divide-slate-800/70 overflow-hidden">
                    {order.orderItems.map((item, idx) => {
                        const productLink = item.product ? `/products/${item.product}` : null;
                        const itemSubtotal = item.price * item.quantity;

                        return (
                            <div
                                key={`${item.product || item.name}-${idx}`}
                                className="p-3.5 flex items-center justify-between gap-4 hover:bg-slate-900/40 transition-colors"
                            >
                                <div className="flex items-center gap-3.5 min-w-0">
                                    <img
                                        src={item.image}
                                        alt={item.name}
                                        className="size-12 rounded-xl object-cover bg-slate-900 border border-slate-800 shrink-0"
                                    />
                                    <div className="min-w-0">
                                        {productLink ? (
                                            <Link
                                                to={productLink}
                                                className="text-sm font-semibold text-slate-100 hover:text-blue-400 transition-colors line-clamp-1 inline-flex items-center gap-1"
                                            >
                                                <span className="truncate">{item.name}</span>
                                            </Link>
                                        ) : (
                                            <p className="text-sm font-semibold text-slate-100 truncate">
                                                {item.name}
                                            </p>
                                        )}
                                        <p className="text-xs text-slate-400 mt-0.5">
                                            {formatPrice(item.price)} × {item.quantity}
                                        </p>
                                    </div>
                                </div>

                                <span className="text-sm font-bold text-slate-200 shrink-0">
                                    {formatPrice(itemSubtotal)}
                                </span>
                            </div>
                        );
                    })}
                </div>

                {/* Footer: Track Link & Total */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/70">
                    <div>
                        {trackUrl && (
                            <Link
                                to={trackUrl}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors"
                            >
                                <span>View Tracking Page</span>
                                <ExternalLink className="size-3.5" />
                            </Link>
                        )}
                    </div>

                    <div className="flex items-baseline gap-2.5 ml-auto">
                        <span className="text-xs font-medium text-slate-400">Order Total</span>
                        <span className="text-lg font-extrabold text-white">
                            {formatPrice(order.totalPrice)}
                        </span>
                    </div>
                </div>
            </div>
        </article>
    );
};
