import { Link } from "react-router-dom";
import {
    BadgeCheck,
    Calendar,
    LayoutDashboard,
    Monitor,
    ShieldAlert,
    ShieldCheck,
    UserCheck,
} from "lucide-react";
import { format } from "date-fns";
import type { IUser } from "@/types/auth.types";

export type AdminProfileTab = "general" | "security" | "sessions";

interface AdminProfileHeaderProps {
    user: IUser;
    sessionsCount: number;
    isLoadingSessions: boolean;
    onSelectTab: (tab: AdminProfileTab) => void;
}

const getInitials = (fullName?: string): string => {
    if (!fullName) return "A";
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "A";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const AdminProfileHeader = ({
    user,
    sessionsCount,
    isLoadingSessions,
    onSelectTab,
}: AdminProfileHeaderProps) => {
    const initials = getInitials(user.fullName);
    const memberSince = user.createdAt
        ? format(new Date(user.createdAt), "MMM yyyy")
        : null;
    const roleLabel = user.role === "admin" ? "Administrator" : "Manager";

    return (
        <section className="relative overflow-hidden rounded-3xl bg-[#0e1322] border border-slate-800/90 p-6 sm:p-8 shadow-2xl">
            {/* Subtle Ambient Tech Glow */}
            <div className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-blue-600/12 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 -left-24 size-64 rounded-full bg-indigo-600/10 blur-3xl" />

            <div className="relative z-10 space-y-6">
                {/* Identity Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                    <div className="flex items-center gap-4 min-w-0">
                        <div className="size-14 sm:size-16 rounded-2xl bg-linear-to-br from-blue-600/25 via-indigo-600/25 to-slate-900 border border-blue-500/35 flex items-center justify-center text-blue-300 font-bold text-xl sm:text-2xl tracking-tight shrink-0 overflow-hidden shadow-inner">
                            {user.avatar?.url ? (
                                <img
                                    src={user.avatar.url}
                                    alt={user.fullName}
                                    className="size-full object-cover"
                                />
                            ) : (
                                initials
                            )}
                        </div>

                        <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight truncate">
                                    {user.fullName}
                                </h1>
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-blue-500/10 text-blue-400 border border-blue-500/25">
                                    {user.role}
                                </span>
                                {user.isVerified && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/25">
                                        <BadgeCheck className="size-3.5" />
                                        Verified
                                    </span>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-400">
                                <span className="truncate">{user.email}</span>
                                {memberSince && (
                                    <span className="inline-flex items-center gap-1.5 text-slate-500 text-xs">
                                        <Calendar className="size-3.5" />
                                        Joined {memberSince}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>

                    <Link
                        to="/admin"
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/80 text-slate-100 font-semibold text-sm transition-all shrink-0 cursor-pointer"
                    >
                        <LayoutDashboard className="size-4 text-blue-400" />
                        <span>Dashboard</span>
                    </Link>
                </div>

                {/* Compact 3-Card Status Overview Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2 border-t border-slate-800/80">
                    {/* Role & Access */}
                    <div className="rounded-2xl bg-[#12182b]/90 border border-slate-800/80 p-4 flex items-center gap-3.5">
                        <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20 shrink-0">
                            <UserCheck className="size-5" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs font-medium text-slate-400">Role &amp; Access</p>
                            <p className="text-base font-bold text-white leading-tight mt-0.5 truncate">
                                {roleLabel}
                            </p>
                        </div>
                    </div>

                    {/* 2FA Security Status */}
                    <button
                        type="button"
                        onClick={() => onSelectTab("security")}
                        className="rounded-2xl bg-[#12182b]/90 border border-slate-800/80 hover:border-slate-700 p-4 flex items-center gap-3.5 text-left transition-colors cursor-pointer"
                    >
                        <div
                            className={`p-2.5 rounded-xl border shrink-0 ${
                                user.twoFactorEnabled
                                    ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                    : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                            }`}
                        >
                            {user.twoFactorEnabled ? (
                                <ShieldCheck className="size-5" />
                            ) : (
                                <ShieldAlert className="size-5" />
                            )}
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs font-medium text-slate-400">Two-Factor Auth</p>
                            <p
                                className={`text-base font-bold leading-tight mt-0.5 ${
                                    user.twoFactorEnabled ? "text-emerald-400" : "text-amber-400"
                                }`}
                            >
                                {user.twoFactorEnabled ? "Enabled" : "Not Enabled"}
                            </p>
                        </div>
                    </button>

                    {/* Active Sessions Count */}
                    <button
                        type="button"
                        onClick={() => onSelectTab("sessions")}
                        className="rounded-2xl bg-[#12182b]/90 border border-slate-800/80 hover:border-slate-700 p-4 flex items-center gap-3.5 text-left transition-colors cursor-pointer"
                    >
                        <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shrink-0">
                            <Monitor className="size-5" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-xs font-medium text-slate-400">Active Sessions</p>
                            {isLoadingSessions ? (
                                <div className="h-5 w-20 mt-1 rounded bg-slate-800 animate-pulse" />
                            ) : (
                                <p className="text-base font-bold text-white leading-tight mt-0.5">
                                    {sessionsCount}{" "}
                                    <span className="text-xs font-medium text-slate-400">
                                        {sessionsCount === 1 ? "device" : "devices"}
                                    </span>
                                </p>
                            )}
                        </div>
                    </button>
                </div>
            </div>
        </section>
    );
};
