/* AI campus module: the three data halls (PHASE 3).

   Base-anchored groups so scaleY grows them upward. Owns hall rise,
   interior glow ("alive from within" at night) and the LED roof edge.

   Architecture pass ("museum-grade high-tech halls"): each hall is
   dressed with an anthracite cornice fascia, exposed roof trusses that
   read through the glass front, a suspended service catwalk crossing
   the cold aisle, overhead cable trays with drops, two interior light
   lines, facade louvers / conduit runs / maintenance doors / corner
   pilasters, rooftop fan turbines on a railed service walkway and
   backlit hall IDs (H-01…H-03) hung behind the glass.

   Draw-call discipline: all repetition is instanced — per hall exactly
   five new draw calls (galvanized steel parts, anthracite parts, turbine
   drums, light-line strip, ID sign) shared over ~200 instances, so the
   whole upgrade costs 15 draw calls total. Phase windows are untouched:
   structure grows with the hall pops (appear 12-17 / 15-19 / 17-21),
   interior light lines + signage ride the alive window (26-34), turbine
   fans spin up with the hardware phase (26-32, f(t) rotation). */

import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
} from "three";
import { PALETTE, hash01, popEase, ramp, type SunState } from "../theme";
import { HALLS, type AiCtx, type AiModule } from "./context";

/* One shared unit box drives every instanced steel/anthracite detail:
   each instance scales it into chords, slats, rails, doors or grates. */
interface Part {
  p: [number, number, number];
  s: [number, number, number];
  rx?: number;
  ry?: number;
  rz?: number;
}

/* Spinning blade bar spec (turbine caps, wall exhaust fans): baked
   transform + f(t) spin parameters, recomposed per tick (scrub-safe). */
interface SpinBarSpec {
  x: number;
  y: number;
  z: number;
  axis: "y" | "z";
  scale: [number, number, number];
  phase: number;
  speed: number;
}

interface FanBar extends SpinBarSpec {
  mesh: InstancedMesh;
  idx: number;
}

/* Backlit hall ID: pale cyan lettering on transparent ground. Drawn once
   at build (static text) — scrub-safe by construction, no redraw path. */
function hallSignTexture(id: string): CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 512;
  cv.height = 128;
  const c = cv.getContext("2d")!;
  c.clearRect(0, 0, 512, 128);
  c.textBaseline = "middle";
  c.fillStyle = "rgba(168,228,250,0.95)";
  c.font = "700 76px monospace";
  c.fillText(id, 26, 58);
  c.fillStyle = "rgba(140,200,226,0.5)";
  c.fillRect(226, 24, 3, 80);
  c.fillStyle = "rgba(132,196,222,0.85)";
  c.font = "600 30px monospace";
  c.fillText("AI DATA HALL", 254, 46);
  c.fillStyle = "rgba(100,158,186,0.7)";
  c.font = "500 24px monospace";
  c.fillText("EPHEMØRA CAMPUS", 254, 86);
  return new CanvasTexture(cv);
}

export function buildHalls(ctx: AiCtx): AiModule {
  const { group, track, mats } = ctx;

  const hallRoots: Group[] = [];
  const innerGlows: MeshBasicMaterial[] = [];
  const roofEdgeMats: MeshBasicMaterial[] = [];
  const signMats: MeshBasicMaterial[] = [];
  const stripMeshes: InstancedMesh[] = [];
  const signMeshes: Mesh[] = [];
  const fanBars: FanBar[] = [];
  const dummy = new Object3D();

  /* Shared detail materials — anthracite purist mass + galvanized steel
     structure. Kept dark on purpose (engine sun boost is strong). */
  const steelMat = track(new MeshStandardMaterial({
    color: 0x4a545c, roughness: 0.38, metalness: 0.85, envMapIntensity: 1.0,
  }));
  const darkMat = track(new MeshStandardMaterial({
    color: 0x20242b, roughness: 0.45, metalness: 0.7, envMapIntensity: 0.9,
  }));
  const stripMat = track(new MeshBasicMaterial({
    color: 0x9fdcff, transparent: true, opacity: 0,
    blending: AdditiveBlending, depthWrite: false,
  }));

  /* Shared detail geometries (one unit box scales into every part). */
  const unitBox = track(new BoxGeometry(1, 1, 1));
  const drumGeo = track(new CylinderGeometry(0.6, 0.72, 0.44, 10));
  const stripGeo = track(new BoxGeometry(1, 0.09, 0.09));
  const signGeo = track(new PlaneGeometry(3.4, 0.85));

  const fillParts = (mesh: InstancedMesh, parts: Part[]): void => {
    parts.forEach((part, i) => {
      dummy.position.set(...part.p);
      dummy.rotation.set(part.rx ?? 0, part.ry ?? 0, part.rz ?? 0);
      dummy.scale.set(...part.s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  };

  for (const H of HALLS) {
    const hi = HALLS.indexOf(H);
    const root = new Group();
    root.position.set(H.x, 0, H.z);
    /* Polished slab + concrete pad. */
    const slab = new Mesh(track(new BoxGeometry(H.w + 3.2, 0.24, H.d + 3.2)), mats.slab);
    slab.position.y = 0.12;
    root.add(slab);
    const pad = new Mesh(track(new BoxGeometry(H.w + 2, 0.3, H.d + 2)), mats.wall);
    pad.position.y = 0.28;
    root.add(pad);
    /* Walls: two solid ends + back wall + glass front with mullions. */
    const backWall = new Mesh(track(new BoxGeometry(H.w, H.h, 0.35)), mats.wall);
    backWall.position.set(0, H.h / 2, -H.d / 2 + 0.2);
    root.add(backWall);
    for (const sx of [-1, 1]) {
      const end = new Mesh(track(new BoxGeometry(0.35, H.h, H.d)), mats.wall);
      end.position.set((sx * H.w) / 2 - sx * 0.2, H.h / 2, 0);
      root.add(end);
    }
    const glass = new Mesh(track(new PlaneGeometry(H.w - 1.2, H.h - 0.8)), mats.glass);
    glass.position.set(0, H.h / 2, H.d / 2 - 0.35);
    root.add(glass);
    const mullionGeo = track(new BoxGeometry(0.14, H.h, 0.18));
    const mullions = new InstancedMesh(
      mullionGeo, mats.frame, Math.floor(H.w / 2.2) + 1,
    );
    const mCount = Math.floor(H.w / 2.2);
    for (let i = 0; i <= mCount; i += 1) {
      dummy.position.set(-H.w / 2 + 0.6 + i * 2.2, H.h / 2, H.d / 2 - 0.3);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mullions.setMatrixAt(i, dummy.matrix);
    }
    root.add(mullions);
    /* Interior glow: a soft cyan plane inside, behind the glass — the hall
       reads as "alive from within" at night instead of a dark box. */
    const innerGlowMat = track(new MeshBasicMaterial({
      color: PALETTE.aiCyan, transparent: true, opacity: 0,
      blending: AdditiveBlending, depthWrite: false,
    }));
    innerGlows.push(innerGlowMat);
    const innerGlow = new Mesh(track(new PlaneGeometry(H.w - 2, H.h - 1.4)), innerGlowMat);
    innerGlow.position.set(0, H.h / 2, -H.d / 2 + 0.6);
    root.add(innerGlow);
    /* Roof parapet + HVAC units + LED roof edge. */
    const roof = new Mesh(track(new BoxGeometry(H.w + 0.8, 0.35, H.d + 0.8)), mats.roof);
    roof.position.y = H.h + 0.17;
    root.add(roof);
    const hvacCount = Math.max(3, Math.floor(H.w / 9));
    for (let i = 0; i < hvacCount; i += 1) {
      const hv = new Mesh(track(new BoxGeometry(2.2, 0.9, 1.6)), mats.frame);
      hv.position.set(-H.w / 2 + 3 + i * ((H.w - 6) / Math.max(1, hvacCount - 1)), H.h + 0.8, -H.d / 4);
      root.add(hv);
    }
    const mast = new Mesh(track(new CylinderGeometry(0.05, 0.08, 2.6, 6)), mats.frame);
    mast.position.set(H.w / 2 - 1, H.h + 1.6, H.d / 2 - 1);
    root.add(mast);
    const edgeGlowMat = track(new MeshBasicMaterial({ color: PALETTE.aiCyan }));
    roofEdgeMats.push(edgeGlowMat);
    const edgeGlow = new Mesh(track(new BoxGeometry(H.w + 0.9, 0.06, H.d + 0.9)), edgeGlowMat);
    edgeGlow.position.y = H.h + 0.38;
    edgeGlow.visible = false;
    root.add(edgeGlow);

    /* ================= architectural detail pass =================
       Parts are collected in hall-relative coordinates first, then
       baked into two instanced meshes (steel + anthracite). */
    const steel: Part[] = [];
    const dark: Part[] = [];
    /* Spinning blade bars + cylindrical drums (turbine caps, wall
       exhaust fans) are collected as specs, then baked below. */
    const spinBars: SpinBarSpec[] = [];
    const drumSpecs: Part[] = [];

    const cx = 0;
    const cz = 0;
    const span = H.w - 1.4;          /* truss span between the end walls */
    const yTop = H.h - 0.42;         /* truss top chord */
    const yBot = H.h - 1.62;         /* truss bottom chord */
    const backOut = -H.d / 2 - 0.04; /* just proud of the back wall face */
    /* Only one gable gets facade greebles: hall 2 west, others east
       (the opposite gables interpenetrate the neighbouring hall). */
    const endSide = hi === 1 ? -1 : 1;

    /* Anthracite cornice fascia wrapping the wall heads — the crisp
       purist band that caps glass, mullions and walls in one line. */
    dark.push({ p: [cx, H.h - 0.175, cz], s: [H.w + 0.84, 0.35, H.d + 0.84] });

    /* Exposed roof trusses in vertical x-y planes, readable through the
       glass front: top + bottom chord, panel posts, zigzag diagonals. */
    const nF = H.d >= 15 ? 4 : 3;
    const panels = Math.max(3, Math.round(span / 5.5));
    const pw = span / panels;
    for (let f = 0; f < nF; f += 1) {
      const zf = -H.d / 2 + ((f + 1) * H.d) / (nF + 1);
      steel.push({ p: [cx, yTop, cz + zf], s: [span, 0.15, 0.15] });
      steel.push({ p: [cx, yBot, cz + zf], s: [span, 0.13, 0.13] });
      for (let i = 0; i <= panels; i += 1) {
        steel.push({
          p: [cx - span / 2 + i * pw, (yTop + yBot) / 2, cz + zf],
          s: [0.12, yTop - yBot, 0.12],
        });
      }
      for (let i = 0; i < panels; i += 1) {
        const dir = i % 2 === 0 ? 1 : -1;
        steel.push({
          p: [cx - span / 2 + (i + 0.5) * pw, (yTop + yBot) / 2, cz + zf],
          s: [Math.hypot(pw, yTop - yBot), 0.09, 0.09],
          rz: dir * Math.atan2(yTop - yBot, pw),
        });
      }
    }

    /* Suspended-look service catwalk crossing the cold aisle on slender
       columns, with rails on both sides. */
    const rowStep = (H.d - 4.4) / Math.max(1, H.rackRows - 1);
    const aisleZ = -H.d / 2 + 2.6 + 1.5 * rowStep;
    const bridgeY = H.h * 0.5 + 0.35;
    const bridgeLen = H.w - 5;
    dark.push({ p: [cx, bridgeY, aisleZ], s: [bridgeLen, 0.12, 0.8] });
    for (const ex of [-1, 1]) {
      const colX = ex * (H.w / 2 - 4);
      steel.push({
        p: [colX, (0.43 + bridgeY) / 2, aisleZ],
        s: [0.14, bridgeY - 0.43, 0.14],
      });
    }
    for (const side of [-1, 1]) {
      for (const fx of [-0.42, 0, 0.42]) {
        steel.push({
          p: [cx + fx * (bridgeLen / 2 - 0.2), bridgeY + 0.48, aisleZ + side * 0.34],
          s: [0.05, 0.8, 0.05],
        });
      }
      steel.push({ p: [cx, bridgeY + 0.9, aisleZ + side * 0.34], s: [bridgeLen, 0.04, 0.04] });
      steel.push({ p: [cx, bridgeY + 0.58, aisleZ + side * 0.34], s: [bridgeLen, 0.035, 0.035] });
    }

    /* Overhead cable trays riding under the truss lines, with two
       conduit drops feeding the rack field below. */
    for (let k = 0; k < 3; k += 1) {
      const tz = -H.d / 2 + 3.2 + k * ((H.d - 6.4) / 2);
      dark.push({ p: [cx, H.h - 2.3, cz + tz], s: [H.w - 5, 0.09, 0.62] });
      steel.push({ p: [cx, H.h - 2.24, cz + tz - 0.31], s: [H.w - 5, 0.2, 0.05] });
      steel.push({ p: [cx, H.h - 2.24, cz + tz + 0.31], s: [H.w - 5, 0.2, 0.05] });
    }
    for (const dx of [-H.w / 4, H.w / 3]) {
      const dropLen = H.h - 2.3 - 3.2;
      steel.push({
        p: [cx + dx, (H.h - 2.3 + 3.2) / 2, cz],
        s: [0.07, dropLen, 0.07],
      });
    }

    /* Facade louvers: three banks on the back wall + one bank on the
       visible gable, anthracite slats in galvanized frames. */
    const bankY = H.h - 2.1;
    for (const bx of [-H.w * 0.28, 0, H.w * 0.28]) {
      for (let s = 0; s < 3; s += 1) {
        dark.push({ p: [cx + bx, bankY + 0.28 + s * 0.42, cz + backOut], s: [2.3, 0.15, 0.1] });
      }
      steel.push({ p: [cx + bx - 1.24, bankY + 0.72, cz + backOut - 0.01], s: [0.12, 1.66, 0.07] });
      steel.push({ p: [cx + bx + 1.24, bankY + 0.72, cz + backOut - 0.01], s: [0.12, 1.66, 0.07] });
      steel.push({ p: [cx + bx, bankY - 0.08, cz + backOut - 0.01], s: [2.6, 0.12, 0.07] });
      steel.push({ p: [cx + bx, bankY + 1.52, cz + backOut - 0.01], s: [2.6, 0.12, 0.07] });
    }
    /* Gable coverage: every gable that is visible from the south/west
       campus views gets a louver bank + seam ribs (interpenetrated
       faces are skipped — hall 2 east, hall 3 west main span). */
    const gableDetail = (gx: number, gz: number, withDoor: boolean, withRibs: boolean) => {
      for (let s = 0; s < 3; s += 1) {
        dark.push({ p: [gx, bankY + 0.28 + s * 0.42, gz], s: [0.1, 0.15, 2.3] });
      }
      steel.push({ p: [gx, bankY + 0.72, gz - 1.24], s: [0.07, 1.66, 0.12] });
      steel.push({ p: [gx, bankY + 0.72, gz + 1.24], s: [0.07, 1.66, 0.12] });
      steel.push({ p: [gx, bankY - 0.08, gz], s: [0.07, 0.12, 2.6] });
      steel.push({ p: [gx, bankY + 1.52, gz], s: [0.07, 0.12, 2.6] });
      if (withDoor) {
        dark.push({ p: [gx, 1.46, gz + H.d / 2 - 2.2], s: [0.1, 2.06, 0.96] });
        steel.push({ p: [gx, 1.46, gz + H.d / 2 - 2.76], s: [0.14, 2.2, 0.12] });
        steel.push({ p: [gx, 1.46, gz + H.d / 2 - 1.64], s: [0.14, 2.2, 0.12] });
        steel.push({ p: [gx, 2.56, gz + H.d / 2 - 2.2], s: [0.14, 0.12, 1.24] });
      }
      if (withRibs) {
        steel.push({ p: [gx, 2.78, gz], s: [0.07, 0.08, H.d - 1.2] });
        for (const rz2 of [-1, 1]) {
          steel.push({
            p: [gx, 0.5 + (H.h - 2.75) / 2, gz + rz2 * (H.d / 2 - 0.12)],
            s: [0.07, H.h - 2.75, 0.07],
          });
        }
      }
    };
    gableDetail(endSide * (H.w / 2 + 0.04), cz, true, true);
    if (hi === 0) {
      /* hall 1: the west gable is the largest bare wall in south views */
      gableDetail(-(H.w / 2 + 0.04), cz, true, true);
      steel.push({ p: [-(H.w / 2 + 0.02), 3.2, cz], s: [0.09, 0.09, H.d - 1.5] });
      steel.push({ p: [-(H.w / 2 + 0.02), 3.7, cz], s: [0.09, 0.09, H.d - 1.5] });
      gableDetail(H.w / 2 + 0.04, cz - 3, false, false);
    } else if (hi === 2) {
      /* hall 3: west bank only on the exposed front span (z_rel > +1) */
      gableDetail(-(H.w / 2 + 0.04), cz + 3, false, false);
      gableDetail(H.w / 2 + 0.04, cz - 3, false, false);
    }

    /* Conduit runs + junction boxes on the back wall (above the door
       line, below the louver band). */
    for (const cy of [H.h - 2.85, H.h - 3.35]) {
      steel.push({ p: [cx, cy, cz + backOut], s: [H.w - 1.5, 0.09, 0.09] });
    }
    for (const jx of [-H.w * 0.17, H.w * 0.17]) {
      dark.push({ p: [cx + jx, H.h - 2.45, cz + backOut - 0.03], s: [0.5, 0.7, 0.16] });
    }

    /* Maintenance doors: one on the visible gable, one on the back wall,
       anthracite leaves in galvanized jambs + headers. */
    const endDoorZ = H.d / 2 - 2.2;
    dark.push({ p: [endSide * (H.w / 2 + 0.045), 1.46, endDoorZ], s: [0.1, 2.06, 0.96] });
    steel.push({ p: [endSide * (H.w / 2 + 0.05), 1.46, endDoorZ - 0.56], s: [0.14, 2.2, 0.12] });
    steel.push({ p: [endSide * (H.w / 2 + 0.05), 1.46, endDoorZ + 0.56], s: [0.14, 2.2, 0.12] });
    steel.push({ p: [endSide * (H.w / 2 + 0.05), 2.56, endDoorZ], s: [0.14, 0.12, 1.24] });
    const backDoorX = H.w / 2 - 1.8;
    dark.push({ p: [backDoorX, 1.46, cz + backOut - 0.005], s: [0.96, 2.06, 0.1] });
    steel.push({ p: [backDoorX - 0.56, 1.46, cz + backOut - 0.015], s: [0.12, 2.2, 0.14] });
    steel.push({ p: [backDoorX + 0.56, 1.46, cz + backOut - 0.015], s: [0.12, 2.2, 0.14] });
    steel.push({ p: [backDoorX, 2.56, cz + backOut - 0.015], s: [1.24, 0.12, 0.14] });

    /* South-wall service texture: an exhaust-fan cluster (drum housing +
       spinning cross), one more louver bank (halls 1-2) and seam ribs
       break up the smooth wall plane that dominates rear views. */
    const fanY = 3.55;
    for (const fx of [-H.w * 0.25, H.w * 0.03, H.w * 0.3]) {
      dark.push({ p: [cx + fx, fanY, cz - H.d / 2 - 0.06], s: [1.2, 1.2, 0.08] });
      drumSpecs.push({
        p: [cx + fx, fanY, cz - H.d / 2 - 0.14], rx: Math.PI / 2, s: [0.62, 0.7, 0.62],
      });
      const seed = hi * 211 + Math.round(fx * 7) + 5;
      const wspd = 1.0 + hash01(seed + 41) * 1.2;
      for (let b = 0; b < 2; b += 1) {
        spinBars.push({
          x: cx + fx, y: fanY, z: cz - H.d / 2 - 0.33, axis: "z",
          scale: [0.72, 0.06, 0.06],
          phase: hash01(seed + b * 9) * Math.PI * 2 + b * Math.PI / 2,
          speed: wspd,
        });
      }
    }
    if (hi !== 2) {
      const bankXw = -H.w * 0.44;
      for (let s = 0; s < 3; s += 1) {
        dark.push({ p: [cx + bankXw, bankY + 0.28 + s * 0.42, cz + backOut], s: [2.3, 0.15, 0.1] });
      }
      steel.push({ p: [cx + bankXw - 1.24, bankY + 0.72, cz + backOut - 0.01], s: [0.12, 1.66, 0.07] });
      steel.push({ p: [cx + bankXw + 1.24, bankY + 0.72, cz + backOut - 0.01], s: [0.12, 1.66, 0.07] });
      steel.push({ p: [cx + bankXw, bankY - 0.08, cz + backOut - 0.01], s: [2.6, 0.12, 0.07] });
      steel.push({ p: [cx + bankXw, bankY + 1.52, cz + backOut - 0.01], s: [2.6, 0.12, 0.07] });
    }
    steel.push({ p: [cx, 2.78, cz - H.d / 2 - 0.01], s: [H.w - 1.2, 0.08, 0.06] });
    for (const rx2 of [-1, 1]) {
      steel.push({
        p: [cx + rx2 * (H.w / 2 - 0.12), 0.5 + (H.h - 2.75) / 2, cz - H.d / 2 - 0.01],
        s: [0.09, H.h - 2.75, 0.07],
      });
    }

    /* Corner pilasters enclosing the outermost mullions of the glass
       curtain wall, with small caps. */
    for (const px of [-1, 1]) {
      dark.push({
        p: [px * (H.w / 2 - 0.62), H.h / 2, H.d / 2 - 0.35],
        s: [0.55, H.h, 0.55],
      });
      dark.push({
        p: [px * (H.w / 2 - 0.62), H.h + 0.06, H.d / 2 - 0.35],
        s: [0.7, 0.16, 0.7],
      });
    }

    /* Cold-aisle floor grates between the rack rows. */
    for (let r = 0; r < H.rackRows - 1; r += 1) {
      const gz = -H.d / 2 + 2.6 + (r + 0.5) * rowStep;
      dark.push({ p: [cx, 0.47, cz + gz], s: [H.w - 6, 0.05, 0.95] });
    }

    /* ================= roofscape (top-down readability) =================
       Seamed roof panels with per-instance albedo jitter, AHU skids,
       vent pods, z-running cable trays and a roof hatch turn the bare
       dark roof fields into a readable service landscape. All parts
       ride the existing instanced meshes — zero new draw calls. */
    const plateIdx: number[] = [];
    const plateCols = hi === 2 ? [-1.5, 4.3] : [-H.w / 3, 0, H.w / 3];
    for (const px of plateCols) {
      for (const pz of [-H.d / 5.2, H.d / 5.2]) {
        plateIdx.push(dark.length);
        dark.push({ p: [cx + px, H.h + 0.36, cz + pz], s: [H.w / 3.1, 0.02, H.d / 2.7] });
      }
    }
    /* AHU skids in the middle band (turbines own the front row). */
    for (const ax of (hi === 2 ? [3.6, 7.4] : [-H.w / 5, H.w / 5])) {
      dark.push({ p: [cx + ax, H.h + 0.85, cz], s: [3.0, 1.0, 1.9] });
      steel.push({ p: [cx + ax - 1.2, H.h + 0.42, cz], s: [0.12, 0.14, 2.1] });
      steel.push({ p: [cx + ax + 1.2, H.h + 0.42, cz], s: [0.12, 0.14, 2.1] });
      steel.push({ p: [cx + ax - 0.8, H.h + 1.6, cz - 0.4], s: [0.09, 0.5, 0.09] });
      steel.push({ p: [cx + ax + 0.8, H.h + 1.55, cz + 0.4], s: [0.09, 0.4, 0.09] });
    }
    /* Vent pods scattered over the free roof field. */
    for (const [vx, vz] of [[-0.38, 0.14], [0.14, 0.2], [0.42, -0.12]]) {
      dark.push({ p: [cx + vx * H.w, H.h + 0.53, cz + vz * H.d], s: [0.9, 0.36, 0.9] });
    }
    /* Cable tray runs crossing the roof from the walkway to the front
       edge (hall 3 keeps a single run — its west side meets hall 2). */
    const trayXs = hi === 2 ? [1.2] : [-H.w / 5 - 3, H.w / 5 + 3];
    for (const tx of trayXs) {
      const tLen = H.d - 3.5;
      dark.push({ p: [cx + tx, H.h + 0.46, cz + 0.15], s: [0.55, 0.09, tLen] });
      steel.push({ p: [cx + tx - 0.3, H.h + 0.47, cz + 0.15], s: [0.06, 0.22, tLen] });
      steel.push({ p: [cx + tx + 0.3, H.h + 0.47, cz + 0.15], s: [0.06, 0.22, tLen] });
    }
    /* Roof hatch beside the walkway (hall 3 shifted east: hall 2 sits west). */
    const hatchX = hi === 2 ? -2.2 : -H.w / 2 + 3;
    dark.push({ p: [cx + hatchX, H.h + 0.44, cz - H.d / 2 + 2.5], s: [1.4, 0.18, 1.4] });
    dark.push({ p: [cx + hatchX + 0.16, H.h + 0.58, cz - H.d / 2 + 2.62], s: [1.25, 0.09, 1.25] });

    /* Rooftop service walkway along the back edge with railed sides
       (hall 3 shifts east to stay clear of hall 2's volume). */
    const walkShift = hi === 2 ? 2 : 0;
    const walkLen = hi === 2 ? H.w - 8 : H.w - 6;
    const walkZ = -H.d / 2 + 1.2;
    dark.push({ p: [cx + walkShift, H.h + 0.39, cz + walkZ], s: [walkLen, 0.08, 0.9] });
    const postN = Math.max(2, Math.round(walkLen / 3.2) + 1);
    for (let i = 0; i < postN; i += 1) {
      const wx = -walkLen / 2 + (i * walkLen) / (postN - 1);
      for (const side of [-1, 1]) {
        steel.push({
          p: [cx + walkShift + wx, H.h + 0.83, cz + walkZ + side * 0.42],
          s: [0.06, 0.8, 0.06],
        });
      }
    }
    for (const side of [-1, 1]) {
      steel.push({ p: [cx + walkShift, H.h + 1.13, cz + walkZ + side * 0.42], s: [walkLen, 0.045, 0.045] });
      steel.push({ p: [cx + walkShift, H.h + 0.88, cz + walkZ + side * 0.42], s: [walkLen, 0.04, 0.04] });
    }

    /* Rooftop fan turbines along the front half (clear of the HVAC row):
       anthracite drums with a steel blade cross riding ABOVE the drum
       (inside the solid drum it would be invisible), spinning from t=26. */
    const turbN = Math.max(2, Math.round(H.w / 9));
    for (let i = 0; i < turbN; i += 1) {
      const tx = -H.w / 2 + 3 + i * ((H.w - 6) / Math.max(1, turbN - 1));
      drumSpecs.push({ p: [cx + tx, H.h + 0.56, cz + H.d / 4], s: [1, 1, 1] });
      const seed = hi * 101 + i * 13;
      const tspd = 1.4 + hash01(seed + 31) * 1.8;
      for (let b = 0; b < 2; b += 1) {
        spinBars.push({
          x: cx + tx, y: H.h + 0.82, z: cz + H.d / 4, axis: "y",
          scale: [1.0, 0.05, 0.1],
          phase: hash01(seed + b * 7) * Math.PI * 2 + b * Math.PI / 2,
          speed: tspd,
        });
      }
    }
    const steelMesh = track(new InstancedMesh(unitBox, steelMat, steel.length + spinBars.length));
    steelMesh.instanceMatrix.setUsage(DynamicDrawUsage);
    const darkMesh = track(new InstancedMesh(unitBox, darkMat, dark.length));
    fillParts(steelMesh, steel);
    fillParts(darkMesh, dark);
    /* Roof panel albedo jitter — subtle deterministic variation. */
    plateIdx.forEach((idx, k) => {
      const j = 0.84 + hash01(hi * 37 + k * 11) * 0.28;
      darkMesh.setColorAt(idx, new Color(j * 0.95, j, j * 1.07));
    });
    if (darkMesh.instanceColor) darkMesh.instanceColor.needsUpdate = true;
    /* Blade bars: baked at their phase (matches t <= 26 where spin = 0),
       recomposed per tick as a pure function of t. */
    spinBars.forEach((sb, i) => {
      fanBars.push({ mesh: steelMesh, idx: steel.length + i, ...sb });
      dummy.position.set(sb.x, sb.y, sb.z);
      if (sb.axis === "y") dummy.rotation.set(0, sb.phase, 0);
      else dummy.rotation.set(0, 0, sb.phase);
      dummy.scale.set(...sb.scale);
      dummy.updateMatrix();
      steelMesh.setMatrixAt(steel.length + i, dummy.matrix);
    });
    steelMesh.instanceMatrix.needsUpdate = true;
    steelMesh.computeBoundingSphere();
    /* Cylindrical drums (turbines + wall fan housings) — own instanced
       mesh, same anthracite material. */
    const drums = track(new InstancedMesh(drumGeo, darkMat, drumSpecs.length));
    drumSpecs.forEach((dp, i) => {
      dummy.position.set(...dp.p);
      dummy.rotation.set(dp.rx ?? 0, dp.ry ?? 0, dp.rz ?? 0);
      dummy.scale.set(...dp.s);
      dummy.updateMatrix();
      drums.setMatrixAt(i, dummy.matrix);
    });
    drums.instanceMatrix.needsUpdate = true;
    drums.computeBoundingSphere();
    root.add(steelMesh, darkMesh, drums);

    /* Interior light lines under the trusses — ride the alive window
       (26-34) with the inner glow. */
    const stripMesh = track(new InstancedMesh(stripGeo, stripMat, 2));
    const strips: Part[] = [];
    for (const sz of [-H.d / 5, H.d / 5]) {
      strips.push({ p: [cx, H.h - 1.85, cz + sz], s: [H.w - 4, 1, 1] });
    }
    fillParts(stripMesh, strips);
    stripMeshes.push(stripMesh);
    root.add(stripMesh);

    /* Backlit hall ID hung behind the glass head, lit from alive on. */
    const signTex = track(hallSignTexture(`H-0${hi + 1}`));
    const signMat = track(new MeshBasicMaterial({
      map: signTex, transparent: true, opacity: 0, depthWrite: false,
    }));
    signMats.push(signMat);
    const sign = new Mesh(signGeo, signMat);
    sign.position.set(0, H.h - 0.95, H.d / 2 - 0.55);
    signMeshes.push(sign);
    root.add(sign);

    group.add(root);
    hallRoots.push(root);
  }

  const apply = (t: number, sun: SunState) => {
    /* Halls rise (P3), staggered. */
    HALLS.forEach((H, i) => {
      const p = popEase(ramp(t, H.appear[0], H.appear[1]));
      const root = hallRoots[i];
      root.visible = p > 0.001;
      root.scale.set(1, Math.max(0.001, p), 1);
    });
    /* Hall interiors + roof edges: alive from hardware activation on,
       brighter at night. */
    const alive = ramp(t, 26, 34);
    const inner = alive * (0.2 + 0.38 * sun.night);
    innerGlows.forEach((m) => { m.opacity = inner; });
    /* Light lines + signage share the alive window; glow, never neon. */
    const soft = alive * (0.26 + 0.42 * sun.night);
    stripMat.opacity = soft;
    stripMeshes.forEach((m) => { m.visible = soft > 0.01; });
    const signOpacity = alive * (0.3 + 0.5 * sun.night);
    signMats.forEach((m) => { m.opacity = signOpacity; });
    signMeshes.forEach((m) => { m.visible = signOpacity > 0.01; });
    const glow = ramp(t, 32, 40) * (0.35 + 0.65 * sun.night);
    roofEdgeMats.forEach((m) => {
      m.visible = glow > 0.01;
      m.color.setRGB(0.13 + 0.5 * glow, 0.83 * glow + 0.1, 0.93 * glow + 0.12);
    });
  };

  const tick = (_dt: number, t: number) => {
    /* Blade bars (roof turbines + south wall fans): angle is a pure
       function of t (scrub-safe), spinning up with the hardware phase
       like the cooling fans. Axis picks the spin plane. */
    const spin = ramp(t, 26, 32);
    const touched = new Set<InstancedMesh>();
    for (const f of fanBars) {
      dummy.position.set(f.x, f.y, f.z);
      const angle = f.phase + t * f.speed * spin;
      if (f.axis === "y") dummy.rotation.set(0, angle, 0);
      else dummy.rotation.set(0, 0, angle);
      dummy.scale.set(...f.scale);
      dummy.updateMatrix();
      f.mesh.setMatrixAt(f.idx, dummy.matrix);
      touched.add(f.mesh);
    }
    touched.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
  };

  return { apply, tick, pickables: hallRoots };
}
