import { useState } from 'react';
import { Link } from 'react-router-dom';
import { skipToken } from '@reduxjs/toolkit/query';
import { format } from 'date-fns';
import {
    AlertTriangle,
    Calendar,
    Cpu,
    Edit,
    ExternalLink,
    HardDrive,
    Headphones,
    Laptop,
    Layers,
    Loader2,
    MemoryStick,
    Monitor,
    Package,
    Star,
    Tag,
    Trash2,
} from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useGetAdminSingleProductQuery } from '@/features/products/productApiSlice';
import type { IProduct } from '@/types/product.types';
import { formatPrice } from '@/utils/formatCurrency';
import {
    LOW_STOCK_THRESHOLD,
    formatStockUnits,
    getProductStockTier,
} from '@/utils/stockHelpers';

interface ProductDetailModalProps {
    product: IProduct | null;
    lowStockThreshold?: number;
    isDeleting?: boolean;
    onClose: () => void;
    onDeleteClick?: (product: IProduct) => void;
}

const formatTimestamp = (value?: string): string => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '—';
    return format(date, 'MMM dd, yyyy · p');
};

const getRelationName = (
    rel: string | { _id: string; name: string } | null | undefined,
    fallback = '—'
): string => {
    if (!rel) return fallback;
    return typeof rel === 'object' ? rel.name : rel;
};

interface ProductDetailBodyProps {
    product: IProduct;
    lowStockThreshold: number;
    isLoadingFullDetails: boolean;
    isDeleting: boolean;
    onClose: () => void;
    onDeleteClick?: (product: IProduct) => void;
}

const ProductDetailBody = ({
    product,
    lowStockThreshold,
    isLoadingFullDetails,
    isDeleting,
    onClose,
    onDeleteClick,
}: ProductDetailBodyProps) => {
    const [activeImageIndex, setActiveImageIndex] = useState(0);

    const images = product.images ?? [];
    const safeImageIndex = images.length > 0 ? Math.min(activeImageIndex, images.length - 1) : 0;
    const activeImage = images[safeImageIndex];

    const isAccessory = product.productType === 'accessory';
    const stockTier = getProductStockTier(product.stock, lowStockThreshold);
    const categoryName = getRelationName(product.category, 'Uncategorized');
    const brandName = getRelationName(product.brand, 'Unbranded');
    const customSpecs = (product.specs ?? []).filter((spec) => spec.label && spec.value);
    const reviews = product.reviews ?? [];

    const laptopSpecs = [
        { label: 'Processor', value: product.processor, icon: Cpu },
        { label: 'Memory (RAM)', value: product.ram, icon: MemoryStick },
        { label: 'Storage', value: product.storage, icon: HardDrive },
        {
            label: 'Display',
            value: product.screenSize ? `${product.screenSize}"` : undefined,
            icon: Monitor,
        },
    ].filter((spec) => Boolean(spec.value));

    return (
        <>
            <DialogHeader className="space-y-2.5 pr-8 border-b border-slate-800/80 pb-4">
                <div className="flex flex-wrap items-center gap-2">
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

                    <Badge className="font-semibold bg-slate-800/80 text-slate-300 border border-slate-700/80 shadow-none gap-1">
                        <Tag className="size-3 text-slate-400" />
                        {categoryName}
                    </Badge>

                    <Badge
                        variant="secondary"
                        className="font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/30 shadow-none"
                    >
                        {brandName}
                    </Badge>

                    {stockTier === 'out_of_stock' ? (
                        <Badge className="bg-rose-500/15 text-rose-400 border border-rose-500/30 shadow-none font-semibold">
                            Out of Stock
                        </Badge>
                    ) : stockTier === 'low_stock' ? (
                        <Badge className="bg-amber-500/15 text-amber-400 border border-amber-500/30 shadow-none font-semibold gap-1">
                            <AlertTriangle className="size-3" />
                            Low Stock
                        </Badge>
                    ) : (
                        <Badge className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 shadow-none font-semibold">
                            In Stock
                        </Badge>
                    )}
                </div>

                <DialogTitle className="text-xl sm:text-2xl font-black tracking-tight text-white leading-snug">
                    {product.name}
                </DialogTitle>

                <DialogDescription className="text-xs font-mono text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>ID: {product._id}</span>
                </DialogDescription>
            </DialogHeader>

            <div className="space-y-6 py-2">
                {/* Media Gallery + Key Metrics */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                    {/* Image Gallery */}
                    <div className="md:col-span-5 space-y-3">
                        <div className="relative aspect-4/3 w-full rounded-2xl border border-slate-800 bg-[#070913] flex items-center justify-center p-4 overflow-hidden">
                            {activeImage ? (
                                <img
                                    src={activeImage.url}
                                    alt={product.name}
                                    className="size-full object-contain"
                                />
                            ) : (
                                <div className="flex flex-col items-center gap-2 text-slate-600">
                                    <Package className="size-10" />
                                    <span className="text-xs font-medium">No image available</span>
                                </div>
                            )}

                            {images.length > 1 && (
                                <span className="absolute bottom-2.5 right-2.5 rounded-full bg-slate-950/80 border border-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
                                    {safeImageIndex + 1} / {images.length}
                                </span>
                            )}
                        </div>

                        {images.length > 1 && (
                            <div className="flex items-center gap-2 overflow-x-auto pb-1">
                                {images.map((img, index) => {
                                    const isActive = index === safeImageIndex;
                                    return (
                                        <button
                                            key={img.public_id || `${img.url}-${index}`}
                                            type="button"
                                            onClick={() => setActiveImageIndex(index)}
                                            aria-label={`View image ${index + 1}`}
                                            className={`size-14 shrink-0 rounded-xl border bg-[#070913] p-1 transition-all cursor-pointer ${
                                                isActive
                                                    ? 'border-blue-500 ring-1 ring-blue-500/40'
                                                    : 'border-slate-800 hover:border-slate-600 opacity-70 hover:opacity-100'
                                            }`}
                                        >
                                            <img
                                                src={img.url}
                                                alt={`${product.name} preview ${index + 1}`}
                                                className="size-full object-contain"
                                            />
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Key Metrics */}
                    <div className="md:col-span-7 grid grid-cols-2 gap-3 content-start">
                        <div className="col-span-2 rounded-xl border border-slate-800 bg-[#070913]/80 p-4">
                            <p className="text-[11px] uppercase tracking-wider font-bold text-slate-500">
                                Selling Price
                            </p>
                            <p className="mt-1 text-2xl font-black text-white tracking-tight">
                                {formatPrice(product.price)}
                            </p>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#070913]/80 p-3.5">
                            <p className="text-[11px] uppercase tracking-wider font-bold text-slate-500">
                                Inventory
                            </p>
                            <p className="mt-1 text-base font-bold text-white">
                                {formatStockUnits(product.stock)}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                                Low-stock alert ≤ {lowStockThreshold}
                            </p>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#070913]/80 p-3.5">
                            <p className="text-[11px] uppercase tracking-wider font-bold text-slate-500">
                                Customer Rating
                            </p>
                            <div className="mt-1 flex items-center gap-1.5">
                                <Star className="size-4 text-amber-400 fill-amber-400 shrink-0" />
                                <span className="text-base font-bold text-white">
                                    {(product.ratings ?? 0).toFixed(1)}
                                </span>
                                <span className="text-xs text-slate-400">
                                    ({product.numOfReviews ?? 0}{' '}
                                    {product.numOfReviews === 1 ? 'review' : 'reviews'})
                                </span>
                            </div>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#070913]/80 p-3.5">
                            <p className="text-[11px] uppercase tracking-wider font-bold text-slate-500 flex items-center gap-1">
                                <Calendar className="size-3" />
                                Created
                            </p>
                            <p className="mt-1 text-xs font-medium text-slate-300">
                                {formatTimestamp(product.createdAt)}
                            </p>
                        </div>

                        <div className="rounded-xl border border-slate-800 bg-[#070913]/80 p-3.5">
                            <p className="text-[11px] uppercase tracking-wider font-bold text-slate-500 flex items-center gap-1">
                                <Calendar className="size-3" />
                                Last Updated
                            </p>
                            <p className="mt-1 text-xs font-medium text-slate-300">
                                {formatTimestamp(product.updatedAt)}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Specifications */}
                {(!isAccessory && laptopSpecs.length > 0) || customSpecs.length > 0 ? (
                    <div className="space-y-3">
                        <h4 className="text-xs uppercase tracking-wider font-bold text-slate-400 flex items-center gap-1.5">
                            <Layers className="size-3.5 text-blue-400" />
                            Specifications
                        </h4>

                        {!isAccessory && laptopSpecs.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {laptopSpecs.map(({ label, value, icon: Icon }) => (
                                    <div
                                        key={label}
                                        className="flex items-start gap-3 rounded-xl border border-slate-800 bg-[#070913]/70 p-3"
                                    >
                                        <div className="size-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
                                            <Icon className="size-4 text-blue-400" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                                                {label}
                                            </p>
                                            <p className="text-sm font-semibold text-slate-100 break-words">
                                                {value}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {customSpecs.length > 0 && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                {customSpecs.map((spec, index) => (
                                    <div
                                        key={`${spec.label}-${index}`}
                                        className="rounded-xl border border-slate-800 bg-[#070913]/70 px-3.5 py-2.5"
                                    >
                                        <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide">
                                            {spec.label}
                                        </p>
                                        <p className="text-sm font-medium text-slate-200 mt-0.5 break-words">
                                            {spec.value}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                ) : null}

                {/* Description */}
                <div className="space-y-2">
                    <h4 className="text-xs uppercase tracking-wider font-bold text-slate-400">
                        Description
                    </h4>
                    <div className="rounded-xl border border-slate-800 bg-[#070913]/70 p-4 text-sm text-slate-300 leading-relaxed whitespace-pre-wrap break-words">
                        {product.description || (
                            <span className="text-slate-500 italic">No description provided.</span>
                        )}
                    </div>
                </div>

                {/* Reviews Preview */}
                <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                        <h4 className="text-xs uppercase tracking-wider font-bold text-slate-400">
                            Customer Reviews ({product.numOfReviews ?? reviews.length})
                        </h4>
                        {isLoadingFullDetails && (
                            <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                                <Loader2 className="size-3.5 animate-spin text-blue-400" />
                                Syncing reviews...
                            </span>
                        )}
                    </div>

                    {reviews.length > 0 ? (
                        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                            {reviews.map((review, index) => (
                                <div
                                    key={review._id || `${review.user}-${index}`}
                                    className="rounded-xl border border-slate-800 bg-[#070913]/70 p-3 space-y-1.5"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-bold text-white">
                                            {review.name}
                                        </span>
                                        <div className="flex items-center gap-2">
                                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400">
                                                <Star className="size-3 fill-amber-400" />
                                                {review.rating.toFixed(1)}
                                            </span>
                                            {review.createdAt && (
                                                <span className="text-[11px] text-slate-500">
                                                    {formatTimestamp(review.createdAt)}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap break-words">
                                        {review.comment}
                                    </p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="rounded-xl border border-slate-800/80 bg-[#070913]/40 px-4 py-3 text-xs text-slate-500">
                            {isLoadingFullDetails
                                ? 'Loading customer reviews...'
                                : 'No customer reviews yet.'}
                        </div>
                    )}
                </div>
            </div>

            {/* Footer Actions */}
            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-800/80">
                <div>
                    {product.stock > 0 ? (
                        <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="rounded-xl border-slate-700 bg-slate-900/60 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                        >
                            <Link
                                to={`/products/${product._id}`}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                <ExternalLink className="size-3.5 mr-1.5" />
                                View in Store
                            </Link>
                        </Button>
                    ) : (
                        <span className="text-xs text-slate-500">
                            Hidden from storefront while out of stock
                        </span>
                    )}
                </div>

                <div className="flex items-center justify-end gap-2">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={onClose}
                        className="rounded-xl text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                    >
                        Close
                    </Button>

                    {onDeleteClick && (
                        <Button
                            type="button"
                            variant="outline"
                            disabled={isDeleting}
                            onClick={() => onDeleteClick(product)}
                            className="rounded-xl border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 hover:text-rose-200 cursor-pointer"
                        >
                            <Trash2 className="size-4 mr-1.5" />
                            Delete
                        </Button>
                    )}

                    <Button
                        asChild
                        className="rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer"
                    >
                        <Link to={`/admin/products/${product._id}/edit`}>
                            <Edit className="size-4 mr-1.5" />
                            Edit Product
                        </Link>
                    </Button>
                </div>
            </div>
        </>
    );
};

const ProductDetailModal = ({
    product,
    lowStockThreshold = LOW_STOCK_THRESHOLD,
    isDeleting = false,
    onClose,
    onDeleteClick,
}: ProductDetailModalProps) => {
    const { data, isFetching } = useGetAdminSingleProductQuery(product?._id ?? skipToken);

    // Immediately show row data while hydrating full details (including reviews) from the admin endpoint
    const displayProduct =
        data?.product && product && data.product._id === product._id ? data.product : product;

    return (
        <Dialog open={Boolean(product)} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="bg-[#0e1322] border-slate-800 text-slate-100 sm:max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl">
                {displayProduct && (
                    <ProductDetailBody
                        key={displayProduct._id}
                        product={displayProduct}
                        lowStockThreshold={lowStockThreshold}
                        isLoadingFullDetails={isFetching && !data?.product?.reviews}
                        isDeleting={isDeleting}
                        onClose={onClose}
                        onDeleteClick={onDeleteClick}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
};

export default ProductDetailModal;
