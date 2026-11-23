"use client";
/* THE ELEVEN RUN — the proofgate signature peak (motion.md §4, zone 6 only).
   Fires exactly once per visit at t ≥ 6.1, latched until t < 5.45 (re-arms
   only after a full backtrack — motion.md §4 L207/L212). Eleven numbered
   cards throw out of a stack into an ascending bar-ladder: each throw is
   350 ms power2.out (1−(1−p)³), 90 ms stagger; landing is a 2 px (0.012u)
   settle with a dust puff — no squash, no confetti. Cards carry numbers
   01–11 only (truth rule: no invented test names). The run closes with the
   stamp pressing "11 passing · offline" in sage — the verbatim proofgate
   evidence line. Reduced motion: cards already in the ladder, stamp already
   pressed, nothing moves. House curve cubic-bezier(.22,.61,.36,1) for the
   press; power2.out is the one sanctioned exception (motion.md §4 L214). */
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { journey, zoneX } from "@/lib/journey";
import { PALETTE, makePaperMaterial } from "./materials";

const ZONE = 6;
const CARDS = 11;
const THROW = 0.35;         // s — the throw itself (power2.out)
const STAGGER = 0.09;       // s between card throws
const SETTLE = 0.08;        // s 2-px press right after landing
const SETTLE_U = 0.012;     // world units ≈ 2 px at this framing
const STAMP_GAP = 0.18;     // s after the last settle before the press
const STAMP_PRESS = 0.12;   // s house-curve press
const DUST_LIFE = 0.3;      // s per puff
const RUN_END = (CARDS - 1) * STAGGER + THROW + SETTLE + STAMP_GAP + STAMP_PRESS + 0.15;

/* module-wide latch — motion.md §4: "const fired = new Set<number>()" */
const fired = new Set<number>();

function lcg(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const p2out = (p: number) => 1 - (1 - p) * (1 - p) * (1 - p); /* power2.out */
/* house curve cubic-bezier(.22,.61,.36,1) — bisection is plenty at 120 ms */
function house(p: number) {
  let lo = 0, hi = 1, u = p;
  for (let i = 0; i < 14; i++) {
    u = (lo + hi) / 2;
    const x = 3 * u * (1 - u) * (1 - u) * 0.22 + 3 * u * u * (1 - u) * 0.36 + u * u * u;
    if (x < p) lo = u; else hi = u;
  }
  return 3 * u * (1 - u) * (1 - u) * 0.61 + 3 * u * u * (1 - u) + u * u * u;
}

function canvasFonts() {
  if (typeof window === "undefined") return { tight: "sans-serif", mono: "monospace" };
  const cs = getComputedStyle(document.documentElement);
  const v = (n: string, fb: string) => (cs.getPropertyValue(n).trim() || fb);
  return { tight: v("--font-inter-tight", '"Inter Tight", sans-serif'), mono: v("--font-plex-mono", '"IBM Plex Mono", monospace') };
}

type CardState = {
  mesh: THREE.Group;
  rest: THREE.Vector3; restQ: THREE.Quaternion;
  slot: THREE.Vector3; slotQ: THREE.Quaternion;
  landedAt: number;       // elapsed time of landing, -1 = not yet
  dust: THREE.Points; dustMat: THREE.PointsMaterial;
  dustVel: Float32Array;  // 60 * 3
  dustSpawn: number;      // elapsed spawn time, -999 = inactive
};

export function ElevenRun({ pinned = false }: { pinned?: boolean }) {
  const { root, cards, stamp, labelMat, owned } = useMemo(() => {
    const rnd = lcg(23); // deterministic run layout — same ladder every visit
    const { tight, mono } = canvasFonts();
    const g = new THREE.Group();
    g.position.set(zoneX(ZONE) + 3.4, 0, 0.2);
    const owned: { dispose(): void }[] = [];

    /* low carbonRaised plinth the run plays on */
    const plinthMat = makePaperMaterial(PALETTE.carbonRaised, { roughness: 1 });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.1, 1.5), plinthMat);
    plinth.position.y = 0.05;
    plinth.receiveShadow = true;
    g.add(plinth);

    /* card stock: one shared thin box, per-card number print */
    const cardGeo = new THREE.BoxGeometry(0.42, 0.58, 0.012);
    const faceGeo = new THREE.PlaneGeometry(0.4, 0.56);
    const cardPaper = makePaperMaterial(PALETTE.paper, { roughness: 0.85 });
    const cards: CardState[] = [];
    for (let k = 0; k < CARDS; k++) {
      const num = String(k + 1).padStart(2, "0");
      const can = document.createElement("canvas");
      can.width = 200; can.height = 280;
      const x2 = can.getContext("2d")!;
      x2.fillStyle = PALETTE.inkSoft;
      x2.textAlign = "center";
      x2.font = `600 ${Math.round(200 * 0.42)}px ${tight}`;
      x2.fillText(num, 100, 168);
      x2.strokeStyle = "rgba(42,46,51,0.55)";
      x2.lineWidth = 5;
      x2.beginPath(); x2.moveTo(52, 208); x2.lineTo(148, 208); x2.stroke();
      const tex = new THREE.CanvasTexture(can);
      tex.colorSpace = THREE.SRGBColorSpace;
      const faceMat = new THREE.MeshPhysicalMaterial({ map: tex, transparent: true, roughness: 0.9, metalness: 0, depthWrite: false });
      owned.push(tex);

      const mesh = new THREE.Group();
      const body = new THREE.Mesh(cardGeo, cardPaper);
      body.castShadow = true;
      const face = new THREE.Mesh(faceGeo, faceMat);
      face.position.z = 0.008;
      mesh.add(body, face);

      /* rest: messy lying stack on the plinth's left */
      const rest = new THREE.Vector3(-0.86 + (rnd() - 0.5) * 0.06, 0.115 + k * 0.0145, 0.18 + (rnd() - 0.5) * 0.07);
      const restQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, (rnd() - 0.5) * 0.22));
      /* slot: ascending bar-ladder to the right */
      const slot = new THREE.Vector3(-0.95 + k * 0.19, 0.3 + k * 0.15, -0.32);
      const slotQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.1, (rnd() - 0.5) * 0.1, -0.04 + (rnd() - 0.5) * 0.05));
      mesh.quaternion.copy(restQ);
      mesh.position.copy(rest);
      g.add(mesh);

      /* dust puff: 60 points, reused once on landing */
      const N = 60;
      const pos = new Float32Array(N * 3);
      const vel = new Float32Array(N * 3);
      for (let i = 0; i < N; i++) {
        const a = rnd() * Math.PI * 2, r = 0.06 + rnd() * 0.16;
        vel[i * 3] = Math.cos(a) * r;
        vel[i * 3 + 1] = 0.18 + rnd() * 0.3;
        vel[i * 3 + 2] = Math.sin(a) * r * 0.55;
      }
      const dGeo = new THREE.BufferGeometry();
      dGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const dustMat = new THREE.PointsMaterial({ color: "#b9b5ab", size: 0.038, transparent: true, opacity: 0, sizeAttenuation: true, depthWrite: false });
      const dust = new THREE.Points(dGeo, dustMat);
      dust.visible = false;
      g.add(dust);

      cards.push({ mesh, rest, restQ, slot, slotQ, landedAt: -1, dust, dustMat, dustVel: vel, dustSpawn: -999 });
    }

    /* closing stamp: handle + head pressing a sage label strip */
    const stampG = new THREE.Group();
    const headMat = makePaperMaterial(PALETTE.carbonRaised, { roughness: 0.95 });
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.16, 0.34), headMat);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.24, 14), headMat);
    handle.position.y = 0.2;
    stampG.add(head, handle);
    stampG.position.set(0.62, 0.6, 0.42);
    g.add(stampG);

    const lCan = document.createElement("canvas");
    lCan.width = 512; lCan.height = 148;
    const lx = lCan.getContext("2d")!;
    lx.clearRect(0, 0, 512, 148);
    lx.fillStyle = PALETTE.sage;
    lx.textAlign = "center";
    lx.font = `500 ${Math.round(512 * 0.115)}px ${mono}`;
    try { (lx as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "0.12em"; } catch { /* older engines */ }
    lx.fillText("11 PASSING · OFFLINE", 256, 84);
    lx.strokeStyle = PALETTE.sage;
    lx.lineWidth = 4;
    lx.strokeRect(20, 22, 472, 104);
    const lTex = new THREE.CanvasTexture(lCan);
    lTex.colorSpace = THREE.SRGBColorSpace;
    owned.push(lTex);
    const labelMat = new THREE.MeshPhysicalMaterial({ map: lTex, transparent: true, opacity: 0, roughness: 0.92, metalness: 0, depthWrite: false });
    const label = new THREE.Mesh(new THREE.PlaneGeometry(1.22, 0.355), labelMat);
    label.rotation.x = -Math.PI / 2;
    label.position.set(0.62, 0.104, 0.42);
    g.add(label);

    return { root: g, cards, stamp: stampG, labelMat, owned };
  }, []);

  const st = useRef<{ phase: "idle" | "running" | "done"; t0: number }>({ phase: "idle", t0: 0 });

  const poseFinal = () => {
    for (const c of cards) {
      c.mesh.position.copy(c.slot);
      c.mesh.quaternion.copy(c.slotQ);
      c.landedAt = -1; c.dustSpawn = -999; c.dust.visible = false;
    }
    /* stamp rests lifted above its print — the sage label must stay legible;
       the press itself happens during the run, then the stamp lifts off. */
    stamp.position.y = 0.45;
    labelMat.opacity = 1;
  };
  const poseStack = () => {
    for (const c of cards) {
      c.mesh.position.copy(c.rest);
      c.mesh.quaternion.copy(c.restQ);
      c.landedAt = -1; c.dustSpawn = -999; c.dust.visible = false;
    }
    stamp.position.y = 0.6;
    labelMat.opacity = 0;
  };

  const tmpP = useMemo(() => new THREE.Vector3(), []);
  const tmpQ = useMemo(() => new THREE.Quaternion(), []);

  useFrame((state) => {
    if (pinned) {
      /* sub-world showcase: finished ladder, pressed stamp, no run */
      root.visible = true;
      poseFinal();
      return;
    }
    const t = journey.t;
    const d = Math.abs(t - ZONE);
    root.visible = d <= 0.95; // cull the station outside its zone entirely
    if (!root.visible) return;

    /* re-arm only after a full backtrack past the latch (t < 5.45) */
    if (t < 5.45 && fired.has(ZONE)) {
      fired.delete(ZONE);
      st.current.phase = "idle";
      poseStack();
    }

    if (journey.reduced) {
      /* Reduced motion: static ladder + pressed stamp, no run (motion.md §4) */
      poseFinal();
      st.current.phase = fired.has(ZONE) ? "done" : "idle";
      return;
    }

    if (st.current.phase === "idle") {
      if (fired.has(ZONE)) { poseFinal(); st.current.phase = "done"; }
      else if (d <= 0.5 && t >= ZONE + 0.1) {
        fired.add(ZONE);
        st.current = { phase: "running", t0: state.clock.elapsedTime };
      } else poseStack();
      return;
    }

    if (st.current.phase === "done") return;

    const el = state.clock.elapsedTime - st.current.t0;
    if (el >= RUN_END) { poseFinal(); st.current.phase = "done"; return; }

    for (let k = 0; k < CARDS; k++) {
      const c = cards[k];
      const p = clamp01((el - k * STAGGER) / THROW);
      if (p <= 0) {
        c.mesh.position.copy(c.rest);
        c.mesh.quaternion.copy(c.restQ);
        continue;
      }
      const e = p2out(p);
      tmpP.lerpVectors(c.rest, c.slot, e);
      /* a low arc on the throw — it is thrown, not slid */
      tmpP.y += 0.5 * Math.sin(Math.PI * p) * Math.min(1, 0.4 + k * 0.12);
      tmpQ.copy(c.restQ).slerp(c.slotQ, e);
      c.mesh.quaternion.copy(tmpQ);
      /* 2-px settle: one press into the shelf right after landing */
      if (p >= 1) {
        if (c.landedAt < 0) {
          c.landedAt = el;
          c.dustSpawn = el;
          c.dust.visible = true;
          const arr = c.dust.geometry.getAttribute("position") as THREE.BufferAttribute;
          for (let i = 0; i < arr.count; i++) {
            arr.setXYZ(i, c.slot.x, c.slot.y - 0.02, c.slot.z);
          }
          arr.needsUpdate = true;
        }
        const s = clamp01((el - c.landedAt) / SETTLE);
        tmpP.y -= SETTLE_U * Math.sin(Math.PI * s);
      } else if (c.landedAt >= 0) {
        c.landedAt = -1; // scrubbed backwards within a throw — un-land
      }
      c.mesh.position.copy(tmpP);
    }

    /* dust puffs */
    for (const c of cards) {
      if (c.dustSpawn < -900) continue;
      const age = el - c.dustSpawn;
      if (age > DUST_LIFE) { c.dust.visible = false; c.dustSpawn = -999; continue; }
      c.dustMat.opacity = 0.5 * (1 - age / DUST_LIFE);
      const arr = c.dust.geometry.getAttribute("position") as THREE.BufferAttribute;
      for (let i = 0; i < arr.count; i++) {
        arr.setXYZ(
          i,
          c.slot.x + c.dustVel[i * 3] * age,
          Math.max(0.09, c.slot.y - 0.02 + c.dustVel[i * 3 + 1] * age - 0.5 * age * age),
          c.slot.z + c.dustVel[i * 3 + 2] * age,
        );
      }
      arr.needsUpdate = true;
    }

    /* closing stamp: hover, then press on the house curve */
    const stampT0 = (CARDS - 1) * STAGGER + THROW + SETTLE + STAMP_GAP;
    if (el < stampT0) {
      stamp.position.y = 0.6;
      labelMat.opacity = 0;
    } else {
      const sp = clamp01((el - stampT0) / STAMP_PRESS);
      stamp.position.y = 0.6 + (0.16 - 0.6) * house(sp);
      labelMat.opacity = clamp01((sp - 0.25) / 0.5);
    }
  });

  /* free everything this peak painted — textures incl., the shared paper
     grain stays owned by materials.ts (disposePaperTextures) */
  useEffect(() => {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) geos.add(m.geometry);
      if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => mats.add(x));
    });
    return () => {
      geos.forEach((x) => x.dispose());
      mats.forEach((x) => x.dispose());
      owned.forEach((t) => t.dispose());
    };
  }, [root, owned]);

  return <primitive object={root} />;
}
