import type { Metadata } from "next";
import TourGift from "@/components/TourGift";
import { loadSiteContent } from "@/lib/site-content-server";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const content = await loadSiteContent();
  return {
    title: content["tourgift.seo_title"] || "Free tour gift — New Creation Living",
    description:
      content["tourgift.seo_description"] ||
      "Tour New Creation Living and leave with a $20 MARTA card, a $20 Gift Card for Gas, or a package kit with a tire inflator, car charger, and phone mount.",
    alternates: { canonical: "/tourgift" },
  };
}

export default async function TourGiftPage() {
  const content = await loadSiteContent();
  return <TourGift content={content} />;
}
