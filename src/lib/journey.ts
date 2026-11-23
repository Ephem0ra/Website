/* The scroll contract between the DOM journey (GSAP ScrollTrigger) and the
   R3F world (useFrame). One mutable object, no store library needed.
   `t` is the continuous stop index over the 3D journey: 0 .. STOPS.length-1.
   GSAP writes it on scroll; the camera rig and product forms read it per frame. */

export const STOPS = [
  "hero", "vision", "cell", "ephe", "omega", "skyline", "proofgate", "enterprise", "thread",
] as const;
export type StopId = (typeof STOPS)[number];

/* DOM-side sections of the journey (ux.md A1): twelve scroll sections drive the
   bar, the zone chip and the closure. The 3D camera still travels STOPS only —
   t = progress * (SECTIONS.length - 1) clamped to STOPS.length - 1 (A3), so
   after thread the camera holds while family/company/contact scroll on. */
export const SECTIONS = [
  "hero", "vision", "cell", "ephe", "omega", "skyline", "proofgate", "enterprise",
  "thread", "family", "company", "contact",
] as const;
export type SectionId = (typeof SECTIONS)[number];

/* World units between zone centres along +X. The camera travels laterally
   through a long curved paper cyclorama, one product zone per stop. */
export const SPACING = 16;
export const zoneX = (i: number) => i * SPACING;
export const stopIndex = (id: StopId) => STOPS.indexOf(id);

export const journey = {
  t: 0,            // continuous stop index (smoothed by the reader)
  entered: false,  // cover dismissed
  ready: false,    // world assets loaded
  reduced: false,  // prefers-reduced-motion
};