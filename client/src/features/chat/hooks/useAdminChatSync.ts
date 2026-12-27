import { useEffect, useMemo } from 'react';
import { useAppSelector } from '@/hooks/redux.hooks';
import { connectSocket, socket } from '@/lib/socket';
import { useGetAllConversationsQuery } from '../chatApiSlice';

export const useAdminChatSync = () => {
    const { user, isAuthenticated, accessToken } = useAppSelector((state) => state.auth);
    const isAdmin = isAuthenticated && Boolean(user && (user.role === 'admin' || user.role === 'manager'));

    const { data: convRes, refetch } = useGetAllConversationsQuery(undefined, {
        skip: !isAdmin,
    });

    useEffect(() => {
        if (!isAdmin) return;

        connectSocket({
            token: accessToken ?? undefined,
            isAuthenticated: true,
        });

        const handleSync = () => {
            refetch();
        };

        socket.on('conversation_updated', handleSync);
        socket.on('conversation_read', handleSync);
        socket.on('conversation_status_updated', handleSync);
        socket.on('conversation_deleted', handleSync);

        return () => {
            socket.off('conversation_updated', handleSync);
            socket.off('conversation_read', handleSync);
            socket.off('conversation_status_updated', handleSync);
            socket.off('conversation_deleted', handleSync);
        };
    }, [isAdmin, accessToken, refetch]);

    const totalUnreadMessages = useMemo(() => {
        const list = convRes?.conversations ?? [];
        return list.reduce((sum, conv) => sum + (conv.unreadCountAdmin || 0), 0);
    }, [convRes?.conversations]);

    return { totalUnreadMessages };
};