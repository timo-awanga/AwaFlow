"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Bell,
  CalendarDays,
  LoaderCircle,
  LogOut,
  MessageCircle,
  Plus,
  ShieldAlert,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { DashboardMenu } from "@/components/dashboard-menu";

type Period = {
  id: string;
  start_date: string;
  end_date: string | null;
};

function daysBetween(start: string, end: string) {
  const startTime = Date.parse(`${start}T00:00:00Z`);
  const endTime = Date.parse(`${end}T00:00:00Z`);
  return Math.floor((endTime - startTime) / 86_400_000);
}

function formatDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getPhase(cycleDay: number, periodLength: number, cycleLength: number) {
  if (cycleDay <= periodLength) return "Menstrual";
  if (cycleDay < Math.max(periodLength + 1, cycleLength - 14)) return "Follicular";
  if (cycleDay === cycleLength - 14) return "Estimated ovulation";
  return "Luteal";
}

export default function DashboardPage() {
  const router = useRouter();
  const [userName, setUserName] = useState("there");
  const [isAdmin, setIsAdmin] = useState(false);
  const [periods, setPeriods] = useState<Period[]>([]);
  const [cycleLength, setCycleLength] = useState(28);
  const [periodLength, setPeriodLength] = useState(5);
  const [currentDate, setCurrentDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [showPeriodForm, setShowPeriodForm] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      const supabase = createClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) {
        router.replace("/login");
        return;
      }

      setLoadError("");
      setCurrentDate(new Date().toISOString().slice(0, 10));
      const metadata = user.user_metadata ?? {};
      setIsAdmin(user.app_metadata?.role === "admin");
      const fullName = [metadata.first_name, metadata.last_name].filter(Boolean).join(" ");
      setUserName(
        fullName ||
          metadata.name ||
          user.email?.split("@")[0] ||
          "there",
      );

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("average_cycle_length, average_period_length")
        .eq("id", user.id)
        .maybeSingle();

      if (profileError) throw profileError;
      if (profile) {
        setCycleLength(profile.average_cycle_length);
        setPeriodLength(profile.average_period_length);
      }

      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const response = await fetch("/api/cycles", {
        headers: {
          Authorization: `Bearer ${sessionData.session?.access_token ?? ""}`,
        },
        cache: "no-store",
      });
      const payload = await response.json();
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      if (!response.ok) throw new Error(payload.error ?? "Unable to load your cycle history.");

      setPeriods(payload.periods ?? []);
    } catch (error) {
      if (error instanceof Error && /auth session missing|session.*(missing|expired|invalid)/i.test(error.message)) {
        router.replace("/login");
        return;
      }
      setLoadError(error instanceof Error ? error.message : "Unable to load your account data.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDashboard();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [loadDashboard]);

  const handleSavePeriod = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setFormError("");

    try {
      const supabase = createClient();
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const token = data.session?.access_token;
      if (!token) throw new Error("Your session expired. Please sign in again.");

      const response = await fetch("/api/cycles", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ periods: [{ startDate, endDate: endDate || null }] }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Unable to save this period.");

      setShowPeriodForm(false);
      setStartDate("");
      setEndDate("");
      await loadDashboard();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to save this period.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      setLoadError(error.message);
      return;
    }
    router.replace("/login");
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--matte)] text-[var(--rosewood)]">
        <LoaderCircle className="h-8 w-8 animate-spin" aria-label="Loading your dashboard" />
      </main>
    );
  }

  const latestPeriod = periods[0];
  const previousPeriod = periods[1];
  const cycleDay = latestPeriod && currentDate ? daysBetween(latestPeriod.start_date, currentDate) + 1 : null;
  const currentPhase =
    cycleDay && cycleDay <= cycleLength
      ? getPhase(cycleDay, periodLength, cycleLength)
      : null;
  const nextPeriodDate =
    latestPeriod && cycleDay && cycleDay <= cycleLength
      ? new Date(Date.parse(`${latestPeriod.start_date}T00:00:00Z`) + cycleLength * 86_400_000)
          .toISOString()
          .slice(0, 10)
      : null;

  return (
    <main className="min-h-screen bg-[var(--matte)] text-[var(--midnight-plum)]">
      <div className="mx-auto max-w-7xl px-4 py-6 md:px-8">
        <header className="glass-panel flex items-center justify-between rounded-[28px] px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <DashboardMenu isAdmin={isAdmin} />
            <Link href="/" aria-label="AwaFlow home" className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--midnight-plum)] text-sm font-bold text-white">
              AW
            </Link>
            <div className="text-lg font-medium">AwaFlow</div>
          </div>
          <nav aria-label="Dashboard" className="hidden items-center gap-6 text-sm text-[var(--midnight-plum)]/70 md:flex">
            <a href="#overview" className="hover:text-[var(--rosewood)]">Overview</a>
            <a href="#cycle-history" className="hover:text-[var(--rosewood)]">Cycle history</a>
            <a href="#cycle-insights" className="hover:text-[var(--rosewood)]">Insights</a>
            <a href="#awaconnect" className="hover:text-[var(--rosewood)]">AwaConnect</a>
          </nav>
          <div className="flex items-center gap-3">
            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                aria-expanded={showNotifications}
                onClick={() => setShowNotifications((shown) => !shown)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-[var(--rosewood)]/10"
              >
                <Bell className="h-4 w-4" />
              </button>
              {showNotifications ? (
                <div className="absolute right-0 top-12 z-20 w-64 rounded-2xl border border-[var(--rosewood)]/10 bg-white p-4 text-sm shadow-xl">
                  <div className="font-medium">You&apos;re all caught up</div>
                  <p className="mt-1 text-[var(--midnight-plum)]/65">There are no notifications yet.</p>
                </div>
              ) : null}
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex h-10 items-center gap-2 rounded-full bg-[var(--midnight-plum)] px-4 text-sm text-white"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </header>

        {loadError ? (
          <div role="alert" className="mt-6 flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <div className="font-semibold">Some account data could not be loaded.</div>
              <p className="mt-1">{loadError}</p>
              <p className="mt-1">Check that the latest schema in supabase/schema.sql has been run in your Supabase project.</p>
              <button type="button" onClick={() => void loadDashboard()} className="mt-2 font-semibold underline">Try again</button>
            </div>
          </div>
        ) : null}

        <section id="overview" className="mt-8 grid scroll-mt-8 gap-6 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="space-y-6">
            <div className="rounded-[32px] bg-[linear-gradient(135deg,#382a36,#86566c)] p-6 text-white shadow-[0_30px_70px_rgba(56,42,54,0.18)] md:p-8">
              <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                <div>
                  <p className="text-sm uppercase tracking-[0.25em] text-[var(--blush)]">Welcome</p>
                  <h1 className="mt-3 font-display text-5xl leading-none">{userName}</h1>
                </div>
                {latestPeriod && cycleDay ? (
                  <div className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm text-white/85">
                    Cycle day {cycleDay} · {currentPhase ?? "Cycle length exceeded"}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowPeriodForm(true)}
                    className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-[var(--midnight-plum)]"
                  >
                    <Plus className="h-4 w-4" /> Add your period history
                  </button>
                )}
              </div>
              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                <div className="rounded-[22px] bg-white/10 p-4">
                  <div className="text-sm text-white/70">Typical cycle</div>
                  <div className="mt-2 font-metric text-2xl font-semibold">{cycleLength} days</div>
                </div>
                <div className="rounded-[22px] bg-white/10 p-4">
                  <div className="text-sm text-white/70">Typical period</div>
                  <div className="mt-2 font-metric text-2xl font-semibold">{periodLength} days</div>
                </div>
                <div className="rounded-[22px] bg-white/10 p-4">
                  <div className="text-sm text-white/70">Periods logged</div>
                  <div className="mt-2 font-metric text-2xl font-semibold">{periods.length}</div>
                </div>
              </div>
              <p className="mt-5 text-xs leading-5 text-white/65">
                Cycle phase and next-period dates are estimates based on the information you entered; they are not medical advice or contraception.
              </p>
            </div>

            <section id="cycle-history" className="glass-panel scroll-mt-8 rounded-[30px] p-6 md:p-7">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-sm uppercase tracking-[0.2em] text-[var(--rosewood)]">Your data</p>
                  <h2 className="mt-2 text-3xl">Cycle history</h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFormError("");
                    setShowPeriodForm(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-[var(--midnight-plum)] px-4 py-2.5 text-sm font-medium text-white"
                >
                  <Plus className="h-4 w-4" /> Log a period
                </button>
              </div>

              {periods.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-[var(--rosewood)]/25 bg-white/60 p-6 text-center">
                  <CalendarDays className="mx-auto h-8 w-8 text-[var(--rosewood)]" />
                  <p className="mt-3 font-medium">No period history yet</p>
                  <p className="mt-1 text-sm text-[var(--midnight-plum)]/65">Add a previous period start date to see your personal cycle timeline.</p>
                  <button type="button" onClick={() => setShowPeriodForm(true)} className="mt-4 font-medium text-[var(--rosewood)] underline">
                    Add your first period
                  </button>
                </div>
              ) : (
                <ul className="mt-6 divide-y divide-[var(--rosewood)]/10">
                  {periods.map((period) => (
                    <li key={period.id} className="flex items-center justify-between gap-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--blush)] text-[var(--rosewood)]">
                          <CalendarDays className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="font-medium">Started {formatDate(period.start_date)}</div>
                          <div className="text-sm text-[var(--midnight-plum)]/60">
                            {period.end_date ? `Ended ${formatDate(period.end_date)}` : "End date not recorded"}
                          </div>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <aside className="space-y-6">
            <section id="cycle-insights" className="glass-panel scroll-mt-8 rounded-[28px] p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--blush)] text-[var(--rosewood)]">
                  <Activity className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm uppercase tracking-[0.2em] text-[var(--rosewood)]">Cycle estimate</div>
                  <div className="mt-1 text-xl">{currentPhase ?? "Add cycle history"}</div>
                </div>
              </div>
              {latestPeriod && cycleDay ? (
                <>
                  <p className="mt-4 text-sm leading-7 text-[var(--midnight-plum)]/70">
                    Your latest logged period began {formatDate(latestPeriod.start_date)}. You are on estimated cycle day {cycleDay}.
                  </p>
                  {nextPeriodDate ? (
                    <p className="mt-2 text-sm text-[var(--midnight-plum)]/70">
                      Estimated next period: <strong>{formatDate(nextPeriodDate)}</strong>
                    </p>
                  ) : null}
                  {previousPeriod ? (
                    <p className="mt-2 text-sm text-[var(--midnight-plum)]/70">
                      Time between your two latest starts: {daysBetween(previousPeriod.start_date, latestPeriod.start_date)} days.
                    </p>
                  ) : (
                    <p className="mt-2 text-sm text-[var(--midnight-plum)]/60">Log another period to compare cycle lengths.</p>
                  )}
                </>
              ) : (
                <p className="mt-4 text-sm leading-7 text-[var(--midnight-plum)]/70">
                  Your dashboard will show cycle estimates after you add your period history.
                </p>
              )}
            </section>

            <section className="glass-panel rounded-[28px] p-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--blush)] text-[var(--rosewood)]">
                  <MessageCircle className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm uppercase tracking-[0.2em] text-[var(--rosewood)]">Awanga AI</div>
                  <div className="mt-1 text-xl">Wellness companion</div>
                </div>
              </div>
              <p className="mt-4 text-sm leading-7 text-[var(--midnight-plum)]/70">
                Ask general wellness questions. Replies are educational and not medical advice.
              </p>
              <Link href="/awanga-ai" className="mt-5 inline-flex items-center gap-2 rounded-full bg-[var(--midnight-plum)] px-4 py-2.5 text-sm font-medium text-white">
                Open Awanga AI
              </Link>
            </section>

            <section id="awaconnect" className="scroll-mt-8 rounded-[28px] bg-[var(--midnight-plum)] p-6 text-white">
              <p className="text-sm uppercase tracking-[0.2em] text-[var(--blush)]">AwaConnect</p>
              <h2 className="mt-2 text-2xl">Connection, at your pace.</h2>
              <p className="mt-3 text-sm leading-6 text-white/70">AwaConnect is coming soon. Your health information is never shared with other members.</p>
            </section>
          </aside>
        </section>
      </div>

      {showPeriodForm ? (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[var(--midnight-plum)]/45 p-4" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setShowPeriodForm(false);
        }}>
          <section role="dialog" aria-modal="true" aria-labelledby="period-dialog-title" className="w-full max-w-lg rounded-[30px] bg-[var(--ivory)] p-6 shadow-2xl md:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.2em] text-[var(--rosewood)]">Cycle history</p>
                <h2 id="period-dialog-title" className="mt-2 text-3xl">Log a period</h2>
              </div>
              <button type="button" aria-label="Close" onClick={() => setShowPeriodForm(false)} className="rounded-full p-2 hover:bg-[var(--blush)]/50">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSavePeriod} className="mt-6 space-y-4">
              <label className="block text-sm font-medium">
                Start date
                <input
                  type="date"
                  required
                  max={currentDate || undefined}
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-[var(--rosewood)]/20 bg-white px-3 py-3"
                />
              </label>
              <label className="block text-sm font-medium">
                End date (optional)
                <input
                  type="date"
                  min={startDate || undefined}
                  max={currentDate || undefined}
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-[var(--rosewood)]/20 bg-white px-3 py-3"
                />
              </label>
              <p className="text-xs leading-5 text-[var(--midnight-plum)]/60">Only you can see this information. Predictions are estimates and should not be used as contraception.</p>
              {formError ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{formError}</p> : null}
              <button type="submit" disabled={isSaving} className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[var(--midnight-plum)] px-5 py-3 font-medium text-white disabled:opacity-60">
                {isSaving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                {isSaving ? "Saving..." : "Save period"}
              </button>
            </form>
          </section>
        </div>
      ) : null}

    </main>
  );
}
