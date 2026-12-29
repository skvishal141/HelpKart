export type MessageStatus = "SENT" | "DELIVERED" | "SEEN";

export interface ChatMessageDto {
  id?: string;
  content: string;
  senderName?: string;
  senderId?: string;
  timestamp?: string;
  status?: MessageStatus;
}

export interface SendChatPayload {
  content: string;
}
