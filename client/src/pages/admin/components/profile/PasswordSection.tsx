import React, { useMemo, useState } from "react";
import { Check, Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useUpdatePasswordMutation } from "@/features/auth/authApiSlice";
import { isFetchBaseQueryError } from "@/utils/errorHelpers";

interface FieldErrors {
    oldPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
}

const PASSWORD_RULES = [
    { label: "8+ characters", test: (v: string) => v.length >= 8 },
    { label: "Uppercase letter", test: (v: string) => /[A-Z]/.test(v) },
    { label: "Lowercase letter", test: (v: string) => /[a-z]/.test(v) },
    { label: "Number", test: (v: string) => /[0-9]/.test(v) },
    { label: "Symbol", test: (v: string) => /[^a-zA-Z0-9]/.test(v) },
];

export const PasswordSection: React.FC = () => {
    const [oldPassword, setOldPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
    const [showOldPassword, setShowOldPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [updatePassword, { isLoading: isUpdatingPassword }] = useUpdatePasswordMutation();

    const ruleStates = useMemo(
        () => PASSWORD_RULES.map((rule) => ({ ...rule, passed: rule.test(newPassword) })),
        [newPassword]
    );

    const handleInputChange = (
        field: keyof FieldErrors,
        value: string,
        setter: React.Dispatch<React.SetStateAction<string>>
    ) => {
        setter(value);
        if (fieldErrors[field]) {
            setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
        }
    };

    const handlePasswordChange = async (e: React.FormEvent) => {
        e.preventDefault();
        setFieldErrors({});

        if (newPassword !== confirmPassword) {
            setFieldErrors({ confirmPassword: "New passwords do not match." });
            return;
        }

        const unmetRule = ruleStates.find((r) => !r.passed);
        if (unmetRule) {
            setFieldErrors({ newPassword: `Password requires: ${unmetRule.label}` });
            return;
        }

        try {
            const res = await updatePassword({ oldPassword, newPassword }).unwrap();
            toast.success(res.message || "Password updated successfully!");
            setOldPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setFieldErrors({});
        } catch (err: unknown) {
            let errorMessage = "Failed to update password";
            if (isFetchBaseQueryError(err)) {
                const errorData = err.data as { message?: string } | undefined;
                errorMessage = errorData?.message || errorMessage;
            } else if (err instanceof Error) {
                errorMessage = err.message;
            }

            const lowerMsg = errorMessage.toLowerCase();
            if (lowerMsg.includes("old password") || lowerMsg.includes("incorrect")) {
                setFieldErrors({ oldPassword: errorMessage });
            } else if (lowerMsg.includes("new password")) {
                setFieldErrors({ newPassword: errorMessage });
            } else {
                toast.error(errorMessage);
            }
        }
    };

    return (
        <section className="rounded-2xl bg-[#0e1322] border border-slate-800/90 p-6 shadow-lg space-y-5 h-fit">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-800/80">
                <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    <KeyRound className="size-4.5" />
                </div>
                <div>
                    <h2 className="text-base font-bold text-white">Change Password</h2>
                    <p className="text-xs text-slate-400">
                        Updating your password will sign out other active devices.
                    </p>
                </div>
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-4">
                {/* Current Password */}
                <div>
                    <label
                        htmlFor="admin-current-password"
                        className="block text-xs font-semibold text-slate-300 mb-1.5"
                    >
                        Current Password
                    </label>
                    <div className="relative">
                        <input
                            id="admin-current-password"
                            type={showOldPassword ? "text" : "password"}
                            value={oldPassword}
                            onChange={(e) =>
                                handleInputChange("oldPassword", e.target.value, setOldPassword)
                            }
                            placeholder="Enter current password"
                            className={`w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-[#12182b] border text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 transition-all ${
                                fieldErrors.oldPassword
                                    ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
                                    : "border-slate-700/80 focus:border-blue-500 focus:ring-blue-500/20"
                            }`}
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShowOldPassword((prev) => !prev)}
                            aria-label={showOldPassword ? "Hide current password" : "Show current password"}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                        >
                            {showOldPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </button>
                    </div>
                    {fieldErrors.oldPassword && (
                        <p className="text-xs text-rose-400 mt-1.5 font-medium">
                            {fieldErrors.oldPassword}
                        </p>
                    )}
                </div>

                {/* New Password */}
                <div>
                    <label
                        htmlFor="admin-new-password"
                        className="block text-xs font-semibold text-slate-300 mb-1.5"
                    >
                        New Password
                    </label>
                    <div className="relative">
                        <input
                            id="admin-new-password"
                            type={showNewPassword ? "text" : "password"}
                            value={newPassword}
                            onChange={(e) =>
                                handleInputChange("newPassword", e.target.value, setNewPassword)
                            }
                            placeholder="Create a strong password"
                            className={`w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-[#12182b] border text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 transition-all ${
                                fieldErrors.newPassword
                                    ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
                                    : "border-slate-700/80 focus:border-blue-500 focus:ring-blue-500/20"
                            }`}
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShowNewPassword((prev) => !prev)}
                            aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                        >
                            {showNewPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </button>
                    </div>

                    {/* Live Password Checklist */}
                    {newPassword.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {ruleStates.map((rule) => (
                                <span
                                    key={rule.label}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border transition-colors ${
                                        rule.passed
                                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                                            : "bg-slate-900 border-slate-800 text-slate-500"
                                    }`}
                                >
                                    <Check className="size-3" />
                                    {rule.label}
                                </span>
                            ))}
                        </div>
                    )}

                    {fieldErrors.newPassword && (
                        <p className="text-xs text-rose-400 mt-1.5 font-medium">
                            {fieldErrors.newPassword}
                        </p>
                    )}
                </div>

                {/* Confirm New Password */}
                <div>
                    <label
                        htmlFor="admin-confirm-password"
                        className="block text-xs font-semibold text-slate-300 mb-1.5"
                    >
                        Confirm New Password
                    </label>
                    <div className="relative">
                        <input
                            id="admin-confirm-password"
                            type={showConfirmPassword ? "text" : "password"}
                            value={confirmPassword}
                            onChange={(e) =>
                                handleInputChange(
                                    "confirmPassword",
                                    e.target.value,
                                    setConfirmPassword
                                )
                            }
                            placeholder="Re-enter new password"
                            className={`w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-[#12182b] border text-sm text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 transition-all ${
                                fieldErrors.confirmPassword
                                    ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
                                    : "border-slate-700/80 focus:border-blue-500 focus:ring-blue-500/20"
                            }`}
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                            aria-label={
                                showConfirmPassword
                                    ? "Hide confirm password"
                                    : "Show confirm password"
                            }
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
                        >
                            {showConfirmPassword ? (
                                <EyeOff className="size-4" />
                            ) : (
                                <Eye className="size-4" />
                            )}
                        </button>
                    </div>
                    {fieldErrors.confirmPassword ? (
                        <p className="text-xs text-rose-400 mt-1.5 font-medium">
                            {fieldErrors.confirmPassword}
                        </p>
                    ) : (
                        confirmPassword.length > 0 &&
                        confirmPassword !== newPassword && (
                            <p className="text-[11px] text-rose-400 mt-1.5">
                                Passwords do not match.
                            </p>
                        )
                    )}
                </div>

                <div className="pt-1">
                    <button
                        type="submit"
                        disabled={isUpdatingPassword}
                        className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition-all shadow-lg shadow-blue-600/20 inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                    >
                        {isUpdatingPassword ? (
                            <>
                                <Loader2 className="size-4 animate-spin" />
                                Updating...
                            </>
                        ) : (
                            "Update Password"
                        )}
                    </button>
                </div>
            </form>
        </section>
    );
};
