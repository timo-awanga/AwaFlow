import { NextResponse } from "next/server";
import { createAuthenticatedClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const authorization = request.headers.get("authorization");
    const accessToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];

    if (!accessToken) {
      return NextResponse.json({ error: "Sign in to save your profile." }, { status: 401 });
    }

    const body = await request.json();
    const { goals, supportNeeds, averageCycleLength, averagePeriodLength } = body ?? {};
    if (
      (averageCycleLength !== undefined &&
        (!Number.isInteger(averageCycleLength) || averageCycleLength < 15 || averageCycleLength > 60)) ||
      (averagePeriodLength !== undefined &&
        (!Number.isInteger(averagePeriodLength) || averagePeriodLength < 1 || averagePeriodLength > 14))
    ) {
      return NextResponse.json({ error: "Cycle length values are outside the allowed range." }, { status: 400 });
    }
    const supabase = createAuthenticatedClient(accessToken);
    const { data: userData, error: userError } = await supabase.auth.getUser(accessToken);

    if (userError || !userData.user) {
      return NextResponse.json({ error: "Your session is invalid. Please sign in again." }, { status: 401 });
    }

    const user = userData.user;
    const { data, error } = await supabase
      .from("profiles")
      .upsert(
        {
          id: user.id,
          email: user.email ?? null,
          first_name: user.user_metadata?.first_name ?? null,
          last_name: user.user_metadata?.last_name ?? null,
          goals: Array.isArray(goals) ? goals : [],
          support_needs: Array.isArray(supportNeeds) ? supportNeeds : [],
          average_cycle_length: averageCycleLength ?? 28,
          average_period_length: averagePeriodLength ?? 5,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" },
      )
      .select();

    if (error) {
      return NextResponse.json(
        { error: error.message || "Unable to save the profile." },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, profile: data?.[0] ?? null });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const accessToken = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!accessToken) {
      return NextResponse.json({ error: "Sign in to update your settings." }, { status: 401 });
    }

    const body = await request.json();
    const { averageCycleLength, averagePeriodLength } = body ?? {};
    if (
      !Number.isInteger(averageCycleLength) ||
      averageCycleLength < 15 ||
      averageCycleLength > 60 ||
      !Number.isInteger(averagePeriodLength) ||
      averagePeriodLength < 1 ||
      averagePeriodLength > 14
    ) {
      return NextResponse.json({ error: "Enter a cycle length from 15 to 60 days and period length from 1 to 14 days." }, { status: 400 });
    }

    const supabase = createAuthenticatedClient(accessToken);
    const { data: userData, error: userError } = await supabase.auth.getUser(accessToken);
    if (userError || !userData.user) {
      return NextResponse.json({ error: "Your session is invalid. Please sign in again." }, { status: 401 });
    }

    const user = userData.user;
    const { data, error } = await supabase
      .from("profiles")
      .upsert(
        {
          id: user.id,
          email: user.email ?? null,
          first_name: user.user_metadata?.first_name ?? null,
          last_name: user.user_metadata?.last_name ?? null,
          average_cycle_length: averageCycleLength,
          average_period_length: averagePeriodLength,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" },
      )
      .select("average_cycle_length, average_period_length")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, settings: data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update settings.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
