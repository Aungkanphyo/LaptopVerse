import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import { logger } from '../utils/logger';
import { verifyAccessToken, verifyGuestChatToken } from '../utils/jwt.utils';
import { getAllowedOrigins, isProduction } from './env.config';
import { Message, Conversation } from '../models/chat.model';
import User from '../models/user.model';
import mongoose from 'mongoose';

export interface AuthenticatedSocket extends Socket {
    user?: {
        id?: string;
        role: 'admin' | 'manager' | 'user' | 'guest' | 'anonymous';
        isGuest: boolean;
    };
}

/**
 * Simple in-memory per-socket sliding-window rate limiter to mitigate event flooding.
 */
const createSocketEventLimiter = (maxEvents: number, windowMs: number) => {
    const buckets = new Map<string, number[]>();
    return {
        allow: (socketId: string): boolean => {
            const now = Date.now();
            const history = (buckets.get(socketId) ?? []).filter((ts) => now - ts < windowMs);
            if (history.length >= maxEvents) {
                buckets.set(socketId, history);
                return false;
            }
            history.push(now);
            buckets.set(socketId, history);
            return true;
        },
        clear: (socketId: string): void => {
            buckets.delete(socketId);
        },
    };
};

const messageEventLimiter = createSocketEventLimiter(20, 10_000);
const mutationEventLimiter = createSocketEventLimiter(15, 10_000);
const typingEventLimiter = createSocketEventLimiter(30, 10_000);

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
        if (isProduction()) {
            return parsed.protocol === 'https:';
        }
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
        return false;
    }
};

export const initSocket = (httpServer: HttpServer): Server => {
    io = new Server(httpServer, {
        cors: {
            origin: (origin, callback) => {
                if (!origin) return callback(null, true);
                if (getAllowedOrigins().includes(origin)) {
                    return callback(null, true);
                }
                return callback(new Error('Origin not allowed by CORS policy.'));
            },
            credentials: true,
            methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
        },
        transports: ['websocket', 'polling'],
    });

    // Socket Authentication Middleware (Supports Auth Users, Verified Guests, and Anonymous Public Visitors)
    io.use(async (socket: AuthenticatedSocket, next) => {
        try {
            const cookies = parseCookies(socket.handshake.headers?.cookie);
            const authHeader = socket.handshake.headers?.authorization;
            const bearerToken =
                typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
                    ? authHeader.split(' ')[1]?.trim()
                    : undefined;

            const token =
                (typeof socket.handshake.auth?.token === 'string' && socket.handshake.auth.token.trim()) ||
                bearerToken ||
                cookies.accessToken;

            const guestToken =
                (typeof socket.handshake.auth?.guestToken === 'string' && socket.handshake.auth.guestToken.trim()) ||
                (typeof socket.handshake.headers?.['x-guest-token'] === 'string' &&
                    socket.handshake.headers['x-guest-token'].trim()) ||
                cookies.guestChatToken;

            // 1. Registered / Logged-in User Verification (fail closed on invalid/revoked token)
            if (token) {
                let decoded;
                try {
                    decoded = verifyAccessToken(token);
                } catch {
                    logger.warn('Rejected socket connection: invalid or expired JWT.');
                    return next(new Error('Authentication error: Invalid or expired token'));
                }

                if (!decoded?.id || !decoded?.sid) {
                    return next(new Error('Authentication error: Invalid session token'));
                }

                const user = await User.findById(decoded.id)
                    .select('role status tokenVersion sessions._id')
                    .lean();

                if (!user || user.status !== 'active') {
                    return next(new Error('Authentication error: Account is inactive or not found'));
                }

                const tokenVersionMatches = (decoded.tv ?? 0) === (user.tokenVersion ?? 0);
                const sessionExists = (user.sessions ?? []).some(
                    (s) => s._id.toString() === decoded.sid
                );
                if (!tokenVersionMatches || !sessionExists) {
                    return next(new Error('Authentication error: Session revoked or expired'));
                }

                socket.user = {
                    id: user._id.toString(),
                    role: (user.role as 'admin' | 'manager' | 'user') || 'user',
                    isGuest: false,
                };
                return next();
            }

            // 2. Cryptographically Verified Guest Chat Session (fail closed on invalid/tampered token)
            if (guestToken) {
                const verifiedGuestId = verifyGuestChatToken(guestToken);
                if (!verifiedGuestId) {
                    logger.warn('Rejected socket connection: invalid or expired guest chat token.');
                    return next(new Error('Authentication error: Invalid guest session token'));
                }

                socket.user = {
                    id: verifiedGuestId,
                    role: 'guest',
                    isGuest: true,
                };
                return next();
            }

            // 3. Anonymous public storefront visitor (receives public stock & support status broadcasts only)
            socket.user = {
                role: 'anonymous',
                isGuest: false,
            };
            return next();
        } catch (err) {
            logger.error(err as Error, 'Socket middleware authentication error:');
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
        } else {
            // Anonymous storefront visitor only gets public support status
            socket.emit('support_status', { online: onlineAdmins.size > 0 });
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
            if (!userId) return false;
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
                    { returnDocument: 'after' }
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
                if (!userId) {
                    return socket.emit('error_message', { message: 'Authentication or a valid guest session is required.' });
                }
                if (!messageEventLimiter.allow(socket.id)) {
                    return socket.emit('error_message', { message: 'Sending messages too fast. Please slow down.' });
                }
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

                const updatedConversation = await Conversation.findByIdAndUpdate(conversationId, updateQuery, { returnDocument: 'after' }).select('lastMessage lastMessageAt unreadCountAdmin unreadCountUser updatedAt status');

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
                if (!mutationEventLimiter.allow(socket.id)) {
                    return socket.emit('error_message', { message: 'Too many edit requests. Please slow down.' });
                }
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
                if (!mutationEventLimiter.allow(socket.id)) {
                    return socket.emit('error_message', { message: 'Too many delete requests. Please slow down.' });
                }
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
            if (!userId || !typingEventLimiter.allow(socket.id)) return;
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
            messageEventLimiter.clear(socket.id);
            mutationEventLimiter.clear(socket.id);
            typingEventLimiter.clear(socket.id);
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