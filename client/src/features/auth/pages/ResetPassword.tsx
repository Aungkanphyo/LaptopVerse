import { useState } from "react";
import { useForm, useWatch, type SubmitHandler } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, Check, CheckCircle2, Lock, Shield } from "lucide-react";
import { toast } from "sonner";
import { useAppDispatch } from "@/hooks/redux.hooks";
import { useResetPasswordMutation } from "../authApiSlice";
import { logout } from "../authSlice";
import { AuthInput } from "../components/AuthInput";
import { getApiErrorMessage, isFetchBaseQueryError } from "@/utils/errorHelpers";

interface IResetPasswordForm {
    password: string;
    confirmPassword: string;
}

interface IValidationErrorResponse {
    message?: string;
    errors?: Array<{ field: string; message: string }>;
}

const PASSWORD_REQUIREMENTS = [
    { label: "At least 8 characters", test: (value: string) => value.length >= 8 },
    { label: "One uppercase letter", test: (value: string) => /[A-Z]/.test(value) },
    { label: "One lowercase letter", test: (value: string) => /[a-z]/.test(value) },
    { label: "One number", test: (value: string) => /[0-9]/.test(value) },
    { label: "One special symbol", test: (value: string) => /[^a-zA-Z0-9]/.test(value) },
];

const ResetPassword = () => {
    const { token } = useParams<{ token: string }>();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();

    const {
        register,
        handleSubmit,
        getValues,
        control,
        setError,
        formState: { errors },
    } = useForm<IResetPasswordForm>({
        defaultValues: { password: "", confirmPassword: "" },
    });

    const [resetPassword, { isLoading }] = useResetPasswordMutation();
    const [apiError, setApiError] = useState<string | null>(null);
    const [isSuccess, setIsSuccess] = useState(false);

    const passwordValue = useWatch({ control, name: "password", defaultValue: "" });

    const onSubmit: SubmitHandler<IResetPasswordForm> = async (data) => {
        if (!token) {
            setApiError("Password reset token is missing. Please request a new link.");
            return;
        }

        setApiError(null);
        try {
            const response = await resetPassword({
                token,
                password: data.password,
            }).unwrap();

            // Clear any stale client auth state because the server revokes all sessions
            dispatch(logout());
            setIsSuccess(true);
            toast.success(response.message || "Password reset successful. Please sign in.");
        } catch (err: unknown) {
            if (isFetchBaseQueryError(err) && err.data && typeof err.data === "object") {
                const errorData = err.data as IValidationErrorResponse;
                if (Array.isArray(errorData.errors) && errorData.errors.length > 0) {
                    errorData.errors.forEach((valErr) => {
                        if (valErr.field === "password") {
                            setError("password", { type: "server", message: valErr.message });
                        }
                    });
                    setApiError(errorData.errors[0].message);
                    return;
                }
            }
            setApiError(
                getApiErrorMessage(
                    err,
                    "Invalid or expired password reset link. Please request a new one."
                )
            );
        }
    };

    if (!token) {
        return (
            <div className="min-h-screen flex flex-col items-center justify-center bg-[#070a13] text-slate-100 py-12 px-4 sm:px-6 lg:px-8">
                <div className="max-w-md w-full space-y-5 bg-[#0b0f1d] p-8 rounded-2xl border border-slate-800/80 shadow-2xl text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-500/15 border border-red-500/30">
                        <AlertTriangle className="h-6 w-6 text-red-400" />
                    </div>
                    <h2 className="text-xl font-bold text-white">Invalid Reset Link</h2>
                    <p className="text-xs text-slate-400">
                        This password reset link is incomplete or invalid. Please request a new link.
                    </p>
                    <Link
                        to="/forgot-password"
                        className="inline-flex w-full justify-center py-3 px-4 text-xs font-semibold rounded-xl text-white bg-blue-600 hover:bg-blue-500 transition-all"
                    >
                        Request New Reset Link
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#070a13] text-slate-100 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full space-y-6 bg-[#0b0f1d] p-8 rounded-2xl border border-slate-800/80 shadow-2xl backdrop-blur-sm">
                {isSuccess ? (
                    <div className="space-y-5 text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 border border-emerald-500/30">
                            <CheckCircle2 className="h-6 w-6 text-emerald-400" />
                        </div>
                        <div className="space-y-1.5">
                            <h2 className="text-2xl font-bold tracking-tight text-white">
                                Password updated
                            </h2>
                            <p className="text-xs text-slate-400 leading-relaxed">
                                Your password has been reset and all previous sessions have been signed out for your security.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => navigate("/login", { replace: true })}
                            className="w-full flex justify-center py-3 px-4 text-xs font-semibold rounded-xl text-white bg-blue-600 hover:bg-blue-500 shadow-[0_0_20px_rgba(37,99,235,0.35)] transition-all"
                        >
                            Sign In with New Password
                        </button>
                    </div>
                ) : (
                    <>
                        <div className="text-center space-y-1.5">
                            <h2 className="text-2xl font-bold tracking-tight text-white">
                                Set a new password
                            </h2>
                            <p className="text-xs text-slate-400">
                                Choose a strong password you haven&apos;t used before.
                            </p>
                        </div>

                        {apiError && (
                            <div className="p-3 rounded-xl bg-red-950/40 border border-red-800/60 text-red-300 text-xs space-y-2">
                                <p>{apiError}</p>
                                {apiError.toLowerCase().includes("expired") && (
                                    <Link
                                        to="/forgot-password"
                                        className="inline-block font-semibold text-blue-400 hover:text-blue-300 underline"
                                    >
                                        Request a new reset link
                                    </Link>
                                )}
                            </div>
                        )}

                        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} autoComplete="off">
                            <div className="space-y-3.5">
                                <AuthInput
                                    label="New Password"
                                    type="password"
                                    autoComplete="new-password"
                                    autoFocus
                                    placeholder="••••••••"
                                    leftIcon={<Lock className="h-4 w-4 text-slate-400" />}
                                    error={errors.password?.message}
                                    {...register("password", {
                                        required: "Password is required",
                                        minLength: {
                                            value: 8,
                                            message: "Password must be at least 8 characters",
                                        },
                                        validate: {
                                            hasUppercase: (value) =>
                                                /[A-Z]/.test(value) ||
                                                "Password requires at least one uppercase letter",
                                            hasLowercase: (value) =>
                                                /[a-z]/.test(value) ||
                                                "Password requires at least one lowercase letter",
                                            hasNumber: (value) =>
                                                /[0-9]/.test(value) ||
                                                "Password requires at least one number",
                                            hasSymbol: (value) =>
                                                /[^a-zA-Z0-9]/.test(value) ||
                                                "Password requires at least one symbol",
                                        },
                                    })}
                                />

                                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-0.5">
                                    {PASSWORD_REQUIREMENTS.map((rule) => {
                                        const met = rule.test(passwordValue);
                                        return (
                                            <li
                                                key={rule.label}
                                                className={`flex items-center gap-1.5 text-[11px] transition-colors ${
                                                    met ? "text-emerald-400" : "text-slate-500"
                                                }`}
                                            >
                                                <Check className={`h-3 w-3 shrink-0 ${met ? "opacity-100" : "opacity-30"}`} />
                                                <span>{rule.label}</span>
                                            </li>
                                        );
                                    })}
                                </ul>

                                <AuthInput
                                    label="Confirm New Password"
                                    type="password"
                                    autoComplete="new-password"
                                    placeholder="••••••••"
                                    leftIcon={<Shield className="h-4 w-4 text-slate-400" />}
                                    error={errors.confirmPassword?.message}
                                    {...register("confirmPassword", {
                                        required: "Please confirm your new password",
                                        validate: (value) =>
                                            value === getValues("password") || "Passwords do not match",
                                    })}
                                />
                            </div>

                            <div className="pt-2">
                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="w-full flex justify-center py-3 px-4 text-xs font-semibold rounded-xl text-white bg-blue-600 hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 shadow-[0_0_20px_rgba(37,99,235,0.35)] disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                                >
                                    {isLoading ? "Resetting password..." : "Reset Password"}
                                </button>
                            </div>
                        </form>

                        <div className="pt-2 border-t border-slate-800/80 text-center">
                            <Link
                                to="/login"
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors"
                            >
                                <ArrowLeft className="h-3.5 w-3.5" />
                                Back to Sign In
                            </Link>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default ResetPassword;
