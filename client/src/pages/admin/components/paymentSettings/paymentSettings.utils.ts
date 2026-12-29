import type {
    IManualPaymentAccount,
    IManualPaymentSettings,
    ManualPaymentProvider,
} from "@/types/payment.types";

export const PROVIDER_OPTIONS: readonly ManualPaymentProvider[] = [
    "KPay",
    "AYA Pay",
    "Wave Money",
    "UAB Pay",
    "CB Pay",
    "Other",
] as const;

export const MAX_INSTRUCTIONS_LENGTH = 2000;
export const MAX_ACCOUNTS = 50;

export interface ProviderNeutralMeta {
    label: string;
    monogram: string;
    category: string;
}

/**
 * Brand-neutral provider metadata.
 * Intentionally avoids hardcoded brand colors so any combination of providers
 * stays visually cohesive and never clashes with real-world brand identities.
 */
export const PROVIDER_NEUTRAL_META: Record<ManualPaymentProvider, ProviderNeutralMeta> = {
    KPay: { label: "KPay", monogram: "KP", category: "Mobile Wallet" },
    "AYA Pay": { label: "AYA Pay", monogram: "AY", category: "Mobile Wallet" },
    "Wave Money": { label: "Wave Money", monogram: "WM", category: "Mobile Wallet" },
    "UAB Pay": { label: "UAB Pay", monogram: "UB", category: "Mobile Banking" },
    "CB Pay": { label: "CB Pay", monogram: "CB", category: "Mobile Banking" },
    Other: { label: "Other", monogram: "OT", category: "Manual Transfer" },
};

export interface PaymentAccountDraft {
    _clientId: string;
    provider: ManualPaymentProvider;
    accountName: string;
    accountNumber: string;
    phoneNumber: string;
    note: string;
    isActive: boolean;
    sortOrder: number;
}

export interface PaymentSettingsDraft {
    enabled: boolean;
    instructions: string;
    accounts: PaymentAccountDraft[];
}

export interface AccountFormErrors {
    accountName?: string;
    accountNumber?: string;
    phoneNumber?: string;
    note?: string;
}

let clientIdCounter = 0;

function nextClientId(): string {
    clientIdCounter += 1;
    return `acc-${Date.now()}-${clientIdCounter}`;
}

export function isValidProvider(value: string): value is ManualPaymentProvider {
    return (PROVIDER_OPTIONS as readonly string[]).includes(value);
}

export function getProviderMeta(provider: string): ProviderNeutralMeta {
    if (isValidProvider(provider)) {
        return PROVIDER_NEUTRAL_META[provider];
    }
    return PROVIDER_NEUTRAL_META.Other;
}

export function createEmptyAccountDraft(sortOrder: number): PaymentAccountDraft {
    return {
        _clientId: nextClientId(),
        provider: "KPay",
        accountName: "",
        accountNumber: "",
        phoneNumber: "",
        note: "",
        isActive: true,
        sortOrder,
    };
}

export function toDraft(settings: IManualPaymentSettings): PaymentSettingsDraft {
    const accounts: PaymentAccountDraft[] = (settings.accounts ?? [])
        .slice()
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((account, idx) => ({
            _clientId: nextClientId(),
            provider: isValidProvider(account.provider) ? account.provider : "Other",
            accountName: account.accountName ?? "",
            accountNumber: account.accountNumber ?? "",
            phoneNumber: account.phoneNumber ?? "",
            note: account.note ?? "",
            isActive: account.isActive ?? true,
            sortOrder: idx,
        }));

    return {
        enabled: Boolean(settings.enabled),
        instructions: settings.instructions ?? "",
        accounts,
    };
}

export function normalizeAccounts(accounts: PaymentAccountDraft[]): IManualPaymentAccount[] {
    return accounts.map((account, idx) => ({
        provider: account.provider,
        accountName: account.accountName.trim(),
        accountNumber: account.accountNumber.trim(),
        phoneNumber: account.phoneNumber.trim() || undefined,
        note: account.note.trim() || undefined,
        isActive: Boolean(account.isActive),
        sortOrder: idx,
    }));
}

export function areDraftsEqual(a: PaymentSettingsDraft, b: PaymentSettingsDraft): boolean {
    if (a.enabled !== b.enabled) return false;
    if (a.instructions.trim() !== b.instructions.trim()) return false;
    if (a.accounts.length !== b.accounts.length) return false;

    for (let i = 0; i < a.accounts.length; i += 1) {
        const left = a.accounts[i];
        const right = b.accounts[i];
        if (
            left.provider !== right.provider ||
            left.accountName.trim() !== right.accountName.trim() ||
            left.accountNumber.trim() !== right.accountNumber.trim() ||
            left.phoneNumber.trim() !== right.phoneNumber.trim() ||
            left.note.trim() !== right.note.trim() ||
            left.isActive !== right.isActive
        ) {
            return false;
        }
    }

    return true;
}

export function validateAccountDraft(account: PaymentAccountDraft): AccountFormErrors {
    const errors: AccountFormErrors = {};

    const name = account.accountName.trim();
    if (!name) {
        errors.accountName = "Account holder name is required.";
    } else if (name.length > 120) {
        errors.accountName = "Must be 120 characters or fewer.";
    }

    const number = account.accountNumber.trim();
    if (!number) {
        errors.accountNumber = "Account number is required.";
    } else if (number.length > 64) {
        errors.accountNumber = "Must be 64 characters or fewer.";
    }

    if (account.phoneNumber.trim().length > 32) {
        errors.phoneNumber = "Must be 32 characters or fewer.";
    }

    if (account.note.trim().length > 200) {
        errors.note = "Must be 200 characters or fewer.";
    }

    return errors;
}

export function validateSettingsDraft(draft: PaymentSettingsDraft): string | null {
    const instructions = draft.instructions.trim();
    if (!instructions) {
        return "Customer instructions are required before saving.";
    }
    if (instructions.length > MAX_INSTRUCTIONS_LENGTH) {
        return `Instructions must be ${MAX_INSTRUCTIONS_LENGTH} characters or fewer.`;
    }
    if (draft.accounts.length > MAX_ACCOUNTS) {
        return `You can configure at most ${MAX_ACCOUNTS} accounts.`;
    }

    for (let i = 0; i < draft.accounts.length; i += 1) {
        const errors = validateAccountDraft(draft.accounts[i]);
        const firstError = Object.values(errors)[0];
        if (firstError) {
            return `Account #${i + 1} (${draft.accounts[i].provider}): ${firstError}`;
        }
    }

    return null;
}

export function formatUpdatedAt(isoDate?: string): string {
    if (!isoDate) return "Not saved yet";
    const parsed = new Date(isoDate);
    if (Number.isNaN(parsed.getTime())) return "Recently updated";

    return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
    }).format(parsed);
}

export function extractApiErrorMessage(err: unknown, fallback: string): string {
    if (typeof err === "object" && err !== null && "data" in err) {
        const data = (err as { data?: { message?: string } }).data;
        if (typeof data?.message === "string" && data.message.trim()) {
            return data.message;
        }
    }
    return fallback;
}
