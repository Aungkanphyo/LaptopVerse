import { Router } from 'express';
import {
  createInquiry,
  getInquiries,
  updateInquiryStatus,
  deleteInquiry,
  replyInquiry,
} from '../controllers/inquiry.controller';
import { protect, authorize } from '../middlewares/auth.middleware';
import { inquiryLimiter } from '../middlewares/rateLimiter.middleware';
import { createInquirySchema, validate, ValidationSource } from '../middlewares/validation';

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
router.patch('/:id', updateInquiryStatus);
router.post('/:id/reply', replyInquiry);
router.delete('/:id', authorize('admin'), deleteInquiry);

export default router;