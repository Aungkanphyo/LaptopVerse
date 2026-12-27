import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/hooks/redux.hooks';
import {
    connectSocket,
    getStoredGuestId,
    getStoredGuestToken,
    saveGuestSession,
    socket,
} from '@/lib/socket';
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

    const [storedGuestId, setStoredGuestId] = useState<string | undefined>(() =>
        getStoredGuestId()
    );
    const [storedGuestToken, setStoredGuestToken] = useState<string | undefined>(() =>
        getStoredGuestToken()
    );
    const [guestRequested, setGuestRequested] = useState<boolean>(() =>
        Boolean(getStoredGuestToken())
    );
    const [isSupportOnline, setIsSupportOnline] = useState(false);
    const [isAdminTyping, setIsAdminTyping] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [awaitingReopen, setAwaitingReopen] = useState(false);

    // Keep latest open state accessible inside socket callbacks without re-subscribing
    const isOpenRef = useRef(isOpen);
    useEffect(() => {
        isOpenRef.current = isOpen;
    }, [isOpen]);

    // Prevent re-creating the conversation redundantly after the server returns a fresh guestToken
    const initializedActorRef = useRef<string | null>(null);

    const guestId = isAuthenticated ? undefined : storedGuestId;
    const guestToken = isAuthenticated ? undefined : storedGuestToken;
    const hasIdentity = isAuthenticated || guestRequested;

    const [
        getOrCreateConversation,
        { data: convRes, isLoading: isConvLoading, reset: resetConversation },
    ] = useGetOrCreateConversationMutation();
    const [markAsRead] = useMarkConversationAsReadMutation();

    const conversationId = convRes?.conversation?._id;

    const { currentData: msgRes, isFetching: isMsgLoading } = useGetMessagesByConversationQuery(
        { conversationId: conversationId!, guestToken },
        { skip: !conversationId || !isOpen || (!isAuthenticated && !guestToken) }
    );

    const ensureGuestSession = useCallback(() => {
        if (!isAuthenticated) {
            setGuestRequested(true);
        }
        setAwaitingReopen(false);
    }, [isAuthenticated]);

    const ensureConversation = useCallback(async (): Promise<string | undefined> => {
        if (conversationId) return conversationId;
        setAwaitingReopen(false);
        const actorKey = isAuthenticated ? `user:${user?._id ?? 'unknown'}` : 'guest';
        const currentGuestToken = !isAuthenticated ? getStoredGuestToken() : undefined;
        try {
            initializedActorRef.current = actorKey;
            const res = await getOrCreateConversation(
                currentGuestToken ? { guestToken: currentGuestToken } : undefined
            ).unwrap();

            if (!isAuthenticated && res.guestId && res.guestToken) {
                saveGuestSession(res.guestId, res.guestToken);
                setStoredGuestId(res.guestId);
                setStoredGuestToken(res.guestToken);
            }

            socket.emit('join_conversation', res.conversation._id);
            return res.conversation._id;
        } catch {
            initializedActorRef.current = null;
            return undefined;
        }
    }, [conversationId, isAuthenticated, user?._id, getOrCreateConversation]);

    const clearUnreadIfNeeded = useCallback(() => {
        if (conversationId && unreadCount > 0) {
            setUnreadCount(0);
            markAsRead({ conversationId, guestToken });
        }
    }, [conversationId, unreadCount, guestToken, markAsRead]);

    const deleteMessage = useCallback(
        (messageId: string) => {
            if (!conversationId) return;
            socket.emit('delete_message', { conversationId, messageId });
        },
        [conversationId]
    );

    // Fetch or create conversation once chat becomes active for current actor
    useEffect(() => {
        if (!hasIdentity || awaitingReopen) return;

        const actorKey = isAuthenticated ? `user:${user?._id ?? 'unknown'}` : 'guest';
        if (initializedActorRef.current === actorKey) return;
        initializedActorRef.current = actorKey;

        const currentGuestToken = !isAuthenticated ? getStoredGuestToken() : undefined;

        getOrCreateConversation(currentGuestToken ? { guestToken: currentGuestToken } : undefined)
            .unwrap()
            .then((res) => {
                let effectiveGuestToken = currentGuestToken;

                if (!isAuthenticated && res.guestId && res.guestToken) {
                    saveGuestSession(res.guestId, res.guestToken);
                    setStoredGuestId(res.guestId);
                    setStoredGuestToken(res.guestToken);
                    effectiveGuestToken = res.guestToken;
                }

                const unread = res.conversation.unreadCountUser || 0;
                if (isOpenRef.current && unread > 0) {
                    setUnreadCount(0);
                    markAsRead({
                        conversationId: res.conversation._id,
                        guestToken: effectiveGuestToken,
                    });
                } else if (!isOpenRef.current) {
                    setUnreadCount(unread);
                }
            })
            .catch(() => {
                initializedActorRef.current = null;
            });
    }, [hasIdentity, awaitingReopen, isAuthenticated, user?._id, getOrCreateConversation, markAsRead]);

    // Connect socket & track support online/offline presence
    useEffect(() => {
        if (!isAuthenticated && !guestToken) return;

        if (isAuthenticated) {
            connectSocket({ token: accessToken ?? undefined, isAuthenticated: true });
        } else if (guestToken) {
            connectSocket({ guestToken, isAuthenticated: false });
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
    }, [isAuthenticated, accessToken, guestToken]);

    // Join conversation room & sync receive / edit / delete / typing events
    useEffect(() => {
        if (!conversationId || (!isAuthenticated && !guestToken)) return;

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
                    { conversationId, guestToken },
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
                    markAsRead({ conversationId, guestToken });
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
                    { conversationId, guestToken },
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

        const handleConversationDeleted = (data: { conversationId: string }) => {
            if (String(data.conversationId) !== String(conversationId)) return;
            setIsAdminTyping(false);
            setUnreadCount(0);
            initializedActorRef.current = null;
            setAwaitingReopen(true);
            resetConversation();
        };

        socket.on('receive_message', handleReceiveMessage);
        socket.on('message_updated', handleMessageMutated);
        socket.on('message_deleted', handleMessageMutated);
        socket.on('user_typing', handleUserTyping);
        socket.on('conversation_deleted', handleConversationDeleted);

        return () => {
            socket.emit('leave_conversation', conversationId);
            socket.off('connect', joinRoom);
            socket.off('receive_message', handleReceiveMessage);
            socket.off('message_updated', handleMessageMutated);
            socket.off('message_deleted', handleMessageMutated);
            socket.off('user_typing', handleUserTyping);
            socket.off('conversation_deleted', handleConversationDeleted);
        };
    }, [
        conversationId,
        isAuthenticated,
        user?._id,
        guestId,
        guestToken,
        dispatch,
        markAsRead,
        resetConversation,
    ]);

    return {
        conversationId,
        messages: msgRes?.messages ?? [],
        isLoading: isConvLoading || isMsgLoading,
        isAuthenticated,
        isSupportOnline,
        isAdminTyping,
        unreadCount,
        ensureGuestSession,
        ensureConversation,
        clearUnreadIfNeeded,
        deleteMessage,
    };
};
