import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Eye } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import type { IActivityLogItem } from '@/types/admin.types';
import {
    describeLog,
    getActionBadgeClass,
    getActionLabel,
    getLogAdminInfo,
} from './activityLogMeta';

interface ActivityLogTableRowProps {
    log: IActivityLogItem;
    onInspect: (log: IActivityLogItem) => void;
    onFilterAdmin: (adminId: string) => void;
}

export const ActivityLogTableRow = ({
    log,
    onInspect,
    onFilterAdmin,
}: ActivityLogTableRowProps) => {
    const adminInfo = getLogAdminInfo(log.admin);
    const { phrase, target, change } = describeLog(log);
    const createdAt = new Date(log.createdAt);

    return (
        <tr className="hover:bg-slate-800/30 transition-colors">
            {/* When */}
            <td className="px-6 py-4 whitespace-nowrap">
                <p
                    className="text-sm font-semibold text-slate-200"
                    title={format(createdAt, 'PPpp')}
                >
                    {formatDistanceToNow(createdAt, { addSuffix: true })}
                </p>
                <p className="text-[11px] text-slate-500">{format(createdAt, 'MMM dd, yyyy')}</p>
            </td>

            {/* What happened */}
            <td className="px-6 py-4">
                <p className="text-sm text-slate-300 leading-relaxed">
                    {adminInfo.id ? (
                        <button
                            type="button"
                            onClick={() => onFilterAdmin(adminInfo.id)}
                            title="Show only this admin's activity"
                            className="font-bold text-white hover:text-blue-400 transition-colors cursor-pointer"
                        >
                            {adminInfo.name}
                        </button>
                    ) : (
                        <span className="font-bold text-white">{adminInfo.name}</span>
                    )}{' '}
                    {phrase}
                    {target && <span className="font-semibold text-white"> “{target}”</span>}
                </p>
                {change && <p className="text-xs text-slate-500 mt-0.5">{change}</p>}
            </td>

            {/* Type */}
            <td className="px-6 py-4 whitespace-nowrap">
                <Badge className={`${getActionBadgeClass(log.action)} border text-[11px]`}>
                    {getActionLabel(log.action)}
                </Badge>
            </td>

            {/* Details */}
            <td className="px-6 py-4 text-right whitespace-nowrap">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onInspect(log)}
                    className="h-8 px-3 rounded-xl border-slate-700 bg-slate-900/60 text-slate-200 hover:bg-slate-800 hover:text-white text-xs cursor-pointer"
                >
                    <Eye className="size-3.5 mr-1.5" />
                    Details
                </Button>
            </td>
        </tr>
    );
};

export const ActivityLogTableSkeleton = ({ rows = 8 }: { rows?: number }) => (
    <>
        {Array.from({ length: rows }).map((_, i) => (
            <tr key={i}>
                <td className="px-6 py-4">
                    <div className="space-y-1.5">
                        <Skeleton className="h-4 w-24 bg-slate-800" />
                        <Skeleton className="h-3 w-16 bg-slate-800/70" />
                    </div>
                </td>
                <td className="px-6 py-4">
                    <Skeleton className="h-4 w-64 bg-slate-800" />
                </td>
                <td className="px-6 py-4">
                    <Skeleton className="h-6 w-28 rounded-full bg-slate-800" />
                </td>
                <td className="px-6 py-4 text-right">
                    <Skeleton className="h-8 w-20 rounded-xl bg-slate-800 inline-block" />
                </td>
            </tr>
        ))}
    </>
);
