import { Link } from "react-router-dom";
import {
    BadgeCheck,
    Calendar,
    CheckCircle2,
    Package,
    ShoppingBag,
    Truck,
} from "lucide-react";
import { format } from "date-fns";
import type { IUser } from "@/types/auth.types";
import { formatPrice } from "@/utils/formatCurrency";

interface ProfileHeaderProps {
    user: IUser | null;
    totalOrders: number;
    inProgressOrders: number;
    deliveredOrders: number;
    totalSpent: number;
    isLoadingOrders: boolean;
}

const getInitials = (fullName?: string): string => {
    if (!fullName) return "U";
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "U";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const ProfileHeader = ({
    user,
    totalOrders,
    inProgressOrders,
    deliveredOrders,
    totalSpent,
    isLoadingOrders,
}: ProfileHeaderProps) => {
    const initials = getInitials(user?.fullName);
    const memberSince = user?.createdAt
        ? format(new Date(user.createdAt), "MMM yyyy")
        : null;

    return (
        <section className="relative overflow-hidden rounded-3xl bg-[#0e1322] border border-slate-800/90 p-6 sm:p-8 shadow-2xl">
            {/* Subtle Ambient Tech Glow */}
            <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-blue-600/12 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-24 size-64 rounded-full bg-indigo-600/10 blur-3xl" />

            <div className="relative z-10 space-y-6">
                {/* Top Customer Identity Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                    <div className="flex items-center gap-4 min-w-0">
                        {/* Initials Monogram (no image upload) */}
                        <div className="size-14 sm:size-16 rounded-2xl bg-linear-to-br from-blue-600/25 via-indigo-600/25 to-slate-900 border border-blue-500/35 flex items-center justify-center text-blue-300 font-bold text-xl sm:text-2xl tracking-tight shrink-0 shadow-inner">
                            {initials}
                        </div>

                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight truncate">
                                    {user?.fullName || "Customer Account"}
                                </h1>
                                {user?.isVerified && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                                        <BadgeCheck className="size-3.5" />
                                        Verified
                                    </span>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-400">
                                <span className="truncate">{user?.email}</span>
                                {memberSince && (
                                    <span className="inline-flex items-center gap-1.5 text-slate-500 text-xs">
                                        <Calendar className="size-3.5" />
                                        Member since {memberSince}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <Link
                        to="/"
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-linear-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-sm shadow-lg shadow-blue-600/20 transition-all shrink-0 cursor-pointer"
                    >
                        <ShoppingBag className="size-4" />
                        <span>Continue Shopping</span>
                    </Link>
                </div>

                {/* Compact 3-Card Order Summary Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2 border-t border-slate-800/80">
                    <div className="rounded-2xl bg-[#12182b]/90 border border-slate-800/80 p-4 flex items-center gap-3.5">
                        <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 shrink-0">
                            <Package className="size-5" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs font-medium text-slate-400">Total Orders</p>
                            {isLoadingOrders ? (
                                <div className="h-6 w-12 mt-1 rounded bg-slate-800 animate-pulse" />
                            ) : (
                                <p className="text-xl font-bold text-white leading-tight mt-0.5">
                                    {totalOrders}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="rounded-2xl bg-[#12182b]/90 border border-slate-800/80 p-4 flex items-center gap-3.5">
                        <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
                            <Truck className="size-5" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs font-medium text-slate-400">In Progress</p>
                            {isLoadingOrders ? (
                                <div className="h-6 w-12 mt-1 rounded bg-slate-800 animate-pulse" />
                            ) : (
                                <p className="text-xl font-bold text-white leading-tight mt-0.5">
                                    {inProgressOrders}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="rounded-2xl bg-[#12182b]/90 border border-slate-800/80 p-4 flex items-center gap-3.5">
                        <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                            <CheckCircle2 className="size-5" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs font-medium text-slate-400">Delivered</p>
                            {isLoadingOrders ? (
                                <div className="h-6 w-20 mt-1 rounded bg-slate-800 animate-pulse" />
                            ) : (
                                <div className="flex items-baseline gap-2 mt-0.5 flex-wrap">
                                    <p className="text-xl font-bold text-white leading-tight">
                                        {deliveredOrders}
                                    </p>
                                    {totalSpent > 0 && (
                                        <span className="text-[11px] font-medium text-slate-400 truncate">
                                            · {formatPrice(totalSpent)} spent
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};
