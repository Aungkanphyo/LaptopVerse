import mongoose from 'mongoose';
import Product, { IImage, ISpecItem, ProductType } from '../models/product.model';
import Brand from '../models/brand.model';
import Category from '../models/category.model';
import { AppError } from '../utils/error.utils';
import { deleteFromCloudinary, uploadToCloudinary } from '../config/cloudinary.config';
import { APIFeatures, escapeRegex } from '../utils/apiFeatures.utils';
import {
    LOW_STOCK_THRESHOLD,
    VALID_STOCK_STATUSES,
    buildStockStatusFilter,
    type StockStatusFilter,
} from '../constants/inventory.constants';

export interface CreateProductInput {
    name: string;
    description: string;
    price: number;
    category: string;
    brand: string;
    stock: number;
    productType?: ProductType;
    processor?: string;
    ram?: string;
    storage?: string;
    screenSize?: number;
    specs?: ISpecItem[];
}

export interface UpdateProductInput extends Partial<CreateProductInput> {
    imagesToDelete?: string[];
}

export interface CreateReviewInput {
    productId: string;
    userId: string;
    userName: string;
    rating: number;
    comment: string;
}

const calculateAverageRating = (reviews: { rating: number }[]): number => {
    if (reviews.length === 0) return 0;
    const total = reviews.reduce((acc, item) => acc + item.rating, 0);
    return Math.round((total / reviews.length) * 10) / 10;
};

const assertCategoryMatchesProductType = async (
    categoryId: string,
    productType: ProductType
): Promise<void> => {
    const category = await Category.findById(categoryId).select('productType');
    if (!category) {
        throw new AppError('Selected category not found.', 404);
    }

    const categoryType: ProductType = category.productType || 'laptop';
    if (categoryType !== productType) {
        throw new AppError(
            `Selected category belongs to "${categoryType}" and cannot be used for "${productType}".`,
            400
        );
    }
};

export const createProduct = async (
    input: CreateProductInput,
    userId: string,
    files?: Express.Multer.File[]
) => {
    const productType: ProductType = input.productType || 'laptop';

    await assertCategoryMatchesProductType(input.category, productType);

    let imageUrls: IImage[] = [];
    if (files && files.length > 0) {
        imageUrls = await Promise.all(
            files.map((file) => uploadToCloudinary(file.buffer, 'products'))
        );
    }

    const productPayload = {
        name: input.name,
        description: input.description,
        price: input.price,
        category: input.category,
        brand: input.brand,
        stock: input.stock,
        productType,
        specs: input.specs ?? [],
        user: userId,
        images: imageUrls,
        ...(productType === 'laptop'
            ? {
                processor: input.processor,
                ram: input.ram,
                storage: input.storage,
                screenSize: input.screenSize,
            }
            : {}),
    };

    return Product.create(productPayload);
};

export const updateProduct = async (
    productId: string,
    input: UpdateProductInput,
    files?: Express.Multer.File[]
) => {
    const product = await Product.findById(productId);
    if (!product) {
        throw new AppError(`Product not found with ID: ${productId}`, 404);
    }

    const nextProductType: ProductType = input.productType ?? product.productType ?? 'laptop';
    const nextCategoryId = input.category ?? product.category.toString();

    if (input.category || input.productType) {
        await assertCategoryMatchesProductType(nextCategoryId, nextProductType);
    }

    // Handle image deletions & new uploads (verify ownership so arbitrary Cloudinary assets cannot be deleted)
    let currentImages = [...product.images];

    if (input.imagesToDelete && input.imagesToDelete.length > 0) {
        const ownedPublicIds = new Set(product.images.map((img) => img.public_id));
        const verifiedToDelete = input.imagesToDelete.filter((publicId) =>
            ownedPublicIds.has(publicId)
        );

        if (verifiedToDelete.length > 0) {
            await Promise.all(
                verifiedToDelete.map((publicId) => deleteFromCloudinary(publicId))
            );
            const deleteSet = new Set(verifiedToDelete);
            currentImages = currentImages.filter((img) => !deleteSet.has(img.public_id));
        }
    }

    if (files && files.length > 0) {
        const newImages = await Promise.all(
            files.map((file) => uploadToCloudinary(file.buffer, 'products'))
        );
        currentImages = [...currentImages, ...newImages];
    }

    // Apply scalar updates onto the document so conditional Mongoose validators work accurately
    if (input.name !== undefined) product.name = input.name;
    if (input.description !== undefined) product.description = input.description;
    if (input.price !== undefined) product.price = input.price;
    if (input.stock !== undefined) product.stock = input.stock;
    if (input.category !== undefined) {
        product.category = new mongoose.Types.ObjectId(input.category);
    }
    if (input.brand !== undefined) {
        product.brand = new mongoose.Types.ObjectId(input.brand);
    }
    if (input.specs !== undefined) product.specs = input.specs;

    product.productType = nextProductType;
    product.images = currentImages;

    if (nextProductType === 'laptop') {
        if (input.processor !== undefined) product.processor = input.processor;
        if (input.ram !== undefined) product.ram = input.ram;
        if (input.storage !== undefined) product.storage = input.storage;
        if (input.screenSize !== undefined) product.screenSize = input.screenSize;
    } else {
        // Clear laptop-only specs when switched to accessory
        product.processor = undefined;
        product.ram = undefined;
        product.storage = undefined;
        product.screenSize = undefined;
    }

    await product.save();
    await product.populate([
        { path: 'category', select: 'name productType' },
        { path: 'brand', select: 'name' },
    ]);

    return product;
};

export const deleteProduct = async (productId: string): Promise<void> => {
    const product = await Product.findById(productId);
    if (!product) {
        throw new AppError(`Product not found with ID: ${productId}`, 404);
    }

    if (product.images && product.images.length > 0) {
        await Promise.all(
            product.images.map((image) => deleteFromCloudinary(image.public_id))
        );
    }

    await product.deleteOne();
};

export interface ProductVisibilityOptions {
    includeOutOfStock?: boolean;
}

export type { StockStatusFilter };

const URGENCY_SORT_STATUSES = new Set<StockStatusFilter>(['low_stock']);

const stripStockQueryParams = (query: Record<string, any>): Record<string, any> => {
    const sanitized: Record<string, any> = {};

    for (const [key, value] of Object.entries(query)) {
        if (key === 'stock' || key === 'stockStatus' || key.startsWith('stock[')) {
            continue;
        }
        sanitized[key] = value;
    }

    return sanitized;
};

const PRODUCT_FILTER_FIELDS = [
    'category',
    'brand',
    'price',
    'stock',
    'screenSize',
    'ratings',
    'ram',
    'storage',
    'processor',
];

const PRODUCT_SORT_FIELDS = ['price', 'ratings', 'createdAt', 'name', 'stock', 'numOfReviews'];

export const getAllProducts = async (
    rawQuery: Record<string, any>,
    options: ProductVisibilityOptions = {}
) => {
    const { includeOutOfStock = false } = options;
    const page = Math.max(1, parseInt(rawQuery.page as string, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(rawQuery.limit as string, 10) || 10));

    // Handle productType & stockStatus filters separately so legacy docs without productType still count as laptops
    const { productType, stockStatus, ...rawRestQuery } = rawQuery;
    const normalizedStockStatus =
        includeOutOfStock &&
        typeof stockStatus === 'string' &&
        VALID_STOCK_STATUSES.has(stockStatus as StockStatusFilter)
            ? (stockStatus as StockStatusFilter)
            : undefined;

    const shouldStripStockParams = !includeOutOfStock || Boolean(normalizedStockStatus);
    const restQuery = shouldStripStockParams ? stripStockQueryParams(rawRestQuery) : rawRestQuery;
    const baseFilter: Record<string, any> = {};

    if (!includeOutOfStock) {
        baseFilter.stock = { $gt: 0 };
    } else if (normalizedStockStatus) {
        baseFilter.stock = buildStockStatusFilter(normalizedStockStatus);
    }

    // Default to ascending stock order for restock-focused views when no explicit sort is requested
    const effectiveQuery =
        normalizedStockStatus &&
        URGENCY_SORT_STATUSES.has(normalizedStockStatus) &&
        !(typeof restQuery.sort === 'string' && restQuery.sort.trim())
            ? { ...restQuery, sort: 'stock,-createdAt' }
            : restQuery;

    if (productType === 'laptop') {
        baseFilter.$and = [
            { $or: [{ productType: 'laptop' }, { productType: { $exists: false } }] },
        ];
    } else if (productType === 'accessory') {
        baseFilter.productType = 'accessory';
    }

    const extraConditions: Record<string, any>[] = [];
    const rawKeyword = typeof restQuery.keyword === 'string' ? restQuery.keyword.trim() : '';

    if (rawKeyword) {
        const keywordRegex = new RegExp(escapeRegex(rawKeyword), 'i');
        const [matchingBrands, matchingCategories] = await Promise.all([
            Brand.find({ name: keywordRegex }).select('_id'),
            Category.find({ name: keywordRegex }).select('_id'),
        ]);

        if (matchingBrands.length > 0) {
            extraConditions.push({ brand: { $in: matchingBrands.map((b) => b._id) } });
        }

        if (matchingCategories.length > 0) {
            extraConditions.push({ category: { $in: matchingCategories.map((c) => c._id) } });
        }
    }

    const features = new APIFeatures(Product.find(baseFilter), effectiveQuery)
        .search(['name', 'description'], extraConditions)
        .filter({
            allowedFields: shouldStripStockParams
                ? PRODUCT_FILTER_FIELDS.filter((f) => f !== 'stock')
                : PRODUCT_FILTER_FIELDS,
        });

    const totalDocs = await features.query.clone().countDocuments();

    const products = await features
        .sort(PRODUCT_SORT_FIELDS)
        .paginate()
        .query
        .populate('category', 'name productType')
        .populate('brand', 'name');

    return {
        count: products.length,
        total: totalDocs,
        page,
        limit,
        totalPages: Math.ceil(totalDocs / limit),
        products,
    };
};

export const getProductStats = async () => {
    const [totalProducts, inStock, lowStock, outOfStock, laptopCount, accessoryCount] =
        await Promise.all([
            Product.countDocuments(),
            Product.countDocuments({ stock: { $gt: LOW_STOCK_THRESHOLD } }),
            Product.countDocuments({ stock: { $gt: 0, $lte: LOW_STOCK_THRESHOLD } }),
            Product.countDocuments({ stock: { $lte: 0 } }),
            Product.countDocuments({
                $or: [{ productType: 'laptop' }, { productType: { $exists: false } }],
            }),
            Product.countDocuments({ productType: 'accessory' }),
        ]);

    return {
        totalProducts,
        inStock,
        lowStock,
        outOfStock,
        lowStockThreshold: LOW_STOCK_THRESHOLD,
        laptopCount,
        accessoryCount,
    };
};

export const getSingleProduct = async (
    productId: string,
    options: ProductVisibilityOptions = {}
) => {
    const { includeOutOfStock = false } = options;
    const product = await Product.findById(productId)
        .select('+reviews')
        .populate('category', 'name productType')
        .populate('brand', 'name');

    if (!product || (!includeOutOfStock && product.stock <= 0)) {
        throw new AppError(`Product not found with ID: ${productId}`, 404);
    }

    return product;
};

export const upsertProductReview = async (input: CreateReviewInput): Promise<void> => {
    if (!mongoose.Types.ObjectId.isValid(input.productId)) {
        throw new AppError('Invalid product ID format', 400);
    }

    if (!Number.isFinite(input.rating) || input.rating < 1 || input.rating > 5) {
        throw new AppError('Rating must be a number between 1 and 5.', 400);
    }

    const comment = typeof input.comment === 'string' ? input.comment.trim() : '';
    if (!comment || comment.length > 1000) {
        throw new AppError('Review comment must be between 1 and 1000 characters.', 400);
    }

    const normalizedRating = Math.round(input.rating * 10) / 10;

    const product = await Product.findById(input.productId);
    if (!product) {
        throw new AppError('Product not found', 404);
    }

    const existingReview = product.reviews.find(
        (rev) => rev.user.toString() === input.userId
    );

    if (existingReview) {
        existingReview.rating = normalizedRating;
        existingReview.comment = comment;
    } else {
        product.reviews.push({
            user: new mongoose.Types.ObjectId(input.userId),
            name: input.userName,
            rating: normalizedRating,
            comment,
        });
        product.numOfReviews = product.reviews.length;
    }

    product.ratings = calculateAverageRating(product.reviews);
    await product.save({ validateBeforeSave: false });
};

export const getProductReviews = async (productId: string) => {
    const product = await Product.findById(productId).select('reviews');
    if (!product) {
        throw new AppError('Product not found', 404);
    }

    return product.reviews;
};

export const deleteProductReview = async (
    productId: string,
    reviewId: string,
    currentUserId?: string,
    currentUserRole?: string
): Promise<void> => {
    const product = await Product.findById(productId);
    if (!product) {
        throw new AppError('Product not found', 404);
    }

    const reviewToDelete = product.reviews.find(
        (rev) => rev._id?.toString() === reviewId
    );
    if (!reviewToDelete) {
        throw new AppError('Review not found or already deleted', 404);
    }

    const isOwner = reviewToDelete.user.toString() === currentUserId;
    const isAdmin = currentUserRole === 'admin';
    if (!isOwner && !isAdmin) {
        throw new AppError('Unauthorized to delete this review', 403);
    }

    const updatedReviews = product.reviews.filter(
        (rev) => rev._id?.toString() !== reviewId
    );

    await Product.findByIdAndUpdate(
        productId,
        {
            reviews: updatedReviews,
            ratings: calculateAverageRating(updatedReviews),
            numOfReviews: updatedReviews.length,
        },
        { returnDocument: 'after' }
    );
};