/* AI campus — shared module context.

   worldAI.ts composes the campus from per-domain modules (halls, racks,
   cooling, power, fiber, life, ops, grounds). Each module owns ONE file,
   receives this context, and returns an AiModule whose apply/tick are
   pure functions of the master timeline t (scrub-safe house rule).

   Ownership map (one senior-expert session per file):
   context.ts = shared infrastructure (no owner edits beyond plumbing),
   halls.ts / racks.ts / cooling.ts / power.ts / fiber.ts / life.ts /
   ops.ts / grounds.ts = one expert each, neuralNet.ts = signals expert. */

import {
  CanvasTexture,
  type Group,
  type MeshPhysicalMaterial,
  type MeshStandardMaterial,
  type Object3D,
  Vector3,
} from "three";
import {
  hash01,
  type SunState,
} from "../theme";

export interface HallSpec {
  x: number; z: number; w: number; d: number; h: number;
  appear: [number, number];
  rackRows: number; rackCols: number;
}

export const HALLS: HallSpec[] = [
  { x: -36, z: -8, w: 32, d: 16, h: 8, appear: [12, 17], rackRows: 5, rackCols: 26 },
  { x: -40, z: 12, w: 24, d: 14, h: 7, appear: [15, 19], rackRows: 4, rackCols: 22 },
  { x: -22, z: 18, w: 18, d: 12, h: 6.5, appear: [17, 21], rackRows: 4, rackCols: 20 },
];

export const ANNEX = { x: -14, z: -18, w: 18, d: 9, appear: [18, 22] };
export const ANNEX_ROWS = 5;
export const ANNEX_COLS = 28;
export const RACK_TOTAL =
  HALLS.reduce((s, h) => s + h.rackRows * h.rackCols, 0) + ANNEX_ROWS * ANNEX_COLS;

/* Fiber/data spine: each hall feeds the central exchange hub. */
export const HUB: Vector3 = new Vector3(2, 0, -2);
export const FIBER_RUNS: Array<[number, number]> = [
  [-20, -8], [-28, 12], [-13, 18], [-14, -18],
];

/* Shared, tracked materials. Module-specific materials stay in the
   modules (tracked through ctx.track). */
export interface AiMaterials {
  wall: MeshStandardMaterial;
  roof: MeshStandardMaterial;
  glass: MeshPhysicalMaterial;
  frame: MeshStandardMaterial;
  slab: MeshStandardMaterial;
  rack: MeshStandardMaterial;
  led: MeshStandardMaterial;
}

export interface AiCtx {
  /* The world group — modules add their sub-groups directly to it. */
  group: Group;
  /* Dispose tracker (StrictMode-safe teardown). */
  track: <T extends { dispose(): void }>(x: T) => T;
  mats: AiMaterials;
  layout: {
    HALLS: HallSpec[];
    ANNEX: { x: number; z: number; w: number; d: number };
    ANNEX_ROWS: number;
    ANNEX_COLS: number;
    RACK_TOTAL: number;
    HUB: Vector3;
    FIBER_RUNS: Array<[number, number]>;
  };
}

export interface AiModule {
  apply(t: number, sun: SunState): void;
  tick(dt: number, t: number): void;
  pickables: Object3D[];
}

/* Seeded LED-dot texture for rack fronts: a grid of cyan/white points at
   varied brightness on near-black — reads as live electronics up close. */
export function rackFaceTexture(): CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 64; cv.height = 128;
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = "#05070a";
  ctx.fillRect(0, 0, 64, 128);
  for (let y = 6; y < 124; y += 7) {
    for (let x = 5; x < 60; x += 9) {
      const h = hash01(x * 131 + y * 17);
      if (h < 0.18) continue;
      const b = 0.35 + h * 0.65;
      ctx.fillStyle = h > 0.86
        ? `rgba(190,240,255,${b})`
        : `rgba(56,189,248,${b * 0.75})`;
      ctx.fillRect(x, y, 3.2, 2.1);
    }
  }
  return new CanvasTexture(cv);
}

/* Monitoring-screen texture for the evaluation phase; redrawn only when
   the shown percentage bucket changes (dirty-check, scrub-safe). */
export function evalScreenTexture(title: string): { tex: CanvasTexture; draw(pct: number): void } {
  const cv = document.createElement("canvas");
  cv.width = 256; cv.height = 160;
  const ctx = cv.getContext("2d")!;
  const tex = new CanvasTexture(cv);
  let lastBucket = -1;
  const draw = (pct: number) => {
    const bucket = Math.floor(pct * 40);
    if (bucket === lastBucket) return;
    lastBucket = bucket;
    ctx.fillStyle = "#04070c";
    ctx.fillRect(0, 0, 256, 160);
    ctx.strokeStyle = "rgba(80,180,220,0.5)";
    ctx.strokeRect(4, 4, 248, 152);
    ctx.fillStyle = "#7dd3fc";
    ctx.font = "600 16px monospace";
    ctx.fillText(title, 18, 34);
    ctx.fillStyle = "#e8f6ff";
    ctx.font = "700 40px monospace";
    ctx.fillText(`${(pct * 100).toFixed(1)}%`, 18, 88);
    /* Progress bar. */
    ctx.fillStyle = "rgba(125,211,252,0.25)";
    ctx.fillRect(18, 112, 220, 12);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(18, 112, 220 * pct, 12);
    /* Fake sparkline (deterministic). */
    ctx.strokeStyle = "rgba(56,189,248,0.8)";
    ctx.beginPath();
    for (let x = 0; x <= 220; x += 4) {
      const h = hash01(x * 7 + Math.floor(pct * 40));
      const y = 145 - h * 18;
      if (x === 0) ctx.moveTo(18 + x, y); else ctx.lineTo(18 + x, y);
    }
    ctx.stroke();
    tex.needsUpdate = true;
  };
  draw(0);
  return { tex, draw };
}
