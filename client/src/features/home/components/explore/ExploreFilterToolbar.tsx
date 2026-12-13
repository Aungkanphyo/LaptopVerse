import { useState, type FormEvent } from 'react';
import { ArrowUpDown, RotateCcw, SlidersHorizontal, Tag } from 'lucide-react';
import type { IBrandItem } from '@/types/product.types';
import {
    SORT_OPTIONS,
    parseNonNegativeNumber,
    type SortValue,
} from '../../hooks/useProductExploreFilters';

interface ExploreFilterToolbarProps {
    brands: IBrandItem[];
    selectedBrand?: string;
    minPrice?: number;
    maxPrice?: number;
    sort: SortValue;
    hasActiveFilters: boolean;
    onBrandChange: (brandId: string) => void;
    onApplyPrice: (min?: number, max?: number) => void;
    onSortChange: (sort: string) => void;
    onResetAll: () => void;
}

export const ExploreFilterToolbar = ({
    brands,
    selectedBrand,
    minPrice,
    maxPrice,
    sort,
    hasActiveFilters,
    onBrandChange,
    onApplyPrice,
    onSortChange,
    onResetAll,
}: ExploreFilterToolbarProps) => {
    const [minInput, setMinInput] = useState(
        minPrice !== undefined ? String(minPrice) : ''
    );
    const [maxInput, setMaxInput] = useState(
        maxPrice !== undefined ? String(maxPrice) : ''
    );

    const parsedMin = parseNonNegativeNumber(minInput);
    const parsedMax = parseNonNegativeNumber(maxInput);

    const hasNegativePrice =
        (minInput.trim() !== '' && Number(minInput) < 0) ||
        (maxInput.trim() !== '' && Number(maxInput) < 0);

    const hasInvalidPriceRange =
        hasNegativePrice ||
        (parsedMin !== undefined && parsedMax !== undefined && parsedMin > parsedMax);

    const hasPendingPriceChange = parsedMin !== minPrice || parsedMax !== maxPrice;

    const handleSubmitPrice = (e: FormEvent) => {
        e.preventDefault();
        if (hasInvalidPriceRange) return;
        onApplyPrice(parsedMin, parsedMax);
    };

    return (
        <div className="rounded-2xl bg-[#0e1322] border border-slate-800/90 p-3.5 mb-5">
            <div className="flex flex-col lg:flex-row lg:items-center gap-3">
                {/* Brand Select */}
                <div className="flex items-center gap-2 lg:min-w-48">
                    <Tag className="size-3.5 text-slate-400 shrink-0" />
                    <select
                        aria-label="Filter by brand"
                        value={selectedBrand || ''}
                        onChange={(e) => onBrandChange(e.target.value)}
                        className="w-full h-9 px-3 rounded-xl bg-[#070913] border border-slate-800 text-xs font-medium text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 cursor-pointer transition-colors"
                    >
                        <option value="" className="bg-[#0e1322] text-slate-300">
                            All Brands
                        </option>
                        {brands.map((brand) => (
                            <option
                                key={brand._id}
                                value={brand._id}
                                className="bg-[#0e1322] text-white"
                            >
                                {brand.name}
                            </option>
                        ))}
                    </select>
                </div>

                {/* Price Range Form */}
                <form
                    onSubmit={handleSubmitPrice}
                    noValidate
                    className="flex flex-wrap sm:flex-nowrap items-center gap-2 flex-1"
                >
                    <SlidersHorizontal className="size-3.5 text-slate-400 shrink-0 hidden sm:block" />
                    <input
                        type="number"
                        min={0}
                        inputMode="numeric"
                        aria-label="Minimum price"
                        placeholder="Min Price"
                        value={minInput}
                        onChange={(e) => setMinInput(e.target.value)}
                        className="w-full sm:w-32 h-9 px-3 rounded-xl bg-[#070913] border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                    />
                    <span className="text-slate-600 text-xs font-bold shrink-0">–</span>
                    <input
                        type="number"
                        min={0}
                        inputMode="numeric"
                        aria-label="Maximum price"
                        placeholder="Max Price"
                        value={maxInput}
                        onChange={(e) => setMaxInput(e.target.value)}
                        className="w-full sm:w-32 h-9 px-3 rounded-xl bg-[#070913] border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
                    />
                    <button
                        type="submit"
                        disabled={hasInvalidPriceRange || !hasPendingPriceChange}
                        className={`h-9 px-3.5 rounded-xl text-xs font-semibold transition-all shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${hasPendingPriceChange && !hasInvalidPriceRange
                                ? 'bg-blue-600 hover:bg-blue-500 text-white'
                                : 'bg-slate-800 text-slate-300 border border-slate-700'
                            }`}
                    >
                        Apply
                    </button>
                </form>

                {/* Sort Select & Clear All */}
                <div className="flex items-center gap-2 lg:ml-auto">
                    <ArrowUpDown className="size-3.5 text-slate-400 shrink-0" />
                    <select
                        aria-label="Sort products"
                        value={sort}
                        onChange={(e) => onSortChange(e.target.value)}
                        className="flex-1 lg:w-44 h-9 px-3 rounded-xl bg-[#070913] border border-slate-800 text-xs font-medium text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 cursor-pointer transition-colors"
                    >
                        {SORT_OPTIONS.map((opt) => (
                            <option
                                key={opt.value}
                                value={opt.value}
                                className="bg-[#0e1322] text-white"
                            >
                                {opt.label}
                            </option>
                        ))}
                    </select>

                    {hasActiveFilters && (
                        <button
                            type="button"
                            onClick={onResetAll}
                            title="Clear all filters"
                            className="h-9 px-3 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                        >
                            <RotateCcw className="size-3.5" />
                            <span className="hidden sm:inline">Clear</span>
                        </button>
                    )}
                </div>
            </div>

            {hasInvalidPriceRange && (
                <p className="text-[11px] text-rose-400 mt-2">
                    {hasNegativePrice
                        ? 'Price values cannot be negative.'
                        : 'Minimum price cannot be greater than maximum price.'}
                </p>
            )}
        </div>
    );
};