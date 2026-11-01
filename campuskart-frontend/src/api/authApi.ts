import type { AuthenticationResponse, LoginRequest, RegisterRequest } from "../types/auth";
import { apiClient } from "./client";

export async function register(payload: RegisterRequest): Promise<AuthenticationResponse> {
  const { data } = await apiClient.post<AuthenticationResponse>("/api/auth/register", payload);
  return data;
}

export async function login(payload: LoginRequest): Promise<AuthenticationResponse> {
  const { data } = await apiClient.post<AuthenticationResponse>("/api/auth/login", payload);
  return data;
}
