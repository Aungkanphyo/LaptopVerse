// server/src/services/chat.service.ts

import mongoose from 'mongoose';
import { Conversation, Message } from '../models/chat.model';
import { AppError } from '../utils/error.utils';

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

const normalizeGuestId = (
    guestId?: string
): string | undefined => {
    const normalized = guestId?.trim();

    if (!normalized) {
        return undefined;
    }

    // Prevent oversized client-controlled identifiers.
    if (normalized.length > 100) {
        throw new AppError(
            'Invalid guest ID.',
            400
        );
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
    static async getOrCreateConversation({
        userId,
        guestId,
    }: GetOrCreateConversationInput) {
        if (!userId && !guestId) {
            throw new AppError(
                'Either authenticated User ID or Guest ID is required.',
                400
            );
        }

        if (userId) {
            if (!mongoose.isValidObjectId(userId)) {
                throw new AppError(
                    'Invalid user ID.',
                    400
                );
            }

            let conversation = await Conversation.findOne({
                userId: new mongoose.Types.ObjectId(userId),
                status: 'active',
            });

            if (!conversation) {
                conversation = await Conversation.create({
                    userId: new mongoose.Types.ObjectId(userId),
                });
            }

            return conversation;
        }

        let conversation = await Conversation.findOne({
            guestId,
            status: 'active',
        });

        if (!conversation) {
            conversation = await Conversation.create({
                guestId,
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
    static async getMessages({
        conversationId,
        guestId,
        userId,
        role,
    }: GetMessagesInput) {
        if (!mongoose.isValidObjectId(conversationId)) {
            throw new AppError('Invalid conversation ID.', 400);
        }

        const conversation = await Conversation.findById(conversationId);

        if (!conversation) {
            throw new AppError('Conversation not found.', 404);
        }

        const normalizedGuestId = normalizeGuestId(guestId);

        const isAdminOrManager = role === 'admin' || role === 'manager';

        const isOwnerUser =
            Boolean(userId) &&
            conversation.userId?.toString() === userId;

        const isOwnerGuest =
            !userId &&
            Boolean(normalizeGuestId) &&
            conversation.guestId === normalizedGuestId;

        if (!isAdminOrManager && !isOwnerUser && !isOwnerGuest) {
            throw new AppError(
                'Unauthorized access to messages.',
                403
            );
        }

        return Message.find({ conversationId })
            .sort({ createdAt: 1 })
            .lean();
    }

    /**
     * Mark messages as read for the current actor.
     */
    static async markAsRead({
        conversationId,
        guestId,
        userId,
        role,
    }: MarkAsReadInput) {
        if (!mongoose.isValidObjectId(conversationId)) {
            throw new AppError('Invalid conversation ID.', 400);
        }

        const conversation = await Conversation.findById(conversationId);

        if (!conversation) {
            throw new AppError('Conversation not found.', 404);
        }

        const isAdminOrManager =
            role === 'admin' || role === 'manager';

        if (isAdminOrManager) {
            conversation.unreadCountAdmin = 0;
            return conversation.save();
        }

        const normalizedGuestId = normalizeGuestId(guestId);

        const isOwnerUser =
            Boolean(userId) &&
            conversation.userId?.toString() === userId;

        const isOwnerGuest =
        !userId &&
            Boolean(normalizedGuestId) &&
            conversation.guestId === normalizedGuestId;

        if (!isOwnerUser && !isOwnerGuest) {
            throw new AppError(
                'Unauthorized action.',
                403
            );
        }

        conversation.unreadCountUser = 0;


        return conversation.save();
    }
}