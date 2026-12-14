/*
 * Compute product illustration.
 * An unfinished planning study, drawn in the same multi-pass graphite hand as
 * the homepage cryostat. Paths stay open and unselected: this is a conversation
 * about trade-offs, not a running resource allocator.
 */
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

const VIEW_BOX: [number, number, number, number] = [0, 0, 900, 620];

export function buildComputeDrawing(): BuiltStroke[] {
  resetDrawingSeed(241);

  const specs: StrokeSpec[] = [];
  const add = (
    pts: number[][],
    w: number,
    phase: number,
    kind: StrokeSpec["kind"] = "main",
    o = 0.78,
  ) => {
    let len = 0;
    for (let i = 1; i < pts.length; i += 1) {
      len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    }
    const wave = kind === "construction" ? 0.48 : Math.min(0.9, Math.max(0.22, len * 0.004));
    const jitter = kind === "construction" ? 0.16 : Math.min(0.34, Math.max(0.08, len * 0.0014));
    specs.push({ pts: steady(pts, wave, jitter), w, phase, kind, o });
  };

  const note = (text: string, x: number, y: number, scale = 2.2, w = 0.82, phase = 3) => {
    for (const stroke of handwriting(text, x, y, scale, w, phase)) {
      specs.push({
        ...stroke,
        pts: steady(stroke.pts, 0.2, 0.06),
        kind: "main",
        o: 0.76,
      });
    }
  };

  /* Phase 0 · open, light construction guides. No frame or grid. */
  add([[65, 341], [168, 321], [276, 319], [370, 340], [473, 347], [582, 347], [683, 365], [815, 372]], 0.52, 0, "construction", 0.32);
  add([[95, 393], [208, 401], [311, 378], [407, 377], [504, 396], [604, 393], [716, 409], [812, 403]], 0.42, 0, "construction", 0.26);
  add([[295, 337], [362, 267], [434, 226], [505, 223], [584, 248], [645, 246]], 0.4, 0, "construction", 0.28);
  add([[297, 341], [363, 406], [432, 443], [506, 454], [580, 436], [643, 445]], 0.4, 0, "construction", 0.28);

  /* Phase 1 · a workload as a loose chain of small tasks, not a document tile. */
  add([[53, 360], [77, 355], [93, 330], [117, 322], [143, 337], [158, 359], [183, 368], [202, 346], [215, 326], [239, 322], [260, 331], [281, 344], [302, 342]], 1.05, 1, "main", 0.82);
  add([[78, 381], [100, 397], [128, 394], [148, 376], [172, 379], [192, 394], [216, 391], [232, 370], [253, 361], [278, 356], [301, 342]], 0.82, 1, "main", 0.68);
  add([[91, 347], [112, 360], [134, 354], [150, 339]], 0.62, 1, "main", 0.58);
  add([[181, 348], [195, 361], [211, 354], [223, 336]], 0.62, 1, "main", 0.58);

  // Four incomplete, hand-drawn task nodes along the path.
  for (const [x, y, r] of [[116, 333, 6], [159, 369, 5], [211, 333, 6], [264, 354, 5]]) {
    add(arc(x, y, r, r * 0.92, 12, 326, 16), 0.68, 1, "main", 0.72);
    add(seg([x - 2, y + 1], [x + 2, y - 1], 2), 0.42, 1, "main", 0.58);
  }
  note("WORKLOAD", 65, 429, 2.35, 0.86, 1);

  /* Phase 2 · possible routes fan out. None is closed or marked as chosen. */
  add([[300, 341], [328, 318], [348, 285], [381, 266], [422, 249], [466, 239], [508, 239], [550, 255], [590, 258], [625, 242], [655, 234]], 1.02, 2, "main", 0.74);
  add([[301, 343], [344, 335], [380, 324], [424, 328], [464, 343], [507, 350], [548, 345], [591, 350], [628, 365], [655, 368]], 1.08, 2, "main", 0.8);
  add([[300, 346], [327, 365], [353, 397], [387, 419], [426, 436], [466, 447], [505, 449], [546, 438], [585, 427], [622, 439], [655, 451]], 1.02, 2, "main", 0.74);

  // Fine, irregular ticks give each path a different consideration without values.
  add(seg([382, 252], [388, 260], 3), 0.56, 2, "main", 0.62);
  add(seg([416, 322], [421, 333], 3), 0.56, 2, "main", 0.62);
  add(seg([401, 426], [396, 437], 3), 0.56, 2, "main", 0.62);
  add(seg([479, 231], [483, 241], 3), 0.45, 2, "main", 0.48);
  add(seg([510, 338], [512, 350], 3), 0.45, 2, "main", 0.48);
  add(seg([493, 442], [489, 454], 3), 0.45, 2, "main", 0.48);

  // Open end marks and faint, unfinished extensions: alternatives remain ideas.
  for (const [x, y] of [[655, 234], [655, 368], [655, 451]]) {
    add(arc(x, y, 5.2, 5.2, 24, 317, 14), 0.7, 2, "main", 0.62);
  }
  add([[661, 231], [673, 225], [680, 226]], 0.42, 2, "construction", 0.34);
  add([[661, 369], [675, 372]], 0.42, 2, "construction", 0.34);
  add([[661, 452], [674, 461], [680, 462]], 0.42, 2, "construction", 0.34);

  /* Phase 3 · margin notes and the question of what a team should see. */
  note("TIME", 343, 186, 2.25, 0.88, 3);
  add([[375, 212], [398, 220], [415, 229]], 0.46, 3, "construction", 0.4);
  note("RESOURCES", 385, 291, 2.1, 0.78, 3);
  add([[460, 315], [480, 322], [491, 332]], 0.46, 3, "construction", 0.4);
  note("COST", 376, 484, 2.25, 0.88, 3);
  add([[408, 475], [430, 463], [444, 453]], 0.46, 3, "construction", 0.4);

  // The right margin is a few observation traces, not a dashboard or a result card.
  note("WHAT TO SEE", 693, 295, 1.92, 0.76, 3);
  add([[701, 379], [727, 371], [750, 375], [778, 368], [810, 372]], 0.8, 3, "main", 0.66);
  add([[704, 405], [724, 409], [749, 400], [776, 405], [804, 398]], 0.62, 3, "main", 0.54);
  add([[709, 432], [735, 426], [754, 434], [779, 426], [809, 432]], 0.62, 3, "main", 0.54);
  for (const [x, y] of [[728, 372], [750, 401], [779, 427]]) {
    add(arc(x, y, 2.8, 2.8, 8, 334, 10), 0.48, 3, "main", 0.56);
  }
  note("AFTER A RUN", 700, 460, 1.9, 0.72, 3);

  // Hand-drawn question curl beside the open traces.
  add([[835, 333], [838, 322], [847, 318], [856, 323], [855, 333], [849, 339], [842, 343], [842, 350]], 0.9, 3, "main", 0.66);
  add(arc(842, 359, 1.7, 1.7, 0, 340, 10), 0.72, 3, "main", 0.68);

  /* Phase 4 · a partner's correction loops back to the workload. */
  note("DESIGN PARTNER", 649, 127, 2.02, 0.88, 4);
  add([[793, 166], [782, 187], [761, 207], [735, 218], [711, 221], [690, 215], [672, 207], [650, 204], [631, 213], [617, 228]], 1.28, 4, "correction", 0.88);
  add([[656, 203], [643, 202], [632, 211]], 0.78, 4, "correction", 0.78);
  add([[676, 220], [667, 228], [654, 231]], 0.66, 4, "correction", 0.72);
  // A returning note-line meets the source path, visibly revising the question.
  add([[612, 215], [588, 201], [559, 197], [532, 204], [510, 217], [493, 229]], 0.9, 4, "correction", 0.68);

  return buildStrokes(specs, { viewBox: VIEW_BOX, defaultWidth: 1 });
}
