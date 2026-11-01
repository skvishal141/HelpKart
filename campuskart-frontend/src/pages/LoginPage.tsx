import { zodResolver } from "@hookform/resolvers/zod";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../utils/errors";

const schema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

type FormValues = z.infer<typeof schema>;

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const sessionExpired = params.get("reason") === "session";
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  return (
    <AuthScreen title="Welcome back" subtitle="Sign in with the email you registered on CampusKart.">
      {sessionExpired ? (
        <ErrorBanner message="Your session expired or the token was rejected. Please sign in again." />
      ) : null}
      <form
        className="mt-6 space-y-4"
        onSubmit={handleSubmit(async (values) => {
          try {
            await login(values);
            navigate("/app/requests", { replace: true });
          } catch (error) {
            setError("root", { message: getErrorMessage(error, "Could not sign in.") });
          }
        })}
      >
        {errors.root?.message ? <ErrorBanner message={errors.root.message} /> : null}
        <Field label="Email" error={errors.email?.message}>
          <input type="email" autoComplete="email" {...register("email")} className={inputClass} />
        </Field>
        <Field label="Password" error={errors.password?.message}>
          <input type="password" autoComplete="current-password" {...register("password")} className={inputClass} />
        </Field>
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-full bg-campus-600 py-3 font-semibold text-white disabled:opacity-60"
        >
          {isSubmitting ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </AuthScreen>
  );
}

export function AuthScreen({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <Link to="/" className="font-display text-2xl text-campus-800">
        CampusKart
      </Link>
      <h1 className="mt-8 font-display text-4xl">{title}</h1>
      <p className="mt-2 text-sm text-ink-500">{subtitle}</p>
      <div className="mt-2">{children}</div>
      <p className="mt-6 text-sm text-ink-500">
        New here?{" "}
        <Link to="/register" className="font-semibold text-campus-700">
          Create an account
        </Link>
      </p>
    </div>
  );
}

export function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-sm font-medium text-ink-800">
      {label}
      <div className="mt-1">{children}</div>
      {error ? <p className="mt-1 text-xs text-red-700">{error}</p> : null}
    </label>
  );
}

export const inputClass =
  "w-full rounded-2xl border border-stone-300 bg-white px-4 py-3 text-sm outline-none focus:border-campus-500";
