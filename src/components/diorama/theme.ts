/* THE FUTURE OF TECHNOLOGY — AI & QUANTUM COMPUTING
   Shared palette, seeded random and small math helpers.

   Design contract (mirrors the house discipline of foldStage):
   - Every animated quantity is a pure, deterministic function of the
     timeline t (seconds, 0…60 build) — the timeline is fully scrub-safe.
   - Time-based flicker uses seeded hash noise, never Math.random(), so
     scrubbing back reproduces the exact same frame.
   - Nothing here touches the DOM at import time; worlds return groups +
     apply(t) and are built inside the client effect. */

import {
  CanvasTexture,
  type Group,
  type Material,
  type Mesh,
  type Object3D,
  type Texture,
} from "three";

export const PALETTE = {
  void: 0x04060a,
  /* AI world — blue, cyan, subtle violet. */
  aiCyan: 0x22d3ee,
  aiBlue: 0x3b82f6,
  aiViolet: 0x8b5cf6,
  aiDeep: 0x0b1a2e,
  /* Quantum world — turquoise, silver, violet, gold hardware. */
  qTurquoise: 0x2dd4bf,
  qSilver: 0xc7d2de,
  qViolet: 0xa78bfa,
  qGold: 0xcaa64b,
  qDeep: 0x0a1a1c,
  /* Shared architecture. */
  stoneDark: 0x1a1d22,
  stoneMid: 0x24282f,
  concrete: 0x2e333b,
  soil: 0x15161a,
  asphalt: 0x101216,
  steel: 0x9aa4ae,
  titanium: 0x8d949c,
  glassTint: 0x0e1b26,
  /* Hybrid bridge. */
  bridge: 0x5eead4,
  bridgeCyan: 0x60a5fa,
};

export interface SunState {
  /* 0…1 through one day/night cycle. */
  dayT: number;
  /* 0…1: raw daylight / raw night intensity (twilight = both partial). */
  day: number;
  night: number;
}

export interface World {
  group: Group;
  /* Set every animated quantity as a function of build time t (0…60). */
  apply(t: number, sun: SunState): void;
  /* Per-frame animation that rides WITH t deterministically (robots, fans,
     pulses) — implemented as f(t), so scrubbing back replays identically. */
  tick(dt: number, t: number): void;
  pickables: Object3D[];
  dispose(): void;
}

export interface InfoEntry {
  id: string;
  title: string;
  /* WHAT IT IS: what the visitor is looking at. */
  body: string;
  /* WHAT IT DOES: the element's job, one or two plain sentences. */
  task?: string;
  /* HOW IT CONNECTS: relation to the other components. */
  relates?: string;
}

/* Deterministic 32-bit hash → [0,1). Same seed, same value, forever. */
export function hash01(n: number): number {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/* Smooth value noise for flicker: two hash layers, cosine-smoothed. */
export function flicker(seed: number, t: number): number {
  const k = t * 2.4;
  const i = Math.floor(k);
  const f = k - i;
  const a = hash01(seed * 7919 + i);
  const b = hash01(seed * 7919 + i + 1);
  const u = (1 - Math.cos(f * Math.PI)) / 2;
  return a + (b - a) * u;
}

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/* Linear ramp inside [a,b], clamped — the scrub-safe primitive. */
export function ramp(t: number, a: number, b: number): number {
  if (b <= a) return t >= b ? 1 : 0;
  return clamp01((t - a) / (b - a));
}

/* easeInOutCubic for pops and camera moves. */
export function easeInOut(x: number): number {
  const c = clamp01(x);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

/* Overshoot settle for building pops: 0→1 with a gentle ~6% overshoot. */
export function popEase(x: number): number {
  const c = clamp01(x);
  const p = 1 - Math.pow(1 - c, 3);
  return p + Math.sin(c * Math.PI) * 0.06 * (1 - c);
}

export function disposeTree(root: Object3D): void {
  root.traverse((obj) => {
    const mesh = obj as Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
    const mat = mesh.material as Material | Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((m) => disposeMaterial(m));
    else if (mat) disposeMaterial(mat);
  });
}

function disposeMaterial(m: Material): void {
  const anyMat = m as unknown as { map?: Texture; emissiveMap?: Texture };
  if (anyMat.map) anyMat.map.dispose();
  if (anyMat.emissiveMap) anyMat.emissiveMap.dispose();
  m.dispose();
}

/* Radial sprite texture for point clouds (neural nodes, data pulses). */
export function glowSprite(inner: string, outer: string, size = 64): CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = size;
  cv.height = size;
  const ctx = cv.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.4, outer);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new CanvasTexture(cv);
}
