import React, { useCallback, useMemo, useState } from 'react';
import { skipToken } from '@reduxjs/toolkit/query';
import { Headset } from 'lucide-react';
import { toast } from 'sonner';
import {
    useDeleteConversationMutation,
    useGetAllConversationsQuery,
    useGetMessagesByConversationQuery,
    useMarkConversationAsReadMutation,
    useUpdateConversationStatusMutation,
} from '@/features/chat/chatApiSlice';
import type { IChatMessage, IConversation } from '@/types/chat.types';
import { useSupportSocket } from './components/customerSupport/useSupportSocket';
import { ConversationSidebar } from './components/customerSupport/ConversationSidebar';
import { ChatHeader } from './components/customerSupport/ChatHeader';
import { MessageList } from './components/customerSupport/MessageList';
import { ChatInput } from './components/customerSupport/ChatInput';
import { ImageLightbox } from './components/customerSupport/ImageLightbox';
import { DeleteConversationDialog } from './components/customerSupport/DeleteConversationDialog';
import { getConversationActorId, getConversationDisplayName } from '@/features/chat/utils/chatHelpers';
import { getApiErrorMessage } from '@/utils/errorHelpers';
import { socket } from '@/lib/socket';

const CustomerSupportPage: React.FC = () => {
    const [viewMode, setViewMode] = useState<'active' | 'archived'>('active');
    const [selectedConvId, setSelectedConvId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [lightboxImage, setLightboxImage] = useState<string | null>(null);
    const [replyingTo, setReplyingTo] = useState<IChatMessage | null>(null);
    const [editingMessage, setEditingMessage] = useState<IChatMessage | null>(null);
    const [conversationToDelete, setConversationToDelete] = useState<IConversation | null>(null);

    const {
        data: convRes,
        isLoading: isConvLoading,
        refetch: refetchConvs,
    } = useGetAllConversationsQuery();

    const conversations = useMemo(() => convRes?.conversations ?? [], [convRes?.conversations]);

    const activeConversations = useMemo(
        () => conversations.filter((c) => c.status !== 'archived'),
        [conversations]
    );

    const archivedConversations = useMemo(
        () => conversations.filter((c) => c.status === 'archived'),
        [conversations]
    );

    // Derived view mode — eliminates setState inside useEffect
    const effectiveViewMode: 'active' | 'archived' =
        viewMode === 'archived' && archivedConversations.length === 0 ? 'active' : viewMode;

    const selectedConv = useMemo(
        () => conversations.find((c) => c._id === selectedConvId) ?? null,
        [conversations, selectedConvId]
    );

    const queryParams = selectedConv
        ? { conversationId: selectedConv._id }
        : skipToken;

    const { data: msgRes, isLoading: isMsgLoading } = useGetMessagesByConversationQuery(queryParams);
    const [markAsRead] = useMarkConversationAsReadMutation();
    const [updateStatus, { isLoading: isUpdatingStatus }] = useUpdateConversationStatusMutation();
    const [deleteConversation, { isLoading: isDeletingConversation }] = useDeleteConversationMutation();

    const messages: IChatMessage[] = msgRes?.messages ?? [];

    const handleMarkAsRead = useCallback(
        (conversationId: string) => {
            markAsRead({ conversationId });
        },
        [markAsRead]
    );

    const handleRefetchConvs = useCallback(() => {
        refetchConvs();
    }, [refetchConvs]);

    const handleConversationDeletedFromSocket = useCallback((deletedId: string) => {
        setSelectedConvId((prev) => {
            if (prev === deletedId) {
                setReplyingTo(null);
                setEditingMessage(null);
                return null;
            }
            return prev;
        });
        setConversationToDelete((prev) => (prev?._id === deletedId ? null : prev));
    }, []);

    const { onlineActorIds, isCustomerTyping } = useSupportSocket({
        selectedConvId,
        onRefetchConversations: handleRefetchConvs,
        onMarkAsRead: handleMarkAsRead,
        onConversationDeleted: handleConversationDeletedFromSocket,
    });

    const handleSelectConversation = (conv: IConversation) => {
        setSelectedConvId(conv._id);
        setReplyingTo(null);
        setEditingMessage(null);
        if (conv.unreadCountAdmin > 0) {
            markAsRead({ conversationId: conv._id });
        }
    };

    const handleBackToList = () => {
        setSelectedConvId(null);
        setReplyingTo(null);
        setEditingMessage(null);
    };

    const handleStatusToggle = async () => {
        if (!selectedConv) return;
        const nextStatus = selectedConv.status === 'active' ? 'archived' : 'active';
        if (nextStatus === 'archived') {
            setViewMode('active');
        }
        await updateStatus({ conversationId: selectedConv._id, status: nextStatus });
    };

    const handleRequestDeleteConversation = (conv: IConversation) => {
        setConversationToDelete(conv);
    };

    const handleConfirmDeleteConversation = async () => {
        if (!conversationToDelete) return;
        const targetId = conversationToDelete._id;
        try {
            await deleteConversation({ conversationId: targetId }).unwrap();
            if (selectedConvId === targetId) {
                setSelectedConvId(null);
                setReplyingTo(null);
                setEditingMessage(null);
            }
            setConversationToDelete(null);
            toast.success('Conversation deleted successfully.');
        } catch (err) {
            toast.error(getApiErrorMessage(err, 'Failed to delete conversation.'));
        }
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
        if (!selectedConv) return;
        socket.emit('delete_message', {
            conversationId: selectedConv._id,
            messageId: msg._id,
        });
        if (editingMessage?._id === msg._id) setEditingMessage(null);
        if (replyingTo?._id === msg._id) setReplyingTo(null);
    };

    const isSelectedOnline = Boolean(
        selectedConv &&
        (() => {
            const actorId = getConversationActorId(selectedConv);
            return actorId ? onlineActorIds.has(actorId) : false;
        })()
    );

    const customerName = selectedConv ? getConversationDisplayName(selectedConv) : 'Customer';

    return (
        <div className="h-[calc(100dvh-100px)] sm:h-[calc(100dvh-116px)] lg:h-[calc(100dvh-132px)] min-h-96 flex border border-slate-800 rounded-2xl bg-[#0d111d] overflow-hidden">
            <ConversationSidebar
                viewMode={effectiveViewMode}
                onChangeViewMode={setViewMode}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                activeConversations={activeConversations}
                archivedConversations={archivedConversations}
                selectedConvId={selectedConvId}
                hasSelectedConversation={Boolean(selectedConv)}
                onlineActorIds={onlineActorIds}
                isLoading={isConvLoading}
                deletingConvId={isDeletingConversation ? conversationToDelete?._id : null}
                onSelectConversation={handleSelectConversation}
                onDeleteConversation={handleRequestDeleteConversation}
            />

            <div
                className={`${selectedConv ? 'flex' : 'hidden md:flex'
                    } flex-1 min-w-0 min-h-0 flex-col bg-[#070913]`}
            >
                {selectedConv ? (
                    <>
                        <ChatHeader
                            conversation={selectedConv}
                            isOnline={isSelectedOnline}
                            isUpdatingStatus={isUpdatingStatus}
                            isDeleting={isDeletingConversation && conversationToDelete?._id === selectedConv._id}
                            onToggleStatus={handleStatusToggle}
                            onDelete={() => handleRequestDeleteConversation(selectedConv)}
                            onBack={handleBackToList}
                        />

                        <MessageList
                            messages={messages}
                            customerName={customerName}
                            isLoading={isMsgLoading}
                            isCustomerTyping={isCustomerTyping}
                            onImageClick={setLightboxImage}
                            onReply={handleStartReply}
                            onEdit={handleStartEdit}
                            onDelete={handleDeleteMessage}
                        />

                        <ChatInput
                            key={`${selectedConv._id}-${editingMessage?._id ?? 'compose'}`}
                            conversationId={selectedConv._id}
                            customerName={customerName}
                            replyingTo={replyingTo}
                            editingMessage={editingMessage}
                            onCancelReply={() => setReplyingTo(null)}
                            onCancelEdit={() => setEditingMessage(null)}
                        />
                    </>
                ) : (
                    <div className="h-full flex flex-col items-center justify-center text-slate-500 gap-2 px-4 text-center">
                        <Headset className="w-10 h-10 text-slate-700" />
                        <p className="text-xs">Select a conversation to start messaging</p>
                    </div>
                )}
            </div>

            <ImageLightbox imageUrl={lightboxImage} onClose={() => setLightboxImage(null)} />

            <DeleteConversationDialog
                conversation={conversationToDelete}
                isDeleting={isDeletingConversation}
                onClose={() => setConversationToDelete(null)}
                onConfirm={handleConfirmDeleteConversation}
            />
        </div>
    );
};

export default CustomerSupportPage;