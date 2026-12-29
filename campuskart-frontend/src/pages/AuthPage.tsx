import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
  ShoppingCart,
  User,
} from "lucide-react";
import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../utils/errors";

type AuthTab = "login" | "register";
type LoginMode = "password" | "forgot-email" | "forgot-verify";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "https://helpkart-1.onrender.com";

function decodeJwtPayload(token: string): Record<string, unknown> {
  try {
    const part = token.split(".")[1];
    if (!part) return {};
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(
      base64.length + ((4 - (base64.length % 4)) % 4),
      "=",
    );
    const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setSession } = useAuth();

  const [tab, setTab] = useState<AuthTab>(() =>
    location.pathname.includes("register") ? "register" : "login",
  );
  const [loginMode, setLoginMode] = useState<LoginMode>("password");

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

  // Forgot password / Email OTP login state
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [forgotCooldown, setForgotCooldown] = useState(0);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setTab(location.pathname.includes("register") ? "register" : "login");
  }, [location.pathname]);

  useEffect(() => {
    if (forgotCooldown <= 0) return;
    const timer = window.setTimeout(() => setForgotCooldown((prev) => prev - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [forgotCooldown]);

  function switchTab(nextTab: AuthTab) {
    setTab(nextTab);
    setLoginMode("password");
    setError(null);
    setNotice(null);
    navigate(nextTab === "register" ? "/register" : "/login", { replace: true });
  }

  function openForgotPassword() {
    setForgotEmail(email.trim());
    setForgotOtp("");
    setNewPassword("");
    setShowNewPassword(false);
    setError(null);
    setNotice(null);
    setLoginMode("forgot-email");
  }

  function backToLogin() {
    setForgotOtp("");
    setNewPassword("");
    setError(null);
    setNotice(null);
    setLoginMode("password");
  }

  function completeAuth(
    data: { token?: string; email?: string; name?: string },
    fallbackEmail?: string,
    fallbackName?: string,
  ) {
    if (!data.token) {
      throw new Error("Login succeeded, but no auth token was returned.");
    }
    const jwtPayload = decodeJwtPayload(data.token);
    const jwtEmail =
      typeof jwtPayload.email === "string"
        ? jwtPayload.email
        : typeof jwtPayload.sub === "string"
          ? jwtPayload.sub
          : "";
    const jwtName =
      typeof jwtPayload.name === "string" ? jwtPayload.name : undefined;

    setSession({
      token: data.token,
      email: (data.email || fallbackEmail || email.trim() || jwtEmail).toLowerCase(),
      name: data.name || fallbackName || name.trim() || jwtName || undefined,
    });
    navigate("/app/dashboard", { replace: true });
  }

  function resetOtpState() {
    setOtp("");
    setOtpSent(false);
    setOtpVerified(false);
    setOtpToken(null);
  }

  async function handleGoogleSuccess(credentialResponse: CredentialResponse) {
    if (!credentialResponse.credential) {
      setError("Google sign-in did not return a credential.");
      return;
    }

    try {
      setBusy(true);
      setError(null);
      setNotice(null);

      const res = await fetch(`${API_BASE}/api/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: credentialResponse.credential }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || "Google sign-in failed.");
      }

      const googlePayload = decodeJwtPayload(credentialResponse.credential);
      const googleEmail =
        typeof googlePayload.email === "string" ? googlePayload.email : undefined;
      const googleName =
        typeof googlePayload.name === "string" ? googlePayload.name : undefined;

      completeAuth(data, googleEmail, googleName);
    } catch (err) {
      setError(getErrorMessage(err, "Google sign-in failed."));
    } finally {
      setBusy(false);
    }
  }

  async function handleSendOtp(targetEmail: string, purpose: "REGISTER") {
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

      setOtpSent(true);
      setOtpVerified(false);
      setOtpToken(null);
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

      const cleanEmail = email.trim().toLowerCase();
      const cleanName = name.trim();
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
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
        completeAuth(data, cleanEmail, cleanName);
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

      const cleanEmail = email.trim().toLowerCase();
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          password,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Invalid email or password.");
      }

      completeAuth(data, cleanEmail);
    } catch (err) {
      setError(getErrorMessage(err, "Login failed."));
    } finally {
      setBusy(false);
    }
  }

  async function handleSendForgotOtp(e?: React.FormEvent) {
    e?.preventDefault();
    const cleanEmail = forgotEmail.trim().toLowerCase();
    if (!cleanEmail) {
      setError("Please enter your registered email address.");
      return;
    }

    try {
      setSendingOtp(true);
      setError(null);
      setNotice(null);

      const res = await fetch(`${API_BASE}/api/auth/forgot-password/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Could not send verification code.");
      }

      setForgotEmail(cleanEmail);
      setForgotOtp("");
      setForgotCooldown(60);
      setLoginMode("forgot-verify");
      setNotice(
        data.message ||
          `If an account exists for ${cleanEmail}, a 6-digit OTP has been sent.`,
      );
    } catch (err) {
      setError(getErrorMessage(err, "Failed to send verification code."));
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleVerifyForgotOtp(e: React.FormEvent) {
    e.preventDefault();
    const cleanEmail = forgotEmail.trim().toLowerCase();
    if (!cleanEmail || forgotOtp.length !== 6) {
      setError("Enter the 6-digit OTP sent to your email.");
      return;
    }
    if (newPassword && newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }

    try {
      setBusy(true);
      setError(null);
      setNotice(null);

      const res = await fetch(`${API_BASE}/api/auth/forgot-password/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: cleanEmail,
          otp: forgotOtp.trim(),
          newPassword: newPassword.trim() ? newPassword : null,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Invalid or expired OTP.");
      }

      completeAuth(data, cleanEmail);
    } catch (err) {
      setError(getErrorMessage(err, "OTP verification failed."));
    } finally {
      setBusy(false);
    }
  }

  const showGoogleButton = tab === "register" || loginMode === "password";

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

        {tab === "login" ? (
          loginMode === "password" ? (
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

              <div className="flex justify-end px-1">
                <button
                  type="button"
                  onClick={openForgotPassword}
                  className="cursor-pointer border-0 bg-transparent p-0 text-xs font-bold text-[#5a32fa] hover:underline"
                >
                  Forgot password?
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
          ) : loginMode === "forgot-email" ? (
            <form onSubmit={handleSendForgotOtp} className="mt-5 space-y-3.5">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">Forgot password?</h2>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  Enter your registered email and we&apos;ll send a 6-digit code to access your
                  account.
                </p>
              </div>

              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="Registered Email"
                  required
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pr-4 pl-10 text-sm font-medium text-slate-900 focus:border-[#5a32fa] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={sendingOtp}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#5a32fa] py-3.5 text-sm font-extrabold text-white shadow-md shadow-indigo-200 transition-all hover:bg-[#4822e0] disabled:opacity-60"
              >
                <span>{sendingOtp ? "Sending OTP…" : "Send OTP"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={backToLogin}
                  className="inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-xs font-bold text-slate-600 hover:text-[#5a32fa]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Login
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleVerifyForgotOtp} className="mt-5 space-y-3.5">
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">Enter verification code</h2>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  Enter the 6-digit code sent to{" "}
                  <span className="font-bold text-slate-700">{forgotEmail}</span>.
                </p>
              </div>

              <div className="relative">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={forgotOtp}
                  onChange={(e) => setForgotOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="6-digit OTP"
                  required
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pr-4 pl-10 text-sm font-bold tracking-widest text-slate-900 focus:border-[#5a32fa] focus:outline-none"
                />
              </div>

              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (optional)"
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pr-16 pl-10 text-sm font-medium text-slate-900 focus:border-[#5a32fa] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((v) => !v)}
                  className="absolute top-1/2 right-3.5 -translate-y-1/2 text-xs font-bold text-slate-500 hover:text-slate-800"
                >
                  {showNewPassword ? "Hide" : "Show"}
                </button>
              </div>

              <button
                type="submit"
                disabled={busy || forgotOtp.length !== 6}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#5a32fa] py-3.5 text-sm font-extrabold text-white shadow-md shadow-indigo-200 transition-all hover:bg-[#4822e0] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none"
              >
                <span>{busy ? "Verifying…" : "Verify & Access Account"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="flex items-center justify-between px-1 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setNotice(null);
                    setForgotOtp("");
                    setLoginMode("forgot-email");
                  }}
                  className="cursor-pointer border-0 bg-transparent p-0 text-xs font-bold text-slate-600 hover:text-[#5a32fa]"
                >
                  Change email
                </button>
                <button
                  type="button"
                  disabled={sendingOtp || forgotCooldown > 0}
                  onClick={() => void handleSendForgotOtp()}
                  className="cursor-pointer border-0 bg-transparent p-0 text-xs font-bold text-[#5a32fa] hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
                >
                  {sendingOtp
                    ? "Sending…"
                    : forgotCooldown > 0
                      ? `Resend in ${forgotCooldown}s`
                      : "Resend OTP"}
                </button>
              </div>
            </form>
          )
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
                disabled={verifyingOtp || otpVerified || !otpSent || otp.length < 4}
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

        {showGoogleButton ? (
          <>
            <div className="relative my-5 flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <span className="relative bg-slate-100 px-3 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                OR
              </span>
            </div>

            <div className="flex justify-center">
              <GoogleLogin
                onSuccess={(res) => void handleGoogleSuccess(res)}
                onError={() => setError("Google sign-in was cancelled or failed.")}
                theme="outline"
                size="large"
                shape="pill"
                text="continue_with"
              />
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
