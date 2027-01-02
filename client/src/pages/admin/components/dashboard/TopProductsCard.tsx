import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Trophy } from 'lucide-react';
import { formatPrice } from '@/utils/formatCurrency';
import type { ITopSellingProduct } from '@/types/admin.types';

interface TopProductsCardProps {
    products: ITopSellingProduct[];
    dateRangeLabel?: string;
    isLoading: boolean;
}

const RANK_STYLES = [
    'bg-amber-500/15 text-amber-400 border-amber-500/30',
    'bg-slate-400/15 text-slate-300 border-slate-400/30',
    'bg-orange-500/15 text-orange-400 border-orange-500/30',
    'bg-slate-800 text-slate-400 border-slate-700',
    'bg-slate-800 text-slate-400 border-slate-700',
];

const TopProductsCard = ({ products, dateRangeLabel, isLoading }: TopProductsCardProps) => {
    const maxQty = products.reduce((max, p) => Math.max(max, p.totalQuantity), 0) || 1;

    return (
        <Card className="border border-slate-800/80 bg-[#0e1322] shadow-xl rounded-2xl py-0 gap-0">
            <CardHeader className="px-6 py-5 border-b border-slate-800/80">
                <CardTitle className="text-base font-bold text-white">Top Selling Products</CardTitle>
                <CardDescription className="text-xs text-slate-400">
                    {dateRangeLabel
                        ? `Best performers by confirmed units · ${dateRangeLabel}`
                        : 'Best performers by confirmed units sold'}
                </CardDescription>
            </CardHeader>

            <CardContent className="p-6">
                {isLoading ? (
                    <div className="space-y-5">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <div key={i} className="space-y-2">
                                <div className="flex items-center justify-between gap-3">
                                    <Skeleton className="h-4 w-44 bg-slate-800" />
                                    <Skeleton className="h-4 w-20 bg-slate-800" />
                                </div>
                                <Skeleton className="h-2 w-full rounded-full bg-slate-800" />
                            </div>
                        ))}
                    </div>
                ) : products.length === 0 ? (
                    <div className="py-12 flex flex-col items-center justify-center text-center">
                        <div className="size-12 rounded-2xl bg-slate-800/50 border border-slate-800 flex items-center justify-center mb-3">
                            <Trophy className="size-6 text-slate-600" />
                        </div>
                        <p className="text-sm font-semibold text-slate-400">No sales data yet</p>
                        <p className="text-xs text-slate-500 mt-1">
                            Confirmed orders will populate top products.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-5">
                        {products.map((product, index) => {
                            const widthPct = Math.max((product.totalQuantity / maxQty) * 100, 6);
                            return (
                                <div key={product._id || product.name} className="space-y-2">
                                    <div className="flex items-center justify-between gap-3">
                                        <div className="flex items-center gap-3 min-w-0">
                                            <span
                                                className={`size-6 rounded-lg border text-[11px] font-black flex items-center justify-center shrink-0 ${
                                                    RANK_STYLES[index] || RANK_STYLES[4]
                                                }`}
                                            >
                                                {index + 1}
                                            </span>
                                            <div className="min-w-0">
                                                <p className="text-sm font-semibold text-white truncate">
                                                    {product.name}
                                                </p>
                                                <p className="text-[11px] text-slate-400">
                                                    {product.totalQuantity}{' '}
                                                    {product.totalQuantity === 1 ? 'unit' : 'units'} sold
                                                </p>
                                            </div>
                                        </div>
                                        <span className="text-xs font-bold text-emerald-400 whitespace-nowrap shrink-0">
                                            {formatPrice(product.totalRevenue)}
                                        </span>
                                    </div>
                                    <div className="h-1.5 w-full rounded-full bg-slate-800/80 overflow-hidden">
                                        <div
                                            className="h-full rounded-full bg-linear-to-r from-blue-600 to-cyan-400 transition-all duration-500"
                                            style={{ width: `${widthPct}%` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </CardContent>
        </Card>
    );
};

export default TopProductsCard;
