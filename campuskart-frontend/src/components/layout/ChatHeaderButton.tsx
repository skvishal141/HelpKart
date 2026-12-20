import { useCallback, useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { getChatHistory } from "../../api/chatApi";
import { getMyDeliveries, getMyRequests } from "../../api/ordersApi";
import { useAuth } from "../../hooks/useAuth";
import { CHAT_READ_EVENT, countUnreadMessages } from "../../utils/chatUnread";
import { canOpenChat } from "../../utils/status";

export function ChatHeaderButton() {
  const { session } = useAuth();
  const [totalUnread, setTotalUnread] = useState(0);

  const fetchUnread = useCallback(async (isActive: () => boolean) => {
    try {
      const [reqs, dels] = await Promise.all([
        getMyRequests(),
        getMyDeliveries(),
      ]);
      const activeOrderIds = [
        ...reqs
          .filter((o) => canOpenChat(o.status) && o.supplierName)
          .map((o) => o.id),
        ...dels.filter((o) => canOpenChat(o.status)).map((o) => o.id),
      ];

      const counts = await Promise.all(
        activeOrderIds.map(async (id) => {
          try {
            const history = await getChatHistory(id);
            return countUnreadMessages(id, history, session?.name);
          } catch {
            return 0;
          }
        }),
      );

      if (isActive()) {
        setTotalUnread(counts.reduce((sum, n) => sum + n, 0));
      }
    } catch {
      // Ignore unread fetch errors
    }
  }, [session?.name]);

  useEffect(() => {
    let active = true;
    const isActive = () => active;

    void fetchUnread(isActive);

    const onUpdate = () => {
      void fetchUnread(isActive);
    };

    window.addEventListener(CHAT_READ_EVENT, onUpdate);
    window.addEventListener("storage", onUpdate);

    return () => {
      active = false;
      window.removeEventListener(CHAT_READ_EVENT, onUpdate);
      window.removeEventListener("storage", onUpdate);
    };
  }, [fetchUnread]);

  return (
    <Link
      to="/app/chats"
      aria-label="Open messages"
      className="relative flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-100 bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
    >
      <MessageCircle className="h-5 w-5" />
      {totalUnread > 0 ? (
        <span className="absolute -top-1 -right-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-red-500 px-1 text-[10px] font-extrabold text-white">
          {totalUnread > 99 ? "99+" : totalUnread}
        </span>
      ) : null}
    </Link>
  );
}
