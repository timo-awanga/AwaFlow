"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, MailCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      if (resetError) throw resetError;
      setSent(true);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to send a password reset email.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--ivory)] px-4 py-10">
      <section className="glass-panel w-full max-w-lg rounded-[32px] p-8 md:p-10">
        <Link href="/login" className="inline-flex items-center gap-2 text-sm text-[var(--rosewood)]">
          <ArrowLeft className="h-4 w-4" /> Back to login
        </Link>
        <div className="mt-8 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--blush)] text-[var(--rosewood)]">
          <MailCheck className="h-6 w-6" />
        </div>
        <h1 className="mt-5 text-4xl">Reset your password</h1>
        {sent ? (
          <p className="mt-4 text-sm leading-7 text-[var(--midnight-plum)]/70">
            If an account exists for <strong>{email}</strong>, Supabase has sent a password reset link.
          </p>
        ) : (
          <>
            <p className="mt-3 text-sm leading-7 text-[var(--midnight-plum)]/70">
              Enter your account email and we&apos;ll send a secure reset link.
            </p>
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <label className="block text-sm font-medium">
                Email address
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  className="mt-2 w-full rounded-2xl border border-[var(--rosewood)]/15 bg-white px-4 py-3"
                  placeholder="you@example.com"
                />
              </label>
              {error ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
              <button type="submit" disabled={isSubmitting} className="w-full rounded-full bg-[var(--midnight-plum)] px-5 py-3 font-medium text-white disabled:opacity-60">
                {isSubmitting ? "Sending..." : "Send reset link"}
              </button>
            </form>
          </>
        )}
      </section>
    </main>
  );
}
