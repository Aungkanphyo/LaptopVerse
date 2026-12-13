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

export interface StockUpdateItem {
    productId: string;
    newStock: number;
}

export interface StockUpdatePayload {
    products: StockUpdateItem[];
}

interface SendMessagePayload {
    conversationId: string;
    text: string;
    imageUrl?: string;
    replyTo?: string;
}

interface EditMessagePayload {
    conversationId: string;
    messageId: string;
    text: string;
}

interface DeleteMessagePayload {
    conversationId: string;
    messageId: string;
}

interface TypingPayload {
    conversationId: string;
    isTyping: boolean;
}

let io: Server | null = null;

const onlineUsers = new Map<string, Set<string>>();
const onlineAdmins = new Map<string, Set<string>>();

const parseCookies = (cookieHeader?: string): Record<string, string> => {
    if (!cookieHeader) return {};
    return cookieHeader.split(";").reduce<Record<string, string>>((acc, part) => {
        const [rawKey, ...rest] = part.trim().split("=");
        if (!rawKey) return acc;
        acc[rawKey] = decodeURIComponent(rest.join("="));
        return acc;
    }, {});
}

const isValidImageUrl = (url: string): boolean => {
    try {
        const parsed = new URL(url);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (error) {
        return false;
    }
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
        const isAdminOrManager = userRole === 'admin' || userRole === 'manager';

        logger.info(
            `🔌 [Socket.io] Connected: ${socket.id} | User/Guest ID: ${userId} | Role: ${userRole} | IsGuest: ${isGuest}`
        );

        // Admin/Manager joins the global admin notification room
        if (userId) {
            if (isAdminOrManager) {
                socket.join('admin_room');
                const wasSupportOffline = onlineAdmins.size === 0;
                const adminSockets = onlineAdmins.get(userId) ?? new Set<string>();
                adminSockets.add(socket.id);
                onlineAdmins.set(userId, adminSockets);

                if (wasSupportOffline) {
                    io?.emit('support_status', { online: true });
                }

                // Send current online customers list to this admin
                socket.emit('online_users_list', Array.from(onlineUsers.keys()));
            } else {
                const userSockets = onlineUsers.get(userId) ?? new Set<string>();
                const isFirstConnection = userSockets.size === 0;
                userSockets.add(socket.id);
                onlineUsers.set(userId, userSockets);

                if (isFirstConnection) {
                    io?.to('admin_room').emit('user_status_changed', {
                        actorId: userId,
                        isGuest,
                        online: true,
                    });
                }
                // Inform customer whether support team is online
                socket.emit('support_status', { online: onlineAdmins.size > 0 });
            }
        }

        // On-demand presence queries (prevents missed events if UI mounts after connect)
        socket.on('get_online_users', () => {
            if (isAdminOrManager) {
                socket.emit('online_users_list', Array.from(onlineUsers.keys()));
            }
        });

        socket.on('get_support_status', () => {
            socket.emit('support_status', { online: onlineAdmins.size > 0 });
        });

        const canAccessConversation = (
            conversation: {
                userId?: mongoose.Types.ObjectId;
                guestId?: string;
            }
        ): boolean => {
            if (isAdminOrManager) return true;

            const isOwnerUser = !isGuest && conversation.userId?.toString() === userId;
            const isOwnerGuest = isGuest && conversation.guestId === userId;
            return isOwnerUser || isOwnerGuest;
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

        const canModifyMessage = (message: { sender: string; senderId: string }): boolean => {
            if (isAdminOrManager) {
                return message.sender === 'admin';
            }
            return message.sender !== 'admin' && message.senderId === userId;
        };

        const syncConversationLastMessageIfLatest = async (
            conversationId: string,
            messageId: string,
            newPreview: string
        ) => {
            const latestMessage = await Message.findOne({ conversationId })
                .sort({ createdAt: -1 })
                .select('_id')
                .lean();

            if (latestMessage && latestMessage._id.toString() === messageId) {
                const updatedConv = await Conversation.findByIdAndUpdate(
                    conversationId,
                    { $set: { lastMessage: newPreview } },
                    { new: true }
                ).select('lastMessage lastMessageAt unreadCountAdmin unreadCountUser updatedAt status');

                if (updatedConv) {
                    io?.to('admin_room').emit('conversation_updated', {
                        conversationId,
                        lastMessage: updatedConv.lastMessage,
                        lastMessageAt: updatedConv.lastMessageAt,
                        updatedAt: updatedConv.updatedAt,
                        unreadCountAdmin: updatedConv.unreadCountAdmin,
                        unreadCountUser: updatedConv.unreadCountUser,
                        status: updatedConv.status,
                    });
                }
            }
        };

        // Handle Real-Time Messaging (Text & Image + Auto-Reopen Archived Chat)
        socket.on('send_message', async (data: SendMessagePayload) => {
            try {
                const { conversationId, text, imageUrl, replyTo } = data;
                const normalizedText = typeof text === 'string' ? text.trim() : '';
                const normalizedImageUrl = typeof imageUrl === 'string' ? imageUrl.trim() : '';

                if (!userId || !mongoose.isValidObjectId(conversationId)) {
                    return socket.emit('error_message', { message: 'Invalid conversation ID.' });
                }

                if (!normalizedText && !normalizedImageUrl) {
                    return socket.emit('error_message', { message: 'Message text or image URL is required.' });
                }

                if (normalizedText.length > 5000) {
                    return socket.emit('error_message', { message: 'Message is too long.' });
                }

                if (normalizedImageUrl && (!isValidImageUrl(normalizedImageUrl) || normalizedImageUrl.length > 1000)) {
                    return socket.emit('error_message', { message: 'Invalid image URL.' });
                }

                const conversation = await Conversation.findById(conversationId).select('userId guestId status');
                if (!conversation) {
                    return socket.emit('error_message', { message: 'Conversation not found.' });
                }

                if (!canAccessConversation(conversation)) {
                    return socket.emit('error_message', { message: 'Unauthorized action.' });
                }

                // Validate optional replyTo target belongs to the same conversation
                let validReplyToId: mongoose.Types.ObjectId | undefined;
                if (replyTo && mongoose.isValidObjectId(replyTo)) {
                    const targetMsg = await Message.findOne({
                        _id: replyTo,
                        conversationId,
                        isDeleted: { $ne: true },
                    }).select('_id');
                    if (targetMsg) {
                        validReplyToId = targetMsg._id;
                    }
                }

                // Determine Sender Type
                let senderType: 'admin' | 'user' | 'guest';
                if (isAdminOrManager) {
                    senderType = 'admin';
                } else if (isGuest) {
                    senderType = 'guest';
                } else {
                    senderType = 'user';
                }

                const wasArchived = conversation.status === 'archived';
                const shouldAutoReopen = senderType !== 'admin' && wasArchived;

                // Create and Save Message
                const createdMessage = await Message.create({
                    conversationId,
                    sender: senderType,
                    senderId: userId,
                    text: normalizedText,
                    ...(normalizedImageUrl ? { imageUrl: normalizedImageUrl } : {}),
                    ...(validReplyToId ? { replyTo: validReplyToId } : {}),
                });

                const populatedMessage = await Message.findById(createdMessage._id)
                    .populate({
                        path: 'replyTo',
                        select: 'sender text imageUrl isDeleted createdAt',
                    })
                    .lean();

                const now = new Date();
                const lastMessagePreview = normalizedText || '📷 Image';

                const updateQuery = senderType === 'admin' ? {
                    $set: {
                        lastMessage: lastMessagePreview,
                        lastMessageAt: now,
                        unreadCountAdmin: 0,
                    },
                    $inc: { unreadCountUser: 1 },
                } : {
                    $set: {
                        lastMessage: lastMessagePreview,
                        lastMessageAt: now,
                        ...(wasArchived ? { status: 'active' as const } : {}),
                    },
                    $inc: { unreadCountAdmin: 1 },
                };

                const updatedConversation = await Conversation.findByIdAndUpdate(conversationId, updateQuery, { new: true }).select('lastMessage lastMessageAt unreadCountAdmin unreadCountUser updatedAt status');

                if (!updatedConversation) {
                    throw new Error('Failed to update conversation metadata.');
                }

                // Stop typing indicator upon sending
                socket.to(`conversation_${conversationId}`).emit('user_typing', {
                    conversationId,
                    userId,
                    role: userRole,
                    isGuest,
                    isTyping: false,
                });

                // Emit Message to Conversation Room
                io?.to(`conversation_${conversationId}`).emit('receive_message', populatedMessage);

                // Notify Admins in Admin Room
                io?.to('admin_room').emit('conversation_updated', {
                    conversationId,
                    lastMessage: updatedConversation.lastMessage,
                    lastMessageAt: updatedConversation.lastMessageAt,
                    updatedAt: updatedConversation.updatedAt,
                    unreadCountAdmin: updatedConversation.unreadCountAdmin,
                    unreadCountUser: updatedConversation.unreadCountUser,
                    status: updatedConversation.status,
                    reopened: shouldAutoReopen,
                    sender: senderType,
                });

                if (shouldAutoReopen) {
                    io?.to('admin_room').emit('conversation_status_updated', {
                        conversationId,
                        status: 'active',
                    });
                }
            } catch (error) {
                logger.error(error as Error, 'Error handling send_message in socket:');
                socket.emit('error_message', { message: 'Failed to send message.' });
            }
        });

        // Handle Edit Message
        socket.on('edit_message', async (data: EditMessagePayload) => {
            try {
                const { conversationId, messageId, text } = data;
                const normalizedText = typeof text === 'string' ? text.trim() : '';

                if (
                    !userId ||
                    !mongoose.isValidObjectId(conversationId) ||
                    !mongoose.isValidObjectId(messageId)
                ) {
                    return socket.emit('error_message', { message: 'Invalid edit request.' });
                }

                if (!normalizedText || normalizedText.length > 5000) {
                    return socket.emit('error_message', { message: 'Edited message cannot be empty.' });
                }

                const message = await Message.findOne({ _id: messageId, conversationId });
                if (!message || message.isDeleted) {
                    return socket.emit('error_message', { message: 'Message not found.' });
                }

                if (!canModifyMessage(message)) {
                    return socket.emit('error_message', { message: 'Unauthorized to edit this message.' });
                }

                message.text = normalizedText;
                message.isEdited = true;
                message.editedAt = new Date();
                await message.save();

                const updatedMessage = await Message.findById(message._id)
                    .populate({
                        path: 'replyTo',
                        select: 'sender text imageUrl isDeleted createdAt',
                    })
                    .lean();

                io?.to(`conversation_${conversationId}`).emit('message_updated', updatedMessage);
                await syncConversationLastMessageIfLatest(conversationId, messageId, normalizedText);
            } catch (error) {
                logger.error(error as Error, 'Error handling edit_message in socket:');
                socket.emit('error_message', { message: 'Failed to edit message.' });
            }
        });

        // Handle Soft-Delete Message
        socket.on('delete_message', async (data: DeleteMessagePayload) => {
            try {
                const { conversationId, messageId } = data;

                if (
                    !userId ||
                    !mongoose.isValidObjectId(conversationId) ||
                    !mongoose.isValidObjectId(messageId)
                ) {
                    return socket.emit('error_message', { message: 'Invalid delete request.' });
                }

                const message = await Message.findOne({ _id: messageId, conversationId });
                if (!message || message.isDeleted) {
                    return socket.emit('error_message', { message: 'Message not found.' });
                }

                if (!canModifyMessage(message)) {
                    return socket.emit('error_message', { message: 'Unauthorized to delete this message.' });
                }

                message.isDeleted = true;
                message.deletedAt = new Date();
                message.text = '';
                message.imageUrl = undefined;
                await message.save();

                const deletedMessage = await Message.findById(message._id)
                    .populate({
                        path: 'replyTo',
                        select: 'sender text imageUrl isDeleted createdAt',
                    })
                    .lean();

                io?.to(`conversation_${conversationId}`).emit('message_deleted', deletedMessage);
                await syncConversationLastMessageIfLatest(conversationId, messageId, '🚫 Message deleted');
            } catch (error) {
                logger.error(error as Error, 'Error handling delete_message in socket:');
                socket.emit('error_message', { message: 'Failed to delete message.' });
            }
        });

        // Typing Indicators
        socket.on('typing', (data: TypingPayload) => {
            const { conversationId, isTyping } = data;
            if (!mongoose.isValidObjectId(conversationId) || typeof isTyping !== 'boolean') return;
            const room = `conversation_${conversationId}`;
            if (!socket.rooms.has(room)) return;
            socket.to(room).emit('user_typing', {
                conversationId,
                userId,
                role: userRole,
                isGuest,
                isTyping,
            });
        });

        socket.on('disconnect', (reason) => {
            logger.warn(`❌ [Socket.io] Client disconnected: ${socket.id} | Reason: ${reason}`);
            if (!userId) return;
            if (isAdminOrManager) {
                const adminSockets = onlineAdmins.get(userId);
                if (adminSockets) {
                    adminSockets.delete(socket.id);
                    if (adminSockets.size === 0) {
                        onlineAdmins.delete(userId);
                    }
                }
                if (onlineAdmins.size === 0) {
                    io?.emit('support_status', { online: false });
                }
            } else {
                const userSockets = onlineUsers.get(userId);
                if (userSockets) {
                    userSockets.delete(socket.id);
                    if (userSockets.size === 0) {
                        onlineUsers.delete(userId);
                        io?.to('admin_room').emit('user_status_changed', {
                            actorId: userId,
                            isGuest,
                            online: false,
                        });
                    }
                }
            }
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