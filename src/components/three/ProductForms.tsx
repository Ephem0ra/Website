"use client";

/* ProductForms — every product zone's origami papercraft object, folded from
   flat sheet as the scroll journey (journey.t) reaches its zone.
   One useFrame drives all
   forms; geometries/materials are built once, shared across vaults/towers/cards,
   and disposed on unmount. Experience owns lights/camera/atmosphere. */

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useRouter } from "next/navigation";
import * as THREE from "three";
import { journey, stopIndex, zoneX, type StopId } from "@/lib/journey";
import { products } from "@/lib/products";
import { PALETTE, makePaperMaterial, makeCutEdgeMaterial, makeCreaseMaterial, type PaperOpts } from "./materials";

const PRESENCE: Partial<Record<StopId, number>> = { cell: 1.25, ephe: 0.95, omega: 1.1, skyline: 1.15, proofgate: 1.2, enterprise: 1.1 };
const isProduct = (stop: number) => stop >= 2 && stop <= 7;

/* Deterministic LCG (seed 23) — all randomness in the world flows through it. */
function lcg(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => v * v * (3 - 2 * v);

/* next/font registers generated family names behind CSS variables; canvas 2D
   can't resolve var(...) so read the computed family strings once. */
function canvasFonts() {
  if (typeof window === "undefined") return { tight: "sans-serif", mono: "monospace" };
  const cs = getComputedStyle(document.documentElement);
  const v = (name: string, fb: string) => (cs.getPropertyValue(name).trim() || fb);
  return { tight: v("--font-inter-tight", '"Inter Tight", sans-serif'), mono: v("--font-plex-mono", '"IBM Plex Mono", monospace') };
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(" ");
  const out: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? line + " " + w : w;
    if (ctx.measureText(next).width > maxW && line) { out.push(line); line = w; }
    else line = next;
  }
  if (line) out.push(line);
  return out;
}

interface Form {
  group: THREE.Group;
  stop: number;
  id: StopId;
  baseScale: number;
  lift: number;
  lv: number;
  anim: (e: number, time: number) => void;
  /** additive warm glow under the form while hovered (§6.3-legal light FX) */
  halo?: THREE.Mesh;
  haloMat?: THREE.MeshBasicMaterial;
  /** click impulse, decays exponentially — brief glow+lift punch on press */
  press: number;
  /** canvas textures this form painted — freed on unmount alongside mats/geos */
  textures?: THREE.Texture[];
}

/* A paper panel with a faint hand-pressed bow (static, one-time). Smooth
   undulation pinned flat at the borders so hinge folds stay crisp — random
   per-vertex jitter read as crumpled foil, not pressed paper. */
function sheet(w: number, h: number, rnd: () => number, sx = 8, sy = 6) {
  const g = new THREE.PlaneGeometry(w, h, sx, sy);
  const p = g.attributes.position;
  const bow = 0.018 + rnd() * 0.02, ph = rnd() * Math.PI * 2;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w + 0.5, v = p.getY(i) / h + 0.5;
    const pin = Math.sin(Math.PI * u) * Math.sin(Math.PI * v);
    p.setZ(i, bow * pin * Math.sin(ph + u * 2.4 + v * 1.3) + (rnd() - 0.5) * 0.005);
  }
  g.computeVertexNormals();
  return g;
}

/* Torn/deckled rectangle outline for extruded sheets. */
function deckle(w: number, h: number, rnd: () => number, perEdge = 16, j = 0.07) {
  const s = new THREE.Shape();
  const c = [
    [-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2],
  ];
  let first = true;
  for (let e = 0; e < 4; e++) {
    const [x0, y0] = c[e];
    const [x1, y1] = c[(e + 1) % 4];
    for (let i = 0; i < perEdge; i++) {
      const t = i / perEdge;
      const x = x0 + (x1 - x0) * t + (rnd() - 0.5) * j;
      const y = y0 + (y1 - y0) * t + (rnd() - 0.5) * j;
      if (first) { s.moveTo(x, y); first = false; } else s.lineTo(x, y);
    }
  }
  s.closePath();
  return s;
}

function extrudeOpts(depth: number) {
  return {
    depth, steps: 1, bevelEnabled: true,
    bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2,
  };
}

function mesh(g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[]) {
  const o = new THREE.Mesh(g, m);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}

function lines(g: THREE.BufferGeometry, m: THREE.LineBasicMaterial) {
  return new THREE.LineSegments(g, m);
}

function buildForms(): Form[] {
  const rnd = lcg(23);
  const forms: Form[] = [];

  /* ---- shared materials (PALETTE only) ---- */
  const paper = makePaperMaterial(PALETTE.paper);
  const warm = makePaperMaterial(PALETTE.paperWarm);
  const shade = makePaperMaterial(PALETTE.paperShade);
  const cutPaper = makeCutEdgeMaterial(PALETTE.paper);
  const cutWarm = makeCutEdgeMaterial(PALETTE.paperWarm);
  const cutShade = makeCutEdgeMaterial(PALETTE.paperShade);
  const ember = makePaperMaterial(PALETTE.ember, { roughness: 0.85 });
  const redInk = makePaperMaterial(PALETTE.redInk, { roughness: 0.9 });
  const sage = makePaperMaterial(PALETTE.sage, { roughness: 0.9 });
  const carbon = makePaperMaterial(PALETTE.carbonRaised, { roughness: 1 });
  const ink = makePaperMaterial(PALETTE.inkSoft, { roughness: 1 });
  const crease = new THREE.LineBasicMaterial({
    color: PALETTE.inkSoft, transparent: true, opacity: 0.22,
  });
  /* Pressed-fold overlays: one shared unit plane + gradient crease material.
     Dark groove core with highlight shoulders reads as a scored fold. */
  const creaseMat = makeCreaseMaterial();
  const creasePlane = new THREE.PlaneGeometry(1, 1);
  const creaseStrip = (len: number, vertical = false, w = 0.12) => {
    const m = new THREE.Mesh(creasePlane, creaseMat);
    m.scale.set(len, w, 1);
    if (vertical) m.rotation.z = Math.PI / 2;
    return m;
  };

  /* ---- shared geometries ---- */
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitEdges = new THREE.EdgesGeometry(unitBox);
  const sealGeo = new THREE.CylinderGeometry(0.17, 0.2, 0.06, 20);
  const checkSealGeo = new THREE.CylinderGeometry(0.21, 0.24, 0.05, 24);

  /* Fold wrapper: rises from a flat pattern (scale.y + ground hinge). */
  const foldable = (stopId: StopId, x: number) => {
    const group = new THREE.Group();
    group.position.set(x, 0, 0);
    const baseScale = PRESENCE[stopId] ?? 1;
    group.scale.setScalar(baseScale);
    const fold = new THREE.Group();
    group.add(fold);
    const form: Form = {
      group, stop: stopIndex(stopId), id: stopId, baseScale, lift: 0, lv: 0, press: 0,
      anim: (e) => {
        fold.scale.y = 0.04 + 0.96 * e;
        fold.rotation.x = (-Math.PI / 2) * (1 - e);
      },
    };
    /* Warm additive pool of light on the ground under the product — the
       §6.3 exemption covers additive glow; the form itself stays fully lit
       paper. Hidden until hovered; tickForms fades it in. */
    if (isProduct(stopIndex(stopId))) {
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xf0b45e, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
      });
      const halo = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.8), haloMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.05;
      halo.visible = false;
      group.add(halo);
      form.halo = halo;
      form.haloMat = haloMat;
    }
    forms.push(form);
    return { fold, form };
  };

  /* ---- vault — cell's isolation cutaway (enterprise is its own blueprint
     plan table below; the vault is cell-exclusive form language) ---- */
  const W = 3, D = 2.2, H = 1.4;
  const floorGeo = sheet(W, D, rnd);
  const wallFBGeo = sheet(W, H, rnd);
  const wallLRGeo = sheet(D, H, rnd);
  const lidGeo = sheet(W, D, rnd);
  const floorEdge = new THREE.EdgesGeometry(new THREE.PlaneGeometry(W, D));
  const lidEdge = new THREE.EdgesGeometry(new THREE.PlaneGeometry(W, D));

  const buildVault = (stopId: StopId) => {
    const { fold, form } = foldable(stopId, zoneX(stopIndex(stopId)));

    const floor = mesh(floorGeo, paper);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.01;
    floor.add(lines(floorEdge, crease));
    fold.add(floor);

    const hinges: { g: THREE.Group; axis: "x" | "z"; dir: number }[] = [];
    const wall = (px: number, pz: number, geo: THREE.BufferGeometry, ry: number, axis: "x" | "z", dir: number, len: number) => {
      const hinge = new THREE.Group();
      hinge.position.set(px, 0, pz);
      const m = mesh(geo, paper);
      m.rotation.y = ry;
      m.position.y = H / 2;
      /* Scored fold where the wall meets the floor. */
      const foldCrease = creaseStrip(len);
      foldCrease.position.set(0, -H / 2 + 0.006, 0.004);
      m.add(foldCrease);
      hinge.add(m);
      fold.add(hinge);
      hinges.push({ g: hinge, axis, dir });
      return hinge;
    };
    const front = wall(0, D / 2, wallFBGeo, 0, "x", 1, W);
    wall(0, -D / 2, wallFBGeo, 0, "x", -1, W);
    wall(-W / 2, 0, wallLRGeo, Math.PI / 2, "z", 1, D);
    wall(W / 2, 0, wallLRGeo, -Math.PI / 2, "z", -1, D);
    const frontCrease = creaseStrip(H, true);
    frontCrease.position.set(0, H / 2, 0.004);
    front.add(frontCrease);

    const seal = mesh(sealGeo, ember);
    seal.rotation.x = Math.PI / 2;
    seal.position.set(0, H * 0.55, 0.05);
    front.add(seal);

    /* Cell = the isolation chamber. Three stacked planes are the real
       runtime / permission / resource boundaries; front wall stays folded
       out and lid lifted so they read as an architectural cutaway, not a
       sealed box (briefing §6 — "show separate architectural layers"). */
    const layers: [number, number, THREE.Material][] = [
      [W * 0.78, D * 0.72, shade],
      [W * 0.64, D * 0.58, carbon],
      [W * 0.50, D * 0.44, paper],
    ];
    layers.forEach(([lw, ld, mat], i) => {
      const layer = mesh(sheet(lw, ld, rnd), mat);
      layer.rotation.x = -Math.PI / 2;
      layer.position.set(0, 0.34 + i * 0.34, 0);
      fold.add(layer);
    });

    const lidHinge = new THREE.Group();
    lidHinge.position.set(0, H, -D / 2);
    const lid = mesh(lidGeo, warm);
    lid.rotation.x = -Math.PI / 2;
    lid.position.z = D / 2;
    lid.add(lines(lidEdge, crease));
    const lidCrease = creaseStrip(W);
    lidCrease.position.set(0, -D / 2 + 0.006, 0.004);
    lid.add(lidCrease);
    lidHinge.add(lid);
    fold.add(lidHinge);

    const base = form.anim;
    form.anim = (e, time) => {
      base(e, time);
      for (const h of hinges) {
        const a = (Math.PI / 2) * (1 - e) * h.dir;
        if (h.axis === "x") h.g.rotation.x = a; else h.g.rotation.z = a;
      }
      /* Cell cutaway: front wall stays folded down, lid lifted ~60°, so the
         stacked boundaries remain visible at full presence. */
      front.rotation.x = Math.PI / 2;
      lidHinge.rotation.x = (-Math.PI / 2) * (1 - e) - (Math.PI / 3) * e;
    };
  };
  buildVault("cell");

  /* ---- enterprise: a blueprint plan table, not a vault (§3.1/§6.4). An
     architect's drafting board: carbon board, translucent Vellum plan sheet
     over a cobalt graph-paper underlay, the pipeline drawn as an inked
     Manhattan circuit — the stage names verbatim from products.ts ("policy,
     guard, execute, signed proof, end to end") — Mono callout annotations,
     an architect's ruler and the functional-red "SCHEMATIC — NOT RELEASED"
     stamp. The circuit self-draws with the fold; pucks pop as the ink
     reaches them; annotations fade in late. Scroll-driven, so Reduced
     Motion lands fully drawn and static. Copy is drawn from products.ts
     fields at runtime — nothing invented, no UI imitation. ---- */
  {
    const stopId: StopId = "enterprise";
    const ent = products.find((p) => p.id === "enterprise")!;
    const group = new THREE.Group();
    group.position.set(zoneX(stopIndex(stopId)), 0, 0);
    const baseScale = PRESENCE[stopId] ?? 1;
    group.scale.setScalar(baseScale);
    /* hinge along the board's rear edge: lies flat at e=0, tilts up toward
       the parked camera at e=1 so the plan stays readable. */
    const tilt = new THREE.Group();
    tilt.position.set(0, 0.06, -1.3);
    group.add(tilt);
    const form: Form = { group, stop: stopIndex(stopId), id: stopId, baseScale, lift: 0, lv: 0, press: 0, anim: () => {}, textures: [] };
    /* same additive warm pool as the foldable forms (§6.3 light-FX exemption) */
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xf0b45e, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    });
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.2), haloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.02;
    halo.visible = false;
    group.add(halo);
    form.halo = halo;
    form.haloMat = haloMat;
    forms.push(form);
    const owned = form.textures!;

    const BW = 3.2, BH = 2.25, CW = 1024, CH = Math.round((CW * BH) / BW);
    const { tight, mono } = canvasFonts();
    /* board-local → canvas-px */
    const cx = (x: number) => ((x + BW / 2) / BW) * CW;
    const cy = (y: number) => ((BH / 2 - y) / BH) * CH;

    /* graph-paper printed on the Vellum itself (technical cobalt, fine 10px /
       bold 50px grid at texture scale). One opaque canvas = map on a plain
       paper material — the same proven path the RoomCopy billboards use. */
    const gTex = (() => {
      const c = document.createElement("canvas");
      c.width = CW; c.height = CH;
      const x2 = c.getContext("2d")!;
      x2.fillStyle = "#F1EFEA";
      x2.fillRect(0, 0, CW, CH);
      for (const [step, alpha] of [[10, 0.1], [50, 0.26]] as const) {
        x2.strokeStyle = `rgba(47,111,237,${alpha})`;
        x2.lineWidth = step === 50 ? 1.6 : 1;
        x2.beginPath();
        for (let gx = 0.5; gx <= CW; gx += step) { x2.moveTo(gx, 0); x2.lineTo(gx, CH); }
        for (let gy = 0.5; gy <= CH; gy += step) { x2.moveTo(0, gy); x2.lineTo(CW, gy); }
        x2.stroke();
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    })();
    owned.push(gTex);

    const board = mesh(new THREE.ExtrudeGeometry(deckle(3.75, 2.7, rnd, 12, 0.03), extrudeOpts(0.08)), carbon);
    board.position.z = -0.08;
    tilt.add(board);

    /* Plain lit printed paper — deliberately NOT the translucent variant:
       the onBeforeCompile backlight chunk darkens mapped sheets to near
       black under the key light (verified against screenshots). */
    const vellumMat = makePaperMaterial(PALETTE.paper, { roughness: 0.68, bump: 0.25, translucency: 0.65 });
    vellumMat.map = gTex;
    const vellum = mesh(sheet(BW, BH, rnd, 10, 8), vellumMat);
    /* board front sits at z≈+0.02 (−0.08 + depth 0.08 + bevel 0.02) — every
       plan layer must clear it or z-fighting prints the carbon through.
       No castShadow: ~0.02 above the board it only self-shadows (acne). */
    vellum.position.z = 0.065;
    vellum.castShadow = false;
    tilt.add(vellum);

    /* four amber washi corners hold the plan down */
    const tapeMat = new THREE.MeshPhysicalMaterial({ color: "#f0b45e", transparent: true, opacity: 0.6, roughness: 0.75, metalness: 0, depthWrite: false });
    const tapeGeo = new THREE.PlaneGeometry(0.44, 0.115);
    for (const [tx, ty, rot] of [[-1.68, 1.22, Math.PI / 4], [1.68, 1.22, -Math.PI / 4], [-1.68, -1.22, -Math.PI / 4], [1.68, -1.22, Math.PI / 4]] as const) {
      const tape = new THREE.Mesh(tapeGeo, tapeMat);
      tape.position.set(tx, ty, 0.16);
      tape.rotation.z = rot + (rnd() - 0.5) * 0.1;
      tilt.add(tape);
    }

    /* the circuit: stage pucks at seeded positions, Manhattan inked runs */
    const stages = ["policy", "guard", "execute", "signed proof"];
    const nodes = stages.map((label, k) => ({ label, x: -1.15 + k * (2.3 / 3), y: (rnd() - 0.5) * 0.62 }));
    const ZL = 0.115;
    const pts: number[] = [];
    const seg = (ax: number, ay: number, bx: number, by: number) => pts.push(ax, ay, ZL, bx, by, ZL);
    let px = -1.5, py = 0;
    for (const n of nodes) { seg(px, py, n.x, py); seg(n.x, py, n.x, n.y); px = n.x; py = n.y; }
    seg(px, py, 1.5, py);
    const circuitGeo = new THREE.BufferGeometry();
    circuitGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const circuitMat = new THREE.LineBasicMaterial({ color: "#2f6fed", transparent: true, opacity: 0.95, toneMapped: false });
    const circuit = new THREE.LineSegments(circuitGeo, circuitMat);
    circuit.visible = false;
    tilt.add(circuit);

    const puckGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.035, 16);
    const puckMat = new THREE.MeshPhysicalMaterial({ color: "#e7edf6", emissive: new THREE.Color("#2f6fed"), emissiveIntensity: 0.8, roughness: 0.45, metalness: 0 });
    const pucks = nodes.map((n) => {
      const pk = mesh(puckGeo, puckMat);
      pk.castShadow = false; // tiny puck hovering over the sheet — shadow only blobs the print
      pk.rotation.x = Math.PI / 2;
      pk.position.set(n.x, n.y, 0.13);
      pk.scale.setScalar(0.0001);
      tilt.add(pk);
      return pk;
    });

    /* annotation overlay: transparent print sheet above the plan — Mono-10px
       callouts, red-ink title block, honest caveat verbatim from products.ts
       and the rotated SCHEMATIC stamp. Red stays structural (stamp, title
       rules); the circuit is cobalt — no mixing (§6.4). */
    const aCanvas = document.createElement("canvas");
    aCanvas.width = CW; aCanvas.height = CH;
    const drawAnn = () => {
      const x2 = aCanvas.getContext("2d")!;
      x2.clearRect(0, 0, CW, CH);
      x2.textBaseline = "alphabetic";
      /* callouts with leader lines — stage names verbatim */
      const ms = Math.round(CW * 0.026);
      x2.font = `500 ${ms}px ${mono}`;
      try { (x2 as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "0.12em"; } catch { /* older engines */ }
      nodes.forEach((n, k) => {
        const above = n.y >= 0;
        const tx = cx(n.x), ty = cy(n.y) + (above ? -CH * 0.075 : CH * 0.105);
        x2.strokeStyle = "rgba(42,46,51,0.75)";
        x2.lineWidth = 2;
        x2.beginPath();
        x2.moveTo(cx(n.x), cy(n.y) + (above ? -12 : 12));
        x2.lineTo(tx, ty + (above ? ms * 0.35 : -ms * 0.85));
        x2.stroke();
        x2.fillStyle = PALETTE.inkSoft;
        x2.textAlign = k === nodes.length - 1 ? "right" : "left";
        x2.fillText(n.label.toUpperCase(), tx, ty);
      });
      x2.textAlign = "left";
      try { (x2 as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = "0px"; } catch { /* noop */ }

      /* title block — lower right, ink rules, name + tagline + status */
      const tbW = CW * 0.42, tbH = CH * 0.3, tbX = CW * 0.55, tbY = CH * 0.655;
      x2.strokeStyle = PALETTE.inkSoft;
      x2.lineWidth = 3;
      x2.strokeRect(tbX, tbY, tbW, tbH);
      x2.fillStyle = PALETTE.inkSoft;
      x2.font = `600 ${Math.round(CW * 0.034)}px ${tight}`;
      x2.fillText(ent.name, tbX + 16, tbY + CW * 0.055);
      x2.font = `400 ${Math.round(CW * 0.02)}px ${mono}`;
      x2.fillStyle = "#5A6068";
      wrapLines(x2, ent.tagline, tbW - 32).slice(0, 2).forEach((l, i) => x2.fillText(l, tbX + 16, tbY + CW * 0.085 + i * CW * 0.028));
      x2.fillStyle = PALETTE.redInk;
      x2.font = `500 ${Math.round(CW * 0.022)}px ${mono}`;
      x2.fillText(ent.status.toUpperCase(), tbX + 16, tbY + tbH - 14);

      /* the honest evidence caveat — sliced verbatim out of products.ts so
         the truth-rule can never drift from the source */
      const caveat = ent.plain.match(/2 scenarios live-verified.*?not released\./)?.[0] ?? ent.status;
      x2.font = `400 ${Math.round(CW * 0.017)}px ${mono}`;
      x2.fillStyle = "rgba(42,46,51,0.8)";
      wrapLines(x2, caveat, CW * 0.46).slice(0, 4).forEach((l, i) => x2.fillText(l, CW * 0.06, CH * 0.86 + i * CW * 0.023));

      /* the stamp: functional-red double frame, rotated, hand-pressed */
      x2.save();
      x2.translate(CW * 0.24, CH * 0.18);
      x2.rotate(-0.115 + (rnd() - 0.5) * 0.02);
      const sTxt = "SCHEMATIC — NOT RELEASED";
      x2.font = `600 ${Math.round(CW * 0.034)}px ${mono}`;
      const sw = x2.measureText(sTxt).width;
      x2.strokeStyle = PALETTE.redInk;
      x2.lineWidth = 5;
      x2.strokeRect(-sw / 2 - 18, -CW * 0.034, sw + 36, CW * 0.062);
      x2.lineWidth = 2;
      x2.strokeRect(-sw / 2 - 10, -CW * 0.034 + 8, sw + 20, CW * 0.062 - 16);
      x2.fillStyle = PALETTE.redInk;
      x2.textAlign = "center";
      x2.fillText(sTxt, 0, -CW * 0.008);
      x2.restore();
      x2.textAlign = "left";
    };
    drawAnn();
    const aTex = new THREE.CanvasTexture(aCanvas);
    aTex.colorSpace = THREE.SRGBColorSpace;
    owned.push(aTex);
    if (typeof document !== "undefined" && document.fonts) {
      document.fonts.ready.then(() => { drawAnn(); aTex.needsUpdate = true; });
    }
    const annMat = new THREE.MeshPhysicalMaterial({ map: aTex, transparent: true, opacity: 0, roughness: 0.9, metalness: 0, depthWrite: false, side: THREE.DoubleSide });
    const ann = new THREE.Mesh(sheet(BW, BH, rnd, 10, 8), annMat);
    ann.position.z = 0.15;
    ann.castShadow = false;
    ann.visible = false;
    tilt.add(ann);

    /* architect's ruler along the front edge */
    const ruler = mesh(unitBox, carbon);
    ruler.scale.set(3.5, 0.14, 0.035);
    ruler.position.set(0, -1.38, 0.03);
    tilt.add(ruler);
    const tickPts: number[] = [];
    for (let i = 0; i <= 34; i++) {
      const tx2 = -1.7 + i * 0.1;
      const th = i % 5 === 0 ? 0.045 : 0.022;
      tickPts.push(tx2, -1.325, 0.05, tx2, -1.325 + th, 0.05);
    }
    const tickGeo = new THREE.BufferGeometry();
    tickGeo.setAttribute("position", new THREE.Float32BufferAttribute(tickPts, 3));
    tilt.add(new THREE.LineSegments(tickGeo, new THREE.LineBasicMaterial({ color: PALETTE.rule, transparent: true, opacity: 0.8 })));

    const TILT = (52 * Math.PI) / 180;
    form.anim = (e) => {
      tilt.rotation.x = -TILT * e;
      tilt.position.y = 0.06 + 0.85 * e;
      const draw = clamp01((e - 0.1) / 0.5);
      circuitGeo.setDrawRange(0, Math.round(circuitGeo.attributes.position.count * draw));
      circuit.visible = draw > 0.001;
      pucks.forEach((pk, k) => {
        const pk01 = clamp01((draw - (k + 0.5) / pucks.length) * 6);
        pk.scale.setScalar(Math.max(0.0001, pk01));
        pk.visible = pk01 > 0.01;
      });
      annMat.opacity = clamp01((e - 0.55) / 0.4);
      ann.visible = annMat.opacity > 0.01;
    };
  }

  /* ---- ephe: determinism. Two stacks of identical sheets — same input,
     same output — on one plate. Every layer of a stack is the same geometry
     instance, torn once; the twin stacks are the visual proof. ---- */
  {
    const { fold, form } = foldable("ephe", zoneX(stopIndex("ephe")));
    const layerGeo = new THREE.ExtrudeGeometry(deckle(1.1, 1.1, rnd), extrudeOpts(0.12));
    for (const sx of [-0.95, 0.95]) {
      for (let i = 0; i < 4; i++) {
        const l = mesh(layerGeo, [paper, cutPaper]);
        l.rotation.x = -Math.PI / 2;
        l.position.set(sx, 0.14 + i * 0.17, 0);
        fold.add(l);
      }
    }
    const plate = mesh(new THREE.ExtrudeGeometry(deckle(3.4, 1.8, rnd), extrudeOpts(0.09)), [shade, cutShade]);
    plate.rotation.x = -Math.PI / 2;
    plate.position.y = 0.02;
    fold.add(plate);
    const base = form.anim;
    form.anim = (e, time) => {
      base(e, time);
      /* One rise pulse per cycle, identical phase on both stacks. */
      const p = ease(clamp01((time % 3.2) / 1.1));
      for (let i = 0; i < 4; i++)
        fold.children[i].position.y = fold.children[i + 4].position.y = 0.14 + i * 0.17 + 0.05 * p;
    };
  }

  /* ---- omega: the closed cycle. Four deckled bars form one square ring
     (execution → evidence → verification → settlement); an ember marker
     travels the loop — the loop never opens, there is no exit state. ---- */
  {
    const { fold, form } = foldable("omega", zoneX(stopIndex("omega")));
    /* Ring stands UP in the XY plane, square-on to the journey camera. Flat
       on the deck it read as a bowtie knot from the shallow ~17° view angle.
       Sizing keeps the projected top (world 2.59 → wall y 2.30) just below
       the product card's status line so the loop never touches the copy. */
    const barGeo = new THREE.ExtrudeGeometry(deckle(2.0, 0.42, rnd), extrudeOpts(0.11));
    const ringR = 0.8, ringCy = 1.15;
    for (let i = 0; i < 4; i++) {
      const bar = mesh(barGeo, [i === 0 ? warm : shade, cutShade]);
      bar.rotation.z = (i * Math.PI) / 2;
      bar.position.set(Math.sin(i * Math.PI / 2) * ringR, ringCy + Math.cos(i * Math.PI / 2) * ringR, (i % 2) * 0.03);
      fold.add(bar);
    }
    const marker = mesh(unitBox, ember);
    marker.scale.set(0.22, 0.22, 0.14);
    fold.add(marker);
    const base = form.anim;
    form.anim = (e, time) => {
      base(e, time);
      const a = time * 0.9;
      marker.visible = e > 0.6;
      marker.position.set(Math.cos(a) * ringR, ringCy + Math.sin(a) * ringR, 0.2);
    };
  }

  /* ---- skyline: three isolated districts. Each stack of towers sits on its
     own torn plate behind its own low boundary wall — clear borders, no
     bridges between zones. The isolation IS the product story. ---- */
  {
    const { fold, form } = foldable("skyline", zoneX(stopIndex("skyline")));
    const districts: { x: number; towers: [number, number][] }[] = [
      /* Caps at 2.2 local (world 2.53, hover+lift 2.94) so the projected
         silhouette stays under the RoomCopy card band after the skyline
         block was pulled down out of the frustum top. */
      { x: -2.5, towers: [[0.5, 1.8], [0.45, 2.2]] },
      { x: 0.0, towers: [[0.5, 2.2], [0.45, 1.9], [0.4, 1.5]] },
      { x: 2.5, towers: [[0.5, 1.7], [0.45, 2.1]] },
    ];
    const plateGeo = new THREE.ExtrudeGeometry(deckle(1.7, 1.5, rnd), extrudeOpts(0.08));
    const riseGroups: THREE.Object3D[] = [];
    districts.forEach((dist, di) => {
      const plate = mesh(plateGeo, di === 1 ? [warm, cutWarm] : [shade, cutShade]);
      plate.rotation.x = -Math.PI / 2;
      plate.position.set(dist.x, 0.02, 0);
      fold.add(plate);
      /* Low perimeter wall — the visible border of the zone. */
      const wallSeg = (px: number, pz: number, len: number, ry: number) => {
        const w = mesh(unitBox, ink);
        w.scale.set(len, 0.16, 0.05);
        w.position.set(dist.x + px, 0.14, pz);
        w.rotation.y = ry;
        fold.add(w);
      };
      wallSeg(0, 0.68, 1.56, 0);
      wallSeg(0, -0.68, 1.56, 0);
      wallSeg(0.78, 0, 1.36, Math.PI / 2);
      wallSeg(-0.78, 0, 1.36, Math.PI / 2);
      dist.towers.forEach(([w, h], i) => {
        const tg = new THREE.Group();
        tg.position.set(dist.x + (i - (dist.towers.length - 1) / 2) * 0.5, 0, (rnd() - 0.5) * 0.3);
        const body = mesh(unitBox, (di + i) % 2 ? [cutWarm, cutWarm, warm, cutWarm, warm, warm] : [cutPaper, cutPaper, paper, cutPaper, paper, paper]);
        body.scale.set(w, h, w);
        body.position.y = h / 2;
        body.add(lines(unitEdges, crease));
        const vCrease = creaseStrip(1, true);
        vCrease.position.set(0, 0, 0.502);
        body.add(vCrease);
        tg.add(body);
        fold.add(tg);
        riseGroups.push(tg);
      });
    });
    const base = form.anim;
    form.anim = (e, time) => {
      base(e, time);
      for (let i = 0; i < riseGroups.length; i++)
        riseGroups[i].scale.y = Math.max(0.04, ease(clamp01(e * 1.6 - i * 0.09)));
    };
  }

  /* ---- proofgate: the verification gate. Two torn pillars, a lifted bar
     across the lane; a proof card advances, the bar lifts only at the
     checkpoint, the card leaves stamped sage — pass as a visible decision. ---- */
  {
    const { fold, form } = foldable("proofgate", zoneX(stopIndex("proofgate")));
    const pillarGeo = new THREE.ExtrudeGeometry(deckle(0.42, 2.3, rnd), extrudeOpts(0.16));
    for (const px of [-0.95, 0.95]) {
      const p = mesh(pillarGeo, [shade, cutShade]);
      p.position.set(px, 1.15, 0);
      fold.add(p);
    }
    const lintel = mesh(unitBox, ink);
    lintel.scale.set(2.6, 0.24, 0.24);
    lintel.position.set(0, 2.42, 0);
    fold.add(lintel);
    /* Barrier bar, hinged on the left pillar. */
    const barHinge = new THREE.Group();
    barHinge.position.set(-0.74, 0.74, 0);
    const bar = mesh(unitBox, carbon);
    bar.scale.set(1.48, 0.1, 0.1);
    bar.position.x = 0.74;
    const barCrease = creaseStrip(1.48);
    barCrease.position.set(0.74, 0, 0.055);
    bar.add(barCrease);
    barHinge.add(bar);
    fold.add(barHinge);
    const plate = mesh(new THREE.ExtrudeGeometry(deckle(3.6, 2.4, rnd), extrudeOpts(0.08)), [paper, cutPaper]);
    plate.rotation.x = -Math.PI / 2;
    plate.position.y = 0.02;
    fold.add(plate);
    /* The proof card travelling the lane. */
    const card = mesh(new THREE.ExtrudeGeometry(deckle(0.72, 0.95, rnd), extrudeOpts(0.04)), [warm, cutWarm]);
    card.rotation.x = -Math.PI / 2 + 0.28;
    fold.add(card);
    const seal = mesh(checkSealGeo, sage);
    seal.rotation.x = card.rotation.x;
    seal.visible = false;
    fold.add(seal);
    const base = form.anim;
    form.anim = (e, time) => {
      base(e, time);
      const c = journey.reduced ? 0.75 : (time % 5) / 5; /* one pass per 5 s */
      const approach = clamp01(c / 0.4);
      const through = clamp01((c - 0.5) / 0.4);
      const inOut = clamp01(c / 0.05) * clamp01((1 - c) / 0.05); /* fade the loop wrap */
      card.visible = inOut > 0.02;
      card.scale.setScalar(Math.max(0.001, inOut));
      card.position.set(0, 0.62 - through * 0.1, 1.6 - approach * 1.6 - through * 1.6);
      seal.visible = c > 0.55 && inOut > 0.02;
      seal.position.set(0, 0.62 - through * 0.1 + 0.1, 1.6 - approach * 1.6 - through * 1.6 - 0.06);
      barHinge.rotation.z = ease(clamp01((c - 0.32) / 0.12)) * 1.25 - ease(clamp01((c - 0.62) / 0.15)) * 1.25;
      const s = e * (0.4 + 0.6 * clamp01((c - 0.55) / 0.1)) * inOut;
      seal.scale.setScalar(Math.max(0.001, s));
    };
  }

  /* ---- vision terrace: three stacked torn sheets ---- */
  {
    const { fold } = foldable("vision", zoneX(stopIndex("vision")));
    const layers: [number, number, THREE.Material, THREE.Material][] = [
      [4.6, 3.4, shade, cutShade],
      [3.5, 2.5, warm, cutWarm],
      [2.5, 1.7, paper, cutPaper],
    ];
    layers.forEach(([w, h, face, cut], i) => {
      const g = new THREE.ExtrudeGeometry(deckle(w, h, rnd), extrudeOpts(0.16));
      const m = mesh(g, [face, cut]);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = [0.06, -0.05, 0.04][i];
      m.position.y = i * 0.17;
      fold.add(m);
    });
  }

  /* ---- hero sheet: the one flat sheet, deckled, stands as you arrive ---- */
  {
    const { fold } = foldable("hero", zoneX(0));
    const g = new THREE.ExtrudeGeometry(deckle(3.4, 4.4, rnd, 20), extrudeOpts(0.05));
    const m = mesh(g, [paper, cutPaper]);
    m.position.y = 2.2;
    m.rotation.x = -0.05;
    const creaseLine = creaseStrip(3.36);
    creaseLine.position.set(0, 0, 0.032);
    m.add(creaseLine);
    const stamp = mesh(new THREE.PlaneGeometry(0.34, 0.34), redInk);
    stamp.position.set(1.1, -1.6, 0.036);
    m.add(stamp);
    fold.add(m);
  }

  /* ---- §6.1 Papiersorten-Zuordnung: every product form's big sheet faces
     get their paper grade (600 gsm board / Seidenpapier / bedruckter
     Werktext / Kraftkarton / Index-Karton / Vellum) by swapping the shared
     material reference for a grade variant after construction. Hero and
     vision sheets keep the neutral journey paper on purpose — they are not
     products. Cut edges stay global (fuzz + real bump ride along from
     makeCutEdgeMaterial). The unmount traverse in ProductForms disposes the
     swapped materials automatically. ---- */
  const SORTEN: Partial<Record<StopId, PaperOpts>> = {
    cell: { roughness: 0.9, bump: 0.55, translucency: 0.2 }, /* kaltgepresstes Board */
    ephe: { roughness: 0.86, bump: 0.4, translucency: 0.62 }, /* Seidenpapier, glüht */
    omega: { roughness: 0.62, bump: 0.3, translucency: 0.35 }, /* Werktext, Seidenglanz */
    skyline: { roughness: 0.89, bump: 0.6, translucency: 0.15 }, /* Kraftkarton */
    proofgate: { roughness: 0.86, bump: 0.45, translucency: 0.3 }, /* Index-Karten */
    enterprise: { roughness: 0.68, bump: 0.25, translucency: 0.65 }, /* Vellum */
  };
  for (const f of forms) {
    const s = SORTEN[f.id];
    if (!s) continue;
    const face = makePaperMaterial(PALETTE.paper, s);
    const faceWarm = makePaperMaterial(PALETTE.paperWarm, s);
    const faceShade = makePaperMaterial(PALETTE.paperShade, s);
    f.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !m.material) return;
      if (!Array.isArray(m.material)) {
        if (m.material === paper) m.material = face;
        else if (m.material === warm) m.material = faceWarm;
        else if (m.material === shade) m.material = faceShade;
        return;
      }
      m.material = m.material.map((x) =>
        x === paper ? face : x === warm ? faceWarm : x === shade ? faceShade : x,
      );
    });
  }

  return forms;
}

/* DOM cursor mutation lives outside the component: an event handler must not
   mutate a render-scoped value under the React compiler's immutability rule. */
const setCursor = (value: string) => { document.body.style.cursor = value; };

/* Per-frame mutation of three.js objects lives outside the component. The
   compiler must never see a render-scoped value mutated after commit. */
function tickForms(forms: Form[], time: number, dt: number, hovered: number | null, t: number) {
  const k = Math.min(1, dt * 8);
  for (const f of forms) {
    const act = clamp01(1 - Math.abs(t - f.stop));
    const vis = act > 0.001;
    f.group.visible = vis;
    if (!vis) { f.group.position.y = 0; f.lift = 0; f.lv = 0; continue; }
    f.anim(journey.reduced ? 1 : ease(act), time);
    if (isProduct(f.stop) && !journey.reduced) {
      const hot = hovered === f.stop;
      const d = Math.min(dt, 1 / 30);
      f.lv += ((hot ? 0.28 : 0) - f.lift) * 110 * d - f.lv * 13 * d;
      f.lift += f.lv * d;
      f.group.position.y = f.lift;
      const ts = f.baseScale * (hot ? 1.05 : 1);
      f.group.scale.setScalar(f.group.scale.x + (ts - f.group.scale.x) * k);
      if (f.halo && f.haloMat) {
        f.press *= Math.exp(-6 * d);
        const target = (hot ? 0.5 : 0) + f.press * 0.45;
        f.haloMat.opacity += (target - f.haloMat.opacity) * Math.min(1, dt * 10);
        /* the glow pools on the ground — counter-translate so it does not
           ride up with the lifting form */
        f.halo.position.y = 0.05 - f.lift * 0.85;
        f.halo.visible = f.haloMat.opacity > 0.01;
      }
    } else if (f.halo) {
      /* reduced-motion: no hover choreography at all, exactly as before */
      f.halo.visible = false;
      f.press = 0;
    }
  }
}

export function ProductForms({ onCellRun }: { onCellRun?: () => void } = {}) {
  const forms = useMemo(() => buildForms(), []);
  const router = useRouter();
  const gl = useThree((s) => s.gl);
  const hovered = useRef<number | null>(null);

  useEffect(() => () => {
    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    for (const f of forms)
      f.group.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) geos.add(m.geometry);
        if (m.material)
          (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => mats.add(x));
        if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose();
      });
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    for (const f of forms) f.textures?.forEach((t) => t.dispose());
  }, [forms]);

  useFrame((state, dt) => {
    /* Aktive Zone = Scroll-Fortschritt: journey.t ist der kontinuierliche
       Stop-Index (0..STOPS.length-1); die Form mit f.stop == round(t) bekommt act=1. */
    tickForms(forms, journey.reduced ? 0 : state.clock.elapsedTime, dt, hovered.current, journey.t);
  });

  const over = (f: Form) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    hovered.current = f.stop;
    gl.domElement.setAttribute("data-cursor", "");
    setCursor("pointer");
  };
  const out = () => {
    hovered.current = null;
    gl.domElement.removeAttribute("data-cursor");
    setCursor("");
  };
  const click = (f: Form) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    /* press impulse: halo + lift punch while the route transition starts */
    f.press = 1;
    /* Cell owns a one-shot sheet sequence when the coordinator supplied a
       runner (home world). Let its completion navigate; every other form and
       the parked sub-world camera keep the direct route. */
    if (f.id === "cell" && onCellRun) { onCellRun(); return; }
    router.push(`/world/${f.id}`);
  };

  return (
    <group>
      {forms.map((f) => (
        <primitive
          key={f.stop}
          object={f.group}
          {...(isProduct(f.stop) ? { onPointerOver: over(f), onPointerOut: out, onClick: click(f) } : {})}
        />
      ))}
    </group>
  );
}