import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
    useGetBrandsQuery,
    useToggleBrandStatusMutation,
} from '@/features/products/productApiSlice';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Pagination from '@/components/common/Pagination';
import { AlertCircle, Bookmark, Plus, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { AddBrandModal } from '@/features/products/components/AddBrandModal';
import { EditBrandModal } from '@/features/products/components/EditBrandModal';
import type { IBrandItem } from '@/types/product.types';
import { getApiErrorMessage } from '@/utils/errorHelpers';
import BrandStatsGrid, { type BrandStatusFilter } from './components/brands/BrandStatsGrid';
import BrandFiltersToolbar from './components/brands/BrandFiltersToolbar';
import { BrandTableRow, BrandTableSkeleton } from './components/brands/BrandTableRow';

const VALID_LIMITS = [10, 20, 50] as const;

const parseStatus = (raw: string | null): BrandStatusFilter =>
    raw === 'active' || raw === 'inactive' ? raw : 'all';

const parseLimit = (raw: string | null): number => {
    const parsed = Number(raw);
    return VALID_LIMITS.includes(parsed as (typeof VALID_LIMITS)[number]) ? parsed : 10;
};

const BrandList = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [isAddOpen, setIsAddOpen] = useState(false);
    const [editingBrand, setEditingBrand] = useState<IBrandItem | null>(null);
    const [togglingId, setTogglingId] = useState<string | null>(null);

    const status = parseStatus(searchParams.get('status'));
    const keyword = searchParams.get('keyword') || '';
    const limit = parseLimit(searchParams.get('limit'));
    const page = Math.max(1, Number(searchParams.get('page')) || 1);

    const { data, isLoading, isFetching, isError, refetch } = useGetBrandsQuery();
    const [toggleStatus] = useToggleBrandStatusMutation();

    const brands = useMemo(() => data?.brands || [], [data?.brands]);

    const { activeCount, inactiveCount } = useMemo(() => {
        let active = 0;
        for (const brand of brands) {
            if (brand.isActive) active += 1;
        }
        return { activeCount: active, inactiveCount: brands.length - active };
    }, [brands]);

    const filteredBrands = useMemo(() => {
        const query = keyword.trim().toLowerCase();
        return brands.filter((brand) => {
            if (status === 'active' && !brand.isActive) return false;
            if (status === 'inactive' && brand.isActive) return false;
            if (!query) return true;
            return (
                brand.name?.toLowerCase().includes(query) ||
                brand.description?.toLowerCase().includes(query)
            );
        });
    }, [brands, keyword, status]);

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

    const handleStatusChange = useCallback(
        (nextStatus: BrandStatusFilter) =>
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

    const handleToggle = useCallback(
        async (id: string) => {
            try {
                setTogglingId(id);
                const res = await toggleStatus(id).unwrap();
                toast.success(
                    `Brand ${res.brand.isActive ? 'activated' : 'deactivated'} successfully`
                );
            } catch (error: unknown) {
                toast.error(getApiErrorMessage(error, 'Failed to update status'));
            } finally {
                setTogglingId(null);
            }
        },
        [toggleStatus]
    );

    const hasActiveFilters = Boolean(keyword.trim()) || status !== 'all';
    const total = filteredBrands.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const startItem = total > 0 ? (safePage - 1) * limit + 1 : 0;
    const endItem = Math.min(safePage * limit, total);

    const paginatedBrands = useMemo(() => {
        const startIndex = (safePage - 1) * limit;
        return filteredBrands.slice(startIndex, startIndex + limit);
    }, [filteredBrands, safePage, limit]);

    const emptyMessage =
        status === 'active' && !keyword.trim()
            ? 'No active brands found'
            : status === 'inactive' && !keyword.trim()
              ? 'No inactive brands found'
              : 'No brands found';

    const showSkeleton = isLoading || (isFetching && brands.length === 0);

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-white">Brands</h1>
                    <p className="text-slate-400 mt-1 text-sm">
                        Manage brand labels and active store listings.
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
                        Add New Brand
                    </Button>
                </div>
            </div>

            {/* Interactive Stats Cards */}
            <BrandStatsGrid
                totalCount={brands.length}
                activeCount={activeCount}
                inactiveCount={inactiveCount}
                activeFilter={status}
                onSelectFilter={handleStatusChange}
            />

            {/* Table Card */}
            <Card className="border border-slate-800/80 shadow-2xl overflow-hidden bg-[#0e1322] rounded-3xl py-0 gap-0">
                <BrandFiltersToolbar
                    keyword={keyword}
                    status={status}
                    limit={limit}
                    hasActiveFilters={hasActiveFilters}
                    onKeywordChange={handleKeywordChange}
                    onStatusChange={handleStatusChange}
                    onLimitChange={handleLimitChange}
                    onReset={handleResetFilters}
                />

                {isError ? (
                    <div className="py-16 px-6 flex flex-col items-center justify-center text-center gap-3">
                        <div className="size-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
                            <AlertCircle className="size-6 text-rose-400" />
                        </div>
                        <p className="text-base font-bold text-white">Failed to load brands</p>
                        <p className="text-sm text-slate-400">
                            Something went wrong while loading brands. Please try again.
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
                                        <th className="px-6 py-4">Brand Name</th>
                                        <th className="px-6 py-4">Description</th>
                                        <th className="px-6 py-4">Status</th>
                                        <th className="px-6 py-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/60">
                                    {showSkeleton ? (
                                        <BrandTableSkeleton rows={Math.min(limit, 8)} />
                                    ) : paginatedBrands.length > 0 ? (
                                        paginatedBrands.map((brand) => (
                                            <BrandTableRow
                                                key={brand._id}
                                                brand={brand}
                                                isToggling={togglingId === brand._id}
                                                onEdit={setEditingBrand}
                                                onToggleStatus={handleToggle}
                                            />
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={4} className="px-6 py-20 text-center">
                                                <div className="flex flex-col items-center gap-3">
                                                    <div className="size-16 rounded-2xl bg-slate-800/50 border border-slate-800 flex items-center justify-center">
                                                        <Bookmark className="size-8 text-slate-600" />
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
                                Showing {startItem} to {endItem} of {total} brands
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

            <AddBrandModal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} />
            <EditBrandModal
                isOpen={!!editingBrand}
                brand={editingBrand}
                onClose={() => setEditingBrand(null)}
            />
        </div>
    );
};

export default BrandList;
