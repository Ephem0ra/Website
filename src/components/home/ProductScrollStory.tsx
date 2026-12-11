"use client";

import { useEffect, useMemo, useRef } from "react";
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
type Beat = { title: string; copy: string };

const drawingBuilders: Record<ProductId, () => BuiltStroke[]> = {
  skyline: buildSkylineDrawing,
  cell: buildCellDrawing,
  quburn: buildQuBurnDrawing,
  enterprise: buildEnterpriseDrawing,
  compute: buildComputeDrawing,
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function smoothstep(from: number, to: number, value: number) {
  if (to <= from) return value >= to ? 1 : 0;
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
}

export default function ProductScrollStory({
  id,
  title,
  lead,
  beats,
}: {
  id: ProductId;
  title: string;
  lead: string;
  beats: Beat[];
}) {
  const gridRef = useRef<HTMLDivElement>(null);
  const figureRef = useRef<HTMLElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const penRef = useRef<SVGGElement>(null);
  const strokes = useMemo(() => drawingBuilders[id](), [id]);

  useEffect(() => {
    const grid = gridRef.current;
    const figure = figureRef.current;
    const svg = svgRef.current;
    const pen = penRef.current;
    if (!grid || !figure || !svg || !pen) return;

    const strokeGroups = Array.from(svg.querySelectorAll<SVGGElement>("[data-draw-stroke]"));
    const paths = strokeGroups.map((group) => ({
      group,
      passes: Array.from(group.querySelectorAll<SVGPathElement>("[data-draw-pass]")),
      kind: group.dataset.kind ?? "main",
      phase: Number(group.dataset.phase ?? 0),
      len: Number(group.dataset.length ?? 1),
    }));
    const beatsEls = Array.from(grid.querySelectorAll<HTMLElement>("[data-story-beat]"));
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let raf = 0;

    const lift = 24;
    const phasePause = 115;
    const weighted = paths.map((path) => ({
      ...path,
      weight: Math.max(path.len, 22) * (path.kind === "construction" ? 0.4 : path.kind === "correction" ? 0.85 : 1) + (path.kind === "construction" ? 0 : lift),
    }));
    const phases = [...new Set(weighted.map((path) => path.phase))];
    const total = weighted.reduce((sum, path) => sum + path.weight, 0) + Math.max(0, phases.length - 1) * phasePause;
    let cursor = 0;
    let previousPhase: number | null = null;
    const segments = weighted.map((path) => {
      if (previousPhase !== null && path.phase !== previousPhase) cursor += phasePause;
      const start = cursor / total;
      cursor += path.weight;
      const end = cursor / total;
      previousPhase = path.phase;
      return { ...path, start, end };
    });
    const constructionEnd = Math.max(0, ...segments.filter((path) => path.kind === "construction").map((path) => path.end));
    const firstInkStart = Math.min(Infinity, ...segments.filter((path) => path.phase > 0).map((path) => path.start));

    const paint = (scrollProgress: number, motion = true) => {
      const constructionFade = scrollProgress > constructionEnd
        ? smoothstep(constructionEnd, Number.isFinite(firstInkStart) ? firstInkStart : constructionEnd + 0.03, scrollProgress)
        : 0;
      let activeSegment: (typeof segments)[number] | null = null;

      for (const segment of segments) {
        const progress = clamp((scrollProgress - segment.start) / Math.max(0.000001, segment.end - segment.start), 0, 1);
        if (progress > 0 && progress < 1) activeSegment = segment;
        segment.passes.forEach((path, passIndex) => {
          const main = passIndex === 0;
          const late = path.dataset.late === "true";
          const reveal = late ? 1 : progress;
          const windowStart = Number(path.dataset.windowStart ?? 0);
          const windowEnd = Number(path.dataset.windowEnd ?? 1);
          if (late) {
            path.style.strokeDasharray = `${Math.max(0.001, windowEnd - windowStart)} 1`;
            path.style.strokeDashoffset = String(-windowStart);
            path.style.opacity = String(smoothstep(0.94, 1, progress) * Number(path.dataset.baseOpacity ?? 0.4));
          } else {
            path.style.strokeDasharray = `${reveal} 1`;
            path.style.strokeDashoffset = "0";
            const constructionInk = segment.kind === "construction" ? 1 - constructionFade * 0.76 : 1;
            path.style.opacity = String(Number(path.dataset.baseOpacity ?? 0.4) * constructionInk);
          }
          path.dataset.state = progress >= 0.999 ? "complete" : progress > 0.001 ? "active" : "future";
          if (main) path.style.opacity = String(Number(path.dataset.baseOpacity ?? 0.4) * (segment.kind === "construction" ? 1 - constructionFade * 0.76 : 1));
        });
        segment.group.dataset.state = progress >= 0.999 ? "complete" : progress > 0.001 ? "active" : "future";
      }

      const activeIndex = Math.min(beatsEls.length - 1, Math.floor(scrollProgress * beatsEls.length));
      beatsEls.forEach((article, index) => {
        const active = motion && index === activeIndex && scrollProgress > 0 && scrollProgress < 1;
        article.dataset.active = String(active);
        if (active) article.setAttribute("aria-current", "step");
        else article.removeAttribute("aria-current");
      });

      if (!motion || scrollProgress <= 0.001 || scrollProgress >= 0.999 || !activeSegment) {
        pen.style.opacity = "0";
        return;
      }

      const mainPath = activeSegment.passes[0];
      const pathLength = mainPath.getTotalLength();
      const local = clamp((scrollProgress - activeSegment.start) / (activeSegment.end - activeSegment.start), 0, 1);
      const point = mainPath.getPointAtLength(pathLength * local);
      const tangent = mainPath.getPointAtLength(Math.min(pathLength, pathLength * local + Math.max(0.1, pathLength * 0.002)));
      const angle = Math.atan2(tangent.y - point.y, tangent.x - point.x) * (180 / Math.PI);
      pen.setAttribute("transform", `translate(${point.x} ${point.y}) rotate(${angle})`);
      pen.style.opacity = "1";
    };

    const update = () => {
      raf = 0;
      if (reduceQuery.matches || document.documentElement.dataset.motion === "reduce") {
        paint(1, false);
        return;
      }
      const gridBounds = grid.getBoundingClientRect();
      const top = Number.parseFloat(window.getComputedStyle(figure).top) || 92;
      const available = Math.max(1, gridBounds.height - figure.offsetHeight);
      const start = window.innerHeight * 0.72;
      const range = Math.max(1, available + start - top);
      const progress = clamp((start - gridBounds.top) / range, 0, 1);
      paint(progress);
    };
    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    reduceQuery.addEventListener("change", schedule);
    const motionObserver = new MutationObserver(schedule);
    motionObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      reduceQuery.removeEventListener("change", schedule);
      motionObserver.disconnect();
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [strokes, beats.length]);

  return (
    <section id="overview" className={`${styles.storySection} ${styles[`story_${id}`]}`} aria-labelledby={`${id}-story-heading`}>
      <div className={styles.storyIntro}>
        <p className={styles.storyIndex}>A closer look</p>
        <h2 id={`${id}-story-heading`}>{title}</h2>
        <p>{lead}</p>
      </div>
      <div className={styles.storyGrid} ref={gridRef}>
        <ol className={styles.storyBeats}>
          {beats.map((beat, index) => (
            <li className={styles.storyBeat} data-story-beat key={beat.title}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <h3>{beat.title}</h3>
              <p>{beat.copy}</p>
            </li>
          ))}
        </ol>
        <figure className={styles.storyFigure} ref={figureRef} aria-label={`${id} pencil sketch explaining the product`}>
          <svg className={styles.storySketch} viewBox="0 0 900 620" role="img" aria-labelledby={`${id}-sketch-title`} ref={svgRef}>
            <title id={`${id}-sketch-title`}>{title}</title>
            <desc>{lead}</desc>
            {strokes.map((stroke, strokeIndex) => (
              <g
                key={`${strokeIndex}-${stroke.phase}`}
                data-draw-stroke
                data-kind={stroke.kind}
                data-phase={stroke.phase}
                data-length={stroke.len.toFixed(2)}
                data-state="future"
              >
                {stroke.passes.map((pass, passIndex) => (
                  <path
                    key={passIndex}
                    d={pass.d}
                    pathLength="1"
                    data-draw-pass
                    data-late={pass.late ? "true" : "false"}
                    data-window-start={pass.win[0]}
                    data-window-end={pass.win[1]}
                    data-base-opacity={pass.o}
                    style={{
                      strokeWidth: pass.w * 1.65,
                      opacity: pass.late ? 0 : pass.o,
                      strokeDasharray: "0 1",
                    }}
                    className={styles.storyStroke}
                  />
                ))}
              </g>
            ))}
            <g ref={penRef} className={styles.storyPen} aria-hidden="true">
              <path d="M-34 -2.7L-8 -2.7L-4 -4L0 0L-4 4L-8 2.7L-34 2.7Z" />
              <path d="M-30 -2.7V2.7M-9 -2.7V2.7" />
              <path d="M-34 -2.7L-41 0L-34 2.7Z" />
            </g>
          </svg>
          <figcaption className={styles.storyCaption}>The pencil follows each part of the explanation.</figcaption>
        </figure>
      </div>
    </section>
  );
}
