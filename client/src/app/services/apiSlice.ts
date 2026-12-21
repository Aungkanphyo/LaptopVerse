import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from "@reduxjs/toolkit/query/react";
import type { RootState } from "../store";
import { logout, setCredentials } from "@/features/auth/authSlice";
import type { IUser } from "@/types/auth.types";

const SKIP_REAUTH_PATHS = [
    '/auth/login',
    '/auth/register',
    '/auth/refresh',
    '/auth/verify-email',
];

const getRequestUrl = (args: string | FetchArgs): string =>
    typeof args === 'string' ? args : args.url;

const baseQuery = fetchBaseQuery({
    baseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1',
    credentials: 'include',
    prepareHeaders: (headers, { getState }) => {
        const token = (getState() as RootState).auth.accessToken;

        if (token) {
            headers.set('authorization', `Bearer ${token}`);
        }
        return headers;
    },
});

// Shared promise mutex to prevent concurrent /auth/refresh race conditions
let refreshPromise: Promise<boolean> | null = null;

// Added for Silent Refresh Flow: Interceptor to handle 401 errors & token refresh
const baseQueryWithReauth: BaseQueryFn<
    string | FetchArgs,
    unknown,
    FetchBaseQueryError
> = async (args, api, extraOptions) => {
    let result = await baseQuery(args, api, extraOptions);

    const requestUrl = getRequestUrl(args);
    const shouldSkipReauth = SKIP_REAUTH_PATHS.some((path) =>
        requestUrl.startsWith(path)
    );
    const { isAuthenticated, accessToken } = (api.getState() as RootState).auth;

    if (
        result.error &&
        result.error.status === 401 &&
        !shouldSkipReauth &&
        (isAuthenticated || Boolean(accessToken))
    ) {
        if (!refreshPromise) {
            refreshPromise = (async () => {
                const refreshResult = await baseQuery(
                    { url: '/auth/refresh', method: 'POST' },
                    api,
                    extraOptions
                );

                if (refreshResult.data) {
                    const data = refreshResult.data as {
                        accessToken?: string;
                        user?: IUser;
                    };
                    const currentUser = (api.getState() as RootState).auth.user;
                    const nextUser = data.user || currentUser;

                    if (data.accessToken && nextUser) {
                        api.dispatch(
                            setCredentials({
                                user: nextUser,
                                accessToken: data.accessToken,
                            })
                        );
                        return true;
                    }
                }

                // Refresh token expired or invalid -> force logout
                api.dispatch(logout());
                return false;
            })().finally(() => {
                refreshPromise = null;
            });
        }
        const refreshed = await refreshPromise;
        if (refreshed) {
            // Retry original request with the refreshed accessToken
            result = await baseQuery(args, api, extraOptions);
        }
    }

    return result;
};

export const apiSlice = createApi({
    reducerPath: 'api',
    baseQuery: baseQueryWithReauth,
    tagTypes: ['Product', 'Order', 'User', 'Category', 'Brand', 'Guide', 'ContactSettings', 'Inquiries', 'Sessions', 'Chat', 'ActivityLog'],
    endpoints: () => ({}),
});