import React, { useEffect } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { IConversation } from '@/types/chat.types';
import { getConversationDisplayName } from '@/features/chat/utils/chatHelpers';

interface DeleteConversationDialogProps {
    conversation: IConversation | null;
    isDeleting: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

export const DeleteConversationDialog: React.FC<DeleteConversationDialogProps> = ({
    conversation,
    isDeleting,
    onClose,
    onConfirm,
}) => {
    useEffect(() => {
        if (!conversation) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !isDeleting) {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [conversation, isDeleting, onClose]);

    if (!conversation) return null;

    const displayName = getConversationDisplayName(conversation);
    const subLabel = conversation.userId?.email || (conversation.guestId ? `Session: ${conversation.guestId}` : null);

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
                    <div className="min-w-0">
                        <h3 className="text-lg font-bold text-white">Delete Conversation</h3>
                        <p className="text-sm text-slate-400 mt-1">
                            Are you sure you want to delete the conversation with{' '}
                            <span className="font-semibold text-white">"{displayName}"</span>?
                            All messages in this chat will be permanently deleted and cannot be undone.
                        </p>
                        {subLabel && (
                            <p className="text-xs text-slate-500 mt-1.5 truncate">{subLabel}</p>
                        )}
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
                        {isDeleting && <Loader2 className="w-4 h-4 animate-spin" />}
                        {isDeleting ? 'Deleting...' : 'Delete Conversation'}
                    </Button>
                </div>
            </div>
        </div>
    );
};
