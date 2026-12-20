import { Coins, MapPin, User } from "lucide-react";
import { Link } from "react-router-dom";
import type { OrderResponse, OrderViewerRole } from "../../types/order";
import { formatInr } from "../../utils/money";
import {
  CATEGORY_THEMES,
  classifyItemName,
  classifyOrder,
  formatRelativeAge,
} from "../../utils/orderCategory";
import { StatusBadge } from "./StatusBadge";

interface OrderCardProps {
  order: OrderResponse;
  viewer: OrderViewerRole;
}

export function OrderCard({ order, viewer }: OrderCardProps) {
  const { primary, distinctCategories, isMixed } = classifyOrder(order);
  const CategoryIcon = primary.icon;
  const age = formatRelativeAge(order.createdAt);
  const extraCategoriesCount = Math.max(0, distinctCategories.length - 1);

  return (
    <article
      className={`flex h-full flex-col rounded-[1.6rem] border ${primary.cardBorder} ${primary.cardBg} p-4 shadow-[0_8px_24px_rgba(15,23,42,0.04)] transition-transform duration-150 hover:-translate-y-0.5`}
    >
      {/* Top Row: Category Badge + Time/Status Pill */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${primary.iconBg} ${primary.iconColor}`}
          >
            <CategoryIcon className="h-3.5 w-3.5 stroke-[2.2]" />
          </div>
          <span
            className={`truncate text-[11px] font-extrabold uppercase tracking-[0.07em] ${primary.labelColor}`}
          >
            {primary.headerLabel}
          </span>
          {isMixed && (
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${primary.iconBg} ${primary.labelColor}`}
            >
              +{extraCategoriesCount} more
            </span>
          )}
        </div>

        {viewer === "available" ? (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-xs">
            <span className={`h-1.5 w-1.5 rounded-full ${age.dotClass}`} />
            {age.label}
          </span>
        ) : (
          <StatusBadge status={order.status} />
        )}
      </div>

      {/* Inner White Items List Box */}
      <div className="mt-3 rounded-2xl bg-white px-3.5 py-1 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        {order.items && order.items.length > 0 ? (
          <ul className="divide-y divide-slate-100">
            {order.items.map((item, idx) => {
              const itemTheme = CATEGORY_THEMES[classifyItemName(item.productName)];
              return (
                <li
                  key={item.id ?? `${order.id}-item-${idx}`}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {isMixed && (
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: itemTheme.dotColor }}
                      />
                    )}
                    <span className="truncate text-[14px] font-semibold text-slate-800">
                      {item.productName}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      isMixed
                        ? `${itemTheme.qtyBg} ${itemTheme.qtyText}`
                        : `${primary.qtyBg} ${primary.qtyText}`
                    }`}
                  >
                    × {item.quantity}
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="py-3 text-sm font-medium text-slate-600">Campus errand request</p>
        )}
      </div>

      {/* Delivery Location & Requester */}
      <div className="mt-3.5 space-y-1.5 px-0.5 text-[12.5px] text-slate-600">
        <p className="flex items-center gap-1.5 truncate">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="truncate">{order.deliveryLocation}</span>
        </p>
        <p className="flex items-center gap-1.5 truncate">
          <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          {viewer === "consumer" ? (
            <span>
              Runner:{" "}
              <strong className="font-semibold text-slate-800">
                {order.supplierName ?? "Waiting for runner"}
              </strong>
            </span>
          ) : (
            <span>
              Requested by{" "}
              <strong className="font-semibold text-slate-800">{order.consumerName}</strong>
            </span>
          )}
        </p>
      </div>

      {/* Delivery Earning Banner for Available Requests */}
      {viewer === "available" && order.supplierDeliveryFee != null && (
        <div className="mt-3 flex items-center justify-between rounded-xl border border-emerald-200/80 bg-emerald-50 px-3 py-2">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-emerald-800">
            <Coins className="h-3.5 w-3.5 text-emerald-600" />
            Your Delivery Earning
          </span>
          <span className="text-[13px] font-extrabold text-emerald-700">
            +{formatInr(order.supplierDeliveryFee)}
          </span>
        </div>
      )}

      {/* Footer: Estimated Amount + Action CTA */}
      <div className="mt-auto flex items-end justify-between gap-3 pt-4 px-0.5">
        <div>
          <p className="text-[11px] font-medium text-slate-500">
            {viewer === "supplier" && order.supplierDeliveryFee != null
              ? "Delivery earning"
              : "Estimated amount"}
          </p>
          <p className="text-[22px] font-extrabold leading-tight tracking-tight text-slate-900">
            {viewer === "supplier" && order.supplierDeliveryFee != null
              ? formatInr(order.supplierDeliveryFee)
              : formatInr(order.expectedTotalAmount)}
          </p>
        </div>

        <Link
          to={`/app/orders/${order.id}?view=${viewer}`}
          className={`inline-flex items-center justify-center rounded-full px-5 py-2.5 text-[13px] font-bold text-white shadow-sm transition-all active:scale-95 ${
            viewer === "available"
              ? `${primary.buttonBg} ${primary.buttonHover}`
              : "bg-[#5a32fa] hover:bg-[#4822e0]"
          }`}
        >
          {viewer === "available" ? "Accept Order" : "View Details"}
        </Link>
      </div>
    </article>
  );
}
