import React, { useState } from 'react';
import { Ban, Check, Pencil, Reply, Trash2, X } from 'lucide-react';
import type { IChatMessage } from '@/types/chat.types';
import { formatFullDateTime, formatMessageTime } from '../../utils/chatHelpers';

interface ChatWidgetMessageItemProps {
    message: IChatMessage;
    isHighlighted: boolean;
    onImageClick: (url: string) => void;
    onJumpToMessage: (messageId: string) => void;
    onReply: (message: IChatMessage) => void;
    onEdit: (message: IChatMessage) => void;
    onDelete: (message: IChatMessage) => void;
}

export const ChatWidgetMessageItem: React.FC<ChatWidgetMessageItemProps> = ({
    message,
    isHighlighted,
    onImageClick,
    onJumpToMessage,
    onReply,
    onEdit,
    onDelete,
}) => {
    const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
    const isMe = message.sender === 'user' || message.sender === 'guest';

    return (
        <div
            id={`user-msg-${message._id}`}
            className={`group flex items-end gap-1 rounded-xl px-0.5 py-0.5 transition-colors ${isMe ? 'justify-end' : 'justify-start'
                } ${isHighlighted ? 'bg-blue-500/15' : ''}`}
        >
            {/* Own message actions */}
            {isMe && !message.isDeleted && (
                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0 mb-1">
                    {isConfirmingDelete ? (
                        <div className="flex items-center gap-1 bg-slate-900 border border-rose-500/40 rounded-lg px-1.5 py-0.5 text-[10px]">
                            <button
                                type="button"
                                onClick={() => {
                                    onDelete(message);
                                    setIsConfirmingDelete(false);
                                }}
                                className="text-rose-400 hover:text-rose-300 cursor-pointer"
                                title="Confirm delete"
                            >
                                <Check className="w-3 h-3" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsConfirmingDelete(false)}
                                className="text-slate-400 hover:text-slate-200 cursor-pointer"
                                title="Cancel"
                            >
                                <X className="w-3 h-3" />
                            </button>
                        </div>
                    ) : (
                        <>
                            <button
                                type="button"
                                onClick={() => onReply(message)}
                                className="p-1 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800 cursor-pointer"
                                title="Reply"
                            >
                                <Reply className="w-3 h-3" />
                            </button>
                            {message.text && (
                                <button
                                    type="button"
                                    onClick={() => onEdit(message)}
                                    className="p-1 rounded-md text-slate-400 hover:text-amber-400 hover:bg-slate-800 cursor-pointer"
                                    title="Edit"
                                >
                                    <Pencil className="w-3 h-3" />
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => setIsConfirmingDelete(true)}
                                className="p-1 rounded-md text-slate-400 hover:text-rose-400 hover:bg-slate-800 cursor-pointer"
                                title="Delete"
                            >
                                <Trash2 className="w-3 h-3" />
                            </button>
                        </>
                    )}
                </div>
            )}

            {/* Message Bubble */}
            <div
                className={`max-w-[78%] p-3 rounded-2xl text-xs leading-relaxed ${message.isDeleted
                        ? 'bg-slate-900/70 text-slate-500 border border-slate-800/80 italic'
                        : isMe
                            ? 'bg-blue-600 text-white rounded-br-none'
                            : 'bg-slate-800 text-slate-200 rounded-bl-none border border-slate-700/50'
                    }`}
            >
                {message.isDeleted ? (
                    <div className="flex items-center gap-1.5">
                        <Ban className="w-3.5 h-3.5 shrink-0" />
                        <span>This message was deleted</span>
                    </div>
                ) : (
                    <>
                        {message.replyTo && (
                            <button
                                type="button"
                                onClick={() => onJumpToMessage(message.replyTo!._id)}
                                className={`w-full text-left mb-2 px-2 py-1 rounded-lg border-l-2 text-[10px] block transition cursor-pointer ${isMe
                                        ? 'bg-blue-700/60 border-blue-200/80'
                                        : 'bg-slate-900/70 border-blue-400'
                                    }`}
                            >
                                <p className={`font-semibold ${isMe ? 'text-blue-100' : 'text-blue-400'}`}>
                                    {message.replyTo.sender === 'admin' ? 'Support' : 'You'}
                                </p>
                                <p className={`truncate ${message.replyTo.isDeleted ? 'italic opacity-70' : ''}`}>
                                    {message.replyTo.isDeleted
                                        ? 'This message was deleted'
                                        : message.replyTo.text || (message.replyTo.imageUrl ? '📷 Image' : '')}
                                </p>
                            </button>
                        )}

                        {message.imageUrl && (
                            <img
                                src={message.imageUrl}
                                alt="Attachment"
                                onClick={() => onImageClick(message.imageUrl!)}
                                className="max-h-48 rounded-xl object-cover cursor-pointer mb-2 border border-white/10 hover:opacity-90 transition"
                            />
                        )}

                        {message.text && <p className="whitespace-pre-wrap wrap-break-word">{message.text}</p>}
                    </>
                )}

                <div
                    title={formatFullDateTime(message.createdAt)}
                    className={`text-[10px] mt-1 flex items-center justify-end gap-1 ${message.isDeleted ? 'text-slate-500' : isMe ? 'text-blue-200' : 'text-slate-400'
                        }`}
                >
                    {message.isEdited && !message.isDeleted && (
                        <span className="italic opacity-80">edited</span>
                    )}
                    <span>{formatMessageTime(message.createdAt)}</span>
                </div>
            </div>

            {/* Reply button for Support messages */}
            {!isMe && !message.isDeleted && (
                <div className="flex items-center opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0 mb-1">
                    <button
                        type="button"
                        onClick={() => onReply(message)}
                        className="p-1 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800 cursor-pointer"
                        title="Reply"
                    >
                        <Reply className="w-3 h-3" />
                    </button>
                </div>
            )}
        </div>
    );
};