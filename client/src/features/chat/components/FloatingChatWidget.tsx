import React, { useState, useEffect, useRef, useMemo } from 'react';
import { MessageSquare, X, Send, Loader2, Headset, ImagePlus } from 'lucide-react';
import { useAppSelector } from '@/hooks/redux.hooks';
import { useGetOrCreateConversationMutation, useGetMessagesByConversationQuery, useUploadChatImageMutation, useMarkConversationAsReadMutation } from '../chatApiSlice';
import { socket, connectSocket } from '@/lib/socket';
import type { IChatMessage } from '@/types/chat.types';

// Guest ID Management Helper
const getOrCreateGuestId = (): string => {
    let guestId = localStorage.getItem('chat_guest_id');
    if (!guestId) {
        guestId = `guest_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
        localStorage.setItem('chat_guest_id', guestId);
    }
    return guestId;
};

const FloatingChatWidget: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [messageText, setMessageText] = useState('');
    const [liveMessages, setLiveMessages] = useState<IChatMessage[]>([]);
    const [isAdminTyping, setIsAdminTyping] = useState(false);
    const [isSupportOnline, setIsSupportOnline] = useState(false);
    const [liveUnread, setLiveUnread] = useState<{ convId: string; count: number }>({
        convId: '',
        count: 0,
    });
    const [clearedConvId, setClearedConvId] = useState<string | null>(null);
    const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
    const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
    const [lightboxImage, setLightboxImage] = useState<string | null>(null);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isTypingEmittedRef = useRef(false);

    const { user, isAuthenticated, accessToken } = useAppSelector((state) => state.auth);
    const [storedGuestId, setStoredGuestId] = useState<string | undefined>(
        () => localStorage.getItem('chat_guest_id') || undefined
    );
    const guestId = isAuthenticated ? undefined : storedGuestId;

    // Fetch or Create Conversation (using Logged-in User or Guest ID)
    const [getOrCreateConversation, { data: convRes, isLoading: isConvLoading }] = useGetOrCreateConversationMutation();
    const [markAsRead] = useMarkConversationAsReadMutation();
    const [uploadChatImage, { isLoading: isUploadingImage }] = useUploadChatImageMutation();

    const conversation = convRes?.conversation;
    const conversationId = conversation?._id;

    const baseUnreadCount =
        conversationId && clearedConvId !== conversationId
            ? conversation?.unreadCountUser || 0
            : 0;
    const socketUnreadCount = liveUnread.convId === conversationId ? liveUnread.count : 0;
    const unreadCount = isOpen ? 0 : baseUnreadCount + socketUnreadCount;

    useEffect(() => {
        const shouldFetch = isOpen || isAuthenticated || Boolean(guestId);
        if (!shouldFetch) return;

        getOrCreateConversation(!isAuthenticated && guestId ? { guestId } : undefined);
    }, [isOpen, isAuthenticated, guestId, getOrCreateConversation]);

    // Fetch Message History (Include Guest ID)
    const { data: msgRes, isLoading: isMsgLoading } = useGetMessagesByConversationQuery(
        { conversationId: conversationId!, guestId },
        { skip: !conversationId || !isOpen }
    );

    const allMessages = useMemo(() => {
        const historyMessages = msgRes?.messages ?? [];

        // To avoid duplicates (remove messages already in the history from the live feed)
        const historyIds = new Set(historyMessages.map((m) => m._id));
        const uniqueLiveMessages = liveMessages.filter((m) => !historyIds.has(m._id));

        return [...historyMessages, ...uniqueLiveMessages];
    }, [msgRes?.messages, liveMessages]);

    // Socket Connection setup for both Authenticated & Guest users
    useEffect(() => {
        const shouldConnect = isOpen || isAuthenticated || Boolean(guestId);
        if (!shouldConnect) return;

        if (isAuthenticated) {
            connectSocket({ token: accessToken ?? undefined, isAuthenticated: true });
        } else if (guestId) {
            connectSocket({ guestId, isAuthenticated: false });
        }

        const handleSupportStatus = (data: { online: boolean }) => {
            setIsSupportOnline(data.online);
        };

        const requestSupportStatus = () => {
            socket.emit('get_support_status');
        };
        socket.on('support_status', handleSupportStatus);
        socket.on('connect', requestSupportStatus);

        if (socket.connected) {
            requestSupportStatus();
        }

        return () => {
            socket.off('support_status', handleSupportStatus);
            socket.off('connect', requestSupportStatus);
        };
    }, [isOpen, isAuthenticated, accessToken, guestId]);

    // Handle Socket Events
    useEffect(() => {
        if (!conversationId) return;
        // Join conversation room
        const joinRoom = () => {
            socket.emit('join_conversation', conversationId);
        };
        joinRoom();
        socket.on('connect', joinRoom);

        const handleReceiveMessage = (newMessage: IChatMessage) => {
            if (String(newMessage.conversationId) !== String(conversationId)) return;

            setLiveMessages((prev) =>
                prev.some((m) => m._id === newMessage._id) ? prev : [...prev, newMessage]
            );

            if (newMessage.sender === 'admin') {
                if (isOpen) {
                    markAsRead({ conversationId, guestId });
                } else {
                    setLiveUnread((prev) => ({
                        convId: conversationId,
                        count: prev.convId === conversationId ? prev.count + 1 : 1,
                    }));
                }
            }
        };

        const handleUserTyping = (data: { conversationId: string; userId: string; role?: string; isTyping: boolean }) => {
            const myId = isAuthenticated ? user?._id : guestId;
            if (
                String(data.conversationId) === String(conversationId) &&
                data.userId !== myId &&
                (data.role === 'admin' || data.role === 'manager')
            ) {
                setIsAdminTyping(data.isTyping);
            }
        };

        socket.on('receive_message', handleReceiveMessage);
        socket.on('user_typing', handleUserTyping);

        return () => {
            socket.off('connect', joinRoom);
            socket.off('receive_message', handleReceiveMessage);
            socket.off('user_typing', handleUserTyping);
        };
    }, [conversationId, isOpen, isAuthenticated, user?._id, guestId, markAsRead]);

    useEffect(() => {
        if (
            isOpen &&
            conversationId &&
            clearedConvId !== conversationId &&
            (conversation?.unreadCountUser || 0) > 0
        ) {
            markAsRead({ conversationId, guestId });
        }
    }, [isOpen, conversationId, clearedConvId, conversation?.unreadCountUser, guestId, markAsRead]);

    // Auto Scroll to bottom
    useEffect(() => {
        if (isOpen) {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [allMessages.length, isOpen, isAdminTyping]);

    useEffect(() => {
        return () => {
            if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
        };
    }, [imagePreviewUrl]);

    // Cleanup typing timeout on unmount
    useEffect(() => {
        return () => {
            if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        };
    }, []);

    const handleOpenChat = () => {
        setIsOpen(true);

        if (!isAuthenticated && !storedGuestId) {
            setStoredGuestId(getOrCreateGuestId());
        }

        if (conversationId) {
            if (unreadCount > 0) {
                markAsRead({ conversationId, guestId });
            }
            setClearedConvId(conversationId);
            setLiveUnread({ convId: conversationId, count: 0 });
        }
    };

    const handleCloseChat = () => {
        setIsOpen(false);

        if (conversationId) {
            setClearedConvId(conversationId);
            setLiveUnread({ convId: conversationId, count: 0 });
        }
    };

    const handleMessageInputChange = (value: string) => {
        setMessageText(value);
        if (!conversationId) return;

        if (value.trim() && !isTypingEmittedRef.current) {
            socket.emit('typing', { conversationId, isTyping: true });
            isTypingEmittedRef.current = true;
        }

        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        typingTimeoutRef.current = setTimeout(() => {
            if (isTypingEmittedRef.current) {
                socket.emit('typing', { conversationId, isTyping: false });
                isTypingEmittedRef.current = false;
            }
        }, 2000);
    };

    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.type.startsWith('image/')) {
            alert('Please select an image file.');
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            alert('Image must be smaller than 5MB.');
            return;
        }

        if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
        setSelectedImageFile(file);
        setImagePreviewUrl(URL.createObjectURL(file));
        e.target.value = '';
    };

    const clearSelectedImage = () => {
        if (imagePreviewUrl) URL.revokeObjectURL(imagePreviewUrl);
        setSelectedImageFile(null);
        setImagePreviewUrl(null);
    };

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!conversationId) return;
        if (!messageText.trim() && !selectedImageFile) return;

        try {
            let uploadedImageUrl: string | undefined;

            if (selectedImageFile) {
                const formData = new FormData();
                formData.append('image', selectedImageFile);
                const res = await uploadChatImage(formData).unwrap();
                uploadedImageUrl = res.imageUrl;
            }

            socket.emit('send_message', {
                conversationId,
                text: messageText.trim(),
                imageUrl: uploadedImageUrl,
            });

            setMessageText('');
            clearSelectedImage();
            isTypingEmittedRef.current = false;
        } catch (error) {
            console.error('Failed to send message:', error);
        }
    };

    return (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
            {isOpen && (
                <div className="mb-4 w-80 sm:w-96 h-120 bg-[#0d111d] border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all duration-200">
                    {/* Header */}
                    <div className="bg-slate-900/90 border-b border-slate-800 p-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="relative p-2 bg-blue-600/20 text-blue-400 rounded-lg">
                                <Headset className="w-5 h-5" />
                                <span
                                    className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-slate-900 ${
                                        isSupportOnline ? 'bg-emerald-500' : 'bg-slate-500'
                                    }`}
                                />
                            </div>
                            <div>
                                <h3 className="font-semibold text-sm text-slate-100">
                                    LaptopVerse Support
                                </h3>
                                <p className="text-xs text-slate-400 flex items-center gap-1.5">
                                    <span
                                        className={
                                            isSupportOnline ? 'text-emerald-400' : 'text-slate-400'
                                        }
                                    >
                                        {isSupportOnline
                                            ? 'Online now'
                                            : 'Offline — leave a message'}
                                    </span>
                                    {!isAuthenticated && (
                                        <span className="bg-slate-800 text-slate-400 text-[10px] px-1.5 py-0.5 rounded border border-slate-700">
                                            Guest
                                        </span>
                                    )}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={handleCloseChat}
                            className="text-slate-400 hover:text-slate-200 p-1 rounded-lg hover:bg-slate-800 transition"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    {/* Body */}
                    <div className="grow p-4 overflow-y-auto space-y-3 scrollbar-thin scrollbar-thumb-slate-800">
                        {isConvLoading || isMsgLoading ? (
                            <div className="h-full flex items-center justify-center text-slate-500">
                                <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                            </div>
                        ) : allMessages.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center text-center text-slate-400">
                                <p className="text-sm font-medium text-slate-200">Welcome 👋</p>
                                <p className="text-xs text-slate-400 mt-1">
                                    Welcome to LaptopVerse. Feel free to ask anything you&apos;d
                                    like to know.
                                </p>
                            </div>
                        ) : (
                            allMessages.map((msg) => {
                                const isMe = msg.sender === 'user' || msg.sender === 'guest';
                                return (
                                    <div
                                        key={msg._id}
                                        className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                                    >
                                        <div
                                            className={`max-w-[80%] p-3 rounded-2xl text-xs leading-relaxed ${
                                                isMe
                                                    ? 'bg-blue-600 text-white rounded-br-none'
                                                    : 'bg-slate-800 text-slate-200 rounded-bl-none border border-slate-700/50'
                                            }`}
                                        >
                                            {msg.imageUrl && (
                                                <img
                                                    src={msg.imageUrl}
                                                    alt="Attachment"
                                                    onClick={() => setLightboxImage(msg.imageUrl!)}
                                                    className="max-h-48 rounded-xl object-cover cursor-pointer mb-2 border border-white/10 hover:opacity-90 transition"
                                                />
                                            )}
                                            {msg.text && (
                                                <p className="whitespace-pre-wrap wrap-break-word">
                                                    {msg.text}
                                                </p>
                                            )}
                                            <div
                                                className={`text-[10px] mt-1 text-right ${
                                                    isMe ? 'text-blue-200' : 'text-slate-400'
                                                }`}
                                            >
                                                {new Date(msg.createdAt).toLocaleTimeString([], {
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                })}
                                            </div>
                                        </div>
                                    </div>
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

                    {/* Image Preview */}
                    {imagePreviewUrl && (
                        <div className="px-3 py-2 bg-slate-900 border-t border-slate-800 flex items-center gap-2">
                            <div className="relative">
                                <img
                                    src={imagePreviewUrl}
                                    alt="Preview"
                                    className="h-12 w-12 object-cover rounded-lg border border-slate-700"
                                />
                                <button
                                    type="button"
                                    onClick={clearSelectedImage}
                                    className="absolute -top-1.5 -right-1.5 bg-rose-600 text-white rounded-full p-0.5 hover:bg-rose-500"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            </div>
                            <span className="text-[11px] text-slate-400 truncate">
                                {selectedImageFile?.name}
                            </span>
                        </div>
                    )}

                    {/* Input Footer */}
                    <form
                        onSubmit={handleSendMessage}
                        className="p-3 bg-slate-900/80 border-t border-slate-800 flex items-center gap-2"
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            onChange={handleImageSelect}
                            className="hidden"
                        />
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isUploadingImage}
                            className="p-2 rounded-xl bg-slate-800/80 text-slate-300 hover:text-white hover:bg-slate-700 transition disabled:opacity-50"
                            title="Attach image"
                        >
                            <ImagePlus className="w-4 h-4" />
                        </button>

                        <input
                            type="text"
                            placeholder="Type here..."
                            value={messageText}
                            onChange={(e) => handleMessageInputChange(e.target.value)}
                            className="grow bg-slate-800/80 text-slate-100 text-xs px-3 py-2 rounded-xl border border-slate-700/60 focus:outline-none focus:border-blue-500 transition"
                        />

                        <button
                            type="submit"
                            disabled={(!messageText.trim() && !selectedImageFile) || isUploadingImage}
                            className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white p-2 rounded-xl transition flex items-center justify-center"
                        >
                            {isUploadingImage ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                                <Send className="w-4 h-4" />
                            )}
                        </button>
                    </form>
                </div>
            )}

            {/* Floating Toggle Button + Unread Badge */}
            <button
                onClick={isOpen ? handleCloseChat : handleOpenChat}
                className="relative group p-4 bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-full shadow-lg shadow-blue-500/25 transition-all duration-300 hover:scale-105 active:scale-95 flex items-center justify-center"
            >
                {isOpen ? <X className="w-6 h-6" /> : <MessageSquare className="w-6 h-6" />}

                {!isOpen && unreadCount > 0 ? (
                    <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center border-2 border-[#0d111d]">
                        {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                ) : (
                    <span className="absolute -top-1 -right-1 flex h-3 w-3">
                        {isSupportOnline && (
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        )}
                        <span
                            className={`relative inline-flex rounded-full h-3 w-3 ${
                                isSupportOnline ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                        />
                    </span>
                )}
            </button>

            {/* Image Lightbox */}
            {lightboxImage && (
                <div
                    onClick={() => setLightboxImage(null)}
                    className="fixed inset-0 z-60 bg-black/80 flex items-center justify-center p-4"
                >
                    <button
                        onClick={() => setLightboxImage(null)}
                        className="absolute top-4 right-4 text-white bg-slate-900/80 p-2 rounded-full hover:bg-slate-800"
                    >
                        <X className="w-5 h-5" />
                    </button>
                    <img
                        src={lightboxImage}
                        alt="Full view"
                        onClick={(e) => e.stopPropagation()}
                        className="max-w-full max-h-[85vh] rounded-xl object-contain"
                    />
                </div>
            )}
        </div>
    );
};

export default FloatingChatWidget;