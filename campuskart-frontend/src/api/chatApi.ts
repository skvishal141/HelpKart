import type { ChatMessageDto } from "../types/chat";
import { apiClient } from "./client";

export async function getChatHistory(orderId: string): Promise<ChatMessageDto[]> {
  const { data } = await apiClient.get<ChatMessageDto[]>(`/api/chat/${orderId}`);
  return data;
}
