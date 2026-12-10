import { Link } from 'react-router-dom';
import { ChevronRight, Headphones } from 'lucide-react';
import { useGetProductsQuery } from '../productApiSlice';
import ProductCard from './ProductCard';
import type { ProductType } from '@/types/product.types';

interface RelatedAccessoriesSectionProps {
    currentProductId: string;
    currentProductType?: ProductType;
}

export const RelatedAccessoriesSection = ({
    currentProductId,
    currentProductType = 'laptop',
}: RelatedAccessoriesSectionProps) => {
    const { data, isLoading } = useGetProductsQuery({
        productType: 'accessory',
        limit: 5,
    });

    const items = (data?.products || [])
        .filter((item) => item._id !== currentProductId)
        .slice(0, 4);

    if (isLoading || items.length === 0) return null;

    const isViewingLaptop = currentProductType !== 'accessory';

    return (
        <section className="mt-16 pt-12 border-t border-slate-800/80">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                <div>
                    <div className="inline-flex items-center gap-1.5 text-purple-400 text-xs font-bold uppercase tracking-wider mb-1">
                        <Headphones className="size-3.5" />
                        <span>{isViewingLaptop ? 'Complete Your Setup' : 'Keep Exploring'}</span>
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                        {isViewingLaptop ? 'Recommended Accessories' : 'More Accessories'}
                    </h2>
                </div>

                <Link
                    to="/?productType=accessory#explore"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors"
                >
                    <span>View All Accessories</span>
                    <ChevronRight className="size-4" />
                </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {items.map((accessory) => (
                    <ProductCard key={accessory._id} product={accessory} />
                ))}
            </div>
        </section>
    );
};