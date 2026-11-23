"use client";
import { useEffect } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import dynamic from "next/dynamic";
import { Cursor } from "@/components/Cursor";
import { journey, stopIndex, type StopId } from "@/lib/journey";
import { registerHouse, revealAll } from "@/lib/reveal";
import { products } from "@/lib/products";
import { details, type ProductDetail } from "@/lib/product-detail";
import { CellRunDemo } from "@/components/CellRunDemo";

const Experience = dynamic(() => import("@/components/three/Experience").then((m) => m.Experience), { ssr: false });

function Cta({ cta, primary }: { cta: ProductDetail["cta"]; primary?: boolean }) {
  const base =
    "btn-press lift-hover group inline-flex items-center gap-2 rounded-[2px] px-6 py-3 text-sm font-medium";
  const skin = primary
    ? "bg-carbon text-paper hover:bg-red-ink"
    : "border border-carbon/40 text-carbon hover:bg-carbon hover:text-paper";
  return cta.external ? (
    <a href={cta.href} target="_blank" rel="noopener noreferrer" className={`${base} ${skin}`}>
      {cta.label}{" "}
      <span aria-hidden className="inline-block transition-transform duration-200 group-hover:translate-x-[3px]">→</span>
    </a>
  ) : (
    <a href={cta.href} className={`${base} ${skin}`}>
      {cta.label}{" "}
      <span aria-hidden className="inline-block transition-transform duration-200 group-hover:translate-x-[3px]">→</span>
    </a>
  );
}

/* A product sub-world: the same paper world, camera parked on this product's
   zone (it flies in on mount), with a deeper customer-facing explanation
   scrolling over it. Reuses Experience entirely — no new 3D code. */
export function ProductWorld({ id }: { id: string }) {
  const i = products.findIndex((x) => x.id === id);
  const p = products[i];
  const d = details[id];
  const stop = stopIndex(id as StopId);
  const prev = products[(i - 1 + products.length) % products.length];
  const next = products[(i + 1) % products.length];

  useEffect(() => {
    journey.t = stop;
    journey.entered = true;
    journey.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    registerHouse();
    const ctx = gsap.context(() => {
      revealAll(null); // document-wide: one reveal physics with the home journey (motion.md §3)
    });
    const rid = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => { cancelAnimationFrame(rid); ctx.revert(); };
  }, [id, stop]);

  const panel =
    "pointer-events-auto min-w-0 max-w-xl max-md:max-w-full rounded-[3px] border border-rule/35 bg-paper p-7 shadow-[0_12px_34px_-14px_rgba(10,12,15,0.5),inset_0_1px_0_rgba(233,231,226,0.6)] md:p-9";
  const label = "font-mono text-[11px] uppercase tracking-[0.18em] text-red-ink";

  return (
    <>
      <Cursor />
      <div className="pointer-events-none fixed inset-0 z-0">
        <Experience focus={stop} onReady={() => { journey.ready = true; }} />
      </div>
      <div className="pointer-events-none fixed inset-0 z-[1] [background:radial-gradient(120%_90%_at_50%_42%,transparent_55%,rgba(10,12,15,0.22)_100%)]" />
      {/* left paper scrim: guarantees copy contrast over the 3D, form stays clear on the right */}
      <div className="pointer-events-none fixed inset-0 z-[2] [background:linear-gradient(90deg,rgba(233,231,226,0.92)_0%,rgba(233,231,226,0.6)_26%,transparent_56%)]" />

      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-6 py-5 md:px-10">
        <Link href="/" className="tap-ok nav-link link-ink font-mono text-[11px] uppercase tracking-[0.16em] text-ink-soft transition-colors hover:text-red-ink">
          ← The paper world
        </Link>
        <Link href="/" className="tap-ok font-display text-lg font-semibold tracking-tight text-carbon">
          EPHEM<span className="text-ember">Ø</span>RA
        </Link>
      </header>

      <main className="relative z-10">
        {/* hero — the product form folds up centre-stage, action available immediately */}
        <section className="flex min-h-screen items-center px-6 md:px-16">
          <div data-reveal data-kind="headline" className="pointer-events-auto max-w-md">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-red-ink">{p.status} · {p.license}</p>
            <h1 className="mt-3 font-display text-5xl font-semibold tracking-tight text-carbon md:text-7xl">{p.name}</h1>
            <p className="mt-4 font-serif text-2xl leading-snug text-ink-soft">{d.hook}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Cta cta={d.cta} primary />
              {d.secondary && <Cta cta={d.secondary} />}
            </div>
            <p className="mt-8 font-mono text-[11px] uppercase tracking-[0.2em] text-ink-soft">{p.scrollCue}</p>
          </div>
        </section>

        {/* problem */}
        <section className="flex min-h-[70vh] items-center px-6 py-16 md:px-16">
          <div data-reveal className={panel}>
            <h2 className={label}>The problem</h2>
            <p className="mt-4 text-lg leading-relaxed text-ink-soft">{d.problem}</p>
          </div>
        </section>

        {/* how it works */}
        <section className="flex min-h-[70vh] items-center px-6 py-16 md:px-16">
          <div data-reveal className={panel}>
            <h2 className={label}>How it works</h2>
            <ol className="mt-5 space-y-5">
              {d.steps.map((s, n) => (
                <li key={s.t} className="flex gap-4">
                  <span className="font-serif text-2xl leading-none text-red-ink">{n + 1}</span>
                  <div>
                    <h3 className="font-display text-base font-semibold text-carbon">{s.t}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">{s.b}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {id === 'cell' && <CellRunDemo />}

        {/* run it — real quick-start command from the product README (skipped when empty, e.g. enterprise) */}
        {p.snippet && (
          <section className="flex min-h-[60vh] items-center px-6 py-16 md:px-16">
            <div data-reveal className={panel}>
              <h2 className={label}>Run it</h2>
              <pre className="mt-5 min-w-0 overflow-x-auto rounded-[3px] bg-carbon p-4 font-mono text-[12px] leading-relaxed text-paper max-md:whitespace-pre-wrap max-md:break-all"><code>{p.snippet}</code></pre>
              {/(pip install|curl|git clone)/.test(p.snippet) && (
                <p className="mt-3 text-sm leading-relaxed text-ink-soft">The command above is the real quick start from the repository.</p>
              )}
            </div>
          </section>
        )}

        {/* what you get */}
        <section className="flex min-h-[60vh] items-center px-6 py-16 md:px-16">
          <div data-reveal className={panel}>
            <h2 className={label}>What you get</h2>
            <ul className="mt-5 space-y-3">
              {d.benefits.map((b) => (
                <li key={b} className="flex gap-2.5 text-[15px] leading-relaxed text-ink-soft">
                  <span aria-hidden className="mt-[2px] text-red-ink">—</span>
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* proof */}
        <section className="flex min-h-[60vh] items-center px-6 py-16 md:px-16">
          <div data-reveal className={panel}>
            <h2 className={label}>What is verifiable today</h2>
            <p className="mt-4 text-[15px] leading-relaxed text-ink-soft">{d.proof}</p>
            <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.16em] text-ink-soft">{p.status}</p>
          </div>
        </section>

        {/* CTA */}
        <section className="flex min-h-[70vh] items-center px-6 py-16 md:px-16">
          <div data-reveal className="pointer-events-auto max-w-xl">
            <h2 className="font-display text-3xl font-semibold leading-tight tracking-tight text-carbon md:text-4xl">{p.tagline}</h2>
            <div className="mt-7 flex flex-wrap gap-3">
              <Cta cta={d.cta} primary />
              {d.secondary && <Cta cta={d.secondary} />}
            </div>
            <Link href="/" className="tap-ok nav-link link-ink mt-8 inline-block font-mono text-[11px] uppercase tracking-[0.16em] text-ink-soft transition-colors hover:text-red-ink">
              ← Back to the paper world
            </Link>
          </div>
        </section>

        {/* the family — prev/next plus a compact index of all six sub-worlds */}
        <section className="px-6 pb-24 md:px-16">
          <nav aria-label="Product family" data-reveal className={panel}>
            <h2 className={label}>The family</h2>
            <div className="mt-5 flex flex-col gap-4 border-b border-rule/25 pb-5 sm:flex-row sm:items-center sm:justify-between">
              <Link href={`/world/${prev.id}`} className="link-ink group min-h-[44px] min-w-0">
                <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-ink-soft">Previous</span>
                <span className="mt-1 flex min-w-0 items-baseline gap-1.5 font-display text-base font-semibold text-carbon transition-colors group-hover:text-red-ink">
                  <span aria-hidden className="inline-block shrink-0 transition-transform duration-200 group-hover:-translate-x-[3px]">←</span>
                  <span className="truncate">{prev.name}</span>
                </span>
              </Link>
              <Link href={`/world/${next.id}`} className="link-ink group min-h-[44px] min-w-0 sm:text-right">
                <span className="block font-mono text-[10px] uppercase tracking-[0.16em] text-ink-soft">Next</span>
                <span className="mt-1 flex min-w-0 items-baseline gap-1.5 font-display text-base font-semibold text-carbon transition-colors group-hover:text-red-ink sm:justify-end">
                  <span className="truncate">{next.name}</span>
                  <span aria-hidden className="inline-block shrink-0 transition-transform duration-200 group-hover:translate-x-[3px]">→</span>
                </span>
              </Link>
            </div>
            <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
              {products.map((x) => (
                <li key={x.id}>
                  <Link
                    href={`/world/${x.id}`}
                    aria-current={x.id === id ? "page" : undefined}
                    className={`link-ink link-index inline-flex min-h-[44px] items-center font-mono text-[12px] transition-colors hover:text-red-ink ${x.id === id ? "text-red-ink" : "text-ink-soft"}`}
                  >
                    {x.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </section>
      </main>

      <footer className="relative z-10 bg-carbon px-6 py-10 text-paper md:px-16">
        <div className="mx-auto flex max-w-4xl flex-col items-center justify-between gap-4 md:flex-row">
          <span className="font-display text-base font-semibold tracking-tight">EPHEM<span className="text-ember">Ø</span>RA</span>
          <a href="mailto:ephem0ra@proton.me" className="tap-ok font-mono text-[11px] text-ash hover:text-paper">ephem0ra@proton.me</a>
          <span className="font-mono text-[11px] text-ash">© 2026 EPHEMØRA · in formation</span>
        </div>
      </footer>
    </>
  );
}