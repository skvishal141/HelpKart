import type { ChatMessageDto } from "../types/chat";

const STORAGE_KEY = "helpkart.chat.lastRead";
export const CHAT_READ_EVENT = "helpkart:chat-read";

function readMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function getLastRead(orderId: string): number {
  return readMap()[orderId] ?? 0;
}

export function markChatRead(orderId: string): void {
  const map = readMap();
  map[orderId] = Date.now();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(CHAT_READ_EVENT, { detail: { orderId } }));
  }
}

export function countUnreadMessages(
  orderId: string,
  messages: ChatMessageDto[],
  currentName?: string,
): number {
  const lastRead = getLastRead(orderId);
  const me = currentName?.trim().toLowerCase();

  return messages.filter((msg) => {
    const sender = msg.senderName?.trim().toLowerCase();
    if (me && sender === me) return false;
    const ts = msg.timestamp ? new Date(msg.timestamp).getTime() : 0;
    return ts > lastRead;
  }).length;
}
