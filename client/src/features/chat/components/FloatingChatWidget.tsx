import React, { useState } from 'react';
import { useAppSelector } from '@/hooks/redux.hooks';
import type { IChatMessage } from '@/types/chat.types';
import { useCustomerChat } from '../hooks/useCustomerChat';
import { ChatWidgetHeader } from './widget/ChatWidgetHeader';
import { ChatWidgetMessageList } from './widget/ChatWidgetMessageList';
import { ChatWidgetInput } from './widget/ChatWidgetInput';
import { ChatToggleButton } from './widget/ChatToggleButton';
import { ChatImageLightbox } from './widget/ChatImageLightbox';

const FloatingChatWidgetContent: React.FC = () => {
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
        ensureConversation,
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
                        onEnsureConversation={ensureConversation}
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

const FloatingChatWidget: React.FC = () => {
    const { isAuthenticated, user } = useAppSelector((state) => state.auth);
    const authSessionKey = isAuthenticated && user?._id ? `user:${user._id}` : 'guest';

    return <FloatingChatWidgetContent key={authSessionKey} />;
};

export default FloatingChatWidget;