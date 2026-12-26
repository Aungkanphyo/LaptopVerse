import { NextFunction, Request, Response } from 'express';
import { createLog } from '../services/logger.service';

const SENSITIVE_FIELDS = new Set([
    'password',
    'newpassword',
    'oldpassword',
    'confirmpassword',
    'passwordconfirm',
    'token',
    'accesstoken',
    'refreshtoken',
    'guesttoken',
    'twofactortoken',
    'secret',
    'twofactorsecret',
    'lastused2fatoken',
    'otp',
    'verificationotp',
    'resettoken',
    'creditcard',
    'cardnumber',
    'cvv',
    'authorization',
]);

/**
 * Recursively clones and redacts sensitive fields from audit payloads while
 * guarding against circular references and non-serializable values.
 */
const maskSensitiveData = (data: unknown, seen = new WeakSet<object>()): unknown => {
    if (data === null || data === undefined || typeof data !== 'object') {
        return data;
    }

    if (seen.has(data as object)) {
        return '[CIRCULAR]';
    }
    seen.add(data as object);

    if (Array.isArray(data)) {
        return data.map((item) => maskSensitiveData(item, seen));
    }

    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
        if (SENSITIVE_FIELDS.has(key.toLowerCase())) {
            result[key] = '[REDACTED]';
        } else if (typeof value === 'object' && value !== null) {
            result[key] = maskSensitiveData(value, seen);
        } else {
            result[key] = value;
        }
    }

    return result;
};

export const auditLogger = (req: Request, res: Response, next: NextFunction) => {
    // Log sensitive GET exports alongside all mutating admin requests
    const isSensitiveGet = req.method === 'GET' && req.originalUrl.includes('export');

    if (req.method === 'GET' && !isSensitiveGet) return next();

    res.on('finish', async () => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
            try {
                const detailsPayload =
                    req.method === 'GET'
                        ? maskSensitiveData(req.query)
                        : maskSensitiveData(req.body);

                await createLog({
                    admin: req.userId as string,
                    action: `${req.method}_${req.baseUrl.split('/').pop()?.toUpperCase()}`,
                    resource: req.baseUrl.split('/').slice(-1)[0] || 'unknown',
                    resourceId: req.params.id,
                    ipAddress: req.ip || req.socket.remoteAddress || '',
                    userAgent: req.headers['user-agent'] || '',
                    details: {
                        path: req.originalUrl,
                        body: detailsPayload,
                        method: req.method,
                    },
                });
            } catch (error) {
                console.error('Audit Log Error:', error);
            }
        }
    });

    next();
};
