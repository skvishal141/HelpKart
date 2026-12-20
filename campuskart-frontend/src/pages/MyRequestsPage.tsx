import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  Info,
  Menu,
  Plus,
  Repeat,
  ShoppingBag,
  ShoppingCart,
  Star,
  Truck,
  XCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import { cancelOrder, getMyDeliveries, getMyRequests } from "../api/ordersApi";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { Spinner } from "../components/common/Spinner";
import { ChatHeaderButton } from "../components/layout/ChatHeaderButton";
import { SlideMenu } from "../components/layout/SlideMenu";
import type { OrderResponse, OrderStatus } from "../types/order";
import { getErrorMessage } from "../utils/errors";
import { formatInr, roundMoney } from "../utils/money";
import { CATEGORY_THEMES, classifyItemName, classifyOrder } from "../utils/orderCategory";
import { formatTimestamp } from "../utils/status";

type PageMode = "REQUESTS" | "RUNS";
type FilterTab = "ALL" | "PENDING" | "ACCEPTED" | "PURCHASED" | "DELIVERED" | "CANCELLED";

const STEPPER_STAGES: Array<{ key: Exclude<OrderStatus, "CANCELLED">; label: string }> = [
  { key: "PENDING_ACCEPTANCE", label: "Placed" },
  { key: "ACCEPTED", label: "Accepted" },
  { key: "PURCHASED", label: "Purchased" },
  { key: "DELIVERED", label: "Delivered" },
];

const STATUS_BADGE_META: Record<
  OrderStatus,
  { label: string; badgeClass: string; icon: typeof Clock }
> = {
  PENDING_ACCEPTANCE: {
    label: "Pending",
    badgeClass: "bg-amber-100/90 text-amber-800 border border-amber-200/80",
    icon: Clock,
  },
  ACCEPTED: {
    label: "Accepted",
    badgeClass: "bg-indigo-100/90 text-[#5a32fa] border border-indigo-200/80",
    icon: CheckCircle2,
  },
  PURCHASED: {
    label: "Purchased",
    badgeClass: "bg-orange-100/90 text-orange-800 border border-orange-200/80",
    icon: ShoppingBag,
  },
  DELIVERED: {
    label: "Delivered",
    badgeClass: "bg-emerald-100/90 text-emerald-800 border border-emerald-200/80",
    icon: CheckCircle2,
  },
  CANCELLED: {
    label: "Cancelled",
    badgeClass: "bg-slate-200/80 text-slate-600 border border-slate-300/70",
    icon: XCircle,
  },
};

function getInitials(name?: string | null): string {
  if (!name) return "HK";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getRequestTitle(order: OrderResponse): string {
  if (!order.items || order.items.length === 0) return "Campus errand request";
  const firstRaw = order.items[0].productName;
  const titleMatch = firstRaw.match(/\(([^)]+)\)\s*$/);
  if (titleMatch?.[1]) {
    return titleMatch[1];
  }
  if (order.items.length === 1) {
    return firstRaw;
  }
  if (order.items.length === 2) {
    return `${firstRaw} and ${order.items[1].productName}`;
  }
  return `${firstRaw}, ${order.items[1].productName} +${order.items.length - 2} more`;
}

function cleanItemDisplayName(productName: string): string {
  return productName.replace(/\s*\([^)]+\)\s*$/, "").trim();
}

function extractLocationAndInstructions(rawLocation: string): {
  location: string;
  instructions: string | null;
} {
  const marker = " — Note: ";
  const idx = rawLocation.indexOf(marker);
  if (idx === -1) {
    return { location: rawLocation, instructions: null };
  }
  return {
    location: rawLocation.slice(0, idx),
    instructions: rawLocation.slice(idx + marker.length).trim() || null,
  };
}

export function MyRequestsPage() {
  const [mode, setMode] = useState<PageMode>("REQUESTS");
  const [requests, setRequests] = useState<OrderResponse[]>([]);
  const [runs, setRuns] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<FilterTab>("ALL");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const [cancelTarget, setCancelTarget] = useState<OrderResponse | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [reqData, runData] = await Promise.all([
        getMyRequests(),
        getMyDeliveries().catch(() => [] as OrderResponse[]),
      ]);
      const sortDesc = (items: OrderResponse[]) =>
        [...items].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
      setRequests(sortDesc(reqData));
      setRuns(sortDesc(runData));
    } catch (err) {
      setError(getErrorMessage(err, "Could not load your orders."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const isRunsMode = mode === "RUNS";
  const viewerParam = isRunsMode ? "supplier" : "consumer";
  const orders = isRunsMode ? runs : requests;

  // Non-cancelled orders only (default view, counters, and active runs count)
  const nonCancelledOrders = useMemo(
    () => orders.filter((o) => o.status !== "CANCELLED"),
    [orders],
  );

  const activeRunsCount = useMemo(
    () => runs.filter((o) => o.status !== "CANCELLED").length,
    [runs],
  );

  const cancelledCount = useMemo(
    () => orders.filter((o) => o.status === "CANCELLED").length,
    [orders],
  );

  function toggleMode() {
    setActiveTab("ALL");
    setMode((prev) => (prev === "REQUESTS" ? "RUNS" : "REQUESTS"));
  }

  const stats = useMemo(() => {
    const total = nonCancelledOrders.length;
    const active = nonCancelledOrders.filter(
      (o) =>
        o.status === "PENDING_ACCEPTANCE" ||
        o.status === "ACCEPTED" ||
        o.status === "PURCHASED",
    ).length;
    const completed = nonCancelledOrders.filter((o) => o.status === "DELIVERED").length;
    return { total, active, completed };
  }, [nonCancelledOrders]);

  const filteredOrders = useMemo(() => {
    switch (activeTab) {
      case "PENDING":
        return nonCancelledOrders.filter((o) => o.status === "PENDING_ACCEPTANCE");
      case "ACCEPTED":
        return nonCancelledOrders.filter((o) => o.status === "ACCEPTED");
      case "PURCHASED":
        return nonCancelledOrders.filter((o) => o.status === "PURCHASED");
      case "DELIVERED":
        return nonCancelledOrders.filter((o) => o.status === "DELIVERED");
      case "CANCELLED":
        return orders.filter((o) => o.status === "CANCELLED");
      default:
        return nonCancelledOrders;
    }
  }, [orders, nonCancelledOrders, activeTab]);

  function toggleExpand(orderId: string) {
    setExpandedIds((prev) => ({ ...prev, [orderId]: !prev[orderId] }));
  }

  async function handleConfirmCancel() {
    if (!cancelTarget) return;
    try {
      setCancelling(true);
      setCancelError(null);
      await cancelOrder(cancelTarget.id, {
        reason: "Cancelled by requester before purchase",
      });
      setCancelTarget(null);
      await load();
    } catch (err) {
      setCancelError(getErrorMessage(err, "Could not cancel this request."));
    } finally {
      setCancelling(false);
    }
  }

  const filterPills: Array<{
    key: FilterTab;
    label: string;
    dotColor?: string;
    count?: number;
  }> = [
    { key: "ALL", label: "All", count: stats.total },
    { key: "PENDING", label: "Pending", dotColor: "#d97706" },
    { key: "ACCEPTED", label: "Accepted", dotColor: "#5a32fa" },
    { key: "PURCHASED", label: "Purchased", dotColor: "#ea580c" },
    { key: "DELIVERED", label: "Delivered", dotColor: "#16a34a" },
    { key: "CANCELLED", label: "Cancelled", dotColor: "#64748b", count: cancelledCount },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/70 via-[#FAF9F7] to-slate-50 pb-28">
      <SlideMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />

      {/* Top Brand Header (HelpKart) */}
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

      <main className="mx-auto max-w-2xl px-4 pt-1">
        {/* Title, Flip Toggle & Mode Action */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-slate-900">
              {isRunsMode ? "My Runs" : "My Requests"}
            </h1>
            <p className="mt-0.5 text-[13.5px] font-medium text-slate-500">
              {isRunsMode
                ? "Active deliveries you’ve accepted and completed."
                : "Active requests you’ve placed."}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={toggleMode}
              title={isRunsMode ? "Flip to My Requests" : "Flip to My Runs"}
              className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-white px-3.5 py-2 text-xs font-extrabold text-[#5a32fa] shadow-sm transition-colors hover:bg-indigo-50"
            >
              <Repeat className="h-3.5 w-3.5 stroke-[2.5]" />
              {isRunsMode ? "Requests" : "My Runs"}
              {!isRunsMode && activeRunsCount > 0 && (
                <span className="rounded-full bg-indigo-100 px-1.5 py-0.5 text-[10px] font-black text-[#5a32fa]">
                  {activeRunsCount}
                </span>
              )}
            </button>
            <Link
              to={isRunsMode ? "/app/available" : "/app/create"}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#5a32fa] px-3.5 py-2 text-xs font-bold text-white shadow-sm shadow-indigo-200 transition-colors hover:bg-[#4822e0]"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" /> {isRunsMode ? "Accept" : "New"}
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="mt-10">
            <Spinner label={isRunsMode ? "Loading your runs" : "Loading your requests"} />
          </div>
        ) : error ? (
          <div className="mt-6">
            <ErrorBanner message={error} onRetry={() => void load()} />
          </div>
        ) : nonCancelledOrders.length === 0 && activeTab !== "CANCELLED" ? (
          /* Infographic Empty State */
          <div className="mt-12 flex flex-col items-center px-4 text-center">
            <div className="relative flex h-44 w-44 items-center justify-center rounded-full bg-indigo-100/60">
              <span className="absolute left-3 top-6 h-7 w-7 -rotate-12 rounded-xl bg-emerald-200/80" />
              <span className="absolute right-3 top-5 h-7 w-7 rotate-12 rounded-xl bg-violet-200/90" />
              <span className="absolute bottom-7 left-4 h-5 w-5 rounded-full bg-sky-200/90" />
              <span className="absolute bottom-6 right-4 h-6 w-6 rounded-full bg-teal-200/80" />

              <div className="flex h-24 w-20 flex-col items-center justify-center rounded-3xl bg-[#5a32fa] text-white shadow-lg shadow-indigo-200">
                {isRunsMode ? (
                  <Truck className="h-10 w-10 stroke-[2.2]" />
                ) : (
                  <ShoppingBag className="h-10 w-10 stroke-[2.2]" />
                )}
              </div>
              <div className="absolute -bottom-1 h-3 w-32 border-b-2 border-dashed border-indigo-200" />
            </div>

            <h2 className="mt-6 text-2xl font-extrabold tracking-tight text-slate-900">
              {isRunsMode ? "No active runs yet" : "No active requests"}
            </h2>
            <p className="mt-2 max-w-xs text-sm font-medium leading-relaxed text-slate-500">
              {isRunsMode
                ? "Accept an open request to track your deliveries here."
                : "Your next request is just a few taps away."}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={isRunsMode ? "/app/available" : "/app/create"}
                className="inline-flex items-center gap-2 rounded-full bg-[#5a32fa] px-7 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-indigo-200 transition-transform hover:bg-[#4822e0] active:scale-95"
              >
                {isRunsMode ? (
                  <>
                    <Truck className="h-4 w-4 stroke-[2.5]" />
                    Browse Open Orders
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4 stroke-[2.8]" />
                    Place a Request
                  </>
                )}
              </Link>
              {cancelledCount > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab("CANCELLED")}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-5 py-3.5 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
                >
                  View Cancelled ({cancelledCount})
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* 3 Summary Stat Cards (Active-only Total, Active, Completed) */}
            <div className="mt-5 grid grid-cols-3 gap-3">
              <div className="rounded-[1.35rem] border border-slate-100 bg-white p-3.5 shadow-[0_6px_20px_rgba(15,23,42,0.03)]">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                  <FileText className="h-3.5 w-3.5" />
                </div>
                <p className="mt-2.5 text-2xl font-black tracking-tight text-slate-900">
                  {stats.total}
                </p>
                <p className="text-[11px] font-semibold text-slate-400">Total</p>
              </div>

              <div className="rounded-[1.35rem] border border-slate-100 bg-white p-3.5 shadow-[0_6px_20px_rgba(15,23,42,0.03)]">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-[#5a32fa]">
                  <Truck className="h-3.5 w-3.5" />
                </div>
                <p className="mt-2.5 text-2xl font-black tracking-tight text-slate-900">
                  {stats.active}
                </p>
                <p className="text-[11px] font-semibold text-slate-400">Active</p>
              </div>

              <div className="rounded-[1.35rem] border border-slate-100 bg-white p-3.5 shadow-[0_6px_20px_rgba(15,23,42,0.03)]">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </div>
                <p className="mt-2.5 text-2xl font-black tracking-tight text-slate-900">
                  {stats.completed}
                </p>
                <p className="text-[11px] font-semibold text-slate-400">Completed</p>
              </div>
            </div>

            {/* Horizontal Status Filter Pills */}
            <div className="no-scrollbar -mx-4 mt-4 flex items-center gap-2 overflow-x-auto px-4 pb-1">
              {filterPills.map((pill) => {
                const isSelected = activeTab === pill.key;
                return (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setActiveTab(pill.key)}
                    className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold transition-all ${
                      isSelected
                        ? "bg-[#5a32fa] text-white shadow-sm shadow-indigo-200"
                        : "border border-slate-200/80 bg-white text-slate-700 hover:border-indigo-200"
                    }`}
                  >
                    {pill.dotColor && (
                      <span
                        className={`h-2 w-2 rounded-full ${
                          isSelected ? "ring-2 ring-white/80" : ""
                        }`}
                        style={{ backgroundColor: pill.dotColor }}
                      />
                    )}
                    <span>{pill.label}</span>
                    {typeof pill.count === "number" && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${
                          isSelected
                            ? "bg-white/20 text-white"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {pill.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Orders / Runs Cards Feed */}
            <div className="mt-4 space-y-4">
              {filteredOrders.length === 0 ? (
                <div className="rounded-3xl border border-slate-100 bg-white p-8 text-center">
                  <p className="text-sm font-bold text-slate-800">
                    {activeTab === "CANCELLED"
                      ? isRunsMode
                        ? "No cancelled runs"
                        : "No cancelled requests"
                      : isRunsMode
                        ? "No runs in this status"
                        : "No requests in this status"}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Switch back to All to view your active {isRunsMode ? "runs" : "requests"}.
                  </p>
                </div>
              ) : (
                filteredOrders.map((order) => {
                  const { primary } = classifyOrder(order);
                  const isCancelled = order.status === "CANCELLED";
                  const isExpanded = Boolean(expandedIds[order.id]);
                  const badge = STATUS_BADGE_META[order.status];
                  const BadgeIcon = badge.icon;

                  const totalItemCount =
                    order.items?.reduce((sum, i) => sum + i.quantity, 0) ?? 0;
                  const deliveryCharge = roundMoney(
                    (order.supplierDeliveryFee ?? 0) + (order.appCommission ?? 0),
                  );
                  const grandTotal = roundMoney(
                    order.expectedTotalAmount + deliveryCharge,
                  );

                  const activeStepIdx = STEPPER_STAGES.findIndex(
                    (s) => s.key === order.status,
                  );

                  const { instructions } = extractLocationAndInstructions(
                    order.deliveryLocation,
                  );

                  const counterpartyName = isRunsMode
                    ? order.consumerName
                    : order.supplierName;

                  return (
                    <article
                      key={order.id}
                      className={`rounded-[1.6rem] border p-4 shadow-[0_8px_26px_rgba(15,23,42,0.04)] transition-all ${
                        isCancelled
                          ? "border-slate-200/90 bg-slate-100/80"
                          : `${primary.cardBorder} ${primary.cardBg}`
                      }`}
                    >
                      {/* Top Row: Title + Status Pill */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h2 className="text-[17px] font-extrabold leading-snug text-slate-900">
                            {getRequestTitle(order)}
                          </h2>
                          <p className="mt-0.5 text-xs font-medium text-slate-500">
                            {totalItemCount} {totalItemCount === 1 ? "item" : "items"} •{" "}
                            {formatTimestamp(order.createdAt)}
                          </p>
                        </div>

                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold ${badge.badgeClass}`}
                        >
                          <BadgeIcon className="h-3 w-3 stroke-[2.5]" />
                          {badge.label}
                        </span>
                      </div>

                      {/* Status Banner */}
                      {order.status === "PENDING_ACCEPTANCE" && (
                        <div className="mt-3.5 flex items-center gap-2.5 rounded-2xl bg-amber-100/80 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
                          <Clock className="h-4 w-4 shrink-0 text-amber-600" />
                          <span>Waiting for someone to accept your request.</span>
                        </div>
                      )}

                      {order.status === "ACCEPTED" && (
                        <div className="mt-3.5 flex items-center gap-3 rounded-2xl bg-indigo-100/80 px-3.5 py-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#5a32fa] text-xs font-extrabold text-white">
                            {getInitials(counterpartyName)}
                          </div>
                          <div className="text-xs leading-snug">
                            <p className="font-bold text-slate-900">
                              {isRunsMode
                                ? "You accepted this run."
                                : "Your request has been accepted."}
                            </p>
                            <p className="font-medium text-slate-600">
                              {isRunsMode
                                ? `Deliver to ${order.consumerName} at ${order.deliveryLocation}.`
                                : `${order.supplierName || "A campus runner"} is getting your items.`}
                            </p>
                          </div>
                        </div>
                      )}

                      {order.status === "PURCHASED" && (
                        <div className="mt-3.5 flex items-center gap-3 rounded-2xl bg-orange-100/90 px-3.5 py-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-orange-600 text-xs font-extrabold text-white">
                            {getInitials(counterpartyName)}
                          </div>
                          <div className="text-xs leading-snug">
                            <p className="font-bold text-slate-900">Items purchased!</p>
                            <p className="font-medium text-slate-600">
                              {isRunsMode
                                ? `Collect 4-digit OTP from ${order.consumerName} to complete handover.`
                                : `${order.supplierName || "Your delivery partner"} has bought your items${
                                    order.deliveryOtp
                                      ? ` • Handover OTP: ${order.deliveryOtp}`
                                      : "."
                                  }`}
                            </p>
                          </div>
                        </div>
                      )}

                      {order.status === "DELIVERED" && (
                        <div className="mt-3.5 flex items-center gap-3 rounded-2xl bg-emerald-100/85 px-3.5 py-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-extrabold text-white">
                            {getInitials(counterpartyName)}
                          </div>
                          <div className="text-xs leading-snug">
                            <p className="font-bold text-emerald-950">
                              {isRunsMode
                                ? "Delivery completed."
                                : "Your order has been delivered."}
                            </p>
                            <p className="font-medium text-emerald-800">
                              {isRunsMode
                                ? `Delivered to ${order.consumerName}`
                                : `Delivered by ${order.supplierName || "campus runner"}`}
                            </p>
                          </div>
                        </div>
                      )}

                      {order.status === "CANCELLED" && (
                        <div className="mt-3.5 flex items-center gap-2.5 rounded-2xl bg-slate-200/80 px-3.5 py-2.5 text-xs font-semibold text-slate-600">
                          <XCircle className="h-4 w-4 shrink-0 text-slate-500" />
                          <span>This request was cancelled</span>
                        </div>
                      )}

                      {/* 4-Step Progress Tracker */}
                      {!isCancelled && (
                        <div className="mt-4 px-1">
                          <div className="relative flex items-center justify-between">
                            <div className="absolute left-3 right-3 top-2.5 h-0.5 bg-slate-200" />
                            <div
                              className="absolute left-3 top-2.5 h-0.5 bg-[#5a32fa] transition-all"
                              style={{
                                width:
                                  activeStepIdx <= 0
                                    ? "0%"
                                    : `${
                                        (activeStepIdx / (STEPPER_STAGES.length - 1)) *
                                        92
                                      }%`,
                              }}
                            />

                            {STEPPER_STAGES.map((stage, idx) => {
                              const isCompleted = idx < activeStepIdx;
                              const isCurrent = idx === activeStepIdx;
                              return (
                                <div
                                  key={stage.key}
                                  className="relative z-10 flex flex-col items-center"
                                >
                                  <div
                                    className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors ${
                                      isCompleted
                                        ? "border-[#5a32fa] bg-[#5a32fa] text-white"
                                        : isCurrent
                                        ? "border-[#5a32fa] bg-white"
                                        : "border-slate-300 bg-white"
                                    }`}
                                  >
                                    {isCompleted ? (
                                      <Check className="h-3 w-3 stroke-[3]" />
                                    ) : isCurrent ? (
                                      <span className="h-2 w-2 rounded-full bg-[#5a32fa]" />
                                    ) : null}
                                  </div>
                                  <span
                                    className={`mt-1.5 text-[10.5px] font-bold ${
                                      isCurrent || isCompleted
                                        ? "text-slate-900"
                                        : "text-slate-400"
                                    }`}
                                  >
                                    {stage.label}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Price Summary + Expandable View/Hide Details Toggle */}
                      <div className="mt-4 flex items-end justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-medium text-slate-500">
                            {formatInr(order.expectedTotalAmount)} items +{" "}
                            {isCancelled
                              ? "no delivery charge"
                              : `${formatInr(deliveryCharge)} fee`}
                          </p>
                          <p className="text-[22px] font-black leading-tight tracking-tight text-slate-900">
                            {isCancelled
                              ? formatInr(order.expectedTotalAmount)
                              : formatInr(grandTotal)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleExpand(order.id)}
                          className={`inline-flex items-center gap-1 text-xs font-extrabold transition-colors ${
                            isCancelled
                              ? "text-slate-600 hover:text-slate-900"
                              : `${primary.labelColor} hover:opacity-80`
                          }`}
                        >
                          {isExpanded ? (
                            <>
                              Hide Details <ChevronUp className="h-4 w-4" />
                            </>
                          ) : (
                            <>
                              View Details <ChevronDown className="h-4 w-4" />
                            </>
                          )}
                        </button>
                      </div>

                      {/* Expandable White Drawer */}
                      {isExpanded && (
                        <div className="mt-3.5 space-y-3.5 rounded-2xl bg-white p-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]">
                          <div>
                            <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
                              Items ({totalItemCount})
                            </p>
                            <ul className="mt-1.5 divide-y divide-slate-100">
                              {order.items.map((item, idx) => {
                                const cleanName = cleanItemDisplayName(item.productName);
                                const itemTheme =
                                  CATEGORY_THEMES[classifyItemName(cleanName)];
                                return (
                                  <li
                                    key={item.id ?? `${order.id}-${idx}`}
                                    className="flex items-center justify-between gap-2 py-2"
                                  >
                                    <div className="flex min-w-0 items-center gap-2">
                                      <span
                                        className="h-2 w-2 shrink-0 rounded-full"
                                        style={{ backgroundColor: itemTheme.dotColor }}
                                      />
                                      <span className="truncate text-xs font-bold text-slate-800">
                                        {cleanName}
                                      </span>
                                    </div>
                                    <span
                                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-extrabold ${itemTheme.qtyBg} ${itemTheme.qtyText}`}
                                    >
                                      × {item.quantity}
                                    </span>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>

                          {instructions && (
                            <div className="border-t border-slate-100 pt-2.5">
                              <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
                                Instructions
                              </p>
                              <p className="mt-1 text-xs font-medium leading-relaxed text-slate-700">
                                {instructions}
                              </p>
                            </div>
                          )}

                          {counterpartyName && (
                            <div className="border-t border-slate-100 pt-2.5">
                              <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
                                {isRunsMode ? "Requester" : "Delivery Partner"}
                              </p>
                              <div className="mt-2 flex items-center justify-between">
                                <div className="flex items-center gap-2.5">
                                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-100 text-xs font-extrabold text-[#5a32fa]">
                                    {getInitials(counterpartyName)}
                                  </div>
                                  <div>
                                    <p className="text-xs font-extrabold text-slate-900">
                                      {counterpartyName}
                                    </p>
                                    <p className="text-[11px] font-medium text-slate-500">
                                      {isRunsMode
                                        ? order.deliveryLocation
                                        : "Campus Runner • ★ 4.8"}
                                    </p>
                                  </div>
                                </div>
                                <Link
                                  to={`/app/orders/${order.id}?view=${viewerParam}`}
                                  className="rounded-full bg-indigo-50 px-3 py-1.5 text-[11px] font-extrabold text-[#5a32fa] hover:bg-indigo-100"
                                >
                                  Open Chat
                                </Link>
                              </div>
                            </div>
                          )}

                          <div className="space-y-1.5 border-t border-slate-100 pt-2.5 text-xs">
                            <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-slate-400">
                              Price Breakdown
                            </p>
                            <div className="flex justify-between text-slate-600">
                              <span>Item amount</span>
                              <span className="font-semibold text-slate-800">
                                {formatInr(order.expectedTotalAmount)}
                              </span>
                            </div>
                            <div className="flex justify-between text-slate-600">
                              <span>Delivery & platform fee</span>
                              <span className="font-semibold text-slate-800">
                                {formatInr(deliveryCharge)}
                              </span>
                            </div>
                            <div className="flex justify-between border-t border-dashed border-slate-200 pt-1.5 text-sm font-extrabold text-slate-900">
                              <span>Estimated total</span>
                              <span>{formatInr(grandTotal)}</span>
                            </div>
                          </div>

                          <Link
                            to={`/app/orders/${order.id}?view=${viewerParam}`}
                            className="block w-full rounded-xl bg-slate-900 py-2.5 text-center text-xs font-extrabold text-white transition-colors hover:bg-slate-800"
                          >
                            {isRunsMode
                              ? "Open Run & Handover Screen"
                              : "Open Full Order & OTP Screen"}
                          </Link>
                        </div>
                      )}

                      {/* Bottom Action / Lock Notice (Requests mode only) */}
                      {!isRunsMode &&
                        (order.status === "PENDING_ACCEPTANCE" ||
                          order.status === "ACCEPTED") && (
                          <div className="mt-3.5">
                            <button
                              type="button"
                              onClick={() => {
                                setCancelError(null);
                                setCancelTarget(order);
                              }}
                              className="w-full rounded-full border border-rose-200 bg-white py-2.5 text-xs font-extrabold text-rose-600 shadow-sm transition-colors hover:bg-rose-50"
                            >
                              Cancel Request
                            </button>
                            {order.status === "ACCEPTED" && (
                              <p className="mt-1.5 text-center text-[11px] font-medium text-slate-500">
                                You can cancel until your partner buys the items.
                              </p>
                            )}
                          </div>
                        )}

                      {!isRunsMode && order.status === "PURCHASED" && (
                        <div className="mt-3.5 flex items-start gap-2 rounded-2xl border border-slate-200/80 bg-white/90 px-3.5 py-2.5 text-[11.5px] font-semibold text-slate-600">
                          <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                          <span>
                            Cancellation is unavailable because your delivery partner has
                            already purchased the product.
                          </span>
                        </div>
                      )}

                      {!isRunsMode && order.status === "DELIVERED" && (
                        <Link
                          to={`/app/orders/${order.id}?view=consumer`}
                          className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#5a32fa] py-3 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-[#4822e0]"
                        >
                          <Star className="h-3.5 w-3.5" />
                          Rate Delivery Partner
                        </Link>
                      )}

                      {isRunsMode &&
                        (order.status === "ACCEPTED" ||
                          order.status === "PURCHASED") && (
                          <Link
                            to={`/app/orders/${order.id}?view=supplier`}
                            className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-full bg-[#5a32fa] py-3 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-[#4822e0]"
                          >
                            <Truck className="h-3.5 w-3.5" />
                            {order.status === "ACCEPTED"
                              ? "Mark Purchased / Open Run"
                              : "Complete Handover (OTP)"}
                          </Link>
                        )}
                    </article>
                  );
                })
              )}
            </div>
          </>
        )}
      </main>

      {/* Cancel Request Confirmation Modal */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 px-5 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-[1.8rem] bg-white p-6 text-center shadow-2xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <XCircle className="h-7 w-7 stroke-[2.2]" />
            </div>

            <h3 className="mt-4 text-xl font-extrabold text-slate-900">
              Cancel request?
            </h3>
            <p className="mt-2 text-sm font-medium text-slate-700">
              Are you sure you want to cancel this request?
            </p>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Your partner hasn’t bought the items yet, so you can still cancel for
              free.
            </p>

            {cancelError && (
              <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                {cancelError}
              </p>
            )}

            <div className="mt-6 grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setCancelTarget(null)}
                className="rounded-full bg-slate-900 py-3 text-xs font-extrabold text-white hover:bg-slate-800 transition-colors disabled:opacity-60"
              >
                Keep Request
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={() => void handleConfirmCancel()}
                className="rounded-full border border-rose-200 bg-rose-50 py-3 text-xs font-extrabold text-rose-700 hover:bg-rose-100 transition-colors disabled:opacity-60"
              >
                {cancelling ? "Cancelling…" : "Yes, Cancel"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
