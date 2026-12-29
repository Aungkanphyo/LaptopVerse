import React, { useState } from "react";
import {
    Check,
    CheckCircle2,
    Copy,
    Loader2,
    Shield,
    ShieldAlert,
    X,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import {
    useDisable2FAMutation,
    useSetup2FAMutation,
    useVerify2FAMutation,
} from "@/features/auth/authApiSlice";
import type { IUser } from "@/types/auth.types";
import { isFetchBaseQueryError } from "@/utils/errorHelpers";
import { copyToClipboard } from "@/features/cart/utils/paymentHelpers";

interface TwoFactorAuthSectionProps {
    user: IUser;
}

const extractErrorMessage = (err: unknown, fallback: string): string => {
    if (isFetchBaseQueryError(err)) {
        const errorData = err.data as { message?: string } | undefined;
        return errorData?.message || fallback;
    }
    if (err instanceof Error) {
        return err.message;
    }
    return fallback;
};

export const TwoFactorAuthSection: React.FC<TwoFactorAuthSectionProps> = ({ user }) => {
    const [otpauthUrl, setOtpauthUrl] = useState<string | null>(null);
    const [secretKey, setSecretKey] = useState<string | null>(null);
    const [totpToken, setTotpToken] = useState("");
    const [inputError, setInputError] = useState<string | null>(null);
    const [copiedSecret, setCopiedSecret] = useState(false);

    const [setup2FA, { isLoading: isSettingUp2FA }] = useSetup2FAMutation();
    const [verify2FA, { isLoading: isVerifying2FA }] = useVerify2FAMutation();
    const [disable2FA, { isLoading: isDisabling2FA }] = useDisable2FAMutation();

    const handleInitiate2FA = async () => {
        setInputError(null);
        if (user.twoFactorEnabled) {
            toast.error("Two-Factor Authentication is already enabled on your account.");
            return;
        }
        try {
            const res = await setup2FA().unwrap();
            setSecretKey(res.secret);
            setOtpauthUrl(res.otpauthUrl);
        } catch (err: unknown) {
            toast.error(extractErrorMessage(err, "Failed to setup 2FA"));
        }
    };

    const handleCancelSetup = () => {
        setOtpauthUrl(null);
        setSecretKey(null);
        setTotpToken("");
        setInputError(null);
    };

    const handleCopySecret = async () => {
        if (!secretKey) return;
        const ok = await copyToClipboard(secretKey);
        if (ok) {
            setCopiedSecret(true);
            toast.success("Secret key copied");
            setTimeout(() => setCopiedSecret(false), 1800);
        } else {
            toast.error("Failed to copy secret key");
        }
    };

    const handleVerify2FA = async (e: React.FormEvent) => {
        e.preventDefault();
        setInputError(null);

        if (user.twoFactorEnabled) {
            setInputError("2FA is already enabled on this account.");
            return;
        }

        const cleanToken = totpToken.trim().replace(/\s+/g, "");
        if (!cleanToken || cleanToken.length !== 6 || !/^\d+$/.test(cleanToken)) {
            setInputError("Please enter a valid 6-digit numerical code.");
            return;
        }

        try {
            const res = await verify2FA({ token: cleanToken }).unwrap();
            toast.success(res.message || "Two-Factor Authentication enabled!");
            setOtpauthUrl(null);
            setSecretKey(null);
            setTotpToken("");
            setInputError(null);
        } catch (err: unknown) {
            setInputError(extractErrorMessage(err, "Invalid or expired 2FA code"));
        }
    };

    const handleDisable2FA = async (e: React.FormEvent) => {
        e.preventDefault();
        setInputError(null);

        const cleanToken = totpToken.trim().replace(/\s+/g, "");
        if (!cleanToken || cleanToken.length !== 6 || !/^\d+$/.test(cleanToken)) {
            setInputError("Please enter a valid 6-digit code to confirm disabling.");
            return;
        }

        try {
            const res = await disable2FA({ token: cleanToken }).unwrap();
            toast.success(res.message || "Two-Factor Authentication disabled.");
            setTotpToken("");
            setInputError(null);
        } catch (err: unknown) {
            setInputError(extractErrorMessage(err, "Failed to disable 2FA"));
        }
    };

    return (
        <section className="rounded-2xl bg-[#0e1322] border border-slate-800/90 p-6 shadow-lg space-y-5 h-fit">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-800/80">
                <div className="flex items-center gap-2.5">
                    <div
                        className={`p-2 rounded-xl border ${
                            user.twoFactorEnabled
                                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                        }`}
                    >
                        <Shield className="size-4.5" />
                    </div>
                    <div>
                        <h2 className="text-base font-bold text-white">
                            Two-Factor Authentication
                        </h2>
                        <p className="text-xs text-slate-400">
                            Protect admin access with an authenticator app.
                        </p>
                    </div>
                </div>

                <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border shrink-0 ${
                        user.twoFactorEnabled
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/25"
                            : "bg-amber-500/10 text-amber-400 border-amber-500/25"
                    }`}
                >
                    {user.twoFactorEnabled ? (
                        <>
                            <CheckCircle2 className="size-3.5" />
                            Enabled
                        </>
                    ) : (
                        <>
                            <ShieldAlert className="size-3.5" />
                            Disabled
                        </>
                    )}
                </span>
            </div>

            {/* State 1: Disabled & Idle */}
            {!user.twoFactorEnabled && !otpauthUrl && (
                <div className="rounded-xl bg-[#12182b]/75 border border-slate-800/80 p-4 space-y-4">
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                        Add an extra layer of protection to your dashboard using{" "}
                        <span className="font-semibold text-white">Google Authenticator</span>,{" "}
                        <span className="font-semibold text-white">1Password</span>, or any
                        TOTP authenticator app.
                    </p>
                    <button
                        type="button"
                        onClick={handleInitiate2FA}
                        disabled={isSettingUp2FA}
                        className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold inline-flex items-center gap-2 transition-all shadow-lg shadow-emerald-600/20 disabled:opacity-50 cursor-pointer"
                    >
                        {isSettingUp2FA && <Loader2 className="size-4 animate-spin" />}
                        Enable 2FA
                    </button>
                </div>
            )}

            {/* State 2: Setup QR Flow */}
            {otpauthUrl && !user.twoFactorEnabled && (
                <div className="rounded-xl bg-[#12182b]/80 border border-slate-800 p-4 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-200">
                            1. Scan QR Code with your Authenticator App
                        </p>
                        <button
                            type="button"
                            onClick={handleCancelSetup}
                            aria-label="Cancel 2FA setup"
                            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                            <X className="size-4" />
                        </button>
                    </div>

                    <div className="flex justify-center p-3.5 bg-white rounded-2xl w-fit mx-auto shadow-md">
                        <QRCodeSVG value={otpauthUrl} size={168} />
                    </div>

                    {secretKey && (
                        <div className="rounded-xl bg-[#070913] border border-slate-800 px-3 py-2.5 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                                <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                                    Manual Setup Key
                                </p>
                                <p className="text-xs font-mono text-blue-400 truncate select-all mt-0.5">
                                    {secretKey}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={handleCopySecret}
                                title="Copy secret key"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                            >
                                {copiedSecret ? (
                                    <Check className="size-4 text-emerald-400" />
                                ) : (
                                    <Copy className="size-4" />
                                )}
                            </button>
                        </div>
                    )}

                    <form onSubmit={handleVerify2FA} className="space-y-2.5">
                        <label
                            htmlFor="verify-2fa-code"
                            className="block text-xs font-semibold text-slate-200"
                        >
                            2. Enter the 6-digit verification code
                        </label>
                        <div className="flex gap-2">
                            <input
                                id="verify-2fa-code"
                                type="text"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                placeholder="000000"
                                value={totpToken}
                                onChange={(e) => {
                                    setTotpToken(e.target.value);
                                    if (inputError) setInputError(null);
                                }}
                                maxLength={6}
                                className={`flex-1 bg-[#070913] border rounded-xl px-3.5 py-2.5 text-sm font-mono tracking-[0.25em] text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 transition-all ${
                                    inputError
                                        ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
                                        : "border-slate-700/80 focus:border-blue-500 focus:ring-blue-500/20"
                                }`}
                            />
                            <button
                                type="submit"
                                disabled={isVerifying2FA}
                                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
                            >
                                {isVerifying2FA && <Loader2 className="size-4 animate-spin" />}
                                Verify
                            </button>
                        </div>
                        {inputError && (
                            <p className="text-xs text-rose-400 font-medium">{inputError}</p>
                        )}
                    </form>
                </div>
            )}

            {/* State 3: Enabled & Disable Flow */}
            {user.twoFactorEnabled && (
                <div className="space-y-4">
                    <div className="flex items-start gap-3 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs sm:text-sm">
                        <CheckCircle2 className="size-4.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>
                            Two-Factor Authentication is active. A 6-digit code is required each
                            time you sign in.
                        </span>
                    </div>

                    <form
                        onSubmit={handleDisable2FA}
                        className="rounded-xl bg-[#12182b]/75 border border-slate-800/80 p-4 space-y-3"
                    >
                        <label
                            htmlFor="disable-2fa-code"
                            className="block text-xs font-medium text-slate-400"
                        >
                            To disable 2FA, enter your current 6-digit authenticator code:
                        </label>
                        <div className="flex flex-col sm:flex-row gap-2">
                            <input
                                id="disable-2fa-code"
                                type="text"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                placeholder="000000"
                                value={totpToken}
                                onChange={(e) => {
                                    setTotpToken(e.target.value);
                                    if (inputError) setInputError(null);
                                }}
                                maxLength={6}
                                className={`flex-1 bg-[#070913] border rounded-xl px-3.5 py-2.5 text-sm font-mono tracking-[0.25em] text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 transition-all ${
                                    inputError
                                        ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
                                        : "border-slate-700/80 focus:border-blue-500 focus:ring-blue-500/20"
                                }`}
                            />
                            <button
                                type="submit"
                                disabled={isDisabling2FA}
                                className="px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 hover:text-rose-300 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 shrink-0 cursor-pointer"
                            >
                                {isDisabling2FA && <Loader2 className="size-4 animate-spin" />}
                                Disable 2FA
                            </button>
                        </div>
                        {inputError && (
                            <p className="text-xs text-rose-400 font-medium">{inputError}</p>
                        )}
                    </form>
                </div>
            )}
        </section>
    );
};
