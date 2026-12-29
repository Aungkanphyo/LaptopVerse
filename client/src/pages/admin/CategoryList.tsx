import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
    useGetCategoriesQuery,
    useToggleCategoryStatusMutation,
} from '@/features/products/productApiSlice';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Pagination from '@/components/common/Pagination';
import { AlertCircle, Plus, RefreshCw, Tags } from 'lucide-react';
import { toast } from 'sonner';
import { AddCategoryModal } from '@/features/products/components/AddCategoryModal';
import { EditCategoryModal } from '@/features/products/components/EditCategoryModal';
import type { ICategoryItem, ProductType } from '@/types/product.types';
import { getApiErrorMessage } from '@/utils/errorHelpers';
import CategoryStatsGrid, {
    type CategoryStatCardId,
} from './components/categories/CategoryStatsGrid';
import CategoryFiltersToolbar, {
    type CategoryStatusFilter,
    type CategoryTypeFilter,
} from './components/categories/CategoryFiltersToolbar';
import {
    CategoryTableRow,
    CategoryTableSkeleton,
} from './components/categories/CategoryTableRow';

const VALID_LIMITS = [10, 20, 50] as const;

const parseType = (raw: string | null): CategoryTypeFilter =>
    raw === 'laptop' || raw === 'accessory' ? raw : 'all';

const parseStatus = (raw: string | null): CategoryStatusFilter =>
    raw === 'active' || raw === 'inactive' ? raw : 'all';

const parseLimit = (raw: string | null): number => {
    const parsed = Number(raw);
    return VALID_LIMITS.includes(parsed as (typeof VALID_LIMITS)[number]) ? parsed : 10;
};

const CategoryList = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [editingCategory, setEditingCategory] = useState<ICategoryItem | null>(null);
    const [togglingId, setTogglingId] = useState<string | null>(null);

    const typeFilter = parseType(searchParams.get('type'));
    const statusFilter = parseStatus(searchParams.get('status'));
    const keyword = searchParams.get('keyword') || '';
    const limit = parseLimit(searchParams.get('limit'));
    const page = Math.max(1, Number(searchParams.get('page')) || 1);

    const { data, isLoading, isFetching, isError, refetch } = useGetCategoriesQuery();
    const [toggleStatus] = useToggleCategoryStatusMutation();

    const categories = useMemo(() => data?.categories || [], [data?.categories]);

    const { laptopCount, accessoryCount, activeCount, inactiveCount } = useMemo(() => {
        let laptop = 0;
        let accessory = 0;
        let active = 0;

        for (const category of categories) {
            if (category.productType === 'accessory') {
                accessory += 1;
            } else {
                laptop += 1;
            }
            if (category.isActive) {
                active += 1;
            }
        }

        return {
            laptopCount: laptop,
            accessoryCount: accessory,
            activeCount: active,
            inactiveCount: categories.length - active,
        };
    }, [categories]);

    const filteredCategories = useMemo(() => {
        const query = keyword.trim().toLowerCase();
        return categories.filter((category) => {
            const catType: ProductType = category.productType || 'laptop';
            if (typeFilter !== 'all' && catType !== typeFilter) return false;
            if (statusFilter === 'active' && !category.isActive) return false;
            if (statusFilter === 'inactive' && category.isActive) return false;
            if (!query) return true;
            return (
                category.name?.toLowerCase().includes(query) ||
                category.description?.toLowerCase().includes(query)
            );
        });
    }, [categories, keyword, typeFilter, statusFilter]);

    const updateParam = useCallback(
        (key: string, value: string | null, resetPage = true, replace = false) => {
            setSearchParams(
                (prev) => {
                    const next = new URLSearchParams(prev);
                    if (value) {
                        next.set(key, value);
                    } else {
                        next.delete(key);
                    }
                    if (resetPage) next.set('page', '1');
                    return next;
                },
                { replace }
            );
        },
        [setSearchParams]
    );

    const handleKeywordChange = useCallback(
        (value: string) => updateParam('keyword', value || null, true, true),
        [updateParam]
    );

    const handleTypeChange = useCallback(
        (nextType: CategoryTypeFilter) =>
            updateParam('type', nextType === 'all' ? null : nextType),
        [updateParam]
    );

    const handleStatusChange = useCallback(
        (nextStatus: CategoryStatusFilter) =>
            updateParam('status', nextStatus === 'all' ? null : nextStatus),
        [updateParam]
    );

    const handleLimitChange = useCallback(
        (nextLimit: number) => updateParam('limit', String(nextLimit)),
        [updateParam]
    );

    const handlePageChange = useCallback(
        (nextPage: number) => updateParam('page', String(nextPage), false),
        [updateParam]
    );

    const handleResetFilters = useCallback(() => {
        setSearchParams(new URLSearchParams({ limit: String(limit), page: '1' }));
    }, [setSearchParams, limit]);

    const handleSelectStatCard = useCallback(
        (cardId: CategoryStatCardId) => {
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);

                switch (cardId) {
                    case 'total':
                        next.delete('type');
                        next.delete('status');
                        break;
                    case 'laptop':
                        if (prev.get('type') === 'laptop' && !prev.get('status')) {
                            next.delete('type');
                        } else {
                            next.set('type', 'laptop');
                            next.delete('status');
                        }
                        break;
                    case 'accessory':
                        if (prev.get('type') === 'accessory' && !prev.get('status')) {
                            next.delete('type');
                        } else {
                            next.set('type', 'accessory');
                            next.delete('status');
                        }
                        break;
                    case 'active':
                        if (prev.get('status') === 'active' && !prev.get('type')) {
                            next.delete('status');
                        } else {
                            next.set('status', 'active');
                            next.delete('type');
                        }
                        break;
                }

                next.set('page', '1');
                return next;
            });
        },
        [setSearchParams]
    );

    const handleToggle = useCallback(
        async (id: string) => {
            try {
                setTogglingId(id);
                const res = await toggleStatus(id).unwrap();
                toast.success(
                    `Category ${res.category.isActive ? 'activated' : 'deactivated'} successfully`
                );
            } catch (error: unknown) {
                toast.error(getApiErrorMessage(error, 'Failed to update status'));
            } finally {
                setTogglingId(null);
            }
        },
        [toggleStatus]
    );

    const activeStatCard: CategoryStatCardId | null =
        statusFilter === 'inactive'
            ? null
            : statusFilter === 'active'
              ? typeFilter === 'all'
                  ? 'active'
                  : null
              : typeFilter === 'laptop'
                ? 'laptop'
                : typeFilter === 'accessory'
                  ? 'accessory'
                  : 'total';

    const hasActiveFilters =
        Boolean(keyword.trim()) || typeFilter !== 'all' || statusFilter !== 'all';

    const total = filteredCategories.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const startItem = total > 0 ? (safePage - 1) * limit + 1 : 0;
    const endItem = Math.min(safePage * limit, total);

    const paginatedCategories = useMemo(() => {
        const startIndex = (safePage - 1) * limit;
        return filteredCategories.slice(startIndex, startIndex + limit);
    }, [filteredCategories, safePage, limit]);

    const emptyMessage =
        statusFilter === 'active' && !keyword.trim() && typeFilter === 'all'
            ? 'No active categories found'
            : statusFilter === 'inactive' && !keyword.trim() && typeFilter === 'all'
              ? 'No inactive categories found'
              : 'No categories found';

    const showSkeleton = isLoading || (isFetching && categories.length === 0);

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-white">Categories</h1>
                    <p className="text-slate-400 mt-1 text-sm">
                        Organize laptops and accessories into active catalog categories.
                    </p>
                </div>

                <div className="flex items-center gap-2 self-start md:self-auto">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => refetch()}
                        disabled={isFetching}
                        className="rounded-full px-4 border-slate-700 bg-[#0e1322] text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
                    >
                        <RefreshCw className={`size-4 mr-2 ${isFetching ? 'animate-spin' : ''}`} />
                        Refresh
                    </Button>
                    <Button
                        type="button"
                        onClick={() => setIsAddOpen(true)}
                        className="rounded-full px-6 bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-[0_0_15px_rgba(37,99,235,0.35)] transition-all cursor-pointer"
                    >
                        <Plus className="size-4 mr-2" />
                        Add New Category
                    </Button>
                </div>
            </div>

            {/* Interactive Stats Cards */}
            <CategoryStatsGrid
                totalCount={categories.length}
                laptopCount={laptopCount}
                accessoryCount={accessoryCount}
                activeCount={activeCount}
                inactiveCount={inactiveCount}
                activeCard={activeStatCard}
                onSelectCard={handleSelectStatCard}
            />

            {/* Table Card */}
            <Card className="border border-slate-800/80 shadow-2xl overflow-hidden bg-[#0e1322] rounded-3xl py-0 gap-0">
                <CategoryFiltersToolbar
                    keyword={keyword}
                    typeFilter={typeFilter}
                    statusFilter={statusFilter}
                    limit={limit}
                    hasActiveFilters={hasActiveFilters}
                    onKeywordChange={handleKeywordChange}
                    onTypeChange={handleTypeChange}
                    onStatusChange={handleStatusChange}
                    onLimitChange={handleLimitChange}
                    onReset={handleResetFilters}
                />

                {isError ? (
                    <div className="py-16 px-6 flex flex-col items-center justify-center text-center gap-3">
                        <div className="size-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
                            <AlertCircle className="size-6 text-rose-400" />
                        </div>
                        <p className="text-base font-bold text-white">
                            Failed to load categories
                        </p>
                        <p className="text-sm text-slate-400">
                            Something went wrong while loading categories. Please try again.
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                            {hasActiveFilters && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={handleResetFilters}
                                    className="rounded-full px-5 border-slate-700 text-slate-300 hover:bg-slate-800 cursor-pointer"
                                >
                                    Clear Filters
                                </Button>
                            )}
                            <Button
                                type="button"
                                onClick={() => refetch()}
                                className="rounded-full px-6 bg-blue-600 hover:bg-blue-500 text-white cursor-pointer"
                            >
                                Retry
                            </Button>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-[#070913]/60 text-[11px] uppercase tracking-wider text-slate-400 font-bold border-b border-slate-800/80">
                                    <tr>
                                        <th className="px-6 py-4">Category Name</th>
                                        <th className="px-6 py-4">Type</th>
                                        <th className="px-6 py-4">Description</th>
                                        <th className="px-6 py-4">Status</th>
                                        <th className="px-6 py-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/60">
                                    {showSkeleton ? (
                                        <CategoryTableSkeleton rows={Math.min(limit, 8)} />
                                    ) : paginatedCategories.length > 0 ? (
                                        paginatedCategories.map((category) => (
                                            <CategoryTableRow
                                                key={category._id}
                                                category={category}
                                                isToggling={togglingId === category._id}
                                                onEdit={setEditingCategory}
                                                onToggleStatus={handleToggle}
                                            />
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={5} className="px-6 py-20 text-center">
                                                <div className="flex flex-col items-center gap-3">
                                                    <div className="size-16 rounded-2xl bg-slate-800/50 border border-slate-800 flex items-center justify-center">
                                                        <Tags className="size-8 text-slate-600" />
                                                    </div>
                                                    <p className="text-slate-400 font-semibold">
                                                        {emptyMessage}
                                                    </p>
                                                    {hasActiveFilters && (
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={handleResetFilters}
                                                            className="mt-1 border-slate-700 text-slate-300 hover:bg-slate-800 rounded-xl cursor-pointer"
                                                        >
                                                            Clear filters
                                                        </Button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination Footer */}
                        <div className="p-6 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="text-sm font-semibold text-slate-400">
                                Showing {startItem} to {endItem} of {total} categories
                            </div>

                            {total > 0 && (
                                <Pagination
                                    currentPage={safePage}
                                    totalPages={totalPages}
                                    onPageChange={handlePageChange}
                                />
                            )}
                        </div>
                    </>
                )}
            </Card>

            <AddCategoryModal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} />
            <EditCategoryModal
                isOpen={!!editingCategory}
                category={editingCategory}
                onClose={() => setEditingCategory(null)}
            />
        </div>
    );
};

export default CategoryList;
