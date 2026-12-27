// server/src/services/chat.service.ts

import mongoose from 'mongoose';
import { Conversation, Message } from '../models/chat.model';
import { AppError } from '../utils/error.utils';
import { getIO } from '../config/socket.config';

type ConversationActor = {
    userId?: string;
    role?: string;
};

interface GetOrCreateConversationInput extends ConversationActor {
    guestId?: string;
}

interface GetMessagesInput extends ConversationActor {
    conversationId: string;
    guestId?: string;
}

interface MarkAsReadInput extends ConversationActor {
    conversationId: string;
    guestId?: string;
}

interface UpdateStatusInput {
    conversationId: string;
    status: 'active' | 'archived';
}

const normalizeGuestId = (guestId?: string): string | undefined => {
    const normalized = guestId?.trim();

    if (!normalized) return undefined;

    if (normalized.length > 100) {
        throw new AppError('Invalid guest ID.', 400);
    }
    return normalized;
};

export class ChatService {
    /**
     * Get an existing active conversation or create one.
     *
     * Authenticated users are identified by userId.
     * Guests are identified by guestId.
     */
    static async getOrCreateConversation({ userId, guestId }: GetOrCreateConversationInput) {
        const normalizedGuestId = normalizeGuestId(guestId);

        if (!userId && !normalizedGuestId) {
            throw new AppError('Either authenticated User ID or Guest ID is required.', 400);
        }

        if (userId) {
            if (!mongoose.isValidObjectId(userId)) {
                throw new AppError('Invalid user ID.', 400);
            }

            let conversation = await Conversation.findOne({
                userId: new mongoose.Types.ObjectId(userId),
            }).sort({ lastMessageAt: -1, updatedAt: -1 });

            if (!conversation) {
                conversation = await Conversation.create({
                    userId: new mongoose.Types.ObjectId(userId),
                });
            }

            return conversation;
        }

        let conversation = await Conversation.findOne({
            guestId: normalizedGuestId,
        }).sort({ lastMessageAt: -1, updatedAt: -1 });

        if (!conversation) {
            conversation = await Conversation.create({
                guestId: normalizedGuestId,
            });
        }

        return conversation;
    };

    /**
     * Get all conversations for Admin / Manager.
     */
    static async getAllConversations() {
        return Conversation.find({})
            .populate({
                path: 'userId',
                select: 'fullName email',
            })
            .sort({
                lastMessageAt: -1,
                updatedAt: -1,
            })
            .lean();
    }

    /**
     * Retrieve all messages belonging to a conversation
     * after verifying that the requester owns the conversation
     * or has an administrative role.
     */
    static async getMessages({ conversationId, guestId, userId, role }: GetMessagesInput) {
        if (!mongoose.isValidObjectId(conversationId)) {
            throw new AppError('Invalid conversation ID.', 400);
        }

        const conversation = await Conversation.findById(conversationId);

        if (!conversation) {
            throw new AppError('Conversation not found.', 404);
        }

        const normalizedGuestId = normalizeGuestId(guestId);
        const isAdminOrManager = role === 'admin' || role === 'manager';
        const isOwnerUser = Boolean(userId) && conversation.userId?.toString() === userId;
        const isOwnerGuest = !userId && Boolean(normalizedGuestId) && conversation.guestId === normalizedGuestId;

        if (!isAdminOrManager && !isOwnerUser && !isOwnerGuest) {
            throw new AppError('Unauthorized access to messages.', 403);
        }

        return Message.find({ conversationId })
            .populate({
                path: 'replyTo',
                select: 'sender text imageUrl isDeleted createdAt',
            })
            .sort({ createdAt: 1 })
            .lean();
    }

    /**
     * Mark messages as read for the current actor.
     */
    static async markAsRead({ conversationId, guestId, userId, role }: MarkAsReadInput) {
        if (!mongoose.isValidObjectId(conversationId)) {
            throw new AppError('Invalid conversation ID.', 400);
        }

        const conversation = await Conversation.findById(conversationId);

        if (!conversation) {
            throw new AppError('Conversation not found.', 404);
        }

        const isAdminOrManager = role === 'admin' || role === 'manager';

        if (isAdminOrManager) {
            conversation.unreadCountAdmin = 0;
            const saved = await conversation.save();
            try {
                getIO().to('admin_room').emit('conversation_read', {
                    conversationId: saved._id.toString(),
                    unreadCountAdmin: 0,
                });
            } catch {
                // Socket not initialized
            }
            return saved;
        }

        const normalizedGuestId = normalizeGuestId(guestId);

        const isOwnerUser = Boolean(userId) && conversation.userId?.toString() === userId;

        const isOwnerGuest =
            !userId &&
            Boolean(normalizedGuestId) &&
            conversation.guestId === normalizedGuestId;

        if (!isOwnerUser && !isOwnerGuest) {
            throw new AppError('Unauthorized action.', 403);
        }

        conversation.unreadCountUser = 0;
        return conversation.save();
    }

    static async updateConversationStatus({ conversationId, status }: UpdateStatusInput) {
        if (!mongoose.isValidObjectId(conversationId)) {
            throw new AppError('Invalid conversation ID.', 400);
        }

        if (status !== 'active' && status !== 'archived') {
            throw new AppError('Invalid status value.', 400);
        }

        const conversation = await Conversation.findByIdAndUpdate(
            conversationId,
            { $set: { status } },
            { returnDocument: 'after' }
        ).populate({
            path: 'userId',
            select: 'fullName email',
        });

        if (!conversation) {
            throw new AppError('Conversation not found.', 404);
        }

        try {
            const io = getIO();
            const payload = { conversationId, status };
            io.to(`conversation_${conversationId}`)
                .to('admin_room')
                .emit('conversation_status_updated', payload);
        } catch {
            // Socket not initialized
        }
        return conversation;
    };

    /**
     * Permanently delete a conversation and all of its messages.
     */
    static async deleteConversation({ conversationId }: { conversationId: string }) {
        if (!mongoose.isValidObjectId(conversationId)) {
            throw new AppError('Invalid conversation ID.', 400);
        }

        const conversation = await Conversation.findById(conversationId);

        if (!conversation) {
            throw new AppError('Conversation not found.', 404);
        }

        await Message.deleteMany({ conversationId: conversation._id });
        await Conversation.findByIdAndDelete(conversation._id);

        const deletedId = conversation._id.toString();

        try {
            const io = getIO();
            io.to(`conversation_${deletedId}`)
                .to('admin_room')
                .emit('conversation_deleted', { conversationId: deletedId });
        } catch {
            // Socket not initialized
        }

        return { conversationId: deletedId };
    }
}