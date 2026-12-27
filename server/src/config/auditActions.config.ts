/**
 * Single source of truth for which admin routes are written to the activity log
 * and how each one is described.
 *
 * Keys follow the format `"<HTTP METHOD> <route path relative to the admin router>"`,
 * exactly as declared in `routes/admin.routes.ts` (e.g. `PUT /categories/:id`).
 *
 * Routes that are NOT listed here are intentionally not logged by the audit
 * middleware. Routes that already write their own log inside a service
 * (user role / status changes) must stay out of this map to avoid duplicates.
 *
 * When adding a new admin route that should be audited, add one entry here and
 * the matching label in `client/src/pages/admin/components/activityLogs/activityLogMeta.ts`.
 */

export const AUDIT_RESOURCES = {
    CATEGORY: 'Category',
    BRAND: 'Brand',
    GUIDE: 'Guide',
    SETTINGS: 'Settings',
    REPORT: 'Report',
    USER: 'User',
} as const;

export type AuditResource = (typeof AUDIT_RESOURCES)[keyof typeof AUDIT_RESOURCES];

/**
 * High-level filter groups exposed to the admin dashboard so admins can narrow
 * logs quickly without picking from every individual action or resource.
 */
export const AUDIT_ACTION_GROUPS = {
    created: ['CATEGORY_CREATED', 'BRAND_CREATED', 'GUIDE_CREATED'],
    updated: [
        'CATEGORY_UPDATED',
        'BRAND_UPDATED',
        'GUIDE_UPDATED',
        'PAYMENT_SETTINGS_UPDATED',
        'CONTACT_SETTINGS_UPDATED',
        'UPDATE_USER_ROLE',
    ],
    status: [
        'CATEGORY_STATUS_CHANGED',
        'BRAND_STATUS_CHANGED',
        'ACTIVATE_USER',
        'DEACTIVATE_USER',
        'BAN_USER',
        'USER_STATUS_CHANGED',
    ],
    deleted: ['GUIDE_DELETED'],
    exported: ['ORDERS_EXPORTED'],
} as const;

export type AuditActionGroup = keyof typeof AUDIT_ACTION_GROUPS;

export const AUDIT_RESOURCE_GROUPS = {
    catalog: [AUDIT_RESOURCES.CATEGORY, AUDIT_RESOURCES.BRAND, AUDIT_RESOURCES.GUIDE],
    users: [AUDIT_RESOURCES.USER],
    settings: [AUDIT_RESOURCES.SETTINGS],
    reports: [AUDIT_RESOURCES.REPORT],
} as const;

export type AuditResourceGroup = keyof typeof AUDIT_RESOURCE_GROUPS;

export interface AuditActionDefinition {
    action: string;
    resource: AuditResource;
}

export const AUDIT_ACTIONS: Readonly<Record<string, AuditActionDefinition>> = {
    // Categories
    'POST /categories': { action: 'CATEGORY_CREATED', resource: AUDIT_RESOURCES.CATEGORY },
    'PUT /categories/:id': { action: 'CATEGORY_UPDATED', resource: AUDIT_RESOURCES.CATEGORY },
    'PATCH /categories/:id/toggle-status': {
        action: 'CATEGORY_STATUS_CHANGED',
        resource: AUDIT_RESOURCES.CATEGORY,
    },

    // Brands
    'POST /brands': { action: 'BRAND_CREATED', resource: AUDIT_RESOURCES.BRAND },
    'PUT /brands/:id': { action: 'BRAND_UPDATED', resource: AUDIT_RESOURCES.BRAND },
    'PATCH /brands/:id/toggle-status': {
        action: 'BRAND_STATUS_CHANGED',
        resource: AUDIT_RESOURCES.BRAND,
    },

    // Guides
    'POST /guides': { action: 'GUIDE_CREATED', resource: AUDIT_RESOURCES.GUIDE },
    'PUT /guides/:id': { action: 'GUIDE_UPDATED', resource: AUDIT_RESOURCES.GUIDE },
    'DELETE /guides/:id': { action: 'GUIDE_DELETED', resource: AUDIT_RESOURCES.GUIDE },

    // Settings
    'PUT /manual-payment': {
        action: 'PAYMENT_SETTINGS_UPDATED',
        resource: AUDIT_RESOURCES.SETTINGS,
    },
    'PUT /contact-settings': {
        action: 'CONTACT_SETTINGS_UPDATED',
        resource: AUDIT_RESOURCES.SETTINGS,
    },

    // Reports
    'GET /analytics/export-orders': {
        action: 'ORDERS_EXPORTED',
        resource: AUDIT_RESOURCES.REPORT,
    },
};

/** Builds the lookup key used by `AUDIT_ACTIONS`. */
export const buildAuditKey = (method: string, routePath: string): string =>
    `${method.toUpperCase()} ${routePath}`;

/** Additional route mappings used only to interpret older legacy log entries. */
const LEGACY_EXTRA_ACTIONS: Readonly<Record<string, AuditActionDefinition>> = {
    'PUT /users/:id/role': { action: 'UPDATE_USER_ROLE', resource: AUDIT_RESOURCES.USER },
};

const OBJECT_ID_SEGMENT_RE = /\/[0-9a-fA-F]{24}(?=\/|$)/g;
const OBJECT_ID_CAPTURE_RE = /\/([0-9a-fA-F]{24})(?=\/|$)/;

const KNOWN_CANONICAL_ACTIONS = new Set<string>([
    ...Object.values(AUDIT_ACTION_GROUPS).flat(),
]);

export const isCanonicalAuditAction = (action: string): boolean =>
    KNOWN_CANONICAL_ACTIONS.has(action);

export interface ResolvedLegacyAudit {
    action: string;
    resource: AuditResource;
    resourceId?: string;
}

/**
 * Normalizes legacy logs (e.g. `POST_ADMIN` with `details.path: "/api/v1/admin/categories"`)
 * into canonical `action` and `resource` values so old entries display with full specificity.
 */
export const resolveLegacyAuditFromDetails = (
    rawAction: string,
    details: Record<string, unknown> | null | undefined
): ResolvedLegacyAudit | null => {
    if (!details || typeof details !== 'object') return null;

    const rawPath = typeof details.path === 'string' ? details.path : '';
    if (!rawPath) return null;

    const rawMethod =
        typeof details.method === 'string' && details.method
            ? details.method.toUpperCase()
            : rawAction.split('_')[0]?.toUpperCase() || '';
    if (!rawMethod) return null;

    const cleanPath = rawPath.split('?')[0].replace(/\/+$/, '');
    const relativePath = cleanPath.replace(/^\/api\/v1\/admin(?=\/|$)/i, '').replace(/^\/admin(?=\/|$)/i, '');
    if (!relativePath) return null;

    const idMatch = relativePath.match(OBJECT_ID_CAPTURE_RE);
    const extractedId = idMatch?.[1];
    const normalizedRoutePath = relativePath.replace(OBJECT_ID_SEGMENT_RE, '/:id');
    const lookupKey = buildAuditKey(rawMethod, normalizedRoutePath);

    // Handle legacy user status updates with specific action codes based on payload
    if (lookupKey === 'PUT /users/:id/status') {
        const body = details.body && typeof details.body === 'object'
            ? (details.body as Record<string, unknown>)
            : undefined;
        const status = typeof body?.status === 'string' ? body.status.toLowerCase() : '';
        const action =
            status === 'banned'
                ? 'BAN_USER'
                : status === 'deactivated'
                  ? 'DEACTIVATE_USER'
                  : status === 'active'
                    ? 'ACTIVATE_USER'
                    : 'USER_STATUS_CHANGED';

        return { action, resource: AUDIT_RESOURCES.USER, resourceId: extractedId };
    }

    const definition = AUDIT_ACTIONS[lookupKey] ?? LEGACY_EXTRA_ACTIONS[lookupKey];
    if (!definition) return null;

    return {
        action: definition.action,
        resource: definition.resource,
        resourceId: extractedId,
    };
};
