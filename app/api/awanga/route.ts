import { NextResponse } from "next/server";
import { createAuthenticatedClient } from "@/lib/supabase/server";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export async function POST(request: Request) {
  try {
    const accessToken = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!accessToken) {
      return NextResponse.json({ error: "Sign in to use Awanga AI." }, { status: 401 });
    }

    const supabase = createAuthenticatedClient(accessToken);
    const { data, error: authError } = await supabase.auth.getUser(accessToken);
    if (authError || !data.user) {
      return NextResponse.json({ error: "Your session is invalid. Please sign in again." }, { status: 401 });
    }

    const apiKey = process.env.AWANGA_AI_API_KEY;
    const baseUrl = process.env.AWANGA_AI_BASE_URL;
    const model = process.env.AWANGA_AI_MODEL;
    if (!apiKey || !baseUrl || !model) {
      return NextResponse.json(
        { error: "Awanga AI is not configured yet. Add AWANGA_AI_BASE_URL, AWANGA_AI_API_KEY, and AWANGA_AI_MODEL to the server environment." },
        { status: 503 },
      );
    }

    const body: { messages?: unknown } = await request.json();
    if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > 12) {
      return NextResponse.json({ error: "Send between 1 and 12 recent messages." }, { status: 400 });
    }

    const messages: ChatMessage[] = [];
    for (const item of body.messages) {
      if (
        !item ||
        typeof item !== "object" ||
        !("role" in item) ||
        !("content" in item) ||
        !["user", "assistant"].includes(String(item.role)) ||
        typeof item.content !== "string" ||
        item.content.trim().length === 0 ||
        item.content.length > 2000
      ) {
        return NextResponse.json({ error: "Each chat message must have a role and text under 2,000 characters." }, { status: 400 });
      }
      messages.push({ role: item.role as ChatMessage["role"], content: item.content.trim() });
    }

    if (messages[messages.length - 1]?.role !== "user") {
      return NextResponse.json({ error: "The latest message must be from you." }, { status: 400 });
    }

    const endpoint = `${baseUrl.replace(/\/+$/, "")}/chat/completions`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content:
              "You are Awanga, a kind, non-judgmental women's wellness companion. Give general educational wellness information, not diagnosis, treatment, fertility guarantees, or contraception advice. Encourage a qualified clinician for concerning symptoms and emergency services for emergencies. Be transparent about uncertainty. Do not claim to be a doctor.",
          },
          ...messages,
        ],
        temperature: 0.5,
      }),
      signal: AbortSignal.timeout(30_000),
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `Awanga AI provider returned an error (${response.status}). Please try again later.` },
        { status: 502 },
      );
    }

    const result: unknown = await response.json();
    if (
      !result ||
      typeof result !== "object" ||
      !("choices" in result) ||
      !Array.isArray(result.choices) ||
      !result.choices[0] ||
      typeof result.choices[0] !== "object" ||
      !("message" in result.choices[0]) ||
      typeof result.choices[0].message !== "object" ||
      !result.choices[0].message ||
      !("content" in result.choices[0].message) ||
      typeof result.choices[0].message.content !== "string"
    ) {
      return NextResponse.json({ error: "Awanga AI returned an unexpected response." }, { status: 502 });
    }

    return NextResponse.json({ reply: result.choices[0].message.content });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") {
      return NextResponse.json({ error: "Awanga AI took too long to respond. Please try again." }, { status: 504 });
    }
    const message = error instanceof Error ? error.message : "Unable to contact Awanga AI.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
