"use client";

import { useMemo } from "react";
import type { BuiltStroke } from "./cryostatDrawing";
import {
  buildCellDrawing,
  buildSkylineDrawing,
} from "./productPageDrawings";
import { buildComputeDrawing } from "./productComputeDrawing";
import { buildEnterpriseDrawing } from "./productEnterpriseDrawing";
import { buildQuBurnDrawing } from "./productQuBurnDrawing";
import styles from "./product-pages.module.css";

type ProductId = "skyline" | "cell" | "quburn" | "enterprise" | "compute";

const drawingBuilders: Record<ProductId, () => BuiltStroke[]> = {
  skyline: buildSkylineDrawing,
  cell: buildCellDrawing,
  quburn: buildQuBurnDrawing,
  enterprise: buildEnterpriseDrawing,
  compute: buildComputeDrawing,
};

/* The same lines the scroll story draws one at a time, already inked. The hero
   shows the finished plate; the story below shows how it is made. */
export default function ProductSketch({ id, label }: { id: ProductId; label: string }) {
  const strokes = useMemo(() => drawingBuilders[id](), [id]);

  return (
    <svg className={styles.plateSketch} viewBox="0 0 900 620" role="img" aria-label={label}>
      {strokes.map((stroke, strokeIndex) => (
        <g key={strokeIndex} data-kind={stroke.kind}>
          {stroke.passes.map((pass, passIndex) => (
            <path
              key={passIndex}
              d={pass.d}
              className={styles.plateStroke}
              style={{
                strokeWidth: pass.w * 1.65,
                opacity: stroke.kind === "construction" ? pass.o * 0.62 : pass.o,
              }}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}