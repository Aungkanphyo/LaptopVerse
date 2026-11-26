import { Router } from 'express';
import {
    getOrCreateConversation,
    getMessages,
    markAsRead,
    getAllConversations
} from '../controllers/chat.controller';
import { authorize, optionalAuth, protect } from '../middlewares/auth.middleware';

const router = Router();

// Optional Auth (Supports both Logged-in Users & Guests)
router.post(
    '/conversation',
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

export default router;