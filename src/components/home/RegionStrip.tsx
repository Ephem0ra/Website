"use client";

/* Regions-Streifen (Teil II, P2 / Schritt 13): oben auf jeder Produktseite
   ein flacher Kartenausschnitt — Höhenlinien aus DEMSELben prozeduralen Feld
   wie die Startseiten-Karte (drawContourExcerpt aus der Canvas-Bühne, M2),
   Kupfer-Pin an der analogen Kartenposition, Regionslabel identisch zur Karte
   (Name in der Karten-Handschrift, Marginalie = der answer-first-Satz aus
   src/lib/products.ts) und die Regionsdruck-Figur derselben Karte
   (buildProductFig). Kein voller Karten-Hintergrund (Fokus + Performance).
   Einmalige statische Zeichnung — kein Frame-Loop, seek-safe by design. */

import { useEffect, useMemo, useRef } from "react";
import { buildProductFig } from "./homePieces";
import { drawContourExcerpt } from "./foldStage";
import { resetDrawingSeed } from "./cryostatDrawing";
import { productById } from "@/lib/products";
import styles from "./RegionStrip.module.css";

type PublicProductId = "skyline" | "cell" | "quburn" | "enterprise" | "compute";

/* Kartenanker je Region: Pin-X analog zur Platzierung der Region-Drucke auf
   der Startseiten-Karte (mapRegions: Bahn 1 = Produkte, Bahn 4 = QuBurn,
   Bahn 5 = Compute/Enterprise; figIndex 0 rechts, 1 links), cx/cy = Mitte des
   virtuellen Kartenfelds (1200×900, A3-Höhenfeld). */
const REGIONS: Record<PublicProductId, { fig: string; pinX: number; cx: number; cy: number }> = {
  skyline: { fig: "city", pinX: 0.72, cx: 864, cy: 292 },
  cell: { fig: "cell", pinX: 0.24, cx: 432, cy: 330 },
  quburn: { fig: "qb", pinX: 0.64, cx: 768, cy: 556 },
  enterprise: { fig: "ent", pinX: 0.28, cx: 480, cy: 636 },
  compute: { fig: "compute", pinX: 0.76, cx: 912, cy: 604 },
};

/* Fester PRNG-Seed je Figurenart: gleiche Paths auf Server und Client. */
const REGION_SEED: Record<string, number> = { city: 11, cell: 23, qb: 37, ent: 41, compute: 53, pg: 67 };

export default function RegionStrip({ id }: { id: PublicProductId }) {
  const product = productById[id];
  const region = REGIONS[id];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strokes = useMemo(() => {
    /* Die Figuren-Helper speisen sich aus einem modulglobalen PRNG — ohne
       festen Seed hängt der Pfad-Output davon ab, wie viele Zeichnungen auf
       der jeweiligen Bundle-Seite vorher liefen, und SSR/Hydration liefern
       unterschiedliche d-Attribute (Hydration-Mismatch). Fester Seed je
       Region macht den Druck reproduzierbar auf beiden Seiten. */
    resetDrawingSeed(REGION_SEED[region.fig] ?? 11);
    return buildProductFig(region.fig);
  }, [region.fig]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    /* Konturen folgen der Platten-Palette: helle Feder auf dunklem Papier im
       Dark-Scheme (dieselbe Pen-Farbe wie product-pages Dark, --page-pen),
       damit der Streifen nicht als helles Band auf der dunklen Seite liegt. */
    const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const paint = () => {
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const w = canvas.clientWidth || 600;
      const h = canvas.clientHeight || 150;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawContourExcerpt(ctx, w, h, { cx: region.cx, cy: region.cy, stroke: darkQuery.matches ? "#cfc6ae" : "#4a453b" });
    };
    paint();
    let raf = 0;
    const onRepaint = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(paint);
    };
    const onResize = onRepaint;
    window.addEventListener("resize", onResize);
    darkQuery.addEventListener("change", onRepaint);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      darkQuery.removeEventListener("change", onRepaint);
    };
  }, [region.cx, region.cy]);

  return (
    <aside className={styles.strip} data-region={id} aria-label={`${product.name} region on the folded map`}>
      <div className={styles.mapExcerpt} aria-hidden="true">
        <canvas ref={canvasRef} className={styles.contours} />
        <span className={styles.pin} style={{ left: `${Math.round(region.pinX * 100)}%` }}>
          <i className={styles.pinDot} />
        </span>
        <div className={styles.mapLabel}>
          <span className={styles.mapLabelName}>{product.name}</span>
          <span className={styles.mapLabelNote}>{product.answer}</span>
        </div>
      </div>
      <figure className={styles.print} aria-hidden="true">
        <svg className={styles.printSvg} viewBox="0 0 200 140" preserveAspectRatio="xMidYMid meet">
          {strokes.map((stroke, strokeIndex) => (
            <g key={strokeIndex} data-kind={stroke.kind}>
              {stroke.passes.map((pass, passIndex) => (
                <path
                  key={passIndex}
                  d={pass.d}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={pass.w}
                  strokeLinecap="round"
                  opacity={pass.o}
                />
              ))}
            </g>
          ))}
        </svg>
        <figcaption className={styles.printCaption}>Region print, same field as the homepage map</figcaption>
      </figure>
    </aside>
  );
}
