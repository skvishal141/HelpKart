import {
  Bike,
  LogOut,
  Menu,
  PlusCircle,
  Settings,
  ShoppingBag,
  Wallet,
  X,
} from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { displayName } from "../../features/session/displayName";
import { useAuth } from "../../hooks/useAuth";

const links = [
  { to: "/app/create", label: "New request", icon: PlusCircle },
  { to: "/app/available", label: "Available", icon: Bike },
  { to: "/app/requests", label: "My requests", icon: ShoppingBag },
  { to: "/app/deliveries", label: "My runs", icon: Bike },
  { to: "/app/wallet", label: "Wallet", icon: Wallet },
  { to: "/app/settings", label: "Privacy", icon: Settings },
];

export function AppShell() {
  const { session, logout } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#f6f1ea]">
      <header className="sticky top-0 z-40 border-b border-stone-200 bg-[#f6f1ea]/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <NavLink to="/app/requests" className="font-display text-2xl text-campus-800">
            CampusKart
          </NavLink>
          <nav className="hidden items-center gap-1 lg:flex">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `rounded-full px-3 py-2 text-sm font-semibold ${
                    isActive ? "bg-ink-900 text-white" : "text-ink-700 hover:bg-white"
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <p className="hidden text-xs text-ink-500 sm:block">{displayName(session)}</p>
            <button
              type="button"
              onClick={logout}
              className="hidden items-center gap-2 rounded-full border border-stone-300 px-3 py-2 text-sm font-semibold lg:inline-flex"
            >
              <LogOut className="h-4 w-4" />
              Log out
            </button>
            <button type="button" className="rounded-full p-2 lg:hidden" onClick={() => setOpen((value) => !value)} aria-label="Toggle menu">
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        {open ? (
          <nav className="grid gap-1 border-t border-stone-200 px-4 py-3 lg:hidden">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                className="rounded-2xl px-3 py-3 text-sm font-semibold text-ink-800 hover:bg-white"
              >
                {link.label}
              </NavLink>
            ))}
            <button type="button" onClick={logout} className="rounded-2xl px-3 py-3 text-left text-sm font-semibold text-red-700">
              Log out
            </button>
          </nav>
        ) : null}
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
