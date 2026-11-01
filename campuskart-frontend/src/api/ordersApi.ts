import type {
  AcceptOrderRequest,
  CancelOrderRequest,
  CreateOrderRequest,
  OrderResponse,
  RateSupplierRequest,
  VerifyOtpRequest,
} from "../types/order";
import { apiClient } from "./client";

export async function createOrder(payload: CreateOrderRequest): Promise<OrderResponse> {
  const { data } = await apiClient.post<OrderResponse>("/api/orders", payload);
  return data;
}

export async function getAvailableOrders(): Promise<OrderResponse[]> {
  const { data } = await apiClient.get<OrderResponse[]>("/api/orders/available");
  return data;
}

export async function getMyRequests(): Promise<OrderResponse[]> {
  const { data } = await apiClient.get<OrderResponse[]>("/api/orders/my-requests");
  return data;
}

export async function getMyDeliveries(): Promise<OrderResponse[]> {
  const { data } = await apiClient.get<OrderResponse[]>("/api/orders/my-deliveries");
  return data;
}

export async function acceptOrder(orderId: string, payload: AcceptOrderRequest): Promise<OrderResponse> {
  const { data } = await apiClient.patch<OrderResponse>(`/api/orders/${orderId}/accept`, payload);
  return data;
}

export async function markPurchased(orderId: string): Promise<OrderResponse> {
  const { data } = await apiClient.patch<OrderResponse>(`/api/orders/${orderId}/purchased`);
  return data;
}

export async function completeDelivery(orderId: string, payload: VerifyOtpRequest): Promise<OrderResponse> {
  const { data } = await apiClient.post<OrderResponse>(`/api/orders/${orderId}/complete`, payload);
  return data;
}

export async function cancelOrder(orderId: string, payload: CancelOrderRequest): Promise<string> {
  const { data } = await apiClient.patch<string>(`/api/orders/${orderId}/cancel`, payload);
  return data;
}

export async function rateSupplier(orderId: string, payload: RateSupplierRequest): Promise<string> {
  const { data } = await apiClient.post<string>(`/api/orders/${orderId}/rate-supplier`, payload);
  return data;
}
