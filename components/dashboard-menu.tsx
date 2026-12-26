"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Activity,
  BookOpenText,
  CalendarDays,
  ChevronRight,
  CircleHelp,
  LayoutDashboard,
  Menu,
  Settings2,
  Shield,
  Sparkles,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const links = [
  { href: "/dashboard#overview", label: "Overview", icon: LayoutDashboard },
  { href: "/calendar", label: "Cycle calendar", icon: CalendarDays },
  { href: "/dashboard#cycle-history", label: "Cycle history", icon: Activity },
  { href: "/dashboard#cycle-insights", label: "Insights", icon: Activity },
  { href: "/awanga-ai", label: "Awanga AI", icon: Sparkles },
  { href: "/learn", label: "Wellness library", icon: BookOpenText },
  { href: "/settings", label: "Settings", icon: Settings2 },
  { href: "/settings#privacy", label: "Privacy & data", icon: Shield },
  { href: "mailto:awaflow.help@gmail.com", label: "Help & support", icon: CircleHelp },
];

export function DashboardMenu({ isAdmin }: { isAdmin?: boolean }) {
  const [open, setOpen] = useState(false);
  const [userIsAdmin, setUserIsAdmin] = useState(false);
  const canShowAdmin = isAdmin ?? userIsAdmin;

  const toggleMenu = () => {
    setOpen((current) => !current);
    if (isAdmin === undefined && !userIsAdmin) {
      void createClient().auth.getUser().then(({ data }) => {
        setUserIsAdmin(data.user?.app_metadata?.role === "admin");
      });
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="dashboard-navigation"
        onClick={toggleMenu}
        className="flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-[var(--rosewood)]/10 transition hover:bg-[var(--blush)]/30"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>
      {open ? (
        <>
          <button
            type="button"
            aria-label="Close navigation menu"
            className="fixed inset-0 z-30 cursor-default"
            onClick={() => setOpen(false)}
          />
          <nav
            id="dashboard-navigation"
            aria-label="Main navigation"
            className="absolute left-0 top-14 z-40 w-72 overflow-hidden rounded-[24px] border border-[var(--rosewood)]/10 bg-[var(--ivory)] p-3 shadow-[0_24px_70px_rgba(56,42,54,0.2)]"
          >
            <p className="px-3 pb-2 pt-1 text-xs uppercase tracking-[0.2em] text-[var(--rosewood)]">
              AwaFlow menu
            </p>
            {links.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-2xl px-3 py-3 text-sm text-[var(--midnight-plum)] transition hover:bg-[var(--blush)]/35"
              >
                <Icon className="h-4 w-4 text-[var(--rosewood)]" />
                <span className="flex-1">{label}</span>
                <ChevronRight className="h-4 w-4 text-[var(--rosewood)]/55" />
              </Link>
            ))}
            {canShowAdmin ? (
              <Link
                href="/admin"
                onClick={() => setOpen(false)}
                className="mt-2 flex items-center gap-3 rounded-2xl border-t border-[var(--rosewood)]/10 px-3 py-3 text-sm text-[var(--midnight-plum)] transition hover:bg-[var(--blush)]/35"
              >
                <Shield className="h-4 w-4 text-[var(--rosewood)]" />
                <span className="flex-1">Admin dashboard</span>
                <ChevronRight className="h-4 w-4 text-[var(--rosewood)]/55" />
              </Link>
            ) : null}
          </nav>
        </>
      ) : null}
    </div>
  );
}
