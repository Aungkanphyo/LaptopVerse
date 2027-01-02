export type DashboardTrendGranularity = 'hour' | 'day' | 'month';

export interface IDashboardFilterParams {
    startDate?: string;
    endDate?: string;
    tzOffsetMinutes?: number;
}

export interface IPeriodTrendPoint {
    bucket: string;
    revenue: number;
    orders: number;
}

export interface IPeriodSalesTrend {
    granularity: DashboardTrendGranularity;
    points: IPeriodTrendPoint[];
}

export interface IDashboardSummary {
    totalUsers: number;
    activeCustomers?: number;
    newUsersInPeriod?: number;
    totalOrders: number;
    processingOrders?: number;
    shippedOrders?: number;
    deliveredOrders?: number;
    cancelledOrders?: number;
    totalRevenue: number;
    cashReceived?: number;
    pendingCodReceivable?: number;
    pendingCodCount?: number;
    deliveredUnsettledAmount?: number;
    deliveredUnsettledCount?: number;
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
        periodTrend?: IPeriodSalesTrend | null;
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
            cashReceived?: number;
            pendingCodReceivable?: number;
            pendingCodCount?: number;
            deliveredUnsettledAmount?: number;
            deliveredUnsettledCount?: number;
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
            newInPeriod?: number;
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

// ==========================
// User Management Types
// ==========================

export type UserRole = 'admin' | 'manager' | 'user';
export type UserStatus = 'active' | 'banned' | 'deactivated';

export interface IAdminUserRecord {
    _id: string;
    fullName: string;
    email: string;
    role: UserRole;
    status: UserStatus;
    isVerified: boolean;
    twoFactorEnabled: boolean;
    googleId?: string;
    avatar?: {
        public_id?: string;
        url?: string;
    };
    createdAt: string;
    updatedAt?: string;
}

export interface IGetUsersAdminParams {
    page?: number;
    limit?: number;
    keyword?: string;
    role?: UserRole;
    status?: UserStatus;
    sort?: string;
}

export interface IGetUsersAdminResponse {
    success: boolean;
    count: number;
    totalUsers: number;
    data: IAdminUserRecord[];
}

export interface IUpdateUserRoleRequest {
    id: string;
    role: UserRole;
}

export interface IUpdateUserStatusRequest {
    id: string;
    status: UserStatus;
}

export interface IUpdateUserResponse {
    success: boolean;
    message: string;
    data: IAdminUserRecord;
}

// ==========================
// Activity Log Types
// ==========================

export interface IActivityLogAdmin {
    _id: string;
    fullName?: string;
    email?: string;
}

export interface IActivityLogItem {
    _id: string;
    admin: IActivityLogAdmin | string | null;
    action: string;
    resource: string;
    resourceId?: string;
    targetName?: string;
    details?: Record<string, unknown> | null;
    ipAddress?: string;
    userAgent?: string;
    createdAt: string;
}

export interface IGetActivityLogsParams {
    page?: number;
    limit?: number;
    action?: string;
    resource?: string;
    adminId?: string;
}

export interface IActivityLogPagination {
    total: number;
    page: number;
    pages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}

export interface IGetActivityLogsResponse {
    success: boolean;
    message: string;
    data: {
        logs: IActivityLogItem[];
        pagination: IActivityLogPagination;
    };
}
