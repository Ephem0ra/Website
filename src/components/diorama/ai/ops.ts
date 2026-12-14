/* AI campus module: operations & command (PHASE 3/8/9).

   The ops building rises in P3 as a control tower: dark podium, cantilevered
   glazed command cab (window-band emissive), mullions, roof-edge LED strip
   and an f(t) rotating roof radar. The forecourt adds a status stele,
   marked parking bays and a small charging island — all inside the same
   19…22 pop window. The evaluation screens appear in P8 (EVAL · MMLU /
   SAFETY · RED-TEAM / TRAIN · LOSS with a falling loss curve), each on a
   readable stand: base plate, post and a cable dagger down to the ground.
   The deployment terminals on the east edge light up in P9 with cabinet
   enclosures at the mast feet, per-terminal flickering status LED rows,
   cabinet→mast cable stubs and hub→terminal links with data beads. */

import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Line,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  QuadraticBezierCurve3,
  SphereGeometry,
  Vector3,
} from "three";
import { PALETTE, clamp01, flicker, hash01, popEase, ramp, type SunState } from "../theme";
import { HUB, evalScreenTexture, type AiCtx, type AiModule } from "./context";

/* TRAIN · LOSS readout: the loss curve is traced up to the current
   progress; redrawn only when the progress bucket changes (dirty-check,
   same discipline as evalScreenTexture in context.ts). */
function lossScreenTexture(): { tex: CanvasTexture; draw(p: number): void } {
  const cv = document.createElement("canvas");
  cv.width = 256; cv.height = 160;
  const g = cv.getContext("2d")!;
  const tex = new CanvasTexture(cv);
  let lastBucket = -1;
  /* Deterministic decay trace with seeded wobble. */
  const lossAt = (x: number) =>
    0.19 + 2.31 * Math.exp(-3.4 * x)
    + (hash01(1000 + Math.floor(x * 60)) - 0.5) * 0.09 * Math.exp(-1.8 * x);
  const draw = (p: number) => {
    const bucket = Math.floor(p * 40);
    if (bucket === lastBucket) return;
    lastBucket = bucket;
    g.fillStyle = "#04070c";
    g.fillRect(0, 0, 256, 160);
    g.strokeStyle = "rgba(80,180,220,0.5)";
    g.strokeRect(4, 4, 248, 152);
    g.fillStyle = "#7dd3fc";
    g.font = "600 15px monospace";
    g.fillText("TRAIN · LOSS", 18, 30);
    const cur = lossAt(Math.max(0.0001, p));
    g.fillStyle = "#e8f6ff";
    g.font = "700 22px monospace";
    g.fillText(cur.toFixed(4), 148, 30);
    g.font = "500 10px monospace";
    g.fillStyle = "#7dd3fc";
    g.fillText(`STEP ${Math.floor(p * 12000)}`, 148, 46);
    /* Plot frame + grid. */
    g.strokeStyle = "rgba(125,211,252,0.16)";
    g.beginPath();
    for (let i = 0; i <= 3; i += 1) {
      const y = 56 + (i * 80) / 3;
      g.moveTo(18, y); g.lineTo(238, y);
    }
    g.stroke();
    /* Curve traced up to the current progress. */
    g.strokeStyle = "#38bdf8";
    g.lineWidth = 2;
    g.beginPath();
    const steps = 48;
    const drawn = Math.max(1, Math.floor(steps * p));
    for (let s = 0; s <= drawn; s += 1) {
      const x = (s / steps) * Math.max(p, 1 / steps);
      const px = 18 + (s / steps) * 220;
      const py = 136 - (lossAt(x) / 2.6) * 80;
      if (s === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.stroke();
    g.lineWidth = 1;
    /* Endpoint marker. */
    g.fillStyle = "#a5edfa";
    g.beginPath();
    g.arc(18 + p * 220, 136 - (cur / 2.6) * 80, 3, 0, Math.PI * 2);
    g.fill();
    tex.needsUpdate = true;
  };
  draw(0);
  return { tex, draw };
}

/* Forecourt status stele: phase-aware readout + overall progress bar,
   redrawn only when stage or bar bucket changes (dirty-check). */
function steleStatusTexture(): { tex: CanvasTexture; draw(t: number): void } {
  const cv = document.createElement("canvas");
  cv.width = 96; cv.height = 160;
  const g = cv.getContext("2d")!;
  const tex = new CanvasTexture(cv);
  let lastKey = "";
  const draw = (t: number) => {
    const stage = t < 52 ? 0 : t < 56 ? 1 : 2;
    const bar = Math.floor(clamp01(t / 60) * 20);
    const key = `${stage}:${bar}`;
    if (key === lastKey) return;
    lastKey = key;
    g.fillStyle = "#04070c";
    g.fillRect(0, 0, 96, 160);
    g.strokeStyle = "rgba(80,180,220,0.5)";
    g.strokeRect(3, 3, 90, 154);
    g.fillStyle = "#7dd3fc";
    g.font = "700 11px monospace";
    g.fillText("OPS · STATUS", 10, 24);
    g.fillStyle = "#e8f6ff";
    g.font = "600 10px monospace";
    g.fillText(stage === 0 ? "TRAIN · RUN" : stage === 1 ? "EVAL · PASS" : "DEPLOY · LIVE", 10, 48);
    for (let i = 0; i < 3; i += 1) {
      g.fillStyle = i <= stage ? "#38bdf8" : "rgba(56,189,248,0.15)";
      g.fillRect(10 + i * 14, 62, 10, 6);
    }
    g.fillStyle = "rgba(125,211,252,0.2)";
    g.fillRect(10, 120, 76, 8);
    g.fillStyle = "#38bdf8";
    g.fillRect(10, 120, 76 * (bar / 20), 8);
    g.fillStyle = "#7dd3fc";
    g.font = "500 9px monospace";
    g.fillText(`T+${Math.floor(t)}S`, 10, 146);
    tex.needsUpdate = true;
  };
  draw(0);
  return { tex, draw };
}

export function buildOps(ctx: AiCtx): AiModule {
  const { group, track, mats } = ctx;
  const pickables: Group[] = [];
  const dummy = new Object3D();
  const scratch = new Color();
  const cyan = new Color(PALETTE.aiCyan);
  const lampWhite = new Color(0.75, 0.9, 1.0);

  /* --- Ops building (PHASE 3): control tower with glazed command cab --- */
  const OPS = { x: 20, z: -8, w: 15, d: 10 };
  const opsRoot = new Group();
  opsRoot.position.set(OPS.x, 0, OPS.z);

  /* Command-cab glazing: one continuous window band with seeded pane
     brightness; every box face maps the full strip, so the band reads on
     all four sides of the cantilevered cab. */
  const cabTex = track((() => {
    const cv = document.createElement("canvas");
    cv.width = 256; cv.height = 48;
    const g = cv.getContext("2d")!;
    g.fillStyle = "#0a0e13";
    g.fillRect(0, 0, 256, 48);
    for (let x = 4; x < 252; x += 10) {
      const h = hash01(x * 61 + 7);
      if (h < 0.18) continue; /* a few dark, unlit panes */
      g.fillStyle = h > 0.8
        ? `rgba(190,235,255,${0.5 + h * 0.4})`
        : `rgba(80,160,210,${0.25 + h * 0.4})`;
      g.fillRect(x, 12, 6, 22);
    }
    return new CanvasTexture(cv);
  })());
  const cabMat = track(new MeshStandardMaterial({
    color: 0x0a0e13, emissive: 0xffffff, emissiveIntensity: 0.7,
    emissiveMap: cabTex, map: cabTex, roughness: 0.4, metalness: 0.2,
  }));
  /* Restrained cyan accents shared by roof-edge LED and bollard tops. */
  const accentMat = track(new MeshBasicMaterial({
    color: PALETTE.aiCyan, transparent: true, opacity: 0,
    blending: AdditiveBlending, depthWrite: false,
  }));
  const radarBarMat = track(new MeshStandardMaterial({
    color: 0x39424c, emissive: PALETTE.aiCyan, emissiveIntensity: 0.35,
    roughness: 0.4, metalness: 0.6,
  }));

  const PODIUM_H = 3.2;
  const CAB_H = 2.0;
  const CAB_W = OPS.w + 1.2;
  const CAB_D = OPS.d + 1.2;
  const collarY = 0.3 + PODIUM_H + 0.2;      /* 3.7 */
  const cabY = collarY + 0.2 + CAB_H / 2;    /* 4.85 */
  const roofY = cabY + CAB_H / 2 + 0.1;      /* 5.95, roof overlaps the cab top */

  const opsSlab = new Mesh(track(new BoxGeometry(OPS.w + 2, 0.24, OPS.d + 2)), mats.slab);
  opsSlab.position.y = 0.12;
  opsRoot.add(opsSlab);
  const opsBody = new Mesh(track(new BoxGeometry(OPS.w, PODIUM_H, OPS.d)), mats.wall);
  opsBody.position.y = 0.3 + PODIUM_H / 2;
  opsRoot.add(opsBody);
  const opsCollar = new Mesh(track(new BoxGeometry(OPS.w + 0.5, 0.4, OPS.d + 0.5)), mats.roof);
  opsCollar.position.y = collarY;
  opsRoot.add(opsCollar);
  const opsCab = new Mesh(track(new BoxGeometry(CAB_W, CAB_H, CAB_D)), cabMat);
  opsCab.position.y = cabY;
  opsRoot.add(opsCab);
  const opsShell = new Mesh(track(new BoxGeometry(CAB_W + 0.14, CAB_H, CAB_D + 0.14)), mats.glass);
  opsShell.position.y = cabY;
  opsRoot.add(opsShell);
  /* Mullions: 4 cab corners + 4 edge midpoints, one instanced draw call. */
  const mullions = new InstancedMesh(track(new BoxGeometry(0.12, CAB_H, 0.12)), mats.frame, 8);
  track(mullions);
  {
    const mx = CAB_W / 2 - 0.06;
    const mz = CAB_D / 2 - 0.06;
    const spots: Array<[number, number]> = [
      [-mx, -mz], [mx, -mz], [-mx, mz], [mx, mz], [0, -mz], [0, mz], [-mx, 0], [mx, 0],
    ];
    spots.forEach(([x, z], i) => {
      dummy.position.set(x, cabY, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mullions.setMatrixAt(i, dummy.matrix);
    });
    mullions.instanceMatrix.needsUpdate = true;
    mullions.computeBoundingSphere();
  }
  opsRoot.add(mullions);
  const opsRoof = new Mesh(track(new BoxGeometry(OPS.w + 1.6, 0.3, OPS.d + 1.6)), mats.roof);
  opsRoof.position.y = roofY;
  opsRoot.add(opsRoof);
  /* Roof-edge LED: 4 fascia strips just under the roof overhang. */
  const roofLed = new InstancedMesh(track(new BoxGeometry(1, 0.06, 0.07)), accentMat, 4);
  track(roofLed);
  {
    const lenX = OPS.w + 1.4;
    const lenZ = OPS.d + 1.4;
    const ledY = roofY - 0.19;
    const led: Array<[number, number, number, number]> = [
      [0, ledY, OPS.d / 2 + 0.72, lenX],
      [0, ledY, -(OPS.d / 2 + 0.72), lenX],
      [OPS.w / 2 + 0.72, ledY, 0, lenZ],
      [-(OPS.w / 2 + 0.72), ledY, 0, lenZ],
    ];
    led.forEach(([x, y, z, len], i) => {
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, i < 2 ? 0 : Math.PI / 2, 0);
      dummy.scale.set(len, 1, 1);
      dummy.updateMatrix();
      roofLed.setMatrixAt(i, dummy.matrix);
    });
    roofLed.instanceMatrix.needsUpdate = true;
    roofLed.computeBoundingSphere();
  }
  opsRoot.add(roofLed);
  /* Roof radar: mast + rotating bar, angle is a pure function of t. */
  const radarMast = new Mesh(track(new CylinderGeometry(0.05, 0.08, 1.7, 6)), mats.frame);
  radarMast.position.set(-5.6, roofY + 0.15 + 0.85, 0);
  opsRoot.add(radarMast);
  const radarBar = new Mesh(track(new BoxGeometry(1.7, 0.1, 0.14)), radarBarMat);
  radarBar.position.set(-5.6, roofY + 0.15 + 1.62, 0);
  opsRoot.add(radarBar);
  /* Ground-level glass door on the podium front. */
  const opsDoor = new Mesh(track(new BoxGeometry(0.95, 1.75, 0.06)), mats.glass);
  opsDoor.position.set(3.6, 0.3 + 0.875, OPS.d / 2 + 0.02);
  opsRoot.add(opsDoor);

  /* --- Forecourt (same 19…22 window): stele, parking bays, charging --- */
  const stele = steleStatusTexture();
  track(stele.tex);
  const steleFaceMat = track(new MeshBasicMaterial({
    map: stele.tex, transparent: true, opacity: 0,
  }));
  const steleBody = new Mesh(track(new BoxGeometry(0.55, 2.2, 0.4)), mats.roof);
  steleBody.position.set(-9.2, 1.1, 7.2);
  opsRoot.add(steleBody);
  const steleFace = new Mesh(track(new PlaneGeometry(0.42, 1.5)), steleFaceMat);
  steleFace.position.set(-9.2, 1.45, 7.41);
  opsRoot.add(steleFace);
  /* Marked parking bays: 4 divider stripes + 3 stop bars, one draw call. */
  const parkingMat = track(new MeshStandardMaterial({
    color: 0x39424c, roughness: 0.9, metalness: 0.15,
  }));
  const parking = new InstancedMesh(track(new BoxGeometry(1, 0.02, 1)), parkingMat, 7);
  track(parking);
  {
    const stripes = [1.2, 3.0, 4.8, 6.6];
    stripes.forEach((x, i) => {
      dummy.position.set(x, 0.012, 7.6);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.1, 1, 1.9);
      dummy.updateMatrix();
      parking.setMatrixAt(i, dummy.matrix);
    });
    [2.1, 3.9, 5.7].forEach((x, i) => {
      dummy.position.set(x, 0.012, 6.72);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1.7, 1, 0.12);
      dummy.updateMatrix();
      parking.setMatrixAt(4 + i, dummy.matrix);
    });
    parking.instanceMatrix.needsUpdate = true;
    parking.computeBoundingSphere();
  }
  opsRoot.add(parking);
  /* Charging island: slab, two bollards, emissive bollard tops. */
  const chargeBase = new Mesh(track(new BoxGeometry(1.8, 0.14, 1.3)), mats.slab);
  chargeBase.position.set(9.4, 0.07, 7.6);
  opsRoot.add(chargeBase);
  const bollards = new InstancedMesh(track(new CylinderGeometry(0.1, 0.12, 0.8, 8)), mats.frame, 2);
  track(bollards);
  const bollardTops = new InstancedMesh(track(new SphereGeometry(0.09, 8, 6)), accentMat, 2);
  track(bollardTops);
  {
    const spots: Array<[number, number]> = [[9.0, 7.3], [9.8, 7.9]];
    spots.forEach(([x, z], i) => {
      dummy.position.set(x, 0.54, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      bollards.setMatrixAt(i, dummy.matrix);
      dummy.position.y = 0.98;
      dummy.updateMatrix();
      bollardTops.setMatrixAt(i, dummy.matrix);
    });
    bollards.instanceMatrix.needsUpdate = true;
    bollards.computeBoundingSphere();
    bollardTops.instanceMatrix.needsUpdate = true;
    bollardTops.computeBoundingSphere();
  }
  opsRoot.add(bollards);
  opsRoot.add(bollardTops);
  group.add(opsRoot);

  /* --- Monitoring screens (PHASE 8): eval, safety and training loss --- */
  const evalA = evalScreenTexture("EVAL · MMLU");
  const evalB = evalScreenTexture("SAFETY · RED-TEAM");
  const loss = lossScreenTexture();
  track(evalA.tex); track(evalB.tex); track(loss.tex);
  const screenRoot = new Group();
  const STANDS = [
    new Vector3(-18, 0, -1.5),
    new Vector3(-14.6, 0, -3.7),
    new Vector3(-11.2, 0, -5.9),
  ];
  const screens: Array<{ mesh: Mesh; mat: MeshBasicMaterial; src: typeof evalA }> = [];
  const panelsSrc = [evalA, evalB, loss];
  /* Posts, base plates and cable daggers: one instanced draw call each. */
  const posts = new InstancedMesh(track(new CylinderGeometry(0.07, 0.1, 2.4, 8)), mats.frame, 3);
  track(posts);
  const bases = new InstancedMesh(track(new CylinderGeometry(0.34, 0.4, 0.07, 10)), mats.frame, 3);
  track(bases);
  const daggers = new InstancedMesh(track(new CylinderGeometry(0.028, 0.028, 1, 6)), mats.frame, 3);
  track(daggers);
  const daggerUp = new Vector3(0, 1, 0);
  const daggerDir = new Vector3();
  panelsSrc.forEach((src, i) => {
    const sp = STANDS[i];
    dummy.position.set(sp.x, 1.2, sp.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    posts.setMatrixAt(i, dummy.matrix);
    dummy.position.set(sp.x, 0.035, sp.z);
    dummy.updateMatrix();
    bases.setMatrixAt(i, dummy.matrix);
    /* Cable dagger: short angled stub from the post down into the ground. */
    daggerDir.set(0.6, -0.53, 0.42).normalize();
    dummy.position.set(sp.x + 0.3, 0.28, sp.z + 0.21);
    dummy.quaternion.setFromUnitVectors(daggerUp, daggerDir);
    dummy.scale.set(1, 0.85, 1);
    dummy.updateMatrix();
    daggers.setMatrixAt(i, dummy.matrix);
    const mat = new MeshBasicMaterial({ map: src.tex, transparent: true, opacity: 0 });
    track(mat);
    const panel = new Mesh(track(new PlaneGeometry(2.6, 1.62)), mat);
    panel.position.set(sp.x, 2.9, sp.z);
    screenRoot.add(panel);
    screens.push({ mesh: panel, mat, src });
  });
  posts.instanceMatrix.needsUpdate = true;
  bases.instanceMatrix.needsUpdate = true;
  daggers.instanceMatrix.needsUpdate = true;
  posts.computeBoundingSphere();
  bases.computeBoundingSphere();
  daggers.computeBoundingSphere();
  screenRoot.add(posts);
  screenRoot.add(bases);
  screenRoot.add(daggers);
  dummy.quaternion.identity();
  group.add(screenRoot);

  /* --- Deployment terminals (PHASE 9): edge PoPs on the east platform --- */
  const TERM_COUNT = 6;
  const termRoot = new Group();
  const termPositions: Vector3[] = [];
  for (let i = 0; i < TERM_COUNT; i += 1) {
    termPositions.push(new Vector3(48 + (i % 2) * 3, 0, -24 + i * 9.5));
  }
  /* Masts and dishes: instanced (was 12 individual meshes). */
  const masts = new InstancedMesh(track(new CylinderGeometry(0.09, 0.14, 4.4, 8)), mats.frame, TERM_COUNT);
  track(masts);
  const dishes = new InstancedMesh(
    track(new SphereGeometry(0.7, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2)), mats.frame, TERM_COUNT,
  );
  track(dishes);
  /* Beacon tips: per-terminal brightness rides in the instance color. */
  const tipMat = track(new MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 1,
    blending: AdditiveBlending, depthWrite: false,
  }));
  const tips = new InstancedMesh(track(new SphereGeometry(0.22, 10, 8)), tipMat, TERM_COUNT);
  track(tips);
  /* Cabinet enclosures at the mast feet, growing in per terminal. */
  const cabinets = new InstancedMesh(track(new BoxGeometry(0.8, 1.4, 0.6)), mats.rack, TERM_COUNT);
  track(cabinets);
  cabinets.frustumCulled = false;
  /* Status LED rows: 4 lamps per cabinet, per-lamp seeded flicker. */
  const ledRowMat = track(new MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: 1,
    blending: AdditiveBlending, depthWrite: false,
  }));
  const ledRow = new InstancedMesh(track(new BoxGeometry(0.11, 0.05, 0.025)), ledRowMat, TERM_COUNT * 4);
  track(ledRow);
  termPositions.forEach((p, i) => {
    dummy.position.set(p.x, 2.2, p.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    masts.setMatrixAt(i, dummy.matrix);
    dummy.position.set(p.x, 4.4, p.z);
    dummy.rotation.set(Math.PI * 0.62, 0, 0);
    dummy.updateMatrix();
    dishes.setMatrixAt(i, dummy.matrix);
    dummy.rotation.set(0, 0, 0);
    dummy.position.set(p.x, 4.62, p.z);
    dummy.updateMatrix();
    tips.setMatrixAt(i, dummy.matrix);
    scratch.copy(cyan).multiplyScalar(0);
    tips.setColorAt(i, scratch);
    for (let j = 0; j < 4; j += 1) {
      dummy.position.set(p.x - 1.05 + (j - 1.5) * 0.12, 0.95, p.z + 0.315);
      dummy.updateMatrix();
      ledRow.setMatrixAt(i * 4 + j, dummy.matrix);
      scratch.copy(j % 3 === 0 ? lampWhite : cyan).multiplyScalar(0);
      ledRow.setColorAt(i * 4 + j, scratch);
    }
  });
  masts.instanceMatrix.needsUpdate = true;
  dishes.instanceMatrix.needsUpdate = true;
  tips.instanceMatrix.needsUpdate = true;
  ledRow.instanceMatrix.needsUpdate = true;
  masts.computeBoundingSphere();
  dishes.computeBoundingSphere();
  tips.computeBoundingSphere();
  ledRow.computeBoundingSphere();
  if (tips.instanceColor) tips.instanceColor.needsUpdate = true;
  if (ledRow.instanceColor) ledRow.instanceColor.needsUpdate = true;
  termRoot.add(masts);
  termRoot.add(dishes);
  termRoot.add(tips);
  termRoot.add(cabinets);
  termRoot.add(ledRow);
  /* Cabinet → mast cable stubs: one LineSegments draw call. */
  const cabCableMat = track(new LineBasicMaterial({
    color: 0x39424c, transparent: true, opacity: 0,
  }));
  const cablePts: Vector3[] = [];
  for (const p of termPositions) {
    cablePts.push(new Vector3(p.x - 0.68, 1.38, p.z));
    cablePts.push(new Vector3(p.x - 0.1, 2.6, p.z));
  }
  const cabCables = new LineSegments(
    track(new BufferGeometry().setFromPoints(cablePts)), cabCableMat,
  );
  termRoot.add(cabCables);
  group.add(termRoot);

  /* Deployment links: hub → each terminal, additive lines with data beads. */
  const linkMat = track(new LineBasicMaterial({
    color: PALETTE.aiCyan, transparent: true, opacity: 0,
    blending: AdditiveBlending, depthWrite: false,
  }));
  const linkCurves: QuadraticBezierCurve3[] = [];
  for (const p of termPositions) {
    const curve = new QuadraticBezierCurve3(
      HUB.clone().setY(1.2),
      new Vector3((HUB.x + p.x) / 2, 5 + (p.z + 24) * 0.05, (HUB.z + p.z) / 2),
      p.clone().setY(4.5),
    );
    linkCurves.push(curve);
    const geo = track(new BufferGeometry().setFromPoints(curve.getPoints(24)));
    termRoot.add(new Line(geo, linkMat));
  }
  const beadMat = track(new MeshBasicMaterial({
    color: PALETTE.aiCyan, transparent: true, opacity: 0,
    blending: AdditiveBlending, depthWrite: false,
  }));
  const beads = new InstancedMesh(track(new SphereGeometry(0.1, 8, 6)), beadMat, TERM_COUNT);
  track(beads);
  beads.frustumCulled = false;
  termRoot.add(beads);

  const apply = (t: number, sun: SunState) => {
    /* Ops control tower rises with the exchange hub (P3 tail); every tower
       and forecourt detail hangs in the same 19…22 window. */
    const opsP = popEase(ramp(t, 19, 22));
    opsRoot.visible = opsP > 0.001;
    if (opsRoot.visible) opsRoot.scale.set(1, Math.max(0.001, opsP), 1);
    cabMat.emissiveIntensity = opsP * (0.3 + 0.55 * sun.night);
    accentMat.opacity = opsP * (0.2 + 0.45 * sun.night);
    steleFaceMat.opacity = opsP;
    radarBar.rotation.y = t * 1.4;
    stele.draw(t);

    /* Evaluation screens (P8): appear, values rise with t. */
    const evalP = ramp(t, 52, 53.5);
    screenRoot.visible = evalP > 0.001;
    if (screenRoot.visible) {
      screens[0].src.draw(ramp(t, 52.5, 60) * 0.963);
      screens[1].src.draw(ramp(t, 53, 60) * 0.991);
      screens[2].src.draw(ramp(t, 52.8, 60));
      for (const s of screens) {
        s.mat.opacity = evalP;
        s.mesh.visible = evalP > 0.01;
      }
    }

    /* Deployment (P9): cabinets grow, tips + LED rows light up staggered,
       links and beads carry the model to the edge. */
    const deploy = ramp(t, 56, 59);
    termRoot.visible = deploy > 0.001;
    linkMat.opacity = ramp(t, 56, 58) * 0.55;
    beadMat.opacity = deploy * 0.7;
    cabCableMat.opacity = ramp(t, 56, 58) * 0.9;
    if (termRoot.visible) {
      for (let i = 0; i < TERM_COUNT; i += 1) {
        const p = termPositions[i];
        const local = ramp(t, 56 + i * 0.45, 57.6 + i * 0.45);
        /* Cabinet grows out of the slab slightly ahead of its tip. */
        const grow = popEase(ramp(t, 56 + i * 0.45, 57.3 + i * 0.45));
        dummy.position.set(p.x - 1.05, 0.7 * grow, p.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(Math.max(0.001, grow), Math.max(0.001, grow), Math.max(0.001, grow));
        dummy.updateMatrix();
        cabinets.setMatrixAt(i, dummy.matrix);
        /* Beacon tip brightness rides the stagger. */
        scratch.copy(cyan).multiplyScalar(local * (0.7 + 0.3 * sun.night));
        tips.setColorAt(i, scratch);
        /* Status LEDs: individual flicker, hash-seeded (scrub-safe). */
        for (let j = 0; j < 4; j += 1) {
          const f = flicker(i * 13 + j, t);
          scratch.copy(j % 3 === 0 ? lampWhite : cyan)
            .multiplyScalar(local * (0.25 + 0.75 * f));
          ledRow.setColorAt(i * 4 + j, scratch);
        }
        /* One data bead per link, gliding hub → terminal. */
        const bp = ((t - 56) * 0.085 + i * 0.19) % 1;
        dummy.position.copy(linkCurves[i].getPoint(bp));
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        beads.setMatrixAt(i, dummy.matrix);
      }
      cabinets.instanceMatrix.needsUpdate = true;
      beads.instanceMatrix.needsUpdate = true;
      if (tips.instanceColor) tips.instanceColor.needsUpdate = true;
      if (ledRow.instanceColor) ledRow.instanceColor.needsUpdate = true;
    }
  };

  return { apply, tick: () => {}, pickables };
}
