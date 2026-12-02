import type { IConversation } from '@/types/chat.types';

export const getConversationDisplayName = (conversation: IConversation): string => {
    const isGuest = !conversation.userId && Boolean(conversation.guestId);
    return conversation.userId?.fullName || (isGuest ? `Guest (${conversation.guestId?.slice(-6)})` : 'User');
};

export const getConversationActorId = (conversation: IConversation): string | undefined => {
    return conversation.userId?._id ?? conversation.guestId;
};