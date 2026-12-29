import mongoose from 'mongoose';
import { Inquiry } from '../models/inquiry.model';
import { IInquiryQueryFilters, InquiryStatus } from '../types/inquiry.types';
import { AppError } from '../utils/error.utils';
import { escapeRegex } from '../utils/apiFeatures.utils';
import { escapeHtml } from '../utils/emailTemplates';
import sendEmail from '../utils/sendEmail';

const VALID_FILTER_STATUSES: ReadonlySet<string> = new Set<InquiryStatus>([
    'pending',
    'read',
    'replied',
]);

interface CreateInquiryInput {
    name: string;
    email: string;
    message: string;
}

const assertValidInquiryId = (id: string): void => {
    if (!mongoose.isValidObjectId(id)) {
        throw new AppError('Invalid inquiry ID', 400);
    }
};

const buildReplyEmailHtml = (
    customerName: string,
    replyMessage: string,
    originalMessage: string
): string => {
    const safeName = escapeHtml(customerName);
    const safeReplyMessage = escapeHtml(replyMessage);
    const safeOriginalMessage = escapeHtml(originalMessage);

    return `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">
      <div style="background-color: #0f172a; color: #ffffff; padding: 20px; text-align: center;">
        <h2 style="margin: 0; font-size: 20px;">LaptopVerse Support</h2>
      </div>
      <div style="padding: 24px; background-color: #ffffff;">
        <p>Dear <strong>${safeName}</strong>,</p>
        <p>Thank you for reaching out to us. Here is our response regarding your inquiry:</p>

        <div style="background-color: #f8fafc; border-left: 4px solid #2563eb; padding: 16px; margin: 20px 0; border-radius: 4px;">
          <p style="margin: 0; white-space: pre-wrap; font-size: 14px; color: #1e293b;">${safeReplyMessage}</p>
        </div>

        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />

        <div style="font-size: 12px; color: #64748b;">
          <p style="margin-bottom: 4px;"><strong>Your Message:</strong></p>
          <blockquote style="margin: 0; padding-left: 10px; border-left: 2px solid #cbd5e1; font-style: italic;">
            "${safeOriginalMessage}"
          </blockquote>
        </div>
      </div>
      <div style="background-color: #f1f5f9; padding: 12px; text-align: center; font-size: 12px; color: #64748b;">
        &copy; ${new Date().getFullYear()} LaptopVerse. All rights reserved.
      </div>
    </div>
  `;
};

/**
 * Domain service for customer inquiries.
 *
 * Enforces a strict, system-driven status lifecycle to prevent human error:
 *   - `pending`: assigned automatically on public submission
 *   - `read`:    transitioned atomically from `pending` when an admin/manager views the inquiry
 *   - `replied`: transitioned exclusively after an email reply is successfully sent
 */
export class InquiryService {
    static async createInquiry({ name, email, message }: CreateInquiryInput) {
        return Inquiry.create({
            name,
            email,
            message,
        });
    }

    static async getInquiries({
        page = 1,
        limit = 10,
        status,
        search,
    }: IInquiryQueryFilters) {
        const safePage = Math.max(1, page);
        const safeLimit = Math.min(50, Math.max(1, limit));
        const skip = (safePage - 1) * safeLimit;

        const filter: Record<string, unknown> = {};

        if (status && status !== 'all' && VALID_FILTER_STATUSES.has(status)) {
            filter.status = status;
        }

        if (search && search.trim()) {
            const searchRegex = new RegExp(escapeRegex(search.trim().slice(0, 100)), 'i');
            filter.$or = [{ name: searchRegex }, { email: searchRegex }, { message: searchRegex }];
        }

        const [inquiries, total] = await Promise.all([
            Inquiry.find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(safeLimit)
                .lean()
                .exec(),
            Inquiry.countDocuments(filter),
        ]);

        const totalPages = Math.ceil(total / safeLimit);

        return {
            data: inquiries,
            pagination: {
                total,
                page: safePage,
                limit: safeLimit,
                totalPages,
                hasNextPage: safePage < totalPages,
                hasPrevPage: safePage > 1,
            },
        };
    }

    /**
     * Atomically transitions a `pending` inquiry to `read`.
     * Idempotent for already `read` or `replied` inquiries (never downgrades status).
     */
    static async markAsRead(id: string) {
        assertValidInquiryId(id);

        const transitionedInquiry = await Inquiry.findOneAndUpdate(
            { _id: id, status: 'pending' },
            { $set: { status: 'read' } },
            { returnDocument: 'after' }
        ).lean();

        if (transitionedInquiry) {
            return { inquiry: transitionedInquiry, transitioned: true };
        }

        const existingInquiry = await Inquiry.findById(id).lean();
        if (!existingInquiry) {
            throw new AppError('Inquiry not found', 404);
        }

        return { inquiry: existingInquiry, transitioned: false };
    }

    /**
     * Updates internal admin notes without touching inquiry status.
     */
    static async updateAdminNotes(id: string, adminNotes: string) {
        assertValidInquiryId(id);

        const inquiry = await Inquiry.findByIdAndUpdate(
            id,
            { $set: { adminNotes } },
            { returnDocument: 'after', runValidators: true }
        ).lean();

        if (!inquiry) {
            throw new AppError('Inquiry not found', 404);
        }

        return inquiry;
    }

    /**
     * Sends a reply email to the customer and transitions the inquiry to `replied`
     * only after email delivery succeeds.
     */
    static async replyToInquiry(id: string, replyMessage: string) {
        assertValidInquiryId(id);

        const trimmedReply = replyMessage.trim();
        if (!trimmedReply) {
            throw new AppError('Reply message cannot be empty', 400);
        }

        const inquiry = await Inquiry.findById(id);
        if (!inquiry) {
            throw new AppError('Inquiry not found', 404);
        }

        const emailHtml = buildReplyEmailHtml(inquiry.name, trimmedReply, inquiry.message);

        await sendEmail({
            email: inquiry.email,
            subject: 'Response to your inquiry - LaptopVerse',
            message: trimmedReply,
            html: emailHtml,
        });

        inquiry.status = 'replied';
        inquiry.replyMessage = trimmedReply;
        inquiry.repliedAt = new Date();
        await inquiry.save();

        return inquiry;
    }

    static async deleteInquiry(id: string) {
        assertValidInquiryId(id);

        const inquiry = await Inquiry.findByIdAndDelete(id).lean();
        if (!inquiry) {
            throw new AppError('Inquiry not found', 404);
        }

        return inquiry;
    }
}
