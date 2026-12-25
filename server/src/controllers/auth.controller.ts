import { NextFunction, Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import {
    IForgotPasswordInput,
    ILoginInput,
    IRegisterInput,
    IResendOtpInput,
    IResetPasswordInput,
    IVerifyOtpInput,
} from "../types/auth.types";
import * as authService from '../services/auth.service';
import { clearTokensFromCookie, generateAccessToken, sendTokenAsCookie, setAccessTokenCookie, verifyRefreshToken } from "../utils/jwt.utils";
import User, { IUserDocument } from "../models/user.model";
import { AppError } from "../utils/error.utils";
import { JwtPayload } from "jsonwebtoken";
import { authenticator } from "otplib";

/**
 * @desc Registering a New User (POST /api/v1/auth/register)
 * @access Public
 */
export const register = asyncHandler(async (req: Request<{}, {}, IRegisterInput>, res: Response) => {

    // Validation is already done in the Middleware, so use req.body directly
    const data = req.body;

    // Call the Business Logic from the Service Layer
    const newUser = await authService.registerUser(data);

    // Response will be returned to verify OTP without providing direct login
    res.status(201).json({
        success: true,
        message: "We've sent a verification code to your email.",
        email: newUser.email,
    });
});

/**
 * @desc Verify OTP Email (POST /api/v1/auth/verify-email)
 * @access Public
 */
export const verifyEmail = asyncHandler(async (req: Request<{}, {}, IVerifyOtpInput>, res: Response) => {
    const { email, otp } = req.body;
    const user = await authService.verifyEmailOTP(email, otp);

    const { accessToken } = sendTokenAsCookie(res, user);

    res.status(200).json({
        success: true,
        message: 'Email verified successfully. You are now logged in.',
        user: {
            _id: user._id,
            fullName: user.fullName,
            email: user.email,
            role: user.role,
            avatar: user.avatar,
            isVerified: user.isVerified
        },
        accessToken,
    });
});

/**
 * @desc Resend Verification OTP (POST /api/v1/auth/resend-otp)
 * @access Public
 */
export const resendOTP = asyncHandler(async (req: Request<{}, {}, IResendOtpInput>, res: Response) => {
    const { email } = req.body;
    await authService.resendOTP(email);

    res.status(200).json({
        success: true,
        message: 'A new OTP has been sent to your email.',
    });
});

/**
 * @desc User Login လုပ်ခြင်း (POST /api/v1/auth/login)
 * @access Public
 */
export const login = asyncHandler(async (req: Request<{}, {}, ILoginInput>, res: Response) => {
    // retrieve validated data
    const data = req.body;

    // call login logic from service layer
    const user = await authService.loginUser(data);
    if (user.twoFactorEnabled) {
        return res.status(200).json({
            success: true,
            require2FA: true,
            message: 'Please enter your 2FA authentication code',
            userId: user._id
        });
    }
    const userAgent = req.headers['user-agent'] || 'Unknown Device';
    const ip = req.ip || req.socket.remoteAddress || 'Unknown IP';
    user.sessions.push({
        userAgent,
        ip,
        lastActive: new Date()
    } as any);

    await user.save();

    const { accessToken } = sendTokenAsCookie(res, user);

    res.status(200).json({
        success: true,
        message: 'Login successful.',
        user: {
            _id: user._id,
            fullName: user.fullName,
            email: user.email,
            role: user.role,
            avatar: user.avatar,
            twoFactorEnabled: user.twoFactorEnabled
        },
        accessToken,
    });
});

/**
 * @desc    Verify 2FA TOTP Code during Login Flow
 * @route   POST /api/v1/auth/login/2fa
 * @access  Public
 */
export const verify2FALogin = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { userId, token } = req.body;

    if (!userId || !token) {
        return next(new AppError('User ID and 2FA code are required', 400));
    }

    const user = await User.findById(userId).select('+twoFactorSecret +lastUsed2FAToken +twoFactorEnabled');
    if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
        return next(new AppError('Invalid 2FA authentication request', 400));
    }

    if (user.status !== 'active') {
        return next(new AppError(authService.getInactiveAccountMessage(user.status), 403));
    }
    const cleanToken = String(token).trim().replace(/\s+/g, '');
    // Anti-Replay Attack Check
    if (user.lastUsed2FAToken === cleanToken) {
        return next(new AppError('This 2FA code has already been used. Please wait for the next 30-second code.', 400));
    }
    authenticator.options = {
        ...authenticator.options,
        window: 1
    };

    const isValid = authenticator.verify({
        token: cleanToken,
        secret: user.twoFactorSecret
    });

    if (!isValid) {
        return next(new AppError('Invalid or expired 2FA code. Please try again.', 400));
    }
    // Update last used token to prevent reuse
    user.lastUsed2FAToken = cleanToken;

    const userAgent = req.headers['user-agent'] || 'Unknown Device';
    const ip = req.ip || req.socket.remoteAddress || 'Unknown IP';
    user.sessions.push({
        userAgent,
        ip,
        lastActive: new Date()
    } as any);

    await user.save();

    const { accessToken } = sendTokenAsCookie(res, user);

    res.status(200).json({
        success: true,
        message: 'Login successful.',
        user: {
            _id: user._id,
            fullName: user.fullName,
            email: user.email,
            role: user.role,
            avatar: user.avatar,
            twoFactorEnabled: user.twoFactorEnabled
        },
        accessToken,
    });
});

/**
 * @desc Refresh Access Token (POST /api/v1/auth/refresh)
 * @access Public (Requires valid Refresh Token in Cookie)
 */
export const refreshToken = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
        return next(new AppError('Refresh token missing. Please log in again.', 401));
    }

    let decoded: JwtPayload | string;
    try {
        decoded = verifyRefreshToken(refreshToken);
    } catch (error) {
        clearTokensFromCookie(res);
        return next(new AppError('Invalid or expired refresh token. Please log in again.', 401));
    }

    if (typeof decoded !== 'string' && decoded.id) {
        const user = await User.findById(decoded.id);

        if (!user) {
            clearTokensFromCookie(res);
            return next(new AppError('User belonging to this token no longer exists.', 401));
        }

        if (user.status !== 'active') {
            clearTokensFromCookie(res);
            return next(new AppError(authService.getInactiveAccountMessage(user.status), 403));
        }

        // Generate a new Access Token and update both HttpOnly cookie and JSON response
        const accessToken = generateAccessToken(user._id.toString(), user.role);
        setAccessTokenCookie(res, accessToken);

        res.status(200).json({
            success: true,
            accessToken,
            user: {
                _id: user._id,
                fullName: user.fullName,
                email: user.email,
                role: user.role,
                avatar: user.avatar,
                isVerified: user.isVerified,
                twoFactorEnabled: user.twoFactorEnabled,
            },
        });
    } else {
        clearTokensFromCookie(res);
        return next(new AppError('Invalid token structure.', 401));
    }
});

/**
 * @desc Google OAuth Callback Controller (GET /api/v1/auth/google/callback)
 * @access Public
 */
export const googleCallback = asyncHandler(async (req: Request, res: Response) => {
    const user = req.user as IUserDocument;

    if (!user) {
        res.redirect(`${process.env.CLIENT_URL}/login?error=Google authentication failed`);
        return;
    }

    if (user.status !== 'active') {
        const message = encodeURIComponent(authService.getInactiveAccountMessage(user.status));
        res.redirect(`${process.env.CLIENT_URL}/login?error=${message}`);
        return;
    }

    sendTokenAsCookie(res, user);
    res.redirect(`${process.env.CLIENT_URL}?auth=success`);
});

/**
 * @desc User Logout (POST /api/v1/auth/logout)
 * @access Public (Client should clear cookies)
 */
export const logout = asyncHandler(async (req: Request, res: Response) => {
    clearTokensFromCookie(res);

    res.status(200).json({
        success: true,
        message: 'Successfully logged out.',
    });
});

/**
 * @desc Forgot Password (POST /api/v1/auth/forgotpassword)
 * @access Public
 */
export const forgotPassword = asyncHandler(async (req: Request<{}, {}, IForgotPasswordInput>, res: Response) => {
    const { email } = req.body;

    await authService.forgotPasswordRequest(email);

    // Always return a generic message to prevent email enumeration
    res.status(200).json({
        success: true,
        message: 'If an account with that email exists, we have sent a password reset link.',
    });
});

/**
 * @desc Reset Password (PUT /api/v1/auth/resetpassword/:resettoken)
 * @access Public
 */
export const resetPassword = asyncHandler(async (
    req: Request,
    res: Response
) => {
    const { password } = req.body as IResetPasswordInput;
    const { resettoken } = req.params;

    await authService.resetPasswordLogic(resettoken, password);

    // Clear any existing auth cookies so the user re-authenticates (preserving 2FA enforcement)
    clearTokensFromCookie(res);

    res.status(200).json({
        success: true,
        message: 'Password reset successful. Please sign in with your new password.',
    });
});