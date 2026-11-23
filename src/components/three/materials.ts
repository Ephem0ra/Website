import * as THREE from "three";

/* EPHEMØRA paper materials — the shared contract for the 3D world.
   Matte, fibrous, handcrafted. One grain texture + one roughness texture
   reused everywhere; darker cut-cardstock edges; no specular plastic sheen.
   Cool-premium palette: bone paper artefacts against graphite, one functional
   signal red. Warm accents (amber/clay/ember) exist only as rare signals. */

export const PALETTE = {
  paper: "#E9E7E2",        /* cool bone — the ephemeral artefacts stay bright */
  paperWarm: "#D9D8D3",
  paperShade: "#AEB4BB",   /* cool slate shade */
  paperDeep: "#7E858D",
  carbon: "#0A0C0F",       /* cool near-black */
  carbonRaised: "#1A1E24",
  inkSoft: "#2A2E33",
  ash: "#9AA0A6",
  rule: "#5A6068",
  redInk: "#B32F22",       /* functional signal — the one saturated hue (AA-verified, = CSS --c-red-ink) */
  ember: "#e8543f",        /* burn moment only */
  amber: "#C9A96A",        /* muted, sparing accent */
  sage: "#5c7a52",
  slate: "#4a6d8c",
  clay: "#8f6234",         /* muted, sparing accent */
} as const;

let _grain: THREE.CanvasTexture | null = null;
let _rough: THREE.CanvasTexture | null = null;
let _crease: THREE.CanvasTexture | null = null;

/* Bilinear sample of a wrapping value-noise grid. */
function sampleGrid(g: Float32Array, n: number, x: number, y: number) {
  const fx = x * n, fy = y * n;
  const x0 = Math.floor(fx) % n, y0 = Math.floor(fy) % n;
  const x1 = (x0 + 1) % n, y1 = (y0 + 1) % n;
  const tx = fx - Math.floor(fx), ty = fy - Math.floor(fy);
  const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
  const a = g[y0 * n + x0], b = g[y0 * n + x1];
  const c = g[y1 * n + x0], d = g[y1 * n + x1];
  return a + (b - a) * sx + (c - a + (d - c - b + a) * sx) * sy;
}

/* Procedural paper: fractal grain (4 octaves of value noise) + directional
   fibers + faint mottling. Generates the bump canvas and a matching roughness
   canvas (tooth = rougher, pressed fiber = smoother) in one pass. Lazy so it
   never touches `document` during SSR. Visual noise — determinism not required. */
function buildTextures() {
  const S = 512;
  const grids = [8, 16, 32, 96].map((n) => {
    const g = new Float32Array(n * n);
    for (let i = 0; i < g.length; i++) g[i] = Math.random();
    return { g, n };
  });
  const weights = [0.42, 0.27, 0.19, 0.12];
  /* Directional fibre layer (art-dir §6.1): one extra noise grid sampled with
     a stretched coordinate — noise(x·S, y·S·8) — so its blobs elongate into
     horizontal fibres. Blended at weight 0.18, which lands at ±8 % of the
     bump value, exactly as the spec reads. */
  const fibN = 48;
  const fibG = new Float32Array(fibN * fibN);
  for (let i = 0; i < fibG.length; i++) fibG[i] = Math.random();

  const bc = document.createElement("canvas");
  bc.width = bc.height = S;
  const bctx = bc.getContext("2d")!;
  const bimg = bctx.createImageData(S, S);
  const rc = document.createElement("canvas");
  rc.width = rc.height = S;
  const rctx = rc.getContext("2d")!;
  const rimg = rctx.createImageData(S, S);

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let v = 0;
      for (let o = 0; o < grids.length; o++)
        v += weights[o] * sampleGrid(grids[o].g, grids[o].n, x / S, y / S);
      v += 0.18 * (sampleGrid(fibG, fibN, x / S, (y / S) * 8) - 0.5);
      const i = (y * S + x) * 4;
      /* Wider bump excursion (art-dir §6.1 "Körnung lesen"): tooth now spans
         most of the gray ramp so the bumpMap actually displaces normals. */
      const g = Math.max(0, Math.min(255, 72 + v * 152)); // bump: tooth, deep range
      bimg.data[i] = bimg.data[i + 1] = bimg.data[i + 2] = g;
      bimg.data[i + 3] = 255;
      /* Roughness inversely coupled to tooth, wider spread (0.65 pressed ..
         0.97 unpressed) — the gloss differential that sells real paper. */
      const r = 255 * (0.97 - 0.32 * v); // roughness 0.65 .. 0.97
      rimg.data[i] = rimg.data[i + 1] = rimg.data[i + 2] = r;
      rimg.data[i + 3] = 255;
    }
  }
  bctx.putImageData(bimg, 0, 0);
  rctx.putImageData(rimg, 0, 0);

  /* Faint mottling — broad soft blotches like uneven pulp density. */
  for (let i = 0; i < 46; i++) {
    const x = Math.random() * S, y = Math.random() * S, rad = 24 + Math.random() * 70;
    const up = Math.random() > 0.5;
    const grad = bctx.createRadialGradient(x, y, 0, x, y, rad);
    grad.addColorStop(0, up ? "rgba(190,190,190,0.05)" : "rgba(70,70,70,0.05)");
    grad.addColorStop(1, "rgba(128,128,128,0)");
    bctx.fillStyle = grad;
    bctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  /* Directional fibers — mostly horizontal, a few cross-grain. */
  for (let i = 0; i < 950; i++) {
    const x = Math.random() * S, y = Math.random() * S;
    const horizontal = Math.random() < 0.78;
    const a = horizontal ? (Math.random() - 0.5) * 0.5 : Math.PI / 2 + (Math.random() - 0.5) * 0.5;
    const len = 5 + Math.random() * 16, g = 88 + Math.random() * 92;
    bctx.strokeStyle = `rgba(${g},${g},${g},0.20)`;
    bctx.lineWidth = 0.6;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    bctx.stroke();
  }
  /* Fine surface speckle on top of the fractal base. */
  for (let i = 0; i < 7000; i++) {
    const x = Math.random() * S, y = Math.random() * S;
    const g = 110 + Math.random() * 60;
    bctx.fillStyle = `rgba(${g},${g},${g},0.35)`;
    bctx.fillRect(x, y, 1, 1);
  }

  _grain = new THREE.CanvasTexture(bc);
  _rough = new THREE.CanvasTexture(rc);
  for (const t of [_grain, _rough]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    /* §6.1: grain ≈2–3 tiles per world unit + anisotropy at the renderer max
       so fibres stay readable on the parked focus camera. three.js clamps the
       value to the actual GPU cap internally, so 16 is the safe request. */
    t.repeat.set(2.4, 2.4);
    t.anisotropy = 16;
  }
}

export function paperTexture(): THREE.CanvasTexture {
  if (!_grain) buildTextures();
  return _grain!;
}

export function paperRoughnessTexture(): THREE.CanvasTexture {
  if (!_rough) buildTextures();
  return _rough!;
}

/* Pressed-fold crease strip: dark groove core + faint highlight shoulders,
   alpha fading out. Mapped on a thin plane lying along a fold line — reads
   as a real scored crease instead of a drawn ink line. Gradient runs along V. */
function creaseTexture(): THREE.CanvasTexture {
  if (_crease) return _crease;
  const c = document.createElement("canvas");
  c.width = 8; c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createLinearGradient(0, 0, 0, 64);
  /* §6.1 Falzbruch: groove core reads as the rule-gray fold-break #5A6068,
     pressed deeper than before; shoulders stay the bright crush-highlight. */
  g.addColorStop(0.0, "rgba(20,26,32,0)");
  g.addColorStop(0.3, "rgba(240,244,248,0.16)");
  g.addColorStop(0.47, "rgba(90,96,104,0.46)");
  g.addColorStop(0.53, "rgba(90,96,104,0.46)");
  g.addColorStop(0.7, "rgba(240,244,248,0.16)");
  g.addColorStop(1.0, "rgba(20,26,32,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 8, 64);
  _crease = new THREE.CanvasTexture(c);
  _crease.anisotropy = 4;
  return _crease;
}

/* Unlit crease overlay — the groove shading is baked into the gradient, so it
   stays consistent under any light. One shared texture; caller owns the mat. */
export function makeCreaseMaterial(): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    map: creaseTexture(),
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

/* ---------------------------------------------------------------------------
   WARM IVORY preset — additive upgrade for the intro sheet (intro contract
   "Papier-Look"). The journey's cool bone paper above stays untouched: these
   textures and makeWarmPaperMaterial() are a second, independent set, so no
   existing caller (Sheet / PaperScenery / ProductForms) changes behaviour.

   Why a separate set: the cover sheet is the single largest surface on the
   page, so its grain is judged up close. The journey grain is a mid-gray
   fractal tooth whose speckle reads gray over a big warm field; here the grain
   is baked as *tone* variation inside the ivory itself (never a gray multiply)
   plus a much finer, lower-amplitude bump, so the fibre reads as paper, not
   as digital noise. */

export const WARM_IVORY = "#f2e9d8";        /* warm cream — the intro sheet face */
export const WARM_IVORY_BACK = "#e8dcc6";   /* the reverse side: a touch deeper */
export const WARM_CUT_EDGE = "#d9c9ae";     /* cardstock core, seen on the rim */

let _warmMap: THREE.CanvasTexture | null = null;
let _warmBump: THREE.CanvasTexture | null = null;
let _warmRough: THREE.CanvasTexture | null = null;

/* Same bilinear value-noise sampler as the journey grain; kept local so the
   two texture sets stay independent. */
function warmNoise(S: number, octaves: { n: number; w: number }[]) {
  const grids = octaves.map(({ n }) => {
    const g = new Float32Array(n * n);
    for (let i = 0; i < g.length; i++) g[i] = Math.random();
    return { g, n };
  });
  return (x: number, y: number) => {
    let v = 0, wsum = 0;
    for (let o = 0; o < grids.length; o++) {
      wsum += octaves[o].w;
      v += octaves[o].w * sampleGrid(grids[o].g, grids[o].n, x, y);
    }
    return v / wsum;
  };
}

function buildWarmTextures() {
  const S = 512;
  /* Tone: broad pulp mottling + a fine high-frequency tooth. The highest
     octave is deliberately weak (0.10) — that is the "grain must never
     dominate" constraint from the contract. */
  const tone = warmNoise(S, [
    { n: 5, w: 0.46 }, { n: 13, w: 0.28 }, { n: 41, w: 0.16 }, { n: 128, w: 0.10 },
  ]);
  /* Fibre: one stretched noise field → long, very fine horizontal strand
     direction, with a cross-grain field mixed in at a third of the strength. */
  const fibA = warmNoise(S, [{ n: 32, w: 1 }]);
  const fibB = warmNoise(S, [{ n: 32, w: 1 }]);

  const mc = document.createElement("canvas");
  mc.width = mc.height = S;
  const mctx = mc.getContext("2d")!;
  const mimg = mctx.createImageData(S, S);

  const bc = document.createElement("canvas");
  bc.width = bc.height = S;
  const bctx = bc.getContext("2d")!;
  const bimg = bctx.createImageData(S, S);

  const rc = document.createElement("canvas");
  rc.width = rc.height = S;
  const rctx = rc.getContext("2d")!;
  const rimg = rctx.createImageData(S, S);

  const base = new THREE.Color(WARM_IVORY);
  for (let y = 0; y < S; y++) {
    const fy = y / S;
    for (let x = 0; x < S; x++) {
      const fx = x / S;
      const t = tone(fx, fy) - 0.5;                       // -0.5 .. 0.5
      /* fibres: sampled with a stretched u so the blobs become fine strands */
      const f = (fibA(fx * 1.0, fy * 9.0) - 0.5) + 0.34 * (fibB(fx * 9.0, fy * 1.0) - 0.5);
      /* tone stays inside a warm band: lightest ~ +4 %, darkest ~ -5 % — and
         the drift is warm (more yellow when darker), never toward gray */
      const k = 1 + t * 0.085 + f * 0.045;
      const i = (y * S + x) * 4;
      mimg.data[i] = Math.min(255, 255 * Math.min(1.05, base.r ** (1 / 2.2) * k * 1.055));
      mimg.data[i + 1] = Math.min(255, 255 * Math.min(1.05, base.g ** (1 / 2.2) * k * 1.02));
      mimg.data[i + 2] = Math.min(255, 255 * Math.max(0.0, base.b ** (1 / 2.2) * k * 0.95));
      mimg.data[i + 3] = 255;

      /* bump: fine tooth only, centred mid-gray with a narrow excursion so the
         normals tilt by a few degrees at most */
      const bv = 128 + t * 34 + f * 26;
      bimg.data[i] = bimg.data[i + 1] = bimg.data[i + 2] = bv;
      bimg.data[i + 3] = 255;

      /* roughness: matte everywhere, pressed fibre slightly smoother */
      const rv = 255 * (0.93 - 0.07 * (t + 0.5) - 0.04 * (f + 0.5));
      rimg.data[i] = rimg.data[i + 1] = rimg.data[i + 2] = rv;
      rimg.data[i + 3] = 255;
    }
  }
  mctx.putImageData(mimg, 0, 0);
  bctx.putImageData(bimg, 0, 0);
  rctx.putImageData(rimg, 0, 0);

  /* A handful of laid-sheet wisps — long, faint, near-horizontal strands that
     break up the noise's statistical uniformity. Real machine-made sheet look. */
  for (let i = 0; i < 260; i++) {
    const x = Math.random() * S, y = Math.random() * S;
    const len = 26 + Math.random() * 90;
    const tilt = (Math.random() - 0.5) * 0.10;
    const light = Math.random() > 0.5;
    mctx.strokeStyle = light ? "rgba(255,248,232,0.055)" : "rgba(168,146,110,0.045)";
    mctx.lineWidth = 0.7;
    mctx.beginPath();
    mctx.moveTo(x, y);
    mctx.bezierCurveTo(x + len * 0.33, y + tilt * len, x + len * 0.66, y - tilt * len, x + len, y);
    mctx.stroke();
  }
  /* Three or four almost invisible press marks (calendering) for scale. */
  for (let i = 0; i < 5; i++) {
    const x = Math.random() * S, y = Math.random() * S, rad = 60 + Math.random() * 90;
    const g = mctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, "rgba(255,250,238,0.035)");
    g.addColorStop(1, "rgba(255,250,238,0)");
    mctx.fillStyle = g;
    mctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }

  _warmMap = new THREE.CanvasTexture(mc);
  _warmMap.colorSpace = THREE.SRGBColorSpace;
  _warmBump = new THREE.CanvasTexture(bc);
  _warmRough = new THREE.CanvasTexture(rc);
  for (const t of [_warmMap, _warmBump, _warmRough]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2.5, 2.5);
    t.anisotropy = 16;
  }
}

function warmTextures() {
  if (!_warmMap) buildWarmTextures();
  return { map: _warmMap!, bump: _warmBump!, rough: _warmRough! };
}

/* Per-sheet tiling: the cover sheet and a small tag must not share one repeat,
   so clones are cached by their repeat — one GPU upload per distinct tiling. */
const _warmClones = new Map<string, { map: THREE.Texture; bump: THREE.Texture; rough: THREE.Texture }>();
function warmTiled(rx: number, ry: number) {
  const key = `${rx}x${ry}`;
  const hit = _warmClones.get(key);
  if (hit) return hit;
  const src = warmTextures();
  const made = {
    map: src.map.clone(), bump: src.bump.clone(), rough: src.rough.clone(),
  };
  for (const t of [made.map, made.bump, made.rough]) {
    t.repeat.set(rx, ry);
    t.needsUpdate = true;
  }
  _warmClones.set(key, made);
  return made;
}

export interface WarmPaperOpts {
  side?: THREE.Side;
  /** bump amplitude; default 0.012 — deliberately small, the tone map carries the fibre */
  bump?: number;
  roughness?: number;
  /** 0..1 backlight bleed through the sheet; default 0.35 */
  translucency?: number;
  /** texture tiling in sheet repeats; default 2.5 × 2.5 */
  grainRepeat?: [number, number];
  /** grazing fibre sheen strength; default 0.30 */
  sheen?: number;
}

/* Warm ivory cardstock — same physical model as makePaperMaterial (dielectric,
   matte, fuzzy fibre sheen, thin-sheet translucency) but tuned per the intro
   contract: warmer base, finer/quieter grain, no plastic specular. */
export function makeWarmPaperMaterial(color: string = WARM_IVORY, opts: WarmPaperOpts = {}): THREE.MeshPhysicalMaterial {
  const [rx, ry] = opts.grainRepeat ?? [2.5, 2.5];
  const tex = warmTiled(rx, ry);
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    map: tex.map,
    roughness: opts.roughness ?? 0.93,
    roughnessMap: tex.rough,
    metalness: 0,
    envMapIntensity: 0.12,
    specularIntensity: 0.22,   /* dielectric paper, never plastic */
    clearcoat: 0,
    side: opts.side ?? THREE.DoubleSide,
    bumpMap: tex.bump,
    bumpScale: opts.bump ?? 0.012,
    sheen: opts.sheen ?? 0.3,
    sheenRoughness: 0.9,
    sheenColor: new THREE.Color(color).lerp(new THREE.Color("#fff7e6"), 0.55),
  });
  const strength = opts.translucency ?? 0.35;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uPaperTrans = { value: strength };
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "uniform float uPaperTrans;\nvoid main() {")
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + PAPER_TRANSLUCENCY_CHUNK);
  };
  return mat;
}

/* The cut rim of the warm cardstock: denser fibre core, so it reads a shade
   deeper than the faces and never lets light through. */
export function makeWarmCutEdgeMaterial(color: string = WARM_CUT_EDGE): THREE.MeshPhysicalMaterial {
  return makeWarmPaperMaterial(color, { roughness: 1, bump: 0.02, translucency: 0.1, sheen: 0.08 });
}

/* Release the shared canvases' GPU memory (call when the whole world unmounts;
   they regenerate lazily on next use). */
export function disposePaperTextures() {
  _grain?.dispose();
  _rough?.dispose();
  _crease?.dispose();
  _grain = _rough = _crease = null;
}

/* Same for the warm set (the intro unmounts while the journey world may still
   be alive, so the two sets are released independently). */
export function disposeWarmPaperTextures() {
  for (const c of _warmClones.values()) {
    c.map.dispose(); c.bump.dispose(); c.rough.dispose();
  }
  _warmClones.clear();
  _warmMap?.dispose();
  _warmBump?.dispose();
  _warmRough?.dispose();
  _warmMap = _warmBump = _warmRough = null;
}

export interface PaperOpts { roughness?: number; side?: THREE.Side; bump?: number; flat?: boolean; translucency?: number }

/* Thin-sheet backlight: the amber rim bleeding through the sheet when a light
   sits behind it (fast Frostbite-style translucency — no transmission pass).
   Injected once per program; strength is a per-material uniform. */
const PAPER_TRANSLUCENCY_CHUNK = /* glsl */ `
#if NUM_DIR_LIGHTS > 0
  vec3 paperV = normalize( vViewPosition );
  for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
    vec3 paperL = directionalLights[ i ].direction;
    float behind = saturate( -dot( normal, paperL ) * 1.5 );
    vec3 paperH = normalize( -paperL + normal * 0.55 );
    float trans = pow( saturate( dot( paperV, paperH ) ), 3.0 ) * behind * uPaperTrans;
    /* bleed uses the PRINTED colour (post-map_fragment diffuseColor), never
       the bare material colour — mapped sheets would print black otherwise.
       §6.1 warm-wrap: thin paper glows amber against the rim light, so the
       bleed is tinted toward warm fibre, not kept a cold gray copy. */
    vec3 paperBleed = diffuseColor.rgb * mix( vec3( 1.0 ), vec3( 0.98, 0.76, 0.46 ), 0.5 );
    reflectedLight.directDiffuse += directionalLights[ i ].color * trans * paperBleed;
  }
#endif
`;

export function makePaperMaterial(color: string, opts: PaperOpts = {}): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: opts.roughness ?? 0.95,
    roughnessMap: paperRoughnessTexture(),
    metalness: 0,
    envMapIntensity: 0.35,
    specularIntensity: 0.6, // dielectric paper, not plastic
    side: opts.side ?? THREE.DoubleSide,
    bumpMap: paperTexture(),
    /* Headline realism fix: 0.025 was sub-pixel relief — the paper read as
       matte clay. Per-Sorte values ride on this default (§6.1 Sorten-
       tabelle 0.25–0.60); callers pass `bump` explicitly per world. */
    bumpScale: opts.bump ?? 0.45,
    flatShading: opts.flat ?? false,
    /* Fuzzy fibre sheen at grazing angles — the velvet edge real paper has. */
    sheen: 0.4,
    sheenRoughness: 0.85,
    sheenColor: new THREE.Color(color).lerp(new THREE.Color("#f2f4f8"), 0.5),
  });
  const strength = opts.translucency ?? 0.4;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uPaperTrans = { value: strength };
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "uniform float uPaperTrans;\nvoid main() {")
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n" + PAPER_TRANSLUCENCY_CHUNK);
  };
  return mat;
}

/* The darker cut edge of a sheet of cardstock (extrusion side faces) —
   denser fiber tooth than the pressed face, so less light bleeds through. */
export function makeCutEdgeMaterial(color: string): THREE.MeshPhysicalMaterial {
  const c = new THREE.Color(color).multiplyScalar(0.7);
  /* Edge keeps the shared grain's 2–3 % light speckle as its fibre fuzz
     (§6.1) — with a real bump amplitude those bright flecks now catch the
     key light instead of being invisible. */
  return makePaperMaterial("#" + c.getHexString(), { roughness: 1, bump: 0.3, translucency: 0.12 });
}