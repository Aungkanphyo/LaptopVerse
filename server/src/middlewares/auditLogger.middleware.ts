import { NextFunction, Request, Response } from 'express';
import { createLog } from '../services/logger.service';
import { AUDIT_ACTIONS, buildAuditKey } from '../config/auditActions.config';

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

const MAX_TARGET_NAME_LENGTH = 120;

/**
 * Extracts a human-readable name for the affected item (e.g. a category name or
 * guide title) from the request body, so the log can say *what* was changed.
 */
const extractTargetName = (body: unknown): string | undefined => {
    if (!body || typeof body !== 'object') return undefined;

    const { name, title } = body as Record<string, unknown>;
    const candidate = [name, title].find(
        (value): value is string => typeof value === 'string' && value.trim().length > 0
    );

    return candidate?.trim().slice(0, MAX_TARGET_NAME_LENGTH);
};

/**
 * Records admin activity for the routes declared in `AUDIT_ACTIONS`.
 * Only successful (2xx) requests are logged; failures never reach the audit trail.
 */
export const auditLogger = (req: Request, res: Response, next: NextFunction) => {
    res.on('finish', async () => {
        if (res.statusCode < 200 || res.statusCode >= 300 || !req.route) return;

        // `req.route` is only populated once the final route handler has matched.
        const definition = AUDIT_ACTIONS[buildAuditKey(req.method, req.route.path)];
        if (!definition) return;

        try {
            const payload = req.method === 'GET' ? req.query : req.body;
            const localTargetName =
                typeof res.locals.auditTargetName === 'string' && res.locals.auditTargetName.trim()
                    ? res.locals.auditTargetName.trim().slice(0, MAX_TARGET_NAME_LENGTH)
                    : undefined;
            const localResourceId =
                typeof res.locals.auditResourceId === 'string' && res.locals.auditResourceId.trim()
                    ? res.locals.auditResourceId.trim()
                    : undefined;

            const localDetails =
                res.locals.auditDetails && typeof res.locals.auditDetails === 'object'
                    ? (res.locals.auditDetails as Record<string, unknown>)
                    : undefined;

            await createLog({
                admin: req.userId as string,
                action: definition.action,
                resource: definition.resource,
                resourceId: req.params.id || localResourceId,
                targetName: localTargetName || extractTargetName(req.body),
                ipAddress: req.ip || req.socket.remoteAddress || '',
                userAgent: req.headers['user-agent'] || '',
                details: {
                    path: req.originalUrl,
                    method: req.method,
                    body: maskSensitiveData(payload),
                    ...(localDetails ? (maskSensitiveData(localDetails) as Record<string, unknown>) : {}),
                },
            });
        } catch (error) {
            console.error('Audit Log Error:', error);
        }
    });

    next();
};
