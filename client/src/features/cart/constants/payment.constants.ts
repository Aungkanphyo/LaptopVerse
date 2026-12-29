import type { ManualPaymentProvider } from "@/types/payment.types";

export interface ProviderBrandConfig {
    badge: string;
    accent: string;
    initials: string;
}

const NEUTRAL_BADGE = "bg-slate-800/80 text-slate-200 border-slate-700/80";
const NEUTRAL_ACCENT = "from-slate-700 to-slate-800 border border-slate-600/60";

/**
 * Brand-neutral styling across all providers so checkout stays visually
 * cohesive regardless of which providers are configured.
 */
export const PROVIDER_BRAND: Record<ManualPaymentProvider, ProviderBrandConfig> = {
    KPay: {
        badge: NEUTRAL_BADGE,
        accent: NEUTRAL_ACCENT,
        initials: "KP",
    },
    "AYA Pay": {
        badge: NEUTRAL_BADGE,
        accent: NEUTRAL_ACCENT,
        initials: "AY",
    },
    "Wave Money": {
        badge: NEUTRAL_BADGE,
        accent: NEUTRAL_ACCENT,
        initials: "WM",
    },
    "UAB Pay": {
        badge: NEUTRAL_BADGE,
        accent: NEUTRAL_ACCENT,
        initials: "UB",
    },
    "CB Pay": {
        badge: NEUTRAL_BADGE,
        accent: NEUTRAL_ACCENT,
        initials: "CB",
    },
    Other: {
        badge: NEUTRAL_BADGE,
        accent: NEUTRAL_ACCENT,
        initials: "OT",
    },
};
