import { useNavigate, useParams } from "react-router-dom";
import { useGetSingleProductQuery } from "../productApiSlice";
import { ChevronLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductInfo } from "../components/ProductInfo";
import ImageGallery from "../components/ImageGallery";
import ProductReviews from "../components/ProductReviews";
import { RelatedAccessoriesSection } from "../components/RelatedAccessoriesSection";
import { skipToken } from "@reduxjs/toolkit/query";

const ProductDetails = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { data, isLoading, isError } = useGetSingleProductQuery(id ?? skipToken);

    if (isLoading) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-slate-400">
                <Loader2 className="size-8 animate-spin text-blue-500" />
                <p className="text-sm">Loading product details...</p>
            </div>
        );
    }

    if (isError || !data?.product || data.product.stock <= 0) {
        return (
            <div className="container py-20 text-center text-white space-y-3">
                <h2 className="text-2xl font-bold">Product not found.</h2>
                <Button onClick={() => navigate("/")} variant="link" className="text-indigo-400">
                    Return Home
                </Button>
            </div>
        );
    }

    const { product } = data;

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 text-slate-100">
            <Button
                variant="ghost"
                className="mb-6 gap-2 text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors cursor-pointer"
                onClick={() => navigate(-1)}
            >
                <ChevronLeft className="size-4" /> Back to explore
            </Button>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
                <div className="lg:sticky lg:top-24">
                    <ImageGallery key={product._id} images={product.images} />
                </div>

                <div className="space-y-8">
                    <ProductInfo key={product._id} product={product} />
                </div>
            </div>

            <RelatedAccessoriesSection
                currentProductId={product._id}
                currentProductType={product.productType}
            />

            <ProductReviews product={product} />
        </div>
    );
};

export default ProductDetails;