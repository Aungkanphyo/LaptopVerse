import { memo } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Banknote, Search, Smartphone, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PaymentMethodFilter } from "@/types/order.types";

export type FilterStatusType = "all" | "pending" | "succeeded" | "failed";

interface TransactionFilterHeaderProps {
    searchTerm: string;
    onSearchChange: (value: string) => void;
    filterStatus: FilterStatusType;
    onFilterChange: (status: FilterStatusType) => void;
    paymentMethod: PaymentMethodFilter;
    onPaymentMethodChange: (method: PaymentMethodFilter) => void;
}

const STATUS_OPTIONS: { id: FilterStatusType; label: string }[] = [
    { id: "all", label: "All" },
    { id: "pending", label: "Pending Approval" },
    { id: "succeeded", label: "Succeeded" },
    { id: "failed", label: "Failed" },
];

const PAYMENT_METHOD_OPTIONS: {
    id: PaymentMethodFilter;
    label: string;
    activeClass: string;
    icon?: typeof Smartphone;
}[] = [
    {
        id: "all",
        label: "All Methods",
        activeClass: "bg-blue-600 text-white hover:bg-blue-500 shadow-sm shadow-blue-900/40",
    },
    {
        id: "online",
        label: "Online Payment",
        activeClass: "bg-blue-500/20 text-blue-300 border border-blue-500/40 hover:bg-blue-500/30",
        icon: Smartphone,
    },
    {
        id: "cod",
        label: "Cash on Delivery",
        activeClass: "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30",
        icon: Banknote,
    },
];

export const TransactionFilterHeader = memo(
    ({
        searchTerm,
        onSearchChange,
        filterStatus,
        onFilterChange,
        paymentMethod,
        onPaymentMethodChange,
    }: TransactionFilterHeaderProps) => {
        return (
            <div className="flex flex-col gap-3 bg-slate-900/80 backdrop-blur-md p-4 rounded-2xl border border-slate-800 shadow-lg">
                {/* Search & Status Filters */}
                <div className="flex flex-col sm:flex-row gap-4 justify-between items-center">
                    {/* Search Input with Clear Button */}
                    <div className="relative w-full sm:w-80">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400 pointer-events-none" />
                        <Input
                            type="text"
                            aria-label="Search transactions"
                            placeholder="Search Txn Ref, Name, Email, Order ID..."
                            value={searchTerm}
                            onChange={(e) => onSearchChange(e.target.value)}
                            className="pl-9 pr-8 bg-slate-950 border-slate-800 text-slate-100 focus-visible:ring-blue-500 placeholder:text-slate-500 rounded-xl"
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                onClick={() => onSearchChange("")}
                                aria-label="Clear search query"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-0.5 rounded-full"
                            >
                                <X className="size-3.5" />
                            </button>
                        )}
                    </div>

                    {/* Status Filter Buttons */}
                    <div
                        role="tablist"
                        aria-label="Transaction Status Filter Options"
                        className="flex gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0"
                    >
                        {STATUS_OPTIONS.map(({ id, label }) => {
                            const isActive = filterStatus === id;

                            return (
                                <Button
                                    key={id}
                                    role="tab"
                                    aria-selected={isActive}
                                    variant={isActive ? "default" : "outline"}
                                    size="sm"
                                    onClick={() => onFilterChange(id)}
                                    className={cn(
                                        "rounded-xl transition-all whitespace-nowrap",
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

                {/* Payment Method Filter */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-3 border-t border-slate-800/80">
                    <span className="text-xs font-medium text-slate-400 shrink-0">
                        Payment Method:
                    </span>
                    <div
                        role="tablist"
                        aria-label="Payment Method Filter Options"
                        className="flex gap-2 overflow-x-auto pb-1 sm:pb-0"
                    >
                        {PAYMENT_METHOD_OPTIONS.map(({ id, label, activeClass, icon: Icon }) => {
                            const isActive = paymentMethod === id;

                            return (
                                <Button
                                    key={id}
                                    role="tab"
                                    aria-selected={isActive}
                                    variant={isActive ? "default" : "outline"}
                                    size="sm"
                                    onClick={() => onPaymentMethodChange(id)}
                                    className={cn(
                                        "rounded-xl transition-all whitespace-nowrap gap-1.5",
                                        isActive
                                            ? activeClass
                                            : "border-slate-800 bg-slate-950/60 text-slate-400 hover:text-white hover:bg-slate-800"
                                    )}
                                >
                                    {Icon && <Icon className="size-3.5" />}
                                    {label}
                                </Button>
                            );
                        })}
                    </div>
                </div>
            </div>
        );
    }
);

TransactionFilterHeader.displayName = "TransactionFilterHeader";