import type { 
    IForgotPasswordPayload,
    IResendOtpPayload, 
    IResetPasswordPayload,
    IUser, 
    IVerifyOtpPayload, 
    IUpdateProfilePayload, 
    IUpdatePasswordPayload, 
    ISetup2FAResponse, 
    IVerify2FAPayload, 
    ILogin2FAPayload, 
    ISession 
} from "@/types/auth.types";
import { apiSlice } from "../../app/services/apiSlice";
import type { RootState } from "@/app/store";
import { setCredentials, updateAvatarState, updateUserProfileState } from "./authSlice";

export const authApiSlice = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        getMe: builder.query<{ user: IUser; accessToken?: string }, void>({
            query: () => '/auth/me',
            providesTags: ['User'],
            async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
                try {
                    const { data } = await queryFulfilled;
                    if (data?.user) {
                        dispatch(updateUserProfileState(data.user));
                    }
                } catch {
                    // Ignore query errors
                }
            },
        }),
        login: builder.mutation({
            query: (credentials) => ({
                url: '/auth/login',
                method: 'POST',
                body: { ...credentials }
            }),
            invalidatesTags: ['User'],
        }),
        login2FA: builder.mutation<{ success: boolean; user: IUser; accessToken: string; message: string }, ILogin2FAPayload>({
            query: (payload) => ({
                url: '/auth/login/2fa',
                method: 'POST',
                body: payload,
            }),
            invalidatesTags: ['User'],
        }),
        register: builder.mutation({
            query: (userData) => ({
                url: '/auth/register',
                method: 'POST',
                body: { ...userData }
            }),
        }),
        // OTP Verification Endpoint
        verifyEmail: builder.mutation<{ user: IUser; accessToken: string; message: string }, IVerifyOtpPayload>({
            query: (data) => ({
                url: '/auth/verify-email',
                method: 'POST',
                body: data,
            }),
            invalidatesTags: ['User'],
        }),
        // Resend OTP Endpoint
        resendOtp: builder.mutation<{ success: boolean; message: string }, IResendOtpPayload>({
            query: (data) => ({
                url: '/auth/resend-otp',
                method: 'POST',
                body: data,
            }),
        }),
        forgotPassword: builder.mutation<{ success: boolean; message: string }, IForgotPasswordPayload>({
            query: (data) => ({
                url: '/auth/forgotpassword',
                method: 'POST',
                body: data,
            }),
        }),
        resetPassword: builder.mutation<{ success: boolean; message: string }, IResetPasswordPayload>({
            query: ({ token, password }) => ({
                url: `/auth/resetpassword/${encodeURIComponent(token)}`,
                method: 'PUT',
                body: { password },
            }),
        }),
        updateProfile: builder.mutation<{ success: boolean; message: string; user: IUser }, IUpdateProfilePayload>({
            query: (data) => ({
                url: '/auth/me/update',
                method: 'PUT',
                body: data,
            }),
            invalidatesTags: ['User'],
            async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
                try {
                    const { data } = await queryFulfilled;
                    dispatch(updateUserProfileState(data.user));
                } catch {
                    // Ignore mutation errors handled by component
                }
            },
        }),
        uploadAvatar: builder.mutation<{ success: boolean; message: string; avatar: { public_id: string; url: string } }, FormData>({
            query: (formData) => ({
                url: '/auth/avatar/upload',
                method: 'PUT',
                body: formData,
            }),
            invalidatesTags: ['User'],
            async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
                try {
                    const { data } = await queryFulfilled;
                    dispatch(updateAvatarState(data.avatar));
                } catch {
                    // Ignore mutation errors handled by component
                }
            },
        }),
        deleteAvatar: builder.mutation<{ success: boolean; message: string; avatar: { public_id: string; url: string } }, void>({
            query: () => ({
                url: '/auth/avatar',
                method: 'DELETE',
            }),
            invalidatesTags: ['User'],
            async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
                try {
                    const { data } = await queryFulfilled;
                    dispatch(updateAvatarState(data.avatar));
                } catch {
                    // Ignore mutation errors handled by component
                }
            },
        }),
        updatePassword: builder.mutation<{ success: boolean; message: string; accessToken?: string }, IUpdatePasswordPayload>({
            query: (passwords) => ({
                url: '/auth/password/update',
                method: 'PUT',
                body: passwords,
            }),
            async onQueryStarted(_arg, { dispatch, getState, queryFulfilled }) {
                try {
                    const { data } = await queryFulfilled;
                    const currentUser = (getState() as RootState).auth.user;
                    if (data.accessToken && currentUser) {
                        dispatch(setCredentials({ user: currentUser, accessToken: data.accessToken }));
                    }
                } catch {
                    // Ignore mutation errors handled by component
                }
            },
        }),
        setup2FA: builder.mutation<ISetup2FAResponse, void>({
            query: () => ({
                url: '/auth/2fa/setup',
                method: 'POST',
            }),
        }),
        verify2FA: builder.mutation<{ success: boolean; message: string }, IVerify2FAPayload>({
            query: (data) => ({
                url: '/auth/2fa/verify',
                method: 'POST',
                body: data,
            }),
            invalidatesTags: ['User'],
        }),
        disable2FA: builder.mutation<{ success: boolean; message: string }, IVerify2FAPayload>({
            query: (data) => ({
                url: '/auth/2fa/disable',
                method: 'POST',
                body: data,
            }),
            invalidatesTags: ['User'],
        }),
        getSessions: builder.query<{ success: boolean; sessions: ISession[] }, void>({
            query: () => '/auth/sessions',
            providesTags: ['Sessions'],
        }),
        revokeSession: builder.mutation<{ success: boolean; message: string }, string>({
            query: (sessionId) => ({
                url: `/auth/sessions/${sessionId}`,
                method: 'DELETE',
            }),
            invalidatesTags: ['Sessions'],
        }),
        refreshToken: builder.mutation<{ success: boolean; user: IUser; accessToken: string }, void>({
            query: () => ({
                url: '/auth/refresh',
                method: 'POST',
            }),
        }),
        logout: builder.mutation({
            query: () => ({
                url: '/auth/logout',
                method: 'POST',
            }),
            invalidatesTags: ['User', 'Sessions'],
        }),
    }),
});

export const {
    useGetMeQuery,
    useLazyGetMeQuery,
    useLoginMutation,
    useLogin2FAMutation,
    useRegisterMutation,
    useVerifyEmailMutation,
    useResendOtpMutation,
    useForgotPasswordMutation,
    useResetPasswordMutation,
    useUpdateProfileMutation,
    useUploadAvatarMutation,
    useDeleteAvatarMutation,
    useUpdatePasswordMutation,
    useSetup2FAMutation,
    useVerify2FAMutation,
    useDisable2FAMutation,
    useGetSessionsQuery,
    useRevokeSessionMutation,
    useRefreshTokenMutation,
    useLogoutMutation,
} = authApiSlice;