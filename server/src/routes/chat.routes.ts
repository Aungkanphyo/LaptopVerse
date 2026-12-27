import { Router } from 'express';
import {
    getOrCreateConversation,
    getMessages,
    markAsRead,
    getAllConversations,
    updateConversationStatus,
    deleteConversation,
    uploadChatImage
} from '../controllers/chat.controller';
import { authorize, optionalAuth, protect } from '../middlewares/auth.middleware';
import { upload } from '../middlewares/upload.middleware';
import { chatConversationLimiter, uploadImageLimiter } from '../middlewares/rateLimiter.middleware';

const router = Router();

// Optional Auth (Supports both Logged-in Users & Server-Signed Guests)
router.post(
    '/conversation',
    chatConversationLimiter,
    optionalAuth,
    getOrCreateConversation
);

// GET /api/v1/chat/conversations
router.get(
    '/conversations',
    protect,
    authorize('admin', 'manager'),
    getAllConversations
);

// Conversation owner or admin/manager can access messages.
router.get(
    '/conversation/:conversationId/messages',
    optionalAuth,
    getMessages
);

// Conversation owner or admin/manager can mark messages as read
router.patch(
    '/conversation/:conversationId/read',
    optionalAuth,
    markAsRead
);

router.patch(
    '/conversation/:conversationId/status',
    protect,
    authorize('admin', 'manager'),
    updateConversationStatus
);

router.delete(
    '/conversation/:conversationId',
    protect,
    authorize('admin', 'manager'),
    deleteConversation
);

router.post(
    '/upload-image',
    uploadImageLimiter,
    optionalAuth,
    upload.single('image'),
    uploadChatImage
);

export default router;