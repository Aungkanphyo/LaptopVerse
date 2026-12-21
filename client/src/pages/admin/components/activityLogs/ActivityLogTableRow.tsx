import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Eye } from 'lucide-react';
import { format } from 'date-fns';
import type { IActivityLogItem } from '@/types/admin.types';
import {
    getActionBadgeClass,
    getLogAdminInfo,
    summarizeLogDetails,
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
    const summary = summarizeLogDetails(log.details);

    return (
        <tr className="hover:bg-slate-800/30 transition-colors">
            {/* Timestamp */}
            <td className="px-6 py-4 whitespace-nowrap">
                <p className="text-xs font-semibold text-slate-200">
                    {format(new Date(log.createdAt), 'MMM dd, yyyy')}
                </p>
                <p className="text-[11px] text-slate-500">
                    {format(new Date(log.createdAt), 'HH:mm:ss')}
                </p>
            </td>

            {/* Admin */}
            <td className="px-6 py-4">
                <div className="min-w-[160px]">
                    {adminInfo.id ? (
                        <button
                            type="button"
                            onClick={() => onFilterAdmin(adminInfo.id)}
                            title="Filter logs by this admin"
                            className="text-sm font-bold text-white hover:text-blue-400 transition-colors text-left cursor-pointer"
                        >
                            {adminInfo.name}
                        </button>
                    ) : (
                        <p className="text-sm font-bold text-white">{adminInfo.name}</p>
                    )}
                    {adminInfo.email && (
                        <p className="text-xs text-slate-400 truncate max-w-[200px]">
                            {adminInfo.email}
                        </p>
                    )}
                </div>
            </td>

            {/* Action */}
            <td className="px-6 py-4 whitespace-nowrap">
                <Badge className={`${getActionBadgeClass(log.action)} border font-mono text-[11px]`}>
                    {log.action}
                </Badge>
            </td>

            {/* Resource */}
            <td className="px-6 py-4 whitespace-nowrap">
                <p className="text-xs font-semibold text-slate-200 capitalize">{log.resource}</p>
                {log.resourceId && (
                    <p className="text-[11px] font-mono text-slate-500 truncate max-w-[140px]">
                        {log.resourceId}
                    </p>
                )}
            </td>

            {/* Summary */}
            <td className="px-6 py-4">
                <p className="text-xs text-slate-300 truncate max-w-[220px]" title={summary}>
                    {summary}
                </p>
            </td>

            {/* IP Address */}
            <td className="px-6 py-4 font-mono text-xs text-slate-400 whitespace-nowrap">
                {log.ipAddress || '—'}
            </td>

            {/* Action */}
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
                        <Skeleton className="h-3.5 w-20 bg-slate-800" />
                        <Skeleton className="h-3 w-14 bg-slate-800/70" />
                    </div>
                </td>
                <td className="px-6 py-4">
                    <div className="space-y-1.5">
                        <Skeleton className="h-4 w-28 bg-slate-800" />
                        <Skeleton className="h-3 w-36 bg-slate-800/70" />
                    </div>
                </td>
                <td className="px-6 py-4">
                    <Skeleton className="h-6 w-28 rounded-full bg-slate-800" />
                </td>
                <td className="px-6 py-4">
                    <Skeleton className="h-4 w-16 bg-slate-800" />
                </td>
                <td className="px-6 py-4">
                    <Skeleton className="h-3.5 w-36 bg-slate-800" />
                </td>
                <td className="px-6 py-4">
                    <Skeleton className="h-3.5 w-20 bg-slate-800" />
                </td>
                <td className="px-6 py-4 text-right">
                    <Skeleton className="h-8 w-20 rounded-xl bg-slate-800 inline-block" />
                </td>
            </tr>
        ))}
    </>
);
