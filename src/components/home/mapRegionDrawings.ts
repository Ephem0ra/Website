/* Karten-Regionen der Homepage (Schritt 4, Choreografie Abschnitt 5):
   die Figuren, die als Region-Drucke über dem Canvas liegen (SVG bleibt die
   Tinte, A2). Zwei kleine neue Zeichnungen (Kompassrose, Messreihe) in
   derselben Bleistift-Sprache wie buildProductFig; alles andere kommt aus
   den verifizierten Beständen (buildProductFig, buildCryostat).

   Beschriftung (A8): jede Region trägt genau EINE echte Aussage — für die
   Produktregionen die answer-first-Sätze aus src/lib/products.ts, für die
   beiden Diagramm-Regionen echte Kopie der Seite. Keine dekorativen Labels. */

import { arc, resetDrawingSeed, seg, steady, handwriting, type StrokeSpec } from "./cryostatDrawing";

/** Kompassrose als Diagramm (Bahn philosophy). */
export function compassRoseSpecs(): StrokeSpec[] {
  resetDrawingSeed(41);
  const s: StrokeSpec[] = [];
  const cx = 100;
  const cy = 78;
  /* Äußerer Ring + Gradnetz-Ticks. */
  s.push({ pts: steady(arc(cx, cy, 54, 54, 0, 360, 40)), w: 0.62, o: 0.6 });
  s.push({ pts: steady(arc(cx, cy, 44, 44, 0, 360, 34)), w: 0.42, o: 0.45 });
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    const r0 = i % 6 === 0 ? 44 : 49;
    s.push({
      pts: steady(seg([cx + Math.cos(a) * r0, cy + Math.sin(a) * r0], [cx + Math.cos(a) * 54, cy + Math.sin(a) * 54], 1)),
      w: 0.42,
      o: 0.5,
    });
  }
  /* Vier lange Hauptpunkte als schlanke Raute (N sticht heraus). */
  for (const [ang, len] of [[-Math.PI / 2, 46], [Math.PI / 2, 40], [0, 40], [Math.PI, 40]] as const) {
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    const px = -dy;
    const py = dx;
    const tipX = cx + dx * len;
    const tipY = cy + dy * len;
    s.push({ pts: steady([[cx + px * 5, cy + py * 5], [tipX, tipY], [cx - px * 5, cy - py * 5]]), w: 0.85, o: 0.88 });
    s.push({ pts: steady(seg([cx + px * 5, cy + py * 5], [cx - px * 5, cy - py * 5], 2)), w: 0.42, o: 0.5 });
  }
  /* Vier kurze Zwischenpunkte. */
  for (const ang of [-Math.PI / 4, Math.PI / 4, (3 * Math.PI) / 4, (-3 * Math.PI) / 4]) {
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    s.push({ pts: steady([[cx + dx * 8, cy + dy * 8], [cx + dx * 26, cy + dy * 26], [cx, cy]]), w: 0.6, o: 0.7 });
  }
  /* Messpunkte auf dem Ring + Nord-Marke. */
  for (const ang of [-Math.PI / 2, 0, Math.PI]) {
    s.push({ pts: steady(arc(cx + Math.cos(ang) * 54, cy + Math.sin(ang) * 54, 1.6, 1.6, 0, 360, 6)), w: 0.44, o: 0.66 });
  }
  s.push(...handwriting("N", cx - 2.4, cy - 72, 1.15, 0.6, 0));
  return s;
}

/** Messreihe als Diagramm (Bahn how): Achsen, Verlauf, Toleranzband. */
export function measureSeriesSpecs(): StrokeSpec[] {
  resetDrawingSeed(43);
  const s: StrokeSpec[] = [];
  const x0 = 30;
  const y0 = 22;
  const x1 = 182;
  const y1 = 112;
  /* Achsenkreuz mit Pfeilen. */
  s.push({ pts: steady(seg([x0, y1], [x0, y0], 6)), w: 0.62, o: 0.62 });
  s.push({ pts: steady(seg([x0, y1], [x1, y1], 8)), w: 0.62, o: 0.62 });
  s.push({ pts: steady([[x0 - 3.4, y0 + 7], [x0, y0], [x0 + 3.4, y0 + 7]]), w: 0.5, o: 0.6 });
  s.push({ pts: steady([[x1 - 7, y1 - 3.4], [x1, y1], [x1 - 7, y1 + 3.4]]), w: 0.5, o: 0.6 });
  /* Raster-Ticks. */
  for (let i = 1; i <= 4; i += 1) {
    const y = y0 + ((y1 - y0) * i) / 5;
    s.push({ pts: steady(seg([x0 - 3, y], [x0 + 3, y], 1)), w: 0.42, o: 0.5 });
  }
  for (let i = 1; i <= 6; i += 1) {
    const x = x0 + ((x1 - x0) * i) / 7;
    s.push({ pts: steady(seg([x, y1 - 3], [x, y1 + 3], 1)), w: 0.42, o: 0.5 });
  }
  /* Toleranzband (gestrichelt). */
  const band = 44;
  for (const segX of [x0 + 10, (x0 + x1) / 2, x1 - 12]) {
    s.push({ pts: steady(seg([segX, band - 2], [segX + 9, band - 2], 1)), w: 0.42, o: 0.42 });
    s.push({ pts: steady(seg([segX, band + 6], [segX + 9, band + 6], 1)), w: 0.42, o: 0.42 });
  }
  /* Messreihe: begrenzter Verlauf, jeder Punkt ein Messmarker. */
  const pts: Array<[number, number]> = [
    [x0 + 12, 84], [x0 + 32, 66], [x0 + 52, 74], [x0 + 72, 52], [x0 + 92, 60], [x0 + 112, 40], [x0 + 132, 47], [x0 + 150, 34],
  ];
  s.push({ pts: steady(pts), w: 0.95, o: 0.9 });
  for (const [px, py] of pts) {
    s.push({ pts: steady(arc(px, py, 2.2, 2.2, 0, 360, 8)), w: 0.5, o: 0.72 });
    s.push({ pts: steady(seg([px, py], [px, y1], 2)), w: 0.34, o: 0.3 });
  }
  return s;
}
