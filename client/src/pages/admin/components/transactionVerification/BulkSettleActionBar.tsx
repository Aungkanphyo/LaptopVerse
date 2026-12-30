import { memo } from "react";
import { Button } from "@/components/ui/button";
import { Banknote, CheckSquare, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/utils/formatCurrency";

interface BulkSettleActionBarProps {
    settleableOnPageCount: number;
    selectedCount: number;
    selectedTotalAmount: number;
    allOnPageSelected: boolean;
    onToggleSelectAllOnPage: () => void;
    onClearSelection: () => void;
    onOpenBulkSettle: () => void;
    /**
     * When true (for example, when the user is filtering specifically by "Waiting for COD Cash"),
     * displays a clear plain-English helper bar explaining how to mark multiple COD orders as paid.
     * Defaults to false so normal views are not cluttered with an unexplained checkbox bar.
     */
    showIdleHelper?: boolean;
    className?: string;
}

export const BulkSettleActionBar = memo(
    ({
        settleableOnPageCount,
        selectedCount,
        selectedTotalAmount,
        allOnPageSelected,
        onToggleSelectAllOnPage,
        onClearSelection,
        onOpenBulkSettle,
        showIdleHelper = false,
        className,
    }: BulkSettleActionBarProps) => {
        const hasSelection = selectedCount > 0;

        if (!hasSelection && (!showIdleHelper || settleableOnPageCount === 0)) {
            return null;
        }

        if (!hasSelection) {
            return (
                <div
                    className={cn(
                        "flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 rounded-xl border border-amber-500/25 bg-amber-500/8 text-xs",
                        className
                    )}
                >
                    <div className="flex items-start sm:items-center gap-2.5 text-slate-200">
                        <div className="size-7 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
                            <Banknote className="size-4 text-amber-300" />
                        </div>
                        <div>
                            <p className="font-semibold text-amber-100">
                                Received COD cash for multiple orders?
                            </p>
                            <p className="text-slate-400 mt-0.5">
                                Click <span className="text-slate-200 font-medium">Select</span> on
                                the orders below, or select all on this page to record payment
                                together.
                            </p>
                        </div>
                    </div>

                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={onToggleSelectAllOnPage}
                        className="h-8 px-3 text-xs border-amber-500/35 bg-slate-950/70 text-amber-200 hover:bg-amber-500/15 hover:text-white rounded-lg gap-1.5 shrink-0 self-start sm:self-auto cursor-pointer"
                    >
                        <CheckSquare className="size-3.5" />
                        Select All on This Page ({settleableOnPageCount})
                    </Button>
                </div>
            );
        }

        return (
            <div
                className={cn(
                    "sticky top-4 z-20 flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl border border-emerald-500/40 bg-slate-900/95 backdrop-blur-md text-xs text-emerald-100 shadow-lg shadow-emerald-950/30 transition-all",
                    className
                )}
            >
                <div className="flex flex-wrap items-center gap-2.5">
                    <div className="inline-flex items-center gap-1.5 font-semibold text-white">
                        <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 tabular-nums">
                            {selectedCount}
                        </span>
                        <span>
                            COD {selectedCount === 1 ? "order" : "orders"} selected
                        </span>
                    </div>

                    <span className="text-slate-500" aria-hidden="true">
                        ·
                    </span>

                    <span className="text-slate-300">
                        Total:{" "}
                        <span className="font-bold text-emerald-300 tabular-nums">
                            {formatPrice(selectedTotalAmount)}
                        </span>
                    </span>

                    {settleableOnPageCount > 1 && (
                        <>
                            <span className="text-slate-600 hidden sm:inline" aria-hidden="true">
                                •
                            </span>
                            <button
                                type="button"
                                onClick={onToggleSelectAllOnPage}
                                className="text-emerald-300 hover:text-emerald-200 underline underline-offset-2 font-medium cursor-pointer"
                            >
                                {allOnPageSelected
                                    ? "Deselect this page"
                                    : `Select all ${settleableOnPageCount} on this page`}
                            </button>
                        </>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={onClearSelection}
                        className="h-8 px-2.5 text-xs text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg gap-1 cursor-pointer"
                    >
                        <X className="size-3.5" />
                        Clear
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        onClick={onOpenBulkSettle}
                        className="h-8 px-3.5 text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg gap-1.5 shadow-sm shadow-emerald-950/40 cursor-pointer"
                    >
                        <Banknote className="size-3.5" />
                        Mark Cash Received ({selectedCount})
                    </Button>
                </div>
            </div>
        );
    }
);

BulkSettleActionBar.displayName = "BulkSettleActionBar";
