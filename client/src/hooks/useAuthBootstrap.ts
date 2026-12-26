import { useEffect, useRef } from 'react';
import { useAppDispatch, useAppSelector } from '@/hooks/redux.hooks';
import { useGetMeQuery, useRefreshTokenMutation } from '@/features/auth/authApiSlice';
import { logout, setCredentials } from '@/features/auth/authSlice';

/**
 * Shared session bootstrap hook for layouts:
 * Because `accessToken` is kept strictly in memory (never in localStorage),
 * hard reloads restore it silently using the HttpOnly refresh cookie.
 */
export const useAuthBootstrap = (): void => {
    const dispatch = useAppDispatch();
    const { isAuthenticated, accessToken } = useAppSelector((state) => state.auth);
    const [triggerRefresh] = useRefreshTokenMutation();
    const hasAttemptedRefreshRef = useRef(false);

    // Validate the active session once an in-memory access token is present
    useGetMeQuery(undefined, {
        skip: !isAuthenticated || !accessToken,
    });

    useEffect(() => {
        if (!isAuthenticated || accessToken) {
            hasAttemptedRefreshRef.current = false;
            return;
        }
        if (hasAttemptedRefreshRef.current) return;
        hasAttemptedRefreshRef.current = true;

        triggerRefresh()
            .unwrap()
            .then((res) => {
                if (res?.user && res?.accessToken) {
                    dispatch(setCredentials({ user: res.user, accessToken: res.accessToken }));
                } else {
                    dispatch(logout());
                }
            })
            .catch(() => {
                dispatch(logout());
            });
    }, [isAuthenticated, accessToken, triggerRefresh, dispatch]);
};
