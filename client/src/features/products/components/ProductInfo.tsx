import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { addToCart } from "@/features/cart/cartSlice";
import { addToCompare, removeFromCompare } from "@/features/compare/compareSlice";
import { useAppDispatch, useAppSelector } from "@/hooks/redux.hooks";
import type { IProduct } from "@/types/product.types";
import { formatPrice } from "@/utils/formatCurrency";
import {
    Check,
    Cpu,
    GitCompare,
    HardDrive,
    Headphones,
    Laptop,
    MemoryStick,
    Monitor,
    ShieldCheck,
    ShoppingCart,
    SlidersHorizontal,
    Star,
    Truck,
} from "lucide-react";
import { toast } from "sonner";

export const ProductInfo = ({ product }: { product: IProduct }) => {
    const [qty, setQty] = useState(1);
    const dispatch = useAppDispatch();
    const { compareItems } = useAppSelector((state) => state.compare);

    const isAccessory = product.productType === "accessory";
    const isCompared = compareItems.some((item) => item._id === product._id);

    const brandName =
        typeof product.brand === "object" && product.brand !== null
            ? product.brand.name
            : product.brand || "";

    const categoryName =
        typeof product.category === "object" && product.category !== null
            ? product.category.name
            : "";

    const maxSelectableQty = Math.min(product.stock, 20);
    const safeQty = product.stock > 0 ? Math.min(qty, maxSelectableQty) : 0;
    const validSpecs = (product.specs || []).filter(
        (spec) => spec.label?.trim() && spec.value?.trim()
    );

    const addToCartHandler = () => {
        if (product.stock <= 0 || safeQty <= 0) {
            toast.error("Out of stock!");
            return;
        }

        dispatch(addToCart({ ...product, qty: safeQty }));

        toast.success("Added to cart successfully", {
            description: `${product.name} (${safeQty} ${safeQty === 1 ? "item" : "items"})`,
            duration: 3000,
        });
    };

    const handleCompareToggle = () => {
        if (isAccessory) return;

        if (isCompared) {
            dispatch(removeFromCompare(product._id));
            return;
        }

        if (compareItems.length >= 2) {
            toast.warning("You can compare up to 2 laptops at the same time.");
            return;
        }

        dispatch(addToCompare(product));
    };

    return (
        <div className="flex flex-col gap-6 text-slate-100">
            {/* Brand, Type Badge, Title & Rating Section */}
            <div>
                <div className="flex flex-wrap items-center gap-2 mb-2.5">
                    <span
                        className={`font-bold uppercase tracking-widest text-xs ${isAccessory ? "text-purple-400" : "text-indigo-400"
                            }`}
                    >
                        {brandName || (isAccessory ? "Accessory" : "Laptop")}
                    </span>

                    {categoryName && (
                        <Badge
                            variant="outline"
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border gap-1 ${isAccessory
                                    ? "bg-purple-500/10 text-purple-300 border-purple-500/30"
                                    : "bg-indigo-500/10 text-indigo-300 border-indigo-500/30"
                                }`}
                        >
                            {isAccessory ? (
                                <Headphones className="size-3" />
                            ) : (
                                <Laptop className="size-3" />
                            )}
                            {categoryName}
                        </Badge>
                    )}
                </div>

                <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight leading-tight">
                    {product.name}
                </h1>

                <div className="flex items-center gap-4 mt-3">
                    <div className="flex items-center gap-1.5 bg-slate-900/90 text-amber-400 px-2.5 py-1 rounded-lg border border-slate-800 text-xs font-bold shadow-sm">
                        <Star className="size-3.5 fill-amber-400 text-amber-400" />
                        <span>{product.ratings ? product.ratings.toFixed(1) : "0.0"}</span>
                    </div>
                    <span className="text-slate-400 text-xs font-medium">
                        {product.numOfReviews || 0} Reviews
                    </span>
                </div>
            </div>

            {/* Price & Stock Badge Section */}
            <div className="space-y-3">
                <p className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                    {formatPrice(product.price)}
                </p>
                <div>
                    <Badge
                        variant="outline"
                        className={`text-xs font-semibold px-3 py-1 rounded-lg border uppercase tracking-wider ${product.stock > 0
                                ? isAccessory
                                    ? "bg-purple-600/20 text-purple-300 border-purple-500/40 shadow-[0_0_10px_rgba(147,51,234,0.2)]"
                                    : "bg-indigo-600/20 text-indigo-300 border-indigo-500/40 shadow-[0_0_10px_rgba(79,70,229,0.2)]"
                                : "bg-rose-500/20 text-rose-400 border-rose-500/40"
                            }`}
                    >
                        {product.stock > 0
                            ? `IN STOCK (${product.stock} UNITS LEFT)`
                            : "OUT OF STOCK"}
                    </Badge>
                </div>
            </div>

            {/* Product Description */}
            <p className="text-slate-400 text-sm leading-relaxed max-w-xl whitespace-pre-line">
                {product.description ||
                    `No description available for this ${isAccessory ? "accessory" : "laptop"}.`}
            </p>

            {/* Quantity Selector */}
            <div className="flex items-center gap-4">
                <span className="font-semibold text-xs text-slate-300">Quantity:</span>
                <select
                    value={safeQty}
                    onChange={(e) => setQty(Number(e.target.value))}
                    disabled={product.stock <= 0}
                    className="bg-[#070913] border border-slate-800 text-white text-sm rounded-xl px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none cursor-pointer transition-all disabled:opacity-50"
                >
                    {maxSelectableQty > 0 ? (
                        Array.from({ length: maxSelectableQty }, (_, i) => i + 1).map((num) => (
                            <option key={num} value={num} className="bg-[#0e1322] text-white">
                                {num}
                            </option>
                        ))
                    ) : (
                        <option value={0} className="bg-[#0e1322] text-white">
                            0
                        </option>
                    )}
                </select>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Button
                    onClick={addToCartHandler}
                    size="lg"
                    disabled={product.stock <= 0}
                    className="flex-1 gap-2 h-12 text-sm font-bold rounded-xl bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_20px_rgba(37,99,235,0.3)] border-none transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <ShoppingCart className="size-4" /> Add to Cart
                </Button>

                {!isAccessory && (
                    <Button
                        type="button"
                        variant="outline"
                        size="lg"
                        onClick={handleCompareToggle}
                        className={`h-12 px-5 gap-2 text-sm font-bold rounded-xl transition-all cursor-pointer ${isCompared
                                ? "bg-indigo-600/20 text-indigo-300 border-indigo-500/50 hover:bg-indigo-600/30"
                                : "bg-[#0e1322] text-slate-200 border-slate-700 hover:bg-slate-800 hover:text-white"
                            }`}
                    >
                        {isCompared ? (
                            <>
                                <Check className="size-4 text-indigo-400" />
                                Compared
                            </>
                        ) : (
                            <>
                                <GitCompare className="size-4 text-slate-400" />
                                Compare
                            </>
                        )}
                    </Button>
                )}
            </div>

            {/* Warranty & Shipping Info */}
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-800/80 text-xs text-slate-400">
                <div className="flex items-center gap-2">
                    <ShieldCheck className="size-4 text-emerald-400 shrink-0" />
                    <span>{isAccessory ? "Official Brand Warranty" : "1 Year Warranty"}</span>
                </div>
                <div className="flex items-center gap-2">
                    <Truck className="size-4 text-indigo-400 shrink-0" />
                    <span>Free Shipping</span>
                </div>
            </div>

            {/* Laptop Hardware Specs Panel */}
            {!isAccessory && (
                <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-[#0e1322] border border-slate-800/80 text-xs mt-2">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-[#070913] border border-slate-800 text-indigo-400 shrink-0">
                            <Cpu className="size-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[10px] text-slate-500 uppercase font-semibold">
                                Processor
                            </p>
                            <p className="font-bold text-white truncate">
                                {product.processor || "N/A"}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-[#070913] border border-slate-800 text-indigo-400 shrink-0">
                            <MemoryStick className="size-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[10px] text-slate-500 uppercase font-semibold">
                                Memory
                            </p>
                            <p className="font-bold text-white truncate">
                                {product.ram || "N/A"}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-[#070913] border border-slate-800 text-indigo-400 shrink-0">
                            <HardDrive className="size-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[10px] text-slate-500 uppercase font-semibold">
                                Storage
                            </p>
                            <p className="font-bold text-white truncate">
                                {product.storage || "N/A"}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-[#070913] border border-slate-800 text-indigo-400 shrink-0">
                            <Monitor className="size-4" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-[10px] text-slate-500 uppercase font-semibold">
                                Display
                            </p>
                            <p className="font-bold text-white truncate">
                                {product.screenSize ? `${product.screenSize}" Display` : "N/A"}
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Dynamic Key-Value Specifications (Accessories & optional extra Laptop specs) */}
            {validSpecs.length > 0 && (
                <div className="rounded-2xl bg-[#0e1322] border border-slate-800/80 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-300">
                        <SlidersHorizontal
                            className={`size-3.5 ${isAccessory ? "text-purple-400" : "text-indigo-400"
                                }`}
                        />
                        <span>
                            {isAccessory ? "Specifications" : "Additional Specifications"}
                        </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {validSpecs.map((spec, idx) => (
                            <div
                                key={`${spec.label}-${idx}`}
                                className="p-3 rounded-xl bg-[#070913] border border-slate-800/80"
                            >
                                <p className="text-[10px] text-slate-500 uppercase font-semibold">
                                    {spec.label}
                                </p>
                                <p className="text-xs font-bold text-white mt-0.5 wrap-break-word">
                                    {spec.value}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};