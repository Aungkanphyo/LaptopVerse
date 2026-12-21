import { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { RotateCcw, Search, X } from 'lucide-react';
import type { UserRole, UserStatus } from '@/types/admin.types';

export type RoleFilter = 'all' | UserRole;
export type StatusFilter = 'all' | UserStatus;

interface UserFiltersToolbarProps {
    keyword: string;
    role: RoleFilter;
    status: StatusFilter;
    limit: number;
    hasActiveFilters: boolean;
    onSearchChange: (value: string) => void;
    onRoleChange: (nextRole: RoleFilter) => void;
    onStatusChange: (nextStatus: StatusFilter) => void;
    onLimitChange: (nextLimit: number) => void;
    onResetFilters: () => void;
}

const ROLE_TABS: Array<{ id: RoleFilter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'user', label: 'Users' },
    { id: 'manager', label: 'Managers' },
    { id: 'admin', label: 'Admins' },
];

const UserFiltersToolbar = ({
    keyword,
    role,
    status,
    limit,
    hasActiveFilters,
    onSearchChange,
    onRoleChange,
    onStatusChange,
    onLimitChange,
    onResetFilters,
}: UserFiltersToolbarProps) => {
    const [searchValue, setSearchValue] = useState(keyword);

    useEffect(() => {
        setSearchValue(keyword);
    }, [keyword]);

    useEffect(() => {
        const timer = setTimeout(() => {
            const trimmed = searchValue.trim();
            if (trimmed !== keyword) {
                onSearchChange(trimmed);
            }
        }, 400);

        return () => clearTimeout(timer);
    }, [searchValue, keyword, onSearchChange]);

    return (
        <div className="p-6 border-b border-slate-800/80 flex flex-col gap-4">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                {/* Search + Role Tabs */}
                <div className="flex flex-col md:flex-row md:items-center gap-3 flex-1">
                    <div className="relative max-w-sm w-full">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-500" />
                        <Input
                            placeholder="Search by name or email..."
                            value={searchValue}
                            onChange={(e) => setSearchValue(e.target.value)}
                            className="pl-10 pr-9 h-11 rounded-full bg-[#070913] border-slate-800 text-slate-100 placeholder:text-slate-500 focus-visible:ring-blue-500 focus-visible:border-blue-500"
                        />
                        {searchValue && (
                            <button
                                type="button"
                                onClick={() => setSearchValue('')}
                                aria-label="Clear search"
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
                            >
                                <X className="size-4" />
                            </button>
                        )}
                    </div>

                    <div className="inline-flex p-1 rounded-full bg-[#070913] border border-slate-800 w-fit overflow-x-auto">
                        {ROLE_TABS.map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => onRoleChange(tab.id)}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                                    role === tab.id
                                        ? 'bg-blue-600 text-white shadow-sm'
                                        : 'text-slate-400 hover:text-white'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Status Select + Limit + Reset */}
                <div className="flex flex-wrap items-center gap-3">
                    <select
                        aria-label="Filter by status"
                        value={status}
                        onChange={(e) => onStatusChange(e.target.value as StatusFilter)}
                        className="h-10 rounded-xl border border-slate-800 bg-[#070913] px-3 text-sm text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                    >
                        <option value="all">All Statuses</option>
                        <option value="active">Active</option>
                        <option value="banned">Banned</option>
                        <option value="deactivated">Deactivated</option>
                    </select>

                    <div className="flex items-center gap-2 text-sm text-slate-400 font-medium">
                        <span>Show</span>
                        <select
                            aria-label="Entries per page"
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
                            onClick={onResetFilters}
                            className="text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl cursor-pointer"
                        >
                            <RotateCcw className="size-3.5 mr-1.5" />
                            Reset
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
};

export default UserFiltersToolbar;
