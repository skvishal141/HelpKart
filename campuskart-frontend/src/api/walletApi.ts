import type { TopUpRequest, WalletResponse, WalletTransaction } from "../types/wallet";
import { apiClient } from "./client";

export async function getWallet(): Promise<WalletResponse> {
  const { data } = await apiClient.get<WalletResponse>("/api/wallet");
  return data;
}

export async function topUpWallet(payload: TopUpRequest): Promise<WalletResponse> {
  const { data } = await apiClient.post<WalletResponse>("/api/wallet/topup", payload);
  return data;
}

export async function getWalletTransactions(): Promise<WalletTransaction[]> {
  const { data } = await apiClient.get<unknown>("/api/wallet/transactions");
  return normalizeTransactions(data);
}

function normalizeTransactions(data: unknown): WalletTransaction[] {
  if (!Array.isArray(data)) return [];
  return data.map((entry) => {
    if (!entry || typeof entry !== "object") {
      return { raw: entry };
    }
    const record = entry as Record<string, unknown>;
    return {
      id: typeof record.id === "string" ? record.id : undefined,
      type: typeof record.type === "string" ? record.type : undefined,
      amount: typeof record.amount === "number" ? record.amount : Number(record.amount),
      description: typeof record.description === "string" ? record.description : undefined,
      createdAt: typeof record.createdAt === "string" ? record.createdAt : stringifyTimestamp(record.createdAt),
      raw: entry,
    };
  });
}

function stringifyTimestamp(value: unknown): string | undefined {
  if (Array.isArray(value) && value.length >= 3) {
    const [year, month, day, hour = 0, minute = 0, second = 0] = value as number[];
    const date = new Date(year, month - 1, day, hour, minute, second);
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
  }
  return undefined;
}
