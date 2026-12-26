"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowLeft, LoaderCircle, Save, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { DashboardMenu } from "@/components/dashboard-menu";

export default function SettingsPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [averageCycleLength, setAverageCycleLength] = useState("28");
  const [averagePeriodLength, setAveragePeriodLength] = useState("5");
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      try {
        const supabase = createClient();
        const { data, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;
        if (!data.user) {
          router.replace("/login");
          return;
        }
        setEmail(data.user.email ?? "");
        setFirstName(data.user.user_metadata?.first_name ?? "");
        setLastName(data.user.user_metadata?.last_name ?? "");
        setIsAdmin(data.user.app_metadata?.role === "admin");
        const { data: profile, error: profileError } = await supabase
          .from("profiles")
          .select("average_cycle_length, average_period_length")
          .eq("id", data.user.id)
          .maybeSingle();
        if (profileError) throw profileError;
        if (profile) {
          setAverageCycleLength(String(profile.average_cycle_length));
          setAveragePeriodLength(String(profile.average_period_length));
        }
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Unable to load account settings.");
      } finally {
        setLoading(false);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [router]);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({
        data: { first_name: firstName.trim(), last_name: lastName.trim() },
      });
      if (updateError) throw updateError;
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Your session expired. Please sign in again.");
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          averageCycleLength: Number(averageCycleLength),
          averagePeriodLength: Number(averagePeriodLength),
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Unable to save cycle settings.");
      setMessage("Your profile details have been saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save profile details.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (confirmation !== "DELETE") return;
    setDeleting(true);
    setError("");
    try {
      const supabase = createClient();
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const token = data.session?.access_token;
      if (!token) throw new Error("Your session expired. Sign in again before deleting your account.");

      const response = await fetch("/api/account/delete", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ confirmation }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Unable to delete your account.");

      await supabase.auth.signOut();
      router.replace("/?accountDeleted=1");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete your account.");
      setDeleting(false);
    }
  };

  if (loading) {
    return <main className="flex min-h-screen items-center justify-center bg-[var(--matte)]"><LoaderCircle className="h-8 w-8 animate-spin text-[var(--rosewood)]" /></main>;
  }

  return (
    <main className="min-h-screen bg-[var(--matte)] px-4 py-6 text-[var(--midnight-plum)] md:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="glass-panel flex items-center justify-between rounded-[28px] px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <DashboardMenu isAdmin={isAdmin} />
            <Link href="/dashboard" className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--midnight-plum)] text-sm font-bold text-white">AW</Link>
            <span className="font-medium">Settings</span>
          </div>
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-[var(--rosewood)]"><ArrowLeft className="h-4 w-4" /> Dashboard</Link>
        </header>

        <section className="glass-panel mt-6 rounded-[30px] p-6 md:p-8">
          <p className="text-sm uppercase tracking-[0.2em] text-[var(--rosewood)]">Account</p>
          <h1 className="mt-2 text-4xl">Your settings</h1>
          <form onSubmit={handleSave} className="mt-7 max-w-xl space-y-5">
            <label className="block text-sm font-medium">Email address
              <input value={email} readOnly className="mt-2 w-full rounded-2xl border border-[var(--rosewood)]/10 bg-white/60 px-4 py-3 text-[var(--midnight-plum)]/65" />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">First name
                <input value={firstName} onChange={(event) => setFirstName(event.target.value)} maxLength={80} className="mt-2 w-full rounded-2xl border border-[var(--rosewood)]/15 bg-white px-4 py-3" />
              </label>
              <label className="block text-sm font-medium">Last name
                <input value={lastName} onChange={(event) => setLastName(event.target.value)} maxLength={80} className="mt-2 w-full rounded-2xl border border-[var(--rosewood)]/15 bg-white px-4 py-3" />
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">Typical cycle length (days)
                <input type="number" min={15} max={60} required value={averageCycleLength} onChange={(event) => setAverageCycleLength(event.target.value)} className="mt-2 w-full rounded-2xl border border-[var(--rosewood)]/15 bg-white px-4 py-3" />
              </label>
              <label className="block text-sm font-medium">Typical period length (days)
                <input type="number" min={1} max={14} required value={averagePeriodLength} onChange={(event) => setAveragePeriodLength(event.target.value)} className="mt-2 w-full rounded-2xl border border-[var(--rosewood)]/15 bg-white px-4 py-3" />
              </label>
            </div>
            {message ? <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p> : null}
            {error ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-[var(--midnight-plum)] px-5 py-3 text-sm font-medium text-white disabled:opacity-60">
              {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save changes
            </button>
          </form>
        </section>

        <section id="privacy" className="mt-6 scroll-mt-8 rounded-[30px] border border-red-200 bg-white p-6 md:p-8">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-1 h-5 w-5 shrink-0 text-red-600" />
            <div>
              <h2 className="text-2xl text-red-900">Delete account</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--midnight-plum)]/70">
                This permanently deletes your AwaFlow account and associated profile and cycle history. This cannot be undone.
              </p>
            </div>
          </div>
          <label className="mt-5 block max-w-sm text-sm font-medium">Type DELETE to confirm
            <input value={confirmation} onChange={(event) => setConfirmation(event.target.value)} autoComplete="off" className="mt-2 w-full rounded-2xl border border-red-200 bg-white px-4 py-3" />
          </label>
          <button type="button" onClick={() => void handleDelete()} disabled={confirmation !== "DELETE" || deleting} className="mt-4 inline-flex items-center gap-2 rounded-full bg-red-700 px-5 py-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50">
            {deleting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Delete my account
          </button>
        </section>
      </div>
    </main>
  );
}
