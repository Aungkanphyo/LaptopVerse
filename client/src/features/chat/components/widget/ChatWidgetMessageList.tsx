import React, { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { IChatMessage } from '@/types/chat.types';
import { formatDateDivider, getDateKey } from '../../utils/chatHelpers';
import { ChatWidgetMessageItem } from './ChatWidgetMessageItem';

interface ChatWidgetMessageListProps {
    messages: IChatMessage[];
    isLoading: boolean;
    isAdminTyping: boolean;
    onImageClick: (url: string) => void;
    onReply: (message: IChatMessage) => void;
    onEdit: (message: IChatMessage) => void;
    onDelete: (message: IChatMessage) => void;
}

export const ChatWidgetMessageList: React.FC<ChatWidgetMessageListProps> = ({
    messages,
    isLoading,
    isAdminTyping,
    onImageClick,
    onReply,
    onEdit,
    onDelete,
}) => {
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [highlightedId, setHighlightedId] = useState<string | null>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages.length, isAdminTyping]);

    const handleJumpToMessage = (messageId: string) => {
        const el = document.getElementById(`user-msg-${messageId}`);
        if (!el) return;
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedId(messageId);
        setTimeout(() => {
            setHighlightedId((curr) => (curr === messageId ? null : curr));
        }, 1500);
    };

    return (
        <div className="grow p-4 overflow-y-auto space-y-2.5 scrollbar-thin scrollbar-thumb-slate-800">
            {isLoading ? (
                <div className="h-full flex items-center justify-center text-slate-500">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                </div>
            ) : messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-400">
                    <p className="text-sm font-medium text-slate-200">Welcome 👋</p>
                    <p className="text-xs text-slate-400 mt-1">
                        Welcome to LaptopVerse. Feel free to ask anything you&apos;d like to know.
                    </p>
                </div>
            ) : (
                messages.map((msg, index) => {
                    const currentDateKey = getDateKey(msg.createdAt);
                    const prevDateKey = index > 0 ? getDateKey(messages[index - 1].createdAt) : null;
                    const showDateDivider = currentDateKey !== prevDateKey;

                    return (
                        <React.Fragment key={msg._id}>
                            {showDateDivider && (
                                <div className="flex items-center justify-center my-2.5">
                                    <span className="px-2.5 py-0.5 rounded-full bg-slate-900 border border-slate-800 text-[10px] font-medium text-slate-400">
                                        {formatDateDivider(msg.createdAt)}
                                    </span>
                                </div>
                            )}

                            <ChatWidgetMessageItem
                                message={msg}
                                isHighlighted={highlightedId === msg._id}
                                onImageClick={onImageClick}
                                onJumpToMessage={handleJumpToMessage}
                                onReply={onReply}
                                onEdit={onEdit}
                                onDelete={onDelete}
                            />
                        </React.Fragment>
                    );
                })
            )}

            {isAdminTyping && (
                <div className="flex justify-start">
                    <div className="bg-slate-800 text-slate-400 text-xs px-3 py-2 rounded-xl flex items-center gap-2">
                        <span className="flex gap-1">
                            <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" />
                            <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:150ms]" />
                            <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:300ms]" />
                        </span>
                        Support is typing...
                    </div>
                </div>
            )}

            <div ref={messagesEndRef} />
        </div>
    );
};