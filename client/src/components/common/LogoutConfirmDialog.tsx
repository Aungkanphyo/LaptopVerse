import { AlertTriangle, Loader2 } from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface LogoutConfirmDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onConfirm: () => void;
    isLoggingOut?: boolean;
    title?: string;
    description?: string;
}

export const LogoutConfirmDialog = ({
    open,
    onOpenChange,
    onConfirm,
    isLoggingOut = false,
    title = 'Confirm Logout',
    description = 'Are you sure you want to log out of your account? You will need to log in again to continue.',
}: LogoutConfirmDialogProps) => {
    return (
        <Dialog
            open={open}
            onOpenChange={(nextOpen) => {
                if (!isLoggingOut) {
                    onOpenChange(nextOpen);
                }
            }}
        >
            <DialogContent className="bg-[#0e1322] border-slate-800 text-slate-100 sm:max-w-md rounded-2xl shadow-2xl">
                <DialogHeader className="space-y-3 pt-2">
                    <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-rose-500/10 text-rose-500 border border-rose-500/20">
                        <AlertTriangle className="size-6" />
                    </div>

                    <DialogTitle className="text-center text-lg font-bold text-white">
                        {title}
                    </DialogTitle>

                    <DialogDescription className="text-center text-slate-400 text-sm">
                        {description}
                    </DialogDescription>
                </DialogHeader>

                <DialogFooter className="mt-4 flex flex-col-reverse sm:flex-row gap-2 bg-transparent border-t-0 p-0">
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={isLoggingOut}
                        className="w-full sm:w-1/2 border-slate-700 bg-slate-800/50 text-slate-300 hover:bg-slate-800 hover:text-white rounded-xl"
                    >
                        Cancel
                    </Button>

                    <Button
                        type="button"
                        onClick={onConfirm}
                        disabled={isLoggingOut}
                        className="w-full sm:w-1/2 bg-rose-600 text-white hover:bg-rose-700 font-semibold rounded-xl shadow-[0_0_15px_rgba(225,29,72,0.3)] transition-all"
                    >
                        {isLoggingOut ? (
                            <>
                                <Loader2 className="mr-2 size-4 animate-spin" />
                                Logging out...
                            </>
                        ) : (
                            'Yes, Logout'
                        )}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};
