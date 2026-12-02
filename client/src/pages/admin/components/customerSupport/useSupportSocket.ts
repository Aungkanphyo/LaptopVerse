import { useEffect, useState } from 'react';
import { chatApiSlice } from '@/features/chat/chatApiSlice';
import { connectSocket, socket } from '@/lib/socket';
import { useAppDispatch, useAppSelector } from '@/hooks/redux.hooks';
import type { IChatMessage } from '@/types/chat.types';

interface UseSupportSocketParams {
    selectedConvId: string | null;
    selectedConvGuestId?: string;
    onRefetchConversations: () => void;
    onMarkAsRead: (conversationId: string) => void;
}

export const useSupportSocket = ({
    selectedConvId,
    selectedConvGuestId,
    onRefetchConversations,
    onMarkAsRead,
}: UseSupportSocketParams) => {
    const dispatch = useAppDispatch();
    const { isAuthenticated, accessToken } = useAppSelector((state) => state.auth);

    const [onlineActorIds, setOnlineActorIds] = useState<Set<string>>(() => new Set());
    const [typingConvIds, setTypingConvIds] = useState<Set<string>>(() => new Set());

    // 1. Global Admin Socket: Presence + Conversation list sync
    useEffect(() => {
        if (!isAuthenticated) return;

        connectSocket({
            token: accessToken ?? undefined,
            isAuthenticated: true,
        });

        const handleOnlineList = (ids: string[]) => {
            setOnlineActorIds(new Set(ids));
        };

        const handleStatusChanged = (data: { actorId: string; online: boolean }) => {
            setOnlineActorIds((prev) => {
                const alreadyOnline = prev.has(data.actorId);
                if (data.online === alreadyOnline) return prev;
                const next = new Set(prev);
                if (data.online) {
                    next.add(data.actorId);
                } else {
                    next.delete(data.actorId);
                }
                return next;
            });
        };

        const handleSyncList = () => {
            onRefetchConversations();
        };

        const requestOnlineList = () => {
            socket.emit('get_online_users');
        };

        socket.on('online_users_list', handleOnlineList);
        socket.on('user_status_changed', handleStatusChanged);
        socket.on('conversation_updated', handleSyncList);
        socket.on('conversation_status_updated', handleSyncList);
        socket.on('connect', requestOnlineList);

        if (socket.connected) {
            requestOnlineList();
        }

        return () => {
            socket.off('online_users_list', handleOnlineList);
            socket.off('user_status_changed', handleStatusChanged);
            socket.off('conversation_updated', handleSyncList);
            socket.off('conversation_status_updated', handleSyncList);
            socket.off('connect', requestOnlineList);
        };
    }, [isAuthenticated, accessToken, onRefetchConversations]);

    // 2. Active Conversation Room: Messages + Typing indicator
    useEffect(() => {
        if (!selectedConvId) return;

        const joinRoom = () => {
            socket.emit('join_conversation', selectedConvId);
        };

        joinRoom();
        socket.on('connect', joinRoom);

        const handleReceiveMessage = (newMsg: IChatMessage) => {
            const msgConvId = String(newMsg.conversationId);

            if (msgConvId === String(selectedConvId)) {
                dispatch(
                    chatApiSlice.util.updateQueryData(
                        'getMessagesByConversation',
                        { conversationId: selectedConvId, guestId: selectedConvGuestId },
                        (draft) => {
                            if (!draft.messages.some((m) => m._id === newMsg._id)) {
                                draft.messages.push(newMsg);
                            }
                        }
                    )
                );

                if (newMsg.sender !== 'admin') {
                    onMarkAsRead(selectedConvId);
                }
            }

            // Clear typing badge once customer sends a message
            if (newMsg.sender !== 'admin') {
                setTypingConvIds((prev) => {
                    if (!prev.has(msgConvId)) return prev;
                    const next = new Set(prev);
                    next.delete(msgConvId);
                    return next;
                });
            }

            onRefetchConversations();
        };

        const handleUserTyping = (data: {
            conversationId: string;
            role?: string;
            isTyping: boolean;
        }) => {
            if (data.role === 'admin' || data.role === 'manager') return;

            const convId = String(data.conversationId);
            setTypingConvIds((prev) => {
                const isAlreadyTyping = prev.has(convId);
                if (data.isTyping === isAlreadyTyping) return prev;
                const next = new Set(prev);
                if (data.isTyping) {
                    next.add(convId);
                } else {
                    next.delete(convId);
                }
                return next;
            });
        };

        socket.on('receive_message', handleReceiveMessage);
        socket.on('user_typing', handleUserTyping);

        return () => {
            socket.emit('leave_conversation', selectedConvId);
            socket.off('connect', joinRoom);
            socket.off('receive_message', handleReceiveMessage);
            socket.off('user_typing', handleUserTyping);
        };
    }, [selectedConvId, selectedConvGuestId, dispatch, onMarkAsRead, onRefetchConversations]);

    const isCustomerTyping = Boolean(selectedConvId && typingConvIds.has(selectedConvId));

    return {
        onlineActorIds,
        isCustomerTyping,
    };
};