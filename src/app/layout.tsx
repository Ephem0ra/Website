import type { Metadata } from "next";
import { Inter, Inter_Tight, IBM_Plex_Mono, Fraunces } from "next/font/google";
import "./globals.css";
import { SITE_BASE, siteUrl } from "@/lib/site";
import { jsonLdBlocks } from "@/lib/jsonld";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const interTight = Inter_Tight({ variable: "--font-inter-tight", subsets: ["latin"], display: "swap" });
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", weight: ["400", "500"], subsets: ["latin"], display: "swap" });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["opsz"], display: "swap" });

export const metadata: Metadata = {
  title: "EPHEMØRA — Bounded Execution & Signed Evidence for AI-Generated Code",
  description:
    "Ephemora runs AI-generated code and untrusted agents in sealed, single-use sandboxes. Bounded execution, verified outcomes, signed evidence. Deterministic enforcement for the autonomous software era.",
  metadataBase: new URL(SITE_BASE), // GitHub Pages project site — sole source: src/lib/site.ts
  alternates: {
    canonical: siteUrl(), // absolute; root-Route-og:url/canonical (task-22 lead-Forderung)
  },
  openGraph: {
    title: "EPHEMØRA — Software that knows when to leave.",
    description: "The paper world — ephemeral trusted execution.",
    siteName: "EPHEMØRA",
    type: "website",
    locale: "en_US",
    url: siteUrl(),
    // Zentrale OG-Bilder (task-22, lead-Vorgabe): URL absolut aus siteUrl(),
    // damit nie Request-Origin (localhost) im head landet. Die Datei-
    // Konvention liegt bewusst NICHT auf der Root-Route (M1: sie hätte als
    // Route-Handler Request-Origin statt metadataBase genutzt), sondern im
    // /og-Segment -> Route /og/opengraph-image. Hinweis: Segmente mit
    // eigenem openGraph-Objekt ersetzen laut mergeMetadata() das ganze
    // Objekt inkl. images (world/[id]/page.tsx, tabu) — dort greift dieses
    // Feld nicht; siehe Report an lead.
    images: [{ url: siteUrl("og/opengraph-image"), width: 1200, height: 630, alt: "EPHEMØRA — Software that knows when to leave." }],
  },
  twitter: {
    card: "summary_large_image",
    title: "EPHEMØRA — Software that knows when to leave.",
    description: "The paper world — ephemeral trusted execution.",
    images: [{ url: siteUrl("og/opengraph-image"), width: 1200, height: 630, alt: "EPHEMØRA — Software that knows when to leave." }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${interTight.variable} ${plexMono.variable} ${fraunces.variable} h-full antialiased`}>
      <body className="min-h-full">
        {children}
        {/* task-22 / seo.md §5: 1× Organization + 6× SoftwareApplication,
            Daten ausschließlich products.ts/site.ts (seo-exec). */}
        {jsonLdBlocks().map((block, i) => (
          <script
            key={i}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(block) }}
          />
        ))}
      </body>
    </html>
  );
}