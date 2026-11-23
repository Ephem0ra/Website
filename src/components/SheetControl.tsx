"use client";
import { runSheet } from "@/lib/sheet-bridge";

/* The 3D Cell form is pointer-only. This button is its keyboard twin: the same
   fold → run → vanish → stamp → hand-off, reached by Tab and fired by Enter or
   Space. A native button, so its accessible name is its text — no ARIA needed. */
export function SheetControl() {
  return (
    <button
      type="button"
      data-sheet-control
      onClick={runSheet}
      className="btn-press lift-hover group inline-flex items-center gap-2 rounded-[2px] border border-rule/40 bg-paper-warm px-5 py-2.5 text-sm font-medium text-carbon transition-colors hover:border-red-ink/50 hover:text-red-ink"
    >
      Fold and run one sheet
      <span aria-hidden className="inline-block transition-transform duration-200 group-hover:translate-x-[3px]">→</span>
    </button>
  );
}
