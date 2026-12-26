import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { IAuthState, IUser } from '../../types/auth.types';

const AUTH_STORAGE_KEY = 'authState';

const EMPTY_AUTH_STATE: IAuthState = {
    user: null,
    accessToken: null,
    isAuthenticated: false,
};

/**
 * Rehydrates non-sensitive session metadata (`user`, `isAuthenticated`) only.
 * `accessToken` is intentionally kept strictly in memory and refreshed via the
 * HttpOnly refresh cookie to minimize XSS token-theft exposure.
 */
const getPersistedAuthState = (): IAuthState => {
    if (typeof window === 'undefined') return EMPTY_AUTH_STATE;

    try {
        const storedState = localStorage.getItem(AUTH_STORAGE_KEY);
        if (!storedState) return EMPTY_AUTH_STATE;

        const parsed = JSON.parse(storedState) as Partial<IAuthState>;
        if (!parsed?.isAuthenticated || !parsed?.user) {
            return EMPTY_AUTH_STATE;
        }

        // Scrub legacy persisted accessToken from older builds if present
        if ('accessToken' in parsed && parsed.accessToken) {
            saveAuthState({
                user: parsed.user,
                accessToken: null,
                isAuthenticated: true,
            });
        }

        return {
            user: parsed.user,
            accessToken: null,
            isAuthenticated: true,
        };
    } catch {
        return EMPTY_AUTH_STATE;
    }
};

const saveAuthState = (state: IAuthState) => {
    if (typeof window === 'undefined') return;
    try {
        if (!state.isAuthenticated || !state.user) {
            localStorage.removeItem(AUTH_STORAGE_KEY);
            return;
        }
        // Never persist accessToken to localStorage
        localStorage.setItem(
            AUTH_STORAGE_KEY,
            JSON.stringify({
                user: state.user,
                isAuthenticated: true,
            })
        );
    } catch {
        // Ignore localStorage failures on unsupported browsers or private mode
    }
};

const initialState: IAuthState = getPersistedAuthState();

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        setCredentials: (
            state,
            action: PayloadAction<{ user: IUser; accessToken: string }>
        ) => {
            state.user = action.payload.user;
            state.accessToken = action.payload.accessToken;
            state.isAuthenticated = true;
            saveAuthState(state);
        },
        logout: (state) => {
            state.user = null;
            state.accessToken = null;
            state.isAuthenticated = false;
            saveAuthState(state);
        },
        updateAvatarState: (
            state,
            action: PayloadAction<{ public_id: string; url: string }>
        ) => {
            if (state.user) {
                state.user.avatar = action.payload;
                saveAuthState(state);
            }
        },
        updateUserProfileState: (state, action: PayloadAction<Partial<IUser>>) => {
            if (state.user) {
                state.user = { ...state.user, ...action.payload };
                saveAuthState(state);
            }
        },
    },
});

export const {
    setCredentials,
    logout,
    updateAvatarState,
    updateUserProfileState,
} = authSlice.actions;
export default authSlice.reducer;
