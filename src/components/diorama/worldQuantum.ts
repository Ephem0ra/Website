/* RIGHT SIDE — THE WORLD OF QUANTUM COMPUTING.

   A precision research laboratory around one centerpiece: a dilution
   refrigerator built as the iconic "chandelier" — stacked gold-plated
   plates hanging from a frame, connected by braided cable bundles, with
   the quantum processor at its cold core.

   Quantum phenomena are shown as abstract scientific visualizations,
   conceptually accurate (spec):
   - superposition  → vertical probability distributions above qubit orbs
   - entanglement   → correlated qubit links, pairs pulsing in sync
   - quantum gates  → controlled pulses traveling along those links
   - measurement    → a readout flash collapsing one distribution

   Turquoise / silver / violet on gold hardware. Build order (spec PHASE 3):
   chip installed first, then the fridge assembles plate by plate
   (20…32 s), cooling descends in PHASE 4 with a live temperature readout. */

import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Points,
  PointsMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import {
  PALETTE,
  flicker,
  glowSprite,
  hash01,
  popEase,
  ramp,
  type InfoEntry,
  type SunState,
  type World,
} from "./theme";

const FRIDGE = { x: 34, z: -2 };
const QUBITS = 6;
const COL_N = 26;
const ARC_SEG = 24;
const GATE_N = 12;
const ARC_PAIRS: Array<[number, number]> = [[0, 1], [2, 3], [4, 5]];

/* Live temperature readout as a small canvas texture. */
function makeReadout(): {
  mesh: Mesh;
  set(value: string, unit: string): void;
  dispose(): void;
} {
  const cv = document.createElement("canvas");
  cv.width = 256; cv.height = 96;
  const ctx = cv.getContext("2d")!;
  const texture = new CanvasTexture(cv);
  const mat = new MeshBasicMaterial({ map: texture, transparent: true });
  const geo = new PlaneGeometry(5.4, 2.0);
  const mesh = new Mesh(geo, mat);
  const set = (value: string, unit: string) => {
    ctx.clearRect(0, 0, 256, 96);
    ctx.fillStyle = "rgba(6,14,16,0.85)";
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = "rgba(45,212,191,0.5)";
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 252, 92);
    ctx.fillStyle = "#5eead4";
    ctx.font = "600 44px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText(value, 110, 62);
    ctx.font = "500 22px ui-monospace, monospace";
    ctx.textAlign = "left";
    ctx.fillStyle = "#94a3b8";
    ctx.fillText(unit, 196, 60);
    texture.needsUpdate = true;
  };
  return {
    mesh, set,
    dispose() { texture.dispose(); mat.dispose(); geo.dispose(); },
  };
}

export function buildQuantumWorld(): World {
  const group = new Group();
  group.name = "quantumWorld";
  const pickables: Object3D[] = [];
  const disposables: Array<{ dispose(): void }> = [];
  const track = <T extends { dispose(): void }>(x: T): T => { disposables.push(x); return x; };

  const labMat = track(new MeshStandardMaterial({
    color: 0x252c33, roughness: 0.5, metalness: 0.5,
  }));
  const frameMat = track(new MeshStandardMaterial({
    color: PALETTE.qSilver, roughness: 0.32, metalness: 0.9,
  }));
  const goldMat = track(new MeshStandardMaterial({
    color: PALETTE.qGold, roughness: 0.28, metalness: 1.0, envMapIntensity: 1.3,
  }));
  const glassMat = track(new MeshPhysicalMaterial({
    color: 0x0c1a1c, roughness: 0.07, metalness: 0.05,
    transparent: true, opacity: 0.2, envMapIntensity: 1.4,
    side: 2 /* DoubleSide */,
  }));
  const cableMat = track(new MeshStandardMaterial({
    color: 0x2f3a42, roughness: 0.7, metalness: 0.35,
  }));

  /* --- Laboratory pavilion (PHASE 2): glass walls on a raised plinth --- */
  const lab = new Group();
  lab.position.set(FRIDGE.x, 0, FRIDGE.z);
  const plinth = new Mesh(track(new BoxGeometry(30, 0.5, 24)), labMat);
  plinth.position.y = 0.25;
  lab.add(plinth);
  const LW = 13, LD = 10, LH = 8;
  const glassWall = new Mesh(track(new BoxGeometry(LW, LH, LD)), glassMat);
  glassWall.position.y = LH / 2 + 0.5;
  lab.add(glassWall);
  const corners: Array<[number, number]> = [
    [-LW / 2, -LD / 2], [LW / 2, -LD / 2], [-LW / 2, LD / 2], [LW / 2, LD / 2],
  ];
  for (const [cx, cz] of corners) {
    const m = new Mesh(track(new BoxGeometry(0.22, LH + 0.5, 0.22)), frameMat);
    m.position.set(cx, LH / 2 + 0.5, cz);
    lab.add(m);
  }
  const roof = new Mesh(track(new BoxGeometry(LW + 1, 0.4, LD + 1)), labMat);
  roof.position.y = LH + 0.7;
  lab.add(roof);
  const roofGlowMat = new MeshBasicMaterial({ color: PALETTE.qTurquoise });
  disposables.push(roofGlowMat);
  const roofGlow = new Mesh(track(new BoxGeometry(LW + 1.1, 0.07, LD + 1.1)), roofGlowMat);
  roofGlow.position.y = LH + 0.93;
  roofGlow.visible = false;
  lab.add(roofGlow);
  group.add(lab);

  /* --- The dilution refrigerator chandelier (PHASE 3 assembly) --- */
  const fridge = new Group();
  fridge.position.set(0, 0.5, 0);
  const stageY = [7.2, 5.9, 4.6, 3.3, 2.0];
  const stageR = [2.4, 2.15, 1.9, 1.65, 1.4];
  const posts: Mesh[] = [];
  for (const [px, pz] of [[-2.6, -2], [2.6, -2], [-2.6, 2], [2.6, 2]] as const) {
    const post = new Mesh(track(new CylinderGeometry(0.09, 0.09, LH - 1, 8)), frameMat);
    post.position.set(px, (LH - 1) / 2 + 0.5, pz);
    fridge.add(post);
    posts.push(post);
  }
  const topPlate = new Mesh(track(new CylinderGeometry(3.1, 3.1, 0.3, 28)), frameMat);
  topPlate.position.y = LH - 0.4;
  fridge.add(topPlate);
  interface Stage { root: Group; drop: number }
  const stages: Stage[] = [];
  for (let s = 0; s < 5; s += 1) {
    const root = new Group();
    const disk = new Mesh(track(new CylinderGeometry(stageR[s], stageR[s], 0.16, 30)), goldMat);
    disk.position.y = 0.08;
    root.add(disk);
    if (s < 4) {
      for (const [rx, rz] of [[-1.2, -0.9], [1.2, -0.9], [-1.2, 0.9], [1.2, 0.9]] as const) {
        const rod = new Mesh(track(new CylinderGeometry(0.045, 0.045, 1.3, 6)), goldMat);
        rod.position.set(rx, -0.65, rz);
        root.add(rod);
      }
      const pts = [
        new Vector3(-1.7, -0.05, 0.4),
        new Vector3(-2.1, -0.65, 0.7),
        new Vector3(-1.9, -1.25, 0.4),
      ];
      const tube = new Mesh(
        track(new TubeGeometry(new CatmullRomCurve3(pts), 12, 0.05, 5)),
        cableMat,
      );
      root.add(tube);
    }
    if (s >= 2) {
      const can = new Mesh(
        track(new CylinderGeometry(stageR[s] - 0.35, stageR[s] - 0.5, 0.9, 20, 1, true)),
        track(new MeshStandardMaterial({
          color: 0x14171c, roughness: 0.35, metalness: 0.75, side: 2,
        })),
      );
      can.position.y = -0.5;
      root.add(can);
    }
    root.position.y = stageY[s];
    fridge.add(root);
    stages.push({ root, drop: s });
  }
  /* The quantum processor at the cold core. */
  const chipRoot = new Group();
  const chipMount = new Mesh(track(new CylinderGeometry(0.5, 0.62, 0.34, 18)), goldMat);
  chipMount.position.y = -0.2;
  chipRoot.add(chipMount);
  const chipMat = track(new MeshBasicMaterial({ color: 0x134e4a }));
  const chip = new Mesh(track(new BoxGeometry(0.55, 0.06, 0.55)), chipMat);
  chip.position.y = -0.42;
  chipRoot.add(chip);
  const chipPulseMat = track(new MeshBasicMaterial({
    color: PALETTE.qTurquoise, transparent: true, opacity: 0,
    blending: AdditiveBlending, depthWrite: false,
  }));
  const chipPulse = new Mesh(track(new BoxGeometry(0.8, 0.8, 0.8)), chipPulseMat);
  chipPulse.position.y = -0.42;
  chipRoot.add(chipPulse);
  fridge.add(chipRoot);
  group.add(fridge);

  /* --- Control electronics + measurement racks (PHASE 3) --- */
  const racksRoot = new Group();
  racksRoot.position.set(FRIDGE.x - 2, 0, FRIDGE.z + 9.5);
  const rackBodyMat = track(new MeshStandardMaterial({
    color: 0x181d23, roughness: 0.5, metalness: 0.55,
  }));
  const screenMats: MeshBasicMaterial[] = [];
  for (let r = 0; r < 3; r += 1) {
    const rack = new Group();
    rack.position.set(r * 3.4, 0, 0);
    const body = new Mesh(track(new BoxGeometry(2.9, 4.4, 1.6)), rackBodyMat);
    body.position.y = 2.2;
    rack.add(body);
    for (let s = 0; s < 6; s += 1) {
      const sm = track(new MeshBasicMaterial({
        color: 0x0f766e, transparent: true, opacity: 0.85,
      }));
      screenMats.push(sm);
      const screen = new Mesh(track(new PlaneGeometry(1.0, 0.4)), sm);
      screen.position.set(-0.7 + (s % 2) * 1.4, 0.8 + Math.floor(s / 2) * 1.2, 0.81);
      rack.add(screen);
    }
    racksRoot.add(rack);
  }
  group.add(racksRoot);

  /* Coax runs from racks to the fridge. */
  const coaxPts = [
    new Vector3(FRIDGE.x - 6.5, 1.2, FRIDGE.z + 9.5),
    new Vector3(FRIDGE.x - 6.5, 2.6, FRIDGE.z + 4),
    new Vector3(FRIDGE.x - 2.2, 2.2, FRIDGE.z + 1.5),
    new Vector3(FRIDGE.x - 1.4, 1.4, FRIDGE.z - 0.5),
  ];
  const coax = new Mesh(
    track(new TubeGeometry(new CatmullRomCurve3(coaxPts), 24, 0.09, 6)),
    cableMat,
  );
  group.add(coax);

  /* Temperature readout panel on the lab glass. */
  const readout = makeReadout();
  readout.mesh.position.set(FRIDGE.x - 7.4, 4.6, FRIDGE.z + 6.2);
  readout.mesh.rotation.y = 0.5;
  disposables.push(readout);
  group.add(readout.mesh);
  readout.set("293", "K");

  /* --- Cleanroom / chip manufacturing (PHASE 3) --- */
  const fab = new Group();
  fab.position.set(FRIDGE.x + 11, 0, FRIDGE.z + 4);
  const fabBox = new Mesh(track(new BoxGeometry(7, 4.6, 6)), glassMat);
  fabBox.position.y = 2.8;
  fab.add(fabBox);
  const fabFrame = new Mesh(track(new BoxGeometry(7.2, 0.25, 6.2)), frameMat);
  fabFrame.position.y = 5.15;
  fab.add(fabFrame);
  const wafer = new Mesh(track(new CylinderGeometry(0.9, 0.9, 0.07, 24)), frameMat);
  wafer.position.y = 1.6;
  fab.add(wafer);
  const beamMat = track(new MeshBasicMaterial({
    color: PALETTE.qViolet, transparent: true, opacity: 0,
    blending: AdditiveBlending, depthWrite: false,
  }));
  const beam = new Mesh(track(new CylinderGeometry(0.05, 0.28, 2.4, 10, 1, true)), beamMat);
  beam.position.set(0, 2.8, 0);
  fab.add(beam);
  group.add(fab);

  /* --- Qubit visualization field above the fridge (PHASE 4/5) --- */
  const qv = new Group();
  qv.position.set(FRIDGE.x, 0, FRIDGE.z);
  const orbGeo = track(new SphereGeometry(0.22, 12, 10));
  const orbMat = track(new MeshBasicMaterial({ color: 0x99f6e4 }));
  const orbs: Mesh[] = [];
  const orbX: number[] = [];
  for (let i = 0; i < QUBITS; i += 1) {
    const x = (i - (QUBITS - 1) / 2) * 1.9;
    orbX.push(x);
    const orb = new Mesh(orbGeo, orbMat);
    orb.position.set(x, 11.4, 0);
    qv.add(orb);
    orbs.push(orb);
  }
  /* Probability columns (points, gaussian; collapse on measurement). */
  const colGeo = track(new BufferGeometry());
  const colXYZ = new Float32Array(QUBITS * COL_N * 3);
  colGeo.setAttribute("position", new Float32BufferAttribute(colXYZ, 3));
  const colTex = track(glowSprite("rgba(255,255,255,1)", "rgba(94,234,212,0.7)", 48));
  const colMat = track(new PointsMaterial({
    size: 0.3,
    map: colTex,
    color: 0x8ef0dd,
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
  }));
  const columns = new Points(colGeo, colMat);
  columns.frustumCulled = false;
  qv.add(columns);

  /* Entanglement arcs between pairs. */
  const arcGeo = track(new BufferGeometry());
  const arcXYZ = new Float32Array(ARC_PAIRS.length * ARC_SEG * 3);
  arcGeo.setAttribute("position", new Float32BufferAttribute(arcXYZ, 3));
  const arcMat = track(new LineBasicMaterial({
    color: PALETTE.qViolet, transparent: true, opacity: 0,
    blending: AdditiveBlending, depthWrite: false,
  }));
  const arcs = new LineSegments(arcGeo, arcMat);
  arcs.frustumCulled = false;
  qv.add(arcs);

  /* Gate pulses riding the arcs. */
  const gateGeo = track(new BufferGeometry());
  const gateXYZ = new Float32Array(GATE_N * 3);
  gateGeo.setAttribute("position", new Float32BufferAttribute(gateXYZ, 3));
  const gateTex = track(glowSprite("rgba(255,255,255,1)", "rgba(167,139,250,0.8)", 48));
  const gateMat = track(new PointsMaterial({
    size: 0.55,
    map: gateTex,
    color: 0xd6c8ff,
    transparent: true,
    opacity: 0,
    blending: AdditiveBlending,
    depthWrite: false,
  }));
  const gates = new Points(gateGeo, gateMat);
  gates.frustumCulled = false;
  qv.add(gates);
  group.add(qv);

  const arcPoint = (pair: number, u: number, out: Vector3) => {
    const [a, b] = ARC_PAIRS[pair];
    const x = orbX[a] + (orbX[b] - orbX[a]) * u;
    const y = 11.6 + Math.sin(u * Math.PI) * 1.6;
    out.set(x, y, 0);
  };
  const tmpV = new Vector3();

  /* ================= Timeline application ================= */
  const apply = (t: number, sun: SunState) => {
    /* Lab rises (P2). */
    const labP = popEase(ramp(t, 11, 16));
    lab.visible = labP > 0.001;
    lab.scale.set(1, Math.max(0.001, labP), 1);
    const labGlow = ramp(t, 32, 40) * (0.3 + 0.7 * sun.night);
    roofGlow.visible = labGlow > 0.01;
    if (roofGlow.visible) {
      roofGlowMat.color.setRGB(0.18 * labGlow + 0.05, 0.83 * labGlow, 0.75 * labGlow);
    }

    /* Fridge assembles stage by stage + chip (P3). */
    const chipP = popEase(ramp(t, 20, 23));
    chipRoot.visible = chipP > 0.001;
    chipRoot.scale.setScalar(Math.max(0.001, chipP));
    chipPulseMat.opacity =
      ramp(t, 32, 44) * (0.12 + 0.25 * Math.abs(Math.sin(t * 2.2)));
    stages.forEach((st) => {
      const p = popEase(ramp(t, 22 + st.drop * 1.7, 26 + st.drop * 1.7));
      st.root.visible = p > 0.001;
      st.root.position.y = stageY[st.drop] + (1 - p) * 4.5;
    });
    posts.forEach((p, i) => {
      const pp = popEase(ramp(t, 21.5 + i * 0.2, 24 + i * 0.2));
      p.visible = pp > 0.001;
      p.scale.y = Math.max(0.001, pp);
    });
    topPlate.visible = ramp(t, 23, 26) > 0.01;

    /* Racks + screens (P3). */
    const rackP = popEase(ramp(t, 24, 29));
    racksRoot.visible = rackP > 0.001;
    racksRoot.scale.set(1, Math.max(0.001, rackP), 1);
    coax.visible = rackP > 0.5; /* coax runs exist once the racks stand */
    readout.mesh.visible = labP > 0.5; /* the panel hangs on the lab glass */
    const active = ramp(t, 32, 40);
    screenMats.forEach((m, i) => {
      const f = flicker(40 + i, t);
      m.color.setRGB(0.06 + 0.5 * active * f, (0.46 + 0.3 * f) * active, 0.42 * active);
      m.opacity = 0.4 + 0.6 * active;
    });

    /* Cooling descends (P4): 293 K → 0.015 K, exponential feel. */
    const cool = ramp(t, 32, 42);
    if (cool <= 0) readout.set("293", "K");
    else if (cool < 1) {
      const v = 293 * Math.pow(0.015 / 293, cool);
      readout.set(v >= 1 ? String(Math.round(v)) : v.toFixed(3), "K");
    } else readout.set("0.015", "K");

    /* Fab (P3) + lithography beam. */
    const fabP = popEase(ramp(t, 26, 31));
    fab.visible = fabP > 0.001;
    fab.scale.set(1, Math.max(0.001, fabP), 1);
    beamMat.opacity = ramp(t, 28, 44) * (0.25 + 0.3 * Math.abs(Math.sin(t * 1.4)));

    /* Qubit field (P4 forms, P5 operates). */
    const qForm = ramp(t, 34, 40);
    const qOps = ramp(t, 44, 52);
    qv.visible = qForm > 0.001;
    colMat.opacity = 0.75 * qForm;
    /* Measurement cycle: one qubit reads out every ~4 s. */
    const measCycle = 4.2;
    const measQ = Math.floor((((t * 0.24) % 1) * QUBITS + QUBITS)) % QUBITS;
    const measPhase = (t % measCycle) / measCycle;
    const collapse = ramp(measPhase, 0.75, 0.95);
    for (let qi = 0; qi < QUBITS; qi += 1) {
      const c = qi === measQ && qOps > 0.3 ? collapse : 0;
      /* Flash: the measured orb swells briefly. */
      const flash = qi === measQ && qOps > 0.3
        ? Math.max(0, Math.sin(Math.min(1, collapse) * Math.PI)) : 0;
      orbs[qi].scale.setScalar(1 + flash * 0.9);
      for (let k = 0; k < COL_N; k += 1) {
        const idx = (qi * COL_N + k) * 3;
        const u = k / (COL_N - 1); /* 0 top → 1 orb */
        const jit = (hash01(qi * 100 + k) - 0.5) * 0.3 * (1 - c);
        const jit2 = (hash01(qi * 100 + k + 50) - 0.5) * 0.3 * (1 - c);
        /* Collapsed → points gather into a narrow spike near the orb.
           Otherwise the column breathes as a probability cone. */
        const breathe = 1 + 0.12 * Math.sin(t * 1.1 + qi * 1.3 + k);
        const spread = u * (1 - c * 0.92) * breathe;
        colXYZ[idx] = orbX[qi] + jit * (1 - c * 0.7);
        colXYZ[idx + 1] = 11.4 + spread * 3.6 + 0.1;
        colXYZ[idx + 2] = jit2 * (1 - c * 0.7);
      }
    }
    colGeo.attributes.position.needsUpdate = true;

    /* Entanglement arcs + gate pulses (P5). */
    arcMat.opacity = 0.55 * qOps;
    arcs.visible = qOps > 0.01;
    if (arcs.visible) {
      ARC_PAIRS.forEach((_, i) => {
        for (let s = 0; s < ARC_SEG; s += 1) {
          arcPoint(i, s / (ARC_SEG - 1), tmpV);
          const off = (i * ARC_SEG + s) * 3;
          arcXYZ[off] = tmpV.x; arcXYZ[off + 1] = tmpV.y; arcXYZ[off + 2] = tmpV.z;
        }
      });
      arcGeo.attributes.position.needsUpdate = true;
    }
    gateMat.opacity = 0.95 * qOps;
    gates.visible = qOps > 0.01;
    if (gates.visible) {
      for (let i = 0; i < GATE_N; i += 1) {
        const pair = i % ARC_PAIRS.length;
        const u = (t * (0.25 + hash01(i * 7) * 0.2) + hash01(i * 7 + 1)) % 1;
        arcPoint(pair, u, tmpV);
        gateXYZ[i * 3] = tmpV.x; gateXYZ[i * 3 + 1] = tmpV.y; gateXYZ[i * 3 + 2] = tmpV.z;
      }
      gateGeo.attributes.position.needsUpdate = true;
    }
  };

  const tick = () => {};

  /* --- Info + pickables --- */
  const fridgeInfo: InfoEntry = {
    id: "fridge",
    title: "Dilution Refrigerator",
    body: "Five gold-plated cooling stages hang from a rigid frame, each colder than the one above, down to ~15 millikelvin — colder than deep space. Braided lines carry signals up and out; the quantum processor sits at the coldest point.",
  };
  fridge.userData.info = fridgeInfo;
  pickables.push(fridge);
  const labInfo: InfoEntry = {
    id: "qlab",
    title: "Quantum Research Laboratory",
    body: "A glass precision pavilion: dilution refrigerator at its center, control electronics and measurement racks along the wall, a cleanroom for chip manufacturing. Silver, gold and turquoise — instrumentation as architecture.",
  };
  lab.userData.info = labInfo;
  pickables.push(lab);

  return {
    group, apply, tick, pickables,
    dispose() { disposables.forEach((d) => d.dispose()); },
  };
}
