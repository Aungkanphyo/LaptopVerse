import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';
import type { IProduct } from '@/types/product.types';

interface DeleteProductDialogProps {
    product: IProduct | null;
    isDeleting: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

const DeleteProductDialog = ({
    product,
    isDeleting,
    onClose,
    onConfirm,
}: DeleteProductDialogProps) => {
    useEffect(() => {
        if (!product) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isDeleting) {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [product, isDeleting, onClose]);

    if (!product) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
            onClick={() => !isDeleting && onClose()}
        >
            <div
                className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0e1322] p-6 shadow-2xl space-y-5"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start gap-4">
                    <div className="size-11 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center shrink-0">
                        <AlertTriangle className="size-5 text-rose-400" />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-white">Delete Product</h3>
                        <p className="text-sm text-slate-400 mt-1">
                            Are you sure you want to delete{' '}
                            <span className="font-semibold text-white">"{product.name}"</span>?
                            This action cannot be undone.
                        </p>
                    </div>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                    <Button
                        type="button"
                        variant="ghost"
                        disabled={isDeleting}
                        onClick={onClose}
                        className="rounded-xl text-slate-300 hover:bg-slate-800 hover:text-white cursor-pointer"
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        disabled={isDeleting}
                        onClick={onConfirm}
                        className="rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                    >
                        {isDeleting ? 'Deleting...' : 'Delete Product'}
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default DeleteProductDialog;