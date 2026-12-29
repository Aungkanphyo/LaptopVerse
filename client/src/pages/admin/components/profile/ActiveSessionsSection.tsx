import React, { useMemo, useState } from "react";
import {
    Clock,
    Globe,
    Loader2,
    LogOut,
    Monitor,
    Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { useRevokeSessionMutation } from "@/features/auth/authApiSlice";
import type { ISession } from "@/types/auth.types";
import { isFetchBaseQueryError } from "@/utils/errorHelpers";
import {
    formatSessionLastActive,
    parseUserAgent,
    sortSessionsByRecency,
} from "./sessionUtils";

interface ActiveSessionsSectionProps {
    sessions: ISession[];
    isLoading: boolean;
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

export const ActiveSessionsSection: React.FC<ActiveSessionsSectionProps> = ({
    sessions,
    isLoading,
}) => {
    const [revokingId, setRevokingId] = useState<string | null>(null);
    const [revokeSession] = useRevokeSessionMutation();

    const sortedSessions = useMemo(
        () => sortSessionsByRecency(sessions),
        [sessions]
    );

    const handleRevoke = async (session: ISession) => {
        if (session.isCurrent) return;

        setRevokingId(session._id);
        try {
            const res = await revokeSession(session._id).unwrap();
            toast.success(res.message || "Session revoked successfully");
        } catch (err: unknown) {
            toast.error(extractErrorMessage(err, "Failed to revoke session"));
        } finally {
            setRevokingId(null);
        }
    };

    return (
        <section className="rounded-2xl bg-[#0e1322] border border-slate-800/90 p-6 shadow-lg space-y-5">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-800/80">
                <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                        <Monitor className="size-4.5" />
                    </div>
                    <div>
                        <h2 className="text-base font-bold text-white">Active Device Sessions</h2>
                        <p className="text-xs text-slate-400">
                            Devices currently signed in to your admin account, ordered by most recent
                            activity.
                        </p>
                    </div>
                </div>
            </div>

            {isLoading ? (
                <div className="space-y-3">
                    {[1, 2].map((item) => (
                        <div
                            key={item}
                            className="rounded-xl bg-[#12182b]/70 border border-slate-800/80 p-4 flex items-center justify-between animate-pulse"
                        >
                            <div className="flex items-center gap-3.5">
                                <div className="size-10 rounded-xl bg-slate-800" />
                                <div className="space-y-2">
                                    <div className="h-4 w-40 rounded bg-slate-800" />
                                    <div className="h-3 w-56 rounded bg-slate-800/70" />
                                </div>
                            </div>
                            <div className="h-8 w-20 rounded-xl bg-slate-800" />
                        </div>
                    ))}
                </div>
            ) : sortedSessions.length > 0 ? (
                <div className="space-y-3">
                    {sortedSessions.map((session) => {
                        const device = parseUserAgent(session.userAgent);
                        const DeviceIcon = device.isMobile ? Smartphone : Monitor;
                        const isCurrent = Boolean(session.isCurrent);
                        const isRevoking = revokingId === session._id;
                        const formattedLastActive = formatSessionLastActive(session.lastActive);

                        return (
                            <div
                                key={session._id}
                                className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                                    isCurrent
                                        ? "bg-emerald-500/[0.04] border-emerald-500/30"
                                        : "bg-[#12182b]/75 border-slate-800/80 hover:border-slate-700/80"
                                }`}
                            >
                                <div className="flex items-start gap-3.5 min-w-0">
                                    <div
                                        className={`p-2.5 rounded-xl border shrink-0 mt-0.5 ${
                                            isCurrent
                                                ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-400"
                                                : "bg-slate-900 border-slate-800 text-blue-400"
                                        }`}
                                    >
                                        <DeviceIcon className="size-5" />
                                    </div>

                                    <div className="min-w-0 space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <p className="text-sm font-semibold text-white">
                                                {device.browser} on {device.os}
                                            </p>
                                            {isCurrent && (
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                                                    <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                                                    Current
                                                </span>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                                            <span className="inline-flex items-center gap-1 font-mono">
                                                <Globe className="size-3.5 text-slate-500" />
                                                {session.ip || "Unknown IP"}
                                            </span>
                                            <span className="inline-flex items-center gap-1">
                                                <Clock className="size-3.5 text-slate-500" />
                                                Last active {formattedLastActive}
                                            </span>
                                        </div>

                                        {session.userAgent && (
                                            <p
                                                title={session.userAgent}
                                                className="text-[11px] text-slate-500 truncate max-w-xl"
                                            >
                                                {session.userAgent}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {isCurrent ? (
                                    <span className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-emerald-400/90 bg-emerald-500/10 border border-emerald-500/20 shrink-0">
                                        Active now
                                    </span>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => handleRevoke(session)}
                                        disabled={isRevoking}
                                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                                    >
                                        {isRevoking ? (
                                            <Loader2 className="size-3.5 animate-spin" />
                                        ) : (
                                            <LogOut className="size-3.5" />
                                        )}
                                        <span>{isRevoking ? "Revoking..." : "Logout"}</span>
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="rounded-xl bg-[#12182b]/60 border border-slate-800/70 p-8 text-center">
                    <p className="text-sm font-medium text-slate-300">
                        No active device sessions found.
                    </p>
                </div>
            )}
        </section>
    );
};
