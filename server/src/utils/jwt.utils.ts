import crypto from 'crypto';
import { CookieOptions, Response } from 'express';
import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken';
import {
    getCookieDomain,
    getCookieSameSite,
    getGuestChatSecret,
    getRequiredEnv,
    isProduction,
} from '../config/env.config';
import { IUserDocument } from '../models/user.model';

const ACCESS_SECRET = getRequiredEnv('JWT_ACCESS_SECRET');
const REFRESH_SECRET = getRequiredEnv('JWT_REFRESH_SECRET');

const ACCESS_EXPIRY: string = getRequiredEnv('JWT_ACCESS_EXPIRY');
const REFRESH_EXPIRY: string = getRequiredEnv('JWT_REFRESH_EXPIRY');

const GUEST_CHAT_COOKIE_NAME = 'guestChatToken';
const GUEST_CHAT_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const GUEST_ID_REGEX = /^guest_[a-zA-Z0-9_-]{8,80}$/;

const parseExpiryToMs = (expiry: string): number => {
    const unit = expiry.slice(-1);
    const value = parseInt(expiry.slice(0, -1), 10);

    if (isNaN(value)) {
        const rawValue = parseInt(expiry, 10);
        return isNaN(rawValue) ? 15 * 60 * 1000 : rawValue * 1000;
    }

    switch (unit) {
        case 'd': return value * 24 * 60 * 60 * 1000;
        case 'h': return value * 60 * 60 * 1000;
        case 'm': return value * 60 * 1000;
        case 's': return value * 1000;
        default: return parseInt(expiry, 10) * 1000;
    }
};

export const getBaseCookieOptions = (): CookieOptions => {
    const sameSite = getCookieSameSite();
    const domain = getCookieDomain();

    return {
        httpOnly: true,
        secure: isProduction() || sameSite === 'none',
        sameSite,
        path: '/',
        ...(domain ? { domain } : {}),
    };
};

export interface TokenPayload extends JwtPayload {
    id: string;
    role: string;
    sid: string;
    tv: number;
}

// Access Token generate (bound to session ID & tokenVersion for instant revocation)
export const generateAccessToken = (
    userId: string,
    role: string,
    sessionId: string,
    tokenVersion: number = 0
): string => {
    const payload = { id: userId, role, sid: sessionId, tv: tokenVersion };
    return jwt.sign(payload, ACCESS_SECRET, {
        expiresIn: ACCESS_EXPIRY as SignOptions['expiresIn'],
    });
};

// Refresh Token generate (bound to session ID & tokenVersion for instant revocation)
export const generateRefreshToken = (
    userId: string,
    role: string,
    sessionId: string,
    tokenVersion: number = 0
): string => {
    const payload = { id: userId, role, sid: sessionId, tv: tokenVersion };
    return jwt.sign(payload, REFRESH_SECRET, {
        expiresIn: REFRESH_EXPIRY as SignOptions['expiresIn'],
    });
};

// Access Token cookie helper
export const setAccessTokenCookie = (res: Response, accessToken: string): void => {
    const baseCookieOptions = getBaseCookieOptions();
    res.cookie('accessToken', accessToken, {
        ...baseCookieOptions,
        maxAge: parseExpiryToMs(ACCESS_EXPIRY),
    });
};

// Clear only the Access Token cookie with matching options
export const clearAccessTokenCookie = (res: Response): void => {
    const baseCookieOptions = getBaseCookieOptions();
    res.clearCookie('accessToken', baseCookieOptions);
};

// Tokens are stored in HttpOnly cookies and bound to the server-side session record
export const sendTokenAsCookie = (
    res: Response,
    user: IUserDocument,
    sessionId: string
): { accessToken: string } => {
    const userId = user._id.toString();
    const userRole = user.role;
    const tokenVersion = user.tokenVersion ?? 0;

    const accessToken = generateAccessToken(userId, userRole, sessionId, tokenVersion);
    const refreshToken = generateRefreshToken(userId, userRole, sessionId, tokenVersion);

    const baseCookieOptions = getBaseCookieOptions();

    setAccessTokenCookie(res, accessToken);

    res.cookie('refreshToken', refreshToken, {
        ...baseCookieOptions,
        maxAge: parseExpiryToMs(REFRESH_EXPIRY),
    });
    return { accessToken };
};

// Delete auth cookies and log out
export const clearTokensFromCookie = (res: Response): void => {
    const baseCookieOptions = getBaseCookieOptions();
    clearAccessTokenCookie(res);
    res.clearCookie('refreshToken', baseCookieOptions);
};

// Function to verify the refresh token
export const verifyRefreshToken = (token: string): TokenPayload => {
    return jwt.verify(token, REFRESH_SECRET) as TokenPayload;
};

// Function to verify the access token
export const verifyAccessToken = (token: string): TokenPayload => {
    return jwt.verify(token, ACCESS_SECRET) as TokenPayload;
};

/**
 * Generates a fresh, unpredictable guest chat identifier.
 */
export const generateGuestId = (): string => `guest_${crypto.randomUUID()}`;

/**
 * Creates a server-signed HMAC-SHA256 guest chat token (`<guestId>.<expMs>.<sigHex>`).
 * Prevents guests from impersonating other guests by supplying arbitrary guest IDs.
 */
export const signGuestChatToken = (guestId: string): string => {
    const exp = Date.now() + GUEST_CHAT_TOKEN_TTL_MS;
    const payload = `${guestId}.${exp}`;
    const signature = crypto
        .createHmac('sha256', getGuestChatSecret())
        .update(payload)
        .digest('hex');
    return `${payload}.${signature}`;
};

/**
 * Verifies a server-signed guest chat token using constant-time comparison.
 * Returns the verified guestId, or null if malformed, expired, or tampered.
 */
export const verifyGuestChatToken = (token: unknown): string | null => {
    if (typeof token !== 'string') return null;

    const parts = token.trim().split('.');
    if (parts.length !== 3) return null;

    const [guestId, expStr, providedSig] = parts;
    if (!GUEST_ID_REGEX.test(guestId)) return null;

    const exp = Number(expStr);
    if (!Number.isFinite(exp) || Date.now() > exp) return null;

    const payload = `${guestId}.${expStr}`;
    const expectedSig = crypto
        .createHmac('sha256', getGuestChatSecret())
        .update(payload)
        .digest('hex');

    if (providedSig.length !== expectedSig.length) return null;

    try {
        const providedBuf = Buffer.from(providedSig, 'hex');
        const expectedBuf = Buffer.from(expectedSig, 'hex');
        if (providedBuf.length !== expectedBuf.length) return null;
        if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;
        return guestId;
    } catch {
        return null;
    }
};

export const setGuestChatCookie = (res: Response, guestToken: string): void => {
    res.cookie(GUEST_CHAT_COOKIE_NAME, guestToken, {
        ...getBaseCookieOptions(),
        maxAge: GUEST_CHAT_TOKEN_TTL_MS,
    });
};

export const clearGuestChatCookie = (res: Response): void => {
    res.clearCookie(GUEST_CHAT_COOKIE_NAME, getBaseCookieOptions());
};

const getTwoFactorPendingSecret = (): string =>
    crypto
        .createHmac('sha256', ACCESS_SECRET)
        .update('laptopverse:2fa-pending:v1')
        .digest('hex');

export interface TwoFactorPendingPayload extends JwtPayload {
    id: string;
    tv: number;
    purpose: '2fa_login';
}

/**
 * Issues a short-lived signed challenge token proving the user already passed password auth.
 * Cannot be reused as an access or refresh token.
 */
export const signTwoFactorPendingToken = (userId: string, tokenVersion: number = 0): string => {
    return jwt.sign(
        { id: userId, tv: tokenVersion, purpose: '2fa_login' },
        getTwoFactorPendingSecret(),
        { expiresIn: '5m' }
    );
};

export const verifyTwoFactorPendingToken = (token: string): TwoFactorPendingPayload => {
    const decoded = jwt.verify(token, getTwoFactorPendingSecret()) as TwoFactorPendingPayload;
    if (!decoded || decoded.purpose !== '2fa_login' || !decoded.id) {
        throw new Error('Invalid 2FA challenge token');
    }
    return decoded;
};
