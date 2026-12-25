/** Canonical production origin (www). Apex redirects here. */
export const SITE_ORIGIN = "https://www.newcreationliving.org";

export function getSiteOrigin(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || SITE_ORIGIN).replace(/\/$/, "");
}

export function allowedSiteOrigins(): string[] {
  const primary = getSiteOrigin();
  const hosts = new Set<string>([primary, SITE_ORIGIN, "https://newcreationliving.org"]);
  if (process.env.NODE_ENV !== "production") {
    hosts.add("http://localhost:3000");
    hosts.add("http://127.0.0.1:3000");
  }
  return [...hosts];
}
