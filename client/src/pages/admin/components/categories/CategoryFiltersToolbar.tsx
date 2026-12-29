import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RotateCcw, Search, X } from 'lucide-react';
import type { ProductType } from '@/types/product.types';

export type CategoryTypeFilter = 'all' | ProductType;
export type CategoryStatusFilter = 'all' | 'active' | 'inactive';

interface CategoryFiltersToolbarProps {
    keyword: string;
    typeFilter: CategoryTypeFilter;
    statusFilter: CategoryStatusFilter;
    limit: number;
    hasActiveFilters: boolean;
    onKeywordChange: (value: string) => void;
    onTypeChange: (type: CategoryTypeFilter) => void;
    onStatusChange: (status: CategoryStatusFilter) => void;
    onLimitChange: (limit: number) => void;
    onReset: () => void;
}

const SELECT_CLASS_NAME =
    'h-10 rounded-xl border border-slate-800 bg-[#070913] px-3 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer';

const CategoryFiltersToolbar = ({
    keyword,
    typeFilter,
    statusFilter,
    limit,
    hasActiveFilters,
    onKeywordChange,
    onTypeChange,
    onStatusChange,
    onLimitChange,
    onReset,
}: CategoryFiltersToolbarProps) => (
    <div className="p-6 border-b border-slate-800/80 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 flex-1">
            <div className="relative max-w-sm w-full">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-500" />
                <Input
                    aria-label="Search categories"
                    placeholder="Search categories..."
                    value={keyword}
                    onChange={(e) => onKeywordChange(e.target.value)}
                    className="pl-10 pr-9 h-10 rounded-xl bg-[#070913] border-slate-800 text-slate-100 placeholder:text-slate-500 focus-visible:ring-1 focus-visible:ring-blue-500 focus-visible:border-blue-500"
                />
                {keyword && (
                    <button
                        type="button"
                        onClick={() => onKeywordChange('')}
                        aria-label="Clear search"
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
                    >
                        <X className="size-4" />
                    </button>
                )}
            </div>

            <select
                aria-label="Filter by type"
                value={typeFilter}
                onChange={(e) => onTypeChange(e.target.value as CategoryTypeFilter)}
                className={SELECT_CLASS_NAME}
            >
                <option value="all">All types</option>
                <option value="laptop">Laptops</option>
                <option value="accessory">Accessories</option>
            </select>

            <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => onStatusChange(e.target.value as CategoryStatusFilter)}
                className={SELECT_CLASS_NAME}
            >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
            </select>
        </div>

        <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-slate-400 font-medium">
                <span>Show</span>
                <select
                    aria-label="Categories per page"
                    value={limit}
                    onChange={(e) => onLimitChange(Number(e.target.value))}
                    className={SELECT_CLASS_NAME}
                >
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                </select>
            </div>

            {hasActiveFilters && (
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onReset}
                    className="text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                    <RotateCcw className="size-3.5 mr-1.5" />
                    Reset
                </Button>
            )}
        </div>
    </div>
);

export default CategoryFiltersToolbar;
