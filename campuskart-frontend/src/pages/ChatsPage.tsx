import { useEffect, useState } from "react";
import { ArrowLeft, MessageCircle, Package, Search } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { getMyDeliveries, getMyRequests } from "../api/ordersApi";
import { ChatPanel } from "../components/chat/ChatPanel";
import { Spinner } from "../components/common/Spinner";
import { StatusBadge } from "../components/orders/StatusBadge";
import { useAuth } from "../hooks/useAuth";
import type { OrderResponse } from "../types/order";
import { canOpenChat, formatTimestamp } from "../utils/status";

interface ChatThread {
  order: OrderResponse;
  role: "consumer" | "supplier";
  otherPerson: string;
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

        const consumerThreads: ChatThread[] = myRequests
          .filter((o) => canOpenChat(o.status) && o.supplierName)
          .map((o) => ({
            order: o,
            role: "consumer",
            otherPerson: o.supplierName || "Runner",
          }));

        const supplierThreads: ChatThread[] = myDeliveries
          .filter((o) => canOpenChat(o.status))
          .map((o) => ({
            order: o,
            role: "supplier",
            otherPerson: o.consumerName,
          }));

        const combined = [...consumerThreads, ...supplierThreads].sort(
          (a, b) =>
            new Date(b.order.createdAt).getTime() -
            new Date(a.order.createdAt).getTime(),
        );

        setThreads(combined);
      } catch (err) {
        console.error("Failed to load chats:", err);
      } finally {
        setLoading(false);
      }
    }

    void loadChats();
  }, []);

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

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50 via-white to-slate-50 px-4 pt-4 pb-28 font-sans">
      <div className="mx-auto max-w-5xl">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#5a32fa] text-white shadow-md shadow-indigo-200">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-black tracking-tight text-slate-900">
                Messages
              </h1>
              <p className="text-xs font-medium text-slate-500">
                {threads.length} active {threads.length === 1 ? "conversation" : "conversations"}
              </p>
            </div>
          </div>
        </div>

        {/* Main Split Container */}
        <div className="grid min-h-[72vh] overflow-hidden rounded-[1.75rem] border border-indigo-100/80 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] lg:grid-cols-[340px_1fr]">
          {/* Left Sidebar: Chat List */}
          <aside
            className={`flex flex-col border-r border-slate-100 ${
              activeThread ? "hidden lg:flex" : "flex"
            }`}
          >
            {/* Search bar */}
            <div className="border-b border-slate-100 p-3.5">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search runner, consumer, or item..."
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-2.5 pr-4 pl-10 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-[#5a32fa] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {filteredThreads.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-3xl bg-indigo-50 text-[#5a32fa]">
                  <MessageCircle className="h-7 w-7" />
                </div>
                <p className="text-sm font-bold text-slate-800">No active chats</p>
                <p className="mt-1 text-xs text-slate-500">
                  Conversations appear here once a runner accepts a request.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 overflow-y-auto">
                {filteredThreads.map(({ order, role, otherPerson }) => {
                  const isSelected = order.id === activeThread?.order.id;
                  const firstItem =
                    order.items?.[0]?.productName ?? "Campus Errand";
                  return (
                    <li key={order.id}>
                      <button
                        type="button"
                        onClick={() => setSearchParams({ orderId: order.id })}
                        className={`flex w-full items-start gap-3 p-4 text-left transition-colors ${
                          isSelected
                            ? "border-l-4 border-[#5a32fa] bg-indigo-50/70"
                            : "hover:bg-slate-50/80"
                        }`}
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
                          <p className="mt-0.5 flex items-center gap-1 truncate text-xs font-medium text-slate-600">
                            <Package className="h-3 w-3 shrink-0 text-[#5a32fa]" />
                            {firstItem}
                          </p>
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
          </aside>

          {/* Right Panel: Active Conversation */}
          <section
            className={`flex flex-col bg-slate-50/40 ${
              activeThread ? "flex" : "hidden lg:flex"
            }`}
          >
            {activeThread ? (
              <div className="flex h-full flex-col">
                <div className="flex items-center gap-3 border-b border-slate-100 bg-white px-4 py-3.5">
                  <button
                    type="button"
                    onClick={() => setSearchParams({})}
                    className="rounded-full p-1.5 text-slate-600 transition-colors hover:bg-indigo-50 hover:text-[#5a32fa] lg:hidden"
                    aria-label="Back to chats"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-xs font-extrabold text-white">
                    {activeThread.otherPerson.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {activeThread.otherPerson}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {activeThread.order.deliveryLocation}
                    </p>
                  </div>
                  <StatusBadge status={activeThread.order.status} />
                </div>

                <div className="flex-1 p-3">
                  <ChatPanel
                    orderId={activeThread.order.id}
                    enabled={true}
                    currentName={session?.name}
                    hideOtpHint={activeThread.role === "supplier"}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-3xl bg-indigo-50 text-[#5a32fa]">
                  <MessageCircle className="h-8 w-8" />
                </div>
                <p className="text-base font-bold text-slate-800">
                  Your HelpKart Inbox
                </p>
                <p className="mt-1 max-w-xs text-xs text-slate-500">
                  Select a conversation on the left to coordinate pickup and
                  handover with your runner or consumer.
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
