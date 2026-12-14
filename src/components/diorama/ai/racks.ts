/* AI campus module: the GPU rack fleet (PHASE 4) — dressed as a walkable
   data center.

   Fleet contract (unchanged): RACK_TOTAL spots, rack/face geometry and the
   landing window ramp(t, 22, 31) keep parity with the pre-split monolith;
   bodies/faces/blinks stay DIRECT children of the world group so the
   engine's depth-2 traverse flags them as shadow casters.

   Around the fleet the hall interiors are dressed, all of it instanced:
   - raised-floor plinths under every row, cold-aisle grilles on even rows
     (ventilation directionality),
   - ladder cable trays above the rows with per-rack drop cables and one
     floor riser per row,
   - emergency power units (PPU) with status LEDs at the row ends,
   - sprinkler/FM200 suppression lines under the hall ceilings,
   - service carts rolling the aisles (pure f(t) in tick) during the
     installation phase and a late maintenance round,
   - two delivery pallets in the hall-0 front strip during installation.
   Rear rows use a darker body material and lean on the dimmer LED face
   variants, staging depth inside the halls.

   Scrub safety: every animated quantity is a pure function of the master
   timeline t — seeded hash01/flicker only, never Math.random. Static
   instance matrices are baked once; bounding spheres are computed from the
   full instance set so count-gated reveals never break culling. */

import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  InstancedMesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
} from "three";
import { easeInOut, flicker, hash01, popEase, ramp, type SunState } from "../theme";
import {
  ANNEX,
  ANNEX_COLS,
  ANNEX_ROWS,
  HALLS,
  RACK_TOTAL,
  type AiCtx,
  type AiModule,
} from "./context";

const BLINKS = 110;

/* Aisle geometry of one rack row: where its floor strip sits, how wide it
   is, and the global index of its first rack (the reveal gate). */
interface RowInfo {
  first: number;
  x0: number;
  x1: number;
  z: number;
  aisleZ: number;
  aisleW: number;
  cold: boolean;
}

/* LED-face variants: the dense activity texture stays on the shared
   composer material; sparse and idle fronts get their own canvases so
   rows read individually instead of as one wallpaper. */
function sparseFaceTexture(): CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 64; cv.height = 128;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#05070a";
  g.fillRect(0, 0, 64, 128);
  for (let y = 6; y < 124; y += 7) {
    for (let x = 5; x < 60; x += 9) {
      const h = hash01(x * 57 + y * 29 + 11);
      if (h < 0.6) continue;
      const b = 0.3 + h * 0.5;
      g.fillStyle = h > 0.94
        ? `rgba(255,196,130,${b})`
        : `rgba(56,189,248,${b})`;
      g.fillRect(x, y, 3.2, 2.1);
    }
  }
  /* One link bar with a few solid ports. */
  g.fillStyle = "rgba(125,211,252,0.5)";
  g.fillRect(8, 40, 46, 2);
  for (let p = 0; p < 4; p += 1) {
    g.fillStyle = hash01(p * 41 + 5) > 0.4
      ? "rgba(190,240,255,0.9)"
      : "rgba(56,189,248,0.6)";
    g.fillRect(10 + p * 11, 37, 5, 8);
  }
  return new CanvasTexture(cv);
}

/* Idle face: near-dark front with a standby cluster — powered, not busy. */
function idleFaceTexture(): CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 64; cv.height = 128;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#04060a";
  g.fillRect(0, 0, 64, 128);
  for (let i = 0; i < 9; i += 1) {
    const x = 6 + Math.floor(hash01(i * 13 + 71) * 52);
    const y = 10 + Math.floor(hash01(i * 31 + 17) * 106);
    g.fillStyle = `rgba(56,189,248,${0.14 + hash01(i * 7 + 3) * 0.18})`;
    g.fillRect(x, y, 3.2, 2.1);
  }
  g.fillStyle = "rgba(110,231,183,0.5)";
  g.fillRect(8, 10, 3, 3);
  g.fillStyle = "rgba(110,231,183,0.28)";
  g.fillRect(14, 10, 3, 3);
  return new CanvasTexture(cv);
}

/* Cold-aisle grille: dark slatted tile; the seams carry a faint cyan
   emissive map for the night glow (albedo stays dark). */
function grilleTextures(): { map: CanvasTexture; glow: CanvasTexture } {
  const mapCv = document.createElement("canvas");
  const glowCv = document.createElement("canvas");
  mapCv.width = 64; mapCv.height = 64;
  glowCv.width = 64; glowCv.height = 64;
  const m = mapCv.getContext("2d")!;
  const e = glowCv.getContext("2d")!;
  m.fillStyle = "#0b0e11"; m.fillRect(0, 0, 64, 64);
  e.fillStyle = "#000000"; e.fillRect(0, 0, 64, 64);
  for (let y = 2; y < 62; y += 8) {
    m.fillStyle = "#181e24"; m.fillRect(0, y, 64, 5);
    m.fillStyle = "#242c34"; m.fillRect(0, y, 64, 1);
    e.fillStyle = "#3ba7c9"; e.fillRect(0, y + 5, 64, 2);
  }
  return { map: new CanvasTexture(mapCv), glow: new CanvasTexture(glowCv) };
}

/* Ascending-index count below a limit (binary search over the baked
   partition lists — turns the global landing count into per-mesh counts). */
function countBelow(sorted: number[], limit: number): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] < limit) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export function buildRacks(ctx: AiCtx): AiModule {
  const { group, track, mats } = ctx;
  const dummy = new Object3D();
  const tmpColor = new Color();

  /* ---------- fleet layout (unchanged spot contract) ---------- */
  const rackSpots: Array<{ x: number; y: number; z: number; ry: number }> = [];
  const rows: RowInfo[] = [];
  const rowRear: boolean[] = [];
  const hallFirstRow: number[] = [];
  for (const H of HALLS) {
    const stepX = (H.w - 4) / Math.max(1, H.rackCols - 1);
    const stepZ = (H.d - 4.4) / Math.max(1, H.rackRows - 1);
    for (let r = 0; r < H.rackRows; r += 1) {
      if (r === 0) hallFirstRow.push(rackSpots.length);
      const z = H.z - H.d / 2 + 2.6 + r * stepZ;
      const x0 = H.x - H.w / 2 + 2;
      const x1 = x0 + (H.rackCols - 1) * stepX;
      const first = rackSpots.length;
      for (let c = 0; c < H.rackCols; c += 1) {
        rackSpots.push({ x: x0 + c * stepX, y: 1.55, z, ry: 0 });
      }
      /* Floor strip in front of the row: the gap to the next row, or the
         walkway to the glass front for the last row. */
      const gapAhead = r < H.rackRows - 1
        ? stepZ - 0.75
        : H.z + H.d / 2 - 0.35 - (z + 0.375) - 0.35;
      const aisleW = Math.min(1.6, Math.max(0.5, gapAhead - 0.5));
      rows.push({
        first, x0, x1, z,
        aisleZ: z + 0.625 + aisleW / 2,
        aisleW,
        cold: r % 2 === 0,
      });
      rowRear.push(r * 2 < H.rackRows);
    }
  }
  const annexStepX = (ANNEX.w - 3) / (ANNEX_COLS - 1);
  const annexStepZ = (ANNEX.d - 2.6) / (ANNEX_ROWS - 1);
  for (let r = 0; r < ANNEX_ROWS; r += 1) {
    const z = ANNEX.z - ANNEX.d / 2 + 1.6 + r * annexStepZ;
    const x0 = ANNEX.x - ANNEX.w / 2 + 1.6;
    const x1 = x0 + (ANNEX_COLS - 1) * annexStepX;
    const first = rackSpots.length;
    for (let c = 0; c < ANNEX_COLS; c += 1) {
      rackSpots.push({ x: x0 + c * annexStepX, y: 1.55, z, ry: 0 });
    }
    const gapAhead = r < ANNEX_ROWS - 1
      ? annexStepZ - 0.75
      : ANNEX.z + ANNEX.d / 2 - (z + 0.375) - 0.35;
    const aisleW = Math.min(1.6, Math.max(0.5, gapAhead - 0.5));
    rows.push({
      first, x0, x1, z,
      aisleZ: z + 0.625 + aisleW / 2,
      aisleW,
      cold: r % 2 === 0,
    });
    rowRear.push(r * 2 < ANNEX_ROWS);
  }
  const rowGates = rows.map((row) => row.first);
  const coldRows = rows.map((row, k) => (row.cold ? k : -1)).filter((k) => k >= 0);

  /* Body + face partitions: rear rows ride a darker body material and lean
     on the dimmer face variants; front rows stay on the shared materials. */
  const frontIdx: number[] = [];
  const rearIdx: number[] = [];
  const faceDense: number[] = [];
  const faceSparse: number[] = [];
  const faceIdle: number[] = [];
  let rowCursor = 0;
  for (let i = 0; i < rackSpots.length; i += 1) {
    while (rowCursor + 1 < rows.length && rows[rowCursor + 1].first <= i) rowCursor += 1;
    const rear = rowRear[rowCursor];
    (rear ? rearIdx : frontIdx).push(i);
    const h = hash01(i * 13 + 5);
    if (rear) {
      if (h < 0.55) faceIdle.push(i);
      else if (h < 0.85) faceSparse.push(i);
      else faceDense.push(i);
    } else {
      if (h < 0.12) faceIdle.push(i);
      else if (h < 0.42) faceSparse.push(i);
      else faceDense.push(i);
    }
  }

  /* ---------- geometry (shared unit shapes, scaled per instance) ---------- */
  const rackGeo = track(new BoxGeometry(0.55, 2.2, 0.75));
  const faceGeo = track(new PlaneGeometry(0.5, 2.05));
  const unitBox = track(new BoxGeometry(1, 1, 1));
  const grilleGeo = track(new PlaneGeometry(1, 1));
  grilleGeo.rotateX(-Math.PI / 2);
  const cableGeo = track(new CylinderGeometry(0.5, 0.5, 1, 6));
  cableGeo.translate(0, -0.5, 0); /* hangs from its top end */
  const bundleGeo = track(new CylinderGeometry(0.5, 0.5, 1, 7));
  bundleGeo.rotateZ(Math.PI / 2); /* runs along x */
  const pipeGeo = track(new CylinderGeometry(0.5, 0.5, 1, 7));
  pipeGeo.rotateZ(Math.PI / 2);
  const headGeo = track(new CylinderGeometry(0.028, 0.082, 0.15, 6));
  const wheelGeo = track(new CylinderGeometry(0.065, 0.065, 0.045, 10));
  wheelGeo.rotateZ(Math.PI / 2); /* axle along z, rolls along x */

  /* ---------- materials (module-owned, all dark albedo) ---------- */
  const rackDarkMat = track(new MeshStandardMaterial({
    color: 0x0d0f13, roughness: 0.55, metalness: 0.62,
  }));
  const sparseTex = track(sparseFaceTexture());
  const idleTex = track(idleFaceTexture());
  const mkLedMat = (tex: CanvasTexture) => track(new MeshStandardMaterial({
    color: 0x0a0d12, emissive: 0xffffff, emissiveIntensity: 0.85,
    emissiveMap: tex, map: tex, roughness: 0.4, metalness: 0.3,
  }));
  const sparseLedMat = mkLedMat(sparseTex);
  const idleLedMat = mkLedMat(idleTex);
  const plinthMat = track(new MeshStandardMaterial({
    color: 0x0a0c0f, roughness: 0.7, metalness: 0.35,
  }));
  const grilleTex = grilleTextures();
  track(grilleTex.map);
  track(grilleTex.glow);
  const grilleMat = track(new MeshStandardMaterial({
    color: 0x11151a, map: grilleTex.map, roughness: 0.55, metalness: 0.5,
    emissive: 0x8fdcf0, emissiveIntensity: 0, emissiveMap: grilleTex.glow,
  }));
  const trayMat = track(new MeshStandardMaterial({
    color: 0x1d2229, roughness: 0.58, metalness: 0.55,
  }));
  const cableMat = track(new MeshStandardMaterial({
    color: 0x171b20, roughness: 0.6, metalness: 0.3,
  }));
  const bundleMat = track(new MeshStandardMaterial({
    color: 0xffffff, roughness: 0.6, metalness: 0.25,
  }));
  const ppuMat = track(new MeshStandardMaterial({
    color: 0x141920, roughness: 0.5, metalness: 0.6,
  }));
  const ppuOnMat = track(new MeshStandardMaterial({
    color: 0x060906, emissive: 0x2fd98a, emissiveIntensity: 0,
    roughness: 0.4, metalness: 0.2,
  }));
  const ppuWarnMat = track(new MeshStandardMaterial({
    color: 0x090604, emissive: 0xd99a3c, emissiveIntensity: 0,
    roughness: 0.4, metalness: 0.2,
  }));
  const pipeMat = track(new MeshStandardMaterial({
    color: 0x1f252c, roughness: 0.45, metalness: 0.7,
  }));
  const headMat = track(new MeshStandardMaterial({
    color: 0x3c2226, roughness: 0.5, metalness: 0.35,
  }));
  const cartMat = track(new MeshStandardMaterial({
    color: 0x262c33, roughness: 0.5, metalness: 0.55,
  }));
  const crateMat = track(new MeshStandardMaterial({
    color: 0x31383f, roughness: 0.6, metalness: 0.35,
  }));
  const wheelMat = track(new MeshStandardMaterial({
    color: 0x121519, roughness: 0.85, metalness: 0.2,
  }));
  const palletMat = track(new MeshStandardMaterial({
    color: 0x3a2f22, roughness: 0.8, metalness: 0.1,
  }));

  /* Bake static instance matrices, cache the full-extent bounding sphere
     (so count-gated reveals never cull wrongly), hide until apply, then
     hang the mesh DIRECTLY on the world group (depth-2 shadow parity). */
  const bakeMesh = (mesh: InstancedMesh) => {
    mesh.computeBoundingSphere();
    mesh.count = 0;
    group.add(mesh);
  };
  const placeAtSpot = (mesh: InstancedMesh, list: number[], dz: number) => {
    list.forEach((gi, k) => {
      const s = rackSpots[gi];
      dummy.position.set(s.x, s.y, s.z + dz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(k, dummy.matrix);
    });
  };

  /* ---------- rack bodies (front rows shared mat, rear rows darker) ---------- */
  const bodiesFront = new InstancedMesh(rackGeo, mats.rack, frontIdx.length);
  const bodiesRear = new InstancedMesh(rackGeo, rackDarkMat, rearIdx.length);
  placeAtSpot(bodiesFront, frontIdx, 0);
  placeAtSpot(bodiesRear, rearIdx, 0);
  bakeMesh(bodiesFront);
  bakeMesh(bodiesRear);

  /* ---------- LED faces: dense / sparse / idle variants ---------- */
  const facesDense = new InstancedMesh(faceGeo, mats.led, faceDense.length);
  const facesSparse = new InstancedMesh(faceGeo, sparseLedMat, faceSparse.length);
  const facesIdle = new InstancedMesh(faceGeo, idleLedMat, faceIdle.length);
  placeAtSpot(facesDense, faceDense, 0.39);
  placeAtSpot(facesSparse, faceSparse, 0.39);
  placeAtSpot(facesIdle, faceIdle, 0.39);
  bakeMesh(facesDense);
  bakeMesh(facesSparse);
  bakeMesh(facesIdle);

  /* ---------- raised-floor plinths under every row ---------- */
  const plinths = new InstancedMesh(unitBox, plinthMat, rows.length);
  rows.forEach((row, k) => {
    dummy.position.set((row.x0 + row.x1) / 2, 0.49, row.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(row.x1 - row.x0 + 0.55, 0.12, 1.18);
    dummy.updateMatrix();
    plinths.setMatrixAt(k, dummy.matrix);
  });
  bakeMesh(plinths);

  /* ---------- cold-aisle grilles (even rows): airflow directionality ---------- */
  const grilles = new InstancedMesh(grilleGeo, grilleMat, coldRows.length);
  coldRows.forEach((rk, k) => {
    const row = rows[rk];
    dummy.position.set((row.x0 + row.x1) / 2, 0.445, row.aisleZ);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(row.x1 - row.x0 + 0.3, 1, row.aisleW);
    dummy.updateMatrix();
    grilles.setMatrixAt(k, dummy.matrix);
  });
  bakeMesh(grilles);

  /* ---------- ladder cable trays above the rows ---------- */
  const rails = new InstancedMesh(unitBox, trayMat, rows.length * 2);
  const rungPos: Array<{ x: number; z: number }> = [];
  const rowRungPrefix: number[] = [0];
  rows.forEach((row, k) => {
    const span = row.x1 - row.x0;
    for (const side of [-1, 1]) {
      dummy.position.set((row.x0 + row.x1) / 2, 3.02, row.z + side * 0.3);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(span + 1.4, 0.07, 0.07);
      dummy.updateMatrix();
      rails.setMatrixAt(k * 2 + (side === -1 ? 0 : 1), dummy.matrix);
    }
    for (let x = row.x0 - 0.4; x <= row.x1 + 0.4; x += 1.15) {
      rungPos.push({ x, z: row.z });
    }
    rowRungPrefix.push(rungPos.length);
  });
  const rungs = new InstancedMesh(unitBox, trayMat, rungPos.length);
  rungPos.forEach((p, k) => {
    dummy.position.set(p.x, 2.99, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(0.07, 0.045, 0.66);
    dummy.updateMatrix();
    rungs.setMatrixAt(k, dummy.matrix);
  });
  bakeMesh(rails);
  bakeMesh(rungs);

  /* ---------- drop cables per rack + one floor riser per row ---------- */
  const cables = new InstancedMesh(cableGeo, cableMat, RACK_TOTAL + rows.length);
  rackSpots.forEach((s, gi) => {
    dummy.position.set(s.x, 3.02, s.z - 0.2);
    dummy.rotation.set(0, 0, (hash01(gi * 11 + 2) - 0.5) * 0.12);
    dummy.scale.set(0.07, 0.5 + hash01(gi * 23 + 5) * 0.12, 0.07);
    dummy.updateMatrix();
    cables.setMatrixAt(gi, dummy.matrix);
  });
  rows.forEach((row, k) => {
    dummy.position.set(row.x1 + 0.75, 3.02, row.z + 0.18);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(0.09, 2.59, 0.09);
    dummy.updateMatrix();
    cables.setMatrixAt(RACK_TOTAL + k, dummy.matrix);
  });
  bakeMesh(cables);

  /* ---------- cable bundles lying on the trays (per-instance tint) ---------- */
  const bundlePalette = [0x16323f, 0x241f38, 0x2e343b];
  const bundles = new InstancedMesh(bundleGeo, bundleMat, rows.length);
  rows.forEach((row, k) => {
    dummy.position.set((row.x0 + row.x1) / 2, 3.13, row.z + 0.14);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set((row.x1 - row.x0) * 0.96, 0.13, 0.13);
    dummy.updateMatrix();
    bundles.setMatrixAt(k, dummy.matrix);
    bundles.setColorAt(k, tmpColor.setHex(bundlePalette[Math.floor(hash01(row.first * 7 + 3) * 3)]));
  });
  if (bundles.instanceColor) bundles.instanceColor.needsUpdate = true;
  bakeMesh(bundles);

  /* ---------- emergency power units (PPU) at the row ends ---------- */
  const ppus = new InstancedMesh(unitBox, ppuMat, rows.length * 2);
  const greenRows: number[] = [];
  const amberRows: number[] = [];
  rows.forEach((_row, k) => {
    (hash01(k * 17 + 3) < 0.15 ? amberRows : greenRows).push(k);
    const px = rows[k].x1 + 1.15;
    dummy.rotation.set(0, 0, 0);
    dummy.position.set(px, 1.18, rows[k].z);
    dummy.scale.set(0.72, 1.5, 0.85);
    dummy.updateMatrix();
    ppus.setMatrixAt(k * 2, dummy.matrix);
    dummy.position.set(px, 1.97, rows[k].z);
    dummy.scale.set(0.78, 0.09, 0.91);
    dummy.updateMatrix();
    ppus.setMatrixAt(k * 2 + 1, dummy.matrix);
  });
  bakeMesh(ppus);
  const ppuLedGeo = track(new PlaneGeometry(0.5, 0.09));
  const ppuLeds = new InstancedMesh(ppuLedGeo, ppuOnMat, greenRows.length);
  const ppuWarnLeds = new InstancedMesh(ppuLedGeo, ppuWarnMat, amberRows.length);
  const placePpuLed = (mesh: InstancedMesh, list: number[]) => {
    list.forEach((rk, k) => {
      dummy.position.set(rows[rk].x1 + 1.15, 1.55, rows[rk].z + 0.436);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(k, dummy.matrix);
    });
  };
  placePpuLed(ppuLeds, greenRows);
  placePpuLed(ppuWarnLeds, amberRows);
  bakeMesh(ppuLeds);
  bakeMesh(ppuWarnLeds);

  /* ---------- sprinkler / FM200 lines under the hall ceilings ---------- */
  const lines: Array<{
    x: number; y: number; z: number; len: number;
    gate: number; heads: number; hx0: number; hxStep: number;
  }> = [];
  HALLS.forEach((H, hi) => {
    const n = Math.max(2, Math.round((H.d - 4.4) / 3.4));
    const z0 = H.z - H.d / 2 + 2.6;
    const z1 = H.z + H.d / 2 - 2.6;
    for (let l = 0; l < n; l += 1) {
      const heads = Math.max(3, Math.round((H.w - 8) / 3.4));
      lines.push({
        x: H.x,
        y: H.h - 2.3, /* 2.3 u below the ceiling — survives interior culling */
        z: z0 + (l * (z1 - z0)) / Math.max(1, n - 1),
        len: H.w - 3,
        gate: hallFirstRow[hi],
        heads,
        hx0: H.x - (H.w - 8) / 2,
        hxStep: (H.w - 8) / Math.max(1, heads - 1),
      });
    }
  });
  const lineGates = lines.map((ln) => ln.gate);
  const pipes = new InstancedMesh(pipeGeo, pipeMat, lines.length);
  lines.forEach((ln, k) => {
    dummy.position.set(ln.x, ln.y, ln.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(ln.len, 0.1, 0.1);
    dummy.updateMatrix();
    pipes.setMatrixAt(k, dummy.matrix);
  });
  bakeMesh(pipes);
  const headPos: Array<{ x: number; y: number; z: number }> = [];
  const headLinePrefix: number[] = [0];
  lines.forEach((ln) => {
    for (let h = 0; h < ln.heads; h += 1) {
      headPos.push({ x: ln.hx0 + h * ln.hxStep, y: ln.y - 0.14, z: ln.z });
    }
    headLinePrefix.push(headPos.length);
  });
  const heads = new InstancedMesh(headGeo, headMat, headPos.length);
  headPos.forEach((p, k) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    heads.setMatrixAt(k, dummy.matrix);
  });
  bakeMesh(heads);

  /* ---------- service carts (moved by tick, pure f(t)) ---------- */
  const annexBaseRow = HALLS[0].rackRows + HALLS[1].rackRows + HALLS[2].rackRows;
  const cartDefs = ([
    [1, 24.5, 30.5], /* install crew, hall 0 */
    [HALLS[0].rackRows + 1, 25.5, 31.5], /* install crew, hall 1 */
    [annexBaseRow + 1, 26.5, 32.5], /* install crew, annex */
    [annexBaseRow + 3, 46.5, 53.5], /* maintenance round, annex */
    [HALLS[0].rackRows + HALLS[1].rackRows + 1, 49.5, 56], /* maintenance, hall 2 */
  ] as Array<[number, number, number]>)
    .filter(([ri]) => ri < rows.length)
    .map(([ri, w0, w1]) => ({
      row: rows[ri], w0, w1,
      xa: rows[ri].x0 + 0.9,
      xb: rows[ri].x1 - 0.9,
    }));
  const CARTS = cartDefs.length;
  const cartDecks = new InstancedMesh(unitBox, cartMat, CARTS);
  const cartCrates = new InstancedMesh(unitBox, crateMat, CARTS * 2);
  const cartWheels = new InstancedMesh(wheelGeo, wheelMat, CARTS * 4);
  /* Cart instances move every tick — skip frustum culling (their bounding
     sphere would go stale) and hide via zero scale when out of window. */
  cartDecks.frustumCulled = false;
  cartCrates.frustumCulled = false;
  cartWheels.frustumCulled = false;
  dummy.rotation.set(0, 0, 0);
  dummy.scale.set(0, 0, 0);
  dummy.position.set(0, 0, 0);
  dummy.updateMatrix();
  for (let i = 0; i < CARTS; i += 1) {
    cartDecks.setMatrixAt(i, dummy.matrix);
    cartCrates.setMatrixAt(i * 2, dummy.matrix);
    cartCrates.setMatrixAt(i * 2 + 1, dummy.matrix);
    for (let w = 0; w < 4; w += 1) cartWheels.setMatrixAt(i * 4 + w, dummy.matrix);
  }
  group.add(cartDecks, cartCrates, cartWheels);

  /* ---------- delivery pallets in the hall-0 front strip ---------- */
  const pallets = new InstancedMesh(unitBox, palletMat, 2);
  const palletCrates = new InstancedMesh(unitBox, crateMat, 3);
  const placeUnit = (mesh: InstancedMesh, k: number, px: number, py: number, pz: number, sx: number, sy: number, sz: number) => {
    dummy.position.set(px, py, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    mesh.setMatrixAt(k, dummy.matrix);
  };
  placeUnit(pallets, 0, -47, 0.475, -0.95, 0.95, 0.09, 0.7);
  placeUnit(pallets, 1, -24.5, 0.475, -0.95, 0.95, 0.09, 0.7);
  placeUnit(palletCrates, 0, -47, 0.77, -0.95, 0.6, 0.5, 0.5);
  placeUnit(palletCrates, 1, -24.5, 0.755, -0.95, 0.55, 0.45, 0.46);
  placeUnit(palletCrates, 2, -46.1, 0.58, -0.95, 0.38, 0.3, 0.42);
  bakeMesh(pallets);
  bakeMesh(palletCrates);

  /* ---------- activity blinks (sparse additive layer, deterministic) ---------- */
  const blinkGeo = track(new PlaneGeometry(0.34, 0.22));
  const blinkMat = track(new MeshBasicMaterial({
    color: 0xffffff, blending: AdditiveBlending, transparent: true, depthWrite: false,
  }));
  const blinks = new InstancedMesh(blinkGeo, blinkMat, BLINKS);
  const blinkSpot: number[] = [];
  for (let i = 0; i < BLINKS; i += 1) {
    blinkSpot.push(Math.floor(hash01(i * 31 + 9) * RACK_TOTAL));
    blinks.setColorAt(i, tmpColor.setHex(hash01(i * 53 + 7) < 0.18 ? 0xffc790 : 0x9be8ff));
  }
  if (blinks.instanceColor) blinks.instanceColor.needsUpdate = true;
  group.add(blinks);
  blinks.count = 0;

  /* Flat emissive decals cast no meaningful shadows — opt them out on the
     first apply (the engine's build-time traverse has run by then). */
  let shadowTuned = false;

  const setCount = (mesh: InstancedMesh, n: number) => {
    mesh.count = n;
    mesh.visible = n > 0;
  };

  const apply = (t: number, sun: SunState) => {
    if (!shadowTuned) {
      shadowTuned = true;
      grilles.castShadow = false;
      ppuLeds.castShadow = false;
      ppuWarnLeds.castShadow = false;
    }
    /* Racks land rack by rack (P4) — window unchanged. */
    const rc = Math.floor(RACK_TOTAL * ramp(t, 22, 31));
    setCount(bodiesFront, countBelow(frontIdx, rc));
    setCount(bodiesRear, countBelow(rearIdx, rc));
    setCount(facesDense, countBelow(faceDense, rc));
    setCount(facesSparse, countBelow(faceSparse, rc));
    setCount(facesIdle, countBelow(faceIdle, rc));

    /* Activity blinks: deterministically placed, gently flickering. */
    blinks.count = Math.min(BLINKS, Math.floor(rc * (BLINKS / RACK_TOTAL) * 1.4));
    blinks.visible = blinks.count > 0;
    for (let i = 0; i < blinks.count; i += 1) {
      const s = rackSpots[blinkSpot[i] % rc];
      if (!s) continue;
      const sc = 0.75 + 0.5 * flicker(i * 3 + 11, t);
      dummy.position.set(s.x, s.y + 1.5 + hash01(i * 7) * 0.6, s.z + 0.39);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(sc, sc, 1);
      dummy.updateMatrix();
      blinks.setMatrixAt(i, dummy.matrix);
    }
    if (blinks.count > 0) blinks.instanceMatrix.needsUpdate = true;

    /* Row-carried dressing lands with the row's first rack. */
    const rowsLanded = countBelow(rowGates, rc);
    setCount(plinths, rowsLanded);
    setCount(grilles, countBelow(coldRows, rowsLanded));
    setCount(rails, rowsLanded * 2);
    setCount(rungs, rowRungPrefix[Math.min(rowsLanded, rows.length)]);
    setCount(cables, rc + rowsLanded);
    setCount(bundles, rowsLanded);
    setCount(ppus, rowsLanded * 2);
    setCount(ppuLeds, countBelow(greenRows, rowsLanded));
    setCount(ppuWarnLeds, countBelow(amberRows, rowsLanded));

    /* Ceiling suppression lines ride their hall's first row. */
    const pipesLanded = countBelow(lineGates, rc);
    setCount(pipes, pipesLanded);
    setCount(heads, headLinePrefix[Math.min(pipesLanded, lines.length)]);

    /* LED faces dim in daylight, full at night — window unchanged. */
    const ledI = 0.55 + 0.5 * sun.night;
    mats.led.emissiveIntensity = ledI;
    sparseLedMat.emissiveIntensity = ledI;
    idleLedMat.emissiveIntensity = ledI;

    /* Cold aisles breathe faint cyan once the hardware is alive. */
    grilleMat.emissiveIntensity = ramp(t, 26, 34) * (0.12 + 0.22 * sun.night);

    /* PPU status: emergency power phases in; amber units chirp. */
    const ppuOn = ramp(t, 24.5, 26.5);
    ppuOnMat.emissiveIntensity = 1.1 * ppuOn;
    ppuWarnMat.emissiveIntensity = (0.5 + 0.8 * flicker(9, t)) * ppuOn;
  };

  const tick = (_dt: number, t: number) => {
    /* Service carts roll the aisles as a pure f(t): the install crew first,
       a slow maintenance round late in the build. Scrub-safe by design. */
    cartDefs.forEach((cd, j) => {
      const s = popEase(ramp(t, cd.w0, cd.w0 + 0.8)) * (1 - ramp(t, cd.w1 - 0.6, cd.w1));
      const tri = 1 - Math.abs(2 * ramp(t, cd.w0, cd.w1) - 1);
      const x = cd.xa + (cd.xb - cd.xa) * easeInOut(tri);
      const z = cd.row.aisleZ;
      const lift = (part: number) => 0.43 + (part - 0.43) * s;
      dummy.rotation.set(0, 0, 0);
      dummy.position.set(x, lift(0.585), z);
      dummy.scale.set(0.62 * s, 0.05 * s, 0.42 * s);
      dummy.updateMatrix();
      cartDecks.setMatrixAt(j, dummy.matrix);
      dummy.position.set(x - 0.09 * s, lift(0.7), z);
      dummy.scale.set(0.26 * s, 0.18 * s, 0.3 * s);
      dummy.updateMatrix();
      cartCrates.setMatrixAt(j * 2, dummy.matrix);
      dummy.position.set(x + 0.11 * s, lift(0.865), z + 0.02 * s);
      dummy.scale.set(0.22 * s, 0.15 * s, 0.26 * s);
      dummy.updateMatrix();
      cartCrates.setMatrixAt(j * 2 + 1, dummy.matrix);
      /* Wheels spin with the distance travelled. */
      const roll = -(x - cd.xa) / 0.065;
      for (let w = 0; w < 4; w += 1) {
        dummy.position.set(
          x + (w % 2 === 0 ? -0.22 : 0.22) * s,
          0.43 + 0.065 * s,
          z + (w < 2 ? -0.15 : 0.15) * s,
        );
        dummy.rotation.set(0, 0, s > 0.02 ? roll : 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        cartWheels.setMatrixAt(j * 4 + w, dummy.matrix);
      }
    });
    cartDecks.instanceMatrix.needsUpdate = true;
    cartCrates.instanceMatrix.needsUpdate = true;
    cartWheels.instanceMatrix.needsUpdate = true;
  };

  return { apply, tick, pickables: [] };
}
