import { useEffect, useMemo, useState } from "react";
import { Bell, Menu, Search, ShoppingCart, X } from "lucide-react";
import { getAvailableOrders } from "../api/ordersApi";
import { EmptyState } from "../components/common/EmptyState";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { Spinner } from "../components/common/Spinner";
import { SlideMenu } from "../components/layout/SlideMenu";
import { OrderCard } from "../components/orders/OrderCard";
import type { OrderResponse } from "../types/order";
import { getErrorMessage } from "../utils/errors";
import {
  CATEGORY_THEMES,
  classifyOrder,
  type OrderCategoryKey,
} from "../utils/orderCategory";

const FILTER_OPTIONS: Array<{
  key: "ALL" | OrderCategoryKey;
  label: string;
  dotColor?: string;
}> = [
  { key: "ALL", label: "All" },
  { key: "FOOD", label: "Food", dotColor: CATEGORY_THEMES.FOOD.dotColor },
  { key: "GROCERIES", label: "Groceries", dotColor: CATEGORY_THEMES.GROCERIES.dotColor },
  { key: "STATIONERY", label: "Stationery", dotColor: CATEGORY_THEMES.STATIONERY.dotColor },
  { key: "PHARMACY", label: "Pharmacy", dotColor: CATEGORY_THEMES.PHARMACY.dotColor },
  {
    key: "PERSONAL_CARE",
    label: "Personal Care",
    dotColor: CATEGORY_THEMES.PERSONAL_CARE.dotColor,
  },
  { key: "OTHER", label: "Other", dotColor: CATEGORY_THEMES.OTHER.dotColor },
];

export function AvailableRequestsPage() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"ALL" | OrderCategoryKey>("ALL");
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  async function load() {
    try {
      setLoading(true);
      setError(null);
      setOrders(await getAvailableOrders());
    } catch (err) {
      setError(getErrorMessage(err, "Could not load available requests."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (selectedCategory !== "ALL") {
        const { distinctCategories } = classifyOrder(order);
        if (!distinctCategories.includes(selectedCategory)) {
          return false;
        }
      }
      if (!q) return true;

      const matchesLocation = order.deliveryLocation?.toLowerCase().includes(q);
      const matchesConsumer = order.consumerName?.toLowerCase().includes(q);
      const matchesItem = order.items?.some((item) =>
        item.productName.toLowerCase().includes(q)
      );
      return Boolean(matchesLocation || matchesConsumer || matchesItem);
    });
  }, [orders, searchQuery, selectedCategory]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50/70 via-[#FAF9F7] to-slate-50 pb-28">
      <SlideMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />

      {/* Top Brand Header matching Infographic + Home Page */}
      <header className="sticky top-0 z-20 flex items-center justify-between bg-[#FAF9F7]/90 px-4 py-4 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsMenuOpen(true)}
            aria-label="Open menu"
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-slate-700 shadow-xs border border-slate-100 hover:bg-slate-50 transition-colors"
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
          title="Refresh available orders"
          className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-white text-slate-700 shadow-xs border border-slate-100 hover:bg-slate-50 transition-colors"
        >
          <Bell className="h-5 w-5" />
          {orders.length > 0 && (
            <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-[#5a32fa]" />
          )}
        </button>
      </header>

      <section className="mx-auto max-w-3xl px-4 pt-1">
        {/* Title & Live Count */}
        <div>
          <h1 className="text-[28px] font-extrabold tracking-tight text-slate-900 leading-tight">
            Available Orders
          </h1>
          <p className="mt-0.5 text-[13.5px] font-medium text-slate-500">
            {loading
              ? "Checking open requests near you..."
              : `${filteredOrders.length} ${
                  filteredOrders.length === 1 ? "request" : "requests"
                } waiting near you`}
          </p>
        </div>

        {/* Search Input Pill */}
        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search items, hostels or names"
            className="w-full rounded-full border border-slate-200/80 bg-white py-3 pl-11 pr-10 text-sm font-medium text-slate-800 placeholder:text-slate-400 shadow-[0_4px_16px_rgba(15,23,42,0.03)] focus:border-[#5a32fa] focus:outline-none focus:ring-2 focus:ring-[#5a32fa]/15"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Horizontal Category Filter Pills */}
        <div className="no-scrollbar -mx-4 mt-3.5 flex items-center gap-2 overflow-x-auto px-4 pb-1">
          {FILTER_OPTIONS.map((cat) => {
            const active = selectedCategory === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setSelectedCategory(cat.key)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-[13px] font-bold transition-all ${
                  active
                    ? "bg-[#5a32fa] text-white shadow-sm shadow-indigo-200"
                    : "border border-slate-200/80 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/40"
                }`}
              >
                {cat.dotColor && (
                  <span
                    className={`h-2 w-2 rounded-full ${active ? "ring-2 ring-white/80" : ""}`}
                    style={{ backgroundColor: cat.dotColor }}
                  />
                )}
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Feed States & Cards */}
        <div className="mt-5">
          {loading ? <Spinner label="Loading open requests" /> : null}
          {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

          {!loading && !error && filteredOrders.length === 0 ? (
            <EmptyState
              title={orders.length === 0 ? "Nothing waiting right now" : "No matching orders"}
              description={
                orders.length === 0
                  ? "When another student posts a delivery request, it will appear here."
                  : "Try clearing your search or switching back to All categories."
              }
            />
          ) : null}

          <div className="grid gap-4 md:grid-cols-2">
            {filteredOrders.map((order) => (
              <OrderCard key={order.id} order={order} viewer="available" />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
