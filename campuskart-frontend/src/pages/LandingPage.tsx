import { ArrowRight, Bike, Shield, Wallet } from "lucide-react";
import { Link } from "react-router-dom";

export function LandingPage() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-6">
        <p className="font-display text-2xl text-campus-800">CampusKart</p>
        <div className="flex gap-3">
          <Link to="/login" className="rounded-full px-4 py-2 text-sm font-semibold text-ink-800">
            Sign in
          </Link>
          <Link to="/register" className="rounded-full bg-ink-900 px-4 py-2 text-sm font-semibold text-white">
            Join campus
          </Link>
        </div>
      </header>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-campus-600">Student errand marketplace</p>
          <h1 className="mt-4 font-display text-5xl leading-tight text-ink-900 sm:text-6xl">
            Need snacks from the gate? Send a request. Someone on campus runs it.
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-8 text-ink-700">
            CampusKart uses your existing Spring Boot backend: wallet escrow, a four-digit handover OTP, runner fees,
            and order chat. No fake catalogs, no payment gateway theater.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-full bg-campus-600 px-5 py-3 font-semibold text-white"
            >
              Create an account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/login" className="rounded-full border border-stone-300 px-5 py-3 font-semibold">
              I already have a wallet
            </Link>
          </div>
        </div>
        <div className="grid gap-4">
          {[
            {
              icon: Wallet,
              title: "Escrow first",
              copy: "Requests lock 50% of the expected total plus ₹2 per item unit. The backend is the source of truth.",
            },
            {
              icon: Bike,
              title: "Anyone can run",
              copy: "There is no separate supplier role. After you sign in as USER, you can accept available requests.",
            },
            {
              icon: Shield,
              title: "OTP at the door",
              copy: "Consumers share a four-digit code only at handover. The runner must mark purchased before completing.",
            },
          ].map((item) => (
            <article key={item.title} className="rounded-3xl bg-white p-5 shadow-card">
              <item.icon className="h-5 w-5 text-campus-600" />
              <h2 className="mt-3 font-display text-2xl">{item.title}</h2>
              <p className="mt-2 text-sm leading-6 text-ink-700">{item.copy}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
