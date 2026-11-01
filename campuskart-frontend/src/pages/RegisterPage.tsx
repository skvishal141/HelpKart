import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { ErrorBanner } from "../components/common/ErrorBanner";
import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../utils/errors";
import { Field, inputClass } from "./LoginPage";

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
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <Link to="/" className="font-display text-2xl text-campus-800">
        CampusKart
      </Link>
      <h1 className="mt-8 font-display text-4xl">Join as a student</h1>
      <p className="mt-2 text-sm text-ink-500">
        The backend assigns the USER role automatically. You can both request items and run deliveries.
      </p>
      <form
        className="mt-6 space-y-4"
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
        <Field label="Full name" error={errors.name?.message}>
          <input {...register("name")} className={inputClass} />
        </Field>
        <Field label="Email" error={errors.email?.message}>
          <input type="email" autoComplete="email" {...register("email")} className={inputClass} />
        </Field>
        <Field label="Password" error={errors.password?.message}>
          <input type="password" autoComplete="new-password" {...register("password")} className={inputClass} />
        </Field>
        <Field label="Phone (optional)" error={errors.phoneNumber?.message}>
          <input {...register("phoneNumber")} className={inputClass} />
        </Field>
        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full rounded-full bg-campus-600 py-3 font-semibold text-white disabled:opacity-60"
        >
          {isSubmitting ? "Creating account…" : "Create account"}
        </button>
      </form>
      <p className="mt-6 text-sm text-ink-500">
        Already registered?{" "}
        <Link to="/login" className="font-semibold text-campus-700">
          Sign in
        </Link>
      </p>
    </div>
  );
}
