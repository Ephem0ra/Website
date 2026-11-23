/* One reveal physics for both journeys (motion.md §3): a single house curve,
   one duration family per element type, one start, one toggleActions.
   page.tsx and ProductWorld.tsx call revealAll(); the hero word-fold stays a
   special case in page.tsx (motion.md §3 closing note).

   Kept out of the two component files on purpose: journey.ts must stay a
   gsap-free store, and a cross-import between the components would drag the
   three.js bundle into the other route's graph. */

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CustomEase } from "gsap/CustomEase";
import { journey } from "./journey";

/* The house curve — cubic-bezier(.22,.61,.36,1) as a real GSAP ease
   (Art-Dir §1.1/§6: every ease is the house curve, no approximations). */
export const HOUSE_PATH = "M0,0 C.22,.61 .36,1 1,1";

let houseRegistered = false;
export function registerHouse() {
  if (houseRegistered) return;
  gsap.registerPlugin(ScrollTrigger, CustomEase);
  CustomEase.create("house", HOUSE_PATH);
  houseRegistered = true;
}

/* motion.md §3 table: [data-reveal data-kind="headline|panel|card|image"].
   Omit data-kind for the core panel values (y 44, 0.7 s). */
export const REVEAL = {
  headline: { y: 40, d: 0.8, start: "top 82%" },
  panel: { y: 44, d: 0.7, start: "top 82%" },
  card: { y: 36, d: 0.6, start: "top 85%" },
  image: { y: 28, d: 0.6, start: "top 85%" },
} as const;

type RevealKind = keyof typeof REVEAL;

export function reveal(el: HTMLElement) {
  const kind = (el.dataset.kind ?? "panel") as RevealKind;
  const r = REVEAL[kind] ?? REVEAL.panel;
  // reduced-motion: statically visible, never translated (Art-Dir §7 P4)
  if (journey.reduced) { gsap.set(el, { autoAlpha: 1, y: 0 }); return; }
  gsap.fromTo(
    el,
    { autoAlpha: 0, y: r.y },
    {
      autoAlpha: 1, y: 0, duration: r.d, ease: "house",
      scrollTrigger: { trigger: el, start: r.start, toggleActions: "play none none reverse" },
    }
  );
}

export function revealAll(scope?: HTMLElement | Window | null) {
  const els = scope
    ? gsap.utils.toArray<HTMLElement>("[data-reveal]", scope as HTMLElement)
    : gsap.utils.toArray<HTMLElement>("[data-reveal]");
  els.forEach(reveal);
}
