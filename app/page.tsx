import type { Metadata } from "next";
import SiteApp from "@/components/SiteApp";
import { loadBedsRemaining } from "@/lib/beds";
import { loadSiteContent } from "@/lib/site-content-server";
import { SITE_ORIGIN } from "@/lib/site-url";

export const revalidate = 30;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: {
    url: SITE_ORIGIN,
  },
};

export default async function Page() {
  const [content, bedsRemaining] = await Promise.all([
    loadSiteContent(),
    loadBedsRemaining(),
  ]);
  return <SiteApp content={content} bedsRemaining={bedsRemaining} />;
}
