/* AI campus module: the cooling plant (PHASE 2).

   Industrial thermo infrastructure: three packaged cooling towers (lathe
   shells, intake louvers, visible splash-fill in the tower head, fan
   decks with pitched-blade fans under guard rings, service ladders),
   four CRAC units with louvered fronts, roof rails and gridded fan
   guards, a primary/secondary hydronic loop (hall feed mains, north
   header with tower risers, pipe stands, flanges, a two-pump skid with
   pulsing status LEDs) and a water-treatment tank with a live fill
   gauge. A faint additive steam plume rises over the towers once the
   fans spin up.

   The whole plant rises with popEase(ramp(t, 5, 10)); fans spin and the
   plume flows with the hardware phase (ramp(t, 26, 32)); status LEDs
   pulse and drift warmer at night (thermostat logic, f(t, sun)). Every
   animated quantity is a pure function of t → scrub-safe. Repeated
   parts are InstancedMeshes; all resources go through ctx.track. */

import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Points,
  PointsMaterial,
  RepeatWrapping,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from "three";
import {
  flicker,
  glowSprite,
  hash01,
  popEase,
  ramp,
  type SunState,
} from "../theme";
import type { AiCtx, AiModule } from "./context";

/* Splash-fill lattice for the tower heads (dark honeycomb strip). */
function fillTexture(): CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 128; cv.height = 32;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#0c1014";
  c.fillRect(0, 0, 128, 32);
  for (let x = -32; x < 160; x += 8) {
    c.strokeStyle = "#2c3740";
    c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(x, 34); c.lineTo(x + 18, -2); c.stroke();
    c.strokeStyle = "#3b4954";
    c.lineWidth = 1.1;
    c.beginPath(); c.moveTo(x + 8, 34); c.lineTo(x + 26, -2); c.stroke();
  }
  const tex = new CanvasTexture(cv);
  tex.wrapS = tex.wrapT = RepeatWrapping;
  tex.repeat.set(6, 1);
  return tex;
}

/* Fan guard grid for the CRAC tops: rings + spokes on transparency. */
function grillTexture(): CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 128; cv.height = 128;
  const c = cv.getContext("2d")!;
  c.strokeStyle = "rgba(64,78,90,0.95)";
  c.lineWidth = 3;
  for (let r = 14; r <= 58; r += 9) {
    c.beginPath(); c.arc(64, 64, r, 0, Math.PI * 2); c.stroke();
  }
  c.lineWidth = 3.5;
  for (let s = 0; s < 8; s += 1) {
    const a = (s * Math.PI) / 4;
    c.beginPath();
    c.moveTo(64 + Math.cos(a) * 12, 64 + Math.sin(a) * 12);
    c.lineTo(64 + Math.cos(a) * 60, 64 + Math.sin(a) * 60);
    c.stroke();
  }
  c.strokeStyle = "rgba(56,68,79,1)";
  c.lineWidth = 6;
  c.beginPath(); c.arc(64, 64, 61, 0, Math.PI * 2); c.stroke();
  return new CanvasTexture(cv);
}

interface Xform {
  p: [number, number, number];
  r?: [number, number, number];
  /* rotation order, default "YXZ" so pitch applies after yaw */
  ro?: EulerOrder;
  s?: [number, number, number];
}

type EulerOrder = "XYZ" | "YXZ" | "ZXY" | "ZYX" | "YZX" | "XZY";

/* One InstancedMesh per static part batch → 1 draw call for the batch. */
function instanced(geo: BufferGeometry, mat: MeshStandardMaterial | MeshBasicMaterial, items: Xform[]): InstancedMesh {
  const mesh = new InstancedMesh(geo, mat, items.length);
  const dummy = new Object3D();
  items.forEach((it, i) => {
    dummy.position.set(...it.p);
    dummy.rotation.set(it.r?.[0] ?? 0, it.r?.[1] ?? 0, it.r?.[2] ?? 0, it.ro ?? "YXZ");
    dummy.scale.set(it.s?.[0] ?? 1, it.s?.[1] ?? 1, it.s?.[2] ?? 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

export function buildCooling(ctx: AiCtx): AiModule {
  const { group, track, mats } = ctx;
  const pickables: Group[] = [];

  const coolRoot = new Group();
  coolRoot.position.set(-52, 0, -16); /* platform slot (unchanged) */

  /* ================= Materials (dark albedo, tracked) ================= */
  const shellMat = track(new MeshStandardMaterial({
    color: 0x3f4a55, roughness: 0.6, metalness: 0.42, side: DoubleSide,
  }));
  const basinMat = track(new MeshStandardMaterial({
    color: 0x0e2229, roughness: 0.25, metalness: 0.1,
  }));
  const louverMat = track(new MeshStandardMaterial({
    color: 0x2b333b, roughness: 0.55, metalness: 0.5,
  }));
  const fillTex = track(fillTexture());
  const fillMat = track(new MeshStandardMaterial({
    color: 0xb9c4cc, map: fillTex, bumpMap: fillTex, bumpScale: 0.6,
    roughness: 0.7, metalness: 0.3, side: DoubleSide,
  }));
  const deckMat = track(new MeshStandardMaterial({
    color: 0x333c45, roughness: 0.55, metalness: 0.55,
  }));
  const bladeMat = track(new MeshStandardMaterial({
    color: 0x49555f, roughness: 0.38, metalness: 0.7,
  }));
  const grillTex = track(grillTexture());
  const grillMat = track(new MeshStandardMaterial({
    color: 0xb6c0c8, map: grillTex, transparent: true, alphaTest: 0.35,
    roughness: 0.5, metalness: 0.6, side: DoubleSide,
  }));
  const pipeMat = track(new MeshStandardMaterial({
    color: 0x4a5661, roughness: 0.35, metalness: 0.85,
  }));
  const skidMat = track(new MeshStandardMaterial({
    color: 0x2e353d, roughness: 0.6, metalness: 0.5,
  }));
  const motorMat = track(new MeshStandardMaterial({
    color: 0x39434d, roughness: 0.45, metalness: 0.65,
  }));
  const tankMat = track(new MeshStandardMaterial({
    color: 0x46505a, roughness: 0.5, metalness: 0.55,
  }));
  const gaugeGlass = track(new MeshStandardMaterial({
    color: 0x9fd4de, transparent: true, opacity: 0.22, roughness: 0.1,
    metalness: 0.2, depthWrite: false,
  }));
  const levelMat = track(new MeshStandardMaterial({
    color: 0x0a2a33, emissive: 0x22d3ee, emissiveIntensity: 0.8,
    roughness: 0.3, metalness: 0.1,
  }));
  const ledMat = track(new MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));

  /* ================= Cooling towers (x3, instanced) ================= */
  const TOWER_X = [0, 6.2, 12.4];
  /* Lathe profile: basin lip → waist → barrel → head. */
  const profile: Vector2[] = [
    new Vector2(2.72, 0), new Vector2(2.66, 0.35), new Vector2(2.4, 1.5),
    new Vector2(2.14, 3.1), new Vector2(2.02, 5.0), new Vector2(2.02, 6.8),
    new Vector2(2.12, 8.2), new Vector2(2.2, 8.72),
  ];
  const shellGeo = track(new LatheGeometry(profile, 24));
  const basinGeo = track(new CylinderGeometry(2.5, 2.5, 0.06, 24));
  const louverGeo = track(new BoxGeometry(0.3, 0.07, 1.15));
  const fillGeo = track(new CylinderGeometry(1.9, 1.9, 1.05, 20, 1, true));
  const deckGeo = track(new CylinderGeometry(2.32, 2.32, 0.28, 24));
  const plenumGeo = track(new CylinderGeometry(1.12, 1.12, 0.6, 20, 1, true));
  const hubGeo = track(new CylinderGeometry(0.2, 0.23, 0.26, 10));
  const guardGeo = track(new TorusGeometry(1.16, 0.045, 8, 28));
  const railGeo = track(new BoxGeometry(0.06, 8.5, 0.06));
  const rungGeo = track(new BoxGeometry(0.05, 0.05, 0.6));

  /* Lathe profile already carries absolute y (0…8.72) → shells sit at y=0. */
  const towerXforms = TOWER_X.map((x) => ({ p: [x, 0, 0] as [number, number, number] }));
  coolRoot.add(instanced(shellGeo, shellMat, towerXforms));
  coolRoot.add(instanced(basinGeo, basinMat, TOWER_X.map((x) => ({ p: [x, 0.14, 0] as [number, number, number] }))));
  coolRoot.add(instanced(deckGeo, deckMat, TOWER_X.map((x) => ({ p: [x, 8.86, 0] as [number, number, number] }))));
  coolRoot.add(instanced(fillGeo, fillMat, TOWER_X.map((x) => ({ p: [x, 7.9, 0] as [number, number, number] }))));
  coolRoot.add(instanced(plenumGeo, deckMat, TOWER_X.map((x) => ({ p: [x, 9.3, 0] as [number, number, number] }))));
  coolRoot.add(instanced(hubGeo, bladeMat, TOWER_X.map((x) => ({ p: [x, 9.32, 0] as [number, number, number] }))));
  coolRoot.add(instanced(guardGeo, mats.frame, TOWER_X.map((x) => ({ p: [x, 9.62, 0] as [number, number, number], r: [Math.PI / 2, 0, 0] }))));

  /* Intake louvers: two tilted bands that follow the shell taper. */
  const louverItems: Xform[] = [];
  const louverBandR = [2.62, 2.46]; /* shell r at band height + clearance */
  for (const x of TOWER_X) {
    for (let band = 0; band < 2; band += 1) {
      const y = 0.9 + band * 0.7;
      const lr = louverBandR[band];
      for (let k = 0; k < 8; k += 1) {
        const a = (k / 8) * Math.PI * 2 + band * 0.39;
        louverItems.push({
          p: [x + Math.cos(a) * lr, y, Math.sin(a) * lr],
          r: [0.5, -a, 0],
        });
      }
    }
  }
  coolRoot.add(instanced(louverGeo, louverMat, louverItems));

  /* Service ladder on the west tower (west face → deck). */
  coolRoot.add(instanced(railGeo, skidMat, [
    { p: [-2.62, 4.6, 0.3] }, { p: [-2.62, 4.6, -0.3] },
  ]));
  const rungItems: Xform[] = [];
  for (let k = 0; k < 10; k += 1) rungItems.push({ p: [-2.62, 0.55 + k * 0.88, 0] });
  coolRoot.add(instanced(rungGeo, skidMat, rungItems));

  /* Tower fans: one InstancedMesh per fan. The node sits AT the fan
     center so tick's rotation.y spins the blades around their own hub
     (instances live around the local origin). */
  const towerBladeGeo = track(new BoxGeometry(0.95, 0.045, 0.26));
  towerBladeGeo.translate(0.65, 0, 0); /* blade extends radially from hub */
  const towerFans: InstancedMesh[] = TOWER_X.map((x) => {
    const fan = new InstancedMesh(towerBladeGeo, bladeMat, 5);
    fan.position.set(x, 9.34, 0);
    const dummy = new Object3D();
    for (let b = 0; b < 5; b += 1) {
      const a = (b * Math.PI * 2) / 5;
      dummy.position.set(0, 0, 0);
      dummy.rotation.set(0.55, -a, 0, "YXZ"); /* radial, then blade pitch */
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      fan.setMatrixAt(b, dummy.matrix);
    }
    fan.instanceMatrix.needsUpdate = true;
    coolRoot.add(fan);
    return fan;
  });

  /* ================= CRAC units (x4, instanced) ================= */
  const CRAC_X = [1.5, 4.9, 8.3, 11.7];
  const CRAC_Z = 7.5;
  const bodyGeo = track(new BoxGeometry(2.8, 2.4, 2.2));
  const ringGeo = track(new CylinderGeometry(0.95, 0.95, 0.16, 20));
  const cracHubGeo = track(new CylinderGeometry(0.14, 0.16, 0.2, 10));
  const cracBladeGeo = track(new BoxGeometry(0.72, 0.04, 0.2));
  cracBladeGeo.translate(0.56, 0, 0);
  const grillGeo = track(new CylinderGeometry(1.0, 1.0, 0.02, 20));
  const slatGeo = track(new BoxGeometry(2.0, 0.09, 0.06));
  const postGeo = track(new BoxGeometry(0.05, 0.5, 0.05));
  const barXGeo = track(new BoxGeometry(2.7, 0.05, 0.05));
  const barZGeo = track(new BoxGeometry(0.05, 0.05, 2.0));

  coolRoot.add(instanced(bodyGeo, mats.rack, CRAC_X.map((x) => ({ p: [x, 1.2, CRAC_Z] as [number, number, number] }))));
  coolRoot.add(instanced(ringGeo, mats.frame, CRAC_X.map((x) => ({ p: [x, 2.5, CRAC_Z] as [number, number, number] }))));
  coolRoot.add(instanced(cracHubGeo, bladeMat, CRAC_X.map((x) => ({ p: [x, 2.56, CRAC_Z] as [number, number, number] }))));
  coolRoot.add(instanced(grillGeo, grillMat, CRAC_X.map((x) => ({ p: [x, 2.68, CRAC_Z] as [number, number, number] }))));

  /* Louvered service fronts (south face). */
  const slatItems: Xform[] = [];
  for (const x of CRAC_X) {
    for (let k = 0; k < 4; k += 1) {
      slatItems.push({ p: [x, 0.55 + k * 0.38, CRAC_Z + 1.12], r: [0.35, 0, 0] });
    }
  }
  coolRoot.add(instanced(slatGeo, louverMat, slatItems));

  /* Perimeter maintenance railing on each unit roof. */
  const postItems: Xform[] = [];
  const barXItems: Xform[] = [];
  const barZItems: Xform[] = [];
  for (const x of CRAC_X) {
    for (const dx of [-1.32, 1.32]) {
      for (const dz of [-1.0, 1.0]) {
        postItems.push({ p: [x + dx, 2.65, CRAC_Z + dz] });
      }
    }
    barXItems.push({ p: [x, 2.9, CRAC_Z - 1.0] }, { p: [x, 2.9, CRAC_Z + 1.0] });
    barZItems.push({ p: [x - 1.32, 2.9, CRAC_Z] }, { p: [x + 1.32, 2.9, CRAC_Z] });
  }
  coolRoot.add(instanced(postGeo, skidMat, postItems));
  coolRoot.add(instanced(barXGeo, skidMat, barXItems));
  coolRoot.add(instanced(barZGeo, skidMat, barZItems));

  /* CRAC fans: one InstancedMesh per fan, node at the fan center. */
  const cracFans: InstancedMesh[] = CRAC_X.map((x) => {
    const fan = new InstancedMesh(cracBladeGeo, bladeMat, 4);
    fan.position.set(x, 2.58, CRAC_Z);
    const dummy = new Object3D();
    for (let b = 0; b < 4; b += 1) {
      const a = (b * Math.PI) / 2;
      dummy.position.set(0, 0, 0);
      dummy.rotation.set(0.6, -a, 0, "YXZ");
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      fan.setMatrixAt(b, dummy.matrix);
    }
    fan.instanceMatrix.needsUpdate = true;
    coolRoot.add(fan);
    return fan;
  });

  /* ================= Hydronic loop (primary/secondary) ================= */
  /* Hall feed mains: run along the hall's north wall and enter it. */
  for (const [y, r] of [[0.5, 0.12], [0.9, 0.12]] as const) {
    const main = new Mesh(track(new CylinderGeometry(r, r, 11, 10)), pipeMat);
    main.rotation.z = Math.PI / 2;
    main.position.set(12.5, y, 0.6);
    coolRoot.add(main);
  }
  /* Secondary headers north of the towers (supply + return). */
  for (const [y, r, z] of [[0.55, 0.16, -4.6], [0.95, 0.12, -5.4]] as const) {
    const header = new Mesh(track(new CylinderGeometry(r, r, 20, 10)), pipeMat);
    header.rotation.z = Math.PI / 2;
    header.position.set(3.5, y, z);
    coolRoot.add(header);
  }
  /* Tower risers: short spools from each tower's north face. */
  const stubGeo = track(new CylinderGeometry(0.13, 0.13, 1, 10));
  const stubItems: Xform[] = [];
  for (const x of TOWER_X) {
    stubItems.push({ p: [x, 0.55, -3.7], r: [Math.PI / 2, 0, 0], ro: "XYZ", s: [1, 1.9, 1] });
    stubItems.push({ p: [x, 0.95, -4.05], r: [Math.PI / 2, 0, 0], ro: "XYZ", s: [1, 2.7, 1] });
  }
  coolRoot.add(instanced(stubGeo, pipeMat, stubItems));
  /* Junction elbows + header end caps. */
  const elbowGeo = track(new SphereGeometry(0.2, 10, 8));
  const elbowItems: Xform[] = [];
  for (const x of TOWER_X) {
    elbowItems.push({ p: [x, 0.55, -4.6] }, { p: [x, 0.95, -5.4] });
  }
  elbowItems.push({ p: [13.5, 0.55, -4.6] }, { p: [13.5, 0.95, -5.4] });
  elbowItems.push({ p: [-6.5, 0.55, -4.6] }, { p: [-6.5, 0.95, -5.4] });
  coolRoot.add(instanced(elbowGeo, pipeMat, elbowItems));
  /* Flanges: collar rings on mains, headers and the tank inlet. */
  const flangeGeo = track(new CylinderGeometry(1, 1, 1, 12));
  const flangeItems: Xform[] = [];
  for (const x of [9, 15]) {
    flangeItems.push({ p: [x, 0.5, 0.6], r: [0, 0, Math.PI / 2], ro: "XYZ", s: [0.21, 0.09, 0.21] });
    flangeItems.push({ p: [x, 0.9, 0.6], r: [0, 0, Math.PI / 2], ro: "XYZ", s: [0.21, 0.09, 0.21] });
  }
  for (const x of [-1.5, 5, 11]) flangeItems.push({ p: [x, 0.55, -4.6], r: [0, 0, Math.PI / 2], ro: "XYZ", s: [0.25, 0.1, 0.25] });
  for (const x of [-3, 2.5, 8]) flangeItems.push({ p: [x, 0.95, -5.4], r: [0, 0, Math.PI / 2], ro: "XYZ", s: [0.21, 0.09, 0.21] });
  coolRoot.add(instanced(flangeGeo, mats.frame, flangeItems));
  /* Pipe stands under both headers (unit box, anchored at its base). */
  const standGeo = track(new BoxGeometry(0.09, 1, 0.09));
  standGeo.translate(0, 0.5, 0);
  const standItems: Xform[] = [];
  for (const x of [-4.5, 0.5, 5.5, 10.5]) {
    standItems.push({ p: [x, 0, -4.6], s: [1, 0.39, 1] });
    standItems.push({ p: [x, 0, -5.4], s: [1, 0.83, 1] });
  }
  coolRoot.add(instanced(standGeo, skidMat, standItems));

  /* ================= Pump station (two pumps on a skid) ================= */
  const SKID = { x: 10.8, z: -6.9 };
  const skid = new Mesh(track(new BoxGeometry(4.6, 0.18, 1.5)), skidMat);
  skid.position.set(SKID.x, 0.09, SKID.z);
  coolRoot.add(skid);
  const voluteGeo = track(new CylinderGeometry(0.45, 0.45, 0.44, 16));
  const motorGeo = track(new BoxGeometry(0.9, 0.5, 0.5));
  const couplingGeo = track(new CylinderGeometry(0.11, 0.11, 0.3, 10));
  const spoolGeo = track(new CylinderGeometry(0.14, 0.14, 0.7, 10));
  coolRoot.add(instanced(voluteGeo, motorMat, [0, 1].map((i) => ({
    p: [SKID.x - 1.2 + i * 2.4, 0.62, SKID.z] as [number, number, number],
    r: [Math.PI / 2, 0, 0], ro: "XYZ",
  }))));
  coolRoot.add(instanced(motorGeo, motorMat, [0, 1].map((i) => ({
    p: [SKID.x - 2.15 + i * 2.4, 0.62, SKID.z] as [number, number, number],
  }))));
  coolRoot.add(instanced(couplingGeo, mats.frame, [0, 1].map((i) => ({
    p: [SKID.x - 1.62 + i * 2.4, 0.62, SKID.z] as [number, number, number],
    r: [0, 0, Math.PI / 2], ro: "XYZ",
  }))));
  coolRoot.add(instanced(spoolGeo, pipeMat, [0, 1].map((i) => ({
    p: [SKID.x - 1.2 + i * 2.4, 1.15, SKID.z] as [number, number, number],
  }))));

  /* ================= Water-treatment tank with fill gauge ================= */
  const TANK = { x: -6.2, z: -5.0, r: 1.3, h: 3.1 };
  const tank = new Mesh(track(new CylinderGeometry(TANK.r, TANK.r, TANK.h, 22)), tankMat);
  tank.position.set(TANK.x, TANK.h / 2, TANK.z);
  coolRoot.add(tank);
  const tankRoof = new Mesh(track(new CylinderGeometry(0.12, TANK.r + 0.06, 0.5, 22)), tankMat);
  tankRoof.position.set(TANK.x, TANK.h + 0.25, TANK.z);
  coolRoot.add(tankRoof);
  const ribGeo = track(new TorusGeometry(TANK.r + 0.02, 0.045, 6, 26));
  coolRoot.add(instanced(ribGeo, skidMat, [0.5, 1.3, 2.1, 2.9].map((y) => ({
    p: [TANK.x, y, TANK.z] as [number, number, number],
    r: [Math.PI / 2, 0, 0],
  }))));
  /* Fill gauge on the west face: glass tube + emissive level column. */
  const gaugeX = TANK.x - TANK.r - 0.1;
  const gaugeGlassMesh = new Mesh(track(new CylinderGeometry(0.1, 0.1, 1.9, 10)), gaugeGlass);
  gaugeGlassMesh.position.set(gaugeX, 1.4, TANK.z);
  coolRoot.add(gaugeGlassMesh);
  const levelGeo = track(new CylinderGeometry(0.055, 0.055, 1.8, 8));
  levelGeo.translate(0, 0.9, 0); /* anchor at the bottom → scale.y = level */
  const levelMesh = new Mesh(levelGeo, levelMat);
  levelMesh.position.set(gaugeX, 0.5, TANK.z);
  coolRoot.add(levelMesh);

  /* ================= Steam plume over the towers (additive points) ================= */
  const STEAM_N = 12; /* 4 per tower */
  const steamPos = new Float32Array(STEAM_N * 3);
  const steamCol = new Float32Array(STEAM_N * 3);
  const steamGeo = track(new BufferGeometry());
  const steamPosAttr = new BufferAttribute(steamPos, 3).setUsage(DynamicDrawUsage);
  const steamColAttr = new BufferAttribute(steamCol, 3).setUsage(DynamicDrawUsage);
  steamGeo.setAttribute("position", steamPosAttr);
  steamGeo.setAttribute("color", steamColAttr);
  const steamTex = track(glowSprite("rgba(200,236,255,0.85)", "rgba(130,195,235,0.3)"));
  const steamMat = track(new PointsMaterial({
    size: 1.5, map: steamTex, transparent: true, opacity: 0,
    depthWrite: false, blending: AdditiveBlending, vertexColors: true,
  }));
  const steam = new Points(steamGeo, steamMat);
  steam.frustumCulled = false;
  coolRoot.add(steam);

  /* ================= Status LEDs (instanced, per-instance color) ================= */
  /* 3 tower decks + 4 CRAC roofs + 2 pump motors. */
  const ledGeo = track(new SphereGeometry(0.09, 8, 6));
  const ledPositions: Array<[number, number, number]> = [
    ...TOWER_X.map((x) => [x, 9.1, 2.1] as [number, number, number]),
    ...CRAC_X.map((x) => [x + 1.15, 2.45, CRAC_Z + 0.85] as [number, number, number]),
    ...[0, 1].map((i) => [SKID.x - 2.15 + i * 2.4, 0.95, SKID.z] as [number, number, number]),
  ];
  const leds = new InstancedMesh(ledGeo, ledMat, ledPositions.length);
  {
    const dummy = new Object3D();
    ledPositions.forEach((p, i) => {
      dummy.position.set(...p);
      dummy.updateMatrix();
      leds.setMatrixAt(i, dummy.matrix);
      leds.setColorAt(i, new Color(1, 1, 1));
    });
    leds.instanceMatrix.needsUpdate = true;
  }
  coolRoot.add(leds);

  group.add(coolRoot);
  pickables.push(coolRoot);

  /* Scratch color objects (allocated once — apply stays allocation-free). */
  const coolLed = new Color(0.16, 0.95, 0.72); /* green-cyan, plant OK */
  const warmLed = new Color(0.95, 0.62, 0.28); /* amber, night drift */
  const ledColor = new Color();

  const apply = (t: number, sun: SunState) => {
    /* Cooling plant: infrastructure phase (5…10) — window unchanged. */
    const coolP = popEase(ramp(t, 5, 10));
    coolRoot.visible = coolP > 0.001;
    if (coolRoot.visible) coolRoot.scale.set(1, Math.max(0.001, coolP), 1);

    /* Fans + plume share the hardware phase (26…32) — window unchanged. */
    const fanOn = ramp(t, 26, 32);
    steamMat.opacity = 0.5 * fanOn;
    steam.visible = coolRoot.visible && fanOn > 0.001;

    /* Tank fills as the plant rises, then breathes (make-up water cycle). */
    const lvl = 0.1 + ramp(t, 5, 12) * (0.62 + 0.09 * Math.sin(t * 0.21));
    levelMesh.scale.y = Math.max(0.03, lvl);
    levelMat.emissiveIntensity = 0.55 + 0.45 * fanOn;

    /* Status LEDs: gentle pulse, brighter once fans run; thermostat
       drifts the hue toward warm amber at night. */
    for (let i = 0; i < ledPositions.length; i += 1) {
      const isPump = i >= ledPositions.length - 2;
      const pulse = 0.72 + 0.28 * Math.sin(t * (isPump ? 3.4 : 2.1) + i * 1.9);
      const glow = (0.3 + 0.7 * fanOn) * pulse * (0.9 + 0.1 * flicker(i * 17 + 3, t * 0.5));
      ledColor.copy(coolLed).lerp(warmLed, sun.night * 0.55).multiplyScalar(0.25 + 0.75 * glow);
      leds.setColorAt(i, ledColor);
    }
    if (leds.instanceColor) leds.instanceColor.needsUpdate = true;
  };

  const tick = (_dt: number, t: number) => {
    /* Fans spin up with the hardware phase; angle is f(t) → scrub-safe. */
    const spin = ramp(t, 26, 32) * 5;
    towerFans.forEach((f, i) => { f.rotation.y = t * spin * 0.5 + i * 1.7; });
    cracFans.forEach((f, i) => { f.rotation.y = t * spin + (i + 3) * 1.7; });

    /* Steam plume: rise/spread/fade are pure functions of t. */
    for (let i = 0; i < STEAM_N; i += 1) {
      const tower = i % 3;
      const tx = TOWER_X[tower];
      const h1 = hash01(i * 31 + 7);
      const h2 = hash01(i * 57 + 11);
      const phase = hash01(i * 13 + 1);
      const cycle = (t * 0.045 + phase) % 1;
      const fade = Math.pow(Math.sin(Math.PI * cycle), 1.2);
      const y = 9.6 + cycle * 4.4;
      const spread = 0.4 + cycle * 1.3;
      steamPos[i * 3] = tx + (h1 - 0.5) * spread * 2;
      steamPos[i * 3 + 1] = y;
      steamPos[i * 3 + 2] = (h2 - 0.5) * spread * 2;
      const b = fade * (0.5 + 0.5 * h2);
      steamCol[i * 3] = 0.72 * b;
      steamCol[i * 3 + 1] = 0.88 * b;
      steamCol[i * 3 + 2] = b;
    }
    steamPosAttr.needsUpdate = true;
    steamColAttr.needsUpdate = true;
  };

  return { apply, tick, pickables };
}
