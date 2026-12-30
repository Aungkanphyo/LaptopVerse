export const LOW_STOCK_THRESHOLD = 5;

export const STOCK_STATUS_FILTERS = ['in_stock', 'low_stock', 'out_of_stock'] as const;

export type StockStatusFilter = (typeof STOCK_STATUS_FILTERS)[number];

export const VALID_STOCK_STATUSES = new Set<StockStatusFilter>(STOCK_STATUS_FILTERS);

/**
 * Builds the MongoDB `stock` filter expression for a normalized admin stock status filter.
 * - `in_stock`: healthy inventory strictly above the low-stock threshold (> 5)
 * - `low_stock`: remaining inventory within the low-stock band (1..5)
 * - `out_of_stock`: depleted inventory (<= 0)
 */
export const buildStockStatusFilter = (status: StockStatusFilter): Record<string, number> => {
    switch (status) {
        case 'in_stock':
            return { $gt: LOW_STOCK_THRESHOLD };
        case 'low_stock':
            return { $gt: 0, $lte: LOW_STOCK_THRESHOLD };
        case 'out_of_stock':
            return { $lte: 0 };
    }
};
