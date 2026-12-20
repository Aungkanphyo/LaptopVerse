export interface IDashboardSummary {
    totalUsers: number;
    totalOrders: number;
    totalRevenue: number;
}

export interface IDailySalesPoint {
    _id: string; // YYYY-MM-DD
    sales: number;
    orderCount: number;
}

export interface ITopSellingProduct {
    _id: string;
    name: string;
    totalQuantity: number;
    totalRevenue: number;
}

export interface ILowStockProduct {
    _id: string;
    name: string;
    stock: number;
    price: number;
}

export interface IOrderStatusDistributionItem {
    _id: string;
    count: number;
}

export interface IRecentOrder {
    _id: string;
    orderCode?: string;
    user?: {
        _id: string;
        fullName?: string;
        email?: string;
    } | null;
    totalPrice: number;
    orderStatus: 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled' | string;
    createdAt: string;
}

export interface IDashboardStatsResponse {
    success: boolean;
    data: {
        summary: IDashboardSummary;
        graphData: IDailySalesPoint[];
        topProducts: ITopSellingProduct[];
        lowStock: ILowStockProduct[];
        distribution: IOrderStatusDistributionItem[];
        recentOrders: IRecentOrder[];
    };
}

export interface IMonthlySalesTrendPoint {
    year: number;
    month: number;
    revenue: number;
    orders: number;
    date: string; // YYYY-M
}

export interface IAnalyticsDashboardResponse {
    success: boolean;
    message: string;
    data: {
        financials: {
            totalRevenue: number;
        };
        orders: {
            total: number;
            processing: number;
            shipped: number;
            delivered: number;
            cancelled: number;
        };
        customers: {
            total: number;
            active: number;
        };
        topSellingProducts: Array<{
            _id: string;
            name: string;
            totalQuantitySold: number;
            totalRevenue: number;
        }>;
        salesTrend: IMonthlySalesTrendPoint[];
    };
}
