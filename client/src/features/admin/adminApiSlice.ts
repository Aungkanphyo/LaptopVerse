import { apiSlice } from '@/app/services/apiSlice';
import type {
    IAnalyticsDashboardResponse,
    IDashboardFilterParams,
    IDashboardStatsResponse,
    IGetActivityLogsParams,
    IGetActivityLogsResponse,
    IGetUsersAdminParams,
    IGetUsersAdminResponse,
    IUpdateUserResponse,
    IUpdateUserRoleRequest,
    IUpdateUserStatusRequest,
} from '@/types/admin.types';

export const adminApiSlice = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        getDashboardStats: builder.query<IDashboardStatsResponse, IDashboardFilterParams | void>({
            query: (params) => ({
                url: '/admin/dashboard-stats',
                method: 'GET',
                params: params || undefined,
            }),
            providesTags: ['Order', 'Product', 'User'],
        }),
        getAnalyticsDashboard: builder.query<
            IAnalyticsDashboardResponse,
            IDashboardFilterParams | void
        >({
            query: (params) => ({
                url: '/admin/analytics/dashboard',
                method: 'GET',
                params: params || undefined,
            }),
            providesTags: ['Order', 'User'],
        }),

        // User Management
        getUsersAdmin: builder.query<IGetUsersAdminResponse, IGetUsersAdminParams | void>({
            query: (params) => ({
                url: '/admin/users',
                method: 'GET',
                params: params || undefined,
            }),
            providesTags: ['User'],
        }),
        updateUserRole: builder.mutation<IUpdateUserResponse, IUpdateUserRoleRequest>({
            query: ({ id, role }) => ({
                url: `/admin/users/${id}/role`,
                method: 'PUT',
                body: { role },
            }),
            invalidatesTags: ['User', 'ActivityLog'],
        }),
        updateUserStatus: builder.mutation<IUpdateUserResponse, IUpdateUserStatusRequest>({
            query: ({ id, status }) => ({
                url: `/admin/users/${id}/status`,
                method: 'PUT',
                body: { status },
            }),
            invalidatesTags: ['User', 'ActivityLog'],
        }),

        // Activity Logs
        getActivityLogs: builder.query<IGetActivityLogsResponse, IGetActivityLogsParams | void>({
            query: (params) => ({
                url: '/admin/activity-logs',
                method: 'GET',
                params: params || undefined,
            }),
            providesTags: ['ActivityLog'],
        }),
    }),
});

export const {
    useGetDashboardStatsQuery,
    useGetAnalyticsDashboardQuery,
    useGetUsersAdminQuery,
    useUpdateUserRoleMutation,
    useUpdateUserStatusMutation,
    useGetActivityLogsQuery,
} = adminApiSlice;
