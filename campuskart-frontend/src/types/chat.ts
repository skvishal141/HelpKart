export interface ChatMessageDto {
  content: string;
  senderName?: string;
  senderId?: string;
  timestamp?: string;
}

export interface SendChatPayload {
  content: string;
}
