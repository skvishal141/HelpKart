import { useEffect, useState } from "react";
import { ArrowLeft, MessageCircle, Package, Search } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { getChatHistory } from "../api/chatApi";
import { getMyDeliveries, getMyRequests } from "../api/ordersApi";
import { ChatPanel } from "../components/chat/ChatPanel";
import { Spinner } from "../components/common/Spinner";
import { StatusBadge } from "../components/orders/StatusBadge";
import { useAuth } from "../hooks/useAuth";
import type { OrderResponse } from "../types/order";
import { countUnreadMessages, markChatRead } from "../utils/chatUnread";
import { canOpenChat, formatTimestamp } from "../utils/status";

interface ChatThread {
  order: OrderResponse;
  role: "consumer" | "supplier";
  otherPerson: string;
  unreadCount: number;
}

export function ChatsPage() {
  const { session } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedOrderId = searchParams.get("orderId");

  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadChats() {
      try {
        const [myRequests, myDeliveries] = await Promise.all([
          getMyRequests(),
          getMyDeliveries(),
        ]);

        const baseThreads = [
          ...myRequests
            .filter((o) => canOpenChat(o.status) && o.supplierName)
            .map((o) => ({
              order: o,
              role: "consumer" as const,
              otherPerson: o.supplierName || "Runner",
            })),
          ...myDeliveries
            .filter((o) => canOpenChat(o.status))
            .map((o) => ({
              order: o,
              role: "supplier" as const,
              otherPerson: o.consumerName,
            })),
        ].sort(
          (a, b) =>
            new Date(b.order.createdAt).getTime() -
            new Date(a.order.createdAt).getTime(),
        );

        const withUnread = await Promise.all(
          baseThreads.map(async (thread) => {
            try {
              const history = await getChatHistory(thread.order.id);
              const unreadCount =
                thread.order.id === selectedOrderId
                  ? 0
                  : countUnreadMessages(thread.order.id, history, session?.name);
              return { ...thread, unreadCount };
            } catch {
              return { ...thread, unreadCount: 0 };
            }
          }),
        );

        setThreads(withUnread);
      } catch (err) {
        console.error("Failed to load chats:", err);
      } finally {
        setLoading(false);
      }
    }

    void loadChats();
  }, [session?.name, selectedOrderId]);

  const openThread = (orderId: string) => {
    markChatRead(orderId);
    setThreads((prev) =>
      prev.map((t) => (t.order.id === orderId ? { ...t, unreadCount: 0 } : t)),
    );
    setSearchParams({ orderId });
  };

  const filteredThreads = threads.filter((t) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const itemMatch = t.order.items?.some((i) =>
      i.productName.toLowerCase().includes(q),
    );
    return (
      t.otherPerson.toLowerCase().includes(q) ||
      t.order.deliveryLocation.toLowerCase().includes(q) ||
      Boolean(itemMatch)
    );
  });

  const activeThread =
    threads.find((t) => t.order.id === selectedOrderId) ?? null;

  if (loading) return <Spinner label="Loading messages" />;

  // Full-Screen Phone Chat View
  if (activeThread) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-indigo-50 via-white to-slate-50 pb-24 font-sans">
        <div className="mx-auto flex max-w-md flex-col">
          <div className="sticky top-0 z-20 flex items-center gap-3 border-b border-indigo-100 bg-white/95 px-4 py-3 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setSearchParams({})}
              className="rounded-full p-2 -ml-1 text-slate-700 transition-colors hover:bg-indigo-50 hover:text-[#5a32fa]"
              aria-label="Back to messages"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-extrabold text-white shadow-sm">
              {activeThread.otherPerson.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-slate-900">
                {activeThread.otherPerson}
              </p>
              <p className="truncate text-[11px] font-medium text-slate-500">
                {activeThread.order.deliveryLocation}
              </p>
            </div>
            <StatusBadge status={activeThread.order.status} />
          </div>

          <div className="p-3">
            <ChatPanel
              orderId={activeThread.order.id}
              enabled={true}
              currentName={session?.name}
              hideOtpHint={activeThread.role === "supplier"}
            />
          </div>
        </div>
      </div>
    );
  }

  // Full-Screen Phone Inbox List
  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50 via-white to-slate-50 px-4 pt-5 pb-28 font-sans">
      <div className="mx-auto max-w-md space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#5a32fa] text-white shadow-md shadow-indigo-200">
            <MessageCircle className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-black tracking-tight text-slate-900">
              Messages
            </h1>
            <p className="text-xs font-medium text-slate-500">
              {threads.length} active{" "}
              {threads.length === 1 ? "conversation" : "conversations"}
            </p>
          </div>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search runner, consumer, or item..."
            className="w-full rounded-2xl border border-indigo-100 bg-white py-3 pr-4 pl-10 text-xs font-medium text-slate-800 shadow-xs placeholder:text-slate-400 focus:border-[#5a32fa] focus:outline-none"
          />
        </div>

        <div className="overflow-hidden rounded-[1.75rem] border border-indigo-100/80 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          {filteredThreads.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-10 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-3xl bg-indigo-50 text-[#5a32fa]">
                <MessageCircle className="h-7 w-7" />
              </div>
              <p className="text-sm font-bold text-slate-800">No active chats</p>
              <p className="mt-1 text-xs text-slate-500">
                Conversations appear here once a runner accepts a request.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filteredThreads.map(({ order, role, otherPerson, unreadCount }) => {
                const firstItem =
                  order.items?.[0]?.productName ?? "Campus Errand";
                return (
                  <li key={order.id}>
                    <button
                      type="button"
                      onClick={() => openThread(order.id)}
                      className="flex w-full items-start gap-3 p-4 text-left transition-colors hover:bg-indigo-50/40 active:bg-indigo-50"
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-extrabold text-white shadow-sm">
                        {otherPerson.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-bold text-slate-900">
                            {otherPerson}
                          </p>
                          <span className="shrink-0 text-[10px] font-medium text-slate-400">
                            {formatTimestamp(order.createdAt)}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center justify-between gap-2">
                          <p className="flex items-center gap-1 truncate text-xs font-medium text-slate-600">
                            <Package className="h-3 w-3 shrink-0 text-[#5a32fa]" />
                            {firstItem}
                          </p>
                          {unreadCount > 0 ? (
                            <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500 px-1.5 text-[11px] font-extrabold text-white shadow-xs">
                              {unreadCount > 99 ? "99+" : unreadCount}
                            </span>
                          ) : null}
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          <StatusBadge status={order.status} />
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-[#5a32fa]">
                            {role === "consumer" ? "My Request" : "My Run"}
                          </span>
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
