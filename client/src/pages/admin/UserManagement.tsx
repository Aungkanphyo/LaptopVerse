import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Pagination from '@/components/common/Pagination';
import { AlertCircle, RefreshCw, Users } from 'lucide-react';
import { useGetUsersAdminQuery } from '@/features/admin/adminApiSlice';
import { useAppSelector } from '@/hooks/redux.hooks';
import type { IAdminUserRecord, UserRole, UserStatus } from '@/types/admin.types';
import UserFiltersToolbar, {
    type RoleFilter,
    type StatusFilter,
} from './components/users/UserFiltersToolbar';
import { UserTableRow, UserTableSkeleton } from './components/users/UserTableRow';
import UpdateUserRoleDialog from './components/users/UpdateUserRoleDialog';
import UpdateUserStatusDialog from './components/users/UpdateUserStatusDialog';

const VALID_ROLES: readonly UserRole[] = ['user', 'manager', 'admin'];
const VALID_STATUSES: readonly UserStatus[] = ['active', 'banned', 'deactivated'];

const UserManagement = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const currentUserId = useAppSelector((s) => s.auth.user?._id);

    const [roleTarget, setRoleTarget] = useState<IAdminUserRecord | null>(null);
    const [statusTarget, setStatusTarget] = useState<IAdminUserRecord | null>(null);

    const page = Math.max(1, Number(searchParams.get('page')) || 1);
    const limit = Number(searchParams.get('limit')) || 10;
    const keyword = searchParams.get('keyword') || '';

    const rawRole = searchParams.get('role');
    const role: RoleFilter =
        rawRole && VALID_ROLES.includes(rawRole as UserRole) ? (rawRole as UserRole) : 'all';

    const rawStatus = searchParams.get('status');
    const status: StatusFilter =
        rawStatus && VALID_STATUSES.includes(rawStatus as UserStatus)
            ? (rawStatus as UserStatus)
            : 'all';

    const { data, isLoading, isFetching, isError, refetch } = useGetUsersAdminQuery({
        page,
        limit,
        ...(keyword ? { keyword } : {}),
        ...(role !== 'all' ? { role } : {}),
        ...(status !== 'all' ? { status } : {}),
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

    const handleSearchChange = useCallback(
        (value: string) => updateParam('keyword', value || null),
        [updateParam]
    );

    const handleRoleChange = useCallback(
        (nextRole: RoleFilter) => updateParam('role', nextRole === 'all' ? null : nextRole),
        [updateParam]
    );

    const handleStatusChange = useCallback(
        (nextStatus: StatusFilter) =>
            updateParam('status', nextStatus === 'all' ? null : nextStatus),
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

    const hasActiveFilters = Boolean(keyword) || role !== 'all' || status !== 'all';
    const users = data?.data || [];
    const totalUsers = data?.totalUsers || 0;
    const totalPages = Math.max(1, Math.ceil(totalUsers / limit));
    const startItem = totalUsers > 0 ? (page - 1) * limit + 1 : 0;
    const endItem = Math.min(page * limit, totalUsers);

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-white">
                        User Management
                    </h1>
                    <p className="text-slate-400 mt-1 text-sm">
                        View registered accounts, adjust role permissions, and manage account status.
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
                <UserFiltersToolbar
                    keyword={keyword}
                    role={role}
                    status={status}
                    limit={limit}
                    hasActiveFilters={hasActiveFilters}
                    onSearchChange={handleSearchChange}
                    onRoleChange={handleRoleChange}
                    onStatusChange={handleStatusChange}
                    onLimitChange={handleLimitChange}
                    onResetFilters={handleResetFilters}
                />

                {isError ? (
                    <div className="py-16 px-6 flex flex-col items-center justify-center text-center gap-3">
                        <div className="size-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
                            <AlertCircle className="size-6 text-rose-400" />
                        </div>
                        <p className="text-base font-bold text-white">Failed to load users</p>
                        <p className="text-sm text-slate-400">
                            Please try refreshing the list.
                        </p>
                        <Button
                            type="button"
                            onClick={() => refetch()}
                            className="mt-2 rounded-full px-6 bg-blue-600 hover:bg-blue-500 text-white cursor-pointer"
                        >
                            Retry
                        </Button>
                    </div>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-[#070913]/60 text-[11px] uppercase tracking-wider text-slate-400 font-bold border-b border-slate-800/80">
                                    <tr>
                                        <th className="px-6 py-4">User</th>
                                        <th className="px-6 py-4">Security</th>
                                        <th className="px-6 py-4">Role</th>
                                        <th className="px-6 py-4">Status</th>
                                        <th className="px-6 py-4">Joined</th>
                                        <th className="px-6 py-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/60">
                                    {isLoading || isFetching ? (
                                        <UserTableSkeleton rows={Math.min(limit, 8)} />
                                    ) : users.length > 0 ? (
                                        users.map((user) => (
                                            <UserTableRow
                                                key={user._id}
                                                user={user}
                                                isCurrentUser={Boolean(
                                                    currentUserId && user._id === currentUserId
                                                )}
                                                onEditRole={setRoleTarget}
                                                onEditStatus={setStatusTarget}
                                            />
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={6} className="px-6 py-20 text-center">
                                                <div className="flex flex-col items-center gap-3">
                                                    <div className="size-16 rounded-2xl bg-slate-800/50 border border-slate-800 flex items-center justify-center">
                                                        <Users className="size-8 text-slate-600" />
                                                    </div>
                                                    <p className="text-slate-400 font-semibold">
                                                        No users found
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
                                Showing {startItem} to {endItem} of {totalUsers} users
                            </div>

                            {totalUsers > 0 && (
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

            {/* Dialogs */}
            <UpdateUserRoleDialog user={roleTarget} onClose={() => setRoleTarget(null)} />
            <UpdateUserStatusDialog user={statusTarget} onClose={() => setStatusTarget(null)} />
        </div>
    );
};

export default UserManagement;
