import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  acceptOrder,
  cancelOrder,
  completeDelivery,
  getAvailableOrders,
  getMyDeliveries,
  getMyRequests,
  markPurchased,
  rateSupplier,
} from "../api/ordersApi";
import { ChatPanel } from "../components/chat/ChatPanel";
import { ConfirmDialog } from "../components/common/ConfirmDialog";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { Field, inputClass } from "../components/common/FormField";
import { Spinner } from "../components/common/Spinner";
import { SuccessBanner } from "../components/common/SuccessBanner";
import { OtpPanel } from "../components/orders/OtpPanel";
import { StatusBadge } from "../components/orders/StatusBadge";
import { useAuth } from "../hooks/useAuth";
import type { OrderResponse, OrderViewerRole } from "../types/order";
import { getErrorMessage } from "../utils/errors";
import { formatInr } from "../utils/money";
import { canOpenChat, formatTimestamp } from "../utils/status";

export function OrderDetailPage() {
  const { orderId } = useParams();
  const [params] = useSearchParams();
  const view = (params.get("view") as OrderViewerRole | null) ?? "consumer";
  const { session } = useAuth();
  const navigate = useNavigate();
  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [deliveryFee, setDeliveryFee] = useState("");
  const [otp, setOtp] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  const isConsumer = view === "consumer";
  const isSupplier = view === "supplier";
  const isAvailable = view === "available";

  const load = useCallback(async () => {
    if (!orderId) return;
    try {
      setLoading(true);
      setError(null);
      const lists = await Promise.all([getMyRequests(), getMyDeliveries(), getAvailableOrders()]);
      const found =
          lists[0].find((item) => item.id === orderId) ??
          lists[1].find((item) => item.id === orderId) ??
          lists[2].find((item) => item.id === orderId);
      if (!found) {
        setError("This order is not in your requests, deliveries, or the available list. There is no GET /api/orders/{id} endpoint.");
        setOrder(null);
        return;
      }
      setOrder(found);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load this order."));
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void load();
  }, [load]);

  const chatEnabled = useMemo(() => Boolean(order && canOpenChat(order.status) && !isAvailable), [order, isAvailable]);

  async function runAction(action: () => Promise<unknown>, success: string): Promise<boolean> {
    try {
      setBusy(true);
      setError(null);
      await action();
      setNotice(success);
      await load();
      return true;
    } catch (err) {
      setError(getErrorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Spinner label="Loading order" />;
  if (!order) return <ErrorBanner message={error ?? "Order not found."} onRetry={() => void load()} />;

  return (
      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={order.status} />
            <p className="text-sm text-slate-500">{formatTimestamp(order.createdAt)}</p>
          </div>
          <h1 className="font-display text-4xl">Request details</h1>
          {error ? <ErrorBanner message={error} /> : null}
          {notice ? <SuccessBanner message={notice} /> : null}
          <div className="rounded-3xl bg-white p-5 shadow-card">
            <p className="text-sm text-slate-500">Deliver to</p>
            <p className="mt-1 text-lg font-semibold">{order.deliveryLocation}</p>
            <p className="mt-4 text-sm text-slate-500">
              Consumer: {order.consumerName} · Runner: {order.supplierName ?? "Unassigned"}
            </p>
            <ul className="mt-4 divide-y divide-stone-100">
              {order.items?.map((item) => (
                  <li key={item.id} className="flex items-center justify-between py-3 text-sm">
                <span>
                  {item.productName} × {item.quantity}
                </span>
                    <span className="font-semibold">{formatInr(item.expectedPrice)}</span>
                  </li>
              ))}
            </ul>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <Info label="Expected total" value={formatInr(order.expectedTotalAmount)} />
              <Info label="Escrow" value={formatInr(order.escrowAmount)} />
              <Info label="Commission" value={formatInr(order.appCommission)} />
              <Info label="Delivery fee" value={formatInr(order.supplierDeliveryFee)} />
            </dl>
          </div>

          {isConsumer ? <OtpPanel otp={order.deliveryOtp} /> : null}

          {isAvailable && order.status === "PENDING_ACCEPTANCE" ? (
              <form
                  className="rounded-3xl bg-white p-5 shadow-card"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void runAction(
                        () => acceptOrder(order.id, { deliveryFee: Number(deliveryFee) }),
                        "Request accepted. It now appears under My runs.",
                    ).then((ok) => {
                      if (ok) navigate(`/app/orders/${order.id}?view=supplier`);
                    });
                  }}
              >
                <h2 className="font-display text-2xl">Accept this run</h2>
                <p className="mt-2 text-sm text-slate-500">You cannot accept your own request. Set the delivery fee you want to earn.</p>
                <div className="mt-4">
                  <Field label="Delivery fee (₹)">
                    <input
                        type="number"
                        min={0}
                        step="0.01"
                        required
                        value={deliveryFee}
                        onChange={(event) => setDeliveryFee(event.target.value)}
                        className={inputClass}
                    />
                  </Field>
                </div>
                <button
                    type="submit"
                    disabled={busy}
                    className="mt-4 rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                >
                  Accept request
                </button>
              </form>
          ) : null}

          {isSupplier && order.status === "ACCEPTED" ? (
              <button
                  type="button"
                  disabled={busy}
                  onClick={() => void runAction(() => markPurchased(order.id), "Marked as purchased.")}
                  className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                Mark items purchased
              </button>
          ) : null}

          {isSupplier && order.status === "PURCHASED" ? (
              <form
                  className="rounded-3xl bg-white p-5 shadow-card"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void runAction(() => completeDelivery(order.id, { otp }), "Delivery completed and escrow settled.");
                  }}
              >
                <h2 className="font-display text-2xl">Complete handover</h2>
                <p className="mt-2 text-sm text-slate-500">Ask the consumer for the four-digit OTP. Do not read it from this screen.</p>
                <div className="mt-4">
                  <Field label="Consumer OTP">
                    <input
                        value={otp}
                        onChange={(event) => setOtp(event.target.value)}
                        required
                        maxLength={4}
                        className={inputClass}
                    />
                  </Field>
                </div>
                <button
                    type="submit"
                    disabled={busy}
                    className="mt-4 rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                >
                  Verify OTP and complete
                </button>
              </form>
          ) : null}

          {isConsumer && (order.status === "PENDING_ACCEPTANCE" || order.status === "ACCEPTED" || order.status === "PURCHASED") ? (
              <button
                  type="button"
                  onClick={() => setCancelOpen(true)}
                  className="rounded-full border border-red-200 px-4 py-2 text-sm font-semibold text-red-700"
              >
                Cancel request
              </button>
          ) : null}

          {isConsumer && order.status === "DELIVERED" ? (
              <form
                  className="rounded-3xl bg-white p-5 shadow-card"
                  onSubmit={(event) => {
                    event.preventDefault();
                    const form = new FormData(event.currentTarget);
                    const badService = form.get("badService") === "on";
                    void runAction(() => rateSupplier(order.id, { badService }), "Rating submitted.");
                  }}
              >
                <h2 className="font-display text-2xl">Rate this run</h2>
                <p className="mt-2 text-sm text-slate-500">
                  There is no star-rating API. Checking this box applies a 10% supplier-rating penalty.
                </p>
                <label className="mt-4 flex items-center gap-2 text-sm">
                  <input type="checkbox" name="badService" />
                  Report bad service
                </label>
                <button type="submit" disabled={busy} className="mt-4 rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                  Submit rating
                </button>
              </form>
          ) : null}
        </section>

        <ChatPanel
            orderId={order.id}
            enabled={chatEnabled}
            currentName={session?.name}
            hideOtpHint={isSupplier}
        />

        <ConfirmDialog
            open={cancelOpen}
            title="Cancel this request?"
            description={
              <p>
                The backend currently sets the order to CANCELLED and does not call the escrow refund method. Locked funds
                may stay locked until that TODO is implemented.
              </p>
            }
            confirmLabel="Cancel anyway"
            danger
            busy={busy}
            onClose={() => setCancelOpen(false)}
            onConfirm={() => {
              void runAction(
                  () => cancelOrder(order.id, { reason }),
                  "Order cancelled. Escrow refund is not currently invoked by the backend.",
              ).then((ok) => {
                if (ok) setCancelOpen(false);
              });
            }}
        />
        {cancelOpen ? (
            <div className="fixed bottom-8 left-1/2 z-50 w-[min(90%,28rem)] -translate-x-1/2 rounded-2xl bg-white p-3 shadow-card">
              <Field label="Cancellation reason">
                <input value={reason} onChange={(event) => setReason(event.target.value)} className={inputClass} />
              </Field>
              <p className="mt-2 text-xs text-slate-500">
                An empty reason or “Changed my mind” currently reduces the consumer rating by 10% on the backend.
              </p>
            </div>
        ) : null}
      </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
      <div>
        <dt className="text-slate-500">{label}</dt>
        <dd className="font-semibold">{value}</dd>
      </div>
  );
}
