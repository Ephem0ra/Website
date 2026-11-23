"use client";
import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { journey, STOPS, zoneX } from "@/lib/journey";

/* Scroll-geführte Fahrt: journey.t (page.tsx GSAP ScrollTrigger) fährt die
   Kamera über KEYS smoothstep durch die Zonen — sie gleitet nach VORN in die
   Szene (Blick auf die Zonenmittelpunkte, nicht lateral seitwärts).
   Drag = freier Blick (yaw/pitch mit Trägheit) als Offset auf die
   Pfad-Blickrichtung. Keine Tastatur-Bewegung. pointer:coarse: Drag-Look bleibt. */
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
/* Smootherstep: flachere Ränder an den Stops -> ruhigeres Ein-/Auspendeln. */
const smooth = (f: number) => f * f * f * (f * (f * 6 - 15) + 10);

/* Ein Key pro Stop: Kamera steht weiter VOR der Zone (weniger nah/anamorph)
   und weniger seitlich versetzt -> Kopf-ein-Stück-Lesbarkeit der Formen. */
const KEYS = STOPS.map((_, i) =>
  i === 0
    ? new THREE.Vector3(0, 5.8, 17)
    : i === 1
      ? new THREE.Vector3(zoneX(1) - 4.5, 3.9, 12)
      : i === STOPS.length - 1
        ? new THREE.Vector3(zoneX(i) + 1.5, 4.6, 15)
        : new THREE.Vector3(zoneX(i) - 4.5, 3.8, 11.5),
);
/* Blickziel: Zonenmittelpunkt, etwas tiefer (Formenschwerpunkt). */
const FOCUS = STOPS.map((_, i) => new THREE.Vector3(zoneX(i), 2.4, 0));

export function CameraRig() {
  const camera = useThree((s) => s.camera);
  const pos = useRef(KEYS[0].clone());
  const yaw = useRef(0), pitch = useRef(0), tYaw = useRef(0), tPitch = useRef(0);
  const vYaw = useRef(0), vPitch = useRef(0);
  const drag = useRef(false), lx = useRef(0), ly = useRef(0);
  const pathPos = useRef(KEYS[0].clone());
  const look = useRef(new THREE.Vector3());
  const lookSmooth = useRef(FOCUS[0].clone());

  /* Keyboard look-around: the scroll path is not reachable by keyboard, so when
     the canvas is focused the arrow keys drive the same yaw/pitch offsets as the
     mouse-drag look. User-initiated (not autonomous) motion, so it also runs when
     prefers-reduced-motion is on — and because journey.reduced already forces the
     smoothing to 1, it applies instantly (no easing), the reduced-motion-friendly
     path. Page scroll is only suppressed while the canvas itself holds focus. */
  useEffect(() => {
    let tries = 0, raf = 0;
    let canvas: HTMLCanvasElement | null = null;
    const onKey = (e: KeyboardEvent) => {
      if (!canvas || document.activeElement !== canvas) return;
      const y = 0.12;
      const p = 0.08;
      let hit = true;
      switch (e.key) {
        case "ArrowLeft": tYaw.current += y; break;
        case "ArrowRight": tYaw.current -= y; break;
        case "ArrowUp": tPitch.current = clamp(tPitch.current - p, -0.45, 0.45); break;
        case "ArrowDown": tPitch.current = clamp(tPitch.current + p, -0.45, 0.45); break;
        default: hit = false;
      }
      if (hit) {
        e.preventDefault();
        /* cancel any lingering drag inertia so the keyboard step is clean */
        vYaw.current = 0; vPitch.current = 0;
      }
    };
    const apply = () => {
      // Reach the canvas through the DOM (not gl.domElement) so we don't mutate
      // a value returned from a hook; this is the single <Canvas> on the home page.
      canvas = document.querySelector("canvas");
      if (!canvas) {
        if (tries++ < 20) raf = requestAnimationFrame(apply);
        return;
      }
      if (canvas.tabIndex < 0) canvas.tabIndex = 0;
      if (!canvas.getAttribute("aria-label"))
        canvas.setAttribute("aria-label", "3D paper world. Arrow keys look around.");
      canvas.setAttribute("aria-keyshortcuts", "ArrowUp ArrowDown ArrowLeft ArrowRight");
      canvas.addEventListener("keydown", onKey);
    };
    apply();
    return () => {
      cancelAnimationFrame(raf);
      canvas?.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    const down = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && t.closest("a,button,[data-reveal],input,textarea,select")) return;
      drag.current = true; vYaw.current = 0; vPitch.current = 0; lx.current = e.clientX; ly.current = e.clientY;
    };
    const move = (e: PointerEvent) => {
      if (!drag.current) return;
      const dx = (e.clientX - lx.current) * 0.005, dy = (e.clientY - ly.current) * 0.003;
      tYaw.current -= dx;
      tPitch.current = clamp(tPitch.current + dy, -0.45, 0.45);
      vYaw.current = vYaw.current * 0.5 - dx * 0.5;
      vPitch.current = vPitch.current * 0.5 + dy * 0.5;
      lx.current = e.clientX; ly.current = e.clientY;
    };
    const up = () => { drag.current = false; };
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  useFrame((_state, dt) => {
    if (!drag.current && !journey.reduced) {
      /* release inertia: residual drag velocity decays — weighted ease-out */
      const step = Math.min(dt, 0.05) * 60;
      tYaw.current += vYaw.current * step;
      tPitch.current = clamp(tPitch.current + vPitch.current * step, -0.45, 0.45);
      const decay = Math.exp(-dt * 3.2);
      vYaw.current *= decay; vPitch.current *= decay;
    }
    const ko = journey.reduced ? 1 : Math.min(1, dt * 6);
    yaw.current += (tYaw.current - yaw.current) * ko;
    pitch.current += (tPitch.current - pitch.current) * ko;

    /* scroll-geführte Fahrt: t = kontinuierlicher Stop-Index 0..N-1 */
    const t = clamp(journey.t, 0, STOPS.length - 1);
    const i = Math.min(Math.floor(t), STOPS.length - 2);
    const f = smooth(t - i);
    pathPos.current.lerpVectors(KEYS[i], KEYS[i + 1], f);
    const kp = journey.reduced ? 1 : Math.min(1, dt * 3);
    pos.current.lerp(pathPos.current, kp);
    camera.position.copy(pos.current);

    /* Blick die Reise entlang (in die Tiefe); separat geglaetteter Fokus
       (Fokus-Stabilizer): Ziel folgt trajectory-traegheit, damit schnelle
       Scrolls die Blickrichtung nicht peitschen. Drag-Yaw/-Pitch als freier Offset */
    look.current.lerpVectors(FOCUS[i], FOCUS[i + 1], f);
    const kf = journey.reduced ? 1 : Math.min(1, dt * 5);
    lookSmooth.current.lerp(look.current, kf);
    camera.lookAt(lookSmooth.current);
    camera.rotateY(yaw.current);
    camera.rotateX(pitch.current);
  });
  return null;
}
