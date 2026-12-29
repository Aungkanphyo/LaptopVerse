import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Monitor, ShieldCheck, User as UserIcon } from "lucide-react";
import { useAppSelector } from "@/hooks/redux.hooks";
import { useGetMeQuery, useGetSessionsQuery } from "@/features/auth/authApiSlice";
import {
    AdminProfileHeader,
    type AdminProfileTab,
} from "./components/profile/AdminProfileHeader";
import { ProfileInfoSection } from "./components/profile/ProfileInfoSection";
import { PasswordSection } from "./components/profile/PasswordSection";
import { TwoFactorAuthSection } from "./components/profile/TwoFactorAuthSection";
import { ActiveSessionsSection } from "./components/profile/ActiveSessionsSection";

const VALID_TABS: AdminProfileTab[] = ["general", "security", "sessions"];

export const AdminProfile = () => {
    const { isLoading: isFetchingUser } = useGetMeQuery();
    const { data: sessionData, isLoading: isLoadingSessions } = useGetSessionsQuery();
    const { user } = useAppSelector((state) => state.auth);
    const [searchParams, setSearchParams] = useSearchParams();

    const rawTab = searchParams.get("tab") as AdminProfileTab | null;
    const activeTab: AdminProfileTab =
        rawTab && VALID_TABS.includes(rawTab) ? rawTab : "general";

    const sessions = useMemo(() => sessionData?.sessions ?? [], [sessionData]);

    const handleTabChange = (tab: AdminProfileTab) => {
        setSearchParams(
            (prev) => {
                const next = new URLSearchParams(prev);
                if (tab === "general") {
                    next.delete("tab");
                } else {
                    next.set("tab", tab);
                }
                return next;
            },
            { replace: true }
        );
    };

    if (isFetchingUser && !user) {
        return (
            <div className="max-w-5xl mx-auto space-y-6 animate-pulse">
                <div className="rounded-3xl bg-[#0e1322] border border-slate-800/80 p-8 space-y-6">
                    <div className="flex items-center gap-4">
                        <div className="size-16 rounded-2xl bg-slate-800" />
                        <div className="space-y-2">
                            <div className="h-6 w-48 rounded bg-slate-800" />
                            <div className="h-4 w-64 rounded bg-slate-800/70" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2 border-t border-slate-800/80">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="h-20 rounded-2xl bg-slate-800/60" />
                        ))}
                    </div>
                </div>
                <div className="h-12 w-80 rounded-2xl bg-[#0e1322] border border-slate-800/80" />
                <div className="h-72 rounded-2xl bg-[#0e1322] border border-slate-800/80" />
            </div>
        );
    }

    if (!user) {
        return (
            <div className="max-w-5xl mx-auto rounded-2xl bg-[#0e1322] border border-slate-800 p-8 text-center text-slate-400 text-sm">
                User profile not found.
            </div>
        );
    }

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            {/* Ambient Header & 3-Card Account Status Strip */}
            <AdminProfileHeader
                user={user}
                sessionsCount={sessions.length}
                isLoadingSessions={isLoadingSessions}
                onSelectTab={handleTabChange}
            />

            {/* Clean 3-Tab Switcher */}
            <div
                role="tablist"
                aria-label="Admin profile sections"
                className="inline-flex flex-wrap p-1.5 rounded-2xl bg-[#0e1322] border border-slate-800/90 gap-1"
            >
                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "general"}
                    onClick={() => handleTabChange("general")}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                        activeTab === "general"
                            ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
                            : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                    }`}
                >
                    <UserIcon className="size-4" />
                    <span>General</span>
                </button>

                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "security"}
                    onClick={() => handleTabChange("security")}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                        activeTab === "security"
                            ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
                            : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                    }`}
                >
                    <ShieldCheck className="size-4" />
                    <span>Security</span>
                    {!user.twoFactorEnabled && (
                        <span
                            className={`size-2 rounded-full ${
                                activeTab === "security" ? "bg-amber-300" : "bg-amber-400"
                            }`}
                            title="2FA not enabled"
                        />
                    )}
                </button>

                <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === "sessions"}
                    onClick={() => handleTabChange("sessions")}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                        activeTab === "sessions"
                            ? "bg-blue-600 text-white shadow-md shadow-blue-600/25"
                            : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50"
                    }`}
                >
                    <Monitor className="size-4" />
                    <span>Sessions</span>
                    {!isLoadingSessions && (
                        <span
                            className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold ${
                                activeTab === "sessions"
                                    ? "bg-white/20 text-white"
                                    : "bg-slate-800 text-slate-300"
                            }`}
                        >
                            {sessions.length}
                        </span>
                    )}
                </button>
            </div>

            {/* Active Tab Panel */}
            <div role="tabpanel">
                {activeTab === "general" && (
                    <ProfileInfoSection key={user._id} user={user} />
                )}

                {activeTab === "security" && (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <PasswordSection />
                        <TwoFactorAuthSection user={user} />
                    </div>
                )}

                {activeTab === "sessions" && (
                    <ActiveSessionsSection
                        sessions={sessions}
                        isLoading={isLoadingSessions}
                    />
                )}
            </div>
        </div>
    );
};

export default AdminProfile;
