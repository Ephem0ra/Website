import type { Metadata } from "next";
import { Archivo, Inter, Inter_Tight, IBM_Plex_Mono, Fraunces, Newsreader, Caveat } from "next/font/google";
import "./globals.css";
import { SITE_BASE, siteUrl } from "@/lib/site";
import { organizationJsonLd, serializeJsonLd } from "@/lib/jsonld";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"], display: "swap" });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const interTight = Inter_Tight({ variable: "--font-inter-tight", subsets: ["latin"], display: "swap" });
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", weight: ["400", "500"], subsets: ["latin"], display: "swap" });
const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"], axes: ["opsz"], display: "swap" });
/* Home ("Trust Begins at Execution") editorial faces: Newsreader for display
   serif, Caveat for the handwritten figure annotations. */
const newsreader = Newsreader({ variable: "--font-newsreader", subsets: ["latin"], style: ["normal", "italic"], display: "swap" });
const caveat = Caveat({ variable: "--font-caveat", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "EPHEMØRA · Trust infrastructure for software that acts",
  description:
    "EPHEMØRA is a company in formation building trust infrastructure for software that acts: defined boundaries around how software runs and checkable records for what it does.",
  metadataBase: new URL(SITE_BASE), // GitHub Pages project site — sole source: src/lib/site.ts
  alternates: {
    canonical: siteUrl(),
  },
  openGraph: {
    title: "EPHEMØRA · Trust infrastructure for software that acts",
    description: "EPHEMØRA builds infrastructure for trusted software execution, with defined boundaries for every run and checkable records for every outcome.",
    siteName: "EPHEMØRA",
    type: "website",
    locale: "en_US",
    url: siteUrl(),
    // Central OG images use absolute canonical URLs. Product routes define
    // their own Open Graph objects, including colocated build-time images.
    images: [{ url: siteUrl("og/opengraph-image"), width: 1200, height: 630, alt: "EPHEMØRA · Software that knows when to leave." }],
  },
  twitter: {
    card: "summary_large_image",
    title: "EPHEMØRA · Trust infrastructure for software that acts",
    description: "EPHEMØRA builds infrastructure for trusted software execution, with defined boundaries for every run and checkable records for every outcome.",
    images: [{ url: siteUrl("og/opengraph-image"), width: 1200, height: 630, alt: "EPHEMØRA · Software that knows when to leave." }],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    /* suppressHydrationWarning: the bootstrap script below sets a `js` class
       on <html> before hydration to gate scroll-reveal styles behind JS
       availability. */
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth" className={`${archivo.variable} ${inter.variable} ${interTight.variable} ${plexMono.variable} ${fraunces.variable} ${newsreader.variable} ${caveat.variable} h-full antialiased`}>
      <body className="min-h-full">
        {/* Pre-paint bootstrap, in the document shell on purpose: layouts do
            not re-render on navigation (Next.js App Router), so these run once
            per full page load and never enter the client render tree — a bare
            <script> rendered client-side would log React's "script tag while
            rendering" error on every client navigation into the home page.
            The html.js gate: reveal styles only apply once JS is present. */}
        <script dangerouslySetInnerHTML={{ __html: 'document.documentElement.classList.add("js")' }} />
        {/* Intro gate, pre-paint: the overlay only plays for a first session
            visit that has JS, full motion and no ?intro=0 bypass (QA). The
            pathname guard keeps the gate home-only, matching its previous
            placement inside the home page tree. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{if(location.pathname==="/"&&location.search.indexOf("intro=0")===-1&&!sessionStorage.getItem("ephemora-intro-seen")&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&localStorage.getItem("ephemora-motion")!=="reduce")document.documentElement.classList.add("intro-live")}catch(e){}',
          }}
        />
        {children}
        {/* Product JSON-LD is emitted only by its own /world/[id] route. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(organizationJsonLd()) }}
        />
      </body>
    </html>
  );
}
