import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertTriangle, ArrowRight, CheckCircle2, Pencil } from 'lucide-react';
import { formatPrice } from '@/utils/formatCurrency';
import {
    ADMIN_LOW_STOCK_URL,
    ADMIN_OUT_OF_STOCK_URL,
    LOW_STOCK_THRESHOLD,
} from '@/utils/stockHelpers';
import type { ILowStockProduct } from '@/types/admin.types';

interface LowStockCardProps {
    products: ILowStockProduct[];
    showLiveBadge?: boolean;
    isLoading: boolean;
}

const LowStockCard = ({ products, showLiveBadge = false, isLoading }: LowStockCardProps) => {
    const visibleProducts = [...products].sort((a, b) => a.stock - b.stock).slice(0, 6);
    const hasOnlyOutOfStock = products.length > 0 && products.every((p) => p.stock <= 0);
    const manageTargetUrl = hasOnlyOutOfStock
        ? ADMIN_OUT_OF_STOCK_URL
        : ADMIN_LOW_STOCK_URL;

    return (
        <Card className="border border-slate-800/80 bg-[#0e1322] shadow-xl rounded-2xl py-0 gap-0">
            <CardHeader className="px-6 py-5 border-b border-slate-800/80 flex flex-row items-center justify-between gap-4">
                <div>
                    <CardTitle className="text-base font-bold text-white flex items-center gap-2">
                        Low Stock Alerts
                        {products.length > 0 && (
                            <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/30 text-[10px]">
                                {products.length}
                            </Badge>
                        )}
                        {showLiveBadge && (
                            <span
                                title="Live inventory snapshot"
                                className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-emerald-400"
                            >
                                <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                Live
                            </span>
                        )}
                    </CardTitle>
                    <CardDescription className="text-xs text-slate-400 mt-0.5">
                        Items with {LOW_STOCK_THRESHOLD} or fewer units remaining
                    </CardDescription>
                </div>
                <Link
                    to={manageTargetUrl}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors shrink-0"
                >
                    Manage
                    <ArrowRight className="size-3.5" />
                </Link>
            </CardHeader>

            <CardContent className="p-0">
                {isLoading ? (
                    <div className="p-6 space-y-4">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <div key={i} className="flex items-center justify-between gap-3">
                                <div className="space-y-1.5 flex-1">
                                    <Skeleton className="h-4 w-40 bg-slate-800" />
                                    <Skeleton className="h-3 w-20 bg-slate-800/70" />
                                </div>
                                <Skeleton className="h-6 w-16 rounded-full bg-slate-800" />
                            </div>
                        ))}
                    </div>
                ) : visibleProducts.length === 0 ? (
                    <div className="py-12 flex flex-col items-center justify-center text-center px-6">
                        <div className="size-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-3">
                            <CheckCircle2 className="size-6 text-emerald-400" />
                        </div>
                        <p className="text-sm font-semibold text-slate-300">Inventory looks healthy</p>
                        <p className="text-xs text-slate-500 mt-1">
                            No products are currently low on stock.
                        </p>
                    </div>
                ) : (
                    <ul className="divide-y divide-slate-800/60">
                        {visibleProducts.map((product) => {
                            const isOut = product.stock <= 0;
                            return (
                                <li
                                    key={product._id}
                                    className="px-6 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-800/30 transition-colors"
                                >
                                    <div className="min-w-0 flex items-center gap-3">
                                        <div
                                            className={`size-8 rounded-xl border flex items-center justify-center shrink-0 ${
                                                isOut
                                                    ? 'bg-rose-500/10 border-rose-500/20 text-rose-400'
                                                    : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                                            }`}
                                        >
                                            <AlertTriangle className="size-4" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-sm font-semibold text-white truncate">
                                                {product.name}
                                            </p>
                                            <p className="text-xs text-slate-400">
                                                {formatPrice(product.price)}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        <Badge
                                            className={
                                                isOut
                                                    ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                                                    : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                                            }
                                        >
                                            {isOut ? 'Out of stock' : `${product.stock} left`}
                                        </Badge>
                                        <Link
                                            to={`/admin/products/${product._id}/edit`}
                                            title="Edit product"
                                            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                                        >
                                            <Pencil className="size-3.5" />
                                        </Link>
                                    </div>
                                </li>
                            );
                        })}
                        {products.length > visibleProducts.length && (
                            <li>
                                <Link
                                    to={manageTargetUrl}
                                    className="px-6 py-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-amber-300/90 hover:text-amber-200 bg-[#070913]/40 hover:bg-amber-500/10 transition-colors"
                                >
                                    <span>
                                        +{products.length - visibleProducts.length} more low-stock
                                        products · View all
                                    </span>
                                    <ArrowRight className="size-3.5" />
                                </Link>
                            </li>
                        )}
                    </ul>
                )}
            </CardContent>
        </Card>
    );
};

export default LowStockCard;
