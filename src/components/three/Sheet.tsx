"use client";

/* Sheet — a reusable paper sheet that embodies ephemerality: it folds itself
   into a small box, an ember spark runs across it (the execution moment), the
   box vanishes to nothing, and a wax-seal stamp is revealed where it stood.
   The coordinator owns placement + the stamp; this component only plays the
   sequence. Everything is built once; GSAP tweens numeric properties, so there
   are no per-frame allocations and no useFrame at all. */

import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import gsap from "gsap";
import * as THREE from "three";
import { makePaperMaterial, PALETTE } from "./materials";

export interface SheetHandle {
  run: () => void;
}

export interface SheetProps {
  onStamp?: () => void;
  position?: [number, number, number];
}

/* Box footprint (world units) — small enough to stay cheap on mobile GPUs. */
const W = 3.0;
const D = 2.2;
const H = 0.85;

const Sheet = forwardRef<SheetHandle, SheetProps>(function Sheet({ onStamp, position }, ref) {
  /* Build once: shared unit plane, one paper + one warm material, one ember
     spark. Materials are transparent from the start so the vanish fade is a
     plain opacity tween (no program recompile mid-sequence). */
  const built = useMemo(() => {
    const paper = makePaperMaterial(PALETTE.paper);
    const warm = makePaperMaterial(PALETTE.paperWarm);
    for (const m of [paper, warm]) {
      m.transparent = true;
      m.opacity = 1;
      m.emissive = new THREE.Color(PALETTE.ember);
      m.emissiveIntensity = 0;
    }
    const sparkMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(PALETTE.ember),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });

    const unit = new THREE.PlaneGeometry(1, 1);
    const sparkGeo = new THREE.CircleGeometry(0.09, 16);

    const root = new THREE.Group();
    /* The camera travels above the valley; a flat sheet on the ground is
       invisible. Tilt the whole fold toward the visitor so the paper reads
       before it moves. */
    root.rotation.x = 0.38;
    const fold = new THREE.Group();
    root.add(fold);

    const mk = (mat: THREE.Material) => {
      const mesh = new THREE.Mesh(unit, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    };

    /* floor */
    const floor = mk(paper);
    floor.rotation.x = -Math.PI / 2;
    floor.scale.set(W, D, 1);
    fold.add(floor);

    /* four walls, each on a hinge at its floor edge. Start laid flat outward,
       fold up to vertical — real paper crease feel. */
    type Hinge = { g: THREE.Group; axis: "x" | "z"; dir: number };
    const hinges: Hinge[] = [];
    const wall = (
      px: number, pz: number, w: number, h: number,
      ry: number, axis: "x" | "z", dir: number,
    ) => {
      const g = new THREE.Group();
      g.position.set(px, 0, pz);
      const m = mk(paper);
      m.scale.set(w, h, 1);
      m.position.y = h / 2;
      m.rotation.y = ry;
      g.add(m);
      fold.add(g);
      hinges.push({ g, axis, dir });
      return g;
    };
    wall(0, D / 2, W, H, 0, "x", 1);            // front
    wall(0, -D / 2, W, H, Math.PI, "x", -1);     // back
    wall(-W / 2, 0, D, H, Math.PI / 2, "z", 1);  // left
    wall(W / 2, 0, D, H, -Math.PI / 2, "z", -1); // right

    /* lid: hinged at the back top edge, folds over to close the box */
    const lidHinge = new THREE.Group();
    lidHinge.position.set(0, H, -D / 2);
    const lid = mk(warm);
    lid.rotation.x = -Math.PI / 2;
    lid.position.set(0, 0, D / 2);
    lid.scale.set(W, D, 1);
    lidHinge.add(lid);
    fold.add(lidHinge);

    /* ember spark — a small additive disc that travels across the closed box */
    const spark = new THREE.Mesh(sparkGeo, sparkMat);
    spark.rotation.x = -Math.PI / 2;
    spark.position.set(-W / 2, H + 0.03, 0);
    spark.scale.setScalar(0.001);
    fold.add(spark);

    const flat = (h: Hinge) => {
      if (h.axis === "x") h.g.rotation.x = (Math.PI / 2) * h.dir;
      else h.g.rotation.z = (Math.PI / 2) * h.dir;
    };
    hinges.forEach(flat);
    lidHinge.rotation.x = -Math.PI / 2;

    return { paper, warm, sparkMat, unit, sparkGeo, root, fold, hinges, lidHinge, spark, flat };
  }, []);

  const tlRef = useRef<gsap.core.Timeline | null>(null);

  const run = useCallback(() => {
    const b = built;
    if (tlRef.current) tlRef.current.kill();

    /* reset to the flat sheet (cheap: a few sets, no allocation) */
    gsap.set(b.fold.scale, { x: 1, y: 1, z: 1 });
    b.paper.opacity = 1;
    b.warm.opacity = 1;
    b.paper.emissiveIntensity = 0;
    b.warm.emissiveIntensity = 0;
    b.sparkMat.opacity = 0;
    b.spark.scale.setScalar(0.001);
    b.spark.position.set(-W / 2, H + 0.03, 0);
    b.hinges.forEach(b.flat);
    b.lidHinge.rotation.x = -Math.PI / 2;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      /* static fold -> single fade -> stamp. No timeline, no motion. */
      b.hinges.forEach((h) => {
        if (h.axis === "x") h.g.rotation.x = 0;
        else h.g.rotation.z = 0;
      });
      b.lidHinge.rotation.x = 0;
      gsap.to([b.paper, b.warm], {
        opacity: 0,
        duration: 0.35,
        ease: "power1.out",
        onComplete: () => onStamp?.(),
      });
      return;
    }

    const tl = gsap.timeline({ onComplete: () => onStamp?.() });
    tlRef.current = tl;

    /* 1 — FOLD: walls rise with a slight stagger, lid closes over them */
    b.hinges.forEach((h, i) => {
      tl.to(
        h.g.rotation,
        h.axis === "x" ? { x: 0, duration: 0.7, ease: "power2.inOut" } : { z: 0, duration: 0.7, ease: "power2.inOut" },
        i * 0.08,
      );
    });
    tl.to(b.lidHinge.rotation, { x: 0, duration: 0.55, ease: "power2.inOut" }, 0.5);

    /* 2 — RUN-SPARK: ember disc travels across the box + a brief ember flash
          on the paper (emissive pulse = the execution moment) */
    tl.set(b.sparkMat, { opacity: 1 }, 1.15);
    tl.fromTo(
      b.spark.scale,
      { x: 0.001, y: 0.001, z: 0.001 },
      { x: 1, y: 1, z: 1, duration: 0.22, ease: "power2.out" },
      1.15,
    );
    tl.to(b.spark.position, { x: W / 2, duration: 0.5, ease: "power1.inOut" }, 1.15);
    tl.to([b.paper, b.warm], { emissiveIntensity: 0.7, duration: 0.12, ease: "power1.out" }, 1.35);
    tl.to([b.paper, b.warm], { emissiveIntensity: 0, duration: 0.28, ease: "power2.out" }, 1.5);
    tl.to(b.sparkMat, { opacity: 0, duration: 0.2 }, 1.6);

    /* 3 — VANISH: zero-dwell, scale to nothing + opacity fade. No particles. */
    tl.to(b.fold.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.55, ease: "power3.in" }, 1.85);
    tl.to([b.paper, b.warm], { opacity: 0, duration: 0.5, ease: "power2.in" }, 1.9);

    /* 4 — STAMP fires from the timeline onComplete (~2.55s) */
  }, [built, onStamp]);

  useImperativeHandle(ref, () => ({ run }), [run]);

  /* release GPU resources on unmount */
  useEffect(() => {
    return () => {
      if (tlRef.current) tlRef.current.kill();
      built.unit.dispose();
      built.sparkGeo.dispose();
      built.paper.dispose();
      built.warm.dispose();
      built.sparkMat.dispose();
    };
  }, [built]);

  return (
    <group position={position}>
      <primitive object={built.root} />
    </group>
  );
});

export default Sheet;
