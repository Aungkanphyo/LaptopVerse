import type { InquiryStatus } from '@/types/inquiry.types';

export const INQUIRY_FILTER_TABS = ['all', 'pending', 'read', 'replied'] as const;
export type InquiryFilterTab = (typeof INQUIRY_FILTER_TABS)[number];

export const INQUIRY_LIFECYCLE_STEPS: readonly InquiryStatus[] = [
    'pending',
    'read',
    'replied',
] as const;

export interface InquiryStatusMeta {
    label: string;
    badgeClass: string;
    stepIndex: number;
    lifecycleNote: string;
}

export const INQUIRY_STATUS_META: Readonly<Record<InquiryStatus, InquiryStatusMeta>> = {
    pending: {
        label: 'Pending',
        badgeClass: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
        stepIndex: 0,
        lifecycleNote: 'Automatically transitions to Read when viewed.',
    },
    read: {
        label: 'Read',
        badgeClass: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
        stepIndex: 1,
        lifecycleNote: 'Automatically transitions to Replied once an email reply is sent.',
    },
    replied: {
        label: 'Replied',
        badgeClass: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
        stepIndex: 2,
        lifecycleNote: 'Email response has been delivered to the customer.',
    },
};
