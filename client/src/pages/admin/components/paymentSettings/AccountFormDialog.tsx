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
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import type { ManualPaymentProvider } from "@/types/payment.types";
import { Check, Wallet } from "lucide-react";
import { ToggleSwitch } from "./ToggleSwitch";
import {
    PROVIDER_NEUTRAL_META,
    PROVIDER_OPTIONS,
    validateAccountDraft,
    type AccountFormErrors,
    type PaymentAccountDraft,
} from "./paymentSettings.utils";

interface AccountFormDialogProps {
    open: boolean;
    mode: "create" | "edit";
    initialAccount: PaymentAccountDraft | null;
    onOpenChange: (open: boolean) => void;
    onSubmit: (account: PaymentAccountDraft) => void;
}

interface AccountFormBodyProps {
    mode: "create" | "edit";
    initialAccount: PaymentAccountDraft;
    onCancel: () => void;
    onSubmit: (account: PaymentAccountDraft) => void;
}

const AccountFormBody = ({
    mode,
    initialAccount,
    onCancel,
    onSubmit,
}: AccountFormBodyProps) => {
    const [form, setForm] = useState<PaymentAccountDraft>(initialAccount);
    const [errors, setErrors] = useState<AccountFormErrors>({});

    const updateField = <K extends keyof PaymentAccountDraft>(
        key: K,
        value: PaymentAccountDraft[K]
    ) => {
        setForm((prev) => ({ ...prev, [key]: value }));
        if (key in errors) {
            setErrors((prev) => ({ ...prev, [key]: undefined }));
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const nextErrors = validateAccountDraft(form);
        if (Object.keys(nextErrors).length > 0) {
            setErrors(nextErrors);
            return;
        }
        onSubmit(form);
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <DialogHeader>
                <DialogTitle className="text-lg font-bold text-white flex items-center gap-2.5">
                    <span className="size-8 rounded-xl border border-slate-700/80 bg-slate-800/70 flex items-center justify-center text-slate-200">
                        <Wallet className="size-4" />
                    </span>
                    {mode === "create" ? "Add Payment Account" : "Edit Payment Account"}
                </DialogTitle>
                <DialogDescription className="text-slate-400 text-sm">
                    Configure the receiving account details displayed to customers during manual checkout.
                </DialogDescription>
            </DialogHeader>

            {/* Provider selector pills (brand-neutral) */}
            <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-300">
                    Payment Provider <span className="text-rose-400">*</span>
                </Label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {PROVIDER_OPTIONS.map((provider: ManualPaymentProvider) => {
                        const meta = PROVIDER_NEUTRAL_META[provider];
                        const selected = form.provider === provider;
                        return (
                            <button
                                key={provider}
                                type="button"
                                onClick={() => updateField("provider", provider)}
                                className={cn(
                                    "flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-all cursor-pointer",
                                    selected
                                        ? "border-blue-500 bg-blue-500/10 text-white ring-1 ring-blue-500/40"
                                        : "border-slate-800 bg-[#070913] text-slate-300 hover:border-slate-700 hover:text-white"
                                )}
                            >
                                <div className="flex items-center gap-2 min-w-0">
                                    <span
                                        className={cn(
                                            "size-6 shrink-0 rounded-md border flex items-center justify-center text-[10px] font-black",
                                            selected
                                                ? "border-blue-400/40 bg-blue-500/20 text-blue-200"
                                                : "border-slate-700 bg-slate-800/80 text-slate-300"
                                        )}
                                    >
                                        {meta.monogram}
                                    </span>
                                    <span className="text-xs font-semibold truncate">
                                        {meta.label}
                                    </span>
                                </div>
                                {selected && (
                                    <Check className="size-3.5 shrink-0 text-blue-400" />
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Holder Name & Account Number */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                    <Label
                        htmlFor="payment-account-name"
                        className="text-xs font-semibold text-slate-300"
                    >
                        Account Holder Name <span className="text-rose-400">*</span>
                    </Label>
                    <Input
                        id="payment-account-name"
                        value={form.accountName}
                        onChange={(e) => updateField("accountName", e.target.value)}
                        placeholder="e.g. U Kyaw Zin"
                        maxLength={120}
                        className={cn(
                            "h-11 rounded-xl bg-[#070913] border-slate-800 text-slate-100 placeholder:text-slate-600",
                            errors.accountName && "border-rose-500/70"
                        )}
                    />
                    {errors.accountName && (
                        <p className="text-[11px] text-rose-400">{errors.accountName}</p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label
                        htmlFor="payment-account-number"
                        className="text-xs font-semibold text-slate-300"
                    >
                        Account Number <span className="text-rose-400">*</span>
                    </Label>
                    <Input
                        id="payment-account-number"
                        value={form.accountNumber}
                        onChange={(e) => updateField("accountNumber", e.target.value)}
                        placeholder="e.g. 09-777-888-999"
                        maxLength={64}
                        className={cn(
                            "h-11 rounded-xl bg-[#070913] border-slate-800 font-mono text-slate-100 placeholder:font-sans placeholder:text-slate-600",
                            errors.accountNumber && "border-rose-500/70"
                        )}
                    />
                    {errors.accountNumber && (
                        <p className="text-[11px] text-rose-400">{errors.accountNumber}</p>
                    )}
                </div>
            </div>

            {/* Optional Phone & Note */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                    <Label
                        htmlFor="payment-account-phone"
                        className="text-xs font-semibold text-slate-300"
                    >
                        Contact Phone{" "}
                        <span className="font-normal text-slate-500">(optional)</span>
                    </Label>
                    <Input
                        id="payment-account-phone"
                        value={form.phoneNumber}
                        onChange={(e) => updateField("phoneNumber", e.target.value)}
                        placeholder="e.g. 09-123-456-789"
                        maxLength={32}
                        className={cn(
                            "h-11 rounded-xl bg-[#070913] border-slate-800 text-slate-100 placeholder:text-slate-600",
                            errors.phoneNumber && "border-rose-500/70"
                        )}
                    />
                    {errors.phoneNumber && (
                        <p className="text-[11px] text-rose-400">{errors.phoneNumber}</p>
                    )}
                </div>

                <div className="space-y-1.5">
                    <Label
                        htmlFor="payment-account-note"
                        className="text-xs font-semibold text-slate-300"
                    >
                        Transfer Note{" "}
                        <span className="font-normal text-slate-500">(optional)</span>
                    </Label>
                    <Input
                        id="payment-account-note"
                        value={form.note}
                        onChange={(e) => updateField("note", e.target.value)}
                        placeholder="e.g. Main business account"
                        maxLength={200}
                        className={cn(
                            "h-11 rounded-xl bg-[#070913] border-slate-800 text-slate-100 placeholder:text-slate-600",
                            errors.note && "border-rose-500/70"
                        )}
                    />
                    {errors.note && (
                        <p className="text-[11px] text-rose-400">{errors.note}</p>
                    )}
                </div>
            </div>

            {/* Active switch row */}
            <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#070913] px-4 py-3">
                <div>
                    <p className="text-sm font-semibold text-white">
                        Show at Checkout
                    </p>
                    <p className="text-xs text-slate-400">
                        Enable immediately so customers can select this account.
                    </p>
                </div>
                <ToggleSwitch
                    checked={form.isActive}
                    onChange={(next) => updateField("isActive", next)}
                    label="Show account at checkout"
                />
            </div>

            <DialogFooter className="mt-2 flex flex-col-reverse sm:flex-row gap-2 bg-transparent border-t-0 p-0">
                <Button
                    type="button"
                    variant="outline"
                    onClick={onCancel}
                    className="w-full sm:w-auto border-slate-700 bg-slate-800/50 text-slate-300 hover:bg-slate-800 hover:text-white rounded-xl cursor-pointer"
                >
                    Cancel
                </Button>
                <Button
                    type="submit"
                    className="w-full sm:w-auto bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl px-5 cursor-pointer"
                >
                    {mode === "create" ? "Add Account" : "Apply Changes"}
                </Button>
            </DialogFooter>
        </form>
    );
};

export const AccountFormDialog = ({
    open,
    mode,
    initialAccount,
    onOpenChange,
    onSubmit,
}: AccountFormDialogProps) => {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="bg-[#0e1322] border border-slate-800 text-slate-100 sm:max-w-lg rounded-2xl shadow-2xl">
                {open && initialAccount && (
                    <AccountFormBody
                        key={`${mode}-${initialAccount._clientId}`}
                        mode={mode}
                        initialAccount={initialAccount}
                        onCancel={() => onOpenChange(false)}
                        onSubmit={onSubmit}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
};
