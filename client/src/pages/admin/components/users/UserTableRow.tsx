import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
    BadgeCheck,
    Shield,
    ShieldCheck,
    UserCog,
    Ban,
    CheckCircle2,
} from 'lucide-react';
import { format } from 'date-fns';
import type { IAdminUserRecord } from '@/types/admin.types';
import { getRoleMeta, getStatusMeta } from './userMeta';

interface UserTableRowProps {
    user: IAdminUserRecord;
    isCurrentUser: boolean;
    onEditRole: (user: IAdminUserRecord) => void;
    onEditStatus: (user: IAdminUserRecord) => void;
}

export const UserTableRow = ({
    user,
    isCurrentUser,
    onEditRole,
    onEditStatus,
}: UserTableRowProps) => {
    const roleMeta = getRoleMeta(user.role);
    const statusMeta = getStatusMeta(user.status);
    const initials = user.fullName ? user.fullName.charAt(0).toUpperCase() : 'U';

    return (
        <tr className="hover:bg-slate-800/30 transition-colors">
            {/* User Info */}
            <td className="px-6 py-4">
                <div className="flex items-center gap-3 min-w-[220px]">
                    <div className="size-10 rounded-full bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 font-bold shrink-0 overflow-hidden">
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
                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-white truncate max-w-[180px]">
                                {user.fullName}
                            </p>
                            {isCurrentUser && (
                                <Badge className="bg-cyan-500/15 text-cyan-300 border-cyan-500/30 text-[10px] px-1.5 py-0">
                                    You
                                </Badge>
                            )}
                        </div>
                        <p className="text-xs text-slate-400 truncate max-w-[220px]">
                            {user.email}
                        </p>
                    </div>
                </div>
            </td>

            {/* Security / Verification */}
            <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex flex-col gap-1">
                    <span
                        className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                            user.isVerified ? 'text-emerald-400' : 'text-slate-500'
                        }`}
                    >
                        <BadgeCheck className="size-3.5" />
                        {user.isVerified ? 'Email verified' : 'Unverified'}
                    </span>
                    <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                            user.twoFactorEnabled ? 'text-blue-400' : 'text-slate-500'
                        }`}
                    >
                        <ShieldCheck className="size-3.5" />
                        {user.twoFactorEnabled ? '2FA enabled' : '2FA off'}
                    </span>
                </div>
            </td>

            {/* Role */}
            <td className="px-6 py-4 whitespace-nowrap">
                <Badge className={`${roleMeta.badgeClass} border capitalize gap-1`}>
                    <Shield className="size-3" />
                    {roleMeta.label}
                </Badge>
            </td>

            {/* Status */}
            <td className="px-6 py-4 whitespace-nowrap">
                <Badge className={`${statusMeta.badgeClass} border capitalize gap-1.5`}>
                    <span className={`size-1.5 rounded-full ${statusMeta.dotClass}`} />
                    {statusMeta.label}
                </Badge>
            </td>

            {/* Joined Date */}
            <td className="px-6 py-4 text-xs text-slate-400 whitespace-nowrap">
                {user.createdAt ? format(new Date(user.createdAt), 'MMM dd, yyyy') : '—'}
            </td>

            {/* Actions */}
            <td className="px-6 py-4 text-right whitespace-nowrap">
                {isCurrentUser ? (
                    <span className="text-xs italic text-slate-500">Current account</span>
                ) : (
                    <div className="inline-flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onEditRole(user)}
                            className="h-8 px-3 rounded-xl border-slate-700 bg-slate-900/60 text-slate-200 hover:bg-slate-800 hover:text-white text-xs cursor-pointer"
                        >
                            <UserCog className="size-3.5 mr-1.5" />
                            Role
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onEditStatus(user)}
                            className={`h-8 px-3 rounded-xl text-xs cursor-pointer ${
                                user.status === 'active'
                                    ? 'border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 hover:text-rose-200'
                                    : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 hover:text-emerald-200'
                            }`}
                        >
                            {user.status === 'active' ? (
                                <>
                                    <Ban className="size-3.5 mr-1.5" />
                                    Status
                                </>
                            ) : (
                                <>
                                    <CheckCircle2 className="size-3.5 mr-1.5" />
                                    Status
                                </>
                            )}
                        </Button>
                    </div>
                )}
            </td>
        </tr>
    );
};

export const UserTableSkeleton = ({ rows = 6 }: { rows?: number }) => (
    <>
        {Array.from({ length: rows }).map((_, i) => (
            <tr key={i}>
                <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                        <Skeleton className="size-10 rounded-full bg-slate-800" />
                        <div className="space-y-1.5">
                            <Skeleton className="h-4 w-32 bg-slate-800" />
                            <Skeleton className="h-3 w-44 bg-slate-800/70" />
                        </div>
                    </div>
                </td>
                <td className="px-6 py-4">
                    <div className="space-y-1.5">
                        <Skeleton className="h-3.5 w-24 bg-slate-800" />
                        <Skeleton className="h-3 w-16 bg-slate-800/70" />
                    </div>
                </td>
                <td className="px-6 py-4">
                    <Skeleton className="h-6 w-20 rounded-full bg-slate-800" />
                </td>
                <td className="px-6 py-4">
                    <Skeleton className="h-6 w-20 rounded-full bg-slate-800" />
                </td>
                <td className="px-6 py-4">
                    <Skeleton className="h-3.5 w-24 bg-slate-800" />
                </td>
                <td className="px-6 py-4 text-right">
                    <div className="inline-flex gap-2">
                        <Skeleton className="h-8 w-16 rounded-xl bg-slate-800" />
                        <Skeleton className="h-8 w-18 rounded-xl bg-slate-800" />
                    </div>
                </td>
            </tr>
        ))}
    </>
);
