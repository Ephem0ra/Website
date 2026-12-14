/* AI campus module: the power substation — the campus' energy heart (PHASE 2).

   Story: AI compute is an energy story. Three catenary feeders arrive from
   the grid at the platform's west edge and terminate on a detailed lattice
   pylon (two-plane X bracing, insulator strings, aviation warning sphere,
   blinking beacons). A row of four transformer units (radiator fin banks,
   conservator tanks, bushing strings, fire walls, HV conductor rail)
   steps the voltage down; a medium-voltage switchgear annex and an
   instanced cable-trench run carry the power on toward the data halls.

   Load logic: the yard idles until the racks come online (PHASE 4), then
   its status lamps ride ramp(t, 22, 31); beacons blink on seeded flicker.
   Everything rises with popEase(ramp(t, 6, 11)) — the PHASE 2 window is
   untouched. subRoot stays at (−50, 0, 20); platform bounds x −60…60,
   z −35…35. Repetitions are InstancedMeshes; all geometries/materials are
   tracked through ctx.track. */

import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  QuadraticBezierCurve3,
  SphereGeometry,
  Vector3,
} from "three";
import { flicker, hash01, popEase, ramp, type SunState } from "../theme";
import type { AiCtx, AiModule } from "./context";

const UP = new Vector3(0, 1, 0);
const EAST = new Vector3(1, 0, 0);

/* Vertical members (cylinders): position, optional tilt direction, height. */
function placeVert(
  dummy: Object3D,
  x: number,
  y: number,
  z: number,
  height: number,
  thick = 1,
  dir?: Vector3,
): void {
  dummy.position.set(x, y, z);
  if (dir) dummy.quaternion.setFromUnitVectors(UP, dir.clone().normalize());
  else dummy.quaternion.identity();
  dummy.scale.set(thick, height, thick);
  dummy.updateMatrix();
}

/* Horizontal members from an X-long box: yaw in radians, length in X. */
function placeBeam(
  dummy: Object3D,
  x: number,
  y: number,
  z: number,
  yaw: number,
  length: number,
): void {
  dummy.position.set(x, y, z);
  dummy.rotation.set(0, yaw, 0);
  dummy.scale.set(length, 1, 1);
  dummy.updateMatrix();
}

/* Slanted member from an X-long box: from → to, box length axis aligned. */
function placeStrut(dummy: Object3D, from: Vector3, to: Vector3): void {
  const dir = to.clone().sub(from);
  dummy.position.copy(from).add(to).multiplyScalar(0.5);
  dummy.quaternion.setFromUnitVectors(EAST, dir.normalize());
  dummy.scale.set(from.distanceTo(to), 1, 1);
  dummy.updateMatrix();
}

export function buildPower(ctx: AiCtx): AiModule {
  const { group, track } = ctx;
  const pickables: Group[] = [];
  const dummy = new Object3D();

  const subRoot = new Group();
  subRoot.position.set(-50, 0, 20);

  /* ---------- materials (dark albedo, restrained emissive) ---------- */
  const padMat = track(new MeshStandardMaterial({ color: 0x17191d, roughness: 0.9, metalness: 0.05 }));
  const trafoMat = track(new MeshStandardMaterial({ color: 0x2e343b, roughness: 0.5, metalness: 0.6 }));
  const finMat = track(new MeshStandardMaterial({ color: 0x262b31, roughness: 0.46, metalness: 0.65 }));
  const conservMat = track(new MeshStandardMaterial({ color: 0x394048, roughness: 0.4, metalness: 0.7 }));
  const bushingMat = track(new MeshStandardMaterial({ color: 0x6d7178, roughness: 0.35, metalness: 0.15 }));
  const railMat = track(new MeshStandardMaterial({ color: 0x565e66, roughness: 0.35, metalness: 0.75 }));
  const statusMat = track(new MeshStandardMaterial({
    color: 0x0a0d12, emissive: 0x22d3ee, emissiveIntensity: 0.12,
    roughness: 0.4, metalness: 0.3,
  }));
  const beaconMat = track(new MeshStandardMaterial({
    color: 0x2a0f0b, emissive: 0xff4530, emissiveIntensity: 0.05,
    roughness: 0.4, metalness: 0.2,
  }));
  const latticeMat = track(new MeshStandardMaterial({ color: 0x454d55, roughness: 0.42, metalness: 0.72 }));
  const concreteMat = track(new MeshStandardMaterial({ color: 0x34383d, roughness: 0.78, metalness: 0.08 }));
  const annexMat = track(new MeshStandardMaterial({ color: 0x2b323a, roughness: 0.55, metalness: 0.45 }));
  const annexRoofMat = track(new MeshStandardMaterial({ color: 0x191e24, roughness: 0.6, metalness: 0.5 }));
  const doorMat = track(new MeshStandardMaterial({ color: 0x39424b, roughness: 0.5, metalness: 0.6 }));
  const sphereMat = track(new MeshStandardMaterial({
    color: 0xa8422c, emissive: 0x400f08, emissiveIntensity: 0.25,
    roughness: 0.5, metalness: 0.2,
  }));
  const plateMat = track(new MeshStandardMaterial({ color: 0x24282e, roughness: 0.6, metalness: 0.55 }));
  const fenceMat = track(new MeshStandardMaterial({ color: 0x3c434b, roughness: 0.5, metalness: 0.65 }));
  const dropMat = track(new MeshStandardMaterial({ color: 0x4a4f55, roughness: 0.4, metalness: 0.7 }));
  const wireMat = track(new LineBasicMaterial({ color: 0x4a545e, transparent: true, opacity: 0.9 }));

  /* ---------- gravel pad ---------- */
  const pad = new Mesh(track(new BoxGeometry(13, 0.12, 8)), padMat);
  pad.position.set(6.5, 0.06, 4);
  subRoot.add(pad);

  /* ---------- transformer row: 4 units, world z ≈ 22 ---------- */
  const TRAFO_X = [2, 5, 8, 11];
  const TRAFO_Z = 2;
  const bodyGeo = track(new BoxGeometry(2.1, 2.5, 1.8));
  const bodies = new InstancedMesh(bodyGeo, trafoMat, TRAFO_X.length);
  TRAFO_X.forEach((tx, i) => {
    placeVert(dummy, tx, 1.41, TRAFO_Z, 2.5);
    bodies.setMatrixAt(i, dummy.matrix);
  });
  bodies.instanceMatrix.needsUpdate = true;
  bodies.frustumCulled = false;
  subRoot.add(bodies);

  /* Radiator fin banks on both long faces (12 plates per unit). */
  const finGeo = track(new BoxGeometry(0.07, 1.9, 1.35));
  const fins = new InstancedMesh(finGeo, finMat, TRAFO_X.length * 12);
  let fi = 0;
  for (const tx of TRAFO_X) {
    for (const side of [-1, 1]) {
      for (let f = 0; f < 6; f += 1) {
        placeVert(dummy, tx - 0.85 + f * 0.34, 1.45, TRAFO_Z + side * 1.02, 1.9);
        fins.setMatrixAt(fi, dummy.matrix);
        fi += 1;
      }
    }
  }
  fins.instanceMatrix.needsUpdate = true;
  fins.frustumCulled = false;
  subRoot.add(fins);

  /* Conservator (oil expansion tank) on top, slightly offset. */
  const conservGeo = track(new CylinderGeometry(0.2, 0.2, 1.3, 10));
  const conservators = new InstancedMesh(conservGeo, conservMat, TRAFO_X.length);
  TRAFO_X.forEach((tx, i) => {
    dummy.position.set(tx + 0.2, 2.92, TRAFO_Z + 0.45);
    dummy.quaternion.setFromUnitVectors(UP, EAST);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    conservators.setMatrixAt(i, dummy.matrix);
  });
  conservators.instanceMatrix.needsUpdate = true;
  conservators.frustumCulled = false;
  subRoot.add(conservators);

  /* HV bushings on the front shoulder. */
  const bushGeo = track(new CylinderGeometry(0.055, 0.1, 0.85, 8));
  const bushings = new InstancedMesh(bushGeo, bushingMat, TRAFO_X.length * 3);
  let bi = 0;
  for (const tx of TRAFO_X) {
    for (const off of [-0.6, 0, 0.6]) {
      placeVert(dummy, tx + off, 3.08, TRAFO_Z + 0.35, 0.85);
      bushings.setMatrixAt(bi, dummy.matrix);
      bi += 1;
    }
  }
  bushings.instanceMatrix.needsUpdate = true;
  bushings.frustumCulled = false;
  subRoot.add(bushings);

  /* HV conductor rail above the row, carried by fire-wall post insulators. */
  const rail = new Mesh(track(new BoxGeometry(10.6, 0.09, 0.09)), railMat);
  rail.position.set(6.5, 3.85, TRAFO_Z + 0.35);
  subRoot.add(rail);
  const postGeo = track(new CylinderGeometry(0.05, 0.05, 0.7, 6));
  const posts = new InstancedMesh(postGeo, bushingMat, 3);
  [3.5, 6.5, 9.5].forEach((px, i) => {
    placeVert(dummy, px, 3.55, TRAFO_Z + 0.35, 0.7);
    posts.setMatrixAt(i, dummy.matrix);
  });
  posts.instanceMatrix.needsUpdate = true;
  posts.frustumCulled = false;
  subRoot.add(posts);
  const jumperGeo = track(new CylinderGeometry(0.032, 0.032, 1, 6));
  const jumpers = new InstancedMesh(jumperGeo, dropMat, TRAFO_X.length * 3);
  bi = 0;
  for (const tx of TRAFO_X) {
    for (const off of [-0.6, 0, 0.6]) {
      placeVert(dummy, tx + off, 3.5, TRAFO_Z + 0.35, 0.62);
      jumpers.setMatrixAt(bi, dummy.matrix);
      bi += 1;
    }
  }
  jumpers.instanceMatrix.needsUpdate = true;
  jumpers.frustumCulled = false;
  subRoot.add(jumpers);

  /* Per-unit status lamp (brightens with the load ramp, see apply). */
  const lampGeo = track(new BoxGeometry(0.16, 0.09, 0.05));
  const lamps = new InstancedMesh(lampGeo, statusMat, TRAFO_X.length);
  TRAFO_X.forEach((tx, i) => {
    placeVert(dummy, tx - 0.85, 2.5, TRAFO_Z + 0.93, 0.09);
    lamps.setMatrixAt(i, dummy.matrix);
  });
  lamps.instanceMatrix.needsUpdate = true;
  lamps.frustumCulled = false;
  subRoot.add(lamps);

  /* Fire walls between adjacent units. */
  const wallGeo = track(new BoxGeometry(0.16, 3.2, 2.4));
  const walls = new InstancedMesh(wallGeo, concreteMat, 3);
  [3.5, 6.5, 9.5].forEach((wx, i) => {
    placeVert(dummy, wx, 1.6, TRAFO_Z, 3.2);
    walls.setMatrixAt(i, dummy.matrix);
  });
  walls.instanceMatrix.needsUpdate = true;
  walls.frustumCulled = false;
  subRoot.add(walls);

  /* ---------- lattice pylon, world (−54.5, 22) ---------- */
  const pylon = new Group();
  pylon.position.set(-4.5, 0, 2);
  subRoot.add(pylon);

  /* Four tapering legs. */
  const legGeo = track(new CylinderGeometry(0.05, 0.095, 1, 6));
  const legs = new InstancedMesh(legGeo, latticeMat, 4);
  {
    const corners = [[-0.62, -0.62], [0.62, -0.62], [-0.62, 0.62], [0.62, 0.62]];
    corners.forEach(([bx, bz], i) => {
      const base = new Vector3(bx, 0, bz);
      const top = new Vector3(bx * 0.27, 11.15, bz * 0.27);
      const dir = top.clone().sub(base);
      dummy.position.copy(base).add(top).multiplyScalar(0.5);
      dummy.quaternion.setFromUnitVectors(UP, dir.normalize());
      dummy.scale.set(1, base.distanceTo(top), 1);
      dummy.updateMatrix();
      legs.setMatrixAt(i, dummy.matrix);
    });
    legs.instanceMatrix.needsUpdate = true;
    legs.frustumCulled = false;
    pylon.add(legs);
  }

  /* Two-plane bracing: horizontal ring + X diagonals per 1.5 u panel,
     tapering with the mast (one InstancedMesh for all members). */
  const widthAt = (y: number) => 0.62 - (y / 11.15) * 0.45;
  const braceGeo = track(new BoxGeometry(1, 0.05, 0.05));
  const LEVELS = 7;
  const braces = new InstancedMesh(braceGeo, latticeMat, (LEVELS + 1) * 4 + LEVELS * 8);
  let mi = 0;
  /* Horizontal ring members at every panel boundary. */
  for (let l = 0; l <= LEVELS; l += 1) {
    const y = 0.8 + l * 1.5;
    const w = widthAt(y);
    placeBeam(dummy, 0, y, w, 0, 2 * w); /* +z side, along x */
    braces.setMatrixAt(mi, dummy.matrix);
    mi += 1;
    placeBeam(dummy, 0, y, -w, 0, 2 * w); /* −z side */
    braces.setMatrixAt(mi, dummy.matrix);
    mi += 1;
    placeBeam(dummy, w, y, 0, Math.PI / 2, 2 * w); /* +x side, along z */
    braces.setMatrixAt(mi, dummy.matrix);
    mi += 1;
    placeBeam(dummy, -w, y, 0, Math.PI / 2, 2 * w); /* −x side */
    braces.setMatrixAt(mi, dummy.matrix);
    mi += 1;
  }
  /* X diagonals in all four faces of every panel. */
  for (let l = 0; l < LEVELS; l += 1) {
    const y0 = 0.8 + l * 1.5;
    const y1 = y0 + 1.5;
    const w0 = widthAt(y0);
    const w1 = widthAt(y1);
    for (const face of [-1, 1]) {
      for (const s of [-1, 1]) {
        /* ±z faces: bracing in the xy plane. */
        placeStrut(
          dummy,
          new Vector3(-s * w0, y0, face * w0),
          new Vector3(s * w1, y1, face * w1),
        );
        braces.setMatrixAt(mi, dummy.matrix);
        mi += 1;
        /* ±x faces: bracing in the zy plane. */
        placeStrut(
          dummy,
          new Vector3(face * w0, y0, -s * w0),
          new Vector3(face * w1, y1, s * w1),
        );
        braces.setMatrixAt(mi, dummy.matrix);
        mi += 1;
      }
    }
  }
  braces.instanceMatrix.needsUpdate = true;
  braces.frustumCulled = false;
  pylon.add(braces);

  /* Cross-arms (upper carries the in-feeds, lower the yard drops). */
  const armGeo = track(new BoxGeometry(0.1, 0.11, 1));
  const arms = new InstancedMesh(armGeo, latticeMat, 2);
  dummy.rotation.set(0, 0, 0);
  dummy.quaternion.identity();
  dummy.position.set(0, 9.72, 0);
  dummy.scale.set(1, 1, 4.4);
  dummy.updateMatrix();
  arms.setMatrixAt(0, dummy.matrix);
  dummy.position.set(0, 8.72, 0);
  dummy.scale.set(1, 1, 3.2);
  dummy.updateMatrix();
  arms.setMatrixAt(1, dummy.matrix);
  arms.instanceMatrix.needsUpdate = true;
  arms.frustumCulled = false;
  pylon.add(arms);

  /* Insulator strings: two stacked cylinders each, 3 per side. */
  const stringGeo = track(new CylinderGeometry(1, 1, 1, 6));
  const strings = new InstancedMesh(stringGeo, bushingMat, 12);
  let si = 0;
  for (const sz of [-1.9, 0, 1.9]) {
    for (const sx of [-0.16, 0.16]) {
      placeVert(dummy, sx, 9.5, sz, 0.3, 0.09);
      strings.setMatrixAt(si, dummy.matrix);
      si += 1;
      placeVert(dummy, sx, 9.22, sz, 0.26, 0.06);
      strings.setMatrixAt(si, dummy.matrix);
      si += 1;
    }
  }
  strings.instanceMatrix.needsUpdate = true;
  strings.frustumCulled = false;
  pylon.add(strings);

  /* Aviation warning sphere on the apex. */
  const warn = new Mesh(track(new SphereGeometry(0.16, 10, 8)), sphereMat);
  warn.position.set(0, 11.38, 0);
  pylon.add(warn);

  /* Blinking beacons on the arm ends (seeded flicker, see apply). */
  const beaconGeo = track(new BoxGeometry(0.11, 0.09, 0.11));
  const beacons = new InstancedMesh(beaconGeo, beaconMat, 2);
  [-2.1, 2.1].forEach((bz, i) => {
    placeVert(dummy, 0, 9.88, bz, 0.09);
    beacons.setMatrixAt(i, dummy.matrix);
  });
  beacons.instanceMatrix.needsUpdate = true;
  beacons.frustumCulled = false;
  pylon.add(beacons);

  /* ---------- catenary in-feeds: grid side → cross-arm ---------- */
  for (const [cz, sy] of [[0.1, 5.8], [2, 6.1], [3.9, 6.4]] as const) {
    const curve = new QuadraticBezierCurve3(
      new Vector3(-9.6, sy, cz),
      new Vector3(-7.1, sy + 0.6, cz),
      new Vector3(-4.66, 9.06, cz),
    );
    const geo = track(new BufferGeometry().setFromPoints(curve.getPoints(18)));
    pylon.add(new Line(geo, wireMat));
  }

  /* Drop conductors from the east strings to the conductor rail. */
  const dropGeo = track(new CylinderGeometry(0.032, 0.032, 1, 6));
  const drops = new InstancedMesh(dropGeo, dropMat, 3);
  [[0.1, 0.7], [2, 1.4], [3.9, 2.1]].forEach(([sz, rx], i) => {
    const from = new Vector3(-4.34, 9.06, sz);
    const to = new Vector3(rx, 3.9, TRAFO_Z + 0.35);
    const dir = to.clone().sub(from);
    dummy.position.copy(from).add(to).multiplyScalar(0.5);
    dummy.quaternion.setFromUnitVectors(UP, dir.normalize());
    dummy.scale.set(1, from.distanceTo(to), 1);
    dummy.updateMatrix();
    drops.setMatrixAt(i, dummy.matrix);
  });
  drops.instanceMatrix.needsUpdate = true;
  drops.frustumCulled = false;
  pylon.add(drops);

  /* ---------- medium-voltage switchgear annex, world (−35.5, 24.5) ---------- */
  const annex = new Group();
  annex.position.set(14.5, 0, 4.5);
  subRoot.add(annex);
  const shell = new Mesh(track(new BoxGeometry(4.4, 2.5, 2.3)), annexMat);
  shell.position.y = 1.25;
  annex.add(shell);
  const annexRoof = new Mesh(track(new BoxGeometry(4.6, 0.1, 2.5)), annexRoofMat);
  annexRoof.position.y = 2.55;
  annex.add(annexRoof);
  const vent = new Mesh(track(new CylinderGeometry(0.14, 0.19, 0.3, 8)), conservMat);
  vent.position.set(-1.2, 2.72, 0.3);
  annex.add(vent);
  const doorGeo = track(new BoxGeometry(0.72, 1.5, 0.05));
  const doors = new InstancedMesh(doorGeo, doorMat, 3);
  [-0.85, 0, 0.85].forEach((dx, i) => {
    placeVert(dummy, dx, 0.78, 1.16, 1.5);
    doors.setMatrixAt(i, dummy.matrix);
  });
  doors.instanceMatrix.needsUpdate = true;
  doors.frustumCulled = false;
  annex.add(doors);
  const strip = new Mesh(track(new BoxGeometry(2.6, 0.07, 0.04)), statusMat);
  strip.position.set(0, 1.78, 1.17);
  annex.add(strip);

  /* ---------- cable trench: yard → around hall 2 → corridor ---------- */
  const plateGeo = track(new BoxGeometry(0.62, 0.05, 0.85));
  const TRENCH: Array<[number, number, boolean]> = [];
  for (let px = 13.6; px <= 22.35; px += 1.25) TRENCH.push([px, 0, true]);
  for (let pz = -1.25; pz >= -17.5; pz -= 1.25) TRENCH.push([23.6, pz, false]);
  const plates = new InstancedMesh(plateGeo, plateMat, TRENCH.length);
  TRENCH.forEach(([px, pz, alongX], i) => {
    dummy.position.set(px, 0.05, pz);
    dummy.rotation.set(0, (alongX ? Math.PI / 2 : 0) + (hash01(i) - 0.5) * 0.05, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    plates.setMatrixAt(i, dummy.matrix);
  });
  plates.instanceMatrix.needsUpdate = true;
  plates.frustumCulled = false;
  subRoot.add(plates);
  const curbGeo = track(new BoxGeometry(1, 0.08, 0.07));
  const curbs = new InstancedMesh(curbGeo, fenceMat, 4);
  placeBeam(dummy, 18.6, 0.09, 0.52, 0, 10.2); /* segment A edges */
  curbs.setMatrixAt(0, dummy.matrix);
  placeBeam(dummy, 18.6, 0.09, -0.52, 0, 10.2);
  curbs.setMatrixAt(1, dummy.matrix);
  placeBeam(dummy, 23.08, 0.09, -9.4, Math.PI / 2, 17.6); /* segment B edges */
  curbs.setMatrixAt(2, dummy.matrix);
  placeBeam(dummy, 24.12, 0.09, -9.4, Math.PI / 2, 17.6);
  curbs.setMatrixAt(3, dummy.matrix);
  curbs.instanceMatrix.needsUpdate = true;
  curbs.frustumCulled = false;
  subRoot.add(curbs);
  const junction = new Mesh(track(new BoxGeometry(0.55, 0.32, 0.55)), plateMat);
  junction.position.set(23.6, 0.22, 0);
  subRoot.add(junction);

  /* ---------- fence hint: west + north segments ---------- */
  const FENCE_POSTS: Array<[number, number]> = [];
  for (let fz = -3; fz <= 8; fz += 1.57) FENCE_POSTS.push([-8.8, fz]);
  for (let fx = -8.8; fx <= 11.5; fx += 1.57) FENCE_POSTS.push([fx, 8]);
  const postFGeo = track(new CylinderGeometry(0.028, 0.028, 1.2, 5));
  const fencePosts = new InstancedMesh(postFGeo, fenceMat, FENCE_POSTS.length);
  FENCE_POSTS.forEach(([fx, fz], i) => {
    placeVert(dummy, fx, 0.6, fz, 1.2);
    fencePosts.setMatrixAt(i, dummy.matrix);
  });
  fencePosts.instanceMatrix.needsUpdate = true;
  fencePosts.frustumCulled = false;
  subRoot.add(fencePosts);
  const railFGeo = track(new BoxGeometry(1, 0.035, 0.035));
  const fenceRails = new InstancedMesh(railFGeo, fenceMat, 4);
  placeBeam(dummy, -8.8, 1.05, 2.5, Math.PI / 2, 11); /* west run */
  fenceRails.setMatrixAt(0, dummy.matrix);
  placeBeam(dummy, -8.8, 0.55, 2.5, Math.PI / 2, 11);
  fenceRails.setMatrixAt(1, dummy.matrix);
  placeBeam(dummy, 1.35, 1.05, 8, 0, 20.3); /* north run */
  fenceRails.setMatrixAt(2, dummy.matrix);
  placeBeam(dummy, 1.35, 0.55, 8, 0, 20.3);
  fenceRails.setMatrixAt(3, dummy.matrix);
  fenceRails.instanceMatrix.needsUpdate = true;
  fenceRails.frustumCulled = false;
  subRoot.add(fenceRails);

  /* ---------- yard cabinet (feeder protection) ---------- */
  const cabinet = new Mesh(track(new BoxGeometry(0.7, 1.1, 0.5)), doorMat);
  cabinet.position.set(0.8, 0.67, 6.2);
  subRoot.add(cabinet);
  const ventStrip = new Mesh(track(new BoxGeometry(0.5, 0.05, 0.03)), statusMat);
  ventStrip.position.set(0.8, 1.05, 6.46);
  subRoot.add(ventStrip);

  group.add(subRoot);
  pickables.push(subRoot);

  const apply = (t: number, sun: SunState) => {
    /* Substation: infrastructure phase (4…12) — window unchanged. */
    const subP = popEase(ramp(t, 6, 11));
    subRoot.visible = subP > 0.001;
    if (subRoot.visible) subRoot.scale.set(1, Math.max(0.001, subP), 1);

    /* Load story: the yard idles until the racks come online (PHASE 4,
       t 22…31), then its status lighting rides the same ramp. Beacons
       blink on seeded flicker — scrub-safe by construction. */
    const load = ramp(t, 22, 31);
    const nightLift = 0.55 + 0.45 * sun.night;
    statusMat.emissiveIntensity =
      (0.12 + 0.95 * load) * nightLift * (0.9 + 0.1 * flicker(11, t));
    beaconMat.emissiveIntensity =
      (flicker(5, t) > 0.58 ? 1.5 : 0.05) * (0.6 + 0.4 * sun.night);
  };

  return { apply, tick: () => {}, pickables };
}
