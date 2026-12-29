import { Button } from "@/components/ui/button";
import { formatPrice } from "@/utils/formatCurrency";
import { PROVIDER_BRAND } from "../constants/payment.constants";
import type { ICartItem, IShippingInfo } from "@/types/cart.types";
import type { IManualPaymentAccount, ManualPaymentProvider } from "@/types/payment.types";
import type { PaymentTabType } from "./PaymentMethodTabs";
import {
    ArrowLeft,
    CheckCircle2,
    FileImage,
    Loader2,
    MapPin,
    PackageCheck,
    Pencil,
    Phone,
    ShieldCheck,
    ShoppingBag,
    Wallet,
} from "lucide-react";

interface OrderReviewStepProps {
    shippingInfo: IShippingInfo;
    cartItems: ICartItem[];
    itemsPrice: number;
    totalPrice: number;
    paymentMethod: PaymentTabType;
    selectedAccount?: IManualPaymentAccount;
    slipFile: File | null;
    slipPreview: string | null;
    isPlacingOrder: boolean;
    onEditShipping: () => void;
    onEditPayment: () => void;
    onConfirmOrder: () => void;
}

export const OrderReviewStep = ({
    shippingInfo,
    cartItems,
    itemsPrice,
    totalPrice,
    paymentMethod,
    selectedAccount,
    slipFile,
    slipPreview,
    isPlacingOrder,
    onEditShipping,
    onEditPayment,
    onConfirmOrder,
}: OrderReviewStepProps) => {
    const providerKey = (selectedAccount?.provider as ManualPaymentProvider) ?? "Other";
    const providerBrand = PROVIDER_BRAND[providerKey] ?? PROVIDER_BRAND.Other;
    const totalQuantity = cartItems.reduce((sum, item) => sum + item.qty, 0);

    return (
        <div className="space-y-6">
            {/* Step Header */}
            <div>
                <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
                    Review &amp; Confirm
                </h1>
                <p className="text-sm text-slate-400 mt-1">
                    Please verify your shipping details, payment method, and items before placing your order.
                </p>
            </div>

            {/* Shipping Details */}
            <section className="rounded-2xl border border-slate-800/90 bg-[#070913] p-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                        <MapPin className="size-4 text-blue-400" />
                        <span>Shipping Address</span>
                    </div>
                    <button
                        type="button"
                        disabled={isPlacingOrder}
                        onClick={onEditShipping}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                        <Pencil className="size-3" />
                        Edit
                    </button>
                </div>

                <div className="space-y-1.5 text-sm">
                    <p className="font-semibold text-white">{shippingInfo.address}</p>
                    <p className="text-slate-400 text-xs">
                        {shippingInfo.city}
                        {shippingInfo.zipCode ? `, ${shippingInfo.zipCode}` : ""}
                        {shippingInfo.country ? ` · ${shippingInfo.country}` : ""}
                    </p>
                    <p className="inline-flex items-center gap-1.5 text-xs text-slate-300 pt-0.5">
                        <Phone className="size-3.5 text-slate-500" />
                        <span className="font-mono">{shippingInfo.phoneNo}</span>
                    </p>
                </div>
            </section>

            {/* Payment Details */}
            <section className="rounded-2xl border border-slate-800/90 bg-[#070913] p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                        <Wallet className="size-4 text-blue-400" />
                        <span>Payment Method</span>
                    </div>
                    <button
                        type="button"
                        disabled={isPlacingOrder}
                        onClick={onEditPayment}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors disabled:opacity-50 cursor-pointer"
                    >
                        <Pencil className="size-3" />
                        Edit
                    </button>
                </div>

                {paymentMethod === "online" && selectedAccount ? (
                    <div className="space-y-3.5">
                        <div className="flex items-center gap-3.5">
                            <div
                                className={`size-10 shrink-0 rounded-xl text-white text-xs font-black flex items-center justify-center bg-linear-to-br ${providerBrand.accent}`}
                            >
                                {providerBrand.initials}
                            </div>
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <span className="text-sm font-bold text-white">
                                        Online Transfer · {selectedAccount.provider}
                                    </span>
                                </div>
                                <p className="text-xs text-slate-300 truncate">
                                    {selectedAccount.accountName} ·{" "}
                                    <span className="font-mono text-slate-400">
                                        {selectedAccount.accountNumber}
                                    </span>
                                </p>
                            </div>
                        </div>

                        {/* Uploaded Payment Slip Preview */}
                        {slipFile && (
                            <div className="rounded-xl border border-slate-800/80 bg-[#0e1322] p-3 flex items-center gap-3">
                                {slipPreview ? (
                                    <img
                                        src={slipPreview}
                                        alt="Uploaded payment slip"
                                        className="size-14 rounded-lg object-cover border border-slate-700/80 shrink-0"
                                    />
                                ) : (
                                    <div className="size-14 rounded-lg border border-slate-800 bg-slate-900 flex items-center justify-center text-slate-400 shrink-0">
                                        <FileImage className="size-5" />
                                    </div>
                                )}
                                <div className="min-w-0 flex-1">
                                    <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-400">
                                        <CheckCircle2 className="size-3.5" />
                                        Payment slip attached
                                    </div>
                                    <p className="text-xs font-medium text-slate-200 truncate mt-0.5">
                                        {slipFile.name}
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                        {(slipFile.size / 1024).toFixed(0)} KB
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="flex items-center gap-3.5">
                        <div className="size-10 shrink-0 rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                            <PackageCheck className="size-5" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-white">Cash on Delivery</p>
                            <p className="text-xs text-slate-400">
                                Pay exact cash directly to the courier when your order arrives.
                            </p>
                        </div>
                    </div>
                )}
            </section>

            {/* Order Items Summary */}
            <section className="rounded-2xl border border-slate-800/90 bg-[#070913] p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                        <ShoppingBag className="size-4 text-blue-400" />
                        <span>Order Items</span>
                    </div>
                    <span className="text-xs font-semibold text-slate-400">
                        {totalQuantity} {totalQuantity === 1 ? "item" : "items"}
                    </span>
                </div>

                <div className="divide-y divide-slate-800/80 max-h-64 overflow-y-auto pr-1">
                    {cartItems.map((item) => {
                        const imageUrl = item.images?.[0]?.url;
                        return (
                            <div
                                key={item._id}
                                className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="size-12 shrink-0 rounded-xl border border-slate-800 bg-[#0e1322] overflow-hidden flex items-center justify-center">
                                        {imageUrl ? (
                                            <img
                                                src={imageUrl}
                                                alt={item.name}
                                                className="size-full object-contain p-1"
                                            />
                                        ) : (
                                            <ShoppingBag className="size-4 text-slate-600" />
                                        )}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-white truncate">
                                            {item.name}
                                        </p>
                                        <p className="text-xs text-slate-400">
                                            Qty {item.qty} ×{" "}
                                            <span className="font-mono">
                                                {formatPrice(item.price)}
                                            </span>
                                        </p>
                                    </div>
                                </div>

                                <span className="text-sm font-mono font-bold text-slate-200 shrink-0">
                                    {formatPrice(item.price * item.qty)}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* Price Breakdown */}
            <section className="rounded-2xl border border-slate-800/90 bg-[#070913] p-5 space-y-2.5">
                <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Items Subtotal</span>
                    <span className="font-mono text-slate-200">
                        {formatPrice(itemsPrice)}
                    </span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Delivery Fee</span>
                    <span className="text-emerald-400 font-semibold">Included</span>
                </div>
                <div className="border-t border-slate-800/80 pt-3 flex items-center justify-between">
                    <span className="font-bold text-white text-sm">
                        {paymentMethod === "cod" ? "Total Payable on Delivery" : "Total Amount"}
                    </span>
                    <span className="font-mono font-black text-emerald-400 text-lg">
                        {formatPrice(totalPrice)}
                    </span>
                </div>
            </section>

            {/* Navigation & Confirm Actions */}
            <div className="flex flex-col-reverse sm:flex-row gap-3 pt-1">
                <Button
                    type="button"
                    variant="outline"
                    disabled={isPlacingOrder}
                    onClick={onEditPayment}
                    className="h-13 sm:w-44 rounded-2xl border-slate-700 bg-[#070913] text-slate-300 hover:bg-slate-800 hover:text-white font-semibold cursor-pointer"
                >
                    <ArrowLeft className="size-4 mr-2" />
                    Back
                </Button>

                <Button
                    type="button"
                    onClick={onConfirmOrder}
                    disabled={isPlacingOrder}
                    className="h-13 flex-1 rounded-2xl text-base font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/30 transition-all cursor-pointer"
                >
                    {isPlacingOrder ? (
                        <>
                            <Loader2 className="size-5 mr-2 animate-spin" />
                            Placing Order...
                        </>
                    ) : (
                        <>
                            <ShieldCheck className="size-5 mr-2" />
                            Confirm &amp; Place Order
                        </>
                    )}
                </Button>
            </div>

            <p className="text-center text-[11px] text-slate-500 leading-snug">
                {paymentMethod === "online"
                    ? "Your order and payment receipt will be submitted for verification right away."
                    : "You will receive an order tracking code immediately after confirmation."}
            </p>
        </div>
    );
};
