/* AI campus module: site life — AGV robots (PHASE 4+) and the tiny
   construction crew (PHASE 4). Motion is a pure function of the master
   timeline t (loop position, walk phase), so scrubbing stays exact.

   Site-life detail layer (Q-LAB reference: small but readable figures):
   - AGVs: rolling wheels at true surface speed, spinning lidar puck,
     amber warning beacon, cyan cargo light edge (4 instanced batches).
   - Crew: instanced mini-figures (torso/legs/arms/head/helmet/vest)
     with hash01 pose variants — walking, carrying rack units, kneeling.
   - Props: pallet stacks growing through the hardware window along the
     supply loop, two forklift statues parked at the aisle ends (crew
     window only) and blinking safety bollards along the AGV lane.

   All repeated parts are InstancedMesh batches (19 draw calls total);
   the old per-worker sphere crew (24 draw calls) is gone. */

import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  SphereGeometry,
  Vector3,
  type BufferGeometry,
  type Material,
} from "three";
import { PALETTE, flicker, hash01, popEase, ramp } from "../theme";
import { HALLS, type AiCtx, type AiModule } from "./context";

/* AGV patrol loop around the main hall. */
export const AGV_PATH: Array<[number, number]> = [
  [-52, -16], [-18, -16], [-18, 2], [-52, 2],
];

const CREW = 12;

/* Loop perimeter — wheels roll at the AGVs' true surface speed
   (the patrol rate t * 0.018 of the loop fraction is unchanged). */
const PERIM = AGV_PATH.reduce((s, p, i) => {
  const q = AGV_PATH[(i + 1) % 4];
  return s + Math.hypot(q[0] - p[0], q[1] - p[1]);
}, 0);
const WHEEL_R = 0.16;

const UP = new Vector3(0, 1, 0);
const AXIS_X = new Vector3(1, 0, 0);
const AMBER = 0xffa63d;

export function buildLife(ctx: AiCtx): AiModule {
  const { group, track, mats } = ctx;
  const pickables: Group[] = [];

  /* Reusable transform temps — no per-frame allocation. */
  const dummy = new Object3D();
  const qYaw = new Quaternion();
  const qSpin = new Quaternion();
  const qPart = new Quaternion();
  const qA = new Quaternion();
  const qB = new Quaternion();
  const qC = new Quaternion();
  const v = new Vector3();
  const col = new Color();
  const setInst = (
    mesh: InstancedMesh, i: number,
    px: number, py: number, pz: number,
    quat: Quaternion, sx: number, sy = sx, sz = sx,
  ) => {
    dummy.position.set(px, py, pz);
    dummy.quaternion.copy(quat);
    dummy.scale.set(Math.max(0.001, sx), Math.max(0.001, sy), Math.max(0.001, sz));
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  };

  /* ================= AGV robots ================= */

  const agvRoot = new Group();
  const agvMat = track(new MeshStandardMaterial({
    color: 0x2c343c, roughness: 0.45, metalness: 0.6,
  }));
  const agvGlowMat = track(new MeshBasicMaterial({ color: PALETTE.aiCyan }));
  const agvs: Group[] = [];
  for (let i = 0; i < 4; i += 1) {
    const g = new Group();
    const body = new Mesh(track(new BoxGeometry(1.5, 0.5, 1.1)), agvMat);
    body.position.y = 0.35;
    g.add(body);
    const cargo = new Mesh(track(new BoxGeometry(1.1, 0.35, 0.8)), mats.frame);
    cargo.position.y = 0.78;
    g.add(cargo);
    const strip = new Mesh(track(new BoxGeometry(1.52, 0.07, 1.12)), agvGlowMat);
    strip.position.y = 0.12;
    g.add(strip);
    agvRoot.add(g);
    agvs.push(g);
  }
  group.add(agvRoot);
  pickables.push(agvRoot);

  /* AGV detail layer: wheels, lidar puck, warning beacon, cargo edge. */
  const wheelGeo = track(new CylinderGeometry(WHEEL_R, WHEEL_R, 0.1, 10));
  wheelGeo.rotateZ(Math.PI / 2); /* axle along local x */
  const wheelMat = track(new MeshStandardMaterial({
    color: 0x11151a, roughness: 0.6, metalness: 0.4,
  }));
  const agvWheels = new InstancedMesh(wheelGeo, wheelMat, 16);
  const lidarGeo = track(new CylinderGeometry(0.1, 0.12, 0.09, 12));
  const lidarMat = track(new MeshStandardMaterial({
    color: 0x18222c, roughness: 0.35, metalness: 0.6,
    emissive: PALETTE.aiCyan, emissiveIntensity: 0.35,
  }));
  const agvLidar = new InstancedMesh(lidarGeo, lidarMat, 4);
  const beaconGeo = track(new SphereGeometry(0.055, 8, 6));
  const agvBeacon = new InstancedMesh(
    beaconGeo, track(new MeshBasicMaterial({ color: 0xffffff })), 4,
  );
  const edgeGeo = track(new BoxGeometry(1.16, 0.035, 0.86));
  const agvEdge = new InstancedMesh(
    edgeGeo,
    track(new MeshBasicMaterial({ color: PALETTE.aiCyan, transparent: true, opacity: 0.85 })),
    4,
  );
  for (const m of [agvWheels, agvLidar, agvBeacon, agvEdge]) {
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    agvRoot.add(m);
  }
  for (let i = 0; i < 4; i += 1) agvBeacon.setColorAt(i, col.setHex(AMBER));

  /* ================= Construction crew ================= */

  const crewRoot = new Group();
  const jacketMat = track(new MeshStandardMaterial({
    color: 0xd8dce2, roughness: 0.7, metalness: 0.1,
  }));
  const pantsMat = track(new MeshStandardMaterial({
    color: 0x2b3138, roughness: 0.7, metalness: 0.1,
  }));
  const skinMat = track(new MeshStandardMaterial({
    color: 0xd7a981, roughness: 0.65, metalness: 0.05,
  }));
  const vestMat = track(new MeshStandardMaterial({
    color: 0xff9d3c, roughness: 0.5, metalness: 0.1,
    emissive: 0x4a2508, emissiveIntensity: 0.3,
  }));
  const helmetMat = track(new MeshBasicMaterial({ color: 0xffb84d }));
  const torsoGeo = track(new CylinderGeometry(0.085, 0.1, 0.24, 8));
  const legGeo = track(new BoxGeometry(0.045, 0.17, 0.05));
  const armGeo = track(new BoxGeometry(0.035, 0.15, 0.04));
  const headGeo = track(new SphereGeometry(0.06, 8, 6));
  const helmetGeo = track(new SphereGeometry(0.075, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2));
  helmetGeo.scale(1, 0.72, 1);
  const vestGeo = track(new BoxGeometry(0.2, 0.055, 0.17));
  const loadGeo = track(new BoxGeometry(0.2, 0.14, 0.3));

  /* Pose roster (build-time constants from hash01): 0 walk · 1 carry · 2 kneel. */
  const speed: number[] = [];
  const offset: number[] = [];
  const pose: number[] = [];
  for (let i = 0; i < CREW; i += 1) {
    speed.push(0.9 + hash01(i * 23) * 0.7);
    offset.push(hash01(i * 29) * 30);
    const h = hash01(i * 7 + 3);
    pose.push(h < 0.45 ? 0 : h < 0.75 ? 1 : 2);
  }
  const carriers: number[] = [];
  const carrierSlot: number[] = new Array(CREW).fill(-1);
  for (let i = 0; i < CREW; i += 1) {
    if (pose[i] === 1) {
      carrierSlot[i] = carriers.length;
      carriers.push(i);
    }
  }

  const mkInst = (geo: BufferGeometry, mat: Material, count: number) => {
    const m = new InstancedMesh(geo, mat, count);
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    crewRoot.add(m);
    return m;
  };
  const cTorso = mkInst(torsoGeo, jacketMat, CREW);
  const cLegs = mkInst(legGeo, pantsMat, CREW * 2);
  const cArms = mkInst(armGeo, jacketMat, CREW * 2);
  const cHead = mkInst(headGeo, skinMat, CREW);
  const cHelm = mkInst(helmetGeo, helmetMat, CREW);
  const cVest = mkInst(vestGeo, vestMat, CREW);
  const cLoad = mkInst(loadGeo, mats.rack, Math.max(1, carriers.length));
  cLoad.count = carriers.length;
  group.add(crewRoot);

  /* Forklift statues parked at the aisle ends (crew window only). */
  const flMat = track(new MeshStandardMaterial({
    color: 0xd9a13b, roughness: 0.5, metalness: 0.3,
  }));
  const flDarkMat = track(new MeshStandardMaterial({
    color: 0x8d949c, roughness: 0.4, metalness: 0.7,
  }));
  const flBody = mkInst(track(new BoxGeometry(0.52, 0.34, 0.76)), flMat, 2);
  const flMast = mkInst(track(new BoxGeometry(0.05, 0.95, 0.05)), flDarkMat, 8);
  const flFork = mkInst(track(new BoxGeometry(0.16, 0.03, 0.5)), flDarkMat, 4);
  const flRoof = mkInst(track(new BoxGeometry(0.5, 0.035, 0.55)), flMat, 2);
  const flWheelGeo = track(new CylinderGeometry(0.09, 0.09, 0.08, 10));
  flWheelGeo.rotateZ(Math.PI / 2);
  const flWheel = mkInst(flWheelGeo, wheelMat, 8);
  /* Parked just outside the crew's walk range, forks facing into the aisle. */
  const FLS: Array<{ x: number; z: number; yaw: number }> = [
    { x: -48.8, z: -3.2, yaw: Math.PI / 2 },
    { x: -23.2, z: -12, yaw: -Math.PI / 2 },
  ];

  /* ================= Construction traffic (PHASE 2 pre-history) =================

     Three site vehicles busy BEFORE the AGVs and crew take over: a mixer
     truck shuttling the north service lane (z ≈ 27.5, clear of the
     substation yard at z ≈ 17…20 and the ops block at x ≥ 12), a flatbed
     hauling one rack run east, and an excavator working hall 1's
     foundation. One shared unit-box geometry + per-instance scales keep
     the whole layer at 6 extra draw calls; materials are reused from the
     forklift set. Instance matrices are zero-scaled at rest, so unwritten
     slots never flash at the origin. */

  const vehRoot = new Group();
  const unitBox = track(new BoxGeometry(1, 1, 1));
  const drumGeo = track(new CylinderGeometry(0.28, 0.4, 1.05, 10));
  const vAmber = new InstancedMesh(unitBox, flMat, 3); /* vehicle cabs */
  const vSteel = new InstancedMesh(unitBox, flDarkMat, 4); /* chassis, bed, bucket */
  const vDark = new InstancedMesh(unitBox, wheelMat, 4); /* tracks, boom, stick */
  const vDrum = new InstancedMesh(drumGeo, flDarkMat, 1);
  const vWheels = new InstancedMesh(wheelGeo, wheelMat, 12);
  const vLoad = new InstancedMesh(unitBox, mats.rack, 1);
  for (const m of [vAmber, vSteel, vDark, vDrum, vWheels, vLoad]) {
    m.instanceMatrix.setUsage(DynamicDrawUsage);
    vehRoot.add(m);
  }
  /* Zero every slot so never-written instances stay invisible. */
  dummy.position.set(0, -10, 0);
  dummy.quaternion.identity();
  dummy.scale.setScalar(0.001);
  dummy.updateMatrix();
  for (const m of [vAmber, vSteel, vDark, vDrum, vWheels, vLoad]) {
    for (let i = 0; i < m.count; i += 1) m.setMatrixAt(i, dummy.matrix);
  }
  group.add(vehRoot);

  const LANE_Z = 27.5;

  /* ================= Props on the supply loop ================= */

  const palletMesh = new InstancedMesh(
    track(new BoxGeometry(0.95, 0.13, 0.75)),
    track(new MeshStandardMaterial({ color: 0x6e5638, roughness: 0.8, metalness: 0.05 })),
    20,
  );
  const crateMesh = new InstancedMesh(
    track(new BoxGeometry(0.62, 0.3, 0.5)),
    track(new MeshStandardMaterial({ color: 0x39424c, roughness: 0.55, metalness: 0.4 })),
    12,
  );
  palletMesh.instanceMatrix.setUsage(DynamicDrawUsage);
  crateMesh.instanceMatrix.setUsage(DynamicDrawUsage);
  group.add(palletMesh, crateMesh);

  /* Staging clusters just OUTSIDE the AGV lane; the cooling plant
     (x −54.7…−36.9 around z −16) and the rack annex (z ≤ −13.5) stay clear. */
  const stacks: Array<[number, number, number]> = [
    [-30.5, -17.2, 3], [-26.5, -17.3, 2], [-22.5, -17.2, 2], [-19.6, -17.3, 1],
    [-16.8, -12.2, 2], [-16.8, -8.8, 2],
    [-53.1, -7, 2], [-53.1, -2, 1],
    [-30, 3, 2],
  ];
  const pallets: Array<{ x: number; y: number; z: number; ry: number; start: number; crate: boolean }> = [];
  let pk = 0;
  for (const [cx, cz, n] of stacks) {
    for (let level = 0; level < n; level += 1) {
      const k = pk;
      pk += 1;
      pallets.push({
        x: cx + (hash01(k * 11) - 0.5) * 0.14,
        y: 0.065 + level * 0.16,
        z: cz + (hash01(k * 17) - 0.5) * 0.14,
        ry: (hash01(k * 11) - 0.5) * 0.3,
        start: 24 + hash01(k * 37) * 5.5,
        crate: hash01(k * 53) > 0.45,
      });
    }
  }
  palletMesh.count = pallets.length;
  const crates: number[] = [];
  pallets.forEach((p, k) => { if (p.crate) crates.push(k); });
  crateMesh.count = crates.length;

  /* Blinking safety bollards along the lane (static matrices, live colors). */
  const markers = new InstancedMesh(
    track(new CylinderGeometry(0.035, 0.05, 0.32, 6)),
    track(new MeshBasicMaterial({ color: 0xffffff })),
    10,
  );
  const MARKERS: Array<[number, number]> = [
    [-44, -16.7], [-32, -16.7], [-21, -16.7],
    [-17.45, -7], [-17.45, 2.55],
    [-38, 2.7], [-26, 2.7],
    [-52.55, -12], [-52.55, -2], [-52.55, 2.55],
  ];
  MARKERS.forEach(([mx, mz], i) => {
    dummy.position.set(mx, 0.16, mz);
    dummy.quaternion.identity();
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    markers.setMatrixAt(i, dummy.matrix);
    markers.setColorAt(i, col.setHex(AMBER));
  });
  group.add(markers);

  /* ================= Timeline tick (pure f(t)) ================= */

  const tick = (_dt: number, t: number) => {
    /* Construction traffic: pre-history before AGV + crew (t 6…21). */
    vehRoot.visible = t > 5.9 && t < 22.2;
    if (vehRoot.visible) {
      const mixerOn = popEase(ramp(t, 6, 6.8)) * (1 - popEase(ramp(t, 13.4, 14)));
      const flatOn = popEase(ramp(t, 14, 14.8)) * (1 - popEase(ramp(t, 20.2, 21)));
      const digOn = popEase(ramp(t, 6, 7)) * (1 - popEase(ramp(t, 20, 22)));
      let nA = 0;
      let nS = 0;
      let nD = 0;
      let nW = 0;
      const putA = (px: number, py: number, pz: number, q: Quaternion, sx: number, sy: number, sz: number) => { setInst(vAmber, nA++, px, py, pz, q, sx, sy, sz); };
      const putS = (px: number, py: number, pz: number, q: Quaternion, sx: number, sy: number, sz: number) => { setInst(vSteel, nS++, px, py, pz, q, sx, sy, sz); };
      const putD = (px: number, py: number, pz: number, q: Quaternion, sx: number, sy: number, sz: number) => { setInst(vDark, nD++, px, py, pz, q, sx, sy, sz); };

      /* Mixer truck: ping-pong passes along the lane, drum spinning. */
      if (mixerOn > 0.01) {
        const ph = (t - 6) / 4;
        const fr = ph - Math.floor(ph);
        const u = 1 - Math.abs(fr * 2 - 1);
        const dir = fr < 0.5 ? 1 : -1; /* +1 east · -1 west */
        const mx = -52 + u * 58;
        qYaw.setFromAxisAngle(UP, (dir * Math.PI) / 2);
        v.set(0, 0.5, 0).multiplyScalar(mixerOn).applyQuaternion(qYaw);
        putS(mx + v.x, v.y, LANE_Z + v.z, qYaw, mixerOn, 0.32 * mixerOn, 2.7 * mixerOn);
        v.set(0, 0.9, 0.85).multiplyScalar(mixerOn).applyQuaternion(qYaw);
        putA(mx + v.x, v.y, LANE_Z + v.z, qYaw, 0.85 * mixerOn, 0.6 * mixerOn, 0.7 * mixerOn);
        /* Drum tilted rear-up, spinning around its own axis. */
        qSpin.setFromAxisAngle(AXIS_X, -0.38);
        qPart.setFromAxisAngle(UP, t * 4);
        qSpin.multiply(qPart);
        qPart.copy(qYaw).multiply(qSpin);
        v.set(0, 0.95, -0.4).multiplyScalar(mixerOn).applyQuaternion(qYaw);
        setInst(vDrum, 0, mx + v.x, v.y, LANE_Z + v.z, qPart, mixerOn, mixerOn, mixerOn);
        for (let k = 0; k < 6; k += 1) {
          const side = k % 2 === 0 ? 1 : -1;
          const ax = k < 2 ? 0.95 : k < 4 ? 0.05 : -0.85;
          v.set(side * 0.52, 0.19, ax).multiplyScalar(mixerOn).applyQuaternion(qYaw);
          qPart.setFromAxisAngle(AXIS_X, t * 16).premultiply(qYaw);
          setInst(vWheels, nW++, mx + v.x, v.y, LANE_Z + v.z, qPart, 1.15 * mixerOn, 1.15 * mixerOn, 1.15 * mixerOn);
        }
      }

      /* Flatbed truck: one long haul east with a rack load, fades at x=8. */
      if (flatOn > 0.01) {
        const fx = -52 + ramp(t, 14.2, 20.5) * 60;
        qYaw.setFromAxisAngle(UP, Math.PI / 2);
        v.set(0, 0.46, 0).multiplyScalar(flatOn).applyQuaternion(qYaw);
        putS(fx + v.x, v.y, LANE_Z + v.z, qYaw, flatOn, 0.26 * flatOn, 2.9 * flatOn);
        v.set(0, 0.62, -0.4).multiplyScalar(flatOn).applyQuaternion(qYaw);
        putS(fx + v.x, v.y, LANE_Z + v.z, qYaw, 1.08 * flatOn, 0.08 * flatOn, 2.0 * flatOn);
        v.set(0, 0.86, 0.95).multiplyScalar(flatOn).applyQuaternion(qYaw);
        putA(fx + v.x, v.y, LANE_Z + v.z, qYaw, 0.85 * flatOn, 0.62 * flatOn, 0.72 * flatOn);
        v.set(0, 0.9, -0.55).multiplyScalar(flatOn).applyQuaternion(qYaw);
        setInst(vLoad, 0, fx + v.x, v.y, LANE_Z + v.z, qYaw, 0.55 * flatOn, 0.5 * flatOn, 1.1 * flatOn);
        for (let k = 0; k < 6; k += 1) {
          const side = k % 2 === 0 ? 1 : -1;
          const ax = k < 2 ? 1.0 : k < 4 ? 0.1 : -0.8;
          v.set(side * 0.52, 0.19, ax).multiplyScalar(flatOn).applyQuaternion(qYaw);
          qPart.setFromAxisAngle(AXIS_X, t * 16).premultiply(qYaw);
          setInst(vWheels, nW++, fx + v.x, v.y, LANE_Z + v.z, qPart, 1.15 * flatOn, 1.15 * flatOn, 1.15 * flatOn);
        }
      }

      /* Excavator at hall 1's foundation: turret yaw + boom/stick/bucket
         all sweep on sin(f(t)); pops out at 20…22. */
      if (digOn > 0.01) {
        const ex = -36;
        const ez = 20.8;
        qYaw.setFromAxisAngle(UP, Math.PI); /* faces the hall */
        for (let k = 0; k < 2; k += 1) {
          const side = k === 0 ? 1 : -1;
          v.set(side * 0.34, 0.16, 0).multiplyScalar(digOn).applyQuaternion(qYaw);
          putD(ex + v.x, v.y, ez + v.z, qYaw, 0.5 * digOn, 0.3 * digOn, 1.7 * digOn);
        }
        qSpin.setFromAxisAngle(UP, Math.sin(t * 0.55) * 0.5);
        qPart.copy(qYaw).multiply(qSpin); /* turret frame */
        v.set(-0.05, 0.62, -0.3).multiplyScalar(digOn).applyQuaternion(qPart);
        putA(ex + v.x, v.y, ez + v.z, qPart, 0.66 * digOn, 0.55 * digOn, 0.72 * digOn);
        /* Boom root in turret frame, then chain stick and bucket. */
        const a1 = -0.95 + Math.sin(t * 0.9) * 0.22;
        qA.setFromAxisAngle(AXIS_X, a1);
        qB.copy(qPart).multiply(qA);
        v.set(0.1, 0.72, 0.15).multiplyScalar(digOn).applyQuaternion(qPart);
        const rx = ex + v.x;
        const ry = v.y;
        const rz = ez + v.z;
        v.set(0, 0, 1).applyQuaternion(qA).multiplyScalar(0.55 * digOn).applyQuaternion(qPart);
        putD(rx + v.x, ry + v.y, rz + v.z, qB, 0.13 * digOn, 0.13 * digOn, 1.15 * digOn);
        v.set(0, 0, 1).applyQuaternion(qA).multiplyScalar(1.1 * digOn).applyQuaternion(qPart);
        const tx = rx + v.x;
        const ty = ry + v.y;
        const tz = rz + v.z;
        const a2 = a1 + 1.35 + Math.sin(t * 0.9 + 1.1) * 0.3;
        qA.setFromAxisAngle(AXIS_X, a2);
        qC.copy(qPart).multiply(qA);
        v.set(0, 0, 1).applyQuaternion(qA).multiplyScalar(0.4 * digOn).applyQuaternion(qPart);
        putD(tx + v.x, ty + v.y, tz + v.z, qC, 0.11 * digOn, 0.11 * digOn, 0.85 * digOn);
        v.set(0, 0, 1).applyQuaternion(qA).multiplyScalar(0.82 * digOn).applyQuaternion(qPart);
        qB.copy(qC).multiply(qA.setFromAxisAngle(AXIS_X, 0.5));
        setInst(vSteel, nS++, tx + v.x, ty + v.y, tz + v.z, qB, 0.32 * digOn, 0.24 * digOn, 0.22 * digOn);
      }
      for (const m of [vAmber, vSteel, vDark, vDrum, vWheels, vLoad]) {
        m.instanceMatrix.needsUpdate = true;
      }
    }

    /* AGVs patrol from P4; position is f(t). */
    const agvOn = ramp(t, 24, 27);
    agvRoot.visible = agvOn > 0.01;
    markers.visible = agvRoot.visible;
    if (agvRoot.visible) {
      const s = Math.max(0.001, popEase(agvOn));
      const spin = (t * 0.018 * PERIM) / WHEEL_R;
      agvs.forEach((g, i) => {
        const p = ((t * 0.018 + i / 4) % 1) * 4;
        const seg = Math.floor(p) % 4;
        const u = p - Math.floor(p);
        const [x1, z1] = AGV_PATH[seg];
        const [x2, z2] = AGV_PATH[(seg + 1) % 4];
        g.position.set(x1 + (x2 - x1) * u, 0, z1 + (z2 - z1) * u);
        g.rotation.y = Math.atan2(x2 - x1, z2 - z1);
        g.scale.setScalar(s);
        qYaw.setFromAxisAngle(UP, g.rotation.y);
        /* Wheels roll at surface speed (local +z is the travel direction). */
        for (let k = 0; k < 4; k += 1) {
          const sx = (k % 2 === 0 ? 1 : -1) * 0.55;
          const sz = (k < 2 ? 1 : -1) * 0.42;
          v.set(sx, WHEEL_R, sz).multiplyScalar(s).applyQuaternion(qYaw);
          qPart.setFromAxisAngle(AXIS_X, spin).premultiply(qYaw);
          setInst(agvWheels, i * 4 + k, g.position.x + v.x, v.y, g.position.z + v.z, qPart, s);
        }
        /* Lidar puck sweeps on the cargo deck; beacon + light edge ride along. */
        v.set(0.3, 1.02, 0).multiplyScalar(s).applyQuaternion(qYaw);
        qPart.setFromAxisAngle(UP, t * 3.2 + i * 1.9).premultiply(qYaw);
        setInst(agvLidar, i, g.position.x + v.x, v.y, g.position.z + v.z, qPart, s);
        v.set(-0.42, 1.02, -0.26).multiplyScalar(s).applyQuaternion(qYaw);
        setInst(agvBeacon, i, g.position.x + v.x, v.y, g.position.z + v.z, qYaw, s);
        v.set(0, 0.975, 0).multiplyScalar(s).applyQuaternion(qYaw);
        setInst(agvEdge, i, g.position.x + v.x, v.y, g.position.z + v.z, qYaw, s);
      });
      for (const m of [agvWheels, agvLidar, agvBeacon, agvEdge]) {
        m.instanceMatrix.needsUpdate = true;
      }
      /* Warning beacons blink per AGV (seeded noise, scrub-safe). */
      for (let i = 0; i < 4; i += 1) {
        const on = flicker(50 + i * 13, t) > 0.5 ? 1 : 0.12;
        agvBeacon.setColorAt(i, col.setHex(AMBER).multiplyScalar(on));
      }
      if (agvBeacon.instanceColor) agvBeacon.instanceColor.needsUpdate = true;
    }
    if (markers.visible) {
      for (let i = 0; i < MARKERS.length; i += 1) {
        const on = flicker(91 + i * 17, t) > 0.55 ? 1 : 0.12;
        markers.setColorAt(i, col.setHex(AMBER).multiplyScalar(on));
      }
      if (markers.instanceColor) markers.instanceColor.needsUpdate = true;
    }

    /* Crew walks the hall aisles during installation, gone afterwards. */
    const crewOn = ramp(t, 22, 24) * (1 - ramp(t, 33, 35));
    crewRoot.visible = crewOn > 0.01;
    if (crewRoot.visible) {
      const s = Math.max(0.001, crewOn);
      for (let i = 0; i < CREW; i += 1) {
        const aisleZ = HALLS[0].z - 4 + (i % 3) * 4.4;
        const x = HALLS[0].x - 12 + ((t * speed[i] + offset[i]) % 24);
        const z = aisleZ + Math.sin(t * 0.7 + i) * 0.4;
        const yaw = Math.PI / 2 + Math.sin(t * 0.5 + i) * 0.07;
        qYaw.setFromAxisAngle(UP, yaw);

        /* Pose parameters (0 walk · 1 carry · 2 kneel). */
        const kind = pose[i];
        let bob = 0;
        let pitch = 0;
        let drop = 0;
        let legA = 0;
        let legB = 0;
        let armA = 0;
        let armB = 0;
        if (kind === 0) {
          const ph = t * 5 + i * 2.3;
          legA = Math.sin(ph) * 0.55;
          legB = -legA;
          armA = -Math.sin(ph) * 0.4;
          armB = -armA;
          bob = Math.abs(Math.sin(ph)) * 0.035;
        } else if (kind === 1) {
          const ph = t * 3.4 + i * 2.3;
          legA = Math.sin(ph) * 0.22;
          legB = -legA;
          armA = -1.35;
          armB = -1.35;
          bob = Math.abs(Math.sin(ph)) * 0.02;
        } else {
          pitch = 0.5;
          drop = 0.075;
          legA = 1.2;
          legB = -0.5;
          armA = -0.7;
          armB = -0.1;
        }

        /* Torso pitched forward; vest rides on it, head stays level. */
        qSpin.setFromAxisAngle(AXIS_X, pitch);
        qPart.copy(qYaw).multiply(qSpin);
        const ty = 0.31 - drop + bob;
        v.set(0, ty, 0).applyQuaternion(qSpin).applyQuaternion(qYaw);
        setInst(cTorso, i, x + v.x, v.y, z + v.z, qPart, s);
        v.set(0, ty + 0.05, 0.005).applyQuaternion(qSpin).applyQuaternion(qYaw);
        setInst(cVest, i, x + v.x, v.y, z + v.z, qPart, s);
        v.set(0, ty + 0.165, 0.02).applyQuaternion(qSpin).applyQuaternion(qYaw);
        setInst(cHead, i, x + v.x, v.y, z + v.z, qYaw, s);
        v.set(0, ty + 0.21, 0.035).applyQuaternion(qSpin).applyQuaternion(qYaw);
        setInst(cHelm, i, x + v.x, v.y, z + v.z, qYaw, s);

        /* Legs swing around the hips; arms around the shoulders. */
        const hipY = 0.19 - drop * 0.8;
        const shY = ty + 0.1;
        for (let k = 0; k < 2; k += 1) {
          const side = k === 0 ? 1 : -1;
          const la = k === 0 ? legA : legB;
          qPart.setFromAxisAngle(AXIS_X, la).premultiply(qYaw);
          v.set(side * 0.05, hipY - 0.085 * Math.cos(la), -0.085 * Math.sin(la))
            .applyQuaternion(qYaw);
          setInst(cLegs, i * 2 + k, x + v.x, v.y, z + v.z, qPart, s);
          const aa = k === 0 ? armA : armB;
          qPart.setFromAxisAngle(AXIS_X, aa).premultiply(qYaw);
          v.set(side * 0.105, shY - 0.075 * Math.cos(aa), -0.075 * Math.sin(aa))
            .applyQuaternion(qYaw);
          setInst(cArms, i * 2 + k, x + v.x, v.y, z + v.z, qPart, s);
        }

        /* Carriers hug a rack unit at chest height. */
        if (kind === 1) {
          v.set(0, 0.34 + bob, 0.2).applyQuaternion(qYaw);
          setInst(cLoad, carrierSlot[i], x + v.x, v.y, z + v.z, qYaw, s);
        }
      }
      for (const m of [cTorso, cLegs, cArms, cHead, cHelm, cVest, cLoad]) {
        if (m.count > 0) m.instanceMatrix.needsUpdate = true;
      }

      /* Forklift statues pop in with the crew and hold their pose. */
      const fs = Math.max(0.001, popEase(crewOn));
      FLS.forEach((f, fi) => {
        qYaw.setFromAxisAngle(UP, f.yaw);
        v.set(0, 0.28, -0.05).multiplyScalar(fs).applyQuaternion(qYaw);
        setInst(flBody, fi, f.x + v.x, v.y, f.z + v.z, qYaw, fs);
        for (let k = 0; k < 4; k += 1) {
          const front = k < 2;
          const side = k % 2 === 0 ? 1 : -1;
          v.set(side * 0.19, front ? 0.56 : 0.575, front ? 0.31 : -0.28)
            .multiplyScalar(fs).applyQuaternion(qYaw);
          setInst(flMast, fi * 4 + k, f.x + v.x, v.y, f.z + v.z, qYaw, fs, front ? fs : fs * 0.35, fs);
        }
        for (let k = 0; k < 2; k += 1) {
          const side = k === 0 ? 1 : -1;
          v.set(side * 0.1, 0.1, 0.42).multiplyScalar(fs).applyQuaternion(qYaw);
          setInst(flFork, fi * 2 + k, f.x + v.x, v.y, f.z + v.z, qYaw, fs);
          v.set(side * 0.24, 0.09, 0.22).multiplyScalar(fs).applyQuaternion(qYaw);
          setInst(flWheel, fi * 4 + k * 2, f.x + v.x, v.y, f.z + v.z, qYaw, fs);
          v.set(side * 0.24, 0.09, -0.22).multiplyScalar(fs).applyQuaternion(qYaw);
          setInst(flWheel, fi * 4 + k * 2 + 1, f.x + v.x, v.y, f.z + v.z, qYaw, fs);
        }
        v.set(0, 0.72, -0.1).multiplyScalar(fs).applyQuaternion(qYaw);
        setInst(flRoof, fi, f.x + v.x, v.y, f.z + v.z, qYaw, fs);
      });
      for (const m of [flBody, flMast, flFork, flRoof, flWheel]) {
        m.instanceMatrix.needsUpdate = true;
      }
    }

    /* Pallet stacks grow one by one through the hardware window (24…30). */
    const palletsOn = t > 23.9;
    palletMesh.visible = palletsOn;
    crateMesh.visible = palletsOn && crates.length > 0;
    if (palletsOn) {
      pallets.forEach((p, k) => {
        const g = Math.max(0.001, popEase(ramp(t, p.start, p.start + 0.7)));
        dummy.position.set(p.x, p.y, p.z);
        dummy.quaternion.setFromAxisAngle(UP, p.ry);
        dummy.scale.setScalar(g);
        dummy.updateMatrix();
        palletMesh.setMatrixAt(k, dummy.matrix);
      });
      palletMesh.instanceMatrix.needsUpdate = true;
      crates.forEach((k, j) => {
        const p = pallets[k];
        const g = Math.max(0.001, popEase(ramp(t, p.start + 0.5, p.start + 1.2)));
        dummy.position.set(p.x, p.y + 0.215, p.z);
        dummy.quaternion.setFromAxisAngle(UP, p.ry + 0.2);
        dummy.scale.setScalar(g);
        dummy.updateMatrix();
        crateMesh.setMatrixAt(j, dummy.matrix);
      });
      if (crates.length > 0) crateMesh.instanceMatrix.needsUpdate = true;
    }
  };

  return { apply: () => {}, tick, pickables };
}
