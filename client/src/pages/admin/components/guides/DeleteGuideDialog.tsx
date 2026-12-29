import { useEffect } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { IGuide } from '@/features/guides/guideApiSlice';

interface DeleteGuideDialogProps {
    guide: IGuide | null;
    isDeleting: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

const DeleteGuideDialog = ({
    guide,
    isDeleting,
    onClose,
    onConfirm,
}: DeleteGuideDialogProps) => {
    useEffect(() => {
        if (!guide) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !isDeleting) {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [guide, isDeleting, onClose]);

    if (!guide) return null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-guide-title"
            aria-describedby="delete-guide-description"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
            onClick={() => !isDeleting && onClose()}
        >
            <div
                className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0e1322] p-6 shadow-2xl space-y-5"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="flex items-start gap-4">
                    <div className="size-11 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center shrink-0">
                        <AlertTriangle className="size-5 text-rose-400" />
                    </div>
                    <div className="min-w-0">
                        <h3 id="delete-guide-title" className="text-lg font-bold text-white">
                            Delete Buying Guide
                        </h3>
                        <p
                            id="delete-guide-description"
                            className="text-sm text-slate-400 mt-1"
                        >
                            Are you sure you want to delete{' '}
                            <span className="font-semibold text-white">"{guide.title}"</span>?
                            This action cannot be undone.
                        </p>
                        <p className="text-xs text-slate-500 mt-1.5">
                            {guide.category} · {guide.isPublished ? 'Published' : 'Draft'}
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
                        className="rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer inline-flex items-center gap-2"
                    >
                        {isDeleting && <Loader2 className="size-4 animate-spin" />}
                        {isDeleting ? 'Deleting...' : 'Delete Guide'}
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default DeleteGuideDialog;
