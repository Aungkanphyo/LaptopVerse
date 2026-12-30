import { memo, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Calendar, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
    detectDatePreset,
    getPresetDateRange,
    type DatePreset,
    type DateRangeValue,
} from "@/utils/dateFilter";

interface DateRangeFilterBarProps {
    startDate: string;
    endDate: string;
    onChange: (range: DateRangeValue) => void;
    className?: string;
}

const PRESET_OPTIONS: ReadonlyArray<{
    id: Exclude<DatePreset, "custom">;
    label: string;
}> = [
    { id: "all", label: "All Time" },
    { id: "today", label: "Today" },
    { id: "7d", label: "Last 7 Days" },
    { id: "month", label: "This Month" },
];

export const DateRangeFilterBar = memo(
    ({ startDate, endDate, onChange, className }: DateRangeFilterBarProps) => {
        const activePreset = useMemo(
            () => detectDatePreset(startDate, endDate),
            [startDate, endDate]
        );
        const hasDateRange = Boolean(startDate || endDate);

        const handlePresetClick = (preset: Exclude<DatePreset, "custom">) => {
            onChange(getPresetDateRange(preset));
        };

        const handleStartDateChange = (nextStart: string) => {
            const nextEnd =
                nextStart && endDate && nextStart > endDate ? nextStart : endDate;
            onChange({ startDate: nextStart, endDate: nextEnd });
        };

        const handleEndDateChange = (nextEnd: string) => {
            const nextStart =
                nextEnd && startDate && nextEnd < startDate ? nextEnd : startDate;
            onChange({ startDate: nextStart, endDate: nextEnd });
        };

        const handleClear = () => {
            onChange({ startDate: "", endDate: "" });
        };

        return (
            <div
                className={cn(
                    "flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-slate-800/80",
                    className
                )}
            >
                {/* Quick Presets */}
                <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 shrink-0">
                        <Calendar className="size-3.5 text-slate-500" />
                        Date:
                    </span>
                    <div
                        role="group"
                        aria-label="Quick date filter presets"
                        className="flex flex-wrap gap-1.5"
                    >
                        {PRESET_OPTIONS.map(({ id, label }) => {
                            const isActive = activePreset === id;
                            return (
                                <Button
                                    key={id}
                                    type="button"
                                    aria-pressed={isActive}
                                    variant={isActive ? "default" : "outline"}
                                    size="sm"
                                    onClick={() => handlePresetClick(id)}
                                    className={cn(
                                        "h-8 px-2.5 text-xs rounded-xl transition-all whitespace-nowrap cursor-pointer",
                                        isActive
                                            ? "bg-blue-600 text-white hover:bg-blue-500 shadow-sm shadow-blue-900/40"
                                            : "border-slate-800 bg-slate-950/60 text-slate-400 hover:text-white hover:bg-slate-800"
                                    )}
                                >
                                    {label}
                                </Button>
                            );
                        })}
                    </div>
                </div>

                {/* Custom Date Range Inputs */}
                <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-1.5 text-xs text-slate-400">
                        <span className="font-medium">From</span>
                        <input
                            type="date"
                            aria-label="Start date"
                            value={startDate}
                            onChange={(e) => handleStartDateChange(e.target.value)}
                            className="h-8 rounded-xl border border-slate-800 bg-slate-950 px-2.5 text-xs text-slate-200 scheme-dark focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                        />
                    </label>

                    <span className="text-slate-600 text-xs select-none" aria-hidden="true">
                        –
                    </span>

                    <label className="flex items-center gap-1.5 text-xs text-slate-400">
                        <span className="font-medium">To</span>
                        <input
                            type="date"
                            aria-label="End date"
                            value={endDate}
                            onChange={(e) => handleEndDateChange(e.target.value)}
                            className="h-8 rounded-xl border border-slate-800 bg-slate-950 px-2.5 text-xs text-slate-200 scheme-dark focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                        />
                    </label>

                    {hasDateRange && (
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={handleClear}
                            aria-label="Clear date range"
                            className="h-8 px-2 text-xs text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl gap-1 cursor-pointer"
                        >
                            <X className="size-3.5" />
                            Clear
                        </Button>
                    )}
                </div>
            </div>
        );
    }
);

DateRangeFilterBar.displayName = "DateRangeFilterBar";
