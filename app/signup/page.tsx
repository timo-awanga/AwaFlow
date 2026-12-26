"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, Mail, MailCheck, ShieldCheck, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const signupBenefits = [
  "Custom cycle insights",
  "Private AI wellness support",
  "Easy daily wellbeing tracking",
];

export default function SignupPage() {
  const router = useRouter();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [oauthProvider, setOauthProvider] = useState<"google" | "apple" | null>(null);

  const getConfirmationRedirect = () =>
    `${window.location.origin}/auth/callback?next=/onboarding`;

  const handleOAuth = async (provider: "google" | "apple") => {
    setError("");
    setOauthProvider(provider);
    try {
      const supabase = createClient();
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: getConfirmationRedirect() },
      });
      if (oauthError) throw oauthError;
    } catch (err) {
      setError(err instanceof Error ? err.message : `Unable to continue with ${provider}.`);
      setOauthProvider(null);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!agreed) {
      setError("Please agree to the privacy policy to continue.");
      return;
    }

    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: getConfirmationRedirect(),
          data: {
            first_name: firstName,
            last_name: lastName,
          },
        },
      });

      if (signUpError) {
        throw signUpError;
      }

      if (data.session) {
        router.push("/onboarding");
      } else {
        setConfirmationSent(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create your account.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendConfirmation = async () => {
    setError("");
    setIsResending(true);

    try {
      const supabase = createClient();
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email,
        options: {
          emailRedirectTo: getConfirmationRedirect(),
        },
      });

      if (resendError) throw resendError;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to resend the confirmation email.");
    } finally {
      setIsResending(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--ivory)] px-4 py-8 md:py-12">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-[36px] bg-white shadow-[0_30px_90px_rgba(56,42,54,0.12)] ring-1 ring-[var(--rosewood)]/10">
        <div className="grid lg:grid-cols-[0.9fr_1.1fr]">
          <aside className="bg-[linear-gradient(160deg,#382a36,#86566c)] p-8 text-white md:p-10">
            <Link href="/" className="inline-flex items-center gap-2 text-sm text-white/80 hover:text-white">
              <ArrowLeft className="h-4 w-4" />
              Back to home
            </Link>

            <div className="mt-10 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-lg font-semibold">
              AW
            </div>

            <div className="mt-8 max-w-md">
              <p className="text-sm uppercase tracking-[0.3em] text-[var(--blush)]">Join AwaFlow</p>
              <h1 className="mt-4 font-display text-5xl leading-none text-white">Start understanding your rhythm.</h1>
            </div>

            <div className="mt-8 space-y-4">
              {signupBenefits.map((item) => (
                <div key={item} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/80">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--blush)] text-[var(--midnight-plum)]">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  {item}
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
                  <div className="text-lg font-medium">Your input creates your plan</div>
                </div>
              </div>
              <p className="mt-4 text-sm leading-7 text-white/75">
                We build your personalized guidance based on your cycle history, lifestyle, and wellbeing goals.
              </p>
            </div>
          </aside>

          <section className="bg-[var(--ivory)] p-8 md:p-10 lg:p-12">
            <div className="mx-auto max-w-xl">
              <div className="mb-8 flex items-center justify-between">
                <div>
                  <p className="text-sm uppercase tracking-[0.2em] text-[var(--rosewood)]">Create account</p>
                  <h2 className="mt-2 text-4xl text-[var(--midnight-plum)]">Let&apos;s begin</h2>
                </div>
                <div className="rounded-full border border-[var(--rosewood)]/15 bg-white px-3 py-1.5 text-sm text-[var(--midnight-plum)]">
                  1 of 2
                </div>
              </div>

              {confirmationSent ? (
                <div className="rounded-[28px] border border-[var(--rosewood)]/10 bg-white p-6 text-center shadow-sm">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--blush)] text-[var(--rosewood)]">
                    <MailCheck className="h-6 w-6" />
                  </div>
                  <h3 className="mt-5 text-3xl text-[var(--midnight-plum)]">Check your inbox</h3>
                  <p className="mt-3 text-sm leading-7 text-[var(--midnight-plum)]/70">
                    We sent a verification link to <strong className="text-[var(--midnight-plum)]">{email}</strong>.
                    Confirm your email to continue to onboarding.
                  </p>
                  {error ? (
                    <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">
                      {error}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    onClick={handleResendConfirmation}
                    disabled={isResending}
                    className="mt-6 inline-flex items-center justify-center rounded-full border border-[var(--rosewood)]/20 px-5 py-3 text-sm font-medium text-[var(--rosewood)] disabled:opacity-60"
                  >
                    {isResending ? "Sending..." : "Resend verification email"}
                  </button>
                  <div className="mt-5 text-sm text-[var(--midnight-plum)]/65">
                    Wrong email?{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmationSent(false);
                        setError("");
                      }}
                      className="font-medium text-[var(--rosewood)]"
                    >
                      Go back and edit it
                    </button>
                  </div>
                </div>
              ) : (
                <>
              <div className="grid gap-3 sm:grid-cols-2">
                <button type="button" onClick={() => void handleOAuth("google")} disabled={oauthProvider !== null} className="flex items-center justify-center gap-2 rounded-full border border-[var(--rosewood)]/15 bg-white px-4 py-3 text-sm font-medium text-[var(--midnight-plum)] transition hover:bg-[var(--blush)]/30 disabled:opacity-60">
                  <Mail className="h-4 w-4" /> {oauthProvider === "google" ? "Connecting..." : "Google"}
                </button>
                <button type="button" onClick={() => void handleOAuth("apple")} disabled={oauthProvider !== null} className="flex items-center justify-center gap-2 rounded-full border border-[var(--rosewood)]/15 bg-white px-4 py-3 text-sm font-medium text-[var(--midnight-plum)] transition hover:bg-[var(--blush)]/30 disabled:opacity-60">
                  <span className="text-base font-semibold"></span> Apple
                </button>
              </div>

              <div className="my-6 flex items-center gap-4 text-xs uppercase tracking-[0.2em] text-[var(--midnight-plum)]/45">
                <span className="h-px flex-1 bg-[var(--rosewood)]/15" />
                or sign up with email
                <span className="h-px flex-1 bg-[var(--rosewood)]/15" />
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-[var(--midnight-plum)]">First name</label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(event) => setFirstName(event.target.value)}
                      placeholder="Ariana"
                      className="w-full rounded-2xl border border-[var(--rosewood)]/15 bg-white px-4 py-3 text-[var(--midnight-plum)] outline-none placeholder:text-[var(--midnight-plum)]/35 focus:border-[var(--rosewood)]"
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium text-[var(--midnight-plum)]">Last name</label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(event) => setLastName(event.target.value)}
                      placeholder="Smith"
                      className="w-full rounded-2xl border border-[var(--rosewood)]/15 bg-white px-4 py-3 text-[var(--midnight-plum)] outline-none placeholder:text-[var(--midnight-plum)]/35 focus:border-[var(--rosewood)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-[var(--midnight-plum)]">Email address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-2xl border border-[var(--rosewood)]/15 bg-white px-4 py-3 text-[var(--midnight-plum)] outline-none placeholder:text-[var(--midnight-plum)]/35 focus:border-[var(--rosewood)]"
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-[var(--midnight-plum)]">Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Create a secure password"
                    className="w-full rounded-2xl border border-[var(--rosewood)]/15 bg-white px-4 py-3 text-[var(--midnight-plum)] outline-none placeholder:text-[var(--midnight-plum)]/35 focus:border-[var(--rosewood)]"
                    required
                  />
                </div>

                <label className="flex items-start gap-3 rounded-2xl border border-[var(--rosewood)]/10 bg-white/85 p-4 text-sm leading-6 text-[var(--midnight-plum)]/70">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(event) => setAgreed(event.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-[var(--rosewood)]/25 accent-[var(--rosewood)]"
                  />
                  I agree to the privacy policy and consent to secure wellness insights tailored to my account.
                </label>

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
                  {isSubmitting ? "Creating account..." : "Continue"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="mt-8 rounded-[24px] border border-[var(--rosewood)]/10 bg-white/80 p-4 text-sm leading-7 text-[var(--midnight-plum)]/70">
                <div className="flex items-center gap-2 font-medium text-[var(--midnight-plum)]">
                  <ShieldCheck className="h-4 w-4 text-[var(--rosewood)]" />
                  Protected by design
                </div>
                Your personal data is never sold and remains under your control.
              </div>

              <div className="mt-6 flex items-center justify-center gap-2 text-sm text-[var(--midnight-plum)]/65">
                Already have an account?
                <Link href="/login" className="font-medium text-[var(--rosewood)]">Log in</Link>
              </div>
                </>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
