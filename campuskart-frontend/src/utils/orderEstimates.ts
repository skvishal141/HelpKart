import type { OrderItemRequest } from "../types/order";
import { roundMoney, toNumber } from "./money";

const COMMISSION_PER_UNIT = 2;

export function estimateOrderCosts(items: OrderItemRequest[]) {
  const expectedTotal = roundMoney(
    items.reduce(
      (sum, item) => sum + toNumber(item.expectedPrice) * toNumber(item.quantity),
      0,
    ),
  );
  const totalQuantity = items.reduce((sum, item) => sum + toNumber(item.quantity), 0);
  const escrow = roundMoney(expectedTotal * 0.5);
  const commission = roundMoney(COMMISSION_PER_UNIT * totalQuantity);
  const requiredBalance = roundMoney(escrow + commission);

  return { expectedTotal, escrow, commission, requiredBalance, totalQuantity };
}
