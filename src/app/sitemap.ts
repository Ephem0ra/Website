/* task-22 / seo.md §3.1 — alle 7 öffentlichen Routen, abgeleitet aus
   products.ts; kein lastModified (erfundene Daten verboten, research.md). */
import type { MetadataRoute } from "next";
import { products } from "@/lib/products";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: siteUrl(), changeFrequency: "monthly", priority: 1 },
    ...products.map((p) => ({
      url: siteUrl(`world/${p.id}`),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
  ];
}
