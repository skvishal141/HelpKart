import { Check, CheckCheck, Reply, Send, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useChat } from "../../hooks/useChat";
import type { ChatMessageDto, MessageStatus } from "../../types/chat";
import { markChatRead } from "../../utils/chatUnread";
import { ErrorBanner } from "../common/ErrorBanner";

interface ChatPanelProps {
  orderId: string;
  enabled: boolean;
  currentName?: string;
  hideOtpHint?: boolean;
}

const REPLY_PREFIX = "[[REPLY:";
const REPLY_SUFFIX = "]]\n";

function parseReply(content: string): {
  replySender?: string;
  replyText?: string;
  body: string;
} {
  if (content.startsWith(REPLY_PREFIX)) {
    const endIdx = content.indexOf(REPLY_SUFFIX);
    if (endIdx !== -1) {
      const meta = content.slice(REPLY_PREFIX.length, endIdx);
      const sepIdx = meta.indexOf("|");
      if (sepIdx !== -1) {
        return {
          replySender: meta.slice(0, sepIdx),
          replyText: meta.slice(sepIdx + 1),
          body: content.slice(endIdx + REPLY_SUFFIX.length),
        };
      }
    }
  }
  return { body: content };
}

function formatMessageTime(timestamp?: string): string | null {
  if (!timestamp) return null;
  const parsed = new Date(timestamp);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function MessageTicks({ status }: { status?: MessageStatus }) {
  if (status === "SEEN") {
    return (
      <span
        className="inline-flex items-center rounded-full bg-white px-1 py-0.5 shadow-2xs"
        title="Seen"
        aria-label="Seen"
      >
        <CheckCheck className="h-3 w-3 text-[#5a32fa]" strokeWidth={2.75} />
      </span>
    );
  }
  if (status === "DELIVERED") {
    return (
      <span className="inline-flex items-center text-indigo-200" title="Delivered" aria-label="Delivered">
        <CheckCheck className="h-3.5 w-3.5" strokeWidth={2.25} />
      </span>
    );
  }
  return (
    <span className="inline-flex items-center text-indigo-200/85" title="Sent" aria-label="Sent">
      <Check className="h-3.5 w-3.5" strokeWidth={2.25} />
    </span>
  );
}

export function ChatPanel({ orderId, enabled, currentName, hideOtpHint }: ChatPanelProps) {
  const { messages, historyError, socketStatus, socketDetail, userError, sendMessage, reloadHistory } = useChat({
    orderId,
    enabled,
  });
  const [draft, setDraft] = useState("");
  const [replyingTo, setReplyingTo] = useState<{ sender: string; text: string } | null>(null);
  const touchStartX = useRef<number | null>(null);

  // Mark messages as read whenever this chat is open or receives new messages
  useEffect(() => {
    if (enabled) {
      markChatRead(orderId);
    }
  }, [enabled, orderId, messages.length]);

  if (!enabled) {
    return (
      <div className="rounded-3xl border border-stone-200 bg-white p-5 text-sm text-slate-500">
        Chat opens after a runner accepts the request and closes 24 hours after delivery or upon cancellation.
      </div>
    );
  }

  function startReply(message: ChatMessageDto) {
    const parsed = parseReply(message.content);
    const snippet = parsed.body.length > 60 ? `${parsed.body.slice(0, 60)}…` : parsed.body;
    setReplyingTo({
      sender: message.senderName ?? "Student",
      text: snippet,
    });
  }

  return (
    <section className="flex min-h-[440px] flex-col rounded-3xl border border-indigo-100 bg-white shadow-sm">
      <header className="border-b border-slate-100 px-5 py-3.5">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-slate-900">Order chat</h3>
          <span
            className={`text-[11px] font-semibold ${
              socketStatus === "connected" ? "text-emerald-600" : "text-slate-400"
            }`}
          >
            {socketStatus === "connected"
              ? "● Live"
              : socketStatus === "connecting"
                ? "Connecting…"
                : "Offline"}
          </span>
        </div>
        {hideOtpHint ? (
          <p className="mt-1 text-xs text-amber-700">Do not share a delivery OTP in this runner view.</p>
        ) : null}
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {historyError ? <ErrorBanner message={historyError} onRetry={() => void reloadHistory()} /> : null}
        {socketDetail ? <ErrorBanner message={socketDetail} /> : null}
        {userError ? <ErrorBanner message={userError} /> : null}

        {messages.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">
            No messages yet. Swipe right on any message to reply.
          </p>
        ) : (
          messages.map((message, index) => {
            const mine = Boolean(
              currentName &&
                message.senderName &&
                message.senderName.trim().toLowerCase() === currentName.trim().toLowerCase(),
            );
            const parsed = parseReply(message.content);
            const timeLabel = formatMessageTime(message.timestamp);

            return (
              <div
                key={message.id ?? `${message.timestamp ?? "msg"}-${index}`}
                className={`group flex items-center gap-1.5 ${mine ? "justify-end" : "justify-start"}`}
                onTouchStart={(e) => {
                  touchStartX.current = e.touches[0].clientX;
                }}
                onTouchEnd={(e) => {
                  if (touchStartX.current === null) return;
                  const deltaX = e.changedTouches[0].clientX - touchStartX.current;
                  touchStartX.current = null;
                  if (deltaX > 45) {
                    startReply(message);
                  }
                }}
              >
                {mine && (
                  <button
                    type="button"
                    onClick={() => startReply(message)}
                    className="rounded-full p-1 text-slate-300 opacity-0 transition-opacity hover:bg-slate-100 hover:text-[#5a32fa] group-hover:opacity-100"
                    aria-label="Reply to message"
                  >
                    <Reply className="h-3.5 w-3.5" />
                  </button>
                )}

                <div
                  className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm shadow-xs ${
                    mine
                      ? "rounded-br-sm bg-[#5a32fa] text-white"
                      : "rounded-bl-sm bg-slate-100 text-slate-900"
                  }`}
                >
                  <p className={`text-[10px] font-bold ${mine ? "text-indigo-200" : "text-[#5a32fa]"}`}>
                    {message.senderName ?? "Student"}
                  </p>

                  {parsed.replyText ? (
                    <div
                      className={`mt-1 mb-1.5 rounded-xl border-l-4 px-2.5 py-1.5 text-xs ${
                        mine
                          ? "border-white/70 bg-white/15 text-indigo-50"
                          : "border-[#5a32fa] bg-white text-slate-600"
                      }`}
                    >
                      <p className="font-bold opacity-90">{parsed.replySender}</p>
                      <p className="truncate opacity-85">{parsed.replyText}</p>
                    </div>
                  ) : null}

                  <p className="mt-0.5 break-words">{parsed.body}</p>

                  <div className="mt-1 flex items-center justify-end gap-1.5">
                    {timeLabel ? (
                      <span
                        className={`text-[10px] ${
                          mine ? "text-indigo-200/90" : "text-slate-400"
                        }`}
                      >
                        {timeLabel}
                      </span>
                    ) : null}
                    {mine ? <MessageTicks status={message.status} /> : null}
                  </div>
                </div>

                {!mine && (
                  <button
                    type="button"
                    onClick={() => startReply(message)}
                    className="rounded-full p-1 text-slate-300 opacity-0 transition-opacity hover:bg-slate-100 hover:text-[#5a32fa] group-hover:opacity-100"
                    aria-label="Reply to message"
                  >
                    <Reply className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* WhatsApp-style Reply Preview Bar */}
      {replyingTo ? (
        <div className="flex items-center justify-between gap-2 border-t border-indigo-100 bg-indigo-50/70 px-4 py-2">
          <div className="min-w-0 border-l-4 border-[#5a32fa] pl-2.5">
            <p className="text-[11px] font-bold text-[#5a32fa]">
              Replying to {replyingTo.sender}
            </p>
            <p className="truncate text-xs text-slate-600">{replyingTo.text}</p>
          </div>
          <button
            type="button"
            onClick={() => setReplyingTo(null)}
            className="rounded-full p-1 text-slate-400 hover:bg-white hover:text-slate-700"
            aria-label="Cancel reply"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <form
        className="flex gap-2 border-t border-slate-100 p-3.5"
        onSubmit={(event) => {
          event.preventDefault();
          const content = draft.trim();
          if (!content) return;
          const finalPayload = replyingTo
            ? `${REPLY_PREFIX}${replyingTo.sender}|${replyingTo.text}${REPLY_SUFFIX}${content}`
            : content;
          sendMessage(finalPayload);
          setDraft("");
          setReplyingTo(null);
        }}
      >
        <label htmlFor="chat-draft" className="sr-only">
          Message
        </label>
        <input
          id="chat-draft"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={replyingTo ? `Reply to ${replyingTo.sender}...` : "Send a message"}
          className="flex-1 rounded-full border border-slate-200 px-4 py-2 text-sm outline-none focus:border-[#5a32fa]"
        />
        <button
          type="submit"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#5a32fa] text-white shadow-sm transition-transform active:scale-95"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}
