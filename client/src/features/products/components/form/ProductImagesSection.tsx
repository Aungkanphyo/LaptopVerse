import React from 'react';
import { Card } from '@/components/ui/card';
import { Upload, X } from 'lucide-react';
import { toast } from 'sonner';

interface ExistingImage {
    public_id: string;
    url: string;
}

interface ProductImagesSectionProps {
    existingImages: ExistingImage[];
    imagePreviews: string[];
    maxImages?: number;
    onAddImages: (files: File[]) => void;
    onRemoveExisting: (publicId: string) => void;
    onRemoveNew: (index: number) => void;
}

export const ProductImagesSection: React.FC<ProductImagesSectionProps> = ({
    existingImages,
    imagePreviews,
    maxImages = 5,
    onAddImages,
    onRemoveExisting,
    onRemoveNew,
}) => {
    const totalCount = existingImages.length + imagePreviews.length;

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        e.target.value = '';

        if (files.length === 0) return;

        if (files.length + totalCount > maxImages) {
            toast.error(`You can only upload up to ${maxImages} images in total.`);
            return;
        }

        onAddImages(files);
    };

    return (
        <Card className="bg-slate-900/80 border border-slate-800 shadow-sm p-6 space-y-6">
            <div>
                <h3 className="text-lg font-bold text-white tracking-tight">Images</h3>
                <p className="text-sm text-slate-400">Up to {maxImages} product photos.</p>
            </div>

            <div className="grid grid-cols-3 gap-3">
                {existingImages.map((img) => (
                    <div
                        key={img.public_id}
                        className="relative aspect-square rounded-xl border border-slate-700 bg-slate-800/40 overflow-hidden group"
                    >
                        <img src={img.url} alt="Product" className="size-full object-cover" />
                        <button
                            type="button"
                            onClick={() => onRemoveExisting(img.public_id)}
                            className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            aria-label="Remove existing image"
                        >
                            <X className="size-5 text-rose-400 hover:text-rose-300" />
                        </button>
                    </div>
                ))}

                {imagePreviews.map((preview, index) => (
                    <div
                        key={preview}
                        className="relative aspect-square rounded-xl border border-slate-700 bg-slate-800/40 overflow-hidden group"
                    >
                        <img src={preview} alt="New upload preview" className="size-full object-cover" />
                        <button
                            type="button"
                            onClick={() => onRemoveNew(index)}
                            className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            aria-label="Remove new image"
                        >
                            <X className="size-5 text-rose-400 hover:text-rose-300" />
                        </button>
                    </div>
                ))}

                {totalCount < maxImages && (
                    <label className="relative aspect-square rounded-xl border-2 border-dashed border-slate-700 hover:border-blue-500/50 hover:bg-slate-800/80 transition-all cursor-pointer flex flex-col items-center justify-center gap-1 text-slate-400 hover:text-blue-400">
                        <Upload className="size-6" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Add</span>
                        <input
                            type="file"
                            multiple
                            accept="image/*"
                            className="hidden"
                            onChange={handleFileChange}
                        />
                    </label>
                )}
            </div>

            <p className="text-[10px] text-slate-500 text-center">
                JPG, PNG or WEBP. Max {maxImages} images.
            </p>
        </Card>
    );
};