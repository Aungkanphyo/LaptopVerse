import { NextFunction, Request, Response } from 'express';
import rateLimit, { Options } from 'express-rate-limit';
import { AppError } from '../utils/error.utils';

const formatWindowLabel = (windowMs: number): string => {
    const minutes = Math.round(windowMs / 60_000);
    if (minutes >= 60 && minutes % 60 === 0) {
        const hours = minutes / 60;
        return hours === 1 ? '1 hour' : `${hours} hours`;
    }
    return minutes === 1 ? '1 minute' : `${minutes} minutes`;
};

interface LimiterFactoryConfig {
    windowMs: number;
    max: number;
    actionLabel: string;
    skipInDev?: boolean;
}

const createLimiter = ({
    windowMs,
    max,
    actionLabel,
    skipInDev = false,
}: LimiterFactoryConfig) => {
    const windowLabel = formatWindowLabel(windowMs);
    return rateLimit({
        windowMs,
        max,
        skip: skipInDev ? () => process.env.NODE_ENV === 'development' : undefined,
        standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
        legacyHeaders: false, // Disable the `X-RateLimit-*` headers
        handler: (_req: Request, _res: Response, next: NextFunction, options: Options) => {
            next(
                new AppError(
                    `Too many ${actionLabel} from this IP. Please try again after ${windowLabel}.`,
                    options.statusCode
                )
            );
        },
    });
};

// Global API Rate Limiter (balanced for SPA storefronts behind shared NAT/office IPs)
export const globalLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 300,
    actionLabel: 'requests',
});

// Auth Rate Limiter (Brute-force Protection for login, register, OTP)
export const authLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    actionLabel: 'authentication attempts',
    skipInDev: true,
});

// Silent Token Refresh Rate Limiter
export const authRefreshLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 30,
    actionLabel: 'token refresh requests',
});

// 2FA Brute-Force Protection Rate Limiter
export const twoFactorLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 5,
    actionLabel: '2FA verification attempts',
    skipInDev: true,
});

// Heavy Operations Rate Limiter (Excel Export & Reports)
export const exportLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 3,
    actionLabel: 'export requests',
});

// Forgot Password Rate Limiter (Prevents email bombing)
export const forgotPasswordLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 5,
    actionLabel: 'password reset requests',
    skipInDev: true,
});

// Reset Password Rate Limiter
export const resetPasswordLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    actionLabel: 'password reset attempts',
    skipInDev: true,
});

// Authenticated Password Change Rate Limiter
export const passwordChangeLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 5,
    actionLabel: 'password change attempts',
    skipInDev: true,
});

// Public Order Tracking Rate Limiter
export const trackOrderLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 15,
    actionLabel: 'order tracking attempts',
});

// AI Advisor Rate Limiter (Always enforced to protect Gemini API quota/billing)
export const aiAdvisorLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 10,
    actionLabel: 'AI advisor requests',
});

// Public / Guest Chat & Image Upload Rate Limiters (Protects Cloudinary & DB)
export const uploadImageLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 15,
    actionLabel: 'image upload requests',
});

export const chatConversationLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 20,
    actionLabel: 'chat session requests',
});

// Order Creation Rate Limiter (Prevents spam orders & stock lock exhaustion)
export const orderCreateLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 5,
    actionLabel: 'order submission attempts',
});

// Public Inquiry Submission Rate Limiter
export const inquiryLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    max: 5,
    actionLabel: 'inquiry submissions',
});
