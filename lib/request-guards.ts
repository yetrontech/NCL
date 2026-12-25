import { headers } from "next/headers";
import { clientIpFromHeaders, rateLimit, type RateLimitResult } from "@/lib/rate-limit";
import { allowedSiteOrigins } from "@/lib/site-url";

function originHost(value: string | null): string | null {
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

/** True when Origin or Referer matches an allowed site origin (same-site POSTs / beacons). */
export function isSameSiteRequest(headerList: Headers): boolean {
  const fetchSite = headerList.get("sec-fetch-site");
  if (fetchSite === "same-origin" || fetchSite === "same-site") return true;

  const allowed = new Set(allowedSiteOrigins());
  const origin = originHost(headerList.get("origin"));
  if (origin && allowed.has(origin)) return true;

  const referer = originHost(headerList.get("referer"));
  if (referer && allowed.has(referer)) return true;

  return false;
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  return clientIpFromHeaders(h);
}

export async function assertSameSiteOrThrow(): Promise<void> {
  const h = await headers();
  if (!isSameSiteRequest(h)) {
    throw new Error("Request origin is not allowed.");
  }
}

export async function limitPublicAction(
  action: string,
  opts: { limit: number; windowMs: number; email?: string | null }
): Promise<RateLimitResult> {
  const ip = await clientIp();
  const byIp = rateLimit(`action:${action}:ip:${ip}`, opts);
  if (!byIp.ok) return byIp;

  const email = (opts.email || "").trim().toLowerCase();
  if (email) {
    const byEmail = rateLimit(`action:${action}:email:${email}`, {
      limit: Math.max(2, Math.floor(opts.limit / 2)),
      windowMs: opts.windowMs,
    });
    if (!byEmail.ok) return byEmail;
  }

  return { ok: true };
}

export function rateLimitMessage(retryAfterSec: number): string {
  return `Too many requests. Please wait ${retryAfterSec} second${retryAfterSec === 1 ? "" : "s"} and try again.`;
}
