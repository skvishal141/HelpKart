import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Home, Package, User } from "lucide-react";

export function BottomNav() {
    const location = useLocation();
    const [isVisible, setIsVisible] = useState(true);

    useEffect(() => {
        let lastScrollY = window.scrollY;
        const threshold = 10;

        const handleScroll = () => {
            const currentScrollY = window.scrollY;

            // Always show when near the top of the page
            if (currentScrollY < 20) {
                setIsVisible(true);
                lastScrollY = currentScrollY;
                return;
            }

            const diff = currentScrollY - lastScrollY;
            if (Math.abs(diff) < threshold) return;

            // Hide on scroll down, show on scroll up
            setIsVisible(diff < 0);
            lastScrollY = currentScrollY;
        };

        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    // Always show the bar again when switching tabs
    useEffect(() => {
        setIsVisible(true);
    }, [location.pathname]);

    const navItems = [
        { name: "My Orders", path: "/app/requests", icon: Package },
        { name: "Home", path: "/app/dashboard", icon: Home },
        { name: "Profile", path: "/app/settings", icon: User },
    ];

    return (
        <nav
            className={`fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-slate-200 pb-[env(safe-area-inset-bottom)] transition-transform duration-300 ease-in-out ${
                isVisible ? "translate-y-0" : "translate-y-full"
            }`}
        >
            <div className="flex items-center justify-around h-16 max-w-md mx-auto">
                {navItems.map((item) => {
                    const isActive = location.pathname === item.path;
                    return (
                        <Link
                            key={item.name}
                            to={item.path}
                            className={`relative flex flex-col items-center justify-center flex-1 h-full gap-1 transition-colors ${
                                isActive
                                    ? "text-indigo-600"
                                    : "text-slate-500 hover:text-slate-800"
                            }`}
                        >
                            {/* LinkedIn-style top active indicator */}
                            {isActive && (
                                <span className="absolute top-0 left-4 right-4 h-[2.5px] bg-indigo-600 rounded-b-full" />
                            )}

                            <item.icon
                                className="w-5 h-5"
                                strokeWidth={isActive ? 2.4 : 1.8}
                            />
                            <span
                                className={`text-[11px] leading-none ${
                                    isActive ? "font-semibold text-indigo-600" : "font-medium text-slate-500"
                                }`}
                            >
                                {item.name}
                            </span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
}
