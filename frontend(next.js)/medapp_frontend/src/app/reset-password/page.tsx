"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FiActivity, FiArrowLeft, FiCheckCircle, FiEye, FiEyeOff, FiMail } from "react-icons/fi";
import { toast } from "sonner";
import { authService } from "@/services/auth.service";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
} from "@/schemas/auth.schema";

type ResetView = "request" | "sent" | "complete";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [tokenReady, setTokenReady] = useState(false);
  const [view, setView] = useState<ResetView>("request");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetError, setResetError] = useState("");

  useEffect(() => {
    const hash = window.location.hash;
    const resetToken = new URLSearchParams(hash.slice(1)).get("token");

    if (resetToken) {
      setToken(resetToken);
      setView("complete");
      // Keep the bearer token out of the address bar and subsequent navigation.
      window.history.replaceState(null, "", window.location.pathname);
    }

    setTokenReady(true);
  }, []);

  async function handleRequestReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Enter a valid email address.");
      return;
    }

    setIsSubmitting(true);
    try {
      await authService.requestPasswordReset(parsed.data);
      setView("sent");
    } catch {
      toast.error("We could not process your request. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCompleteReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) {
      setResetError("This reset link is missing or invalid. Request a new link to continue.");
      return;
    }

    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Check your password and try again.");
      return;
    }

    setIsSubmitting(true);
    setResetError("");
    try {
      await authService.resetPassword({
        token,
        newPassword: parsed.data.password,
        confirmPassword: parsed.data.confirmPassword,
      });
      setView("sent");
      setResetError("");
      toast.success("Your password has been reset.");
      router.push("/login?passwordReset=success");
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      setResetError(
        message.toLowerCase().includes("expired") || message.toLowerCase().includes("invalid")
          ? "This reset link has expired or was already used. Request a new link to continue."
          : "We could not reset your password. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  const isResetForm = view === "complete" && token !== null;

  return (
    <main className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[1fr_500px]">
      <section className="hidden bg-gradient-to-br from-indigo-950 via-blue-800 to-sky-600 p-16 text-white lg:flex lg:flex-col lg:justify-center">
        <div className="mx-auto w-full max-w-xl">
          <div className="mb-12 inline-flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-cyan-200">
              <FiActivity size={26} />
            </span>
            <span className="text-2xl font-bold tracking-tight">PulsePath</span>
          </div>
          <h1 className="mb-5 text-5xl font-bold tracking-tight">Account recovery</h1>
          <p className="text-lg leading-8 text-blue-100">
            Follow the secure link sent to your email to choose a new password.
            Reset links expire after 15 minutes and can only be used once.
          </p>
        </div>
      </section>

      <section className="flex min-h-screen items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl sm:p-10">
          <div className="mb-8 inline-flex items-center gap-3 lg:hidden">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-900 to-blue-500 text-white">
              <FiActivity size={23} />
            </span>
            <span className="text-xl font-bold tracking-tight text-indigo-950">PulsePath</span>
          </div>

          {!tokenReady ? (
            <p className="text-sm text-slate-500" role="status">Loading secure reset link…</p>
          ) : isResetForm ? (
            <>
              <div className="mb-7">
                <h2 className="text-3xl font-bold text-slate-900">Choose a new password</h2>
                <p className="mt-2 text-slate-500">Create a new password for your PulsePath account.</p>
              </div>

              <form onSubmit={handleCompleteReset} className="space-y-5">
                <PasswordField
                  id="new-password"
                  label="New password"
                  value={password}
                  onChange={setPassword}
                  visible={showPassword}
                  onToggle={() => setShowPassword((visible) => !visible)}
                />
                <PasswordField
                  id="confirm-password"
                  label="Confirm new password"
                  value={confirmPassword}
                  onChange={setConfirmPassword}
                  visible={showConfirmPassword}
                  onToggle={() => setShowConfirmPassword((visible) => !visible)}
                />

                {resetError && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="alert">
                    <p>{resetError}</p>
                    <button
                      type="button"
                      onClick={() => { setToken(null); setView("request"); setResetError(""); }}
                      className="mt-2 font-semibold underline underline-offset-2"
                    >
                      Request a new reset link
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-xl bg-gradient-to-r from-indigo-900 to-blue-600 px-4 py-3 font-semibold text-white transition hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? "Updating password…" : "Update password"}
                </button>
              </form>
            </>
          ) : view === "sent" ? (
            <div className="py-4 text-center">
              <span className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-700">
                {token ? <FiCheckCircle size={26} /> : <FiMail size={26} />}
              </span>
              <h2 className="text-2xl font-bold text-slate-900">
                {token ? "Password updated" : "Check your email"}
              </h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                {token
                  ? "Your password has been changed. You can now sign in with your new password."
                  : "If an account matches that email, we’ll send a password reset link. The link expires in 15 minutes."}
              </p>
              {!token && (
                <button
                  type="button"
                  onClick={() => setView("request")}
                  className="mt-5 text-sm font-semibold text-blue-700 hover:text-blue-800"
                >
                  Try another email
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="mb-7">
                <h2 className="text-3xl font-bold text-slate-900">Forgot password?</h2>
                <p className="mt-2 text-slate-500">Enter your account email and we’ll send a reset link.</p>
              </div>

              <form onSubmit={handleRequestReset} className="space-y-5">
                <div>
                  <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700">Email address</label>
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-xl bg-gradient-to-r from-indigo-900 to-blue-600 px-4 py-3 font-semibold text-white transition hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? "Sending link…" : "Send reset link"}
                </button>
              </form>
            </>
          )}

          <div className="mt-7 text-center text-sm text-slate-500">
            <Link href="/login" className="inline-flex items-center gap-2 font-semibold text-blue-700 hover:text-blue-800">
              <FiArrowLeft aria-hidden="true" /> Back to login
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  visible,
  onToggle,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-slate-700">{label}</label>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          required
          minLength={8}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full rounded-xl border border-slate-300 px-4 py-3 pr-12 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
        <button
          type="button"
          aria-label={visible ? "Hide password" : "Show password"}
          onClick={onToggle}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-700"
        >
          {visible ? <FiEyeOff aria-hidden="true" /> : <FiEye aria-hidden="true" />}
        </button>
      </div>
      <p className="mt-1.5 text-xs text-slate-500">Use at least 8 characters, including an uppercase letter, a number, and a symbol.</p>
    </div>
  );
}
