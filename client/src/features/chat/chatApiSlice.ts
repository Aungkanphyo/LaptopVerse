// client/src/features/chat/chatApiSlice.ts
import { apiSlice } from '@/app/services/apiSlice';
import { getStoredGuestToken } from '@/lib/socket';
import type { ConversationStatus, IChatMessage, IConversation } from '@/types/chat.types';

interface ConversationResponse {
    data: IConversation;
    success: boolean;
    conversation: IConversation;
    guestId?: string;
    guestToken?: string;
}

interface ConversationsResponse {
    success: boolean;
    conversations: IConversation[];
}

interface MessagesResponse {
    data: IChatMessage[];
    success: boolean;
    messages: IChatMessage[];
}

interface UploadImageResponse {
    success: boolean;
    imageUrl: string;
}

interface DeleteConversationResponse {
    success: boolean;
    message: string;
    conversationId: string;
}

const buildGuestHeaders = (guestToken?: string): Record<string, string> | undefined => {
    const resolved = guestToken ?? getStoredGuestToken();
    return resolved ? { 'x-guest-token': resolved } : undefined;
};

export const chatApiSlice = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        // Retrieve or create a conversation for a logged-in user or a server-signed guest session
        getOrCreateConversation: builder.mutation<
            ConversationResponse,
            { guestToken?: string } | void
        >({
            query: (input) => {
                const guestToken = input?.guestToken;
                const headers = buildGuestHeaders(guestToken);
                return {
                    url: '/chat/conversation',
                    method: 'POST',
                    body: guestToken ? { guestToken } : {},
                    ...(headers ? { headers } : {}),
                };
            },
            invalidatesTags: [{ type: 'Chat' as const, id: 'LIST' }],
        }),

        // GET /chat/conversation/:conversationId/messages
        getMessagesByConversation: builder.query<
            MessagesResponse,
            {
                conversationId: string;
                guestToken?: string;
            }
        >({
            query: ({ conversationId, guestToken }) => {
                const headers = buildGuestHeaders(guestToken);
                return {
                    url: `/chat/conversation/${conversationId}/messages`,
                    method: 'GET',
                    ...(headers ? { headers } : {}),
                };
            },
            providesTags: (_result, _error, { conversationId }) => [
                {
                    type: 'Chat' as const,
                    id: `MESSAGES:${conversationId}`,
                },
            ],
        }),

        // PATCH /chat/conversation/:conversationId/read
        markConversationAsRead: builder.mutation<
            ConversationResponse,
            {
                conversationId: string;
                guestToken?: string;
            }
        >({
            query: ({ conversationId, guestToken }) => {
                const headers = buildGuestHeaders(guestToken);
                return {
                    url: `/chat/conversation/${conversationId}/read`,
                    method: 'PATCH',
                    body: guestToken ? { guestToken } : {},
                    ...(headers ? { headers } : {}),
                };
            },
            // Read state affects both the selected conversation and the admin conversation list
            invalidatesTags: (_result, _error, { conversationId }) => [
                {
                    type: 'Chat' as const,
                    id: conversationId,
                },
                {
                    type: 'Chat' as const,
                    id: 'LIST',
                },
            ],
        }),

        // Required by CustomerSupportPage.
        // GET /chat/conversations
        getAllConversations: builder.query<ConversationsResponse, void>({
            query: () => '/chat/conversations',
            providesTags: (result) => {
                if (!result) {
                    return [{ type: 'Chat' as const, id: 'LIST' }];
                }

                return [
                    { type: 'Chat' as const, id: 'LIST' },
                    ...result.conversations.map((conversation) => ({
                        type: 'Chat' as const,
                        id: conversation._id,
                    })),
                ];
            },
        }),

        updateConversationStatus: builder.mutation<
            ConversationResponse,
            { conversationId: string; status: ConversationStatus }
        >({
            query: ({ conversationId, status }) => ({
                url: `/chat/conversation/${conversationId}/status`,
                method: 'PATCH',
                body: { status },
            }),
            invalidatesTags: (_result, _error, { conversationId }) => [
                { type: 'Chat' as const, id: conversationId },
                { type: 'Chat' as const, id: 'LIST' },
            ],
        }),

        deleteConversation: builder.mutation<
            DeleteConversationResponse,
            { conversationId: string }
        >({
            query: ({ conversationId }) => ({
                url: `/chat/conversation/${conversationId}`,
                method: 'DELETE',
            }),
            invalidatesTags: (_result, _error, { conversationId }) => [
                { type: 'Chat' as const, id: conversationId },
                { type: 'Chat' as const, id: `MESSAGES:${conversationId}` },
                { type: 'Chat' as const, id: 'LIST' },
            ],
        }),

        uploadChatImage: builder.mutation<UploadImageResponse, FormData>({
            query: (formData) => {
                const headers = buildGuestHeaders();
                return {
                    url: '/chat/upload-image',
                    method: 'POST',
                    body: formData,
                    ...(headers ? { headers } : {}),
                };
            },
        }),
    }),
});

export const {
    useGetOrCreateConversationMutation,
    useGetMessagesByConversationQuery,
    useMarkConversationAsReadMutation,
    useGetAllConversationsQuery,
    useUpdateConversationStatusMutation,
    useDeleteConversationMutation,
    useUploadChatImageMutation,
} = chatApiSlice;
