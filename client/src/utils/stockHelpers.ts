import type { IProductStats, StockStatus } from '@/types/product.types';

export const LOW_STOCK_THRESHOLD = 5;

export type StockFilter = 'all' | StockStatus;

export const ADMIN_LOW_STOCK_URL = '/admin/products?stockStatus=low_stock';
export const ADMIN_OUT_OF_STOCK_URL = '/admin/products?stockStatus=out_of_stock';

const VALID_STOCK_STATUSES: ReadonlySet<StockStatus> = new Set<StockStatus>([
    'in_stock',
    'low_stock',
    'out_of_stock',
]);

/**
 * Resolves a product's mutually exclusive display tier from its stock quantity.
 */
export const getProductStockTier = (
    stock: number,
    threshold: number = LOW_STOCK_THRESHOLD
): StockStatus => {
    if (stock <= 0) return 'out_of_stock';
    if (stock <= threshold) return 'low_stock';
    return 'in_stock';
};

/**
 * Checks whether a product's stock matches an active admin stock status filter.
 * Keeps client-side real-time socket cache updates aligned with backend MongoDB filters.
 */
export const matchesStockStatusFilter = (
    stock: number,
    filter: StockStatus,
    threshold: number = LOW_STOCK_THRESHOLD
): boolean => getProductStockTier(stock, threshold) === filter;

/**
 * Safely parses the URL `stockStatus` query param into a valid `StockFilter`.
 */
export const parseStockStatusFilter = (raw: string | null): StockFilter =>
    raw && VALID_STOCK_STATUSES.has(raw as StockStatus)
        ? (raw as StockStatus)
        : 'all';

/**
 * Formats unit count labels with proper singular/plural wording.
 */
export const formatStockUnits = (stock: number): string => {
    const safeStock = Math.max(0, stock);
    return `${safeStock} ${safeStock === 1 ? 'unit' : 'units'} left`;
};

/**
 * Returns the aggregate count from `IProductStats` corresponding to a given `StockFilter`.
 */
export const getStockCountForFilter = (
    stats: IProductStats | undefined,
    filter: StockFilter
): number => {
    if (!stats) return 0;
    switch (filter) {
        case 'all':
            return stats.totalProducts ?? 0;
        case 'in_stock':
            return stats.inStock ?? 0;
        case 'low_stock':
            return stats.lowStock ?? 0;
        case 'out_of_stock':
            return stats.outOfStock ?? 0;
    }
};
