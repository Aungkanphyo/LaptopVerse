import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Pagination from '@/components/common/Pagination';
import { AlertCircle, History, RefreshCw } from 'lucide-react';
import { useGetActivityLogsQuery } from '@/features/admin/adminApiSlice';
import type { IActivityLogItem } from '@/types/admin.types';
import ActivityLogFilters from './components/activityLogs/ActivityLogFilters';
import {
    ActivityLogTableRow,
    ActivityLogTableSkeleton,
} from './components/activityLogs/ActivityLogTableRow';
import ActivityLogDetailModal from './components/activityLogs/ActivityLogDetailModal';

const ActivityLogs = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const [selectedLog, setSelectedLog] = useState<IActivityLogItem | null>(null);

    const page = Math.max(1, Number(searchParams.get('page')) || 1);
    const limit = Number(searchParams.get('limit')) || 20;
    const action = searchParams.get('action') || '';
    const resource = searchParams.get('resource') || '';
    const adminId = searchParams.get('adminId') || '';

    const { data, isLoading, isFetching, isError, refetch } = useGetActivityLogsQuery({
        page,
        limit,
        ...(action ? { action } : {}),
        ...(resource ? { resource } : {}),
        ...(adminId ? { adminId } : {}),
    });

    const updateParam = useCallback(
        (key: string, value: string | null, resetPage = true) => {
            setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                if (value) {
                    next.set(key, value);
                } else {
                    next.delete(key);
                }
                if (resetPage) next.set('page', '1');
                return next;
            });
        },
        [setSearchParams]
    );

    const handleActionChange = useCallback(
        (value: string) => updateParam('action', value || null),
        [updateParam]
    );

    const handleResourceChange = useCallback(
        (value: string) => updateParam('resource', value || null),
        [updateParam]
    );

    const handleAdminIdChange = useCallback(
        (value: string) => updateParam('adminId', value || null),
        [updateParam]
    );

    const handleLimitChange = useCallback(
        (nextLimit: number) => updateParam('limit', String(nextLimit)),
        [updateParam]
    );

    const handlePageChange = useCallback(
        (nextPage: number) => updateParam('page', String(nextPage), false),
        [updateParam]
    );

    const handleResetFilters = useCallback(() => {
        setSearchParams(new URLSearchParams({ limit: String(limit), page: '1' }));
    }, [setSearchParams, limit]);

    const hasActiveFilters = Boolean(action || resource || adminId);
    const logs = data?.data.logs || [];
    const pagination = data?.data.pagination;
    const total = pagination?.total || 0;
    const totalPages = Math.max(1, pagination?.pages || 1);
    const startItem = total > 0 ? (page - 1) * limit + 1 : 0;
    const endItem = Math.min(page * limit, total);

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-white">Activity Logs</h1>
                    <p className="text-slate-400 mt-1 text-sm">
                        Audit trail of administrative actions, security changes, and report exports.
                    </p>
                </div>

                <Button
                    type="button"
                    variant="outline"
                    onClick={() => refetch()}
                    disabled={isFetching}
                    className="rounded-full px-4 border-slate-700 bg-[#0e1322] text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer self-start md:self-auto"
                >
                    <RefreshCw className={`size-4 mr-2 ${isFetching ? 'animate-spin' : ''}`} />
                    Refresh
                </Button>
            </div>

            {/* Table Card */}
            <Card className="border border-slate-800/80 shadow-2xl overflow-hidden bg-[#0e1322] rounded-3xl py-0 gap-0">
                <ActivityLogFilters
                    action={action}
                    resource={resource}
                    adminId={adminId}
                    limit={limit}
                    hasActiveFilters={hasActiveFilters}
                    onActionChange={handleActionChange}
                    onResourceChange={handleResourceChange}
                    onAdminIdChange={handleAdminIdChange}
                    onLimitChange={handleLimitChange}
                    onReset={handleResetFilters}
                />

                {isError ? (
                    <div className="py-16 px-6 flex flex-col items-center justify-center text-center gap-3">
                        <div className="size-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
                            <AlertCircle className="size-6 text-rose-400" />
                        </div>
                        <p className="text-base font-bold text-white">
                            Failed to load activity logs
                        </p>
                        <p className="text-sm text-slate-400">
                            Check your filters (e.g. valid Admin ID format) or try again.
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                            {hasActiveFilters && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={handleResetFilters}
                                    className="rounded-full px-5 border-slate-700 text-slate-300 hover:bg-slate-800 cursor-pointer"
                                >
                                    Clear Filters
                                </Button>
                            )}
                            <Button
                                type="button"
                                onClick={() => refetch()}
                                className="rounded-full px-6 bg-blue-600 hover:bg-blue-500 text-white cursor-pointer"
                            >
                                Retry
                            </Button>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-[#070913]/60 text-[11px] uppercase tracking-wider text-slate-400 font-bold border-b border-slate-800/80">
                                    <tr>
                                        <th className="px-6 py-4">Timestamp</th>
                                        <th className="px-6 py-4">Admin</th>
                                        <th className="px-6 py-4">Action</th>
                                        <th className="px-6 py-4">Resource</th>
                                        <th className="px-6 py-4">Summary</th>
                                        <th className="px-6 py-4">IP Address</th>
                                        <th className="px-6 py-4 text-right">Inspect</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/60">
                                    {isLoading || isFetching ? (
                                        <ActivityLogTableSkeleton rows={Math.min(limit, 8)} />
                                    ) : logs.length > 0 ? (
                                        logs.map((log) => (
                                            <ActivityLogTableRow
                                                key={log._id}
                                                log={log}
                                                onInspect={setSelectedLog}
                                                onFilterAdmin={handleAdminIdChange}
                                            />
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={7} className="px-6 py-20 text-center">
                                                <div className="flex flex-col items-center gap-3">
                                                    <div className="size-16 rounded-2xl bg-slate-800/50 border border-slate-800 flex items-center justify-center">
                                                        <History className="size-8 text-slate-600" />
                                                    </div>
                                                    <p className="text-slate-400 font-semibold">
                                                        No activity logs found
                                                    </p>
                                                    {hasActiveFilters && (
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={handleResetFilters}
                                                            className="mt-1 border-slate-700 text-slate-300 hover:bg-slate-800 rounded-xl cursor-pointer"
                                                        >
                                                            Clear filters
                                                        </Button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination Footer */}
                        <div className="p-6 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="text-sm font-semibold text-slate-400">
                                Showing {startItem} to {endItem} of {total} logs
                            </div>

                            {total > 0 && (
                                <Pagination
                                    currentPage={page}
                                    totalPages={totalPages}
                                    onPageChange={handlePageChange}
                                />
                            )}
                        </div>
                    </>
                )}
            </Card>

            <ActivityLogDetailModal log={selectedLog} onClose={() => setSelectedLog(null)} />
        </div>
    );
};

export default ActivityLogs;
