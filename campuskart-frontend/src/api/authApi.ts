import type { AuthenticationResponse, LoginRequest, RegisterRequest } from "../types/auth";
import { apiClient } from "./client";

export async function register(payload: RegisterRequest): Promise<AuthenticationResponse> {
  const { data } = await apiClient.post<AuthenticationResponse>("/api/auth/register", payload);
  return data;
}

export async function login(payload: LoginRequest | { email: string; password: string } | string): Promise<AuthenticationResponse> {
  // If payload was accidentally passed as a raw string (e.g., just the email),
  // automatically wrap it into the expected object structure to prevent Spring Boot JSON parsing crashes.
  const requestBody = typeof payload === "string"
      ? { email: payload, password: "" }
      : payload;

  const { data } = await apiClient.post<AuthenticationResponse>("/api/auth/login", requestBody);
  return data;
}
