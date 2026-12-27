import { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import Guide from '../models/guide.model';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/error.utils';
import { deleteFromCloudinary, uploadToCloudinary } from '../config/cloudinary.config';
import { isValidImageBuffer } from '../middlewares/upload.middleware';

const MAX_LIMIT = 100;

export const getPublishedGuides = asyncHandler(async (_req: Request, res: Response) => {
    const guides = await Guide.find({ isPublished: true }).sort({ createdAt: -1 }).lean();
    res.status(200).json({ success: true, count: guides.length, guides });
});

export const getGuideBySlug = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const slug = typeof req.params.slug === 'string' ? req.params.slug.trim() : '';
    const guide = await Guide.findOne({ slug, isPublished: true });
    if (!guide) return next(new AppError('Guide not found', 404));
    res.status(200).json({ success: true, guide });
});

export const getGuideByIdAdmin = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return next(new AppError('Invalid Guide ID format', 400));
    }
    const guide = await Guide.findById(id)
        .select('title summary content category readTime image isPublished createdAt')
        .lean();
    if (!guide) {
        return next(new AppError('Guide not found', 404));
    }
    res.status(200).json({
        success: true,
        guide,
    });
});

export const getAllGuidesAdmin = asyncHandler(async (req: Request, res: Response) => {
    const { status, page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
    const limitNum = Math.min(MAX_LIMIT, Math.max(1, parseInt(limit as string, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const filter: Record<string, any> = {};
    if (status === 'published') {
        filter.isPublished = true;
    } else if (status === 'drafts' || status === 'draft') {
        filter.isPublished = false;
    }

    const [total, guides] = await Promise.all([
        Guide.countDocuments(filter),
        Guide.find(filter)
            .select('-content')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNum)
            .lean(),
    ]);

    res.status(200).json({
        success: true,
        count: guides.length,
        pagination: {
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum),
            limit: limitNum,
        },
        guides,
    });
});

export const createGuide = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const body = req.body || {};

    let imageData;
    if (req.file) {
        if (!isValidImageBuffer(req.file.buffer)) {
            return next(new AppError('Invalid image file: must be a valid JPEG, PNG, WebP, or GIF image.', 400));
        }
        imageData = await uploadToCloudinary(req.file.buffer, 'guides');
    }

    // Explicit field allowlist prevents mass assignment
    const guide = await Guide.create({
        title: typeof body.title === 'string' ? body.title.trim() : undefined,
        summary: typeof body.summary === 'string' ? body.summary.trim() : undefined,
        content: typeof body.content === 'string' ? body.content : undefined,
        category: typeof body.category === 'string' && body.category.trim() ? body.category.trim() : undefined,
        readTime: typeof body.readTime === 'string' && body.readTime.trim() ? body.readTime.trim() : undefined,
        isPublished: body.isPublished === 'true' || body.isPublished === true,
        image: imageData,
        user: req.userId,
    });

    res.locals.auditResourceId = guide._id.toString();
    res.locals.auditTargetName = guide.title;

    res.status(201).json({ success: true, message: 'Guide created successfully', guide });
});

export const updateGuide = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return next(new AppError('Invalid Guide ID format', 400));
    }

    const body = req.body || {};
    const guide = await Guide.findById(id);
    if (!guide) return next(new AppError('Guide not found', 404));

    const oldPublicId = guide.image?.public_id;
    let isImageChanged = false;

    if (req.file) {
        if (!isValidImageBuffer(req.file.buffer)) {
            return next(new AppError('Invalid image file: must be a valid JPEG, PNG, WebP, or GIF image.', 400));
        }
        guide.image = await uploadToCloudinary(req.file.buffer, 'guides');
        isImageChanged = true;
    } else if (body.removeImage === 'true') {
        guide.image = undefined;
        isImageChanged = true;
    }

    const updateableFields = ['title', 'category', 'readTime', 'summary', 'content'] as const;
    updateableFields.forEach((field) => {
        if (typeof body[field] === 'string') {
            (guide as any)[field] = field === 'content' ? body[field] : body[field].trim();
        }
    });

    if (body.isPublished !== undefined) {
        guide.isPublished = String(body.isPublished) === 'true';
    }

    const updatedGuide = await guide.save();

    if (isImageChanged && oldPublicId) {
        deleteFromCloudinary(oldPublicId).catch((err) => {
            console.error(`Cloudinary deletion failed for ID: ${oldPublicId}`, err);
        });
    }

    res.locals.auditTargetName = updatedGuide.title;

    res.status(200).json({
        success: true,
        message: 'Guide updated successfully',
        guide: updatedGuide,
    });
});

export const deleteGuide = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return next(new AppError('Invalid Guide ID format', 400));
    }

    const guide = await Guide.findByIdAndDelete(id);
    if (!guide) return next(new AppError('Guide not found', 404));
    if (guide.image?.public_id) {
        await deleteFromCloudinary(guide.image.public_id);
    }
    res.locals.auditTargetName = guide.title;

    res.status(200).json({ success: true, message: 'Guide deleted successfully' });
});
