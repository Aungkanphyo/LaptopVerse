import { CheckCircle2, Clock, Eye } from 'lucide-react';
import type { InquiryStatus } from '@/types/inquiry.types';
import { INQUIRY_STATUS_META } from './inquiryMeta';

interface InquiryStatusBadgeProps {
    status: InquiryStatus;
}

const STATUS_ICON_MAP = {
    pending: Clock,
    read: Eye,
    replied: CheckCircle2,
} as const;

const InquiryStatusBadge = ({ status }: InquiryStatusBadgeProps) => {
    const meta = INQUIRY_STATUS_META[status];
    const Icon = STATUS_ICON_MAP[status];

    return (
        <span
            className={`inline-flex items-center gap-1 whitespace-nowrap px-2.5 py-1 text-xs font-medium rounded-full border ${meta.badgeClass}`}
        >
            <Icon className="size-3 shrink-0" />
            {meta.label}
        </span>
    );
};

export default InquiryStatusBadge;
