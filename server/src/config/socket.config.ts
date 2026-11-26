import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { logger } from '../utils/logger';
import { verifyAccessToken } from '../utils/jwt.utils';
import { Message, Conversation } from '../models/chat.model';
import mongoose from 'mongoose';

export interface AuthenticatedSocket extends Socket {
    user?: {
        id: string;
        role: 'admin' | 'manager' | 'user' | 'guest';
        isGuest: boolean;
    };
}

interface SendMessagePayload {
    conversationId: string;
    text: string;
}

interface TypingPayload {
    conversationId: string;
    isTyping: boolean;
}

let io: Server | null = null;

const parseCookies = (cookieHeader?: string): Record<string, string> => {
    if(!cookieHeader) return {};
    return cookieHeader.split(";").reduce<Record<string, string>>((acc, part) => {
        const [rawKey, ...rest] = part.trim().split("=");
        if(!rawKey) return acc;
        acc[rawKey] = decodeURIComponent(rest.join("="));
        return acc;
    }, {});
}

export const initSocket = (httpServer: HttpServer): Server => {
    io = new Server(httpServer, {
        cors: {
            origin: process.env.CLIENT_URL || 'http://localhost:5173',
            credentials: true,
            methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
        },
        transports: ['websocket', 'polling'],
    });

    // Socket Authentication Middleware (Supports both Auth Users & Guests)
    io.use((socket: AuthenticatedSocket, next) => {
        try {
            const cookies = parseCookies(socket.handshake.headers?.cookie);
            const cookieToken = cookies.accessToken;
            const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1] || cookieToken;
            const guestId = socket.handshake.auth?.guestId || (socket.handshake.headers?.['x-guest-id'] as string);

            // Registered / Logged-in User Verification
            if (token) {
                try {
                    const decoded = verifyAccessToken(token) as { id: string; role: string };
                    socket.user = {
                        id: decoded.id,
                        role: (decoded.role as 'admin' | 'manager' | 'user') || 'user',
                        isGuest: false,
                    };
                    return next();
                } catch (jwtErr) {
                    logger.warn('⚠️ Invalid JWT token on socket authentication.');
                }
            }

            // Guest User Validation
            if (guestId && typeof guestId === 'string' && guestId.trim() !== '') {
                socket.user = {
                    id: guestId.trim(),
                    role: 'guest',
                    isGuest: true,
                };
                return next();
            }

            // Reject if neither token nor guestId is provided
            return next(new Error('Authentication error: Token or Guest ID required'));
        } catch (err) {
            logger.error(err as Error, '❌ Socket middleware authentication error:');
            return next(new Error('Authentication error: Internal server error'));
        }
    });

    io.on('connection', (socket: AuthenticatedSocket) => {
        const userId = socket.user?.id;
        const userRole = socket.user?.role;
        const isGuest = socket.user?.isGuest ?? false;

        logger.info(
            `🔌 [Socket.io] Connected: ${socket.id} | User/Guest ID: ${userId} | Role: ${userRole} | IsGuest: ${isGuest}`
        );

        // Admin/Manager joins the global admin notification room
        if (userRole === 'admin' || userRole === 'manager') {
            socket.join('admin_room');
        }

        const canAccessConversation = (
            conversation: {
                userId?: mongoose.Types.ObjectId;
                guestId?: string;
            }
        ): boolean => {
            const isAdminOrManager =
                userRole === 'admin' ||
                userRole === 'manager';

            if (isAdminOrManager) {
                return true;
            }

            const isOwnerUser =
                !isGuest &&
                conversation.userId?.toString() ===
                userId;

            const isOwnerGuest =
                isGuest &&
                conversation.guestId ===
                userId;

            return (
                isOwnerUser ||
                isOwnerGuest
            );
        };

        // Join Specific Conversation Room (with Authorization Check)
        socket.on('join_conversation', async (conversationId: string) => {
            try {
                if (!userId || !mongoose.isValidObjectId(conversationId)) return;

                const conversation = await Conversation.findById(conversationId).select('userId guestId');
                if (!conversation) {
                    return socket.emit('error_message', { message: 'Conversation not found.' });
                }

                if (!canAccessConversation(conversation)) {
                    logger.warn(`⛔ Unauthorized room join attempt by Socket ${socket.id} for conversation ${conversationId}`);
                    return socket.emit('error_message', { message: 'Unauthorized access to this conversation.' });
                }

                socket.join(`conversation_${conversationId}`);
            } catch (error) {
                logger.error(error as Error, 'Error in join_conversation:');
                socket.emit('error_message', { message: 'Failed to join conversation.' });
            }
        });

        // Leave conversation 
        socket.on('leave_conversation', (conversationId: string) => {
            if (!mongoose.isValidObjectId(conversationId)) return;
            socket.leave(`conversation_${conversationId}`);
        })

        // Handle Real-Time Messaging
        socket.on('send_message', async (data: SendMessagePayload) => {
            try {
                const { conversationId, text } = data;
                const normalizedText = typeof text === 'string' ? text.trim() : '';
                if (!userId || !mongoose.isValidObjectId(conversationId) || !normalizedText || normalizedText.length > 5000) {
                    return socket.emit('error_message', { message: 'Invalid or oversized message format.' });
                }

                const conversation = await Conversation.findById(conversationId).select('userId guestId status');
                if (!conversation) {
                    return socket.emit('error_message', { message: 'Conversation not found.' });
                }

                if (!canAccessConversation(conversation)) {
                    return socket.emit('error_message', { message: 'Unauthorized action.' });
                }

                if (conversation.status === 'archived') {
                    return socket.emit('error_message', { message: 'This conversation is archived.' });
                }

                // Determine Sender Type
                let senderType: 'admin' | 'user' | 'guest';
                if (userRole === 'admin' || userRole === 'manager') {
                    senderType = 'admin';
                } else if (isGuest) {
                    senderType = 'guest';
                } else {
                    senderType = 'user';
                }

                // Create and Save Message
                const message = await Message.create({
                    conversationId,
                    sender: senderType,
                    senderId: userId,
                    text: normalizedText,
                });

                const now = new Date();
                const unreadField = senderType === 'admin' ? 'unreadCountUser' : 'unreadCountAdmin';

                const updatedConversation = await Conversation.findByIdAndUpdate(conversationId,
                    {

                        $set: {
                            lastMessage: normalizedText,
                            lastMessageAt: now,
                        },
                        $inc: {
                            [unreadField]: 1,
                        },
                    },
                    {
                        new: true,
                    }
                ).select('lastMessage lastMessageAt unreadCountAdmin unreadCountUser updatedAt');

                if (!updatedConversation) {
                    throw new Error('Failed to update conversation metadata.');
                }

                // Emit Message to Conversation Room
                io?.to(`conversation_${conversationId}`).emit('receive_message', message.toObject());

                // Notify Admins in Admin Room
                io?.to('admin_room').emit('conversation_updated', {
                    conversationId,
                    lastMessage: updatedConversation.lastMessage,
                    lastMessageAt: updatedConversation.lastMessageAt,
                    updatedAt: updatedConversation.updatedAt,
                    unreadCountAdmin: updatedConversation.unreadCountAdmin,
                    unreadCountUser: updatedConversation.unreadCountUser,
                    sender: senderType,
                });

            } catch (error) {
                logger.error(error as Error, 'Error handling send_message in socket:');
                socket.emit('error_message', { message: 'Failed to send message.' });
            }
        });

        // Typing Indicators
        socket.on('typing', (data: TypingPayload) => {
            const {conversationId, isTyping} = data;
            if (!mongoose.isValidObjectId(conversationId) || typeof isTyping !== 'boolean') return;
            const room = `conversation_${conversationId}`;
            if(!socket.rooms.has(room)) return;
            socket.to(room).emit('user_typing', {
                userId,
                isGuest,
                isTyping,
            });
        });

        socket.on('disconnect', (reason) => {
            logger.warn(`❌ [Socket.io] Client disconnected: ${socket.id} | Reason: ${reason}`);
        });
    });

    return io;
};

export const getIO = (): Server => {
    if (!io) {
        throw new Error('Socket.io instance is not initialized!');
    }
    return io;
};