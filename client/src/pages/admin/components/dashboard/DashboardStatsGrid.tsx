import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
    Wallet,
    ShoppingBag,
    Users,
    AlertTriangle,
    Banknote,
    Clock,
    ArrowUpRight,
} from 'lucide-react';
import { formatPrice } from '@/utils/formatCurrency';

interface DashboardStatsGridProps {
    totalRevenue: number;
    cashReceived: number;
    pendingCodReceivable: number;
    pendingCodCount: number;
    deliveredUnsettledAmount: number;
    deliveredUnsettledCount: number;
    totalOrders: number;
    deliveredOrders: number;
    processingOrders: number;
    totalUsers: number;
    activeCustomers: number;
    lowStockCount: number;
    isLoading: boolean;
}

const PENDING_COD_URL =
    '/admin/transactions?status=succeeded&paymentMethod=cod&settlementStatus=pending';

const DashboardStatsGrid = ({
    totalRevenue,
    cashReceived,
    pendingCodReceivable,
    pendingCodCount,
    deliveredUnsettledAmount,
    deliveredUnsettledCount,
    totalOrders,
    deliveredOrders,
    processingOrders,
    totalUsers,
    activeCustomers,
    lowStockCount,
    isLoading,
}: DashboardStatsGridProps) => {
    const collectionPercent =
        totalRevenue > 0 ? Math.round((cashReceived / totalRevenue) * 100) : 0;

    const pendingCodSubtext =
        pendingCodCount === 0
            ? 'All confirmed COD orders settled'
            : deliveredUnsettledCount > 0
              ? `${pendingCodCount} unsettled · ${deliveredUnsettledCount} delivered (${formatPrice(
                    deliveredUnsettledAmount
                )})`
              : `${pendingCodCount} unsettled COD ${
                    pendingCodCount === 1 ? 'order' : 'orders'
                } in progress`;

    const financialItems = [
        {
            label: 'Total Confirmed Sales',
            value: formatPrice(totalRevenue),
            subtext: 'Cash received + pending COD sales',
            icon: Wallet,
            color: 'text-blue-400',
            bg: 'bg-blue-500/10 border-blue-500/20',
            accent: 'from-blue-500/10 to-transparent',
            actionLink: undefined as { to: string; label: string } | undefined,
        },
        {
            label: 'Cash Received',
            value: formatPrice(cashReceived),
            subtext:
                totalRevenue > 0
                    ? `${collectionPercent}% collected · Online + settled COD`
                    : 'Online paid + settled COD in hand',
            icon: Banknote,
            color: 'text-emerald-400',
            bg: 'bg-emerald-500/10 border-emerald-500/20',
            accent: 'from-emerald-500/10 to-transparent',
            actionLink: undefined,
        },
        {
            label: 'Pending COD Receivable',
            value: formatPrice(pendingCodReceivable),
            subtext: pendingCodSubtext,
            icon: Clock,
            color: pendingCodCount > 0 ? 'text-amber-400' : 'text-slate-400',
            bg:
                pendingCodCount > 0
                    ? 'bg-amber-500/10 border-amber-500/20'
                    : 'bg-slate-800/50 border-slate-700/50',
            accent:
                pendingCodCount > 0
                    ? 'from-amber-500/10 to-transparent'
                    : 'from-slate-500/5 to-transparent',
            actionLink:
                pendingCodCount > 0
                    ? { to: PENDING_COD_URL, label: 'Settle COD' }
                    : undefined,
        },
    ];

    const operationItems = [
        {
            label: 'Total Orders',
            value: totalOrders.toLocaleString(),
            subtext: `${processingOrders} processing · ${deliveredOrders} delivered`,
            icon: ShoppingBag,
            color: 'text-indigo-400',
            bg: 'bg-indigo-500/10 border-indigo-500/20',
            accent: 'from-indigo-500/10 to-transparent',
        },
        {
            label: 'Total Users',
            value: totalUsers.toLocaleString(),
            subtext: `${activeCustomers} active customers`,
            icon: Users,
            color: 'text-purple-400',
            bg: 'bg-purple-500/10 border-purple-500/20',
            accent: 'from-purple-500/10 to-transparent',
        },
        {
            label: 'Low Stock Alerts',
            value: lowStockCount.toLocaleString(),
            subtext:
                lowStockCount > 0
                    ? 'Products with ≤ 5 units left'
                    : 'All products well stocked',
            icon: AlertTriangle,
            color: lowStockCount > 0 ? 'text-amber-400' : 'text-slate-400',
            bg:
                lowStockCount > 0
                    ? 'bg-amber-500/10 border-amber-500/20'
                    : 'bg-slate-800/50 border-slate-700/50',
            accent:
                lowStockCount > 0
                    ? 'from-amber-500/10 to-transparent'
                    : 'from-slate-500/5 to-transparent',
        },
    ];

    if (isLoading) {
        return (
            <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <Card
                            key={i}
                            className="border border-slate-800/80 bg-[#0e1322] shadow-xl rounded-2xl py-0"
                        >
                            <CardContent className="p-6 flex items-center gap-4">
                                <Skeleton className="size-12 rounded-2xl bg-slate-800" />
                                <div className="space-y-2 flex-1">
                                    <Skeleton className="h-3 w-24 bg-slate-800" />
                                    <Skeleton className="h-7 w-32 bg-slate-800" />
                                    <Skeleton className="h-2.5 w-36 bg-slate-800/70" />
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Financial Cash-Flow Breakdown Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {financialItems.map((stat) => (
                    <Card
                        key={stat.label}
                        className={`relative border border-slate-800/80 bg-[#0e1322] bg-linear-to-br ${stat.accent} shadow-xl overflow-hidden rounded-2xl py-0 transition-colors hover:border-slate-700`}
                    >
                        <CardContent className="p-6">
                            <div className="flex items-start justify-between gap-4">
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider truncate">
                                            {stat.label}
                                        </p>
                                    </div>
                                    <h3 className="text-2xl font-black text-white mt-1.5 truncate tracking-tight tabular-nums">
                                        {stat.value}
                                    </h3>
                                    <div className="mt-1.5 flex items-center justify-between gap-2">
                                        <p className="text-[11px] text-slate-400 font-medium truncate">
                                            {stat.subtext}
                                        </p>
                                        {stat.actionLink && (
                                            <Link
                                                to={stat.actionLink.to}
                                                className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-amber-300 hover:text-amber-200 shrink-0"
                                            >
                                                {stat.actionLink.label}
                                                <ArrowUpRight className="size-3" />
                                            </Link>
                                        )}
                                    </div>
                                </div>
                                <div
                                    className={`size-11 shrink-0 rounded-2xl ${stat.bg} border flex items-center justify-center`}
                                >
                                    <stat.icon className={`size-5 ${stat.color}`} />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Operations Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {operationItems.map((stat) => (
                    <Card
                        key={stat.label}
                        className={`relative border border-slate-800/80 bg-[#0e1322] bg-linear-to-br ${stat.accent} shadow-xl overflow-hidden rounded-2xl py-0 transition-colors hover:border-slate-700`}
                    >
                        <CardContent className="p-6">
                            <div className="flex items-start justify-between gap-4">
                                <div className="min-w-0">
                                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                                        {stat.label}
                                    </p>
                                    <h3 className="text-2xl font-black text-white mt-1.5 truncate tracking-tight tabular-nums">
                                        {stat.value}
                                    </h3>
                                    <p className="text-[11px] text-slate-400 font-medium mt-1.5 truncate">
                                        {stat.subtext}
                                    </p>
                                </div>
                                <div
                                    className={`size-11 shrink-0 rounded-2xl ${stat.bg} border flex items-center justify-center`}
                                >
                                    <stat.icon className={`size-5 ${stat.color}`} />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
};

export default DashboardStatsGrid;
