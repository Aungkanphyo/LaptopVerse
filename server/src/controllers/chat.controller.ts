import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { ChatService } from '../services/chat.service';
import { AppError } from '../utils/error.utils';
import { uploadToCloudinary } from '../config/cloudinary.config';
import { isValidImageBuffer } from '../middlewares/upload.middleware';
import {
    generateGuestId,
    setGuestChatCookie,
    signGuestChatToken,
    verifyGuestChatToken,
} from '../utils/jwt.utils';

/**
 * Extracts and cryptographically verifies a guest chat token from header, cookie, or body.
 * Unsigned client-supplied guest IDs are never trusted.
 */
const resolveVerifiedGuestId = (req: Request): string | undefined => {
    const headerToken = req.headers['x-guest-token'];
    const cookieToken = req.cookies?.guestChatToken;
    const bodyToken = req.body?.guestToken;

    const candidate =
        (typeof headerToken === 'string' && headerToken.trim()) ||
        (typeof cookieToken === 'string' && cookieToken.trim()) ||
        (typeof bodyToken === 'string' && bodyToken.trim()) ||
        undefined;

    if (!candidate) return undefined;
    return verifyGuestChatToken(candidate) ?? undefined;
};

/**
 * Get or create a conversation for an authenticated user or a server-signed guest session.
 */
export const getOrCreateConversation = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId;
    const role = req.role;

    if (userId) {
        const conversation = await ChatService.getOrCreateConversation({
            userId,
            role,
        });

        return res.status(200).json({
            success: true,
            conversation,
        });
    }

    // Reuse existing verified guest identity, or mint a fresh server-signed one
    const existingGuestId = resolveVerifiedGuestId(req);
    const guestId = existingGuestId || generateGuestId();
    const guestToken = signGuestChatToken(guestId);
    setGuestChatCookie(res, guestToken);

    const conversation = await ChatService.getOrCreateConversation({
        guestId,
    });

    return res.status(200).json({
        success: true,
        conversation,
        guestId,
        guestToken,
    });
});

/**
 * Get all conversations for Admin / Manager.
 */
export const getAllConversations = asyncHandler(
    async (_req: Request, res: Response) => {
        const conversations = await ChatService.getAllConversations();

        return res.status(200).json({
            success: true,
            conversations,
        });
    }
);

/**
 * Get all messages belonging to a conversation.
 * Requires authenticated owner, admin/manager, or verified guest token.
 */
export const getMessages = asyncHandler(async (req: Request, res: Response) => {
    const { conversationId } = req.params;
    const verifiedGuestId = req.userId ? undefined : resolveVerifiedGuestId(req);

    if (!req.userId && !verifiedGuestId) {
        throw new AppError('Authentication or a valid guest session token is required.', 401);
    }

    const messages = await ChatService.getMessages({
        conversationId,
        guestId: verifiedGuestId,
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
 * Requires authenticated owner, admin/manager, or verified guest token.
 */
export const markAsRead = asyncHandler(async (req: Request, res: Response) => {
    const { conversationId } = req.params;
    const verifiedGuestId = req.userId ? undefined : resolveVerifiedGuestId(req);

    if (!req.userId && !verifiedGuestId) {
        throw new AppError('Authentication or a valid guest session token is required.', 401);
    }

    const conversation = await ChatService.markAsRead({
        conversationId,
        guestId: verifiedGuestId,
        userId: req.userId,
        role: req.role,
    });

    return res.status(200).json({
        success: true,
        conversation,
    });
});

export const updateConversationStatus = asyncHandler(async (req: Request, res: Response) => {
    const { conversationId } = req.params;
    const { status } = req.body;
    const conversation = await ChatService.updateConversationStatus({
        conversationId,
        status,
    });
    return res.status(200).json({
        success: true,
        conversation,
    });
});

export const deleteConversation = asyncHandler(async (req: Request, res: Response) => {
    const { conversationId } = req.params;
    const result = await ChatService.deleteConversation({ conversationId });
    return res.status(200).json({
        success: true,
        message: 'Conversation deleted successfully.',
        conversationId: result.conversationId,
    });
});

export const uploadChatImage = asyncHandler(async (req: Request, res: Response) => {
    const verifiedGuestId = req.userId ? undefined : resolveVerifiedGuestId(req);
    if (!req.userId && !verifiedGuestId) {
        throw new AppError('Authentication or a valid guest session token is required to upload images.', 401);
    }

    const file = req.file;
    if (!file || !file.buffer) {
        throw new AppError('Image file is required.', 400);
    }

    if (!file.mimetype.startsWith('image/') || !isValidImageBuffer(file.buffer)) {
        throw new AppError('Invalid image file. Only valid JPEG, PNG, WebP, or GIF images are allowed.', 400);
    }

    const result = await uploadToCloudinary(file.buffer, 'chat', {
        transformation: [{ width: 1200, crop: 'limit', quality: 'auto' }],
    });

    return res.status(200).json({
        success: true,
        imageUrl: result.secure_url,
    });
});
