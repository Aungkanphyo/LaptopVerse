import { useMemo, useState } from 'react';
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { TrendingUp } from 'lucide-react';
import { addDays, addHours, addMonths, differenceInCalendarDays, format, subDays, subMonths } from 'date-fns';
import { formatPrice } from '@/utils/formatCurrency';
import { parseLocalDate } from '@/utils/dateFilter';
import type {
    DashboardTrendGranularity,
    IDailySalesPoint,
    IMonthlySalesTrendPoint,
    IPeriodSalesTrend,
} from '@/types/admin.types';

interface SalesTrendChartProps {
    dailyData: IDailySalesPoint[];
    monthlyData: IMonthlySalesTrendPoint[];
    periodTrend?: IPeriodSalesTrend | null;
    startDate?: string;
    endDate?: string;
    dateRangeLabel?: string;
    isLoading: boolean;
}

type ChartRange = '7d' | '12m';

interface ChartDatum {
    label: string;
    fullLabel: string;
    revenue: number;
    orders: number;
}

const formatCompactKs = (value: number): string => {
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
    if (value >= 1_000) return `${(value / 1_000).toFixed(0)}K`;
    return String(value);
};

interface CustomTooltipProps {
    active?: boolean;
    payload?: Array<{ payload: ChartDatum }>;
}

const CustomTooltip = ({ active, payload }: CustomTooltipProps) => {
    if (!active || !payload || payload.length === 0) return null;
    const item = payload[0].payload;
    return (
        <div className="rounded-xl border border-slate-700/80 bg-[#0b1020]/95 backdrop-blur-md px-3.5 py-2.5 shadow-2xl">
            <p className="text-[11px] font-semibold text-slate-400 mb-1">{item.fullLabel}</p>
            <p className="text-sm font-black text-white">{formatPrice(item.revenue)}</p>
            <p className="text-[11px] text-blue-400 font-medium mt-0.5">
                {item.orders} {item.orders === 1 ? 'order' : 'orders'}
            </p>
        </div>
    );
};

const GRANULARITY_LABELS: Record<DashboardTrendGranularity, string> = {
    hour: 'Hourly Breakdown',
    day: 'Daily Breakdown',
    month: 'Monthly Breakdown',
};

const MAX_HOURLY_BUCKETS = 48;
const MAX_DAILY_BUCKETS = 120;
const MAX_MONTHLY_BUCKETS = 240;

const parseYearMonthBucket = (bucket: string): Date | null => {
    const match = /^(\d{4})-(\d{2})$/.exec(bucket);
    if (!match) return null;
    return new Date(Number(match[1]), Number(match[2]) - 1, 1);
};

const buildZeroFilledPeriodPoints = (
    trend: IPeriodSalesTrend,
    startDate?: string,
    endDate?: string
): ChartDatum[] => {
    const byBucket = new Map(trend.points.map((point) => [point.bucket, point]));
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);

    const parsedStart = startDate ? parseLocalDate(startDate) : null;
    const parsedEnd = endDate ? parseLocalDate(endDate) : null;

    if (trend.granularity === 'hour') {
        const baseStart = parsedStart ?? parsedEnd ?? todayStart;
        const baseEnd = parsedEnd ?? parsedStart ?? todayStart;
        const endExclusive = addDays(baseEnd, 1);
        const points: ChartDatum[] = [];

        let cursor = baseStart;
        let steps = 0;
        while (cursor < endExclusive && steps < MAX_HOURLY_BUCKETS) {
            const key = format(cursor, "yyyy-MM-dd'T'HH");
            const entry = byBucket.get(key);
            points.push({
                label: format(cursor, 'HH:00'),
                fullLabel: format(cursor, 'MMM dd, yyyy · h:00 a'),
                revenue: entry?.revenue ?? 0,
                orders: entry?.orders ?? 0,
            });
            cursor = addHours(cursor, 1);
            steps += 1;
        }
        return points;
    }

    if (trend.granularity === 'day') {
        const effectiveEnd =
            parsedEnd ?? (parsedStart && parsedStart > todayStart ? parsedStart : todayStart);
        const effectiveStart = parsedStart ?? subDays(effectiveEnd, 29);
        const totalDays = Math.max(1, differenceInCalendarDays(effectiveEnd, effectiveStart) + 1);
        const useWeekdayLabel = totalDays <= 7;
        const points: ChartDatum[] = [];

        let cursor = effectiveStart;
        let steps = 0;
        while (cursor <= effectiveEnd && steps < MAX_DAILY_BUCKETS) {
            const key = format(cursor, 'yyyy-MM-dd');
            const entry = byBucket.get(key);
            points.push({
                label: format(cursor, useWeekdayLabel ? 'EEE' : 'MMM d'),
                fullLabel: format(cursor, 'MMM dd, yyyy'),
                revenue: entry?.revenue ?? 0,
                orders: entry?.orders ?? 0,
            });
            cursor = addDays(cursor, 1);
            steps += 1;
        }
        return points;
    }

    // Monthly granularity
    const endReference = parsedEnd ?? todayStart;
    const endMonth = new Date(endReference.getFullYear(), endReference.getMonth(), 1);
    const earliestDataMonth =
        trend.points.length > 0 ? parseYearMonthBucket(trend.points[0].bucket) : null;
    const startMonth = parsedStart
        ? new Date(parsedStart.getFullYear(), parsedStart.getMonth(), 1)
        : earliestDataMonth && earliestDataMonth <= endMonth
          ? earliestDataMonth
          : subMonths(endMonth, 11);

    const spansMultipleYears = startMonth.getFullYear() !== endMonth.getFullYear();
    const points: ChartDatum[] = [];

    let cursor = startMonth;
    let steps = 0;
    while (cursor <= endMonth && steps < MAX_MONTHLY_BUCKETS) {
        const key = format(cursor, 'yyyy-MM');
        const entry = byBucket.get(key);
        points.push({
            label: format(cursor, spansMultipleYears ? "MMM ''yy" : 'MMM'),
            fullLabel: format(cursor, 'MMMM yyyy'),
            revenue: entry?.revenue ?? 0,
            orders: entry?.orders ?? 0,
        });
        cursor = addMonths(cursor, 1);
        steps += 1;
    }

    return points;
};

const SalesTrendChart = ({
    dailyData,
    monthlyData,
    periodTrend,
    startDate,
    endDate,
    dateRangeLabel,
    isLoading,
}: SalesTrendChartProps) => {
    const [range, setRange] = useState<ChartRange>('7d');
    const isCustomFiltered = Boolean(dateRangeLabel && periodTrend);

    const chartData = useMemo<ChartDatum[]>(() => {
        if (isCustomFiltered && periodTrend) {
            return buildZeroFilledPeriodPoints(periodTrend, startDate, endDate);
        }

        if (range === '7d') {
            const byDate = new Map(dailyData.map((d) => [d._id, d]));
            const points: ChartDatum[] = [];
            for (let i = 6; i >= 0; i--) {
                const dateObj = subDays(new Date(), i);
                const key = format(dateObj, 'yyyy-MM-dd');
                const entry = byDate.get(key);
                points.push({
                    label: format(dateObj, 'EEE'),
                    fullLabel: format(dateObj, 'MMM dd, yyyy'),
                    revenue: entry?.sales || 0,
                    orders: entry?.orderCount || 0,
                });
            }
            return points;
        }

        const byYearMonth = new Map(monthlyData.map((m) => [`${m.year}-${m.month}`, m]));
        const points: ChartDatum[] = [];
        for (let i = 11; i >= 0; i--) {
            const dateObj = subMonths(new Date(), i);
            const key = `${dateObj.getFullYear()}-${dateObj.getMonth() + 1}`;
            const entry = byYearMonth.get(key);
            points.push({
                label: format(dateObj, 'MMM'),
                fullLabel: format(dateObj, 'MMMM yyyy'),
                revenue: entry?.revenue || 0,
                orders: entry?.orders || 0,
            });
        }
        return points;
    }, [isCustomFiltered, periodTrend, startDate, endDate, range, dailyData, monthlyData]);

    const periodRevenue = useMemo(
        () => chartData.reduce((sum, item) => sum + item.revenue, 0),
        [chartData]
    );
    const periodOrders = useMemo(
        () => chartData.reduce((sum, item) => sum + item.orders, 0),
        [chartData]
    );
    const hasActivity = periodRevenue > 0 || periodOrders > 0;

    return (
        <Card className="border border-slate-800/80 bg-[#0e1322] shadow-xl rounded-2xl py-0 gap-0">
            <CardHeader className="px-6 py-5 border-b border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2">
                        <CardTitle className="text-base font-bold text-white">Sales Trend</CardTitle>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                            <TrendingUp className="size-3" />
                            {formatPrice(periodRevenue)}
                        </span>
                    </div>
                    <CardDescription className="text-xs text-slate-400 mt-0.5">
                        {periodOrders} confirmed {periodOrders === 1 ? 'order' : 'orders'}{' '}
                        {isCustomFiltered
                            ? `· ${dateRangeLabel}`
                            : `in the ${range === '7d' ? 'last 7 days' : 'last 12 months'}`}
                    </CardDescription>
                </div>

                {isCustomFiltered && periodTrend ? (
                    <span className="inline-flex items-center rounded-xl bg-[#070913]/80 border border-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 self-start sm:self-auto">
                        {GRANULARITY_LABELS[periodTrend.granularity]}
                    </span>
                ) : (
                    <div className="inline-flex rounded-xl bg-[#070913]/80 border border-slate-800 p-1 self-start sm:self-auto">
                        <button
                            type="button"
                            onClick={() => setRange('7d')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                range === '7d'
                                    ? 'bg-blue-600 text-white shadow-sm'
                                    : 'text-slate-400 hover:text-slate-200'
                            }`}
                        >
                            Last 7 Days
                        </button>
                        <button
                            type="button"
                            onClick={() => setRange('12m')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                range === '12m'
                                    ? 'bg-blue-600 text-white shadow-sm'
                                    : 'text-slate-400 hover:text-slate-200'
                            }`}
                        >
                            Last 12 Months
                        </button>
                    </div>
                )}
            </CardHeader>

            <CardContent className="p-6">
                {isLoading ? (
                    <Skeleton className="h-[290px] w-full rounded-xl bg-slate-800/60" />
                ) : (
                    <div className="relative h-[290px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={chartData} margin={{ top: 10, right: 8, left: -8, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="salesRevenueFill" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                                <XAxis
                                    dataKey="label"
                                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                                    axisLine={{ stroke: '#1e293b' }}
                                    tickLine={false}
                                    minTickGap={20}
                                    dy={6}
                                />
                                <YAxis
                                    tickFormatter={formatCompactKs}
                                    tick={{ fill: '#94a3b8', fontSize: 11 }}
                                    axisLine={false}
                                    tickLine={false}
                                    width={48}
                                />
                                <Tooltip content={<CustomTooltip />} />
                                <Area
                                    type="monotone"
                                    dataKey="revenue"
                                    stroke="#3b82f6"
                                    strokeWidth={2.5}
                                    fillOpacity={1}
                                    fill="url(#salesRevenueFill)"
                                    activeDot={{ r: 5, fill: '#60a5fa', stroke: '#0e1322', strokeWidth: 2 }}
                                />
                            </AreaChart>
                        </ResponsiveContainer>

                        {!hasActivity && (
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <div className="rounded-xl border border-slate-800 bg-[#0b1020]/90 px-4 py-2 text-xs text-slate-400">
                                    No confirmed revenue recorded for this period yet
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    );
};

export default SalesTrendChart;
