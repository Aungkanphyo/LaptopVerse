import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const DEFAULT_DEV_ORIGIN = 'http://localhost:5173';

/**
 * Normalizes an origin URL by trimming whitespace and stripping trailing slashes.
 * Returns null if the string is not a valid HTTP(S) origin.
 */
const normalizeOrigin = (raw: string): string | null => {
    const trimmed = raw.trim().replace(/\/+$/, '');
    if (!trimmed) return null;

    try {
        const parsed = new URL(trimmed);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            return null;
        }
        return parsed.origin;
    } catch {
        return null;
    }
};

export const isProduction = (): boolean => process.env.NODE_ENV === 'production';

/**
 * Reads a required environment variable or exits the process immediately on startup.
 */
export const getRequiredEnv = (key: string): string => {
    const value = process.env[key]?.trim();
    if (!value) {
        console.error(`CRITICAL ERROR: Environment variable ${key} is not set.`);
        process.exit(1);
    }
    return value;
};

/**
 * Returns Express `trust proxy` configuration.
 * Defaults to 1 hop in production (Render, Railway, Vercel, Nginx) so
 * rate limiters and req.ip reflect the real client IP instead of the proxy IP.
 */
export const getTrustProxySetting = (): boolean | number => {
    const raw = process.env.TRUST_PROXY?.trim().toLowerCase();
    if (!raw) {
        return isProduction() ? 1 : false;
    }
    if (raw === 'true') return 1;
    if (raw === 'false' || raw === '0') return false;

    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : isProduction() ? 1 : false;
};

/**
 * Parses allowed CORS / CSRF origins from CLIENT_URL (supports comma-separated list)
 * and optional CORS_ORIGINS. Falls back to localhost:5173 outside production.
 */
export const getAllowedOrigins = (): string[] => {
    const rawSources = [
        process.env.CLIENT_URL || '',
        process.env.CORS_ORIGINS || '',
    ]
        .join(',')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

    const origins = new Set<string>();
    for (const candidate of rawSources) {
        const normalized = normalizeOrigin(candidate);
        if (normalized) {
            origins.add(normalized);
        }
    }

    if (origins.size === 0) {
        if (isProduction()) {
            console.error('CRITICAL ERROR: CLIENT_URL (or CORS_ORIGINS) must be configured in production.');
            process.exit(1);
        }
        origins.add(DEFAULT_DEV_ORIGIN);
    }

    return Array.from(origins);
};

/**
 * Returns the primary frontend base URL (without trailing slash) for redirects and emails.
 */
export const getClientUrl = (): string => {
    const origins = getAllowedOrigins();
    return origins[0];
};

export type CookieSameSite = 'lax' | 'none' | 'strict';

/**
 * Resolves cookie SameSite mode:
 * - Use `COOKIE_SAMESITE=none` for cross-site deployments (e.g. *.vercel.app + *.onrender.com).
 * - Use `COOKIE_SAMESITE=lax` (default) for same-site subdomains (e.g. app.domain.com + api.domain.com).
 */
export const getCookieSameSite = (): CookieSameSite => {
    const raw = process.env.COOKIE_SAMESITE?.trim().toLowerCase();
    if (raw === 'none' || raw === 'strict' || raw === 'lax') {
        if (raw === 'none' && !isProduction()) {
            // Browsers require Secure with SameSite=None; keep Lax on plain-HTTP localhost
            return 'lax';
        }
        return raw;
    }
    return 'lax';
};

/**
 * Returns optional Cookie Domain.
 * - Omitted in development so localhost cookies work on any port.
 * - Omitted when SameSite=None unless explicitly configured (host-only cookie is safest for PaaS).
 */
export const getCookieDomain = (): string | undefined => {
    if (!isProduction()) return undefined;
    const raw = process.env.COOKIE_DOMAIN?.trim();
    if (!raw || raw === 'localhost') return undefined;
    return raw;
};

/**
 * Derives a domain-separated HMAC secret for signing guest chat tokens.
 * Uses GUEST_CHAT_SECRET when configured, otherwise derives deterministically
 * from JWT_ACCESS_SECRET so multi-instance deployments share the same key.
 */
export const getGuestChatSecret = (): string => {
    const explicit = process.env.GUEST_CHAT_SECRET?.trim();
    if (explicit) return explicit;

    const baseSecret = getRequiredEnv('JWT_ACCESS_SECRET');
    return crypto
        .createHmac('sha256', baseSecret)
        .update('laptopverse:guest-chat-token:v1')
        .digest('hex');
};
