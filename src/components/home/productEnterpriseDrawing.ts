import {
  arc,
  buildStrokes,
  handwriting,
  resetDrawingSeed,
  seg,
  steady,
  type BuiltStroke,
  type StrokeSpec,
} from "./cryostatDrawing";

/**
 * Enterprise is still a conversation to scope, not a pictured deployment.
 * The scene follows one loose workload sheet across today's desk and into an
 * open evaluation boundary. All marks use the homepage's graphite stroke pass.
 */
export function buildEnterpriseDrawing(): BuiltStroke[] {
  resetDrawingSeed(31);

  const specs: StrokeSpec[] = [];
  const add = (
    pts: number[][],
    w: number,
    phase: number,
    kind: StrokeSpec["kind"] = "main",
    o = 0.82,
  ) => {
    const len = pts.reduce(
      (sum, point, index) => index
        ? sum + Math.hypot(point[0] - pts[index - 1][0], point[1] - pts[index - 1][1])
        : sum,
      0,
    );
    const wave = kind === "construction" ? 0.42 : Math.min(1.15, Math.max(0.28, len * 0.006));
    const jitter = kind === "construction" ? 0.18 : Math.min(0.34, Math.max(0.1, len * 0.0016));
    specs.push({ pts: steady(pts, wave, jitter), w, phase, kind, o });
  };

  /* Phase 0 · light construction axes, no panel frame or grid. */
  add(seg([64, 493], [834, 493], 24), 0.42, 0, "construction", 0.3);
  add(seg([82, 154], [817, 154], 22), 0.36, 0, "construction", 0.24);
  add(seg([442, 76], [442, 551], 20), 0.34, 0, "construction", 0.22);
  add(seg([80, 455], [803, 202], 24), 0.34, 0, "construction", 0.24);
  add(arc(696, 302, 162, 137, -18, 336, 46), 0.38, 0, "construction", 0.23);
  for (const [x, y] of [[104, 493], [442, 493], [782, 493]]) {
    add(seg([x - 5, y], [x + 5, y], 2), 0.36, 0, "construction", 0.3);
  }

  /* Phase 1 · loose pages: a workload on paper, not a software tile. */
  add([[78, 223], [183, 184], [286, 220], [276, 318], [181, 347], [91, 309], [78, 223]], 0.82, 1, "main", 0.76);
  add([[92, 207], [197, 171], [306, 211], [296, 310]], 0.55, 1, "main", 0.48);
  add([[183, 184], [177, 219], [207, 211], [286, 220]], 0.72, 1, "main", 0.64);
  add(seg([177, 219], [177, 239], 3), 0.5, 1, "main", 0.5);
  add(seg([177, 239], [207, 230], 3), 0.5, 1, "main", 0.5);
  add([[115, 270], [139, 263], [159, 271], [183, 262]], 0.48, 1, "main", 0.45);
  add([[118, 286], [145, 280], [162, 287]], 0.42, 1, "main", 0.4);
  add(arc(270, 324, 27, 8, 8, 168, 12), 0.44, 1, "main", 0.4);
  specs.push(...handwriting("one workload", 103, 226, 1.95, 0.82, 1));

  /* A soft route leads from the sheet toward the visitor's present setup. */
  add([[270, 302], [300, 286], [326, 296], [338, 320], [363, 328], [386, 314], [413, 319], [433, 341]], 1.05, 1, "main", 0.64);
  add(seg([421, 333], [434, 341], 3), 0.72, 1, "main", 0.62);
  add(seg([426, 350], [434, 341], 3), 0.72, 1, "main", 0.62);

  /* Phase 2 · today's environment as a desk contour and open working lines. */
  add([[315, 364], [396, 329], [524, 351], [603, 386]], 1.08, 2, "main", 0.72);
  add([[315, 364], [319, 389], [427, 426], [557, 445], [603, 409], [603, 386]], 1.0, 2, "main", 0.7);
  add([[319, 389], [319, 518]], 0.9, 2, "main", 0.64);
  add([[428, 426], [429, 530]], 0.82, 2, "main", 0.58);
  add([[557, 445], [560, 513]], 0.76, 2, "main", 0.54);
  add([[318, 515], [382, 527], [429, 530]], 0.65, 2, "main", 0.5);
  add([[429, 530], [500, 521], [560, 513]], 0.6, 2, "main", 0.46);
  add([[357, 387], [385, 378], [407, 385]], 0.52, 2, "main", 0.46);
  add([[461, 405], [490, 399], [512, 407]], 0.48, 2, "main", 0.4);
  add(arc(385, 373, 20, 7, 195, 510, 18), 0.62, 2, "main", 0.48);
  add(arc(498, 401, 27, 9, 198, 515, 20), 0.56, 2, "main", 0.44);

  /* A few open curves suggest the work already in motion, not a product stack. */
  add([[350, 343], [366, 350], [376, 365], [392, 371], [408, 363]], 0.62, 2, "main", 0.48);
  add([[471, 359], [485, 352], [496, 358], [501, 374], [514, 380], [526, 373]], 0.58, 2, "main", 0.45);
  add(seg([384, 361], [391, 354], 2), 0.4, 2, "correction", 0.5);
  specs.push(...handwriting("current setup", 346, 235, 1.95, 0.78, 2));
  add([[532, 264], [539, 287], [550, 316]], 0.52, 2, "main", 0.48);

  /* Phase 3 · the irregular open loop is a scope to agree, not a sandbox. */
  const scope = arc(699, 306, 157, 127, -34, 326, 52).map(([x, y], index) => [
    x + Math.sin(index * 1.31) * 2.4,
    y + Math.cos(index * 1.73) * 1.8,
  ]);
  add(scope, 1.12, 3, "main", 0.76);
  add(arc(700, 307, 151, 123, 178, 292, 20), 0.62, 3, "correction", 0.45);
  add([[520, 377], [553, 365], [575, 347], [602, 339]], 0.85, 3, "main", 0.62);
  add(seg([592, 332], [603, 339], 3), 0.62, 3, "main", 0.58);
  add(seg([594, 346], [603, 339], 3), 0.62, 3, "main", 0.58);
  add(seg([624, 248], [633, 244], 3), 0.48, 3, "main", 0.46);
  add(seg([620, 292], [629, 289], 3), 0.48, 3, "main", 0.46);
  add(seg([622, 335], [631, 332], 3), 0.48, 3, "main", 0.46);
  add([[635, 388], [641, 392], [650, 387]], 0.52, 3, "main", 0.48);

  /* Phase 4 · handwritten questions complete the agreed evaluation plan. */
  specs.push(...handwriting("scope", 642, 218, 1.95, 0.82, 4));
  specs.push(...handwriting("questions", 642, 260, 1.88, 0.8, 4));
  specs.push(...handwriting("review", 642, 302, 1.95, 0.82, 4));
  specs.push(...handwriting("non", 642, 349, 1.9, 0.82, 4));
  add(seg([686, 359], [697, 359], 2), 0.82, 4, "main", 0.7);
  specs.push(...handwriting("production", 642, 382, 1.9, 0.82, 4));

  return buildStrokes(specs, { viewBox: [0, 0, 900, 620], defaultWidth: 1 });
}
