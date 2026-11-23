"use client";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useRouter } from "next/navigation";
import { ContactShadows, SoftShadows } from "@react-three/drei";
import * as THREE from "three";
import { PALETTE, disposePaperTextures } from "./materials";
import { CameraRig } from "./CameraRig";
import { FocusCamera } from "./FocusCamera";
import { PaperScenery } from "./PaperScenery";
import { RoomCopy } from "./RoomCopy";
import { ProductForms } from "./ProductForms";
import { ElevenRun } from "./ElevenRun";
import { RedThread } from "./RedThread";
import Sheet, { type SheetHandle } from "./Sheet";
import { journey, zoneX } from "@/lib/journey";
import { setSheetRunner } from "@/lib/sheet-bridge";

/* Per-zone key presets — art-direction §6.2 table, 1:1. Elevation/azimuth are
   degrees; the key orbits the active zone on a sphere so the shadow frustum
   keeps following the journey (target updated per frame like the old rig).
   fill = key intensity ÷ the table's key:fill ratio. accentBounce is the ephe
   amber ground-bounce (0 everywhere else). thread has no own entry in the
   table → mirrors vision's neutral character. No shadow-map params change at
   runtime (SoftShadows stays global — a runtime switch recompiles shadow
   shaders and hitches). */
type LightPreset = {
  color: string; intensity: number; elev: number; azim: number;
  ambient: number; hemi: number; fill: number; rim: number; bounce: number;
};
const D2R = Math.PI / 180;
const LIGHT_PRESETS: LightPreset[] = [
  /* hero      */ { color: "#F2F1EC", intensity: 2.6, elev: 55, azim: 40, ambient: 0.15, hemi: 0.35, fill: 2.6 / 4.0, rim: 1.4, bounce: 0 },
  /* vision    */ { color: "#F2F4F8", intensity: 2.8, elev: 47, azim: 39, ambient: 0.15, hemi: 0.35, fill: 2.8 / 4.5, rim: 1.4, bounce: 0 },
  /* cell      */ { color: "#DCE6F2", intensity: 3.2, elev: 65, azim: 35, ambient: 0.15, hemi: 0.35, fill: 3.2 / 6.0, rim: 1.8, bounce: 0 },
  /* ephe      */ { color: "#FBEFD9", intensity: 2.4, elev: 25, azim: -50, ambient: 0.15, hemi: 0.35, fill: 2.4 / 3.0, rim: 1.4, bounce: 0.3 },
  /* omega     */ { color: "#F5F7FA", intensity: 2.2, elev: 50, azim: 20, ambient: 0.15, hemi: 0.35, fill: 2.2 / 2.5, rim: 0.8, bounce: 0 },
  /* skyline   */ { color: "#F0C089", intensity: 2.6, elev: 12, azim: 55, ambient: 0.10, hemi: 0.30, fill: 2.6 / 5.0, rim: 1.4, bounce: 0 },
  /* proofgate */ { color: "#FDF3E0", intensity: 3.0, elev: 75, azim: 15, ambient: 0.15, hemi: 0.35, fill: 3.0 / 7.0, rim: 1.4, bounce: 0 },
  /* enterprise*/ { color: "#CFE0F5", intensity: 1.8, elev: 40, azim: -40, ambient: 0.08, hemi: 0.26, fill: 1.8 / 5.5, rim: 1.2, bounce: 0 },
  /* thread    */ { color: "#F2F4F8", intensity: 2.8, elev: 47, azim: 39, ambient: 0.15, hemi: 0.35, fill: 2.8 / 4.5, rim: 1.4, bounce: 0 },
];
const PRESET_COLORS = LIGHT_PRESETS.map((p) => new THREE.Color(p.color));
const smoother = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);

function LightRig() {
  const key = useRef<THREE.DirectionalLight>(null);
  const amb = useRef<THREE.AmbientLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const fill = useRef<THREE.DirectionalLight>(null);
  const rim = useRef<THREE.DirectionalLight>(null);
  const bounce = useRef<THREE.DirectionalLight>(null);
  const tgt = useMemo(() => new THREE.Object3D(), []);
  const btgt = useMemo(() => new THREE.Object3D(), []);
  const cA = useMemo(() => new THREE.Color(), []);
  const cB = useMemo(() => new THREE.Color(), []);
  useFrame(() => {
    const t = Math.min(8, Math.max(0, journey.t));
    const i = Math.min(7, Math.floor(t));
    const f = journey.reduced ? 1 : smoother(Math.min(1, Math.max(0, t - i)));
    const A = LIGHT_PRESETS[i], B = LIGHT_PRESETS[i + 1];
    const x = zoneX(journey.t);
    const lerp = (a: number, b: number) => a + (b - a) * f;
    if (key.current) {
      const el = lerp(A.elev, B.elev) * D2R, az = lerp(A.azim, B.azim) * D2R;
      const R = 20.5, ce = Math.cos(el);
      key.current.position.set(x + Math.sin(az) * ce * R, Math.sin(el) * R, Math.cos(az) * ce * R);
      key.current.intensity = lerp(A.intensity, B.intensity);
      key.current.color.copy(cA.copy(PRESET_COLORS[i]).lerp(cB.copy(PRESET_COLORS[i + 1]), f));
      key.current.target.position.set(x, 0, 0);
      key.current.target.updateMatrixWorld();
    }
    if (amb.current) amb.current.intensity = lerp(A.ambient, B.ambient);
    if (hemi.current) hemi.current.intensity = lerp(A.hemi, B.hemi);
    if (fill.current) fill.current.intensity = lerp(A.fill, B.fill);
    if (rim.current) rim.current.intensity = lerp(A.rim, B.rim);
    if (bounce.current) {
      bounce.current.intensity = lerp(A.bounce, B.bounce);
      bounce.current.target.position.set(x, 0, 0);
      bounce.current.target.updateMatrixWorld();
    }
  });
  return (
    <>
      {/* Ambient + hemisphere ride the per-zone presets: skyline dims toward
          golden hour, enterprise is the darkest zone (desk-lamp schematic). */}
      <ambientLight ref={amb} intensity={0.15} color={PALETTE.paper} />
      <hemisphereLight ref={hemi} args={[PALETTE.paper, PALETTE.paperDeep, 0.35]} />
      <directionalLight
        ref={key}
        intensity={2.8}
        color="#F2F4F8"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={1}
        shadow-camera-far={60}
        shadow-bias={-0.0004}
        target={tgt}
      />
      {/* Cool fill from camera-left; its intensity tracks the zone's key:fill
          ratio (4:1 soft hero … 7:1 hardest proofgate). Rim carves the paper
          silhouette against the graphite void and feeds the thin-sheet
          translucency in materials.ts. */}
      <directionalLight ref={fill} position={[-14, 8, 10]} intensity={0.4} color="#dfe8f2" />
      <directionalLight ref={rim} position={[-10, 8, -12]} intensity={1.4} color="#AFC6DC" />
      {/* ephe's amber ground bounce from camera-left (§6.2 accent) — zero
          everywhere else, so it never tints the other zones. */}
      <directionalLight ref={bounce} position={[-11, 1.6, 8]} intensity={0} color="#f0b45e" target={btgt} />
      <primitive object={tgt} />
      <primitive object={btgt} />
    </>
  );
}

/* Real contact grounding: one blurred shadow plane riding the active zone,
   just above the terrace sheets. Cheap AO feel — no postprocessing pass. */
function Grounding({ focus }: { focus?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    if (g.current) g.current.position.x = zoneX(focus ?? journey.t);
  });
  return (
    <group ref={g}>
      <ContactShadows
        position={[0, 0.16, 0]}
        scale={[24, 16]}
        resolution={512}
        blur={2.4}
        far={6.5}
        opacity={0.9}
        color={PALETTE.carbon}
      />
    </group>
  );
}

/* focus = a stop index → sub-world showcase camera parked on that product.
   undefined → the main journey's lateral scroll dolly. */
export function Experience({ onReady, focus }: { onReady?: () => void; focus?: number }) {
  const router = useRouter();
  const sheet = useRef<SheetHandle>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [phase, setPhase] = useState<"idle" | "running" | "stamped">("idle");

  /* Shared paper canvases outlive individual material disposals — release
     them only when the whole world unmounts (children clean up first). */
  useEffect(() => () => disposePaperTextures(), []);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const runCell = useCallback(() => {
    if (phase !== "idle") return;
    setPhase("running");
    sheet.current?.run();
  }, [phase]);

  /* DOM controls reach the sheet without a global event bus: the home world
     registers its one-shot Cell sequence, so a keyboard control in the Cell
     panel triggers fold → run → vanish → stamp → hand-off. */
  useEffect(() => {
    if (focus !== undefined) return;
    setSheetRunner(runCell);
  }, [focus, runCell]);

  const stamped = useCallback(() => {
    setPhase("stamped");
    /* The home journey hands the visitor to the Cell sub-world, where the
       wax seal opens the real evidence inspector. The parked camera never
       navigates — it only replays the sheet. */
    if (focus === undefined) timer.current = setTimeout(() => router.push("/world/cell"), 450);
  }, [focus, router]);

  return (
    <>
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      /* fov 46 (was 42): the parked focus camera looks 2 units left of the
         zone centre, which pushed the RoomCopy product card + hanging tag off
         the right frame edge (worse in portrait). Widening the frustum is the
         only lever inside this file — the sign itself lives in RoomCopy.tsx. */
      camera={{ fov: 46, near: 0.1, far: 220, position: [0, 5.5, 15] }}
      onCreated={() => onReady?.()}
    >
      {/* Deep cool-graphit void for authority; the bright bone skydome in
          PaperScenery carries the horizon, this is the depth beyond it. */}
      <color attach="background" args={["#0E1116"]} />
      {/* Cool dark depth haze — distant terrain recedes into graphite; the
          far ranges carry their own near→far tint and are fog-exempt. */}
      <fog attach="fog" args={["#141920", 50, 160]} />
      <SoftShadows size={14} samples={16} focus={0.85} />
      <LightRig />
      {focus === undefined ? <CameraRig /> : <FocusCamera index={focus} />}
      <Suspense fallback={null}>
        <PaperScenery />
        <RoomCopy />
        <ProductForms {...(focus === undefined ? { onCellRun: runCell } : {})} />
        {/* the proofgate signature peak — journey-only; the sub-world shows
            the finished ladder pinned static (motion.md §4 peak fires in the
            main continuum only) */}
        {focus === undefined ? <ElevenRun /> : focus === 6 ? <ElevenRun pinned /> : null}
        {focus === undefined && (
          <Sheet ref={sheet} onStamp={stamped} position={[zoneX(2) + 1.8, 2.2, 5.2]} />
        )}
        <RedThread />
        <Grounding focus={focus} />
      </Suspense>
    </Canvas>
    {/* The one-shot sequence is invisible to screen readers without this:
        it announces state, and gives the headless probe a stable hook. */}
    <p className="sr-only" role="status" aria-live="polite" data-sheet-phase={phase}>
      {phase === "running" ? "Running one sheet."
        : phase === "stamped" ? "Sheet gone. The signed record remains." : ""}
    </p>
    </>
  );
}
