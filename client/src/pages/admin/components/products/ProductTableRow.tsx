import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Edit, Trash2, Package, Laptop, Headphones, AlertTriangle } from 'lucide-react';
import type { IProduct } from '@/types/product.types';
import {
    LOW_STOCK_THRESHOLD,
    formatStockUnits,
    getProductStockTier,
} from '@/utils/stockHelpers';

interface ProductTableRowProps {
    product: IProduct;
    lowStockThreshold?: number;
    isDeleting: boolean;
    onDeleteClick: (product: IProduct) => void;
}

export const ProductTableRow = ({
    product,
    lowStockThreshold = LOW_STOCK_THRESHOLD,
    isDeleting,
    onDeleteClick,
}: ProductTableRowProps) => {
    const isAccessory = product.productType === 'accessory';
    const stockTier = getProductStockTier(product.stock, lowStockThreshold);

    const categoryName =
        typeof product.category === 'object' && product.category !== null
            ? product.category.name
            : product.category;

    const brandName =
        typeof product.brand === 'object' && product.brand !== null
            ? product.brand.name
            : product.brand || '-';

    return (
        <tr className="hover:bg-slate-800/40 transition-colors group">
            <td className="px-6 py-4">
                <div className="flex items-center gap-3">
                    <div className="size-12 rounded-xl border border-slate-800 overflow-hidden shrink-0 bg-[#070913] flex items-center justify-center p-1">
                        {product.images?.[0] ? (
                            <img
                                src={product.images[0].url}
                                alt={product.name}
                                className="size-full object-contain"
                            />
                        ) : (
                            <Package className="size-5 text-slate-600" />
                        )}
                    </div>
                    <div>
                        <div className="font-bold text-white line-clamp-1 group-hover:text-blue-400 transition-colors">
                            {product.name}
                        </div>
                        <div className="text-xs font-mono text-slate-500 mt-0.5">
                            ID: {product._id.slice(-6).toUpperCase()}
                        </div>
                    </div>
                </div>
            </td>

            <td className="px-6 py-4">
                {isAccessory ? (
                    <Badge className="font-semibold bg-purple-500/10 text-purple-300 border border-purple-500/30 shadow-none gap-1.5">
                        <Headphones className="size-3" />
                        Accessory
                    </Badge>
                ) : (
                    <Badge className="font-semibold bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 shadow-none gap-1.5">
                        <Laptop className="size-3" />
                        Laptop
                    </Badge>
                )}
            </td>

            <td className="px-6 py-4">
                <Badge className="font-semibold bg-slate-800/80 text-slate-300 border-slate-700/80">
                    {categoryName}
                </Badge>
            </td>

            <td className="px-6 py-4">
                <Badge
                    variant="secondary"
                    className="font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/30"
                >
                    {brandName}
                </Badge>
            </td>

            <td className="px-6 py-4">
                <div className="font-black text-white">
                    {product.price.toLocaleString()}
                </div>
            </td>

            <td className="px-6 py-4">
                {stockTier === 'out_of_stock' ? (
                    <div className="flex flex-col gap-1">
                        <Badge className="w-fit bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-none font-semibold">
                            Out of Stock
                        </Badge>
                        <span className="text-[10px] text-rose-400/80 font-medium ml-1">
                            {formatStockUnits(0)}
                        </span>
                    </div>
                ) : stockTier === 'low_stock' ? (
                    <div className="flex flex-col gap-1">
                        <Badge className="w-fit bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-none font-semibold gap-1">
                            <AlertTriangle className="size-3" />
                            Low Stock
                        </Badge>
                        <span className="text-[10px] text-amber-300/90 font-semibold ml-1">
                            {formatStockUnits(product.stock)}
                        </span>
                    </div>
                ) : (
                    <div className="flex flex-col gap-1">
                        <Badge className="w-fit bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 shadow-none font-semibold">
                            In Stock
                        </Badge>
                        <span className="text-[10px] text-slate-500 font-medium ml-1">
                            {formatStockUnits(product.stock)}
                        </span>
                    </div>
                )}
            </td>

            <td className="px-6 py-4 text-right">
                <div className="flex justify-end gap-1 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100 transition-opacity">
                    <Button
                        variant="ghost"
                        size="icon"
                        asChild
                        aria-label={`Edit ${product.name}`}
                        className="rounded-xl text-slate-400 hover:bg-blue-500/10 hover:text-blue-400"
                    >
                        <Link to={`/admin/products/${product._id}/edit`}>
                            <Edit className="size-4" />
                        </Link>
                    </Button>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onDeleteClick(product)}
                        disabled={isDeleting}
                        aria-label={`Delete ${product.name}`}
                        className="rounded-xl text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 cursor-pointer"
                    >
                        <Trash2 className="size-4" />
                    </Button>
                </div>
            </td>
        </tr>
    );
};

export const ProductTableSkeleton = ({ rows }: { rows: number }) => (
    <>
        {Array.from({ length: rows }).map((_, i) => (
            <tr key={i} className="animate-pulse">
                <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                        <div className="size-12 rounded-xl bg-slate-800/60" />
                        <div className="h-4 bg-slate-800/60 rounded w-48" />
                    </div>
                </td>
                <td className="px-6 py-4">
                    <div className="h-5 bg-slate-800/60 rounded w-20" />
                </td>
                <td className="px-6 py-4">
                    <div className="h-4 bg-slate-800/60 rounded w-24" />
                </td>
                <td className="px-6 py-4">
                    <div className="h-4 bg-slate-800/60 rounded w-20" />
                </td>
                <td className="px-6 py-4">
                    <div className="h-4 bg-slate-800/60 rounded w-16" />
                </td>
                <td className="px-6 py-4">
                    <div className="h-4 bg-slate-800/60 rounded w-20" />
                </td>
                <td className="px-6 py-4 text-right">
                    <div className="h-8 bg-slate-800/60 rounded w-20 ml-auto" />
                </td>
            </tr>
        ))}
    </>
);