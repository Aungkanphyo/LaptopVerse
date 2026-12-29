import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";
import type { PaymentAccountDraft } from "./paymentSettings.utils";

interface DeleteAccountDialogProps {
    account: PaymentAccountDraft | null;
    onClose: () => void;
    onConfirm: () => void;
}

export const DeleteAccountDialog = ({
    account,
    onClose,
    onConfirm,
}: DeleteAccountDialogProps) => {
    return (
        <Dialog open={Boolean(account)} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="bg-[#0e1322] border border-slate-800 text-slate-100 sm:max-w-md rounded-2xl shadow-2xl">
                <DialogHeader>
                    <div className="flex items-start gap-3.5">
                        <div className="size-10 shrink-0 rounded-xl border border-rose-500/20 bg-rose-500/10 flex items-center justify-center text-rose-400">
                            <AlertTriangle className="size-5" />
                        </div>
                        <div className="space-y-1">
                            <DialogTitle className="text-base font-bold text-white">
                                Remove Payment Account
                            </DialogTitle>
                            <DialogDescription className="text-sm text-slate-400">
                                Are you sure you want to remove{" "}
                                <span className="font-semibold text-white">
                                    {account?.provider}
                                </span>
                                {account?.accountName.trim()
                                    ? ` (${account.accountName.trim()})`
                                    : ""}
                                ? Changes take effect once you save settings.
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                {account?.accountNumber.trim() && (
                    <div className="rounded-xl border border-slate-800 bg-[#070913] px-3.5 py-2.5 flex items-center justify-between text-xs">
                        <span className="text-slate-400">Account Number</span>
                        <span className="font-mono font-semibold text-slate-200">
                            {account.accountNumber.trim()}
                        </span>
                    </div>
                )}

                <DialogFooter className="mt-1 flex flex-col-reverse sm:flex-row gap-2 bg-transparent border-t-0 p-0">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        className="w-full sm:w-auto border-slate-700 bg-slate-800/50 text-slate-300 hover:bg-slate-800 hover:text-white rounded-xl cursor-pointer"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        onClick={onConfirm}
                        className="w-full sm:w-auto bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-xl cursor-pointer"
                    >
                        Remove Account
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
