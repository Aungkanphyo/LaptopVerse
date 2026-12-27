import { Button } from '@/components/ui/button';
import { RotateCcw, UserRound } from 'lucide-react';
import { ACTION_FILTER_OPTIONS, RESOURCE_FILTER_OPTIONS } from './activityLogMeta';

interface ActivityLogFiltersProps {
    action: string;
    resource: string;
    adminId: string;
    limit: number;
    hasActiveFilters: boolean;
    onActionChange: (value: string) => void;
    onResourceChange: (value: string) => void;
    onAdminIdChange: (value: string) => void;
    onLimitChange: (limit: number) => void;
    onReset: () => void;
}

const SELECT_CLASS_NAME =
    'h-10 rounded-xl border border-slate-800 bg-[#070913] px-3 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer';

const ActivityLogFilters = ({
    action,
    resource,
    adminId,
    limit,
    hasActiveFilters,
    onActionChange,
    onResourceChange,
    onAdminIdChange,
    onLimitChange,
    onReset,
}: ActivityLogFiltersProps) => (
    <div className="p-6 border-b border-slate-800/80 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 flex-1">
            <select
                aria-label="Filter by area"
                value={resource}
                onChange={(e) => onResourceChange(e.target.value)}
                className={SELECT_CLASS_NAME}
            >
                <option value="">All areas</option>
                {RESOURCE_FILTER_OPTIONS.map(({ value, label }) => (
                    <option key={value} value={value}>
                        {label}
                    </option>
                ))}
            </select>

            <select
                aria-label="Filter by action"
                value={action}
                onChange={(e) => onActionChange(e.target.value)}
                className={SELECT_CLASS_NAME}
            >
                <option value="">All actions</option>
                {ACTION_FILTER_OPTIONS.map(({ value, label }) => (
                    <option key={value} value={value}>
                        {label}
                    </option>
                ))}
            </select>

            {/* Admin filter is applied by clicking an admin's name in the table. */}
            {adminId && (
                <button
                    type="button"
                    onClick={() => onAdminIdChange('')}
                    className="inline-flex items-center gap-1.5 h-10 px-3 rounded-xl border border-blue-500/30 bg-blue-500/10 text-sm text-blue-300 hover:bg-blue-500/20 transition-colors cursor-pointer"
                >
                    <UserRound className="size-4" />
                    One admin only
                    <span aria-hidden="true">×</span>
                    <span className="sr-only">Remove admin filter</span>
                </button>
            )}
        </div>

        <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-slate-400 font-medium">
                <span>Show</span>
                <select
                    aria-label="Logs per page"
                    value={limit}
                    onChange={(e) => onLimitChange(Number(e.target.value))}
                    className={SELECT_CLASS_NAME}
                >
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                </select>
            </div>

            {hasActiveFilters && (
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onReset}
                    className="text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                    <RotateCcw className="size-3.5 mr-1.5" />
                    Reset
                </Button>
            )}
        </div>
    </div>
);

export default ActivityLogFilters;
