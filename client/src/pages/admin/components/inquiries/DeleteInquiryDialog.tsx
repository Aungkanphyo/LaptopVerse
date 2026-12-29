import { useEffect } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { IInquiry } from '@/types/inquiry.types';

interface DeleteInquiryDialogProps {
    inquiry: IInquiry | null;
    isDeleting: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

const DeleteInquiryDialog = ({
    inquiry,
    isDeleting,
    onClose,
    onConfirm,
}: DeleteInquiryDialogProps) => {
    useEffect(() => {
        if (!inquiry) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && !isDeleting) {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [inquiry, isDeleting, onClose]);

    if (!inquiry) return null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-inquiry-title"
            aria-describedby="delete-inquiry-description"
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
                        <h3 id="delete-inquiry-title" className="text-lg font-bold text-white">
                            Delete Inquiry
                        </h3>
                        <p
                            id="delete-inquiry-description"
                            className="text-sm text-slate-400 mt-1"
                        >
                            Are you sure you want to delete the inquiry from{' '}
                            <span className="font-semibold text-white">"{inquiry.name}"</span>?
                            This action cannot be undone.
                        </p>
                        <p className="text-xs text-slate-500 mt-1.5 truncate">{inquiry.email}</p>
                    </div>
                </div>

                <div className="rounded-xl border border-slate-800/80 bg-[#070913]/80 px-3.5 py-2.5">
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                        "{inquiry.message}"
                    </p>
                </div>

                <div className="flex justify-end gap-3 pt-1">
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
                        {isDeleting ? 'Deleting...' : 'Delete Inquiry'}
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default DeleteInquiryDialog;
