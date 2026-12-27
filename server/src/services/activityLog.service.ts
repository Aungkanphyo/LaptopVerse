import mongoose from 'mongoose';
import ActivityLog from '../models/activityLog.model';
import Category from '../models/category.model';
import Brand from '../models/brand.model';
import Guide from '../models/guide.model';
import User from '../models/user.model';
import {
    AUDIT_ACTION_GROUPS,
    AUDIT_RESOURCE_GROUPS,
    AUDIT_RESOURCES,
    isCanonicalAuditAction,
    resolveLegacyAuditFromDetails,
    type AuditActionGroup,
    type AuditResourceGroup,
} from '../config/auditActions.config';

const MAX_LIMIT = 100;

interface ActivityLogFilters {
    action?: unknown;
    resource?: unknown;
    adminId?: unknown;
}

/** Legacy MongoDB query clauses so grouped filters also match older `*_ADMIN` logs. */
const LEGACY_ACTION_GROUP_CLAUSES: Readonly<Record<AuditActionGroup, Record<string, unknown>>> = {
    created: { action: 'POST_ADMIN' },
    updated: {
        action: 'PUT_ADMIN',
        'details.path': { $not: /\/users\/[^/]+\/status(\?|$)/i },
    },
    status: {
        $or: [
            { action: 'PATCH_ADMIN' },
            { action: 'PUT_ADMIN', 'details.path': /\/users\/[^/]+\/status(\?|$)/i },
        ],
    },
    deleted: { action: 'DELETE_ADMIN' },
    exported: { action: 'GET_ADMIN' },
};

const LEGACY_RESOURCE_GROUP_CLAUSES: Readonly<Record<AuditResourceGroup, Record<string, unknown>>> = {
    catalog: {
        resource: 'admin',
        'details.path': /\/admin\/(categories|brands|guides)(\/|$|\?)/i,
    },
    users: {
        resource: 'admin',
        'details.path': /\/admin\/users(\/|$|\?)/i,
    },
    settings: {
        resource: 'admin',
        'details.path': /\/admin\/(manual-payment|contact-settings)(\/|$|\?)/i,
    },
    reports: {
        resource: 'admin',
        'details.path': /\/admin\/analytics\/export-orders(\/|$|\?)/i,
    },
};

const buildActionClause = (rawAction: string): Record<string, unknown> => {
    const trimmed = rawAction.trim();
    const groupKey = trimmed.toLowerCase();

    if (Object.prototype.hasOwnProperty.call(AUDIT_ACTION_GROUPS, groupKey)) {
        const key = groupKey as AuditActionGroup;
        return {
            $or: [
                { action: { $in: AUDIT_ACTION_GROUPS[key] } },
                LEGACY_ACTION_GROUP_CLAUSES[key],
            ],
        };
    }

    return { action: trimmed };
};

const buildResourceClause = (rawResource: string): Record<string, unknown> => {
    const trimmed = rawResource.trim();
    const groupKey = trimmed.toLowerCase();

    if (Object.prototype.hasOwnProperty.call(AUDIT_RESOURCE_GROUPS, groupKey)) {
        const key = groupKey as AuditResourceGroup;
        return {
            $or: [
                { resource: { $in: AUDIT_RESOURCE_GROUPS[key] } },
                LEGACY_RESOURCE_GROUP_CLAUSES[key],
            ],
        };
    }

    return { resource: trimmed };
};

const readBodyTargetName = (details: unknown): string | undefined => {
    if (!details || typeof details !== 'object') return undefined;
    const record = details as Record<string, unknown>;
    const body = record.body && typeof record.body === 'object'
        ? (record.body as Record<string, unknown>)
        : undefined;

    const candidates = [body?.name, body?.title, record.targetEmail, body?.email];
    const match = candidates.find(
        (value): value is string => typeof value === 'string' && value.trim().length > 0
    );

    return match?.trim();
};

const enrichActivityLogs = async <T extends Record<string, any>>(logs: T[]): Promise<T[]> => {
    // 1. Normalize legacy action/resource/resourceId and extract inline body target names
    const normalized = logs.map((log) => {
        const details =
            log.details && typeof log.details === 'object'
                ? (log.details as Record<string, unknown>)
                : undefined;

        let action = log.action as string;
        let resource = log.resource as string;
        let resourceId = typeof log.resourceId === 'string' ? log.resourceId : undefined;

        if (!isCanonicalAuditAction(action)) {
            const resolved = resolveLegacyAuditFromDetails(action, details);
            if (resolved) {
                action = resolved.action;
                resource = resolved.resource;
                resourceId = resourceId || resolved.resourceId;
            }
        }

        const targetName =
            (typeof log.targetName === 'string' && log.targetName.trim()
                ? log.targetName.trim()
                : undefined) || readBodyTargetName(details);

        return {
            ...log,
            action,
            resource,
            ...(resourceId ? { resourceId } : {}),
            ...(targetName ? { targetName } : {}),
        };
    });

    // 2. Batch-lookup missing target names from referenced collections (at most 1 query per resource)
    const missingByResource: Record<string, Set<string>> = {
        [AUDIT_RESOURCES.CATEGORY]: new Set(),
        [AUDIT_RESOURCES.BRAND]: new Set(),
        [AUDIT_RESOURCES.GUIDE]: new Set(),
        [AUDIT_RESOURCES.USER]: new Set(),
    };

    for (const log of normalized) {
        if (!log.targetName && log.resourceId && mongoose.isValidObjectId(log.resourceId)) {
            missingByResource[log.resource]?.add(log.resourceId);
        }
    }

    const [categories, brands, guides, users] = await Promise.all([
        missingByResource[AUDIT_RESOURCES.CATEGORY].size > 0
            ? Category.find({ _id: { $in: [...missingByResource[AUDIT_RESOURCES.CATEGORY]] } })
                  .select('name')
                  .lean()
            : [],
        missingByResource[AUDIT_RESOURCES.BRAND].size > 0
            ? Brand.find({ _id: { $in: [...missingByResource[AUDIT_RESOURCES.BRAND]] } })
                  .select('name')
                  .lean()
            : [],
        missingByResource[AUDIT_RESOURCES.GUIDE].size > 0
            ? Guide.find({ _id: { $in: [...missingByResource[AUDIT_RESOURCES.GUIDE]] } })
                  .select('title')
                  .lean()
            : [],
        missingByResource[AUDIT_RESOURCES.USER].size > 0
            ? User.find({ _id: { $in: [...missingByResource[AUDIT_RESOURCES.USER]] } })
                  .select('fullName email')
                  .lean()
            : [],
    ]);

    const nameLookup = new Map<string, string>();
    for (const item of categories) {
        if (item.name) nameLookup.set(`${AUDIT_RESOURCES.CATEGORY}:${item._id.toString()}`, item.name);
    }
    for (const item of brands) {
        if (item.name) nameLookup.set(`${AUDIT_RESOURCES.BRAND}:${item._id.toString()}`, item.name);
    }
    for (const item of guides) {
        if (item.title) nameLookup.set(`${AUDIT_RESOURCES.GUIDE}:${item._id.toString()}`, item.title);
    }
    for (const item of users) {
        const displayName = item.fullName || item.email;
        if (displayName) nameLookup.set(`${AUDIT_RESOURCES.USER}:${item._id.toString()}`, displayName);
    }

    return normalized.map((log) => {
        if (log.targetName || !log.resourceId) return log;
        const resolvedName = nameLookup.get(`${log.resource}:${log.resourceId}`);
        return resolvedName ? { ...log, targetName: resolvedName } : log;
    });
};

export const getActivityLogs = async (
    rawPage: number = 1,
    rawLimit: number = 20,
    filters: ActivityLogFilters = {}
) => {
    const page = Math.max(1, Number.isFinite(rawPage) ? Math.floor(rawPage) : 1);
    const limit = Math.min(MAX_LIMIT, Math.max(1, Number.isFinite(rawLimit) ? Math.floor(rawLimit) : 20));
    const skip = (page - 1) * limit;

    const clauses: Record<string, unknown>[] = [];
    if (typeof filters.action === 'string' && filters.action.trim()) {
        clauses.push(buildActionClause(filters.action));
    }
    if (typeof filters.resource === 'string' && filters.resource.trim()) {
        clauses.push(buildResourceClause(filters.resource));
    }
    if (typeof filters.adminId === 'string' && mongoose.isValidObjectId(filters.adminId)) {
        clauses.push({ admin: new mongoose.Types.ObjectId(filters.adminId) });
    }

    const query: Record<string, unknown> =
        clauses.length === 0 ? {} : clauses.length === 1 ? clauses[0] : { $and: clauses };

    const [rawLogs, total] = await Promise.all([
        ActivityLog.find(query)
            .populate('admin', 'fullName email')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        ActivityLog.countDocuments(query),
    ]);

    const logs = await enrichActivityLogs(rawLogs);

    return {
        logs,
        pagination: {
            total,
            page,
            pages: Math.ceil(total / limit),
            hasNextPage: page * limit < total,
            hasPrevPage: page > 1,
        },
    };
};
