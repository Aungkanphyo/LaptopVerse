export type ProductType = 'laptop' | 'accessory';

export type StockStatus = 'in_stock' | 'low_stock' | 'out_of_stock';

export interface IProductSpec {
    label: string;
    value: string;
}

export interface IBrandItem {
    _id: string;
    name: string;
    description?: string;
    isActive: boolean;
    createdAt?: string;
    updatedAt?: string;
}

export interface ICategoryItem {
    _id: string;
    name: string;
    slug?: string;
    description?: string;
    productType?: ProductType;
    isActive: boolean;
    createdAt?: string;
    updatedAt?: string;
}

export interface ICategoryQueryParams {
    productType?: ProductType;
}

export interface IProductImage {
    public_id: string;
    url: string;
    _id?: string;
};

export interface IReview {
    user: string;
    name: string;
    rating: number;
    comment: string;
    _id?: string;
    createdAt?: string;
}

export interface IReviewResponse {
    success: boolean;
    message: string;
}

export interface IProduct {
    _id: string;
    name: string;
    description: string;
    price: number;
    productType?: ProductType;
    category: string | { _id: string; name: string; productType?: ProductType } | null;
    brand: string | { _id: string; name: string } | null;
    stock: number;

    // Laptop-specific specs (optional for accessories)
    processor?: string;
    ram?: string;
    storage?: string;
    screenSize?: number;

    // Flexible specs (primarily for accessories)
    specs?: IProductSpec[];

    ratings: number;
    numOfReviews: number;
    images: IProductImage[];
    reviews?: IReview[];
    user: string; // Creator ID
    createdAt: string;
    updatedAt: string;
}

export interface IProductStats {
    totalProducts: number;
    inStock: number;
    lowStock: number;
    outOfStock: number;
    lowStockThreshold?: number;
    laptopCount: number;
    accessoryCount: number;
}

export interface IProductResponse {
    success: boolean;
    count: number;
    total: number;
    page?: number;
    limit?: number;
    totalPages?: number;
    products: IProduct[];
}

export interface ISingleProductResponse {
    success: boolean;
    product: IProduct;
}

export interface IProductQueryParams {
    keyword?: string;
    productType?: ProductType;
    stockStatus?: StockStatus;
    category?: string;
    brand?: string;
    page?: number;
    limit?: number;
    'price[gte]'?: number;
    'price[lte]'?: number;
    sort?: string;
}