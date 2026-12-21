import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RotateCcw, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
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
}: ActivityLogFiltersProps) => {
    const [adminIdDraft, setAdminIdDraft] = useState(adminId);

    useEffect(() => {
        setAdminIdDraft(adminId);
    }, [adminId]);

    useEffect(() => {
        const timer = setTimeout(() => {
            const trimmed = adminIdDraft.trim();
            if (trimmed !== adminId) {
                onAdminIdChange(trimmed);
            }
        }, 400);
        return () => clearTimeout(timer);
    }, [adminIdDraft, adminId, onAdminIdChange]);

    return (
        <div className="p-6 border-b border-slate-800/80 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 flex-1">
                {/* Action Select */}
                <select
                    aria-label="Filter by action"
                    value={action}
                    onChange={(e) => onActionChange(e.target.value)}
                    className="h-10 rounded-xl border border-slate-800 bg-[#070913] px-3 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                >
                    <option value="">All Actions</option>
                    {ACTION_FILTER_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                            {opt}
                        </option>
                    ))}
                </select>

                {/* Resource Select */}
                <select
                    aria-label="Filter by resource"
                    value={resource}
                    onChange={(e) => onResourceChange(e.target.value)}
                    className="h-10 rounded-xl border border-slate-800 bg-[#070913] px-3 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                >
                    <option value="">All Resources</option>
                    {RESOURCE_FILTER_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                            {opt}
                        </option>
                    ))}
                </select>

                {/* Admin ID Filter */}
                <div className="relative max-w-xs w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-500" />
                    <Input
                        placeholder="Filter by Admin ID..."
                        value={adminIdDraft}
                        onChange={(e) => setAdminIdDraft(e.target.value)}
                        className="pl-9 h-10 rounded-xl bg-[#070913] border-slate-800 text-slate-100 placeholder:text-slate-500 text-sm focus-visible:ring-blue-500"
                    />
                </div>
            </div>

            <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 text-sm text-slate-400 font-medium">
                    <span>Show</span>
                    <select
                        aria-label="Logs per page"
                        value={limit}
                        onChange={(e) => onLimitChange(Number(e.target.value))}
                        className="h-10 rounded-xl border border-slate-800 bg-[#070913] px-3 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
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
};

export default ActivityLogFilters;
