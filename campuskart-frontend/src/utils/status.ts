import type { OrderStatus } from "../types/order";

export const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_ACCEPTANCE: "Waiting for a runner",
  ACCEPTED: "Accepted",
  PURCHASED: "Items purchased",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

export const STATUS_TONES: Record<OrderStatus, string> = {
  PENDING_ACCEPTANCE: "bg-amber-100 text-amber-900",
  ACCEPTED: "bg-sky-100 text-sky-900",
  PURCHASED: "bg-indigo-100 text-indigo-900",
  DELIVERED: "bg-emerald-100 text-emerald-900",
  CANCELLED: "bg-stone-200 text-stone-700",
};

export function canOpenChat(status: OrderStatus): boolean {
  return status === "ACCEPTED" || status === "PURCHASED" || status === "DELIVERED";
}

export function formatTimestamp(value?: string): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
