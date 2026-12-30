import { memo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
    Banknote,
    Calendar,
    CheckCircle2,
    ChevronDown,
    Clock,
    CreditCard,
    Layers,
    RotateCcw,
    Search,
    Truck,
    X,
    XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { PaymentMethodFilter } from "@/types/order.types";
import {
    detectDatePreset,
    getPresetDateRange,
    type DatePreset,
    type DateRangeValue,
} from "@/utils/dateFilter";
import type { OrderStatusFilter, TransactionViewTab } from "@/utils/orderHelpers";

interface TransactionFilterHeaderProps {
    searchTerm: string;
    onSearchChange: (value: string) => void;
    activeTab: TransactionViewTab;
    onTabChange: (tab: Exclude<TransactionViewTab, "confirmed">) => void;
    paymentMethod: PaymentMethodFilter;
    onPaymentMethodChange: (method: PaymentMethodFilter) => void;
    orderStatus: OrderStatusFilter;
    onOrderStatusChange: (status: OrderStatusFilter) => void;
    startDate: string;
    endDate: string;
    onDateRangeChange: (range: DateRangeValue) => void;
    limit: number;
    onLimitChange: (limit: number) => void;
    hasActiveFilters: boolean;
    onResetFilters: () => void;
}

const TRANSACTION_TABS: ReadonlyArray<{
    id: Exclude<TransactionViewTab, "confirmed">;
    label: string;
    icon: typeof Clock;
}> = [
    { id: "waiting_approval", label: "Waiting for Approval", icon: Clock },
    { id: "waiting_cod_cash", label: "Waiting for COD Cash", icon: Banknote },
    { id: "money_received", label: "Money Received", icon: CheckCircle2 },
    { id: "rejected", label: "Rejected", icon: XCircle },
    { id: "all", label: "All Transactions", icon: Layers },
];

const PAYMENT_METHOD_OPTIONS: ReadonlyArray<{
    value: PaymentMethodFilter;
    label: string;
}> = [
    { value: "all", label: "All Payment Methods" },
    { value: "online", label: "Online Transfer" },
    { value: "cod", label: "Cash on Delivery (COD)" },
];

const DELIVERY_STATUS_OPTIONS: ReadonlyArray<{
    value: OrderStatusFilter;
    label: string;
}> = [
    { value: "all", label: "All Delivery Stages" },
    { value: "Processing", label: "Processing" },
    { value: "Shipped", label: "Shipped" },
    { value: "Delivered", label: "Delivered" },
    { value: "Cancelled", label: "Cancelled" },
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

const LIMIT_OPTIONS = [10, 20, 50] as const;

export const TransactionFilterHeader = memo(
    ({
        searchTerm,
        onSearchChange,
        activeTab,
        onTabChange,
        paymentMethod,
        onPaymentMethodChange,
        orderStatus,
        onOrderStatusChange,
        startDate,
        endDate,
        onDateRangeChange,
        limit,
        onLimitChange,
        hasActiveFilters,
        onResetFilters,
    }: TransactionFilterHeaderProps) => {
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
                {/* Row 1: Workflow Stage Tabs + Per-Page Limit & Reset */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                        role="tablist"
                        aria-label="Filter transactions by payment status"
                        className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-950/80 border border-slate-800/90 overflow-x-auto max-w-full"
                    >
                        {TRANSACTION_TABS.map(({ id, label, icon: Icon }) => {
                            const isActive = activeTab === id;
                            return (
                                <button
                                    key={id}
                                    type="button"
                                    role="tab"
                                    aria-selected={isActive}
                                    onClick={() => onTabChange(id)}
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
                                    aria-label="Transactions per page"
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

                {/* Row 2: Wide Search + Simple Payment Method & Date Dropdowns */}
                <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
                    {/* Wide Search Input */}
                    <div className="relative flex-1 min-w-0">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400 pointer-events-none" />
                        <Input
                            type="text"
                            aria-label="Search transactions"
                            placeholder="Search by order number, customer name, phone, or courier..."
                            value={searchTerm}
                            onChange={(e) => onSearchChange(e.target.value)}
                            className="h-10 pl-10 pr-9 bg-slate-950 border-slate-800 text-slate-100 focus-visible:ring-blue-500 placeholder:text-slate-500 rounded-xl text-sm"
                        />
                        {searchTerm && (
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

                    {/* Clean Dropdown Group: Payment Method, Delivery Stage & Date */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex items-center gap-2.5 shrink-0">
                        {/* Payment Method Dropdown */}
                        <div className="relative">
                            <CreditCard
                                className={cn(
                                    "absolute left-3 top-1/2 -translate-y-1/2 size-3.5 pointer-events-none",
                                    paymentMethod !== "all"
                                        ? "text-blue-400"
                                        : "text-slate-400"
                                )}
                            />
                            <select
                                aria-label="Filter by payment method"
                                value={paymentMethod}
                                onChange={(e) =>
                                    onPaymentMethodChange(
                                        e.target.value as PaymentMethodFilter
                                    )
                                }
                                className={cn(
                                    "h-10 w-full lg:w-48 appearance-none rounded-xl border bg-slate-950 pl-9 pr-8 text-xs font-medium transition-colors focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer",
                                    paymentMethod !== "all"
                                        ? "border-blue-500/50 text-blue-100 bg-blue-950/20"
                                        : "border-slate-800 text-slate-200 hover:border-slate-700"
                                )}
                            >
                                {PAYMENT_METHOD_OPTIONS.map((opt) => (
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

                        {/* Delivery Stage Dropdown */}
                        <div className="relative">
                            <Truck
                                className={cn(
                                    "absolute left-3 top-1/2 -translate-y-1/2 size-3.5 pointer-events-none",
                                    orderStatus !== "all"
                                        ? "text-blue-400"
                                        : "text-slate-400"
                                )}
                            />
                            <select
                                aria-label="Filter by delivery status"
                                value={orderStatus}
                                onChange={(e) =>
                                    onOrderStatusChange(
                                        e.target.value as OrderStatusFilter
                                    )
                                }
                                className={cn(
                                    "h-10 w-full lg:w-44 appearance-none rounded-xl border bg-slate-950 pl-9 pr-8 text-xs font-medium transition-colors focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer",
                                    orderStatus !== "all"
                                        ? "border-blue-500/50 text-blue-100 bg-blue-950/20"
                                        : "border-slate-800 text-slate-200 hover:border-slate-700"
                                )}
                            >
                                {DELIVERY_STATUS_OPTIONS.map((opt) => (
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

                        {/* Date Filter Dropdown */}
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
                                aria-label="Filter by date"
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

TransactionFilterHeader.displayName = "TransactionFilterHeader";
