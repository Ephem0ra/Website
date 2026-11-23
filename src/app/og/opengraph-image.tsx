/* task-22 / seo.md §4 — zentrales OG-Brand-Bild 1200×630 (Datei-Konvention,
   Root-Segment; alle Subpages erben). Text ausschließlich aus coverCopy
   (products.ts), keine Metriken, kein "DSSE", keine GitHub-/Install-Hinweise.
   next/og: ImageResponse (satori/resvg, Flexbox-Subset), cached by default —
   keine Request-time-APIs verwendet (Cache-Components-kompatibel). */
import { ImageResponse } from "next/og";
import { coverCopy } from "@/lib/products";
import { siteDisplay } from "@/lib/site";

export const alt = "EPHEMØRA — Software that knows when to leave.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Subline: wörtlicher Satz aus coverCopy.value — kein neuer Claim (seo.md §4).
const subline =
  coverCopy.value.split(". ").find((s) => s.startsWith("Every run")) + ".";

// Marken-Tokens aus globals.css als Literal (ImageResponse kennt kein CSS):
const PAPER = "#E9E7E2";
const CARBON = "#0A0C0F";
const INK_SOFT = "#2A2E33";
const RED_INK = "#B32F22"; // the thread · sealing wax
const EMBER = "#e8543f"; // the Ø · pull highlight
const RULE = "#5A6068";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: PAPER,
          color: CARBON,
          padding: "72px 84px 56px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 24,
            letterSpacing: "0.22em",
            color: RED_INK,
            fontWeight: 600,
          }}
        >
          {coverCopy.kicker}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div
            style={{
              display: "flex",
              fontSize: 78,
              lineHeight: 1.08,
              fontWeight: 800,
              letterSpacing: "-0.02em",
              maxWidth: 980,
            }}
          >
            {coverCopy.title}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 30,
              lineHeight: 1.4,
              color: INK_SOFT,
              maxWidth: 900,
            }}
          >
            {subline}
          </div>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: `2px solid ${RULE}`,
            paddingTop: 26,
          }}
        >
          <div style={{ display: "flex", fontSize: 34, fontWeight: 700, letterSpacing: "0.04em" }}>
            <span>EPHEM</span>
            <span style={{ color: EMBER }}>Ø</span>
            <span>RA</span>
          </div>
          <div style={{ display: "flex", fontSize: 22, letterSpacing: "0.12em", color: INK_SOFT }}>
            {siteDisplay()}
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
