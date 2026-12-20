export type OrderStatus =
  | "PENDING_ACCEPTANCE"
  | "ACCEPTED"
  | "PURCHASED"
  | "DELIVERED"
  | "CANCELLED";

export interface OrderItemRequest {
  productName: string;
  quantity: number;
  expectedPrice: number;
}

export interface CreateOrderRequest {
  deliveryLocation: string;
  items: OrderItemRequest[];
}

export interface AcceptOrderRequest {
  deliveryFee: number;
}

export interface VerifyOtpRequest {
  otp: string;
}

export interface CancelOrderRequest {
  reason: string;
}

export interface RateSupplierRequest {
  rating: number;
}

export interface OrderItemResponse {
  id: string;
  productName: string;
  quantity: number;
  expectedPrice: number;
}

export interface OrderResponse {
  id: string;
  consumerName: string;
  supplierName: string | null;
  deliveryLocation: string;
  status: OrderStatus;
  expectedTotalAmount: number;
  escrowAmount: number;
  appCommission: number;
  supplierDeliveryFee: number | null;
  deliveryOtp: string | null;
  rating?: number | null;
  items: OrderItemResponse[];
  createdAt: string;
}

export type OrderViewerRole = "consumer" | "supplier" | "available";
