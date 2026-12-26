import { NextResponse } from "next/server";
import { createAdminClient, createAuthenticatedClient } from "@/lib/supabase/server";

export async function DELETE(request: Request) {
  try {
    const accessToken = request.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
    if (!accessToken) {
      return NextResponse.json({ error: "Sign in before deleting your account." }, { status: 401 });
    }

    const body = await request.json();
    if (body?.confirmation !== "DELETE") {
      return NextResponse.json({ error: "Type DELETE to confirm account deletion." }, { status: 400 });
    }

    const authenticatedClient = createAuthenticatedClient(accessToken);
    const { data, error: authError } = await authenticatedClient.auth.getUser(accessToken);
    if (authError || !data.user) {
      return NextResponse.json({ error: "Your session is invalid. Sign in again before deleting your account." }, { status: 401 });
    }

    const adminClient = createAdminClient();
    const { error: deleteError } = await adminClient.auth.admin.deleteUser(data.user.id);
    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to delete your account.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
