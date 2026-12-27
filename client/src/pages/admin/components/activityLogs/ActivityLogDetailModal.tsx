import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { FileClock } from 'lucide-react';
import { format } from 'date-fns';
import type { IActivityLogItem } from '@/types/admin.types';
import {
    describeLog,
    getActionBadgeClass,
    getActionLabel,
    getLogAdminInfo,
    getResourceLabel,
} from './activityLogMeta';

interface ActivityLogDetailModalProps {
    log: IActivityLogItem | null;
    onClose: () => void;
}

interface FieldProps {
    label: string;
    children: React.ReactNode;
}

const Field = ({ label, children }: FieldProps) => (
    <div className="rounded-xl border border-slate-800 bg-[#070913]/70 p-3.5">
        <p className="text-[11px] uppercase tracking-wider font-bold text-slate-500">{label}</p>
        <div className="mt-1.5">{children}</div>
    </div>
);

const ActivityLogDetailModal = ({ log, onClose }: ActivityLogDetailModalProps) => {
    const adminInfo = log ? getLogAdminInfo(log.admin) : null;
    const description = log ? describeLog(log) : null;

    return (
        <Dialog open={Boolean(log)} onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="bg-[#0e1322] border-slate-800 text-slate-100 sm:max-w-xl rounded-2xl shadow-2xl max-h-[85vh] overflow-y-auto">
                {log && adminInfo && description && (
                    <>
                        <DialogHeader>
                            <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
                                <FileClock className="size-5 text-blue-400" />
                                Activity Details
                            </DialogTitle>
                            <DialogDescription className="text-slate-400 text-xs">
                                {format(new Date(log.createdAt), 'PPpp')}
                            </DialogDescription>
                        </DialogHeader>

                        <div className="space-y-4 py-2 text-sm">
                            {/* Plain-language summary */}
                            <div className="rounded-xl border border-slate-800 bg-[#070913]/70 p-4 space-y-2">
                                <p className="text-base text-slate-200 leading-relaxed">
                                    <span className="font-bold text-white">{adminInfo.name}</span>{' '}
                                    {description.phrase}
                                    {description.target && (
                                        <span className="font-semibold text-white">
                                            {' '}“{description.target}”
                                        </span>
                                    )}
                                </p>
                                {description.change && (
                                    <p className="text-sm text-slate-400">{description.change}</p>
                                )}
                                <Badge
                                    className={`${getActionBadgeClass(log.action)} border text-xs`}
                                >
                                    {getActionLabel(log.action)}
                                </Badge>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <Field label="Done by">
                                    <p className="font-semibold text-white">{adminInfo.name}</p>
                                    {adminInfo.email && (
                                        <p className="text-xs text-slate-400 mt-0.5 break-all">
                                            {adminInfo.email}
                                        </p>
                                    )}
                                </Field>
                                <Field label="Area">
                                    <p className="font-semibold text-white">
                                        {getResourceLabel(log.resource)}
                                    </p>
                                </Field>
                            </div>
                        </div>
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
};

export default ActivityLogDetailModal;
