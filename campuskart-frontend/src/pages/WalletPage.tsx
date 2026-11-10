import { useEffect, useState } from "react";
import { getWallet, getWalletTransactions, topUpWallet } from "../api/walletApi";
import { EmptyState } from "../components/common/EmptyState";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { Field, inputClass } from "../components/common/FormField";
import { Spinner } from "../components/common/Spinner";
import { SuccessBanner } from "../components/common/SuccessBanner";
import type { WalletResponse, WalletTransaction } from "../types/wallet";
import { getErrorMessage } from "../utils/errors";
import { formatInr, toNumber } from "../utils/money";
import { formatTimestamp } from "../utils/status";

export function WalletPage() {
  const [wallet, setWallet] = useState<WalletResponse | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [txError, setTxError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState("100");
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      setLoading(true);
      setError(null);
      setWallet(await getWallet());
      try {
        setTxError(null);
        setTransactions(await getWalletTransactions());
      } catch (err) {
        setTxError(
            getErrorMessage(
                err,
                "Transaction history could not be read. The backend returns JPA entities, which can fail to serialize.",
            ),
        );
      }
    } catch (err) {
      setError(getErrorMessage(err, "Could not load wallet."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  if (loading) return <Spinner label="Loading wallet" />;

  return (
      <div className="space-y-6">
        <h1 className="font-display text-4xl">Wallet</h1>
        {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
        {notice ? <SuccessBanner message={notice} /> : null}
        {wallet ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <article className="rounded-3xl bg-slate-900 p-6 text-white">
                <p className="text-sm text-stone-300">Available balance</p>
                <p className="mt-2 font-display text-4xl">{formatInr(wallet.balance)}</p>
              </article>
              <article className="rounded-3xl bg-white p-6 shadow-card">
                <p className="text-sm text-slate-500">Locked escrow</p>
                <p className="mt-2 font-display text-4xl">{formatInr(wallet.lockedEscrow)}</p>
              </article>
            </div>
        ) : null}

        <form
            className="max-w-md rounded-3xl bg-white p-5 shadow-card"
            onSubmit={async (event) => {
              event.preventDefault();
              try {
                setBusy(true);
                setError(null);
                const updated = await topUpWallet({ amount: Number(amount) });
                setWallet(updated);
                setNotice("Development top-up applied. This endpoint credits the wallet directly; it is not a payment gateway.");
                setTransactions(await getWalletTransactions().catch(() => transactions));
              } catch (err) {
                setError(getErrorMessage(err, "Top-up failed."));
              } finally {
                setBusy(false);
              }
            }}
        >
          <h2 className="font-display text-2xl">Development top-up</h2>
          <p className="mt-2 text-sm text-slate-500">
            POST /api/wallet/topup increases the balance immediately. There is no UPI, card, or settlement flow.
          </p>
          <div className="mt-4">
            <Field label="Amount (₹)">
              <input
                  type="number"
                  min={1}
                  step="0.01"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  className={inputClass}
              />
            </Field>
          </div>
          <button
              type="submit"
              disabled={busy}
              className="mt-4 rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            Credit wallet
          </button>
        </form>

        <section>
          <h2 className="font-display text-2xl">Transactions</h2>
          {txError ? <div className="mt-3"><ErrorBanner message={txError} onRetry={() => void load()} /></div> : null}
          {!txError && transactions.length === 0 ? (
              <div className="mt-3">
                <EmptyState title="No movements yet" description="Top-ups, escrow locks, and delivery earnings will appear here." />
              </div>
          ) : (
              <ul className="mt-4 divide-y divide-stone-200 rounded-3xl bg-white">
                {transactions.map((tx, index) => (
                    <li key={tx.id ?? `tx-${index}`} className="flex items-center justify-between px-5 py-4 text-sm">
                      <div>
                        <p className="font-semibold">{tx.type ?? "UNKNOWN"}</p>
                        <p className="text-slate-500">{tx.description ?? "No description"}</p>
                        <p className="text-xs text-slate-500">{formatTimestamp(tx.createdAt)}</p>
                      </div>
                      <p className="font-semibold">{formatInr(toNumber(tx.amount))}</p>
                    </li>
                ))}
              </ul>
          )}
        </section>
      </div>
  );
}
