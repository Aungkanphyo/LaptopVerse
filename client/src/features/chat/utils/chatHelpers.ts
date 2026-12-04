import type { IConversation } from '@/types/chat.types';

export const getConversationDisplayName = (conversation: IConversation): string => {
  const isGuest = !conversation.userId && Boolean(conversation.guestId);
  return conversation.userId?.fullName || (isGuest ? `Guest (${conversation.guestId?.slice(-6)})` : 'User');
};

export const getConversationActorId = (conversation: IConversation): string | undefined => {
  return conversation.userId?._id ?? conversation.guestId;
};

/** Local timezone date key (YYYY-MM-DD) for grouping messages by day */
export const getDateKey = (isoDate: string): string => {
  const d = new Date(isoDate);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/** Date pill inside chat body: "Today", "Yesterday", or "Dec 2, 2026" */
export const formatDateDivider = (isoDate: string): string => {
  const target = new Date(isoDate);
  const now = new Date();

  const todayKey = getDateKey(now.toISOString());
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayKey = getDateKey(yesterday.toISOString());
  const targetKey = getDateKey(isoDate);

  if (targetKey === todayKey) return 'Today';
  if (targetKey === yesterdayKey) return 'Yesterday';

  return target.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

/** Message bubble timestamp: "11:30 AM" */
export const formatMessageTime = (isoDate: string): string => {
  return new Date(isoDate).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
};

/** Hover tooltip full date & time: "Dec 2, 2026, 11:30 AM" */
export const formatFullDateTime = (isoDate: string): string => {
  return new Date(isoDate).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/** Sidebar list timestamp: today -> time, yesterday -> "Yesterday", older -> "Nov 28" */
export const formatSidebarTimestamp = (isoDate: string): string => {
  const target = new Date(isoDate);
  const now = new Date();

  const todayKey = getDateKey(now.toISOString());
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const yesterdayKey = getDateKey(yesterday.toISOString());
  const targetKey = getDateKey(isoDate);

  if (targetKey === todayKey) {
    return formatMessageTime(isoDate);
  }
  if (targetKey === yesterdayKey) {
    return 'Yesterday';
  }

  return target.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(target.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
  });
};