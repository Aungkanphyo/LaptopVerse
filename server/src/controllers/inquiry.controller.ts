import { Request, Response } from 'express';
import { InquiryStatus } from '../types/inquiry.types';
import { InquiryService } from '../services/inquiry.service';
import { asyncHandler } from '../utils/asyncHandler';

// @desc    Submit a new contact inquiry (Public)
// @route   POST /api/v1/inquiries
export const createInquiry = asyncHandler(async (req: Request, res: Response) => {
  const { name, email, message } = req.body;

  const inquiry = await InquiryService.createInquiry({ name, email, message });

  res.status(201).json({
    success: true,
    message: 'Send message successfully. We will get back to you soon.',
    data: inquiry,
  });
});

// @desc    Get paginated inquiries with status filter and search (Admin/Manager)
// @route   GET /api/v1/inquiries
export const getInquiries = asyncHandler(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string, 10) || 1;
  const limit = parseInt(req.query.limit as string, 10) || 10;
  const status = req.query.status as InquiryStatus | 'all' | undefined;
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;

  const result = await InquiryService.getInquiries({
    page,
    limit,
    status,
    search,
  });

  res.status(200).json({
    success: true,
    data: result.data,
    pagination: result.pagination,
  });
});

// @desc    Automatically mark a pending inquiry as read when opened (Admin/Manager)
// @route   PATCH /api/v1/inquiries/:id/read
export const markInquiryAsRead = asyncHandler(async (req: Request, res: Response) => {
  const { inquiry } = await InquiryService.markAsRead(req.params.id);

  res.status(200).json({
    success: true,
    message: 'Inquiry marked as read',
    data: inquiry,
  });
});

// @desc    Update internal admin notes for an inquiry (Admin/Manager)
// @route   PATCH /api/v1/inquiries/:id/notes
export const updateInquiryNotes = asyncHandler(async (req: Request, res: Response) => {
  const inquiry = await InquiryService.updateAdminNotes(req.params.id, req.body.adminNotes);

  res.status(200).json({
    success: true,
    message: 'Admin notes saved successfully',
    data: inquiry,
  });
});

// @desc    Send email reply to user inquiry and mark as replied (Admin/Manager)
// @route   POST /api/v1/inquiries/:id/reply
export const replyInquiry = asyncHandler(async (req: Request, res: Response) => {
  const inquiry = await InquiryService.replyToInquiry(req.params.id, req.body.replyMessage);

  res.status(200).json({
    success: true,
    message: 'Reply sent successfully via email',
    data: inquiry,
  });
});

// @desc    Delete inquiry (Admin)
// @route   DELETE /api/v1/inquiries/:id
export const deleteInquiry = asyncHandler(async (req: Request, res: Response) => {
  await InquiryService.deleteInquiry(req.params.id);

  res.status(200).json({
    success: true,
    message: 'Inquiry deleted successfully',
  });
});
