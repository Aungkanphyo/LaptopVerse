import { memo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
    Calendar,
    CheckCircle2,
    ChevronDown,
    CreditCard,
    Layers,
    Package,
    RotateCcw,
    Search,
    Truck,
    X,
    XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
    detectDatePreset,
    getPresetDateRange,
    type DatePreset,
    type DateRangeValue,
} from "@/utils/dateFilter";
import type {
    OrderStatusFilter,
    PaymentStatusFilter,
} from "@/utils/orderHelpers";

const ORDER_STAGE_TABS: ReadonlyArray<{
    id: OrderStatusFilter;
    label: string;
    icon: typeof Layers;
}> = [
    { id: "all", label: "All Orders", icon: Layers },
    { id: "Processing", label: "Processing", icon: Package },
    { id: "Shipped", label: "Shipped", icon: Truck },
    { id: "Delivered", label: "Delivered", icon: CheckCircle2 },
    { id: "Cancelled", label: "Cancelled", icon: XCircle },
];

const PAYMENT_FILTER_OPTIONS: ReadonlyArray<{
    value: PaymentStatusFilter;
    label: string;
}> = [
    { value: "all", label: "All Payments" },
    { value: "succeeded", label: "Confirmed" },
    { value: "pending", label: "Waiting for Approval" },
    { value: "failed", label: "Payment Rejected" },
];

const DATE_FILTER_OPTIONS: ReadonlyArray<{
    value: DatePreset;
    label: string;
}> = [
    { value: "all", label: "All Time" },
    { value: "today", label: "Today" },
    { value: "7d", label: "Last 7 Days" },
    { value: "month", label: "This Month" },
    { value: "custom", label: "Custom Dates..." },
];

const LIMIT_OPTIONS = [5, 10, 20, 50] as const;

interface ManageOrdersFilterBarProps {
    keyword: string;
    filterStatus: OrderStatusFilter;
    paymentStatus: PaymentStatusFilter;
    startDate: string;
    endDate: string;
    limit: number;
    hasActiveFilters: boolean;
    onSearchChange: (value: string) => void;
    onStatusChange: (status: OrderStatusFilter) => void;
    onPaymentStatusChange: (status: PaymentStatusFilter) => void;
    onDateRangeChange: (range: DateRangeValue) => void;
    onLimitChange: (limit: number) => void;
    onResetFilters: () => void;
}

export const ManageOrdersFilterBar = memo(
    ({
        keyword,
        filterStatus,
        paymentStatus,
        startDate,
        endDate,
        limit,
        hasActiveFilters,
        onSearchChange,
        onStatusChange,
        onPaymentStatusChange,
        onDateRangeChange,
        onLimitChange,
        onResetFilters,
    }: ManageOrdersFilterBarProps) => {
        const detectedPreset = detectDatePreset(startDate, endDate);
        const [isCustomDatesPending, setIsCustomDatesPending] = useState(false);

        const showCustomDateInputs =
            isCustomDatesPending || detectedPreset === "custom";
        const selectedDateOption: DatePreset = showCustomDateInputs
            ? "custom"
            : detectedPreset;

        const handleDateSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
            const nextPreset = e.target.value as DatePreset;
            if (nextPreset === "custom") {
                setIsCustomDatesPending(true);
                return;
            }
            setIsCustomDatesPending(false);
            onDateRangeChange(getPresetDateRange(nextPreset));
        };

        const handleStartDateChange = (nextStart: string) => {
            const nextEnd =
                nextStart && endDate && nextStart > endDate ? nextStart : endDate;
            setIsCustomDatesPending(false);
            onDateRangeChange({ startDate: nextStart, endDate: nextEnd });
        };

        const handleEndDateChange = (nextEnd: string) => {
            const nextStart =
                nextEnd && startDate && nextEnd < startDate ? nextEnd : startDate;
            setIsCustomDatesPending(false);
            onDateRangeChange({ startDate: nextStart, endDate: nextEnd });
        };

        const handleClearCustomDates = () => {
            setIsCustomDatesPending(false);
            onDateRangeChange({ startDate: "", endDate: "" });
        };

        const handleFullReset = () => {
            setIsCustomDatesPending(false);
            onResetFilters();
        };

        return (
            <div className="flex flex-col gap-3.5 bg-slate-900/80 backdrop-blur-md p-4 sm:p-5 rounded-2xl border border-slate-800 shadow-lg">
                {/* Row 1: Order Delivery Stage Tabs + Per-Page Limit & Reset */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                        role="tablist"
                        aria-label="Filter orders by delivery status"
                        className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-950/80 border border-slate-800/90 overflow-x-auto max-w-full"
                    >
                        {ORDER_STAGE_TABS.map(({ id, label, icon: Icon }) => {
                            const isActive = filterStatus === id;
                            return (
                                <button
                                    key={id}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() => onStatusChange(id)}
                                    className={cn(
                                        "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer",
                                        isActive
                                            ? "bg-blue-600 text-white shadow-sm shadow-blue-950/50"
                                            : "text-slate-400 hover:text-white hover:bg-slate-900"
                                    )}
                                >
                                    <Icon className="size-3.5 shrink-0" />
                                    <span>{label}</span>
                                </button>
                            );
                        })}
                    </div>

                    <div className="flex items-center gap-2.5">
                        <div className="flex items-center gap-2 text-xs text-slate-400 font-medium">
                            <span>Show</span>
                            <div className="relative">
                                <select
                                    aria-label="Orders per page"
                                    value={limit}
                                    onChange={(e) => onLimitChange(Number(e.target.value))}
                                    className="h-9 appearance-none rounded-xl border border-slate-800 bg-slate-950 pl-3 pr-7 text-xs text-slate-200 hover:border-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                                >
                                    {LIMIT_OPTIONS.map((option) => (
                                        <option
                                            key={option}
                                            value={option}
                                            className="bg-slate-950 text-slate-100"
                                        >
                                            {option}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 size-3.5 text-slate-400 pointer-events-none" />
                            </div>
                        </div>

                        {hasActiveFilters && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={handleFullReset}
                                className="h-9 px-2.5 text-xs text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl gap-1.5 cursor-pointer"
                            >
                                <RotateCcw className="size-3.5" />
                                Reset
                            </Button>
                        )}
                    </div>
                </div>

                {/* Row 2: Search + Simple Payment & Date Dropdowns */}
                <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
                    {/* Wide Search Box */}
                    <div className="relative flex-1 min-w-0">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400 pointer-events-none" />
                        <Input
                            aria-label="Search orders"
                            placeholder="Search by order number, customer name, phone, or courier..."
                            value={keyword}
                            onChange={(e) => onSearchChange(e.target.value)}
                            className="h-10 pl-10 pr-9 bg-slate-950 border-slate-800 text-slate-100 focus-visible:ring-blue-500 placeholder:text-slate-500 rounded-xl text-sm"
                        />
                        {keyword && (
                            <button
                                type="button"
                                onClick={() => onSearchChange("")}
                                aria-label="Clear search"
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-0.5 rounded-full cursor-pointer"
                            >
                                <X className="size-4" />
                            </button>
                        )}
                    </div>

                    {/* Clean Dropdown Pair: Payment & Date */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex items-center gap-2.5 shrink-0">
                        {/* Payment Approval Filter */}
                        <div className="relative">
                            <CreditCard
                                className={cn(
                                    "absolute left-3 top-1/2 -translate-y-1/2 size-3.5 pointer-events-none",
                                    paymentStatus !== "all"
                                        ? "text-blue-400"
                                        : "text-slate-400"
                                )}
                            />
                            <select
                                aria-label="Filter by payment status"
                                value={paymentStatus}
                                onChange={(e) =>
                                    onPaymentStatusChange(
                                        e.target.value as PaymentStatusFilter
                                    )
                                }
                                className={cn(
                                    "h-10 w-full lg:w-48 appearance-none rounded-xl border bg-slate-950 pl-9 pr-8 text-xs font-medium transition-colors focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer",
                                    paymentStatus !== "all"
                                        ? "border-blue-500/50 text-blue-100 bg-blue-950/20"
                                        : "border-slate-800 text-slate-200 hover:border-slate-700"
                                )}
                            >
                                {PAYMENT_FILTER_OPTIONS.map((opt) => (
                                    <option
                                        key={opt.value}
                                        value={opt.value}
                                        className="bg-slate-950 text-slate-100"
                                    >
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 text-slate-400 pointer-events-none" />
                        </div>

                        {/* Date Filter */}
                        <div className="relative">
                            <Calendar
                                className={cn(
                                    "absolute left-3 top-1/2 -translate-y-1/2 size-3.5 pointer-events-none",
                                    selectedDateOption !== "all"
                                        ? "text-blue-400"
                                        : "text-slate-400"
                                )}
                            />
                            <select
                                aria-label="Filter by order date"
                                value={selectedDateOption}
                                onChange={handleDateSelectChange}
                                className={cn(
                                    "h-10 w-full lg:w-44 appearance-none rounded-xl border bg-slate-950 pl-9 pr-8 text-xs font-medium transition-colors focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer",
                                    selectedDateOption !== "all"
                                        ? "border-blue-500/50 text-blue-100 bg-blue-950/20"
                                        : "border-slate-800 text-slate-200 hover:border-slate-700"
                                )}
                            >
                                {DATE_FILTER_OPTIONS.map((opt) => (
                                    <option
                                        key={opt.value}
                                        value={opt.value}
                                        className="bg-slate-950 text-slate-100"
                                    >
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                            <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 text-slate-400 pointer-events-none" />
                        </div>
                    </div>
                </div>

                {/* Row 3 (Progressive Disclosure): Only shown when Custom Dates... is active */}
                {showCustomDateInputs && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80 animate-in fade-in">
                        <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-300">
                            <span className="font-medium text-slate-400">
                                Choose dates:
                            </span>
                            <label className="inline-flex items-center gap-1.5">
                                <span className="text-slate-400">From</span>
                                <input
                                    type="date"
                                    aria-label="Start date"
                                    value={startDate}
                                    onChange={(e) => handleStartDateChange(e.target.value)}
                                    className="h-8 rounded-lg border border-slate-800 bg-slate-950 px-2.5 text-xs text-slate-200 scheme-dark focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                                />
                            </label>
                            <span className="text-slate-600 select-none" aria-hidden="true">
                                to
                            </span>
                            <label className="inline-flex items-center gap-1.5">
                                <input
                                    type="date"
                                    aria-label="End date"
                                    value={endDate}
                                    onChange={(e) => handleEndDateChange(e.target.value)}
                                    className="h-8 rounded-lg border border-slate-800 bg-slate-950 px-2.5 text-xs text-slate-200 scheme-dark focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                                />
                            </label>
                        </div>

                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={handleClearCustomDates}
                            className="h-8 px-2.5 text-xs text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg gap-1 cursor-pointer"
                        >
                            <X className="size-3.5" />
                            Close custom dates
                        </Button>
                    </div>
                )}
            </div>
        );
    }
);

ManageOrdersFilterBar.displayName = "ManageOrdersFilterBar";
