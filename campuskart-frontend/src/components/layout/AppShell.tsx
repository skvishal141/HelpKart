import { Outlet } from "react-router-dom";
import { BottomNav } from "./BottomNav";

export function AppShell() {
  return (
      <div className="min-h-screen bg-slate-50 font-sans">
        <main className="mx-auto max-w-md w-full relative h-full">
          {/* Render child routes (like Dashboard, My Orders, etc) */}
          <Outlet />
        </main>

        {/* Our new fixed bottom navigation */}
        <BottomNav />
      </div>
  );
}
