import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight, User, Phone } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { getErrorMessage } from '../utils/errors';

export function AuthPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const { login, register: registerUser } = useAuth();

    const isRegister = location.pathname === '/register';

    const [showPassword, setShowPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Form State
    const [name, setName] = useState('');
    const [identifier, setIdentifier] = useState(''); // Used for email in register
    const [password, setPassword] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');

    // Clear errors when switching tabs
    useEffect(() => {
        setError(null);
    }, [isRegister]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setError(null);

        try {
            if (isRegister) {
                if (name.length < 2) throw new Error("Name must be at least 2 characters.");
                if (password.length < 6) throw new Error("Password must be at least 6 characters.");

                await registerUser({
                    name,
                    email: identifier,
                    password,
                    phoneNumber: phoneNumber.trim() || undefined,
                });
                navigate("/app/wallet", { replace: true });
            } else {
                if (login) {
                    await login({ email: identifier, password });
                    window.location.href = "/app/dashboard";
                } else {
                    throw new Error("Login function not implemented in useAuth.");
                }
            }
        } catch (err: any) {
            const rawMessage = getErrorMessage(err, `Could not ${isRegister ? 'create account' : 'log in'}.`);

            // Handle unique constraint / duplicate email database error cleanly
            if (rawMessage.includes("duplicate key") || rawMessage.includes("already exists") || rawMessage.includes("constraint")) {
                setError("This email is already registered. Please switch to Login and sign in instead.");
            } else {
                setError(rawMessage);
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="relative min-h-screen w-full flex flex-col items-center justify-center p-4 overflow-hidden bg-slate-100">
            {/* Background Image Setup (Add your image to the public folder as campus-bg.jpg) */}
            <div
                className="absolute inset-0 bg-cover bg-center opacity-40 mix-blend-overlay"
                style={{ backgroundImage: `url('/campus-bg.jpg')` }}
            />
            <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/20 to-violet-900/20 backdrop-blur-[2px]" />

            {/* Brand Header */}
            <div className="relative z-10 flex flex-col items-center mb-6 text-center">
                <div className="flex items-center gap-2 mb-2">
                    <div className="bg-indigo-600 p-2.5 rounded-2xl text-white shadow-lg shadow-indigo-500/30">
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                    </div>
                    <span className="text-4xl font-black text-slate-900 tracking-tight">Help<span className="text-indigo-600">Kart</span></span>
                </div>
                <div className="bg-amber-400 text-slate-900 text-xs font-bold px-3 py-1 rounded-full shadow-sm tracking-wide">
                    TRAVEL AND EARN
                </div>
            </div>

            {/* Glassmorphism Card */}
            <div className="relative z-10 w-full max-w-md bg-white/60 backdrop-blur-xl border border-white/50 shadow-2xl rounded-[2rem] p-6 sm:p-8">

                {/* Toggle Switch Tabs */}
                <div className="flex bg-slate-200/50 p-1.5 rounded-2xl mb-6 shadow-inner">
                    <button
                        type="button"
                        onClick={() => navigate('/login')}
                        className={`flex-1 py-3 text-sm font-bold rounded-xl transition-all ${!isRegister ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:text-slate-900'}`}
                    >
                        Login
                    </button>
                    <button
                        type="button"
                        onClick={() => navigate('/register')}
                        className={`flex-1 py-3 text-sm font-bold rounded-xl transition-all ${isRegister ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-600 hover:text-slate-900'}`}
                    >
                        Register
                    </button>
                </div>

                {error && <div className="mb-4"><ErrorBanner message={error} /></div>}

                {/* Dynamic Form */}
                <form onSubmit={handleSubmit} className="space-y-4">

                    {isRegister && (
                        <div className="relative flex items-center">
                            <User className="absolute left-4 w-5 h-5 text-slate-500" />
                            <input
                                type="text"
                                placeholder="Full Name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                                className="w-full bg-white/70 border border-slate-200/80 rounded-2xl py-3.5 pl-12 pr-4 text-sm text-slate-800 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm"
                            />
                        </div>
                    )}

                    <div className="relative flex items-center">
                        <Mail className="absolute left-4 w-5 h-5 text-slate-500" />
                        <input
                            type={isRegister ? "email" : "text"}
                            placeholder="Email"
                            value={identifier}
                            onChange={(e) => setIdentifier(e.target.value)}
                            required
                            className="w-full bg-white/70 border border-slate-200/80 rounded-2xl py-3.5 pl-12 pr-4 text-sm text-slate-800 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm"
                        />
                    </div>

                    <div className="relative flex items-center">
                        <Lock className="absolute left-4 w-5 h-5 text-slate-500" />
                        <input
                            type={showPassword ? "text" : "password"}
                            placeholder={isRegister ? "Create Password" : "Password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className="w-full bg-white/70 border border-slate-200/80 rounded-2xl py-3.5 pl-12 pr-12 text-sm text-slate-800 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-4 text-slate-400 hover:text-slate-600 focus:outline-none"
                        >
                            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                    </div>

                    {isRegister && (
                        <div className="relative flex items-center">
                            <Phone className="absolute left-4 w-5 h-5 text-slate-500" />
                            <input
                                type="tel"
                                placeholder="Phone (Optional)"
                                value={phoneNumber}
                                onChange={(e) => setPhoneNumber(e.target.value)}
                                className="w-full bg-white/70 border border-slate-200/80 rounded-2xl py-3.5 pl-12 pr-4 text-sm text-slate-800 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all shadow-sm"
                            />
                        </div>
                    )}

                    {!isRegister && (
                        <div className="flex justify-end pr-1">
                            <Link to="/forgot-password" className="text-xs font-semibold text-indigo-700 hover:underline">
                                Forgot Password?
                            </Link>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full mt-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-semibold py-4 rounded-2xl shadow-lg shadow-indigo-500/30 flex items-center justify-center gap-2 group transition-all disabled:opacity-70"
                    >
                        <span>{isSubmitting ? "Please wait..." : isRegister ? "Create Account" : "Login to HelpKart"}</span>
                        {!isSubmitting && <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />}
                    </button>
                </form>

                <div className="relative flex items-center justify-center my-6">
                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-300/60" /></div>
                    <span className="relative bg-transparent px-4 text-xs font-bold text-slate-500 uppercase tracking-widest">OR</span>
                </div>

                <button
                    type="button"
                    className="w-full bg-white hover:bg-slate-50 border border-slate-200/60 text-slate-700 font-semibold py-3.5 rounded-2xl shadow-sm flex items-center justify-center gap-3 transition-all"
                >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.9C6.2 7.2 8.9 5 12 5z"/>
                        <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"/>
                        <path fill="#FBBC05" d="M5.3 14.7c-.2-.7-.4-1.5-.4-2.7s.2-2 .4-2.7L1.6 6.4C.6 8.4 0 10.6 0 13s.6 4.6 1.6 6.6l3.7-2.9z"/>
                        <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.2-6.7-5.3L1.6 16C3.5 19.8 7.4 23 12 23z"/>
                    </svg>
                    <span>Continue with Google</span>
                </button>

            </div>
        </div>
    );
}
