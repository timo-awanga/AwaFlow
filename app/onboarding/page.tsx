"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Activity, ArrowRight, Check, HeartPulse, Sparkles, Target } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const wellnessGoals = [
  "Cycle tracking",
  "Stress reduction",
  "Fertility awareness",
  "Hormonal balance",
  "Sleep support",
  "Self-care routines",
];

const supportNeeds = [
  "Gentle education",
  "Daily guidance",
  "AI-based insights",
  "Community support",
  "Expert-backed advice",
];

type PeriodDraft = {
  startDate: string;
  endDate: string;
};

export default function OnboardingPage() {
  const router = useRouter();
  const [selectedGoals, setSelectedGoals] = useState<string[]>(["Cycle tracking", "Stress reduction"]);
  const [selectedSupport, setSelectedSupport] = useState<string[]>(["Daily guidance", "AI-based insights"]);
  const [periods, setPeriods] = useState<PeriodDraft[]>([{ startDate: "", endDate: "" }]);
  const [averageCycleLength, setAverageCycleLength] = useState("28");
  const [averagePeriodLength, setAveragePeriodLength] = useState("5");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleGoal = (goal: string) => {
    setSelectedGoals((current) =>
      current.includes(goal) ? current.filter((item) => item !== goal) : [...current, goal],
    );
  };

  const toggleSupport = (need: string) => {
    setSelectedSupport((current) =>
      current.includes(need) ? current.filter((item) => item !== need) : [...current, need],
    );
  };

  const handleSubmit = async () => {
    setError("");

    if (periods.some((period) => period.endDate && !period.startDate)) {
      setError("Enter a start date for every period with an end date.");
      return;
    }

    setIsSubmitting(true);

    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        throw new Error("Please verify your email and sign in before completing onboarding.");
      }

      const response = await fetch("/api/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          goals: selectedGoals,
          supportNeeds: selectedSupport,
          averageCycleLength: Number(averageCycleLength),
          averagePeriodLength: Number(averagePeriodLength),
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error ?? "Unable to save your profile.");
      }

      const periodRows = periods.filter((period) => period.startDate);
      if (periodRows.length > 0) {
        const cycleResponse = await fetch("/api/cycles", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ periods: periodRows }),
        });
        const cyclePayload = await cycleResponse.json();
        if (!cycleResponse.ok) {
          throw new Error(cyclePayload.error ?? "Unable to save your period history.");
        }
      }

      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to complete onboarding.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--matte)] px-4 py-8 md:py-12">
      <div className="mx-auto max-w-5xl rounded-[36px] bg-white p-6 shadow-[0_30px_90px_rgba(56,42,54,0.12)] ring-1 ring-[var(--rosewood)]/10 md:p-8">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-[var(--rosewood)]">Welcome aboard</p>
            <h1 className="mt-2 text-4xl text-[var(--midnight-plum)] md:text-5xl">Build your care plan.</h1>
          </div>
          <div className="rounded-full border border-[var(--rosewood)]/15 bg-[var(--ivory)] px-3 py-1.5 text-sm text-[var(--midnight-plum)]">
            2 of 2
          </div>
        </div>

        <div className="mt-8 h-2 w-full overflow-hidden rounded-full bg-[var(--blush)]/60">
          <div className="h-full w-full rounded-full bg-[var(--rosewood)]" />
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="space-y-8">
            <div>
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--blush)] text-[var(--rosewood)]">
                  <Activity className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-2xl text-[var(--midnight-plum)]">Your recent periods</h2>
                  <p className="mt-1 text-sm text-[var(--midnight-plum)]/65">
                    Add the start dates you remember. You can skip this and add them later.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {periods.map((period, index) => (
                  <div key={index} className="grid gap-3 rounded-2xl border border-[var(--rosewood)]/10 bg-[var(--ivory)] p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                    <label className="block text-sm font-medium text-[var(--midnight-plum)]">
                      Period start {index === 0 ? "(most recent)" : ""}
                      <input
                        type="date"
                        value={period.startDate}
                        onChange={(event) =>
                          setPeriods((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, startDate: event.target.value } : item,
                            ),
                          )
                        }
                        className="mt-2 w-full rounded-xl border border-[var(--rosewood)]/15 bg-white px-3 py-2.5 font-normal"
                      />
                    </label>
                    <label className="block text-sm font-medium text-[var(--midnight-plum)]">
                      Period end (optional)
                      <input
                        type="date"
                        value={period.endDate}
                        min={period.startDate || undefined}
                        onChange={(event) =>
                          setPeriods((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index ? { ...item, endDate: event.target.value } : item,
                            ),
                          )
                        }
                        className="mt-2 w-full rounded-xl border border-[var(--rosewood)]/15 bg-white px-3 py-2.5 font-normal"
                      />
                    </label>
                    {periods.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => setPeriods((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                        className="rounded-full px-3 py-2 text-sm text-[var(--rosewood)] hover:bg-[var(--blush)]/30"
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setPeriods((current) => [...current, { startDate: "", endDate: "" }])}
                className="mt-3 rounded-full border border-[var(--rosewood)]/20 px-4 py-2 text-sm font-medium text-[var(--rosewood)] hover:bg-[var(--blush)]/20"
              >
                Add another previous period
              </button>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-[var(--midnight-plum)]">
                  Typical cycle length (days)
                  <input
                    type="number"
                    min={15}
                    max={60}
                    required
                    value={averageCycleLength}
                    onChange={(event) => setAverageCycleLength(event.target.value)}
                    className="mt-2 w-full rounded-xl border border-[var(--rosewood)]/15 bg-white px-3 py-2.5"
                  />
                </label>
                <label className="block text-sm font-medium text-[var(--midnight-plum)]">
                  Typical period length (days)
                  <input
                    type="number"
                    min={1}
                    max={14}
                    required
                    value={averagePeriodLength}
                    onChange={(event) => setAveragePeriodLength(event.target.value)}
                    className="mt-2 w-full rounded-xl border border-[var(--rosewood)]/15 bg-white px-3 py-2.5"
                  />
                </label>
              </div>
            </div>

            <div>
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--blush)] text-[var(--rosewood)]">
                  <Target className="h-5 w-5" />
                </div>
                <h2 className="text-2xl text-[var(--midnight-plum)]">What matters most right now?</h2>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {wellnessGoals.map((goal) => (
                  <label
                    key={goal}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[var(--rosewood)]/10 bg-[var(--ivory)] p-4 text-base text-[var(--midnight-plum)]/80 transition hover:border-[var(--rosewood)]/30 hover:bg-white"
                  >
                    <span>{goal}</span>
                    <input
                      type="checkbox"
                      checked={selectedGoals.includes(goal)}
                      onChange={() => toggleGoal(goal)}
                      className="h-4 w-4 accent-[var(--rosewood)]"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--blush)] text-[var(--rosewood)]">
                  <HeartPulse className="h-5 w-5" />
                </div>
                <h2 className="text-2xl text-[var(--midnight-plum)]">How do you want support?</h2>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {supportNeeds.map((need) => (
                  <label
                    key={need}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[var(--rosewood)]/10 bg-[var(--ivory)] p-4 text-base text-[var(--midnight-plum)]/80 transition hover:border-[var(--rosewood)]/30 hover:bg-white"
                  >
                    <span>{need}</span>
                    <input
                      type="checkbox"
                      checked={selectedSupport.includes(need)}
                      onChange={() => toggleSupport(need)}
                      className="h-4 w-4 accent-[var(--rosewood)]"
                    />
                  </label>
                ))}
              </div>
            </div>
          </section>

          <aside className="space-y-6">
            <div className="rounded-[28px] bg-[linear-gradient(160deg,#382a36,#86566c)] p-6 text-white">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--blush)] text-[var(--midnight-plum)]">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm uppercase tracking-[0.2em] text-[var(--blush)]">Awanga AI</div>
                  <div className="mt-1 text-xl">Personalized summary</div>
                </div>
              </div>

              <div className="mt-5 space-y-4">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                  <div className="text-xs uppercase tracking-[0.18em] text-white/60">Typical cycle</div>
                  <div className="mt-2 text-base font-medium text-white">{averageCycleLength || "—"} days</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                  <div className="text-xs uppercase tracking-[0.18em] text-white/60">Period entries</div>
                  <div className="mt-2 text-base font-medium text-white">{periods.filter((period) => period.startDate).length} added</div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
                  <div className="text-xs uppercase tracking-[0.18em] text-white/60">Selected wellness goals</div>
                  <div className="mt-2 text-base font-medium text-white">{selectedGoals.length} selected</div>
                </div>
              </div>
            </div>

            <div className="rounded-[28px] border border-[var(--rosewood)]/10 bg-[var(--ivory)] p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--blush)] text-[var(--rosewood)]">
                  <Activity className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm uppercase tracking-[0.2em] text-[var(--rosewood)]">Daily rhythm</div>
                  <div className="mt-1 text-xl">Your plan is ready</div>
                </div>
              </div>

              <ul className="mt-5 space-y-3 text-sm leading-6 text-[var(--midnight-plum)]/70">
                <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[var(--rosewood)]" /> Gentle, realistic habit suggestions</li>
                <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[var(--rosewood)]" /> Better awareness of your energy pattern</li>
                <li className="flex items-center gap-2"><Check className="h-4 w-4 text-[var(--rosewood)]" /> Secure coaching that respects your privacy</li>
              </ul>
            </div>
          </aside>
        </div>

        {error ? (
          <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        <div className="mt-10 flex flex-col gap-4 border-t border-[var(--rosewood)]/10 pt-6 sm:flex-row sm:justify-between">
          <Link href="/signup" className="inline-flex items-center justify-center gap-2 rounded-full border border-[var(--rosewood)]/15 bg-white px-5 py-3 text-sm font-medium text-[var(--midnight-plum)]">
            Back
          </Link>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--midnight-plum)] px-5 py-3 text-sm font-medium text-white shadow-[0_20px_35px_rgba(56,42,54,0.2)] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? "Saving..." : "Complete setup"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </main>
  );
}
