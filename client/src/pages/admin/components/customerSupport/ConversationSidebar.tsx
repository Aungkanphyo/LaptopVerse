import React, { useMemo } from 'react';
import {
    Archive,
    ArrowLeft,
    ChevronRight,
    Headset,
    Loader2,
    Search,
    Trash2,
    User,
    UserX,
} from 'lucide-react';
import type { IConversation } from '@/types/chat.types';
import { formatSidebarTimestamp, getConversationActorId, getConversationDisplayName } from '@/features/chat/utils/chatHelpers';

interface ConversationSidebarProps {
    viewMode: 'active' | 'archived';
    onChangeViewMode: (mode: 'active' | 'archived') => void;
    searchQuery: string;
    onSearchChange: (value: string) => void;
    activeConversations: IConversation[];
    archivedConversations: IConversation[];
    selectedConvId: string | null;
    hasSelectedConversation: boolean;
    onlineActorIds: Set<string>;
    isLoading: boolean;
    deletingConvId?: string | null;
    onSelectConversation: (conv: IConversation) => void;
    onDeleteConversation: (conv: IConversation) => void;
}

export const ConversationSidebar: React.FC<ConversationSidebarProps> = ({
    viewMode,
    onChangeViewMode,
    searchQuery,
    onSearchChange,
    activeConversations,
    archivedConversations,
    selectedConvId,
    hasSelectedConversation,
    onlineActorIds,
    isLoading,
    deletingConvId,
    onSelectConversation,
    onDeleteConversation,
}) => {
    const archivedPreviewText = useMemo(() => {
        const names = archivedConversations.slice(0, 3).map(getConversationDisplayName);
        const suffix = archivedConversations.length > 3 ? ` +${archivedConversations.length - 3}` : '';
        return `${names.join(', ')}${suffix}`;
    }, [archivedConversations]);

    const archivedUnreadCount = useMemo(
        () => archivedConversations.reduce((sum, conversation) => sum + (conversation.unreadCountAdmin || 0), 0),
        [archivedConversations]
    );

    const displayedConversations = useMemo(() => {
        const source = viewMode === 'archived' ? archivedConversations : activeConversations;
        const q = searchQuery.trim().toLowerCase();
        if (!q) return source;
        return source.filter((conversation) => {
            const name = conversation.userId?.fullName?.toLowerCase() ?? '';
            const email = conversation.userId?.email?.toLowerCase() ?? '';
            const guest = conversation.guestId?.toLowerCase() ?? '';
            const lastMsg = conversation.lastMessage?.toLowerCase() ?? '';
            return name.includes(q) || email.includes(q) || guest.includes(q) || lastMsg.includes(q);
        });
    }, [viewMode, activeConversations, archivedConversations, searchQuery]);

    return (
        <div
            className={`${hasSelectedConversation ? 'hidden md:flex' : 'flex'
                } w-full md:w-1/3 md:min-w-64 md:max-w-80 md:shrink-0 min-h-0 border-r-0 md:border-r border-slate-800 flex-col`}
        >
            {/* Header & Search */}
            <div className="p-3.5 sm:p-4 border-b border-slate-800 bg-slate-900/50 space-y-3">
                {viewMode === 'archived' ? (
                    <div className="flex items-center justify-between">
                        <button
                            type="button"
                            onClick={() => {
                                onChangeViewMode('active');
                                onSearchChange('');
                            }}
                            className="flex items-center gap-2 font-semibold text-slate-100 hover:text-blue-400 transition cursor-pointer"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            <span>Archived Chats</span>
                        </button>
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                            {archivedConversations.length}
                        </span>
                    </div>
                ) : (
                    <h2 className="font-semibold text-sm lg:text-base text-slate-100 flex items-center gap-2 min-w-0">
                        <Headset className="w-5 h-5 text-blue-500 shrink-0" />
                        <span className="truncate">Customer Support Chats</span>
                    </h2>
                )}

                <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        placeholder={
                            viewMode === 'archived'
                                ? 'Search archived chats...'
                                : 'Search customer or message...'
                        }
                        value={searchQuery}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="w-full bg-slate-800/70 text-slate-200 text-xs pl-8 pr-3 py-2 rounded-xl border border-slate-700/60 focus:outline-none focus:border-blue-500"
                    />
                </div>
            </div>

            {/* Telegram-style Archived Chats Row */}
            {viewMode === 'active' && archivedConversations.length > 0 && (
                <button
                    type="button"
                    onClick={() => {
                        onChangeViewMode('archived');
                        onSearchChange('');
                    }}
                    className="w-full px-4 py-3 border-b border-slate-800 bg-slate-900/30 hover:bg-slate-800/50 transition flex items-center gap-3 text-left cursor-pointer group"
                >
                    <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700/80 flex items-center justify-center shrink-0 text-amber-400 group-hover:border-amber-500/40 transition">
                        <Archive className="w-4 h-4" />
                    </div>

                    <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-200">Archived Chats</span>
                            <div className="flex items-center gap-1.5 shrink-0">
                                {archivedUnreadCount > 0 && (
                                    <span className="min-w-4.5 h-4.5 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                                        {archivedUnreadCount > 99 ? '99+' : archivedUnreadCount}
                                    </span>
                                )}
                                <span className="min-w-5 h-5 px-1.5 rounded-full bg-slate-800 text-slate-300 text-[10px] font-semibold flex items-center justify-center border border-slate-700">
                                    {archivedConversations.length}
                                </span>
                                <ChevronRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-slate-300 transition" />
                            </div>
                        </div>
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">{archivedPreviewText}</p>
                    </div>
                </button>
            )}

            {/* Conversations List */}
            <div className="grow overflow-y-auto divide-y divide-slate-800/50">
                {isLoading ? (
                    <div className="p-6 flex justify-center">
                        <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
                    </div>
                ) : displayedConversations.length === 0 ? (
                    <p className="p-4 text-xs text-slate-500 text-center">
                        {viewMode === 'archived' ? 'No archived chats found.' : 'No active support chats.'}
                    </p>
                ) : (
                    displayedConversations.map((c) => {
                        const isGuest = !c.userId && Boolean(c.guestId);
                        const displayName = getConversationDisplayName(c);
                        const actorId = getConversationActorId(c);
                        const isOnline = Boolean(actorId && onlineActorIds.has(actorId));
                        const isSelected = selectedConvId === c._id;

                        return (
                            <div
                                key={c._id}
                                onClick={() => onSelectConversation(c)}
                                className={`group p-4 cursor-pointer hover:bg-slate-800/40 transition ${isSelected ? 'bg-slate-800/80 border-l-4 border-blue-500' : ''
                                    }`}
                            >
                                <div className="flex justify-between items-start gap-2 mb-1">
                                    <span className="font-medium text-xs text-slate-200 flex items-center gap-2 min-w-0 flex-1">
                                        <span className="relative inline-flex shrink-0">
                                            {isGuest ? (
                                                <UserX className="w-4 h-4 text-amber-400" />
                                            ) : (
                                                <User className="w-4 h-4 text-blue-400" />
                                            )}
                                            <span
                                                className={`absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full border border-slate-900 ${isOnline ? 'bg-emerald-500' : 'bg-slate-500'
                                                    }`}
                                            />
                                        </span>
                                        <span className="truncate">{displayName}</span>
                                    </span>

                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <span className="text-[10px] text-slate-500">
                                            {formatSidebarTimestamp(c.lastMessageAt || c.updatedAt)}
                                        </span>
                                        <button
                                            type="button"
                                            disabled={deletingConvId === c._id}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onDeleteConversation(c);
                                            }}
                                            aria-label={`Delete conversation with ${displayName}`}
                                            title="Delete conversation"
                                            className="p-1 -mr-1 rounded-md text-slate-500 opacity-70 group-hover:opacity-100 hover:text-rose-400 hover:bg-rose-500/10 transition disabled:opacity-40 cursor-pointer"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between gap-2 mt-1.5">
                                    <p
                                        className={`text-xs truncate ${c.unreadCountAdmin > 0 ? 'text-slate-100 font-medium' : 'text-slate-400'
                                            }`}
                                    >
                                        {c.lastMessage || 'No messages yet'}
                                    </p>

                                    {c.unreadCountAdmin > 0 && (
                                        <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                                            {c.unreadCountAdmin > 99 ? '99+' : c.unreadCountAdmin}
                                        </span>
                                    )}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
};