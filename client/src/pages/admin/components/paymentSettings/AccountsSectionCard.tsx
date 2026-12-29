import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus, Wallet } from "lucide-react";
import { PaymentAccountItem } from "./PaymentAccountItem";
import {
    MAX_ACCOUNTS,
    type PaymentAccountDraft,
} from "./paymentSettings.utils";

interface AccountsSectionCardProps {
    accounts: PaymentAccountDraft[];
    onAddClick: () => void;
    onToggleActive: (clientId: string, next: boolean) => void;
    onMoveAccount: (index: number, direction: -1 | 1) => void;
    onEditAccount: (account: PaymentAccountDraft) => void;
    onDeleteAccount: (account: PaymentAccountDraft) => void;
}

export const AccountsSectionCard = ({
    accounts,
    onAddClick,
    onToggleActive,
    onMoveAccount,
    onEditAccount,
    onDeleteAccount,
}: AccountsSectionCardProps) => {
    const canAddMore = accounts.length < MAX_ACCOUNTS;

    return (
        <Card className="border border-slate-800/80 bg-[#0e1322] rounded-2xl py-0 shadow-lg">
            <CardContent className="p-6 space-y-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                        <div className="size-10 shrink-0 rounded-xl border border-slate-700/80 bg-slate-800/60 text-slate-300 flex items-center justify-center">
                            <Wallet className="size-5" />
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-white tracking-tight">
                                Payment Accounts
                            </h2>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Add, toggle, or reorder accounts shown to customers at checkout.
                            </p>
                        </div>
                    </div>

                    <Button
                        type="button"
                        disabled={!canAddMore}
                        onClick={onAddClick}
                        className="h-10 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold px-4 shadow-[0_0_15px_rgba(37,99,235,0.25)] self-start sm:self-auto cursor-pointer"
                    >
                        <Plus className="size-4 mr-1.5" />
                        Add Account
                    </Button>
                </div>

                {accounts.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-800 bg-[#070913] px-6 py-10 text-center space-y-3">
                        <div className="mx-auto size-12 rounded-2xl border border-slate-800 bg-[#0e1322] text-slate-400 flex items-center justify-center">
                            <Wallet className="size-5" />
                        </div>
                        <div className="space-y-1">
                            <p className="text-sm font-bold text-white">
                                No payment accounts yet
                            </p>
                            <p className="text-xs text-slate-400 max-w-sm mx-auto">
                                Add your first receiving account (e.g. KPay) so customers can transfer funds during checkout.
                            </p>
                        </div>
                        <Button
                            type="button"
                            onClick={onAddClick}
                            className="mt-1 h-9 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-4 cursor-pointer"
                        >
                            <Plus className="size-3.5 mr-1.5" />
                            Add First Account
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {accounts.map((account, index) => (
                            <PaymentAccountItem
                                key={account._clientId}
                                account={account}
                                index={index}
                                totalCount={accounts.length}
                                onToggleActive={(next) =>
                                    onToggleActive(account._clientId, next)
                                }
                                onMoveUp={() => onMoveAccount(index, -1)}
                                onMoveDown={() => onMoveAccount(index, 1)}
                                onEdit={() => onEditAccount(account)}
                                onDelete={() => onDeleteAccount(account)}
                            />
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
};
