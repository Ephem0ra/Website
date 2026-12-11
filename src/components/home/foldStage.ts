/* Das gefaltete Protokoll — Canvas-Bühne (Schritte 2, 3, 5, 7).

   EIN Canvas 2D (fix, hinter dem Inhalt, aria-hidden) zeichnet: Papier-Wäsche
   pro Bahn, prozedurale Höhenlinien (fester Seed, A3 — keine Kopplung an das
   Playground-Terrain), die Falt-Schattierung an den dokumentverankerten
   Knicken (A1: Gradient + Stauchung ≤ 6 %, Kantenschatten), die kupferne
   Routenlinie mit Endknoten (Schritt 5) und den Graphit-Staub (Schritt 7).

   Trennung (D2/D3): Canvas = Papier & Physik; SVG = Tusche & Beschriftung.
   Das Canvas ist transparent — das Papierkorn liefert der .site-Hintergrund
   (bestehendes Raster), das hier durchscheint; keine zweite Korn-Ebene.

   Performance (Abschnitt 6): Konturen werden 1× in Kachel-Raster gerendert
   (LRU) und pro Frame nur komponiert; DPR-Cap 2; kein DOM-Layout; Zustand =
   reine Funktion von (y, p) außer dem Staub-Pool (Zeit nur nach D4 erlaubt).
   Farben kommen als Token-Schnappschuss herein (D8: der Besitzer invalidiert
   den Cache bei Theme-Wechsel — Geometrie ist farbfrei und bleibt gültig). */

export interface StageTheme {
  ink: string;
  pen: string;
  cu: string;
}

export interface StageModel {
  width: number;
  height: number;
  dpr: number;
  docHeight: number; /* maxScroll + innerHeight */
  creases: Array<{ at: number }>; /* 6 Knicke, Index k−1, Dokument-Position */
  lanes: Array<{ top: number; bottom: number }>; /* 7 Bahnen, 0 = Deckel */
  route: Array<{ x: number; y: number }>; /* Dokument-Koordinaten */
  low: boolean; /* D9: flache Karte ohne Gradients/Staub */
}

export interface StageState {
  y: number;
  p: number;
  f: number[]; /* f_1..f_6 */
  reduced: boolean; /* D10: komplett entfaltet, keine Animation */
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
}

const TILE = 512; /* Kachel-Höhe in Dokument-px */
const GRID = 12; /* Raster-Schritt der Konturen (12 px: Bleistift-weich, günstig) */
const LEVELS = 6;
const TILE_CACHE_BYTES = 20 * 1024 * 1024; /* LRU-Budget: ~24 Kacheln à 390×512, ~7 à 1440×512 */
const DUST_MAX = 120;

/* ------- deterministisches Rauschen (A3: fester Seed, bit-exakt) ------- */

function hash2(ix: number, iy: number): number {
  let h = (Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function vnoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

/* Höhenfeld: West-Ost-Kamm + Plateau — erinnert an die Silhouette der
   Spielkarte (A3), aber eigenständig prozedural gezeichnet. */
function heightAt(x: number, y: number, w: number, h: number): number {
  const base = vnoise(x * 0.0026, y * 0.0026) + 0.5 * vnoise(x * 0.0062 + 7.3, y * 0.0062 + 3.1);
  const ridgeCenter = h * 0.36 + Math.sin((x / w) * Math.PI * 2.1 + 1.7) * h * 0.045;
  const dR = (y - ridgeCenter) / (h * 0.05);
  const ridge = Math.exp(-0.5 * dR * dR) * 0.9;
  const px = (x / w - 0.3) / 0.16;
  const py = (y / h - 0.62) / 0.09;
  const plateau = Math.exp(-0.5 * (px * px + py * py)) * 0.55;
  return base * 0.78 + ridge + plateau;
}

/* Kanten: 0 oben (tl-tr), 1 rechts (tr-br), 2 unten (bl-br), 3 links (tl-bl).
   Fall = tl·8 + tr·4 + br·2 + bl·1 (Ecke über der Linie). Pro Fall 0–2
   Segmente als Kantenpaare; Sattelfälle (5, 10) über den Zellmittelwert. */
const CASE_SEGMENTS: number[][][] = [
  [], [[2, 3]], [[1, 2]], [[1, 3]], [[0, 1]], [], [[0, 2]], [[0, 3]],
  [[3, 0]], [[0, 2]], [], [[0, 1]], [[1, 3]], [[1, 2]], [[2, 3]], [],
];

function hexRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return [37, 33, 26];
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgba(c: [number, number, number], a: number): string {
  return `rgba(${c[0]},${c[1]},${c[2]},${a.toFixed(3)})`;
}

interface TileEntry {
  canvas: HTMLCanvasElement;
  serial: number;
  used: number;
  bytes: number;
}

export class FoldStage {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private model: StageModel | null = null;
  private theme: StageTheme = { ink: "#25211a", pen: "#4a453b", cu: "#8a4f2e" };
  private themeRgb = { ink: hexRgb("#25211a"), pen: hexRgb("#4a453b"), cu: hexRgb("#8a4f2e") };
  private tileStore = new Map<number, TileEntry>();
  private tileSerial = 0; /* Theme-Serial: Farbwechsel invalidiert Kacheln */
  private tileTick = 0;
  private tileBytes = 0;
  /* Warmup: Kacheln werden im Idle vor-generiert, damit der Scroll-Pfad nie
     auf eine Kalterzeugung wartet (Performance-Budget Abschnitt 6). */
  private warmQueue: number[] = [];
  private warmHandle: number | null = null;
  private lastY = 0;
  private lastRenderT = -1000;
  private routeCum: number[] = [];
  private routeLen = 0;
  private dust: Particle[] = [];
  private monoFontCache = "";
  lastRenderMs = 0;

  /* Monospace-Stack aus dem Design-Token (Canvas font akzeptiert var() nicht).
     Erst beim ersten Gebrauch gelesen — Next/font lädt die Familie ohnehin
     erst nach dem Hydration-Frame. */
  private monoFont(): string {
    if (!this.monoFontCache) {
      let stack = "";
      try {
        stack = getComputedStyle(document.documentElement).getPropertyValue("--font-plex-mono").trim();
      } catch {
        /* kein document — Fallback unten */
      }
      this.monoFontCache = `500 11px ${stack || "monospace"}`;
    }
    return this.monoFontCache;
  }

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: true });
  }

  setTheme(theme: StageTheme) {
    const next = `${theme.ink}|${theme.pen}|${theme.cu}`;
    if (next === `${this.theme.ink}|${this.theme.pen}|${this.theme.cu}`) return;
    this.theme = theme;
    this.themeRgb = { ink: hexRgb(theme.ink), pen: hexRgb(theme.pen), cu: hexRgb(theme.cu) };
    this.tileSerial += 1; /* D8: Farbcache invalidieren, Geometrie bleibt */
    this.scheduleWarmup(); /* veraltete Kacheln im Idle neu färben */
  }

  setModel(model: StageModel) {
    this.model = model;
    /* DPR-Cap: 2 normal; in LOW (D9) 1 — der Degraded-Pfad halbiert die
       Bitmap-Kantenlänge, was die Raster-/Upload-Kosten pro Frame viertelt
       (bleistiftweiche Linien sind dort ohnehin die Ästhetik). */
    const dpr = Math.min(model.low ? 1 : 2, model.dpr);
    const pw = Math.round(model.width * dpr);
    const ph = Math.round(model.height * dpr);
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }
    if (this.ctx) this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    /* Neue Breite → neues Feld: Kacheln verwerfen. */
    this.tileStore.clear();
    this.tileBytes = 0;
    const r = model.route;
    this.routeCum = [];
    let acc = 0;
    for (let i = 0; i < r.length; i += 1) {
      if (i > 0) acc += Math.hypot(r[i].x - r[i - 1].x, r[i].y - r[i - 1].y);
      this.routeCum.push(acc);
    }
    this.routeLen = acc;
    this.scheduleWarmup();
  }

  /* Idle-Warmup: Kacheln entstehen im Voraus, damit der Scroll-Pfad nie auf
     eine Kalterzeugung wartet (Performance-Budget Abschnitt 6). Timeout-Kette
     mit Zeitbudget pro Slice — läuft auch unter Last zuverlässig; während
     aktivem Scrollen wird pausiert (kein Konkurrenz-Frame-Arbeit). */
  private scheduleWarmup() {
    const m = this.model;
    if (!m) return;
    const total = Math.min(Math.ceil(m.docHeight / TILE), 64);
    const seen = new Set(this.warmQueue);
    for (let i = 0; i < total; i += 1) {
      if (!seen.has(i)) this.warmQueue.push(i);
    }
    if (this.warmHandle === null) this.warmStep();
  }

  private warmStep = () => {
    this.warmHandle = null;
    if (!this.warmQueue.length || !this.model) return;
    /* Aktives Scrollen? Dann sofort zurückstellen — dem Input den Vortritt. */
    if (performance.now() - this.lastRenderT < 150) {
      this.warmHandle = window.setTimeout(this.warmStep, 120);
      return;
    }
    const t0 = performance.now();
    const y = this.lastY;
    this.warmQueue.sort((a, b) => Math.abs(a * TILE + TILE / 2 - y) - Math.abs(b * TILE + TILE / 2 - y));
    while (this.warmQueue.length && performance.now() - t0 < 12) {
      const idx = this.warmQueue.shift();
      if (idx === undefined) break;
      this.tileFor(idx);
    }
    if (this.warmQueue.length) {
      this.warmHandle = window.setTimeout(this.warmStep, 50);
    }
  };

  get routeLength(): number {
    return this.routeLen;
  }

  /* ---------- Kontur-Kacheln (1× gerendert, LRU) ---------- */

  private tileFor(index: number): HTMLCanvasElement | null {
    const m = this.model;
    if (!m) return null;
    const cached = this.tileStore.get(index);
    if (cached) {
      if (cached.serial === this.tileSerial) {
        cached.used = this.tileTick;
        return cached.canvas;
      }
      this.tileStore.delete(index);
    }
    const w = m.width;
    const y0 = index * TILE;
    const y1 = Math.min(y0 + TILE, m.docHeight);
    const tileH = y1 - y0;
    if (tileH <= 1) return null;
    const cv = document.createElement("canvas");
    cv.width = Math.max(1, Math.round(w));
    cv.height = Math.round(tileH);
    const c = cv.getContext("2d");
    if (!c) return null;
    c.lineWidth = 1;
    c.strokeStyle = rgba(this.themeRgb.pen, 0.34);

    const cols = Math.ceil(w / GRID) + 1;
    const rows = Math.ceil(tileH / GRID) + 1;
    const grid = new Float32Array(cols * rows);
    for (let gy = 0; gy < rows; gy += 1) {
      for (let gx = 0; gx < cols; gx += 1) {
        grid[gy * cols + gx] = heightAt(gx * GRID, y0 + gy * GRID, w, m.docHeight);
      }
    }
    const path = new Path2D();
    const lo = 0.26;
    const step = 0.185;
    for (let li = 0; li < LEVELS; li += 1) {
      const level = lo + li * step;
      for (let gy = 0; gy < rows - 1; gy += 1) {
        for (let gx = 0; gx < cols - 1; gx += 1) {
          const tl = grid[gy * cols + gx];
          const tr = grid[gy * cols + gx + 1];
          const br = grid[(gy + 1) * cols + gx + 1];
          const bl = grid[(gy + 1) * cols + gx];
          const min = Math.min(tl, tr, br, bl);
          const max = Math.max(tl, tr, br, bl);
          if (level < min || level > max) continue;
          const caseIdx = (tl > level ? 8 : 0) | (tr > level ? 4 : 0) | (br > level ? 2 : 0) | (bl > level ? 1 : 0);
          let segs = CASE_SEGMENTS[caseIdx];
          if (caseIdx === 5 || caseIdx === 10) {
            /* Sattel: über den Zellmittelwert auflösen (deterministisch). */
            const centerAbove = (tl + tr + br + bl) / 4 > level;
            segs = caseIdx === 5
              ? (centerAbove ? [[0, 1], [2, 3]] : [[0, 3], [1, 2]])
              : (centerAbove ? [[3, 0], [1, 2]] : [[0, 1], [2, 3]]);
          }
          if (!segs.length) continue;
          const x0 = gx * GRID;
          const y0t = gy * GRID;
          const x1 = x0 + GRID;
          const y1t = y0t + GRID;
          const edgePoint = (e: number): [number, number] => {
            switch (e) {
              case 0: return [x0 + GRID * ((level - tl) / (tr - tl || 1e-6)), y0t];
              case 1: return [x1, y0t + GRID * ((level - tr) / (br - tr || 1e-6))];
              case 2: return [x0 + GRID * ((level - bl) / (br - bl || 1e-6)), y1t];
              default: return [x0, y0t + GRID * ((level - tl) / (bl - tl || 1e-6))];
            }
          };
          for (const [ea, eb] of segs) {
            const pa = edgePoint(ea);
            const pb = edgePoint(eb);
            path.moveTo(pa[0], pa[1]);
            path.lineTo(pb[0], pb[1]);
          }
        }
      }
    }
    c.stroke(path);
    this.tileStore.set(index, { canvas: cv, serial: this.tileSerial, used: this.tileTick, bytes: cv.width * cv.height * 4 });
    this.tileBytes += cv.width * cv.height * 4;
    /* LRU nach Bytes: älteste Kacheln verwerfen, bis unter Budget. */
    while (this.tileBytes > TILE_CACHE_BYTES && this.tileStore.size > 1) {
      let oldestKey = -1;
      let oldest = Infinity;
      for (const [key, entry] of this.tileStore) {
        if (entry.used < oldest) {
          oldest = entry.used;
          oldestKey = key;
        }
      }
      if (oldestKey < 0) break;
      const victim = this.tileStore.get(oldestKey);
      if (!victim) break;
      this.tileBytes -= victim.bytes;
      this.tileStore.delete(oldestKey);
    }
    return cv;
  }

  /* ---------- Staub (Schritt 7, D4: Canvas-2D-Pool) ---------- */

  /** Emission NUR beim Knick-Öffnen — der Besitzer ruft dies genau dann, wenn
      f_k 0.5 aufwärts kreuzt (Spec Abschnitt 4). Pool-Deckel 120. */
  emitDust(x: number, y: number, count = 14) {
    if (this.model?.low) return;
    for (let i = 0; i < count && this.dust.length < DUST_MAX; i += 1) {
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * 2.1;
      const sp = 26 + Math.random() * 74;
      this.dust.push({
        x: x + (Math.random() - 0.5) * 90,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(ang) * sp * (0.4 + Math.random() * 0.8),
        vy: Math.sin(ang) * sp,
        age: 0,
        life: 0.9 * (0.75 + Math.random() * 0.35),
        size: 0.6 + Math.random() * 1.3,
      });
    }
  }

  tickDust(dtSec: number): number {
    const d = this.dust;
    for (let i = d.length - 1; i >= 0; i -= 1) {
      const p = d[i];
      p.age += dtSec;
      if (p.age >= p.life) {
        d.splice(i, 1);
        continue;
      }
      p.x += p.vx * dtSec;
      p.y += p.vy * dtSec;
      p.vy += 46 * dtSec;
      p.vx *= 1 - 0.9 * dtSec;
    }
    return d.length;
  }

  get dustAlive(): boolean {
    return this.dust.length > 0;
  }

  /* ---------- Frame ---------- */

  /** Ein Frame; liefert die reine Renderzeit (ms) für die Trace-Messung. */
  render(state: StageState): number {
    const t0 = performance.now();
    const ctx = this.ctx;
    const m = this.model;
    if (!ctx || !m) return 0;
    const { y, p, f, reduced } = state;
    this.lastY = y;
    const W = m.width;
    const H = m.height;
    ctx.clearRect(0, 0, W, H);
    this.tileTick += 1;
    const ink = this.themeRgb.ink;
    const cu = this.themeRgb.cu;
    const foldShadow = reduced ? 0 : 1; /* D10: entfaltet — keine Schattierungsdynamik */

    /* Bahnen: Konturen (Kacheln) + geschlossene Bahn-Wäsche.
       Bahn k (1..6) gehört zu Knick k: alpha = f_k. Deckel (Bahn 0) bleibt
       blanko (Kartendeckel). */
    const firstTile = Math.max(0, Math.floor(y / TILE));
    const lastTile = Math.min(Math.floor((y + H) / TILE), Math.floor((m.docHeight - 1) / TILE));
    for (let k = 1; k < m.lanes.length && k <= 6; k += 1) {
      const lane = m.lanes[k];
      const top = lane.top - y;
      const bottom = lane.bottom - y;
      if (bottom < 0 || top > H) continue;
      const open = reduced ? 1 : f[k - 1];
      const laneTop = Math.max(0, top);
      const laneBottom = Math.min(H, bottom);
      if (laneBottom <= laneTop) continue;
      /* Geschlossene Bahn: leichte Wäsche (Papier liegt gefaltet, dunkler). */
      if (open < 0.999 && !reduced) {
        ctx.fillStyle = rgba(ink, 0.05 * (1 - open));
        ctx.fillRect(0, laneTop, W, laneBottom - laneTop);
      }
      /* Konturen nur auf offener Bahn. */
      if (open > 0.001) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, laneTop, W, laneBottom - laneTop);
        ctx.clip();
        ctx.globalAlpha = 0.9 * open;
        for (let t = firstTile; t <= lastTile; t += 1) {
          const tile = this.tileFor(t);
          if (tile) ctx.drawImage(tile, 0, t * TILE - y, W, tile.height);
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      }
    }

    /* Deckel (Bahn 0): Doppelrule + Filing-Zeile, dokumentverankert. */
    const deckel = m.lanes[0];
    if (deckel) {
      const dTop = deckel.top - y;
      const dBottom = deckel.bottom - y;
      if (dBottom > 0 && dTop < H) {
        const ruleY1 = dBottom - 40;
        const ruleY2 = dBottom - 34;
        ctx.strokeStyle = rgba(ink, 0.34);
        ctx.lineWidth = 1;
        if (ruleY1 > -4 && ruleY1 < H + 4) {
          ctx.beginPath();
          ctx.moveTo(18, ruleY1);
          ctx.lineTo(W - 18, ruleY1);
          ctx.stroke();
        }
        if (ruleY2 > -4 && ruleY2 < H + 4) {
          ctx.beginPath();
          ctx.moveTo(18, ruleY2);
          ctx.lineTo(W - 18, ruleY2);
          ctx.stroke();
        }
        const textY = dBottom - 54;
        if (textY > 8 && textY < H) {
          ctx.fillStyle = rgba(ink, 0.46);
          const c2 = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
          try { c2.letterSpacing = "3px"; } catch { /* ältere Engines */ }
          ctx.font = this.monoFont();
          ctx.fillText("FILED 2026", 20, textY);
          try { c2.letterSpacing = "0px"; } catch { /* ältere Engines */ }
        }
      }
    }

    /* Falt-Schattierung an den Knicken (Schritt 3, A1). */
    if (!reduced) {
      for (let k = 0; k < 6; k += 1) {
        const crease = m.creases[k];
        const c = crease.at - y;
        if (c < -140 || c > H + 140) continue;
        const open = f[k];
        if (m.low) {
          /* D9: flache Karte — statische Knicklinie, kein Gradient. */
          ctx.strokeStyle = rgba(ink, 0.16);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, c);
          ctx.lineTo(W, c);
          ctx.stroke();
          continue;
        }
        /* Kantenschatten unterhalb der Kante; Stauchung ≤ 6 % (0.94→1). */
        const reach = 120 * (0.94 + 0.06 * open);
        const strength = 0.11 * (1 - open) * foldShadow;
        if (strength > 0.002) {
          const below = ctx.createLinearGradient(0, c, 0, c + reach);
          below.addColorStop(0, rgba(ink, strength));
          below.addColorStop(1, rgba(ink, 0));
          ctx.fillStyle = below;
          ctx.fillRect(0, c, W, reach);
          const above = ctx.createLinearGradient(0, c - 38, 0, c);
          above.addColorStop(0, rgba(ink, 0));
          above.addColorStop(1, rgba(ink, strength * 0.5));
          ctx.fillStyle = above;
          ctx.fillRect(0, c - 38, W, 38);
        }
        ctx.strokeStyle = rgba(ink, 0.1 + 0.2 * (1 - open));
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, c);
        ctx.lineTo(W, c);
        ctx.stroke();
      }
    }

    /* Routenlinie (Schritt 5): Punktposition = p auf fixer Pfadlänge. */
    if (m.route.length >= 2 && this.routeLen > 0) {
      const target = Math.max(0, Math.min(1, reduced ? 1 : p)) * this.routeLen;
      ctx.strokeStyle = rgba(cu, 0.86);
      ctx.lineWidth = m.low ? 1.2 : 1.6;
      ctx.beginPath();
      ctx.moveTo(m.route[0].x, m.route[0].y - y);
      let lastDrawn = m.route[0];
      for (let i = 1; i < m.route.length; i += 1) {
        if (this.routeCum[i] <= target) {
          ctx.lineTo(m.route[i].x, m.route[i].y - y);
          lastDrawn = m.route[i];
        } else {
          const segLen = this.routeCum[i] - this.routeCum[i - 1];
          const t = segLen > 0 ? (target - this.routeCum[i - 1]) / segLen : 0;
          const px = m.route[i - 1].x + (m.route[i].x - m.route[i - 1].x) * t;
          const py = m.route[i - 1].y + (m.route[i].y - m.route[i - 1].y) * t;
          ctx.lineTo(px, py - y);
          lastDrawn = { x: px, y: py };
          break;
        }
      }
      ctx.stroke();
      /* Messpunkte an den erreichten Stationen. */
      ctx.fillStyle = rgba(cu, 0.8);
      for (let i = 1; i < m.route.length - 1; i += 1) {
        if (this.routeCum[i] <= target) {
          ctx.beginPath();
          ctx.arc(m.route[i].x, m.route[i].y - y, m.low ? 2 : 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      /* Endknoten VERIFIED (Choreografie Kontakt). */
      const endAlpha = reduced ? 1 : Math.max(0, Math.min(1, (p - 0.985) / 0.015));
      if (endAlpha > 0) {
        const end = m.route[m.route.length - 1];
        const ey = end.y - y;
        if (ey > -30 && ey < H + 30) {
          ctx.strokeStyle = rgba(cu, 0.9 * endAlpha);
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(end.x, ey, 7, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(end.x, ey, 3.2, 0, Math.PI * 2);
          ctx.stroke();
          const c2 = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
          try { c2.letterSpacing = "2px"; } catch { /* ältere Engines */ }
          ctx.font = this.monoFont();
          ctx.fillStyle = rgba(cu, 0.85 * endAlpha);
          ctx.fillText("VERIFIED", end.x + 14, ey + 3.5);
          try { c2.letterSpacing = "0px"; } catch { /* ältere Engines */ }
        }
      }
      void lastDrawn;
    }

    /* Staub oben drauf (Screen-Space). */
    if (!reduced && !m.low && this.dust.length) {
      ctx.fillStyle = rgba(ink, 0.42);
      for (const d of this.dust) {
        const a = 0.42 * (1 - d.age / d.life);
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    this.lastRenderMs = performance.now() - t0;
    this.lastRenderT = t0;
    return this.lastRenderMs;
  }

  dispose() {
    if (this.warmHandle !== null) clearTimeout(this.warmHandle);
    this.warmHandle = null;
    this.warmQueue.length = 0;
    this.tileStore.clear();
    this.tileBytes = 0;
    this.dust.length = 0;
    this.ctx = null;
  }
}

/* ---------- Mini-Konturgausschnitt (Teil II, Schritt 13) ---------- */

export interface ContourExcerptOptions {
  /** Ausschnitt-Mitte im virtuellen Kartenfeld (1200×900, A3-Feld). */
  cx: number;
  cy: number;
  /** Feld-Einheiten pro Bildschirm-Pixel (Zoom). */
  zoom?: number;
  /** Strichfarbe (Bleistift-Pen-Token). */
  stroke: string;
  /** Strichalpha wie die Karten-Kacheln (0.34). */
  alpha?: number;
}

/** Ein flacher Kartenausschnitt in DEMSELben Höhenfeld wie die Startseiten-
    Karte (A3: fester Seed, keine Kopplung an Playground-Terrain). Rein
    deterministisch, einmalig gezeichnet — kein Frame-Loop. */
export function drawContourExcerpt(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  opts: ContourExcerptOptions,
): void {
  const FIELD_W = 1200;
  const FIELD_H = 900;
  const zoom = opts.zoom ?? 0.62;
  const alpha = opts.alpha ?? 0.34;
  ctx.save();
  ctx.clearRect(0, 0, width, height);
  ctx.lineWidth = 1;
  ctx.strokeStyle = opts.stroke;
  ctx.globalAlpha = alpha;

  const grid = 12;
  const cols = Math.ceil(width / grid) + 1;
  const rows = Math.ceil(height / grid) + 1;
  const field = new Float32Array(cols * rows);
  const ox = opts.cx - (width * zoom) / 2;
  const oy = opts.cy - (height * zoom) / 2;
  for (let gy = 0; gy < rows; gy += 1) {
    for (let gx = 0; gx < cols; gx += 1) {
      field[gy * cols + gx] = heightAt(ox + gx * grid * zoom, oy + gy * grid * zoom, FIELD_W, FIELD_H);
    }
  }
  const path = new Path2D();
  const lo = 0.26;
  const step = 0.185;
  for (let li = 0; li < LEVELS; li += 1) {
    const level = lo + li * step;
    for (let gy = 0; gy < rows - 1; gy += 1) {
      for (let gx = 0; gx < cols - 1; gx += 1) {
        const tl = field[gy * cols + gx];
        const tr = field[gy * cols + gx + 1];
        const br = field[(gy + 1) * cols + gx + 1];
        const bl = field[(gy + 1) * cols + gx];
        const min = Math.min(tl, tr, br, bl);
        const max = Math.max(tl, tr, br, bl);
        if (level < min || level > max) continue;
        const caseIdx = (tl > level ? 8 : 0) | (tr > level ? 4 : 0) | (br > level ? 2 : 0) | (bl > level ? 1 : 0);
        let segs = CASE_SEGMENTS[caseIdx];
        if (caseIdx === 5 || caseIdx === 10) {
          const centerAbove = (tl + tr + br + bl) / 4 > level;
          segs = caseIdx === 5
            ? (centerAbove ? [[0, 1], [2, 3]] : [[0, 3], [1, 2]])
            : (centerAbove ? [[3, 0], [1, 2]] : [[0, 1], [2, 3]]);
        }
        if (!segs.length) continue;
        const x0 = gx * grid;
        const y0 = gy * grid;
        const x1 = x0 + grid;
        const y1 = y0 + grid;
        const edgePoint = (e: number): [number, number] => {
          switch (e) {
            case 0: return [x0 + grid * ((level - tl) / (tr - tl || 1e-6)), y0];
            case 1: return [x1, y0 + grid * ((level - tr) / (br - tr || 1e-6))];
            case 2: return [x0 + grid * ((level - bl) / (br - bl || 1e-6)), y1];
            default: return [x0, y0 + grid * ((level - tl) / (bl - tl || 1e-6))];
          }
        };
        for (const [ea, eb] of segs) {
          const pa = edgePoint(ea);
          const pb = edgePoint(eb);
          path.moveTo(pa[0], pa[1]);
          path.lineTo(pb[0], pb[1]);
        }
      }
    }
  }
  ctx.stroke(path);
  ctx.restore();
}
