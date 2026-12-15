import { NextResponse } from "next/server";

import { runHouseReminders } from "@/lib/house-reminders";
import { runMoveInReminders } from "@/lib/move-in-reminders";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ ok: false, error: "Not allowed." }, { status: 401 });
  }
  try {
    const admin = getSupabaseAdmin();
    const [house, moveIn] = await Promise.all([runHouseReminders(admin), runMoveInReminders(admin)]);
    return NextResponse.json({ ok: true, ...house, moveInEmails: moveIn.emailed });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not send reminders.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
