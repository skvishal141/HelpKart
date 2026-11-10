import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { Field, inputClass } from "../components/common/FormField";
import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../utils/errors";
import { Mail, Lock, User, Phone, ArrowRight } from "lucide-react";

const schema = z.object({
    name: z.string().min(2, "Name is required"),
    email: z.string().email("Enter a valid email"),
    password: z.string().min(6, "Use at least 6 characters"),
    phoneNumber: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

export function RegisterPage() {
    const { register: registerUser } = useAuth();
    const navigate = useNavigate();
    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
        setError,
    } = useForm<FormValues>({ resolver: zodResolver(schema) });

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
                    <button
                        onClick={() => navigate('/login')}
                        className="flex-1 py-3 text-sm font-semibold text-slate-500 hover:text-slate-800 transition-all"
                    >
                        Login
                    </button>
                    <button className="flex-1 py-3 text-sm font-bold bg-indigo-600 text-white rounded-xl shadow-md transition-all">
                        Register
                    </button>
                </div>

                {/* Register Form */}
                <form
                    className="space-y-4"
                    onSubmit={handleSubmit(async (values) => {
                        try {
                            await registerUser({
                                ...values,
                                phoneNumber: values.phoneNumber?.trim() || undefined,
                            });
                            navigate("/app/wallet", { replace: true });
                        } catch (error) {
                            setError("root", { message: getErrorMessage(error, "Could not create the account.") });
                        }
                    })}
                >
                    {errors.root?.message ? <ErrorBanner message={errors.root.message} /> : null}

                    <div className="relative flex items-center">
                        <User className="absolute left-4 w-5 h-5 text-slate-400" />
                        <input
                            {...register("name")}
                            placeholder="Full Name"
                            className="w-full bg-slate-100/70 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                        />
                    </div>
                    {errors.name?.message && <p className="text-xs text-red-600 px-2">{errors.name.message}</p>}

                    <div className="relative flex items-center">
                        <Mail className="absolute left-4 w-5 h-5 text-slate-400" />
                        <input
                            type="email"
                            autoComplete="email"
                            {...register("email")}
                            placeholder="College Email"
                            className="w-full bg-slate-100/70 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                        />
                    </div>
                    {errors.email?.message && <p className="text-xs text-red-600 px-2">{errors.email.message}</p>}

                    <div className="relative flex items-center">
                        <Lock className="absolute left-4 w-5 h-5 text-slate-400" />
                        <input
                            type="password"
                            autoComplete="new-password"
                            {...register("password")}
                            placeholder="Create Password"
                            className="w-full bg-slate-100/70 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                        />
                    </div>
                    {errors.password?.message && <p className="text-xs text-red-600 px-2">{errors.password.message}</p>}

                    <div className="relative flex items-center">
                        <Phone className="absolute left-4 w-5 h-5 text-slate-400" />
                        <input
                            {...register("phoneNumber")}
                            placeholder="Phone (Optional)"
                            className="w-full bg-slate-100/70 border border-slate-200 rounded-2xl py-3.5 pl-12 pr-4 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                        />
                    </div>
                    {errors.phoneNumber?.message && <p className="text-xs text-red-600 px-2">{errors.phoneNumber.message}</p>}

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full mt-4 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-semibold py-4 rounded-2xl shadow-lg shadow-indigo-500/30 flex items-center justify-center gap-2 group transition-all"
                    >
                        <span>{isSubmitting ? "Creating account…" : "Create Account"}</span>
                        {!isSubmitting && <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />}
                    </button>
                </form>
            </div>
        </div>
    );
}
