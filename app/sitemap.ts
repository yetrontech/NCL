import type { MetadataRoute } from "next";
import { OFFERS_PAUSED } from "@/lib/offers-paused";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    {
      url: "https://www.newcreationliving.org/",
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: "https://www.newcreationliving.org/apply",
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: "https://www.newcreationliving.org/refer",
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: "https://www.newcreationliving.org/resources",
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: "https://www.newcreationliving.org/benefits",
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: "https://www.newcreationliving.org/privacy",
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: "https://www.newcreationliving.org/offer1",
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: "https://www.newcreationliving.org/tourgift",
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    ...(OFFERS_PAUSED
      ? []
      : [
          {
            url: "https://www.newcreationliving.org/offer2",
            lastModified: now,
            changeFrequency: "monthly" as const,
            priority: 0.7,
          },
        ]),
    {
      url: "https://www.newcreationliving.org/calculate",
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: "https://www.newcreationliving.org/tour-eval",
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: "https://www.newcreationliving.org/quickeval",
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: "https://www.newcreationliving.org/quickeval/check",
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
  ];
}
