import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  Clock,
  History,
  MapPin,
  Menu,
  Package,
  Search,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Truck,
  X,
  XCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import { getMyDeliveries, getMyRequests } from "../api/ordersApi";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { Spinner } from "../components/common/Spinner";
import { ChatHeaderButton } from "../components/layout/ChatHeaderButton";
import { SlideMenu } from "../components/layout/SlideMenu";
import type { OrderResponse, OrderStatus } from "../types/order";
import { getErrorMessage } from "../utils/errors";
import { formatInr, roundMoney } from "../utils/money";
import { classifyOrder } from "../utils/orderCategory";
import { formatTimestamp } from "../utils/status";

type HistoryFilter = "ALL" | "DELIVERED" | "CANCELLED" | "ACTIVE";

interface ActivityEntry {
  order: OrderResponse;
  kind: "REQUEST" | "RUN";
  buyFromPlace: string;
  note: string | null;
}

const DISMISSED_KEY = "helpkart.history.dismissed";
const LONG_PRESS_MS = 550;

function loadDismissedIds(): Set<string> {
  try {
    const raw = localStorage.getItem(DISMISSED_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as string[];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveDismissedIds(ids: Set<string>): void {
  try {
    localStorage.setItem(DISMISSED_KEY, JSON.stringify([...ids]));
  } catch {
    // Ignore storage quota errors
  }
}

function parseBuyFrom(rawLocation: string): { place: string; note: string | null } {
  const marker = " — Note: ";
  const idx = rawLocation.indexOf(marker);
  if (idx === -1) {
    return { place: rawLocation.trim() || "Campus store", note: null };
  }
  return {
    place: rawLocation.slice(0, idx).trim() || "Campus store",
    note: rawLocation.slice(idx + marker.length).trim() || null,
  };
}

function getTitle(order: OrderResponse): string {
  if (!order.items || order.items.length === 0) return "Campus errand";
  const first = order.items[0].productName;
  const match = first.match(/\(([^)]+)\)\s*$/);
  if (match?.[1]) return match[1];
  if (order.items.length === 1) return first;
  return `${first} +${order.items.length - 1} more`;
}

function statusPill(status: OrderStatus): { label: string; cls: string; Icon: typeof Clock } {
  switch (status) {
    case "DELIVERED":
      return {
        label: "Delivered",
        cls: "bg-emerald-100 text-emerald-800 border border-emerald-200",
        Icon: CheckCircle2,
      };
    case "CANCELLED":
      return {
        label: "Cancelled",
        cls: "bg-slate-200 text-slate-700 border border-slate-300",
        Icon: XCircle,
      };
    case "PURCHASED":
      return {
        label: "Purchased",
        cls: "bg-orange-100 text-orange-800 border border-orange-200",
        Icon: ShoppingBag,
      };
    case "ACCEPTED":
      return {
        label: "Accepted",
        cls: "bg-indigo-100 text-[#5a32fa] border border-indigo-200",
        Icon: Truck,
      };
    default:
      return {
        label: "Pending",
        cls: "bg-amber-100 text-amber-800 border border-amber-200",
        Icon: Clock,
      };
  }
}

export function HistoryPage() {
  const [entries, setEntries] = useState<ActivityEntry[]>([]);
  const [dismissedIds, setDismissedIds] = useState<Set<string>>(() => loadDismissedIds());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<HistoryFilter>("ALL");
  const [placeQuery, setPlaceQuery] = useState("");
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Press-and-hold delete state
  const [deleteCandidate, setDeleteCandidate] = useState<ActivityEntry | null>(null);
  const pressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [reqs, runs] = await Promise.all([
        getMyRequests().catch(() => [] as OrderResponse[]),
        getMyDeliveries().catch(() => [] as OrderResponse[]),
      ]);

      const merged: ActivityEntry[] = [
        ...reqs.map((order) => {
          const { place, note } = parseBuyFrom(order.deliveryLocation);
          return { order, kind: "REQUEST" as const, buyFromPlace: place, note };
        }),
        ...runs.map((order) => {
          const { place, note } = parseBuyFrom(order.deliveryLocation);
          return { order, kind: "RUN" as const, buyFromPlace: place, note };
        }),
      ].sort(
        (a, b) =>
          new Date(b.order.createdAt).getTime() - new Date(a.order.createdAt).getTime(),
      );

      setEntries(merged);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load activity history."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    return () => {
      if (pressTimerRef.current !== null) {
        window.clearTimeout(pressTimerRef.current);
      }
    };
  }, []);

  const visibleEntries = useMemo(() => {
    const q = placeQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (dismissedIds.has(entry.order.id)) return false;

      if (filter === "DELIVERED" && entry.order.status !== "DELIVERED") return false;
      if (filter === "CANCELLED" && entry.order.status !== "CANCELLED") return false;
      if (
        filter === "ACTIVE" &&
        (entry.order.status === "DELIVERED" || entry.order.status === "CANCELLED")
      ) {
        return false;
      }

      if (!q) return true;
      const itemsMatch = entry.order.items?.some((i) =>
        i.productName.toLowerCase().includes(q),
      );
      return (
        entry.buyFromPlace.toLowerCase().includes(q) ||
        Boolean(entry.note && entry.note.toLowerCase().includes(q)) ||
        Boolean(itemsMatch)
      );
    });
  }, [entries, dismissedIds, filter, placeQuery]);

  function clearPressTimer() {
    if (pressTimerRef.current !== null) {
      window.clearTimeout(pressTimerRef.current);
      pressTimerRef.current = null;
    }
  }

  function handlePointerDown(entry: ActivityEntry) {
    longPressTriggeredRef.current = false;
    clearPressTimer();
    pressTimerRef.current = window.setTimeout(() => {
      longPressTriggeredRef.current = true;
      setDeleteCandidate(entry);
    }, LONG_PRESS_MS);
  }

  function handleConfirmDelete() {
    if (!deleteCandidate) return;
    const next = new Set(dismissedIds);
    next.add(deleteCandidate.order.id);
    setDismissedIds(next);
    saveDismissedIds(next);
    setDeleteCandidate(null);
  }

  function handleExitDeletePopup() {
    setDeleteCandidate(null);
  }

  const counts = useMemo(() => {
    const activePool = entries.filter((e) => !dismissedIds.has(e.order.id));
    return {
      all: activePool.length,
      delivered: activePool.filter((e) => e.order.status === "DELIVERED").length,
      cancelled: activePool.filter((e) => e.order.status === "CANCELLED").length,
      active: activePool.filter(
        (e) => e.order.status !== "DELIVERED" && e.order.status !== "CANCELLED",
      ).length,
    };
  }, [entries, dismissedIds]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/70 via-[#FAF9F7] to-slate-50 pb-28">
      <SlideMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />

      {/* Header matching HelpKart theme */}
      <header className="sticky top-0 z-20 flex items-center justify-between bg-[#FAF9F7]/90 px-4 py-4 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsMenuOpen(true)}
            aria-label="Open menu"
            className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-100 bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#5a32fa] text-white shadow-sm">
              <ShoppingCart className="h-4 w-4" />
            </div>
            <span className="text-xl font-black tracking-tight text-slate-900">
              Help<span className="text-[#5a32fa]">Kart</span>
            </span>
          </div>
        </div>

        <ChatHeaderButton />
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 pt-1">
        {/* Title */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-100 text-[#5a32fa]">
                <History className="h-5 w-5" />
              </div>
              <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-slate-900">
                Activity History
              </h1>
            </div>
            <p className="mt-1 text-[13.5px] font-medium text-slate-500">
              Press and hold any request or run to delete.
            </p>
          </div>
        </div>

        {/* Search bar according to Buy from places */}
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={placeQuery}
            onChange={(e) => setPlaceQuery(e.target.value)}
            placeholder="Search buy from places (e.g. Hostel, Canteen, Market)..."
            aria-label="Search buy from places"
            className="w-full rounded-2xl border border-indigo-100 bg-white py-3 pr-10 pl-10 text-xs font-semibold text-slate-800 shadow-xs placeholder:text-slate-400 focus:border-[#5a32fa] focus:outline-none"
          />
          {placeQuery ? (
            <button
              type="button"
              onClick={() => setPlaceQuery("")}
              aria-label="Clear place search"
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        {/* Filter pills */}
        <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1">
          {(
            [
              { key: "ALL", label: "All", count: counts.all },
              { key: "DELIVERED", label: "Delivered", count: counts.delivered },
              { key: "CANCELLED", label: "Cancelled", count: counts.cancelled },
              { key: "ACTIVE", label: "Active", count: counts.active },
            ] as const
          ).map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition-all ${
                  active
                    ? "bg-[#5a32fa] text-white shadow-sm shadow-indigo-200"
                    : "border border-slate-200/80 bg-white text-slate-700 hover:border-indigo-200"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                    active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="py-12">
            <Spinner label="Loading activity history" />
          </div>
        ) : error ? (
          <ErrorBanner message={error} onRetry={() => void load()} />
        ) : visibleEntries.length === 0 ? (
          <div className="rounded-[1.75rem] border border-indigo-100/80 bg-white p-10 text-center shadow-[0_8px_26px_rgba(15,23,42,0.04)]">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-3xl bg-indigo-50 text-[#5a32fa]">
              <Package className="h-7 w-7" />
            </div>
            <p className="text-sm font-extrabold text-slate-900">
              No matching activities
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {placeQuery
                ? `No requests or runs found for "${placeQuery}".`
                : "Your completed and cancelled orders will appear here."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleEntries.map((entry) => {
              const { order, kind, buyFromPlace, note } = entry;
              const { primary } = classifyOrder(order);
              const badge = statusPill(order.status);
              const BadgeIcon = badge.Icon;
              const totalFee = roundMoney(
                (order.supplierDeliveryFee ?? 0) + (order.appCommission ?? 0),
              );
              const totalAmount = roundMoney(order.expectedTotalAmount + totalFee);
              const isSelected = deleteCandidate?.order.id === order.id;

              return (
                <article
                  key={`${kind}-${order.id}`}
                  onPointerDown={() => handlePointerDown(entry)}
                  onPointerUp={clearPressTimer}
                  onPointerLeave={clearPressTimer}
                  onPointerCancel={clearPressTimer}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setDeleteCandidate(entry);
                  }}
                  className={`select-none rounded-[1.5rem] border p-4 shadow-[0_8px_24px_rgba(15,23,42,0.04)] transition-all ${
                    isSelected
                      ? "border-rose-300 bg-rose-50/80 ring-2 ring-rose-200"
                      : `${primary.cardBorder} ${primary.cardBg}`
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-extrabold text-[#5a32fa] shadow-2xs">
                          {kind === "RUN" ? "My Run" : "My Request"}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500">
                          {formatTimestamp(order.createdAt)}
                        </span>
                      </div>
                      <h2 className="mt-1.5 truncate text-[16px] font-extrabold text-slate-900">
                        {getTitle(order)}
                      </h2>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${badge.cls}`}
                    >
                      <BadgeIcon className="h-3 w-3 stroke-[2.5]" />
                      {badge.label}
                    </span>
                  </div>

                  {/* Buy from place */}
                  <div className="mt-3 flex items-center gap-2 rounded-2xl bg-white/90 px-3 py-2 text-xs font-semibold text-slate-700">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#5a32fa]" />
                    <span className="truncate">
                      <strong className="font-extrabold text-slate-900">Buy from:</strong>{" "}
                      {buyFromPlace}
                    </span>
                  </div>

                  {note ? (
                    <p className="mt-2 truncate text-[11px] font-medium text-slate-500">
                      Note: {note}
                    </p>
                  ) : null}

                  <div className="mt-3 flex items-center justify-between border-t border-slate-200/60 pt-3">
                    <span className="text-base font-black text-slate-900">
                      {formatInr(totalAmount)}
                    </span>
                    <Link
                      to={`/app/orders/${order.id}?view=${
                        kind === "RUN" ? "supplier" : "consumer"
                      }`}
                      onClick={(e) => {
                        if (longPressTriggeredRef.current) {
                          e.preventDefault();
                          longPressTriggeredRef.current = false;
                        }
                      }}
                      className="rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#5a32fa] shadow-2xs transition-colors hover:bg-indigo-50"
                    >
                      View Order
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Press-and-Hold Delete Popup with Exit (×) Button */}
      {deleteCandidate ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-5 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Delete activity"
        >
          <div className="relative w-full max-w-sm rounded-[1.8rem] bg-white p-6 text-center shadow-2xl">
            <button
              type="button"
              onClick={handleExitDeletePopup}
              aria-label="Exit deletion"
              className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200 hover:text-slate-900"
            >
              <X className="h-4 w-4 stroke-[2.5]" />
            </button>

            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <Trash2 className="h-7 w-7 stroke-[2.2]" />
            </div>

            <h3 className="mt-4 text-xl font-extrabold text-slate-900">
              Delete this activity?
            </h3>
            <p className="mt-1.5 text-xs font-semibold text-slate-600">
              {getTitle(deleteCandidate.order)} • {deleteCandidate.buyFromPlace}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Remove this item from your Activity History. Tap the cross button to
              exit deletion.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleExitDeletePopup}
                className="rounded-full border border-slate-200 bg-white py-3 text-xs font-extrabold text-slate-700 transition-colors hover:bg-slate-50"
              >
                Keep
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="rounded-full bg-rose-600 py-3 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-rose-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
