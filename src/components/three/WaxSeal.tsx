"use client";

/* WaxSeal — a real pressed wax seal for the intro sheet.
   Not a decal: a closed solid of revolution whose radius, dome and thickness
   are modulated around the circumference (a hand-pressed blob is never round),
   with a stamped design (raised border ring, raised Ø, depressed field) baked
   into the vertices. Normals are computed from the displaced mesh, so the
   emboss catches the key light. */

import * as THREE from "three";

export interface WaxSealHandle {
  group: THREE.Group;
  dispose(): void;
}

/* deterministic pseudo-noise in [-1,1] over an angle, seeded per octave */
function ringNoise(theta: number, seed: number, freq: number) {
  let v = 0, amp = 1, norm = 0;
  for (let o = 0; o < 3; o++) {
    const f = freq * (1 << o);
    v += amp * Math.sin(theta * f + seed * 12.9898 + o * 4.1414);
    norm += amp;
    amp *= 0.55;
  }
  return v / norm;
}

/* The stamped design, in 0..1 (0.5 = neutral field). Rendered once into a
   canvas so the geometry can sample it, and reused as the wax roughness map. */
function stampCanvas(S = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d")!;
  const R = S / 2;
  x.fillStyle = "#808080";
  x.fillRect(0, 0, S, S);
  x.translate(R, R);

  // depressed outer field → the pressed rim stays highest
  x.beginPath();
  x.arc(0, 0, R * 0.995, 0, Math.PI * 2);
  x.fillStyle = "#6a6a6a";
  x.fill();

  // raised beaded border ring
  x.beginPath();
  x.arc(0, 0, R * 0.86, 0, Math.PI * 2);
  x.lineWidth = R * 0.10;
  x.strokeStyle = "#c8c8c8";
  x.stroke();

  // fine inner rule
  x.beginPath();
  x.arc(0, 0, R * 0.70, 0, Math.PI * 2);
  x.lineWidth = R * 0.028;
  x.strokeStyle = "#a8a8a8";
  x.stroke();

  // the letter Ø: raised stem + raised ring, hairline crossbar
  x.fillStyle = "#d2d2d2";
  x.strokeStyle = "#d2d2d2";
  x.font = `600 ${Math.round(R * 0.92)}px "Iowan Old Style", "Palatino Linotype", Georgia, serif`;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText("Ø", 0, R * 0.03);

  x.setTransform(1, 0, 0, 1, 0, 0);
  return c;
}

export function createWaxSeal(opts: { radius?: number; coarse?: boolean; lowPower?: boolean } = {}): WaxSealHandle {
  const R = opts.radius ?? 0.62;
  const SEG = opts.coarse || opts.lowPower ? 56 : 108;
  const RINGS = opts.coarse || opts.lowPower ? 10 : 18;

  const stamp = stampCanvas();
  const sctx = stamp.getContext("2d")!;
  const SIM = 256;
  const sdata = sctx.getImageData(0, 0, SIM, SIM).data;
  const sampleStamp = (u: number, v: number) => {
    const px = Math.min(SIM - 1, Math.max(0, Math.round(u * (SIM - 1))));
    const py = Math.min(SIM - 1, Math.max(0, Math.round(v * (SIM - 1))));
    return sdata[(py * SIM + px) * 4] / 255;
  };

  const SEAM = 6; // duplicated column so the seam has its own normals
  const cols = SEG + SEAM;
  const rows = RINGS + 1;
  const nVerts = cols * rows;
  const pos = new Float32Array(nVerts * 3);

  const base = 0.012; // wax film thickness where it has flowed out thin
  const dome = 0.052; // pressed centre is thicker
  const rimLift = 0.03; // the bead of wax pushed up around the edge

  const radii = new Float32Array(SEG);
  for (let s = 0; s < SEG; s++) {
    const th = (s / SEG) * Math.PI * 2;
    radii[s] =
      R *
      (1 +
        0.075 * ringNoise(th, 1.7, 3) +
        0.045 * ringNoise(th, 5.1, 7) +
        0.022 * ringNoise(th, 9.3, 13));
  }
  const radAt = (s: number) => radii[s % SEG];

  for (let j = 0; j < rows; j++) {
    const rr = j / (RINGS); // 0 .. 1 across the radius
    for (let i = 0; i < cols; i++) {
      const s = i % SEG;
      const th = (s / SEG) * Math.PI * 2;
      const r = radii[s] * rr;
      /* dome: thickest at the press centre, thinning out, with a lip at the rim */
      const edge = Math.min(1, Math.max(0, (rr - 0.78) / 0.22));
      const h =
        base +
        dome * (1 - rr * rr * 0.92) +
        rimLift * Math.sin(Math.min(1, edge) * Math.PI) * (0.6 + 0.4 * ringNoise(th, 2.3, 5)) +
        0.006 * ringNoise(th, 7.7, 9) * rr;

      /* stamped design: only inside the wax footprint, scaled to the local radius */
      const u = 0.5 + (r * Math.cos(th)) / (2 * R);
      const v = 0.5 - (r * Math.sin(th)) / (2 * R);
      const emb = sampleStamp(u, v) - 0.5;
      const inside = rr < 0.985 ? 1 : 0;
      const y = h + inside * emb * 0.055;

      const k = (j * cols + i) * 3;
      pos[k] = r * Math.cos(th);
      pos[k + 1] = y;
      pos[k + 2] = r * Math.sin(th);
    }
  }

  /* skirt: the side wall down to the paper, bulged where wax flowed out */
  const skirtRows = 3;
  const skirtVerts = cols * skirtRows;
  const skirt = new Float32Array(skirtVerts * 3);
  for (let j = 0; j < skirtRows; j++) {
    const t = (j + 1) / skirtRows; // 1 = at the top rim, → 0 at the paper
    for (let i = 0; i < cols; i++) {
      const s = i % SEG;
      const th = (s / SEG) * Math.PI * 2;
      const r = radii[s] * (0.985 + 0.035 * t * t);
      const k = (j * cols + i) * 3;
      skirt[k] = r * Math.cos(th);
      skirt[k + 1] = -0.001 - (base + dome * 0.08) * (1 - t) * 0.4;
      skirt[k + 2] = r * Math.sin(th);
    }
  }

  const mkGeo = (
    arr: Float32Array,
    nRows: number,
    startIndex: number,
  ) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    const idx: number[] = [];
    for (let j = 0; j < nRows - 1; j++) {
      for (let i = 0; i < cols; i++) {
        const i2 = (i + 1) % cols;
        const a = startIndex + j * cols + i;
        const b = startIndex + j * cols + i2;
        const c = startIndex + (j + 1) * cols + i2;
        const d = startIndex + (j + 1) * cols + i;
        idx.push(a, c, b, a, d, c);
      }
    }
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1));
    g.computeVertexNormals();
    return g;
  };

  const topGeo = mkGeo(pos, rows, 0);
  const skirtGeo = mkGeo(skirt, skirtRows, 0);

  const stampTex = new THREE.CanvasTexture(stamp);
  stampTex.wrapS = stampTex.wrapT = THREE.ClampToEdgeWrapping;

  const waxMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#8d241a"),        /* deep sealing-wax red, not signal red */
    roughness: 0.42,
    roughnessMap: stampTex,
    metalness: 0,
    clearcoat: 0.32,                          /* the waxy bloom, never plastic */
    clearcoatRoughness: 0.55,
    sheen: 0.25,
    sheenColor: new THREE.Color("#c9705c"),
    envMapIntensity: 0.35,
    side: THREE.DoubleSide,
  });

  const top = new THREE.Mesh(topGeo, waxMat);
  const skirtMesh = new THREE.Mesh(skirtGeo, waxMat);
  top.castShadow = skirtMesh.castShadow = true;
  top.receiveShadow = skirtMesh.receiveShadow = true;

  const group = new THREE.Group();
  group.add(top, skirtMesh);
  group.visible = false; // IntroPaper reveals it once the face is up

  return {
    group,
    dispose() {
      topGeo.dispose();
      skirtGeo.dispose();
      waxMat.dispose();
      stampTex.dispose();
    },
  };
}
