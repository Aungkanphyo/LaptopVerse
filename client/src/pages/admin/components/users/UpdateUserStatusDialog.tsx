import { useState } from 'react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useUpdateUserStatusMutation } from '@/features/admin/adminApiSlice';
import type { IAdminUserRecord, UserStatus } from '@/types/admin.types';
import { USER_STATUS_OPTIONS } from './userMeta';

interface UpdateUserStatusDialogProps {
    user: IAdminUserRecord | null;
    onClose: () => void;
}

const StatusDialogBody = ({
    user,
    onClose,
}: {
    user: IAdminUserRecord;
    onClose: () => void;
}) => {
    const [selectedStatus, setSelectedStatus] = useState<UserStatus>(user.status);
    const [updateUserStatus, { isLoading }] = useUpdateUserStatusMutation();

    const isUnchanged = selectedStatus === user.status;
    const isDestructive = selectedStatus === 'banned';

    const handleSave = async () => {
        if (isUnchanged) return;
        try {
            const res = await updateUserStatus({ id: user._id, status: selectedStatus }).unwrap();
            toast.success(
                res.message || `Updated ${user.fullName}'s status to ${selectedStatus}`
            );
            onClose();
        } catch (error: unknown) {
            const err = error as { data?: { message?: string } };
            toast.error(err?.data?.message || 'Failed to update user status');
        }
    };

    return (
        <>
            <DialogHeader>
                <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
                    <AlertTriangle
                        className={`size-5 ${isDestructive ? 'text-rose-400' : 'text-amber-400'}`}
                    />
                    Update Account Status
                </DialogTitle>
                <DialogDescription className="text-slate-400 text-sm">
                    Manage access status for{' '}
                    <span className="font-semibold text-white">{user.fullName}</span> (
                    {user.email}).
                </DialogDescription>
            </DialogHeader>

            <div className="space-y-2.5 py-2">
                {USER_STATUS_OPTIONS.map((option) => {
                    const active = selectedStatus === option.value;
                    const activeBorder =
                        option.value === 'banned'
                            ? 'border-rose-500 bg-rose-500/10'
                            : option.value === 'deactivated'
                              ? 'border-amber-500 bg-amber-500/10'
                              : 'border-emerald-500 bg-emerald-500/10';
                    return (
                        <button
                            key={option.value}
                            type="button"
                            onClick={() => setSelectedStatus(option.value)}
                            className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                                active
                                    ? activeBorder
                                    : 'border-slate-800 bg-[#070913]/60 hover:border-slate-700'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                    <span className={`size-2 rounded-full ${option.dotClass}`} />
                                    <span className="text-sm font-bold text-white">
                                        {option.label}
                                    </span>
                                </div>
                                {option.value === user.status && (
                                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                        Current
                                    </span>
                                )}
                            </div>
                            <p className="text-xs text-slate-400 mt-1">{option.description}</p>
                        </button>
                    );
                })}
            </div>

            <DialogFooter className="mt-2 flex flex-col-reverse sm:flex-row gap-2 bg-transparent border-t-0 p-0">
                <Button
                    type="button"
                    variant="outline"
                    onClick={onClose}
                    disabled={isLoading}
                    className="w-full sm:w-1/2 border-slate-700 bg-slate-800/50 text-slate-300 hover:bg-slate-800 hover:text-white rounded-xl cursor-pointer"
                >
                    Cancel
                </Button>
                <Button
                    type="button"
                    onClick={handleSave}
                    disabled={isLoading || isUnchanged}
                    className={`w-full sm:w-1/2 text-white font-semibold rounded-xl cursor-pointer disabled:opacity-50 ${
                        isDestructive
                            ? 'bg-rose-600 hover:bg-rose-500'
                            : 'bg-blue-600 hover:bg-blue-500'
                    }`}
                >
                    {isLoading ? (
                        <>
                            <Loader2 className="mr-2 size-4 animate-spin" />
                            Saving...
                        </>
                    ) : isDestructive ? (
                        'Ban User'
                    ) : (
                        'Save Status'
                    )}
                </Button>
            </DialogFooter>
        </>
    );
};

const UpdateUserStatusDialog = ({ user, onClose }: UpdateUserStatusDialogProps) => {
    return (
        <Dialog open={Boolean(user)} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="bg-[#0e1322] border-slate-800 text-slate-100 sm:max-w-md rounded-2xl shadow-2xl">
                {user && <StatusDialogBody key={user._id} user={user} onClose={onClose} />}
            </DialogContent>
        </Dialog>
    );
};

export default UpdateUserStatusDialog;
