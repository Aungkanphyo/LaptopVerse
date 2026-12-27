import React from 'react';
import { Archive, ArrowLeft, RotateCcw, Trash2 } from 'lucide-react';
import type { IConversation } from '@/types/chat.types';
import { getConversationDisplayName } from '@/features/chat/utils/chatHelpers';

interface ChatHeaderProps {
    conversation: IConversation;
    isOnline: boolean;
    isUpdatingStatus: boolean;
    isDeleting: boolean;
    onToggleStatus: () => void;
    onDelete: () => void;
    onBack?: () => void;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
    conversation,
    isOnline,
    isUpdatingStatus,
    isDeleting,
    onToggleStatus,
    onDelete,
    onBack,
}) => {
    return (
        <div className="p-3 sm:p-4 border-b border-slate-800 flex items-center justify-between gap-2 sm:gap-3 bg-slate-900/50 shrink-0">
            <div className="flex items-center gap-2 min-w-0 flex-1">
                {onBack && (
                    <button
                        type="button"
                        onClick={onBack}
                        aria-label="Back to conversations"
                        className="md:hidden p-1.5 -ml-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition shrink-0 cursor-pointer"
                    >
                        <ArrowLeft className="w-4 h-4" />
                    </button>
                )}

                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                        <h3 className="text-sm font-semibold text-slate-100 truncate max-w-full">
                            {getConversationDisplayName(conversation)}
                        </h3>
                        <span
                            className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border shrink-0 whitespace-nowrap ${isOnline
                                    ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                                    : 'bg-slate-800 text-slate-400 border-slate-700'
                                }`}
                        >
                            <span
                                className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-400' : 'bg-slate-500'
                                    }`}
                            />
                            {isOnline ? 'Online' : 'Offline'}
                        </span>
                        {conversation.status === 'archived' && (
                            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 shrink-0 whitespace-nowrap">
                                Archived
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 truncate">
                        {conversation.userId?.email || `Session: ${conversation.guestId}`}
                    </p>
                </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
                <button
                    type="button"
                    onClick={onToggleStatus}
                    disabled={isUpdatingStatus || isDeleting}
                    className={`text-xs px-2.5 sm:px-3 py-1.5 rounded-lg flex items-center gap-1.5 border transition disabled:opacity-50 cursor-pointer shrink-0 whitespace-nowrap ${conversation.status === 'active'
                            ? 'border-amber-500/30 text-amber-400 bg-amber-500/10 hover:bg-amber-500/20'
                            : 'border-emerald-500/30 text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20'
                        }`}
                >
                    {conversation.status === 'active' ? (
                        <>
                            <Archive className="w-3.5 h-3.5 shrink-0" />
                            <span className="hidden sm:inline">Archive Chat</span>
                            <span className="sm:hidden">Archive</span>
                        </>
                    ) : (
                        <>
                            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                            <span>Unarchive</span>
                        </>
                    )}
                </button>

                <button
                    type="button"
                    onClick={onDelete}
                    disabled={isDeleting || isUpdatingStatus}
                    aria-label="Delete conversation"
                    title="Delete conversation"
                    className="text-xs px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 border border-rose-500/30 text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 transition disabled:opacity-50 cursor-pointer shrink-0 whitespace-nowrap"
                >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden lg:inline">Delete</span>
                </button>
            </div>
        </div>
    );
};