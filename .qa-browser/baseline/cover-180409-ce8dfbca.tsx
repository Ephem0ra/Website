"use client";
import { Component, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { coverCopy } from "@/lib/products";
import type { ForwardRefExoticComponent, RefAttributes } from "react";
import type { IntroPaperHandle, IntroPaperProps } from "@/components/three/IntroPaper";

/* paper-forge owns src/components/three/IntroPaper.tsx. Cover consumes it ONLY
   through the contract interface (play / setPointer + progress / onOpen /
   reduced / coarse / lowPower). The handle and props types are imported from
   IntroPaper itself — single source of truth, no duplicated shape. The real 3D
   sheet is the physical background; this file draws nothing in WebGL — every
   string is crisp DOM text on top of the canvas, taken verbatim from coverCopy. */
type PaperHandle = IntroPaperHandle;
/* The module's real export shape: a forwardRef component, so JSX may pass ref. */
type IntroPaperComponent = ForwardRefExoticComponent<IntroPaperProps & RefAttributes<PaperHandle>>;

/* next/dynamic + ssr:false keeps three.js out of the server bundle (valid in
   a Client Component per the Next lazy-loading guide — never in a Server
   Component). The specifier is computed at runtime on purpose: a statically
   analyzable import of a module that may not exist yet is a hard
   "Module not found" BUILD error that would 500 the whole route. A computed
   specifier defers resolution to runtime, where a missing/erroring module
   rejects and we swap in a null component — so the cover NEVER blanks and the
   real sheet auto-wires the instant IntroPaper.tsx appears. A failed load also
   tells the cover (via notifyNoPaper) to drop to its calm static fallback
   immediately, so content + Enter never wait on a sheet that will never come.
   The callback is assigned during Cover's mount effect, which runs before this
   loader's `await` settles, so it is never missed. */
let notifyNoPaper: () => void = () => {};
/* The null fallback keeps the cover alive if the module ever fails to load;
   the cast at this dynamic()-boundary is the only type-isolation point — the
   real component is typed via IntroPaperComponent above. */
const NullPaper = (() => null) as unknown as IntroPaperComponent;
const IntroPaper = dynamic(
   async (): Promise<IntroPaperComponent> => {
     const name = "IntroPaper";
     try {
       const mod = (await import(`@/components/three/${name}`)) as { IntroPaper?: IntroPaperComponent };
       if (mod?.IntroPaper) return mod.IntroPaper;
       notifyNoPaper();
       return NullPaper;
     } catch {
       notifyNoPaper();
       return NullPaper;
     }
   },
   { ssr: false, loading: () => null },
);

/* Containment for the 3D canvas: any mount/runtime error unmounts just the
   canvas and signals the cover to reveal its content + enable Enter anyway. */
class PaperBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/* The entry cover: a real sheet of paper unfolds over the world (the
   IntroPaper, Phase 1 folded → 2 unfolding → 3 open → 4 pointer-reactive).
   Marketing copy stays a crisp DOM overlay, hidden until the sheet is open
   (progress ≥ 0.9 / onOpen), then it fades and settles in. If the 3D canvas
   never arrives (~8s, or a load error) a fallback lets the visitor in without
   the 3D world so the cover can never permanently seal the site. Enter reveals
   the journey exactly as before. */
export function Cover({ ready, entered, onEnter }: { ready: boolean; entered: boolean; onEnter: () => void }) {
  const btn = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const seal = useRef<HTMLDivElement>(null);
  const paper = useRef<PaperHandle | null>(null);
  const [fallback, setFallback] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const reveal = useCallback(() => setRevealed(true), []);
  // canvas failed → calm static cover: show content + allow Enter now
  const onPaperFailed = useCallback(() => {
    setFallback(true);
    setRevealed(true);
  }, []);

  // the dynamic loader reports a missing/broken module through this hook, which
  // runs after mount (its await settles post-commit) — fall back to static now.
  useEffect(() => {
    notifyNoPaper = onPaperFailed;
    return () => {
      notifyNoPaper = () => {};
    };
  }, [onPaperFailed]);

  /* capability snapshot, read once on the client (never during render → no
     cacheComponents unstable value). Defaults are the conservative "no motion,
     coarse" until measured. */
  const reduced = useRef(false);
  const coarse = useRef(false);
  const lowPower = useRef(false);
  const [caps, setCaps] = useState({ reduced: false, coarse: false, lowPower: false });

  /* wax-seal press: the seal gives a hair under the thumb before the sheet
     folds — a small scale/crack, never animated on touch or reduced-motion. */
  const pressSeal = () => {
    const el = seal.current;
    if (!el || window.matchMedia("(pointer: coarse)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.to(el, { scale: 0.9, rotation: -12, duration: 0.1, ease: "power2.out", overwrite: "auto" });
  };
  const releaseSeal = () => {
    const el = seal.current;
    if (!el) return;
    gsap.to(el, { scale: 1, rotation: -8, duration: 0.25, ease: "power2.out", overwrite: "auto" });
  };

  // measure capabilities once after hydration
  useEffect(() => {
    reduced.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    coarse.current = window.matchMedia("(pointer: coarse)").matches;
    const cores = navigator.hardwareConcurrency ?? 8;
    const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8;
    lowPower.current = cores <= 4 || mem <= 4;
    setCaps({ reduced: reduced.current, coarse: coarse.current, lowPower: lowPower.current });
    // reduced motion: no unfold to wait for — content is readable immediately
    if (reduced.current) setRevealed(true);
  }, []);

  /* start the unfold exactly ONCE on first mount. The dynamic canvas may mount
     a tick later, so poll with rAF until the imperative handle exists, then
     play(). A ref flag guarantees play() is NEVER called again — pointer
     moves, re-renders and interactions can't replay Phase 1→3. */
  const didPlay = useRef(false);
  useEffect(() => {
    if (didPlay.current) return;
    let raf = 0;
    let tries = 0;
    const attempt = () => {
      if (didPlay.current) return;
      if (paper.current) {
        didPlay.current = true;
        paper.current.play();
        return;
      }
      if (++tries > 300) return; // ~5s: module missing → stop polling, fallback covers it
      raf = requestAnimationFrame(attempt);
    };
    attempt();
    return () => cancelAnimationFrame(raf);
  }, []);

  // resilience: if the 3D world never becomes ready, offer a way in anyway
  useEffect(() => {
    if (ready || entered) return;
    const id = setTimeout(() => setFallback(true), 8000);
    return () => clearTimeout(id);
  }, [ready, entered]);

  /* safety net: if the 3D canvas is present but never reports open (missing
     onOpen / stalled progress), still reveal the content so it never sits blank
     behind a finished-looking fold. Only arms when motion is allowed. */
  useEffect(() => {
    if (revealed || entered || caps.reduced) return;
    const id = setTimeout(() => setRevealed(true), 3600);
    return () => clearTimeout(id);
  }, [revealed, entered, caps.reduced]);

  // magnetic button — desktop fine pointer, not touch, not reduced-motion
  useEffect(() => {
    const el = btn.current;
    if (!el || coarse.current || reduced.current) return;
    if (!window.matchMedia("(hover: hover)").matches) return;
    const xTo = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3" });
    const move = (e: MouseEvent) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.3);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.3);
    };
    const leave = () => { xTo(0); yTo(0); };
    el.addEventListener("mousemove", move);
    el.addEventListener("mouseleave", leave);
    return () => { el.removeEventListener("mousemove", move); el.removeEventListener("mouseleave", leave); };
  }, []);

  /* Phase 4 — pointer look-around. Normalised −1..1 into the 3D handle, plus a
     whisper of parallax on the content block. Guarded to desktop fine pointer
     only (hover:hover, not coarse, not reduced) and NEVER touches play(), so
     pointer motion can't restart the unfold. rAF-throttled. */
  useEffect(() => {
    const el = root.current;
    if (!el || coarse.current || reduced.current) return;
    if (!window.matchMedia("(hover: hover)").matches) return;
    let queued = false;
    let nx = 0, ny = 0;
    const pxTo = content.current ? gsap.quickTo(content.current, "x", { duration: 0.6, ease: "power2" }) : null;
    const pyTo = content.current ? gsap.quickTo(content.current, "y", { duration: 0.6, ease: "power2" }) : null;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      nx = ((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * -1; // −1..1, sheet faces the pointer
      ny = ((e.clientY - (r.top + r.height / 2)) / (r.height / 2)) * -1;
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        paper.current?.setPointer(nx, ny);
        pxTo?.(nx * 8);
        pyTo?.(ny * 6);
      });
    };
    const reset = () => { paper.current?.setPointer(0, 0); pxTo?.(0); pyTo?.(0); };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", reset);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", reset);
    };
  }, []);

  // fold the DOM content away into a moth, then remove it from the a11y/focus
  // tree entirely (display:none) so focus can't trap in an invisible cover
  useEffect(() => {
    if (!entered || !root.current) return;
    const r = root.current;
    const hide = () => { r.style.display = "none"; };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.to(r, { opacity: 0, duration: 0.3, onComplete: hide });
      return;
    }
    const kids = content.current ? Array.from(content.current.children) : [];
    gsap.set(r, { clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)", transformOrigin: "50% 50%" });
    const tl = gsap.timeline({ onComplete: hide });
    tl.to(kids, { rotateX: -90, opacity: 0, y: -26, transformOrigin: "50% 100%", stagger: 0.05, duration: 0.4, ease: "power2.in" }, 0)
      .to(r, { clipPath: "polygon(50% 40%, 60% 50%, 50% 60%, 40% 50%)", scale: 0.55, rotation: 10, duration: 0.7, ease: "power3.inOut" }, 0.28)
      .to(r, { clipPath: "polygon(50% 48%, 52% 50%, 50% 52%, 48% 50%)", scale: 0.2, rotation: 24, opacity: 0, duration: 0.32, ease: "power3.in" }, 0.92);
    return () => { tl.kill(); };
  }, [entered]);

  const canEnter = ready || fallback || revealed;

  return (
    <div
      ref={root}
      id="paper-cover"
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-paper-warm [perspective:900px] ${entered ? "pointer-events-none" : "opacity-100"}`}
      aria-hidden={entered}
    >
      {/* no-JS: never seal the site — hide the cover; the journey is plain readable HTML.
          dangerouslySetInnerHTML is safe here: static string literal, no untrusted input. */}
      <noscript dangerouslySetInnerHTML={{ __html: "<style>#paper-cover{display:none}</style>" }} />

      {/* physical paper sheet — the 3D unfold as the cover background.
          pointer-events-none wrapper per the contract: the canvas never eats
          clicks; pointer motion is captured on the root below. */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <PaperBoundary onError={onPaperFailed}>
          <IntroPaper
            ref={paper}
            reduced={caps.reduced}
            coarse={caps.coarse}
            lowPower={caps.lowPower}
            progress={(p: number) => { if (p >= 0.9) reveal(); }}
            onOpen={reveal}
            className="h-full w-full"
          />
        </PaperBoundary>
      </div>

      {/* crisp DOM marketing overlay — everything readable stays real text.
          Hidden during Phase 1–2, fades + settles in as the sheet opens. */}
      <div
        ref={content}
        className={`relative z-10 max-w-2xl px-6 text-center [transform-style:preserve-3d] transition-all duration-700 ease-out motion-reduce:transition-none ${
          revealed ? "translate-y-0 opacity-100 blur-0" : "translate-y-4 opacity-0 blur-[2px]"
        }`}
      >
        <p className="font-mono text-xs uppercase tracking-[0.28em] text-red-ink">{coverCopy.kicker}</p>
        <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-carbon sm:text-5xl md:text-7xl">{coverCopy.title}</h1>
        <div className="group/sub mx-auto mt-6 max-w-md [perspective:600px]">
          <p className="text-base leading-relaxed text-ink-soft [transform-origin:50%_100%] transition-all duration-500 ease-out [@media(hover:hover)]:group-hover/sub:[transform:rotateX(-88deg)] [@media(hover:hover)]:group-hover/sub:opacity-0 motion-reduce:transition-none motion-reduce:[@media(hover:hover)]:group-hover/sub:[transform:none] motion-reduce:[@media(hover:hover)]:group-hover/sub:opacity-100">{coverCopy.sub}</p>
        </div>
        {/* plain-language what-it-is line — always visible, no hover fold (the sub above keeps its fold) */}
        <p className="mx-auto mt-5 max-w-lg font-medium text-[15px] leading-relaxed text-carbon md:text-base">{coverCopy.value}</p>
        <button
          ref={btn}
          onClick={onEnter}
          onPointerDown={pressSeal}
          onPointerUp={releaseSeal}
          onPointerLeave={releaseSeal}
          disabled={!canEnter}
          data-cursor="enter"
          className="group/btn btn-press relative mt-10 inline-flex items-center gap-3 rounded-[2px] border border-carbon bg-carbon px-8 py-4 font-mono text-[12px] uppercase tracking-[0.22em] text-paper shadow-[0_4px_14px_rgba(10,12,15,0.35),inset_0_1px_0_rgba(233,231,226,0.18)] transition-[background-color,border-color,box-shadow] duration-300 hover:border-cobalt hover:bg-cobalt active:shadow-[0_1px_4px_rgba(10,12,15,0.4)] disabled:cursor-wait disabled:opacity-60"
        >
          {ready ? coverCopy.enter : fallback ? "Enter without the 3D world" : "Loading the paper world…"}
          {canEnter && <span aria-hidden className="transition-transform duration-300 group-hover/btn:translate-y-0.5">↓</span>}
        </button>
        <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.2em] text-ink-soft">A company in formation · nothing to buy yet</p>
        {/* wax seal — SVG displacement frays the edges like real pressed wax, relief ring + debossed Ø. md+ only: the 3D scene carries its own seal on mobile, so the DOM seal would just graze the footer line there. */}
        <div aria-hidden className="pointer-events-none absolute -bottom-7 right-0 hidden h-16 w-16 opacity-60 md:-right-12 md:block">
          <div ref={seal} className="h-full w-full origin-center rotate-[-8deg]">
          <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-[0_2px_1px_rgba(21,18,15,0.3)]">
            <defs>
              <filter id="waxSeal" x="-20%" y="-20%" width="140%" height="140%">
                <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="4" seed="3" result="n" />
                <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" />
              </filter>
              <filter id="waxGrain"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="5" /><feColorMatrix type="saturate" values="0" /></filter>
              <radialGradient id="waxGrad" cx="42%" cy="38%" r="68%">
                <stop offset="0%" stopColor="#a3281c" />
                <stop offset="70%" stopColor="#8b1e14" />
                <stop offset="100%" stopColor="#6e1810" />
              </radialGradient>
              <clipPath id="waxClip"><circle cx="50" cy="50" r="42" /></clipPath>
            </defs>
            <circle cx="50" cy="50" r="42" fill="url(#waxGrad)" filter="url(#waxSeal)" />
            <g clipPath="url(#waxClip)"><rect width="100" height="100" filter="url(#waxGrain)" opacity="0.12" className="mix-blend-multiply" /></g>
            <circle cx="50" cy="50" r="33" fill="none" stroke="#5e140d" strokeWidth="2.5" opacity="0.55" filter="url(#waxSeal)" />
            <ellipse cx="38" cy="33" rx="13" ry="7" fill="#ffffff" opacity="0.16" filter="url(#waxSeal)" />
            <text x="50" y="52" textAnchor="middle" dominantBaseline="central" fontFamily="Fraunces, Georgia, serif" fontSize="34" fill="#5e140d" filter="url(#waxSeal)">Ø</text>
          </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
