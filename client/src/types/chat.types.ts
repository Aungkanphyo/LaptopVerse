import type { IUser } from "./auth.types";

export type ConversationStatus = 'active' | 'archived';

export interface IChatMessageReply {
  _id: string;
  sender: 'user' | 'admin' | 'guest';
  text: string;
  imageUrl?: string;
  isDeleted?: boolean;
  createdAt: string;
}
export interface IChatMessage {
  _id: string;
  conversationId: string;
  sender: 'user' | 'admin' | 'guest';
  senderId: string;
  text: string;
  imageUrl?: string;
  replyTo?: IChatMessageReply | null;
  isEdited?: boolean;
  editedAt?: string;
  isDeleted?: boolean;
  deletedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface IConversation {
  _id: string;
  guestId?: string;
  userId?: IUser;
  status: ConversationStatus;
  lastMessage: string;
  lastMessageAt: string;
  unreadCountUser: number;
  unreadCountAdmin: number;
  createdAt: string;
  updatedAt: string;
}