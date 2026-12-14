/* AI campus module: grounds — the paved campus surface.

   Turns the bare platform top (x −60…60, z −35…35, y = 0) into a
   believable service yard: one large canvas-painted ground decal carries
   ALL paint (main east-west service road with center dash + hazard ends,
   parking grid, AGV supply lane painted straight from AGV_PATH, hub
   service pad with data ring, deployment apron, faint survey grid), and
   a small set of instanced props sits on top: six area-light masts,
   construction hoarding around the rising data center, survey markers,
   manhole covers, bollard rows, three dark planted beds and four parked
   service vehicles.

   Budget: 23 draw calls total for the whole module (decal = 1; the
   phase 1–2 construction narrative adds 8: pours, rebar, 3 crane
   batches, cabins, cabin glass, laydown). Every animated quantity is a
   pure function of t — scrub-safe by contract.

   Phase windows (house phases only):
     - foundation pours + rebar + cranes + site cabins  INFRA     4…12
       (cranes struck 20…23, cabins/laydown struck 20…24)
     - ground decal + hoarding + yard furniture  INFRA     5…12
     - planted beds                              HALLS    12…21
     - parked service vehicles                   HARDWARE 22…31
   Light masts pop with the datacenter phase (14…18, seed behavior) and
   glow at night via 0.25 + 0.75 · sun.night.

   Ground dressing stays flat (y ≤ 0.3, dark albedo); the parked vehicles
   are low service carts at AGV scale (~1.0) and the temporary hoarding
   is 0.8 tall but struck again before hall 1 is fully up. */

import {
  BoxGeometry,
  Camera,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DynamicDrawUsage,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
} from "three";
import { PALETTE, hash01, popEase, ramp, type SunState } from "../theme";
import type { AiCtx, AiModule } from "./context";
import { AGV_PATH } from "./life";

/* Painted surface layout (world units, platform x −60…60, z −35…35).
   The hall/annex/ops slabs and the hub own their footprints — every
   painted feature threads the gaps between them. */
const ROAD = { z1: 26.2, z2: 29.5, x1: -58, x2: 56 }; // main east-west axis
const SPUR_A = { x1: 31.7, x2: 35, z1: 8, z2: ROAD.z2 }; // axis → parking
const PARK = { x1: 35, x2: 56, z1: 8, z2: 22, aisle1: 13, aisle2: 17 };
const SPUR_B = { x1: -8.6, x2: -5.4, z1: -12, z2: ROAD.z2 }; // axis → hub
const HUB_PAD = { x1: -2, x2: 6, z1: -7, z2: 2 };
const HUB_RING = { x: 2, z: -2, r: 4.2 };
const APRON = { x1: 3.5, x2: 16.5, z1: -21.5, z2: -9 }; // deployment terminals

/* PALETTE.aiCyan as an rgb() string for canvas paint. */
const CYAN = `${(PALETTE.aiCyan >> 16) & 255},${(PALETTE.aiCyan >> 8) & 255},${PALETTE.aiCyan & 255}`;

/* One big canvas carries ALL paint — markings, lanes, pads, grid. */
function paintCampusSurface(): HTMLCanvasElement {
  const W = 2048;
  const H = 1152;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const g = cv.getContext("2d")!;
  const X = (x: number) => ((x + 60) / 120) * W;
  const Z = (z: number) => ((z + 35) / 70) * H;
  const UX = W / 120;
  const UZ = H / 70;
  const rect = (x1: number, z1: number, x2: number, z2: number) =>
    g.fillRect(X(x1), Z(z1), (x2 - x1) * UX, (z2 - z1) * UZ);

  /* Base apron: dark tarmac mottle over the platform stone. */
  g.fillStyle = "rgba(15,18,23,0.52)";
  rect(-60, -35, 60, 35);
  for (let i = 0; i < 1500; i += 1) {
    const h = hash01(i * 3 + 1);
    const light = h > 0.5;
    g.fillStyle = light
      ? `rgba(180,190,200,${0.012 + h * 0.02})`
      : `rgba(0,0,0,${0.04 + h * 0.05})`;
    const s = 2 + hash01(i * 7 + 2) * 5;
    g.fillRect(hash01(i * 11 + 3) * W, hash01(i * 13 + 4) * H, s, s * 0.7);
  }

  /* Faint survey grid every 10 units (echoes the Q-LAB site survey). */
  g.strokeStyle = "rgba(160,180,200,0.045)";
  g.lineWidth = 1;
  g.beginPath();
  for (let x = -50; x <= 50; x += 10) {
    g.moveTo(X(x), 0);
    g.lineTo(X(x), H);
  }
  for (let z = -30; z <= 30; z += 10) {
    g.moveTo(0, Z(z));
    g.lineTo(W, Z(z));
  }
  g.stroke();

  /* Asphalt pads: soft edge pass + main pass. */
  const pad = (x1: number, z1: number, x2: number, z2: number, fill: string, a: number) => {
    g.fillStyle = fill.replace("A", String(a * 0.4));
    rect(x1 - 0.7, z1 - 0.7, x2 + 0.7, z2 + 0.7);
    g.fillStyle = fill.replace("A", String(a));
    rect(x1, z1, x2, z2);
  };
  const asphalt = "rgba(8,10,14,A)";
  pad(ROAD.x1, ROAD.z1, ROAD.x2, ROAD.z2, asphalt, 0.85);
  pad(SPUR_A.x1, SPUR_A.z1, SPUR_A.x2, SPUR_A.z2, asphalt, 0.8);
  pad(SPUR_B.x1, SPUR_B.z1, SPUR_B.x2, SPUR_B.z2, asphalt, 0.8);
  pad(SPUR_B.x1, -8.5, 0, -5.5, asphalt, 0.7); // hub approach arm
  pad(PARK.x1, PARK.z1, PARK.x2, PARK.z2, asphalt, 0.7);
  pad(APRON.x1, APRON.z1, APRON.x2, APRON.z2, "rgba(22,26,32,A)", 0.45);
  pad(HUB_PAD.x1, HUB_PAD.z1, HUB_PAD.x2, HUB_PAD.z2, "rgba(20,24,30,A)", 0.5);

  /* Tire wear strips along both road lanes. */
  g.fillStyle = "rgba(0,0,0,0.22)";
  for (const wz of [27.0, 27.4, 28.3, 28.7]) rect(ROAD.x1 + 2, wz, ROAD.x2 - 2, wz + 0.35);

  /* Road edge lines + amber center dash (skipped where the AGV lane shares). */
  g.fillStyle = "rgba(222,228,232,0.38)";
  rect(ROAD.x1 + 1.6, ROAD.z1 + 0.3, ROAD.x2 - 1.6, ROAD.z1 + 0.42);
  rect(ROAD.x1 + 1.6, ROAD.z2 - 0.42, ROAD.x2 - 1.6, ROAD.z2 - 0.3);
  g.strokeStyle = "rgba(214,178,110,0.42)";
  g.lineWidth = 0.16 * UZ;
  g.setLineDash([2.6 * UX, 2.2 * UX]);
  g.beginPath();
  g.moveTo(X(ROAD.x1 + 1.6), Z(27.85));
  g.lineTo(X(ROAD.x2 - 1.6), Z(27.85));
  g.stroke();
  g.setLineDash([]);

  /* Zebra crossing where the parking spur meets the axis. */
  g.fillStyle = "rgba(226,232,236,0.22)";
  for (let k = 0; k < 4; k += 1) rect(32.1, 26.7 + k * 0.65, 34.6, 27.05 + k * 0.65);

  /* Parking grid: two stall rows around a shared aisle. */
  g.fillStyle = "rgba(230,235,240,0.15)";
  rect(PARK.x1, PARK.z1, PARK.x2, PARK.z1 + 0.1);
  rect(PARK.x1, PARK.z2 - 0.1, PARK.x2, PARK.z2);
  g.fillStyle = "rgba(230,235,240,0.17)";
  for (let k = 0; k <= 8; k += 1) {
    const sx = PARK.x1 + 0.3 + k * 2.55;
    rect(sx, PARK.z1, sx + 0.08, PARK.aisle1);
    rect(sx, PARK.aisle2, sx + 0.08, PARK.z2);
  }
  g.fillStyle = "rgba(230,235,240,0.24)";
  rect(PARK.x1, PARK.aisle1, PARK.x2, PARK.aisle1 + 0.1);
  rect(PARK.x1, PARK.aisle2 - 0.1, PARK.x2, PARK.aisle2);
  /* Two aisle arrows pointing east. */
  const arrow = (x: number, z: number) => {
    g.fillStyle = "rgba(226,232,236,0.14)";
    g.beginPath();
    g.moveTo(X(x + 0.9), Z(z));
    g.lineTo(X(x - 0.3), Z(z - 0.35));
    g.lineTo(X(x - 0.3), Z(z + 0.35));
    g.closePath();
    g.fill();
    rect(x - 1.7, z - 0.09, x - 0.35, z + 0.09);
  };
  arrow(41, 15);
  arrow(49, 15);

  /* AGV supply lane, painted straight from the patrol loop data. */
  g.lineJoin = "round";
  g.beginPath();
  AGV_PATH.forEach(([x, z], i) => {
    if (i === 0) g.moveTo(X(x), Z(z));
    else g.lineTo(X(x), Z(z));
  });
  g.closePath();
  g.strokeStyle = `rgba(${CYAN},0.07)`;
  g.lineWidth = 1.1 * UX;
  g.stroke();
  g.strokeStyle = `rgba(${CYAN},0.5)`;
  g.lineWidth = 0.16 * UX;
  g.setLineDash([1.8 * UX, 1.4 * UX]);
  g.stroke();
  g.setLineDash([]);

  /* Faint data ring around the exchange hub pad. */
  g.strokeStyle = `rgba(${CYAN},0.1)`;
  g.lineWidth = 3;
  g.setLineDash([10, 8]);
  g.beginPath();
  g.ellipse(X(HUB_RING.x), Z(HUB_RING.z), HUB_RING.r * UX, HUB_RING.r * UZ, 0, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([]);

  /* Hazard stripes terminating both road ends. */
  const roadPx = (ROAD.z2 - ROAD.z1) * UZ;
  const hazard = (x1: number, x2: number) => {
    g.save();
    g.beginPath();
    g.rect(X(x1), Z(ROAD.z1), (x2 - x1) * UX, roadPx);
    g.clip();
    g.strokeStyle = "rgba(196,148,66,0.3)";
    g.lineWidth = 0.5 * UX;
    for (let px = X(x1) - roadPx; px < X(x2) + roadPx; px += 1.0 * UX) {
      g.beginPath();
      g.moveTo(px, Z(ROAD.z2) + roadPx);
      g.lineTo(px + roadPx, Z(ROAD.z1) - roadPx);
      g.stroke();
    }
    g.restore();
  };
  hazard(ROAD.x1, ROAD.x1 + 1.6);
  hazard(ROAD.x2 - 1.6, ROAD.x2);

  /* Large soft wear blotches for age. */
  for (let i = 0; i < 40; i += 1) {
    const h = hash01(i * 31 + 7);
    g.fillStyle = `rgba(0,0,0,${0.03 + h * 0.03})`;
    const w = 30 + h * 90;
    g.fillRect(hash01(i * 17 + 9) * W, hash01(i * 19 + 11) * H, w, w * 0.6);
  }
  return cv;
}

/* Small shared texture for the planted beds: dark green mottle. */
function paintBedTexture(): HTMLCanvasElement {
  const cv = document.createElement("canvas");
  cv.width = 96;
  cv.height = 96;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#101b15";
  g.fillRect(0, 0, 96, 96);
  for (let i = 0; i < 240; i += 1) {
    const h = hash01(i * 5 + 2);
    g.fillStyle = h > 0.6
      ? `rgba(64,96,70,${0.1 + h * 0.15})`
      : `rgba(8,14,10,${0.15 + h * 0.25})`;
    g.fillRect(hash01(i * 9 + 1) * 96, hash01(i * 11 + 3) * 96, 2 + h * 4, 2 + h * 3);
  }
  return cv;
}

export function buildGrounds(ctx: AiCtx): AiModule {
  const { group, track } = ctx;
  const dummy = new Object3D();
  const tint = new Color();

  /* Render-Kamera für Distanz-LOD (siehe apply) — einmal pro Frame vom
     Renderdurchgang hereingereicht, ohne den AiCtx-Vertrag zu erweitern. */
  let camRef: Camera | null = null;
  group.onBeforeRender = (_renderer, _scene, camera) => {
    camRef = camera;
  };

  /* ============ Ground decal: the whole campus paint in one plane ============ */
  const surfTex = track(new CanvasTexture(paintCampusSurface()));
  surfTex.colorSpace = SRGBColorSpace;
  surfTex.anisotropy = 4;
  const surfMat = track(new MeshBasicMaterial({
    map: surfTex, transparent: true, opacity: 0, depthWrite: false,
  }));
  const surf = new Mesh(track(new PlaneGeometry(120, 70)), surfMat);
  surf.rotation.x = -Math.PI / 2;
  surf.position.y = 0.02;
  surf.frustumCulled = false;
  surf.renderOrder = 1;
  group.add(surf);

  /* ============ Platform curb frame (instanced, 4 pieces) ============ */
  const curbMat = track(new MeshStandardMaterial({
    color: 0x22272d, roughness: 0.6, metalness: 0.4,
  }));
  const curbGeo = track(new BoxGeometry(1, 0.22, 1));
  const curbPieces: Array<[number, number, number, number]> = [
    [0, -34.6, 120, 0.5], [0, 34.6, 120, 0.5],
    [-59.6, 0, 0.5, 68.7], [59.6, 0, 0.5, 68.7],
  ];
  const curbs = new InstancedMesh(curbGeo, curbMat, curbPieces.length);
  curbPieces.forEach(([cx, cz, w, d], i) => {
    dummy.position.set(cx, 0.11, cz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(w, 1, d);
    dummy.updateMatrix();
    curbs.setMatrixAt(i, dummy.matrix);
  });
  curbs.instanceMatrix.needsUpdate = true;
  curbs.frustumCulled = false;
  group.add(curbs);

  /* ============ Area light masts (3 instanced meshes, 6 sites) ============ */
  const MASTS: Array<[number, number]> = [
    [-45, -31.8], [-27, 31.5], [-9, -31.8], [9, 31.5], [27, -31.8], [45, 31.5],
  ];
  const mastMat = track(new MeshStandardMaterial({
    color: 0x39424c, roughness: 0.45, metalness: 0.7,
  }));
  const headMat = track(new MeshBasicMaterial({
    color: 0xfff2d8, transparent: true, opacity: 0,
  }));
  const poleGeo = track(new CylinderGeometry(0.06, 0.09, 5, 6));
  const armGeo = track(new BoxGeometry(1.4, 0.06, 0.06));
  const headGeo = track(new BoxGeometry(0.5, 0.08, 0.24));
  const poles = new InstancedMesh(poleGeo, mastMat, MASTS.length);
  const arms = new InstancedMesh(armGeo, mastMat, MASTS.length);
  const heads = new InstancedMesh(headGeo, headMat, MASTS.length);
  MASTS.forEach(([x, z], i) => {
    const flip = i % 2 === 0 ? 1 : -1; // arm points toward the yard it lights
    dummy.position.set(x, 2.5, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x + 0.7 * flip, 4.95, z);
    dummy.rotation.set(0, flip > 0 ? 0 : Math.PI, 0);
    dummy.updateMatrix();
    arms.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x + 1.3 * flip, 4.92, z);
    dummy.updateMatrix();
    heads.setMatrixAt(i, dummy.matrix);
  });
  for (const m of [poles, arms, heads]) {
    m.instanceMatrix.needsUpdate = true;
    m.frustumCulled = false;
    group.add(m);
  }

  /* ============ Construction hoarding around the rising data center ============ */
  /* Three fence runs framing hall 1's site; a gate gap faces the yard.
     Rises with INFRA, struck again as hall 1 pops (12…15). */
  const HOARD_RUNS: Array<{ x1: number; z1: number; x2: number; z2: number }> = [
    { x1: -48, z1: -19.2, x2: -21, z2: -19.2 },
    { x1: -48, z1: 2.5, x2: -28, z2: 2.5 },
    { x1: -48.6, z1: -17.6, x2: -48.6, z2: 1.2 },
  ];
  const hoardSpots: Array<{ x: number; z: number; rot: number }> = [];
  for (const run of HOARD_RUNS) {
    const horiz = run.z1 === run.z2;
    const from = horiz ? run.x1 : run.z1;
    const to = horiz ? run.x2 : run.z2;
    const n = Math.floor((to - from) / 1.75);
    for (let k = 0; k < n; k += 1) {
      const c = from + 0.875 + k * 1.75;
      /* Gate gap in the south run. */
      if (horiz && run.z1 < 0 && c > -34.5 && c < -29.5) continue;
      hoardSpots.push({
        x: horiz ? c : run.x1,
        z: horiz ? run.z1 : c,
        rot: horiz ? 0 : Math.PI / 2,
      });
    }
  }
  const hoardMat = track(new MeshStandardMaterial({
    color: 0xffffff, roughness: 0.7, metalness: 0.2,
  }));
  const hoardGeo = track(new BoxGeometry(1.7, 0.8, 0.06).translate(0, 0.4, 0));
  const hoard = new InstancedMesh(hoardGeo, hoardMat, hoardSpots.length);
  hoard.instanceMatrix.setUsage(DynamicDrawUsage);
  hoardSpots.forEach((s, i) => {
    hoard.setColorAt(i, tint.set(s.rot === 0 && i % 5 === 2 ? 0x8a6428 : 0x39414a));
  });
  if (hoard.instanceColor) hoard.instanceColor.needsUpdate = true;
  hoard.frustumCulled = false;
  group.add(hoard);

  /* ============ Survey markers (amber stakes, hash-scattered) ============ */
  const MARKERS: Array<[number, number]> = [
    [-54, -30.5], [-43, -29], [-30, -31], [-15, -29.5], [1, -30],
    [14, -28.5], [30, -29.5], [45, -28.5], [56, -19], [57.5, 11],
    [55, 31], [38, 31], [16, 31.5], [-3, 31],
  ];
  const markerMat = track(new MeshStandardMaterial({
    color: 0x8a5a24, emissive: 0x2a1806, emissiveIntensity: 0.5, roughness: 0.6,
  }));
  const markerGeo = track(new ConeGeometry(0.1, 0.2, 5).translate(0, 0.1, 0));
  const markers = new InstancedMesh(markerGeo, markerMat, MARKERS.length);
  markers.instanceMatrix.setUsage(DynamicDrawUsage);
  markers.frustumCulled = false;
  group.add(markers);

  /* ============ Manhole / access covers (instanced discs) ============ */
  const HOLES: Array<[number, number]> = [
    [-50, 27.85], [-30, 27.85], [-10, 27.85], [10, 27.85], [40, 27.85],
    [33.35, 14], [33.35, 21], [-7, 2], [-7, 16],
    [4.5, 0], [0.5, -4.5], [6, -18], [13, -14],
    [44, 15.2], [50, 15.2], [-36, -24], [24, -24], [44, 4],
  ];
  const holeMat = track(new MeshStandardMaterial({
    color: 0x22262c, roughness: 0.35, metalness: 0.8,
  }));
  const holeGeo = track(new CylinderGeometry(0.32, 0.32, 0.05, 16).translate(0, 0.025, 0));
  const holes = new InstancedMesh(holeGeo, holeMat, HOLES.length);
  holes.instanceMatrix.setUsage(DynamicDrawUsage);
  holes.frustumCulled = false;
  group.add(holes);

  /* ============ Bollard rows (mast protection, hub pad, parking entry) ============ */
  const BOLLARDS: Array<[number, number]> = [];
  for (const [mx, mz] of MASTS) {
    BOLLARDS.push([mx - 0.55, mz], [mx + 0.55, mz]);
  }
  BOLLARDS.push(
    [-2.6, -7.6], [6.6, -7.6], [-2.6, 2.6], [6.6, 2.6],
    [31.1, 6.8], [35.6, 6.8],
  );
  const bollardMat = track(new MeshStandardMaterial({
    color: 0x2e343b, roughness: 0.5, metalness: 0.6,
  }));
  const bollardGeo = track(new CylinderGeometry(0.07, 0.09, 0.3, 8).translate(0, 0.15, 0));
  const bollards = new InstancedMesh(bollardGeo, bollardMat, BOLLARDS.length);
  bollards.instanceMatrix.setUsage(DynamicDrawUsage);
  bollards.frustumCulled = false;
  group.add(bollards);

  /* ============ Parked service vehicles (4 carts, 4 instanced meshes) ============ */
  const CARTS: Array<{ x: number; z: number; rot: number }> = [
    { x: PARK.x1 + 0.3 + 1.275 + 1 * 2.55, z: 10.4, rot: 0 },      // south row, nose north
    { x: PARK.x1 + 0.3 + 1.275 + 4 * 2.55, z: 10.4, rot: 0 },
    { x: PARK.x1 + 0.3 + 1.275 + 2 * 2.55, z: 19.6, rot: Math.PI }, // north row, nose south
    { x: PARK.x1 + 0.3 + 1.275 + 6 * 2.55, z: 19.6, rot: Math.PI },
  ];
  const cartBodyMat = track(new MeshStandardMaterial({
    color: 0xffffff, roughness: 0.5, metalness: 0.4,
  }));
  const cartCabMat = track(new MeshStandardMaterial({
    color: 0x141a20, roughness: 0.25, metalness: 0.5,
  }));
  const cartWheelMat = track(new MeshStandardMaterial({
    color: 0x0d0f12, roughness: 0.7, metalness: 0.3,
  }));
  const cartBeaconMat = track(new MeshBasicMaterial({ color: 0xa87a2e }));
  const cartBodyGeo = track(new BoxGeometry(1.15, 0.55, 2.2).translate(0, 0.455, 0));
  const cartCabGeo = track(new BoxGeometry(1.05, 0.34, 0.7).translate(0, 0.86, 0.78));
  const cartWheelGeo = track(new CylinderGeometry(0.16, 0.16, 0.1, 10).rotateZ(Math.PI / 2));
  const cartBeaconGeo = track(new BoxGeometry(0.16, 0.08, 0.16).translate(0, 1.06, 0.78));
  const cartBodies = new InstancedMesh(cartBodyGeo, cartBodyMat, CARTS.length);
  const cartCabs = new InstancedMesh(cartCabGeo, cartCabMat, CARTS.length);
  const cartWheels = new InstancedMesh(cartWheelGeo, cartWheelMat, CARTS.length * 4);
  const cartBeacons = new InstancedMesh(cartBeaconGeo, cartBeaconMat, CARTS.length);
  for (const m of [cartBodies, cartCabs, cartWheels, cartBeacons]) {
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    m.frustumCulled = false;
    group.add(m);
  }
  const CART_COLORS = [0x2e3a44, 0x37404a, 0x30383f, 0x3d444d];
  CARTS.forEach((_, i) => cartBodies.setColorAt(i, tint.set(CART_COLORS[i])));
  if (cartBodies.instanceColor) cartBodies.instanceColor.needsUpdate = true;

  /* ============ Planted beds: 3 dark green patches + curb frames ============ */
  const BEDS: Array<{ x: number; z: number; w: number; d: number }> = [
    { x: 33, z: -6, w: 6, d: 3.5 },
    { x: 46, z: -15, w: 7, d: 4.5 },
    { x: -1.5, z: 21, w: 4.5, d: 3.5 },
  ];
  const bedTex = track(new CanvasTexture(paintBedTexture()));
  bedTex.colorSpace = SRGBColorSpace;
  const bedMat = track(new MeshStandardMaterial({
    map: bedTex, color: 0xffffff, roughness: 0.95, metalness: 0.02,
  }));
  const bedGeo = track(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
  const beds = new InstancedMesh(bedGeo, bedMat, BEDS.length);
  beds.instanceMatrix.setUsage(DynamicDrawUsage);
  beds.frustumCulled = false;
  group.add(beds);
  const bedCurbMat = track(new MeshStandardMaterial({
    color: 0x2b3037, roughness: 0.7, metalness: 0.2,
  }));
  const bedCurbGeo = track(new BoxGeometry(1, 0.14, 1).translate(0, 0.07, 0));
  const bedCurbs = new InstancedMesh(bedCurbGeo, bedCurbMat, BEDS.length * 4);
  bedCurbs.instanceMatrix.setUsage(DynamicDrawUsage);
  bedCurbs.frustumCulled = false;
  group.add(bedCurbs);

  /* ============ Timeline: everything below is a pure function of t ============ */
  const placeFlat = (
    mesh: InstancedMesh,
    i: number,
    x: number,
    z: number,
    rotY: number,
    sx: number,
    sy: number,
    sz: number,
  ) => {
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.set(Math.max(0.001, sx), Math.max(0.001, sy), Math.max(0.001, sz));
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  };

  const apply = (t: number, sun: SunState) => {
    /* Distanz-LOD (Audit Punkt 7): winzige Yard-Props (Marker ~0.2 u,
       Schächte/Bollards ~0.3 u) sind auf Overview-Distanz (~275 u) nur
       noch Ein-Pixel-Punkte — ihr Draw-Call lohnt dort nicht. Die Kamera
       liefert ein onBeforeRender am Group (eine Frame veraltet, für LOD
       unmerklich); nah dran bleibt alles sichtbar. */
    const far = camRef ? camRef.position.length() > 200 : false;

    /* Ground paint fades in with the infrastructure phase. */
    surfMat.opacity = ramp(t, 5, 12);
    curbs.visible = surfMat.opacity > 0.01;

    /* Light masts pop with the datacenter phase, glow at night (seed). */
    const lamps = popEase(ramp(t, 14, 18));
    const lampsOn = lamps > 0.01;
    poles.visible = lampsOn;
    arms.visible = lampsOn;
    heads.visible = lampsOn;
    headMat.opacity = lamps * (0.25 + 0.75 * sun.night);

    /* Hoarding: rises early, struck as hall 1 starts popping. */
    const hoardP = popEase(ramp(t, 5, 8)) * (1 - ramp(t, 12, 15));
    hoard.visible = hoardP > 0.01;
    if (hoard.visible) {
      hoardSpots.forEach((s, i) => placeFlat(hoard, i, s.x, s.z, s.rot, 1, hoardP, 1));
      hoard.instanceMatrix.needsUpdate = true;
    }

    /* Survey markers + manholes + bollards: yard furniture, INFRA.
       Each batch is also visibility-gated at its earliest window —
       scale-0 instances must not sit in the render list at t < 4. */
    const yardOn = t >= 6 && !far;
    const holesOn = t >= 7 && !far;
    const bollOn = t >= 9 && !far;
    markers.visible = yardOn;
    holes.visible = holesOn;
    bollards.visible = bollOn;
    if (yardOn) {
      MARKERS.forEach(([mx, mz], i) => {
        const h = hash01(i * 7 + 3);
        const s = popEase(ramp(t, 6 + h * 2, 8 + h * 2)) * (0.85 + h * 0.3);
        const jx = (hash01(i * 13 + 1) - 0.5) * 1.6;
        const jz = (hash01(i * 17 + 5) - 0.5) * 1.6;
        placeFlat(markers, i, mx + jx, mz + jz, h * Math.PI, s, s, s);
      });
      markers.instanceMatrix.needsUpdate = true;
    }
    if (holesOn) {
      HOLES.forEach(([hx, hz], i) => {
        const h = hash01(i * 11 + 9);
        const s = popEase(ramp(t, 7 + h * 2, 9 + h * 2));
        placeFlat(holes, i, hx, hz, 0, s, s, s);
      });
      holes.instanceMatrix.needsUpdate = true;
    }
    if (bollOn) {
      BOLLARDS.forEach(([bx, bz], i) => {
        const h = hash01(i * 19 + 2);
        const s = popEase(ramp(t, 9 + h * 1.5, 10.5 + h * 1.5));
        placeFlat(bollards, i, bx, bz, 0, 1, s, 1);
      });
      bollards.instanceMatrix.needsUpdate = true;
    }

    /* Service vehicles pop into their stalls with the hardware phase. */
    const cartsOn = ramp(t, 22, 31) > 0.01;
    cartBodies.visible = cartsOn;
    cartCabs.visible = cartsOn;
    cartWheels.visible = cartsOn;
    cartBeacons.visible = cartsOn;
    if (cartsOn) {
      CARTS.forEach((c, i) => {
        const h = hash01(i * 13 + 5);
        const s = Math.max(0.001, popEase(ramp(t, 22 + h * 5, 24.5 + h * 5)));
        placeFlat(cartBodies, i, c.x, c.z, c.rot, s, s, s);
        placeFlat(cartCabs, i, c.x, c.z, c.rot, s, s, s);
        placeFlat(cartBeacons, i, c.x, c.z, c.rot, s, s, s);
        for (let w = 0; w < 4; w += 1) {
          const lx = w % 2 === 0 ? -0.48 : 0.48;
          const lz = w < 2 ? -0.72 : 0.72;
          const wx = c.x + lx * Math.cos(c.rot) + lz * Math.sin(c.rot);
          const wz2 = c.z - lx * Math.sin(c.rot) + lz * Math.cos(c.rot);
          placeFlat(cartWheels, i * 4 + w, wx, wz2, c.rot, s, s, s);
        }
      });
      cartBodies.instanceMatrix.needsUpdate = true;
      cartCabs.instanceMatrix.needsUpdate = true;
      cartWheels.instanceMatrix.needsUpdate = true;
      cartBeacons.instanceMatrix.needsUpdate = true;
    }

    /* Planted beds settle in with the halls phase. */
    const bedsOn = t >= 13;
    beds.visible = bedsOn;
    bedCurbs.visible = bedsOn;
    if (bedsOn) {
      BEDS.forEach((b, i) => {
        const h = hash01(i * 23 + 7);
        const s = popEase(ramp(t, 13 + h * 4, 16 + h * 4));
        placeFlat(beds, i, b.x, b.z, 0, b.w * s, 1, b.d * s);
        const e = 0.16;
        placeFlat(bedCurbs, i * 4, b.x, b.z - b.d / 2 - e, 0, (b.w + 2 * e) * s, s, e * s);
        placeFlat(bedCurbs, i * 4 + 1, b.x, b.z + b.d / 2 + e, 0, (b.w + 2 * e) * s, s, e * s);
        placeFlat(bedCurbs, i * 4 + 2, b.x - b.w / 2 - e, b.z, 0, e * s, s, b.d * s);
        placeFlat(bedCurbs, i * 4 + 3, b.x + b.w / 2 + e, b.z, 0, e * s, s, b.d * s);
      });
      beds.instanceMatrix.needsUpdate = true;
      bedCurbs.instanceMatrix.needsUpdate = true;
    }

    applyConstruction(t, sun);
  };

  /* ============ Phase 1–2 construction narrative (t 0…24) ============ */
  /* Foundations first, then the site comes alive before any hall pops:
     pale concrete pours in every footprint, a rebar grid on hall 1,
     two slewing tower cranes, site cabins and a material laydown.
     All instanced (8 draw calls), struck again before HARDWARE. */
  const POURS: Array<{ x: number; z: number; w: number; d: number; t0: number; t1: number }> = [
    { x: -36, z: -8, w: 34.4, d: 18.4, t0: 4, t1: 7 },   // hall 1
    { x: -40, z: 12, w: 26.4, d: 16.4, t0: 6, t1: 9 },   // hall 2
    { x: -22, z: 18, w: 20.4, d: 14.4, t0: 8, t1: 11 },  // hall 3
    { x: -14, z: -18, w: 20.4, d: 11.4, t0: 9, t1: 12 }, // annex
    { x: 20, z: -8, w: 17.4, d: 12.4, t0: 5, t1: 8 },    // ops
    { x: 2, z: -2, w: 10, d: 11, t0: 6, t1: 9 },         // hub
  ];
  const pourMat = track(new MeshStandardMaterial({
    color: 0x8a8880, roughness: 0.95, metalness: 0.02,
  }));
  const pourGeo = track(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0.035, 0));
  const pours = new InstancedMesh(pourGeo, pourMat, POURS.length);
  pours.instanceMatrix.setUsage(DynamicDrawUsage);
  pours.frustumCulled = false;
  group.add(pours);

  /* Rebar grid on the hall-1 pour; struck as hall 1 starts popping. */
  const REBAR_X = 12; // bars parallel to x
  const REBAR_Z = 10; // bars parallel to z
  const rebarMat = track(new MeshStandardMaterial({
    color: 0x4a4438, roughness: 0.6, metalness: 0.55,
  }));
  const rebarGeo = track(new BoxGeometry(1, 0.05, 0.05).translate(0, 0.06, 0));
  const rebar = new InstancedMesh(rebarGeo, rebarMat, REBAR_X + REBAR_Z);
  rebar.instanceMatrix.setUsage(DynamicDrawUsage);
  rebar.frustumCulled = false;
  group.add(rebar);

  /* Two tower cranes: base+mast | top works (slewing) | moving trolley,
     cable and hook load. Slew and trolley travel are pure f(t). */
  const CRANES = [
    { x: -57.2, z: -7, rot: 0, in0: 5, in1: 9, out0: 20, out1: 22, ph: 0.3 },
    { x: 31, z: -16, rot: Math.PI, in0: 8, in1: 12, out0: 21, out1: 23, ph: 2.1 },
  ];
  const craneSteelMat = track(new MeshStandardMaterial({
    color: 0x2c3238, roughness: 0.5, metalness: 0.65,
  }));
  const craneBoomMat = track(new MeshStandardMaterial({
    color: 0x9a7a28, roughness: 0.55, metalness: 0.4,
  }));
  const craneBoxGeo = track(new BoxGeometry(1, 1, 1));
  const craneBase = new InstancedMesh(craneBoxGeo, craneSteelMat, CRANES.length * 2);
  const craneTop = new InstancedMesh(craneBoxGeo, craneBoomMat, CRANES.length * 4);
  const craneMove = new InstancedMesh(craneBoxGeo, craneSteelMat, CRANES.length * 3);
  for (const m of [craneBase, craneTop, craneMove]) {
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    m.frustumCulled = false;
    group.add(m);
  }

  /* Site cabins (2 offices) south of the hoarding gate + window strips. */
  const cabinMat = track(new MeshStandardMaterial({
    color: 0x4a5258, roughness: 0.6, metalness: 0.3,
  }));
  const cabinBodyGeo = track(new BoxGeometry(5, 2.6, 2.4).translate(0, 1.3, 0));
  const cabins = new InstancedMesh(cabinBodyGeo, cabinMat, 2);
  cabins.instanceMatrix.setUsage(DynamicDrawUsage);
  cabins.frustumCulled = false;
  group.add(cabins);
  const cabinGlassMat = track(new MeshStandardMaterial({
    color: 0x1c2126, emissive: 0x8a6a2a, emissiveIntensity: 0.15, roughness: 0.3,
  }));
  const cabinGlassGeo = track(new BoxGeometry(4.6, 0.7, 0.08).translate(0, 1.75, 1.21));
  const cabinGlass = new InstancedMesh(cabinGlassGeo, cabinGlassMat, 2);
  cabinGlass.instanceMatrix.setUsage(DynamicDrawUsage);
  cabinGlass.frustumCulled = false;
  group.add(cabinGlass);
  const CABINS: Array<{ x: number; z: number; rot: number }> = [
    { x: -44, z: -24.5, rot: 0 },
    { x: -38.5, z: -26.5, rot: Math.PI / 2 },
  ];

  /* Material laydown: 12 crates in 3 stacks + scattered pallets. */
  const LAYDOWN: Array<{ x: number; z: number; y: number; sx: number; sy: number; sz: number; rot: number }> = [
    { x: -33.4, z: -21.2, y: 0.4, sx: 1.4, sy: 0.8, sz: 1.0, rot: 0.06 },
    { x: -33.4, z: -21.2, y: 1.2, sx: 1.3, sy: 0.8, sz: 0.95, rot: -0.1 },
    { x: -31.2, z: -22.6, y: 0.45, sx: 1.5, sy: 0.9, sz: 1.1, rot: 0.2 },
    { x: -31.2, z: -22.6, y: 1.35, sx: 1.35, sy: 0.9, sz: 1.0, rot: 0.05 },
    { x: -29.6, z: -21.0, y: 0.35, sx: 1.2, sy: 0.7, sz: 1.3, rot: -0.14 },
    { x: -34.8, z: -23.4, y: 0.3, sx: 1.1, sy: 0.6, sz: 0.9, rot: 0.3 },
    { x: -30.4, z: -20.2, y: 0.3, sx: 1.0, sy: 0.6, sz: 1.2, rot: -0.25 },
    { x: -32.4, z: -23.8, y: 0.3, sx: 1.3, sy: 0.6, sz: 0.8, rot: 0.12 },
    { x: -28.8, z: -22.8, y: 0.3, sx: 1.0, sy: 0.6, sz: 0.9, rot: 0.4 },
    { x: -35.6, z: -21.6, y: 0.3, sx: 0.9, sy: 0.6, sz: 1.1, rot: -0.35 },
    { x: -27.8, z: -21.4, y: 0.3, sx: 1.1, sy: 0.6, sz: 0.9, rot: 0.18 },
    { x: -30.0, z: -24.6, y: 0.3, sx: 1.2, sy: 0.6, sz: 1.0, rot: -0.08 },
  ];
  const layMat = track(new MeshStandardMaterial({
    color: 0xffffff, roughness: 0.8, metalness: 0.15,
  }));
  const layGeo = track(new BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
  const laydown = new InstancedMesh(layGeo, layMat, LAYDOWN.length);
  laydown.instanceMatrix.setUsage(DynamicDrawUsage);
  LAYDOWN.forEach((_, i) => {
    laydown.setColorAt(i, tint.set(i % 4 === 1 ? 0x5a4a2c : i % 3 === 2 ? 0x3a4046 : 0x44403a));
  });
  if (laydown.instanceColor) laydown.instanceColor.needsUpdate = true;
  laydown.frustumCulled = false;
  group.add(laydown);

  /* Rotate a crane-local offset around its mast and write the instance. */
  const cranePlace = (
    mesh: InstancedMesh,
    idx: number,
    c: (typeof CRANES)[number],
    lx: number,
    ly: number,
    lz: number,
    sx: number,
    sy: number,
    sz: number,
    s: number,
    slew: number,
  ) => {
    const a = c.rot + slew;
    const wx = c.x + (lx * Math.cos(a) + lz * Math.sin(a)) * s;
    const wz = c.z + (lx * Math.sin(a) - lz * Math.cos(a)) * s;
    dummy.position.set(wx, ly * s, wz);
    dummy.rotation.set(0, a, 0);
    dummy.scale.set(Math.max(0.001, sx * s), Math.max(0.001, sy * s), Math.max(0.001, sz * s));
    dummy.updateMatrix();
    mesh.setMatrixAt(idx, dummy.matrix);
  };

  const applyConstruction = (t: number, sun: SunState) => {
    /* Foundation pours (persist — they end up under the buildings). */
    pours.visible = t >= 4;
    if (pours.visible) {
      POURS.forEach((p, i) => {
        const s = popEase(ramp(t, p.t0, p.t1));
        placeFlat(pours, i, p.x, p.z, 0, p.w * s, 1, p.d * s);
      });
      pours.instanceMatrix.needsUpdate = true;
    }

    /* Rebar grid on hall 1, struck as the hall pops. */
    const rebarS = popEase(ramp(t, 5, 9)) * (1 - ramp(t, 11.5, 13.5));
    rebar.visible = rebarS > 0.01;
    if (rebar.visible) {
      let ri = 0;
      for (let k = 0; k < REBAR_X; k += 1) {
        const z = -15.2 + k * 1.3;
        placeFlat(rebar, ri++, -36, z, 0, 30 * rebarS, rebarS, rebarS);
      }
      for (let k = 0; k < REBAR_Z; k += 1) {
        const x = -50.8 + k * 2.6;
        placeFlat(rebar, ri++, x, -8, Math.PI / 2, 12.6 * rebarS, rebarS, rebarS);
      }
      rebar.instanceMatrix.needsUpdate = true;
    }

    /* Tower cranes: grow with INFRA, slew and shuttle while up, struck
       before the hardware phase. */
    CRANES.forEach((c, ci) => {
      const s = popEase(ramp(t, c.in0, c.in1)) * (1 - ramp(t, c.out0, c.out1));
      const on = s > 0.01;
      craneBase.visible = on;
      craneTop.visible = on;
      craneMove.visible = on;
      if (!on) return;
      const slew = 0.25 * Math.sin(t * 0.21 + c.ph);
      /* base + mast (craneBase: 2 instances per crane). */
      cranePlace(craneBase, ci * 2, c, 0, 0.125, 0, 2.4, 0.25, 2.4, s, 0);
      cranePlace(craneBase, ci * 2 + 1, c, 0, 6.5, 0, 0.75, 13, 0.75, s, 0);
      /* top works (craneTop: 4 instances per crane). */
      cranePlace(craneTop, ci * 4, c, 5.5, 13.35, 0, 11, 0.5, 0.55, s, slew);
      cranePlace(craneTop, ci * 4 + 1, c, -2.4, 13.2, 0, 4.8, 0.4, 0.45, s, slew);
      cranePlace(craneTop, ci * 4 + 2, c, -4.4, 12.7, 0, 1.5, 1.4, 1.3, s, slew);
      cranePlace(craneTop, ci * 4 + 3, c, 0, 14.2, 0, 1.0, 1.6, 1.0, s, slew);
      /* moving trolley + cable + hook load (craneMove: 3 per crane). */
      const tx = 2.2 + 4.6 * (0.5 + 0.5 * Math.sin(t * 0.33 + c.ph * 1.7));
      const drop = 3.2 + 1.2 * Math.sin(t * 0.21 + c.ph * 1.3);
      cranePlace(craneMove, ci * 3, c, tx, 13.0, 0, 0.6, 0.3, 0.6, s, slew);
      cranePlace(craneMove, ci * 3 + 1, c, tx, 12.85 - (drop / 2), 0, 0.07, drop, 0.07, s, slew);
      cranePlace(craneMove, ci * 3 + 2, c, tx, 12.85 - drop - 0.15, 0, 1.0, 0.28, 0.9, s, slew);
      craneBase.instanceMatrix.needsUpdate = true;
      craneTop.instanceMatrix.needsUpdate = true;
      craneMove.instanceMatrix.needsUpdate = true;
    });

    /* Site cabins + laydown: stage 5…12, struck 20…24. */
    const siteOn = t >= 5 && t < 24;
    cabins.visible = siteOn;
    cabinGlass.visible = siteOn;
    laydown.visible = siteOn;
    if (siteOn) {
      cabinGlassMat.emissiveIntensity = 0.15 + 0.45 * sun.night;
      CABINS.forEach((cb, i) => {
        const h = hash01(i * 29 + 4);
        const s = popEase(ramp(t, 5 + h * 4, 7.5 + h * 4)) * (1 - ramp(t, 20 + h * 2, 22 + h * 2));
        placeFlat(cabins, i, cb.x, cb.z, cb.rot, s, s, s);
        placeFlat(cabinGlass, i, cb.x, cb.z, cb.rot, s, s, s);
      });
      cabins.instanceMatrix.needsUpdate = true;
      cabinGlass.instanceMatrix.needsUpdate = true;
      LAYDOWN.forEach((l, i) => {
        const h = hash01(i * 31 + 8);
        const s = popEase(ramp(t, 6 + h * 4, 8.5 + h * 4)) * (1 - ramp(t, 20 + h * 2, 22 + h * 2));
        dummy.position.set(l.x, l.y * s, l.z);
        dummy.rotation.set(0, l.rot, 0);
        dummy.scale.set(Math.max(0.001, l.sx * s), Math.max(0.001, l.sy * s), Math.max(0.001, l.sz * s));
        dummy.updateMatrix();
        laydown.setMatrixAt(i, dummy.matrix);
      });
      laydown.instanceMatrix.needsUpdate = true;
    }
  };

  return { apply, tick: () => {}, pickables: [] };
}
