import { Send } from "lucide-react";
import { useState } from "react";
import { useChat } from "../../hooks/useChat";
import { ErrorBanner } from "../common/ErrorBanner";

interface ChatPanelProps {
  orderId: string;
  enabled: boolean;
  currentName?: string;
  hideOtpHint?: boolean;
}

export function ChatPanel({ orderId, enabled, currentName, hideOtpHint }: ChatPanelProps) {
  const { messages, historyError, socketStatus, socketDetail, userError, sendMessage, reloadHistory } = useChat({
    orderId,
    enabled,
  });
  const [draft, setDraft] = useState("");

  if (!enabled) {
    return (
      <div className="rounded-3xl border border-stone-200 bg-white p-5 text-sm text-ink-500">
        Chat opens after a runner accepts the request. It stays open through purchase and for 24 hours after delivery.
      </div>
    );
  }

  return (
    <section className="flex min-h-[420px] flex-col rounded-3xl border border-stone-200 bg-white">
      <header className="border-b border-stone-100 px-5 py-4">
        <h3 className="font-display text-xl">Order chat</h3>
        <p className="text-xs text-ink-500">
          {socketStatus === "connected"
            ? "Live connection active"
            : socketStatus === "connecting"
              ? "Connecting to live chat…"
              : "Live socket unavailable — REST history still loads"}
        </p>
        {hideOtpHint ? (
          <p className="mt-2 text-xs text-amber-800">Do not share a delivery OTP in this runner view.</p>
        ) : null}
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
        {historyError ? <ErrorBanner message={historyError} onRetry={() => void reloadHistory()} /> : null}
        {socketDetail ? <ErrorBanner message={socketDetail} /> : null}
        {userError ? <ErrorBanner message={userError} /> : null}
        {messages.length === 0 ? (
          <p className="text-sm text-ink-500">No messages yet. Keep coordination in this thread.</p>
        ) : (
          messages.map((message, index) => {
            const mine = Boolean(currentName && message.senderName === currentName);
            return (
              <div key={`${message.timestamp ?? "msg"}-${index}`} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${mine ? "bg-campus-600 text-white" : "bg-stone-100 text-ink-900"}`}>
                  <p className="text-[11px] opacity-80">{message.senderName ?? "Student"}</p>
                  <p className="mt-1">{message.content}</p>
                </div>
              </div>
            );
          })
        )}
      </div>
      <form
        className="flex gap-2 border-t border-stone-100 p-4"
        onSubmit={(event) => {
          event.preventDefault();
          const content = draft.trim();
          if (!content) return;
          sendMessage(content);
          setDraft("");
        }}
      >
        <label htmlFor="chat-draft" className="sr-only">
          Message
        </label>
        <input
          id="chat-draft"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Send a message"
          className="flex-1 rounded-full border border-stone-200 px-4 py-2 text-sm outline-none focus:border-campus-500"
        />
        <button
          type="submit"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-campus-600 text-white"
          aria-label="Send message"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}
