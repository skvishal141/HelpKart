import { useState, useEffect } from "react";
import { useAuth } from "../hooks/useAuth";
import {
    ArrowRight,
    Package,
    ShoppingCart,
    Star,
    Menu,
    Coins,
    ShieldCheck,
    Clock,
    Wallet,
    Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { SlideMenu } from "../components/layout/SlideMenu";
import { ChatHeaderButton } from "../components/layout/ChatHeaderButton";

interface DashboardStats {
    totalEarnings: number;
    completedDeliveries: number;
    averageRating: number;
}

const BENEFITS = [
    {
        icon: Wallet,
        title: "Earn on Your Route",
        description: "Turn everyday travel or market trips into extra income.",
        bg: "bg-indigo-50",
        color: "text-[#5a32fa]",
    },
    {
        icon: Clock,
        title: "Fast Local Delivery",
        description: "Get essentials, food, or parcels delivered quickly by travellers.",
        bg: "bg-amber-50",
        color: "text-amber-500",
    },
    {
        icon: ShieldCheck,
        title: "Safe OTP Handover",
        description: "4-digit OTP verification ensures secure delivery every time.",
        bg: "bg-emerald-50",
        color: "text-emerald-600",
    },
    {
        icon: Users,
        title: "Trusted Community",
        description: "A reliable peer-to-peer network built for everyday convenience.",
        bg: "bg-sky-50",
        color: "text-sky-600",
    },
];

export function DashboardPage() {
    const { session } = useAuth();

    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [stats, setStats] = useState<DashboardStats | null>(null);
    const [loadingStats, setLoadingStats] = useState(true);

    const userInitial = session?.name ? session.name.charAt(0).toUpperCase() : "U";
    const userName = session?.name || "User";

    useEffect(() => {
        const fetchStats = async () => {
            try {
                let token = (session as { token?: string } | null)?.token;
                if (!token) {
                    const stored = localStorage.getItem("campuskart.auth");
                    if (stored) {
                        try {
                            token = JSON.parse(stored).token;
                        } catch {
                            token = stored;
                        }
                    }
                }

                if (!token) return;

                const baseUrl = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || "";
                const res = await fetch(`${baseUrl}/api/orders/dashboard/stats`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });

                if (!res.ok) throw new Error("Failed to fetch dashboard stats");
                const data: DashboardStats = await res.json();
                setStats(data);
            } catch (err) {
                console.error("Error loading dashboard stats:", err);
            } finally {
                setLoadingStats(false);
            }
        };

        fetchStats();
    }, [session]);

    return (
        <div className="min-h-screen bg-gradient-to-b from-indigo-50 via-white to-slate-50 pb-28 font-sans">

            {/* Slide-out Navigation Drawer */}
            <SlideMenu isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />

            {/* Header */}
            <header className="flex items-center justify-between px-5 pt-6 pb-2">
                <button
                    onClick={() => setIsMenuOpen(true)}
                    className="p-2 -ml-2 text-slate-700 hover:bg-slate-200 rounded-full transition-colors"
                >
                    <Menu className="w-6 h-6" />
                </button>
                <div className="flex items-center gap-2">
                    <div className="bg-indigo-600 p-1.5 rounded-lg text-white">
                        <ShoppingCart className="w-5 h-5" />
                    </div>
                    <span className="text-xl font-black text-slate-900 tracking-tight">
                        Help<span className="text-indigo-600">Kart</span>
                    </span>
                </div>
                <ChatHeaderButton />
            </header>

            <main className="px-5 mt-6 space-y-6">

                {/* User Greeting & Avatar */}
                <div className="flex items-center gap-4">
                    <div className="relative">
                        <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-full flex items-center justify-center text-white text-2xl font-bold shadow-md border-2 border-white">
                            {userInitial}
                        </div>
                        <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 rounded-full border-2 border-white"></div>
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                            Hi, {userName} <span className="text-2xl">👋</span>
                        </h1>
                    </div>
                </div>

                {/* Hero Slogan */}
                <div className="text-center pt-2 pb-2">
                    <h2 className="text-[2.2rem] font-black italic text-slate-900 tracking-tight leading-none">
                        Travel and <span className="text-amber-400 relative inline-block">
                            Earn
                            <span className="absolute -bottom-1 left-0 w-full h-1.5 bg-amber-400 rounded-full opacity-80"></span>
                        </span>
                    </h2>
                    <p className="mt-4 text-[15px] text-slate-700 font-medium">
                        Deliver on your way & make extra income.
                    </p>
                </div>

                {/* Action Cards */}
                <div className="grid grid-cols-2 gap-4">
                    <Link to="/app/available" className="relative overflow-hidden bg-[#5a32fa] rounded-[1.5rem] p-5 text-white shadow-xl shadow-indigo-200 group transition-transform active:scale-95 flex flex-col h-56">
                        <div className="bg-white/20 w-12 h-12 flex items-center justify-center rounded-2xl mb-auto backdrop-blur-sm relative">
                            <Package className="w-6 h-6 text-white" />
                            <div className="absolute -bottom-2 -right-2 bg-green-500 rounded-full p-1 border-2 border-[#5a32fa]">
                                <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                                </svg>
                            </div>
                        </div>
                        <div className="mt-4">
                            <h3 className="text-xl font-bold leading-tight mb-2">Accept<br />Request</h3>
                            <p className="text-[11px] text-indigo-100 mb-4 opacity-90 leading-tight pr-2">
                                Deliver orders on your travel route and earn extra.
                            </p>
                        </div>
                        <div className="absolute bottom-5 right-5 w-8 h-8 bg-white rounded-full flex items-center justify-center text-[#5a32fa] group-hover:translate-x-1 transition-transform">
                            <ArrowRight className="w-4 h-4" />
                        </div>
                    </Link>

                    <Link to="/app/create" className="relative bg-white rounded-[1.5rem] p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-50 group transition-transform active:scale-95 flex flex-col h-56">
                        <div className="bg-indigo-50 w-12 h-12 flex items-center justify-center rounded-2xl mb-auto text-[#5a32fa]">
                            <ShoppingCart className="w-6 h-6" />
                        </div>
                        <div className="mt-4">
                            <h3 className="text-xl font-bold leading-tight text-slate-900 mb-2">Place<br />Request</h3>
                            <p className="text-[11px] text-slate-500 mb-4 leading-tight pr-2">
                                Send a package with a traveller and save time.
                            </p>
                        </div>
                    </Link>
                </div>

                {/* Live Stats Row */}
                <div className="bg-white rounded-3xl p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-50 flex items-center justify-between">

                    <div className="flex flex-col items-center gap-1 flex-1">
                        <div className="flex items-center gap-1.5">
                            <Coins className="w-5 h-5 text-[#5a32fa]" />
                            <p className="text-lg font-bold text-slate-900">
                                {loadingStats
                                    ? "—"
                                    : `₹${(stats?.totalEarnings ?? 0).toLocaleString("en-IN")}`}
                            </p>
                        </div>
                        <p className="text-[10px] font-semibold text-slate-400">Total Earnings</p>
                    </div>

                    <div className="w-px h-8 bg-slate-100"></div>

                    <div className="flex flex-col items-center gap-1 flex-1">
                        <div className="flex items-center gap-1.5">
                            <Package className="w-5 h-5 text-[#5a32fa]" />
                            <p className="text-lg font-bold text-slate-900">
                                {loadingStats ? "—" : (stats?.completedDeliveries ?? 0)}
                            </p>
                        </div>
                        <p className="text-[10px] font-semibold text-slate-400">Deliveries</p>
                    </div>

                    <div className="w-px h-8 bg-slate-100"></div>

                    <div className="flex flex-col items-center gap-1 flex-1">
                        <div className="flex items-center gap-1.5">
                            <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                            <p className="text-lg font-bold text-slate-900">
                                {loadingStats
                                    ? "—"
                                    : stats && stats.averageRating > 0
                                        ? stats.averageRating.toFixed(1)
                                        : "N/A"}
                            </p>
                        </div>
                        <p className="text-[10px] font-semibold text-slate-400">Your Rating</p>
                    </div>

                </div>

                {/* Why Use HelpKart Section */}
                <section className="space-y-3 pt-1">
                    <div className="flex items-center justify-between px-1">
                        <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                            Why Use HelpKart?
                        </h3>
                        <span className="text-[11px] font-semibold text-[#5a32fa]">
                            Peer-to-Peer Delivery
                        </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        {BENEFITS.map(({ icon: Icon, title, description, bg, color }) => (
                            <div
                                key={title}
                                className="bg-white rounded-2xl p-4 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-50 flex flex-col gap-2"
                            >
                                <div className={`w-9 h-9 ${bg} ${color} rounded-xl flex items-center justify-center`}>
                                    <Icon className="w-4 h-4" />
                                </div>
                                <div>
                                    <h4 className="text-xs font-bold text-slate-900">{title}</h4>
                                    <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                                        {description}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

            </main>
        </div>
    );
}
