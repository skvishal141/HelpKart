import { useState, type FormEvent } from "react";
import { ChevronRight, MessageSquare, Send } from "lucide-react";

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "https://helpkart-1.onrender.com"
).replace(/\/+$/, "");

export function FeedbackDrawerItem({ token }: { token: string | null }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const text = message.trim();
    if (text.length < 5 || text.length > 1000) {
      setError("Enter between 5 and 1000 characters.");
      return;
    }
    if (!token) {
      setError("Please log in to send feedback.");
      return;
    }
    try {
      setBusy(true);
      setError(null);
      setNotice(null);
      const res = await fetch(`${API_BASE}/api/feedback`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: text }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: string };
      if (!res.ok) throw new Error(data.message || "Could not send feedback.");
      setMessage("");
      setNotice(data.message || "Thank you! Your feedback has been sent.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send feedback.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div onClick={(e) => e.stopPropagation()} className="w-full">
      <button
        type="button"
        data-no-zoom
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => !v);
          setError(null);
          setNotice(null);
        }}
        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-slate-50"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
          <MessageSquare className="h-4 w-4" />
        </span>
        <span className="flex-1 text-sm font-semibold text-slate-800">
          Feedback &amp; Review
        </span>
        <ChevronRight
          className={`h-4 w-4 text-slate-400 transition-transform duration-200 ${
            open ? "rotate-90" : ""
          }`}
        />
      </button>

      {open ? (
        <form
          onSubmit={handleSubmit}
          className="mx-2 mb-2 mt-1 rounded-xl border border-slate-200 bg-slate-50/80 p-3"
        >
          <p className="text-[11px] font-medium text-slate-500">
            Plain text only — sent directly to the HelpKart team.
          </p>
          {error ? (
            <div className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold text-rose-700">
              {error}
            </div>
          ) : null}
          {notice ? (
            <div className="mt-2 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-800">
              {notice}
            </div>
          ) : null}
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={1000}
            rows={3}
            placeholder="Write a review, bug, or suggestion..."
            className="mt-2 w-full resize-none rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-900 focus:border-[#5a32fa] focus:outline-none"
          />
          <div className="mt-2 flex items-center justify-between">
            <span className="text-[10px] font-semibold text-slate-400">
              {message.length}/1000
            </span>
            <button
              type="submit"
              data-no-zoom
              disabled={busy || message.trim().length < 5}
              className="inline-flex items-center gap-1 rounded-lg bg-[#5a32fa] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#4822e0] disabled:opacity-50"
            >
              <Send className="h-3 w-3" />
              {busy ? "Sending…" : "Send"}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
