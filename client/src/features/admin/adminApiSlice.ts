import { apiSlice } from '@/app/services/apiSlice';
import type {
    IAnalyticsDashboardResponse,
    IDashboardStatsResponse,
} from '@/types/admin.types';

export const adminApiSlice = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        getDashboardStats: builder.query<IDashboardStatsResponse, void>({
            query: () => ({
                url: '/admin/dashboard-stats',
                method: 'GET',
            }),
            providesTags: ['Order', 'Product', 'User'],
        }),
        getAnalyticsDashboard: builder.query<IAnalyticsDashboardResponse, void>({
            query: () => ({
                url: '/admin/analytics/dashboard',
                method: 'GET',
            }),
            providesTags: ['Order', 'User'],
        }),
    }),
});

export const {
    useGetDashboardStatsQuery,
    useGetAnalyticsDashboardQuery,
} = adminApiSlice;
