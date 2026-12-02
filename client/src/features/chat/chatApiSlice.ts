// client/src/features/chat/chatApiSlice.ts
import { apiSlice } from '@/app/services/apiSlice';
import type { ConversationStatus, IChatMessage, IConversation } from '@/types/chat.types';

interface ConversationResponse {
    data: IConversation;
    success: boolean;
    conversation: IConversation;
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

export const chatApiSlice = apiSlice.injectEndpoints({
    endpoints: (builder) => ({
        // To retrieve a conversation for a logged-in user or a guest user
        getOrCreateConversation: builder.mutation<
            ConversationResponse,
            { guestId?: string } | void
        >({
            query: (body) => ({
                url: '/chat/conversation',
                method: 'POST',
                body: body ?? {},
            }),
            invalidatesTags: [
                { type: 'Chat' as const, id: 'LIST' },
            ],
        }),

        // GET /chat/conversation/:conversationId/messages
        getMessagesByConversation: builder.query<
            MessagesResponse,
            {
                conversationId: string;
                guestId?: string;
            }
        >({
            query: ({ conversationId, guestId }) => {
                const params = new URLSearchParams();

                if (guestId) {
                    params.set('guestId', guestId);
                }

                const queryString = params.toString();

                return `/chat/conversation/${conversationId}/messages${queryString ? `?${queryString}` : ''
                    }`;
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
                guestId?: string;
            }
        >({
            query: ({ conversationId, guestId }) => ({
                url: `/chat/conversation/${conversationId}/read`,
                method: 'PATCH',
                body: guestId ? { guestId } : {},
            }),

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
        getAllConversations: builder.query<
            ConversationsResponse,
            void
        >({
            query: () => '/chat/conversations',

            providesTags: (result) => {
                if (!result) {
                    return [
                        {
                            type: 'Chat' as const,
                            id: 'LIST',
                        },
                    ];
                }

                return [
                    {
                        type: 'Chat' as const,
                        id: 'LIST',
                    },

                    ...result.conversations.map((conversation) => ({
                        type: 'Chat' as const,
                        id: conversation._id,
                    })),
                ];
            },
        }),

        updateConversationStatus: builder.mutation<
            ConversationResponse,
            {conversationId: string; status: ConversationStatus}
        >({
            query: ({ conversationId, status }) => ({
                url: `/chat/conversation/${conversationId}/status`,
                method: 'PATCH',
                body: { status },
            }),
            invalidatesTags: (_result, _error, { conversationId }) => [
                { type: 'Chat' as const, id: conversationId },
                { type: 'Chat' as const, id: 'LIST' },
            ]
        }),

        uploadChatImage: builder.mutation<UploadImageResponse, FormData>({
            query: (formData) => ({
                url: '/chat/upload-image',
                method: 'POST',
                body: formData,
            }),
        }),
    }),
});

export const {
    useGetOrCreateConversationMutation,
    useGetMessagesByConversationQuery,
    useMarkConversationAsReadMutation,
    useGetAllConversationsQuery,
    useUpdateConversationStatusMutation,
    useUploadChatImageMutation,
} = chatApiSlice;