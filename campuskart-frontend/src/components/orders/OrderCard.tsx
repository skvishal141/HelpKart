import { MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import type { OrderResponse, OrderViewerRole } from "../../types/order";
import { formatInr } from "../../utils/money";
import { formatTimestamp } from "../../utils/status";
import { StatusBadge } from "./StatusBadge";

interface OrderCardProps {
  order: OrderResponse;
  viewer: OrderViewerRole;
}

export function OrderCard({ order, viewer }: OrderCardProps) {
  return (
    <article className="flex h-full flex-col rounded-3xl border border-stone-200 bg-white p-5 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <StatusBadge status={order.status} />
        <p className="text-xs text-ink-500">{formatTimestamp(order.createdAt)}</p>
      </div>
      <h3 className="mt-4 font-display text-xl text-ink-900">{summarizeItems(order)}</h3>
      <p className="mt-2 flex items-center gap-2 text-sm text-ink-700">
        <MapPin className="h-4 w-4 text-campus-600" />
        {order.deliveryLocation}
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-ink-500">Expected total</dt>
          <dd className="font-semibold">{formatInr(order.expectedTotalAmount)}</dd>
        </div>
        <div>
          <dt className="text-ink-500">{viewer === "supplier" ? "Delivery fee" : "Escrow held"}</dt>
          <dd className="font-semibold">
            {viewer === "supplier" ? formatInr(order.supplierDeliveryFee) : formatInr(order.escrowAmount)}
          </dd>
        </div>
      </dl>
      {viewer !== "available" ? (
        <p className="mt-3 text-xs text-ink-500">
          {viewer === "consumer" ? `Runner: ${order.supplierName ?? "Not assigned"}` : `For ${order.consumerName}`}
        </p>
      ) : (
        <p className="mt-3 text-xs text-ink-500">Requested by {order.consumerName}</p>
      )}
      <Link
        to={`/app/orders/${order.id}?view=${viewer}`}
        className="mt-5 inline-flex items-center justify-center rounded-full bg-ink-900 px-4 py-2 text-sm font-semibold text-white"
      >
        Open details
      </Link>
    </article>
  );
}

function summarizeItems(order: OrderResponse): string {
  if (!order.items?.length) return "Campus request";
  const first = order.items[0].productName;
  const extra = order.items.length - 1;
  return extra > 0 ? `${first} + ${extra} more` : first;
}
