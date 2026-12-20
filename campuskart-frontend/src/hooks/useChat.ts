import { Client, type IMessage, type StompSubscription } from "@stomp/stompjs";
import { useCallback, useEffect, useRef, useState } from "react";
import SockJS from "sockjs-client";
import { getChatHistory } from "../api/chatApi";
import type { ChatMessageDto } from "../types/chat";
import { getErrorMessage } from "../utils/errors";
import { readSession } from "../utils/storage";

const WS_BASE_URL = (
  (import.meta.env.VITE_WS_BASE_URL as string | undefined) ||
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
  (import.meta.env.VITE_API_URL as string | undefined) ||
  "https://helpkart-1.onrender.com"
).replace(/\/+$/, "");

interface UseChatOptions {
  orderId: string;
  enabled: boolean;
}

export function useChat({ orderId, enabled }: UseChatOptions) {
  const [messages, setMessages] = useState<ChatMessageDto[]>([]);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [socketStatus, setSocketStatus] = useState<"idle" | "connecting" | "connected" | "error">("idle");
  const [socketDetail, setSocketDetail] = useState<string | null>(null);
  const [userError, setUserError] = useState<string | null>(null);
  const clientRef = useRef<Client | null>(null);
  const subscriptionRef = useRef<StompSubscription | null>(null);

  const loadHistory = useCallback(async () => {
    if (!enabled) return;
    try {
      setHistoryError(null);
      const history = await getChatHistory(orderId);
      setMessages(history);
    } catch (error) {
      setHistoryError(getErrorMessage(error, "Could not load chat history."));
    }
  }, [enabled, orderId]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    if (!enabled) return;
    const session = readSession();
    if (!session?.token) return;

    setSocketStatus("connecting");
    setSocketDetail(null);

    const client = new Client({
      webSocketFactory: () => new SockJS(`${WS_BASE_URL}/ws-chat`),
      reconnectDelay: 4000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      connectHeaders: {
        Authorization: `Bearer ${session.token}`,
      },
      onConnect: () => {
        setSocketStatus("connected");
        setSocketDetail(null);
        setUserError(null);
        subscriptionRef.current?.unsubscribe();
        subscriptionRef.current = client.subscribe(`/topic/orders/${orderId}`, (frame: IMessage) => {
          try {
            const payload = JSON.parse(frame.body) as ChatMessageDto;
            setMessages((current) => [...current, payload]);
          } catch {
            setUserError("Received a chat payload that could not be parsed.");
          }
        });
        client.subscribe("/user/queue/errors", (frame: IMessage) => {
          setUserError(frame.body || "Chat is not available for this order.");
        });
      },
      onStompError: (frame) => {
        setSocketStatus("error");
        setSocketDetail(frame.headers.message || "STOMP broker rejected the connection.");
      },
      onWebSocketError: () => {
        setSocketStatus("error");
        setSocketDetail("Could not connect to live chat. Retrying automatically...");
      },
      onWebSocketClose: () => {
        setSocketStatus((current) => (current === "connected" ? "connecting" : current));
      },
    });

    client.activate();
    clientRef.current = client;

    return () => {
      subscriptionRef.current?.unsubscribe();
      void client.deactivate();
      clientRef.current = null;
    };
  }, [enabled, orderId]);

  const sendMessage = useCallback(
    (content: string) => {
      const client = clientRef.current;
      if (!client?.connected) {
        setUserError("Live chat is not connected. History is still available over REST.");
        return;
      }
      client.publish({
        destination: `/app/chat/${orderId}`,
        body: JSON.stringify({ content }),
      });
    },
    [orderId],
  );

  return {
    messages,
    historyError,
    socketStatus,
    socketDetail,
    userError,
    sendMessage,
    reloadHistory: loadHistory,
  };
}
