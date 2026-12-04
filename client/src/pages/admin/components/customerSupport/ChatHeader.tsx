import React from 'react';
import { Archive, RotateCcw } from 'lucide-react';
import type { IConversation } from '@/types/chat.types';
import { getConversationDisplayName } from '@/features/chat/utils/chatHelpers';

interface ChatHeaderProps {
    conversation: IConversation;
    isOnline: boolean;
    isUpdatingStatus: boolean;
    onToggleStatus: () => void;
}

export const ChatHeader: React.FC<ChatHeaderProps> = ({
    conversation,
    isOnline,
    isUpdatingStatus,
    onToggleStatus,
}) => {
    return (
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
            <div>
                <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                    {getConversationDisplayName(conversation)}
                    <span
                        className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border ${isOnline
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
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30">
                            Archived
                        </span>
                    )}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                    {conversation.userId?.email || `Session: ${conversation.guestId}`}
                </p>
            </div>

            <button
                type="button"
                onClick={onToggleStatus}
                disabled={isUpdatingStatus}
                className={`text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 border transition disabled:opacity-50 cursor-pointer ${conversation.status === 'active'
                        ? 'border-amber-500/30 text-amber-400 bg-amber-500/10 hover:bg-amber-500/20'
                        : 'border-emerald-500/30 text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20'
                    }`}
            >
                {conversation.status === 'active' ? (
                    <>
                        <Archive className="w-3.5 h-3.5" /> Archive Chat
                    </>
                ) : (
                    <>
                        <RotateCcw className="w-3.5 h-3.5" /> Unarchive
                    </>
                )}
            </button>
        </div>
    );
};