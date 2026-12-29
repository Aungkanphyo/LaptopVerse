import React, { useRef, useState } from "react";
import {
    BadgeCheck,
    Camera,
    Loader2,
    Mail,
    Trash2,
    Upload,
    User as UserIcon,
} from "lucide-react";
import { toast } from "sonner";
import {
    useDeleteAvatarMutation,
    useUpdateProfileMutation,
    useUploadAvatarMutation,
} from "@/features/auth/authApiSlice";
import type { IUser } from "@/types/auth.types";
import { isFetchBaseQueryError } from "@/utils/errorHelpers";

interface ProfileInfoSectionProps {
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

const getInitials = (fullName?: string): string => {
    if (!fullName) return "A";
    const parts = fullName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "A";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const ProfileInfoSection: React.FC<ProfileInfoSectionProps> = ({ user }) => {
    const [fullName, setFullName] = useState(user.fullName || "");
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [updateProfile, { isLoading: isUpdatingProfile }] = useUpdateProfileMutation();
    const [uploadAvatar, { isLoading: isUploadingAvatar }] = useUploadAvatarMutation();
    const [deleteAvatar, { isLoading: isDeletingAvatar }] = useDeleteAvatarMutation();

    const trimmedName = fullName.trim();
    const hasNameChanged = trimmedName !== user.fullName;

    const handleProfileUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (trimmedName.length < 2) {
            toast.error("Full name must be at least 2 characters.");
            return;
        }
        try {
            const res = await updateProfile({ fullName: trimmedName }).unwrap();
            toast.success(res.message || "Profile updated successfully!");
        } catch (err: unknown) {
            toast.error(extractErrorMessage(err, "Failed to update profile"));
        }
    };

    const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const formData = new FormData();
        formData.append("avatar", file);

        try {
            const res = await uploadAvatar(formData).unwrap();
            toast.success(res.message || "Profile picture updated!");
        } catch (err: unknown) {
            toast.error(extractErrorMessage(err, "Failed to upload avatar"));
        } finally {
            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        }
    };

    const handleAvatarDelete = async () => {
        try {
            const res = await deleteAvatar().unwrap();
            toast.success(res.message || "Profile picture removed!");
        } catch (err: unknown) {
            toast.error(extractErrorMessage(err, "Failed to delete avatar"));
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Left Card: Profile Picture (Admin / Manager Only) */}
            <section className="lg:col-span-2 rounded-2xl bg-[#0e1322] border border-slate-800/90 p-6 shadow-lg space-y-5 h-fit">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-800/80">
                    <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                        <Camera className="size-4.5" />
                    </div>
                    <div>
                        <h2 className="text-base font-bold text-white">Profile Picture</h2>
                        <p className="text-xs text-slate-400">
                            Displayed across the admin dashboard and support chat.
                        </p>
                    </div>
                </div>

                <div className="flex flex-col items-center text-center space-y-4 pt-1">
                    <div className="size-24 rounded-2xl bg-linear-to-br from-blue-600/25 via-indigo-600/25 to-slate-900 border-2 border-blue-500/35 overflow-hidden flex items-center justify-center text-2xl font-bold text-blue-300 shadow-inner">
                        {user.avatar?.url ? (
                            <img
                                src={user.avatar.url}
                                alt={user.fullName}
                                className="size-full object-cover"
                            />
                        ) : (
                            getInitials(user.fullName)
                        )}
                    </div>

                    <p className="text-[11px] text-slate-500">
                        JPEG, PNG, or WebP · Automatically cropped to 500×500
                    </p>

                    <div className="flex flex-wrap items-center justify-center gap-2.5 w-full">
                        <label className="cursor-pointer px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-600/20">
                            {isUploadingAvatar ? (
                                <Loader2 className="size-4 animate-spin" />
                            ) : (
                                <Upload className="size-4" />
                            )}
                            <span>{isUploadingAvatar ? "Uploading..." : "Upload New"}</span>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handleAvatarChange}
                                className="hidden"
                                disabled={isUploadingAvatar || isDeletingAvatar}
                            />
                        </label>

                        {user.avatar?.url && (
                            <button
                                type="button"
                                onClick={handleAvatarDelete}
                                disabled={isDeletingAvatar || isUploadingAvatar}
                                className="px-4 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                            >
                                {isDeletingAvatar ? (
                                    <Loader2 className="size-4 animate-spin" />
                                ) : (
                                    <Trash2 className="size-4" />
                                )}
                                <span>Remove</span>
                            </button>
                        )}
                    </div>
                </div>
            </section>

            {/* Right Card: Account Details */}
            <section className="lg:col-span-3 rounded-2xl bg-[#0e1322] border border-slate-800/90 p-6 shadow-lg space-y-5 h-fit">
                <div className="flex items-center gap-2.5 pb-4 border-b border-slate-800/80">
                    <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        <UserIcon className="size-4.5" />
                    </div>
                    <div>
                        <h2 className="text-base font-bold text-white">Account Details</h2>
                        <p className="text-xs text-slate-400">
                            Manage your display name and verified account email.
                        </p>
                    </div>
                </div>

                <form onSubmit={handleProfileUpdate} className="space-y-4">
                    <div>
                        <label
                            htmlFor="admin-full-name"
                            className="block text-xs font-semibold text-slate-300 mb-1.5"
                        >
                            Full Name
                        </label>
                        <input
                            id="admin-full-name"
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
                            htmlFor="admin-email"
                            className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-1.5"
                        >
                            <span>Email Address</span>
                            {user.isVerified && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                                    <BadgeCheck className="size-3.5" />
                                    Verified
                                </span>
                            )}
                        </label>
                        <div className="relative">
                            <Mail className="size-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                                id="admin-email"
                                type="email"
                                value={user.email || ""}
                                readOnly
                                disabled
                                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-slate-800 text-sm text-slate-400 cursor-not-allowed"
                            />
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1.5">
                            Email changes require verification and cannot be edited directly.
                        </p>
                    </div>

                    <div className="pt-1">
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
                                "Save Changes"
                            )}
                        </button>
                    </div>
                </form>
            </section>
        </div>
    );
};
