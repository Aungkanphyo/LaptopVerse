import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { copyToClipboard } from "@/features/cart/utils/paymentHelpers";
import { toast } from "sonner";
import {
    ArrowDown,
    ArrowUp,
    Check,
    Copy,
    Pencil,
    Phone,
    StickyNote,
    Trash2,
} from "lucide-react";
import { ToggleSwitch } from "./ToggleSwitch";
import {
    getProviderMeta,
    type PaymentAccountDraft,
} from "./paymentSettings.utils";

interface PaymentAccountItemProps {
    account: PaymentAccountDraft;
    index: number;
    totalCount: number;
    onToggleActive: (next: boolean) => void;
    onMoveUp: () => void;
    onMoveDown: () => void;
    onEdit: () => void;
    onDelete: () => void;
}

export const PaymentAccountItem = ({
    account,
    index,
    totalCount,
    onToggleActive,
    onMoveUp,
    onMoveDown,
    onEdit,
    onDelete,
}: PaymentAccountItemProps) => {
    const [copied, setCopied] = useState(false);
    const meta = getProviderMeta(account.provider);
    const isFirst = index === 0;
    const isLast = index === totalCount - 1;

    const handleCopyNumber = async () => {
        if (!account.accountNumber.trim()) return;
        const ok = await copyToClipboard(account.accountNumber.trim());
        if (ok) {
            setCopied(true);
            toast.success("Account number copied");
            window.setTimeout(() => setCopied(false), 1500);
        } else {
            toast.error("Failed to copy account number");
        }
    };

    return (
        <div
            className={cn(
                "group relative overflow-hidden rounded-2xl border transition-all duration-200",
                account.isActive
                    ? "border-slate-800/90 bg-[#070913] hover:border-slate-700"
                    : "border-slate-800/50 bg-[#070913]/60 opacity-75 hover:opacity-100 hover:border-slate-800"
            )}
        >
            {/* Subtle left status rail */}
            <div
                className={cn(
                    "absolute inset-y-0 left-0 w-1 transition-colors",
                    account.isActive ? "bg-emerald-500/80" : "bg-slate-700/70"
                )}
            />

            <div className="p-4 pl-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                {/* Account identity */}
                <div className="flex items-start gap-3.5 min-w-0">
                    {/* Brand-neutral dark metallic monogram */}
                    <div
                        className={cn(
                            "size-11 shrink-0 rounded-xl border flex items-center justify-center font-black text-xs tracking-wider shadow-inner transition-colors",
                            account.isActive
                                ? "border-slate-700/90 bg-linear-to-b from-slate-800 to-slate-900 text-slate-100"
                                : "border-slate-800 bg-slate-900/70 text-slate-500"
                        )}
                    >
                        {meta.monogram}
                    </div>

                    <div className="min-w-0 space-y-1">
                        {/* Provider + order + status */}
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="inline-flex items-center rounded-md border border-slate-700/80 bg-slate-800/70 px-2 py-0.5 text-[11px] font-bold text-slate-200">
                                {account.provider}
                            </span>
                            <span className="text-[11px] font-mono text-slate-500">
                                #{index + 1}
                            </span>
                            <span
                                className={cn(
                                    "inline-flex items-center gap-1 text-[11px] font-semibold",
                                    account.isActive ? "text-emerald-400" : "text-slate-500"
                                )}
                            >
                                <span
                                    className={cn(
                                        "size-1.5 rounded-full",
                                        account.isActive ? "bg-emerald-400" : "bg-slate-600"
                                    )}
                                />
                                {account.isActive ? "Active" : "Disabled"}
                            </span>
                        </div>

                        {/* Holder Name */}
                        <div className="font-bold text-white text-sm sm:text-base truncate">
                            {account.accountName.trim() || (
                                <span className="text-slate-500 italic">Unnamed Account</span>
                            )}
                        </div>

                        {/* Account Number + Copy */}
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs sm:text-sm text-slate-300 tracking-wide">
                                {account.accountNumber.trim() || "No account number"}
                            </span>
                            {account.accountNumber.trim() && (
                                <button
                                    type="button"
                                    onClick={handleCopyNumber}
                                    className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900/90 px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 hover:border-slate-700 hover:text-white transition-colors cursor-pointer"
                                    title="Copy account number"
                                >
                                    {copied ? (
                                        <>
                                            <Check className="size-3 text-emerald-400" />
                                            <span className="text-emerald-400">Copied</span>
                                        </>
                                    ) : (
                                        <>
                                            <Copy className="size-3" />
                                            <span>Copy</span>
                                        </>
                                    )}
                                </button>
                            )}
                        </div>

                        {/* Optional phone & note */}
                        {(account.phoneNumber.trim() || account.note.trim()) && (
                            <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
                                {account.phoneNumber.trim() && (
                                    <span className="inline-flex items-center gap-1">
                                        <Phone className="size-3 text-slate-500" />
                                        {account.phoneNumber.trim()}
                                    </span>
                                )}
                                {account.note.trim() && (
                                    <span className="inline-flex items-center gap-1 truncate max-w-xs">
                                        <StickyNote className="size-3 text-slate-500 shrink-0" />
                                        <span className="truncate">{account.note.trim()}</span>
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Controls cluster */}
                <div className="flex items-center justify-between sm:justify-end gap-2 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-800/70 shrink-0">
                    {/* Reorder controls */}
                    {totalCount > 1 && (
                        <div className="inline-flex items-center rounded-xl border border-slate-800 bg-[#0e1322] p-0.5">
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                disabled={isFirst}
                                onClick={onMoveUp}
                                title="Move up"
                                aria-label={`Move ${account.provider} up`}
                                className="size-7 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                            >
                                <ArrowUp className="size-3.5" />
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                disabled={isLast}
                                onClick={onMoveDown}
                                title="Move down"
                                aria-label={`Move ${account.provider} down`}
                                className="size-7 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                            >
                                <ArrowDown className="size-3.5" />
                            </Button>
                        </div>
                    )}

                    <div className="flex items-center gap-2">
                        <ToggleSwitch
                            size="sm"
                            checked={account.isActive}
                            onChange={onToggleActive}
                            label={`Toggle ${account.provider} account`}
                        />

                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={onEdit}
                            title="Edit account"
                            aria-label={`Edit ${account.provider} account`}
                            className="size-8 rounded-xl border border-slate-800 bg-[#0e1322] text-slate-300 hover:border-slate-700 hover:bg-slate-800 hover:text-white cursor-pointer"
                        >
                            <Pencil className="size-3.5" />
                        </Button>

                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={onDelete}
                            title="Remove account"
                            aria-label={`Remove ${account.provider} account`}
                            className="size-8 rounded-xl border border-slate-800 bg-[#0e1322] text-slate-400 hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-400 cursor-pointer"
                        >
                            <Trash2 className="size-3.5" />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
};
