import {
  arc,
  buildStrokes,
  handwriting,
  resetDrawingSeed,
  seg,
  steady,
  type BuiltStroke,
  type StrokeSpec,
} from "@/components/home/cryostatDrawing";

/**
 * One pencil scene for QuBurn: a defined job becomes an approval ticket,
 * enters a local record book, travels out for a run, and returns as a result.
 * The open route deliberately avoids drawing or certifying a QPU.
 */
export function buildQuBurnDrawing(): BuiltStroke[] {
  resetDrawingSeed(29);

  const specs: StrokeSpec[] = [];
  const add = (
    pts: number[][],
    w: number,
    phase: number,
    kind: StrokeSpec["kind"] = "main",
    o = 0.78,
  ) => {
    if (pts.length < 2) return;
    const len = pts.reduce(
      (sum, point, index) => index
        ? sum + Math.hypot(point[0] - pts[index - 1][0], point[1] - pts[index - 1][1])
        : sum,
      0,
    );
    const construction = kind === "construction";
    const wave = construction ? 0.38 : Math.min(0.9, Math.max(0.22, len * 0.012));
    const jitter = construction ? 0.18 : Math.min(0.32, Math.max(0.08, len * 0.0025));
    specs.push({ pts: steady(pts, wave, jitter), w, phase, kind, o });
  };
  const note = (
    text: string,
    x: number,
    y: number,
    scale: number,
    w: number,
    phase: number,
    o = 0.74,
  ) => {
    for (const glyphStroke of handwriting(text, x, y, scale, w, phase)) {
      specs.push({ ...glyphStroke, o });
    }
  };

  /* Phase 0 · The job takes shape as a small circuit-like trace. */
  add([[28, 268], [49, 255], [68, 261], [91, 239], [113, 244], [135, 223], [160, 231], [185, 251]], 1.12, 0, "main", 0.84);
  add(seg([67, 260], [67, 279], 3), 0.6, 0, "main", 0.58);
  add(seg([112, 244], [112, 262], 3), 0.6, 0, "main", 0.58);
  add(seg([135, 223], [135, 207], 3), 0.55, 0, "main", 0.52);
  for (const [x, y] of [[68, 261], [113, 244], [160, 231]]) {
    add(arc(x, y, 3.2, 3.2, 0, 360, 12), 0.62, 0, "main", 0.72);
  }
  add([[30, 305], [77, 302], [125, 309], [168, 300]], 0.42, 0, "construction", 0.38);
  note("job definition", 35, 198, 2.0, 0.64, 0, 0.72);
  note("limits / expiry", 34, 345, 1.9, 0.58, 0, 0.62);

  /* Phase 1 · A slanted, torn-edged approval slip, not a UI card. */
  add([[184, 276], [197, 250], [216, 241], [237, 250], [258, 240], [280, 253], [304, 246], [326, 260], [345, 258], [356, 278], [344, 292], [348, 309], [326, 318], [304, 309], [283, 324], [261, 310], [238, 321], [215, 302], [196, 307], [184, 290], [184, 276]], 1.08, 1, "main", 0.85);
  add([[194, 278], [208, 268], [220, 273]], 0.58, 1, "main", 0.54);
  add(seg([329, 269], [336, 276], 3), 0.5, 1, "main", 0.56);
  add(seg([336, 276], [324, 290], 4), 0.78, 1, "correction", 0.84);
  add([[352, 282], [365, 288], [378, 285], [393, 292], [407, 286], [425, 293]], 0.88, 1, "main", 0.76);
  add([[208, 232], [234, 224], [264, 228], [294, 219], [323, 229]], 0.4, 1, "construction", 0.34);
  note("approval ticket", 212, 164, 1.9, 0.65, 1, 0.73);
  note("approved", 229, 280, 1.95, 0.68, 1, 0.78);

  /* Phase 2 · An open book holds the accepted entry and a local replay limit. */
  add([[407, 277], [418, 253], [441, 245], [466, 248], [488, 260], [508, 276], [516, 291], [514, 346], [490, 334], [468, 331], [444, 335], [422, 344], [410, 331], [407, 277]], 1.05, 2, "main", 0.82);
  add([[514, 291], [529, 270], [550, 255], [577, 250], [600, 260], [618, 278], [626, 301], [624, 343], [606, 329], [582, 323], [556, 326], [535, 337], [514, 346]], 1.02, 2, "main", 0.76);
  add([[510, 276], [511, 291], [509, 310], [514, 328], [514, 346]], 0.72, 2, "correction", 0.72);

  // Soft, slightly bowed ledger lines; they follow the open pages rather than a grid.
  add([[427, 278], [444, 273], [462, 274], [480, 281], [496, 289]], 0.48, 2, "main", 0.5);
  add([[425, 296], [444, 291], [463, 294], [481, 300], [497, 307]], 0.48, 2, "main", 0.5);
  add([[427, 315], [445, 310], [465, 313], [483, 319], [498, 326]], 0.44, 2, "main", 0.46);
  add([[528, 282], [548, 273], [569, 270], [590, 277], [608, 288]], 0.42, 2, "main", 0.43);
  add([[529, 303], [550, 294], [572, 291], [592, 298], [612, 309]], 0.44, 2, "main", 0.46);
  add([[529, 322], [550, 313], [574, 310], [596, 317], [615, 329]], 0.42, 2, "main", 0.43);

  // Ticket thread settles on one entry; a loose oval marks only this local record.
  add([[425, 293], [438, 285], [451, 287], [465, 295]], 1.03, 2, "main", 0.86);
  add(arc(465, 296, 39, 15, 196, 536, 28), 0.72, 2, "correction", 0.68);
  add(seg([453, 296], [459, 302], 3), 0.65, 2, "main", 0.74);
  add(seg([459, 302], [470, 288], 4), 0.65, 2, "main", 0.74);

  // A second, lighter path tries to return to the same entry and stops there.
  add([[372, 318], [390, 320], [408, 314], [425, 310], [441, 312]], 0.56, 2, "main", 0.46);
  add([[441, 312], [451, 309]], 0.56, 2, "main", 0.48);
  add(seg([451, 304], [460, 313], 3), 0.9, 2, "correction", 0.8);
  add(seg([460, 304], [451, 313], 3), 0.9, 2, "correction", 0.8);
  note("same database", 416, 358, 2.0, 0.65, 2, 0.72);
  note("used ticket stops", 393, 389, 1.9, 0.56, 2, 0.62);

  /* Phase 3 · The accepted run leaves the book and follows an open outer route. */
  add([[606, 288], [639, 259], [673, 230], [707, 207], [743, 194], [776, 199], [803, 218]], 1.05, 3, "main", 0.74);
  add([[817, 243], [824, 266], [814, 289], [795, 310], [771, 327], [748, 343]], 0.9, 3, "main", 0.66);
  add([[636, 269], [661, 250], [685, 230]], 0.43, 3, "construction", 0.38);
  add(seg([796, 219], [805, 220], 2), 0.65, 3, "main", 0.58);
  add(seg([805, 220], [801, 230], 2), 0.65, 3, "main", 0.58);
  note("accepted run", 675, 157, 2.0, 0.63, 3, 0.69);

  /* Phase 4 · The returned result is a loose paper strip, tied to the record. */
  add([[748, 343], [735, 365], [720, 383], [708, 399], [702, 414]], 0.9, 4, "main", 0.67);
  add([[645, 432], [655, 414], [674, 415], [694, 405], [715, 414], [737, 407], [758, 418], [771, 438], [764, 455], [773, 472], [750, 483], [728, 474], [706, 489], [683, 478], [661, 486], [644, 468], [650, 451], [645, 432]], 1.0, 4, "main", 0.79);
  add([[653, 434], [672, 428], [691, 432]], 0.53, 4, "main", 0.5);
  add([[655, 467], [674, 470], [689, 464], [705, 471], [723, 465]], 0.6, 4, "main", 0.59);
  add([[661, 478], [681, 474], [700, 478]], 0.42, 4, "main", 0.42);
  add([[742, 412], [749, 426], [762, 432]], 0.43, 4, "construction", 0.42);
  note("returned", 782, 380, 2.0, 0.62, 4, 0.68);
  note("result", 670, 438, 2.0, 0.62, 4, 0.72);

  // The final note is part of the drawing: the record's limit stays explicit.
  add([[182, 512], [226, 508], [267, 511], [308, 507], [347, 510], [388, 506], [430, 509]], 0.42, 4, "construction", 0.38);
  note("record links ticket run result", 183, 530, 1.95, 0.66, 4, 0.7);
  note("does not independently confirm", 183, 555, 1.9, 0.54, 4, 0.67);
  note("which QPU ran it", 183, 580, 2.0, 0.54, 4, 0.67);

  return buildStrokes(specs, { viewBox: [0, 0, 900, 620], defaultWidth: 1 });
}
