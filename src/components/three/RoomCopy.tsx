"use client";
import { useEffect, useMemo, useRef } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { products, type Product } from "@/lib/products";
import { STOPS, SPACING, zoneX } from "@/lib/journey";
import { PALETTE, paperTexture, makePaperMaterial } from "./materials";

/* Wall billboard for all nine journey zones + small paper filler meshes so
   no zone reads empty. Text lives on the back plane (z≈-2.8), behind the
   product forms at z=0. The journey camera parks at [zoneX-6, 3.3, 8.8]
   looking at [zoneX, 2.6, 0]. Each product block is CENTRED on zoneX (no
   lateral offset — a shifted block bleeds into the neighbour zone's frame)
   and lifted above the form's projected silhouette: ray-casting every text
   line's ink rectangle against the per-form bounding boxes (tower AABBs from
   the seeded LCG(23) build, incl. hover scale 1.05 + lift 0.28) gives the
   minimum clear Y for the lowest line per zone (see PRODUCT_LAYOUT below).
   All copy comes from the verified products.ts single source.

   art-dir §6.3: the card is a LIT paper sheet (shared fibre bump/roughness
   maps, metalness 0, no MeshBasicMaterial in world space) carrying a print
   layer — name in Inter Tight 600 ink #2A2E33, a mono kicker in uppercase
   with 0.18em tracking, and the honest status line VERBATIM from products.ts
   with a functional-red stamp stroke under it. One corner is spanned by
   amber washi tape. All ink content is drawn from products.ts fields only. */

/* Per product: [statusY, forWhomY, taglineY, nameY] — lowest line clear of
   the form silhouette, remaining lines stacked above with room for the
   camera's upper-left frustum edge (frustum top on the wall is only ≈5.4 at
   x-2.2). Skyline's towers are capped at world ~2.9
   (ProductForms districts), so its block uses the standard proofgate-height
   layout — nothing sits near the frustum ceiling anymore. Card = paper sheet
   centred behind the block. */
type BlockLayout = { ys: [number, number, number, number]; card: [number, number, number]; sizeScale?: number; textWidth?: number };
const DEFAULT_LAYOUT: BlockLayout = { ys: [2.65, 3.15, 3.85, 4.7], card: [3.7, 2.7, 4.8] };
const LAYOUTS: Record<string, BlockLayout> = {
  cell: DEFAULT_LAYOUT,
  ephe: { ys: [3.7, 4.2, 4.9, 5.75], card: [4.8, 2.7, 4.4] }, // waving flag reaches ~4.0
  omega: DEFAULT_LAYOUT,
  skyline: { ys: [3.0, 3.5, 4.2, 5.05], card: [4.1, 2.75, 4.8] }, // towers capped at world ~2.9 in ProductForms; block sits at the proofgate height so the name clears the frustum top (was cut off at y 6.2)
  proofgate: { ys: [3.0, 3.5, 4.2, 5.05], card: [4.1, 2.75, 4.8] }, // card stack reaches 2.54
  enterprise: DEFAULT_LAYOUT,
};

/* Deterministic jitter — same LCG family as ProductForms (seeded per zone). */
function lcg(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/* next/font registers generated family names behind CSS variables; canvas
   2D can't resolve var(...) so read the computed family strings once. */
function fontFamilies() {
  if (typeof window === "undefined") return { tight: "sans-serif", mono: "monospace" };
  const cs = getComputedStyle(document.documentElement);
  const v = (name: string, fb: string) => (cs.getPropertyValue(name).trim() || fb);
  return { tight: v("--font-inter-tight", '"Inter Tight", sans-serif'), mono: v("--font-plex-mono", '"IBM Plex Mono", monospace') };
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? line + " " + w : w;
    if (ctx.measureText(next).width > maxW && line) { lines.push(line); line = w; }
    else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/* The print texture: one canvas per product, drawn exclusively from verified
   products.ts fields (§6.3): name — Inter Tight 600 ink; kicker — mono,
   uppercase, 0.18em tracking; status — verbatim, functional-red stamp stroke.
   Base fill is the paper bone so the sheet also reads correct unlit. */
function drawPrint(p: Product, w: number, h: number, rnd: () => number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d")!;
  const { tight, mono } = fontFamilies();
  const ink = PALETTE.inkSoft, red = PALETTE.redInk, bone = PALETTE.paper;

  ctx.fillStyle = bone;
  ctx.fillRect(0, 0, w, h);
  /* faint pressed-fibre tonal drift so the sheet never reads flat plastic */
  for (let i = 0; i < 26; i++) {
    const x = rnd() * w, y = rnd() * h, r = w * (0.04 + rnd() * 0.1);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const up = rnd() > 0.5;
    g.addColorStop(0, up ? "rgba(255,255,255,0.05)" : "rgba(120,124,128,0.05)");
    g.addColorStop(1, "rgba(128,128,128,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  const mx = w * 0.09;
  const innerW = w - mx * 2;

  /* Zeile 1 — Produktname, Inter Tight 600, Tinte #2A2E33 */
  ctx.fillStyle = ink;
  ctx.textBaseline = "alphabetic";
  let nameSize = w * 0.115;
  ctx.font = `600 ${nameSize}px ${tight}`;
  while (ctx.measureText(p.name).width > innerW && nameSize > w * 0.06) {
    nameSize *= 0.94;
    ctx.font = `600 ${nameSize}px ${tight}`;
  }
  const nameY = h * 0.34;
  ctx.fillText(p.name, mx, nameY);

  /* Zeile 2 — Mono-Kicker, uppercase, 0.18em tracking (audience line,
     verbatim from products.ts — the honest "who is this for"). */
  const kickSize = Math.max(18, Math.round(w * 0.028));
  ctx.font = `500 ${kickSize}px ${mono}`;
  try { (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "0.18em"; } catch { /* older engines */ }
  ctx.fillStyle = "#5A6068"; // PALETTE.rule — kicker sits back from the name
  let kx = mx;
  const kicker = p.forWhom.toUpperCase();
  const kLines = wrapText(ctx, kicker, innerW);
  for (let li = 0; li < Math.min(2, kLines.length); li++) ctx.fillText(kLines[li], kx, h * 0.46 + li * kickSize * 1.6);
  try { (ctx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "0px"; } catch { /* noop */ }

  /* Zeile 3 — die ehrliche status-Zeile wörtlich, Funktionsrot nur als
     Stempel-Anstrich darunter (handgezogener Doppelstrich, LCG-Wackel). */
  const stSize = Math.max(20, Math.round(w * 0.034));
  ctx.font = `400 ${stSize}px ${mono}`;
  const sLines = wrapText(ctx, p.status, innerW);
  let sy = h * 0.68;
  ctx.fillStyle = ink;
  for (const l of sLines) { ctx.fillText(l, mx, sy); sy += stSize * 1.45; }
  const uw = Math.min(innerW, ctx.measureText(sLines[0] ?? "").width);
  ctx.strokeStyle = red;
  ctx.lineWidth = Math.max(3, stSize * 0.16);
  ctx.lineCap = "round";
  for (let k = 0; k < 2; k++) {
    const uy = sy - stSize * 1.05 + k * stSize * 0.42;
    ctx.globalAlpha = k === 0 ? 0.9 : 0.45;
    ctx.beginPath();
    ctx.moveTo(mx, uy + (rnd() - 0.5) * 3);
    ctx.quadraticCurveTo(mx + uw * 0.5, uy + (rnd() - 0.5) * 6, mx + uw, uy + (rnd() - 0.5) * 3);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return c;
}

/* A gently bowed, deckled paper sheet: PlaneGeometry whose edge vertices get
   LCG jitter (one torn deckle edge) and a small static bow (0.02–0.035). */
function bowedSheetGeometry(w: number, h: number, seed: number): THREE.PlaneGeometry {
  const g = new THREE.PlaneGeometry(w, h, 12, 8);
  const rnd = lcg(seed);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const off = rnd() * Math.PI;
  for (let iy = 0; iy <= 8; iy++) {
    for (let ix = 0; ix <= 12; ix++) {
      const idx = iy * 13 + ix;
      const u = ix / 12, v = iy / 8;
      let z = 0.03 * Math.sin(Math.PI * (u * 0.8 + 0.1)) * Math.sin(Math.PI * v * 0.5 + off);
      z += 0.012 * Math.sin(u * 7.3 + off) * Math.cos(v * 5.1);
      pos.setZ(idx, z);
      /* the deckle: only the top edge fibres tear out sideways */
      if (iy === 8) pos.setY(idx, pos.getY(idx) + (rnd() - 0.5) * 0.06);
      if (ix === 0 || ix === 12) pos.setX(idx, pos.getX(idx) + (rnd() - 0.5) * 0.02);
    }
  }
  g.computeVertexNormals();
  return g;
}

/* §6.1 gloss differential: printed ink is calendered by the press — its
   roughness sits at 0.55–0.68 against 0.85–0.95 matte for bare fibre.
   Without this the whole card reads as one uniform plastic sheen. Derive a
   companion roughness map from the print canvas: dark ink pixels get the
   silk value, everything else stays at the matte base. */
function paintRoughness(src: HTMLCanvasElement, dst: HTMLCanvasElement) {
  const w = src.width, h = src.height;
  dst.width = w; dst.height = h;
  const dctx = dst.getContext("2d")!;
  const data = src.getContext("2d")!.getImageData(0, 0, w, h);
  const out = dctx.createImageData(w, h);
  const d = data.data, o = out.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3];
    const lum = a ? 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2] : 255;
    const ink = a > 8 ? Math.min(1, Math.max(0, (200 - lum) / 170)) : 0;
    const r = 235 - ink * 79; // 235→0.92 matte .. 156→0.61 ink silk
    o[i] = o[i + 1] = o[i + 2] = r;
    o[i + 3] = 255;
  }
  dctx.putImageData(out, 0, 0);
}

function Billboard({ p, i, card }: { p: Product; i: number; card: [number, number, number] }) {
  const [cy, ch, cw] = card;
  const maxAniso = useThree((s) => s.gl.capabilities.getMaxAnisotropy());
  const print = useMemo(() => {
    const rnd = lcg(23 + i * 7);
    const canvas = drawPrint(p, 1024, Math.round((1024 * ch) / cw), rnd);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(16, maxAniso);
    return { tex, canvas };
  }, [p, i, cw, ch, maxAniso]);

  /* companion gloss map — rebuilt whenever the print repaints */
  const gloss = useMemo(() => {
    const canvas = document.createElement("canvas");
    paintRoughness(print.canvas, canvas);
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = Math.min(16, maxAniso);
    return { tex, canvas };
  }, [print, maxAniso]);

  /* next/font loads async — repaint once the real faces are ready so the
     print never ships in the fallback grotesque. */
  useEffect(() => {
    let dead = false;
    if (typeof document !== "undefined" && document.fonts) {
      document.fonts.ready.then(() => {
        if (dead) return;
        const rnd = lcg(23 + i * 7);
        const fresh = drawPrint(p, print.canvas.width, print.canvas.height, rnd);
        const dctx = print.canvas.getContext("2d")!;
        dctx.clearRect(0, 0, print.canvas.width, print.canvas.height);
        dctx.drawImage(fresh, 0, 0);
        print.tex.needsUpdate = true;
        paintRoughness(print.canvas, gloss.canvas);
        gloss.tex.needsUpdate = true;
      });
    }
    return () => { dead = true; };
  }, [p, i, print, gloss]);

  const geo = useMemo(() => bowedSheetGeometry(cw, ch, 23 + i * 11), [cw, ch, i]);
  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        map: print.tex,
        roughness: 0.9,
        /* §6.1: roughnessMap follows the print — ink pixels 0.61, matte 0.92 */
        roughnessMap: gloss.tex,
        metalness: 0,
        bumpMap: paperTexture(),
        /* §6.1: 0.022 was invisible relief — the wall card read as printed
           plastic. Full grain excursion so the fibre tooth catches the key. */
        bumpScale: 0.38,
        sheen: 0.5,
        sheenRoughness: 0.85,
        sheenColor: new THREE.Color("#f2f4f8"),
        side: THREE.DoubleSide,
      }),
    [print, gloss],
  );
  useEffect(() => () => { geo.dispose(); mat.dispose(); print.tex.dispose(); gloss.tex.dispose(); }, [geo, mat, print, gloss]);

  return (
    <group position={[0, cy, -0.03]}>
      <mesh geometry={geo} material={mat} castShadow={false} receiveShadow />
      {/* amber washi tape spanning the top-left corner — translucent tape is
          a lit physical surface, not unlit basic */}
      <mesh position={[-cw / 2 + 0.28, ch / 2 - 0.1, 0.05]} rotation={[0, 0, Math.PI / 4 + 0.052]}>
        <planeGeometry args={[0.62, 0.155]} />
        <meshPhysicalMaterial color="#f0b45e" transparent opacity={0.6} roughness={0.75} metalness={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/* Hanging tag on a thread per zone. Deterministic side flip by index.
   Tags sit above the text-block top (y>3.7), so no filler ever crosses
   a product text line. */
let _tagMat: THREE.MeshPhysicalMaterial | null = null;
function tagMaterial() {
  /* real paper, not a flat tint: shared fibre bump so the index-card tag
     catches the key light like everything else (§6.1) */
  if (!_tagMat) _tagMat = makePaperMaterial(PALETTE.paperWarm, { roughness: 0.9, bump: 0.4, translucency: 0.25 });
  return _tagMat;
}
function ZoneFill({ i }: { i: number }) {
  const x = zoneX(i);
  const s = i % 2 === 0 ? 1 : -1;
  const tagY = 4.15 + (i % 3) * 0.35;
  return (
    <group>
      {/* hanging tag on a thread */}
      <mesh position={[x + s * (SPACING / 3), tagY, -1.4]} rotation={[0, 0, 0.18 * s]} material={tagMaterial()}>
        <boxGeometry args={[0.6, 0.85, 0.03]} />
      </mesh>
      <mesh position={[x + s * (SPACING / 3), tagY + 0.95, -1.4]}>
        <cylinderGeometry args={[0.015, 0.015, 1.2]} />
        <meshStandardMaterial color={PALETTE.rule} roughness={1} />
      </mesh>
    </group>
  );
}

export function RoomCopy() {
  return (
    <group>
      {STOPS.map((stop, i) => (
        <ZoneFill key={`fill-${stop}`} i={i} />
      ))}

      {/* Stops 2-7 — one product billboard per zone, centred on zoneX on the
          back wall. Block sits above the form's projected silhouette (LAYOUTS),
          so the 3D form at z≈0 never crosses the print at z=-2.8; being centred
          it also never bleeds into the neighbour zone's frame. */}
      {products.map((p, j) => {
        const i = j + 2;
        const { card } = LAYOUTS[p.id] ?? DEFAULT_LAYOUT;
        return (
          <group key={p.id} position={[zoneX(i), 0, -2.8]}>
            <Billboard p={p} i={i} card={card} />
          </group>
        );
      })}
    </group>
  );
}

RoomCopy.displayName = "RoomCopy";
