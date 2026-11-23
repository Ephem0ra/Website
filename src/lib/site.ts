/* Single source of truth for the canonical base URL (seo.md §1; lead-Freigabe
   2026-11-23, Kunden-Korrektur: Repo github.com/Ephem0ra/Website).
   GitHub Pages project site; bei Repo-Umbenennung HIER ändern — metadataBase,
   robots-Sitemap-Zeile, sitemap-Pfade und alle JSON-LD-url-Felder werden aus
   diesem Wert abgeleitet (keine verstreuten Hardcodings).
   Hinweis Deploy-Task: Base ggf. mit basePath/assetPrefix abgleichen. */
export const SITE_BASE = "https://ephem0ra.github.io/Website/";

/** Absolute URL against SITE_BASE; "" yields the canonical home URL. */
export function siteUrl(path = ""): string {
  const base = SITE_BASE.endsWith("/") ? SITE_BASE : `${SITE_BASE}/`;
  return new URL(path.replace(/^\/+/, ""), base).toString();
}

/** Display form of the site location, e.g. "michaels1011.github.io/ephemora-paper-world". */
export function siteDisplay(): string {
  const u = new URL(SITE_BASE);
  return (u.host + u.pathname).replace(/\/+$/, "");
}
