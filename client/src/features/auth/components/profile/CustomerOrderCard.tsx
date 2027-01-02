import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
    Banknote,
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
    type LucideIcon,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import type { IOrder, OrderStatus, PaymentStatus } from "@/types/order.types";
import { formatPrice } from "@/utils/formatCurrency";
import { copyToClipboard } from "@/features/cart/utils/paymentHelpers";
import {
    formatCustomerPaymentMethod,
    getCustomerPaymentStatusMeta,
    isCodOrder,
    type CustomerPaymentBadgeTone,
} from "@/utils/orderHelpers";
import { OrderStatusStepper } from "./OrderStatusStepper";

interface CustomerOrderCardProps {
    order: IOrder;
}

interface StatusBadgeConfig {
    readonly label: string;
    readonly icon: LucideIcon;
    readonly className: string;
}

const BADGE_BASE_CLASS =
    "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border";

const ORDER_STATUS_BADGE_CONFIG: Readonly<Record<OrderStatus, StatusBadgeConfig>> = {
    Delivered: {
        label: "Delivered",
        icon: CheckCircle2,
        className: "bg-emerald-500/10 text-emerald-400 border-emerald-500/25",
    },
    Shipped: {
        label: "Shipped",
        icon: Truck,
        className: "bg-blue-500/10 text-blue-400 border-blue-500/25",
    },
    Cancelled: {
        label: "Cancelled",
        icon: XCircle,
        className: "bg-rose-500/10 text-rose-400 border-rose-500/25",
    },
    Processing: {
        label: "Processing",
        icon: Clock,
        className: "bg-indigo-500/10 text-indigo-300 border-indigo-500/25",
    },
};

const PAYMENT_BADGE_TONE_CONFIG: Readonly<
    Record<CustomerPaymentBadgeTone, Omit<StatusBadgeConfig, "label">>
> = {
    success: {
        icon: CheckCircle2,
        className: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    },
    danger: {
        icon: XCircle,
        className: "bg-rose-500/10 text-rose-400 border-rose-500/20",
    },
    warning: {
        icon: Clock,
        className: "bg-amber-500/10 text-amber-400 border-amber-500/20",
    },
};

const renderOrderStatusBadge = (status: OrderStatus) => {
    const config = ORDER_STATUS_BADGE_CONFIG[status] ?? ORDER_STATUS_BADGE_CONFIG.Processing;
    const Icon = config.icon;
    return (
        <span className={`${BADGE_BASE_CLASS} ${config.className}`}>
            <Icon className="size-3.5" />
            {config.label}
        </span>
    );
};

const renderPaymentStatusBadge = (status: PaymentStatus | undefined, isCod: boolean) => {
    const { label, tone } = getCustomerPaymentStatusMeta(status, isCod);
    const { icon: Icon, className } = PAYMENT_BADGE_TONE_CONFIG[tone];
    return (
        <span className={`${BADGE_BASE_CLASS} ${className}`}>
            <Icon className="size-3.5" />
            {label}
        </span>
    );
};

const formatPlacedDate = (dateValue?: string): string => {
    if (!dateValue) return "";
    const parsed = new Date(dateValue);
    return Number.isNaN(parsed.getTime()) ? "" : format(parsed, "MMM d, yyyy · h:mm a");
};

export const CustomerOrderCard = ({ order }: CustomerOrderCardProps) => {
    const [copiedField, setCopiedField] = useState<"order" | "tracking" | null>(null);
    const copyResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (copyResetTimerRef.current) {
                clearTimeout(copyResetTimerRef.current);
            }
        };
    }, []);

    const displayCode = order.orderCode || order._id;
    const placedDate = formatPlacedDate(order.createdAt);
    const isCod = isCodOrder(order.paymentInfo?.id);
    const paymentMethodLabel = formatCustomerPaymentMethod(order.paymentInfo?.id);

    const handleCopy = async (value: string, field: "order" | "tracking", label: string) => {
        const ok = await copyToClipboard(value);
        if (ok) {
            setCopiedField(field);
            toast.success(`${label} copied`);
            if (copyResetTimerRef.current) {
                clearTimeout(copyResetTimerRef.current);
            }
            copyResetTimerRef.current = setTimeout(() => {
                setCopiedField(null);
                copyResetTimerRef.current = null;
            }, 1800);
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
                    {renderOrderStatusBadge(order.orderStatus)}
                    {renderPaymentStatusBadge(order.paymentInfo?.status, isCod)}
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
                            {isCod ? (
                                <Banknote className="size-3.5 text-emerald-400 shrink-0" />
                            ) : (
                                <CreditCard className="size-3.5 text-blue-400 shrink-0" />
                            )}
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
