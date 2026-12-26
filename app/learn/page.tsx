import Link from "next/link";
import { ArrowLeft, BookOpenText, HeartPulse, ShieldCheck } from "lucide-react";
import { DashboardMenu } from "@/components/dashboard-menu";

const topics = [
  {
    title: "Understanding your cycle",
    body: "A menstrual cycle is counted from the first day of one period to the day before the next. Cycle length and symptoms vary from person to person and can change over time.",
  },
  {
    title: "Tracking with context",
    body: "Recording period dates and how you feel can help you notice patterns. Predictions from a tracking app are estimates, not a diagnosis or a reliable way to prevent pregnancy.",
  },
  {
    title: "When to seek care",
    body: "If bleeding, pain, or cycle changes worry you, contact a qualified healthcare professional. Seek urgent medical help for severe or rapidly worsening symptoms.",
  },
];

export default function LearnPage() {
  return (
    <main className="min-h-screen bg-[var(--matte)] px-4 py-6 text-[var(--midnight-plum)] md:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="glass-panel flex items-center justify-between rounded-[28px] px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <DashboardMenu />
            <Link href="/dashboard" className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--midnight-plum)] text-sm font-bold text-white">AW</Link>
            <span className="font-medium">Wellness library</span>
          </div>
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-[var(--rosewood)]"><ArrowLeft className="h-4 w-4" /> Dashboard</Link>
        </header>

        <section className="mt-6 rounded-[30px] bg-[linear-gradient(135deg,#382a36,#86566c)] p-7 text-white md:p-10">
          <BookOpenText className="h-8 w-8 text-[var(--blush)]" />
          <p className="mt-5 text-sm uppercase tracking-[0.2em] text-[var(--blush)]">Learn at your pace</p>
          <h1 className="mt-2 text-4xl md:text-5xl">Wellness, with context.</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/75">A small collection of general, non-diagnostic information to support body awareness.</p>
        </section>

        <section className="mt-6 grid gap-5 md:grid-cols-3">
          {topics.map((topic) => (
            <article key={topic.title} className="glass-panel rounded-[28px] p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--blush)] text-[var(--rosewood)]"><HeartPulse className="h-5 w-5" /></div>
              <h2 className="mt-5 text-2xl">{topic.title}</h2>
              <p className="mt-3 text-sm leading-7 text-[var(--midnight-plum)]/70">{topic.body}</p>
            </article>
          ))}
        </section>
        <p className="mt-6 flex items-start gap-2 rounded-2xl bg-white/70 p-4 text-xs leading-6 text-[var(--midnight-plum)]/65">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--rosewood)]" />
          This library is for general education and does not replace individualized medical advice.
        </p>
      </div>
    </main>
  );
}
