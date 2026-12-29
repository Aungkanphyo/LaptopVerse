import { useState } from 'react';
import {
    Check,
    Loader2,
    Mail,
    MessageSquare,
    Send,
    ShieldCheck,
} from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import type { IInquiry } from '@/types/inquiry.types';
import InquiryStatusBadge from './InquiryStatusBadge';
import { INQUIRY_LIFECYCLE_STEPS, INQUIRY_STATUS_META } from './inquiryMeta';

interface InquiryDetailModalProps {
    inquiry: IInquiry | null;
    isSendingReply: boolean;
    isSavingNotes: boolean;
    onClose: () => void;
    onSendReply: (replyMessage: string) => Promise<void>;
    onSaveNotes: (adminNotes: string) => Promise<void>;
}

interface InquiryDetailBodyProps {
    inquiry: IInquiry;
    isSendingReply: boolean;
    isSavingNotes: boolean;
    onClose: () => void;
    onSendReply: (replyMessage: string) => Promise<void>;
    onSaveNotes: (adminNotes: string) => Promise<void>;
}

const InquiryDetailBody = ({
    inquiry,
    isSendingReply,
    isSavingNotes,
    onClose,
    onSendReply,
    onSaveNotes,
}: InquiryDetailBodyProps) => {
    const [replyText, setReplyText] = useState(inquiry.replyMessage ?? '');
    const [adminNotes, setAdminNotes] = useState(inquiry.adminNotes ?? '');

    const currentStatusMeta = INQUIRY_STATUS_META[inquiry.status];
    const trimmedReply = replyText.trim();
    const trimmedNotes = adminNotes.trim();
    const initialNotes = (inquiry.adminNotes ?? '').trim();
    const hasUnsavedNotes = trimmedNotes !== initialNotes;
    const isBusy = isSendingReply || isSavingNotes;

    const handleReplySubmit = async () => {
        if (!trimmedReply || isBusy) return;
        await onSendReply(trimmedReply);
    };

    const handleNotesSubmit = async () => {
        if (!hasUnsavedNotes || isBusy) return;
        await onSaveNotes(trimmedNotes);
    };

    return (
        <>
            <DialogHeader className="space-y-1.5 pr-8">
                <div className="flex flex-wrap items-center gap-2.5">
                    <DialogTitle className="text-xl font-bold text-white flex items-center gap-2">
                        <MessageSquare className="size-5 text-blue-500 shrink-0" />
                        Inquiry Details
                    </DialogTitle>
                    <InquiryStatusBadge status={inquiry.status} />
                </div>
                <DialogDescription className="text-xs text-slate-400">
                    Review customer message, send a direct email response, or update internal notes.
                </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 text-sm mt-1">
                {/* Sender Info */}
                <div className="p-3.5 rounded-xl bg-[#070913] border border-slate-800/80 space-y-1">
                    <p className="text-slate-400 text-xs font-medium">From</p>
                    <p className="font-bold text-white text-base">{inquiry.name}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1.5 text-slate-300">
                            <Mail className="size-3.5 text-slate-500" />
                            {inquiry.email}
                        </span>
                        <span className="text-slate-500">
                            {new Date(inquiry.createdAt).toLocaleString()}
                        </span>
                    </div>
                </div>

                {/* Automated Status Lifecycle (Read-Only) */}
                <div className="p-3.5 rounded-xl bg-[#070913] border border-slate-800/80 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                            <ShieldCheck className="size-3.5 text-blue-400" />
                            Status Lifecycle
                        </p>
                        <span className="text-[11px] text-slate-500">System-managed</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                        {INQUIRY_LIFECYCLE_STEPS.map((step, index) => {
                            const meta = INQUIRY_STATUS_META[step];
                            const isCompleted = index <= currentStatusMeta.stepIndex;
                            const isCurrent = step === inquiry.status;

                            return (
                                <div
                                    key={step}
                                    className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs transition-colors ${
                                        isCurrent
                                            ? 'border-blue-500/40 bg-blue-500/10 text-white font-semibold'
                                            : isCompleted
                                              ? 'border-emerald-500/20 bg-emerald-500/5 text-emerald-300'
                                              : 'border-slate-800 bg-slate-900/40 text-slate-500'
                                    }`}
                                >
                                    <span
                                        className={`size-4 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold ${
                                            isCompleted
                                                ? 'bg-emerald-500/20 text-emerald-400'
                                                : 'bg-slate-800 text-slate-500'
                                        }`}
                                    >
                                        {isCompleted ? <Check className="size-2.5" /> : index + 1}
                                    </span>
                                    <span className="truncate">{meta.label}</span>
                                </div>
                            );
                        })}
                    </div>

                    <p className="text-[11px] text-slate-400">
                        {currentStatusMeta.lifecycleNote}
                        {inquiry.repliedAt && (
                            <span className="text-emerald-400 ml-1">
                                ({new Date(inquiry.repliedAt).toLocaleString()})
                            </span>
                        )}
                    </p>
                </div>

                {/* Original Message */}
                <div>
                    <p className="text-slate-400 mb-1.5 font-semibold text-xs uppercase tracking-wide">
                        Customer Message
                    </p>
                    <div className="p-3.5 rounded-xl bg-[#070913] border border-slate-800 text-slate-200 leading-relaxed whitespace-pre-wrap break-words">
                        {inquiry.message}
                    </div>
                </div>

                {/* Direct Email Reply Section */}
                <div className="p-4 rounded-xl bg-blue-950/20 border border-blue-800/40 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-blue-400 font-semibold text-sm flex items-center gap-1.5">
                            <Send className="size-3.5" />
                            Direct Email Reply to Customer
                        </p>
                        {inquiry.status === 'replied' && (
                            <span className="text-xs text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/20">
                                Already Replied
                            </span>
                        )}
                    </div>

                    <textarea
                        rows={4}
                        maxLength={5000}
                        value={replyText}
                        onChange={(event) => setReplyText(event.target.value)}
                        disabled={isBusy}
                        placeholder={`Write your response to send directly to ${inquiry.email}...`}
                        className="w-full p-3 rounded-xl bg-[#070913] border border-slate-800 text-sm text-slate-200 focus:outline-none focus:border-blue-500 resize-none placeholder:text-slate-500 disabled:opacity-60"
                    />

                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-500">
                            Sending an email automatically marks this inquiry as Replied.
                        </span>
                        <Button
                            type="button"
                            onClick={handleReplySubmit}
                            disabled={isBusy || !trimmedReply}
                            className="bg-blue-600 hover:bg-blue-500 text-sm h-9 px-4 flex items-center gap-2 font-medium cursor-pointer shrink-0"
                        >
                            {isSendingReply ? (
                                <>
                                    <Loader2 className="size-3.5 animate-spin" />
                                    Sending...
                                </>
                            ) : (
                                <>
                                    <Send className="size-3.5" />
                                    {inquiry.status === 'replied'
                                        ? 'Send Follow-up'
                                        : 'Send Reply Email'}
                                </>
                            )}
                        </Button>
                    </div>
                </div>

                {/* Internal Admin Notes */}
                <div>
                    <div className="flex items-center justify-between mb-1.5">
                        <p className="text-slate-400 font-semibold text-xs uppercase tracking-wide">
                            Admin Notes (Internal)
                        </p>
                        <span className="text-[11px] text-slate-500">
                            {adminNotes.length}/2000
                        </span>
                    </div>
                    <textarea
                        rows={3}
                        maxLength={2000}
                        value={adminNotes}
                        onChange={(event) => setAdminNotes(event.target.value)}
                        disabled={isBusy}
                        placeholder="Add internal notes about this customer or resolution..."
                        className="w-full p-3 rounded-xl bg-[#070913] border border-slate-800 text-sm text-slate-200 focus:outline-none focus:border-blue-500 resize-none placeholder:text-slate-500 disabled:opacity-60"
                    />
                </div>

                {/* Footer Actions */}
                <div className="flex justify-end gap-2 pt-2 border-t border-slate-800/80">
                    <Button
                        type="button"
                        variant="ghost"
                        disabled={isBusy}
                        onClick={onClose}
                        className="text-sm text-slate-300 hover:bg-slate-800 hover:text-white rounded-xl cursor-pointer"
                    >
                        Close
                    </Button>
                    <Button
                        type="button"
                        onClick={handleNotesSubmit}
                        disabled={isBusy || !hasUnsavedNotes}
                        className="bg-blue-600 hover:bg-blue-500 text-sm font-medium rounded-xl cursor-pointer disabled:opacity-50"
                    >
                        {isSavingNotes ? (
                            <>
                                <Loader2 className="size-4 animate-spin mr-1.5" />
                                Saving...
                            </>
                        ) : (
                            'Save Notes'
                        )}
                    </Button>
                </div>
            </div>
        </>
    );
};

const InquiryDetailModal = ({
    inquiry,
    isSendingReply,
    isSavingNotes,
    onClose,
    onSendReply,
    onSaveNotes,
}: InquiryDetailModalProps) => {
    const isBusy = isSendingReply || isSavingNotes;

    return (
        <Dialog
            open={Boolean(inquiry)}
            onOpenChange={(open) => {
                if (!open && !isBusy) {
                    onClose();
                }
            }}
        >
            <DialogContent className="bg-[#0d1222] border-slate-800 text-slate-100 sm:max-w-xl max-h-[90vh] overflow-y-auto">
                {inquiry && (
                    <InquiryDetailBody
                        key={inquiry._id}
                        inquiry={inquiry}
                        isSendingReply={isSendingReply}
                        isSavingNotes={isSavingNotes}
                        onClose={onClose}
                        onSendReply={onSendReply}
                        onSaveNotes={onSaveNotes}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
};

export default InquiryDetailModal;
