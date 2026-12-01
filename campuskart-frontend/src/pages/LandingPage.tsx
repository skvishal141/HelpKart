import { ArrowRight, Bike, Shield, ShoppingCart, Wallet } from "lucide-react";
import { Link } from "react-router-dom";

export function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-indigo-50 via-white to-slate-50 text-slate-900">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6">
        <div className="flex items-center gap-2">
          <div className="rounded-xl bg-[#5a32fa] p-2 text-white shadow-sm">
            <ShoppingCart className="h-5 w-5" />
          </div>
          <span className="text-2xl font-black tracking-tight text-slate-900">
            Help<span className="text-[#5a32fa]">Kart</span>
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/login"
            className="rounded-full px-4 py-2 text-sm font-bold text-slate-700 hover:bg-indigo-50 transition-colors"
          >
            Sign in
          </Link>
          <Link
            to="/register"
            className="rounded-full bg-[#5a32fa] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-200 hover:bg-[#4822e0] transition-colors"
          >
            Join campus
          </Link>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-20 pt-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <span className="inline-flex items-center rounded-full bg-indigo-100/80 px-3.5 py-1 text-xs font-extrabold uppercase tracking-[0.16em] text-[#5a32fa]">
            Student errand marketplace
          </span>
          <h1 className="mt-5 text-4xl font-black leading-[1.12] tracking-tight text-slate-900 sm:text-6xl">
            Travel &{" "}
            <span className="relative inline-block text-amber-400">
              Earn
              <span className="absolute -bottom-1 left-0 h-1.5 w-full rounded-full bg-amber-400/80" />
            </span>{" "}
            on your campus route.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 sm:text-lg">
            Need snacks, stationery, or essentials from the gate? Place a request—or deliver orders
            along your way with escrow protection and 4-digit handover OTP.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-full bg-[#5a32fa] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-200 hover:bg-[#4822e0] transition-all"
            >
              Create an account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="rounded-full border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-800 shadow-xs hover:bg-slate-50 transition-colors"
            >
              I already have a wallet
            </Link>
          </div>
        </div>

        <div className="grid gap-4">
          {[
            {
              icon: Wallet,
              title: "Escrow first",
              copy: "Requests lock 50% of the expected total plus ₹2 per item unit so every runner is protected.",
            },
            {
              icon: Bike,
              title: "Anyone can run",
              copy: "Switch seamlessly between placing requests and accepting deliveries along your daily route.",
            },
            {
              icon: Shield,
              title: "OTP at the door",
              copy: "Share your 4-digit handover code only when your items arrive safely at your hostel room.",
            },
          ].map((item) => (
            <article
              key={item.title}
              className="rounded-[1.5rem] border border-slate-100 bg-white p-5 shadow-[0_8px_30px_rgba(15,23,42,0.04)]"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-[#5a32fa]">
                <item.icon className="h-5 w-5" />
              </div>
              <h2 className="mt-3 text-lg font-extrabold text-slate-900">{item.title}</h2>
              <p className="mt-1.5 text-sm leading-6 text-slate-600">{item.copy}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
