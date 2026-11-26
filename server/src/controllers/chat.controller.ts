import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { ChatService } from '../services/chat.service';

/**
 * Get or create a conversation for an authenticated user or guest.
 */
export const getOrCreateConversation = asyncHandler(async (req: Request, res: Response) => {

    const { guestId } = req.body;
    const userId = req.userId;
    const role = req.role;

    const conversation =
        await ChatService.getOrCreateConversation({
            userId,
            role,
            guestId,
        });

    return res.status(200).json({
        success: true,
        conversation,
    });
});

/**
 * Get all conversations for Admin / Manager.
 */
export const getAllConversations = asyncHandler(
    async (_req: Request, res: Response) => {
        const conversations =
            await ChatService.getAllConversations();

        return res.status(200).json({
            success: true,
            conversations,
        });
    }
);


/**
 * Get all messages belonging to a conversation.
 */
export const getMessages = asyncHandler(async (req: Request, res: Response) => {

    const { conversationId } = req.params;
    const { guestId } = req.query;
    // Normalize query-string input before passing it into the service layer.
    const normalizedGuestId =
        typeof guestId === 'string' ? guestId : undefined;

    const messages = await ChatService.getMessages({
        conversationId,
        guestId: normalizedGuestId,
        userId: req.userId,
        role: req.role,
    });

    return res.status(200).json({
        success: true,
        messages,
    });
});

/**
 * Mark a conversation as read.
 */
export const markAsRead = asyncHandler(async (req: Request, res: Response) => {

    const { conversationId } = req.params;
    const { guestId } = req.body;

    const normalizedGuestId =
        typeof guestId === 'string' ? guestId : undefined;

    const conversation =
        await ChatService.markAsRead({
            conversationId,
            guestId: normalizedGuestId,
            userId: req.userId,
            role: req.role,
        });

    return res.status(200).json({
        success: true,
        conversation,
    });
});