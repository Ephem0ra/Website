"use client";

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { STOPS, zoneX } from "@/lib/journey";
import { PALETTE } from "./materials";

/* The evidence motif: one quiet red reference line connecting all nine zone
   centres, with a flat stop marker at each one. */
export function RedThread() {
  const knotRef = useRef<THREE.InstancedMesh | null>(null);

  const world = useMemo(() => {
    let s = 11 >>> 0;
    const rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);

    const pts: THREE.Vector3[] = [];
    const knots: { x: number; z: number }[] = [];
    for (let i = 0; i < STOPS.length; i++) {
      const x = zoneX(i), z = (rng() - 0.5) * 0.4;
      pts.push(new THREE.Vector3(x, 0.06, z));
      knots.push({ x, z });
      if (i < STOPS.length - 1) {
        pts.push(new THREE.Vector3(x + 8, 0.025, (rng() - 0.5) * 0.9)); // catenary-ish sag
      }
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, 220, 0.03, 5, false);
    const knotGeo = new THREE.SphereGeometry(0.09, 8, 6);
    const threadMat = new THREE.MeshStandardMaterial({
      color: PALETTE.redInk, roughness: 0.85, metalness: 0,
    });
    const knotMat = new THREE.MeshStandardMaterial({
      color: PALETTE.redInk, roughness: 0.7, metalness: 0,
    });
    return { tubeGeo, knotGeo, threadMat, knotMat, knots };
  }, []);

  useEffect(() => {
    const m = knotRef.current;
    if (m) {
      const d = new THREE.Object3D();
      world.knots.forEach((k, i) => {
        d.position.set(k.x, 0.07, k.z);
        d.scale.set(1, 0.55, 1); // flat stop marker
        d.updateMatrix();
        m.setMatrixAt(i, d.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    }
    return () => {
      world.tubeGeo.dispose();
      world.knotGeo.dispose();
      world.threadMat.dispose();
      world.knotMat.dispose();
    };
  }, [world]);

  return (
    <group>
      <mesh geometry={world.tubeGeo} material={world.threadMat} castShadow />
      <instancedMesh
        ref={knotRef}
        args={[world.knotGeo, world.knotMat, world.knots.length]}
        frustumCulled={false}
        castShadow
      />
    </group>
  );
}