/* task-22 / seo.md §3.2 — offene Crawling-Richtlinie, Sitemap absolut
   aus SITE_BASE abgeleitet (seo.md §3.2, lead-Domain-Freigabe). */
import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: siteUrl("sitemap.xml"),
  };
}
