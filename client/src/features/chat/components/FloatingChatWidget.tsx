import React, { useState } from 'react';
import type { IChatMessage } from '@/types/chat.types';
import { useCustomerChat } from '../hooks/useCustomerChat';
import { ChatWidgetHeader } from './widget/ChatWidgetHeader';
import { ChatWidgetMessageList } from './widget/ChatWidgetMessageList';
import { ChatWidgetInput } from './widget/ChatWidgetInput';
import { ChatToggleButton } from './widget/ChatToggleButton';
import { ChatImageLightbox } from './widget/ChatImageLightbox';

const FloatingChatWidget: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [replyingTo, setReplyingTo] = useState<IChatMessage | null>(null);
    const [editingMessage, setEditingMessage] = useState<IChatMessage | null>(null);
    const [lightboxImage, setLightboxImage] = useState<string | null>(null);

    const {
        conversationId,
        messages,
        isLoading,
        isAuthenticated,
        isSupportOnline,
        isAdminTyping,
        unreadCount,
        ensureGuestSession,
        clearUnreadIfNeeded,
        deleteMessage,
    } = useCustomerChat(isOpen);

    const handleToggleOpen = () => {
        const nextOpen = !isOpen;
        if (nextOpen) {
            ensureGuestSession();
            clearUnreadIfNeeded();
        }
        setIsOpen(nextOpen);
    };

    const handleStartReply = (msg: IChatMessage) => {
        setEditingMessage(null);
        setReplyingTo(msg);
    };

    const handleStartEdit = (msg: IChatMessage) => {
        setReplyingTo(null);
        setEditingMessage(msg);
    };

    const handleDeleteMessage = (msg: IChatMessage) => {
        deleteMessage(msg._id);
        if (editingMessage?._id === msg._id) setEditingMessage(null);
        if (replyingTo?._id === msg._id) setReplyingTo(null);
    };

    return (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
            {isOpen && (
                <div className="mb-4 w-80 sm:w-96 h-120 bg-[#0d111d] border border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all duration-200">
                    <ChatWidgetHeader
                        isSupportOnline={isSupportOnline}
                        isAuthenticated={isAuthenticated}
                        onClose={() => setIsOpen(false)}
                    />

                    <ChatWidgetMessageList
                        messages={messages}
                        isLoading={isLoading}
                        isAdminTyping={isAdminTyping}
                        onImageClick={setLightboxImage}
                        onReply={handleStartReply}
                        onEdit={handleStartEdit}
                        onDelete={handleDeleteMessage}
                    />

                    <ChatWidgetInput
                        key={`${conversationId ?? 'none'}-${editingMessage?._id ?? 'compose'}`}
                        conversationId={conversationId}
                        replyingTo={replyingTo}
                        editingMessage={editingMessage}
                        onCancelReply={() => setReplyingTo(null)}
                        onCancelEdit={() => setEditingMessage(null)}
                    />
                </div>
            )}

            <ChatToggleButton
                isOpen={isOpen}
                unreadCount={unreadCount}
                isSupportOnline={isSupportOnline}
                onToggle={handleToggleOpen}
            />

            <ChatImageLightbox imageUrl={lightboxImage} onClose={() => setLightboxImage(null)} />
        </div>
    );
};

export default FloatingChatWidget;