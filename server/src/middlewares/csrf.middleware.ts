import { NextFunction, Request, Response } from 'express';
import { getAllowedOrigins, isProduction } from '../config/env.config';
import { AppError } from '../utils/error.utils';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

const extractOrigin = (rawUrl: string): string | null => {
    try {
        return new URL(rawUrl).origin;
    } catch {
        return null;
    }
};

/**
 * Defense-in-depth CSRF protection for cookie-authenticated state-changing requests.
 * Especially important when `COOKIE_SAMESITE=none` is enabled for cross-domain hosting.
 */
export const verifyCsrfOrigin = (req: Request, _res: Response, next: NextFunction): void => {
    if (SAFE_METHODS.has(req.method)) {
        return next();
    }

    // Only enforce strictly when cookies are present on the request
    const hasAuthCookie = Boolean(
        req.cookies?.accessToken ||
        req.cookies?.refreshToken ||
        req.cookies?.guestChatToken
    );
    if (!hasAuthCookie && !isProduction()) {
        return next();
    }

    const originHeader = req.headers.origin;
    const refererHeader = req.headers.referer;

    // Non-browser clients (curl, server-to-server, Postman) omit both headers
    if (!originHeader && !refererHeader) {
        return next();
    }

    const allowedOrigins = new Set(getAllowedOrigins());
    const requestOrigin = originHeader
        ? extractOrigin(originHeader)
        : refererHeader
            ? extractOrigin(refererHeader)
            : null;

    if (!requestOrigin || !allowedOrigins.has(requestOrigin)) {
        return next(new AppError('Cross-site request blocked by origin policy.', 403));
    }

    next();
};
