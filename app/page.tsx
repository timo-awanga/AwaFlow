"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  BrainCircuit,
  CalendarHeart,
  ChevronRight,
  HeartPulse,
  MoonStar,
  ShieldCheck,
  Sparkles,
  Star,
  Venus,
} from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const metricData = [
  { name: "Jan", value: 42 },
  { name: "Feb", value: 38 },
  { name: "Mar", value: 52 },
  { name: "Apr", value: 62 },
  { name: "May", value: 58 },
  { name: "Jun", value: 70 },
  { name: "Jul", value: 66 },
];

const featureCards = [
  {
    icon: CalendarHeart,
    title: "Cycle intelligence",
    text: "Track your rhythm with precise cycle insights, symptom awareness, and proactive recommendations.",
  },
  {
    icon: BrainCircuit,
    title: "Awanga AI companion",
    text: "Get personalized guidance shaped around your patterns, energy, and wellness goals.",
  },
  {
    icon: HeartPulse,
    title: "Lifestyle support",
    text: "Monitor sleep, stress, movement, and emotional wellbeing in one calming dashboard.",
  },
];

const plans = [
  {
    name: "Essential",
    price: "$14",
    label: "/ month",
    features: ["Cycle tracking", "Basic insights", "Private journal"],
    highlighted: false,
  },
  {
    name: "AwaFlow Plus",
    price: "$29",
    label: "/ month",
    features: ["AI coaching", "Personalized reports", "Advanced wellness trends"],
    highlighted: true,
  },
  {
    name: "AwaConnect",
    price: "$49",
    label: "/ month",
    features: ["Premium community", "Couples wellness tools", "Priority support"],
    highlighted: false,
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[var(--ivory)] text-[var(--midnight-plum)]">
      <header className="section-shell pt-6 pb-4">
        <nav className="glass-panel flex items-center justify-between rounded-full px-5 py-3 md:px-7">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--midnight-plum)] text-sm font-bold text-[var(--ivory)]">
              AW
            </div>
            <div>
              <div className="text-xl tracking-[0.18em] text-[var(--midnight-plum)]">AwaFlow</div>
            </div>
          </div>

          <div className="hidden items-center gap-8 text-sm font-medium text-[var(--midnight-plum)]/80 md:flex">
            <a href="#features">Features</a>
            <a href="#awanga-ai">Awanga AI</a>
            <a href="#wellness">Wellness</a>
            <a href="#pricing">Pricing</a>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="hidden rounded-full border border-[var(--rosewood)]/20 bg-white/50 px-4 py-2 text-sm font-medium text-[var(--midnight-plum)] md:inline-flex"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-full bg-[var(--rosewood)] px-4 py-2 text-sm font-medium text-white shadow-[0_18px_30px_rgba(134,86,108,0.32)] transition hover:-translate-y-0.5"
            >
              Get started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </nav>
      </header>

      <section className="section-shell pt-8 pb-12 md:pt-12 lg:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="max-w-xl"
          >
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[var(--rosewood)]/20 bg-[var(--blush)]/60 px-3 py-1.5 text-sm font-medium text-[var(--rosewood)]">
              <Sparkles className="h-4 w-4" />
              Designed for your rhythm
            </div>

            <h1 className="font-display text-5xl leading-[0.9] tracking-[-0.04em] text-[var(--midnight-plum)] md:text-6xl xl:text-7xl">
              Understand your rhythm.
            </h1>

            <p className="mt-6 max-w-lg text-lg leading-8 text-[var(--midnight-plum)]/75">
              AwaFlow blends cycle intelligence, AI-guided wellness support, and compassionate insight into one elegant space built around your personal health journey.
            </p>

            <div className="mt-8 flex flex-col gap-4 sm:flex-row">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[var(--midnight-plum)] px-6 py-3.5 text-base font-medium text-white shadow-[0_20px_35px_rgba(56,42,54,0.2)] transition hover:-translate-y-0.5"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#features"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-[var(--rosewood)]/15 bg-white/60 px-6 py-3.5 text-base font-medium text-[var(--midnight-plum)] transition hover:bg-white"
              >
                Explore AwaFlow
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-6 text-sm text-[var(--midnight-plum)]/70">
              <div className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-[var(--rosewood)]" /> Private by design</div>
              <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[var(--rosewood)]" /> Secure data controls</div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="relative"
          >
            <div className="glass-panel soft-ring relative overflow-hidden rounded-[32px] p-4 md:p-6">
              <div className="absolute inset-x-10 top-0 h-40 rounded-full bg-[radial-gradient(circle,_rgba(235,203,213,0.9),_rgba(235,203,213,0.12)_30%,_transparent_70%)] blur-3xl" />
              <div className="relative rounded-[26px] bg-[linear-gradient(135deg,#fffaf8,#f9e9ee)] p-5 shadow-[0_25px_60px_rgba(134,86,108,0.12)]">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-[0.22em] text-[var(--rosewood)]/80">Illustrative product preview</p>
                    <h3 className="mt-2 text-3xl font-semibold">Cycle balance</h3>
                  </div>
                  <div className="rounded-full bg-[var(--midnight-plum)] px-2.5 py-1 text-xs font-medium text-white">Example data</div>
                </div>

                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={metricData}>
                      <defs>
                        <linearGradient id="syncFill" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="5%" stopColor="#86566C" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#86566C" stopOpacity={0.05} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="#d9c7cf" strokeDasharray="4 4" vertical={false} />
                      <XAxis dataKey="name" tickLine={false} axisLine={false} stroke="#6a4d5d" />
                      <YAxis tickLine={false} axisLine={false} stroke="#6a4d5d" />
                      <Tooltip />
                      <Area type="monotone" dataKey="value" stroke="#86566C" strokeWidth={3} fill="url(#syncFill)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-6 grid grid-cols-3 gap-3">
                  {[
                    { label: "Energy", value: "—" },
                    { label: "Sleep", value: "—" },
                    { label: "Mood", value: "—" },
                  ].map((stat) => (
                    <div key={stat.label} className="rounded-2xl bg-white/80 p-3 text-center">
                      <div className="font-metric text-xl font-semibold text-[var(--midnight-plum)]">{stat.value}</div>
                      <div className="mt-1 text-xs text-[var(--midnight-plum)]/65">{stat.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section id="features" className="section-shell py-16 md:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm uppercase tracking-[0.25em] text-[var(--rosewood)]">Key features</p>
          <h2 className="mt-4 text-4xl md:text-5xl text-[var(--midnight-plum)]">Everything your wellness journey needs.</h2>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {featureCards.map(({ icon: Icon, title, text }) => (
            <motion.article
              key={title}
              whileHover={{ y: -6 }}
              className="glass-panel rounded-[28px] p-6 text-left"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--blush)] text-[var(--rosewood)]">
                <Icon className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-2xl">{title}</h3>
              <p className="mt-3 text-base leading-7 text-[var(--midnight-plum)]/70">{text}</p>
            </motion.article>
          ))}
        </div>
      </section>

      <section id="awanga-ai" className="bg-[linear-gradient(180deg,#fffaf8,#f5eef2)] py-16 md:py-24">
        <div className="section-shell grid items-center gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-[30px] bg-[var(--midnight-plum)] p-6 text-white shadow-[0_32px_70px_rgba(56,42,54,0.22)] md:p-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--blush)] text-[var(--midnight-plum)]">
                  <BrainCircuit className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-[0.25em] text-[var(--blush)]">Awanga AI</p>
                  <p className="text-lg font-medium">Your wellness guide</p>
                </div>
              </div>
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs uppercase tracking-[0.18em]">active</span>
            </div>

            <div className="mt-8 space-y-4">
              {[
                "Mood and energy patterns have improved over the last three cycles.",
                "Your strongest recovery window is mid-week; consider rest-focused routines.",
                "A gentle movement plan may support your steady energy rhythm."
              ].map((line) => (
                <div key={line} className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm leading-6 text-white/80">
                  {line}
                </div>
              ))}
            </div>
          </div>

          <div className="max-w-xl">
            <p className="text-sm uppercase tracking-[0.25em] text-[var(--rosewood)]">Awanga AI</p>
            <h2 className="mt-4 text-4xl md:text-5xl text-[var(--midnight-plum)]">Personalized guidance, softly delivered.</h2>
            <p className="mt-5 text-lg leading-8 text-[var(--midnight-plum)]/70">
              Awanga AI brings context-aware insight to your wellbeing journey, helping you understand what is changing, why it matters, and what gentle next steps support your rhythm.
            </p>
            <div className="mt-8 space-y-4">
              {[
                { label: "AI symptom interpretation", detail: "Context-aware and privacy-first" },
                { label: "Adaptive habit suggestions", detail: "Tailored to your cycle patterns" },
                { label: "Calm, supportive summaries", detail: "Clear language that feels human" },
              ].map((item) => (
                <div key={item.label} className="flex items-start justify-between gap-4 rounded-2xl border border-[var(--rosewood)]/10 bg-white/70 p-4">
                  <div>
                    <div className="font-medium text-[var(--midnight-plum)]">{item.label}</div>
                    <div className="mt-1 text-sm text-[var(--midnight-plum)]/65">{item.detail}</div>
                  </div>
                  <ChevronRight className="mt-1 h-4 w-4 text-[var(--rosewood)]" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="wellness" className="section-shell py-16 md:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm uppercase tracking-[0.25em] text-[var(--rosewood)]">Wellness</p>
          <h2 className="mt-4 text-4xl md:text-5xl text-[var(--midnight-plum)]">A complete picture of your body, mind, and rhythm.</h2>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="glass-panel rounded-[30px] p-6 md:p-8">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.25em] text-[var(--rosewood)]">Insights overview</p>
                <h3 className="mt-2 text-3xl">Wellness flow</h3>
              </div>
              <div className="flex items-center gap-2 rounded-full border border-[var(--rosewood)]/15 bg-[var(--blush)]/50 px-3 py-1.5 text-sm text-[var(--rosewood)]">
                <MoonStar className="h-4 w-4" />
                12-day pattern
              </div>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {[
                { label: "Recovery score", value: "87" },
                { label: "Stress index", value: "34" },
                { label: "Journal mood", value: "Positive" },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl bg-[var(--soft-rose)] p-4">
                  <div className="font-metric text-2xl font-semibold text-[var(--midnight-plum)]">{item.value}</div>
                  <div className="mt-1 text-sm text-[var(--midnight-plum)]/65">{item.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-5">
            {[
              {
                icon: CalendarHeart,
                title: "Cycle calendar",
                description: "Track days, symptoms, and phase transitions with clarity.",
              },
              {
                icon: Venus,
                title: "Daily journaling",
                description: "Reflect with gentle prompts to build body awareness over time.",
              },
              {
                icon: Star,
                title: "Personalized insights",
                description: "See meaningful trends without feeling overwhelmed by data.",
              },
            ].map(({ icon: Icon, title, description }) => (
              <div key={title} className="glass-panel rounded-[24px] p-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--blush)] text-[var(--rosewood)]">
                    <Icon className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-2xl">{title}</h3>
                    <p className="mt-1 text-sm leading-6 text-[var(--midnight-plum)]/65">{description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[var(--midnight-plum)] py-16 text-white md:py-24">
        <div className="section-shell">
          <div className="grid items-center gap-8 lg:grid-cols-[0.9fr_1.1fr]">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-[var(--blush)]">AwaConnect</p>
              <h2 className="mt-4 text-4xl md:text-5xl">A premium space for connection, care, and shared rhythm.</h2>
            </div>
            <p className="text-lg leading-8 text-white/75">
              Thoughtfully designed for deeper connection, AwaConnect creates a premium, consent-driven wellness experience for those seeking community and meaningful support in their personal journey.
            </p>
          </div>
        </div>
      </section>

      <section id="pricing" className="section-shell py-16 md:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm uppercase tracking-[0.25em] text-[var(--rosewood)]">Membership</p>
          <h2 className="mt-4 text-4xl md:text-5xl text-[var(--midnight-plum)]">Choose a plan that supports your next chapter.</h2>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`${plan.highlighted ? "bg-[var(--midnight-plum)] text-white shadow-[0_26px_60px_rgba(56,42,54,0.2)]" : "glass-panel text-[var(--midnight-plum)]"} rounded-[28px] p-6`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-2xl">{plan.name}</h3>
                {plan.highlighted && <span className="rounded-full bg-[var(--blush)] px-2.5 py-1 text-xs font-medium text-[var(--midnight-plum)]">Most loved</span>}
              </div>

              <div className="mt-6 flex items-end gap-2">
                <span className="font-metric text-4xl font-semibold">{plan.price}</span>
                <span className={`${plan.highlighted ? "text-white/70" : "text-[var(--midnight-plum)]/60"}`}>{plan.label}</span>
              </div>

              <ul className="mt-6 space-y-3">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-3">
                    <span className={`flex h-5 w-5 items-center justify-center rounded-full ${plan.highlighted ? "bg-[var(--blush)] text-[var(--midnight-plum)]" : "bg-[var(--rosewood)]/10 text-[var(--rosewood)]"}`}>
                      <BadgeCheck className="h-3.5 w-3.5" />
                    </span>
                    <span className={plan.highlighted ? "text-white/80" : "text-[var(--midnight-plum)]/75"}>{feature}</span>
                  </li>
                ))}
              </ul>

              <Link href="/signup" className={`mt-8 inline-flex w-full items-center justify-center rounded-full px-4 py-3 font-medium ${plan.highlighted ? "bg-[var(--blush)] text-[var(--midnight-plum)]" : "bg-[var(--midnight-plum)] text-white"}`}>
                Start free
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[linear-gradient(180deg,#fffaf8,#f8f1f4)] py-16 md:py-24">
        <div className="section-shell">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm uppercase tracking-[0.25em] text-[var(--rosewood)]">Privacy</p>
            <h2 className="mt-4 text-4xl md:text-5xl text-[var(--midnight-plum)]">Your data stays yours.</h2>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: ShieldCheck,
                title: "Private by design",
                text: "Sensitive information is protected with clear consent controls and thoughtful data access boundaries.",
              },
              {
                icon: MoonStar,
                title: "Personal control",
                text: "Users decide how much to share and maintain greater visibility into their personal wellness data.",
              },
              {
                icon: HeartPulse,
                title: "Trustworthy care",
                text: "Insightful support is grounded in consent, transparency, and evidence-based wellness guidance.",
              },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="glass-panel rounded-[28px] p-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--blush)] text-[var(--rosewood)]">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 text-2xl">{title}</h3>
                <p className="mt-3 text-base leading-7 text-[var(--midnight-plum)]/70">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section-shell py-16 md:py-24">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm uppercase tracking-[0.25em] text-[var(--rosewood)]">Testimonials</p>
          <h2 className="mt-4 text-4xl md:text-5xl text-[var(--midnight-plum)]">Member stories, shared with care.</h2>
        </div>

        <div className="glass-panel mx-auto mt-10 max-w-3xl rounded-[28px] p-8 text-center">
          <p className="text-lg leading-8 text-[var(--midnight-plum)]/75">
            We&apos;re collecting feedback from AwaFlow members and will share stories here only with their permission.
          </p>
        </div>
      </section>

      <footer className="bg-[var(--midnight-plum)] py-12 text-white">
        <div className="section-shell flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--blush)] text-sm font-bold text-[var(--midnight-plum)]">AW</div>
              <div className="text-xl tracking-[0.18em]">AwaFlow</div>
            </div>
            <p className="mt-4 max-w-md text-white/70">Understand your rhythm with an intelligent, supportive wellness platform shaped around real life.</p>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-sm text-white/70">
            <a href="#features">Features</a>
            <a href="#awanga-ai">Awanga AI</a>
            <a href="#wellness">Wellness</a>
            <a href="#pricing">Pricing</a>
          </div>
        </div>
      </footer>
    </main>
  );
}
