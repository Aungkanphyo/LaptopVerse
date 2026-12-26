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
import {
    clearTokensFromCookie,
    generateAccessToken,
    sendTokenAsCookie,
    setAccessTokenCookie,
    signTwoFactorPendingToken,
    TokenPayload,
    verifyAccessToken,
    verifyRefreshToken,
    verifyTwoFactorPendingToken,
} from "../utils/jwt.utils";
import { getClientUrl } from "../config/env.config";
import User, { IUserDocument } from "../models/user.model";
import { AppError } from "../utils/error.utils";
import { authenticator } from "otplib";

const SESSION_ACTIVITY_UPDATE_INTERVAL_MS = 5 * 60 * 1000;

/**
 * Persists a bounded session entry on the user and issues session-bound auth cookies.
 */
const issueUserSession = async (
    req: Request,
    res: Response,
    user: IUserDocument
): Promise<{ accessToken: string; sessionId: string }> => {
    const userAgent = req.headers['user-agent'] || 'Unknown Device';
    const ip = req.ip || req.socket.remoteAddress || 'Unknown IP';
    const sessionId = user.createSession(userAgent, ip);
    await user.save();

    const { accessToken } = sendTokenAsCookie(res, user, sessionId);
    return { accessToken, sessionId };
};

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

    const { accessToken } = await issueUserSession(req, res, user);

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
        message: 'If an unverified account exists with that email, a new verification code has been sent.',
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
        const twoFactorToken = signTwoFactorPendingToken(
            user._id.toString(),
            user.tokenVersion ?? 0
        );
        return res.status(200).json({
            success: true,
            require2FA: true,
            message: 'Please enter your 2FA authentication code',
            twoFactorToken,
        });
    }
    const { accessToken } = await issueUserSession(req, res, user);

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
const MAX_2FA_ATTEMPTS = 5;
const TWO_FACTOR_LOCK_MS = 15 * 60 * 1000;

export const verify2FALogin = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { twoFactorToken, token } = req.body;

    let pendingPayload;
    try {
        pendingPayload = verifyTwoFactorPendingToken(twoFactorToken);
    } catch {
        return next(new AppError('2FA session expired or invalid. Please sign in again.', 401));
    }

    const user = await User.findById(pendingPayload.id).select(
        '+twoFactorSecret +lastUsed2FAToken +twoFactorEnabled +twoFactorAttempts +twoFactorLockUntil'
    );
    if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
        return next(new AppError('Invalid 2FA authentication request', 400));
    }

    if ((pendingPayload.tv ?? 0) !== (user.tokenVersion ?? 0)) {
        return next(new AppError('2FA session invalidated. Please sign in again.', 401));
    }

    if (user.status !== 'active') {
        return next(new AppError(authService.getInactiveAccountMessage(user.status), 403));
    }

    if (user.twoFactorLockUntil && user.twoFactorLockUntil.getTime() > Date.now()) {
        return next(
            new AppError('Too many failed 2FA attempts. Account temporarily locked for 15 minutes.', 429)
        );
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
        const nextAttempts = (user.twoFactorAttempts ?? 0) + 1;
        if (nextAttempts >= MAX_2FA_ATTEMPTS) {
            user.twoFactorAttempts = 0;
            user.twoFactorLockUntil = new Date(Date.now() + TWO_FACTOR_LOCK_MS);
            await user.save({ validateBeforeSave: false });
            return next(
                new AppError('Too many failed 2FA attempts. Account temporarily locked for 15 minutes.', 429)
            );
        }
        user.twoFactorAttempts = nextAttempts;
        await user.save({ validateBeforeSave: false });
        return next(new AppError('Invalid or expired 2FA code. Please try again.', 400));
    }

    // Reset lockout counters & save anti-replay token
    user.twoFactorAttempts = 0;
    user.twoFactorLockUntil = undefined;
    user.lastUsed2FAToken = cleanToken;

    const { accessToken } = await issueUserSession(req, res, user);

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

    let decoded: TokenPayload;
    try {
        decoded = verifyRefreshToken(refreshToken);
    } catch (error) {
        clearTokensFromCookie(res);
        return next(new AppError('Invalid or expired refresh token. Please log in again.', 401));
    }

    if (decoded && decoded.id && decoded.sid) {
        const user = await User.findById(decoded.id);

        if (!user) {
            clearTokensFromCookie(res);
            return next(new AppError('User belonging to this token no longer exists.', 401));
        }

        if (user.status !== 'active') {
            clearTokensFromCookie(res);
            return next(new AppError(authService.getInactiveAccountMessage(user.status), 403));
        }

        const tokenVersionMatches = (decoded.tv ?? 0) === (user.tokenVersion ?? 0);
        const activeSession = user.sessions.find((s) => s._id.toString() === decoded.sid);
        if (!tokenVersionMatches || !activeSession) {
            clearTokensFromCookie(res);
            return next(new AppError('Session has been revoked or expired. Please log in again.', 401));
        }

        // Throttled update of session lastActive timestamp
        const now = Date.now();
        if (now - new Date(activeSession.lastActive).getTime() > SESSION_ACTIVITY_UPDATE_INTERVAL_MS) {
            activeSession.lastActive = new Date(now);
            await user.save({ validateBeforeSave: false });
        }

        // Generate a new Access Token bound to the same session & tokenVersion
        const accessToken = generateAccessToken(
            user._id.toString(),
            user.role,
            decoded.sid,
            user.tokenVersion ?? 0
        );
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
        return next(new AppError('Invalid or outdated session token. Please log in again.', 401));
    }
});

/**
 * @desc Google OAuth Callback Controller (GET /api/v1/auth/google/callback)
 * @access Public
 */
export const googleCallback = asyncHandler(async (req: Request, res: Response) => {
    const user = req.user as IUserDocument;
    const clientUrl = getClientUrl();

    if (!user) {
        res.redirect(`${clientUrl}/login?error=${encodeURIComponent('Google authentication failed')}`);
        return;
    }

    if (user.status !== 'active') {
        const message = encodeURIComponent(authService.getInactiveAccountMessage(user.status));
        res.redirect(`${clientUrl}/login?error=${message}`);
        return;
    }

    await issueUserSession(req, res, user);
    res.redirect(`${clientUrl}?auth=success`);
});

/**
 * @desc User Logout (POST /api/v1/auth/logout)
 * Revokes the current session server-side (best effort) and clears auth cookies.
 * @access Public
 */
export const logout = asyncHandler(async (req: Request, res: Response) => {
    try {
        let userId: string | undefined;
        let sessionId: string | undefined;

        const refreshCookie = req.cookies?.refreshToken as string | undefined;
        const bearerToken = req.headers.authorization?.startsWith('Bearer ')
            ? req.headers.authorization.split(' ')[1]?.trim()
            : undefined;
        const accessCookie = req.cookies?.accessToken as string | undefined;

        if (refreshCookie) {
            try {
                const decoded = verifyRefreshToken(refreshCookie);
                userId = decoded.id;
                sessionId = decoded.sid;
            } catch {
                // Ignore expired/invalid refresh token during logout
            }
        }

        if ((!userId || !sessionId) && (bearerToken || accessCookie)) {
            try {
                const decoded = verifyAccessToken((bearerToken || accessCookie) as string);
                userId = decoded.id;
                sessionId = decoded.sid;
            } catch {
                // Ignore expired/invalid access token during logout
            }
        }

        if (userId && sessionId) {
            await User.updateOne(
                { _id: userId },
                { $pull: { sessions: { _id: sessionId } } }
            );
        }
    } finally {
        clearTokensFromCookie(res);
    }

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