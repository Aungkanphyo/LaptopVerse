import { apiSlice } from "@/app/services/apiSlice";
import type {
    IGetInquiriesParams,
    IInquiryResponse,
    IReplyInquiryRequest,
    ISingleInquiryResponse,
    ISubmitInquiryRequest,
    IUpdateInquiryNotesRequest,
} from "@/types/inquiry.types";

export interface IContactSettings {
    email: string;
    phone: string;
    address: string;
    workingHours?: string;
}

export const contactApiSlice = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        getContactSettings: builder.query<{ success: boolean; settings: IContactSettings }, void>({
            query: () => "/contact-settings",
            providesTags: ["ContactSettings"],
        }),
        updateContactSettingsAdmin: builder.mutation<{ success: boolean; message: string }, IContactSettings>({
            query: (data) => ({ url: "/admin/contact-settings", method: "PUT", body: data }),
            invalidatesTags: ["ContactSettings"],
        }),
        // --- Inquiry Endpoints ---
        submitInquiry: builder.mutation<{ success: boolean; message: string }, ISubmitInquiryRequest>({
            query: (data) => ({
                url: "/inquiries",
                method: "POST",
                body: data,
            }),
            invalidatesTags: ["Inquiries"],
        }),
        getInquiriesAdmin: builder.query<IInquiryResponse, IGetInquiriesParams>({
            query: (params) => ({
                url: "/inquiries",
                method: "GET",
                params,
            }),
            providesTags: ["Inquiries"],
        }),
        markInquiryAsReadAdmin: builder.mutation<ISingleInquiryResponse, string>({
            query: (id) => ({
                url: `/inquiries/${id}/read`,
                method: "PATCH",
            }),
            invalidatesTags: ["Inquiries"],
        }),
        updateInquiryNotesAdmin: builder.mutation<ISingleInquiryResponse, IUpdateInquiryNotesRequest>({
            query: ({ id, adminNotes }) => ({
                url: `/inquiries/${id}/notes`,
                method: "PATCH",
                body: { adminNotes },
            }),
            invalidatesTags: ["Inquiries"],
        }),
        replyInquiryAdmin: builder.mutation<ISingleInquiryResponse, IReplyInquiryRequest>({
            query: ({ id, replyMessage }) => ({
                url: `/inquiries/${id}/reply`,
                method: "POST",
                body: { replyMessage },
            }),
            invalidatesTags: ["Inquiries"],
        }),
        deleteInquiryAdmin: builder.mutation<{ success: boolean; message: string }, string>({
            query: (id) => ({
                url: `/inquiries/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Inquiries"],
        }),
    }),
});

export const {
    useGetContactSettingsQuery,
    useUpdateContactSettingsAdminMutation,
    useSubmitInquiryMutation,
    useGetInquiriesAdminQuery,
    useMarkInquiryAsReadAdminMutation,
    useUpdateInquiryNotesAdminMutation,
    useReplyInquiryAdminMutation,
    useDeleteInquiryAdminMutation,
} = contactApiSlice;
