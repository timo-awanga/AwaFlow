"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import { ArrowLeft, LoaderCircle, Send, Sparkles } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { DashboardMenu } from "@/components/dashboard-menu";

type Message = { role: "user" | "assistant"; content: string };

export default function AwangaAiPage() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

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
        setIsAdmin(data.user.app_metadata?.role === "admin");
      } catch {
        router.replace("/login");
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [router]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = input.trim();
    if (!text || isSending) return;

    const nextMessages: Message[] = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setInput("");
    setError("");
    setIsSending(true);

    try {
      const supabase = createClient();
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const token = data.session?.access_token;
      if (!token) throw new Error("Your session expired. Please sign in again.");

      const response = await fetch("/api/awanga", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ messages: nextMessages.slice(-12) }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Awanga AI could not respond.");
      setMessages((current) => [...current, { role: "assistant", content: payload.reply }]);
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : "Awanga AI could not respond.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--matte)] px-4 py-6 text-[var(--midnight-plum)] md:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="glass-panel flex items-center justify-between rounded-[28px] px-4 py-3 md:px-6">
          <div className="flex items-center gap-3">
            <DashboardMenu isAdmin={isAdmin} />
            <Link href="/dashboard#overview" className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--midnight-plum)] text-sm font-bold text-white">AW</Link>
            <span className="font-medium">Awanga AI</span>
          </div>
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-[var(--rosewood)]">
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </Link>
        </header>

        <section className="glass-panel mt-6 flex min-h-[72vh] flex-col overflow-hidden rounded-[30px]">
          <div className="border-b border-[var(--rosewood)]/10 bg-white/70 p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--blush)] text-[var(--rosewood)]">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-[var(--rosewood)]">Your wellness companion</p>
                <h1 className="mt-1 text-2xl">Ask Awanga</h1>
              </div>
            </div>
            <p className="mt-4 text-sm leading-6 text-[var(--midnight-plum)]/65">
              General educational support only—not a diagnosis or substitute for professional care. Don&apos;t include information you don&apos;t want processed by the configured AI provider.
            </p>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5 md:p-7" aria-live="polite">
            {messages.length === 0 ? (
              <div className="mx-auto mt-12 max-w-md text-center">
                <Sparkles className="mx-auto h-8 w-8 text-[var(--rosewood)]" />
                <h2 className="mt-4 text-3xl">How can I support you today?</h2>
                <p className="mt-2 text-sm text-[var(--midnight-plum)]/65">Try asking about cycle basics, self-care habits, or wellness topics.</p>
              </div>
            ) : messages.map((message, index) => (
              <div key={`${message.role}-${index}`} className={`max-w-[85%] whitespace-pre-wrap rounded-[22px] px-4 py-3 text-sm leading-6 ${message.role === "user" ? "ml-auto bg-[var(--midnight-plum)] text-white" : "bg-white text-[var(--midnight-plum)] shadow-sm"}`}>
                {message.content}
              </div>
            ))}
            {isSending ? (
              <div className="flex items-center gap-2 text-sm text-[var(--rosewood)]">
                <LoaderCircle className="h-4 w-4 animate-spin" /> Awanga is thinking...
              </div>
            ) : null}
            <div ref={bottomRef} />
          </div>

          <div className="border-t border-[var(--rosewood)]/10 bg-white/70 p-4 md:p-5">
            {error ? <p role="alert" className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{error}</p> : null}
            <form onSubmit={handleSubmit} className="flex items-end gap-3">
              <label className="sr-only" htmlFor="awanga-message">Your message</label>
              <textarea
                id="awanga-message"
                rows={2}
                maxLength={2000}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Write a message..."
                className="max-h-36 min-h-12 flex-1 resize-y rounded-2xl border border-[var(--rosewood)]/15 bg-[var(--ivory)] px-4 py-3 text-sm outline-none focus:border-[var(--rosewood)]"
              />
              <button type="submit" disabled={!input.trim() || isSending} aria-label="Send message" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--midnight-plum)] text-white disabled:opacity-50">
                {isSending ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
              </button>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}
