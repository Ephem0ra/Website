/* CENTER — THE CONNECTION BETWEEN BOTH WORLDS.

   A raised hybrid-computing bridge: a glass conduit on slender pylons
   carrying animated information streams in both directions. The two
   directions speak two visual languages (spec: different but
   complementary, no claim of a finished universal hybrid system):
   - AI → Quantum: structured cyan data packets, even spacing, machine rhythm
   - Quantum → AI: turquoise qubit orbs that shimmer and bob — probabilistic

   Activates in PHASE 6 (52…58 s); pylons rise, the conduit seals,
   the streams start. */

import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  Points,
  PointsMaterial,
} from "three";
import {
  PALETTE,
  glowSprite,
  hash01,
  popEase,
  ramp,
  type InfoEntry,
  type SunState,
  type World,
} from "./theme";

const STREAM_N = 70;

export function buildBridge(): World {
  const group = new Group();
  group.name = "bridge";
  const pickables: Object3D[] = [];
  const disposables: Array<{ dispose(): void }> = [];
  const track = <T extends { dispose(): void }>(x: T): T => { disposables.push(x); return x; };

  const frameMat = track(new MeshStandardMaterial({
    color: PALETTE.titanium, roughness: 0.35, metalness: 0.85,
  }));
  const conduitMat = track(new MeshPhysicalMaterial({
    color: 0x0b1d20, roughness: 0.06, metalness: 0.05,
    transparent: true, opacity: 0.22, envMapIntensity: 1.5, side: 2,
  }));
  const channelMat = track(new MeshBasicMaterial({
    color: PALETTE.bridge, transparent: true, opacity: 0,
    blending: AdditiveBlending, depthWrite: false,
  }));

  /* Conduit: a long glass case with an inner glowing channel. */
  const conduit = new Mesh(track(new BoxGeometry(16, 1.1, 1.6)), conduitMat);
  conduit.position.set(0, 2.9, 0);
  group.add(conduit);
  const channel = new Mesh(track(new BoxGeometry(15.6, 0.34, 0.6)), channelMat);
  channel.position.set(0, 2.9, 0);
  group.add(channel);

  /* Pylons every 3.2 units. */
  const pylons: Group[] = [];
  for (let i = 0; i <= 5; i += 1) {
    const x = -8 + i * 3.2;
    const p = new Group();
    const leg = new Mesh(track(new CylinderGeometry(0.09, 0.14, 2.9, 8)), frameMat);
    leg.position.set(x, 1.45, 0);
    p.add(leg);
    const foot = new Mesh(track(new BoxGeometry(0.7, 0.18, 1.4)), frameMat);
    foot.position.set(x, 0.09, 0);
    p.add(foot);
    group.add(p);
    pylons.push(p);
  }

  /* Stream: AI → Quantum (structured packets). */
  const pkGeo = track(new BufferGeometry());
  const pkXYZ = new Float32Array(STREAM_N * 3);
  pkGeo.setAttribute("position", new Float32BufferAttribute(pkXYZ, 3));
  const pkTex = track(glowSprite("rgba(255,255,255,1)", "rgba(96,165,250,0.85)", 48));
  const pkMat = track(new PointsMaterial({
    size: 0.5, map: pkTex, color: 0x93c5fd,
    transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false,
  }));
  const packets = new Points(pkGeo, pkMat);
  packets.frustumCulled = false;
  group.add(packets);

  /* Stream: Quantum → AI (shimmering qubit orbs). */
  const qbGeo = track(new BufferGeometry());
  const qbXYZ = new Float32Array(STREAM_N * 3);
  qbGeo.setAttribute("position", new Float32BufferAttribute(qbXYZ, 3));
  const qbTex = track(glowSprite("rgba(255,255,255,1)", "rgba(94,234,212,0.85)", 48));
  const qbMat = track(new PointsMaterial({
    size: 0.62, map: qbTex, color: 0x5eead4,
    transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false,
  }));
  const qubits = new Points(qbGeo, qbMat);
  qubits.frustumCulled = false;
  group.add(qubits);

  const apply = (t: number, sun: SunState) => {
    const on = ramp(t, 52, 58);
    group.visible = on > 0.001;
    if (!group.visible) return;
    const rise = popEase(on);
    conduit.scale.set(1, Math.max(0.001, rise), Math.max(0.001, rise));
    pylons.forEach((p, i) => {
      const pp = popEase(ramp(t, 52 + i * 0.5, 55.5 + i * 0.5));
      p.scale.set(1, Math.max(0.001, pp), 1);
      p.visible = pp > 0.001;
    });
    channelMat.opacity = on * (0.55 + 0.45 * sun.night);

    /* Packets: machine rhythm — even spacing, slight jitter, constant speed. */
    pkMat.opacity = 0.95 * on;
    for (let i = 0; i < STREAM_N; i += 1) {
      const u = (t * 0.11 + hash01(i * 3 + 1) * 0.9) % 1;
      pkXYZ[i * 3] = -7.6 + u * 15.2;
      pkXYZ[i * 3 + 1] = 2.9 + Math.sin(u * Math.PI * 2 + i) * 0.12;
      pkXYZ[i * 3 + 2] = (hash01(i * 3 + 2) - 0.5) * 0.4;
    }
    pkGeo.attributes.position.needsUpdate = true;

    /* Qubit orbs: probabilistic — bob, shimmer, uneven pace. */
    qbMat.opacity = 0.9 * on;
    for (let i = 0; i < STREAM_N; i += 1) {
      const pace = 0.07 + hash01(i * 5 + 3) * 0.06;
      const u = (t * pace + hash01(i * 5 + 4)) % 1;
      qbXYZ[i * 3] = 7.6 - u * 15.2; /* quantum → AI */
      qbXYZ[i * 3 + 1] = 2.9 + Math.sin(t * 1.7 + i * 2.1) * 0.28;
      qbXYZ[i * 3 + 2] = Math.sin(t * 0.9 + i) * 0.3;
    }
    qbGeo.attributes.position.needsUpdate = true;
  };
  const tick = () => {};

  const info: InfoEntry = {
    id: "bridge",
    title: "The Hybrid Bridge",
    body: "A raised conduit between the two islands. Cyan packets flow machine-regular one way; shimmering qubit states wander back — two computational languages meeting.",
    task: "Exchanges work between the two exhibits: classical AI compute on one side, quantum states on the other.",
    relates: "The only connection between the AI campus and Q-LAB — a research direction, not a finished technology.",
  };
  group.userData.info = info;
  pickables.push(group);

  return {
    group, apply, tick, pickables,
    dispose() { disposables.forEach((d) => d.dispose()); },
  };
}
