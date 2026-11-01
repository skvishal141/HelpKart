export type TransactionType =
  | "WALLET_TOPUP"
  | "ESCROW_LOCK"
  | "ESCROW_REFUND"
  | "DELIVERY_EARNING"
  | "COMMISSION_DEDUCTION";

export interface WalletResponse {
  id: string;
  balance: number;
  lockedEscrow: number;
}

export interface TopUpRequest {
  amount: number;
}

export interface WalletTransaction {
  id?: string;
  type?: TransactionType | string;
  amount?: number;
  description?: string;
  createdAt?: string;
  raw: unknown;
}
