import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyRequests } from "../api/ordersApi";
import { EmptyState } from "../components/common/EmptyState";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { Spinner } from "../components/common/Spinner";
import { OrderCard } from "../components/orders/OrderCard";
import type { OrderResponse } from "../types/order";
import { getErrorMessage } from "../utils/errors";

export function MyRequestsPage() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      setLoading(true);
      setError(null);
      setOrders(await getMyRequests());
    } catch (err) {
      setError(getErrorMessage(err, "Could not load your requests."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <section>
      <h1 className="font-display text-4xl">My requests</h1>
      <p className="mt-2 text-sm text-ink-500">Orders you created as a consumer.</p>
      <div className="mt-6">
        {loading ? <Spinner label="Loading your requests" /> : null}
        {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
        {!loading && !error && orders.length === 0 ? (
          <EmptyState
            title="No requests yet"
            description="Create a request and CampusKart will lock escrow from your wallet."
            action={
              <Link to="/app/create" className="rounded-full bg-campus-600 px-4 py-2 text-sm font-semibold text-white">
                New request
              </Link>
            }
          />
        ) : null}
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} viewer="consumer" />
          ))}
        </div>
      </div>
    </section>
  );
}
