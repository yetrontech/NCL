import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";
import { clientIpFromHeaders, rateLimit } from "@/lib/rate-limit";
import { isSameSiteRequest } from "@/lib/request-guards";

const KEYS = new Set(["calculate_offer", "offer_fit"]);

export async function POST(request: Request) {
  if (!isSameSiteRequest(request.headers)) {
    return NextResponse.json({ ok: false }, { status: 403 });
  }

  const ip = clientIpFromHeaders(request.headers);
  const limited = rateLimit(`clicks:ip:${ip}`, { limit: 30, windowMs: 60_000 });
  if (!limited.ok) {
    return NextResponse.json(
      { ok: false },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSec) } }
    );
  }

  let key = "";
  try {
    const body = (await request.json()) as { key?: unknown };
    key = typeof body.key === "string" ? body.key : "";
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  if (!KEYS.has(key)) return NextResponse.json({ ok: false }, { status: 400 });

  try {
    const { error } = await getSupabase().from("site_clicks").insert({ click_key: key });
    if (error) {
      console.error("site_clicks insert failed:", error.message);
      return NextResponse.json({ ok: false }, { status: 500 });
    }
  } catch (err) {
    console.error("site_clicks insert failed:", err);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
