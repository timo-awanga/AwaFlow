"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, LoaderCircle, ShieldAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { DashboardMenu } from "@/components/dashboard-menu";

export default function AdminPage() {
  const router = useRouter();
  const [status, setStatus] = useState<"checking" | "allowed" | "denied">("checking");
  const [email, setEmail] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      try {
        const supabase = createClient();
        const { data, error } = await supabase.auth.getUser();
        if (error) throw error;
        if (!data.user) {
          router.replace("/login");
          return;
        }
        if (data.user.app_metadata?.role !== "admin") {
          setStatus("denied");
          return;
        }
        setEmail(data.user.email ?? "");
        setStatus("allowed");
      } catch {
        router.replace("/login");
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [router]);

  if (status === "checking") {
    return <main className="flex min-h-screen items-center justify-center bg-[var(--matte)]"><LoaderCircle className="h-8 w-8 animate-spin text-[var(--rosewood)]" /></main>;
  }

  return (
    <main className="min-h-screen bg-[var(--matte)] px-4 py-6 text-[var(--midnight-plum)] md:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="glass-panel flex items-center justify-between rounded-[28px] px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <DashboardMenu isAdmin={status === "allowed"} />
            <Link href="/dashboard" className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--midnight-plum)] text-sm font-bold text-white">AW</Link>
            <span className="font-medium">Admin dashboard</span>
          </div>
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-[var(--rosewood)]"><ArrowLeft className="h-4 w-4" /> Dashboard</Link>
        </header>

        {status === "denied" ? (
          <section className="mt-6 rounded-[30px] border border-amber-200 bg-amber-50 p-7 text-amber-950">
            <ShieldAlert className="h-6 w-6" />
            <h1 className="mt-4 text-3xl">Admin access required</h1>
            <p className="mt-2 text-sm leading-6">This page is restricted. An administrator must assign the `admin` role in Supabase Auth user app metadata.</p>
          </section>
        ) : (
          <section className="glass-panel mt-6 rounded-[30px] p-7">
            <p className="text-sm uppercase tracking-[0.2em] text-[var(--rosewood)]">Administration</p>
            <h1 className="mt-2 text-4xl">Welcome, admin</h1>
            <p className="mt-3 text-sm text-[var(--midnight-plum)]/70">Signed in as {email}. This starter admin view intentionally exposes no member health data.</p>
            <div className="mt-7 rounded-2xl bg-white/70 p-5">
              <h2 className="text-xl">Access control</h2>
              <p className="mt-2 text-sm leading-6 text-[var(--midnight-plum)]/70">To grant this page to a trusted administrator, set `app_metadata.role` to `admin` from the Supabase dashboard or a secure server-side admin tool. Never grant roles from the public signup form.</p>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
