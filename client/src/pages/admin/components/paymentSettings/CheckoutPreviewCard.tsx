import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { copyToClipboard } from "@/features/cart/utils/paymentHelpers";
import { toast } from "sonner";
import {
    AlertCircle,
    Check,
    Copy,
    Eye,
    EyeOff,
    Info,
    Lock,
    Phone,
} from "lucide-react";
import {
    getProviderMeta,
    type PaymentAccountDraft,
} from "./paymentSettings.utils";

interface CheckoutPreviewCardProps {
    enabled: boolean;
    instructions: string;
    accounts: PaymentAccountDraft[];
}

export const CheckoutPreviewCard = ({
    enabled,
    instructions,
    accounts,
}: CheckoutPreviewCardProps) => {
    const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
    const [copiedId, setCopiedId] = useState<string | null>(null);

    const activeAccounts = accounts.filter((a) => a.isActive);
    const hiddenCount = accounts.length - activeAccounts.length;

    const selectedAccount =
        activeAccounts.find((a) => a._clientId === selectedClientId) ??
        activeAccounts[0] ??
        null;

    const handleCopy = async (account: PaymentAccountDraft) => {
        if (!account.accountNumber.trim()) return;
        const ok = await copyToClipboard(account.accountNumber.trim());
        if (ok) {
            setCopiedId(account._clientId);
            toast.success("Preview account number copied");
            window.setTimeout(() => setCopiedId(null), 1500);
        }
    };

    return (
        <Card className="border border-slate-800/80 bg-[#0e1322] rounded-2xl py-0 shadow-lg xl:sticky xl:top-24">
            <CardContent className="p-6 space-y-5">
                {/* Preview header */}
                <div className="flex items-center gap-2.5">
                    <div className="size-9 rounded-xl border border-slate-700/80 bg-slate-800/60 flex items-center justify-center text-slate-300">
                        <Eye className="size-4" />
                    </div>
                    <div>
                        <h2 className="text-sm font-bold text-white tracking-tight">
                            Live Checkout Preview
                        </h2>
                        <p className="text-[11px] text-slate-400">
                            Customer-facing payment view
                        </p>
                    </div>
                </div>

                {/* Simulated checkout surface */}
                <div className="rounded-2xl border border-slate-800/90 bg-[#070913] p-4 space-y-4">
                    {/* Simulated browser/checkout mini bar */}
                    <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                            <Lock className="size-3 text-slate-500" />
                            <span>Checkout • Manual Transfer</span>
                        </div>
                        <span
                            className={cn(
                                "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                enabled
                                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                    : "bg-slate-800 text-slate-400 border border-slate-700"
                            )}
                        >
                            {enabled ? "Visible" : "Hidden"}
                        </span>
                    </div>

                    {!enabled ? (
                        <div className="py-10 px-4 text-center space-y-2.5">
                            <div className="mx-auto size-11 rounded-2xl border border-slate-800 bg-[#0e1322] flex items-center justify-center text-slate-500">
                                <EyeOff className="size-5" />
                            </div>
                            <p className="text-sm font-bold text-slate-200">
                                Manual Payment Paused
                            </p>
                            <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                                Customers will not see manual bank transfer options at checkout until you turn the payment system back on.
                            </p>
                        </div>
                    ) : activeAccounts.length === 0 ? (
                        <div className="py-10 px-4 text-center space-y-2.5">
                            <div className="mx-auto size-11 rounded-2xl border border-amber-500/20 bg-amber-500/10 flex items-center justify-center text-amber-400">
                                <AlertCircle className="size-5" />
                            </div>
                            <p className="text-sm font-bold text-white">
                                No Active Accounts
                            </p>
                            <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                                Payment is live, but all accounts are disabled or missing. Add or activate at least one account so customers can transfer.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Customer instructions callout */}
                            <div className="rounded-xl border border-slate-800/80 bg-[#0e1322] p-3.5 flex items-start gap-2.5">
                                <Info className="size-4 text-blue-400 shrink-0 mt-0.5" />
                                <p className="text-xs leading-relaxed text-slate-300 whitespace-pre-line">
                                    {instructions.trim() || (
                                        <span className="italic text-slate-500">
                                            Add transfer instructions to guide customers…
                                        </span>
                                    )}
                                </p>
                            </div>

                            {/* Interactive account selector list */}
                            <div className="space-y-2">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                    Select Transfer Account ({activeAccounts.length})
                                </p>

                                <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
                                    {activeAccounts.map((account) => {
                                        const isSelected =
                                            selectedAccount?._clientId === account._clientId;
                                        const meta = getProviderMeta(account.provider);
                                        const isCopied = copiedId === account._clientId;

                                        return (
                                            <div
                                                key={account._clientId}
                                                role="button"
                                                tabIndex={0}
                                                onClick={() =>
                                                    setSelectedClientId(account._clientId)
                                                }
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter" || e.key === " ") {
                                                        e.preventDefault();
                                                        setSelectedClientId(account._clientId);
                                                    }
                                                }}
                                                className={cn(
                                                    "rounded-xl border p-3 transition-all cursor-pointer",
                                                    isSelected
                                                        ? "border-blue-500/80 bg-blue-500/5 ring-1 ring-blue-500/30"
                                                        : "border-slate-800 bg-[#0e1322]/70 hover:border-slate-700"
                                                )}
                                            >
                                                <div className="flex items-center justify-between gap-3">
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <div className="size-9 shrink-0 rounded-lg border border-slate-700/80 bg-linear-to-b from-slate-800 to-slate-900 text-slate-100 text-[11px] font-black flex items-center justify-center">
                                                            {meta.monogram}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-1.5">
                                                                <span className="text-xs font-bold text-slate-200">
                                                                    {account.provider}
                                                                </span>
                                                                {isSelected && (
                                                                    <Check className="size-3 text-blue-400" />
                                                                )}
                                                            </div>
                                                            <p className="text-xs font-semibold text-white truncate">
                                                                {account.accountName.trim() ||
                                                                    "Account Holder"}
                                                            </p>
                                                            <p className="text-[11px] font-mono text-slate-400 truncate">
                                                                {account.accountNumber.trim() ||
                                                                    "09-xxx-xxx-xxx"}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleCopy(account);
                                                        }}
                                                        className="h-7 px-2.5 rounded-lg border-slate-700 bg-[#070913] text-[11px] text-slate-300 hover:bg-slate-800 hover:text-white shrink-0 cursor-pointer"
                                                    >
                                                        {isCopied ? (
                                                            <>
                                                                <Check className="size-3 mr-1 text-emerald-400" />
                                                                Copied
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Copy className="size-3 mr-1" />
                                                                Copy
                                                            </>
                                                        )}
                                                    </Button>
                                                </div>

                                                {isSelected &&
                                                    (account.phoneNumber.trim() ||
                                                        account.note.trim()) && (
                                                        <div className="mt-2.5 pt-2 border-t border-slate-800/80 space-y-1 text-[11px] text-slate-400">
                                                            {account.phoneNumber.trim() && (
                                                                <div className="flex items-center gap-1.5">
                                                                    <Phone className="size-3 text-slate-500" />
                                                                    <span>
                                                                        {account.phoneNumber.trim()}
                                                                    </span>
                                                                </div>
                                                            )}
                                                            {account.note.trim() && (
                                                                <p className="text-slate-400">
                                                                    {account.note.trim()}
                                                                </p>
                                                            )}
                                                        </div>
                                                    )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </>
                    )}
                </div>

                {hiddenCount > 0 && (
                    <p className="text-[11px] text-slate-500 text-center">
                        {hiddenCount} disabled account{hiddenCount === 1 ? "" : "s"} hidden from customers
                    </p>
                )}
            </CardContent>
        </Card>
    );
};
