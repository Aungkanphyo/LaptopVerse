import mongoose from "mongoose";
import { NextFunction, Request, Response } from "express";
import { authenticator } from 'otplib';
import { asyncHandler } from "../utils/asyncHandler";
import User from "../models/user.model";
import { AppError } from "../utils/error.utils";
import { deleteFromCloudinary, uploadToCloudinary } from "../config/cloudinary.config";
import { isValidImageBuffer } from "../middlewares/upload.middleware";
import { sendTokenAsCookie } from "../utils/jwt.utils";

/**
 * @desc    Get current user profile
 * @route   GET /api/v1/auth/me
 * @access  Private
 */
export const getUserProfile = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const user = await User.findById(req.userId).select('-password'); // Exclude password

    if (!user) {
        return next(new AppError('User not found', 404));
    }

    res.status(200).json({ success: true, user });
});

/**
 * @desc    Update user profile
 * @route   PUT /api/v1/auth/me/update
 * @access  Private
 */
export const updateProfile = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { fullName, email } = req.body;

    const currentUser = await User.findById(req.userId);
    if (!currentUser) {
        return next(new AppError('User not found', 404));
    }

    // Disallow silent email reassignment without re-verifying mailbox ownership
    if (email && email.toLowerCase() !== currentUser.email.toLowerCase()) {
        return next(
            new AppError(
                'Email address cannot be changed directly without verification. Please contact support.',
                400
            )
        );
    }

    currentUser.fullName = fullName;
    await currentUser.save();

    res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        user: currentUser,
    });
});

/**
 * @desc    Upload or Replace Profile Avatar
 * @route   PUT /api/v1/auth/avatar/upload
 * @access  Private (Admin/Manager)
 */
export const updateAvatar = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    if (!req.file || !req.file.buffer) {
        return next(new AppError('Please upload an image file', 400));
    }

    if (!isValidImageBuffer(req.file.buffer)) {
        return next(new AppError('Invalid image file: must be a valid JPEG, PNG, WebP, or GIF image', 400));
    }

    const user = await User.findById(req.userId);
    if (!user) {
        return next(new AppError('User not found', 404));
    }

    // Submit and upload a unique Transformation Option for Avatar
    const uploadedImg = await uploadToCloudinary(req.file.buffer, 'avatars', {
        transformation: [{ width: 500, height: 500, crop: 'fill', gravity: 'face' }]
    });

    // If there is an old image, it will be automatically deleted by Cloudinary
    if (user.avatar?.public_id) {
        await deleteFromCloudinary(user.avatar.public_id);
    }

    user.avatar = {
        public_id: uploadedImg.public_id,
        url: uploadedImg.url
    };
    await user.save();

    res.status(200).json({
        success: true,
        message: 'Profile picture updated successfully',
        avatar: user.avatar
    });
});

/**
 * @desc    Delete Profile Avatar completely
 * @route   DELETE /api/v1/auth/avatar
 * @access  Private (Admin/Manager)
 */
export const deleteAvatar = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const user = await User.findById(req.userId);
    if (!user) {
        return next(new AppError('User not found', 404));
    }

    if (!user.avatar?.public_id) {
        return next(new AppError('No avatar image found to delete', 400));
    }

    // Delete image from Cloudinary
    await deleteFromCloudinary(user.avatar.public_id);

    // Reset avatar field in user document
    user.avatar = { public_id: "", url: "" };
    await user.save();

    res.status(200).json({
        success: true,
        message: 'Profile picture deleted successfully',
        avatar: user.avatar
    });
});

/**
 * @desc    Update user password
 * @route   PUT /api/v1/auth/password/update
 * @access  Private
 */
// Change Password Controller
export const updatePassword = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
        return next(new AppError('Please provide both old and new passwords', 400));
    }

    const user = await User.findById(req.userId).select('+password');
    if (!user) {
        return next(new AppError('User not found', 404));
    }

    // Check if old password matches
    const isMatched = await user.comparePassword(oldPassword);
    if (!isMatched) {
        return next(new AppError('Incorrect old password', 400));
    }

    user.password = newPassword;
    // Rotate tokenVersion and revoke all other sessions, issuing a fresh session for the current device
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    user.sessions = [];
    const userAgent = req.headers['user-agent'] || 'Unknown Device';
    const ip = req.ip || req.socket.remoteAddress || 'Unknown IP';
    const sessionId = user.createSession(userAgent, ip);
    await user.save();

    const { accessToken } = sendTokenAsCookie(res, user, sessionId);

    res.status(200).json({
        success: true,
        message: 'Password updated successfully',
        accessToken,
    });
});

/**
 * @desc    Setup 2FA (Generate Secret Key & KeyURI via otplib)
 * @route   POST /api/v1/auth/2fa/setup
 * @access  Private
 */
export const setup2FA = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const user = await User.findById(req.userId);
    if (!user) return next(new AppError('User not found', 404));
    if (user.twoFactorEnabled) {
        return next(new AppError('Two-Factor Authentication is already enabled on this account.', 400));
    }
    const secret = authenticator.generateSecret();

    user.twoFactorSecret = secret;
    await user.save();

    const otpauthUrl = authenticator.keyuri(user.email, 'LaptopVerse', secret);

    res.status(200).json({
        success: true,
        secret,
        otpauthUrl
    });
});

/**
 * @desc    Verify TOTP Token & Enable 2FA
 * @route   POST /api/v1/auth/2fa/verify
 * @access  Private
 */
export const verifyAndEnable2FA = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { token } = req.body;
    if (!token) return next(new AppError('Verification code is required', 400));

    const user = await User.findById(req.userId).select('+twoFactorSecret +twoFactorEnabled +lastUsed2FAToken');
    if (!user) return next(new AppError('User not found', 404));
    if (user.twoFactorEnabled) {
        return next(new AppError('Two-Factor Authentication is already enabled on this account.', 400));
    }
    if (!user.twoFactorSecret) {
        return next(new AppError('2FA setup not initiated. Please generate QR code first.', 400));
    }
    const cleanToken = String(token).trim().replace(/\s+/g, '');
    // Prevent Anti-Replay Attack Check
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
        return next(new AppError('Invalid or expired 2FA code', 400));
    }

    user.twoFactorEnabled = true;
    user.lastUsed2FAToken = cleanToken; // Save used token
    await user.save();

    res.status(200).json({
        success: true,
        message: 'Two-Factor Authentication enabled successfully'
    });
});

/**
 * @desc    Disable 2FA
 * @route   POST /api/v1/auth/2fa/disable
 * @access  Private
 */
export const disable2FA = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { token } = req.body;
    if (!token) return next(new AppError('2FA verification code is required', 400));

    const user = await User.findById(req.userId).select('+twoFactorSecret +lastUsed2FAToken');
    if (!user || !user.twoFactorSecret) {
        return next(new AppError('2FA is not enabled on this account', 400));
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
        return next(new AppError('Invalid 2FA code. Disable action rejected.', 400));
    }

    user.twoFactorEnabled = false;
    user.twoFactorSecret = undefined;
    user.lastUsed2FAToken = undefined;
    await user.save();

    res.status(200).json({
        success: true,
        message: 'Two-Factor Authentication disabled successfully'
    });
});

/**
 * @desc    Get Active Sessions List (sorted with current session first, then newest lastActive)
 * @route   GET /api/v1/auth/sessions
 * @access  Private
 */
export const getActiveSessions = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const user = await User.findById(req.userId).select('sessions').lean();
    if (!user) return next(new AppError('User not found', 404));

    const currentSessionId = req.sessionId;
    const sessions = (user.sessions ?? [])
        .map((session) => ({
            _id: session._id,
            userAgent: session.userAgent,
            ip: session.ip,
            lastActive: session.lastActive,
            isCurrent: Boolean(currentSessionId && session._id.toString() === currentSessionId),
        }))
        .sort((a, b) => {
            if (a.isCurrent !== b.isCurrent) {
                return a.isCurrent ? -1 : 1;
            }
            const timeA = new Date(a.lastActive).getTime();
            const timeB = new Date(b.lastActive).getTime();
            return (Number.isNaN(timeB) ? 0 : timeB) - (Number.isNaN(timeA) ? 0 : timeA);
        });

    res.status(200).json({
        success: true,
        sessions,
    });
});

/**
 * @desc    Revoke Session by ID (other devices only)
 * @route   DELETE /api/v1/auth/sessions/:sessionId
 * @access  Private
 */
export const revokeSession = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    const { sessionId } = req.params;

    if (!sessionId || !mongoose.Types.ObjectId.isValid(sessionId)) {
        return next(new AppError('Invalid session ID format', 400));
    }

    if (req.sessionId && sessionId === req.sessionId) {
        return next(new AppError('Cannot revoke the current session. Please use Logout instead.', 400));
    }

    const user = await User.findById(req.userId);
    if (!user) return next(new AppError('User not found', 404));

    const sessionExists = user.sessions.some((s) => s._id.toString() === sessionId);
    if (!sessionExists) {
        return next(new AppError('Session not found', 404));
    }

    user.sessions = user.sessions.filter((s) => s._id.toString() !== sessionId);
    await user.save();

    res.status(200).json({
        success: true,
        message: 'Session revoked successfully',
    });
});