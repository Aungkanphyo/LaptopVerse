import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
    Wallet,
    ShoppingBag,
    Users,
    AlertTriangle,
} from 'lucide-react';
import { formatPrice } from '@/utils/formatCurrency';

interface DashboardStatsGridProps {
    totalRevenue: number;
    totalOrders: number;
    deliveredOrders: number;
    processingOrders: number;
    totalUsers: number;
    activeCustomers: number;
    lowStockCount: number;
    isLoading: boolean;
}

const DashboardStatsGrid = ({
    totalRevenue,
    totalOrders,
    deliveredOrders,
    processingOrders,
    totalUsers,
    activeCustomers,
    lowStockCount,
    isLoading,
}: DashboardStatsGridProps) => {
    const statItems = [
        {
            label: 'Total Revenue',
            value: formatPrice(totalRevenue),
            subtext: 'Verified & non-cancelled orders',
            icon: Wallet,
            color: 'text-emerald-400',
            bg: 'bg-emerald-500/10 border-emerald-500/20',
            accent: 'from-emerald-500/10 to-transparent',
        },
        {
            label: 'Total Orders',
            value: totalOrders.toLocaleString(),
            subtext: `${processingOrders} processing · ${deliveredOrders} delivered`,
            icon: ShoppingBag,
            color: 'text-blue-400',
            bg: 'bg-blue-500/10 border-blue-500/20',
            accent: 'from-blue-500/10 to-transparent',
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
            subtext: lowStockCount > 0 ? 'Products with ≤ 5 units left' : 'All products well stocked',
            icon: AlertTriangle,
            color: lowStockCount > 0 ? 'text-amber-400' : 'text-slate-400',
            bg: lowStockCount > 0 ? 'bg-amber-500/10 border-amber-500/20' : 'bg-slate-800/50 border-slate-700/50',
            accent: lowStockCount > 0 ? 'from-amber-500/10 to-transparent' : 'from-slate-500/5 to-transparent',
        },
    ];

    if (isLoading) {
        return (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
                {Array.from({ length: 4 }).map((_, i) => (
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
        );
    }

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
            {statItems.map((stat) => (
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
                                <h3 className="text-2xl font-black text-white mt-1.5 truncate tracking-tight">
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
    );
};

export default DashboardStatsGrid;
