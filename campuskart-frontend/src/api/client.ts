import axios, { AxiosHeaders, type AxiosError } from "axios";
import { ApiError, type ApiErrorBody } from "../types/api";
import { clearSession, readSession } from "../utils/storage";

export const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ||
  (import.meta.env.VITE_API_URL as string | undefined) ||
  "https://helpkart-1.onrender.com";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

apiClient.interceptors.request.use((config) => {
  const session = readSession();
  if (session?.token) {
    const headers = AxiosHeaders.from(config.headers);
    headers.set("Authorization", `Bearer ${session.token}`);
    config.headers = headers;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorBody>) => {
    const status = error.response?.status ?? 0;
    const body = error.response?.data;
    const message = parseApiMessage(error, status);

    if (isLikelyInvalidSession(status, body)) {
      clearSession();
      if (window.location.pathname !== "/login") {
        window.location.assign("/login?reason=session");
      }
    }

    return Promise.reject(new ApiError(message, status, body?.error));
  },
);

function parseApiMessage(error: AxiosError<ApiErrorBody>, status: number): string {
  const body = error.response?.data;
  if (body && typeof body === "object" && typeof body.message === "string" && body.message.trim()) {
    return body.message;
  }

  if (!error.response) {
    return "Unable to reach HelpKart. Confirm the Render backend server is running.";
  }

  switch (status) {
    case 400:
      return "The server rejected this request.";
    case 401:
      return "Your session is no longer valid. Please sign in again.";
    case 403:
      return "You are not allowed to do that, or the server rejected the token.";
    case 404:
      return "That resource was not found.";
    case 409:
      return "This action conflicts with the current state.";
    case 429:
      return "Too many requests. Please wait a moment.";
    case 500:
      return "The server ran into an unexpected error.";
    default:
      return error.message || "Request failed.";
  }
}

function isLikelyInvalidSession(status: number, body: ApiErrorBody | undefined): boolean {
  const session = readSession();
  if (!session) return false;
  if (status === 401) return true;
  if (status !== 403) return false;
  const hasAppMessage = Boolean(body && typeof body.message === "string" && body.status === 403);
  return !hasAppMessage;
}
