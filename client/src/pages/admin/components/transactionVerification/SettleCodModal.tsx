import { useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Banknote, CheckCircle2, Loader2, Truck } from "lucide-react";
import { formatPrice } from "@/utils/formatCurrency";
import { formatLocalDateInput } from "@/utils/dateFilter";
import { formatAdminOrderCode } from "@/utils/orderHelpers";
import type { IAdminOrder } from "@/types/order.types";

export interface SettleCodSubmitPayload {
    reference?: string;
    note?: string;
    receivedAt?: string;
}

interface SettleCodModalProps {
    orders: IAdminOrder[];
    isOpen: boolean;
    isSettling: boolean;
    onClose: () => void;
    onConfirm: (payload: SettleCodSubmitPayload) => void;
}

export const SettleCodModal = ({
    orders,
    isOpen,
    isSettling,
    onClose,
    onConfirm,
}: SettleCodModalProps) => {
    const [receivedDate, setReceivedDate] = useState<string>(() =>
        formatLocalDateInput(new Date())
    );
    const [reference, setReference] = useState("");
    const [note, setNote] = useState("");

    if (orders.length === 0) return null;

    const isBulk = orders.length > 1;
    const totalAmount = orders.reduce((sum, order) => sum + (order.totalPrice || 0), 0);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (isSettling) return;
        onConfirm({
            reference: reference.trim() || undefined,
            note: note.trim() || undefined,
            receivedAt: receivedDate || undefined,
        });
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && !isSettling && onClose()}>
            <DialogContent className="sm:max-w-lg w-[calc(100%-2rem)] bg-slate-900 border-slate-800 text-slate-100 p-6 rounded-2xl shadow-2xl">
                <DialogHeader className="border-b border-slate-800 pb-3 pr-8 text-left">
                    <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
                        <Banknote className="size-5 text-emerald-400 shrink-0" />
                        {isBulk
                            ? `Record Cash Received (${orders.length} Orders)`
                            : "Record COD Cash Received"}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-slate-400">
                        {isBulk
                            ? "Confirm that you have received the cash or bank transfer for these COD orders."
                            : "Confirm that you have received the cash or bank transfer for this COD order."}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                    {/* Summary Highlight */}
                    <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-between gap-3">
                        <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-300/90">
                                {isBulk
                                    ? `Total Cash Received (${orders.length} Orders)`
                                    : formatAdminOrderCode(orders[0].orderCode, orders[0]._id)}
                            </p>
                            {!isBulk && (
                                <p className="text-xs text-slate-300 mt-0.5">
                                    {orders[0].user?.fullName || orders[0].user?.name || "Customer"}
                                    {orders[0].trackingInfo?.courierName
                                        ? ` · ${orders[0].trackingInfo.courierName}`
                                        : ""}
                                </p>
                            )}
                        </div>
                        <span className="text-lg font-extrabold text-emerald-300 tabular-nums shrink-0">
                            {formatPrice(totalAmount)}
                        </span>
                    </div>

                    {/* Selected Orders List */}
                    {isBulk && (
                        <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/60 divide-y divide-slate-800/70">
                            {orders.map((order) => (
                                <div
                                    key={order._id}
                                    className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                                >
                                    <div className="min-w-0 flex items-center gap-2">
                                        <span className="font-mono font-semibold text-slate-200 shrink-0">
                                            {formatAdminOrderCode(order.orderCode, order._id)}
                                        </span>
                                        <Badge className="bg-slate-800 text-slate-300 border-slate-700 text-[10px] px-1.5 py-0">
                                            {order.orderStatus}
                                        </Badge>
                                        {order.trackingInfo?.courierName && (
                                            <span className="text-slate-400 truncate inline-flex items-center gap-1">
                                                <Truck className="size-3 shrink-0" />
                                                {order.trackingInfo.courierName}
                                            </span>
                                        )}
                                    </div>
                                    <span className="font-semibold text-slate-200 tabular-nums shrink-0">
                                        {formatPrice(order.totalPrice)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Optional Payment Details */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <label
                                htmlFor="cod-received-date"
                                className="text-xs font-medium text-slate-300"
                            >
                                Date Received
                            </label>
                            <input
                                id="cod-received-date"
                                type="date"
                                value={receivedDate}
                                onChange={(e) => setReceivedDate(e.target.value)}
                                className="w-full h-9 rounded-xl border border-slate-800 bg-slate-950 px-3 text-xs text-slate-100 scheme-dark focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label
                                htmlFor="cod-payout-ref"
                                className="text-xs font-medium text-slate-300"
                            >
                                Receipt / Transfer Reference (optional)
                            </label>
                            <Input
                                id="cod-payout-ref"
                                maxLength={120}
                                placeholder="e.g. Royal Express payout, KPay slip #"
                                value={reference}
                                onChange={(e) => setReference(e.target.value)}
                                className="h-9 bg-slate-950 border-slate-800 text-xs text-slate-100 rounded-xl focus-visible:ring-emerald-500 placeholder:text-slate-500"
                            />
                        </div>
                    </div>

                    <div className="space-y-1.5">
                        <label
                            htmlFor="cod-settlement-note"
                            className="text-xs font-medium text-slate-300"
                        >
                            Note (optional)
                        </label>
                        <Textarea
                            id="cod-settlement-note"
                            rows={2}
                            maxLength={500}
                            placeholder="e.g. Transferred to KBZPay business account..."
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            className="bg-slate-950 border-slate-800 text-xs text-slate-100 rounded-xl focus-visible:ring-emerald-500 placeholder:text-slate-500"
                        />
                    </div>

                    <DialogFooter className="pt-2 border-t border-slate-800 flex flex-col-reverse sm:flex-row gap-2 sm:justify-end bg-transparent p-0">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={onClose}
                            disabled={isSettling}
                            className="text-slate-400 hover:text-white rounded-xl text-xs cursor-pointer"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={isSettling}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs gap-1.5 font-semibold cursor-pointer"
                        >
                            {isSettling ? (
                                <>
                                    <Loader2 className="size-3.5 animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <CheckCircle2 className="size-3.5" />
                                    {isBulk
                                        ? `Confirm Cash Received (${orders.length})`
                                        : "Confirm Cash Received"}
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};
