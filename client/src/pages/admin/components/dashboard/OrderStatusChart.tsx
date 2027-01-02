import { useMemo } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { PieChart as PieChartIcon } from 'lucide-react';
import type { IOrderStatusDistributionItem } from '@/types/admin.types';

interface OrderStatusChartProps {
    distribution: IOrderStatusDistributionItem[];
    dateRangeLabel?: string;
    isLoading: boolean;
}

const STATUS_META: Record<string, { color: string; dot: string; text: string }> = {
    Processing: { color: '#3b82f6', dot: 'bg-blue-500', text: 'text-blue-400' },
    Shipped: { color: '#a855f7', dot: 'bg-purple-500', text: 'text-purple-400' },
    Delivered: { color: '#10b981', dot: 'bg-emerald-500', text: 'text-emerald-400' },
    Cancelled: { color: '#f43f5e', dot: 'bg-rose-500', text: 'text-rose-400' },
};

const DEFAULT_STATUS_META = {
    color: '#64748b',
    dot: 'bg-slate-500',
    text: 'text-slate-400',
};

interface TooltipPayloadItem {
    name: string;
    value: number;
    payload: { name: string; value: number; pct: number };
}

const CustomTooltip = ({
    active,
    payload,
}: {
    active?: boolean;
    payload?: TooltipPayloadItem[];
}) => {
    if (!active || !payload || payload.length === 0) return null;
    const item = payload[0].payload;
    return (
        <div className="rounded-xl border border-slate-700/80 bg-[#0b1020]/95 backdrop-blur-md px-3 py-2 shadow-2xl">
            <p className="text-xs font-bold text-white">{item.name}</p>
            <p className="text-[11px] text-slate-300 mt-0.5">
                {item.value} {item.value === 1 ? 'order' : 'orders'} ({item.pct}%)
            </p>
        </div>
    );
};

const OrderStatusChart = ({
    distribution,
    dateRangeLabel,
    isLoading,
}: OrderStatusChartProps) => {
    const { chartData, total } = useMemo(() => {
        const sum = distribution.reduce((acc, item) => acc + item.count, 0);
        const mapped = distribution.map((item) => ({
            name: item._id,
            value: item.count,
            pct: sum > 0 ? Math.round((item.count / sum) * 100) : 0,
            color: (STATUS_META[item._id] || DEFAULT_STATUS_META).color,
        }));
        return { chartData: mapped, total: sum };
    }, [distribution]);

    return (
        <Card className="border border-slate-800/80 bg-[#0e1322] shadow-xl rounded-2xl py-0 gap-0">
            <CardHeader className="px-6 py-5 border-b border-slate-800/80">
                <CardTitle className="text-base font-bold text-white">Order Status</CardTitle>
                <CardDescription className="text-xs text-slate-400">
                    {dateRangeLabel
                        ? `Order breakdown · ${dateRangeLabel}`
                        : 'Breakdown across all customer orders'}
                </CardDescription>
            </CardHeader>

            <CardContent className="p-6">
                {isLoading ? (
                    <div className="flex flex-col items-center gap-6">
                        <Skeleton className="size-44 rounded-full bg-slate-800/60" />
                        <div className="w-full space-y-2.5">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <Skeleton key={i} className="h-4 w-full bg-slate-800/60" />
                            ))}
                        </div>
                    </div>
                ) : total === 0 ? (
                    <div className="h-[290px] flex flex-col items-center justify-center text-center">
                        <div className="size-12 rounded-2xl bg-slate-800/50 border border-slate-800 flex items-center justify-center mb-3">
                            <PieChartIcon className="size-6 text-slate-600" />
                        </div>
                        <p className="text-sm font-semibold text-slate-400">No orders yet</p>
                        <p className="text-xs text-slate-500 mt-1">
                            Order status breakdown will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="flex flex-col gap-5">
                        <div className="relative h-[196px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={chartData}
                                        dataKey="value"
                                        nameKey="name"
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={56}
                                        outerRadius={82}
                                        paddingAngle={3}
                                        stroke="#0e1322"
                                        strokeWidth={2}
                                    >
                                        {chartData.map((entry) => (
                                            <Cell key={entry.name} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip content={<CustomTooltip />} />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                <span className="text-2xl font-black text-white leading-none">
                                    {total}
                                </span>
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mt-1">
                                    Orders
                                </span>
                            </div>
                        </div>

                        <div className="space-y-2.5">
                            {chartData.map((item) => {
                                const meta = STATUS_META[item.name] || DEFAULT_STATUS_META;
                                return (
                                    <div
                                        key={item.name}
                                        className="flex items-center justify-between text-xs"
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className={`size-2.5 rounded-full ${meta.dot}`} />
                                            <span className="font-medium text-slate-300">
                                                {item.name}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 font-semibold">
                                            <span className="text-white">{item.value}</span>
                                            <span className="text-slate-500 w-9 text-right">
                                                {item.pct}%
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};

export default OrderStatusChart;
