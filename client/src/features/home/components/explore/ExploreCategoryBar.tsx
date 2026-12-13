import { X } from 'lucide-react';
import { formatPrice } from '@/utils/formatCurrency';
import type { ICategoryItem } from '@/types/product.types';

interface ExploreCategoryBarProps {
    categories: ICategoryItem[];
    selectedCategory?: string;
    keyword?: string;
    selectedBrandName?: string;
    minPrice?: number;
    maxPrice?: number;
    totalItems?: number;
    isLoading: boolean;
    onCategoryChange: (categoryId?: string) => void;
    onClearKeyword: () => void;
    onClearBrand: () => void;
    onClearPrice: () => void;
}

const getPriceRangeLabel = (minPrice?: number, maxPrice?: number): string | null => {
    if (minPrice !== undefined && maxPrice !== undefined) {
        return `${formatPrice(minPrice)} – ${formatPrice(maxPrice)}`;
    }
    if (minPrice !== undefined) return `From ${formatPrice(minPrice)}`;
    if (maxPrice !== undefined) return `Up to ${formatPrice(maxPrice)}`;
    return null;
};

export const ExploreCategoryBar = ({
    categories,
    selectedCategory,
    keyword,
    selectedBrandName,
    minPrice,
    maxPrice,
    totalItems,
    isLoading,
    onCategoryChange,
    onClearKeyword,
    onClearBrand,
    onClearPrice,
}: ExploreCategoryBarProps) => {
    const priceRangeLabel = getPriceRangeLabel(minPrice, maxPrice);

    return (
        <div className="flex flex-wrap items-center gap-2 mb-8">
            {categories.length > 0 && (
                <>
                    <button
                        type="button"
                        onClick={() => onCategoryChange(undefined)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${!selectedCategory
                                ? 'bg-slate-100 text-slate-950 border-slate-100'
                                : 'bg-[#0e1322] text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
                            }`}
                    >
                        All Categories
                    </button>

                    {categories.map((cat) => {
                        const isSelected = selectedCategory === cat._id;
                        const isAccessoryCat = cat.productType === 'accessory';
                        return (
                            <button
                                key={cat._id}
                                type="button"
                                onClick={() => onCategoryChange(cat._id)}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${isSelected
                                        ? isAccessoryCat
                                            ? 'bg-purple-600/20 text-purple-200 border-purple-500/60'
                                            : 'bg-blue-600/20 text-blue-200 border-blue-500/60'
                                        : 'bg-[#0e1322] text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
                                    }`}
                            >
                                {cat.name}
                            </button>
                        );
                    })}
                </>
            )}

            {/* Active Filter Badges & Result Count */}
            <div className="flex flex-wrap items-center gap-2 ml-auto">
                {keyword && (
                    <button
                        type="button"
                        onClick={onClearKeyword}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs font-medium hover:bg-blue-500/20 transition-colors cursor-pointer"
                    >
                        <span>Search: &quot;{keyword}&quot;</span>
                        <X className="size-3.5" />
                    </button>
                )}

                {selectedBrandName && (
                    <button
                        type="button"
                        onClick={onClearBrand}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-medium hover:bg-indigo-500/20 transition-colors cursor-pointer"
                    >
                        <span>Brand: {selectedBrandName}</span>
                        <X className="size-3.5" />
                    </button>
                )}

                {priceRangeLabel && (
                    <button
                        type="button"
                        onClick={onClearPrice}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium hover:bg-emerald-500/20 transition-colors cursor-pointer"
                    >
                        <span>{priceRangeLabel}</span>
                        <X className="size-3.5" />
                    </button>
                )}

                {!isLoading && totalItems !== undefined && (
                    <span className="text-xs text-slate-500 font-medium pl-1">
                        {totalItems} {totalItems === 1 ? 'item' : 'items'}
                    </span>
                )}
            </div>
        </div>
    );
};