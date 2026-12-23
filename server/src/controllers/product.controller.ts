import { NextFunction, Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/error.utils";
import * as productService from "../services/product.service";

/**
 * @desc Create new product (Laptop or Accessory)
 * @route POST /api/v1/products/admin
 * @access Private (Admin, Manager)
 */
export const createNewProduct = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    if (!req.userId) {
        return next(new AppError('Creator ID missing.', 500));
    }

    const files = Array.isArray(req.files) ? (req.files as Express.Multer.File[]) : undefined;
    const product = await productService.createProduct(req.body, req.userId, files);

    res.status(201).json({
        success: true,
        message: 'Product created successfully.',
        product,
    });
});

/**
 * @desc Update Product
 * @route PUT /api/v1/products/admin/:id
 * @access Private (Admin, Manager)
 */
export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
    const files = Array.isArray(req.files) ? (req.files as Express.Multer.File[]) : undefined;
    const product = await productService.updateProduct(req.params.id, req.body, files);

    res.status(200).json({
        success: true,
        message: 'Product updated successfully.',
        product,
    });
});

/**
 * @desc Delete Product
 * @route DELETE /api/v1/products/admin/:id
 * @access Private (Admin, Manager)
 */
export const deleteProduct = asyncHandler(async (req: Request, res: Response) => {
    await productService.deleteProduct(req.params.id);

    res.status(200).json({
        success: true,
        message: 'Product deleted successfully.',
    });
});

/**
 * @desc View all in-stock products for customers (Filter by productType, category, brand, search, pagination)
 * @route GET /api/v1/products
 * @access Public
 */
export const getAllProducts = asyncHandler(async (req: Request, res: Response) => {
    const result = await productService.getAllProducts(req.query, {
        includeOutOfStock: false,
    });

    res.status(200).json({
        success: true,
        ...result,
    });
});

/**
 * @desc View all products including out-of-stock (Admin/Manager)
 * @route GET /api/v1/products/admin
 * @access Private (Admin, Manager)
 */
export const getAllProductsAdmin = asyncHandler(async (req: Request, res: Response) => {
    const result = await productService.getAllProducts(req.query, {
        includeOutOfStock: true,
    });

    res.status(200).json({
        success: true,
        ...result,
    });
});

/**
 * @desc Get overall product statistics
 * @route GET /api/v1/products/admin/stats
 * @access Private (Admin, Manager)
 */
export const getProductStats = asyncHandler(async (_req: Request, res: Response) => {
    const stats = await productService.getProductStats();

    res.status(200).json({
        success: true,
        stats,
    });
});

/**
 * @desc Viewing a single in-stock product (Public)
 * @route GET /api/v1/products/:id
 * @access Public
 */
export const getSingleProduct = asyncHandler(async (req: Request, res: Response) => {
    const product = await productService.getSingleProduct(req.params.id, {
        includeOutOfStock: false,
    });

    res.status(200).json({
        success: true,
        product,
    });
});

/**
 * @desc Viewing a single product including out-of-stock (Admin/Manager)
 * @route GET /api/v1/products/admin/:id
 * @access Private (Admin, Manager)
 */
export const getSingleProductAdmin = asyncHandler(async (req: Request, res: Response) => {
    const product = await productService.getSingleProduct(req.params.id, {
        includeOutOfStock: true,
    });

    res.status(200).json({
        success: true,
        product,
    });
});

/**
 * @desc Create or Update Product Review
 * @route PUT /api/v1/products/review
 * @access Private (User)
 */
export const createProductReview = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    if (!req.userId) {
        return next(new AppError('User not authenticated', 401));
    }

    const { rating, comment, productId } = req.body;

    await productService.upsertProductReview({
        productId,
        userId: req.userId.toString(),
        userName: req.user?.fullName || 'Anonymous User',
        rating: Number(rating),
        comment,
    });

    res.status(200).json({
        success: true,
        message: 'Review added successfully.',
    });
});

/**
 * @desc Get All Reviews of a Single Product
 * @route GET /api/v1/products/reviews
 * @access Public
 */
export const getProductReviews = asyncHandler(async (req: Request, res: Response) => {
    const reviews = await productService.getProductReviews(req.query.id as string);

    res.status(200).json({
        success: true,
        reviews,
    });
});

/**
 * @desc Delete Review
 * @route DELETE /api/v1/products/reviews
 * @access Private (User/Admin)
 */
export const deleteReview = asyncHandler(async (req: Request, res: Response) => {
    await productService.deleteProductReview(
        req.query.productId as string,
        req.query.id as string,
        req.userId?.toString(),
        req.user?.role
    );

    res.status(200).json({
        success: true,
        message: 'Review deleted successfully.',
    });
});