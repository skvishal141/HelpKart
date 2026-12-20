import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, Lock, MapPin, MessageCircle, Star, Truck } from "lucide-react";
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
import { classifyOrder } from "../utils/orderCategory";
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
  const [otp, setOtp] = useState("");
  const [reason, setReason] = useState("");
  const [rating, setRating] = useState<number>(5);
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
      const lists = await Promise.all([
        getMyRequests(),
        getMyDeliveries(),
        getAvailableOrders(),
      ]);
      const found =
        lists[0].find((item) => item.id === orderId) ??
        lists[1].find((item) => item.id === orderId) ??
        lists[2].find((item) => item.id === orderId);
      if (!found) {
        setError(
          "This order is no longer available (it may have been accepted by another runner or cancelled).",
        );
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

  const chatEnabled = useMemo(
    () => Boolean(order && canOpenChat(order.status) && !isAvailable),
    [order, isAvailable],
  );

  async function runAction(
    action: () => Promise<unknown>,
    success: string,
  ): Promise<boolean> {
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
  if (!order) {
    return (
      <ErrorBanner
        message={error ?? "Order not found."}
        onRetry={() => void load()}
      />
    );
  }

  const { primary } = classifyOrder(order);
  const CategoryIcon = primary.icon;
  const consumerInitial = order.consumerName
    ? order.consumerName.charAt(0).toUpperCase()
    : "U";
  const fixedFee = order.supplierDeliveryFee ?? 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <section className="space-y-4">
        {/* Status Pill & Timestamp */}
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge status={order.status} />
          <p className="text-sm font-medium text-slate-500">
            {formatTimestamp(order.createdAt)}
          </p>
        </div>

        <h1 className="font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Request details
        </h1>

        {error ? <ErrorBanner message={error} /> : null}
        {notice ? <SuccessBanner message={notice} /> : null}

        {/* Main Category-Themed Request Card */}
        <div
          className={`space-y-4 rounded-[1.75rem] border ${primary.cardBorder} ${primary.cardBg} p-4 shadow-[0_8px_24px_rgba(15,23,42,0.04)] sm:p-5`}
        >
          {/* Category Header */}
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${primary.iconBg} ${primary.iconColor}`}
            >
              <CategoryIcon className="h-4 w-4 stroke-[2.2]" />
            </div>
            <span
              className={`text-xs font-extrabold uppercase tracking-[0.08em] ${primary.labelColor}`}
            >
              {primary.headerLabel}
            </span>
          </div>

          {/* Deliver To */}
          <div>
            <p
              className={`mb-2 text-[11px] font-extrabold uppercase tracking-[0.08em] ${primary.labelColor}`}
            >
              Deliver to
            </p>
            <div className="rounded-2xl bg-white p-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${primary.iconBg} ${primary.iconColor}`}
                >
                  <MapPin className="h-5 w-5" />
                </div>
                <p className="text-[16px] font-bold leading-snug text-slate-900">
                  {order.deliveryLocation}
                </p>
              </div>
            </div>
          </div>

          {/* Consumer & Runner Cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ${primary.iconBg} ${primary.iconColor}`}
              >
                {consumerInitial}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-400">
                  Consumer
                </p>
                <p className="truncate text-sm font-bold text-slate-900">
                  {order.consumerName}
                </p>
              </div>
            </div>

            <div
              className={`flex items-center gap-3 rounded-2xl p-3 ${
                order.supplierName
                  ? "bg-white shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
                  : `border border-dashed ${primary.cardBorder} bg-white/60`
              }`}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                <Truck className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-400">Runner</p>
                <p
                  className={`truncate text-sm font-bold ${
                    order.supplierName ? "text-slate-900" : primary.labelColor
                  }`}
                >
                  {order.supplierName ?? "Unassigned"}
                </p>
              </div>
            </div>
          </div>

          {/* Requested Items */}
          <div>
            <p
              className={`mb-2 text-[11px] font-extrabold uppercase tracking-[0.08em] ${primary.labelColor}`}
            >
              Requested items
            </p>
            <div className="rounded-2xl bg-white px-4 py-1 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
              <ul className="divide-y divide-slate-100">
                {order.items?.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <span className="text-sm font-bold text-slate-900">
                      {item.productName}
                    </span>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${primary.qtyBg} ${primary.qtyText}`}
                      >
                        × {item.quantity}
                      </span>
                      <span className="text-sm font-extrabold text-slate-900">
                        {formatInr(item.expectedPrice)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Price Breakdown */}
          <div>
            <p
              className={`mb-2 text-[11px] font-extrabold uppercase tracking-[0.08em] ${primary.labelColor}`}
            >
              Price breakdown
            </p>
            <div className="rounded-2xl bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
              <div className="flex items-center justify-between pb-3">
                <span className="text-sm font-bold text-slate-900">
                  Expected total
                </span>
                <span className={`text-lg font-extrabold ${primary.labelColor}`}>
                  {formatInr(order.expectedTotalAmount)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-sm font-medium text-slate-600">
                  Delivery charge
                </span>
                <span className="text-sm font-extrabold text-emerald-700">
                  {formatInr(fixedFee)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Consumer OTP Panel */}
        {isConsumer ? <OtpPanel otp={order.deliveryOtp} /> : null}

        {/* Open Chat Inbox Button */}
        {chatEnabled ? (
          <button
            type="button"
            onClick={() => navigate(`/app/chats?orderId=${order.id}`)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#5a32fa] px-4 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-200 transition-all hover:bg-[#4822e0] active:scale-[0.98]"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Open Order Chat</span>
          </button>
        ) : null}

        {/* Accept This Run Card (Available View) */}
        {isAvailable && order.status === "PENDING_ACCEPTANCE" ? (
          <div className="rounded-[1.75rem] border border-slate-100 bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.05)]">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${primary.iconBg} ${primary.iconColor}`}
              >
                <Truck className="h-4 w-4" />
              </div>
              <h2 className="font-display text-xl font-extrabold text-slate-900">
                Accept this run
              </h2>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-2xl border border-emerald-100 bg-emerald-50/90 px-4 py-3.5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <Lock className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-emerald-900">
                    Your delivery charge
                  </p>
                  <p className="text-[11px] font-medium text-emerald-700">
                    Fixed for every run
                  </p>
                </div>
              </div>
              <span className="text-xl font-extrabold text-emerald-900">
                {formatInr(fixedFee)}
              </span>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                void runAction(
                  () => acceptOrder(order.id, { deliveryFee: fixedFee }),
                  "Request accepted. It now appears under My runs.",
                ).then((ok) => {
                  if (ok) navigate(`/app/orders/${order.id}?view=supplier`);
                });
              }}
              className={`mt-4 flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-bold text-white shadow-sm transition-all active:scale-[0.98] disabled:opacity-60 ${primary.buttonBg} ${primary.buttonHover}`}
            >
              <span>{busy ? "Accepting..." : "Accept request"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        {/* Supplier: Mark Purchased */}
        {isSupplier && order.status === "ACCEPTED" ? (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void runAction(
                () => markPurchased(order.id),
                "Marked as purchased.",
              )
            }
            className="w-full rounded-2xl bg-slate-900 px-4 py-3.5 text-sm font-bold text-white transition-all active:scale-[0.98] disabled:opacity-60"
          >
            Mark items purchased
          </button>
        ) : null}

        {/* Supplier: Complete Handover */}
        {isSupplier && order.status === "PURCHASED" ? (
          <form
            className="rounded-3xl bg-white p-5 shadow-card"
            onSubmit={(event) => {
              event.preventDefault();
              void runAction(
                () => completeDelivery(order.id, { otp }),
                "Delivery completed and escrow settled.",
              );
            }}
          >
            <h2 className="font-display text-2xl">Complete handover</h2>
            <p className="mt-2 text-sm text-slate-500">
              Ask the consumer for the four-digit OTP. Do not read it from this
              screen.
            </p>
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
              className={`mt-4 w-full rounded-2xl py-3 text-sm font-bold text-white disabled:opacity-60 ${primary.buttonBg} ${primary.buttonHover}`}
            >
              Verify OTP and complete
            </button>
          </form>
        ) : null}

        {/* Consumer: Cancel Request (blocked once PURCHASED) */}
        {isConsumer &&
        (order.status === "PENDING_ACCEPTANCE" ||
          order.status === "ACCEPTED") ? (
          <button
            type="button"
            onClick={() => setCancelOpen(true)}
            className="rounded-full border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50"
          >
            Cancel request
          </button>
        ) : null}

        {/* Consumer: 1-5 Star Rating */}
        {isConsumer && order.status === "DELIVERED" ? (
          <form
            className="rounded-[1.75rem] border border-slate-100 bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.05)]"
            onSubmit={(event) => {
              event.preventDefault();
              void runAction(
                () => rateSupplier(order.id, { rating }),
                "Thank you! Your rating has been submitted.",
              );
            }}
          >
            <h2 className="font-display text-2xl font-extrabold text-slate-900">
              Rate this run
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              How was your delivery with {order.supplierName ?? "your runner"}?
            </p>

            <div className="mt-4 flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="rounded-xl p-1 transition-transform active:scale-90"
                  aria-label={`Rate ${star} stars`}
                >
                  <Star
                    className={`h-8 w-8 transition-colors ${
                      star <= rating
                        ? "fill-amber-400 text-amber-400"
                        : "text-slate-200 hover:text-amber-200"
                    }`}
                  />
                </button>
              ))}
              <span className="ml-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-extrabold text-[#5a32fa]">
                {rating} / 5
              </span>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="mt-5 w-full rounded-2xl bg-[#5a32fa] px-4 py-3 text-sm font-bold text-white shadow-md shadow-indigo-200 transition-all hover:bg-[#4822e0] active:scale-[0.98] disabled:opacity-60"
            >
              {busy ? "Submitting..." : "Submit rating"}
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
            Are you sure you want to cancel this request? Once a runner marks
            items as purchased, cancellation is no longer allowed.
          </p>
        }
        confirmLabel="Cancel anyway"
        danger
        busy={busy}
        onClose={() => setCancelOpen(false)}
        onConfirm={() => {
          void runAction(
            () => cancelOrder(order.id, { reason }),
            "Order cancelled successfully.",
          ).then((ok) => {
            if (ok) setCancelOpen(false);
          });
        }}
      />
      {cancelOpen ? (
        <div className="fixed bottom-8 left-1/2 z-50 w-[min(90%,28rem)] -translate-x-1/2 rounded-2xl bg-white p-3 shadow-card">
          <Field label="Cancellation reason">
            <input
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className={inputClass}
            />
          </Field>
          <p className="mt-2 text-xs text-slate-500">
            An empty reason or “Changed my mind” currently reduces the consumer
            rating by 10% on the backend.
          </p>
        </div>
      ) : null}
    </div>
  );
}
