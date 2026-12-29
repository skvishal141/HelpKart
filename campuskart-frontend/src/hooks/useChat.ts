import { Client, type IMessage, type StompSubscription } from "@stomp/stompjs";
import { useCallback, useEffect, useRef, useState } from "react";
import SockJS from "sockjs-client";
import { getChatHistory } from "../api/chatApi";
import type { ChatMessageDto, MessageStatus } from "../types/chat";
import { getErrorMessage } from "../utils/errors";
import { readSession } from "../utils/storage";

const API_BASE_URL = (
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
  (import.meta.env.VITE_API_URL as string | undefined) ||
  "https://helpkart-1.onrender.com"
).replace(/\/+$/, "");

const WS_BASE_URL = (
  (import.meta.env.VITE_WS_BASE_URL as string | undefined) ||
  API_BASE_URL
).replace(/\/+$/, "");

interface UseChatOptions {
  orderId: string;
  enabled: boolean;
}

interface StatusReceiptPayload {
  status?: MessageStatus;
  readerId?: string;
}

export function useChat({ orderId, enabled }: UseChatOptions) {
  const [messages, setMessages] = useState<ChatMessageDto[]>([]);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [socketStatus, setSocketStatus] = useState<"idle" | "connecting" | "connected" | "error">("idle");
  const [socketDetail, setSocketDetail] = useState<string | null>(null);
  const [userError, setUserError] = useState<string | null>(null);
  const clientRef = useRef<Client | null>(null);
  const subscriptionRef = useRef<StompSubscription | null>(null);
  const statusSubscriptionRef = useRef<StompSubscription | null>(null);
  const errorSubscriptionRef = useRef<StompSubscription | null>(null);

  const sendReceipt = useCallback(
    async (receipt: "delivered" | "seen") => {
      if (!enabled) return;
      const session = readSession();
      if (!session?.token) return;
      try {
        await fetch(`${API_BASE_URL}/api/chat/${orderId}/${receipt}`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.token}`,
          },
        });
      } catch {
        // Ignore transient receipt failures so chat stays uninterrupted
      }
    },
    [enabled, orderId],
  );

  const loadHistory = useCallback(async () => {
    if (!enabled) return;
    try {
      setHistoryError(null);
      const history = await getChatHistory(orderId);
      setMessages(history);
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        void sendReceipt("seen");
      }
    } catch (error) {
      setHistoryError(getErrorMessage(error, "Could not load chat history."));
    }
  }, [enabled, orderId, sendReceipt]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    if (!enabled) return;
    const handleVisible = () => {
      if (document.visibilityState === "visible") {
        void sendReceipt("seen");
      }
    };
    const handleFocus = () => {
      void sendReceipt("seen");
    };
    document.addEventListener("visibilitychange", handleVisible);
    window.addEventListener("focus", handleFocus);
    return () => {
      document.removeEventListener("visibilitychange", handleVisible);
      window.removeEventListener("focus", handleFocus);
    };
  }, [enabled, sendReceipt]);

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
        statusSubscriptionRef.current?.unsubscribe();
        errorSubscriptionRef.current?.unsubscribe();

        subscriptionRef.current = client.subscribe(`/topic/orders/${orderId}`, (frame: IMessage) => {
          try {
            const payload = JSON.parse(frame.body) as ChatMessageDto;
            setMessages((current) => {
              if (payload.id && current.some((m) => m.id === payload.id)) {
                return current;
              }
              return [...current, payload];
            });
            const isVisible = typeof document === "undefined" || document.visibilityState === "visible";
            void sendReceipt(isVisible ? "seen" : "delivered");
          } catch {
            setUserError("Received a chat payload that could not be parsed.");
          }
        });

        statusSubscriptionRef.current = client.subscribe(
          `/topic/orders/${orderId}/status`,
          (frame: IMessage) => {
            try {
              const receipt = JSON.parse(frame.body) as StatusReceiptPayload;
              if (!receipt.status || !receipt.readerId) return;
              const nextStatus = receipt.status;
              const readerId = receipt.readerId;
              setMessages((current) =>
                current.map((msg) => {
                  if (!msg.senderId || msg.senderId === readerId) return msg;
                  if (nextStatus === "SEEN") {
                    return msg.status === "SEEN" ? msg : { ...msg, status: "SEEN" };
                  }
                  if (nextStatus === "DELIVERED" && (!msg.status || msg.status === "SENT")) {
                    return { ...msg, status: "DELIVERED" };
                  }
                  return msg;
                }),
              );
            } catch {
              // Ignore malformed status event
            }
          },
        );

        errorSubscriptionRef.current = client.subscribe("/user/queue/errors", (frame: IMessage) => {
          setUserError(frame.body || "Chat is not available for this order.");
        });

        if (typeof document === "undefined" || document.visibilityState === "visible") {
          void sendReceipt("seen");
        }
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
      statusSubscriptionRef.current?.unsubscribe();
      errorSubscriptionRef.current?.unsubscribe();
      void client.deactivate();
      clientRef.current = null;
    };
  }, [enabled, orderId, sendReceipt]);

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
