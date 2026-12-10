import { useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Headphones, Laptop, LayoutGrid, X } from 'lucide-react';
import {
    useGetProductsQuery,
    useGetPublicCategoriesQuery,
} from '../../products/productApiSlice';
import ProductCard from '../../products/components/ProductCard';
import ProductSkeleton from '../../products/components/ProductSkeleton';
import Pagination from '@/components/common/Pagination';
import type { IProduct, ProductType } from '@/types/product.types';

type TypeTab = 'all' | ProductType;

const TYPE_TABS: { id: TypeTab; label: string; icon: React.ElementType }[] = [
    { id: 'all', label: 'All Products', icon: LayoutGrid },
    { id: 'laptop', label: 'Laptops', icon: Laptop },
    { id: 'accessory', label: 'Accessories', icon: Headphones },
];

const ProductExploreSection = () => {
    const sectionRef = useRef<HTMLElement>(null);
    const [searchParams, setSearchParams] = useSearchParams();

    const keyword = searchParams.get('keyword') || undefined;
    const rawType = searchParams.get('productType');
    const productType: TypeTab =
        rawType === 'laptop' || rawType === 'accessory' ? rawType : 'all';
    const selectedCategory = searchParams.get('category') || undefined;
    const page = Number(searchParams.get('page')) || 1;

    const { data: categoriesData } = useGetPublicCategoriesQuery(
        productType !== 'all' ? { productType } : undefined
    );

    const { data, isLoading, isError, isFetching } = useGetProductsQuery({
        keyword,
        ...(productType !== 'all' ? { productType } : {}),
        ...(selectedCategory ? { category: selectedCategory } : {}),
        page,
        limit: 8,
    });

    const categories = categoriesData?.categories || [];
    const showLoading = isLoading || isFetching;

    const handleTypeChange = (nextType: TypeTab) => {
        setSearchParams((prev) => {
            if (nextType === 'all') {
                prev.delete('productType');
            } else {
                prev.set('productType', nextType);
            }
            prev.delete('category');
            prev.set('page', '1');
            return prev;
        });
    };

    const handleCategoryChange = (categoryId?: string) => {
        setSearchParams((prev) => {
            if (!categoryId) {
                prev.delete('category');
            } else {
                prev.set('category', categoryId);
            }
            prev.set('page', '1');
            return prev;
        });
    };

    const handleClearKeyword = () => {
        setSearchParams((prev) => {
            prev.delete('keyword');
            prev.set('page', '1');
            return prev;
        });
    };

    const handlePageChange = (newPage: number) => {
        setSearchParams((prev) => {
            prev.set('page', newPage.toString());
            return prev;
        });
        sectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const sectionTitle =
        productType === 'laptop'
            ? 'Explore Laptops'
            : productType === 'accessory'
                ? 'Explore Accessories'
                : 'Explore Products';

    const sectionSubtitle =
        productType === 'laptop'
            ? 'Search specific hardware specs or filter laptops by category.'
            : productType === 'accessory'
                ? 'Browse mice, keyboards, chargers, hubs, and bags to complete your setup.'
                : 'Browse our complete collection of laptops and essential tech accessories.';

    return (
        <section
            ref={sectionRef}
            id="explore"
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 scroll-mt-24"
        >
            {/* Header & Product Type Switcher */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
                <div>
                    <h2 className="text-2xl font-black text-white tracking-tight">
                        {sectionTitle}
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">{sectionSubtitle}</p>
                </div>

                {/* Segmented Tabs */}
                <div className="inline-flex p-1 rounded-2xl bg-[#0e1322] border border-slate-800/90 w-fit">
                    {TYPE_TABS.map(({ id, label, icon: Icon }) => {
                        const isActive = productType === id;
                        const activeStyle =
                            id === 'accessory'
                                ? 'bg-purple-600 text-white shadow-[0_0_15px_rgba(147,51,234,0.35)]'
                                : 'bg-blue-600 text-white shadow-[0_0_15px_rgba(37,99,235,0.35)]';

                        return (
                            <button
                                key={id}
                                type="button"
                                onClick={() => handleTypeChange(id)}
                                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${isActive
                                    ? activeStyle
                                    : 'text-slate-400 hover:text-white'
                                    }`}
                            >
                                <Icon className="size-3.5" />
                                <span>{label}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Category Filter Pills & Active Search Indicator */}
            <div className="flex flex-wrap items-center gap-2 mb-8">
                {categories.length > 0 && (
                    <>
                        <button
                            type="button"
                            onClick={() => handleCategoryChange(undefined)}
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
                                    onClick={() => handleCategoryChange(cat._id)}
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

                {keyword && (
                    <button
                        type="button"
                        onClick={handleClearKeyword}
                        className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-300 text-xs font-medium hover:bg-blue-500/20 transition-colors cursor-pointer"
                    >
                        <span>Search: &quot;{keyword}&quot;</span>
                        <X className="size-3.5" />
                    </button>
                )}
            </div>

            {/* Error State */}
            {isError && (
                <div className="p-4 bg-red-950/40 border border-red-800/50 text-red-400 rounded-2xl mb-8 text-center text-sm">
                    Unable to fetch products. Please try again later.
                </div>
            )}

            {/* Product Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {showLoading ? (
                    Array.from({ length: 8 }).map((_, index) => (
                        <ProductSkeleton key={index} />
                    ))
                ) : data?.products && data.products.length > 0 ? (
                    data.products.map((product: IProduct) => (
                        <ProductCard key={product._id} product={product} />
                    ))
                ) : !isError ? (
                    <div className="col-span-full py-16 text-center space-y-3">
                        <p className="text-slate-400 text-sm">
                            No {productType === 'all' ? 'products' : `${productType}s`} found matching your criteria.
                        </p>
                        {(selectedCategory || keyword) && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearchParams((prev) => {
                                        prev.delete('category');
                                        prev.delete('keyword');
                                        prev.set('page', '1');
                                        return prev;
                                    });
                                }}
                                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors cursor-pointer"
                            >
                                Reset Filters
                            </button>
                        )}
                    </div>
                ) : null}
            </div>

            {/* Pagination */}
            {data && (data.total || 0) > 8 && (
                <div className="mt-12 flex justify-center">
                    <Pagination
                        currentPage={page}
                        totalPages={data.totalPages || Math.ceil((data.total || 0) / 8)}
                        onPageChange={handlePageChange}
                    />
                </div>
            )}
        </section>
    );
};

export default ProductExploreSection;