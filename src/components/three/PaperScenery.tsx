"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { STOPS, zoneX } from "@/lib/journey";
import { PALETTE, makePaperMaterial, makeCutEdgeMaterial, paperTexture, paperRoughnessTexture } from "./materials";

/* Deterministic LCG (seed 11) — every "random" choice in the scenery. */
function lcg(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/* Deckled edge: insert a jittered midpoint on every silhouette segment. */
function deckle(pts: THREE.Vector2[], rng: () => number, amp: number) {
  const out: THREE.Vector2[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    out.push(a);
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const j = (rng() - 0.5) * 2 * amp;
    out.push(new THREE.Vector2((a.x + b.x) / 2 - (dy / len) * j, (a.y + b.y) / 2 + (dx / len) * j));
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/* Flat paper cutout: silhouette closed along y=0, extruded to sheet thickness.
   ExtrudeGeometry groups: 0 = face caps, 1 = cut side edges. */
function cutout(top: THREE.Vector2[], depth: number, rng: () => number, amp: number) {
  const edge = amp > 0 ? deckle(top, rng, amp) : top;
  const pts = [...edge, new THREE.Vector2(top[top.length - 1].x, 0), new THREE.Vector2(top[0].x, 0)];
  return new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth, bevelEnabled: false, steps: 1 });
}

function scallopTop(w: number, bumps: number, base: number, radii?: number[]) {
  const pts: THREE.Vector2[] = [];
  const rs = radii ?? Array.from({ length: bumps }, () => w / (2 * bumps));
  let x = -rs.reduce((a, b) => a + b, 0);
  for (let j = 0; j < bumps; j++) {
    const r = rs[j], cx = x + r;
    for (let k = j === 0 ? 0 : 1; k < 5; k++) {
      const a = Math.PI - (Math.PI * k) / 4;
      pts.push(new THREE.Vector2(cx + r * Math.cos(a), base + r * Math.sin(a)));
    }
    x += 2 * r;
  }
  return pts;
}

/* One origami tent peak: two slopes creased through a jittered mid vertex
   (the fold), two gable ends. 10 triangles, non-indexed, flat-shaded —
   the same folded-paper language as the product forms. */
function pushPeak(out: number[], rng: () => number, cx: number, cz: number, w: number, h: number, d: number) {
  const j = (a: number) => (rng() - 0.5) * a;
  const rl = [cx - w * 0.08 + j(w * 0.1), h, cz - d * 0.06];
  const rr = [cx + w * 0.12 + j(w * 0.1), h * (0.84 + rng() * 0.12), cz + d * 0.05];
  const fl = [cx - w / 2, 0, cz + d / 2], fr = [cx + w / 2, 0, cz + d / 2];
  const bl = [cx - w * 0.42, 0, cz - d / 2], br = [cx + w * 0.44, 0, cz - d / 2];
  const mf = [(fl[0] + fr[0] + rl[0] + rr[0]) / 4 + j(w * 0.08), h * 0.45 + j(h * 0.08), cz + d * 0.12];
  const mb = [(bl[0] + br[0] + rl[0] + rr[0]) / 4 + j(w * 0.08), h * 0.42 + j(h * 0.08), cz - d * 0.12];
  const tri = (a: number[], b: number[], c: number[]) => out.push(...a, ...b, ...c);
  tri(fl, fr, mf); tri(fr, rr, mf); tri(rr, rl, mf); tri(rl, fl, mf); // front slope, 4 facets
  tri(br, bl, mb); tri(bl, rl, mb); tri(rl, rr, mb); tri(rr, br, mb); // back slope
  tri(bl, fl, rl); tri(fr, br, rr); // gables
}

type Cut = { geo: THREE.ExtrudeGeometry; x: number; y: number; z: number; face: THREE.MeshStandardMaterial; edge: THREE.MeshStandardMaterial };
type Cloud = { geo: THREE.ExtrudeGeometry; x: number; y: number; z: number; s: number; phase: number; pair: number };
type Tree = { x: number; z: number; phase: number; tiers: { y: number; r: number; hc: number }[] };
type Sprig = { x: number; y: number; z: number; ry: number; rx: number; rz: number; s: number; h: number };

function build() {
  const rng = lcg(11);
  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(d: T): T => (disposables.push(d), d);

  const mPaper = track(makePaperMaterial(PALETTE.paper));
  const mWarm = track(makePaperMaterial("#1A1E24"));
  const mShade = track(makePaperMaterial("#10141A"));
  /* Floor-only material: finer grain tiling across the 200×74-unit plane. */
  const mFloor = track(makePaperMaterial("#14181E"));
  const fb = track(paperTexture().clone()); fb.repeat.set(40, 13); fb.needsUpdate = true;
  const fr = track(paperRoughnessTexture().clone()); fr.repeat.set(40, 13); fr.needsUpdate = true;
  mFloor.bumpMap = fb; mFloor.roughnessMap = fr;
  const mInk = track(makePaperMaterial(PALETTE.inkSoft));
  const mCarbon = track(makePaperMaterial(PALETTE.carbon));
  const mSage = track(makePaperMaterial(PALETTE.sage, { flat: true }));
  const mCore = track(makePaperMaterial("#f3ecdd")); // white paper core at deckled rims
  const ePaper = track(makeCutEdgeMaterial(PALETTE.paper));
  const eShade = track(makeCutEdgeMaterial(PALETTE.paperShade));
  const eInk = track(makeCutEdgeMaterial(PALETTE.inkSoft));
  const eSage = track(makeCutEdgeMaterial(PALETTE.sage));

  /* Floor runs under the far ranges up to the walk zone: no bare background
     ever shows at the feet, looking down or toward the horizon. */
  const floorGeo = track(new THREE.PlaneGeometry(200, 74));
  floorGeo.rotateX(-Math.PI / 2);

  /* Three shared scalloped cloud silhouettes. */
  const cloudGeos = [0.9, 1.15, 1.4].map((s) =>
    track(cutout(scallopTop(3 * s, 5, 0, [0.42, 0.62, 0.8, 0.66, 0.4].map((r) => r * s)), 0.1, rng, 0.025)),
  );

  const ridges: Cut[] = [], hills: Cut[] = [], treeLines: Cut[] = [], terraces: Cut[] = [];
  const clouds: Cloud[] = [], trees: Tree[] = [];

  for (let i = 0; i < STOPS.length; i++) {
    const cx = zoneX(i);

    /* Far ridge — charcoal/ink cutout, jagged seeded peaks. Low foothills so
       the kraft ranges behind rise above them (warm paper harmony, not a black mass). */
    const rw = 22, rh = 1.1 + rng() * 0.6;
    const ridgeTop: THREE.Vector2[] = [];
    for (let k = 0; k < 13; k++) {
      const x = -rw / 2 + (rw * k) / 12;
      const y = k === 0 || k === 12 ? rh * 0.08 : rh * (0.5 + 0.35 * rng());
      ridgeTop.push(new THREE.Vector2(x, y));
    }
    ridges.push({
      geo: track(cutout(ridgeTop, 0.14, rng, 0.09)),
      x: cx + (rng() - 0.5) * 3, y: 0, z: -7 - (i % 3) * 0.25,
      face: mInk, edge: eInk,
    });

    /* Mid rolling hills. */
    const hw = 21, hh = 1.6 + rng() * 0.8, p1 = rng() * 6.28, p2 = rng() * 6.28;
    const hillTop: THREE.Vector2[] = [];
    for (let k = 0; k < 24; k++) {
      const x = -hw / 2 + (hw * k) / 23;
      hillTop.push(new THREE.Vector2(x, hh * Math.max(0.06, 0.45 + 0.18 * Math.sin(x * 0.45 + p1) + 0.08 * Math.sin(x * 1.1 + p2))));
    }
    hills.push({ geo: track(cutout(hillTop, 0.12, rng, 0.05)), x: cx + (rng() - 0.5) * 2, y: 0, z: -5.2 - (i % 2) * 0.3, face: mShade, edge: eShade });

    /* Scalloped tree-line arc. */
    treeLines.push({
      geo: track(cutout(scallopTop(19, 7, 0.15), 0.1, rng, 0)),
      x: cx + (rng() - 0.5) * 2, y: 0, z: -4.7 - (i % 2) * 0.25, face: mSage, edge: eSage,
    });

    /* Torn terrace sheets — white core peeking at the deckled rims. */
    const tiers: [number, number, number, THREE.MeshStandardMaterial][] = [
      [6.5, 4.2, 0, mWarm], [5.4, 3.4, 0.04, mShade], [4.4, 2.7, 0.08, mPaper],
    ];
    for (const [rx, rz, y, face] of tiers) {
      const pts: THREE.Vector2[] = [];
      for (let k = 0; k < 40; k++) {
        const a = (Math.PI * 2 * k) / 40, j = 1 + (rng() - 0.5) * 0.08;
        pts.push(new THREE.Vector2(Math.cos(a) * rx * j, Math.sin(a) * rz * j));
      }
      const geo = track(new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 0.06, bevelEnabled: false, steps: 1 }));
      geo.rotateX(-Math.PI / 2);
      terraces.push({ geo, x: cx + (rng() - 0.5) * 1.2, y, z: -0.4 + (rng() - 0.5) * 0.8, face, edge: mCore });
    }

    /* Floating clouds: low band behind the hills + high band filling the
       sky overhead (larger, some in shade tone). */
    const nClouds = 3 + (i % 3 === 0 ? 1 : 0);
    for (let c = 0; c < nClouds; c++) {
      const hi = rng() < 0.45;
      clouds.push({
        geo: cloudGeos[Math.floor(rng() * 3)],
        x: cx + (rng() - 0.5) * 13,
        y: hi ? 8.5 + rng() * 6.5 : 5.6 + rng() * 1.8,
        z: hi ? -7 + rng() * 12 : -4.5 - rng() * 1.8,
        s: (hi ? 1.5 : 1.1) + rng() * 0.7, phase: rng() * Math.PI * 2,
        pair: hi && rng() < 0.4 ? 1 : 0,
      });
    }

    /* Faceted paper trees at ±5+ from centre (clear radius kept). */
    const nTrees = 2 + (i % 2 === 0 ? 1 : 0);
    for (let t = 0; t < nTrees; t++) {
      const side = t === 0 ? -1 : t === 1 ? 1 : i % 2 ? -1 : 1;
      const H = 1.7 + rng() * 0.9;
      const tiersT: Tree["tiers"] = [];
      for (let j = 0; j < 3; j++) {
        const hc = H * (0.42 - j * 0.06);
        tiersT.push({ y: 0.32 + j * H * 0.26 + hc / 2, r: (0.62 - j * 0.16) * (H / 2.2), hc });
      }
      trees.push({
        x: cx + side * (5.2 + rng() * 1.4 + (t === 2 ? 1.4 : 0)),
        z: -3.5 + (rng() - 0.5) * 0.8,
        phase: rng() * Math.PI * 2, tiers: tiersT,
      });
    }
  }

  /* Luminous horizon: unlit vertex-gradient sky behind the cyclorama —
     light paper at the horizon, warm kraft above. Dark ridge silhouettes
     read against it; one draw call, no texture, no lighting cost. */
  const skyGeo = track(new THREE.PlaneGeometry(280, 70));
  const skyTop = new THREE.Color("#1A1E24"), skyBot = new THREE.Color("#0E1116");
  const skyPos = skyGeo.attributes.position;
  const skyCols = new Float32Array(skyPos.count * 3);
  const skyC = new THREE.Color();
  for (let i = 0; i < skyPos.count; i++) {
    skyC.copy(skyBot).lerp(skyTop, (skyPos.getY(i) + 35) / 70);
    skyCols[i * 3] = skyC.r; skyCols[i * 3 + 1] = skyC.g; skyCols[i * 3 + 2] = skyC.b;
  }
  skyGeo.setAttribute("color", new THREE.BufferAttribute(skyCols, 3));
  const skyMat = track(new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));

  /* Ephemeral ranges: four receding layers of folded-paper peaks framing the
     valley stage — the bounded execution space. Near kraft-deep folds dissolve
     into light paper haze: work that has already unfolded and gone quiet.
     ~290 triangles total, merged per layer, static — zero per-frame cost. */
  /* Layer heights are tuned to the hero camera's downward pitch: the visible
     backdrop band tops out near world y≈8-10, so every apex sits inside the
     frame with sky above it instead of clipping through the top edge. */
  const ranges = [
    { z: -10, h: [3.4, 4.8], w: [11, 16], d: 5, n: 8, color: "#262C34" },
    { z: -17, h: [4.2, 5.6], w: [15, 21], d: 7, n: 8, color: "#20252D" },
    { z: -26, h: [5.2, 6.8], w: [19, 27], d: 9, n: 7, color: "#1A1F26" },
    { z: -34, h: [7.4, 9.4], w: [22, 30], d: 10, n: 7, color: "#151920" },
    { z: -44, h: [6.0, 7.4], w: [25, 35], d: 11, n: 6, color: "#11151B" },
    { z: -50, h: [9.6, 12.0], w: [28, 36], d: 12, n: 6, color: "#0E1116" },
  ];
  const rangeGeos: { geo: THREE.BufferGeometry; mat: THREE.MeshPhysicalMaterial }[] = [];
  for (const L of ranges) {
    const verts: number[] = [];
    const spacing = 156 / (L.n - 1);
    for (let k = 0; k < L.n; k++) {
      const px = -14 + k * spacing + (rng() - 0.5) * spacing * 0.5;
      const pz = L.z + (rng() - 0.5) * 3;
      pushPeak(verts, rng, px, pz, L.w[0] + rng() * (L.w[1] - L.w[0]), L.h[0] + rng() * (L.h[1] - L.h[0]), L.d);
    }
    const geo = track(new THREE.BufferGeometry());
    geo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    /* Fog is left to the sky/background: these sheets carry their own
       near→far tint, so scene fog would only flatten the layering. */
    const mat = track(makePaperMaterial(L.color, { flat: true }));
    mat.fog = false;
    rangeGeos.push({ geo, mat });
  }

  /* Paper cyclorama: a full-length corrugated backdrop wall standing behind
     the far range. Deterministic vertical fold creases + a gentle bulge give
     the paper its structure; flat shading + grain do the rest. Unfogged so
     it reads as a set wall, not distance haze. */
  const cycGeo = track(new THREE.PlaneGeometry(200, 36, 56, 8));
  {
    const p = cycGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + 64, y = p.getY(i);
      p.setZ(
        i,
        p.getZ(i) +
          Math.sin(x * 0.11) * 0.7 + Math.sin(x * 0.31 + 2) * 0.35 +
          (Math.sin(Math.floor(x / 1.6) * 2.1) * 0.5 + 0.5) * 0.9 +
          Math.sin(Math.floor((y + 18) / 2.6) * 2.7) * 0.28,
      );
      p.setY(i, y + (1 - (y + 18) / 36) * Math.sin(x * 0.07) * 0.6);
    }
    /* Tonal variation: broad warm/shade mottling across the wall so it never
       reads as one flat beige sheet, darkest low between the creases. */
    const cA = new THREE.Color("#1A1E24"), cB = new THREE.Color("#232830"), cT = new THREE.Color();
    const cols = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + 64, y = p.getY(i) + 18;
      const v = 0.5 + 0.32 * Math.sin(x * 0.045 + 1.3) * Math.sin(y * 0.09 + 0.7) + 0.16 * Math.sin(x * 0.13 + y * 0.05);
      cT.copy(cA).lerp(cB, 0.08 + 0.3 * Math.max(0, Math.min(1, v)));
      cols[i * 3] = cT.r; cols[i * 3 + 1] = cT.g; cols[i * 3 + 2] = cT.b;
    }
    cycGeo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    cycGeo.computeVertexNormals();
  }
  const mCyc = track(makePaperMaterial("#1A1E24", { flat: true, roughness: 1, translucency: 0.15 }));
  mCyc.fog = false;
  mCyc.vertexColors = true;

  /* Ground filler: deterministic folded-paper leaves, pebbles and torn
     scraps scattered over the foreground strip in front of every zone
     (z 2.8-8.2 — clear of the z=0 product forms and the z≈-2.6 wall text),
     plus per-zone bunting + tall streamers that fill the upper air.
     All instanced, posed once, zero per-frame cost. */
  const leaves: Sprig[] = [], pebbles: Sprig[] = [], scraps: Sprig[] = [];
  const flags: Sprig[] = [], streamers: Sprig[] = [];
  const planks: Sprig[] = [], wax: Sprig[] = [];
  const skyClouds: Sprig[] = [], birds: Sprig[] = [];
  const threadPts: number[] = [];
  /* Scatter pose helper; minAbs pushes instances clear of the runway centre. */
  const sprig = (cx: number, z0: number, z1: number, s0: number, s1: number, minAbs = 0): Sprig => {
    const side = rng() < 0.5 ? -1 : 1;
    const ax = minAbs > 0 ? side * (minAbs + rng() * (8 - minAbs)) : (rng() - 0.5) * 15;
    return {
      x: cx + ax, y: 0.02, z: z0 + rng() * (z1 - z0),
      ry: rng() * 6.28, rx: (rng() - 0.5) * 0.3, rz: (rng() - 0.5) * 0.3,
      s: s0 + rng() * (s1 - s0), h: 0,
    };
  };
  const plankHalf = (f: number) => (3.4 - f * 1.7) / 2;
  /* Bunting garland: sagging thread + pennants across span, at (yL, zB). */
  const garland = (cx: number, yL: number, zB: number, sag: number, span: number) => {
    let prev: [number, number, number] | null = null;
    for (let k = 0; k <= 7; k++) {
      const f = k / 7;
      const x = cx - span / 2 + f * span;
      const y = yL - Math.sin(f * Math.PI) * sag;
      const z = zB + Math.sin(f * Math.PI) * 0.4;
      if (prev) threadPts.push(prev[0], prev[1], prev[2], x, y, z);
      if (k < 7)
        flags.push({
          x: x + 0.78, y: y - sag * 0.12 - 0.36, z,
          ry: (rng() - 0.5) * 0.9, rx: 0, rz: (rng() - 0.5) * 0.35,
          s: 0.85 + rng() * 0.4, h: 0,
        });
      prev = [x, y, z];
    }
  };
  for (let i = 0; i < STOPS.length; i++) {
    const cx = zoneX(i);
    for (let k = 0; k < 9; k++) leaves.push(sprig(cx, 1.6, 9, 0.16, 0.32, 2.5));
    for (let k = 0; k < 6; k++) pebbles.push(sprig(cx, 1.4, 8.6, 0.12, 0.26, 2.2));
    for (let k = 0; k < 6; k++) scraps.push(sprig(cx, 1.8, 8.8, 0.2, 0.38, 2.4));

    /* Crafted runway: eight folded paper plates narrowing from the camera
       position (z≈8.4) toward the product form (z≈1.5), gently curving so
       the eye follows the line inward. Alternating riser height + tilt read
       as hand-creased steps, not tiles. */
    const ph = rng() * 6.28;
    for (let k = 0; k < 8; k++) {
      const f = k / 7;
      planks.push({
        x: cx + Math.sin(f * 2.6 + ph) * 0.55,
        y: 0.035 + (k % 2) * 0.045, z: 8.4 - f * 6.9,
        ry: (rng() - 0.5) * 0.16,
        rx: (rng() - 0.5) * 0.05 + (k % 2 ? 0.05 : -0.03),
        rz: (rng() - 0.5) * 0.06,
        s: 3.4 - f * 1.7 + rng() * 0.3, h: 0.6 + rng() * 0.5,
      });
      /* Wax seals pressed beside the runway edge, sealing each sheet. */
      if (k % 2 === 1) {
        const side = rng() < 0.5 ? -1 : 1;
        wax.push({
          x: cx + Math.sin(f * 2.6 + ph) * 0.55 + side * (plankHalf(f) + 0.35 + rng() * 0.5),
          y: 0.026, z: 8.4 - f * 6.9 + (rng() - 0.5) * 0.4,
          ry: rng() * 6.28, rx: 0, rz: (rng() - 0.5) * 0.3,
          s: 0.12 + rng() * 0.09, h: 0,
        });
      }
    }

    /* Bunting: one garland across the near foreground, one high and deep in
       the zone — two aerial bands so looking up never hits bare sky. */
    garland(cx, 8.6 + rng() * 1.6, 2.6 + rng() * 2.2, 0.9 + rng() * 0.5, 11);
    garland(cx, 11.5 + rng() * 3.2, -2 - rng() * 4.5, 1.1 + rng() * 0.7, 13);

    /* Tall streamers framing the zone at two heights, well outside the
       product radius. */
    for (const side of [-1, 1]) {
      streamers.push({
        x: cx + side * (5.6 + rng() * 1.2), y: 9 + rng() * 2.5, z: 2 + rng() * 3.5,
        ry: (rng() - 0.5) * 0.8, rx: 0, rz: (rng() - 0.5) * 0.12,
        s: 0.8 + rng() * 0.5, h: 3 + rng() * 2.5,
      });
      streamers.push({
        x: cx + side * (7.2 + rng() * 2.4), y: 11 + rng() * 4, z: -1.5 + rng() * 4,
        ry: (rng() - 0.5) * 0.8, rx: 0, rz: (rng() - 0.5) * 0.1,
        s: 0.7 + rng() * 0.5, h: 3.5 + rng() * 3.5,
      });
    }
  }

  /* Deep sky fill: a far cloud bank spanning the full world width in two
     parallax bands (near z -8..-24 small, far z -30..-52 large), y 6.5-15.5
     so free look-up always finds layered paper air above the ranges.
     Static instances — zero per-frame cost. */
  for (let k = 0; k < 26; k++) {
    const deep = rng() < 0.5;
    const s = deep ? 2.6 + rng() * 2.4 : 1.3 + rng() * 1.4;
    skyClouds.push({
      x: -34 + (336 * k) / 25 + (rng() - 0.5) * 6,
      y: 6.5 + rng() * 9, z: deep ? -30 - rng() * 22 : -8 - rng() * 16,
      ry: (rng() - 0.5) * 0.7, rx: 0, rz: 0, s, h: s,
    });
  }
  /* Distant paper birds drifting across the upper sky for hand-cut life. */
  for (let k = 0; k < 44; k++) {
    birds.push({
      x: -30 + rng() * 190, y: 8 + rng() * 7, z: -46 + rng() * 34,
      ry: (rng() - 0.5) * 1.6, rx: 0, rz: (rng() - 0.5) * 0.5,
      s: 0.28 + rng() * 0.5, h: 0,
    });
  }
  const leafGeo = track(new THREE.BufferGeometry());
  leafGeo.setAttribute("position", new THREE.Float32BufferAttribute([
    -0.5, 0.02, -0.3, -0.5, 0.02, 0.3, 0, 0.3, 0.32,
    -0.5, 0.02, -0.3, 0, 0.3, 0.32, 0, 0.3, -0.32,
    0, 0.3, -0.32, 0, 0.3, 0.32, 0.5, 0.02, 0.3,
    0, 0.3, -0.32, 0.5, 0.02, 0.3, 0.5, 0.02, -0.3,
  ], 3));
  leafGeo.computeVertexNormals();
  const pebbleGeo = track(new THREE.IcosahedronGeometry(1, 0));
  pebbleGeo.scale(1, 0.55, 0.9);
  const scrapGeo = track(cutout([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.15, 0.45), new THREE.Vector2(0.5, 0)], 0.03, rng, 0.04));
  scrapGeo.rotateX(-Math.PI / 2);
  const flagGeo = track(new THREE.PlaneGeometry(0.44, 0.55));
  flagGeo.translate(0, -0.29, 0);
  const streamerGeo = track(new THREE.PlaneGeometry(0.34, 1));
  streamerGeo.translate(0, -0.5, 0);
  const plankGeo = track(new THREE.BoxGeometry(1, 0.07, 1));
  const waxGeo = track(new THREE.CylinderGeometry(1, 1.2, 0.3, 8));
  const birdGeo = track(new THREE.BufferGeometry());
  birdGeo.setAttribute("position", new THREE.Float32BufferAttribute([
    -0.5, 0.18, 0, 0, 0, 0.12, 0, 0, -0.1,
    0, 0, 0.12, 0.5, 0.18, 0, 0, 0, -0.1,
  ], 3));
  birdGeo.computeVertexNormals();
  const mWax = track(makePaperMaterial(PALETTE.redInk, { flat: true }));
  const threadGeo = track(new THREE.BufferGeometry());
  threadGeo.setAttribute("position", new THREE.Float32BufferAttribute(threadPts, 3));
  const mThread = track(new THREE.LineBasicMaterial({ color: PALETTE.rule }));
  const mAsh = track(makePaperMaterial(PALETTE.ash, { flat: true }));

  const coneGeo = track(new THREE.ConeGeometry(1, 1, 5));
  const trunkGeo = track(new THREE.CylinderGeometry(0.06, 0.1, 0.42, 5));
  const dummy = new THREE.Object3D();

  return {
    disposables, dummy, skyGeo, skyMat, rangeGeos, floorGeo, mWarm, mShade, mFloor, eShade, mPaper, ePaper, mSage, eSage, mCarbon,
    ridges, hills, treeLines, terraces, clouds, trees, coneGeo, trunkGeo,
    cycGeo, mCyc, mAsh, mThread, leafGeo, pebbleGeo, scrapGeo, flagGeo, streamerGeo, threadGeo,
    plankGeo, waxGeo, birdGeo, mWax, skyCloudGeo: cloudGeos[1],
    leaves, pebbles, scraps, flags, streamers, planks, wax, skyClouds, birds,
  };
}

type World = ReturnType<typeof build>;

/* Static instance matrices for runway plates — posed once. */
function poseSprigs(w: World, mesh: THREE.InstancedMesh | null, list: Sprig[], tall = false) {
  if (!mesh) return;
  const d = w.dummy;
  list.forEach((o, i) => {
    d.position.set(o.x, o.y, o.z);
    d.rotation.set(o.rx + (tall ? 0 : Math.sin(i * 2.4) * 0.04), o.ry, o.rz);
    d.scale.set(o.s, tall ? o.h : o.s, o.s);
    d.updateMatrix();
    mesh.setMatrixAt(i, d.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
}

export function PaperScenery() {
  /* SSR guard: paperTexture() needs document; build on client only. */
  const world = useMemo(() => (typeof document === "undefined" ? null : build()), []);
  const plankRef = useRef<THREE.InstancedMesh | null>(null);

  useEffect(() => {
    if (!world) return;
    poseSprigs(world, plankRef.current, world.planks, true);
    return () => world.disposables.forEach((d) => d.dispose());
  }, [world]);

  if (!world) return <group />;
  const w = world;

  return (
    <group>
      {/* Gradient sky behind the far range — unfogged horizon glow. */}
      <mesh geometry={w.skyGeo} material={w.skyMat} position={[64, 22, -70]} />
      {/* Receding origami ranges — backdrop only, no shadow-pass cost. */}
      {w.rangeGeos.map((r, i) => (
        <mesh key={`m${i}`} geometry={r.geo} material={r.mat} />
      ))}
      {/* Paper cyclorama behind the far ranges — the textured sky wall. */}
      <mesh geometry={w.cycGeo} material={w.mCyc} position={[64, 17, -56]} />
      {/* Floor: the valley plane the ranges stand behind, up to the walk zone. */}
      <mesh geometry={w.floorGeo} material={w.mFloor} position={[64, -0.02, -21]} receiveShadow />

      {w.ridges.map((c, i) => (
        <mesh key={`r${i}`} geometry={c.geo} material={[c.face, c.edge]} position={[c.x, 0, c.z]} castShadow receiveShadow />
      ))}
      {w.hills.map((c, i) => (
        <mesh key={`h${i}`} geometry={c.geo} material={[c.face, c.edge]} position={[c.x, 0, c.z]} castShadow receiveShadow />
      ))}
      {w.terraces.map((c, i) => (
        <mesh key={`g${i}`} geometry={c.geo} material={[c.face, c.edge]} position={[c.x, c.y, c.z]} castShadow receiveShadow />
      ))}

      {/* Crafted runway: folded paper plates leading the eye from the camera
          line into each product form. */}
      <instancedMesh ref={plankRef} args={[w.plankGeo, w.mPaper, w.planks.length]} frustumCulled={false} castShadow receiveShadow />
    </group>
  );
}