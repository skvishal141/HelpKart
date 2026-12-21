import { useEffect, useMemo, useState } from "react";
import {
  Award,
  Check,
  Copy,
  Download,
  Edit3,
  Flame,
  LogOut,
  Package,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  Wallet,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { updatePhoneVisibility } from "../api/usersApi";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { SuccessBanner } from "../components/common/SuccessBanner";
import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../utils/errors";
import {
  generateStoryCardBlob,
  shareOrDownloadStory,
  type StoryCardData,
} from "../utils/storyCardGenerator";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "https://helpkart-1.onrender.com";

interface DashboardStats {
  totalDeliveries: number;
  totalEarnings: number;
  completedRequests: number;
  averageRating?: number;
}

interface ActivityItem {
  id: string | number;
  title: string;
  subtitle: string;
  amount?: number;
  status?: string;
  createdAt?: string;
}

interface Achievement {
  id: string;
  emoji: string;
  title: string;
  message: string;
  requirementLabel: string;
  unlocked: boolean;
  progress: number;
  accentFrom: string;
  accentTo: string;
  celebrationEmojis: string[];
}

function useAnimatedNumber(target: number, duration = 700) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced || target <= 0) {
      setValue(target);
      return;
    }
    let start: number | null = null;
    let frame = 0;
    const step = (ts: number) => {
      if (start === null) start = ts;
      const pct = Math.min((ts - start) / duration, 1);
      setValue(Math.round(target * (1 - Math.pow(1 - pct, 3))));
      if (pct < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return value;
}

export function SettingsPage() {
  const navigate = useNavigate();
  const { session, setSession, logout } = useAuth();

  // Display name state
  const [displayName, setDisplayName] = useState(
    session?.name || session?.email?.split("@")[0] || "HelpKart Explorer",
  );
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState(displayName);

  // Privacy toggle state (existing functionality)
  const [visible, setVisible] = useState(false);
  const [privacyError, setPrivacyError] = useState<string | null>(null);
  const [privacyNotice, setPrivacyNotice] = useState<string | null>(null);
  const [privacyBusy, setPrivacyBusy] = useState(false);

  // Real backend stats & activity
  const [stats, setStats] = useState<DashboardStats>({
    totalDeliveries: 0,
    totalEarnings: 0,
    completedRequests: 0,
  });
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Celebration overlay & sharing
  const [celebration, setCelebration] = useState<{
    emoji: string;
    title: string;
    subtitle: string;
    confetti: string[];
  } | null>(null);
  const [sharingId, setSharingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const animatedDeliveries = useAnimatedNumber(stats.totalDeliveries);
  const animatedEarnings = useAnimatedNumber(stats.totalEarnings);
  const animatedRequests = useAnimatedNumber(stats.completedRequests);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  }

  // Fetch real backend data
  useEffect(() => {
    let active = true;
    async function loadProfileData() {
      if (!session?.token) {
        setLoading(false);
        return;
      }
      const headers = { Authorization: `Bearer ${session.token}` };

      try {
        const [statsRes, deliveriesRes, requestsRes] = await Promise.allSettled([
          fetch(`${API_BASE}/api/orders/dashboard-stats`, { headers }),
          fetch(`${API_BASE}/api/orders/my-deliveries`, { headers }),
          fetch(`${API_BASE}/api/orders/my-requests`, { headers }),
        ]);

        let nextStats: DashboardStats = {
          totalDeliveries: 0,
          totalEarnings: 0,
          completedRequests: 0,
        };
        const recent: ActivityItem[] = [];

        if (statsRes.status === "fulfilled" && statsRes.value.ok) {
          const s = await statsRes.value.json().catch(() => ({}));
          nextStats = {
            totalDeliveries: Number(s.completedDeliveries ?? s.totalDeliveries ?? 0),
            totalEarnings: Math.round(Number(s.totalEarnings ?? 0)),
            completedRequests: Number(s.completedRequests ?? 0),
            averageRating: s.averageRating ? Number(s.averageRating) : undefined,
          };
        }

        if (deliveriesRes.status === "fulfilled" && deliveriesRes.value.ok) {
          const list = await deliveriesRes.value.json().catch(() => []);
          if (Array.isArray(list)) {
            const completed = list.filter(
              (o) => o.status === "DELIVERED" || o.status === "COMPLETED",
            );
            if (nextStats.totalDeliveries === 0 && completed.length > 0) {
              nextStats.totalDeliveries = completed.length;
            }
            list.slice(0, 4).forEach((o) => {
              recent.push({
                id: `del-${o.id}`,
                title: o.itemName || o.description || `Delivery #${o.id}`,
                subtitle: `Delivery • ${o.status || "ACTIVE"}`,
                amount: Number(o.deliveryFee ?? o.reward ?? 0) || undefined,
                status: o.status,
                createdAt: o.createdAt,
              });
            });
          }
        }

        if (requestsRes.status === "fulfilled" && requestsRes.value.ok) {
          const list = await requestsRes.value.json().catch(() => []);
          if (Array.isArray(list)) {
            const completed = list.filter(
              (o) => o.status === "DELIVERED" || o.status === "COMPLETED",
            );
            if (nextStats.completedRequests === 0 && completed.length > 0) {
              nextStats.completedRequests = completed.length;
            }
            list.slice(0, 3).forEach((o) => {
              recent.push({
                id: `req-${o.id}`,
                title: o.itemName || o.description || `Request #${o.id}`,
                subtitle: `Request • ${o.status || "OPEN"}`,
                status: o.status,
                createdAt: o.createdAt,
              });
            });
          }
        }

        if (active) {
          setStats(nextStats);
          setActivities(recent.slice(0, 5));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProfileData();
    return () => {
      active = false;
    };
  }, [session?.token]);

  const achievements = useMemo<Achievement[]>(() => {
    const d = stats.totalDeliveries;
    const e = stats.totalEarnings;
    return [
      {
        id: "first-delivery",
        emoji: "🏆",
        title: "First Delivery",
        message: "Your first delivery! The journey begins!",
        requirementLabel: "1 delivery",
        unlocked: d >= 1,
        progress: Math.min(100, (d / 1) * 100),
        accentFrom: "#4f46e5",
        accentTo: "#7c3aed",
        celebrationEmojis: ["🎉", "🏆", "📦", "✨"],
      },
      {
        id: "getting-started",
        emoji: "🚀",
        title: "Rising Runner",
        message: "You're getting started — 5 deliveries strong!",
        requirementLabel: "5 deliveries",
        unlocked: d >= 5,
        progress: Math.min(100, (d / 5) * 100),
        accentFrom: "#5a32fa",
        accentTo: "#2563eb",
        celebrationEmojis: ["🚀", "⚡", "🎉", "📦"],
      },
      {
        id: "helpkart-pro",
        emoji: "🔥",
        title: "HelpKart Pro",
        message: "You're becoming a HelpKart pro!",
        requirementLabel: "10 deliveries",
        unlocked: d >= 10,
        progress: Math.min(100, (d / 10) * 100),
        accentFrom: "#ea580c",
        accentTo: "#5a32fa",
        celebrationEmojis: ["🔥", "🏆", "🚀", "✨"],
      },
      {
        id: "helpkart-champion",
        emoji: "👑",
        title: "HelpKart Champion",
        message: "You're a HelpKart champion with 50+ deliveries!",
        requirementLabel: "50 deliveries",
        unlocked: d >= 50,
        progress: Math.min(100, (d / 50) * 100),
        accentFrom: "#d97706",
        accentTo: "#5a32fa",
        celebrationEmojis: ["👑", "🎉", "🏆", "💎"],
      },
      {
        id: "earn-100",
        emoji: "💰",
        title: "First ₹100 Earned",
        message: "Your first earning milestone on HelpKart!",
        requirementLabel: "₹100 earned",
        unlocked: e >= 100,
        progress: Math.min(100, (e / 100) * 100),
        accentFrom: "#059669",
        accentTo: "#5a32fa",
        celebrationEmojis: ["💰", "🎉", "✨", "🙌"],
      },
      {
        id: "earn-500",
        emoji: "🤑",
        title: "₹500 Club",
        message: "Your earnings are growing every trip!",
        requirementLabel: "₹500 earned",
        unlocked: e >= 500,
        progress: Math.min(100, (e / 500) * 100),
        accentFrom: "#0d9488",
        accentTo: "#4f46e5",
        celebrationEmojis: ["🤑", "💸", "🚀", "✨"],
      },
      {
        id: "earn-1000",
        emoji: "💸",
        title: "₹1,000+ Earner",
        message: "You're making every journey count!",
        requirementLabel: "₹1,000 earned",
        unlocked: e >= 1000,
        progress: Math.min(100, (e / 1000) * 100),
        accentFrom: "#16a34a",
        accentTo: "#4822e0",
        celebrationEmojis: ["💸", "👑", "🔥", "🎉"],
      },
    ];
  }, [stats]);

  const unlockedAchievements = useMemo(
    () => achievements.filter((a) => a.unlocked),
    [achievements],
  );

  const currentLevel = useMemo(() => {
    if (stats.totalDeliveries >= 50) return { title: "HelpKart Champion", emoji: "👑" };
    if (stats.totalDeliveries >= 10) return { title: "HelpKart Pro", emoji: "🔥" };
    if (stats.totalDeliveries >= 5) return { title: "Rising Runner", emoji: "🚀" };
    if (stats.totalDeliveries >= 1) return { title: "Campus Helper", emoji: "🏆" };
    return { title: "Campus Explorer", emoji: "✨" };
  }, [stats.totalDeliveries]);

  useEffect(() => {
    if (loading) return;
    const highest = unlockedAchievements[unlockedAchievements.length - 1];
    const seenKey = `hk_celebrated_${highest?.id || "welcome"}`;
    if (sessionStorage.getItem(seenKey)) return;

    sessionStorage.setItem(seenKey, "1");
    if (highest) {
      triggerCelebration(highest.emoji, highest.title, highest.message, highest.celebrationEmojis);
    } else {
      triggerCelebration(
        "👋",
        `Hey ${displayName}, great to see you!`,
        "Complete your first delivery to unlock your first trophy.",
        ["👋", "✨", "🎉", "🛒"],
      );
    }
  }, [loading, unlockedAchievements, displayName]);

  function triggerCelebration(emoji: string, title: string, subtitle: string, confetti: string[]) {
    setCelebration({ emoji, title, subtitle, confetti });
    setTimeout(() => {
      setCelebration((curr) => (curr?.title === title ? null : curr));
    }, 3200);
  }

  function handleReplayCelebration() {
    const highest = unlockedAchievements[unlockedAchievements.length - 1];
    if (highest) {
      triggerCelebration(highest.emoji, highest.title, highest.message, highest.celebrationEmojis);
    } else {
      triggerCelebration(
        "✨",
        `Welcome to your HelpKart Journey, ${displayName}!`,
        "Every trip is an opportunity to help & earn.",
        ["👋", "✨", "🎉", "🚀"],
      );
    }
  }

  async function handleShareStory(achievement?: Achievement) {
    const id = achievement?.id || "journey";
    try {
      setSharingId(id);
      const cardData: StoryCardData = {
        userName: displayName,
        badgeEmoji: achievement?.emoji || currentLevel.emoji,
        headline: achievement
          ? achievement.title
          : `${stats.totalDeliveries} Deliveries • ₹${stats.totalEarnings} Earned`,
        subline: achievement?.message || "Every journey is an opportunity on HelpKart!",
        deliveries: stats.totalDeliveries,
        earnings: stats.totalEarnings,
        completedRequests: stats.completedRequests,
        levelTitle: currentLevel.title,
        accentFrom: achievement?.accentFrom,
        accentTo: achievement?.accentTo,
      };

      const blob = await generateStoryCardBlob(cardData);
      const result = await shareOrDownloadStory(
        blob,
        `helpkart-${id}-story.png`,
        `🎉 ${cardData.headline} on HelpKart! Join me and travel & earn: ${window.location.origin} #HelpKart #TravelAndEarn`,
      );
      showToast(result === "shared" ? "Shared your HelpKart story!" : "9:16 Story Card downloaded!");
    } catch {
      showToast("Could not generate story card.");
    } finally {
      setSharingId(null);
    }
  }

  function handleSaveName() {
    const cleaned = draftName.trim();
    if (!cleaned) return;
    setDisplayName(cleaned);
    if (session) {
      setSession({ ...session, name: cleaned });
    }
    setEditingName(false);
    showToast("Profile name updated!");
  }

  async function handleCopyInvite() {
    const link = `${window.location.origin}/register`;
    const text = `Hey! I'm travelling and earning on HelpKart 🚀 Join me here: ${link}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedInvite(true);
      showToast("Invite link copied!");
      setTimeout(() => setCopiedInvite(false), 2000);
    } catch {
      showToast("Copy failed. Share " + link);
    }
  }

  const journeySteps = [
    { emoji: "🚶", label: "Started travelling", done: true },
    { emoji: "📦", label: "Completed first delivery", done: stats.totalDeliveries >= 1 },
    { emoji: "💰", label: "Earned first reward", done: stats.totalEarnings > 0 },
    { emoji: "🏆", label: "Reached milestone (5+)", done: stats.totalDeliveries >= 5 },
    { emoji: "👑", label: "HelpKart Champion", done: stats.totalDeliveries >= 50 },
  ];

  const initials = displayName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="relative min-h-screen pb-24">
      {toast ? (
        <div className="fixed top-4 left-1/2 z-50 -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-lg">
          {toast}
        </div>
      ) : null}

      {/* Celebration Overlay */}
      {celebration ? (
        <div className="pointer-events-none fixed inset-0 z-40 flex items-start justify-center overflow-hidden pt-16">
          {Array.from({ length: 14 }).map((_, i) => (
            <span
              key={i}
              className="animate-hk-confetti absolute top-0 text-2xl select-none"
              style={{
                left: `${6 + i * 6.8}%`,
                animationDelay: `${(i % 5) * 0.12}s`,
              }}
            >
              {celebration.confetti[i % celebration.confetti.length]}
            </span>
          ))}
          <div className="animate-hk-pop mx-4 max-w-sm rounded-3xl border border-indigo-100 bg-white/95 px-5 py-4 text-center shadow-2xl backdrop-blur-md">
            <div className="text-4xl">{celebration.emoji}</div>
            <p className="mt-1 text-base font-black text-slate-900">{celebration.title}</p>
            <p className="mt-0.5 text-xs font-semibold text-slate-600">{celebration.subtitle}</p>
          </div>
        </div>
      ) : null}

      <div className="mx-auto max-w-xl space-y-5 px-1 pt-2">
        {/* 1. PROFILE HEADER */}
        <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#5a32fa] via-[#4822e0] to-indigo-900 p-6 text-white shadow-xl shadow-indigo-200/70">
          <span className="animate-hk-float pointer-events-none absolute top-4 right-5 text-2xl opacity-80">
            ✨
          </span>
          <span
            className="animate-hk-float pointer-events-none absolute right-14 bottom-4 text-xl opacity-70"
            style={{ animationDelay: "1.1s" }}
          >
            🎉
          </span>

          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-4">
              <div className="animate-hk-pop flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-2xl font-black ring-2 ring-white/40 backdrop-blur-sm">
                {initials}
              </div>
              <div>
                <p className="text-xs font-bold text-indigo-200">
                  Hey {displayName.split(" ")[0]}, great to see you! 👋
                </p>
                {editingName ? (
                  <div className="mt-1 flex items-center gap-1.5">
                    <input
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      className="w-36 rounded-xl bg-white/95 px-2.5 py-1 text-sm font-bold text-slate-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleSaveName}
                      className="rounded-xl bg-amber-400 px-2.5 py-1 text-xs font-black text-slate-900"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <h1 className="text-xl font-black tracking-tight">{displayName}</h1>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftName(displayName);
                        setEditingName(true);
                      }}
                      className="rounded-lg bg-white/15 p-1 hover:bg-white/25"
                      aria-label="Edit display name"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
                <p className="text-xs text-indigo-100/80">{session?.email}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleReplayCelebration}
              title="Replay celebration"
              className="rounded-xl bg-white/15 p-2 text-white transition hover:bg-white/25"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-3 py-1 text-xs font-black text-slate-900">
              <span>{currentLevel.emoji}</span>
              <span>{currentLevel.title}</span>
            </span>

            <button
              type="button"
              disabled={sharingId === "journey"}
              onClick={() => void handleShareStory()}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-extrabold text-[#5a32fa] shadow-sm transition hover:bg-indigo-50 disabled:opacity-60"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span>{sharingId === "journey" ? "Creating Story…" : "Share My Journey"}</span>
            </button>
          </div>
        </section>

        {/* 2. MY JOURNEY */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
              <TrendingUp className="h-4 w-4 text-[#5a32fa]" />
              My Journey
            </h2>
            <span className="text-[11px] font-bold text-slate-400">Live Stats</span>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-indigo-50/80 p-3 text-center">
              <Package className="mx-auto h-4 w-4 text-[#5a32fa]" />
              <p className="mt-1 text-xl font-black text-slate-900">{animatedDeliveries}</p>
              <p className="text-[11px] font-bold text-slate-500">Deliveries</p>
            </div>
            <div className="rounded-2xl bg-emerald-50/80 p-3 text-center">
              <Wallet className="mx-auto h-4 w-4 text-emerald-600" />
              <p className="mt-1 text-xl font-black text-slate-900">₹{animatedEarnings}</p>
              <p className="text-[11px] font-bold text-slate-500">Earned</p>
            </div>
            <div className="rounded-2xl bg-amber-50/80 p-3 text-center">
              <Sparkles className="mx-auto h-4 w-4 text-amber-600" />
              <p className="mt-1 text-xl font-black text-slate-900">{animatedRequests}</p>
              <p className="text-[11px] font-bold text-slate-500">Requests</p>
            </div>
          </div>

          <div className="mt-5 space-y-2.5">
            {journeySteps.map((step, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm ${
                    step.done
                      ? "bg-[#5a32fa] text-white shadow-sm shadow-indigo-200"
                      : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {step.emoji}
                </div>
                <div className="flex-1">
                  <p className={`text-xs font-extrabold ${step.done ? "text-slate-900" : "text-slate-400"}`}>
                    {step.label}
                  </p>
                </div>
                {step.done ? (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-700">
                    Done
                  </span>
                ) : (
                  <span className="text-[10px] font-bold text-slate-400">Locked</span>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* 3. ACHIEVEMENT COLLECTION */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
              <Trophy className="h-4 w-4 text-[#5a32fa]" />
              Achievement Collection
            </h2>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-extrabold text-[#5a32fa]">
              {unlockedAchievements.length}/{achievements.length}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            {achievements.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  if (item.unlocked) {
                    triggerCelebration(item.emoji, item.title, item.message, item.celebrationEmojis);
                  }
                }}
                className={`relative rounded-2xl border p-3.5 transition-all ${
                  item.unlocked
                    ? "cursor-pointer border-indigo-200 bg-gradient-to-br from-white to-indigo-50/60 shadow-xs hover:-translate-y-0.5 hover:shadow-md"
                    : "border-slate-100 bg-slate-50/70 opacity-75"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-2xl ${item.unlocked ? "" : "grayscale"}`}>{item.emoji}</span>
                  {item.unlocked ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleShareStory(item);
                      }}
                      className="rounded-full bg-[#5a32fa] p-1.5 text-white hover:bg-[#4822e0]"
                      title="Share Achievement Story"
                    >
                      <Share2 className="h-3 w-3" />
                    </button>
                  ) : null}
                </div>

                <p className="mt-2 text-xs font-black text-slate-900">{item.title}</p>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">{item.requirementLabel}</p>

                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      item.unlocked ? "bg-[#5a32fa]" : "bg-slate-400"
                    }`}
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4. MY HIGHLIGHTS */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
            <Award className="h-4 w-4 text-[#5a32fa]" />
            My Highlights
          </h2>

          {unlockedAchievements.length === 0 ? (
            <div className="mt-3 rounded-2xl bg-slate-50 p-4 text-center">
              <p className="text-xs font-bold text-slate-600">
                Complete your first delivery to unlock shareable highlights! 🚀
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-2.5">
              {unlockedAchievements.slice(-3).reverse().map((hl) => (
                <div
                  key={hl.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/50 p-3.5"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl">{hl.emoji}</span>
                    <div>
                      <p className="text-xs font-black text-slate-900">{hl.title}</p>
                      <p className="text-[11px] font-medium text-slate-600">{hl.message}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={sharingId === hl.id}
                    onClick={() => void handleShareStory(hl)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#5a32fa] px-3 py-2 text-[11px] font-extrabold text-white hover:bg-[#4822e0] disabled:opacity-60"
                  >
                    <Download className="h-3 w-3" />
                    <span>{sharingId === hl.id ? "…" : "Story"}</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 5. MY ACTIVITY */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
            <Flame className="h-4 w-4 text-[#5a32fa]" />
            My Activity
          </h2>

          {loading ? (
            <p className="mt-3 text-xs font-semibold text-slate-400">Loading your activity…</p>
          ) : activities.length === 0 ? (
            <div className="mt-3 rounded-2xl bg-slate-50 p-4 text-center">
              <p className="text-xs font-bold text-slate-500">
                No recent activity yet. Place a request or accept a run to get started!
              </p>
            </div>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {activities.map((act) => (
                <div key={act.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="text-xs font-extrabold text-slate-900">{act.title}</p>
                    <p className="text-[11px] font-medium text-slate-500">{act.subtitle}</p>
                  </div>
                  {act.amount ? (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-black text-emerald-700">
                      +₹{act.amount}
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 6. SHARE HELPKART */}
        <section className="rounded-3xl bg-gradient-to-r from-indigo-600 to-[#5a32fa] p-5 text-white shadow-md">
          <p className="text-xs font-black uppercase tracking-wider text-amber-300">
            Celebrate & Invite
          </p>
          <h3 className="mt-1 text-lg font-black">Travel & Earn Together 🚀</h3>
          <p className="mt-1 text-xs text-indigo-100">
            Share your HelpKart journey on Instagram or WhatsApp Stories and invite campus friends.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleShareStory()}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-white py-2.5 text-xs font-black text-[#5a32fa] hover:bg-indigo-50"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share 9:16 Story Card
            </button>
            <button
              type="button"
              onClick={() => void handleCopyInvite()}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-white/15 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-white/25"
            >
              {copiedInvite ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedInvite ? "Copied" : "Copy Link"}
            </button>
          </div>
        </section>

        {/* 7. PRIVACY SETTINGS (Existing Toggle Preserved) */}
        <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h2 className="flex items-center gap-2 text-base font-black text-slate-900">
            <ShieldCheck className="h-4 w-4 text-[#5a32fa]" />
            Privacy Settings
          </h2>

          {privacyError ? <div className="mt-3"><ErrorBanner message={privacyError} /></div> : null}
          {privacyNotice ? <div className="mt-3"><SuccessBanner message={privacyNotice} /></div> : null}

          <form
            className="mt-3"
            onSubmit={async (event) => {
              event.preventDefault();
              try {
                setPrivacyBusy(true);
                setPrivacyError(null);
                const message = await updatePhoneVisibility(visible);
                setPrivacyNotice(typeof message === "string" ? message : "Privacy settings updated");
              } catch (err) {
                setPrivacyError(getErrorMessage(err, "Could not update privacy."));
              } finally {
                setPrivacyBusy(false);
              }
            }}
          >
            <label className="flex items-start gap-3 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={visible}
                onChange={(event) => setVisible(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#5a32fa]"
              />
              <span>Make my phone number visible on orders.</span>
            </label>
            <button
              type="submit"
              disabled={privacyBusy}
              className="mt-4 rounded-full bg-[#5a32fa] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#4822e0] disabled:opacity-60"
            >
              {privacyBusy ? "Saving…" : "Save preference"}
            </button>
          </form>
        </section>

        {/* Logout */}
        <button
          type="button"
          onClick={() => {
            logout();
            navigate("/login", { replace: true });
          }}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-white py-3 text-xs font-extrabold text-rose-600 hover:bg-rose-50"
        >
          <LogOut className="h-4 w-4" />
          Log Out
        </button>
      </div>
    </div>
  );
}
