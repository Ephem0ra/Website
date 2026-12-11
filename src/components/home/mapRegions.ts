/* Region-Pläne für die Startseiten-Karte (Schritt 4, Choreografie Abschnitt 5).

   Bahn k (1..6) gehört zu Sektion k und bekommt ihre Region-Drucke als SVG
   über dem Canvas (A2: Drucke folden nie mit — sie tracken nur die eigene
   Band-Öffnung). Beschriftung nach A8: Regionenname in der bestehenden
   Display-Schrift (Caveat), Marginalie im kursiven Serif-Körper der Seite —
   und jede Marginalie ist ein echter Satz aus der Seitenwahrheit
   (src/lib/products.ts bzw. reale Sektionskopie). Keine neuen
   ALL-CAPS-Eyebrows, keine Deko-Labels. */

import type { BuiltStroke } from "./cryostatDrawing";
import { buildCryostat, buildStrokes } from "./cryostatDrawing";
import { buildProductFig } from "./homePieces";
import { compassRoseSpecs, measureSeriesSpecs } from "./mapRegionDrawings";
import { productById } from "@/lib/products";

function compassRoseBuild() {
  return buildStrokes(compassRoseSpecs(), { viewBox: [0, 0, 200, 140], defaultWidth: 1 });
}
function measureSeriesBuild() {
  return buildStrokes(measureSeriesSpecs(), { viewBox: [0, 0, 200, 140], defaultWidth: 1 });
}

export interface RegionFigure {
  /** mountStrokes-Fabrik. */
  strokes: () => BuiltStroke[];
  /** viewBox der Zeichnung. */
  vb: [number, number];
  /** Regionenname (Display-Schrift). */
  name: string;
  /** Die eine echte Aussage (kursiver Serif). */
  note: string;
}

export interface RegionPlan {
  /** Bahn 1..5 (Bahn 6 = Kontakt: Endknoten auf dem Canvas + großer Stempel). */
  lane: number;
  figures: RegionFigure[];
}

export const regionPlans: RegionPlan[] = [
  {
    lane: 1,
    figures: [
      {
        strokes: () => buildProductFig("city"),
        vb: [200, 140],
        name: "Skyline",
        note: productById.skyline.answer,
      },
      {
        strokes: () => buildProductFig("cell"),
        vb: [200, 140],
        name: "Cell",
        note: productById.cell.answer,
      },
    ],
  },
  {
    lane: 2,
    figures: [
      {
        strokes: () => compassRoseBuild(),
        vb: [200, 140],
        name: "Platform",
        note: "Different products. A clearer view of computing.",
      },
    ],
  },
  {
    lane: 3,
    figures: [
      {
        strokes: () => measureSeriesBuild(),
        vb: [200, 140],
        name: "How It Works",
        note: "Cell runs the WebAssembly program within those limits.",
      },
    ],
  },
  {
    lane: 4,
    figures: [
      {
        /* buildCryostat bleibt die QuBurn-Region (A5); g#qc wandert in diese
           Gruppe, damit <use href="#qc"> im Kontakt weiter funktioniert. */
        strokes: () => buildCryostat(),
        vb: [600, 900],
        name: "QuBurn",
        note: productById.quburn.answer,
      },
    ],
  },
  {
    lane: 5,
    figures: [
      {
        strokes: () => buildProductFig("compute"),
        vb: [200, 140],
        name: "Compute",
        note: productById.compute.answer,
      },
      {
        strokes: () => buildProductFig("ent"),
        vb: [200, 140],
        name: "Ephemora Enterprise",
        note: productById.enterprise.answer,
      },
    ],
  },
];

