import { Link } from "react-router-dom";
import { ArrowUpRight, Headphones, Laptop } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/utils/formatCurrency";
import type { AiRecommendedProduct } from "../aiApiSlice";

interface AiRecommendationCardProps {
    product: AiRecommendedProduct;
    onSelect: () => void;
}

export const AiRecommendationCard = ({
    product,
    onSelect,
}: AiRecommendationCardProps) => {
    const isAccessory = product.productType === "accessory";

    return (
        <Link
            to={`/products/${product._id}`}
            onClick={onSelect}
            className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-900/90 border border-slate-700/70 hover:border-indigo-500/60 hover:bg-slate-800/90 transition-all group"
        >
            <div className="size-12 rounded-lg bg-[#070913] border border-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
                {product.imageUrl ? (
                    <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="size-full object-cover"
                    />
                ) : isAccessory ? (
                    <Headphones className="size-5 text-purple-400" />
                ) : (
                    <Laptop className="size-5 text-indigo-400" />
                )}
            </div>

            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 mb-0.5">
                    <Badge
                        variant="outline"
                        className={`text-[9px] px-1.5 py-0 rounded border ${isAccessory
                                ? "bg-purple-500/10 text-purple-300 border-purple-500/30"
                                : "bg-blue-500/10 text-blue-300 border-blue-500/30"
                            }`}
                    >
                        {product.categoryName || (isAccessory ? "Accessory" : "Laptop")}
                    </Badge>
                    {product.brandName && (
                        <span className="text-[10px] text-slate-500 truncate">
                            {product.brandName}
                        </span>
                    )}
                </div>

                <p className="text-xs font-bold text-white group-hover:text-blue-400 transition-colors line-clamp-1">
                    {product.name}
                </p>
                <p className="text-xs font-extrabold text-indigo-300 mt-0.5">
                    {formatPrice(product.price)}
                </p>
            </div>

            <ArrowUpRight className="size-4 text-slate-500 group-hover:text-blue-400 shrink-0 transition-colors" />
        </Link>
    );
};