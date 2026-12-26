import { getClientUrl } from "../config/env.config";
import User, { IUserDocument, RESET_PASSWORD_EXPIRE_MINUTES } from "../models/user.model";
import { ILoginInput, IRegisterInput } from "../types/auth.types";
import {
    getGoogleAccountResetNoticeTemplate,
    getOTPVerificationTemplate,
    getResetPasswordTemplate,
} from "../utils/emailTemplates";
import { AppError } from "../utils/error.utils";
import sendEmail from "../utils/sendEmail";
import crypto from 'crypto';

const RESET_TOKEN_HEX_REGEX = /^[a-f0-9]{40}$/i;

export const registerUser = async (data: IRegisterInput): Promise<IUserDocument> => {
    // check for email
    const existingUser = await User.findOne({ email: data.email });

    // already have account and verified, it will be blocked
    if(existingUser && existingUser.isVerified) {
        // 409 Conflict Error
        throw new AppError('This email is already registered.', 409);
    }

    let newUser: IUserDocument;

    // already have an unverified account, new OTP will be sent
    if (existingUser && !existingUser.isVerified) {
        existingUser.fullName = data.fullName;
        existingUser.password = data.password;
        newUser = existingUser;
    } else {
        newUser = new User({
            fullName: data.fullName,
            email: data.email,
            password: data.password,
            role: 'user',
            isVerified: false,
        });
    }

    // generate OTP
    const otp = newUser.generateOTP();
    await newUser.save();

    // send verification Email
    try {
        await sendEmail({
            email: newUser.email,
            subject: 'Verify Your Email Address - LaptopVerse',
            message: `Your verification code is: ${otp}`,
            html: getOTPVerificationTemplate(newUser.fullName, otp),
        });
    } catch (error) {
        console.error("Email Send Error:", error);
        throw new AppError('Verification email could not be sent. Please try again.', 500);
    }

    return newUser;
};

const MAX_OTP_ATTEMPTS = 5;
const OTP_LOCK_MS = 15 * 60 * 1000;

// Verify OTP Code Service with constant-time comparison and per-account lockout
export const verifyEmailOTP = async (email: string, otp: string): Promise<IUserDocument> => {
    const user = await User.findOne({ email }).select(
        '+verificationOTP +otpExpires +otpAttempts +otpLockUntil'
    );

    if (!user || user.isVerified || !user.verificationOTP || !user.otpExpires) {
        throw new AppError('Invalid or expired OTP code', 400);
    }

    if (user.otpLockUntil && user.otpLockUntil.getTime() > Date.now()) {
        throw new AppError(
            'Too many failed verification attempts. Please try again after 15 minutes.',
            429
        );
    }

    if (user.otpExpires.getTime() <= Date.now()) {
        throw new AppError('Invalid or expired OTP code', 400);
    }

    const hashedInput = crypto.createHash('sha256').update(otp).digest();
    const storedHash = Buffer.from(user.verificationOTP, 'hex');
    const isMatch =
        hashedInput.length === storedHash.length &&
        crypto.timingSafeEqual(hashedInput, storedHash);

    if (!isMatch) {
        const nextAttempts = (user.otpAttempts ?? 0) + 1;
        if (nextAttempts >= MAX_OTP_ATTEMPTS) {
            user.otpAttempts = 0;
            user.otpLockUntil = new Date(Date.now() + OTP_LOCK_MS);
            await user.save({ validateBeforeSave: false });
            throw new AppError(
                'Too many failed verification attempts. Please try again after 15 minutes.',
                429
            );
        }
        user.otpAttempts = nextAttempts;
        await user.save({ validateBeforeSave: false });
        throw new AppError('Invalid or expired OTP code', 400);
    }

    user.isVerified = true;
    user.verificationOTP = undefined;
    user.otpExpires = undefined;
    user.otpAttempts = 0;
    user.otpLockUntil = undefined;

    await user.save({ validateBeforeSave: false });
    return user;
};

// Resend OTP Service (returns silently for unknown or already-verified emails to prevent enumeration)
export const resendOTP = async (email: string): Promise<void> => {
    const user = await User.findOne({ email });

    if (!user || user.isVerified || user.status !== 'active') {
        return;
    }

    const otp = user.generateOTP();
    await user.save({ validateBeforeSave: false });

    try {
        await sendEmail({
            email: user.email,
            subject: 'New Verification Code - LaptopVerse',
            message: `Your new verification code is: ${otp}`,
            html: getOTPVerificationTemplate(user.fullName, otp),
        });
    } catch (error) {
        throw new AppError('Email could not be sent. Please try again.', 500);
    }
};

/**
 * @desc User Login Logic
 * @param data - User login data (email, password)
 * @returns User Document
 */
export const getInactiveAccountMessage = (status: string): string => {
    if (status === 'banned') {
        return 'Your account has been banned. Please contact support.';
    }
    return 'Your account has been deactivated. Please contact support.';
};

export const loginUser = async (data: ILoginInput): Promise<IUserDocument> => {
    // Searching for the User. The Password needs to be explicitly selected
    const user = await User.findOne({ email: data.email }).select('+password');

    if(!user || !(await user.comparePassword(data.password))) {
        // 401 Unauthorized Error
        throw new AppError('Invalid email or password.', 401);
    }

    if (user.status !== 'active') {
        throw new AppError(getInactiveAccountMessage(user.status), 403);
    }

    if (!user.isVerified) {
        throw new AppError('Please verify your email address before logging in.', 403);
    }

    return user;
}

/**
 * Forgot Password Service
 * Sends a single-use password reset link valid for 10 minutes.
 * Returns silently for unknown or inactive accounts to prevent email enumeration.
 */
export const forgotPasswordRequest = async (email: string): Promise<void> => {
    const clientUrl = getClientUrl();
    const user = await User.findOne({ email }).select('+password');

    // Return silently to avoid revealing whether an email is registered or its status
    if (!user || user.status !== 'active') {
        return;
    }

    // Google-only accounts don't have a local password; guide the owner privately via email
    if (!user.password && user.googleId) {
        const loginUrl = `${clientUrl}/login`;
        try {
            await sendEmail({
                email: user.email,
                subject: 'Sign In to LaptopVerse with Google',
                message: `Your LaptopVerse account uses Google Sign-In. Please sign in at: ${loginUrl}`,
                html: getGoogleAccountResetNoticeTemplate(user.fullName, loginUrl),
            });
        } catch (error) {
            console.error('Google account reset notice email failed:', error);
            throw new AppError('Unable to send email right now. Please try again later.', 500);
        }
        return;
    }

    const resetToken = user.getResetPasswordToken();
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${clientUrl}/reset-password/${resetToken}`;

    try {
        await sendEmail({
            email: user.email,
            subject: 'Reset Your Password - LaptopVerse',
            message: `You requested a password reset for your LaptopVerse account. Use this link within ${RESET_PASSWORD_EXPIRE_MINUTES} minutes:\n\n${resetUrl}\n\nIf you did not request this, please ignore this email.`,
            html: getResetPasswordTemplate(user.fullName, resetUrl, RESET_PASSWORD_EXPIRE_MINUTES),
        });
    } catch (error) {
        console.error('Password reset email send error:', error);
        // Roll back persisted token if email delivery fails
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;
        await user.save({ validateBeforeSave: false });

        throw new AppError('Password reset email could not be sent. Please try again later.', 500);
    }
};

/**
 * Reset Password Service
 * Validates the reset token, updates the password, invalidates the token,
 * and revokes all existing sessions.
 */
export const resetPasswordLogic = async (resetToken: string, newPassword: string): Promise<IUserDocument> => {
    const normalizedToken = resetToken.trim();
    if (!RESET_TOKEN_HEX_REGEX.test(normalizedToken)) {
        throw new AppError('Invalid or expired password reset link. Please request a new one.', 400);
    }

    const hashedToken = crypto
        .createHash('sha256')
        .update(normalizedToken)
        .digest('hex');

    const user = await User.findOne({
        resetPasswordToken: hashedToken,
        resetPasswordExpire: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpire');

    if (!user) {
        throw new AppError('Invalid or expired password reset link. Please request a new one.', 400);
    }

    if (user.status !== 'active') {
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;
        await user.save({ validateBeforeSave: false });
        throw new AppError(getInactiveAccountMessage(user.status), 403);
    }

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    // Revoke all active sessions & invalidate all previously issued JWTs
    user.sessions = [];
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;

    // Completing email-based reset proves mailbox ownership
    if (!user.isVerified) {
        user.isVerified = true;
        user.verificationOTP = undefined;
        user.otpExpires = undefined;
    }

    await user.save();

    return user;
};