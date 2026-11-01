import { useEffect, useState } from "react";
import { getAvailableOrders } from "../api/ordersApi";
import { EmptyState } from "../components/common/EmptyState";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { Spinner } from "../components/common/Spinner";
import { OrderCard } from "../components/orders/OrderCard";
import type { OrderResponse } from "../types/order";
import { getErrorMessage } from "../utils/errors";

export function AvailableRequestsPage() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  return (
    <section>
      <h1 className="font-display text-4xl">Available requests</h1>
      <p className="mt-2 text-sm text-ink-500">
        These are PENDING_ACCEPTANCE orders. The endpoint requires your JWT even though the name sounds public.
      </p>
      <div className="mt-6">
        {loading ? <Spinner label="Loading open requests" /> : null}
        {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
        {!loading && !error && orders.length === 0 ? (
          <EmptyState title="Nothing waiting" description="When another student posts a request, it will show up here." />
        ) : null}
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} viewer="available" />
          ))}
        </div>
      </div>
    </section>
  );
}
