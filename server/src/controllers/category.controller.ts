import { NextFunction, Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { AppError } from '../utils/error.utils';
import * as categoryService from '../services/category.service';

/**
 * @desc    Create new category
 * @route   POST /api/v1/admin/categories
 * @access  Private (Admin)
 */
export const createCategory = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    if (!req.userId) {
        return next(new AppError('Creator ID missing.', 500));
    }

    const category = await categoryService.createCategory(req.body, req.userId.toString());

    res.locals.auditResourceId = category._id.toString();
    res.locals.auditTargetName = category.name;

    res.status(201).json({
        success: true,
        message: 'Category created successfully',
        category,
    });
});

/**
 * @desc    Get all active categories (Optional query: ?productType=laptop|accessory)
 * @route   GET /api/v1/categories
 * @access  Public
 */
export const getCategories = asyncHandler(async (req: Request, res: Response) => {
    const productType = req.query.productType as string | undefined;
    const categories = await categoryService.getActiveCategories(productType);

    res.status(200).json({
        success: true,
        count: categories.length,
        categories,
    });
});

/**
 * @desc    Get all categories for Admin (Includes inactive, optional ?productType=...)
 * @route   GET /api/v1/admin/categories
 * @access  Private (Admin)
 */
export const getAllCategoriesAdmin = asyncHandler(async (req: Request, res: Response) => {
    const productType = req.query.productType as string | undefined;
    const categories = await categoryService.getAllCategoriesAdmin(productType);

    res.status(200).json({
        success: true,
        count: categories.length,
        categories,
    });
});

/**
 * @desc    Update Category
 * @route   PUT /api/v1/admin/categories/:id
 * @access  Private (Admin)
 */
export const updateCategory = asyncHandler(async (req: Request, res: Response) => {
    const category = await categoryService.updateCategory(req.params.id, req.body);

    res.locals.auditTargetName = category.name;

    res.status(200).json({
        success: true,
        message: 'Category updated successfully',
        category,
    });
});

/**
 * @desc    Toggle Category Active Status (Soft Delete)
 * @route   PATCH /api/v1/admin/categories/:id/toggle-status
 * @access  Private (Admin)
 */
export const toggleCategoryStatus = asyncHandler(async (req: Request, res: Response) => {
    const category = await categoryService.toggleCategoryStatus(req.params.id);

    res.locals.auditTargetName = category.name;
    res.locals.auditDetails = {
        previousStatus: category.isActive ? 'inactive' : 'active',
        currentStatus: category.isActive ? 'active' : 'inactive',
    };

    res.status(200).json({
        success: true,
        message: `Category ${category.isActive ? 'activated' : 'deactivated'} successfully`,
        category,
    });
});