/* AI campus module: the fiber/data spine + central exchange hub.

   Dark conduits from PHASE 2, energized with data ingestion (PHASE 6).
   The hub is the narrative heart and is built as a micro data center:
   a glass drum over a lit plinth with ring light fugues and a rotating
   hazard collar, two arc rows of mini racks and a core column inside,
   HUB-01 signage, an antenna beacon and a dashed ground marking. The
   data stream is the protagonist: an ambient flow plus choreographed
   "packages" (bright head + trailing sprites) per curve; every package
   arrival at the hub fires a short burst pulse on the core and the
   plinth fugues. Cable-tray coupling sleeves sit along the conduits.
   Two thin hybrid-bridge conduits leave the hub's east side toward the
   Q-LAB slab edge (junction panels at the platform edge), popping late
   in the ingestion window with a fast packet stream — the first visible
   hybrid link.
   All positions are pure f(t) → scrub-safe. */

import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Points,
  PointsMaterial,
  QuadraticBezierCurve3,
  RepeatWrapping,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { PALETTE, flicker, glowSprite, hash01, popEase, ramp, type SunState } from "../theme";
import { HUB, FIBER_RUNS, type AiCtx, type AiModule } from "./context";

/* Ambient stream + packages (heads + trails): 84 + 18 + 54 = 156 points
   (12 ambient + 3 fast packages per bridge conduit keep the hybrid gap
   alive from distance), inside the module budget. */
const AMBIENT_MAIN_N = 72;
const AMBIENT_N = 84;
const PKG_N = 18; /* 12 main-fiber packages + 3 per bridge conduit */
const PKG_PER_CURVE = 3;
const TRAIL_PER_PKG = 3;
const TRAIL_GAP = 0.02;
/* Arrival burst: gaussian bump half-width in timeline seconds. */
const BURST_WIDTH = 0.24;
/* Hybrid bridge: packets flow once the conduits have popped in. */
const BRIDGE_FLOW_T = 41.3;
/* Bridge particles park below the platform until the bridge pops. */
const PARK_Y = -5;

/* Muted rotating hazard stripes for the plinth collar (dark albedo). */
function hazardTexture(): CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 128;
  cv.height = 32;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#151007";
  c.fillRect(0, 0, 128, 32);
  c.strokeStyle = "rgba(188,138,52,0.85)";
  c.lineWidth = 11;
  for (let x = -32; x < 160; x += 32) {
    c.beginPath();
    c.moveTo(x, 40);
    c.lineTo(x + 32, -8);
    c.stroke();
  }
  return new CanvasTexture(cv);
}

/* "HUB-01" band texture, repeated three times around the drum. */
function hubSignTexture(): CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = 96;
  const c = cv.getContext("2d")!;
  c.clearRect(0, 0, 1024, 96);
  c.fillStyle = "#9fdcef";
  c.font = "700 54px monospace";
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (let k = 0; k < 3; k += 1) {
    c.fillText("HUB-01", k * 341 + 170, 46);
    c.fillStyle = "rgba(159,220,239,0.4)";
    c.fillRect(k * 341 + 40, 74, 260, 3);
    c.fillStyle = "#9fdcef";
  }
  return new CanvasTexture(cv);
}

/* Dashed circle + radial ticks painted on the ground around the hub. */
function hubGroundTexture(): CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const c = cv.getContext("2d")!;
  c.clearRect(0, 0, 256, 256);
  c.strokeStyle = "rgba(120,200,226,0.55)";
  c.lineWidth = 4;
  c.setLineDash([18, 12]);
  c.beginPath();
  c.arc(128, 128, 112, 0, Math.PI * 2);
  c.stroke();
  c.setLineDash([]);
  c.lineWidth = 3;
  for (let k = 0; k < 12; k += 1) {
    const a = (k / 12) * Math.PI * 2;
    const r0 = 98;
    const r1 = k % 3 === 0 ? 82 : 91;
    c.beginPath();
    c.moveTo(128 + Math.cos(a) * r0, 128 + Math.sin(a) * r0);
    c.lineTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1);
    c.stroke();
  }
  return new CanvasTexture(cv);
}

export function buildFiber(ctx: AiCtx): AiModule {
  const { group, track, mats } = ctx;
  const pickables: Group[] = [];

  const fiberMat = track(new MeshStandardMaterial({
    color: 0x2a3238, emissive: PALETTE.aiCyan, emissiveIntensity: 0,
    roughness: 0.35, metalness: 0.5,
  }));
  const fiberCurves: QuadraticBezierCurve3[] = [];
  for (const [x, z] of FIBER_RUNS) {
    const mid = new Vector3((x + HUB.x) / 2 - 2, 1.7, (z + HUB.z) / 2 + 2);
    const curve = new QuadraticBezierCurve3(
      new Vector3(x, 0.4, z), mid, HUB.clone(),
    );
    fiberCurves.push(curve);
    group.add(new Mesh(track(new TubeGeometry(curve, 20, 0.08, 6)), fiberMat));
  }

  /* Cable-tray coupling sleeves every ~6 u along each run (one
     InstancedMesh for all runs). Oriented along the curve tangent. */
  const muffeSlots: Array<{ pos: Vector3; tan: Vector3 }> = [];
  for (const curve of fiberCurves) {
    const len = curve.getLength();
    for (let s = 2.5; s < len - 2.5; s += 6) {
      const u = s / len;
      muffeSlots.push({ pos: curve.getPointAt(u), tan: curve.getTangentAt(u).normalize() });
    }
  }
  const muffeMat = track(new MeshStandardMaterial({
    color: 0x262e34, emissive: PALETTE.aiCyan, emissiveIntensity: 0,
    roughness: 0.4, metalness: 0.7,
  }));
  const muffeGeo = track(new CylinderGeometry(0.115, 0.115, 0.34, 10));
  const muffes = track(new InstancedMesh(muffeGeo, muffeMat, muffeSlots.length));
  const dummy = new Object3D();
  const UP = new Vector3(0, 1, 0);
  muffeSlots.forEach((slot, i) => {
    dummy.position.copy(slot.pos);
    dummy.quaternion.setFromUnitVectors(UP, slot.tan);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    muffes.setMatrixAt(i, dummy.matrix);
  });
  muffes.instanceMatrix.needsUpdate = true;
  muffes.frustumCulled = false;
  group.add(muffes);

  /* Hybrid bridge: two thin conduits leave the hub's east side, run low
     across the platform and span the gap to the Q-LAB slab edge (end at
     x = 63, z ±2 — the slab itself stays untouched). Junction panels
     with status LEDs mark the platform edge. The tubes share the main
     fiber material, so the whole spine energizes with ingestion. */
  const bridgeCurves: QuadraticBezierCurve3[] = [];
  const bridgeRoot = new Group();
  bridgeRoot.position.set(34, 0, 0); /* pop-scale grows from the bridge middle */
  const BRIDGE_PORTS = [
    { start: new Vector3(4.2, 0.22, -2.3), mid: new Vector3(34, 0.6, -2.8), end: new Vector3(63, 0.28, -2) },
    { start: new Vector3(4.2, 0.22, -1.7), mid: new Vector3(34, 0.6, 0.8), end: new Vector3(63, 0.28, 2) },
  ];
  const bridgeOff = new Vector3(-34, 0, 0);
  /* Same material family as the main spine, but with its own emissive
     gain (~1.6×) so the hybrid link stays readable from overview distance
     without turning into a neon strip. */
  const bridgeMat = track(new MeshStandardMaterial({
    color: 0x2a3238, emissive: PALETTE.aiCyan, emissiveIntensity: 0,
    roughness: 0.35, metalness: 0.5,
  }));
  for (const port of BRIDGE_PORTS) {
    const world = new QuadraticBezierCurve3(port.start, port.mid, port.end);
    bridgeCurves.push(world);
    const local = new QuadraticBezierCurve3(
      port.start.clone().add(bridgeOff),
      port.mid.clone().add(bridgeOff),
      port.end.clone().add(bridgeOff),
    );
    bridgeRoot.add(new Mesh(track(new TubeGeometry(local, 32, 0.06, 6)), bridgeMat));
  }
  /* Junction panels sit on the conduit path at the platform edge. */
  const panelGeo = track(new BoxGeometry(0.16, 0.6, 0.7));
  const panelsIM = track(new InstancedMesh(panelGeo, mats.rack, 2));
  const bridgeLedMat = track(new MeshBasicMaterial({
    color: 0x86dcef, transparent: true, opacity: 0, depthWrite: false,
  }));
  const bridgeLedGeo = track(new BoxGeometry(0.02, 0.12, 0.4));
  const bridgeLedIM = track(new InstancedMesh(bridgeLedGeo, bridgeLedMat, 2));
  bridgeCurves.forEach((curve, b) => {
    const p = curve.getPoint(0.93); /* platform-edge junction, x ≈ 59 */
    dummy.position.set(p.x - 34, p.y, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    panelsIM.setMatrixAt(b, dummy.matrix);
    /* Status LED on the platform-facing (west) face. */
    dummy.position.set(p.x - 34 - 0.09, p.y + 0.13, p.z);
    dummy.updateMatrix();
    bridgeLedIM.setMatrixAt(b, dummy.matrix);
  });
  panelsIM.instanceMatrix.needsUpdate = true;
  panelsIM.frustumCulled = false;
  bridgeLedIM.instanceMatrix.needsUpdate = true;
  bridgeLedIM.frustumCulled = false;
  bridgeRoot.add(panelsIM);
  bridgeRoot.add(bridgeLedIM);
  group.add(bridgeRoot);
  const flowCurves = [...fiberCurves, ...bridgeCurves];

  /* Central exchange hub — micro data center in a glass drum. */
  const hubRoot = new Group();
  hubRoot.position.copy(HUB);

  /* Lit plinth: dark pedestal shared slab material + two emissive ring
     light fugues + a slowly rotating hazard collar around its base. */
  const plinth = new Mesh(track(new CylinderGeometry(2.02, 2.02, 0.16, 28)), mats.slab);
  plinth.position.y = 0.08;
  hubRoot.add(plinth);
  const fugueMat = track(new MeshBasicMaterial({
    color: 0x67d6ea, transparent: true, opacity: 0,
    blending: AdditiveBlending, depthWrite: false,
  }));
  const fugueOuter = new Mesh(track(new TorusGeometry(2.06, 0.016, 6, 48)), fugueMat);
  fugueOuter.rotation.x = -Math.PI / 2;
  fugueOuter.position.y = 0.03;
  hubRoot.add(fugueOuter);
  const fugueInner = new Mesh(track(new TorusGeometry(1.965, 0.013, 6, 48)), fugueMat);
  fugueInner.rotation.x = -Math.PI / 2;
  fugueInner.position.y = 0.17;
  hubRoot.add(fugueInner);
  const hazardTex = track(hazardTexture());
  hazardTex.wrapS = RepeatWrapping;
  hazardTex.repeat.set(9, 1);
  const collarMat = track(new MeshBasicMaterial({ map: hazardTex }));
  const collar = new Mesh(track(new CylinderGeometry(2.045, 2.045, 0.1, 28, 1, true)), collarMat);
  collar.position.y = 0.08;
  hubRoot.add(collar);

  /* Drum interior: service floor, core column and two arc rows of mini
     racks with glowing front strips (both rows instanced). */
  const interiorFloor = new Mesh(track(new CylinderGeometry(1.88, 1.88, 0.04, 24)), mats.slab);
  interiorFloor.position.y = 0.18;
  hubRoot.add(interiorFloor);
  const coreColumn = new Mesh(track(new CylinderGeometry(0.3, 0.34, 1.15, 12)), mats.rack);
  coreColumn.position.y = 0.755;
  hubRoot.add(coreColumn);
  const rackRows: Array<{ radius: number; count: number; phase: number }> = [
    { radius: 1.32, count: 20, phase: 0.12 },
    { radius: 0.95, count: 14, phase: 0.48 },
  ];
  const rackCount = rackRows.reduce((s, r) => s + r.count, 0);
  const rackGeo = track(new BoxGeometry(0.2, 0.52, 0.12));
  const racksIM = track(new InstancedMesh(rackGeo, mats.rack, rackCount));
  const ledMat = track(new MeshBasicMaterial({
    color: 0x86dcef, transparent: true, opacity: 0, depthWrite: false,
  }));
  const ledGeo = track(new BoxGeometry(0.15, 0.4, 0.02));
  const ledIM = track(new InstancedMesh(ledGeo, ledMat, rackCount));
  {
    let ri = 0;
    for (const row of rackRows) {
      for (let k = 0; k < row.count; k += 1) {
        const a = (k / row.count) * Math.PI * 2 + row.phase;
        const cx = Math.cos(a) * row.radius;
        const cz = Math.sin(a) * row.radius;
        const hS = 0.8 + hash01(ri * 37 + 11) * 0.45;
        const cy = 0.2 + 0.26 * hS;
        /* Rack body, front (LED face) looking outward through the glass. */
        dummy.position.set(cx, cy, cz);
        dummy.rotation.set(0, Math.atan2(cx, cz), 0);
        dummy.scale.set(1, hS, 1);
        dummy.updateMatrix();
        racksIM.setMatrixAt(ri, dummy.matrix);
        /* LED strip on the outward face. */
        dummy.position.set(cx * (1 + 0.072 / row.radius), cy, cz * (1 + 0.072 / row.radius));
        dummy.updateMatrix();
        ledIM.setMatrixAt(ri, dummy.matrix);
        ri += 1;
      }
    }
  }
  racksIM.instanceMatrix.needsUpdate = true;
  racksIM.frustumCulled = false;
  ledIM.instanceMatrix.needsUpdate = true;
  ledIM.frustumCulled = false;
  hubRoot.add(racksIM);
  hubRoot.add(ledIM);

  /* Glass drum, additive core (burst target) and cap + beacon mast. */
  const hubDrum = new Mesh(track(new CylinderGeometry(1.6, 1.9, 1.4, 20)), mats.glass);
  hubDrum.position.y = 0.7;
  hubRoot.add(hubDrum);
  const hubCoreMat = track(new MeshBasicMaterial({
    color: PALETTE.aiBlue, transparent: true, opacity: 0.85,
    blending: AdditiveBlending, depthWrite: false,
  }));
  const hubCore = new Mesh(track(new SphereGeometry(0.55, 14, 10)), hubCoreMat);
  hubCore.position.y = 0.9;
  hubRoot.add(hubCore);
  const cap = new Mesh(track(new CylinderGeometry(1.02, 1.32, 0.12, 20)), mats.roof);
  cap.position.y = 1.46;
  hubRoot.add(cap);
  const mast = new Mesh(track(new CylinderGeometry(0.018, 0.028, 0.55, 6)), mats.frame);
  mast.position.y = 1.795;
  hubRoot.add(mast);
  const beaconMat = track(new MeshBasicMaterial({
    color: 0xe8a75c, transparent: true, opacity: 0.6, depthWrite: false,
  }));
  const beacon = new Mesh(track(new SphereGeometry(0.05, 8, 6)), beaconMat);
  beacon.position.y = 2.095;
  hubRoot.add(beacon);

  /* HUB-01 signage band just under the drum top edge. */
  const signMat = track(new MeshBasicMaterial({
    map: track(hubSignTexture()), transparent: true, opacity: 0, depthWrite: false,
  }));
  const sign = new Mesh(track(new CylinderGeometry(1.66, 1.66, 0.3, 32, 1, true)), signMat);
  sign.position.y = 1.22;
  hubRoot.add(sign);

  /* Dashed ground marking around the hub (decal, drawn once). */
  const decalMat = track(new MeshBasicMaterial({
    map: track(hubGroundTexture()), transparent: true, opacity: 0, depthWrite: false,
  }));
  const decal = new Mesh(track(new PlaneGeometry(6.4, 6.4)), decalMat);
  decal.rotation.x = -Math.PI / 2;
  decal.position.y = 0.03;
  hubRoot.add(decal);

  group.add(hubRoot);
  pickables.push(hubRoot);

  /* Data particles: ambient stream + packages with trailing sprites.
     Three Points layers keep one draw call per size class. */
  const makePoints = (count: number, mat: PointsMaterial) => {
    const xyz = new Float32Array(count * 3);
    const geo = track(new BufferGeometry());
    geo.setAttribute("position", new Float32BufferAttribute(xyz, 3));
    const pts = new Points(geo, mat);
    pts.frustumCulled = false;
    group.add(pts);
    return { xyz, geo };
  };

  const ambSeed = (i: number) => {
    const main = i < AMBIENT_MAIN_N;
    return {
      curve: main
        ? i % fiberCurves.length
        : fiberCurves.length + ((i - AMBIENT_MAIN_N) % bridgeCurves.length),
      bridge: !main,
      speed: (main ? 0.04 : 0.055) + hash01(i * 17 + 3) * 0.05,
      offset: hash01(i * 17 + 5),
    };
  };
  const ambSprite = track(glowSprite("rgba(210,245,255,1)", "rgba(56,189,248,0.55)", 48));
  const dataMat = track(new PointsMaterial({
    size: 0.45, map: ambSprite, transparent: true, opacity: 0,
    blending: AdditiveBlending, depthWrite: false, sizeAttenuation: true,
  }));
  const amb = makePoints(AMBIENT_N, dataMat);

  /* Packages: bright head + 3 trailing sprites, slightly offset sideways.
     Speeds > ambient so packets visibly overtake the background stream. */
  const pkgSeed = (c: number, p: number) => ({
    speed: 0.1 + hash01(c * 31 + p * 7 + 1) * 0.04,
    offset: p / PKG_PER_CURVE + hash01(c * 13 + p * 5 + 2) * 0.1,
  });
  /* Bridge packages: three fast packets per conduit, hub → Q-LAB edge —
     quick enough that the 3-unit gap always shows moving light. */
  const bridgePkg = (b: number) => ({
    curve: fiberCurves.length + (b % bridgeCurves.length),
    speed: 0.18 + hash01(b * 29 + 3) * 0.08,
    offset: (b % 3) / 3 + hash01(b * 41 + 9) * 0.15,
  });
  const headCount = PKG_N;
  const trailCount = PKG_N * TRAIL_PER_PKG;
  const headSprite = track(glowSprite("rgba(238,251,255,1)", "rgba(125,211,252,0.5)", 48));
  const headMat = track(new PointsMaterial({
    size: 1.3, map: headSprite, transparent: true, opacity: 0,
    blending: AdditiveBlending, depthWrite: false, sizeAttenuation: true,
  }));
  const head = makePoints(headCount, headMat);
  const trailSprite = track(glowSprite("rgba(196,236,250,0.95)", "rgba(56,189,248,0.4)", 48));
  const trailMat = track(new PointsMaterial({
    size: 0.6, map: trailSprite, transparent: true, opacity: 0,
    blending: AdditiveBlending, depthWrite: false, sizeAttenuation: true,
  }));
  const trail = makePoints(trailCount, trailMat);

  /* Precompute package arrival times (prog ≈ 1 at the hub) inside the
     data-ingestion window; the burst envelope sums gaussian bumps — a
     pure f(t), so scrubbing back replays every spike identically. */
  const arrivals: number[] = [];
  for (let c = 0; c < fiberCurves.length; c += 1) {
    for (let p = 0; p < PKG_PER_CURVE; p += 1) {
      const ps = pkgSeed(c, p);
      for (let m = 0; m <= 14; m += 1) {
        const ta = (m + 0.985 - ps.offset) / ps.speed;
        if (ta > 40 && ta < 60.5) arrivals.push(ta);
      }
    }
  }

  const apply = (t: number, sun: SunState) => {
    /* Burst envelope: sum of short gaussian bumps at package arrivals. */
    let burst = 0;
    for (let a = 0; a < arrivals.length; a += 1) {
      const d = (t - arrivals[a]) / BURST_WIDTH;
      if (d > -3.5 && d < 3.5) burst += Math.exp(-d * d);
    }
    if (burst > 1) burst = 1;

    /* Fiber spine energizes with data ingestion (P6). */
    const ingestion = ramp(t, 40, 45);
    fiberMat.emissiveIntensity = ingestion * (0.9 + 1.4 * sun.night);
    muffeMat.emissiveIntensity = ingestion * (0.28 + 0.55 * burst);
    dataMat.opacity = ingestion * 0.8;
    headMat.opacity = ingestion;
    trailMat.opacity = ingestion * 0.85;

    /* Exchange hub assembles late in P3 — interior, plinth fugues, collar,
       signage, beacon and ground marking hang in the same 18…21 window. */
    const pop = popEase(ramp(t, 18, 21));
    hubRoot.visible = pop > 0.001;
    if (hubRoot.visible) {
      hubRoot.scale.setScalar(Math.max(0.001, pop));
      const pulse = 0.5 + 0.5 * Math.sin(t * 6);
      hubCoreMat.opacity = Math.min(1, ingestion * (0.5 + 0.45 * pulse) + burst * 0.45);
      hubCore.scale.setScalar(1 + 0.28 * burst);
      fugueMat.opacity = Math.min(0.95, 0.14 * pop + ingestion * (0.3 + 0.5 * burst + 0.12 * pulse));
      ledMat.opacity = Math.min(1, 0.3 * pop + ingestion * (0.38 + 0.35 * flicker(23, t)));
      signMat.opacity = pop * (0.75 + 0.2 * ingestion);
      decalMat.opacity = pop * (0.55 + 0.25 * ingestion);
      beaconMat.opacity = 0.3 + 0.7 * flicker(31, t);
      hazardTex.offset.x = (t * 0.06) % 1;
    }

    /* Hybrid bridge pops late in the ingestion window (41…44). Its tubes
       carry a gentle emissive gain over the main spine (~1.6×) so the
       crossing stays readable from the overview cameras. */
    const bridgePop = popEase(ramp(t, 41, 44));
    bridgeRoot.visible = bridgePop > 0.001;
    if (bridgeRoot.visible) {
      bridgeRoot.scale.setScalar(Math.max(0.001, bridgePop));
      bridgeMat.emissiveIntensity = ingestion * (1.5 + 2.2 * sun.night);
      bridgeLedMat.opacity = Math.min(1, bridgePop * (0.45 + 0.4 * ingestion + 0.25 * flicker(43, t)));
    }

    /* Particle positions: curve.getPoint((t·speed + offset) % 1).
       Bridge particles park below the platform until their conduits pop. */
    if (ingestion > 0.001) {
      for (let i = 0; i < AMBIENT_N; i += 1) {
        const as = ambSeed(i);
        if (as.bridge && t < BRIDGE_FLOW_T) {
          amb.xyz[i * 3] = 0;
          amb.xyz[i * 3 + 1] = PARK_Y;
          amb.xyz[i * 3 + 2] = 0;
          continue;
        }
        const p = flowCurves[as.curve].getPoint((t * as.speed + as.offset) % 1);
        amb.xyz[i * 3] = p.x;
        amb.xyz[i * 3 + 1] = p.y + 0.12;
        amb.xyz[i * 3 + 2] = p.z;
      }
      amb.geo.attributes.position.needsUpdate = true;
      let hi = 0;
      let ti = 0;
      const emitPackage = (
        curve: QuadraticBezierCurve3, speed: number, offset: number, park: boolean,
      ) => {
        if (park) {
          head.xyz[hi] = 0;
          head.xyz[hi + 1] = PARK_Y;
          head.xyz[hi + 2] = 0;
          hi += 3;
          for (let k = 1; k <= TRAIL_PER_PKG; k += 1) {
            trail.xyz[ti] = 0;
            trail.xyz[ti + 1] = PARK_Y;
            trail.xyz[ti + 2] = 0;
            ti += 3;
          }
          return;
        }
        const prog = (t * speed + offset) % 1;
        const hp = curve.getPoint(prog);
        head.xyz[hi] = hp.x;
        head.xyz[hi + 1] = hp.y + 0.14;
        head.xyz[hi + 2] = hp.z;
        hi += 3;
        const tan = curve.getTangent(prog);
        const pl = Math.hypot(tan.x, tan.z) || 1;
        const px = -tan.z / pl;
        const pz = tan.x / pl;
        for (let k = 1; k <= TRAIL_PER_PKG; k += 1) {
          const q = curve.getPoint((prog - k * TRAIL_GAP + 1) % 1);
          const side = (k % 2 === 1 ? 1 : -1) * 0.016 * k;
          trail.xyz[ti] = q.x + px * side;
          trail.xyz[ti + 1] = q.y + 0.1;
          trail.xyz[ti + 2] = q.z + pz * side;
          ti += 3;
        }
      };
      for (let c = 0; c < fiberCurves.length; c += 1) {
        for (let p = 0; p < PKG_PER_CURVE; p += 1) {
          const ps = pkgSeed(c, p);
          emitPackage(fiberCurves[c], ps.speed, ps.offset, false);
        }
      }
      for (let b = 0; b < bridgeCurves.length; b += 1) {
        const bp = bridgePkg(b);
        emitPackage(bridgeCurves[b], bp.speed, bp.offset, t < BRIDGE_FLOW_T);
      }
      head.geo.attributes.position.needsUpdate = true;
      trail.geo.attributes.position.needsUpdate = true;
    }
  };

  return { apply, tick: () => {}, pickables };
}
