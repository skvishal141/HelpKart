import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import * as authApi from "../api/authApi";
import type { AuthSession, LoginRequest, RegisterRequest } from "../types/auth";
import { clearSession, readSession, writeSession } from "../utils/storage";

interface AuthContextValue {
  session: AuthSession | null;
  isAuthenticated: boolean;
  setSession: (next: AuthSession | null) => void;
  login: (payload: LoginRequest) => Promise<void>;
  register: (payload: RegisterRequest) => Promise<void>;
  logout: () => void;
}

function extractEmailFromJwt(token: string): string {
  try {
    const part = token.split(".")[1];
    if (!part) return "";
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "=",
    );
    const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
    if (typeof payload.email === "string" && payload.email.trim()) {
      return payload.email.trim().toLowerCase();
    }
    if (typeof payload.sub === "string" && payload.sub.trim()) {
      return payload.sub.trim().toLowerCase();
    }
    return "";
  } catch {
    return "";
  }
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<AuthSession | null>(() => readSession());

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isAuthenticated: Boolean(session?.token),
      setSession(next) {
        if (next?.token) {
          const normalized: AuthSession = {
            ...next,
            email: next.email?.trim().toLowerCase() || extractEmailFromJwt(next.token),
          };
          writeSession(normalized);
          setSessionState(normalized);
        } else {
          clearSession();
          setSessionState(null);
        }
      },
      async login(payload) {
        const response = await authApi.login(payload);
        const next: AuthSession = {
          token: response.token,
          email: payload.email.trim().toLowerCase(),
        };
        writeSession(next);
        setSessionState(next);
      },
      async register(payload) {
        const response = await authApi.register(payload);
        const next: AuthSession = {
          token: response.token,
          email: payload.email.trim().toLowerCase(),
          name: payload.name,
        };
        writeSession(next);
        setSessionState(next);
      },
      logout() {
        clearSession();
        setSessionState(null);
      },
    }),
    [session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
