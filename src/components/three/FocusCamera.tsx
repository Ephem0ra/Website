"use client";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { journey, zoneX } from "@/lib/journey";

/* Sub-world showcase camera: gently sways around the product form and frames
   it to the RIGHT, so the explanation column on the left stays clear. Flies
   in on mount, mouse parallax, reduced-motion-safe. */
export function FocusCamera({ index }: { index: number }) {
  const look = useRef(new THREE.Vector3());
  const tmp = useRef(new THREE.Vector3());
  const px = useRef(0);
  const py = useRef(0);
  useFrame((state, dt) => {
    const cx = zoneX(index);
    const t = state.clock.elapsedTime;
    const az = journey.reduced ? 0 : Math.sin(t * 0.15) * 0.35;
    const bob = journey.reduced ? 0 : Math.sin(t * 0.22) * 0.09; // idle breathing
    const r = 10.5;
    const k = Math.min(1, dt * 2.6);
    px.current += ((journey.reduced ? 0 : state.pointer.x) - px.current) * k;
    py.current += ((journey.reduced ? 0 : state.pointer.y) - py.current) * k;
    tmp.current.set(cx + Math.sin(az) * r + px.current * 0.5, 3.4 + bob + py.current * 0.3, Math.cos(az) * r);
    state.camera.position.lerp(tmp.current, k);
    tmp.current.set(cx - 2.0, 1.2, 0);
    look.current.lerp(tmp.current, k);
    state.camera.lookAt(look.current);
  });
  return null;
}