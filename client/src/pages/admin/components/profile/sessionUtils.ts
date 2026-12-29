import { format } from "date-fns";
import type { ISession } from "@/types/auth.types";

export interface ParsedDevice {
    browser: string;
    os: string;
    isMobile: boolean;
}

export const parseUserAgent = (ua?: string): ParsedDevice => {
    const raw = ua || "";
    const lower = raw.toLowerCase();

    let browser = "Browser";
    if (lower.includes("edg/")) browser = "Microsoft Edge";
    else if (lower.includes("opr/") || lower.includes("opera")) browser = "Opera";
    else if (lower.includes("chrome/") && !lower.includes("edg/")) browser = "Chrome";
    else if (lower.includes("firefox/")) browser = "Firefox";
    else if (lower.includes("safari/") && !lower.includes("chrome/")) browser = "Safari";

    let os = "Unknown OS";
    let isMobile = false;
    if (lower.includes("iphone") || lower.includes("ipad")) {
        os = lower.includes("ipad") ? "iPadOS" : "iOS";
        isMobile = true;
    } else if (lower.includes("android")) {
        os = "Android";
        isMobile = true;
    } else if (lower.includes("mac os x") || lower.includes("macintosh")) {
        os = "macOS";
    } else if (lower.includes("windows")) {
        os = "Windows";
    } else if (lower.includes("linux")) {
        os = "Linux";
    }

    return { browser, os, isMobile };
};

const toSafeTimestamp = (value?: string): number => {
    if (!value) return 0;
    const ms = new Date(value).getTime();
    return Number.isNaN(ms) ? 0 : ms;
};

/**
 * Returns a new array sorted with the current session pinned at the top,
 * followed by remaining sessions ordered from most recent to oldest.
 */
export const sortSessionsByRecency = (sessions: readonly ISession[]): ISession[] =>
    [...sessions].sort((a, b) => {
        const aCurrent = Boolean(a.isCurrent);
        const bCurrent = Boolean(b.isCurrent);
        if (aCurrent !== bCurrent) {
            return aCurrent ? -1 : 1;
        }
        return toSafeTimestamp(b.lastActive) - toSafeTimestamp(a.lastActive);
    });

export const formatSessionLastActive = (lastActive?: string): string => {
    const ts = toSafeTimestamp(lastActive);
    if (ts === 0) return "Unknown";
    return format(new Date(ts), "MMM d, yyyy · h:mm a");
};
