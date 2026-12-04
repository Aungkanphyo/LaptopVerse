import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/hooks/redux.hooks';
import { connectSocket, getOrCreateGuestId, socket } from '@/lib/socket';
import type { IChatMessage } from '@/types/chat.types';
import {
    chatApiSlice,
    useGetMessagesByConversationQuery,
    useGetOrCreateConversationMutation,
    useMarkConversationAsReadMutation,
} from '../chatApiSlice';

export const useCustomerChat = (isOpen: boolean) => {
    const dispatch = useAppDispatch();
    const { user, isAuthenticated, accessToken } = useAppSelector((state) => state.auth);

    const [storedGuestId, setStoredGuestId] = useState<string | undefined>(
        () => localStorage.getItem('chat_guest_id') || undefined
    );
    const [isSupportOnline, setIsSupportOnline] = useState(false);
    const [isAdminTyping, setIsAdminTyping] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);

    // Keep latest open state accessible inside socket callbacks without re-subscribing
    const isOpenRef = useRef(isOpen);
    useEffect(() => {
        isOpenRef.current = isOpen;
    }, [isOpen]);

    const guestId = isAuthenticated ? undefined : storedGuestId;
    const shouldActivate = isOpen || isAuthenticated || Boolean(guestId);

    const [getOrCreateConversation, { data: convRes, isLoading: isConvLoading }] =
        useGetOrCreateConversationMutation();
    const [markAsRead] = useMarkConversationAsReadMutation();

    const conversationId = convRes?.conversation?._id;

    const { data: msgRes, isLoading: isMsgLoading } = useGetMessagesByConversationQuery(
        { conversationId: conversationId!, guestId },
        { skip: !conversationId || !isOpen }
    );

    const ensureGuestSession = useCallback(() => {
        if (!isAuthenticated && !storedGuestId) {
            setStoredGuestId(getOrCreateGuestId());
        }
    }, [isAuthenticated, storedGuestId]);

    const clearUnreadIfNeeded = useCallback(() => {
        if (conversationId && unreadCount > 0) {
            setUnreadCount(0);
            markAsRead({ conversationId, guestId });
        }
    }, [conversationId, unreadCount, guestId, markAsRead]);

    const deleteMessage = useCallback(
        (messageId: string) => {
            if (!conversationId) return;
            socket.emit('delete_message', { conversationId, messageId });
        },
        [conversationId]
    );

    // Fetch or create conversation once chat becomes active for current actor
    useEffect(() => {
        if (!shouldActivate) return;

        getOrCreateConversation(!isAuthenticated && guestId ? { guestId } : undefined)
            .unwrap()
            .then((res) => {
                const unread = res.conversation.unreadCountUser || 0;
                if (isOpenRef.current && unread > 0) {
                    setUnreadCount(0);
                    markAsRead({ conversationId: res.conversation._id, guestId });
                } else if (!isOpenRef.current) {
                    setUnreadCount(unread);
                }
            })
            .catch(() => { });
    }, [shouldActivate, isAuthenticated, guestId, getOrCreateConversation, markAsRead]);

    // Connect socket & track support online/offline presence
    useEffect(() => {
        if (!shouldActivate) return;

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
    }, [shouldActivate, isAuthenticated, accessToken, guestId]);

    // Join conversation room & sync receive / edit / delete / typing events
    useEffect(() => {
        if (!conversationId) return;

        const joinRoom = () => {
            socket.emit('join_conversation', conversationId);
        };

        joinRoom();
        socket.on('connect', joinRoom);

        const handleReceiveMessage = (newMessage: IChatMessage) => {
            if (String(newMessage.conversationId) !== String(conversationId)) return;

            dispatch(
                chatApiSlice.util.updateQueryData(
                    'getMessagesByConversation',
                    { conversationId, guestId },
                    (draft) => {
                        if (!draft.messages.some((m) => m._id === newMessage._id)) {
                            draft.messages.push(newMessage);
                        }
                    }
                )
            );

            if (newMessage.sender === 'admin') {
                setIsAdminTyping(false);
                if (isOpenRef.current) {
                    markAsRead({ conversationId, guestId });
                } else {
                    setUnreadCount((prev) => prev + 1);
                }
            }
        };

        const handleMessageMutated = (mutatedMsg: IChatMessage) => {
            if (String(mutatedMsg.conversationId) !== String(conversationId)) return;

            dispatch(
                chatApiSlice.util.updateQueryData(
                    'getMessagesByConversation',
                    { conversationId, guestId },
                    (draft) => {
                        const idx = draft.messages.findIndex((m) => m._id === mutatedMsg._id);
                        if (idx !== -1) {
                            draft.messages[idx] = mutatedMsg;
                        }
                        draft.messages.forEach((m) => {
                            if (m.replyTo && m.replyTo._id === mutatedMsg._id) {
                                m.replyTo = {
                                    ...m.replyTo,
                                    text: mutatedMsg.text,
                                    imageUrl: mutatedMsg.imageUrl,
                                    isDeleted: mutatedMsg.isDeleted,
                                };
                            }
                        });
                    }
                )
            );
        };

        const handleUserTyping = (data: {
            conversationId: string;
            userId: string;
            role?: string;
            isTyping: boolean;
        }) => {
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
        socket.on('message_updated', handleMessageMutated);
        socket.on('message_deleted', handleMessageMutated);
        socket.on('user_typing', handleUserTyping);

        return () => {
            socket.emit('leave_conversation', conversationId);
            socket.off('connect', joinRoom);
            socket.off('receive_message', handleReceiveMessage);
            socket.off('message_updated', handleMessageMutated);
            socket.off('message_deleted', handleMessageMutated);
            socket.off('user_typing', handleUserTyping);
        };
    }, [conversationId, isAuthenticated, user?._id, guestId, dispatch, markAsRead]);

    return {
        conversationId,
        messages: msgRes?.messages ?? [],
        isLoading: isConvLoading || isMsgLoading,
        isAuthenticated,
        isSupportOnline,
        isAdminTyping,
        unreadCount,
        ensureGuestSession,
        clearUnreadIfNeeded,
        deleteMessage,
    };
};