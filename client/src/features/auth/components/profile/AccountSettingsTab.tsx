import React, { useMemo, useState } from "react";
import {
    BadgeCheck,
    Check,
    Eye,
    EyeOff,
    KeyRound,
    Loader2,
    Mail,
    User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import type { IUser } from "@/types/auth.types";
import {
    useUpdatePasswordMutation,
    useUpdateProfileMutation,
} from "../../authApiSlice";

interface AccountSettingsTabProps {
    user: IUser | null;
}

const PASSWORD_RULES = [
    { label: "8+ characters", test: (v: string) => v.length >= 8 },
    { label: "Uppercase letter", test: (v: string) => /[A-Z]/.test(v) },
    { label: "Lowercase letter", test: (v: string) => /[a-z]/.test(v) },
    { label: "Number", test: (v: string) => /[0-9]/.test(v) },
    { label: "Symbol", test: (v: string) => /[^a-zA-Z0-9]/.test(v) },
];

export const AccountSettingsTab = ({ user }: AccountSettingsTabProps) => {
    const [fullName, setFullName] = useState(user?.fullName || "");
    const [oldPassword, setOldPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showOld, setShowOld] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const [updateProfile, { isLoading: isUpdatingProfile }] = useUpdateProfileMutation();
    const [updatePassword, { isLoading: isUpdatingPassword }] = useUpdatePasswordMutation();

    const trimmedName = fullName.trim();
    const hasNameChanged = Boolean(user && trimmedName !== user.fullName);

    const ruleStates = useMemo(
        () => PASSWORD_RULES.map((rule) => ({ ...rule, passed: rule.test(newPassword) })),
        [newPassword]
    );

    const handleProfileSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (trimmedName.length < 2) {
            toast.error("Full name must be at least 2 characters.");
            return;
        }
        try {
            const res = await updateProfile({ fullName: trimmedName }).unwrap();
            toast.success(res.message || "Account name updated!");
        } catch (err: unknown) {
            const error = err as { data?: { message?: string } };
            toast.error(error?.data?.message || "Failed to update account name");
        }
    };

    const handlePasswordSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newPassword !== confirmPassword) {
            toast.error("New passwords do not match.");
            return;
        }
        const unmet = ruleStates.find((r) => !r.passed);
        if (unmet) {
            toast.error(`Password requires: ${unmet.label}`);
            return;
        }
        try {
            const res = await updatePassword({ oldPassword, newPassword }).unwrap();
            toast.success(res.message || "Password updated successfully!");
            setOldPassword("");
            setNewPassword("");
            setConfirmPassword("");
        } catch (err: unknown) {
            const error = err as { data?: { message?: string } };
            toast.error(error?.data?.message || "Failed to update password");
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Card 1: Basic Account Details */}
            <section className="rounded-2xl bg-[#0e1322] border border-slate-800/90 p-6 shadow-lg space-y-5 h-fit">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-800/80">
                    <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        <UserIcon className="size-4.5" />
                    </div>
                    <div>
                        <h2 className="text-base font-bold text-white">Account Details</h2>
                        <p className="text-xs text-slate-400">
                            Update your display name used for orders and receipts.
                        </p>
                    </div>
                </div>

                <form onSubmit={handleProfileSave} className="space-y-4">
                    <div>
                        <label
                            htmlFor="customer-full-name"
                            className="block text-xs font-semibold text-slate-300 mb-1.5"
                        >
                            Full Name
                        </label>
                        <input
                            id="customer-full-name"
                            type="text"
                            required
                            minLength={2}
                            maxLength={100}
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            placeholder="Your full name"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-[#12182b] border border-slate-700/80 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="customer-email"
                            className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-1.5"
                        >
                            <span>Email Address</span>
                            {user?.isVerified && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                                    <BadgeCheck className="size-3.5" />
                                    Verified
                                </span>
                            )}
                        </label>
                        <div className="relative">
                            <Mail className="size-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                id="customer-email"
                                type="email"
                                value={user?.email || ""}
                                disabled
                                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-slate-800 text-sm text-slate-400 cursor-not-allowed"
                            />
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1.5">
                            Order confirmations and payment updates are sent to this email.
                        </p>
                    </div>

                    <button
                        type="submit"
                        disabled={isUpdatingProfile || !hasNameChanged || trimmedName.length < 2}
                        className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition-all shadow-lg shadow-blue-600/20 inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                        {isUpdatingProfile ? (
                            <>
                                <Loader2 className="size-4 animate-spin" />
                                Saving...
                            </>
                        ) : (
                            "Save Name"
                        )}
                    </button>
                </form>
            </section>

            {/* Card 2: Change Password */}
            <section className="rounded-2xl bg-[#0e1322] border border-slate-800/90 p-6 shadow-lg space-y-5 h-fit">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-800/80">
                    <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                        <KeyRound className="size-4.5" />
                    </div>
                    <div>
                        <h2 className="text-base font-bold text-white">Change Password</h2>
                        <p className="text-xs text-slate-400">
                            Keep your account secure with a strong password.
                        </p>
                    </div>
                </div>

                <form onSubmit={handlePasswordSubmit} className="space-y-4">
                    <div>
                        <label
                            htmlFor="current-password"
                            className="block text-xs font-semibold text-slate-300 mb-1.5"
                        >
                            Current Password
                        </label>
                        <div className="relative">
                            <input
                                id="current-password"
                                type={showOld ? "text" : "password"}
                                required
                                value={oldPassword}
                                onChange={(e) => setOldPassword(e.target.value)}
                                placeholder="Enter current password"
                                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-[#12182b] border border-slate-700/80 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                            />
                            <button
                                type="button"
                                onClick={() => setShowOld((prev) => !prev)}
                                aria-label={showOld ? "Hide current password" : "Show current password"}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                            >
                                {showOld ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                            </button>
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="new-password"
                            className="block text-xs font-semibold text-slate-300 mb-1.5"
                        >
                            New Password
                        </label>
                        <div className="relative">
                            <input
                                id="new-password"
                                type={showNew ? "text" : "password"}
                                required
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="Create a new password"
                                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-[#12182b] border border-slate-700/80 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                            />
                            <button
                                type="button"
                                onClick={() => setShowNew((prev) => !prev)}
                                aria-label={showNew ? "Hide new password" : "Show new password"}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                            >
                                {showNew ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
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
                    </div>

                    <div>
                        <label
                            htmlFor="confirm-password"
                            className="block text-xs font-semibold text-slate-300 mb-1.5"
                        >
                            Confirm New Password
                        </label>
                        <div className="relative">
                            <input
                                id="confirm-password"
                                type={showConfirm ? "text" : "password"}
                                required
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Re-enter new password"
                                className="w-full pl-3.5 pr-10 py-2.5 rounded-xl bg-[#12182b] border border-slate-700/80 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirm((prev) => !prev)}
                                aria-label={
                                    showConfirm ? "Hide confirm password" : "Show confirm password"
                                }
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 cursor-pointer"
                            >
                                {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                            </button>
                        </div>
                        {confirmPassword.length > 0 && confirmPassword !== newPassword && (
                            <p className="text-[11px] text-rose-400 mt-1.5">
                                Passwords do not match.
                            </p>
                        )}
                    </div>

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
                </form>
            </section>
        </div>
    );
};
