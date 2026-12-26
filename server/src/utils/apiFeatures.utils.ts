import { Query } from 'mongoose';

interface QueryString {
    keyword?: string;
    sort?: string;
    page?: string;
    limit?: string;
    [key: string]: unknown;
}

const ALLOWED_RANGE_OPERATORS = new Set(['gt', 'gte', 'lt', 'lte']);
const NUMERIC_FILTER_FIELDS = new Set(['price', 'stock', 'screenSize', 'ratings']);
const MAX_PAGINATION_LIMIT = 100;
const DEFAULT_PAGINATION_LIMIT = 10;

export const escapeRegex = (value: string): string =>
    value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseFiniteNumber = (raw: unknown): number | null => {
    if (typeof raw !== 'string' && typeof raw !== 'number') return null;
    const num = Number(raw);
    return Number.isFinite(num) ? num : null;
};

export interface FilterOptions {
    allowedFields?: string[];
    numericFields?: string[];
}

export class APIFeatures {
    query: Query<any[], any>;
    queryString: QueryString;

    constructor(query: Query<any[], any>, queryString: QueryString) {
        this.query = query;
        this.queryString = queryString;
    }

    /**
     * Case-insensitive substring search across allowlisted fields (regex-escaped).
     */
    search(
        searchFields: string[] = ['name', 'description'],
        extraConditions: Record<string, any>[] = []
    ) {
        const rawKeyword =
            typeof this.queryString.keyword === 'string'
                ? this.queryString.keyword.trim()
                : '';

        if (rawKeyword) {
            const safeKeyword = escapeRegex(rawKeyword);
            const searchConditions: Record<string, any>[] = [
                ...searchFields.map((field) => ({
                    [field]: {
                        $regex: safeKeyword,
                        $options: 'i',
                    },
                })),
                ...extraConditions,
            ];
            this.query = this.query.and([{ $or: searchConditions }]);
        }

        return this;
    }

    /**
     * Safe equality & range filtering:
     * - Restricts keys to `allowedFields` when provided.
     * - Accepts only `gt`, `gte`, `lt`, `lte` operators on keys (never string-replaces values).
     * - Drops unexpected nested objects to block MongoDB operator injection (e.g. `$ne`, `$where`).
     */
    filter(options: FilterOptions = {}) {
        const allowedSet = options.allowedFields ? new Set(options.allowedFields) : null;
        const numericSet = options.numericFields
            ? new Set(options.numericFields)
            : NUMERIC_FILTER_FIELDS;

        const excludedFields = new Set(['keyword', 'page', 'sort', 'limit']);
        const safeFilter: Record<string, any> = {};

        for (const [rawKey, rawValue] of Object.entries(this.queryString)) {
            if (excludedFields.has(rawKey) || rawValue === undefined || rawValue === '') {
                continue;
            }

            // Block any Mongo operator or dot-notation key directly
            if (rawKey.startsWith('$') || rawKey.includes('.')) {
                continue;
            }

            // Form 1: flat bracket notation e.g. "price[gte]=1000"
            const bracketMatch = rawKey.match(/^([a-zA-Z0-9_]+)\[([a-zA-Z]+)\]$/);
            if (bracketMatch) {
                const [, field, operator] = bracketMatch;
                if (allowedSet && !allowedSet.has(field)) continue;
                if (!ALLOWED_RANGE_OPERATORS.has(operator)) continue;

                const numVal = numericSet.has(field) ? parseFiniteNumber(rawValue) : null;
                if (numericSet.has(field) && numVal === null) continue;

                if (!safeFilter[field] || typeof safeFilter[field] !== 'object') {
                    safeFilter[field] = {};
                }
                safeFilter[field][`$${operator}`] = numericSet.has(field) ? numVal : String(rawValue);
                continue;
            }

            // Form 2: Express parsed nested object e.g. { price: { gte: '1000' } }
            if (typeof rawValue === 'object' && rawValue !== null && !Array.isArray(rawValue)) {
                if (allowedSet && !allowedSet.has(rawKey)) continue;
                const rangeConditions: Record<string, any> = {};
                for (const [op, opVal] of Object.entries(rawValue as Record<string, unknown>)) {
                    if (!ALLOWED_RANGE_OPERATORS.has(op)) continue;
                    if (numericSet.has(rawKey)) {
                        const numVal = parseFiniteNumber(opVal);
                        if (numVal !== null) rangeConditions[`$${op}`] = numVal;
                    } else if (typeof opVal === 'string') {
                        rangeConditions[`$${op}`] = opVal;
                    }
                }
                if (Object.keys(rangeConditions).length > 0) {
                    safeFilter[rawKey] = rangeConditions;
                }
                continue;
            }

            // Form 3: primitive equality match
            if (allowedSet && !allowedSet.has(rawKey)) continue;
            if (typeof rawValue !== 'string' && typeof rawValue !== 'number' && typeof rawValue !== 'boolean') {
                continue;
            }

            if (numericSet.has(rawKey)) {
                const numVal = parseFiniteNumber(rawValue);
                if (numVal !== null) safeFilter[rawKey] = numVal;
            } else if (rawValue === 'true' || rawValue === 'false') {
                safeFilter[rawKey] = rawValue === 'true';
            } else {
                safeFilter[rawKey] = rawValue;
            }
        }

        if (Object.keys(safeFilter).length > 0) {
            this.query = this.query.find(safeFilter);
        }
        return this;
    }

    /**
     * Sorts by allowlisted fields (when provided), defaulting to newest first.
     */
    sort(allowedFields?: string[]) {
        if (typeof this.queryString.sort === 'string' && this.queryString.sort.trim()) {
            const allowedSet = allowedFields ? new Set(allowedFields) : null;
            const safeSortFields = this.queryString.sort
                .split(',')
                .map((token) => token.trim())
                .filter((token) => {
                    if (!token) return false;
                    const bareField = token.startsWith('-') ? token.slice(1) : token;
                    if (!/^[a-zA-Z0-9_]+$/.test(bareField)) return false;
                    return !allowedSet || allowedSet.has(bareField);
                });

            if (safeSortFields.length > 0) {
                this.query = this.query.sort(safeSortFields.join(' '));
                return this;
            }
        }

        this.query = this.query.sort('-createdAt');
        return this;
    }

    /**
     * Paginates results with a hard upper bound to prevent memory/DB exhaustion.
     */
    paginate(maxLimit: number = MAX_PAGINATION_LIMIT) {
        const page = Math.max(1, parseInt(String(this.queryString.page || '1'), 10) || 1);
        const parsedLimit = parseInt(String(this.queryString.limit || DEFAULT_PAGINATION_LIMIT), 10);
        const limit = Math.min(maxLimit, Math.max(1, Number.isFinite(parsedLimit) ? parsedLimit : DEFAULT_PAGINATION_LIMIT));
        const skip = (page - 1) * limit;
        this.query = this.query.skip(skip).limit(limit);
        return this;
    }
}
