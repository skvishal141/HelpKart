import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Bell,
  Calendar,
  Check,
  ChevronRight,
  Info,
  Menu,
  Package,
  Plus,
  ShoppingCart,
  Star,
  Sun,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";
import { getMyDeliveries } from "../api/ordersApi";
import { getWallet, getWalletTransactions, topUpWallet } from "../api/walletApi";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { Spinner } from "../components/common/Spinner";
import { SuccessBanner } from "../components/common/SuccessBanner";
import { SlideMenu } from "../components/layout/SlideMenu";
import type { OrderResponse } from "../types/order";
import type { WalletResponse, WalletTransaction } from "../types/wallet";
import { getErrorMessage } from "../utils/errors";
import { formatInr, roundMoney, toNumber } from "../utils/money";
import { CATEGORY_THEMES, classifyOrder, type OrderCategoryKey } from "../utils/orderCategory";

type PeriodFilter = "ALL" | "TODAY" | "WEEK" | "MONTH";

interface EarningEntry {
  id: string;
  title: string;
  amount: number;
  createdAt: Date;
  category: OrderCategoryKey;
  methodLabel: "Wallet" | "UPI";
}

const WEEKDAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function formatDayGroupLabel(date: Date): string {
  const todayStart = startOfDay(new Date());
  const targetStart = startOfDay(date);
  const diffDays = Math.round((todayStart - targetStart) / 86400000);
  if (diffDays === 0) return "TODAY";
  if (diffDays === 1) return "YESTERDAY";
  return date
    .toLocaleDateString("en-IN", { day: "numeric", month: "short" })
    .toUpperCase();
}

function formatTimeOnly(date: Date): string {
  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function categoryToDeliveryTitle(category: OrderCategoryKey): string {
  switch (category) {
    case "GROCERIES":
      return "Grocery delivery";
    case "FOOD":
      return "Food delivery";
    case "STATIONERY":
      return "Stationery delivery";
    case "PERSONAL_CARE":
      return "Personal care delivery";
    case "PHARMACY":
      return "Pharmacy delivery";
    default:
      return "Campus delivery";
  }
}

export function WalletPage() {
  const [wallet, setWallet] = useState<WalletResponse | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [deliveries, setDeliveries] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [period, setPeriod] = useState<PeriodFilter>("ALL");
  const [showAllEarnings, setShowAllEarnings] = useState(false);
  const [showTopUp, setShowTopUp] = useState(false);
  const [topUpAmount, setTopUpAmount] = useState("100");
  const [busyTopUp, setBusyTopUp] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  async function load() {
    try {
      setLoading(true);
      setError(null);
      const [walletData, txData, deliveryData] = await Promise.all([
        getWallet(),
        getWalletTransactions().catch(() => [] as WalletTransaction[]),
        getMyDeliveries().catch(() => [] as OrderResponse[]),
      ]);
      setWallet(walletData);
      setTransactions(txData);
      setDeliveries(deliveryData);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load wallet."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  // Build unified earnings feed from completed deliveries (primary) or DELIVERY_EARNING transactions (fallback)
  const earningEntries = useMemo<EarningEntry[]>(() => {
    const completedDeliveries = deliveries.filter((d) => d.status === "DELIVERED");
    if (completedDeliveries.length > 0) {
      return completedDeliveries
        .map((order) => {
          const { primary } = classifyOrder(order);
          const earned = toNumber(order.supplierDeliveryFee);
          const created = new Date(order.createdAt);
          return {
            id: order.id,
            title: categoryToDeliveryTitle(primary.key),
            amount: earned > 0 ? earned : 0,
            createdAt: Number.isNaN(created.getTime()) ? new Date() : created,
            category: primary.key,
            methodLabel: "Wallet" as const,
          };
        })
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }

    return transactions
      .filter((tx) => tx.type === "DELIVERY_EARNING")
      .map((tx, idx) => {
        const created = tx.createdAt ? new Date(tx.createdAt) : new Date();
        return {
          id: tx.id ?? `tx-${idx}`,
          title: tx.description || "Campus delivery",
          amount: toNumber(tx.amount),
          createdAt: Number.isNaN(created.getTime()) ? new Date() : created,
          category: "OTHER" as OrderCategoryKey,
          methodLabel: "UPI" as const,
        };
      })
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }, [deliveries, transactions]);

  const metrics = useMemo(() => {
    const now = new Date();
    const todayStart = startOfDay(now);
    const weekStart = todayStart - 6 * 86400000;
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    let totalEarnings = 0;
    let todayEarnings = 0;
    let weekEarnings = 0;
    let monthEarnings = 0;

    // 7-day bar chart buckets (Mon=0 ... Sun=6)
    const weekdayTotals = [0, 0, 0, 0, 0, 0, 0];

    for (const entry of earningEntries) {
      const ts = entry.createdAt.getTime();
      totalEarnings += entry.amount;
      if (ts >= todayStart) todayEarnings += entry.amount;
      if (ts >= weekStart) {
        weekEarnings += entry.amount;
        const jsDay = entry.createdAt.getDay(); // 0=Sun..6=Sat
        const monIdx = jsDay === 0 ? 6 : jsDay - 1;
        weekdayTotals[monIdx] += entry.amount;
      }
      if (ts >= monthStart) monthEarnings += entry.amount;
    }

    const count = earningEntries.length;
    const avgPerDelivery = count > 0 ? roundMoney(totalEarnings / count) : 0;
    const maxDay = Math.max(...weekdayTotals, 1);

    return {
      totalEarnings: roundMoney(totalEarnings),
      todayEarnings: roundMoney(todayEarnings),
      weekEarnings: roundMoney(weekEarnings),
      monthEarnings: roundMoney(monthEarnings),
      count,
      avgPerDelivery,
      weekdayTotals,
      maxDay,
    };
  }, [earningEntries]);

  const filteredEntries = useMemo(() => {
    const now = new Date();
    const todayStart = startOfDay(now);
    const weekStart = todayStart - 6 * 86400000;
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    return earningEntries.filter((entry) => {
      const ts = entry.createdAt.getTime();
      if (period === "TODAY") return ts >= todayStart;
      if (period === "WEEK") return ts >= weekStart;
      if (period === "MONTH") return ts >= monthStart;
      return true;
    });
  }, [earningEntries, period]);

  const visibleEntries = showAllEarnings
    ? filteredEntries
    : filteredEntries.slice(0, 8);

  const groupedEntries = useMemo(() => {
    const groups: Array<{ label: string; total: number; items: EarningEntry[] }> = [];
    for (const item of visibleEntries) {
      const label = formatDayGroupLabel(item.createdAt);
      const existing = groups.find((g) => g.label === label);
      if (existing) {
        existing.items.push(item);
        existing.total = roundMoney(existing.total + item.amount);
      } else {
        groups.push({ label, total: item.amount, items: [item] });
      }
    }
    return groups;
  }, [visibleEntries]);

  async function handleTopUp(e: React.FormEvent) {
    e.preventDefault();
    const numericAmount = Number(topUpAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("Enter a valid top-up amount greater than ₹0.");
      return;
    }
    try {
      setBusyTopUp(true);
      setError(null);
      const updated = await topUpWallet({ amount: numericAmount });
      setWallet(updated);
      setNotice(`Added ${formatInr(numericAmount)} to your HelpKart wallet.`);
      setShowTopUp(false);
      const refreshedTx = await getWalletTransactions().catch(() => transactions);
      setTransactions(refreshedTx);
    } catch (err) {
      setError(getErrorMessage(err, "Top-up failed."));
    } finally {
      setBusyTopUp(false);
    }
  }

  const todayWeekdayIdx = (() => {
    const d = new Date().getDay();
    return d === 0 ? 6 : d - 1;
  })();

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

        <button
          type="button"
          onClick={() => void load()}
          title="Refresh wallet"
          className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-100 bg-white text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
        >
          <Bell className="h-5 w-5" />
        </button>
      </header>

      <main className="mx-auto max-w-xl px-4 pt-1 space-y-5">
        {/* Page Heading */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                <Wallet className="h-5 w-5" />
              </div>
              <h1 className="text-[28px] font-extrabold leading-tight tracking-tight text-slate-900">
                My Wallet
              </h1>
            </div>
            <p className="mt-1 text-[13.5px] font-medium text-slate-500">
              Track what you’ve earned through deliveries.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowTopUp((v) => !v)}
            className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#5a32fa] px-3.5 py-2 text-xs font-extrabold text-white shadow-sm shadow-indigo-200 hover:bg-[#4822e0] transition-colors"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
            Top Up
          </button>
        </div>

        {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
        {notice ? <SuccessBanner message={notice} /> : null}

        {/* Compact Wallet Balance + Collapsible Top-Up Drawer */}
        {wallet && (
          <section className="rounded-[1.4rem] border border-indigo-100 bg-white p-4 shadow-[0_6px_22px_rgba(15,23,42,0.03)]">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[11px] font-semibold text-slate-400">
                  Available Balance
                </p>
                <p className="mt-0.5 text-xl font-black text-slate-900">
                  {formatInr(wallet.balance)}
                </p>
              </div>
              <div className="border-l border-slate-100 pl-3">
                <p className="text-[11px] font-semibold text-slate-400">
                  Locked in Escrow
                </p>
                <p className="mt-0.5 text-xl font-black text-[#5a32fa]">
                  {formatInr(wallet.lockedEscrow)}
                </p>
              </div>
            </div>

            {showTopUp && (
              <form
                onSubmit={handleTopUp}
                className="mt-3.5 flex items-center gap-2 border-t border-slate-100 pt-3.5"
              >
                <div className="flex flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <span className="text-sm font-extrabold text-slate-500">₹</span>
                  <input
                    type="number"
                    min={1}
                    step="0.01"
                    value={topUpAmount}
                    onChange={(e) => setTopUpAmount(e.target.value)}
                    placeholder="100"
                    className="w-full bg-transparent text-sm font-bold text-slate-900 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busyTopUp}
                  className="rounded-xl bg-[#5a32fa] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#4822e0] disabled:opacity-60"
                >
                  {busyTopUp ? "Adding…" : "Add Money"}
                </button>
              </form>
            )}
          </section>
        )}

        {loading ? (
          <div className="py-10">
            <Spinner label="Loading wallet" />
          </div>
        ) : earningEntries.length === 0 ? (
          /* Infographic Empty State (image_932e42.png) */
          <div className="mt-6 flex flex-col items-center px-4 py-6 text-center">
            <div className="relative flex h-44 w-44 items-center justify-center rounded-full bg-emerald-50">
              <span className="absolute left-3 top-6 h-7 w-7 -rotate-12 rounded-xl bg-orange-200/80" />
              <span className="absolute right-3 top-5 h-7 w-7 rotate-12 rounded-xl bg-violet-200/90" />
              <span className="absolute bottom-7 left-4 h-5 w-5 rounded-full bg-teal-200/80" />
              <span className="absolute bottom-6 right-4 h-6 w-6 rounded-full bg-sky-200/90" />

              <div className="flex h-20 w-24 items-center justify-center rounded-3xl bg-emerald-700 text-white shadow-lg shadow-emerald-200">
                <Wallet className="h-10 w-10 stroke-[2]" />
              </div>
            </div>

            <h2 className="mt-6 text-2xl font-extrabold tracking-tight text-slate-900">
              No earnings yet
            </h2>
            <p className="mt-2 max-w-xs text-sm font-medium leading-relaxed text-slate-500">
              Complete your first delivery to start tracking your earnings.
            </p>

            <Link
              to="/app/available"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-700 px-7 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-emerald-200 transition-transform active:scale-95 hover:bg-emerald-800"
            >
              Explore Available Orders <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <>
            {/* Hero Total Earnings Card + 7-Day Bar Chart */}
            <section className="rounded-[1.75rem] border border-emerald-100 bg-gradient-to-br from-[#ECFDF5] to-[#E6FBF1] p-5 shadow-[0_10px_30px_rgba(16,185,129,0.08)]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.08em] text-emerald-700">
                    <TrendingUp className="h-3.5 w-3.5" />
                    Total Earnings
                  </p>
                  <p className="mt-1.5 text-4xl font-black tracking-tight text-emerald-950">
                    {formatInr(metrics.totalEarnings)}
                  </p>
                  <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700 shadow-sm">
                    ↑ {formatInr(metrics.todayEarnings)} today
                  </span>
                </div>

                {/* 7-Day Mini Bar Chart */}
                <div className="flex items-end gap-1.5 pt-2">
                  {WEEKDAY_LABELS.map((dayLabel, idx) => {
                    const value = metrics.weekdayTotals[idx];
                    const heightPct =
                      value > 0 ? Math.max(22, Math.round((value / metrics.maxDay) * 100)) : 16;
                    const isToday = idx === todayWeekdayIdx;
                    return (
                      <div key={`${dayLabel}-${idx}`} className="flex flex-col items-center gap-1">
                        <div className="flex h-14 w-3 items-end rounded-full bg-emerald-100/70 p-0.5">
                          <div
                            className={`w-full rounded-full transition-all ${
                              isToday ? "bg-emerald-700" : "bg-emerald-400/70"
                            }`}
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span
                          className={`text-[9.5px] font-bold ${
                            isToday ? "text-emerald-900" : "text-emerald-700/60"
                          }`}
                        >
                          {dayLabel}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white/90 px-3.5 py-3 shadow-sm">
                  <p className="text-lg font-black text-slate-900">{metrics.count}</p>
                  <p className="text-[11px] font-semibold text-slate-500">
                    Deliveries completed
                  </p>
                </div>
                <div className="rounded-2xl bg-white/90 px-3.5 py-3 shadow-sm">
                  <p className="text-lg font-black text-slate-900">
                    {formatInr(metrics.avgPerDelivery)}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500">
                    Average per delivery
                  </p>
                </div>
              </div>
            </section>

            {/* 3 Period Summary Cards (Today, This Week, This Month) */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-[1.35rem] border border-slate-100 bg-white p-3.5 shadow-[0_6px_20px_rgba(15,23,42,0.03)]">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-500">
                  <Sun className="h-4 w-4" />
                </div>
                <p className="mt-2.5 text-lg font-black text-slate-900">
                  {formatInr(metrics.todayEarnings)}
                </p>
                <p className="text-[11px] font-semibold text-slate-400">Today</p>
              </div>

              <div className="rounded-[1.35rem] border border-slate-100 bg-white p-3.5 shadow-[0_6px_20px_rgba(15,23,42,0.03)]">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                  <Calendar className="h-4 w-4" />
                </div>
                <p className="mt-2.5 text-lg font-black text-slate-900">
                  {formatInr(metrics.weekEarnings)}
                </p>
                <p className="text-[11px] font-semibold text-slate-400">This Week</p>
              </div>

              <div className="rounded-[1.35rem] border border-slate-100 bg-white p-3.5 shadow-[0_6px_20px_rgba(15,23,42,0.03)]">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-[#5a32fa]">
                  <Calendar className="h-4 w-4" />
                </div>
                <p className="mt-2.5 text-lg font-black text-slate-900">
                  {formatInr(metrics.monthEarnings)}
                </p>
                <p className="text-[11px] font-semibold text-slate-400">This Month</p>
              </div>
            </div>

            {/* Recent Earnings Section */}
            <section>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-slate-900">Recent Earnings</h2>
                {filteredEntries.length > 8 && (
                  <button
                    type="button"
                    onClick={() => setShowAllEarnings((v) => !v)}
                    className="inline-flex items-center gap-0.5 text-xs font-extrabold text-emerald-700 hover:text-emerald-800"
                  >
                    {showAllEarnings ? "Show Less" : "View All"}
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Filter Pills */}
              <div className="no-scrollbar -mx-4 mt-3 flex items-center gap-2 overflow-x-auto px-4 pb-1">
                {(
                  [
                    { key: "ALL", label: "All" },
                    { key: "TODAY", label: "Today" },
                    { key: "WEEK", label: "This Week" },
                    { key: "MONTH", label: "This Month" },
                  ] as const
                ).map((tab) => {
                  const active = period === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setPeriod(tab.key)}
                      className={`shrink-0 rounded-full px-4 py-2 text-xs font-extrabold transition-all ${
                        active
                          ? "bg-[#5a32fa] text-white shadow-sm shadow-indigo-200"
                          : "border border-slate-200/80 bg-white text-slate-700 hover:border-indigo-200"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* Grouped Earnings List */}
              <div className="mt-3 rounded-[1.6rem] border border-slate-100 bg-white p-4 shadow-[0_8px_26px_rgba(15,23,42,0.04)]">
                {groupedEntries.length === 0 ? (
                  <p className="py-6 text-center text-xs font-semibold text-slate-500">
                    No completed deliveries in this period.
                  </p>
                ) : (
                  <div className="space-y-5">
                    {groupedEntries.map((group) => (
                      <div key={group.label}>
                        <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                          <span>{group.label}</span>
                          <span>{formatInr(group.total)}</span>
                        </div>
                        <ul className="mt-2 divide-y divide-slate-100">
                          {group.items.map((item) => {
                            const theme = CATEGORY_THEMES[item.category];
                            const Icon = theme.icon;
                            return (
                              <li
                                key={item.id}
                                className="flex items-center justify-between gap-3 py-3"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <div
                                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${theme.iconBg} ${theme.iconColor}`}
                                  >
                                    <Icon className="h-4 w-4" />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-bold text-slate-900">
                                      {item.title}
                                    </p>
                                    <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-slate-400">
                                      <span>{formatTimeOnly(item.createdAt)}</span>
                                      <span>•</span>
                                      <Check className="h-3 w-3 text-emerald-600 stroke-[2.5]" />
                                      <span className="text-slate-500">Completed</span>
                                    </p>
                                  </div>
                                </div>

                                <div className="shrink-0 text-right">
                                  <p className="text-sm font-black text-emerald-700">
                                    +{formatInr(item.amount)}
                                  </p>
                                  <span className="mt-0.5 inline-block rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-extrabold text-[#5a32fa]">
                                    {item.methodLabel}
                                  </span>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Delivery Performance (Distance section removed) */}
            <section className="rounded-[1.6rem] border border-slate-100 bg-white p-4 shadow-[0_8px_26px_rgba(15,23,42,0.04)]">
              <h2 className="text-base font-extrabold text-slate-900">
                Delivery performance
              </h2>
              <div className="mt-3 grid grid-cols-3 gap-2.5">
                <div className="rounded-2xl bg-slate-50/80 p-3 text-center">
                  <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm">
                    <Package className="h-4 w-4" />
                  </div>
                  <p className="mt-2 text-lg font-black text-slate-900">
                    {metrics.count}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500">Deliveries</p>
                </div>

                <div className="rounded-2xl bg-slate-50/80 p-3 text-center">
                  <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#5a32fa] shadow-sm">
                    <TrendingUp className="h-4 w-4" />
                  </div>
                  <p className="mt-2 text-lg font-black text-slate-900">
                    {formatInr(metrics.avgPerDelivery)}
                  </p>
                  <p className="text-[11px] font-semibold text-slate-500">
                    Avg per delivery
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50/80 p-3 text-center">
                  <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-xl bg-white text-amber-500 shadow-sm">
                    <Star className="h-4 w-4 fill-amber-400" />
                  </div>
                  <p className="mt-2 text-lg font-black text-slate-900">4.8</p>
                  <p className="text-[11px] font-semibold text-slate-500">Your rating</p>
                </div>
              </div>
            </section>

            {/* How You Get Paid Info Banner (HelpKart) */}
            <section className="flex items-start gap-3 rounded-[1.5rem] border border-indigo-100 bg-indigo-50/70 p-4">
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#5a32fa] shadow-sm">
                <Info className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-xs font-extrabold text-slate-900">
                  How You Get Paid
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Customers pay you directly through UPI, cash, or wallet settlement when
                  you deliver their orders. HelpKart records your delivery earnings so you
                  can track your progress.
                </p>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
