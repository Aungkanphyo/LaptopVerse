import { NextFunction, Request, Response } from "express";
import { ZodError, ZodTypeAny, z } from "zod";

export enum ValidationSource {
    BODY = 'body',
    QUERY = 'query',
    PARAMS = 'params',
}

/**
 * --------------------------------------------------------------------------
 * Reusable Validation Middleware (Higher-Order Function)
 * --------------------------------------------------------------------------
 */
export const validate = (
    schema: ZodTypeAny,
    source: ValidationSource = ValidationSource.BODY
) => (req: Request, res: Response, next: NextFunction) => {

    let dataToValidate: any;

    switch (source) {
        case ValidationSource.BODY:
            dataToValidate = req.body;
            break;
        case ValidationSource.QUERY:
            dataToValidate = req.query;
            break;
        case ValidationSource.PARAMS:
            dataToValidate = req.params;
            break;
        default:
            dataToValidate = {};
    }

    try {
        // Validation and transformation with Zod
        const parsedData = schema.parse(dataToValidate);

        // Replacing the data in the request object with the sanitized data allows that data to be used subsequently in the controller
        switch (source) {
            case ValidationSource.BODY:
                req.body = parsedData;
                break;
            case ValidationSource.QUERY:
                req.query = parsedData as any;
                break;
            case ValidationSource.PARAMS:
                req.params = parsedData as any;
                break;
        }
        next();
    } catch (error) {
        if (error instanceof ZodError) {
            // Converting errors into a format that is easy for the frontend to understand
            const errors = error.issues.map((err) => ({
                field: err.path.join('.'),
                message: err.message,
            }));

            // 400 Bad Request with validation details
            res.status(400).json({
                message: 'Validation Error',
                errors
            });
            return;
        }
        next(error);
    };
}

/**
 * --------------------------------------------------------------------------
 * Auth Schemas
 * --------------------------------------------------------------------------
 */

// Shared Strong Password Rule
const strongPasswordSchema = z
    .string({ error: "Password is required" })
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password requires at least one uppercase letter")
    .regex(/[a-z]/, "Password requires at least one lowercase letter")
    .regex(/[0-9]/, "Password requires at least one number")
    .regex(/[^a-zA-Z0-9]/, "Password requires at least one symbol");

// Register Schema
export const registerSchema = z.object({
    fullName: z
        .string({ error: "Full name is required" })
        .min(2, "Full name must be at least 2 characters")
        .trim(),

    email: z
        .string({ error: "Email is required" })
        .trim()
        .toLowerCase()
        .pipe(z.email("Invalid email format")),

    password: strongPasswordSchema
});

// Forgot Password Schema
export const forgotPasswordSchema = z.object({
    email: z
        .string({ error: "Email is required" })
        .trim()
        .toLowerCase()
        .pipe(z.email("Invalid email format"))
});

// Reset Password Schema
export const resetPasswordSchema = z.object({
    password: strongPasswordSchema
});

// Login Schema
export const loginSchema = z.object({
    email: z
        .string({ error: "Email is required" })
        .trim()
        .toLowerCase()
        .pipe(z.email("Invalid email address")),

    password: z
        .string({ error: "Password is required" })
        .min(1, "Password is required"),
    // Not checking the password length during login is a security best practice (to prevent user enumeration).
    // However, you must check that the field is required.
});

// OTP Verification Schema
export const verifyOtpSchema = z.object({
    email: z
        .string({ error: "Email is required" })
        .email("Invalid email format")
        .trim()
        .toLowerCase()
        .pipe(z.email("Invalid email format")),
    otp: z
        .string({ error: "OTP code is required" })
        .length(6, "OTP must be exactly 6 digits")
});

// Resend OTP Schema
export const resendOtpSchema = z.object({
    email: z
        .string({ error: "Email is required" })
        .email("Invalid email format")
        .trim()
        .toLowerCase()
        .pipe(z.email("Invalid email format"))
});

/**
 * --------------------------------------------------------------------------
 * Manual Payment Settings Schemas (Admin)
 * --------------------------------------------------------------------------
 */
export const manualPaymentSettingsSchema = z.object({
    enabled: z.boolean(),
    instructions: z
        .string()
        .trim()
        .min(1, "Instructions are required")
        .max(2000, "Instructions must be at most 2000 characters"),
    accounts: z
        .array(
            z.object({
                provider: z.enum(["KPay", "AYA Pay", "Wave Money", "UAB Pay", "CB Pay", "Other"]),
                accountName: z.string().trim().min(1, "Account name is required").max(120),
                accountNumber: z.string().trim().min(1, "Account number is required").max(64),
                phoneNumber: z.string().trim().max(32).optional(),
                note: z.string().trim().max(200).optional(),
                isActive: z.boolean().default(true),
                sortOrder: z.number().int().min(0).max(1000).default(0),
            })
        )
        .max(50, "Too many accounts"),
});

// Product Schemas (Laptop & Accessory)
const productTypeEnum = z.enum(['laptop', 'accessory']);

const specItemZodSchema = z.object({
    label: z.string().trim().min(1, "Specification label is required").max(60),
    value: z.string().trim().min(1, "Specification value is required").max(150),
});

const parseOptionalNumber = (value: unknown) => {
    if (value === undefined || value === null || value === '') return undefined;
    const num = Number(value);
    return Number.isNaN(num) ? value : num;
}

const parseSpecsJson = (value: unknown) => {
    if (value === undefined || value === null || value === '') return undefined;
    if (typeof value === 'string') {
        try {
            return JSON.parse(value);
        } catch {
            return value;
        }
    }
    return value;
}

const parseStringArray = (value: unknown) => {
    if (value === undefined || value === null || value === '') return undefined;
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') {
        try {
            const parsed = JSON.parse(value);
            return Array.isArray(parsed) ? parsed : [value];
        } catch {
            return [value];
        }
    }
    return value;
}

export const createProductSchema = z
    .object({
        name: z
            .string({ error: 'Product name is required' })
            .trim()
            .min(2, 'Product name must be at least 2 characters')
            .max(100, 'Product name cannot exceed 100 characters'),
        description: z
            .string({ error: 'Description is required' })
            .trim()
            .min(1, 'Description is required'),
        price: z.coerce
            .number({ error: 'Price must be a valid number' })
            .min(0, 'Price cannot be negative'),
        stock: z.coerce
            .number({ error: 'Stock must be a valid integer' })
            .int('Stock must be an integer')
            .min(0, 'Stock cannot be negative'),
        productType: productTypeEnum.default('laptop'),
        category: z.string({ error: 'Category is required' }).min(1, 'Category is required'),
        brand: z.string({ error: 'Brand is required' }).min(1, 'Brand is required'),

        // Laptop fields (validated conditionally below)
        processor: z.string().trim().optional(),
        ram: z.string().trim().optional(),
        storage: z.string().trim().optional(),
        screenSize: z.preprocess(
            parseOptionalNumber,
            z.number({ error: 'Screen size must be a valid number' }).positive().optional()
        ),

        // Accessory / extra specs
        specs: z
            .preprocess(parseSpecsJson, z.array(specItemZodSchema).max(30).optional())
            .transform((val) => val ?? []),
    })
    .superRefine((data, context) => {
        if (data.productType === 'laptop') {
            if (!data.processor) {
                context.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['processor'],
                    message: 'Processor is required for laptops',
                });
            }
            if (!data.ram) {
                context.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['ram'],
                    message: 'RAM is required for laptops',
                });
            }
            if (!data.storage) {
                context.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['storage'],
                    message: 'Storage is required for laptops',
                });
            }
            if (data.screenSize === undefined) {
                context.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['screenSize'],
                    message: 'Screen size is required for laptops',
                });
            }
        }
    });

export const updateProductSchema = z.object({
    name: z.string().trim().min(2).max(100).optional(),
    description: z.string().trim().min(1).optional(),
    price: z.preprocess(parseOptionalNumber, z.number().min(0).optional()),
    stock: z.preprocess(parseOptionalNumber, z.number().int().min(0).optional()),
    productType: productTypeEnum.optional(),
    category: z.string().min(1).optional(),
    brand: z.string().min(1).optional(),
    processor: z.string().trim().optional(),
    ram: z.string().trim().optional(),
    storage: z.string().trim().optional(),
    screenSize: z.preprocess(parseOptionalNumber, z.number().positive().optional()),
    specs: z.preprocess(parseSpecsJson, z.array(specItemZodSchema).max(30).optional()),
    imagesToDelete: z.preprocess(parseStringArray, z.array(z.string()).optional()),
});

// Category Schemas
export const createCategorySchema = z.object({
    name: z
        .string({ error: 'Category name is required' })
        .trim()
        .min(2, 'Category name must be at least 2 characters')
        .max(50, 'Category name cannot exceed 50 characters'),
    description: z
        .string()
        .trim()
        .max(200, 'Description cannot exceed 200 characters')
        .optional(),
    productType: productTypeEnum.default('laptop'),
});

export const updateCategorySchema = z.object({
    name: z
        .string()
        .trim()
        .min(2, 'Category name must be at least 2 characters')
        .max(50, 'Category name cannot exceed 50 characters')
        .optional(),
    description: z
        .string()
        .trim()
        .max(200, 'Description cannot exceed 200 characters')
        .optional(),
    productType: productTypeEnum.optional(),
});

// User Management Schemas (Admin Only)
export const updateUserRoleSchema = z.object({
    role: z.enum(['admin', 'manager', 'user'], {
        error: "Role must be 'admin', 'manager', or 'user'",
    }),
});

export const updateUserStatusSchema = z.object({
    status: z.enum(['active', 'banned', 'deactivated'], {
        error: "Status must be 'active', 'banned', or 'deactivated'",
    }),
});

// Public Contact Inquiry Schema
export const createInquirySchema = z.object({
    name: z
        .string({ error: 'Name is required' })
        .trim()
        .min(2, 'Name must be at least 2 characters')
        .max(100, 'Name cannot exceed 100 characters'),
    email: z
        .string({ error: 'Email is required' })
        .trim()
        .toLowerCase()
        .pipe(z.email('Invalid email address')),
    message: z
        .string({ error: 'Message is required' })
        .trim()
        .min(5, 'Message must be at least 5 characters')
        .max(2000, 'Message cannot exceed 2000 characters'),
});

// Admin Inquiry Management Schemas (strictly forbid manual status overrides)
export const updateInquiryNotesSchema = z
    .object({
        adminNotes: z
            .string({ error: 'Admin notes must be a string' })
            .trim()
            .max(2000, 'Admin notes cannot exceed 2000 characters'),
    })
    .strict();

export const replyInquirySchema = z
    .object({
        replyMessage: z
            .string({ error: 'Reply message is required' })
            .trim()
            .min(1, 'Reply message cannot be empty')
            .max(5000, 'Reply message cannot exceed 5000 characters'),
    })
    .strict();

// Profile & Password Update Schemas
export const updateProfileSchema = z.object({
    fullName: z
        .string({ error: 'Full name is required' })
        .trim()
        .min(2, 'Full name must be at least 2 characters')
        .max(100, 'Full name cannot exceed 100 characters'),
    email: z
        .string()
        .trim()
        .toLowerCase()
        .pipe(z.email('Invalid email address'))
        .optional(),
});

export const updatePasswordSchema = z.object({
    oldPassword: z
        .string({ error: 'Current password is required' })
        .min(1, 'Current password is required'),
    newPassword: strongPasswordSchema,
});

export const verify2FALoginSchema = z.object({
    twoFactorToken: z
        .string({ error: '2FA session token is required. Please sign in again.' })
        .min(1, '2FA session token is required. Please sign in again.'),
    token: z
        .string({ error: '2FA verification code is required' })
        .trim()
        .regex(/^\d{6}$/, '2FA code must be exactly 6 digits'),
});

export const productReviewSchema = z.object({
    productId: z
        .string({ error: 'Product ID is required' })
        .trim()
        .min(1, 'Product ID is required'),
    rating: z.coerce
        .number({ error: 'Rating must be a valid number' })
        .min(1, 'Rating must be at least 1')
        .max(5, 'Rating cannot exceed 5'),
    comment: z
        .string({ error: 'Review comment is required' })
        .trim()
        .min(1, 'Review comment cannot be empty')
        .max(1000, 'Review comment cannot exceed 1000 characters'),
});