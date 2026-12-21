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
import { Loader2, Shield } from 'lucide-react';
import { toast } from 'sonner';
import { useUpdateUserRoleMutation } from '@/features/admin/adminApiSlice';
import type { IAdminUserRecord, UserRole } from '@/types/admin.types';
import { USER_ROLE_OPTIONS } from './userMeta';

interface UpdateUserRoleDialogProps {
    user: IAdminUserRecord | null;
    onClose: () => void;
}

const RoleDialogBody = ({
    user,
    onClose,
}: {
    user: IAdminUserRecord;
    onClose: () => void;
}) => {
    const [selectedRole, setSelectedRole] = useState<UserRole>(user.role);
    const [updateUserRole, { isLoading }] = useUpdateUserRoleMutation();

    const isUnchanged = selectedRole === user.role;

    const handleSave = async () => {
        if (isUnchanged) return;
        try {
            const res = await updateUserRole({ id: user._id, role: selectedRole }).unwrap();
            toast.success(res.message || `Updated ${user.fullName}'s role to ${selectedRole}`);
            onClose();
        } catch (error: unknown) {
            const err = error as { data?: { message?: string } };
            toast.error(err?.data?.message || 'Failed to update user role');
        }
    };

    return (
        <>
            <DialogHeader>
                <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
                    <Shield className="size-5 text-blue-400" />
                    Update User Role
                </DialogTitle>
                <DialogDescription className="text-slate-400 text-sm">
                    Change permissions for{' '}
                    <span className="font-semibold text-white">{user.fullName}</span> (
                    {user.email}).
                </DialogDescription>
            </DialogHeader>

            <div className="space-y-2.5 py-2">
                {USER_ROLE_OPTIONS.map((option) => {
                    const active = selectedRole === option.value;
                    return (
                        <button
                            key={option.value}
                            type="button"
                            onClick={() => setSelectedRole(option.value)}
                            className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                                active
                                    ? 'border-blue-500 bg-blue-500/10'
                                    : 'border-slate-800 bg-[#070913]/60 hover:border-slate-700'
                            }`}
                        >
                            <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-bold text-white">{option.label}</span>
                                {option.value === user.role && (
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
                    className="w-full sm:w-1/2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl cursor-pointer disabled:opacity-50"
                >
                    {isLoading ? (
                        <>
                            <Loader2 className="mr-2 size-4 animate-spin" />
                            Updating...
                        </>
                    ) : (
                        'Save Role'
                    )}
                </Button>
            </DialogFooter>
        </>
    );
};

const UpdateUserRoleDialog = ({ user, onClose }: UpdateUserRoleDialogProps) => {
    return (
        <Dialog open={Boolean(user)} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="bg-[#0e1322] border-slate-800 text-slate-100 sm:max-w-md rounded-2xl shadow-2xl">
                {user && <RoleDialogBody key={user._id} user={user} onClose={onClose} />}
            </DialogContent>
        </Dialog>
    );
};

export default UpdateUserRoleDialog;
