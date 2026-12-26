"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, LoaderCircle, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { DashboardMenu } from "@/components/dashboard-menu";

type Period = { id: string; start_date: string; end_date: string | null };

function dateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function CalendarPage() {
  const router = useRouter();
  const [month, setMonth] = useState<Date | null>(null);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [error, setError] = useState("");

  const loadPeriods = useCallback(async () => {
    try {
      const supabase = createClient();
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!userData.user) {
        router.replace("/login");
        return;
      }
      setIsAdmin(userData.user.app_metadata?.role === "admin");
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const response = await fetch("/api/cycles", {
        headers: { Authorization: `Bearer ${sessionData.session?.access_token ?? ""}` },
        cache: "no-store",
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Unable to load cycle history.");
      setPeriods(payload.periods ?? []);
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load cycle history.");
    }
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
      void loadPeriods();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadPeriods]);

  const dates = useMemo(() => {
    if (!month) return [];
    const firstWeekday = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
    const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [
      ...Array.from({ length: firstWeekday }, () => null),
      ...Array.from({ length: daysInMonth }, (_, index) => new Date(month.getFullYear(), month.getMonth(), index + 1)),
    ];
  }, [month]);

  const periodByDate = new Map<string, Period>();
  for (const period of periods) {
    const end = period.end_date ?? period.start_date;
    const startTime = Date.parse(`${period.start_date}T00:00:00`);
    const endTime = Date.parse(`${end}T00:00:00`);
    for (let time = startTime; time <= endTime; time += 86_400_000) {
      const date = new Date(time);
      periodByDate.set(dateKey(date), period);
    }
  }

  if (!month) {
    return <main className="flex min-h-screen items-center justify-center bg-[var(--matte)]"><LoaderCircle className="h-8 w-8 animate-spin text-[var(--rosewood)]" /></main>;
  }

  return (
    <main className="min-h-screen bg-[var(--matte)] px-4 py-6 text-[var(--midnight-plum)] md:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="glass-panel flex items-center justify-between rounded-[28px] px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <DashboardMenu isAdmin={isAdmin} />
            <Link href="/dashboard" className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--midnight-plum)] text-sm font-bold text-white">AW</Link>
            <span className="font-medium">Cycle calendar</span>
          </div>
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-[var(--rosewood)]"><ArrowLeft className="h-4 w-4" /> Dashboard</Link>
        </header>

        <section className="glass-panel mt-6 rounded-[30px] p-5 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.2em] text-[var(--rosewood)]">Your cycle</p>
              <h1 className="mt-2 text-4xl">{month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}</h1>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-[var(--rosewood)]/10"><ChevronLeft className="h-5 w-5" /></button>
              <button type="button" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-[var(--rosewood)]/10"><ChevronRight className="h-5 w-5" /></button>
            </div>
          </div>

          {error ? <p role="alert" className="mt-5 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{error}</p> : null}
          <div className="mt-8 grid grid-cols-7 gap-2 text-center">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div key={day} className="pb-2 text-xs font-medium uppercase tracking-wide text-[var(--midnight-plum)]/55">{day}</div>
            ))}
            {dates.map((date, index) => {
              if (!date) return <div key={`empty-${index}`} />;
              const period = periodByDate.get(dateKey(date));
              return (
                <div key={dateKey(date)} className={`flex min-h-14 items-center justify-center rounded-2xl text-sm ${period ? "bg-[var(--blush)] font-semibold text-[var(--rosewood)]" : "bg-white/70 text-[var(--midnight-plum)]"}`} title={period ? "Logged period" : undefined}>
                  {date.getDate()}
                </div>
              );
            })}
          </div>
          <div className="mt-6 flex items-center gap-2 text-sm text-[var(--midnight-plum)]/65">
            <span className="h-3 w-3 rounded-full bg-[var(--blush)]" /> Logged period days
          </div>
          <Link href="/dashboard#cycle-history" className="mt-7 inline-flex items-center gap-2 rounded-full bg-[var(--midnight-plum)] px-5 py-3 text-sm font-medium text-white">
            <Plus className="h-4 w-4" /> Add or edit period history
          </Link>
        </section>
      </div>
    </main>
  );
}
