import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyDeliveries } from "../api/ordersApi";
import { EmptyState } from "../components/common/EmptyState";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { Spinner } from "../components/common/Spinner";
import { OrderCard } from "../components/orders/OrderCard";
import type { OrderResponse } from "../types/order";
import { getErrorMessage } from "../utils/errors";

export function MyDeliveriesPage() {
  const [orders, setOrders] = useState<OrderResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    try {
      setLoading(true);
      setError(null);
      setOrders(await getMyDeliveries());
    } catch (err) {
      setError(getErrorMessage(err, "Could not load assigned deliveries."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <section>
      <h1 className="font-display text-4xl">My runs</h1>
      <p className="mt-2 text-sm text-ink-500">Deliveries assigned to you as the supplier.</p>
      <div className="mt-6">
        {loading ? <Spinner label="Loading assigned deliveries" /> : null}
        {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
        {!loading && !error && orders.length === 0 ? (
          <EmptyState
            title="No assigned runs"
            description="Accept an open request to start earning the escrow reimbursement plus your delivery fee."
            action={
              <Link to="/app/available" className="rounded-full bg-ink-900 px-4 py-2 text-sm font-semibold text-white">
                Browse available
              </Link>
            }
          />
        ) : null}
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {orders.map((order) => (
            <OrderCard key={order.id} order={order} viewer="supplier" />
          ))}
        </div>
      </div>
    </section>
  );
}
