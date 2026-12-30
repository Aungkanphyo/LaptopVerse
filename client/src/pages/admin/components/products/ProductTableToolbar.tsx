import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import {
    AlertTriangle,
    CheckCircle2,
    Layers,
    PackageX,
    RotateCcw,
    Search,
    X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { IProductStats, ProductType } from '@/types/product.types';
import {
    getStockCountForFilter,
    type StockFilter,
} from '@/utils/stockHelpers';
import { cn } from '@/lib/utils';

export type TypeTab = 'all' | ProductType;
export type { StockFilter };

interface ProductTableToolbarProps {
    keyword: string;
    productType: TypeTab;
    stockStatus: StockFilter;
    limit: number;
    stats?: IProductStats;
    hasActiveFilters: boolean;
    onSearchChange: (value: string) => void;
    onTypeChange: (nextType: TypeTab) => void;
    onStockStatusChange: (nextStatus: StockFilter) => void;
    onLimitChange: (newLimit: number) => void;
    onResetFilters: () => void;
}

interface StockTabConfig {
    id: StockFilter;
    label: string;
    icon?: LucideIcon;
    activeClass: string;
    activeCountClass: string;
    inactiveIconClass?: string;
}

const ProductTableToolbar = ({
    keyword,
    productType,
    stockStatus,
    limit,
    stats,
    hasActiveFilters,
    onSearchChange,
    onTypeChange,
    onStockStatusChange,
    onLimitChange,
    onResetFilters,
}: ProductTableToolbarProps) => {
    const [searchValue, setSearchValue] = useState(keyword);

    // Synchronize with the URL keyword when the browser's Back/Forward buttons are pressed
    useEffect(() => {
        setSearchValue(keyword);
    }, [keyword]);

    // Implementing debouncing to trigger an API query 400ms after typing
    useEffect(() => {
        const timer = setTimeout(() => {
            const trimmed = searchValue.trim();
            if (trimmed !== keyword) {
                onSearchChange(trimmed);
            }
        }, 400);

        return () => clearTimeout(timer);
    }, [searchValue, keyword, onSearchChange]);

    const showGlobalTypeCounts = stockStatus === 'all';
    const showGlobalStockCounts = productType === 'all';

    const typeTabs: { id: TypeTab; label: string; count: number }[] = [
        { id: 'all', label: 'All', count: stats?.totalProducts ?? 0 },
        { id: 'laptop', label: 'Laptops', count: stats?.laptopCount ?? 0 },
        { id: 'accessory', label: 'Accessories', count: stats?.accessoryCount ?? 0 },
    ];

    const stockTabs: StockTabConfig[] = [
        {
            id: 'all',
            label: 'All Stock',
            icon: Layers,
            activeClass: 'bg-blue-600 text-white shadow-sm',
            activeCountClass: 'bg-white/20 text-white',
            inactiveIconClass: 'text-slate-400',
        },
        {
            id: 'low_stock',
            label: 'Low Stock',
            icon: AlertTriangle,
            activeClass:
                'bg-amber-500/15 text-amber-300 border border-amber-500/40 shadow-sm',
            activeCountClass: 'bg-amber-500/25 text-amber-100',
            inactiveIconClass: 'text-amber-400/80',
        },
        {
            id: 'out_of_stock',
            label: 'Out of Stock',
            icon: PackageX,
            activeClass:
                'bg-rose-500/15 text-rose-300 border border-rose-500/40 shadow-sm',
            activeCountClass: 'bg-rose-500/25 text-rose-100',
            inactiveIconClass: 'text-rose-400/80',
        },
        {
            id: 'in_stock',
            label: 'In Stock',
            icon: CheckCircle2,
            activeClass:
                'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 shadow-sm',
            activeCountClass: 'bg-emerald-500/25 text-emerald-100',
            inactiveIconClass: 'text-emerald-400/80',
        },
    ];

    return (
        <div className="p-6 border-b border-slate-800/80 space-y-4">
            {/* Primary Row: Search, Product Type Tabs, Page Size */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 flex-1">
                    {/* Debounced Search Input */}
                    <div className="relative max-w-sm w-full">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-500" />
                        <Input
                            placeholder="Search by name, brand, or category..."
                            className="pl-10 pr-9 h-11 rounded-full bg-[#070913] border-slate-800 text-slate-100 placeholder:text-slate-500 focus-visible:ring-blue-500 focus-visible:border-blue-500"
                            value={searchValue}
                            onChange={(e) => setSearchValue(e.target.value)}
                        />
                        {searchValue && (
                            <button
                                type="button"
                                onClick={() => setSearchValue('')}
                                aria-label="Clear search"
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
                            >
                                <X className="size-4" />
                            </button>
                        )}
                    </div>

                    {/* Product Type Tabs */}
                    <div className="inline-flex p-1 rounded-full bg-[#070913] border border-slate-800 w-fit">
                        {typeTabs.map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => onTypeChange(tab.id)}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                                    productType === tab.id
                                        ? 'bg-blue-600 text-white shadow-sm'
                                        : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                <span>{tab.label}</span>
                                {showGlobalTypeCounts && (
                                    <span
                                        className={`text-[10px] px-1.5 py-0.5 rounded-full tabular-nums ${
                                            productType === tab.id
                                                ? 'bg-white/20 text-white'
                                                : 'bg-slate-800 text-slate-400'
                                        }`}
                                    >
                                        {tab.count}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Show Limit Select */}
                <div className="flex items-center gap-2 text-sm text-slate-400 font-medium shrink-0">
                    <span>Show</span>
                    <select
                        value={limit}
                        onChange={(e) => onLimitChange(Number(e.target.value))}
                        className="h-10 rounded-xl border border-slate-800 bg-[#070913] px-3 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                    >
                        <option value={5}>5</option>
                        <option value={10}>10</option>
                        <option value={20}>20</option>
                        <option value={50}>50</option>
                    </select>
                    <span>entries</span>
                </div>
            </div>

            {/* Secondary Row: Stock Status Filter Pills */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
                        Stock Status
                    </span>
                    <div
                        role="group"
                        aria-label="Filter by stock status"
                        className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-[#070913] border border-slate-800/90"
                    >
                        {stockTabs.map((tab) => {
                            const isActive = stockStatus === tab.id;
                            const Icon = tab.icon;
                            const count = getStockCountForFilter(stats, tab.id);

                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    aria-pressed={isActive}
                                    onClick={() => onStockStatusChange(tab.id)}
                                    className={cn(
                                        'px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 border border-transparent',
                                        isActive
                                            ? tab.activeClass
                                            : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                                    )}
                                >
                                    {Icon && (
                                        <Icon
                                            className={cn(
                                                'size-3.5 shrink-0',
                                                isActive ? '' : tab.inactiveIconClass
                                            )}
                                        />
                                    )}
                                    <span>{tab.label}</span>
                                    {showGlobalStockCounts && stats && (
                                        <span
                                            className={cn(
                                                'text-[10px] px-1.5 py-0.5 rounded-full tabular-nums',
                                                isActive
                                                    ? tab.activeCountClass
                                                    : 'bg-slate-800/90 text-slate-400'
                                            )}
                                        >
                                            {count}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {hasActiveFilters && (
                    <button
                        type="button"
                        onClick={onResetFilters}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white px-3 py-1.5 rounded-xl border border-slate-800 hover:border-slate-700 hover:bg-slate-800/60 transition-colors cursor-pointer"
                    >
                        <RotateCcw className="size-3.5" />
                        Reset filters
                    </button>
                )}
            </div>
        </div>
    );
};

export default ProductTableToolbar;
