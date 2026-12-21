import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Copy, FileClock } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import type { IActivityLogItem } from '@/types/admin.types';
import { getActionBadgeClass, getLogAdminInfo } from './activityLogMeta';

interface ActivityLogDetailModalProps {
    log: IActivityLogItem | null;
    onClose: () => void;
}

const ActivityLogDetailModal = ({ log, onClose }: ActivityLogDetailModalProps) => {
    const handleCopy = async (text: string, label: string) => {
        try {
            await navigator.clipboard.writeText(text);
            toast.success(`${label} copied`);
        } catch {
            toast.error(`Failed to copy ${label.toLowerCase()}`);
        }
    };

    const adminInfo = log ? getLogAdminInfo(log.admin) : null;
    const formattedDetails = log?.details ? JSON.stringify(log.details, null, 2) : null;

    return (
        <Dialog open={Boolean(log)} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="bg-[#0e1322] border-slate-800 text-slate-100 sm:max-w-xl rounded-2xl shadow-2xl max-h-[85vh] overflow-y-auto">
                {log && adminInfo && (
                    <>
                        <DialogHeader>
                            <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
                                <FileClock className="size-5 text-blue-400" />
                                Activity Log Details
                            </DialogTitle>
                            <DialogDescription className="text-slate-400 text-xs">
                                Recorded on {format(new Date(log.createdAt), 'PPpp')}
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-4 py-2 text-sm">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="rounded-xl border border-slate-800 bg-[#070913]/70 p-3.5">
                                    <p className="text-[11px] uppercase tracking-wider font-bold text-slate-500">
                                        Action
                                    </p>
                                    <Badge
                                        className={`${getActionBadgeClass(log.action)} border font-mono text-xs mt-1.5`}
                                    >
                                        {log.action}
                                    </Badge>
                                </div>

                                <div className="rounded-xl border border-slate-800 bg-[#070913]/70 p-3.5">
                                    <p className="text-[11px] uppercase tracking-wider font-bold text-slate-500">
                                        Resource
                                    </p>
                                    <p className="font-semibold text-white mt-1.5 capitalize">
                                        {log.resource}
                                    </p>
                                    {log.resourceId && (
                                        <p className="font-mono text-xs text-slate-400 mt-0.5 break-all">
                                            {log.resourceId}
                                        </p>
                                    )}
                                </div>

                                <div className="rounded-xl border border-slate-800 bg-[#070913]/70 p-3.5">
                                    <p className="text-[11px] uppercase tracking-wider font-bold text-slate-500">
                                        Performed By
                                    </p>
                                    <p className="font-semibold text-white mt-1.5">
                                        {adminInfo.name}
                                    </p>
                                    {adminInfo.email && (
                                        <p className="text-xs text-slate-400 mt-0.5 break-all">
                                            {adminInfo.email}
                                        </p>
                                    )}
                                    {adminInfo.id && (
                                        <p className="font-mono text-[11px] text-slate-500 mt-1 break-all">
                                            {adminInfo.id}
                                        </p>
                                    )}
                                </div>

                                <div className="rounded-xl border border-slate-800 bg-[#070913]/70 p-3.5">
                                    <p className="text-[11px] uppercase tracking-wider font-bold text-slate-500">
                                        Network Info
                                    </p>
                                    <p className="font-mono text-xs text-slate-200 mt-1.5">
                                        IP: {log.ipAddress || '—'}
                                    </p>
                                    {log.userAgent && (
                                        <p className="text-[11px] text-slate-400 mt-1 break-words line-clamp-3">
                                            {log.userAgent}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {formattedDetails && (
                                <div className="rounded-xl border border-slate-800 bg-[#070913] overflow-hidden">
                                    <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800/80">
                                        <p className="text-[11px] uppercase tracking-wider font-bold text-slate-400">
                                            Payload / Details
                                        </p>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => handleCopy(formattedDetails, 'Details')}
                                            className="h-7 px-2 text-xs text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg cursor-pointer"
                                        >
                                            <Copy className="size-3.5 mr-1" />
                                            Copy JSON
                                        </Button>
                                    </div>
                                    <pre className="p-4 text-xs font-mono text-cyan-300 overflow-x-auto max-h-64">
                                        {formattedDetails}
                                    </pre>
                                </div>
                            )}
                        </div>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
};

export default ActivityLogDetailModal;
