import { useEffect, useState } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import { toast } from "sonner";
import { useForgotPasswordMutation } from "../authApiSlice";
import { AuthInput } from "../components/AuthInput";
import { getApiErrorMessage, isFetchBaseQueryError } from "@/utils/errorHelpers";

interface IForgotPasswordForm {
    email: string;
}

interface IValidationErrorResponse {
    message?: string;
    errors?: Array<{ field: string; message: string }>;
}

const RESEND_COOLDOWN_SECONDS = 60;

const ForgotPassword = () => {
    const {
        register,
        handleSubmit,
        setError,
        formState: { errors },
    } = useForm<IForgotPasswordForm>();

    const [forgotPassword, { isLoading }] = useForgotPasswordMutation();
    const [apiError, setApiError] = useState<string | null>(null);
    const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [cooldown, setCooldown] = useState<number>(0);

    useEffect(() => {
        if (cooldown <= 0) return;

        const timer = setInterval(() => {
            setCooldown((prev) => Math.max(prev - 1, 0));
        }, 1000);

        return () => clearInterval(timer);
    }, [cooldown]);

    const sendResetRequest = async (email: string) => {
        setApiError(null);
        try {
            const response = await forgotPassword({ email }).unwrap();
            setSubmittedEmail(email);
            setSuccessMessage(
                response.message ||
                    "If an account with that email exists, we have sent a password reset link."
            );
            setCooldown(RESEND_COOLDOWN_SECONDS);
            return true;
        } catch (err: unknown) {
            if (isFetchBaseQueryError(err) && err.data && typeof err.data === "object") {
                const errorData = err.data as IValidationErrorResponse;
                if (Array.isArray(errorData.errors) && errorData.errors.length > 0) {
                    errorData.errors.forEach((valErr) => {
                        if (valErr.field === "email") {
                            setError("email", { type: "server", message: valErr.message });
                        }
                    });
                    setApiError(errorData.errors[0].message);
                    return false;
                }
            }
            setApiError(
                getApiErrorMessage(err, "Unable to send reset link right now. Please try again.")
            );
            return false;
        }
    };

    const onSubmit: SubmitHandler<IForgotPasswordForm> = async (data) => {
        await sendResetRequest(data.email.trim());
    };

    const handleResend = async () => {
        if (!submittedEmail || cooldown > 0 || isLoading) return;
        const sent = await sendResetRequest(submittedEmail);
        if (sent) {
            toast.success("If the email is registered, a new reset link has been sent.");
        }
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-[#070a13] text-slate-100 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full space-y-6 bg-[#0b0f1d] p-8 rounded-2xl border border-slate-800/80 shadow-2xl backdrop-blur-sm">
                {submittedEmail ? (
                    <div className="space-y-5 text-center">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 border border-emerald-500/30">
                            <CheckCircle2 className="h-6 w-6 text-emerald-400" />
                        </div>

                        <div className="space-y-1.5">
                            <h2 className="text-2xl font-bold tracking-tight text-white">
                                Check your email
                            </h2>
                            <p className="text-xs text-slate-400 leading-relaxed">
                                {successMessage}
                            </p>
                            <p className="text-xs font-medium text-slate-200 pt-1 break-all">
                                {submittedEmail}
                            </p>
                        </div>

                        <p className="text-[11px] text-slate-500 leading-relaxed">
                            The reset link will expire in <span className="text-slate-300 font-medium">10 minutes</span>.
                            If you don&apos;t see the email, please check your spam or junk folder.
                        </p>

                        {apiError && (
                            <div className="p-3 rounded-xl bg-red-950/40 border border-red-800/60 text-red-300 text-xs text-left">
                                {apiError}
                            </div>
                        )}

                        <div className="space-y-3 pt-1">
                            <button
                                type="button"
                                onClick={handleResend}
                                disabled={cooldown > 0 || isLoading}
                                className="w-full flex justify-center py-3 px-4 text-xs font-semibold rounded-xl text-white bg-blue-600 hover:bg-blue-500 shadow-[0_0_20px_rgba(37,99,235,0.35)] disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                            >
                                {isLoading
                                    ? "Sending..."
                                    : cooldown > 0
                                      ? `Resend link in ${cooldown}s`
                                      : "Resend Reset Link"}
                            </button>

                            <button
                                type="button"
                                onClick={() => {
                                    setSubmittedEmail(null);
                                    setSuccessMessage(null);
                                    setApiError(null);
                                }}
                                className="w-full text-xs text-slate-400 hover:text-white transition-colors py-1"
                            >
                                Use a different email address
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        <div className="text-center space-y-1.5">
                            <h2 className="text-2xl font-bold tracking-tight text-white">
                                Forgot password?
                            </h2>
                            <p className="text-xs text-slate-400 leading-relaxed">
                                Enter the email address associated with your account and we&apos;ll send you a link to reset your password.
                            </p>
                        </div>

                        {apiError && (
                            <div className="p-3 rounded-xl bg-red-950/40 border border-red-800/60 text-red-300 text-xs">
                                {apiError}
                            </div>
                        )}

                        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
                            <AuthInput
                                label="Email Address"
                                type="email"
                                autoComplete="email"
                                autoFocus
                                placeholder="you@example.com"
                                leftIcon={<Mail className="h-4 w-4 text-slate-400" />}
                                error={errors.email?.message}
                                {...register("email", {
                                    required: "Email is required",
                                    pattern: {
                                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                                        message: "Invalid email format",
                                    },
                                })}
                            />

                            <div className="pt-2">
                                <button
                                    type="submit"
                                    disabled={isLoading}
                                    className="w-full flex justify-center py-3 px-4 text-xs font-semibold rounded-xl text-white bg-blue-600 hover:bg-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 shadow-[0_0_20px_rgba(37,99,235,0.35)] disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                                >
                                    {isLoading ? "Sending reset link..." : "Send Reset Link"}
                                </button>
                            </div>
                        </form>
                    </>
                )}

                <div className="pt-2 border-t border-slate-800/80 text-center">
                    <Link
                        to="/login"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        Back to Sign In
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default ForgotPassword;
