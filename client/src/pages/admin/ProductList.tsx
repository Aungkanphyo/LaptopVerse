import { useState, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
    useGetAdminProductsQuery,
    useDeleteProductMutation,
    useGetProductStatsQuery,
} from '@/features/products/productApiSlice';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import Pagination from '@/components/common/Pagination';
import { Plus, Package } from 'lucide-react';
import { toast } from 'sonner';
import type { IProduct } from '@/types/product.types';
import type { TypeTab } from './components/products/ProductTableToolbar';
import ProductStatsGrid from './components/products/ProductStatsGrid';
import ProductTableToolbar from './components/products/ProductTableToolbar';
import { ProductTableRow, ProductTableSkeleton } from './components/products/ProductTableRow';
import DeleteProductDialog from './components/products/DeleteProductDialog';

const ProductList = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [productToDelete, setProductToDelete] = useState<IProduct | null>(null);

    const page = Number(searchParams.get('page')) || 1;
    const keyword = searchParams.get('keyword') || '';
    const limit = Number(searchParams.get('limit')) || 5;
    const rawType = searchParams.get('productType');
    const productType: TypeTab =
        rawType === 'laptop' || rawType === 'accessory' ? rawType : 'all';

    const { data, isLoading, isFetching } = useGetAdminProductsQuery({
        page,
        keyword,
        limit,
        ...(productType !== 'all' ? { productType } : {}),
    });

    const { data: statsData } = useGetProductStatsQuery();
    const [deleteProduct, { isLoading: isDeleting }] = useDeleteProductMutation();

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

    const handleConfirmDelete = async () => {
        if (!productToDelete) return;
        try {
            await deleteProduct(productToDelete._id).unwrap();
            toast.success('Product deleted successfully');
            setProductToDelete(null);
        } catch (error: unknown) {
            const err = error as { data?: { message?: string } };
            toast.error(err?.data?.message || 'Failed to delete product');
        }
    };

    const totalItems = data?.total || 0;
    const startItem = totalItems > 0 ? (page - 1) * limit + 1 : 0;
    const endItem = Math.min(page * limit, totalItems);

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

            {/* Stats Cards */}
            <ProductStatsGrid stats={statsData?.stats} />

            {/* Table Container Card */}
            <Card className="border border-slate-800/80 shadow-2xl overflow-hidden bg-[#0e1322] rounded-3xl">
                <ProductTableToolbar
                    keyword={keyword}
                    productType={productType}
                    limit={limit}
                    stats={statsData?.stats}
                    onSearchChange={handleSearchChange}
                    onTypeChange={handleTypeChange}
                    onLimitChange={handleLimitChange}
                />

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
                                        isDeleting={isDeleting}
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
                                            <div className="text-slate-400 font-semibold">
                                                No products found
                                            </div>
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

                    {data && (
                        <Pagination
                            currentPage={page}
                            totalPages={data.totalPages || Math.ceil(totalItems / limit)}
                            onPageChange={handlePageChange}
                        />
                    )}
                </div>
            </Card>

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