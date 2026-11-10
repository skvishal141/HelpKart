import { Link, useLocation } from "react-router-dom";
import { Home, Package, User } from "lucide-react";

export function BottomNav() {
    const location = useLocation();

    const navItems = [
        { name: "My Orders", path: "/app/requests", icon: Package },
        { name: "Home", path: "/app/dashboard", icon: Home },
        { name: "Profile", path: "/app/settings", icon: User },
    ];

    return (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 rounded-t-3xl shadow-[0_-4px_20px_-10px_rgba(0,0,0,0.1)] px-6 py-4 z-50">
            <div className="flex justify-between items-center max-w-md mx-auto">
                {navItems.map((item) => {
                    // FIXED: Use exact path matching instead of .includes()
                    const isActive = location.pathname === item.path;
                    return (
                        <Link
                            key={item.name}
                            to={item.path}
                            className={`flex flex-col items-center gap-1.5 transition-colors ${
                                isActive ? "text-indigo-600" : "text-slate-400 hover:text-slate-600"
                            }`}
                        >
                            <div className={`p-2 rounded-xl ${isActive ? "bg-indigo-50" : ""}`}>
                                <item.icon className={`w-6 h-6 ${isActive ? "fill-indigo-600" : ""}`} strokeWidth={isActive ? 2.5 : 2} />
                            </div>
                            <span className={`text-xs font-semibold ${isActive ? "text-indigo-600" : "text-slate-500"}`}>
                                {item.name}
                            </span>
                        </Link>
                    );
                })}
            </div>
        </div>
    );
}
