import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import {
    useGetAdminManualPaymentSettingsQuery,
    useUpdateAdminManualPaymentSettingsMutation,
} from "@/features/payment/paymentApiSlice";
import type { IManualPaymentSettings } from "@/types/payment.types";
import { toast } from "sonner";
import { AlertCircle, RefreshCw } from "lucide-react";
import {
    AccountFormDialog,
    AccountsSectionCard,
    CheckoutPreviewCard,
    DeleteAccountDialog,
    InstructionsCard,
    PaymentSettingsSkeleton,
    PaymentStatsStrip,
    ToggleSwitch,
    UnsavedChangesBar,
    areDraftsEqual,
    createEmptyAccountDraft,
    extractApiErrorMessage,
    normalizeAccounts,
    toDraft,
    validateSettingsDraft,
    type PaymentAccountDraft,
    type PaymentSettingsDraft,
} from "./components/paymentSettings";

interface ManualPaymentSettingsEditorProps {
    settings: IManualPaymentSettings;
    onSaved: () => void;
}

const ManualPaymentSettingsEditor = ({
    settings,
    onSaved,
}: ManualPaymentSettingsEditorProps) => {
    const [updateSettings, { isLoading: isSaving }] =
        useUpdateAdminManualPaymentSettingsMutation();

    const baseline = useMemo(() => toDraft(settings), [settings]);
    const [draft, setDraft] = useState<PaymentSettingsDraft>(baseline);

    const [editorState, setEditorState] = useState<{
        open: boolean;
        mode: "create" | "edit";
        account: PaymentAccountDraft | null;
    }>({ open: false, mode: "create", account: null });

    const [deletingAccount, setDeletingAccount] =
        useState<PaymentAccountDraft | null>(null);

    const isDirty = useMemo(
        () => !areDraftsEqual(draft, baseline),
        [draft, baseline]
    );

    const activeCount = useMemo(
        () => draft.accounts.filter((a) => a.isActive).length,
        [draft.accounts]
    );

    const handleOpenCreate = () => {
        setEditorState({
            open: true,
            mode: "create",
            account: createEmptyAccountDraft(draft.accounts.length),
        });
    };

    const handleOpenEdit = (account: PaymentAccountDraft) => {
        setEditorState({ open: true, mode: "edit", account });
    };

    const handleSubmitAccount = (submitted: PaymentAccountDraft) => {
        setDraft((prev) => {
            const accounts =
                editorState.mode === "create"
                    ? [...prev.accounts, { ...submitted, sortOrder: prev.accounts.length }]
                    : prev.accounts.map((acc) =>
                          acc._clientId === submitted._clientId ? submitted : acc
                      );
            return { ...prev, accounts };
        });
        setEditorState({ open: false, mode: "create", account: null });
    };

    const handleToggleAccount = (clientId: string, next: boolean) => {
        setDraft((prev) => ({
            ...prev,
            accounts: prev.accounts.map((acc) =>
                acc._clientId === clientId ? { ...acc, isActive: next } : acc
            ),
        }));
    };

    const handleMoveAccount = (index: number, direction: -1 | 1) => {
        setDraft((prev) => {
            const targetIndex = index + direction;
            if (targetIndex < 0 || targetIndex >= prev.accounts.length) return prev;
            const nextAccounts = prev.accounts.slice();
            const [moved] = nextAccounts.splice(index, 1);
            nextAccounts.splice(targetIndex, 0, moved);
            return {
                ...prev,
                accounts: nextAccounts.map((acc, idx) => ({ ...acc, sortOrder: idx })),
            };
        });
    };

    const handleConfirmDelete = () => {
        if (!deletingAccount) return;
        setDraft((prev) => ({
            ...prev,
            accounts: prev.accounts
                .filter((acc) => acc._clientId !== deletingAccount._clientId)
                .map((acc, idx) => ({ ...acc, sortOrder: idx })),
        }));
        setDeletingAccount(null);
    };

    const handleDiscard = () => {
        setDraft(baseline);
        toast.info("Unsaved changes discarded.");
    };

    const handleSave = async () => {
        const validationError = validateSettingsDraft(draft);
        if (validationError) {
            toast.error(validationError);
            return;
        }

        try {
            await updateSettings({
                enabled: draft.enabled,
                instructions: draft.instructions.trim(),
                accounts: normalizeAccounts(draft.accounts),
            }).unwrap();
            toast.success("Manual payment settings saved.");
            onSaved();
        } catch (err) {
            toast.error(
                extractApiErrorMessage(err, "Failed to save manual payment settings.")
            );
        }
    };

    return (
        <div className="space-y-6 pb-8">
            {/* Page Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-black tracking-tight text-white">
                        Payment Settings
                    </h1>
                    <p className="text-slate-400 mt-1 text-sm">
                        Manage manual transfer accounts, checkout instructions, and availability.
                    </p>
                </div>

                {/* Master Checkout Toggle */}
                <div className="inline-flex items-center justify-between md:justify-start gap-4 rounded-2xl border border-slate-800/90 bg-[#0e1322] px-4 py-2.5 self-start md:self-auto">
                    <div>
                        <p className="text-xs font-bold text-white leading-tight">
                            Manual Payment
                        </p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                            {draft.enabled ? "Enabled at checkout" : "Currently paused"}
                        </p>
                    </div>
                    <ToggleSwitch
                        checked={draft.enabled}
                        onChange={(next) =>
                            setDraft((prev) => ({ ...prev, enabled: next }))
                        }
                        label="Toggle manual payment system"
                    />
                </div>
            </div>

            {/* Summary KPI Strip */}
            <PaymentStatsStrip
                enabled={draft.enabled}
                activeCount={activeCount}
                totalCount={draft.accounts.length}
                updatedAt={settings.updatedAt}
            />

            {/* Main 2-Column Hybrid Split */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                <div className="xl:col-span-7 space-y-6">
                    <InstructionsCard
                        value={draft.instructions}
                        onChange={(instructions) =>
                            setDraft((prev) => ({ ...prev, instructions }))
                        }
                    />

                    <AccountsSectionCard
                        accounts={draft.accounts}
                        onAddClick={handleOpenCreate}
                        onToggleActive={handleToggleAccount}
                        onMoveAccount={handleMoveAccount}
                        onEditAccount={handleOpenEdit}
                        onDeleteAccount={setDeletingAccount}
                    />
                </div>

                <div className="xl:col-span-5">
                    <CheckoutPreviewCard
                        enabled={draft.enabled}
                        instructions={draft.instructions}
                        accounts={draft.accounts}
                    />
                </div>
            </div>

            {/* Sticky Unsaved Changes Bar */}
            <UnsavedChangesBar
                isDirty={isDirty}
                isSaving={isSaving}
                onDiscard={handleDiscard}
                onSave={handleSave}
            />

            {/* Modals */}
            <AccountFormDialog
                open={editorState.open}
                mode={editorState.mode}
                initialAccount={editorState.account}
                onOpenChange={(open) =>
                    setEditorState((prev) => ({ ...prev, open }))
                }
                onSubmit={handleSubmitAccount}
            />

            <DeleteAccountDialog
                account={deletingAccount}
                onClose={() => setDeletingAccount(null)}
                onConfirm={handleConfirmDelete}
            />
        </div>
    );
};

const ManualPaymentSettings = () => {
    const { data, isLoading, isError, refetch } =
        useGetAdminManualPaymentSettingsQuery();

    if (isLoading) {
        return <PaymentSettingsSkeleton />;
    }

    if (isError || !data?.settings) {
        return (
            <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-10 flex flex-col items-center justify-center text-center gap-3">
                <div className="size-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
                    <AlertCircle className="size-6 text-rose-400" />
                </div>
                <h2 className="text-lg font-bold text-white">
                    Failed to load payment settings
                </h2>
                <p className="text-sm text-slate-400 max-w-md">
                    We couldn&apos;t fetch your manual payment configuration. Please check your connection and try again.
                </p>
                <Button
                    type="button"
                    onClick={() => refetch()}
                    className="mt-2 rounded-full px-6 bg-blue-600 hover:bg-blue-500 text-white cursor-pointer"
                >
                    <RefreshCw className="size-4 mr-2" />
                    Retry
                </Button>
            </div>
        );
    }

    return (
        <ManualPaymentSettingsEditor
            key={data.settings.updatedAt}
            settings={data.settings}
            onSaved={() => refetch()}
        />
    );
};

export default ManualPaymentSettings;
