import { useState, useCallback, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
    useGetAdminProductsQuery,
    useDeleteProductMutation,
    useGetProductStatsQuery,
} from '@/features/products/productApiSlice';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Pagination from '@/components/common/Pagination';
import { Plus, Package, AlertCircle, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import type { IProduct } from '@/types/product.types';
import { getApiErrorMessage } from '@/utils/errorHelpers';
import {
    LOW_STOCK_THRESHOLD,
    parseStockStatusFilter,
    type StockFilter,
} from '@/utils/stockHelpers';
import type { TypeTab } from './components/products/ProductTableToolbar';
import ProductStatsGrid, {
    type ProductStatCardId,
} from './components/products/ProductStatsGrid';
import ProductTableToolbar from './components/products/ProductTableToolbar';
import { ProductTableRow, ProductTableSkeleton } from './components/products/ProductTableRow';
import DeleteProductDialog from './components/products/DeleteProductDialog';
import ProductDetailModal from './components/products/ProductDetailModal';

const parseProductType = (raw: string | null): TypeTab =>
    raw === 'laptop' || raw === 'accessory' ? raw : 'all';

const ProductList = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [productToView, setProductToView] = useState<IProduct | null>(null);
    const [productToDelete, setProductToDelete] = useState<IProduct | null>(null);
    const tableSectionRef = useRef<HTMLDivElement>(null);

    const page = Math.max(1, Number(searchParams.get('page')) || 1);
    const keyword = searchParams.get('keyword') || '';
    const limit = Number(searchParams.get('limit')) || 5;
    const productType = parseProductType(searchParams.get('productType'));
    const stockStatus = parseStockStatusFilter(searchParams.get('stockStatus'));

    const { data, isLoading, isFetching, isError, refetch } = useGetAdminProductsQuery({
        page,
        keyword,
        limit,
        ...(productType !== 'all' ? { productType } : {}),
        ...(stockStatus !== 'all' ? { stockStatus } : {}),
    });

    const { data: statsData } = useGetProductStatsQuery();
    const [deleteProduct, { isLoading: isDeleting }] = useDeleteProductMutation();

    const scrollTableIntoView = useCallback(() => {
        tableSectionRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'nearest',
        });
    }, []);

    const handleSelectStatCard = useCallback(
        (cardId: ProductStatCardId) => {
            let shouldScroll = false;

            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);

                switch (cardId) {
                    case 'total':
                        next.delete('productType');
                        next.delete('stockStatus');
                        break;
                    case 'laptop':
                        next.set('productType', 'laptop');
                        next.delete('stockStatus');
                        shouldScroll = true;
                        break;
                    case 'accessory':
                        next.set('productType', 'accessory');
                        next.delete('stockStatus');
                        shouldScroll = true;
                        break;
                    case 'low_stock': {
                        const isCurrentlyLowStock =
                            prev.get('stockStatus') === 'low_stock';
                        if (isCurrentlyLowStock) {
                            next.delete('stockStatus');
                        } else {
                            next.set('stockStatus', 'low_stock');
                            next.delete('productType');
                            shouldScroll = true;
                        }
                        break;
                    }
                    case 'out_of_stock': {
                        const isCurrentlyOutOfStock =
                            prev.get('stockStatus') === 'out_of_stock';
                        if (isCurrentlyOutOfStock) {
                            next.delete('stockStatus');
                        } else {
                            next.set('stockStatus', 'out_of_stock');
                            next.delete('productType');
                            shouldScroll = true;
                        }
                        break;
                    }
                }

                next.set('page', '1');
                return next;
            });

            if (shouldScroll) {
                scrollTableIntoView();
            }
        },
        [setSearchParams, scrollTableIntoView]
    );

    const handleTypeChange = useCallback(
        (nextType: TypeTab) => {
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                if (nextType === 'all') {
                    next.delete('productType');
                } else {
                    next.set('productType', nextType);
                }
                next.set('page', '1');
                return next;
            });
        },
        [setSearchParams]
    );

    const handleStockStatusChange = useCallback(
        (nextStatus: StockFilter) => {
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                if (nextStatus === 'all') {
                    next.delete('stockStatus');
                } else {
                    next.set('stockStatus', nextStatus);
                }
                next.set('page', '1');
                return next;
            });
        },
        [setSearchParams]
    );

    const handleSearchChange = useCallback(
        (value: string) => {
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                if (value) {
                    next.set('keyword', value);
                } else {
                    next.delete('keyword');
                }
                next.set('page', '1');
                return next;
            });
        },
        [setSearchParams]
    );

    const handleLimitChange = useCallback(
        (newLimit: number) => {
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                next.set('limit', newLimit.toString());
                next.set('page', '1');
                return next;
            });
        },
        [setSearchParams]
    );

    const handlePageChange = useCallback(
        (newPage: number) => {
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                next.set('page', newPage.toString());
                return next;
            });
        },
        [setSearchParams]
    );

    const handleResetFilters = useCallback(() => {
        setSearchParams(new URLSearchParams({ limit: String(limit), page: '1' }));
    }, [setSearchParams, limit]);

    const handleConfirmDelete = async () => {
        if (!productToDelete) return;
        try {
            await deleteProduct(productToDelete._id).unwrap();
            toast.success('Product deleted successfully');
            setProductToDelete(null);
        } catch (error: unknown) {
            toast.error(getApiErrorMessage(error, 'Failed to delete product'));
        }
    };

    const activeStatCard: ProductStatCardId | null =
        stockStatus === 'out_of_stock'
            ? 'out_of_stock'
            : stockStatus === 'low_stock'
              ? 'low_stock'
              : stockStatus === 'in_stock'
                ? null
                : productType === 'laptop'
                  ? 'laptop'
                  : productType === 'accessory'
                    ? 'accessory'
                    : 'total';

    const hasActiveFilters =
        Boolean(keyword) || productType !== 'all' || stockStatus !== 'all';

    const lowStockThreshold = statsData?.stats?.lowStockThreshold ?? LOW_STOCK_THRESHOLD;
    const totalItems = data?.total || 0;
    const startItem = totalItems > 0 ? (page - 1) * limit + 1 : 0;
    const endItem = Math.min(page * limit, totalItems);

    const isStockOnlyFilter = stockStatus !== 'all' && !keyword && productType === 'all';
    const emptyStateCopy = (() => {
        if (!isStockOnlyFilter) {
            return {
                title: 'No products found',
                description: null as string | null,
                actionLabel: 'Clear Filters',
            };
        }
        switch (stockStatus) {
            case 'out_of_stock':
                return {
                    title: 'No out-of-stock products',
                    description: 'All products currently have stock available.',
                    actionLabel: 'Show All Products',
                };
            case 'low_stock':
                return {
                    title: 'No low-stock products',
                    description: `No products currently have 1–${lowStockThreshold} units remaining.`,
                    actionLabel: 'Show All Products',
                };
            case 'in_stock':
                return {
                    title: 'No healthy-stock products',
                    description: `No products currently have more than ${lowStockThreshold} units in stock.`,
                    actionLabel: 'Show All Products',
                };
            default:
                return {
                    title: 'No products found',
                    description: null as string | null,
                    actionLabel: 'Clear Filters',
                };
        }
    })();

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-white">Products</h1>
                    <p className="text-slate-400 mt-1 text-sm">
                        Manage your laptops, accessories, inventory and product information.
                    </p>
                </div>
                <Button
                    asChild
                    className="rounded-full px-6 bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-[0_0_15px_rgba(37,99,235,0.35)] transition-all cursor-pointer"
                >
                    <Link to="/admin/products/new">
                        <Plus className="size-4 mr-2" />
                        Add New Product
                    </Link>
                </Button>
            </div>

            {/* Interactive Stats Cards */}
            <ProductStatsGrid
                stats={statsData?.stats}
                activeCard={activeStatCard}
                onSelectCard={handleSelectStatCard}
            />

            {/* Table Container Card */}
            <div ref={tableSectionRef}>
                <Card className="border border-slate-800/80 shadow-2xl overflow-hidden bg-[#0e1322] rounded-3xl">
                    <ProductTableToolbar
                        keyword={keyword}
                        productType={productType}
                        stockStatus={stockStatus}
                        limit={limit}
                        stats={statsData?.stats}
                        hasActiveFilters={hasActiveFilters}
                        onSearchChange={handleSearchChange}
                        onTypeChange={handleTypeChange}
                        onStockStatusChange={handleStockStatusChange}
                        onLimitChange={handleLimitChange}
                        onResetFilters={handleResetFilters}
                    />

                    {isError ? (
                        <div className="py-16 px-6 flex flex-col items-center justify-center text-center gap-3">
                            <div className="size-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
                                <AlertCircle className="size-6 text-rose-400" />
                            </div>
                            <p className="text-base font-bold text-white">
                                Failed to load products
                            </p>
                            <p className="text-sm text-slate-400">
                                Please try refreshing the product list.
                            </p>
                            <Button
                                type="button"
                                onClick={() => refetch()}
                                className="mt-2 rounded-full px-6 bg-blue-600 hover:bg-blue-500 text-white cursor-pointer"
                            >
                                <RefreshCw className="size-4 mr-2" />
                                Retry
                            </Button>
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead className="bg-[#070913]/60 text-[11px] uppercase tracking-wider text-slate-400 font-bold border-b border-slate-800/80">
                                        <tr>
                                            <th className="px-6 py-4">Product Details</th>
                                            <th className="px-6 py-4">Type</th>
                                            <th className="px-6 py-4">Category</th>
                                            <th className="px-6 py-4">Brand</th>
                                            <th className="px-6 py-4">Price</th>
                                            <th className="px-6 py-4">Stock Status</th>
                                            <th className="px-6 py-4 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/60">
                                        {isLoading || isFetching ? (
                                            <ProductTableSkeleton rows={limit} />
                                        ) : data?.products && data.products.length > 0 ? (
                                            data.products.map((product) => (
                                                <ProductTableRow
                                                    key={product._id}
                                                    product={product}
                                                    lowStockThreshold={lowStockThreshold}
                                                    isDeleting={isDeleting}
                                                    onViewClick={setProductToView}
                                                    onDeleteClick={setProductToDelete}
                                                />
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan={7} className="px-6 py-20 text-center">
                                                    <div className="flex flex-col items-center gap-3">
                                                        <div className="size-16 rounded-2xl bg-slate-800/50 border border-slate-800 flex items-center justify-center">
                                                            <Package className="size-8 text-slate-600" />
                                                        </div>
                                                        <div className="text-slate-300 font-semibold">
                                                            {emptyStateCopy.title}
                                                        </div>
                                                        {emptyStateCopy.description && (
                                                            <p className="text-xs text-slate-500">
                                                                {emptyStateCopy.description}
                                                            </p>
                                                        )}
                                                        {hasActiveFilters && (
                                                            <Button
                                                                type="button"
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={handleResetFilters}
                                                                className="mt-1 border-slate-700 text-slate-300 hover:bg-slate-800 rounded-xl cursor-pointer"
                                                            >
                                                                {emptyStateCopy.actionLabel}
                                                            </Button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {/* Footer Pagination */}
                            <div className="p-6 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="text-sm font-semibold text-slate-400">
                                    Show {startItem} to {endItem} of {totalItems} products
                                </div>

                                {data && totalItems > 0 && (
                                    <Pagination
                                        currentPage={page}
                                        totalPages={
                                            data.totalPages || Math.ceil(totalItems / limit)
                                        }
                                        onPageChange={handlePageChange}
                                    />
                                )}
                            </div>
                        </>
                    )}
                </Card>
            </div>

            {/* Product Detail Modal */}
            <ProductDetailModal
                product={productToView}
                lowStockThreshold={lowStockThreshold}
                isDeleting={isDeleting}
                onClose={() => setProductToView(null)}
                onDeleteClick={(target) => {
                    setProductToView(null);
                    setProductToDelete(target);
                }}
            />

            {/* Delete Confirmation Modal */}
            <DeleteProductDialog
                product={productToDelete}
                isDeleting={isDeleting}
                onClose={() => setProductToDelete(null)}
                onConfirm={handleConfirmDelete}
            />
        </div>
    );
};

export default ProductList;
