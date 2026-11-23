"use client";
import { useEffect, useRef } from "react";

/* A paper-dot cursor with a soft trailing ring that reacts to intent: it opens
   over anything clickable (with a tiny label from data-cursor), loosens into a
   dashed orbit-hint over the 3D canvas, and shrinks/fades over running text so
   it never sits on top of reading. Fine pointers at >=768px only; never on touch
   or reduced-motion; never intercepts clicks (pointer-events-none). The
   has-cursor class (which hides the native cursor) is synced to the same >=768px
   breakpoint as the dot/ring visibility, so a narrow window never ends up with no
   cursor at all. */
type CursorState = "idle" | "clickable" | "drag" | "text";

const STATE_CLS: Record<CursorState, string> = {
  idle: "",
  clickable: "cursor-active",
  drag: "border-dashed",
  text: "",
};
const ALL_CLS = Object.values(STATE_CLS).filter(Boolean);
const TEXT_TAGS = "p,h1,h2,h3,h4,h5,h6,li,blockquote,figcaption,td,th,dd,dt,legend,label";

export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const wide = window.matchMedia("(min-width: 768px)");
    const sync = () => document.documentElement.classList.toggle("has-cursor", wide.matches);
    sync();
    wide.addEventListener("change", sync);
    let dx = 0, dy = 0, rx = 0, ry = 0, s = 1, o = 1, raf = 0;
    let state: CursorState = "idle";
    let labelText = "";
    // press-state: the ring squeezes while a pointer is down (tactile feedback).
    // focus-sync: on keyboard navigation the branded ring + label dock onto the
    // focused control so keyboard users get the same intent affordance pointer
    // users see. Mouse input immediately takes the cursor back.
    let pressed = false;
    let focusMode = false;
    let focusEl: HTMLElement | null = null;
    let keyboardNav = false;
    const INTERACTIVE = 'a,button,[data-cursor],[tabindex="0"],input,select,textarea';

    const apply = () => {
      const r = ring.current;
      if (r) {
        for (const c of ALL_CLS) r.classList.remove(c);
        const cls = STATE_CLS[state];
        if (cls) for (const c of cls.split(" ")) r.classList.add(c);
      }
      const l = label.current;
      if (l) {
        l.textContent = labelText;
        l.classList.toggle("opacity-0", !labelText);
        l.classList.toggle("opacity-100", !!labelText);
      }
    };

    const resolve = (e: MouseEvent): CursorState => {
      labelText = "";
      const t = e.target as HTMLElement | null;
      if (t && t.tagName === "CANVAS") return "drag";
      let el: Element | null = t && t.closest ? t.closest("a,button,[data-cursor]") : null;
      if (!el) {
        const under = document.elementFromPoint(e.clientX, e.clientY);
        if (under && under.tagName === "CANVAS") return "drag";
        el = under && under.closest ? under.closest("a,button,[data-cursor]") : null;
      }
      if (!el) {
        const txt = t && t.closest ? t.closest(TEXT_TAGS) : null;
        return txt ? "text" : "idle";
      }
      const attr = el.getAttribute("data-cursor");
      if (el.tagName === "CANVAS" || attr === "drag") return "drag";
      if (attr) labelText = attr;
      return "clickable";
    };

    const move = (e: MouseEvent) => {
      dx = e.clientX; dy = e.clientY;
      if (dot.current) dot.current.style.transform = `translate(${dx - 3}px, ${dy - 3}px)`;
    };
    const over = (e: MouseEvent) => {
      focusMode = false; // pointer takes the cursor back from a focused control
      state = resolve(e);
      apply();
    };
    const loop = () => {
      // While keyboard-syncing, dock onto the focused element and re-read its
      // rect every frame so tab-scroll / layout shifts keep the ring attached.
      let tx = dx, ty = dy;
      if (focusMode && focusEl) {
        const r = focusEl.getBoundingClientRect();
        tx = r.left + r.width / 2;
        ty = r.top + r.height / 2;
        if (dot.current) dot.current.style.transform = `translate(${tx - 3}px, ${ty - 3}px)`;
      }
      rx += (tx - rx) * 0.18; ry += (ty - ry) * 0.18;
      let ts = state === "clickable" ? 1.7 : state === "drag" ? 1.35 : state === "text" ? 0.6 : 1;
      let to = state === "text" ? 0.3 : 1;
      if (pressed) { ts *= 0.66; to = 1; } // tactile squeeze on press
      s += (ts - s) * 0.22; // ring opens smoothly instead of snapping
      o += (to - o) * 0.22;
      if (ring.current) {
        ring.current.style.transform = `translate(${rx - 16}px, ${ry - 16}px) scale(${s})`;
        ring.current.style.opacity = String(o);
      }
      if (label.current) label.current.style.transform = `translate(${rx + 16 * s + 8}px, ${ry - 9}px)`;
      raf = requestAnimationFrame(loop);
    };
    const kd = (e: KeyboardEvent) => {
      if (e.key === "Tab" || e.key.startsWith("Arrow") || e.key === " " || e.key === "Enter") keyboardNav = true;
    };
    const md = () => { keyboardNav = false; };
    const pdown = () => { pressed = true; };
    const pup = () => { pressed = false; };
    const fin = (e: FocusEvent) => {
      if (!keyboardNav) return; // only mirror keyboard focus, not click focus
      const el = (e.target as HTMLElement | null)?.closest?.(INTERACTIVE) as HTMLElement | null;
      if (!el) { focusMode = false; focusEl = null; state = "idle"; labelText = ""; apply(); return; }
      focusEl = el;
      focusMode = true;
      labelText = "";
      if (el.tagName === "CANVAS") state = "drag";
      else {
        const attr = el.getAttribute("data-cursor");
        if (attr) labelText = attr;
        state = "clickable";
      }
      apply();
    };
    const fout = () => { focusMode = false; focusEl = null; state = "idle"; labelText = ""; apply(); };

    window.addEventListener("mousemove", move);
    window.addEventListener("mouseover", over);
    window.addEventListener("keydown", kd);
    window.addEventListener("mousedown", md);
    window.addEventListener("pointerdown", pdown);
    window.addEventListener("pointerup", pup);
    window.addEventListener("pointercancel", pup);
    document.addEventListener("focusin", fin);
    document.addEventListener("focusout", fout);
    raf = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseover", over);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("mousedown", md);
      window.removeEventListener("pointerdown", pdown);
      window.removeEventListener("pointerup", pup);
      window.removeEventListener("pointercancel", pup);
      document.removeEventListener("focusin", fin);
      document.removeEventListener("focusout", fout);
      wide.removeEventListener("change", sync);
      cancelAnimationFrame(raf);
      document.documentElement.classList.remove("has-cursor");
    };
  }, []);

  return (
    <>
      <div ref={ring} className="cursor-ring pointer-events-none fixed left-0 top-0 z-[60] hidden h-8 w-8 rounded-full border border-red-ink/50 md:block" />
      <div ref={dot} className="cursor-dot pointer-events-none fixed left-0 top-0 z-[60] hidden h-1.5 w-1.5 rounded-full bg-red-ink md:block" />
      <span
        ref={label}
        className="pointer-events-none fixed left-0 top-0 z-[60] hidden whitespace-nowrap rounded-[2px] border border-red-ink/30 bg-paper-warm px-2 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-red-ink opacity-0 transition-opacity duration-200 md:block"
      />
    </>
  );
}
