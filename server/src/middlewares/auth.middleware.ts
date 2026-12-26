import { NextFunction, Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { AppError } from "../utils/error.utils";
import { JwtPayload } from "jsonwebtoken";
import { clearAccessTokenCookie, clearTokensFromCookie, TokenPayload, verifyAccessToken, verifyRefreshToken } from "../utils/jwt.utils";
import User, { IUserDocument } from "../models/user.model";
import { getInactiveAccountMessage } from "../services/auth.service";

/**
 * @desc Middleware that verifies the Access Token and sets req.user
 * @access For Private Routes
 */
export const protect = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
    let token: string | undefined;

    // Get token from Header or Cookies
    // Authorization Header (Bearer Token)
    if(req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }
    // Cookie (Access Token that send by HttpOnly Cookie)
    else if(req.cookies.accessToken) {
        token = req.cookies.accessToken;
    }

    // Return 401 Unauthorized if the token is missing
    if(!token) {
        // 401 Unauthorized
        return next(new AppError('Not authorized to access this route. Token missing.', 401));
    }

    // Check token
    let decoded: TokenPayload;
    try {
        decoded = verifyAccessToken(token); // Verify from JWT utility
    } catch (error) {
        // If the Token is expired or invalid
        return next(new AppError('Not authorized, token failed or expired.', 401));
    }

    // Searching for the User in the Database using the ID retrieved from the token
    if (decoded && decoded.id && decoded.sid) {
        // Find User without Password
        const user = await User.findById(decoded.id);

        if (!user) {
            clearTokensFromCookie(res);
            return next(new AppError('User belonging to this token no longer exists.', 401));
        }

        if (user.status !== 'active') {
            clearTokensFromCookie(res);
            return next(new AppError(getInactiveAccountMessage(user.status), 403));
        }

        // Enforce global revocation (tokenVersion) and per-session revocation (sid)
        const tokenVersionMatches = (decoded.tv ?? 0) === (user.tokenVersion ?? 0);
        const sessionExists = user.sessions.some((s) => s._id.toString() === decoded.sid);
        if (!tokenVersionMatches || !sessionExists) {
            clearTokensFromCookie(res);
            return next(new AppError('Session has been revoked or expired. Please log in again.', 401));
        }

        // Insert User Information into Request Object
        req.user = user as IUserDocument;
        req.userId = user._id.toString();
        req.role = user.role;
        req.sessionId = decoded.sid;

        next();
    } else {
        clearTokensFromCookie(res);
        return next(new AppError('Invalid or outdated session token. Please log in again.', 401));
    }
});

/**
 * @desc Optionally extracts user info if token is present, while allowing true Guests.
 * If a client sends an expired/invalid Bearer token, or has a valid refreshToken cookie
 * without a valid accessToken, returns 401 so the client can silently refresh instead of
 * silently downgrading to a Guest order.
 * @access Public / Optional Auth Routes
 */
const hasValidRefreshCookie = (refreshCookie?: string): boolean => {
    if (!refreshCookie) return false;
    try {
        const decoded = verifyRefreshToken(refreshCookie);
        return Boolean(decoded?.id && decoded?.sid);
    } catch {
        return false;
    }
};

export const optionalAuth = (req: Request, res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;
    const bearerToken =
        authHeader && authHeader.startsWith('Bearer ')
            ? authHeader.split(' ')[1]?.trim()
            : undefined;
    const cookieToken = req.cookies?.accessToken as string | undefined;
    const refreshCookie = req.cookies?.refreshToken as string | undefined;
    const token = bearerToken || cookieToken;

    // If no access token is provided
    if (!token) {
        if (refreshCookie) {
            if (hasValidRefreshCookie(refreshCookie)) {
                return next(new AppError('Not authorized, access token missing.', 401));
            }
            clearTokensFromCookie(res);
        }
        return next();
    }

    try {
        const decoded = verifyAccessToken(token);
        if (decoded && decoded.id && decoded.sid) {
            req.userId = decoded.id;
            req.role = decoded.role;
            req.sessionId = decoded.sid;
            return next();
        }
    } catch {
        // Logged-in client sent an expired/invalid Bearer token -> trigger silent refresh / logout
        if (bearerToken) {
            return next(new AppError('Not authorized, token failed or expired.', 401));
        }

        if (refreshCookie) {
            if (hasValidRefreshCookie(refreshCookie)) {
                clearAccessTokenCookie(res);
                return next(new AppError('Not authorized, token failed or expired.', 401));
            }
            clearTokensFromCookie(res);
        } else {
            clearAccessTokenCookie(res);
        }

        req.userId = undefined;
        req.role = undefined;
        return next();
    }

    if (bearerToken) {
        return next(new AppError('Invalid token structure.', 401));
    }

    if (refreshCookie) {
        if (hasValidRefreshCookie(refreshCookie)) {
            clearAccessTokenCookie(res);
            return next(new AppError('Invalid token structure.', 401));
        }
        clearTokensFromCookie(res);
    } else {
        clearAccessTokenCookie(res);
    }

    req.userId = undefined;
    req.role = undefined;
    return next();
};

/**
 * @desc Role-Based Access Control (RBAC) Middleware
 * @param roles - Allow Roles (eg: 'admin', 'manager')
 * @returns Express Middleware
 */
export const authorize = (...roles: string[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        // Check the req.user.role retrieved from the protect middleware
        if(!req.user || !roles.includes(req.user.role)) {
            // 403 
            return next(new AppError(
                `User role ${req.user?.role} is not authorized to access this route.`, 
                403
            ));
        }
        next();
    }
}