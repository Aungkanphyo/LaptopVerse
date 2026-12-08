import mongoose, { Document, Model, Schema } from "mongoose";

export type ProductType = 'laptop' | 'accessory';

export interface ISpecItem {
    label: string; // e.g., "Connectivity", "DPI", "Wattage"
    value: string; // e.g., "Bluetooth 5.0 / 2.4GHz", "8000 DPI", "65W GaN"
}

interface IReview {
    _id?: mongoose.Types.ObjectId;
    user: mongoose.Types.ObjectId; // Review user ID
    name: string;
    rating: number; // 1 to 5
    comment: string;
}

export interface IImage {
    public_id: string; // Cloudinary ID
    url: string; // Image url
}

// Main Product Document Interface
export interface IProductDocument extends Document {
    name: string;
    description: string;
    price: number;
    images: IImage[];
    productType: ProductType;
    category: mongoose.Types.ObjectId;
    brand: mongoose.Types.ObjectId;
    stock: number;

    // Laptop-specific specs (required when productType === 'laptop')
    processor?: string; // e.g., Intel Core i7, AMD Ryzen 7
    ram?: string;       // e.g., 16GB DDR4
    storage?: string;   // e.g., 512GB SSD
    screenSize?: number; // e.g., 15.6 (inches)

    // Flexible key-value specs (primarily for accessories, optional for laptops)
    specs: ISpecItem[];

    // User reviews
    reviews: IReview[];
    ratings: number; // Overall calculated rating (4.5, 5, etc.)
    numOfReviews: number; // Total number of reviews

    // Admin/Creator Info
    user: mongoose.Types.ObjectId; // Product create Admin/User ID

    // Timestamps
    createdAt: Date;
    updatedAt: Date;
}

const reviewSchema: Schema<IReview> = new Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    name: {
        type: String,
        required: true,
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
    },
    comment: {
        type: String,
        required: true,
    },
}, {
    timestamps: true,
});

const specItemSchema: Schema<ISpecItem> = new Schema(
    {
        label: {
            type: String,
            required: [true, 'Specification label is required'],
            trim: true,
            maxLength: [60, 'Specification label cannot exceed 60 characters'],
        },
        value: {
            type: String,
            required: [true, 'Specification value is required'],
            trim: true,
            maxLength: [150, 'Specification value cannot exceed 150 characters'],
        },
    },
    { _id: false }
);

const isLaptop = function (this: IProductDocument): boolean {
    return this.productType === 'laptop';
};

const productSchema = new mongoose.Schema<IProductDocument>({
    name: {
        type: String,
        required: [true, 'Please enter product name'],
        trim: true,
        maxLength: [100, 'Product name cannot exceed 100 characters'],
    },
    description: {
        type: String,
        required: [true, 'Please enter product description'],
    },
    price: {
        type: Number,
        required: [true, 'Please enter product price'],
        maxLength: [0, 'Product price cannot exceed 8 digits'],
    },
    images: [
        {
            public_id: { type: String, required: true },
            url: { type: String, required: true },
        }
    ],
    productType: {
        type: String,
        enum: ['laptop', 'accessory'],
        default: 'laptop',
        index: true,
    },
    category: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Category',
        required: [true, 'Please select a category for this product'],
    },
    brand: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Brand',
        required: [true, 'Please select a brand for this product'],
    },
    stock: {
        type: Number,
        required: [true, 'Please enter product stock quantity'],
        maxLength: [0, 'Stock cannot be negative'],
        default: 0,
    },

    // Laptop Specs (conditionally required)
    processor: {
        type: String,
        trim: true,
        required: [isLaptop, 'Please enter processor specification'],
    },
    ram: {
        type: String,
        trim: true,
        required: [isLaptop, 'Please enter RAM specification'],
    },
    storage: {
        type: String,
        trim: true,
        required: [isLaptop, 'Please enter storage specification'],
    },
    screenSize: {
        type: Number,
        min: [1, 'Screen size must be greater than 0'],
        required: [isLaptop, 'Please enter screen size'],
    },

    // Dynamic Key-Value Specs
    specs: {
        type: [specItemSchema],
        default: [],
    },

    // Review
    reviews: [reviewSchema],
    ratings: {
        type: Number,
        default: 0,
    },
    numOfReviews: {
        type: Number,
        default: 0,
    },

    // Creator(Admin/Manager)
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
}, {
    timestamps: true,
});

const Product: Model<IProductDocument> = mongoose.model('Product', productSchema);

export default Product;