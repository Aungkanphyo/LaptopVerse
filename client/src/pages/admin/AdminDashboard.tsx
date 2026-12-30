import { useState } from 'react';
import {
    useGetAnalyticsDashboardQuery,
    useGetDashboardStatsQuery,
} from '@/features/admin/adminApiSlice';
import { Button } from '@/components/ui/button';
import { AlertCircle, Download, RefreshCw } from 'lucide-react';
import DashboardStatsGrid from './components/dashboard/DashboardStatsGrid';
import SalesTrendChart from './components/dashboard/SalesTrendChart';
import OrderStatusChart from './components/dashboard/OrderStatusChart';
import TopProductsCard from './components/dashboard/TopProductsCard';
import LowStockCard from './components/dashboard/LowStockCard';
import RecentOrdersCard from './components/dashboard/RecentOrdersCard';
import ExportOrdersDialog from './components/dashboard/ExportOrdersDialog';

const AdminDashboard = () => {
    const [isExportOpen, setIsExportOpen] = useState(false);

    const {
        data: statsResponse,
        isLoading: isStatsLoading,
        isFetching: isStatsFetching,
        isError: isStatsError,
        refetch: refetchStats,
    } = useGetDashboardStatsQuery();

    const {
        data: analyticsResponse,
        isLoading: isAnalyticsLoading,
        isFetching: isAnalyticsFetching,
        isError: isAnalyticsError,
        refetch: refetchAnalytics,
    } = useGetAnalyticsDashboardQuery();

    const isLoading = isStatsLoading || isAnalyticsLoading;
    const isRefreshing = isStatsFetching || isAnalyticsFetching;
    const hasError = isStatsError && isAnalyticsError;

    const handleRefresh = () => {
        refetchStats();
        refetchAnalytics();
    };

    const statsData = statsResponse?.data;
    const analyticsData = analyticsResponse?.data;

    const totalRevenue = statsData?.summary.totalRevenue ?? analyticsData?.financials.totalRevenue ?? 0;
    const cashReceived =
        statsData?.summary.cashReceived ?? analyticsData?.financials.cashReceived ?? totalRevenue;
    const pendingCodReceivable =
        statsData?.summary.pendingCodReceivable ??
        analyticsData?.financials.pendingCodReceivable ??
        0;
    const pendingCodCount =
        statsData?.summary.pendingCodCount ?? analyticsData?.financials.pendingCodCount ?? 0;
    const deliveredUnsettledAmount =
        statsData?.summary.deliveredUnsettledAmount ??
        analyticsData?.financials.deliveredUnsettledAmount ??
        0;
    const deliveredUnsettledCount =
        statsData?.summary.deliveredUnsettledCount ??
        analyticsData?.financials.deliveredUnsettledCount ??
        0;
    const totalOrders = statsData?.summary.totalOrders ?? analyticsData?.orders.total ?? 0;
    const deliveredOrders = analyticsData?.orders.delivered ?? 0;
    const processingOrders = analyticsData?.orders.processing ?? 0;
    const totalUsers = statsData?.summary.totalUsers ?? analyticsData?.customers.total ?? 0;
    const activeCustomers = analyticsData?.customers.active ?? 0;
    const lowStockProducts = statsData?.lowStock ?? [];
    const topProducts = statsData?.topProducts ?? [];
    const recentOrders = statsData?.recentOrders ?? [];
    const distribution = statsData?.distribution ?? [];
    const dailySales = statsData?.graphData ?? [];
    const monthlySales = analyticsData?.salesTrend ?? [];

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-white">
                        Dashboard Overview
                    </h1>
                    <p className="text-slate-400 mt-1 text-sm">
                        Real-time snapshot of revenue, orders, customers, and inventory health.
                    </p>
                </div>

                <div className="flex items-center gap-3 self-start md:self-auto">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={handleRefresh}
                        disabled={isRefreshing}
                        className="rounded-full px-4 border-slate-700 bg-[#0e1322] text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
                    >
                        <RefreshCw
                            className={`size-4 mr-2 ${isRefreshing ? 'animate-spin' : ''}`}
                        />
                        Refresh
                    </Button>
                    <Button
                        type="button"
                        onClick={() => setIsExportOpen(true)}
                        className="rounded-full px-5 bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-[0_0_15px_rgba(37,99,235,0.35)] transition-all cursor-pointer"
                    >
                        <Download className="size-4 mr-2" />
                        Export Orders
                    </Button>
                </div>
            </div>

            {hasError ? (
                <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-10 flex flex-col items-center justify-center text-center gap-3">
                    <div className="size-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
                        <AlertCircle className="size-6 text-rose-400" />
                    </div>
                    <h2 className="text-lg font-bold text-white">Failed to load dashboard data</h2>
                    <p className="text-sm text-slate-400 max-w-md">
                        Something went wrong while fetching analytics from the server. Please try again.
                    </p>
                    <Button
                        type="button"
                        onClick={handleRefresh}
                        className="mt-2 rounded-full px-6 bg-blue-600 hover:bg-blue-500 text-white cursor-pointer"
                    >
                        <RefreshCw className="size-4 mr-2" />
                        Retry
                    </Button>
                </div>
            ) : (
                <>
                    {/* KPI Summary Cards */}
                    <DashboardStatsGrid
                        totalRevenue={totalRevenue}
                        cashReceived={cashReceived}
                        pendingCodReceivable={pendingCodReceivable}
                        pendingCodCount={pendingCodCount}
                        deliveredUnsettledAmount={deliveredUnsettledAmount}
                        deliveredUnsettledCount={deliveredUnsettledCount}
                        totalOrders={totalOrders}
                        deliveredOrders={deliveredOrders}
                        processingOrders={processingOrders}
                        totalUsers={totalUsers}
                        activeCustomers={activeCustomers}
                        lowStockCount={lowStockProducts.length}
                        isLoading={isLoading}
                    />

                    {/* Charts Row */}
                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                        <div className="xl:col-span-2">
                            <SalesTrendChart
                                dailyData={dailySales}
                                monthlyData={monthlySales}
                                isLoading={isLoading}
                            />
                        </div>
                        <div className="xl:col-span-1">
                            <OrderStatusChart
                                distribution={distribution}
                                isLoading={isStatsLoading}
                            />
                        </div>
                    </div>

                    {/* Top Products & Low Stock Row */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <TopProductsCard products={topProducts} isLoading={isStatsLoading} />
                        <LowStockCard products={lowStockProducts} isLoading={isStatsLoading} />
                    </div>

                    {/* Recent Orders Table */}
                    <RecentOrdersCard orders={recentOrders} isLoading={isStatsLoading} />
                </>
            )}

            <ExportOrdersDialog open={isExportOpen} onOpenChange={setIsExportOpen} />
        </div>
    );
};

export default AdminDashboard;
