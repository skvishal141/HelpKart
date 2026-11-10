import { useEffect, useState } from "react";
import { getMyRequests, getMyDeliveries } from "../api/ordersApi";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { Spinner } from "../components/common/Spinner";
import { EmptyState } from "../components/common/EmptyState";
import { StatusBadge } from "../components/orders/StatusBadge";
import type { OrderResponse } from "../types/order";
import { formatInr } from "../utils/money";
import { formatTimestamp } from "../utils/status";
import { ShoppingBag, Truck, ArrowUpRight, ArrowDownLeft } from "lucide-react";
import { Link } from "react-router-dom";

export function HistoryPage() {
    const [activities, setActivities] = useState<(OrderResponse & { role: 'consumer' | 'supplier' })[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        async function loadHistory() {
            try {
                setLoading(true);
                setError(null);

                // Fetch both consumer requests and runner deliveries simultaneously
                const [requests, deliveries] = await Promise.all([
                    getMyRequests(),
                    getMyDeliveries()
                ]);

                const formattedRequests = requests.map(item => ({ ...item, role: 'consumer' as const }));
                const formattedDeliveries = deliveries.map(item => ({ ...item, role: 'supplier' as const }));

                // Merge and sort by creation timestamp (newest first)
                const combined = [...formattedRequests, ...formattedDeliveries].sort((a, b) => {
                    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                });

                // Remove duplicates if an order appears in both lists
                const uniqueActivities = Array.from(new Map(combined.map(item => [item.id, item])).values());

                setActivities(uniqueActivities);
            } catch (err) {
                setError("Could not load your activity history.");
            } finally {
                setLoading(false);
            }
        }

        void loadHistory();
    }, []);

    if (loading) return <Spinner label="Loading activity history" />;

    return (
        <div className="space-y-6 pb-24">
            <div>
                <h1 className="font-display text-3xl font-bold text-slate-900">Activity History</h1>
                <p className="mt-1 text-sm text-slate-500">Track all your placed requests and accepted runner jobs.</p>
            </div>

            {error ? <ErrorBanner message={error} /> : null}

            {!loading && activities.length === 0 ? (
                <EmptyState
                    title="No activity yet"
                    description="Your placed requests and delivery runs will appear here once you start using HelpKart."
                />
            ) : (
                <div className="space-y-3">
                    {activities.map((item) => {
                        const isConsumer = item.role === 'consumer';
                        return (
                            <Link
                                key={`${item.id}-${item.role}`}
                                to={`/app/orders/${item.id}?view=${item.role}`}
                                className="block bg-white rounded-3xl p-5 shadow-[0_4px_20px_rgb(0,0,0,0.03)] border border-slate-100 hover:border-indigo-200 transition-all"
                            >
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-2">
                                        <div className={`p-2 rounded-xl ${isConsumer ? 'bg-indigo-50 text-indigo-600' : 'bg-amber-50 text-amber-600'}`}>
                                            {isConsumer ? <ShoppingBag className="w-4 h-4" /> : <Truck className="w-4 h-4" />}
                                        </div>
                                        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      {isConsumer ? 'Placed Request' : 'Delivery Run'}
                    </span>
                                    </div>
                                    <StatusBadge status={item.status} />
                                </div>

                                <div className="flex justify-between items-start mt-2">
                                    <div>
                                        <p className="text-sm font-bold text-slate-800">{item.deliveryLocation}</p>
                                        <p className="text-xs text-slate-400 mt-0.5">{formatTimestamp(item.createdAt)}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-bold text-slate-900">
                                            {formatInr(isConsumer ? item.expectedTotalAmount : (item.supplierDeliveryFee ?? 0))}
                                        </p>
                                        <p className="text-[10px] text-slate-400">{isConsumer ? 'Total Amount' : 'Delivery Fee'}</p>
                                    </div>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}
        </div>
    );
}