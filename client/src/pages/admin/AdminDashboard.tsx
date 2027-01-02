import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
    useGetAnalyticsDashboardQuery,
    useGetDashboardStatsQuery,
} from '@/features/admin/adminApiSlice';
import { Button } from '@/components/ui/button';
import { AlertCircle, Download, RefreshCw } from 'lucide-react';
import {
    formatDateRangeLabel,
    getLocalUtcOffsetMinutes,
    sanitizeDateParam,
    toLocalEndOfDayIso,
    toLocalStartOfDayIso,
    type DateRangeValue,
} from '@/utils/dateFilter';
import { DateRangeFilterBar } from './components/shared/DateRangeFilterBar';
import DashboardStatsGrid from './components/dashboard/DashboardStatsGrid';
import SalesTrendChart from './components/dashboard/SalesTrendChart';
import OrderStatusChart from './components/dashboard/OrderStatusChart';
import TopProductsCard from './components/dashboard/TopProductsCard';
import LowStockCard from './components/dashboard/LowStockCard';
import RecentOrdersCard from './components/dashboard/RecentOrdersCard';
import ExportOrdersDialog from './components/dashboard/ExportOrdersDialog';

const AdminDashboard = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [isExportOpen, setIsExportOpen] = useState(false);

    const rawStartDate = sanitizeDateParam(searchParams.get('startDate'));
    const rawEndDate = sanitizeDateParam(searchParams.get('endDate'));
    const [startDate, endDate] =
        rawStartDate && rawEndDate && rawStartDate > rawEndDate
            ? [rawEndDate, rawStartDate]
            : [rawStartDate, rawEndDate];

    const hasDateFilter = Boolean(startDate || endDate);

    const startDateIso = useMemo(
        () => (startDate ? toLocalStartOfDayIso(startDate) : undefined),
        [startDate]
    );
    const endDateIso = useMemo(
        () => (endDate ? toLocalEndOfDayIso(endDate) : undefined),
        [endDate]
    );
    const tzOffsetMinutes = useMemo(() => getLocalUtcOffsetMinutes(), []);
    const dateRangeLabel = useMemo(
        () => formatDateRangeLabel(startDate, endDate),
        [startDate, endDate]
    );

    const dashboardQueryArgs = useMemo(
        () => ({
            startDate: startDateIso,
            endDate: endDateIso,
            tzOffsetMinutes,
        }),
        [startDateIso, endDateIso, tzOffsetMinutes]
    );

    const analyticsQueryArgs = useMemo(
        () => ({ tzOffsetMinutes }),
        [tzOffsetMinutes]
    );

    const {
        data: statsResponse,
        isLoading: isStatsLoading,
        isFetching: isStatsFetching,
        isError: isStatsError,
        refetch: refetchStats,
    } = useGetDashboardStatsQuery(dashboardQueryArgs);

    const {
        data: analyticsResponse,
        isLoading: isAnalyticsLoading,
        isFetching: isAnalyticsFetching,
        isError: isAnalyticsError,
        refetch: refetchAnalytics,
    } = useGetAnalyticsDashboardQuery(analyticsQueryArgs, {
        skip: hasDateFilter,
    });

    const statsData = statsResponse?.data;
    const analyticsData = analyticsResponse?.data;

    const isInitialLoading =
        (!statsData && isStatsLoading) ||
        (!hasDateFilter && !analyticsData && isAnalyticsLoading);
    const isRefreshing =
        isStatsFetching || (!hasDateFilter && isAnalyticsFetching);
    const hasError = isStatsError && (hasDateFilter || isAnalyticsError);

    const handleDateRangeChange = useCallback(
        ({ startDate: nextStart, endDate: nextEnd }: DateRangeValue) => {
            setSearchParams(
                (prev) => {
                    const next = new URLSearchParams(prev);
                    if (nextStart) {
                        next.set('startDate', nextStart);
                    } else {
                        next.delete('startDate');
                    }
                    if (nextEnd) {
                        next.set('endDate', nextEnd);
                    } else {
                        next.delete('endDate');
                    }
                    return next;
                },
                { replace: true }
            );
        },
        [setSearchParams]
    );

    const handleRefresh = useCallback(() => {
        refetchStats();
        if (!hasDateFilter) {
            refetchAnalytics();
        }
    }, [hasDateFilter, refetchAnalytics, refetchStats]);

    const totalRevenue =
        statsData?.summary.totalRevenue ?? analyticsData?.financials.totalRevenue ?? 0;
    const cashReceived =
        statsData?.summary.cashReceived ??
        analyticsData?.financials.cashReceived ??
        totalRevenue;
    const pendingCodReceivable =
        statsData?.summary.pendingCodReceivable ??
        analyticsData?.financials.pendingCodReceivable ??
        0;
    const pendingCodCount =
        statsData?.summary.pendingCodCount ??
        analyticsData?.financials.pendingCodCount ??
        0;
    const deliveredUnsettledAmount =
        statsData?.summary.deliveredUnsettledAmount ??
        analyticsData?.financials.deliveredUnsettledAmount ??
        0;
    const deliveredUnsettledCount =
        statsData?.summary.deliveredUnsettledCount ??
        analyticsData?.financials.deliveredUnsettledCount ??
        0;
    const totalOrders =
        statsData?.summary.totalOrders ?? analyticsData?.orders.total ?? 0;
    const deliveredOrders =
        statsData?.summary.deliveredOrders ?? analyticsData?.orders.delivered ?? 0;
    const processingOrders =
        statsData?.summary.processingOrders ?? analyticsData?.orders.processing ?? 0;
    const totalUsers =
        statsData?.summary.totalUsers ?? analyticsData?.customers.total ?? 0;
    const activeCustomers =
        statsData?.summary.activeCustomers ?? analyticsData?.customers.active ?? 0;
    const newUsersInPeriod =
        statsData?.summary.newUsersInPeriod ?? analyticsData?.customers.newInPeriod;
    const lowStockProducts = statsData?.lowStock ?? [];
    const topProducts = statsData?.topProducts ?? [];
    const recentOrders = statsData?.recentOrders ?? [];
    const distribution = statsData?.distribution ?? [];
    const dailySales = statsData?.graphData ?? [];
    const periodTrend = statsData?.periodTrend ?? null;
    const monthlySales = analyticsData?.salesTrend ?? [];

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-white">
                        Dashboard Overview
                    </h1>
                    <p className="text-slate-400 mt-1 text-sm">
                        {dateRangeLabel
                            ? `Filtered analytics for ${dateRangeLabel} · Pending COD & inventory remain live.`
                            : 'Real-time snapshot of revenue, orders, customers, and inventory health.'}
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

            {/* Global Date Range Filter Toolbar (Default: All Time) */}
            <div className="rounded-2xl border border-slate-800/80 bg-[#0e1322] px-5 py-3.5 shadow-xl">
                <DateRangeFilterBar
                    startDate={startDate}
                    endDate={endDate}
                    onChange={handleDateRangeChange}
                    className="pt-0 border-t-0"
                />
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
                <div
                    className={`space-y-6 transition-opacity duration-200 ${
                        isRefreshing && !isInitialLoading ? 'opacity-75' : 'opacity-100'
                    }`}
                >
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
                        newUsersInPeriod={newUsersInPeriod}
                        lowStockCount={lowStockProducts.length}
                        dateRangeLabel={dateRangeLabel}
                        isLoading={isInitialLoading}
                    />

                    {/* Charts Row */}
                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                        <div className="xl:col-span-2">
                            <SalesTrendChart
                                dailyData={dailySales}
                                monthlyData={monthlySales}
                                periodTrend={periodTrend}
                                startDate={startDate}
                                endDate={endDate}
                                dateRangeLabel={dateRangeLabel}
                                isLoading={isInitialLoading}
                            />
                        </div>
                        <div className="xl:col-span-1">
                            <OrderStatusChart
                                distribution={distribution}
                                dateRangeLabel={dateRangeLabel}
                                isLoading={isInitialLoading}
                            />
                        </div>
                    </div>

                    {/* Top Products & Low Stock Row */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <TopProductsCard
                            products={topProducts}
                            dateRangeLabel={dateRangeLabel}
                            isLoading={isInitialLoading}
                        />
                        <LowStockCard
                            products={lowStockProducts}
                            showLiveBadge={hasDateFilter}
                            isLoading={isInitialLoading}
                        />
                    </div>

                    {/* Recent Orders Table */}
                    <RecentOrdersCard
                        orders={recentOrders}
                        dateRangeLabel={dateRangeLabel}
                        startDate={startDate}
                        endDate={endDate}
                        isLoading={isInitialLoading}
                    />
                </div>
            )}

            <ExportOrdersDialog
                key={`${startDate}:${endDate}`}
                open={isExportOpen}
                onOpenChange={setIsExportOpen}
                initialStartDate={startDate}
                initialEndDate={endDate}
            />
        </div>
    );
};

export default AdminDashboard;
