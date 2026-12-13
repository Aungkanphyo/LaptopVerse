import ProductCard from '../../../products/components/ProductCard';
import ProductSkeleton from '../../../products/components/ProductSkeleton';
import type { IProduct } from '@/types/product.types';
import {
    PRODUCTS_PER_PAGE,
    type TypeTab,
} from '../../hooks/useProductExploreFilters';

interface ExploreProductGridProps {
    products: IProduct[];
    productType: TypeTab;
    isLoading: boolean;
    isError: boolean;
    hasActiveFilters: boolean;
    onResetAll: () => void;
}

export const ExploreProductGrid = ({
    products,
    productType,
    isLoading,
    isError,
    hasActiveFilters,
    onResetAll,
}: ExploreProductGridProps) => {
    const emptyLabel =
        productType === 'all'
            ? 'products'
            : productType === 'accessory'
                ? 'accessories'
                : 'laptops';

    return (
        <>
            {isError && (
                <div className="p-4 bg-red-950/40 border border-red-800/50 text-red-400 rounded-2xl mb-8 text-center text-sm">
                    Unable to fetch products. Please try again later.
                </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {isLoading ? (
                    Array.from({ length: PRODUCTS_PER_PAGE }).map((_, index) => (
                        <ProductSkeleton key={index} />
                    ))
                ) : products.length > 0 ? (
                    products.map((product) => (
                        <ProductCard key={product._id} product={product} />
                    ))
                ) : !isError ? (
                    <div className="col-span-full py-16 text-center space-y-3">
                        <p className="text-slate-400 text-sm">
                            No {emptyLabel} found.
                        </p>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={onResetAll}
                                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors cursor-pointer"
                            >
                                Reset All Filters
                            </button>
                        )}
                    </div>
                ) : null}
            </div>
        </>
    );
};