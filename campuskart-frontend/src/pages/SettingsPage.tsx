import { useState } from "react";
import { updatePhoneVisibility } from "../api/usersApi";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { SuccessBanner } from "../components/common/SuccessBanner";
import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../utils/errors";

export function SettingsPage() {
  const { session } = useAuth();
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <section className="max-w-xl space-y-4">
      <h1 className="font-display text-4xl">Privacy</h1>
      <p className="text-sm text-ink-500">
        Signed in as {session?.email}. There is no profile-fetch endpoint, so CampusKart cannot show your stored name,
        ratings, or current phone-visibility flag.
      </p>
      {error ? <ErrorBanner message={error} /> : null}
      {notice ? <SuccessBanner message={notice} /> : null}
      <form
        className="rounded-3xl bg-white p-5 shadow-card"
        onSubmit={async (event) => {
          event.preventDefault();
          try {
            setBusy(true);
            setError(null);
            const message = await updatePhoneVisibility(visible);
            setNotice(typeof message === "string" ? message : "Privacy settings updated");
          } catch (err) {
            setError(getErrorMessage(err, "Could not update privacy."));
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" checked={visible} onChange={(event) => setVisible(event.target.checked)} className="mt-1" />
          <span>
            Make my phone number visible on orders.
            <span className="mt-1 block text-ink-500">
              The current OrderResponse DTO still does not include phone fields, so this preference is stored but not
              shown in listings yet.
            </span>
          </span>
        </label>
        <button
          type="submit"
          disabled={busy}
          className="mt-5 rounded-full bg-campus-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          Save preference
        </button>
      </form>
    </section>
  );
}
