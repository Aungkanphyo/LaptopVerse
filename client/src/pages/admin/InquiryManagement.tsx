import { useCallback, useEffect, useState } from 'react';
import {
    AlertCircle,
    Eye,
    Loader2,
    RefreshCw,
    Search,
    Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import {
    useDeleteInquiryAdminMutation,
    useGetInquiriesAdminQuery,
    useMarkInquiryAsReadAdminMutation,
    useReplyInquiryAdminMutation,
    useUpdateInquiryNotesAdminMutation,
} from '@/features/contact/contactApiSlice';
import { Button } from '@/components/ui/button';
import Pagination from '@/components/common/Pagination';
import { useAppSelector } from '@/hooks/redux.hooks';
import { getApiErrorMessage } from '@/utils/errorHelpers';
import type { IInquiry } from '@/types/inquiry.types';
import InquiryStatusBadge from './components/inquiries/InquiryStatusBadge';
import InquiryDetailModal from './components/inquiries/InquiryDetailModal';
import DeleteInquiryDialog from './components/inquiries/DeleteInquiryDialog';
import {
    INQUIRY_FILTER_TABS,
    type InquiryFilterTab,
} from './components/inquiries/inquiryMeta';

const SEARCH_DEBOUNCE_MS = 300;

const InquiryManagement = () => {
    const isAdmin = useAppSelector((state) => state.auth.user?.role === 'admin');

    const [page, setPage] = useState(1);
    const [statusFilter, setStatusFilter] = useState<InquiryFilterTab>('all');
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [selectedInquiry, setSelectedInquiry] = useState<IInquiry | null>(null);
    const [inquiryToDelete, setInquiryToDelete] = useState<IInquiry | null>(null);

    useEffect(() => {
        const trimmed = searchInput.trim();
        if (trimmed === debouncedSearch) return;

        const timer = window.setTimeout(() => {
            setDebouncedSearch(trimmed);
            setPage(1);
        }, SEARCH_DEBOUNCE_MS);

        return () => window.clearTimeout(timer);
    }, [searchInput, debouncedSearch]);

    const { data, isLoading, isError, error, refetch } = useGetInquiriesAdminQuery({
        page,
        limit: 10,
        status: statusFilter,
        search: debouncedSearch,
    });

    const loadErrorMessage = getApiErrorMessage(
        error,
        'Failed to load inquiries. Please try again.'
    );

    const [markInquiryAsRead] = useMarkInquiryAsReadAdminMutation();
    const [updateInquiryNotes, { isLoading: isSavingNotes }] =
        useUpdateInquiryNotesAdminMutation();
    const [replyInquiry, { isLoading: isSendingReply }] = useReplyInquiryAdminMutation();
    const [deleteInquiry, { isLoading: isDeleting }] = useDeleteInquiryAdminMutation();

    const handleOpenDetail = useCallback(
        async (inquiry: IInquiry) => {
            setSelectedInquiry(inquiry);

            if (inquiry.status !== 'pending') return;

            try {
                const res = await markInquiryAsRead(inquiry._id).unwrap();
                setSelectedInquiry((prev) =>
                    prev && prev._id === inquiry._id ? res.data : prev
                );
            } catch (err: unknown) {
                toast.error(
                    getApiErrorMessage(err, 'Failed to automatically mark inquiry as read')
                );
            }
        },
        [markInquiryAsRead]
    );

    const handleSendReply = useCallback(
        async (replyMessage: string) => {
            if (!selectedInquiry) return;

            try {
                await replyInquiry({
                    id: selectedInquiry._id,
                    replyMessage,
                }).unwrap();

                toast.success(`Email reply sent to ${selectedInquiry.email}`);
                setSelectedInquiry(null);
            } catch (err: unknown) {
                toast.error(getApiErrorMessage(err, 'Failed to send email reply'));
            }
        },
        [selectedInquiry, replyInquiry]
    );

    const handleSaveNotes = useCallback(
        async (adminNotes: string) => {
            if (!selectedInquiry) return;

            try {
                const res = await updateInquiryNotes({
                    id: selectedInquiry._id,
                    adminNotes,
                }).unwrap();

                setSelectedInquiry((prev) =>
                    prev && prev._id === selectedInquiry._id ? res.data : prev
                );
                toast.success('Admin notes saved successfully');
            } catch (err: unknown) {
                toast.error(getApiErrorMessage(err, 'Failed to save admin notes'));
            }
        },
        [selectedInquiry, updateInquiryNotes]
    );

    const handleConfirmDelete = useCallback(async () => {
        if (!inquiryToDelete) return;

        const targetId = inquiryToDelete._id;
        const isLastItemOnPage = (data?.data.length ?? 0) === 1 && page > 1;

        try {
            await deleteInquiry(targetId).unwrap();
            toast.success('Inquiry deleted successfully');

            if (selectedInquiry?._id === targetId) {
                setSelectedInquiry(null);
            }
            setInquiryToDelete(null);

            if (isLastItemOnPage) {
                setPage((prev) => Math.max(1, prev - 1));
            }
        } catch (err: unknown) {
            toast.error(getApiErrorMessage(err, 'Failed to delete inquiry'));
        }
    }, [inquiryToDelete, data?.data.length, page, deleteInquiry, selectedInquiry]);

    return (
        <div className="p-6 space-y-6 text-slate-100">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-black text-white">Customer Inquiries</h1>
                    <p className="text-xs text-slate-400 mt-1">
                        Manage and respond to user messages submitted via Contact Us. Status
                        updates automatically as inquiries are viewed and replied to.
                    </p>
                </div>

                {/* Filter Tabs */}
                <div className="flex items-center gap-2 bg-[#0d1222] p-1.5 rounded-xl border border-slate-800">
                    {INQUIRY_FILTER_TABS.map((tab) => (
                        <button
                            key={tab}
                            type="button"
                            onClick={() => {
                                setStatusFilter(tab);
                                setPage(1);
                            }}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg capitalize transition-colors cursor-pointer ${
                                statusFilter === tab
                                    ? 'bg-blue-600 text-white'
                                    : 'text-slate-400 hover:text-white'
                            }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>
            </div>

            {/* Search Input */}
            <div className="relative max-w-md">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-500" />
                <input
                    type="text"
                    placeholder="Search by name, email or message..."
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    aria-label="Search inquiries"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0d1222] border border-slate-800 text-xs focus:outline-none focus:border-blue-500"
                />
            </div>

            {/* Messages Table */}
            <div className="bg-[#0d1222] border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
                {isLoading ? (
                    <div className="flex items-center justify-center p-12 text-slate-400">
                        <Loader2 className="size-6 animate-spin text-blue-500 mr-2" />
                        Loading inquiries...
                    </div>
                ) : isError ? (
                    <div className="p-12 text-center text-rose-400 flex flex-col items-center gap-3">
                        <AlertCircle className="size-8" />
                        <p className="text-sm font-medium">{loadErrorMessage}</p>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => refetch()}
                            className="border-slate-700 bg-slate-800/50 text-slate-200 hover:bg-slate-800 cursor-pointer gap-1.5"
                        >
                            <RefreshCw className="size-3.5" />
                            Retry
                        </Button>
                    </div>
                ) : data?.data.length === 0 ? (
                    <div className="p-12 text-center text-slate-500 text-sm">
                        No inquiries found.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-[#070913] text-slate-400 border-b border-slate-800">
                                <tr>
                                    <th className="p-4">Sender</th>
                                    <th className="p-4">Message</th>
                                    <th className="p-4">Status</th>
                                    <th className="p-4">Date</th>
                                    <th className="p-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60">
                                {data?.data.map((inquiry) => (
                                    <tr
                                        key={inquiry._id}
                                        className="hover:bg-slate-800/30 transition-colors"
                                    >
                                        <td className="p-4">
                                            <p className="font-bold text-white">{inquiry.name}</p>
                                            <p className="text-slate-400 text-[11px]">
                                                {inquiry.email}
                                            </p>
                                        </td>
                                        <td className="p-4 max-w-xs truncate text-slate-300">
                                            {inquiry.message}
                                        </td>
                                        <td className="p-4">
                                            <InquiryStatusBadge status={inquiry.status} />
                                        </td>
                                        <td className="p-4 text-slate-400 whitespace-nowrap">
                                            {new Date(inquiry.createdAt).toLocaleDateString()}
                                        </td>
                                        <td className="p-4 text-right whitespace-nowrap space-x-1">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                aria-label={`View inquiry from ${inquiry.name}`}
                                                title="View inquiry"
                                                onClick={() => handleOpenDetail(inquiry)}
                                                className="hover:bg-blue-500/10 text-blue-400 cursor-pointer"
                                            >
                                                <Eye className="size-4" />
                                            </Button>
                                            {isAdmin && (
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={`Delete inquiry from ${inquiry.name}`}
                                                    title="Delete inquiry"
                                                    onClick={() => setInquiryToDelete(inquiry)}
                                                    className="hover:bg-rose-500/10 text-rose-400 cursor-pointer"
                                                >
                                                    <Trash2 className="size-4" />
                                                </Button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination */}
                {data?.pagination && data.pagination.totalPages > 1 && (
                    <div className="p-2 border-t border-slate-800 bg-[#070913]">
                        <Pagination
                            currentPage={page}
                            totalPages={data.pagination.totalPages}
                            onPageChange={setPage}
                        />
                    </div>
                )}
            </div>

            {/* Inquiry Detail Modal */}
            <InquiryDetailModal
                inquiry={selectedInquiry}
                isSendingReply={isSendingReply}
                isSavingNotes={isSavingNotes}
                onClose={() => setSelectedInquiry(null)}
                onSendReply={handleSendReply}
                onSaveNotes={handleSaveNotes}
            />

            {/* Delete Confirmation Dialog */}
            <DeleteInquiryDialog
                inquiry={inquiryToDelete}
                isDeleting={isDeleting}
                onClose={() => setInquiryToDelete(null)}
                onConfirm={handleConfirmDelete}
            />
        </div>
    );
};

export default InquiryManagement;
