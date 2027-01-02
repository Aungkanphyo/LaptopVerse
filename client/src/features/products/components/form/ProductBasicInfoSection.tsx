import React from 'react';
import { Controller, type Control, type FieldErrors, type UseFormRegister } from 'react-hook-form';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Plus } from 'lucide-react';
import type { IBrandItem, ICategoryItem } from '@/types/product.types';
import type { ProductFormValues } from './productForm.helpers';

interface ProductBasicInfoSectionProps {
    control: Control<ProductFormValues>;
    register: UseFormRegister<ProductFormValues>;
    errors: FieldErrors<ProductFormValues>;
    isLaptop: boolean;
    brands: IBrandItem[];
    categories: ICategoryItem[];
    isLoadingBrands?: boolean;
    isLoadingCategories?: boolean;
    onOpenBrandModal: () => void;
    onOpenCategoryModal: () => void;
}

export const ProductBasicInfoSection: React.FC<ProductBasicInfoSectionProps> = ({
    control,
    register,
    errors,
    isLaptop,
    brands,
    categories,
    isLoadingBrands = false,
    isLoadingCategories = false,
    onOpenBrandModal,
    onOpenCategoryModal,
}) => {
    const brandPlaceholder = isLoadingBrands
        ? 'Loading brands...'
        : brands.length > 0
          ? 'Select Brand'
          : 'No brands yet';

    const categoryPlaceholder = isLoadingCategories
        ? `Loading ${isLaptop ? 'laptop' : 'accessory'} categories...`
        : categories.length > 0
          ? `Select ${isLaptop ? 'Laptop' : 'Accessory'} Category`
          : `No ${isLaptop ? 'laptop' : 'accessory'} categories yet`;

    return (
        <Card className="lg:col-span-2 bg-slate-900/80 border border-slate-800 shadow-sm p-6 space-y-6">
            <div>
                <h3 className="text-lg font-bold text-white tracking-tight">
                    Basic Information
                </h3>
                <p className="text-sm text-slate-400">
                    General details about the {isLaptop ? 'laptop' : 'accessory'}.
                </p>
            </div>

            <div className="space-y-2">
                <Label htmlFor="name" className="text-sm font-semibold text-slate-300">
                    Product Name
                </Label>
                <Input
                    id="name"
                    {...register('name', { required: 'Name is required' })}
                    placeholder={
                        isLaptop
                            ? 'e.g. MacBook Pro 14-inch M3 Pro'
                            : 'e.g. Logitech MX Master 3S Wireless Mouse'
                    }
                    className="rounded-xl border-slate-700 bg-slate-800/60 text-white placeholder:text-slate-500 focus-visible:ring-1 focus-visible:ring-blue-500 focus-visible:border-blue-500"
                />
                {errors.name && (
                    <p className="text-xs text-rose-400">{errors.name.message}</p>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Brand Select */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <Label htmlFor="brand" className="text-sm font-semibold text-slate-300">
                            Brand
                        </Label>
                        <button
                            type="button"
                            onClick={onOpenBrandModal}
                            className="text-xs text-blue-400 font-semibold hover:text-blue-300 hover:underline flex items-center gap-0.5 transition-colors cursor-pointer"
                        >
                            <Plus className="size-3" /> Add New Brand
                        </button>
                    </div>
                    <Controller
                        name="brand"
                        control={control}
                        rules={{ required: 'Brand is required' }}
                        render={({ field }) => (
                            <select
                                id="brand"
                                name={field.name}
                                ref={field.ref}
                                value={field.value ?? ''}
                                onChange={field.onChange}
                                onBlur={field.onBlur}
                                className="w-full h-10 px-3 rounded-xl border border-slate-700 bg-slate-800/80 text-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all"
                            >
                                <option value="" className="bg-slate-900 text-slate-400">
                                    {brandPlaceholder}
                                </option>
                                {brands.map((b) => (
                                    <option
                                        key={b._id}
                                        value={b._id}
                                        className="bg-slate-900 text-white"
                                    >
                                        {b.name}
                                    </option>
                                ))}
                            </select>
                        )}
                    />
                    {errors.brand && (
                        <p className="text-xs text-rose-400">{errors.brand.message}</p>
                    )}
                </div>

                {/* Category Select (Filtered by active productType) */}
                <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <Label htmlFor="category" className="text-sm font-semibold text-slate-300">
                            {isLaptop ? 'Laptop Category' : 'Accessory Category'}
                        </Label>
                        <button
                            type="button"
                            onClick={onOpenCategoryModal}
                            className="text-xs text-blue-400 font-semibold hover:text-blue-300 hover:underline flex items-center gap-0.5 transition-colors cursor-pointer"
                        >
                            <Plus className="size-3" /> Add New Category
                        </button>
                    </div>
                    <Controller
                        name="category"
                        control={control}
                        rules={{ required: 'Category is required' }}
                        render={({ field }) => (
                            <select
                                id="category"
                                name={field.name}
                                ref={field.ref}
                                value={field.value ?? ''}
                                onChange={field.onChange}
                                onBlur={field.onBlur}
                                className="w-full h-10 px-3 rounded-xl border border-slate-700 bg-slate-800/80 text-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all"
                            >
                                <option value="" className="bg-slate-900 text-slate-400">
                                    {categoryPlaceholder}
                                </option>
                                {categories.map((c) => (
                                    <option
                                        key={c._id}
                                        value={c._id}
                                        className="bg-slate-900 text-white"
                                    >
                                        {c.name}
                                    </option>
                                ))}
                            </select>
                        )}
                    />
                    {errors.category && (
                        <p className="text-xs text-rose-400">{errors.category.message}</p>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <Label htmlFor="price" className="text-sm font-semibold text-slate-300">
                        Price
                    </Label>
                    <Input
                        id="price"
                        type="number"
                        step="0.01"
                        {...register('price', {
                            required: 'Price is required',
                            min: { value: 0, message: 'Price cannot be negative' },
                        })}
                        className="rounded-xl border-slate-700 bg-slate-800/60 text-white placeholder:text-slate-500 focus-visible:ring-1 focus-visible:ring-blue-500 focus-visible:border-blue-500"
                    />
                    {errors.price && (
                        <p className="text-xs text-rose-400">{errors.price.message}</p>
                    )}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="stock" className="text-sm font-semibold text-slate-300">
                        Stock Quantity
                    </Label>
                    <Input
                        id="stock"
                        type="number"
                        step="1"
                        inputMode="numeric"
                        {...register('stock', {
                            required: 'Stock is required',
                            min: { value: 0, message: 'Stock cannot be negative' },
                            validate: (value) => {
                                const raw = String(value).trim();
                                if (raw.includes('.') || !Number.isInteger(Number(raw))) {
                                    return 'Stock must be a whole number';
                                }
                                return true;
                            },
                        })}
                        className="rounded-xl border-slate-700 bg-slate-800/60 text-white placeholder:text-slate-500 focus-visible:ring-1 focus-visible:ring-blue-500 focus-visible:border-blue-500"
                    />
                    {errors.stock && (
                        <p className="text-xs text-rose-400">{errors.stock.message}</p>
                    )}
                </div>
            </div>

            <div className="space-y-2">
                <Label htmlFor="description" className="text-sm font-semibold text-slate-300">
                    Description
                </Label>
                <Textarea
                    id="description"
                    rows={6}
                    {...register('description', { required: 'Description is required' })}
                    placeholder="Detailed product description..."
                    className="rounded-2xl border-slate-700 bg-slate-800/60 text-white placeholder:text-slate-500 focus-visible:ring-1 focus-visible:ring-blue-500 focus-visible:border-blue-500 resize-none"
                />
                {errors.description && (
                    <p className="text-xs text-rose-400">{errors.description.message}</p>
                )}
            </div>
        </Card>
    );
};