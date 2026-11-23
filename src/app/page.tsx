"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Cover } from "@/components/Cover";
import { Cursor } from "@/components/Cursor";
import { Envelope } from "@/components/Envelope";
import { SheetControl } from "@/components/SheetControl";
import { journey, STOPS, SECTIONS } from "@/lib/journey";
import { registerHouse, revealAll } from "@/lib/reveal";
import { products } from "@/lib/products";

/* The 3D world is code-split: the paper shell + cover paint first, the heavy
   three.js bundle streams in behind the cover. Keeps first load fast. */
const Experience = dynamic(() => import("@/components/three/Experience").then((m) => m.Experience), { ssr: false });

const principles = [
  ["Purpose", "Every task starts with a reason and an end."],
  ["Boundary", "It can only touch what it was allowed to touch."],
  ["Evidence", "What happened stays provable after it is gone."],
];
const heroWords = "One sheet per task. Folded, used, gone.".split(" ");
/* ThreadRail readout (task-21, motion.md §1.1): replaces the old zone chip.
   Follows the 12 DOM sections like the chip did; product zones carry the real
   product name + honest `status` micro-line from products.ts, the rest reuse
   copy that already exists on the page (Truth-Rule: no new claims). */
const productById = new Map(products.map((p) => [p.id, p] as const));
const railStaticReadout: Record<string, [string, string]> = {
  hero: ["Hero", "The paper world"],
  vision: ["Vision", "The ephemeral era"],
  thread: ["The Thread", "What remains"],
  family: ["The Family", "Six products, one boundary"],
  company: ["Company", "In formation"],
  contact: ["Contact", "Start the conversation"],
};
const railReadout = (sectionIdx: number): [string, string] => {
  const zone = SECTIONS[sectionIdx] ?? SECTIONS[0];
  const p = productById.get(zone);
  if (p) return [p.name, p.status];
  return railStaticReadout[zone] ?? [zone, ""];
};
/* readable zone names for the 9 thread nodes (a11y labels) */
const railZoneTitles: string[] = STOPS.map((s) => productById.get(s)?.name ?? railStaticReadout[s]?.[0] ?? s);

const audiences: {
  kicker: string; title: string; body: string;
  cta: { label: string; href: string };
  secondary?: { label: string; href: string };
}[] = [
  {
    kicker: "For investors",
    title: "Back the ephemeral era.",
    body: "Execution is becoming a security boundary. We are building the infrastructure for it: a source-available core (not open source), public evidence, a company in formation. The vision and the proof are on this page.",
    cta: { label: "Start the conversation", href: "mailto:ephem0ra@proton.me?subject=Investor%20%E2%80%94%20the%20ephemeral%20era" },
  },
  {
    kicker: "For design partners",
    title: "Shape the boundary with us.",
    body: "For teams that run untrusted code and want it sealed, bounded, and provable. Help us build the enforcement layer. Early access, and a direct line to the founder.",
    cta: { label: "Become a design partner", href: "mailto:ephem0ra@proton.me?subject=Design%20partner" },
  },
  {
    kicker: "For builders",
    title: "Run untrusted code, safely.",
    body: "Start with Cell, the sealed single-use sandbox, available on PyPI today. Or tell us what you need to run, and we will help you bound it.",
    cta: { label: "Tell us your use case", href: "mailto:ephem0ra@proton.me?subject=Builder%20%E2%80%94%20use%20case" },
    secondary: { label: "Get Cell", href: "https://pypi.org/project/ephemora-cell/" },
  },
];

/* Footer year computed once per server boot — kept OUT of the render path:
   under cacheComponents a `new Date()` inside a Client Component render is an
   "unstable value" and crashes the route. Stable per boot is fine for a footer. */
const YEAR = new Date().getFullYear();

export default function Page() {
  const [entered, setEntered] = useState(false);
  const [ready, setReady] = useState(false);
  /* SSR-safe inert: only trap focus after hydration. Without JS the noscript
     cover fallback leaves the journey readable AND clickable (no inert in SSR
     HTML). useSyncExternalStore is the hydration probe: getServerSnapshot is
     false, so the server HTML ships no inert and the client turns it on. */
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const journeyRef = useRef<HTMLDivElement>(null);
  /* wax-seal closure (motion.md §2 Beat C/D) */
  const sealBlockRef = useRef<HTMLDivElement>(null);
  const sealStampRef = useRef<HTMLDivElement>(null);
  const sealLineRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    registerHouse();
    journey.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: journeyRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.6,
        onUpdate: (self) => {
          // A3 (ux.md): one writer, continuous t over the 3D stops — the rail
          // thread + readout derive all motion from this single value.
          journey.t = Math.min(self.progress * (SECTIONS.length - 1), STOPS.length - 1);
          // QA hook: Playwright reads the live t from the DOM (proof c).
          if (journeyRef.current) journeyRef.current.dataset.journeyT = String(journey.t);
        },
      });
      revealAll(journeyRef.current);
    }, journeyRef);
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => { cancelAnimationFrame(id); ctx.revert(); };
  }, []);

  // the headline folds up word by word, like paper, once you enter
  useEffect(() => {
    if (!entered) return;
    // move focus out of the (now aria-hidden) cover into the journey
    document.querySelector<HTMLElement>("main")?.focus();
    const words = gsap.utils.toArray<HTMLElement>(".word-fold");
    if (journey.reduced) { gsap.set(words, { rotateX: 0, opacity: 1 }); return; }
    gsap.fromTo(words, { rotateX: -90, opacity: 0 }, { rotateX: 0, opacity: 1, duration: 0.8, ease: "house", stagger: 0.07, delay: 0.2 });
  }, [entered]);

  /* Beat C + D (motion.md §2): the wax seal stamps itself once the closure
     block arrives (top 55% ≈ progress ≥ 0.96 — the last breath of the
     journey), then the address types out letter by letter. reduced-motion:
     no stamp/scale, one ≤0.2s opacity fade, address immediately readable
     and the mailto clickable from the first frame. */
  useEffect(() => {
    if (!entered) return;
    const block = sealBlockRef.current;
    const stamp = sealStampRef.current;
    const line = sealLineRef.current;
    if (!block || !stamp || !line) return;
    const text = "ephem0ra@proton.me · Thread pulled — I want to talk";
    line.textContent = "";
    const chars = text.split("").map((ch) => {
      const s = document.createElement("span");
      s.textContent = ch;
      line.appendChild(s);
      return s;
    });
    const ctx = gsap.context(() => {
      if (journey.reduced) {
        gsap.set(chars, { autoAlpha: 1 });
        gsap.fromTo(stamp, { autoAlpha: 0 }, {
          autoAlpha: 1, duration: 0.18, ease: "none",
          scrollTrigger: { trigger: block, start: "top 55%", once: true },
        });
        return;
      }
      gsap.set(chars, { autoAlpha: 0 });
      gsap.fromTo(stamp, { y: 8, scale: 1.06, autoAlpha: 0 }, {
        y: 0, scale: 1.0, autoAlpha: 1, duration: 0.09, ease: "house",
        scrollTrigger: { trigger: block, start: "top 55%", once: true },
        onComplete: () => {
          gsap.to(chars, { autoAlpha: 1, duration: 0.25, stagger: 0.03, ease: "house", delay: 0.09 });
        },
      });
    }, block);
    return () => ctx.revert();
  }, [entered]);

  const enter = () => { setEntered(true); journey.entered = true; };

  return (
    <>
      <Cover ready={ready} entered={entered} onEnter={enter} />
      <Cursor />

      {/* The paper world — fixed behind the whole journey. pointer-events-auto so
          the canvas receives R3F hover/click; the journey main+sections above are
          pointer-events-none and only their inner content divs re-enable events,
          so forms are clickable in the gaps while panels keep their own links. */}
      <div className="pointer-events-auto fixed inset-0 z-0">
        <Experience onReady={() => { journey.ready = true; setReady(true); }} />
      </div>
      {/* vignette */}
      <div className="pointer-events-none fixed inset-0 z-[1] [background:radial-gradient(120%_90%_at_50%_42%,transparent_55%,rgba(10,12,15,0.22)_100%)]" />

      {/* Header */}
      <header inert={mounted && !entered} className="fixed inset-x-0 top-0 z-40 flex flex-wrap items-center justify-between px-6 py-3 md:px-10 md:py-5">
        {/* Header-Schleier (ux.md B1): a fixed scrim inside the header's stacking
            context — no scroll state, no JS, nothing to forget to reset. One
            veil for all 12 sections: text is readable on any zone background. */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[124px] md:h-[88px] [background:linear-gradient(to_bottom,rgba(10,12,15,0.68)_0%,rgba(10,12,15,0.34)_55%,transparent_100%)]" />
        <a href="#top" className="tap-ok font-display text-lg font-semibold tracking-tight text-paper">
          EPHEM<span className="text-ember">Ø</span>RA
        </a>
        <nav className="hidden gap-7 font-mono text-[11px] uppercase tracking-[0.16em] text-paper md:flex">
          {/* G2: invisible ::before hit-expansion (-14px vertical) — 44px hit box
              without adding layout height, so the 68px desktop header is pixel-stable. */}
          <a href="#vision" className="tap-ok nav-link relative [&::before]:absolute [&::before]:inset-x-[-6px] [&::before]:inset-y-[-14px] [&::before]:content-[''] transition-colors hover:text-ember">Vision</a>
          <a href="#products" className="tap-ok nav-link relative [&::before]:absolute [&::before]:inset-x-[-6px] [&::before]:inset-y-[-14px] [&::before]:content-[''] transition-colors hover:text-ember">Products</a>
          <a href="#company" className="tap-ok nav-link relative [&::before]:absolute [&::before]:inset-x-[-6px] [&::before]:inset-y-[-14px] [&::before]:content-[''] transition-colors hover:text-ember">Company</a>
          <a href="#contact" className="tap-ok nav-link relative [&::before]:absolute [&::before]:inset-x-[-6px] [&::before]:inset-y-[-14px] [&::before]:content-[''] transition-colors hover:text-ember">Contact</a>
        </nav>
        {/* Mobile: persistent section anchors on a second header row — no menu
            state, always reachable. 44px touch targets, paper-brand mono. */}
        <nav aria-label="Sections" className="flex w-full items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em] text-paper md:hidden">
          <a href="#vision" className="inline-flex min-h-11 items-center transition-colors hover:text-ember focus-visible:text-cobalt focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt">Vision</a>
          <a href="#products" className="inline-flex min-h-11 items-center transition-colors hover:text-ember focus-visible:text-cobalt focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt">Products</a>
          <a href="#company" className="inline-flex min-h-11 items-center transition-colors hover:text-ember focus-visible:text-cobalt focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt">Company</a>
          <a href="#contact" className="inline-flex min-h-11 items-center transition-colors hover:text-ember focus-visible:text-cobalt focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt">Contact</a>
        </nav>
      </header>

      {/* The scroll journey: nine paper zones. Sections are pointer-events-none
          (canvas pass-through) and min-h-screen so tall panels never clip on mobile. */}
      <main ref={journeyRef} id="top" tabIndex={-1} inert={mounted && !entered} className="pointer-events-none relative z-10">
        {/* Skip link: first focusable in the journey (main is inert pre-enter, so
            the cover Enter button stays the first tab stop until entered). */}
        <a
          href="#top"
          className="sr-only focus:not-sr-only focus:pointer-events-auto focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[3px] focus:border focus:border-rule/35 focus:bg-paper focus:px-4 focus:py-3 focus:font-mono focus:text-[11px] focus:uppercase focus:tracking-[0.16em] focus:text-red-ink focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-red-ink"
        >
          Skip to content
        </a>
        {/* 00 · hero — D1 (ux.md): svh viewport + safe-area paddings keep the H1
            inside the safe box; the radial spot (G1a halo below) carries it. */}
        <section className="pointer-events-none relative flex min-h-[100svh] items-center justify-center overflow-x-clip px-6 pt-[calc(5.5rem+env(safe-area-inset-top))] pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
          <div className="pointer-events-none absolute inset-0 [background:radial-gradient(85%_78%_at_50%_46%,rgba(233,231,226,0.94),transparent_85%)]" />
          {/* sr-only: the 3D room is the visible narrative; text stays for
              screen readers and reveals itself on keyboard focus (focus-within). */}
          <div data-reveal data-kind="headline" className="pointer-events-auto relative isolate max-w-2xl text-center">
            {/* task-17 G1a (ux.md): soft paper halo behind the text block at phone
                widths — world stays visible at the edges, no full-screen scrim. */}
            <div aria-hidden className="pointer-events-none absolute -inset-x-8 -inset-y-14 -z-10 hidden max-md:block [background:radial-gradient(120%_110%_at_50%_50%,rgba(233,231,226,0.98)_0%,rgba(233,231,226,0.95)_62%,rgba(233,231,226,0.78)_78%,transparent_94%)]" />
            <p className="font-mono text-xs uppercase tracking-[0.28em] text-red-ink">The paper world</p>
            <h1 tabIndex={-1} className="mt-4 font-display text-5xl font-semibold leading-[1.04] tracking-tight text-carbon [perspective:800px] md:text-7xl">
              {heroWords.map((w, i) => (
                <span key={i} className="word-fold">{w}{i < heroWords.length - 1 ? "\u00A0" : ""}</span>
              ))}
            </h1>
            <p className="mx-auto mt-6 max-w-md text-base leading-relaxed text-ink-soft">
              Every run sealed. Every result provable. Then gone. Ephemora runs AI agents and untrusted code in sealed, single-use environments — what survives is a cryptographically signed run record (Ed25519) with a verifiable sha256.
            </p>
            <p className="mt-10 font-mono text-[11px] uppercase tracking-[0.2em] text-ink-soft">Six sealed rooms follow. The red thread marks where you are.</p>
          </div>
          {/* visible-only affordance: the 3D objects respond to clicks (onClick
              opens the product panel); say it once, quietly, while the hero is
              on screen. aria-hidden: the sr-only hero line above carries it too. */}
          <p aria-hidden className="pointer-events-none absolute bottom-12 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.22em] text-ink-soft md:text-[11px]">
            Click an object to open it
          </p>
        </section>

        {/* 01 · vision */}
        <section id="vision" className="pointer-events-none flex min-h-screen items-center px-6 py-16 md:px-16 md:py-0">
          <div data-reveal className="pointer-events-auto max-w-md rounded-[3px] border border-rule/35 bg-paper p-7 shadow-[0_12px_34px_-14px_rgba(10,12,15,0.5),inset_0_1px_0_rgba(233,231,226,0.6)] md:p-9">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-red-ink">01 · The ephemeral era</p>
            <h2 className="mt-2 font-display text-4xl font-semibold tracking-tight text-carbon md:text-5xl">Security built into how software runs.</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">
              Software should not linger. Code runs for a purpose, inside a sealed boundary, proves what it did, and
              then disappears. Security is not added afterwards; it is the shape of execution itself. Paper is our
              metaphor: made for a purpose, honest about its limits, gone when it is done.
            </p>
            <ul className="mt-5 space-y-3">
              {principles.map(([t, b]) => (
                <li key={t} className="text-sm text-ink-soft"><strong className="text-carbon">{t}.</strong> {b}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* 02–07 · products */}
        {products.map((p, i) => (
          <section
            key={p.id}
            id={p.id}
            className={`pointer-events-none flex min-h-screen items-center px-6 py-16 md:px-16 md:py-0 ${i % 2 === 1 ? "justify-end" : ""}`}
          >
            {/* Detail card: problem -> solution -> proof, revealed when the
                zone's form or any inner element takes focus. */}
            <div className="min-w-0">
              <div
                data-reveal
                data-kind="card"
                className={`paper-unfold lift-hover pointer-events-auto relative z-20 w-full min-w-0 max-w-[calc(100vw-3rem)] rounded-[3px] border border-rule/60 bg-paper/95 p-6 shadow-xl sm:max-w-xl md:p-9 ${
                  i % 2 === 1 ? "ml-auto" : ""
                }`}
              >
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-red-ink">
                  {p.form}
                </p>
                <h2 className="mt-2 font-display text-4xl font-semibold tracking-tight text-carbon md:text-5xl">
                  {p.name}
                </h2>
                <p className="mt-3 border-l-2 border-red-ink/60 pl-3 font-serif text-lg italic leading-snug text-ink-soft">
                  {p.problem}
                </p>
                <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">{p.plain}</p>
                {p.snippet && (
                  <pre className="mt-4 overflow-x-auto rounded-[3px] bg-carbon p-4 font-mono text-[12px] leading-relaxed text-paper whitespace-pre-wrap wrap-anywhere">
                    <code>{p.snippet}</code>
                  </pre>
                )}
                <ul className="mt-5 space-y-2">
                  {p.bullets.map((b) => (
                    <li key={b} className="flex gap-2.5 text-sm text-ink-soft">
                      <span aria-hidden className="mt-[2px] text-red-ink">·</span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.14em] text-rule">
                  {p.status} · {p.license}
                </p>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  {p.id === "cell" && <SheetControl />}
                  <a
                    href={p.cta.href}
                    className="tap-ok btn-press lift-hover inline-flex items-center rounded-[2px] bg-carbon px-5 py-2.5 text-sm font-semibold text-paper hover:bg-red-ink"
                  >
                    {p.cta.label}
                  </a>
                  <Link
                    href={`/world/${p.id}`}
                    className="tap-ok btn-press inline-flex items-center rounded-[2px] border border-rule px-5 py-2.5 text-sm font-medium text-ink-soft transition-colors hover:border-red-ink hover:text-red-ink"
                  >
                    Enter world
                  </Link>
                </div>
              </div>
            </div>
          </section>
        ))}

        {/* 08 · thread — D1 safe box + D3: the radial spot gets the hero's extent
            so the H2 never sits half on the world half-tone on phones. */}
        <section className="pointer-events-none relative flex min-h-[100svh] items-center justify-center px-6 pt-[calc(5.5rem+env(safe-area-inset-top))] pb-[calc(6.5rem+env(safe-area-inset-bottom))]">
          <div className="pointer-events-none absolute inset-0 [background:radial-gradient(85%_78%_at_50%_46%,rgba(243,233,214,0.85),transparent_85%)]" />
          <div data-reveal data-kind="headline" className="pointer-events-auto relative max-w-xl text-center">
            <p className="font-mono text-xs uppercase tracking-[0.28em] text-red-ink">08 · What remains</p>
            {/* D2: no hard break — the line breaks where it must, generous leading
                and descender pad keep the tail off the section edge. */}
            <h2 className="mt-4 pb-[0.14em] font-serif text-4xl leading-[1.12] tracking-tight text-carbon text-balance md:text-6xl">
              The work goes. The record stays.
            </h2>
            <p className="mx-auto mt-6 max-w-md text-base leading-relaxed text-ink-soft">
              Everything else is paper. It comes apart when the task is done. The red thread is the evidence: what ran,
              what was allowed, what was proved. It is the one thing we never dissolve.
            </p>
          </div>
        </section>

        {/* 09 · the family — six products, honest status, plain language.
            One link per product; the status travels with the name, and Enterprise
            says plainly that there is nothing to install or buy.
            ux.md A1: lives inside the journey so the thread rail reaches its
            last node here.
            A5: the nav's Products link lands on this grid (#products moved from
            the first product zone); #family survives as a hidden anchor. */}
        <section
          id="products"
          inert={mounted && !entered}
          aria-labelledby="family-heading"
          className="pointer-events-auto relative z-10 scroll-mt-24 border-t border-rule/25 bg-paper px-6 py-16 md:px-16 md:py-20"
        >
          <span id="family" aria-hidden className="absolute left-0 top-0 h-0 w-px scroll-mt-24" />
          <div data-reveal data-kind="panel" className="mx-auto max-w-5xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-red-ink">09 · The family</p>
          <h2 id="family-heading" className="mt-2 font-display text-3xl font-semibold tracking-tight text-carbon md:text-4xl">
            Six products, one boundary.
          </h2>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/world/${p.id}`}
                  className="group lift-hover btn-press flex h-full flex-col rounded-[3px] border border-rule/35 bg-paper-warm/60 p-4 transition-colors hover:border-red-ink/50"
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="font-display text-lg font-semibold tracking-tight text-carbon transition-colors group-hover:text-red-ink">
                      {p.name}
                    </span>
                    <span className="min-w-0 shrink text-right font-mono text-[10px] uppercase tracking-[0.14em] text-rule">{p.status}</span>
                  </span>
                  <span className="mt-1 block font-serif text-[15px] leading-snug text-ink-soft">{p.tagline}</span>
                  <span className="mt-2 block text-sm leading-relaxed text-ink-soft">{p.forWhom}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

        {/* 10 · company (calm paper) */}
        <section id="company" inert={mounted && !entered} className="pointer-events-auto relative z-10 scroll-mt-24 bg-paper px-6 py-24 md:px-16">
          <div data-reveal data-kind="panel" className="mx-auto max-w-4xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-red-ink">10 · The company</p>
          <h2 className="mt-2 font-display text-4xl font-semibold tracking-tight text-carbon md:text-5xl">In formation.</h2>
          <div className="mt-8 grid gap-10 md:grid-cols-2">
            <p className="text-base leading-relaxed text-ink-soft">
              EPHEMØRA is a software project initiated by Michael Soppa, being established as a company. It is not yet
              a legal entity, and we say so plainly. The products, their source, and their evidence are public. The
              company is still being formed.
            </p>
            <dl className="space-y-4 text-sm">
              {[["Initiator", "Michael Soppa"], ["Status", "Being established — not yet a legal entity"], ["Engineering partner", "Bemlerlabs (Ephe)"], ["Focus", "Security infrastructure · bounded execution · inspectable agency"]].map(([k, v]) => (
                <div key={k} className="flex flex-col border-b border-rule/25 pb-3">
                  <dt className="font-mono text-[11px] uppercase tracking-[0.16em] text-rule">{k}</dt>
                  <dd className="mt-1 text-carbon">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

        {/* 11 · contact — three paper letters, one per conversation */}
        <section id="contact" inert={mounted && !entered} className="pointer-events-auto relative z-10 scroll-mt-24 bg-paper-warm px-6 py-24 md:px-16">
          <div data-reveal data-kind="panel" className="mx-auto max-w-5xl">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-red-ink">11 · Contact</p>
            <h2 className="mt-2 font-display text-4xl font-semibold tracking-tight text-carbon md:text-5xl">Start with a letter.</h2>
            <p className="mt-4 text-base leading-relaxed text-ink-soft">
              Three ways into the paper world. Choose the conversation that fits. Your mail client opens; this page sends nothing on its own.
            </p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {audiences.map((a) => (
              <div key={a.kicker} className="group relative flex flex-col rounded-[3px] border border-rule/35 bg-paper p-7 shadow-[0_14px_40px_-22px_rgba(10,12,15,0.5)] transition-all duration-300 hover:-translate-y-1.5 hover:border-red-ink/40 hover:shadow-[0_30px_60px_-24px_rgba(10,12,15,0.55)]">
                <span aria-hidden className="absolute inset-x-7 top-0 h-[2px] origin-left scale-x-0 bg-red-ink transition-transform duration-300 group-hover:scale-x-100" />
                <Envelope />
                <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.18em] text-rule">{a.kicker}</p>
                <h3 className="mt-2 font-display text-2xl font-semibold leading-snug text-carbon">{a.title}</h3>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-soft">{a.body}</p>
                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
                  <a href={a.cta.href} className="tap-ok inline-flex min-h-11 items-center gap-2 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-red-ink">
                    {a.cta.label} <span aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">→</span>
                  </a>
                  {a.secondary && (
                    <a href={a.secondary.href} target="_blank" rel="noopener noreferrer" className="tap-ok inline-flex min-h-11 items-center py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-soft underline-offset-4 hover:text-carbon hover:underline">
                      {a.secondary.label}
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-14 flex flex-col items-start gap-3 border-t border-rule/25 pt-8 md:flex-row md:items-center md:justify-between">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-ink-soft">Prefer to write directly?</p>
            <a href="mailto:ephem0ra@proton.me" className="tap-ok py-1 font-serif text-2xl text-red-ink underline-offset-4 hover:underline md:text-3xl">ephem0ra@proton.me</a>
          </div>

          {/* 12 · wax seal — the closure (ux.md §f, motion.md §2 Beat C/D).
              One block, one clickable CTA; stamp and typed address are décor
              (the 3D sheet behind is never a link). The seal motif replicates
              the cover's pressed wax; defs ids carry a -c suffix so both SVGs
              can live in one document. */}
          <div ref={sealBlockRef} className="relative mt-20 isolate border-t border-rule/25 pt-16 text-center">
            <div aria-hidden className="pointer-events-none absolute inset-[-8%_-6%] -z-10 [background:radial-gradient(70%_60%_at_50%_45%,rgba(243,233,214,0.9),transparent_80%)]" />
            <div ref={sealStampRef} aria-hidden className="pointer-events-none mx-auto h-24 w-24 will-change-transform">
              <div className="h-full w-full origin-center rotate-[-8deg]">
                <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-[0_2px_1px_rgba(21,18,15,0.3)]">
                  <defs>
                    <filter id="waxSealC" x="-20%" y="-20%" width="140%" height="140%">
                      <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="4" seed="3" result="n" />
                      <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" />
                    </filter>
                    <filter id="waxGrainC"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="5" /><feColorMatrix type="saturate" values="0" /></filter>
                    <radialGradient id="waxGradC" cx="42%" cy="38%" r="68%">
                      <stop offset="0%" stopColor="#a3281c" />
                      <stop offset="70%" stopColor="#8b1e14" />
                      <stop offset="100%" stopColor="#6e1810" />
                    </radialGradient>
                    <clipPath id="waxClipC"><circle cx="50" cy="50" r="42" /></clipPath>
                  </defs>
                  <circle cx="50" cy="50" r="42" fill="url(#waxGradC)" filter="url(#waxSealC)" />
                  <g clipPath="url(#waxClipC)"><rect width="100" height="100" filter="url(#waxGrainC)" opacity="0.12" className="mix-blend-multiply" /></g>
                  <circle cx="50" cy="50" r="33" fill="none" stroke="#5e140d" strokeWidth="2.5" opacity="0.55" filter="url(#waxSealC)" />
                  <ellipse cx="38" cy="33" rx="13" ry="7" fill="#ffffff" opacity="0.16" filter="url(#waxSealC)" />
                  <text x="50" y="52" textAnchor="middle" dominantBaseline="central" fontFamily="Fraunces, Georgia, serif" fontSize="34" fill="#5e140d" filter="url(#waxSealC)">Ø</text>
                </svg>
              </div>
            </div>
            <h3 className="mt-6 font-serif text-2xl text-carbon md:text-3xl">
              Every run sealed. Every result provable. Then gone.
            </h3>
            <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.2em] text-rule">
              A company in formation · nothing to buy yet · source-available · real receipts, re-run it yourself
            </p>
            <a
              href="mailto:ephem0ra@proton.me?subject=Thread pulled — I want to talk"
              className="btn-press tap-ok mt-8 inline-flex min-h-11 items-center justify-center rounded-[2px] bg-carbon px-8 font-mono text-[12px] uppercase tracking-[0.22em] text-paper transition-colors hover:bg-red-ink"
            >
              Talk to the founder
            </a>
            <span ref={sealLineRef} aria-hidden className="mt-5 block font-mono text-[11px] tracking-[0.08em] text-rule">ephem0ra@proton.me · Thread pulled — I want to talk</span>
          </div>
        </div>
      </section>
      </main>

      <footer inert={mounted && !entered} className="relative z-10 bg-carbon px-6 py-12 text-paper md:px-16">
        <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-6 md:flex-row">
          <span className="font-display text-lg font-semibold tracking-tight">EPHEM<span className="text-ember">Ø</span>RA</span>
          <nav className="flex gap-6 font-mono text-[11px] uppercase tracking-[0.16em] text-ash">
            <a href="https://github.com/MichaelS1011" className="tap-ok py-2 hover:text-paper">GitHub</a>
            <a href="#vision" className="tap-ok py-2 hover:text-paper">Vision</a>
            <a href="#contact" className="tap-ok py-2 hover:text-paper">Contact</a>
          </nav>
          <span className="font-mono text-[11px] text-ash">© {YEAR} EPHEMØRA · in formation</span>
          <span className="font-mono text-[11px] text-ash">Licensing: Cell, ProofGate and EPHE — Business Source License 1.1, source-available, not open source. ØMEGA and Skyline — Apache-2.0, open source. Ephemora Enterprise — proprietary, not released.</span>
        </div>
      </footer>

      {/* DOM ThreadRail (task-21, motion.md §1) — the single macro indicator:
          replaces both the old bottom progress bar and the bottom-left zone
          chip (motion.md §1: "Ersetzt beide Makro-Indikatoren komplett"). */}
      <ThreadRail journeyRef={journeyRef} mounted={mounted} entered={entered} />
    </>
  );
}

/* ── ThreadRail (task-21, motion.md §1) ─────────────────────────────────────
   Fixed 44px lane on the right edge: paper ground + 2px red thread, 9 nodes
   (= STOPS), a Pull-Tab (role=slider) and a readout card. PURE CONSUMER of
   the sync contract (art-direction.md §1.1): ScrollTrigger above stays the
   one writer of journey.t; the tab only proxies window.scrollTo — never
   writes journey.t itself (motion.md §1.2). No scroll-hijack: wheel/keys/
   touch stay native; the pull is additive. Reduced (journey.reduced): rail
   static, tab without drag, nodes are real buttons with scroll-to-zone,
   readout without tweens — nothing is removed, only motion (motion.md §5). */
const RAIL_PAD_TOP = 96; // keeps tab/nodes clear of the fixed header
const RAIL_PAD_BOTTOM = 56; // keeps them clear of the footer edge
const RAIL_TAB_H = 24; // Pull-Tab 12×24 paper roll (motion.md §1.1)
const RAIL_SNAP_MAGNET = 0.045; // stop-boundary magnet width (motion.md §1.3)

function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    (onStoreChange) => {
      const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
      mq.addEventListener("change", onStoreChange);
      return () => mq.removeEventListener("change", onStoreChange);
    },
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

function ThreadRail({
  journeyRef,
  mounted,
  entered,
}: {
  journeyRef: React.RefObject<HTMLDivElement | null>;
  mounted: boolean;
  entered: boolean;
}) {
  const reduced = usePrefersReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const tabRef = useRef<HTMLDivElement>(null);
  const readoutRef = useRef<HTMLDivElement>(null);
  const dotRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const fillRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const dragging = useRef(false);
  const nudgeUntil = useRef(0);
  const activeScroll = useRef<gsap.core.Tween | null>(null);
  const [sectionNow, setSectionNow] = useState(0);

  /* mirror of the page-level writer (page top): same source, same semantics,
     keeps the shared store truthful when the OS flag flips at runtime.
     Nothing here ever touches journey.t. */
  useEffect(() => {
    journey.reduced = reduced;
  }, [reduced]);

  const cancelScroll = () => {
    activeScroll.current?.kill();
    activeScroll.current = null;
  };

  /* scrollTo-proxy (motion.md §1.2): the rail's only output is the scroll
     offset — ScrollTrigger's onUpdate writes journey.t back on its own. */
  const scrollToY = (y: number, smoothNative: boolean) => {
    cancelScroll();
    if (journey.reduced) {
      window.scrollTo({ top: y, behavior: smoothNative ? "smooth" : "auto" });
      return;
    }
    const o = { v: window.scrollY };
    activeScroll.current = gsap.to(o, {
      v: y,
      duration: 0.4,
      ease: "power3.out", // drag-decay easing (motion.md §1.3) — the one exception to "house"
      onUpdate: () => window.scrollTo(0, o.v),
      onComplete: () => {
        activeScroll.current = null;
      },
    });
  };

  /* zone scroll target = journey geometry (same rect the ScrollTrigger uses) */
  const goToStop = (i: number, smoothNative: boolean) => {
    const el = journeyRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = Math.max(0, el.offsetHeight - window.innerHeight);
    scrollToY(top + (i / (SECTIONS.length - 1)) * span, smoothNative);
  };

  const trackMetrics = () => {
    const track = trackRef.current;
    if (!track) return null;
    const rect = track.getBoundingClientRect();
    return { top: rect.top, height: rect.height };
  };

  /* the consumer loop: reads journey.t (single-writer store) + the scroll
     offset, drives tab y / aria-valuenow / node fills / readout. */
  useEffect(() => {
    const tab = tabRef.current;
    const track = trackRef.current;
    const readout = readoutRef.current;
    if (!tab || !track || !readout) return;
    const quickY = reduced ? null : gsap.quickTo(tab, "y", { duration: 0.35, ease: "house" });
    const quickR = reduced ? null : gsap.quickTo(readout, "y", { duration: 0.35, ease: "house" });
    let raf = 0;
    let lastAria = -1;
    let lastReached = -1;
    let lastSection = -1;
    const sectionProgress = () => {
      const el = journeyRef.current;
      if (!el) return 0;
      const span = el.offsetHeight - window.innerHeight;
      if (span <= 0) return 0;
      return Math.min(1, Math.max(0, -el.getBoundingClientRect().top / span));
    };
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const m = trackMetrics();
      if (!m) return;
      const t = journey.t;
      const y = m.top + (t / (STOPS.length - 1)) * m.height - RAIL_TAB_H / 2;
      if (!dragging.current && performance.now() >= nudgeUntil.current) {
        if (quickY) quickY(y);
        else tab.style.transform = `translateY(${y}px)`;
      }
      if (!dragging.current) {
        if (quickR) quickR(y);
        else readout.style.transform = `translateY(${y}px)`;
      }
      const stop = Math.max(0, Math.min(STOPS.length - 1, Math.round(t)));
      if (stop !== lastAria) {
        lastAria = stop;
        tab.setAttribute("aria-valuenow", String(stop));
        tab.setAttribute("aria-valuetext", `Stop ${stop + 1} von ${STOPS.length}: ${railZoneTitles[stop]}`);
      }
      const reached = Math.floor(t + 0.5); // node "reached" from stop midpoint (§1.4)
      if (reached !== lastReached) {
        lastReached = reached;
        dotRefs.current.forEach((dot, i) => {
          const fill = fillRefs.current[i];
          if (!dot || !fill) return;
          const target = i <= reached ? 1 : 0.2; // ghost 0.2 → solid 1.0 (§1.4)
          if (reduced) {
            fill.style.transform = `scaleX(${target})`;
            return;
          }
          gsap.to(fill, { scaleX: target, duration: 0.25, ease: "house", overwrite: "auto" });
          if (i === reached) gsap.fromTo(dot, { scale: 1.15 }, { scale: 1, duration: 0.25, ease: "house" });
        });
      }
      const section = Math.round(sectionProgress() * (SECTIONS.length - 1));
      if (section !== lastSection) {
        lastSection = section;
        setSectionNow(section);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      cancelScroll();
      gsap.killTweensOf(tab);
      gsap.killTweensOf(readout);
      dotRefs.current.forEach((d) => d && gsap.killTweensOf(d));
      fillRefs.current.forEach((f) => f && gsap.killTweensOf(f));
    };
  }, [reduced, journeyRef]);

  /* Pull-Tab drag = scroll proxy only (motion.md §1.2/§1.3). Pointer events,
     no Draggable plugin needed; rubberband 0.35 at the ends, visual only. */
  const onTabDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced) return;
    dragging.current = true;
    cancelScroll(); // a fresh pull interrupts a running decay (§1.2)
    e.currentTarget.setPointerCapture(e.pointerId);
    e.preventDefault();
  };
  const onTabMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    const m = trackMetrics();
    if (!m) return;
    const pRaw = (e.clientY - m.top) / m.height;
    const pVis = pRaw < 0 ? pRaw * 0.35 : pRaw > 1 ? 1 + (pRaw - 1) * 0.35 : pRaw; // §1.3
    const y = m.top + pVis * m.height - RAIL_TAB_H / 2;
    if (tabRef.current) tabRef.current.style.transform = `translateY(${y}px)`;
    if (readoutRef.current) readoutRef.current.style.transform = `translateY(${y}px)`;
    const doc = document.documentElement;
    window.scrollTo(0, Math.min(1, Math.max(0, pRaw)) * (doc.scrollHeight - window.innerHeight));
  };
  const onTabUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    const m = trackMetrics();
    if (!m) return;
    const pRaw = (e.clientY - m.top) / m.height;
    const p = Math.min(1, Math.max(0, pRaw));
    const stop = Math.round(p * (STOPS.length - 1));
    goToStop(stop, false); // release → 0.4s power3.out decay to nearest stop (§1.3)
    const tab = tabRef.current;
    if (tab && Math.abs(p - stop / (STOPS.length - 1)) <= RAIL_SNAP_MAGNET) {
      /* magnetic zone: 60ms power1.out "click" nudge (§1.3); the consumer
         loop stands down during the nudge so the tweens never fight. */
      nudgeUntil.current = performance.now() + 80;
      gsap.to(tab, {
        y: m.top + (stop / (STOPS.length - 1)) * m.height - RAIL_TAB_H / 2,
        duration: 0.06,
        ease: "power1.out",
        overwrite: "auto",
      });
    }
  };

  /* a11y contract (art-direction.md §1.1): slider keys ±1 stop via the same
     scrollTo-proxy as the drag — native page scroll elsewhere stays intact. */
  const onTabKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (reduced) return;
    const stepBy: Record<string, number> = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 };
    let target: number | null = null;
    if (e.key in stepBy) {
      target = Math.max(0, Math.min(STOPS.length - 1, Math.round(journey.t) + stepBy[e.key]));
    } else if (e.key === "Home") {
      target = 0;
    } else if (e.key === "End") {
      target = STOPS.length - 1;
    }
    if (target === null) return;
    e.preventDefault();
    goToStop(target, false);
  };

  const [readName, readStatus] = railReadout(sectionNow);

  return (
    <aside
      aria-label="Thread-Rail — Journey-Fortschritt"
      inert={mounted && !entered}
      className="thread-rail pointer-events-none fixed right-0 top-0 z-40 h-full w-11"
    >
      <div className="thread-rail__ground" aria-hidden />
      <div ref={trackRef} className="thread-rail__track" aria-hidden />
      {/* 9 thread nodes: Ø8 visual, 44×44 hit target (WCAG 2.5.5, via
          .thread-rail__node in globals.css). Real buttons in both modes —
          reduced only changes scroll style, never removes interaction. */}
      {STOPS.map((s, i) => (
        <button
          key={s}
          type="button"
          data-thread-node={i}
          aria-label={`Zum Abschnitt ${railZoneTitles[i]} (Stop ${i + 1} von ${STOPS.length})`}
          onClick={() => goToStop(i, true)}
          className="thread-rail__node pointer-events-auto tap-ok"
          style={{ top: `calc(${RAIL_PAD_TOP}px + ${(i / (STOPS.length - 1)) * 100}% - ${(i / (STOPS.length - 1)) * (RAIL_PAD_TOP + RAIL_PAD_BOTTOM)}px)` }}
        >
          <span ref={(el) => { dotRefs.current[i] = el; }} className="thread-rail__dot">
            <span ref={(el) => { fillRefs.current[i] = el; }} className="thread-rail__fill" />
          </span>
        </button>
      ))}
      {/* Pull-Tab: the scroll proxy. Drag never touches journey.t (§1.2). */}
      <div
        ref={tabRef}
        data-thread-tab
        role="slider"
        tabIndex={reduced ? -1 : 0}
        aria-label="Journey-Fortschritt"
        aria-valuemin={0}
        aria-valuemax={STOPS.length - 1}
        aria-valuenow={0}
        onPointerDown={reduced ? undefined : onTabDown}
        onPointerMove={reduced ? undefined : onTabMove}
        onPointerUp={reduced ? undefined : onTabUp}
        onPointerCancel={reduced ? undefined : onTabUp}
        onKeyDown={onTabKey}
        className="thread-rail__tab pointer-events-auto"
      >
        <span className="thread-rail__cap" aria-hidden />
      </div>
      {/* Readout — replaces the zone chip; follows the tab like the Faden-Nadel. */}
      <div ref={readoutRef} className="thread-rail__readout" aria-live="polite">
        <span data-thread-readout-name className="thread-rail__name">{readName}</span>
        {readStatus ? (
          <span data-thread-readout-status className="thread-rail__status">{readStatus}</span>
        ) : null}
      </div>
    </aside>
  );
}
