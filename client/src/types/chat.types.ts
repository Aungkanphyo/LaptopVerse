import type { IUser } from "./auth.types";

export type ConversationStatus = 'active' | 'archived';
export interface IChatMessage {
  _id: string;
  conversationId: string;
  sender: 'user' | 'admin' | 'guest';
  senderId: string;
  text: string;
  imageUrl?: string;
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