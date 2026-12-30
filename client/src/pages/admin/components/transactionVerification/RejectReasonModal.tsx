import { useState, memo } from "react";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { XCircle, Loader2, AlertTriangle } from "lucide-react";
import { formatAdminOrderCode, isCodOrder } from "@/utils/orderHelpers";
import type { IAdminOrder } from "@/types/order.types";

interface RejectReasonModalProps {
    isOpen: boolean;
    order: IAdminOrder;
    rejectionReason: string;
    onReasonChange: (value: string) => void;
    isVerifying: boolean;
    onSubmit: () => void;
    onClose: () => void;
}

export const RejectReasonModal = memo(
    ({
        isOpen,
        order,
        rejectionReason,
        onReasonChange,
        isVerifying,
        onSubmit,
        onClose,
    }: RejectReasonModalProps) => {
        const [isReviewed, setIsReviewed] = useState(false);

        const isCOD = isCodOrder(order.paymentInfo?.id);
        const displayOrderCode = formatAdminOrderCode(order.orderCode, order._id);

        const handleReasonChange = (value: string) => {
            setIsReviewed(false);
            onReasonChange(value);
        };

        const isSubmitDisabled = isVerifying || !rejectionReason.trim() || !isReviewed;

        return (
            <Dialog open={isOpen} onOpenChange={(open) => !open && !isVerifying && onClose()}>
                <DialogContent className="max-w-md bg-slate-900 border-slate-800 text-slate-100 rounded-2xl p-6 shadow-2xl">
                    <DialogHeader className="border-b border-slate-800 pb-3">
                        <DialogTitle className="flex items-center gap-2.5 text-rose-400 text-lg font-bold">
                            <XCircle className="size-6 shrink-0" />
                            {isCOD ? "Reject COD Order" : "Reject Payment"}
                        </DialogTitle>
                    </DialogHeader>

                    <div className="space-y-4 py-2">
                        <p className="text-sm text-slate-400 leading-relaxed">
                            Please write a short reason for rejecting order{" "}
                            <span className="font-mono font-bold text-white">
                                {displayOrderCode}
                            </span>
                            . This reason will be emailed to{" "}
                            <span className="font-semibold text-slate-200">
                                {order.user?.email || "the customer"}
                            </span>
                            .
                        </p>

                        <div className="space-y-2">
                            <label
                                htmlFor="rejection-reason"
                                className="text-xs font-semibold text-slate-400 uppercase tracking-wider block"
                            >
                                Reason for Rejection
                            </label>
                            <Textarea
                                id="rejection-reason"
                                rows={4}
                                placeholder={
                                    isCOD
                                        ? "e.g. Delivery address is outside our service area / Could not reach customer by phone..."
                                        : "e.g. Payment slip is unclear or transferred amount does not match the order total..."
                                }
                                value={rejectionReason}
                                onChange={(e) => handleReasonChange(e.target.value)}
                                disabled={isVerifying}
                                className="bg-slate-950 text-slate-100 border-slate-800 focus-visible:ring-rose-500 rounded-xl resize-none text-xs"
                            />
                        </div>

                        {/* Confirmation Checkbox */}
                        <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl flex items-start gap-3">
                            <input
                                type="checkbox"
                                id="confirm-reason-check"
                                checked={isReviewed}
                                onChange={(e) => setIsReviewed(e.target.checked)}
                                disabled={!rejectionReason.trim() || isVerifying}
                                className="mt-0.5 size-4 rounded border-slate-700 bg-slate-950 accent-rose-600 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                            />
                            <label
                                htmlFor="confirm-reason-check"
                                className={`text-xs leading-relaxed select-none ${
                                    !rejectionReason.trim() || isVerifying
                                        ? "text-slate-500 cursor-not-allowed"
                                        : "text-amber-200/90 cursor-pointer"
                                }`}
                            >
                                <span className="font-semibold text-amber-400 items-center gap-1 inline-flex mr-1">
                                    <AlertTriangle className="size-3.5" /> Confirm:
                                </span>
                                Send this reason to the customer and cancel the order.
                            </label>
                        </div>
                    </div>

                    <DialogFooter className="pt-3 border-t border-slate-800 gap-2 sm:gap-0">
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={onClose}
                            disabled={isVerifying}
                            className="text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl cursor-pointer"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="default"
                            onClick={onSubmit}
                            disabled={isSubmitDisabled}
                            className="bg-rose-600 hover:bg-rose-500 disabled:opacity-40 disabled:cursor-not-allowed text-white min-w-32 flex items-center justify-center gap-2 rounded-xl transition-all cursor-pointer"
                        >
                            {isVerifying ? (
                                <>
                                    <Loader2 className="size-4 animate-spin" />
                                    <span>Rejecting...</span>
                                </>
                            ) : isCOD ? (
                                "Reject Order"
                            ) : (
                                "Reject Payment"
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        );
    }
);

RejectReasonModal.displayName = "RejectReasonModal";
