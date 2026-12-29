import { Router } from "express";
import * as authController from '../controllers/auth.controller';
import {
    forgotPasswordSchema,
    loginSchema,
    registerSchema,
    resendOtpSchema,
    resetPasswordSchema,
    updatePasswordSchema,
    updateProfileSchema,
    validate,
    ValidationSource,
    verify2FALoginSchema,
    verifyOtpSchema,
} from "../middlewares/validation";
import {
    authLimiter,
    authRefreshLimiter,
    forgotPasswordLimiter,
    passwordChangeLimiter,
    resetPasswordLimiter,
    twoFactorLimiter,
} from "../middlewares/rateLimiter.middleware";
import { getClientUrl } from "../config/env.config";
import * as userController from '../controllers/user.controller';
import { authorize, protect } from "../middlewares/auth.middleware";
import { upload } from "../middlewares/upload.middleware";
import passport from "passport";

const router = Router();

// User Profile Routes (Protected)
router.get('/me', protect, userController.getUserProfile);
router.put(
    '/me/update',
    protect,
    validate(updateProfileSchema, ValidationSource.BODY),
    userController.updateProfile
);

// Avatar Upload & Delete (Admin / Manager only)
router.put('/avatar/upload', protect, authorize('admin', 'manager'), upload.single('avatar'), userController.updateAvatar);
router.delete('/avatar', protect, authorize('admin', 'manager'), userController.deleteAvatar);
router.put(
    '/password/update',
    protect,
    passwordChangeLimiter,
    validate(updatePasswordSchema, ValidationSource.BODY),
    userController.updatePassword
);

// Two-Factor Authentication (2FA) Routes
router.post('/2fa/setup', protect, twoFactorLimiter, userController.setup2FA);
router.post('/2fa/verify', protect, twoFactorLimiter, userController.verifyAndEnable2FA);
router.post('/2fa/disable', protect, twoFactorLimiter, userController.disable2FA);

// Session routes
router.get('/sessions', protect, userController.getActiveSessions);
router.delete('/sessions/:sessionId', protect, userController.revokeSession);


// Register & OTP Routes
router.post(
    '/register',
    authLimiter, // rate limiter to prevent brute-force attacks
    validate(registerSchema, ValidationSource.BODY), // validation
    authController.register // controller logic
);

router.post(
    '/verify-email',
    authLimiter,
    validate(verifyOtpSchema, ValidationSource.BODY),
    authController.verifyEmail
);

router.post(
    '/resend-otp',
    authLimiter,
    validate(resendOtpSchema, ValidationSource.BODY),
    authController.resendOTP
);

// Login Route
// POST /api/v1/auth/login
router.post(
    '/login',
    authLimiter, // rate limiter to prevent brute-force attacks
    validate(loginSchema, ValidationSource.BODY),
    authController.login
);

router.post(
    '/login/2fa',
    twoFactorLimiter,
    validate(verify2FALoginSchema, ValidationSource.BODY),
    authController.verify2FALogin
);

// Silent Refresh Flow: Refresh Access Token Route
// POST /api/v1/auth/refresh
router.post(
    '/refresh',
    authRefreshLimiter,
    authController.refreshToken
);

// Google OAuth Routes
router.get(
    '/google',
    passport.authenticate('google', { scope: ['profile', 'email'], session: false })
);

router.get(
    '/google/callback',
    (req, res, next) => {
        passport.authenticate('google', {
            session: false,
            failureRedirect: `${getClientUrl()}/login?error=${encodeURIComponent('Google authentication failed')}`,
        })(req, res, next);
    },
    authController.googleCallback
);

// Forgot & Reset Password Routes
router.post(
    '/forgotpassword',
    forgotPasswordLimiter,
    validate(forgotPasswordSchema, ValidationSource.BODY),
    authController.forgotPassword
);
router.put(
    '/resetpassword/:resettoken',
    resetPasswordLimiter,
    validate(resetPasswordSchema, ValidationSource.BODY),
    authController.resetPassword
);

// Logout Route
// POST /api/v1/auth/logout
router.post(
    '/logout',
    authController.logout
);

export default router;