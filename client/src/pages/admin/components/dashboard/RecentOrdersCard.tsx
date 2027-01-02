import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowRight, CheckCircle2, Package, ShoppingBag, Truck, XCircle } from 'lucide-react';
import { format } from 'date-fns';
import { formatPrice } from '@/utils/formatCurrency';
import type { IRecentOrder } from '@/types/admin.types';

interface RecentOrdersCardProps {
    orders: IRecentOrder[];
    dateRangeLabel?: string;
    startDate?: string;
    endDate?: string;
    isLoading: boolean;
}

const renderStatusBadge = (status: string) => {
    switch (status) {
        case 'Delivered':
            return (
                <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 flex items-center gap-1 w-fit">
                    <CheckCircle2 className="size-3" /> Delivered
                </Badge>
            );
        case 'Shipped':
            return (
                <Badge className="bg-purple-500/10 text-purple-400 border-purple-500/20 flex items-center gap-1 w-fit">
                    <Truck className="size-3" /> Shipped
                </Badge>
            );
        case 'Cancelled':
            return (
                <Badge className="bg-rose-500/10 text-rose-400 border-rose-500/20 flex items-center gap-1 w-fit">
                    <XCircle className="size-3" /> Cancelled
                </Badge>
            );
        default:
            return (
                <Badge className="bg-blue-500/10 text-blue-400 border-blue-500/20 flex items-center gap-1 w-fit">
                    <Package className="size-3" /> Processing
                </Badge>
            );
    }
};

const RecentOrdersCard = ({
    orders,
    dateRangeLabel,
    startDate,
    endDate,
    isLoading,
}: RecentOrdersCardProps) => {
    const viewAllParams = new URLSearchParams();
    if (startDate) viewAllParams.set('startDate', startDate);
    if (endDate) viewAllParams.set('endDate', endDate);
    const viewAllQuery = viewAllParams.toString();
    const viewAllUrl = viewAllQuery ? `/admin/orders?${viewAllQuery}` : '/admin/orders';

    return (
        <Card className="border border-slate-800/80 bg-[#0e1322] shadow-xl rounded-2xl py-0 gap-0">
            <CardHeader className="px-6 py-5 border-b border-slate-800/80 flex flex-row items-center justify-between gap-4">
                <div>
                    <CardTitle className="text-base font-bold text-white">Recent Orders</CardTitle>
                    <CardDescription className="text-xs text-slate-400 mt-0.5">
                        {dateRangeLabel
                            ? `Latest 5 orders · ${dateRangeLabel}`
                            : 'Latest 5 orders placed in the store'}
                    </CardDescription>
                </div>
                <Link
                    to={viewAllUrl}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 hover:text-blue-300 transition-colors shrink-0"
                >
                    View all
                    <ArrowRight className="size-3.5" />
                </Link>
            </CardHeader>

            <CardContent className="p-0">
                {isLoading ? (
                    <div className="p-6 space-y-4">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <div key={i} className="flex items-center justify-between gap-4">
                                <Skeleton className="h-4 w-24 bg-slate-800" />
                                <Skeleton className="h-4 w-32 bg-slate-800" />
                                <Skeleton className="h-5 w-20 rounded-full bg-slate-800" />
                                <Skeleton className="h-4 w-20 bg-slate-800" />
                            </div>
                        ))}
                    </div>
                ) : orders.length === 0 ? (
                    <div className="py-14 flex flex-col items-center justify-center text-center px-6">
                        <div className="size-12 rounded-2xl bg-slate-800/50 border border-slate-800 flex items-center justify-center mb-3">
                            <ShoppingBag className="size-6 text-slate-600" />
                        </div>
                        <p className="text-sm font-semibold text-slate-400">No orders yet</p>
                        <p className="text-xs text-slate-500 mt-1">
                            New customer orders will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-[#070913]/60 text-[11px] uppercase tracking-wider text-slate-400 font-bold border-b border-slate-800/80">
                                <tr>
                                    <th className="px-6 py-3.5">Order ID</th>
                                    <th className="px-6 py-3.5">Customer</th>
                                    <th className="px-6 py-3.5">Date</th>
                                    <th className="px-6 py-3.5">Status</th>
                                    <th className="px-6 py-3.5 text-right">Amount</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60">
                                {orders.map((order) => (
                                    <tr
                                        key={order._id}
                                        className="hover:bg-slate-800/30 transition-colors"
                                    >
                                        <td className="px-6 py-4 font-mono text-xs font-semibold text-slate-300 whitespace-nowrap">
                                            {order.orderCode || `#${order._id.slice(-6).toUpperCase()}`}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="min-w-0">
                                                <p className="text-sm font-semibold text-white truncate max-w-[180px]">
                                                    {order.user?.fullName || 'Guest Customer'}
                                                </p>
                                                {order.user?.email && (
                                                    <p className="text-xs text-slate-400 truncate max-w-[180px]">
                                                        {order.user.email}
                                                    </p>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-xs text-slate-400 whitespace-nowrap">
                                            {format(new Date(order.createdAt), 'MMM dd, yyyy')}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {renderStatusBadge(order.orderStatus)}
                                        </td>
                                        <td className="px-6 py-4 text-right text-sm font-bold text-white whitespace-nowrap">
                                            {formatPrice(order.totalPrice)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};

export default RecentOrdersCard;
