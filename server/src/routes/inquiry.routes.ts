import { Router } from 'express';
import {
  createInquiry,
  getInquiries,
  markInquiryAsRead,
  updateInquiryNotes,
  deleteInquiry,
  replyInquiry,
} from '../controllers/inquiry.controller';
import { protect, authorize } from '../middlewares/auth.middleware';
import { inquiryLimiter } from '../middlewares/rateLimiter.middleware';
import {
  createInquirySchema,
  updateInquiryNotesSchema,
  replyInquirySchema,
  validate,
  ValidationSource,
} from '../middlewares/validation';

const router = Router();

// Public route for form submission
router.post(
  '/',
  inquiryLimiter,
  validate(createInquirySchema, ValidationSource.BODY),
  createInquiry
);

// Protected Admin / Manager routes
router.use(protect, authorize('admin', 'manager'));

router.get('/', getInquiries);
router.patch('/:id/read', markInquiryAsRead);
router.patch(
  '/:id/notes',
  validate(updateInquiryNotesSchema, ValidationSource.BODY),
  updateInquiryNotes
);
router.post(
  '/:id/reply',
  validate(replyInquirySchema, ValidationSource.BODY),
  replyInquiry
);
router.delete('/:id', authorize('admin'), deleteInquiry);

export default router;
