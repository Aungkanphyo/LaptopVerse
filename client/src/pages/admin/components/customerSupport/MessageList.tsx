import React, { useEffect, useRef, useState } from 'react';
import { Ban, Check, Loader2, Pencil, Reply, Trash2, X } from 'lucide-react';
import type { IChatMessage } from '@/types/chat.types';
import { formatDateDivider, formatFullDateTime, formatMessageTime, getDateKey } from '@/features/chat/utils/chatHelpers';

interface MessageListProps {
    messages: IChatMessage[];
    customerName: string;
    isLoading: boolean;
    isCustomerTyping: boolean;
    onImageClick: (url: string) => void;
    onReply: (message: IChatMessage) => void;
    onEdit: (message: IChatMessage) => void;
    onDelete: (message: IChatMessage) => void;
}

export const MessageList: React.FC<MessageListProps> = ({
    messages,
    customerName,
    isLoading,
    isCustomerTyping,
    onImageClick,
    onReply,
    onEdit,
    onDelete,
}) => {
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [highlightedId, setHighlightedId] = useState<string | null>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages.length, isCustomerTyping]);

    const scrollToMessage = (messageId: string) => {
        const el = document.getElementById(`admin-msg-${messageId}`);
        if (!el) return;
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedId(messageId);
        setTimeout(() => {
            setHighlightedId((curr) => curr === messageId ? null : curr);
        }, 1500);
    }

    return (
        <div className="grow min-h-0 p-3 sm:p-4 overflow-y-auto space-y-2.5">
            {isLoading ? (
                <div className="h-full flex items-center justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                </div>
            ) : messages.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-500 text-xs">
                    No messages in this conversation yet.
                </div>
            ) : (
                messages.map((m, index) => {
                    const isAdmin = m.sender === 'admin';
                    const currentDateKey = getDateKey(m.createdAt);
                    const prevDateKey = index > 0 ? getDateKey(messages[index - 1].createdAt) : null;
                    const showDateDivider = currentDateKey !== prevDateKey;
                    const isConfirmingDelete = confirmDeleteId === m._id;

                    return (
                        <React.Fragment key={m._id}>
                            {/* Date Divider */}
                            {showDateDivider && (
                                <div className="flex items-center justify-center my-3">
                                    <span className="px-3 py-1 rounded-full bg-slate-900/90 border border-slate-800 text-[11px] font-medium text-slate-400">
                                        {formatDateDivider(m.createdAt)}
                                    </span>
                                </div>
                            )}

                            {/* Message Row */}
                            <div
                                id={`admin-msg-${m._id}`}
                                className={`group flex items-end gap-1.5 transition-colors rounded-xl px-1 py-0.5 ${isAdmin ? 'justify-end' : 'justify-start'
                                    } ${highlightedId === m._id ? 'bg-blue-500/15' : ''}`}
                            >
                                {/* Actions for Admin messages (left of bubble) */}
                                {isAdmin && !m.isDeleted && (
                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0 mb-1">
                                        {isConfirmingDelete ? (
                                            <div className="flex items-center gap-1 bg-slate-900 border border-rose-500/40 rounded-lg px-2 py-1 text-[10px]">
                                                <span className="text-rose-400 font-medium">Delete?</span>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        onDelete(m);
                                                        setConfirmDeleteId(null);
                                                    }}
                                                    className="p-0.5 text-rose-400 hover:text-rose-300 cursor-pointer"
                                                    title="Confirm delete"
                                                >
                                                    <Check className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setConfirmDeleteId(null)}
                                                    className="p-0.5 text-slate-400 hover:text-slate-200 cursor-pointer"
                                                    title="Cancel"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        ) : (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => onReply(m)}
                                                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition cursor-pointer"
                                                    title="Reply"
                                                >
                                                    <Reply className="w-3.5 h-3.5" />
                                                </button>
                                                {m.text && (
                                                    <button
                                                        type="button"
                                                        onClick={() => onEdit(m)}
                                                        className="p-1.5 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition cursor-pointer"
                                                        title="Edit"
                                                    >
                                                        <Pencil className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => setConfirmDeleteId(m._id)}
                                                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition cursor-pointer"
                                                    title="Delete"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </>
                                        )}
                                    </div>
                                )}

                                {/* Bubble */}
                                <div
                                    className={`max-w-[85%] sm:max-w-[75%] min-w-0 p-3 rounded-2xl text-xs leading-relaxed ${m.isDeleted
                                            ? 'bg-slate-900/70 text-slate-500 border border-slate-800/80 italic'
                                            : isAdmin
                                                ? 'bg-blue-600 text-white rounded-br-none'
                                                : 'bg-slate-800 text-slate-200 rounded-bl-none border border-slate-700/50'
                                        }`}
                                >
                                    {m.isDeleted ? (
                                        <div className="flex items-center gap-1.5">
                                            <Ban className="w-3.5 h-3.5 shrink-0" />
                                            <span>This message was deleted</span>
                                        </div>
                                    ) : (
                                        <>
                                            {/* Replied-to Quote */}
                                            {m.replyTo && (
                                                <button
                                                    type="button"
                                                    onClick={() => scrollToMessage(m.replyTo!._id)}
                                                    className={`w-full text-left mb-2 px-2.5 py-1.5 rounded-lg border-l-2 text-[11px] block transition cursor-pointer ${isAdmin
                                                            ? 'bg-blue-700/60 border-blue-200/80 hover:bg-blue-700/80'
                                                            : 'bg-slate-900/70 border-blue-400 hover:bg-slate-900'
                                                        }`}
                                                >
                                                    <p
                                                        className={`font-semibold text-[10px] ${isAdmin ? 'text-blue-100' : 'text-blue-400'
                                                            }`}
                                                    >
                                                        {m.replyTo.sender === 'admin' ? 'You' : customerName}
                                                    </p>
                                                    <p
                                                        className={`truncate ${m.replyTo.isDeleted
                                                                ? 'italic opacity-70'
                                                                : isAdmin
                                                                    ? 'text-blue-100/90'
                                                                    : 'text-slate-300'
                                                            }`}
                                                    >
                                                        {m.replyTo.isDeleted
                                                            ? 'This message was deleted'
                                                            : m.replyTo.text || (m.replyTo.imageUrl ? '📷 Image' : '')}
                                                    </p>
                                                </button>
                                            )}

                                            {m.imageUrl && (
                                                <img
                                                    src={m.imageUrl}
                                                    alt="Chat attachment"
                                                    onClick={() => onImageClick(m.imageUrl!)}
                                                    className="max-w-full max-h-60 rounded-xl object-cover cursor-pointer mb-2 border border-white/10 hover:opacity-90 transition"
                                                />
                                            )}

                                            {m.text && <p className="whitespace-pre-wrap wrap-break-word">{m.text}</p>}
                                        </>
                                    )}

                                    <div
                                        title={formatFullDateTime(m.createdAt)}
                                        className={`text-[10px] mt-1 flex items-center justify-end gap-1.5 ${m.isDeleted
                                                ? 'text-slate-500'
                                                : isAdmin
                                                    ? 'text-blue-200'
                                                    : 'text-slate-400'
                                            }`}
                                    >
                                        {m.isEdited && !m.isDeleted && <span className="italic opacity-80">edited</span>}
                                        <span>{formatMessageTime(m.createdAt)}</span>
                                    </div>
                                </div>

                                {/* Reply action for Customer messages (right of bubble) */}
                                {!isAdmin && !m.isDeleted && (
                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0 mb-1">
                                        <button
                                            type="button"
                                            onClick={() => onReply(m)}
                                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition cursor-pointer"
                                            title="Reply"
                                        >
                                            <Reply className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                )}
                            </div>
                        </React.Fragment>
                    );
                })
            )}

            {isCustomerTyping && (
                <div className="flex justify-start">
                    <div className="bg-slate-800/90 text-slate-400 text-xs px-3 py-2 rounded-xl flex items-center gap-2 border border-slate-700/50">
                        <span className="flex gap-1">
                            <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" />
                            <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:150ms]" />
                            <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:300ms]" />
                        </span>
                        Customer is typing...
                    </div>
                </div>
            )}

            <div ref={messagesEndRef} />
        </div>
    );
};