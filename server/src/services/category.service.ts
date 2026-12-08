import Category from '../models/category.model';
import Product, { ProductType } from '../models/product.model';
import { AppError } from '../utils/error.utils';

export interface CreateCategoryInput {
    name: string;
    description?: string;
    productType?: ProductType;
}

export interface UpdateCategoryInput {
    name?: string;
    description?: string;
    productType?: ProductType;
}

const VALID_PRODUCT_TYPES: ProductType[] = ['laptop', 'accessory'];

const escapeRegex = (value: string): string =>
    value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildProductTypeFilter = (productType?: string): Record<string, unknown> => {
    if (productType === 'laptop') {
        return { $or: [{ productType: 'laptop' }, { productType: { $exists: false } }] };
    }
    if (productType === 'accessory') {
        return { productType: 'accessory' };
    }
    return {};
};

function assertValidProductType(productType: string): asserts productType is ProductType {
    if (!VALID_PRODUCT_TYPES.includes(productType as ProductType)) {
        throw new AppError('Invalid productType. Must be "laptop" or "accessory".', 400);
    }
};

export const createCategory = async (input: CreateCategoryInput, userId: string) => {
    const trimmedName = input.name?.trim();
    if (!trimmedName) {
        throw new AppError('Please enter category name', 400);
    }

    const productType: ProductType = input.productType || 'laptop';
    assertValidProductType(productType);

    const existingCategory = await Category.findOne({
        name: { $regex: `^${escapeRegex(trimmedName)}$`, $options: 'i' },
    });

    if (existingCategory) {
        throw new AppError('Category with this name already exists', 400);
    }

    return Category.create({
        name: trimmedName,
        description: input.description?.trim(),
        productType,
        user: userId,
    });
};

export const getActiveCategories = async (productType?: string) => {
    const filter = {
        isActive: true,
        ...buildProductTypeFilter(productType),
    };

    const categories = await Category.find(filter)
        .select('name slug description productType')
        .sort({ name: 1 })
        .lean();

    // Ensure legacy documents without productType default to 'laptop'
    return categories.map((cat) => ({
        ...cat,
        productType: (cat.productType || 'laptop') as ProductType,
    }));
};

export const getAllCategoriesAdmin = async (productType?: string) => {
    const filter = buildProductTypeFilter(productType);

    const categories = await Category.find(filter)
        .sort({ createdAt: -1 })
        .lean();

    return categories.map((cat) => ({
        ...cat,
        productType: (cat.productType || 'laptop') as ProductType,
    }));
};

export const updateCategory = async (categoryId: string, input: UpdateCategoryInput) => {
    const category = await Category.findById(categoryId);
    if (!category) {
        throw new AppError('Category not found', 404);
    }

    if (input.name !== undefined) {
        const trimmedName = input.name.trim();
        if (!trimmedName) {
            throw new AppError('Category name cannot be empty', 400);
        }

        const duplicate = await Category.findOne({
            _id: { $ne: category._id },
            name: { $regex: `^${escapeRegex(trimmedName)}$`, $options: 'i' },
        });
        if (duplicate) {
            throw new AppError('Category with this name already exists', 400);
        }

        category.name = trimmedName;
    }

    if (input.description !== undefined) {
        category.description = input.description.trim();
    }

    if (input.productType !== undefined) {
        assertValidProductType(input.productType);
        const currentType: ProductType = category.productType || 'laptop';

        if (input.productType !== currentType) {
            const hasAssignedProducts = await Product.exists({ category: category._id });
            if (hasAssignedProducts) {
                throw new AppError(
                    'Cannot change category type while products are still assigned to this category.',
                    400
                );
            }
            category.productType = input.productType;
        }
    }

    await category.save();
    return category;
};

export const toggleCategoryStatus = async (categoryId: string) => {
    const category = await Category.findById(categoryId);
    if (!category) {
        throw new AppError('Category not found', 404);
    }

    category.isActive = !category.isActive;
    await category.save();
    return category;
};