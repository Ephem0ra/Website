"use client";

/* IntroPaper — the homepage cover's hero: one real sheet of warm ivory cardstock
   that UNFOLDS from a folded, tipped-up card to lying flat, and settles.

   The fold is real geometry, not a hinge trick and not a fade:
   • one cross-section curve is solved per frame by an arclength walk away from the
     central fold axis (the sheet can never stretch — wing length is constant),
   • the crease is a rounded bend, not a knife edge: inclination decays from a steep
     fold over a crease width that widens as the sheet opens,
   • the grid is extruded into a cardstock: the same solved surface is offset along
     its own normal to give a face, a back and a genuine cut rim,
   • edges and corners lift as it opens, a travelling flutter wave runs to the tips,
     and the settle overshoots and relaxes.

   Everything is built once in useMemo and only numbers are tweened (GSAP) — the
   vertex buffers are rewritten in place, nothing is allocated per frame, and the
   frameloop drops to "demand" the moment the sheet is at rest. */

import * as THREE from "three";
import gsap from "gsap";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MutableRefObject,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useThree, type RootState } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import {
  WARM_IVORY,
  WARM_IVORY_BACK,
  makeWarmPaperMaterial,
  disposeWarmPaperTextures,
} from "./materials";
import { createWaxSeal } from "./WaxSeal";

export interface IntroPaperHandle {
  /** (re)start the unfold choreography; idempotent, never restarts from phase 4 */
  play(): void;
  /** pointer position, normalised to -1..1 on both axes */
  setPointer(x: number, y: number): void;
}

export interface IntroPaperProps {
  reduced?: boolean;
  coarse?: boolean;
  lowPower?: boolean;
  progress?: (p: number) => void;
  onOpen?: () => void;
  className?: string;
  /** dev/self-test only: start the unfold without an external play() call */
  autoPlay?: boolean;
}

/* ---------------------------------------------------------------- sheet size */
const HW = 5.0;         /* half width across the grain — the fold axis is at x=0 */
const DEPTH = 8.0;      /* extent along the fold line (z, toward the camera)      */
const THICK = 0.085;    /* heavy-stock caliper — reads as a sheet, not a decal    */

const CAM_START: [number, number, number] = [0, 8.6, 11.2];
const CAM_END: [number, number, number] = [0, 9.3, 8.7];
const LOOK_START_Y = 1.55;                       /* the fold stands tall …        */
const LOOK_END_Y = 0.26;                         /* … the open sheet lies flat    */

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/* --------------------------------------------------------------- animation state */
interface SheetState {
  t: number;        /* 0 folded … 1 flat open (may overshoot) */
  tilt: number;     /* whole-card tip toward the camera       */
  yaw: number;      /* whole-card twist                       */
  flutter: number;  /* flutter wave amplitude envelope        */
  camY: number;
  camZ: number;
  lookY: number;
  time: number;
  px: number; py: number;     /* smoothed pointer */
  pxt: number; pyt: number;   /* pointer target   */
  playing: boolean;
  opened: boolean;
  reported: number;
  openFired: boolean;
}

const freshState = (): SheetState => ({
  t: 0, tilt: 0, yaw: 0.30, flutter: 0,
  camY: CAM_START[1], camZ: CAM_START[2], lookY: LOOK_START_Y,
  time: 0, px: 0, py: 0, pxt: 0, pyt: 0,
  playing: false, opened: false, reported: -1, openFired: false,
});

/* ------------------------------------------------------------- fold kinematics */
/* Solve the cross-section once per frame: walk outward from the crease by true
   arclength (dl), so the wing never stretches, and lift the apex until the tips
   rest exactly on the ground plane (y = 0). */
function solveSection(
  t: number, seg: number, dl: number,
  xs: Float32Array, ys: Float32Array,
) {
  const k = Math.max(0, 1 - t);                 /* folded-ness, clamped ≥ 0 */
  const wingAng = 1.24 * k + 0.014;             /* closed ~71°, rests with a set  */
  const creaseAng = 0.34 * k + 0.115;           /* the crease knuckle NEVER leaves  */
  const creaseW = 0.42 + 0.30 * k;              /* crisp fold line at rest         */

  let px = 0, py = 0;
  xs[0] = 0; ys[0] = 0;
  for (let i = 1; i <= seg; i++) {
    const mid = (i - 0.5) * dl;
    const th = creaseAng * Math.exp(-mid / creaseW) + wingAng;
    px += Math.cos(th) * dl;
    py -= Math.sin(th) * dl;
    xs[i] = px;
    ys[i] = py;
  }
  return -py;                                    /* apex height: tips land on y=0 */
}

/* ----------------------------------------------------------------- the geometry */
interface Built {
  root: THREE.Group;
  face: THREE.Mesh;
  back: THREE.Mesh;
  rim: THREE.Mesh;
  seal: ReturnType<typeof createWaxSeal>;
  update: (st: SheetState) => void;
  dispose: () => void;
}

function buildSheet(segX: number, segZ: number, lowPower: boolean): Built {
  const nx = segX + 1;
  const ny = segZ + 1;
  const nVerts = nx * ny;
  const half = THICK / 2;
  const cx = segX / 2;                            /* centre column (segX even) */
  const dl = HW / segX;

  const mid = new Float32Array(nVerts * 3);
  const top = new Float32Array(nVerts * 3);
  const bot = new Float32Array(nVerts * 3);
  const nor = new Float32Array(nVerts * 3);
  const uvs = new Float32Array(nVerts * 2);
  const xs = new Float32Array(segX + 1);
  const ys = new Float32Array(segX + 1);

  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const k = (j * nx + i) * 2;
      uvs[k] = i / segX;
      uvs[k + 1] = j / segZ;
    }
  }

  /* shared index buffer for both faces */
  const idx = new Uint32Array(segX * segZ * 6);
  {
    let w = 0;
    for (let j = 0; j < segZ; j++) {
      for (let i = 0; i < segX; i++) {
        const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
        idx[w++] = a; idx[w++] = c; idx[w++] = b;
        idx[w++] = b; idx[w++] = c; idx[w++] = d;
      }
    }
  }

  /* rim: the sheet perimeter, stitched between face and back */
  const perim: number[] = [];
  for (let i = 0; i < nx; i++) perim.push(i);
  for (let j = 1; j < ny - 1; j++) perim.push(j * nx + (nx - 1));
  for (let i = nx - 1; i >= 0; i--) perim.push((ny - 1) * nx + i);
  for (let j = ny - 2; j >= 1; j--) perim.push(j * nx);
  const pn = perim.length;
  const rimPos = new Float32Array(pn * 2 * 3);
  const rimIdx = new Uint32Array((pn - 1) * 6);
  {
    let w = 0;
    for (let p = 0; p < pn - 1; p++) {
      const a = p * 2, b = p * 2 + 1, c = (p + 1) * 2, d = (p + 1) * 2 + 1;
      rimIdx[w++] = a; rimIdx[w++] = c; rimIdx[w++] = b;
      rimIdx[w++] = b; rimIdx[w++] = c; rimIdx[w++] = d;
    }
  }

  const faceGeo = new THREE.BufferGeometry();
  faceGeo.setAttribute("position", new THREE.BufferAttribute(top, 3).setUsage(THREE.DynamicDrawUsage));
  faceGeo.setAttribute("normal", new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage));
  faceGeo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  faceGeo.setIndex(new THREE.BufferAttribute(idx, 1));

  const backGeo = new THREE.BufferGeometry();
  backGeo.setAttribute("position", new THREE.BufferAttribute(bot, 3).setUsage(THREE.DynamicDrawUsage));
  backGeo.setAttribute("normal", new THREE.BufferAttribute(nor.slice(), 3).setUsage(THREE.DynamicDrawUsage));
  backGeo.setAttribute("uv", new THREE.BufferAttribute(uvs.slice(), 2));
  backGeo.setIndex(new THREE.BufferAttribute(idx.slice(), 1));

  const rimGeo = new THREE.BufferGeometry();
  rimGeo.setAttribute("position", new THREE.BufferAttribute(rimPos, 3).setUsage(THREE.DynamicDrawUsage));
  rimGeo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(pn * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage));
  rimGeo.setIndex(new THREE.BufferAttribute(rimIdx, 1));

  /* tile the grain with the sheet's proportions so fibres stay the same physical
     size on every quad instead of being stretched along the long axis */
  const faceMat = makeWarmPaperMaterial(WARM_IVORY, { grainRepeat: [2.6, 4.2], side: THREE.DoubleSide });
  const backMat = makeWarmPaperMaterial(WARM_IVORY_BACK, { grainRepeat: [2.6, 4.2], roughness: 0.95, sheen: 0.18 });
  const rimMat = makeWarmPaperMaterial("#cfba95", {
    grainRepeat: [1.0, 22.0],   /* stretched along the skirt = milled fibre */
    roughness: 1.0,
    sheen: 0,                   /* the cut edge is uncoated — never shiny  */
    side: THREE.DoubleSide,
  });

  const face = new THREE.Mesh(faceGeo, faceMat);
  const back = new THREE.Mesh(backGeo, backMat);
  const rim = new THREE.Mesh(rimGeo, rimMat);
  face.castShadow = face.receiveShadow = true;
  back.receiveShadow = true;
  rim.castShadow = true;
  face.frustumCulled = back.frustumCulled = rim.frustumCulled = false;

  const seal = createWaxSeal({ radius: 0.66, lowPower });

  const root = new THREE.Group();
  root.add(face, back, rim, seal.group);

  /* scratch vectors — nothing below allocates per frame */
  const n = new THREE.Vector3();
  const ax = new THREE.Vector3();
  const az = new THREE.Vector3();
  const bx = new THREE.Vector3();
  const bz = new THREE.Vector3();
  const basis = new THREE.Matrix4();
  const xT = new THREE.Vector3();
  const zT = new THREE.Vector3();

  const at = (arr: Float32Array, i: number, j: number, o: number) => (j * nx + i) * 3 + o;

  function update(st: SheetState) {
    const t = st.t;
    const k = Math.max(0, 1 - t);
    const openAmt = clamp01(t);
    const apex = solveSection(t, segX, dl, xs, ys) + half;   /* underside rests ON the table */

    /* 1 — mid surface ---------------------------------------------------- */
    for (let j = 0; j < ny; j++) {
      const z0 = -DEPTH / 2 + DEPTH * (j / segZ);
      const az0 = Math.abs(z0) / (DEPTH / 2);
      for (let i = 0; i < nx; i++) {
        const d = Math.abs(i - cx);
        const s = d / segX;                       /* 0 at the crease … 1 at the tip */
        const xw = xs[d] * (i < cx ? -1 : 1);
        let y = ys[d] + apex;

        /* corners and outer edges spring clear of the table as it opens */
        const ex = smoothstep(0.66, 1.0, s);
        const ez = smoothstep(0.60, 1.0, az0);
        y += openAmt * (0.105 * ex + 0.175 * ex * ez + 0.045 * ez * (1 - 0.5 * ex));

        /* a sheet is never a plane: two long, very shallow buckels */
        y += openAmt * (0.021 * Math.sin(1.25 * xw + 0.7) * Math.cos(1.55 * z0)
          + 0.013 * Math.sin(2.6 * z0 + 1.3) * (0.4 + 0.6 * s));

        /* flutter: a wave running outward while the sheet is in motion */
        if (st.flutter > 0.001) {
          y += st.flutter * 0.15 * Math.sin(s * 5.4 - st.time * 13.0)
            * Math.sin(Math.PI * s) * (0.55 + 0.45 * Math.cos(z0 * 1.05));
        }

        const p = (j * nx + i) * 3;
        mid[p] = xw;
        mid[p + 1] = y;
        mid[p + 2] = z0 * (1 - 0.022 * k);         /* slight taper while tented */
      }
    }

    /* 2 — normals from central differences of the mid surface ------------ */
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const il = i > 0 ? i - 1 : i, ir = i < nx - 1 ? i + 1 : i;
        const jd = j > 0 ? j - 1 : j, ju = j < ny - 1 ? j + 1 : j;
        ax.set(
          mid[at(mid, ir, j, 0)] - mid[at(mid, il, j, 0)],
          mid[at(mid, ir, j, 1)] - mid[at(mid, il, j, 1)],
          mid[at(mid, ir, j, 2)] - mid[at(mid, il, j, 2)],
        );
        az.set(
          mid[at(mid, i, ju, 0)] - mid[at(mid, i, jd, 0)],
          mid[at(mid, i, ju, 1)] - mid[at(mid, i, jd, 1)],
          mid[at(mid, i, ju, 2)] - mid[at(mid, i, jd, 2)],
        );
        n.crossVectors(az, ax).normalize();
        if (n.y < 0) n.negate();                   /* the face always looks up */
        const p = (j * nx + i) * 3;
        nor[p] = n.x; nor[p + 1] = n.y; nor[p + 2] = n.z;
        top[p] = mid[p] + n.x * half;
        top[p + 1] = mid[p + 1] + n.y * half;
        top[p + 2] = mid[p + 2] + n.z * half;
        bot[p] = mid[p] - n.x * half;
        bot[p + 1] = mid[p + 1] - n.y * half;
        bot[p + 2] = mid[p + 2] - n.z * half;
      }
    }

    /* 3 — the cut rim stitches face to back around the border ------------ */
    for (let p = 0; p < pn; p++) {
      const v = perim[p] * 3;
      const q = p * 6;
      rimPos[q] = top[v]; rimPos[q + 1] = top[v + 1]; rimPos[q + 2] = top[v + 2];
      rimPos[q + 3] = bot[v]; rimPos[q + 4] = bot[v + 1]; rimPos[q + 5] = bot[v + 2];
    }
    rimGeo.attributes.position.needsUpdate = true;
    rimGeo.computeVertexNormals();
    (rimGeo.attributes.normal as THREE.BufferAttribute).needsUpdate = true;

    /* back face needs its own copy of the normals (flipped) */
    const bn = backGeo.attributes.normal as THREE.BufferAttribute;
    (bn.array as Float32Array).set(nor);
    bn.needsUpdate = true;
    (faceGeo.attributes.normal as THREE.BufferAttribute).needsUpdate = true;
    (faceGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (backGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    faceGeo.computeBoundingSphere();
    backGeo.computeBoundingSphere();
    rimGeo.computeBoundingSphere();

    /* 4 — card body + wax seal ride the solved surface -------------------- */
    root.rotation.x = st.tilt;
    root.rotation.y = st.yaw;

    const sealed = t > 0.55;
    seal.group.visible = sealed;
    if (sealed) {
      const si = cx + Math.round(0.56 * (segX / 2));
      const sj = Math.round((2.55 / (DEPTH / 2) * 0.5 + 0.5) * segZ);
      const ci = Math.min(nx - 1, Math.max(0, si));
      const cj = Math.min(ny - 1, Math.max(0, sj));
      const p = (cj * nx + ci) * 3;
      n.set(nor[p], nor[p + 1], nor[p + 2]);
      ax.set(
        mid[at(mid, ci, Math.min(ny - 1, cj + 1), 0)] - mid[at(mid, ci, Math.max(0, cj - 1), 0)],
        mid[at(mid, ci, Math.min(ny - 1, cj + 1), 1)] - mid[at(mid, ci, Math.max(0, cj - 1), 1)],
        mid[at(mid, ci, Math.min(ny - 1, cj + 1), 2)] - mid[at(mid, ci, Math.max(0, cj - 1), 2)],
      ).normalize();
      zT.crossVectors(n, ax).normalize();
      xT.crossVectors(zT, n).normalize();
      basis.makeBasis(xT, n, zT);
      seal.group.quaternion.setFromRotationMatrix(basis);
      seal.group.position.set(top[p], top[p + 1] + 0.004, top[p + 2]);
      const grow = smoothstep(0.55, 0.86, t);
      seal.group.scale.setScalar(0.55 + 0.45 * grow);
    }
    void bx; void bz;
  }

  update(freshState());

  return {
    root, face, back, rim, seal,
    update,
    dispose() {
      faceGeo.dispose(); backGeo.dispose(); rimGeo.dispose();
      faceMat.dispose(); backMat.dispose(); rimMat.dispose();
      seal.dispose();
      disposeWarmPaperTextures();
    },
  };
}

/* ------------------------------------------------------------------- the scene */
interface SceneProps {
  st: SheetState;
  built: Built;
  reduced: boolean;
  coarse: boolean;
  lowPower: boolean;
  autoPlay: boolean;
  cbs: MutableRefObject<{ progress?: (p: number) => void; onOpen?: () => void }>;
  api: MutableRefObject<{ play: () => void; setPointer: (x: number, y: number) => void } | null>;
  wake: () => void;
  idle: () => void;
}

function Scene({ st, built, reduced, coarse, lowPower, autoPlay, cbs, api, wake, idle }: SceneProps) {
  const invalidate = useThree((s) => s.invalidate);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* one-shot camera + first paint, and the idle hand-off back to demand */
  const scheduleIdle = () => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => { idle(); invalidate(); }, 420);
  };

  const play = () => {
    if (st.playing || st.opened) return;             /* idempotent — phase 4 stays put */
    st.playing = true;
    if (st.openFired) return;
    wake();
    if (idleTimer.current) clearTimeout(idleTimer.current);
    gsap.killTweensOf(st);

    const fast = coarse || lowPower;
    const tl = gsap.timeline({ onComplete: () => { st.playing = false; st.opened = true; scheduleIdle(); } });
    tl.to(st, { t: 1, duration: fast ? 1.5 : 2.35, ease: "power2.out" }, 0)
      .to(st, { tilt: 0, duration: fast ? 1.4 : 2.05, ease: "power3.out" }, 0.1)
      .to(st, { camY: CAM_END[1], camZ: CAM_END[2], lookY: LOOK_END_Y, duration: fast ? 1.6 : 2.5, ease: "power2.inOut" }, 0)
      /* the card keeps a little momentum: a small twist that relaxes twice */
      .to(st, { yaw: -0.05, duration: 0.34, ease: "sine.inOut" }, 1.42)
      .to(st, { yaw: 0.028, duration: 0.32, ease: "sine.inOut" }, 1.76)
      .to(st, { yaw: -0.012, duration: 0.3, ease: "sine.inOut" }, 2.08)
      .to(st, { yaw: 0, duration: 0.5, ease: "power2.out" }, 2.38);

    /* flutter wakes with the sheet and dies as it settles */
    tl.to(st, { flutter: 1, duration: 0.16, ease: "power1.out" }, 0.02)
      .to(st, { flutter: 0, duration: fast ? 0.7 : 1.15, ease: "power2.in" }, fast ? 0.9 : 1.35);
  };

  /* expose the imperative API to the outer forwardRef */
  useEffect(() => {
    api.current = {
      play,
      setPointer: (x, y) => {
        st.pxt = Math.max(-1, Math.min(1, x));
        st.pyt = Math.max(-1, Math.min(1, y));
        invalidate();
      },
    };
    return () => { api.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* start: reduced motion → lie open at once; otherwise wait for play() */
  useEffect(() => {
    if (reduced) {
      st.t = 1; st.tilt = 0; st.yaw = 0; st.flutter = 0;
      st.camY = CAM_END[1]; st.camZ = CAM_END[2]; st.lookY = LOOK_END_Y;
      st.opened = true; st.openFired = true; st.reported = 1;
      built.update(st);
      cbs.current.progress?.(1);
      cbs.current.onOpen?.();
      invalidate();
    } else {
      built.update(st);
      invalidate();
      if (!autoPlay) return;
      const id = setTimeout(play, 260);              /* beat before the sheet moves */
      return () => clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  useEffect(() => () => { if (idleTimer.current) clearTimeout(idleTimer.current); gsap.killTweensOf(st); }, []);

  useFrame((state: RootState, delta: number) => {
    const d = Math.min(0.05, delta);
    st.time += d;

    /* pointer parallax — smoothed, only while the pointer actually moves */
    st.px += (st.pxt - st.px) * Math.min(1, d * 4.5);
    st.py += (st.pyt - st.py) * Math.min(1, d * 4.5);

    built.update(st);

    const cam = state.camera as THREE.PerspectiveCamera;
    cam.position.set(st.px * 0.55, st.camY + st.py * 0.34, st.camZ);
    cam.lookAt(st.px * 0.3, st.lookY - st.py * 0.2, 0);

    /* report the choreography, throttled */
    const p = clamp01(st.t);
    if (Math.abs(p - st.reported) > 0.008) {
      st.reported = p;
      cbs.current.progress?.(p);
    }
    if (!st.openFired && p >= 0.9) {
      st.openFired = true;
      cbs.current.onOpen?.();
    }
  });

  const keyShadow = lowPower ? 512 : coarse ? 1024 : 2048;

  return (
    <>
      <ambientLight intensity={0.78} color="#fff6ea" />
      <hemisphereLight args={["#fff8ee", "#cdbca0", 0.55]} />
      <directionalLight
        position={[5.5, 9.5, 6.0]}
        intensity={1.22}
        color="#fff3df"
        castShadow
        shadow-mapSize-width={keyShadow}
        shadow-mapSize-height={keyShadow}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-camera-near={0.5}
        shadow-camera-far={40}
        shadow-bias={-0.0006}
        shadow-normalBias={0.022}
      />
      {/* cool bounce from the opposite side keeps the shaded wing from closing up */}
      <directionalLight position={[-6, 4.5, -4]} intensity={0.36} color="#dfe8f2" />

      <primitive object={built.root} />

      <ContactShadows
        position={[0, -0.004, 0]}
        scale={[16, 13]}
        far={2.6}
        blur={1.15}
        opacity={0.72}
        resolution={lowPower ? 256 : 512}
        color="#2b2117"
        frames={st.opened ? 1 : Infinity}
      />
    </>
  );
}

/* ------------------------------------------------------------------- wrapper */
const SELF_TEST =
  typeof window !== "undefined" &&
  new URLSearchParams(window.location.search).get("introtest") === "1";

export const IntroPaper = forwardRef<IntroPaperHandle, IntroPaperProps>(function IntroPaper(
  {
    reduced = false,
    coarse = false,
    lowPower = false,
    progress,
    onOpen,
    className,
    autoPlay = true,
  },
  ref,
) {
  const st = useRef<SheetState>(null as unknown as SheetState);
  if (!st.current) st.current = freshState();

  const api = useRef<{ play: () => void; setPointer: (x: number, y: number) => void } | null>(null);
  const cbs = useRef({ progress, onOpen });
  cbs.current = { progress, onOpen };

  const [demand, setDemand] = useState(reduced);

  const built = useMemo(
    () => buildSheet(coarse || lowPower ? 44 : 88, coarse || lowPower ? 28 : 52, lowPower),
    [coarse, lowPower],
  );
  useEffect(() => () => built.dispose(), [built]);

  useImperativeHandle(
    ref,
    () => ({
      play: () => api.current?.play(),
      setPointer: (x: number, y: number) => api.current?.setPointer(x, y),
    }),
    [],
  );

  const wrap: CSSProperties = SELF_TEST
    ? { position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none" }
    : { pointerEvents: "none" };

  let canvas: ReactNode = (
    <Canvas
      shadows={!lowPower}
      dpr={lowPower ? 1 : coarse ? [1, 1.5] : [1, 2]}
      frameloop={demand ? "demand" : "always"}
      camera={{ position: CAM_START, fov: 38, near: 0.1, far: 60 }}
      gl={{ alpha: true, antialias: !lowPower, powerPreference: lowPower ? "low-power" : "high-performance" }}
      style={{ display: "block" }}
    >
      <Scene
        st={st.current}
        built={built}
        reduced={reduced}
        autoPlay={autoPlay}
        coarse={coarse}
        lowPower={lowPower}
        cbs={cbs}
        api={api}
        wake={() => setDemand(false)}
        idle={() => setDemand(true)}
      />
    </Canvas>
  );
  return (
    <div className={className} style={wrap} aria-hidden="true">
      {canvas}
    </div>
  );
});

export default IntroPaper;
