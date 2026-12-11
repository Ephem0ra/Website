/* Das gefaltete Protokoll — reine Scroll-Abbildung (Schritt 1, Spec Abschnitt 3/4).

   Alles hier ist eine reine Funktion der Eingaben: kein DOM, keine Zeit, kein
   Zufall. p (Tinten-Fortschritt) und f_i (Faltzustand von Knick i) leiten aus
   demselben p ab (Spec Abschnitt 3: "beide ableiten aus demselben p, kein
   Ringkonflikt"); die Interpolation im Segment ist linear — kein Smoothstep
   auf der Faltung (Spec Abschnitt 4, A1). Seek-safe: dieselbe Scroll-Position
   ergibt immer denselben Zustand, vorwärts wie rückwärts.

   Geometrie (A1): Bänder sind KEIN 100-vh-Raster. Knick k liegt in
   Dokumentenkoordinaten auf anchor(k) = sectionTop(k) − 0.58·innerHeight
   (die bestehende Anker-Formel); Band k = [anchor(k−1), anchor(k)] mit
   anchor(0) = 0. f_k öffnet linear innerhalb seines Bands. */

export interface ScrollStop {
  y: number;
  p: number;
}

/** Knicke 1..6 gehören zu Sektion 1..6 (products … contact). */
export const KNOT_SECTION_IDS = ["products", "philosophy", "how", "why", "markets", "contact"] as const;

/** Dokument-Position eines Knicks: section.top − 0.58·innerHeight (A1). */
export function anchorAt(sectionTop: number, innerHeight: number, maxScroll: number): number {
  return Math.max(0, Math.min(maxScroll, sectionTop - innerHeight * 0.58));
}

/**
 * Stops für p: piecewise-linear über die bestehenden 4 Phasen-Anker
 * (products→1, how→2, why→3, contact→4) plus 0 und Dokumentende.
 * `phasePs` sind die Phasen-Schwellen der Stroke-Sequenz (phaseStarts[1..4]).
 * Stop-Y-Werte werden monoton gehalten (Sektionen können nach Clamping
 * kollabieren); die Interpolation selbst ist linear (Spec Abschnitt 4).
 */
export function buildStops(
  sectionTops: Record<string, number>,
  phasePs: [number, number, number, number],
  maxScroll: number,
  innerHeight: number,
): ScrollStop[] {
  const stops: ScrollStop[] = [{ y: 0, p: 0 }];
  const wanted: Array<{ id: string; p: number }> = [
    { id: "products", p: phasePs[0] },
    { id: "how", p: phasePs[1] },
    { id: "why", p: phasePs[2] },
    { id: "contact", p: phasePs[3] },
  ];
  for (const { id, p } of wanted) {
    const top = sectionTops[id];
    if (top === undefined || !Number.isFinite(top)) continue;
    const y = anchorAt(top, innerHeight, maxScroll);
    const prev = stops[stops.length - 1];
    if (y > prev.y && p > prev.p && p < 1) stops.push({ y, p });
  }
  const last = stops[stops.length - 1];
  if (maxScroll > last.y) stops.push({ y: maxScroll, p: 1 });
  else stops[stops.length - 1] = { y: maxScroll, p: Math.max(last.p, 1) };
  return stops;
}

/** Linear 1:1 im Segment — ausdrücklich KEIN Smoothstep (Spec Abschnitt 4). */
export function interpLinear(stops: ScrollStop[], y: number): number {
  if (stops.length === 0) return 0;
  if (y <= stops[0].y) return stops[0].p;
  for (let i = 1; i < stops.length; i += 1) {
    const right = stops[i];
    if (y <= right.y) {
      const left = stops[i - 1];
      const span = Math.max(1e-6, right.y - left.y);
      return left.p + ((right.p - left.p) * (y - left.y)) / span;
    }
  }
  return stops[stops.length - 1].p;
}

export interface FoldModel {
  /** Knick k (Index k−1): Dokument-Position der Faltkante + Öffnungsfenster in p. */
  creases: Array<{ at: number; pLo: number; pHi: number }>;
  /** Bahn k (Index k−1): Dokumentbereich unter Knick k, [anchor(k), anchor(k+1)]. */
  lanes: Array<{ top: number; bottom: number }>;
  /** p-Schwellen der 4 Phasen-Anker (für die #ph-Phasennote). */
  phaseThresholds: [number, number, number, number];
}

/**
 * Faltmodell aus Sektions-Tops. f_k ist eine Funktion von p: linear innerhalb
 * des Bands [anchor(k−1), anchor(k)], übersetzt in p über dieselbe Stops-
 * Abbildung (dieselbe Quelle wie die Tinte — Spec Abschnitt 3).
 */
export function buildFoldModel(
  sectionTops: Record<string, number>,
  stops: ScrollStop[],
  maxScroll: number,
  innerHeight: number,
): FoldModel {
  const pAt = (y: number) => interpLinear(stops, Math.max(0, Math.min(maxScroll, y)));
  const tops = KNOT_SECTION_IDS.map((id) =>
    sectionTops[id] === undefined ? maxScroll + innerHeight : sectionTops[id],
  );
  const anchors = tops.map((top) => anchorAt(top, innerHeight, maxScroll));
  const docEnd = maxScroll + innerHeight;

  const creases: FoldModel["creases"] = [];
  const lanes: FoldModel["lanes"] = [];
  let prevAnchor = 0;
  for (let k = 0; k < 6; k += 1) {
    const at = anchors[k];
    const pHi = pAt(at);
    const pLo = k === 0 ? 0 : Math.min(pAt(prevAnchor), pHi);
    creases.push({
      at,
      /* Degenerate Bänder (Sektion höher als der Rest des Dokuments) werden
         auf ein minimal arbeitendes Fenster gedehnt, damit f definiert bleibt. */
      pLo,
      pHi: Math.max(pHi, pLo + 1e-4),
    });
    const nextAnchor = k < 5 ? anchors[k + 1] : docEnd;
    lanes.push({ top: at, bottom: Math.max(at + 1, nextAnchor) });
    prevAnchor = at;
  }
  /* Bahn 0 = Deckel: [0, anchor(1)] — geschlossen, ohne Konturen. */
  lanes.unshift({ top: 0, bottom: Math.max(1, anchors[0]) });

  const phaseThresholds: [number, number, number, number] = [
    pAt(anchors[0]),
    pAt(anchors[2]),
    pAt(anchors[3]),
    pAt(anchors[5]),
  ];
  return { creases, lanes, phaseThresholds };
}

/** f_1..f_6 als reine Funktion von p. */
export function foldStates(model: FoldModel, p: number): number[] {
  const out = new Array<number>(6);
  for (let k = 0; k < 6; k += 1) {
    const c = model.creases[k];
    out[k] = clamp01((p - c.pLo) / (c.pHi - c.pLo));
  }
  return out;
}

/** Bahnen-Index für eine Dokument-Position (0 = Deckel, 1..6 = Bahnen). */
export function laneIndexAt(model: FoldModel, docY: number): number {
  for (let k = 0; k < model.lanes.length; k += 1) {
    if (docY < model.lanes[k].bottom) return k;
  }
  return model.lanes.length - 1;
}

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Sichtbarkeitskurve der Region-Drucke — exakt A2: <0.15 unsichtbar,
    0.15–0.6 Fade + Scale 0.96→1.0, ≥0.6 voll. Linear, deterministisch. */
export function printReveal(f: number): { opacity: number; scale: number } {
  if (f < 0.15) return { opacity: 0, scale: 0.96 };
  if (f >= 0.6) return { opacity: 1, scale: 1 };
  const t = (f - 0.15) / 0.45;
  return { opacity: t, scale: 0.96 + 0.04 * t };
}
