import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Clock, ShieldCheck, ShieldOff, Wallet } from "lucide-react";
import { formatUpdatedAt } from "./paymentSettings.utils";

interface PaymentStatsStripProps {
    enabled: boolean;
    activeCount: number;
    totalCount: number;
    updatedAt?: string;
}

export const PaymentStatsStrip = ({
    enabled,
    activeCount,
    totalCount,
    updatedAt,
}: PaymentStatsStripProps) => {
    const needsActiveAccount = enabled && activeCount === 0;

    return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* System Status */}
            <Card className="border border-slate-800/80 bg-[#0e1322] rounded-2xl py-0 transition-colors hover:border-slate-700/80">
                <CardContent className="p-5 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Checkout Status
                        </p>
                        <div className="mt-1.5 flex items-center gap-2">
                            <span
                                className={cn(
                                    "size-2 rounded-full",
                                    enabled ? "bg-emerald-400 animate-pulse" : "bg-slate-500"
                                )}
                            />
                            <span className="text-xl font-black tracking-tight text-white">
                                {enabled ? "Live" : "Paused"}
                            </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400 truncate">
                            {enabled
                                ? "Visible to customers at checkout"
                                : "Hidden from customer checkout"}
                        </p>
                    </div>
                    <div
                        className={cn(
                            "size-10 shrink-0 rounded-xl border flex items-center justify-center",
                            enabled
                                ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                                : "border-slate-700/80 bg-slate-800/60 text-slate-400"
                        )}
                    >
                        {enabled ? (
                            <ShieldCheck className="size-5" />
                        ) : (
                            <ShieldOff className="size-5" />
                        )}
                    </div>
                </CardContent>
            </Card>

            {/* Active Accounts */}
            <Card className="border border-slate-800/80 bg-[#0e1322] rounded-2xl py-0 transition-colors hover:border-slate-700/80">
                <CardContent className="p-5 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Active Accounts
                        </p>
                        <div className="mt-1.5 flex items-baseline gap-1.5">
                            <span className="text-xl font-black tracking-tight text-white">
                                {activeCount}
                            </span>
                            <span className="text-sm font-semibold text-slate-500">
                                / {totalCount}
                            </span>
                        </div>
                        <p
                            className={cn(
                                "mt-1 text-xs truncate",
                                needsActiveAccount ? "text-amber-400" : "text-slate-400"
                            )}
                        >
                            {needsActiveAccount
                                ? "Activate at least one account"
                                : totalCount === 0
                                  ? "No accounts configured yet"
                                  : `${totalCount - activeCount} disabled`}
                        </p>
                    </div>
                    <div
                        className={cn(
                            "size-10 shrink-0 rounded-xl border flex items-center justify-center",
                            needsActiveAccount
                                ? "border-amber-500/20 bg-amber-500/10 text-amber-400"
                                : "border-slate-700/80 bg-slate-800/60 text-slate-300"
                        )}
                    >
                        <Wallet className="size-5" />
                    </div>
                </CardContent>
            </Card>

            {/* Last Saved */}
            <Card className="border border-slate-800/80 bg-[#0e1322] rounded-2xl py-0 transition-colors hover:border-slate-700/80">
                <CardContent className="p-5 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Last Updated
                        </p>
                        <p className="mt-1.5 text-base font-bold tracking-tight text-white truncate">
                            {formatUpdatedAt(updatedAt)}
                        </p>
                        <p className="mt-1 text-xs text-slate-400 truncate">
                            Synced with checkout settings
                        </p>
                    </div>
                    <div className="size-10 shrink-0 rounded-xl border border-slate-700/80 bg-slate-800/60 text-slate-300 flex items-center justify-center">
                        <Clock className="size-5" />
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};
