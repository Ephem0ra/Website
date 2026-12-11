"use client";

import { useLayoutEffect } from "react";
import gsap from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const PAPER_EASE_NAME = "ephemora-paper";
const PAPER_EASE_PATH = "M0,0 C.22,.61 .36,1 1,1";
const SCRUB = 0.22;
let easeRegistered = false;

function registerPlugins() {
  gsap.registerPlugin(ScrollTrigger, CustomEase);
  if (!easeRegistered) {
    CustomEase.create(PAPER_EASE_NAME, PAPER_EASE_PATH);
    easeRegistered = true;
  }
}

/* Element-level scroll-driven motion architecture for the EPHEMØRA homepage.
   Every animated DOM element is addressed explicitly by its `data-motion-id`
   within a section's coordinated scroll timeline — never via blanket selectors,
   never transforming both parent and child on competing properties, and never
   overlapping CSS transitions. Interactive links/CTAs and reading-critical copy
   stay stationary in position during scroll so hitboxes remain exact. */
export default function HomeDossierMotion({ targetId }: { targetId: string }) {
  useLayoutEffect(() => {
    const scope = document.getElementById(targetId);
    if (!scope) return;
    const home: HTMLElement = scope;

    registerPlugins();

    const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const compactQuery = window.matchMedia("(max-width: 719px)");
    let context: gsap.Context | undefined;
    let stopIntro: (() => void) | undefined;
    let loadResync: (() => void) | undefined;
    let loadResyncTimer: number | undefined;
    let reducedObserver: IntersectionObserver | undefined;
    let focusDuringIntro: (() => void) | undefined;

    const byId = <T extends Element = HTMLElement>(id: string): T | null =>
      home.querySelector<T>(`[data-motion-id="${id}"]`);

    const byIds = <T extends Element = HTMLElement>(ids: readonly string[]): T[] =>
      ids.map((id) => byId<T>(id)).filter((el): el is T => el !== null);

    function warm(tl: gsap.core.Timeline) {
      tl.progress(1, true).progress(0, true);
    }

    function addHeadingPhase(
      tl: gsap.core.Timeline,
      ids: { index: string; title: string; copy: string[] },
    ) {
      const index = byId(ids.index);
      const title = byId(ids.title);
      const copy = byIds(ids.copy);

      if (index) {
        tl.fromTo(
          index,
          { autoAlpha: 0.4, x: -10 },
          { autoAlpha: 1, x: 0, duration: 0.35, ease: "power1.out" },
          0,
        );
      }
      if (title) {
        // -30% bottom inset keeps Fraunces descenders completely unclipped.
        tl.fromTo(
          title,
          { autoAlpha: 0.35, y: 28, clipPath: "inset(-15% -8% 100% -8%)" },
          {
            autoAlpha: 1,
            y: 0,
            clipPath: "inset(-20% -8% -30% -8%)",
            duration: 0.56,
            ease: PAPER_EASE_NAME,
          },
          0.06,
        );
      }
      copy.forEach((p, i) => {
        tl.fromTo(
          p,
          { autoAlpha: 0.52, y: 12 },
          { autoAlpha: 1, y: 0, duration: 0.44, ease: "power1.out" },
          0.24 + i * 0.12,
        );
      });
    }

    function build() {
      stopIntro?.();
      stopIntro = undefined;
      if (focusDuringIntro) {
        home.removeEventListener("focusin", focusDuringIntro);
        focusDuringIntro = undefined;
      }
      reducedObserver?.disconnect();
      reducedObserver = undefined;
      context?.revert();
      context = undefined;

      if (reducedQuery.matches) {
        home.dataset.motion = "reduced";
        const sections = gsap.utils.toArray<HTMLElement>("section[id]", home);
        if ("IntersectionObserver" in window && sections.length) {
          reducedObserver = new IntersectionObserver(
            (entries) => {
              entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.setAttribute("data-settled", "");
                reducedObserver?.unobserve(entry.target);
              });
            },
            { threshold: 0.04 },
          );
          sections.forEach((section) => {
            section.removeAttribute("data-settled");
            reducedObserver?.observe(section);
          });
        }
        ScrollTrigger.refresh();
        return;
      }

      home.dataset.motion = "js";
      let intro: gsap.core.Timeline | undefined;

      context = gsap.context(() => {
        const header = document.querySelector("header");
        const headerHeight = () => Math.round(header?.getBoundingClientRect().height ?? 89);

        /* ── Global header reading thread & active section nav sync ──────── */
        const headerThread = byId("header-thread");
        if (headerThread) {
          gsap.fromTo(
            headerThread,
            { scaleX: 0 },
            {
              scaleX: 1,
              ease: "none",
              scrollTrigger: {
                trigger: document.documentElement,
                start: 0,
                end: "max",
                scrub: SCRUB,
                invalidateOnRefresh: true,
              },
            },
          );
        }

        const navMap: Array<{ section: string; nav: string | null }> = [
          { section: "hero-section", nav: null },
          { section: "facts-section", nav: null },
          { section: "products-section", nav: "nav-products" },
          { section: "approach-section", nav: "nav-approach" },
          { section: "playground-section", nav: "nav-approach" },
          { section: "company-section", nav: "nav-company" },
          { section: "contact-section", nav: "nav-contact" },
        ];
        const navLinks = byIds(["nav-products", "nav-approach", "nav-company", "nav-contact"]);
        const setActiveNav = (activeId: string | null) => {
          navLinks.forEach((link) => {
            if (activeId && link.getAttribute("data-motion-id") === activeId) {
              link.setAttribute("data-active", "true");
            } else {
              link.removeAttribute("data-active");
            }
          });
        };
        navMap.forEach(({ section, nav }) => {
          const trigger = byId(section);
          if (!trigger) return;
          ScrollTrigger.create({
            trigger,
            start: "top 44%",
            end: "bottom 44%",
            onEnter: () => setActiveNav(nav),
            onEnterBack: () => setActiveNav(nav),
          });
        });

        /* ── 0. Hero establishing & scroll-driven paper dossier ──────────── */
        const hero = byId<HTMLElement>("hero-section");
        if (hero) {
          const metaEls = byIds(["hero-meta-org", "hero-meta-scope", "hero-meta-index"]);
          const kicker = byId("hero-kicker");
          const kickerMark = byId("hero-kicker-mark");
          const line1 = byId("hero-line-1");
          const line2 = byId("hero-line-2");
          const claim = byId("hero-claim");
          const stamp = byId("hero-stamp");
          const lead = byId("hero-lead");
          const detail = byId("hero-detail");
          const actions = byId("hero-actions");
          const baselineLabel = byId("hero-baseline-label");
          const baselineQuote = byId("hero-baseline-quote");
          const baseline = byId("hero-baseline");

          const architecture = byId("hero-architecture");
          const sheetBack = byId("hero-sheet-back");
          const sheetMid = byId("hero-sheet-mid");
          const sheetFront = byId("hero-sheet-front");
          const archTop = byId("hero-arch-top");
          const archInput = byId("hero-arch-input");
          const archThread = byId("hero-arch-thread");
          const layers = byIds(["hero-layer-1", "hero-layer-2", "hero-layer-3"]);
          const receipt = byId("hero-receipt");
          const receiptGlow = byId("hero-receipt-glow");
          const runLink = byId("hero-run-link");
          const archCaption = byId("hero-arch-caption");
          const legendItems = byIds([
            "hero-arch-legend-title",
            "hero-arch-legend-1",
            "hero-arch-legend-2",
            "hero-arch-legend-3",
          ]);
          const archFooter = byId("hero-arch-footer");

          // Initial establish on load (fast, resolved immediately if entered mid-page).
          intro = gsap.timeline({ defaults: { ease: "power2.out" } });
          if (sheetBack) intro.fromTo(sheetBack, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.46 }, 0);
          if (sheetMid) intro.fromTo(sheetMid, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.48 }, 0.04);
          if (sheetFront) intro.fromTo(sheetFront, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.52 }, 0.08);
          if (metaEls.length) intro.fromTo(metaEls, { autoAlpha: 0, y: -4 }, { autoAlpha: 1, y: 0, duration: 0.32, stagger: 0.04 }, 0.08);
          if (kicker) intro.fromTo(kicker, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.34 }, 0.12);
          [line1, line2].filter(Boolean).forEach((line, idx) => {
            intro?.fromTo(
              line as Element,
              { autoAlpha: 0, yPercent: 54, clipPath: "inset(0 0 100% 0)" },
              {
                autoAlpha: 1,
                yPercent: 0,
                clipPath: "inset(-30% -30% -30% -30%)",
                duration: 0.54,
                ease: "power3.out",
                clearProps: "clipPath,transform",
              },
              0.14 + idx * 0.07,
            );
          });
          if (stamp) intro.fromTo(stamp, { autoAlpha: 0, scaleX: 0.65, transformOrigin: "left center" }, { autoAlpha: 1, scaleX: 1, duration: 0.34 }, 0.44);
          if (lead) intro.fromTo(lead, { autoAlpha: 0.4, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.46, clearProps: "transform" }, 0.38);
          if (detail) intro.fromTo(detail, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.4, clearProps: "transform" }, 0.45);
          if (archThread) intro.fromTo(archThread, { scaleY: 0, transformOrigin: "top center" }, { scaleY: 1, duration: 0.38 }, 0.45);
          if (layers.length) intro.fromTo(layers, { autoAlpha: 0, x: -6 }, { autoAlpha: 1, x: 0, duration: 0.32, stagger: 0.05 }, 0.46);
          if (receipt) intro.fromTo(receipt, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.42, clearProps: "transform" }, 0.52);
          if (runLink) intro.fromTo(runLink, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.36 }, 0.58);
          [archCaption, ...legendItems, archFooter].filter(Boolean).forEach((el, idx) => {
            intro?.fromTo(el as Element, { autoAlpha: 0, y: 5 }, { autoAlpha: 1, y: 0, duration: 0.36 }, 0.54 + idx * 0.03);
          });
          if (actions) intro.fromTo(actions, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.4, clearProps: "transform" }, 0.54);
          if (baseline) intro.fromTo(baseline, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.42, clearProps: "transform" }, 0.6);

          if (window.scrollY > 80) {
            intro.progress(1);
          }

          const match = gsap.matchMedia();

          const buildHeroScroll = (tier: {
            total: number;
            factor: number;
            pin: boolean;
            border: boolean;
          }) => {
            const D = (px: number) => Math.round(px * tier.factor);
            const canPin = tier.pin;

            const pinStart = () => {
              if (!canPin) return `top ${headerHeight()}px`;
              const available = window.innerHeight - headerHeight();
              const overflow = Math.max(0, hero.offsetHeight - available);
              const offset = headerHeight() - Math.min(overflow, 76);
              return `top ${offset}px`;
            };

            let stamped = false;
            const scene = gsap.timeline({
              defaults: { ease: "none" },
              scrollTrigger: {
                trigger: hero,
                start: pinStart,
                end: canPin ? () => `+=${tier.total}` : "bottom top",
                ...(canPin
                  ? { pin: true, pinSpacing: true, pinType: "fixed" as const, anticipatePin: 1 }
                  : {}),
                scrub: SCRUB,
                invalidateOnRefresh: true,
                onUpdate: (self) => {
                  if (!stamped && self.progress >= 0.56 && self.direction > 0) {
                    stamped = true;
                    window.dispatchEvent(new CustomEvent("ephemora:stamp"));
                  } else if (stamped && self.progress < 0.35) {
                    stamped = false;
                  }
                },
              },
            });

            const availableOnLoad = window.innerHeight - headerHeight();
            const overflowOnLoad = Math.max(0, hero.offsetHeight - availableOnLoad);
            const hold = canPin ? (overflowOnLoad > 40 ? 0.03 : 0.08) : 0.03;

            scene
              .to({}, { duration: hold })
              .to({}, { duration: 0.32 }, "unfold")
              .to({}, { duration: 0.36 }, "focus")
              .to({}, { duration: 0.24 }, "settle");

            // Phase 1 (unfold): Metadata settles subtly horizontally; paper stack fans open diagonally.
            // Text lead, detail, and CTA actions remain stationary so reading and clicking never shift.
            metaEls.forEach((span, index) => {
              const driftX = (index - 1) * D(5);
              scene.to(span, { x: driftX, opacity: 0.88, duration: 0.28 }, `unfold+=${index * 0.02}`);
            });
            if (kickerMark) {
              scene.to(kickerMark, { scale: 1.25, duration: 0.18 }, "unfold").to(kickerMark, { scale: 1, duration: 0.2 }, "unfold+=0.2");
            }
            if (sheetBack) {
              scene.to(
                sheetBack,
                {
                  x: D(18),
                  y: D(-5),
                  scale: 0.974,
                  rotate: 1.3 * tier.factor,
                  opacity: 0.78,
                  duration: 0.42,
                  transformOrigin: "50% 80%",
                },
                "unfold",
              );
            }
            if (sheetMid) {
              scene.to(
                sheetMid,
                {
                  x: D(8),
                  y: D(-2),
                  scale: 0.988,
                  rotate: 0.6 * tier.factor,
                  duration: 0.4,
                  transformOrigin: "50% 80%",
                },
                "unfold+=0.03",
              );
            }
            // Front sheet animates only `scale` so CSS `translate` hover has zero conflict.
            if (sheetFront) {
              scene.to(sheetFront, { scale: 1.01, duration: 0.4, transformOrigin: "50% 55%" }, "unfold+=0.04");
            }
            if (architecture && tier.factor > 0.7) {
              scene.to(
                architecture,
                { rotateX: 1.25 * tier.factor, rotateY: -1.0 * tier.factor, duration: 0.4, transformOrigin: "50% 45%" },
                "unfold+=0.02",
              );
            }
            if (archTop) scene.to(archTop, { opacity: 1, duration: 0.24 }, "unfold+=0.05");
            if (archInput) scene.to(archInput, { x: D(4), duration: 0.26 }, "unfold+=0.08");

            // Phase 2 (focus): Red thread reaches down, 3 boundary steps pulse sequentially,
            // "claim." tones back, stamp asserts, and receipt receives red-ink boundary glow.
            if (archThread) {
              scene
                .to(archThread, { scaleY: 1.14, transformOrigin: "top center", duration: 0.18 }, "focus")
                .to(archThread, { scaleY: 1, duration: 0.2 }, "focus+=0.22");
            }
            layers.forEach((layer, idx) => {
              const startAt = `focus+=${idx * 0.08}`;
              scene
                .to(layer, { x: D(4), borderColor: "rgba(156, 54, 47, 0.42)", duration: 0.16 }, startAt)
                .to(layer, { x: 0, borderColor: "rgba(44, 40, 33, 0.19)", duration: 0.18 }, `focus+=${0.2 + idx * 0.06}`);
            });
            if (claim) {
              scene.to(claim, { opacity: 0.56, duration: 0.28 }, "focus+=0.04");
            }
            if (stamp) {
              scene.to(stamp, { x: D(8), color: "#24221f", duration: 0.28 }, "focus+=0.08");
            }
            if (receiptGlow) {
              // Pure GPU opacity pulse on dedicated glow layer — zero per-tick paint.
              scene
                .to(receiptGlow, { opacity: 1, duration: 0.18 }, "focus+=0.1")
                .to(receiptGlow, { opacity: 0.42, duration: 0.2 }, "focus+=0.3");
            }
            if (archCaption) scene.to(archCaption, { color: "#24221f", duration: 0.22 }, "focus+=0.14");
            legendItems.forEach((item, idx) => {
              scene.to(item, { opacity: 1, duration: 0.18 }, `focus+=${0.12 + idx * 0.05}`);
            });
            if (archFooter) scene.to(archFooter, { opacity: 1, duration: 0.2 }, "focus+=0.22");
            if (baselineLabel) scene.to(baselineLabel, { opacity: 1, duration: 0.2 }, "focus+=0.18");
            if (baselineQuote) scene.to(baselineQuote, { opacity: 1, duration: 0.2 }, "focus+=0.2");

            // Phase 3 (settle): Paper stack closes neatly back toward folio alignment before Facts enters.
            if (architecture && tier.factor > 0.7) {
              scene.to(architecture, { rotateX: 0, rotateY: 0, duration: 0.22 }, "settle");
            }
            if (sheetBack) {
              scene.to(sheetBack, { x: D(3), y: 0, scale: 0.992, rotate: 0.2 * tier.factor, opacity: 0.92, duration: 0.22 }, "settle");
            }
            if (sheetMid) {
              scene.to(sheetMid, { x: D(1), y: 0, scale: 0.996, rotate: 0.1 * tier.factor, duration: 0.22 }, "settle");
            }
            if (sheetFront) {
              scene.to(sheetFront, { scale: 1, duration: 0.22 }, "settle");
            }

            gsap.set([sheetBack, sheetMid, sheetFront, architecture].filter(Boolean), { willChange: "transform" });
            warm(scene);
          };

          match.add("(prefers-reduced-motion: no-preference) and (min-width: 1180px) and (min-height: 820px)", () => {
            buildHeroScroll({ total: 700, factor: 1, pin: true, border: true });
          });
          match.add("(prefers-reduced-motion: no-preference) and (min-width: 901px) and (max-width: 1179px) and (min-height: 820px)", () => {
            buildHeroScroll({ total: 540, factor: 0.78, pin: true, border: true });
          });
          match.add("(prefers-reduced-motion: no-preference) and (min-width: 901px) and (max-height: 819px)", () => {
            buildHeroScroll({ total: 0, factor: 0.75, pin: false, border: true });
          });
          match.add("(prefers-reduced-motion: no-preference) and (max-width: 900px)", () => {
            buildHeroScroll({ total: 0, factor: 0.55, pin: false, border: false });
          });
        }

        /* ── 1. Facts band: numerals step in ahead of calm descriptions ─── */
        const facts = byId("facts-section");
        if (facts) {
          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: facts,
              start: "top 92%",
              end: "top 46%",
              scrub: SCRUB,
              invalidateOnRefresh: true,
            },
          });
          [1, 2, 3].forEach((n, idx) => {
            const val = byId(`fact-value-${n}`);
            const copy = byId(`fact-copy-${n}`);
            const base = idx * 0.14;
            if (val) {
              tl.fromTo(
                val,
                { autoAlpha: 0.35, y: 20 },
                { autoAlpha: 1, y: 0, duration: 0.46, ease: PAPER_EASE_NAME },
                base,
              );
            }
            if (copy) {
              tl.fromTo(
                copy,
                { autoAlpha: 0.48, y: 10 },
                { autoAlpha: 1, y: 0, duration: 0.42, ease: "power1.out" },
                base + 0.1,
              );
            }
          });
          warm(tl);
        }

        /* ── 2. Product Register: heading, categories, blade, cards & art ── */
        const products = byId("products-section");
        if (products) {
          const headTl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: products,
              start: "top 90%",
              end: "top 42%",
              scrub: SCRUB,
              invalidateOnRefresh: true,
            },
          });
          addHeadingPhase(headTl, {
            index: "products-index",
            title: "products-title",
            copy: ["products-lead"],
          });
          warm(headTl);

          const cats = byIds(["products-cat-1", "products-cat-2", "products-cat-3"]);
          if (cats.length) {
            const catTl = gsap.timeline({
              defaults: { ease: "none" },
              scrollTrigger: {
                trigger: cats[0],
                start: "top 90%",
                end: "top 54%",
                scrub: SCRUB,
                invalidateOnRefresh: true,
              },
            });
            cats.forEach((cat, idx) => {
              catTl.fromTo(
                cat,
                { autoAlpha: 0.45, y: 14 },
                { autoAlpha: 1, y: 0, duration: 0.5, ease: "power1.out" },
                idx * 0.14,
              );
            });
            warm(catTl);
          }

          const bladeLabel = byId("products-blade-label");
          const bladeRange = byId("products-blade-range");
          if (bladeLabel || bladeRange) {
            const bladeTl = gsap.timeline({
              defaults: { ease: "none" },
              scrollTrigger: {
                trigger: bladeLabel ?? bladeRange,
                start: "top 92%",
                end: "top 64%",
                scrub: SCRUB,
                invalidateOnRefresh: true,
              },
            });
            if (bladeLabel) bladeTl.fromTo(bladeLabel, { autoAlpha: 0.4, x: -10 }, { autoAlpha: 1, x: 0, duration: 0.8 }, 0);
            if (bladeRange) bladeTl.fromTo(bladeRange, { autoAlpha: 0.4, x: 10 }, { autoAlpha: 1, x: 0, duration: 0.8 }, 0.1);
            warm(bladeTl);
          }

          const productIds = ["skyline", "cell", "quburn", "enterprise", "compute"] as const;
          productIds.forEach((id, index) => {
            const card = byId(`product-card-${id}`);
            if (!card) return;

            // Card container arrival — leaves inner .productSheet CSS tilt & hover intact.
            const cardTl = gsap.timeline({
              defaults: { ease: "none" },
              scrollTrigger: {
                trigger: card,
                start: "top 94%",
                end: "top 56%",
                scrub: SCRUB,
                invalidateOnRefresh: true,
              },
            });
            cardTl.fromTo(
              card,
              {
                autoAlpha: 0.48,
                y: 34 + (index % 2) * 8,
                scale: 0.976,
                transformOrigin: "50% 85%",
              },
              {
                autoAlpha: 1,
                y: 0,
                scale: 1,
                duration: 1,
                ease: PAPER_EASE_NAME,
              },
            );
            warm(cardTl);

            // Individual artwork choreography inside each card's diagram window.
            const art = byId(`product-art-${id}`);
            if (!art) return;
            const artTl = gsap.timeline({
              defaults: { ease: "none" },
              scrollTrigger: {
                trigger: card,
                start: "top 88%",
                end: "bottom 20%",
                scrub: SCRUB,
                invalidateOnRefresh: true,
              },
            });

            if (id === "cell") {
              const line = byId("art-cell-line");
              const guest = byId("art-cell-guest");
              const host = byId("art-cell-host");
              const label = byId("art-cell-label");
              if (line) artTl.fromTo(line, { scaleY: 0.45, transformOrigin: "50% 50%" }, { scaleY: 1, duration: 0.55 }, 0);
              if (guest) artTl.fromTo(guest, { x: -10, autoAlpha: 0.55 }, { x: 0, autoAlpha: 1, duration: 0.55 }, 0.08);
              if (host) artTl.fromTo(host, { x: 10, autoAlpha: 0.55 }, { x: 0, autoAlpha: 1, duration: 0.55 }, 0.08);
              if (label) artTl.fromTo(label, { autoAlpha: 0.45, y: -4 }, { autoAlpha: 1, y: 0, duration: 0.45 }, 0.25);
            } else if (id === "enterprise") {
              const stamp = byId("art-enterprise-stamp");
              const chain = byId("art-enterprise-chain");
              const note = byId("art-enterprise-note");
              if (stamp) artTl.fromTo(stamp, { scale: 1.12, rotate: -5, autoAlpha: 0.45 }, { scale: 1, rotate: -2, autoAlpha: 1, duration: 0.45 }, 0);
              if (chain) artTl.fromTo(chain, { x: -8, autoAlpha: 0.52 }, { x: 0, autoAlpha: 1, duration: 0.5 }, 0.14);
              if (note) artTl.fromTo(note, { autoAlpha: 0.45 }, { autoAlpha: 1, duration: 0.4 }, 0.28);
            } else if (id === "quburn") {
              const ticket = byId("art-quburn-ticket");
              const stub = byId("art-quburn-stub");
              const perf = byId("art-quburn-perf");
              const tear = byId("art-quburn-tear");
              if (ticket) artTl.fromTo(ticket, { y: 8, scale: 0.978, autoAlpha: 0.65 }, { y: -2, scale: 1, autoAlpha: 1, duration: 0.8 }, 0);
              if (perf) artTl.fromTo(perf, { scaleY: 0.65, transformOrigin: "50% 50%" }, { scaleY: 1, duration: 0.5 }, 0.08);
              if (stub) artTl.fromTo(stub, { x: -4 }, { x: 0, duration: 0.55 }, 0.1);
              if (tear) artTl.fromTo(tear, { x: 5, y: 4, autoAlpha: 0.55 }, { x: 0, y: 0, autoAlpha: 1, duration: 0.55 }, 0.16);
            }
            warm(artTl);
          });

          const registerNote = byId("products-register-note");
          if (registerNote) {
            const noteTl = gsap.timeline({
              defaults: { ease: "none" },
              scrollTrigger: {
                trigger: registerNote,
                start: "top 94%",
                end: "top 68%",
                scrub: SCRUB,
                invalidateOnRefresh: true,
              },
            });
            noteTl.fromTo(registerNote, { autoAlpha: 0.5, y: 10 }, { autoAlpha: 1, y: 0, duration: 1 });
            warm(noteTl);
          }
        }

        /* ── 3. Approach: heading + single unified deck choreography ─────── */
        const approach = byId("approach-section");
        if (approach) {
          const headTl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: approach,
              start: "top 90%",
              end: "top 42%",
              scrub: SCRUB,
              invalidateOnRefresh: true,
            },
          });
          addHeadingPhase(headTl, {
            index: "approach-index",
            title: "approach-title",
            copy: ["approach-lead"],
          });
          warm(headTl);

          const deck = byId("approach-deck");
          if (deck) {
            const compact = compactQuery.matches;
            const deckTl = gsap.timeline({
              defaults: { ease: "none" },
              scrollTrigger: {
                trigger: deck,
                start: "top 90%",
                end: "bottom 20%",
                scrub: SCRUB,
                invalidateOnRefresh: true,
              },
            });

            const cardOffsets = compact ? [24, 28, 32] : [38, 56, 44];
            const passageDrift = compact ? [0, 0, 0] : [-8, -20, -6];

            [1, 2, 3].forEach((n, idx) => {
              const card = byId(`approach-card-${n}`);
              const num = byId(`approach-num-${n}`);
              const label = byId(`approach-label-${n}`);
              const start = idx * 0.08;

              if (card) {
                deckTl.fromTo(
                  card,
                  { autoAlpha: 0.48, y: cardOffsets[idx], scale: 0.976, transformOrigin: "50% 90%" },
                  { autoAlpha: 1, y: 0, scale: 1, duration: 0.38, ease: PAPER_EASE_NAME },
                  start,
                );
                if (passageDrift[idx] !== 0) {
                  deckTl.to(card, { y: passageDrift[idx], duration: 0.52 }, 0.48);
                }
              }
              if (num) {
                deckTl.fromTo(num, { autoAlpha: 0.45 }, { autoAlpha: 1, duration: 0.3 }, start + 0.05);
              }
              if (label) {
                deckTl.fromTo(label, { autoAlpha: 0.5, x: -6 }, { autoAlpha: 1, x: 0, duration: 0.28 }, start + 0.1);
              }
            });

            warm(deckTl);
          }
        }

        /* ── 4. Playground: text column + unified dossier folder ─────────── */
        const playground = byId("playground-section");
        if (playground) {
          const copyTl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: playground,
              start: "top 90%",
              end: "top 42%",
              scrub: SCRUB,
              invalidateOnRefresh: true,
            },
          });
          addHeadingPhase(copyTl, {
            index: "playground-index",
            title: "playground-title",
            copy: ["playground-copy-1", "playground-copy-2"],
          });
          const reqs = byId("playground-reqs");
          if (reqs) copyTl.fromTo(reqs, { autoAlpha: 0.48 }, { autoAlpha: 1, duration: 0.36 }, 0.5);
          warm(copyTl);

          const folder = byId("playground-folder");
          const paperBack = byId("playground-paper-back");
          if (folder) {
            const compact = compactQuery.matches;
            const flap = byId("playground-flap");
            const image = byId("playground-image");
            const previewLabel = byId("playground-preview-label");
            const stationTitle = byId("playground-station-title");
            const stations = byIds([
              "playground-station-1",
              "playground-station-2",
              "playground-station-3",
              "playground-station-4",
              "playground-station-5",
              "playground-station-6",
            ]);

            const folderTl = gsap.timeline({
              defaults: { ease: "none" },
              scrollTrigger: {
                trigger: folder,
                start: "top 92%",
                end: "bottom 20%",
                scrub: SCRUB,
                invalidateOnRefresh: true,
              },
            });

            // Paper backing moves independently from the framed image & station links.
            if (paperBack) {
              folderTl.fromTo(
                paperBack,
                {
                  autoAlpha: 0.5,
                  y: compact ? 22 : 34,
                  scale: 0.976,
                  transformOrigin: "50% 85%",
                },
                {
                  autoAlpha: 1,
                  y: 0,
                  scale: 1,
                  duration: 0.44,
                  ease: PAPER_EASE_NAME,
                },
                0,
              );
              if (!compact) {
                folderTl.to(paperBack, { y: -8, duration: 0.52 }, 0.48);
              }
            }
            if (flap) {
              folderTl.fromTo(flap, { y: 10, scaleY: 0.84, transformOrigin: "50% 100%" }, { y: 0, scaleY: 1, duration: 0.38 }, 0.06);
            }
            if (image) {
              folderTl.fromTo(image, { scale: 1.07, yPercent: -3 }, { scale: 1, yPercent: 3, duration: 1 }, 0);
            }
            if (previewLabel) {
              folderTl.fromTo(previewLabel, { autoAlpha: 0.5, x: -6 }, { autoAlpha: 1, x: 0, duration: 0.28 }, 0.22);
            }
            if (stationTitle) {
              folderTl.fromTo(stationTitle, { autoAlpha: 0.5 }, { autoAlpha: 1, duration: 0.24 }, 0.24);
            }
            stations.forEach((station, idx) => {
              folderTl.fromTo(
                station,
                { autoAlpha: 0.55 },
                { autoAlpha: 1, duration: 0.22, ease: "power1.out" },
                0.24 + idx * 0.035,
              );
            });
            warm(folderTl);
          }
        }

        /* ── 5. Company Record: independent paper backing + ledger typography ── */
        const company = byId("company-section");
        if (company) {
          const sheet = byId("company-sheet");
          const paperBack = byId("company-paper-back");
          if (sheet) {
            const tl = gsap.timeline({
              defaults: { ease: "none" },
              scrollTrigger: {
                trigger: sheet,
                start: "top 92%",
                end: "top 44%",
                scrub: SCRUB,
                invalidateOnRefresh: true,
              },
            });
            if (paperBack) {
              tl.fromTo(
                paperBack,
                { autoAlpha: 0.52, y: 28, scale: 0.988, transformOrigin: "50% 90%" },
                { autoAlpha: 1, y: 0, scale: 1, duration: 0.52, ease: PAPER_EASE_NAME },
                0,
              );
            }
            addHeadingPhase(tl, {
              index: "company-index",
              title: "company-title",
              copy: ["company-p-1", "company-p-2", "company-p-3"],
            });
            for (let i = 1; i <= 9; i += 1) {
              const row = byId(`company-fact-${i}`);
              if (row) {
                tl.fromTo(
                  row,
                  { autoAlpha: 0.48, x: -8 },
                  { autoAlpha: 1, x: 0, duration: 0.34, ease: "power1.out" },
                  0.16 + (i - 1) * 0.065,
                );
              }
            }
            warm(tl);
          }
        }

        /* ── 6. Contact: independent red-edged paper backing + paths ─────── */
        const contact = byId("contact-section");
        if (contact) {
          const sheet = byId("contact-sheet");
          const paperBack = byId("contact-paper-back");
          if (sheet) {
            const tl = gsap.timeline({
              defaults: { ease: "none" },
              scrollTrigger: {
                trigger: sheet,
                start: "top 92%",
                end: "top 52%",
                scrub: SCRUB,
                invalidateOnRefresh: true,
              },
            });
            if (paperBack) {
              tl.fromTo(
                paperBack,
                { autoAlpha: 0.52, y: 28, scale: 0.988, transformOrigin: "50% 90%" },
                { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: PAPER_EASE_NAME },
                0,
              );
            }
            addHeadingPhase(tl, {
              index: "contact-index",
              title: "contact-title",
              copy: ["contact-lead"],
            });
            const rule = byId("contact-rule");
            if (rule) {
              tl.fromTo(rule, { scaleX: 0, transformOrigin: "left center" }, { scaleX: 1, duration: 0.36, ease: "power2.out" }, 0.22);
            }
            [1, 2, 3].forEach((n, idx) => {
              const path = byId(`contact-path-${n}`);
              if (path) {
                tl.fromTo(
                  path,
                  { autoAlpha: 0.52 },
                  { autoAlpha: 1, duration: 0.34, ease: "power1.out" },
                  0.2 + idx * 0.09,
                );
              }
            });
            const email = byId("contact-email");
            if (email) {
              tl.fromTo(email, { autoAlpha: 0.55 }, { autoAlpha: 1, duration: 0.32 }, 0.5);
            }
            warm(tl);
          }
        }

        /* ── 7. Footer: quiet tagline settle only (links stay static) ─────── */
        const footerTagline = byId("footer-tagline");
        if (footerTagline) {
          const footerTl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: byId("footer-section") ?? footerTagline,
              start: "top 96%",
              end: "bottom bottom",
              scrub: SCRUB,
              invalidateOnRefresh: true,
            },
          });
          footerTl.fromTo(footerTagline, { autoAlpha: 0.55, y: 8 }, { autoAlpha: 1, y: 0, duration: 1 });
          warm(footerTl);
        }

        const finishIntro = () => {
          if (intro && intro.timeScale() < 2.5) intro.timeScale(2.5);
          window.removeEventListener("scroll", finishIntro);
        };
        stopIntro = () => window.removeEventListener("scroll", finishIntro);
        window.addEventListener("scroll", finishIntro, { passive: true, once: true });
        focusDuringIntro = finishIntro;
        home.addEventListener("focusin", finishIntro);
      }, home);

      void document.fonts.ready.then(() => {
        if (context) ScrollTrigger.refresh();
      });
      loadResync = () => {
        if (context) ScrollTrigger.refresh();
      };
      if (document.readyState === "complete") {
        requestAnimationFrame(loadResync);
      } else {
        window.addEventListener("load", loadResync);
      }
      loadResyncTimer = window.setTimeout(loadResync, 350);
    }

    build();
    reducedQuery.addEventListener("change", build);
    compactQuery.addEventListener("change", build);

    return () => {
      reducedQuery.removeEventListener("change", build);
      compactQuery.removeEventListener("change", build);
      if (loadResync) window.removeEventListener("load", loadResync);
      if (loadResyncTimer !== undefined) window.clearTimeout(loadResyncTimer);
      stopIntro?.();
      if (focusDuringIntro) home.removeEventListener("focusin", focusDuringIntro);
      reducedObserver?.disconnect();
      context?.revert();
      if (home.dataset.motion) delete home.dataset.motion;
      home.querySelectorAll("[data-settled]").forEach((element) => element.removeAttribute("data-settled"));
    };
  }, [targetId]);

  return null;
}
