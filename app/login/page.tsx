"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Apple, ArrowLeft, Check, Eye, Mail, ShieldCheck, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const features = [
  "Private cycle insights",
  "AI wellness guidance",
  "Secure data controls",
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [oauthProvider, setOauthProvider] = useState<"google" | "apple" | null>(null);
  const [error, setError] = useState("");

  const handleOAuth = async (provider: "google" | "apple") => {
    setError("");
    setOauthProvider(provider);

    try {
      const supabase = createClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${window.location.origin}/auth/callback?next=/dashboard` },
      });
      if (oauthError) throw oauthError;
    } catch (oauthError) {
      setError(oauthError instanceof Error ? oauthError.message : `Unable to continue with ${provider}.`);
      setOauthProvider(null);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        throw signInError;
      }

      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--ivory)] px-4 py-8 md:py-12">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-[36px] bg-white shadow-[0_30px_90px_rgba(56,42,54,0.12)] ring-1 ring-[var(--rosewood)]/10">
        <div className="grid lg:grid-cols-[0.95fr_1.05fr]">
          <aside className="bg-[linear-gradient(160deg,#382a36,#86566c)] p-8 text-white md:p-10">
            <Link href="/" className="inline-flex items-center gap-2 text-sm text-white/80 hover:text-white">
              <ArrowLeft className="h-4 w-4" />
              Back to AwaFlow
            </Link>

            <div className="mt-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-lg font-semibold">
              AW
            </div>

            <div className="mt-8 max-w-md">
              <p className="text-sm uppercase tracking-[0.3em] text-[var(--blush)]">Welcome back</p>
              <h1 className="mt-4 font-display text-5xl leading-none text-white">Your rhythm, supported.</h1>
            </div>

            <div className="mt-8 space-y-4">
              {features.map((feature) => (
                <div key={feature} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/80">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--blush)] text-[var(--midnight-plum)]">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  {feature}
                </div>
              ))}
            </div>

            <div className="mt-10 rounded-[28px] border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--blush)] text-[var(--midnight-plum)]">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm uppercase tracking-[0.25em] text-[var(--blush)]">Awanga AI</div>
                  <div className="text-lg font-medium">Personalized insights ready</div>
                </div>
              </div>
              <p className="mt-4 text-sm leading-7 text-white/75">
                Your next cycle check-in is ready with tailored recommendations based on your recent patterns.
              </p>
            </div>
          </aside>

          <section className="bg-[var(--ivory)] p-8 md:p-10 lg:p-12">
            <div className="mx-auto max-w-lg">
              <div className="mb-8 flex items-center justify-between">
                <div>
                  <p className="text-sm uppercase tracking-[0.2em] text-[var(--rosewood)]">Access your account</p>
                  <h2 className="mt-2 text-4xl text-[var(--midnight-plum)]">Log in</h2>
                </div>
                <div className="rounded-full border border-[var(--rosewood)]/15 bg-white px-3 py-1.5 text-sm text-[var(--midnight-plum)]">
                  Secure
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <button type="button" onClick={() => void handleOAuth("apple")} disabled={oauthProvider !== null} className="flex items-center justify-center gap-2 rounded-full border border-[var(--rosewood)]/15 bg-white px-4 py-3 text-sm font-medium text-[var(--midnight-plum)] transition hover:bg-[var(--blush)]/30 disabled:opacity-60">
                  <Apple className="h-4 w-4" /> {oauthProvider === "apple" ? "Connecting..." : "Apple"}
                </button>
                <button type="button" onClick={() => void handleOAuth("google")} disabled={oauthProvider !== null} className="flex items-center justify-center gap-2 rounded-full border border-[var(--rosewood)]/15 bg-white px-4 py-3 text-sm font-medium text-[var(--midnight-plum)] transition hover:bg-[var(--blush)]/30 disabled:opacity-60">
                  <Mail className="h-4 w-4" /> {oauthProvider === "google" ? "Connecting..." : "Google"}
                </button>
              </div>

              <div className="my-6 flex items-center gap-4 text-xs uppercase tracking-[0.2em] text-[var(--midnight-plum)]/45">
                <span className="h-px flex-1 bg-[var(--rosewood)]/15" />
                or continue with email
                <span className="h-px flex-1 bg-[var(--rosewood)]/15" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="mb-2 block text-sm font-medium text-[var(--midnight-plum)]">Email address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-2xl border border-[var(--rosewood)]/15 bg-white px-4 py-3 text-[var(--midnight-plum)] outline-none ring-0 placeholder:text-[var(--midnight-plum)]/35 focus:border-[var(--rosewood)]"
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-[var(--midnight-plum)]">Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-2xl border border-[var(--rosewood)]/15 bg-white px-4 py-3 pr-11 text-[var(--midnight-plum)] outline-none placeholder:text-[var(--midnight-plum)]/35 focus:border-[var(--rosewood)]"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      className="absolute inset-y-0 right-3 flex items-center text-[var(--midnight-plum)]/60"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 text-sm text-[var(--midnight-plum)]/70">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" className="h-4 w-4 rounded border-[var(--rosewood)]/25 accent-[var(--rosewood)]" />
                    Remember me
                  </label>
                  <Link href="/forgot-password" className="font-medium text-[var(--rosewood)]">Forgot password?</Link>
                </div>

                {error ? (
                  <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                  </div>
                ) : null}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--midnight-plum)] px-5 py-3.5 font-medium text-white shadow-[0_20px_35px_rgba(56,42,54,0.2)] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? "Signing in..." : "Log in"}
                  <ArrowLeft className="h-4 w-4 rotate-180" />
                </button>

                <div className="flex items-center justify-center gap-2 pt-2 text-sm text-[var(--midnight-plum)]/65">
                  Don&apos;t have an account?
                  <Link href="/signup" className="font-medium text-[var(--rosewood)]">Create one</Link>
                </div>
              </form>

              <div className="mt-8 rounded-[24px] border border-[var(--rosewood)]/10 bg-white/80 p-4 text-sm leading-7 text-[var(--midnight-plum)]/70">
                <div className="flex items-center gap-2 font-medium text-[var(--midnight-plum)]">
                  <ShieldCheck className="h-4 w-4 text-[var(--rosewood)]" />
                  Privacy first
                </div>
                Your wellness data is encrypted and only shared with your explicit control.
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
