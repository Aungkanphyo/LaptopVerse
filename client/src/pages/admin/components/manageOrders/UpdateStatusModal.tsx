import { useState } from "react";
import { Link } from "react-router-dom";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    Loader2,
    Truck,
    CheckCircle2,
    XCircle,
    Package,
    AlertTriangle,
    Banknote,
    Clock,
} from "lucide-react";
import {
    buildTransactionVerificationUrl,
    formatAdminOrderCode,
    getEffectiveSettlementStatus,
    getPaymentStatusLabel,
    isCodOrder,
} from "@/utils/orderHelpers";
import { cn } from "@/lib/utils";
import type {
    CodSettlementInputType,
    IAdminOrder,
    OrderStatus,
} from "@/types/order.types";

interface UpdateStatusModalProps {
    order: IAdminOrder;
    returnTo?: string;
    isOpen: boolean;
    isUpdating: boolean;
    onClose: () => void;
    onSubmit: (payload: {
        id: string;
        status: OrderStatus;
        courierName?: string;
        trackingNumber?: string;
        cancellationReason?: string;
        codSettlementType?: CodSettlementInputType;
        settlementReference?: string;
        settlementNote?: string;
    }) => void;
}

const STATUS_OPTIONS: { status: OrderStatus; icon: typeof Package; activeClass: string }[] = [
    { status: "Processing", icon: Package, activeClass: "bg-blue-600 hover:bg-blue-500 text-white" },
    { status: "Shipped", icon: Truck, activeClass: "bg-purple-600 hover:bg-purple-500 text-white" },
    { status: "Delivered", icon: CheckCircle2, activeClass: "bg-emerald-600 hover:bg-emerald-500 text-white" },
    { status: "Cancelled", icon: XCircle, activeClass: "bg-rose-600 hover:bg-rose-500 text-white" },
];

const ALLOWED_STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
    Processing: ["Shipped", "Cancelled"],
    Shipped: ["Delivered", "Cancelled"],
    Delivered: [],
    Cancelled: [],
};

export const UpdateStatusModal = ({
    order,
    returnTo,
    isOpen,
    isUpdating,
    onClose,
    onSubmit,
}: UpdateStatusModalProps) => {
    const isPaymentVerified = order.paymentInfo?.status === "succeeded";
    const isCOD = isCodOrder(order.paymentInfo?.id);
    const isAlreadySettled = getEffectiveSettlementStatus(order) === "received";

    const [selectedStatus, setSelectedStatus] = useState<OrderStatus>(order.orderStatus);
    const [courierName, setCourierName] = useState(order.trackingInfo?.courierName || "");
    const [trackingNumber, setTrackingNumber] = useState(order.trackingInfo?.trackingNumber || "");
    const [cancellationReason, setCancellationReason] = useState(order?.cancellationReason || "");
    const [codSettlementType, setCodSettlementType] = useState<CodSettlementInputType>(
        order.settlementInfo?.method === "cod_upfront" ? "cod_upfront" : "cod_deferred"
    );
    const [settlementReference, setSettlementReference] = useState(
        order.settlementInfo?.reference || ""
    );
    const [settlementNote, setSettlementNote] = useState(order.settlementInfo?.note || "");

    if (!order) return null;

    const displayOrderCode = formatAdminOrderCode(order.orderCode, order._id);
    const allowedNextStatuses = ALLOWED_STATUS_TRANSITIONS[order.orderStatus] ?? [];
    const isSubmitBlocked =
        isUpdating ||
        !isPaymentVerified ||
        selectedStatus === order.orderStatus ||
        !allowedNextStatuses.includes(selectedStatus);

    const handleFormSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitBlocked) return;

        const includeCodSettlement =
            selectedStatus === "Shipped" && isCOD && !isAlreadySettled;

        onSubmit({
            id: order._id,
            status: selectedStatus,
            courierName: selectedStatus === "Shipped" ? courierName.trim() : undefined,
            trackingNumber: selectedStatus === "Shipped" ? trackingNumber.trim() : undefined,
            cancellationReason:
                selectedStatus === "Cancelled" ? cancellationReason.trim() : undefined,
            codSettlementType: includeCodSettlement ? codSettlementType : undefined,
            settlementReference:
                includeCodSettlement && codSettlementType === "cod_upfront"
                    ? settlementReference.trim() || undefined
                    : undefined,
            settlementNote:
                includeCodSettlement && codSettlementType === "cod_upfront"
                    ? settlementNote.trim() || undefined
                    : undefined,
        });
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-md w-[calc(100%-2rem)] max-h-[90vh] overflow-y-auto bg-slate-900 border-slate-800 text-slate-100 p-6 rounded-2xl shadow-2xl">
                <DialogHeader className="border-b border-slate-800 pb-3 pr-8">
                    <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
                        <Package className="size-5 text-blue-400 shrink-0" /> Update Order Status
                    </DialogTitle>
                    <p className="text-xs text-slate-400 font-mono">{displayOrderCode}</p>
                </DialogHeader>

                <form onSubmit={handleFormSubmit} className="space-y-5 pt-3">
                    {!isPaymentVerified && (
                        <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-start gap-2.5 text-xs text-amber-200/90">
                            <AlertTriangle className="size-4 text-amber-400 shrink-0 mt-0.5" />
                            <p className="leading-relaxed">
                                Payment status is{" "}
                                <span className="font-semibold text-amber-300">
                                    {getPaymentStatusLabel(order.paymentInfo?.status, isCOD)}
                                </span>
                                . Please approve or reject this order in{" "}
                                <Link
                                    to={buildTransactionVerificationUrl(
                                        order._id,
                                        order.paymentInfo?.id,
                                        { mode: "verify", returnTo }
                                    )}
                                    onClick={onClose}
                                    className="underline font-semibold text-amber-300 hover:text-amber-200"
                                >
                                    Transactions
                                </Link>{" "}
                                before updating its delivery status.
                            </p>
                        </div>
                    )}

                    {/* Status Selection Buttons */}
                    <div className="space-y-2">
                        <label className="text-xs font-bold uppercase text-slate-400 tracking-wider">
                            Choose Next Delivery Step
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                            {STATUS_OPTIONS.map(({ status: st, icon: Icon, activeClass }) => {
                                const isSelected = selectedStatus === st;
                                const isAllowedTransition = allowedNextStatuses.includes(st);
                                const isOptionDisabled =
                                    isUpdating || !isPaymentVerified || !isAllowedTransition;

                                return (
                                    <Button
                                        key={st}
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={isOptionDisabled}
                                        onClick={() => setSelectedStatus(st)}
                                        className={`rounded-xl capitalize justify-start gap-2 border-slate-800 transition-all disabled:cursor-not-allowed cursor-pointer ${
                                            isSelected && !isOptionDisabled
                                                ? activeClass
                                                : "bg-slate-950 text-slate-400 hover:text-white hover:bg-slate-900"
                                        }`}
                                    >
                                        <Icon className="size-4" />
                                        <span>{st}</span>
                                    </Button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Conditional Input: Tracking Info & COD Cash Mode when status is Shipped */}
                    {selectedStatus === "Shipped" && isPaymentVerified && (
                        <div className="space-y-3 animate-in fade-in">
                            <div className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl space-y-3">
                                <div className="text-xs font-semibold text-purple-400 flex items-center gap-1.5">
                                    <Truck className="size-4" /> Delivery &amp; Courier Info
                                </div>
                                <div className="space-y-1.5">
                                    <label htmlFor="courierName" className="text-xs text-slate-400">
                                        Delivery Company / Courier
                                    </label>
                                    <Input
                                        id="courierName"
                                        placeholder="e.g. Royal Express, Ninja Van, Bus Gate..."
                                        value={courierName}
                                        onChange={(e) => setCourierName(e.target.value)}
                                        className="bg-slate-900 border-slate-800 text-xs text-white rounded-lg focus-visible:ring-purple-500"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label htmlFor="trackingNumber" className="text-xs text-slate-400">
                                        Tracking Number (optional)
                                    </label>
                                    <Input
                                        id="trackingNumber"
                                        placeholder="e.g. REX-98765432"
                                        value={trackingNumber}
                                        onChange={(e) => setTrackingNumber(e.target.value)}
                                        className="bg-slate-900 border-slate-800 text-xs text-white rounded-lg focus-visible:ring-purple-500 font-mono"
                                    />
                                </div>
                            </div>

                            {/* COD Cash Timing */}
                            {isCOD && !isAlreadySettled && (
                                <div className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl space-y-3">
                                    <div className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                                        <Banknote className="size-4" /> When do you receive the COD cash?
                                    </div>

                                    <div className="grid grid-cols-1 gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setCodSettlementType("cod_deferred")}
                                            className={cn(
                                                "p-3 rounded-xl border text-left transition-all cursor-pointer",
                                                codSettlementType === "cod_deferred"
                                                    ? "border-amber-500/50 bg-amber-500/10 text-amber-100"
                                                    : "border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700"
                                            )}
                                        >
                                            <div className="flex items-center gap-2 text-xs font-semibold">
                                                <Clock className="size-3.5 text-amber-400 shrink-0" />
                                                <span>Pay Later (After Delivery)</span>
                                            </div>
                                            <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                                                You will collect the money from the courier later (for example, after delivery or weekly payout).
                                            </p>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => setCodSettlementType("cod_upfront")}
                                            className={cn(
                                                "p-3 rounded-xl border text-left transition-all cursor-pointer",
                                                codSettlementType === "cod_upfront"
                                                    ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-100"
                                                    : "border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-700"
                                            )}
                                        >
                                            <div className="flex items-center gap-2 text-xs font-semibold">
                                                <Banknote className="size-3.5 text-emerald-400 shrink-0" />
                                                <span>Paid Upfront at Pickup</span>
                                            </div>
                                            <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                                                The courier already paid you for this item when picking up the parcel. Marks cash as received now.
                                            </p>
                                        </button>
                                    </div>

                                    {codSettlementType === "cod_upfront" && (
                                        <div className="space-y-2.5 pt-1 border-t border-slate-800/80">
                                            <div className="space-y-1">
                                                <label
                                                    htmlFor="upfront-ref"
                                                    className="text-[11px] text-slate-400"
                                                >
                                                    Payment Reference (optional)
                                                </label>
                                                <Input
                                                    id="upfront-ref"
                                                    maxLength={120}
                                                    placeholder="e.g. Paid in cash at pickup / KPay slip #"
                                                    value={settlementReference}
                                                    onChange={(e) => setSettlementReference(e.target.value)}
                                                    className="h-8 bg-slate-900 border-slate-800 text-xs text-white rounded-lg focus-visible:ring-emerald-500"
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label
                                                    htmlFor="upfront-note"
                                                    className="text-[11px] text-slate-400"
                                                >
                                                    Note (optional)
                                                </label>
                                                <Input
                                                    id="upfront-note"
                                                    maxLength={500}
                                                    placeholder="Optional note..."
                                                    value={settlementNote}
                                                    onChange={(e) => setSettlementNote(e.target.value)}
                                                    className="h-8 bg-slate-900 border-slate-800 text-xs text-white rounded-lg focus-visible:ring-emerald-500"
                                                />
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Conditional Input: Reason when status is Cancelled */}
                    {selectedStatus === "Cancelled" && (
                        <div className="p-3.5 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2 animate-in fade-in">
                            <label className="text-xs font-semibold text-rose-400 flex items-center gap-1.5">
                                <XCircle className="size-4" /> Reason for Cancellation
                            </label>
                            <Textarea
                                rows={3}
                                placeholder="e.g. Customer asked to cancel / Item returned by courier..."
                                value={cancellationReason}
                                onChange={(e) => setCancellationReason(e.target.value)}
                                className="bg-slate-900 border-slate-800 text-xs text-white rounded-lg focus-visible:ring-rose-500"
                            />
                        </div>
                    )}

                    <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={onClose}
                            disabled={isUpdating}
                            className="text-slate-400 hover:text-white rounded-xl text-xs cursor-pointer"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={isSubmitBlocked}
                            className="bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs min-w-28 flex items-center justify-center gap-2 disabled:cursor-not-allowed cursor-pointer"
                        >
                            {isUpdating ? <Loader2 className="size-4 animate-spin" /> : "Save Changes"}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};
