import { useRef } from 'react';
import Pagination from '@/components/common/Pagination';
import {
    useGetProductsQuery,
    useGetPublicBrandsQuery,
    useGetPublicCategoriesQuery,
} from '../../products/productApiSlice';
import {
    PRODUCTS_PER_PAGE,
    useProductExploreFilters,
} from '../hooks/useProductExploreFilters';
import { ExploreHeader } from './explore/ExploreHeader';
import { ExploreFilterToolbar } from './explore/ExploreFilterToolbar';
import { ExploreCategoryBar } from './explore/ExploreCategoryBar';
import { ExploreProductGrid } from './explore/ExploreProductGrid';

const ProductExploreSection = () => {
    const sectionRef = useRef<HTMLElement>(null);
    const filters = useProductExploreFilters();

    const { data: categoriesData } = useGetPublicCategoriesQuery(
        filters.productType !== 'all'
            ? { productType: filters.productType }
            : undefined
    );
    const { data: brandsData } = useGetPublicBrandsQuery();
    const { data, isLoading, isError, isFetching } = useGetProductsQuery(
        filters.queryParams
    );

    const categories = categoriesData?.categories || [];
    const brands = brandsData?.brands || [];
    const selectedBrandName = brands.find(
        (b) => b._id === filters.selectedBrand
    )?.name;
    const showLoading = isLoading || isFetching;

    const handlePageChange = (newPage: number) => {
        filters.setPage(newPage);
        sectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    return (
        <section
            ref={sectionRef}
            id="explore"
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 scroll-mt-24"
        >
            <ExploreHeader
                productType={filters.productType}
                onTypeChange={filters.setProductType}
            />

            <ExploreFilterToolbar
                key={`${filters.minPrice ?? ''}-${filters.maxPrice ?? ''}-${filters.priceResetKey}`}
                brands={brands}
                selectedBrand={filters.selectedBrand}
                minPrice={filters.minPrice}
                maxPrice={filters.maxPrice}
                sort={filters.sort}
                hasActiveFilters={filters.hasActiveFilters}
                onBrandChange={filters.setBrand}
                onApplyPrice={filters.applyPriceRange}
                onSortChange={filters.setSort}
                onResetAll={filters.resetAllFilters}
            />

            <ExploreCategoryBar
                categories={categories}
                selectedCategory={filters.selectedCategory}
                keyword={filters.keyword}
                selectedBrandName={selectedBrandName}
                minPrice={filters.minPrice}
                maxPrice={filters.maxPrice}
                totalItems={data?.total}
                isLoading={showLoading}
                onCategoryChange={filters.setCategory}
                onClearKeyword={filters.clearKeyword}
                onClearBrand={() => filters.setBrand('')}
                onClearPrice={filters.clearPriceRange}
            />

            <ExploreProductGrid
                products={data?.products || []}
                productType={filters.productType}
                isLoading={showLoading}
                isError={isError}
                hasActiveFilters={filters.hasActiveFilters}
                onResetAll={filters.resetAllFilters}
            />

            {data && (data.total || 0) > PRODUCTS_PER_PAGE && (
                <div className="mt-12 flex justify-center">
                    <Pagination
                        currentPage={filters.page}
                        totalPages={
                            data.totalPages ||
                            Math.ceil((data.total || 0) / PRODUCTS_PER_PAGE)
                        }
                        onPageChange={handlePageChange}
                    />
                </div>
            )}
        </section>
    );
};

export default ProductExploreSection;