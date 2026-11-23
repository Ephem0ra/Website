/* JSON-LD builders — task-22, seo.md §5 (lead-abgenommen 2026-11-23).
   Daten ausschließlich aus src/lib/products.ts (Felder kopiert, nicht
   umformuliert) + src/lib/site.ts. research.md-Verdicts BINDEND:
   - Token "DSSE" in keiner SEO-Ausgabe (Claim #2) → Guard unten.
   - ephe: keine GitHub-/Installer-Felder (Claim #4) → ergibt sich daraus,
     dass ephe/enterprise nur mailto-hrefs tragen (seo.md §5.2).
   - Enterprise: reiner Teaser über p.plain.
   - Keine offers/Preise: Währung wäre erfunden (lead-OK §8.3). */
import { products, coverCopy, type Product } from "@/lib/products";
import { siteUrl } from "@/lib/site";

function spdxUrl(license: string): string | undefined {
  if (license.includes("BUSL-1.1")) return "https://spdx.org/licenses/BUSL-1.1.html";
  if (license.includes("Apache-2.0")) return "https://spdx.org/licenses/Apache-2.0.html";
  return undefined; // proprietär / not released — kein Lizenz-Claim
}

/** Contact email, belegt über die mailto-hrefs in products.ts. */
function contactEmail(): string | undefined {
  for (const p of products) {
    for (const h of [p.href, p.cta.href]) {
      if (h.startsWith("mailto:")) return new URL(h).pathname;
    }
  }
  return undefined;
}

export function organizationJsonLd() {
  const email = contactEmail();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "EPHEMØRA",
    url: siteUrl(),
    description: coverCopy.value,
    ...(email ? { email } : {}),
  };
}

export function softwareApplicationJsonLd(p: Product) {
  const license = spdxUrl(p.license);
  const github = p.href.startsWith("https://github.com");
  const pypi = p.href.startsWith("https://pypi.org");
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: p.name,
    applicationCategory: "DeveloperApplication", // Schema.org-Klassifikation, kein Produkt-Claim
    description: p.plain,
    url: siteUrl(`world/${p.id}`),
    provider: { "@context": "https://schema.org", "@type": "Organization", name: "EPHEMØRA" },
    ...(license ? { license } : {}),
    ...(pypi ? { downloadUrl: p.href } : {}),
    ...(github ? { codeRepository: p.href, sameAs: [p.href] } : {}),
    // mailto-only Produkte (ephe, enterprise): bewusst keine Repo-/Download-Felder.
  };
}

/** All ld+json blocks: 1× Organization + 6× SoftwareApplication (seo.md §5). */
export function jsonLdBlocks(): unknown[] {
  const blocks = [organizationJsonLd(), ...products.map(softwareApplicationJsonLd)];
  // seo.md §5.3(1): das Token "DSSE" darf in keiner SEO-Ausgabe erscheinen
  // (research.md Claim #2 — kein standard-verifiable DSSE).
  if (JSON.stringify(blocks).includes("DSSE")) {
    throw new Error("seo.md §5.3: forbidden token 'DSSE' found in JSON-LD source data");
  }
  return blocks;
}
