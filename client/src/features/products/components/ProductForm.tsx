import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import type { IProduct, ProductType } from '@/types/product.types';
import { useGetBrandsQuery, useGetCategoriesQuery } from '../productApiSlice';
import { AddBrandModal } from './AddBrandModal';
import { AddCategoryModal } from './AddCategoryModal';
import {
    buildProductFormData,
    getDefaultProductFormValues,
    type ProductFormValues,
} from './form/productForm.helpers';
import { ProductTypeSelector } from './form/ProductTypeSelector';
import { ProductBasicInfoSection } from './form/ProductBasicInfoSection';
import { ProductSpecsSection } from './form/ProductSpecsSection';
import { ProductImagesSection } from './form/ProductImagesSection';

interface ProductFormProps {
    initialData?: IProduct;
    onSubmit: (formData: FormData) => Promise<void>;
    isLoading: boolean;
}

const ProductForm: React.FC<ProductFormProps> = ({ initialData, onSubmit, isLoading }) => {
    const { data: brandsData } = useGetBrandsQuery();
    const { data: categoriesData } = useGetCategoriesQuery();

    const [showBrandModal, setShowBrandModal] = useState(false);
    const [showCategoryModal, setShowCategoryModal] = useState(false);

    const {
        register,
        control,
        handleSubmit,
        setValue,
        getValues,
        watch,
        clearErrors,
        formState: { errors },
    } = useForm<ProductFormValues>({
        defaultValues: getDefaultProductFormValues(initialData),
    });

    const productType = watch('productType');
    const selectedCategoryId = watch('category');
    const isLaptop = productType === 'laptop';

    const filteredCategories = useMemo(() => {
        const list = categoriesData?.categories || [];
        return list.filter((c) => (c.productType || 'laptop') === productType);
    }, [categoriesData?.categories, productType]);

    // Image state with unmount-only blob URL cleanup
    const [images, setImages] = useState<File[]>([]);
    const [imagePreviews, setImagePreviews] = useState<string[]>([]);
    const [existingImages, setExistingImages] = useState<{ public_id: string; url: string }[]>(
        initialData?.images || []
    );
    const [imagesToDelete, setImagesToDelete] = useState<string[]>([]);

    const previewsRef = useRef<string[]>([]);
    useEffect(() => {
        previewsRef.current = imagePreviews;
    }, [imagePreviews]);

    useEffect(() => {
        return () => {
            previewsRef.current.forEach((url) => URL.revokeObjectURL(url));
        };
    }, []);

    const handleProductTypeSwitch = (nextType: ProductType) => {
        if (nextType === productType) return;

        setValue('productType', nextType);

        const allCategories = categoriesData?.categories || [];
        const currentCategory = allCategories.find((c) => c._id === selectedCategoryId);
        if (currentCategory && (currentCategory.productType || 'laptop') !== nextType) {
            setValue('category', '');
        }

        if (nextType === 'accessory') {
            clearErrors(['processor', 'ram', 'storage', 'screenSize']);
            if ((getValues('specs') || []).length === 0) {
                setValue('specs', [{ label: '', value: '' }]);
            }
        }
    };

    const handleAddImages = (files: File[]) => {
        const newPreviews = files.map((file) => URL.createObjectURL(file));
        setImages((prev) => [...prev, ...files]);
        setImagePreviews((prev) => [...prev, ...newPreviews]);
    };

    const handleRemoveNewImage = (index: number) => {
        URL.revokeObjectURL(imagePreviews[index]);
        setImages((prev) => prev.filter((_, i) => i !== index));
        setImagePreviews((prev) => prev.filter((_, i) => i !== index));
    };

    const handleRemoveExistingImage = (publicId: string) => {
        setExistingImages((prev) => prev.filter((img) => img.public_id !== publicId));
        setImagesToDelete((prev) => [...prev, publicId]);
    };

    const onFormSubmit = async (data: ProductFormValues) => {
        const formData = buildProductFormData(data, images, imagesToDelete);
        await onSubmit(formData);
    };

    return (
        <>
            <form onSubmit={handleSubmit(onFormSubmit)} noValidate className="space-y-8">
                <ProductTypeSelector
                    productType={productType}
                    onChange={handleProductTypeSwitch}
                />

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <ProductBasicInfoSection
                        register={register}
                        errors={errors}
                        isLaptop={isLaptop}
                        brands={brandsData?.brands || []}
                        categories={filteredCategories}
                        onOpenBrandModal={() => setShowBrandModal(true)}
                        onOpenCategoryModal={() => setShowCategoryModal(true)}
                    />

                    <div className="space-y-8">
                        <ProductSpecsSection
                            control={control}
                            register={register}
                            errors={errors}
                            isLaptop={isLaptop}
                        />

                        <ProductImagesSection
                            existingImages={existingImages}
                            imagePreviews={imagePreviews}
                            onAddImages={handleAddImages}
                            onRemoveExisting={handleRemoveExistingImage}
                            onRemoveNew={handleRemoveNewImage}
                        />
                    </div>
                </div>

                {/* Bottom Action Buttons */}
                <div className="flex justify-end gap-4 pt-4 border-t border-slate-800">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => window.history.back()}
                        disabled={isLoading}
                        className="rounded-full px-8 text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="submit"
                        disabled={isLoading}
                        className="rounded-full px-10 min-w-40 bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/20 disabled:opacity-50 cursor-pointer"
                    >
                        {isLoading ? (
                            <>
                                <Loader2 className="size-4 mr-2 animate-spin" />
                                Processing...
                            </>
                        ) : (
                            <>{initialData ? 'Save Changes' : `List ${isLaptop ? 'Laptop' : 'Accessory'}`}</>
                        )}
                    </Button>
                </div>
            </form>

            <AddBrandModal
                isOpen={showBrandModal}
                onClose={() => setShowBrandModal(false)}
                onSuccess={(newBrandId) => setValue('brand', newBrandId)}
            />

            <AddCategoryModal
                isOpen={showCategoryModal}
                onClose={() => setShowCategoryModal(false)}
                defaultProductType={productType}
                onSuccess={(newCategoryId, createdType) => {
                    if (createdType === productType) {
                        setValue('category', newCategoryId);
                    }
                }}
            />
        </>
    );
};

export default ProductForm;