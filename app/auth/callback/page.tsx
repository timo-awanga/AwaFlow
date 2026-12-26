"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, LoaderCircle, MailWarning } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [message, setMessage] = useState("Confirming your email address...");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const url = new URL(window.location.href);
    const requestedNext = url.searchParams.get("next");
    const next =
      requestedNext === "/onboarding" || requestedNext === "/reset-password"
        ? requestedNext
        : "/dashboard";

    const completeSignIn = async () => {
      try {
        const supabase = createClient();
        const hashParams = new URLSearchParams(window.location.hash.slice(1));
        const hashError = hashParams.get("error_description");

        if (hashError) {
          throw new Error(hashError.replace(/\+/g, " "));
        }

        const code = url.searchParams.get("code");
        if (code) {
          const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError) throw exchangeError;
        }

        const {
          data: { session },
          error: sessionError,
        } = await supabase.auth.getSession();

        if (sessionError) throw sessionError;
        if (!session) {
          throw new Error("The confirmation link may have expired. Request a new email and try again.");
        }

        if (active) {
          setMessage("Email verified. Taking you to your account...");
          router.replace(next);
        }
      } catch (callbackError) {
        if (active) {
          setError(
            callbackError instanceof Error
              ? callbackError.message
              : "We could not confirm this email. Please try again.",
          );
        }
      }
    };

    void completeSignIn();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--ivory)] px-4 py-10">
      <section className="glass-panel w-full max-w-lg rounded-[32px] p-8 text-center md:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--blush)] text-[var(--rosewood)]">
          {error ? <MailWarning className="h-6 w-6" /> : message.startsWith("Email verified") ? <CheckCircle2 className="h-6 w-6" /> : <LoaderCircle className="h-6 w-6 animate-spin" />}
        </div>
        <p className="mt-6 text-sm uppercase tracking-[0.22em] text-[var(--rosewood)]">AwaFlow account</p>
        <h1 className="mt-3 text-4xl text-[var(--midnight-plum)]">{error ? "Verification link issue" : "Email confirmation"}</h1>
        <p className={`mt-4 text-base leading-7 ${error ? "text-red-700" : "text-[var(--midnight-plum)]/70"}`}>
          {error || message}
        </p>
        {error ? (
          <Link
            href="/login"
            className="mt-7 inline-flex rounded-full bg-[var(--midnight-plum)] px-6 py-3 font-medium text-white"
          >
            Return to log in
          </Link>
        ) : null}
      </section>
    </main>
  );
}
