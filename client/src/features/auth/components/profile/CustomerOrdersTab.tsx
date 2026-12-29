import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
    AlertCircle,
    RefreshCw,
    Search,
    ShoppingBag,
    X,
} from "lucide-react";
import type { IOrder, OrderStatus } from "@/types/order.types";
import { CustomerOrderCard } from "./CustomerOrderCard";

interface CustomerOrdersTabProps {
    orders: IOrder[];
    isLoading: boolean;
    isError: boolean;
    onRetry: () => void;
}

type StatusFilter = "All" | OrderStatus;

const STATUS_FILTERS: StatusFilter[] = [
    "All",
    "Processing",
    "Shipped",
    "Delivered",
    "Cancelled",
];

export const CustomerOrdersTab = ({
    orders,
    isLoading,
    isError,
    onRetry,
}: CustomerOrdersTabProps) => {
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
    const [searchQuery, setSearchQuery] = useState("");

    const statusCounts = useMemo(() => {
        const counts: Record<StatusFilter, number> = {
            All: orders.length,
            Processing: 0,
            Shipped: 0,
            Delivered: 0,
            Cancelled: 0,
        };
        for (const order of orders) {
            if (order.orderStatus in counts) {
                counts[order.orderStatus] += 1;
            }
        }
        return counts;
    }, [orders]);

    const filteredOrders = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return orders.filter((order) => {
            if (statusFilter !== "All" && order.orderStatus !== statusFilter) {
                return false;
            }
            if (!q) return true;

            const matchesCode = (order.orderCode || order._id).toLowerCase().includes(q);
            const matchesProduct = order.orderItems.some((item) =>
                item.name.toLowerCase().includes(q)
            );
            const matchesCourier =
                order.trackingInfo?.courierName?.toLowerCase().includes(q) ||
                order.trackingInfo?.trackingNumber?.toLowerCase().includes(q);

            return Boolean(matchesCode || matchesProduct || matchesCourier);
        });
    }, [orders, statusFilter, searchQuery]);

    if (isLoading) {
        return (
            <div className="space-y-4">
                {[1, 2].map((item) => (
                    <div
                        key={item}
                        className="rounded-2xl bg-[#0e1322] border border-slate-800/80 p-5 space-y-4 animate-pulse"
                    >
                        <div className="flex items-center justify-between">
                            <div className="h-5 w-44 rounded bg-slate-800" />
                            <div className="flex gap-2">
                                <div className="h-6 w-24 rounded-full bg-slate-800" />
                                <div className="h-6 w-28 rounded-full bg-slate-800" />
                            </div>
                        </div>
                        <div className="h-16 rounded-xl bg-slate-800/60" />
                        <div className="h-20 rounded-xl bg-slate-800/60" />
                    </div>
                ))}
            </div>
        );
    }

    if (isError) {
        return (
            <div className="rounded-3xl bg-[#0e1322] border border-rose-500/25 p-10 text-center space-y-4">
                <div className="mx-auto size-12 rounded-2xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center text-rose-400">
                    <AlertCircle className="size-6" />
                </div>
                <div className="space-y-1">
                    <h3 className="text-base font-bold text-white">Couldn&apos;t load your orders</h3>
                    <p className="text-sm text-slate-400">
                        Something went wrong while fetching your order history. Please try again.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                    <RefreshCw className="size-4" />
                    Retry
                </button>
            </div>
        );
    }

    if (orders.length === 0) {
        return (
            <div className="rounded-3xl bg-[#0e1322] border border-slate-800/80 p-12 text-center space-y-5">
                <div className="mx-auto size-14 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                    <ShoppingBag className="size-7" />
                </div>
                <div className="space-y-1.5 max-w-sm mx-auto">
                    <h3 className="text-lg font-bold text-white">No orders yet</h3>
                    <p className="text-sm text-slate-400">
                        Once you place an order, you can track its payment verification, shipping progress, and delivery right here.
                    </p>
                </div>
                <Link
                    to="/"
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-lg shadow-blue-600/20 transition-all"
                >
                    <ShoppingBag className="size-4" />
                    Browse Laptops &amp; Accessories
                </Link>
            </div>
        );
    }

    const hasActiveFilter = statusFilter !== "All" || searchQuery.trim().length > 0;

    return (
        <div className="space-y-5">
            {/* Filter Pills & Search Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
                <div className="flex flex-wrap items-center gap-2">
                    {STATUS_FILTERS.map((filter) => {
                        const isActive = statusFilter === filter;
                        const count = statusCounts[filter];
                        return (
                            <button
                                key={filter}
                                type="button"
                                onClick={() => setStatusFilter(filter)}
                                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                                    isActive
                                        ? "bg-blue-600/20 border-blue-500/50 text-blue-300 shadow-sm"
                                        : "bg-[#0e1322] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700"
                                }`}
                            >
                                <span>{filter}</span>
                                <span
                                    className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                                        isActive
                                            ? "bg-blue-500/25 text-blue-200"
                                            : "bg-slate-800/90 text-slate-400"
                                    }`}
                                >
                                    {count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Search Box */}
                <div className="relative w-full lg:w-72">
                    <Search className="size-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search order code or item..."
                        className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#0e1322] border border-slate-800 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery("")}
                            aria-label="Clear search"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-500 hover:text-slate-200 cursor-pointer"
                        >
                            <X className="size-3.5" />
                        </button>
                    )}
                </div>
            </div>

            {/* Filtered Orders List */}
            {filteredOrders.length === 0 ? (
                <div className="rounded-2xl bg-[#0e1322] border border-slate-800/80 p-10 text-center space-y-3">
                    <p className="text-sm font-semibold text-white">No matching orders found</p>
                    <p className="text-xs text-slate-400">
                        Try adjusting your status filter or search keyword.
                    </p>
                    {hasActiveFilter && (
                        <button
                            type="button"
                            onClick={() => {
                                setStatusFilter("All");
                                setSearchQuery("");
                            }}
                            className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
                        >
                            Clear Filters
                        </button>
                    )}
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredOrders.map((order) => (
                        <CustomerOrderCard key={order._id} order={order} />
                    ))}
                </div>
            )}
        </div>
    );
};
