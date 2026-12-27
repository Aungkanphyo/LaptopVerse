import type { IActivityLogItem } from '@/types/admin.types';

/**
 * Presentation metadata for activity logs.
 *
 * Action codes are produced by the server (`server/src/config/auditActions.config.ts`
 * and `admin.service.ts`). To support a new action, add ONE entry to `ACTION_META`;
 * badges, filters and sentences all derive from it.
 */

export type LogTone = 'success' | 'info' | 'warning' | 'danger';

interface ActionMeta {
    /** Short name shown in badges and the action filter. */
    label: string;
    /** Used in the sentence when the item has a name: `<admin> <phrase> "<name>"`. */
    phrase: string;
    /** Used in the sentence when the item has no name. Falls back to `phrase`. */
    phraseWithoutTarget?: string;
    tone: LogTone;
}

export const ACTION_META: Readonly<Record<string, ActionMeta>> = {
    CATEGORY_CREATED: { label: 'Category created', phrase: 'created category', phraseWithoutTarget: 'created a category', tone: 'success' },
    CATEGORY_UPDATED: { label: 'Category updated', phrase: 'updated category', phraseWithoutTarget: 'updated a category', tone: 'info' },
    CATEGORY_STATUS_CHANGED: { label: 'Category status changed', phrase: 'changed the visibility of category', phraseWithoutTarget: 'changed the visibility of a category', tone: 'warning' },

    BRAND_CREATED: { label: 'Brand created', phrase: 'created brand', phraseWithoutTarget: 'created a brand', tone: 'success' },
    BRAND_UPDATED: { label: 'Brand updated', phrase: 'updated brand', phraseWithoutTarget: 'updated a brand', tone: 'info' },
    BRAND_STATUS_CHANGED: { label: 'Brand status changed', phrase: 'changed the visibility of brand', phraseWithoutTarget: 'changed the visibility of a brand', tone: 'warning' },

    GUIDE_CREATED: { label: 'Guide created', phrase: 'created guide', phraseWithoutTarget: 'created a guide', tone: 'success' },
    GUIDE_UPDATED: { label: 'Guide updated', phrase: 'updated guide', phraseWithoutTarget: 'updated a guide', tone: 'info' },
    GUIDE_DELETED: { label: 'Guide deleted', phrase: 'deleted guide', phraseWithoutTarget: 'deleted a guide', tone: 'danger' },

    PAYMENT_SETTINGS_UPDATED: { label: 'Payment settings updated', phrase: 'updated the payment settings', tone: 'info' },
    CONTACT_SETTINGS_UPDATED: { label: 'Contact settings updated', phrase: 'updated the contact settings', tone: 'info' },
    ORDERS_EXPORTED: { label: 'Orders exported', phrase: 'exported the orders report', tone: 'warning' },

    UPDATE_USER_ROLE: { label: 'User role changed', phrase: "changed the role of", phraseWithoutTarget: "changed a user's role", tone: 'info' },
    BAN_USER: { label: 'User banned', phrase: 'banned user', phraseWithoutTarget: 'banned a user', tone: 'danger' },
    DEACTIVATE_USER: { label: 'User deactivated', phrase: 'deactivated user', phraseWithoutTarget: 'deactivated a user', tone: 'warning' },
    ACTIVATE_USER: { label: 'User activated', phrase: 'activated user', phraseWithoutTarget: 'activated a user', tone: 'success' },
    USER_STATUS_CHANGED: { label: 'User status changed', phrase: 'changed the status of user', phraseWithoutTarget: "changed a user's status", tone: 'warning' },
};

export const RESOURCE_LABELS: Readonly<Record<string, string>> = {
    Category: 'Categories',
    Brand: 'Brands',
    Guide: 'Guides',
    User: 'Users',
    Settings: 'Settings',
    Report: 'Reports',
};

export interface FilterOption {
    readonly value: string;
    readonly label: string;
}

/**
 * Concise, grouped filter options matched by the server (`AUDIT_ACTION_GROUPS`
 * and `AUDIT_RESOURCE_GROUPS` in `server/src/config/auditActions.config.ts`).
 */
export const ACTION_FILTER_OPTIONS: readonly FilterOption[] = [
    { value: 'created', label: 'Created' },
    { value: 'updated', label: 'Updated' },
    { value: 'status', label: 'Status changed' },
    { value: 'deleted', label: 'Deleted' },
    { value: 'exported', label: 'Exported' },
];

export const RESOURCE_FILTER_OPTIONS: readonly FilterOption[] = [
    { value: 'catalog', label: 'Catalog' },
    { value: 'users', label: 'Users' },
    { value: 'settings', label: 'Settings' },
    { value: 'reports', label: 'Reports' },
];

const TONE_CLASSES: Record<LogTone, string> = {
    success: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    info: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
    warning: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    danger: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
};

const NEUTRAL_CLASSES = 'bg-slate-500/15 text-slate-300 border-slate-500/30';

/** Older entries were stored with raw codes such as `POST_ADMIN`; treat them as generic. */
const LEGACY_ACTION_LABEL = 'Admin change';
const LEGACY_ACTION_PHRASE = 'made a change';

export const getActionLabel = (action: string): string =>
    ACTION_META[action]?.label ?? LEGACY_ACTION_LABEL;

export const getActionBadgeClass = (action: string): string => {
    const meta = ACTION_META[action];
    return meta ? TONE_CLASSES[meta.tone] : NEUTRAL_CLASSES;
};

export const getResourceLabel = (resource: string): string =>
    RESOURCE_LABELS[resource] ?? 'Other';

export const getLogAdminInfo = (admin: IActivityLogItem['admin']) => {
    if (!admin) {
        return { name: 'System', email: '', id: '' };
    }
    if (typeof admin === 'string') {
        return { name: 'Unknown admin', email: '', id: admin };
    }
    return {
        name: admin.fullName || 'Unknown admin',
        email: admin.email || '',
        id: admin._id || '',
    };
};

export interface LogDescription {
    /** Text before the item name, e.g. "created category". */
    phrase: string;
    /** Name of the affected item, if known. */
    target?: string;
    /** Extra context such as "Role: user → admin". */
    change?: string;
}

const readString = (value: unknown): string | undefined =>
    typeof value === 'string' && value.trim() ? value.trim() : undefined;

const readDetailsBody = (details: IActivityLogItem['details']): Record<string, unknown> | undefined =>
    details?.body && typeof details.body === 'object'
        ? (details.body as Record<string, unknown>)
        : undefined;

const describeChange = (details: IActivityLogItem['details']): string | undefined => {
    if (!details) return undefined;

    const roleFrom = readString(details.from);
    const roleTo = readString(details.to);
    if (roleFrom && roleTo) return `Role: ${roleFrom} → ${roleTo}`;

    const statusFrom = readString(details.previousStatus);
    const statusTo = readString(details.currentStatus);
    if (statusFrom && statusTo) return `Status: ${statusFrom} → ${statusTo}`;

    // Legacy user role / status logs recorded the new value inside `details.body`
    const body = readDetailsBody(details);
    const nextRole = readString(body?.role);
    if (nextRole) return `New role: ${nextRole}`;

    const nextStatus = readString(body?.status);
    if (nextStatus) return `New status: ${nextStatus}`;

    return undefined;
};

const METHOD_VERBS: Readonly<Record<string, string>> = {
    POST: 'created',
    PUT: 'updated',
    PATCH: 'updated',
    DELETE: 'deleted',
    GET: 'exported',
};

const describeFallbackPhrase = (log: IActivityLogItem): string => {
    const method = (readString(log.details?.method) || log.action.split('_')[0] || '').toUpperCase();
    const verb = METHOD_VERBS[method];
    const rawPath = readString(log.details?.path);

    if (verb && rawPath) {
        const cleanPath = rawPath
            .split('?')[0]
            .replace(/^\/api\/v1\/(admin\/)?/i, '')
            .replace(/^\/admin\/?/i, '');
        const firstSegment = cleanPath.split('/').find(Boolean);
        if (firstSegment) {
            const readableArea = firstSegment.replace(/[-_]+/g, ' ');
            return `${verb} ${readableArea}`;
        }
    }

    return LEGACY_ACTION_PHRASE;
};

export const describeLog = (log: IActivityLogItem): LogDescription => {
    const meta = ACTION_META[log.action];
    const body = readDetailsBody(log.details);
    const target =
        readString(log.targetName) ||
        readString(log.details?.targetEmail) ||
        readString(body?.name) ||
        readString(body?.title) ||
        readString(body?.email);
    const change = describeChange(log.details);

    if (!meta) {
        return {
            phrase: describeFallbackPhrase(log),
            target,
            change,
        };
    }

    return {
        phrase: target ? meta.phrase : (meta.phraseWithoutTarget ?? meta.phrase),
        target,
        change,
    };
};
