import type { OrderStatus } from "../../types/order";
import { STATUS_LABELS, STATUS_TONES } from "../../utils/status";

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${STATUS_TONES[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}
