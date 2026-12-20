import { useEffect, useState } from "react";
import { CheckCircle2, Mail, Lock, User, KeyRound, ArrowRight, ShoppingCart } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../utils/errors";

type AuthTab = "login" | "register";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "https://helpkart-1.onrender.com";

export function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setSession } = useAuth();

  const [tab, setTab] = useState<AuthTab>(() =>
    location.pathname.includes("register") ? "register" : "login",
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Email OTP state (Register)
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpToken, setOtpToken] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  // Google + OTP state
  const [googlePendingEmail, setGooglePendingEmail] = useState<string | null>(null);
  const [googlePendingName, setGooglePendingName] = useState<string | null>(null);
  const [googleOtp, setGoogleOtp] = useState("");
  const [googleOtpSent, setGoogleOtpSent] = useState(false);
  const [verifyingGoogleOtp, setVerifyingGoogleOtp] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setTab(location.pathname.includes("register") ? "register" : "login");
  }, [location.pathname]);

  function switchTab(nextTab: AuthTab) {
    setTab(nextTab);
    setError(null);
    setNotice(null);
    setGooglePendingEmail(null);
    navigate(nextTab === "register" ? "/register" : "/login", { replace: true });
  }

  function completeAuth(data: { token?: string; email?: string; name?: string }) {
    if (!data.token) {
      throw new Error("Login succeeded, but no auth token was returned.");
    }
    setSession({
      token: data.token,
      email: data.email || email.trim().toLowerCase() || googlePendingEmail || "",
      name: data.name || name.trim() || googlePendingName || undefined,
    });
    navigate("/app/dashboard", { replace: true });
  }

  function resetOtpState() {
    setOtp("");
    setOtpSent(false);
    setOtpVerified(false);
    setOtpToken(null);
  }

  async function handleSendOtp(targetEmail: string, purpose: "REGISTER" | "GOOGLE") {
    const cleanEmail = targetEmail.trim().toLowerCase();
    if (!cleanEmail) {
      setError("Please enter a valid email address first.");
      return;
    }

    try {
      setError(null);
      setNotice(null);
      setSendingOtp(true);

      const res = await fetch(`${API_BASE}/api/auth/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, purpose }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Could not send OTP to this email.");
      }

      if (purpose === "REGISTER") {
        setOtpSent(true);
        setOtpVerified(false);
        setOtpToken(null);
      } else {
        setGoogleOtpSent(true);
      }
      setNotice(`OTP sent to ${cleanEmail}. Check your inbox or spam folder.`);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to send OTP."));
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleVerifyRegisterOtp() {
    if (!email.trim() || !otp.trim()) {
      setError("Enter both your email and the OTP.");
      return;
    }

    try {
      setError(null);
      setNotice(null);
      setVerifyingOtp(true);

      const res = await fetch(`${API_BASE}/api/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: otp.trim(),
          purpose: "REGISTER",
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Invalid or expired OTP.");
      }

      setOtpVerified(true);
      setOtpToken(data.verificationToken ?? "VERIFIED");
      setNotice("Email verified. You can now create your account.");
    } catch (err) {
      setOtpVerified(false);
      setError(getErrorMessage(err, "OTP verification failed."));
    } finally {
      setVerifyingOtp(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    if (!otpVerified) {
      setError("Please verify the OTP sent to your email before creating an account.");
      return;
    }

    try {
      setBusy(true);
      setError(null);

      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          otp: otp.trim(),
          verificationToken: otpToken,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Registration failed.");
      }

      if (data.token) {
        completeAuth(data);
      } else {
        switchTab("login");
        setNotice("Account created! Please log in.");
      }
    } catch (err) {
      setError(getErrorMessage(err, "Could not create account."));
    } finally {
      setBusy(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    try {
      setBusy(true);
      setError(null);

      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Invalid email or password.");
      }

      completeAuth(data);
    } catch (err) {
      setError(getErrorMessage(err, "Login failed."));
    } finally {
      setBusy(false);
    }
  }

  // Starts Google sign-in and moves into OTP verification for that Google account
  async function handleGoogleContinue() {
    try {
      setBusy(true);
      setError(null);
      setNotice(null);

      const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
      let googleEmail = email.trim().toLowerCase();
      let googleName = name.trim() || "Google User";
      let idToken: string | undefined;

      // If Google Identity Services is loaded, request a token/credential
      const googleGlobal = (window as unknown as {
        google?: {
          accounts?: {
            oauth2?: {
              initTokenClient: (cfg: {
                client_id: string;
                scope: string;
                callback: (resp: { access_token?: string; error?: string }) => void;
              }) => { requestAccessToken: () => void };
            };
          };
        };
      }).google;

      if (clientId && googleGlobal?.accounts?.oauth2) {
        const accessToken = await new Promise<string>((resolve, reject) => {
          const tokenClient = googleGlobal.accounts!.oauth2!.initTokenClient({
            client_id: clientId,
            scope: "openid email profile",
            callback: (resp) => {
              if (resp.error || !resp.access_token) {
                reject(new Error(resp.error || "Google sign-in cancelled."));
                return;
              }
              resolve(resp.access_token);
            },
          });
          tokenClient.requestAccessToken();
        });

        idToken = accessToken;
        const profileRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (profileRes.ok) {
          const profile = await profileRes.json();
          googleEmail = (profile.email || googleEmail).toLowerCase();
          googleName = profile.name || googleName;
        }
      }

      if (!googleEmail) {
        setError("Enter your Google email first (or configure VITE_GOOGLE_CLIENT_ID).");
        return;
      }

      setGooglePendingEmail(googleEmail);
      setGooglePendingName(googleName);
      setGoogleOtp("");
      setGoogleOtpSent(false);

      // Ask backend to initiate Google account linking/creation & send OTP
      const startRes = await fetch(`${API_BASE}/api/auth/google/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: googleEmail,
          name: googleName,
          token: idToken,
        }),
      });

      if (startRes.ok) {
        setGoogleOtpSent(true);
        setNotice(`Google account detected (${googleEmail}). OTP sent for verification.`);
      } else {
        await handleSendOtp(googleEmail, "GOOGLE");
      }
    } catch (err) {
      setError(getErrorMessage(err, "Google sign-in failed."));
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyGoogleOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!googlePendingEmail || !googleOtp.trim()) {
      setError("Enter the OTP sent to your Google email.");
      return;
    }

    try {
      setVerifyingGoogleOtp(true);
      setError(null);

      const res = await fetch(`${API_BASE}/api/auth/google/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: googlePendingEmail,
          name: googlePendingName,
          otp: googleOtp.trim(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Google OTP verification failed.");
      }

      completeAuth(data);
    } catch (err) {
      setError(getErrorMessage(err, "Invalid OTP for Google account."));
    } finally {
      setVerifyingGoogleOtp(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-indigo-100 via-slate-100 to-violet-100 px-4 py-8">
      {/* Brand Header */}
      <div className="mb-5 flex flex-col items-center">
        <div className="flex items-center gap-2.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#5a32fa] text-white shadow-md shadow-indigo-200">
            <ShoppingCart className="h-5 w-5" />
          </div>
          <span className="text-3xl font-black tracking-tight text-slate-900">
            Help<span className="text-[#5a32fa]">Kart</span>
          </span>
        </div>
        <span className="mt-2 rounded-full bg-amber-400 px-3 py-0.5 text-[10px] font-black uppercase tracking-wider text-slate-900">
          Travel and Earn
        </span>
      </div>

      {/* Auth Card */}
      <div className="w-full max-w-md rounded-[2rem] border border-white/80 bg-slate-100/95 p-6 shadow-xl backdrop-blur-sm">
        {/* Login / Register Toggle */}
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-200/80 p-1">
          <button
            type="button"
            onClick={() => switchTab("login")}
            className={`rounded-xl py-2.5 text-sm font-extrabold transition-all ${
              tab === "login"
                ? "bg-[#5a32fa] text-white shadow-sm"
                : "text-slate-700 hover:text-slate-900"
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => switchTab("register")}
            className={`rounded-xl py-2.5 text-sm font-extrabold transition-all ${
              tab === "register"
                ? "bg-[#5a32fa] text-white shadow-sm"
                : "text-slate-700 hover:text-slate-900"
            }`}
          >
            Register
          </button>
        </div>

        {error ? (
          <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
            {error}
          </div>
        ) : null}

        {notice ? (
          <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
            {notice}
          </div>
        ) : null}

        {googlePendingEmail ? (
          /* Google Account OTP Verification Step */
          <form onSubmit={handleVerifyGoogleOtp} className="mt-5 space-y-4">
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/80 p-4 text-left">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#5a32fa]">
                Google Account OTP Verification
              </p>
              <p className="mt-1 text-sm font-bold text-slate-900">
                {googlePendingName || "Google User"}
              </p>
              <p className="text-xs text-slate-600">{googlePendingEmail}</p>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={googleOtp}
                  onChange={(e) => setGoogleOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="Enter 6-digit OTP"
                  required
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3 pr-4 pl-10 text-sm font-bold tracking-widest text-slate-900 focus:border-[#5a32fa] focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={sendingOtp}
                onClick={() => void handleSendOtp(googlePendingEmail, "GOOGLE")}
                className="shrink-0 rounded-2xl border border-indigo-200 bg-white px-3.5 py-3 text-xs font-extrabold text-[#5a32fa] hover:bg-indigo-50 disabled:opacity-60"
              >
                {sendingOtp ? "Sending…" : googleOtpSent ? "Resend" : "Send OTP"}
              </button>
            </div>

            <button
              type="submit"
              disabled={verifyingGoogleOtp}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#5a32fa] py-3.5 text-sm font-extrabold text-white shadow-md shadow-indigo-200 transition-all hover:bg-[#4822e0] disabled:opacity-60"
            >
              <span>{verifyingGoogleOtp ? "Verifying…" : "Verify & Continue"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setGooglePendingEmail(null)}
              className="w-full text-xs font-bold text-slate-500 hover:text-slate-800"
            >
              Back to {tab === "register" ? "Register" : "Login"}
            </button>
          </form>
        ) : tab === "login" ? (
          <form onSubmit={handleLogin} className="mt-5 space-y-3.5">
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email"
                required
                className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pr-4 pl-10 text-sm font-medium text-slate-900 focus:border-[#5a32fa] focus:outline-none"
              />
            </div>

            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                required
                className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pr-16 pl-10 text-sm font-medium text-slate-900 focus:border-[#5a32fa] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute top-1/2 right-3.5 -translate-y-1/2 text-xs font-bold text-slate-500 hover:text-slate-800"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#5a32fa] py-3.5 text-sm font-extrabold text-white shadow-md shadow-indigo-200 transition-all hover:bg-[#4822e0] disabled:opacity-60"
            >
              <span>{busy ? "Signing in…" : "Login"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="mt-5 space-y-3.5">
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full Name"
                required
                className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pr-4 pl-10 text-sm font-medium text-slate-900 focus:border-[#5a32fa] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    resetOtpState();
                  }}
                  placeholder="Email"
                  required
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pr-4 pl-10 text-sm font-medium text-slate-900 focus:border-[#5a32fa] focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={sendingOtp || !email.trim()}
                onClick={() => void handleSendOtp(email, "REGISTER")}
                className="shrink-0 rounded-2xl border border-indigo-200 bg-white px-3.5 py-3.5 text-xs font-extrabold text-[#5a32fa] hover:bg-indigo-50 disabled:opacity-50"
              >
                {sendingOtp ? "Sending…" : otpSent ? "Resend" : "Send OTP"}
              </button>
            </div>

            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create Password"
                required
                className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pr-16 pl-10 text-sm font-medium text-slate-900 focus:border-[#5a32fa] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute top-1/2 right-3.5 -translate-y-1/2 text-xs font-bold text-slate-500 hover:text-slate-800"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            {/* Replaces Phone (Optional) with Enter OTP */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => {
                    setOtp(e.target.value.replace(/\D/g, ""));
                    setOtpVerified(false);
                  }}
                  placeholder="Enter OTP"
                  required
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pr-4 pl-10 text-sm font-bold tracking-widest text-slate-900 focus:border-[#5a32fa] focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={verifyingOtp || !otpSent || otp.length < 4}
                onClick={() => void handleVerifyRegisterOtp()}
                className={`shrink-0 rounded-2xl px-3.5 py-3.5 text-xs font-extrabold transition-colors ${
                  otpVerified
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50"
                }`}
              >
                {otpVerified ? (
                  <span className="inline-flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                  </span>
                ) : verifyingOtp ? (
                  "Checking…"
                ) : (
                  "Verify"
                )}
              </button>
            </div>

            <button
              type="submit"
              disabled={!otpVerified || busy}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#5a32fa] py-3.5 text-sm font-extrabold text-white shadow-md shadow-indigo-200 transition-all hover:bg-[#4822e0] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
            >
              <span>
                {busy
                  ? "Creating Account…"
                  : otpVerified
                    ? "Create Account"
                    : "Verify OTP to Create Account"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        )}

        {!googlePendingEmail ? (
          <>
            <div className="my-5 flex items-center gap-3 text-[11px] font-bold text-slate-400">
              <div className="h-px flex-1 bg-slate-200" />
              <span>OR</span>
              <div className="h-px flex-1 bg-slate-200" />
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => void handleGoogleContinue()}
              className="flex w-full items-center justify-center gap-2.5 rounded-2xl border border-slate-200 bg-white py-3.5 text-sm font-bold text-slate-800 shadow-2xs transition-colors hover:bg-slate-50 disabled:opacity-60"
            >
              <span className="text-base font-black text-[#4285F4]">G</span>
              <span>Continue with Google</span>
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
