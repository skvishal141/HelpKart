import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';

export default function LoginPage() {
    const navigate = useNavigate();
    const [showPassword, setShowPassword] = useState(false);
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        // Connect your HelpKart Spring Boot authentication API here
        console.log("Logging in with:", { identifier, password });
    };

    return (
        <div className="relative min-h-screen w-full flex flex-col items-center justify-center p-4 overflow-hidden bg-slate-100">

            {/* Brand Header */}
            <div className="relative z-10 flex flex-col items-center mb-6 text-center">
                <div className="flex items-center gap-2 mb-2">
                    <div className="bg-indigo-600 p-3 rounded-2xl text-white shadow-lg shadow-indigo-500/30">
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                    </div>
                    <span className="text-3xl font-black text-slate-900 tracking-tight">Help<span className="text-indigo-600">Kart</span></span>
                </div>
                <div className="bg-amber-300 text-slate-900 text-xs font-bold px-3 py-1 rounded-full shadow-sm tracking-wide">
                    TRAVEL AND EARN
                </div>
            </div>

            {/* Glassmorphism Card */}
            <div className="relative z-10 w-full max-w-md bg-white/80 backdrop-blur-2xl border border-white/80 shadow-2xl rounded-3xl p-6 sm:p-8">

                {/* Toggle Switch Tabs */}
                <div className="flex bg-slate-200/70 p-1.5 rounded-2xl mb-6">
                    <button className="flex-1 py-3 text-sm font-bold bg-indigo-600 text-white rounded-xl shadow-md transition-all">
                        Login
                    </button>
                    <button
                        onClick={() => navigate('/register')}
                        className="flex-1 py-3 text-sm font-semibold text-slate-500 hover:text-slate-800 transition-all"
                    >
                        Register
                    </button>
                </div>

                {/* Login Form */}
                <form onSubmit={handleLogin} className="space-y-4">

                    {/* Email / Username Input */}
                    <div className="relative flex items-center">
                        <Mail className="absolute left-4 w-5 h-5 text-slate-400" />
                        <input
                            type="text"
                            placeholder="College Email / Username"
                            value={identifier}
                            onChange={(e) => setIdentifier(e.target.value)}
                            required
                            className="w-full bg-slate-100/70 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                        />
                    </div>

                    {/* Password Input */}
                    <div className="relative flex items-center">
                        <Lock className="absolute left-4 w-5 h-5 text-slate-400" />
                        <input
                            type={showPassword ? "text" : "password"}
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            className="w-full bg-slate-100/70 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-12 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-4 text-slate-400 hover:text-slate-600"
                        >
                            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                    </div>

                    {/* Forgot Password Link */}
                    <div className="flex justify-end pr-1">
                        <Link to="/forgot-password" className="text-xs font-semibold text-indigo-600 hover:underline">
                            Forgot Password?
                        </Link>
                    </div>

                    {/* Submit Action Button */}
                    <button
                        type="submit"
                        className="w-full mt-2 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-semibold py-4 rounded-2xl shadow-lg shadow-indigo-500/30 flex items-center justify-center gap-2 group transition-all"
                    >
                        <span>Login to HelpKart</span>
                        <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                    </button>
                </form>

                {/* Divider */}
                <div className="relative flex items-center justify-center my-6">
                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div>
                    <span className="relative bg-white px-4 text-xs font-bold text-slate-400 uppercase tracking-widest">OR</span>
                </div>

                {/* Google Continue Button */}
                <button
                    type="button"
                    className="w-full bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-medium py-3.5 rounded-2xl shadow-sm flex items-center justify-center gap-3 transition-all"
                >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                        <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.9C6.2 7.2 8.9 5 12 5z"/>
                        <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"/>
                        <path fill="#FBBC05" d="M5.3 14.7c-.2-.7-.4-1.5-.4-2.7s.2-2 .4-2.7L1.6 6.4C.6 8.4 0 10.6 0 13s.6 4.6 1.6 6.6l3.7-2.9z"/>
                        <path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.2-6.7-5.3L1.6 16C3.5 19.8 7.4 23 12 23z"/>
                    </svg>
                    <span className="text-sm font-semibold">Continue with Google</span>
                </button>

            </div>
        </div>
    );
}
