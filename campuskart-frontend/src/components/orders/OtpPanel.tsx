import { ShieldCheck } from "lucide-react";

export function OtpPanel({ otp }: { otp: string | null }) {
  if (!otp) {
    return (
      <div className="rounded-3xl border border-stone-200 bg-white p-5">
        <p className="text-sm text-ink-500">Delivery OTP is not present on this order response.</p>
      </div>
    );
  }

  return (
    <section className="rounded-3xl border border-campus-100 bg-campus-50 p-5">
      <div className="flex items-center gap-2 text-campus-800">
        <ShieldCheck className="h-5 w-5" />
        <h3 className="font-semibold">Share this OTP only at handover</h3>
      </div>
      <p className="mt-3 font-display text-4xl tracking-[0.3em] text-ink-900">{otp}</p>
      <p className="mt-3 text-sm leading-6 text-ink-700">
        Give this four-digit code to your runner only when the items are in your hands. The backend currently also
        includes this OTP in available-order and supplier responses, so CampusKart hides it everywhere except this
        consumer view.
      </p>
    </section>
  );
}
