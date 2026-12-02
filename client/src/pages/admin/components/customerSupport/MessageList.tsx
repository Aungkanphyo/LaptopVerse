import React, { useEffect, useRef } from 'react';
import { Loader2 } from 'lucide-react';
import type { IChatMessage } from '@/types/chat.types';

interface MessageListProps {
    messages: IChatMessage[];
    isLoading: boolean;
    isCustomerTyping: boolean;
    onImageClick: (url: string) => void;
}

export const MessageList: React.FC<MessageListProps> = ({
    messages,
    isLoading,
    isCustomerTyping,
    onImageClick,
}) => {
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages.length, isCustomerTyping]);

    return (
        <div className="grow p-4 overflow-y-auto space-y-3">
            {isLoading ? (
                <div className="h-full flex items-center justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                </div>
            ) : messages.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-500 text-xs">
                    No messages in this conversation yet.
                </div>
            ) : (
                messages.map((m) => {
                    const isAdmin = m.sender === 'admin';
                    return (
                        <div key={m._id} className={`flex ${isAdmin ? 'justify-end' : 'justify-start'}`}>
                            <div
                                className={`max-w-[75%] p-3 rounded-2xl text-xs leading-relaxed ${isAdmin
                                        ? 'bg-blue-600 text-white rounded-br-none'
                                        : 'bg-slate-800 text-slate-200 rounded-bl-none border border-slate-700/50'
                                    }`}
                            >
                                {m.imageUrl && (
                                    <img
                                        src={m.imageUrl}
                                        alt="Chat attachment"
                                        onClick={() => onImageClick(m.imageUrl!)}
                                        className="max-h-60 rounded-xl object-cover cursor-pointer mb-2 border border-white/10 hover:opacity-90 transition"
                                    />
                                )}
                                {m.text && <p className="whitespace-pre-wrap wrap-break-word">{m.text}</p>}
                                <div
                                    className={`text-[10px] mt-1 text-right ${isAdmin ? 'text-blue-200' : 'text-slate-400'
                                        }`}
                                >
                                    {new Date(m.createdAt).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                    })}
                                </div>
                            </div>
                        </div>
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