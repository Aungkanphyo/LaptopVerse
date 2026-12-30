import { memo } from "react";
import { Button } from "@/components/ui/button";
import { Banknote, Calendar, CheckCircle2, Clock, RotateCcw, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/utils/formatCurrency";
import type { SettlementStatusFilter } from "@/types/order.types";

interface OrderFilterSummaryBarProps {
    totalCount: number;
    itemLabel: {
        singular: string;
        plural: string;
    };
    totalAmount: number;
    confirmedAmount?: number;
    confirmedCount?: number;
    receivedAmount?: number;
    receivedCount?: number;
    pendingCodAmount?: number;
    pendingCodCount?: number;
    /**
     * When true, surfaces Money Received vs Waiting for COD Cash breakdown
     * so money in hand is always distinguished from unpaid COD balances.
     */
    showConfirmedBreakdown?: boolean;
    activeSettlementFilter?: SettlementStatusFilter;
    onSelectSettlementFilter?: (filter: SettlementStatusFilter) => void;
    dateRangeLabel?: string;
    hasActiveFilters: boolean;
    onResetFilters?: () => void;
    showResetButton?: boolean;
    isFetching?: boolean;
    className?: string;
}

export const OrderFilterSummaryBar = memo(
    ({
        totalCount,
        itemLabel,
        totalAmount,
        confirmedAmount,
        confirmedCount,
        receivedAmount,
        receivedCount,
        pendingCodAmount,
        pendingCodCount,
        showConfirmedBreakdown = false,
        activeSettlementFilter = "all",
        onSelectSettlementFilter,
        dateRangeLabel,
        hasActiveFilters,
        onResetFilters,
        showResetButton = true,
        isFetching = false,
        className,
    }: OrderFilterSummaryBarProps) => {
        const countLabel =
            totalCount === 1 ? itemLabel.singular : itemLabel.plural;
        const hasPendingCod = typeof pendingCodCount === "number" && pendingCodCount > 0;
        const hasReceived = typeof receivedCount === "number" && receivedCount > 0;

        const shouldShowCashSplit =
            showConfirmedBreakdown &&
            (hasPendingCod || (hasReceived && receivedAmount !== totalAmount));

        const shouldShowLegacyConfirmed =
            !shouldShowCashSplit &&
            showConfirmedBreakdown &&
            typeof confirmedAmount === "number" &&
            confirmedAmount !== totalAmount;

        const isReceivedFilterActive = activeSettlementFilter === "received";
        const isPendingFilterActive = activeSettlementFilter === "pending";

        const handleTogglePill = (target: "received" | "pending") => {
            if (!onSelectSettlementFilter) return;
            onSelectSettlementFilter(activeSettlementFilter === target ? "all" : target);
        };

        return (
            <div
                aria-live="polite"
                className={cn(
                    "flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 rounded-xl bg-slate-900/50 border border-slate-800/80 text-xs transition-opacity",
                    isFetching && "opacity-70",
                    className
                )}
            >
                <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-slate-400">
                    {/* Count */}
                    <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-white tabular-nums">
                            {totalCount.toLocaleString()}
                        </span>
                        <span>
                            {countLabel}
                            {hasActiveFilters ? " found" : ""}
                        </span>
                    </div>

                    {/* Active Date Range Pill */}
                    {dateRangeLabel && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-500/10 border border-blue-500/25 text-blue-300 font-medium">
                            <Calendar className="size-3" />
                            {dateRangeLabel}
                        </span>
                    )}

                    <span
                        className="hidden sm:inline text-slate-700 select-none"
                        aria-hidden="true"
                    >
                        •
                    </span>

                    {/* Total Value */}
                    <div className="flex items-center gap-1.5">
                        <Wallet className="size-3.5 text-slate-500" />
                        <span>Total:</span>
                        <span className="font-semibold text-slate-100 tabular-nums">
                            {formatPrice(totalAmount)}
                        </span>
                    </div>

                    {/* Money Received vs Waiting for COD Cash Breakdown */}
                    {shouldShowCashSplit && (
                        <>
                            {typeof receivedAmount === "number" &&
                                (onSelectSettlementFilter ? (
                                    <button
                                        type="button"
                                        onClick={() => handleTogglePill("received")}
                                        aria-pressed={isReceivedFilterActive}
                                        title={
                                            isReceivedFilterActive
                                                ? "Click to show all orders again"
                                                : "Click to show only orders where money has been received"
                                        }
                                        className={cn(
                                            "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border transition-all cursor-pointer",
                                            isReceivedFilterActive
                                                ? "bg-emerald-500/20 border-emerald-400/60 text-emerald-200 ring-1 ring-emerald-500/30"
                                                : "bg-emerald-500/10 border-emerald-500/25 text-emerald-300 hover:bg-emerald-500/15 hover:border-emerald-500/40"
                                        )}
                                    >
                                        <Banknote className="size-3 shrink-0" />
                                        <span>Money Received:</span>
                                        <span className="font-semibold tabular-nums">
                                            {formatPrice(receivedAmount)}
                                        </span>
                                        {typeof receivedCount === "number" && (
                                            <span className="text-emerald-300/80">
                                                ({receivedCount.toLocaleString()})
                                            </span>
                                        )}
                                    </button>
                                ) : (
                                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-300">
                                        <Banknote className="size-3 shrink-0" />
                                        <span>Money Received:</span>
                                        <span className="font-semibold tabular-nums">
                                            {formatPrice(receivedAmount)}
                                        </span>
                                        {typeof receivedCount === "number" && (
                                            <span className="text-emerald-400/80">
                                                ({receivedCount.toLocaleString()})
                                            </span>
                                        )}
                                    </div>
                                ))}

                            {hasPendingCod &&
                                typeof pendingCodAmount === "number" &&
                                (onSelectSettlementFilter ? (
                                    <button
                                        type="button"
                                        onClick={() => handleTogglePill("pending")}
                                        aria-pressed={isPendingFilterActive}
                                        title={
                                            isPendingFilterActive
                                                ? "Click to show all orders again"
                                                : "Click to view orders waiting for COD cash"
                                        }
                                        className={cn(
                                            "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border transition-all cursor-pointer",
                                            isPendingFilterActive
                                                ? "bg-amber-500/20 border-amber-400/60 text-amber-200 ring-1 ring-amber-500/30"
                                                : "bg-amber-500/10 border-amber-500/25 text-amber-300 hover:bg-amber-500/15 hover:border-amber-500/45"
                                        )}
                                    >
                                        <Clock className="size-3 shrink-0" />
                                        <span>Waiting for COD Cash:</span>
                                        <span className="font-semibold tabular-nums">
                                            {formatPrice(pendingCodAmount)}
                                        </span>
                                        <span className="text-amber-300/80">
                                            ({pendingCodCount.toLocaleString()})
                                        </span>
                                    </button>
                                ) : (
                                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/25 text-amber-300">
                                        <Clock className="size-3 shrink-0" />
                                        <span>Waiting for COD Cash:</span>
                                        <span className="font-semibold tabular-nums">
                                            {formatPrice(pendingCodAmount)}
                                        </span>
                                        <span className="text-amber-400/80">
                                            ({pendingCodCount.toLocaleString()})
                                        </span>
                                    </div>
                                ))}
                        </>
                    )}

                    {/* Fallback Confirmed Breakdown */}
                    {shouldShowLegacyConfirmed && (
                        <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-300">
                            <CheckCircle2 className="size-3 shrink-0" />
                            <span>Confirmed:</span>
                            <span className="font-semibold tabular-nums">
                                {formatPrice(confirmedAmount)}
                            </span>
                            {typeof confirmedCount === "number" && (
                                <span className="text-emerald-400/80">
                                    ({confirmedCount.toLocaleString()})
                                </span>
                            )}
                        </div>
                    )}
                </div>

                {showResetButton && hasActiveFilters && onResetFilters && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={onResetFilters}
                        className="h-7 px-2.5 text-xs text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg gap-1.5 cursor-pointer"
                    >
                        <RotateCcw className="size-3" />
                        Reset Filters
                    </Button>
                )}
            </div>
        );
    }
);

OrderFilterSummaryBar.displayName = "OrderFilterSummaryBar";
