import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Headphones, Laptop, Loader2, X } from 'lucide-react';
import { useCreateCategoryMutation } from '../productApiSlice';
import { toast } from 'sonner';
import type { ProductType } from '@/types/product.types';

interface AddCategoryModalProps {
    isOpen: boolean;
    onClose: () => void;
    defaultProductType?: ProductType;
    onSuccess?: (categoryId: string, productType: ProductType) => void;
}

const AddCategoryForm: React.FC<{
    defaultProductType: ProductType;
    onClose: () => void;
    onSuccess?: (categoryId: string, productType: ProductType) => void;
}> = ({ defaultProductType, onClose, onSuccess }) => {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [productType, setProductType] = useState<ProductType>(defaultProductType);
    const [createCategory, { isLoading }] = useCreateCategoryMutation();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmedName = name.trim();
        if (!trimmedName) return;

        try {
            const res = await createCategory({
                name: trimmedName,
                description: description.trim() || undefined,
                productType,
            }).unwrap();

            toast.success('Category added successfully');
            onSuccess?.(res.category._id, productType);
            onClose();
        } catch (err: unknown) {
            const error = err as { data?: { message?: string } };
            toast.error(error?.data?.message || 'Failed to add category');
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4">
            {/* Product Type Toggle */}
            <div className="space-y-2">
                <Label className="text-xs font-semibold text-slate-300">
                    Category Type <span className="text-rose-500">*</span>
                </Label>
                <div className="grid grid-cols-2 gap-2">
                    <button
                        type="button"
                        onClick={() => setProductType('laptop')}
                        className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${productType === 'laptop'
                                ? 'bg-blue-600/20 border-blue-500 text-blue-300 shadow-sm'
                                : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:text-white hover:border-slate-600'
                            }`}
                    >
                        <Laptop className="size-4" />
                        Laptop
                    </button>
                    <button
                        type="button"
                        onClick={() => setProductType('accessory')}
                        className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${productType === 'accessory'
                                ? 'bg-purple-600/20 border-purple-500 text-purple-300 shadow-sm'
                                : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:text-white hover:border-slate-600'
                            }`}
                    >
                        <Headphones className="size-4" />
                        Accessory
                    </button>
                </div>
            </div>

            <div className="space-y-2">
                <Label htmlFor="categoryName" className="text-xs font-semibold text-slate-300">
                    Category Name <span className="text-rose-500">*</span>
                </Label>
                <Input
                    id="categoryName"
                    placeholder={
                        productType === 'laptop'
                            ? 'e.g. Gaming, Ultrabook'
                            : 'e.g. Wireless Mouse, USB-C Hub'
                    }
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="bg-slate-800/60 border-slate-700 text-white placeholder:text-slate-500 focus-visible:ring-1 focus-visible:ring-blue-500 focus-visible:border-blue-500 rounded-xl"
                    autoFocus
                />
            </div>

            <div className="space-y-2">
                <Label htmlFor="categoryDesc" className="text-xs font-semibold text-slate-300">
                    Description <span className="text-slate-500 font-normal">(Optional)</span>
                </Label>
                <Textarea
                    id="categoryDesc"
                    rows={2}
                    placeholder="Short description for this category..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="bg-slate-800/60 border-slate-700 text-white placeholder:text-slate-500 focus-visible:ring-1 focus-visible:ring-blue-500 focus-visible:border-blue-500 rounded-xl resize-none"
                />
            </div>

            <div className="flex justify-end gap-2 pt-2">
                <Button
                    type="button"
                    variant="ghost"
                    onClick={onClose}
                    disabled={isLoading}
                    className="text-slate-300 hover:bg-slate-800 hover:text-white rounded-xl"
                >
                    Cancel
                </Button>
                <Button
                    type="submit"
                    disabled={isLoading || !name.trim()}
                    className="bg-blue-600 hover:bg-blue-500 text-white rounded-xl px-4 disabled:opacity-50 cursor-pointer"
                >
                    {isLoading ? <Loader2 className="size-4 animate-spin" /> : 'Add Category'}
                </Button>
            </div>
        </form>
    );
};

export const AddCategoryModal: React.FC<AddCategoryModalProps> = ({
    isOpen,
    onClose,
    defaultProductType = 'laptop',
    onSuccess,
}) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full space-y-5 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200 text-slate-100">
                <button
                    type="button"
                    onClick={onClose}
                    className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                >
                    <X className="size-4" />
                </button>

                <div>
                    <h3 className="text-lg font-bold text-white">Add New Category</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                        Create a new laptop or accessory category.
                    </p>
                </div>

                <AddCategoryForm
                    key={defaultProductType}
                    defaultProductType={defaultProductType}
                    onClose={onClose}
                    onSuccess={onSuccess}
                />
            </div>
        </div>
    );
};