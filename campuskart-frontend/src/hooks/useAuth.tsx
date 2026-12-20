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

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<AuthSession | null>(() => readSession());

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isAuthenticated: Boolean(session?.token),
      setSession(next) {
        if (next?.token) {
          writeSession(next);
          setSessionState(next);
        } else {
          clearSession();
          setSessionState(null);
        }
      },
      async login(payload) {
        const response = await authApi.login(payload);
        const next: AuthSession = { token: response.token, email: payload.email };
        writeSession(next);
        setSessionState(next);
      },
      async register(payload) {
        const response = await authApi.register(payload);
        const next: AuthSession = {
          token: response.token,
          email: payload.email,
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
