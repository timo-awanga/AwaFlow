import { NextResponse } from "next/server";
import { createAuthenticatedClient } from "@/lib/supabase/server";

type PeriodInput = {
  startDate?: unknown;
  endDate?: unknown;
};

function isValidDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function getUser(request: Request) {
  const accessToken = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) return null;
  return { accessToken, supabase: createAuthenticatedClient(accessToken) };
}

export async function GET(request: Request) {
  try {
    const authenticated = getUser(request);
    if (!authenticated) {
      return NextResponse.json({ error: "Sign in to view your cycle history." }, { status: 401 });
    }

    const { data: userData, error: userError } = await authenticated.supabase.auth.getUser(
      authenticated.accessToken,
    );
    if (userError || !userData.user) {
      return NextResponse.json({ error: "Your session is invalid. Please sign in again." }, { status: 401 });
    }

    const { data, error } = await authenticated.supabase
      .from("cycle_periods")
      .select("id, start_date, end_date")
      .eq("user_id", userData.user.id)
      .order("start_date", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ periods: data ?? [] });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const authenticated = getUser(request);
    if (!authenticated) {
      return NextResponse.json({ error: "Sign in to save cycle history." }, { status: 401 });
    }

    const { data: userData, error: userError } = await authenticated.supabase.auth.getUser(
      authenticated.accessToken,
    );
    if (userError || !userData.user) {
      return NextResponse.json({ error: "Your session is invalid. Please sign in again." }, { status: 401 });
    }

    const body: { periods?: unknown } = await request.json();
    if (!Array.isArray(body.periods) || body.periods.length > 24) {
      return NextResponse.json(
        { error: "Provide up to 24 period records." },
        { status: 400 },
      );
    }

    const today = new Date().toISOString().slice(0, 10);
    const rows: { user_id: string; start_date: string; end_date: string | null }[] = [];

    for (const item of body.periods as PeriodInput[]) {
      if (!isValidDate(item.startDate) || item.startDate > today) {
        return NextResponse.json(
          { error: "Each period needs a valid start date that is not in the future." },
          { status: 400 },
        );
      }

      if (item.endDate !== null && item.endDate !== undefined && item.endDate !== "") {
        if (!isValidDate(item.endDate) || item.endDate < item.startDate || item.endDate > today) {
          return NextResponse.json(
            { error: "Period end dates must be valid and on or after their start date." },
            { status: 400 },
          );
        }
      }

      rows.push({
        user_id: userData.user.id,
        start_date: item.startDate,
        end_date: item.endDate ? String(item.endDate) : null,
      });
    }

    if (rows.length === 0) {
      return NextResponse.json({ periods: [] });
    }

    const { data, error } = await authenticated.supabase
      .from("cycle_periods")
      .upsert(rows, { onConflict: "user_id,start_date" })
      .select("id, start_date, end_date")
      .order("start_date", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ periods: data ?? [] });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
