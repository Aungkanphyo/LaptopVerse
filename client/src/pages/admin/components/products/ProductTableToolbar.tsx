import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Search, X } from 'lucide-react';
import type { ProductType } from '@/types/product.types';
import type { ProductStats } from './ProductStatsGrid';

export type TypeTab = 'all' | ProductType;

interface ProductTableToolbarProps {
    keyword: string;
    productType: TypeTab;
    limit: number;
    stats?: ProductStats;
    onSearchChange: (value: string) => void;
    onTypeChange: (nextType: TypeTab) => void;
    onLimitChange: (newLimit: number) => void;
}

const ProductTableToolbar = ({
    keyword,
    productType,
    limit,
    stats,
    onSearchChange,
    onTypeChange,
    onLimitChange,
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

    const typeTabs: { id: TypeTab; label: string; count: number }[] = [
        { id: 'all', label: 'All', count: stats?.totalProducts || 0 },
        { id: 'laptop', label: 'Laptops', count: stats?.laptopCount || 0 },
        { id: 'accessory', label: 'Accessories', count: stats?.accessoryCount || 0 },
    ];

    return (
        <div className="p-6 border-b border-slate-800/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
                {/* Debounced Search Input */}
                <div className="relative max-w-sm w-full">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-500" />
                    <Input
                        placeholder="Search by name or category..."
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
                            <span
                                className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                                    productType === tab.id
                                        ? 'bg-white/20 text-white'
                                        : 'bg-slate-800 text-slate-400'
                                }`}
                            >
                                {tab.count}
                            </span>
                        </button>
                    ))}
                </div>
            </div>

            {/* Show Limit Select */}
            <div className="flex items-center gap-2 text-sm text-slate-400 font-medium">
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
    );
};

export default ProductTableToolbar;