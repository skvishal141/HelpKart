import type { AuthSession } from "../../types/auth";

export function displayName(session: AuthSession | null): string {
  return session?.name || session?.email || "Student";
}
