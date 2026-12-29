import { useState } from "react";
import { X, User, LogOut, Clock, Coins, ChevronRight, Bell } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { FeedbackDrawerItem } from "../FeedbackDrawerItem";
import { enablePushNotifications, unregisterPushNotifications } from "../../utils/fcm";

interface SlideMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SlideMenu({ isOpen, onClose }: SlideMenuProps) {
  const auth = useAuth();
  const { session, logout } = auth;
  const navigate = useNavigate();
  const [pushBusy, setPushBusy] = useState(false);
  const [pushStatus, setPushStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const authRecord = auth as unknown as {
    token?: string | null;
    accessToken?: string | null;
    session?: {
      token?: string | null;
      accessToken?: string | null;
      jwt?: string | null;
    } | null;
  };

  const authToken =
    authRecord.token ??
    authRecord.accessToken ??
    authRecord.session?.token ??
    authRecord.session?.accessToken ??
    authRecord.session?.jwt ??
    localStorage.getItem("token") ??
    localStorage.getItem("campuskart_token") ??
    localStorage.getItem("helpkart_token") ??
    null;

  const userInitial = session?.name ? session.name.charAt(0).toUpperCase() : "U";
  const userName = session?.name || "User";
  const userEmail = session?.email || "student@curaj.ac.in";
  const notifGranted =
    typeof Notification !== "undefined" && Notification.permission === "granted";

  const handleEnableNotifications = async () => {
    if (!authToken) {
      setPushStatus({ ok: false, text: "Please log in first to enable notifications." });
      return;
    }
    try {
      setPushBusy(true);
      setPushStatus(null);
      const res = await enablePushNotifications(authToken);
      setPushStatus({ ok: res.ok, text: res.message });
    } catch (err) {
      setPushStatus({
        ok: false,
        text: err instanceof Error ? err.message : "Could not enable notifications.",
      });
    } finally {
      setPushBusy(false);
    }
  };

  const handleLogout = () => {
    void unregisterPushNotifications(authToken);
    if (logout) logout();
    navigate("/login", { replace: true });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Sliding Drawer */}
      <div className="absolute inset-y-0 left-0 max-w-xs w-full bg-white shadow-2xl flex flex-col transform transition-transform duration-300 ease-in-out">
        {/* Drawer Header with User Info */}
        <div className="p-6 bg-gradient-to-br from-indigo-600 to-violet-700 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-white/80 hover:text-white rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-4 mt-4">
            <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center text-white text-2xl font-bold border-2 border-white/40 shadow-inner">
              {userInitial}
            </div>
            <div className="overflow-hidden">
              <h2 className="text-lg font-bold truncate">{userName}</h2>
              <p className="text-xs text-indigo-100 truncate opacity-90">{userEmail}</p>
            </div>
          </div>
        </div>

        {/* Menu Options Links */}
        <div className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
          <Link
            to="/app/settings"
            onClick={onClose}
            className="flex items-center justify-between p-3.5 rounded-2xl hover:bg-slate-50 text-slate-700 font-semibold transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                <User className="w-5 h-5" />
              </div>
              <span>Edit Profile & Details</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>

          <Link
            to="/app/wallet"
            onClick={onClose}
            className="flex items-center justify-between p-3.5 rounded-2xl hover:bg-slate-50 text-slate-700 font-semibold transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-50 text-amber-600 rounded-xl group-hover:bg-amber-500 group-hover:text-white transition-colors">
                <Coins className="w-5 h-5" />
              </div>
              <span>Total Earnings & Wallet</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>

          <Link
            to="/app/history"
            onClick={onClose}
            className="flex items-center justify-between p-3.5 rounded-2xl hover:bg-slate-50 text-slate-700 font-semibold transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-violet-50 text-violet-600 rounded-xl group-hover:bg-violet-600 group-hover:text-white transition-colors">
                <Clock className="w-5 h-5" />
              </div>
              <span>Activity History (Orders)</span>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </Link>

          <div className="space-y-1">
            <button
              type="button"
              data-no-zoom
              disabled={pushBusy}
              onClick={() => void handleEnableNotifications()}
              className="w-full flex items-center justify-between p-3.5 rounded-2xl hover:bg-slate-50 text-slate-700 font-semibold transition-colors group disabled:opacity-60"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                  <Bell className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <span className="block text-sm">
                    {pushBusy
                      ? "Enabling..."
                      : notifGranted
                        ? "Notifications Enabled"
                        : "Enable Notifications"}
                  </span>
                  <span className="block text-[11px] font-medium text-slate-400">
                    {notifGranted ? "Tap to re-sync this device" : "Get order & chat alerts"}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400" />
            </button>
            {pushStatus ? (
              <p
                className={`px-3 text-[11px] font-semibold ${
                  pushStatus.ok ? "text-emerald-700" : "text-rose-600"
                }`}
              >
                {pushStatus.text}
              </p>
            ) : null}
          </div>

          <FeedbackDrawerItem token={authToken} />

          <div className="pt-4 mt-4 border-t border-slate-100">
            <button
              onClick={() => {
                onClose();
                handleLogout();
              }}
              className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-red-50 hover:bg-red-100 text-red-600 font-semibold transition-colors group"
            >
              <div className="flex items-center gap-3">
                <div className="p-2 bg-red-100 text-red-600 rounded-xl group-hover:bg-red-600 group-hover:text-white transition-colors">
                  <LogOut className="w-5 h-5" />
                </div>
                <span>Log Out</span>
              </div>
              <ChevronRight className="w-4 h-4 text-red-400" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
