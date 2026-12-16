"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent,
  type MouseEventHandler,
  type ReactNode,
} from "react";
import Link from "next/link";
import { flushSync } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";

type WorldTransitionContextValue = {
  goToWorld: (
    href: string,
    world: string,
    opts?: { portal?: boolean; origin?: { x: number; y: number } },
  ) => void;
};

/* Exported for PortalLink (homepage/product pages). The provider itself is
   mounted at template level (Teil II, step 11), so every route can portal. */
export const WorldTransitionContext = createContext<WorldTransitionContextValue | null>(null);

/* The provider remounts with the app template whenever the first route segment
   changes (/, /world/*, /playground). Carry the hand-off in module state so the
   new instance can open the sheet it just covered. Portal transitions
   additionally carry the ring origin (click point), the direction and — on the
   way back to the map — the fold-anchor section id. */
type PendingReveal = {
  from: string;
  world: string;
  mode?: "portal";
  dir?: "forward" | "back";
  origin?: { x: number; y: number };
  anchor?: string | null;
};
let pendingReveal: PendingReveal | null = null;

/* One-shot fold anchor for the return portal (step 14): the arriving homepage
   reads this and lands with the product's region crease in view. The provider
   applies it before paint; TrustHomeScripts re-applies it once fonts settle
   (section tops may shift when webfonts swap) and then clears it. */
export const FOLD_ANCHOR_OFFSET = 0.58; /* anchorAt(): sectionTop − 0.58·innerHeight */
/* Der Knick ruht knapp unter der Oberkante (~8 % der Viewport-Höhe). Damit ist
   die Bahn beim Ankommen praktisch ganz geöffnet (f ≈ 0.9, Region-Drucke über
   der printReveal-Schwelle) und die Ankunft zeigt die Produktregion statt einer
   leeren Papierbahn — bei 0.3 landete der Blick am Deckel-Ende und die Karte
   blieb unsichtbar. */
export const FOLD_ANCHOR_LIFT = 0.08;
export const FOLD_ANCHOR_MAX_AGE_MS = 4000;

function foldAnchorScrollY(sectionId: string): number | null {
  const el = document.getElementById(sectionId);
  if (!el) return null;
  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const at = el.getBoundingClientRect().top + window.scrollY - window.innerHeight * FOLD_ANCHOR_OFFSET;
  return Math.max(0, Math.min(maxScroll, Math.round(at - window.innerHeight * FOLD_ANCHOR_LIFT)));
}

export function consumeFoldAnchor(): { id: string; y: number } | null {
  const w = window as unknown as { __ephemoraFoldAnchor?: { id: string; at: number } };
  const pending = w.__ephemoraFoldAnchor;
  if (!pending) return null;
  const y = foldAnchorScrollY(pending.id);
  if (y === null) return null;
  return { id: pending.id, y };
}

/* Ring geometry helpers: the portal circle must cover the whole viewport from
   its origin before navigation commits (spec P1: "voll deckende Ebene"). */
function coverRadius(x: number, y: number): number {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const far = Math.hypot(Math.max(x, w - x), Math.max(y, h - y));
  return Math.ceil(far + 2);
}

/* Shared arbitration flag. The route sheet in template.tsx reads this so a
   freshly mounted provider (which starts idle) cannot trigger a second reveal
   on top of the one it is already playing. */
const STAMP_KEY = "__ephemoraWorldTransitionAt";

function stampWorldNavigation() {
  (window as unknown as Record<string, number>)[STAMP_KEY] = Date.now();
}

/* Fokussiert ein Ziel auch dann, wenn es nicht von Natur aus fokussierbar ist
   (main ohne tabindex): tabindex="-1" nachrüsten, beim Verlassen wieder
   entfernen — gleiche Vereinbarung wie focusRouteTarget im Template. */
function focusWithFallback(target: HTMLElement | null): void {
  if (!target) return;
  const added = !target.hasAttribute("tabindex");
  if (added) {
    target.setAttribute("tabindex", "-1");
    target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
  }
  target.focus({ preventScroll: true });
}

function focusWorldTarget() {
  const dialog = document.querySelector<HTMLElement>('[role="dialog"][aria-modal="true"]');
  const target = dialog
    ? dialog.querySelector<HTMLElement>(
        'button:not([disabled]):not([aria-hidden="true"]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]',
      ) ?? dialog
    : document.querySelector<HTMLElement>("[data-world-focus]") ?? document.querySelector<HTMLElement>("main");
  focusWithFallback(target);
}

export function worldTransitionRecent(): boolean {
  const at = (window as unknown as Record<string, number | undefined>)[STAMP_KEY];
  return typeof at === "number" && Date.now() - at < 1600;
}

/* Ankunfts-Choreografie (Lehre „ankommen statt Vorhang“): der Schalter
   html[data-arrive] lässt die Helden-Elemente der Zielseite sich DABEI
   drucken, während das Blatt hebt (Produktseiten: product-pages.module.css).
   Wird in Layout-Effekten gesetzt — also vor dem ersten Paint der
   Zielseite — und nach ~1,6 s wieder entfernt. Der harte Seitenaufruf setzt
   den Schalter nicht: kein Doppel-Intro, kein Flash unformatierter Helden.
   Reduced Motion: das CSS gated selbst; wir setzen trotzdem nur hier, wo
   Bewegung ohnehin spielt. */
let arriveTimer: ReturnType<typeof setTimeout> | null = null;
export function markArrivalChoreo(): void {
  const html = document.documentElement;
  html.setAttribute("data-arrive", "");
  if (arriveTimer !== null) clearTimeout(arriveTimer);
  arriveTimer = setTimeout(() => {
    arriveTimer = null;
    html.removeAttribute("data-arrive");
  }, 1600);
}

/* Navigations-Spur für die Pop-Richtung (Browser zurück/vor). Jeder SPA-Push
   trägt sein Ziel ein; ein Pop, dessen Ziel der linke oder rechte Nachbar des
   Zeigers ist, ist zurück bzw. vorwärts. Reine Heuristik — sie entscheidet
   nur die Falz-Richtung des Reveals, nie ob ein Reveal spielt. */
const navTrail: string[] = [];
let navTrailIdx = 0;

/* Scroll-Vertrag der Ankunft (Jury-Anforderung: „keine Ankunft in der Mitte"):
   - Push ohne Anker-Hash → Zielseite beginnt oben.
   - Push mit Anker (Rückportal, Falz-Verankerung) → Anker-Position.
   - History-Pop → die mit dem Eintrag journaled Position (template.tsx).
   Die Flags setzen die Navigationsquellen (template-Klick, Portal), gelesen
   wird beim Commit im Reveal-Effekt des Templates. */
let pushScrollPending = false;

export function markPushScrollPending(top: boolean): void {
  pushScrollPending = top;
}

export function consumePushScrollPending(): boolean {
  const was = pushScrollPending;
  pushScrollPending = false;
  return was;
}

function tidyNavPath(path: string): string {
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

/* Journal der Scrollposition je Spur-Eintrag. history.state eignet sich
   nicht: Next ersetzt den State beim Navigieren mit dem eigenen Objekt und
   wirft fremde Schlüssel weg (Audit Szenario D: Pop landete auf der Position
   der VERLASSENEN Seite). Das Modul-Journal lebt im SPA-Dokument. */
const navTrailScroll: number[] = [];

/* Position des aktuellen Eintrags journalen (throttled vom Template gerufen;
   recordNavPush ruft sie selbst als Sicherheitsnetz beim Verlassen). */
export function journalScrollNow(): void {
  if (navTrailIdx < 0 || navTrailIdx >= navTrailScroll.length) return;
  navTrailScroll[navTrailIdx] = Math.round(window.scrollY);
}

/* Zielposition eines Pops: der Slot, auf den der Spur-Zeiger zeigt (nach
   resolvePopLanding bzw. hashPopScrollTarget). Unbekannt → 0 (oben). */
export function popScrollTarget(): number {
  const y = navTrailScroll[navTrailIdx];
  return typeof y === "number" && Number.isFinite(y) ? Math.max(0, y) : 0;
}

export function recordNavPush(href: string): void {
  let p = href;
  try {
    p = new URL(href, window.location.href).pathname;
  } catch {
    /* relativer Pfad ohne Basis — Rohwert übernehmen */
  }
  const t = tidyNavPath(p);
  /* Idempotenz: Der Template-Seed ruft bei jedem Remount auf — ein Pfad, der
     bereits Spur-Kopf ist (Push schon registriert, Pop-Ziel schon aufgelöst),
     darf die Spur nicht duplizieren und das Journal nicht mit der leftover-
     Position der Vorseite überschreiben. */
  if (navTrail[navTrailIdx] === t) return;
  /* Position des verlassenen Eintrags sichern, bevor der Zeiger wandert. */
  journalScrollNow();
  navTrail.splice(navTrailIdx + 1);
  navTrailScroll.splice(navTrailIdx + 1);
  navTrail.push(t);
  navTrailScroll.push(0); /* neuer Eintrag beginnt oben */
  if (navTrail.length > 32) {
    navTrail.shift();
    navTrailScroll.shift();
  }
  navTrailIdx = navTrail.length - 1;
}

/* Pop-Landung am Commit auflösen — NICHT im popstate-Listener: Next rendert
   die Zielseite in dieser Version, bevor Anwendungspopstates feuern (gemessen),
   der Reveal-Effekt braucht Richtung und Zielposition also vorher.
   null = kein Pop (Push-Landing, bereits als Spur-Kopf registriert). */
export function resolvePopLanding(
  rawPathname: string,
): { direction: "forward" | "back"; scrollY: number } | null {
  let clean = tidyNavPath(rawPathname);
  const hit = (p: string | undefined) => p === clean;
  if (hit(navTrail[navTrailIdx])) return null;
  if (!hit(navTrail[navTrailIdx - 1]) && !hit(navTrail[navTrailIdx + 1])) {
    /* Prod-Pfade tragen den basePath (SITE_BASE-Pfadname); die Spur führt App-Pfade. */
    const stripped = tidyNavPath(clean.replace(/^\/[^/]+/, ""));
    if (hit(navTrail[navTrailIdx - 1]) || hit(navTrail[navTrailIdx + 1])) clean = stripped;
  }
  if (hit(navTrail[navTrailIdx - 1])) {
    navTrailIdx -= 1;
    return { direction: "back", scrollY: popScrollTarget() };
  }
  if (hit(navTrail[navTrailIdx + 1])) {
    navTrailIdx += 1;
    return { direction: "forward", scrollY: popScrollTarget() };
  }
  /* Unbekanntes Ziel (erster Pop ohne Seed, externer Eintrag): als Zurück
     registrieren, damit der darauffolgende Forward-Pop seinen Nachbarn
     findet; Position oben (das Journal kennt den Eintrag nicht). */
  navTrail.splice(navTrailIdx + 1);
  navTrailScroll.splice(navTrailIdx + 1);
  navTrail.push(clean);
  navTrailScroll.push(0);
  if (navTrail.length > 32) {
    navTrail.shift();
    navTrailScroll.shift();
  }
  navTrailIdx = navTrail.length - 1;
  return { direction: "back", scrollY: 0 };
}

/* Reiner Hash-Pop (gleicher Pfad): der Zeiger steht auf dem Hash-Eintrag,
   das Ziel ist der Slot davor. null = kein Hash-Pop. */
export function hashPopScrollTarget(rawPathname: string): number | null {
  const clean = tidyNavPath(rawPathname);
  if (navTrail[navTrailIdx] !== clean || navTrail[navTrailIdx - 1] !== clean) return null;
  navTrailIdx -= 1;
  return popScrollTarget();
}

/* The homepage stylesheet pins `html { scroll-behavior: smooth }`, and CSS
   loaded by a client-navigated route keeps applying afterwards — so that rule
   is live on the product pages too. The browser re-applies its restored
   scroll position several times while an arriving route hydrates and its
   layout settles; with smooth scrolling each of those corrections becomes a
   slow, page-wide animated glide that is fully exposed the moment the route
   sheet lifts (measured: ~14 s of drift on back navigation). During the
   transition hand-off the document is therefore pinned to instant scrolling;
   control is handed back afterwards so in-page anchor links keep their
   smooth feel. */
let scrollCalmTimer: number | null = null;

export function beginScrollCalmWindow(durationMs = 1600): void {
  const html = document.documentElement;
  if (getComputedStyle(html).scrollBehavior !== "smooth") return;
  const previous = html.style.scrollBehavior;
  html.style.scrollBehavior = "auto";
  /* Flush style + layout so the very next programmatic or restored scroll is
     already instant (mirrors Next's own disableSmoothScrollDuringRouteTransition). */
  void html.getClientRects();
  if (scrollCalmTimer !== null) window.clearTimeout(scrollCalmTimer);
  scrollCalmTimer = window.setTimeout(() => {
    scrollCalmTimer = null;
    html.style.scrollBehavior = previous;
  }, durationMs);
}

/* Destination label derived from the route itself. Click navigations set the
   label from the link's `world` prop before the cover plays, but a history
   pop (browser back/forward) reaches the reveal without ever setting one, so
   the sheet would flash the previous route's label. Deriving from the arrived
   pathname covers both paths with one source of truth. */
export function labelForPath(path: string): string {
  const clean = path.length > 1 ? path.replace(/\/+$/, "") : path;
  const slug = clean === "/"
    ? "Ephemora"
    : clean.startsWith("/playground")
      ? "Playground"
      : (clean.split("/").filter(Boolean).pop() ?? "World");
  return slug.charAt(0).toUpperCase() + slug.slice(1);
}

export function useWorldTransition() {
  const transition = useContext(WorldTransitionContext);
  if (!transition) throw new Error("useWorldTransition must be used inside WorldTransitionProvider");
  return transition;
}

export function WorldTransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [phase, setPhase] = useState<"idle" | "cover" | "reveal">("idle");
  const [world, setWorld] = useState("");
  const [routeLeaving, setRouteLeaving] = useState(false);
  const origin = useRef<string | null>(null);
  const navigationRequested = useRef(false);
  const focusPending = useRef(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const closeTimeline = useRef<gsap.core.Timeline | null>(null);
  const revealTimeline = useRef<gsap.core.Timeline | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  /* Aktives Portal dieser Instanz (der Safety-Reveal muss denselben Modus
     weiterspielen); null im Split-Fold-Modus. */
  const portalCtx = useRef<{ origin: { x: number; y: number }; dir: "forward" | "back" } | null>(null);
  /* Portal layers (Teil II): wash = leichte Entsättigung außerhalb des Rings,
     ring = Kupfer-Kante, disc = Papierkreis mit Eck-Folds + Titelkarte,
     flat = Reduced-Motion-Crossfade-Fläche. */
  const washRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const discRef = useRef<HTMLDivElement>(null);
  const foldTrRef = useRef<HTMLSpanElement>(null);
  const foldBlRef = useRef<HTMLSpanElement>(null);
  const slipRef = useRef<HTMLDivElement>(null);
  const flatRef = useRef<HTMLDivElement>(null);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    closeTimeline.current?.kill();
    revealTimeline.current?.kill();
    closeTimeline.current = null;
    revealTimeline.current = null;
  }, []);

  const parts = useCallback(() => {
    const root = overlayRef.current;
    return {
      left: root?.querySelector<HTMLElement>(".world-transition__panel--left") ?? null,
      right: root?.querySelector<HTMLElement>(".world-transition__panel--right") ?? null,
      seam: root?.querySelector<HTMLElement>(".world-transition__seam") ?? null,
      label: root?.querySelector<HTMLElement>(".world-transition__label") ?? null,
      rule: root?.querySelector<HTMLElement>(".world-transition__rule") ?? null,
      seal: root?.querySelector<HTMLElement>(".world-transition__seal") ?? null,
    };
  }, []);

  /* Paper folds shut first, then the ink hairline draws, then the destination
     label and the single wax-red Ø stamp land. Kurzes Cover (Lehre 1:
     „ankommen statt Vorhang“ — ~0,3 s statt 0,4 s; die Ankunft ist der
     interessante Teil, nicht das Zudecken). */
  const animateCover = useCallback((onComplete: () => void) => {
    const { left, right, seam, label, rule, seal } = parts();
    if (!left || !right) {
      onComplete();
      return null;
    }
    const tl = gsap.timeline({ onComplete });
    tl.set(left, { xPercent: -112, skewX: -5 })
      .set(right, { xPercent: 112, skewX: 5 })
      .set(seam, { scaleY: 0, transformOrigin: "center center" })
      .set(label, { opacity: 0, y: 10 })
      .set(rule, { opacity: 0, scaleX: 0, transformOrigin: "left center" })
      .set(seal, { opacity: 0, scale: 0.62, rotation: -22, transformOrigin: "center center" })
      .to(left, { xPercent: 0, skewX: 0, duration: 0.24, ease: "power3.inOut" }, 0)
      .to(right, { xPercent: 0, skewX: 0, duration: 0.24, ease: "power3.inOut" }, 0.015)
      .to(seam, { scaleY: 1, duration: 0.16, ease: "power2.out" }, 0.06)
      .to(label, { opacity: 1, y: 0, duration: 0.16, ease: "power2.out" }, 0.08)
      .to(rule, { opacity: 1, scaleX: 1, duration: 0.16, ease: "power2.out" }, 0.10)
      .to(seal, { opacity: 1, scale: 1, rotation: -8, duration: 0.18, ease: "back.out(1.7)" }, 0.12);
    return tl;
  }, [parts]);

  /* The new page is already behind a fully covering sheet when this runs —
     reset the layers to "covered" so no uncovered frame can paint. */
  const animateReveal = useCallback((onComplete: () => void) => {
    const { left, right, seam, label, rule, seal } = parts();
    if (!left || !right) {
      onComplete();
      return null;
    }
    const tl = gsap.timeline({ onComplete });
    tl.set(left, { xPercent: 0, skewX: 0 })
      .set(right, { xPercent: 0, skewX: 0 })
      .set(seam, { scaleY: 1 })
      .set(label, { opacity: 1, y: 0 })
      .set(rule, { opacity: 1, scaleX: 1 })
      .set(seal, { opacity: 1, scale: 1, rotation: -8 })
      .to([label, seal, rule, seam].filter(Boolean), { opacity: 0, duration: 0.10, ease: "power1.out" }, 0)
      .to(left, { xPercent: -112, skewX: 5, duration: 0.38, ease: "power3.inOut" }, 0.04)
      .to(right, { xPercent: 112, skewX: -5, duration: 0.38, ease: "power3.inOut" }, 0.06);
    return tl;
  }, [parts]);

  /* ---------- Portal (Teil II, P1): „Durch die Faltung" ----------
     Ein Kupfer-Ring drückt sich vom Klickpunkt in das Blatt (clip-path
     circle), zwei gegenüberliegende Ecken knicken ein (Pseudo-Layer,
     transform-only), die Titelkarte des Records kündigt die nächste Seite
     an. Der Rückweg läuft invertiert: der Ring zieht sich auf seinen
     Ursprungspunkt zurück und gibt die Karte am Knick der Produktregion
     frei. Nur clip-path/transform/opacity — kein Layout, keine Reads im
     Tween (P3-12). */

  const setPortalClips = (x: number, y: number, r: number) => {
    ringRef.current?.style.setProperty("clip-path", `circle(${(r + 2.5).toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`);
    discRef.current?.style.setProperty("clip-path", `circle(${r.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px)`);
  };

  const pinFoldStates = (foldTr: SVGElement | HTMLElement | null, foldBl: SVGElement | HTMLElement | null, hidden: boolean) => {
    if (foldTr) gsap.set(foldTr, hidden ? { opacity: 0, x: 34, y: -34 } : { opacity: 1, x: 0, y: 0 });
    if (foldBl) gsap.set(foldBl, hidden ? { opacity: 0, x: -34, y: 34 } : { opacity: 1, x: 0, y: 0 });
  };

  /* Aktiviert die Portal-Ebene und hält die Split-Fold-Ruhezustände inline
     abseits — nur der Timeline-Inhalt tauscht (P4), die Arbitrierung bleibt. */
  const beginPortal = () => {
    const overlay = overlayRef.current;
    if (overlay) overlay.dataset.portal = "on";
    const { left, right, seam, label } = parts();
    if (left) gsap.set(left, { xPercent: -112, skewX: -5 });
    if (right) gsap.set(right, { xPercent: 112, skewX: 5 });
    if (seam) gsap.set(seam, { scaleY: 0 });
    if (label) gsap.set(label, { opacity: 0, y: 8 });
  };

  const endPortal = () => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    /* Reihenfolge ist entscheidend: setPhase("idle") rendert erst im nächsten
       React-Frame. Solange würde der sichtbare Container (Kinder längst auf
       Opacity 0) seinen Carbon-Grund zeigen — exakt ein gemalter Schwarzblitz
       auf langsam gerasterten Viewports (mobil). Deshalb die Bühne synchron
       verstecken, erst danach data-portal lösen. */
    overlay.dataset.phase = "idle";
    delete overlay.dataset.portal;
  };

  const portalCoverForward = useCallback((origin: { x: number; y: number }, onComplete: () => void) => {
    const R = coverRadius(origin.x, origin.y);
    const proxy = { r: 0 };
    setPortalClips(origin.x, origin.y, 0);
    gsap.set(washRef.current, { opacity: 0 });
    gsap.set(ringRef.current, { opacity: 1 });
    gsap.set(discRef.current, { opacity: 1 });
    gsap.set(slipRef.current, { opacity: 0, y: 12 });
    pinFoldStates(foldTrRef.current, foldBlRef.current, true);
    const tl = gsap.timeline({ onComplete });
    tl.to(proxy, { r: R, duration: 0.30, ease: "power2.in", onUpdate: () => setPortalClips(origin.x, origin.y, proxy.r) }, 0)
      .to(washRef.current, { opacity: 1, duration: 0.12, ease: "power1.out" }, 0)
      .to(foldTrRef.current, { opacity: 1, x: 0, y: 0, duration: 0.18, ease: "power2.out" }, 0.06)
      .to(foldBlRef.current, { opacity: 1, x: 0, y: 0, duration: 0.18, ease: "power2.out" }, 0.10)
      .to(slipRef.current, { opacity: 1, y: 0, duration: 0.16, ease: "power2.out" }, 0.10);
    return tl;
  }, []);

  const portalCoverBack = useCallback((origin: { x: number; y: number }, onComplete: () => void) => {
    const R = coverRadius(origin.x, origin.y);
    /* 1.12·R statt 1.45·R: die Kante bleibt voll deckend, aber die Kontraktion
       wird an den Ecken lesbar, statt 0.3 s lang Unsichtbarkeit zu tweenen. */
    const proxy = { r: R * 1.12 };
    setPortalClips(origin.x, origin.y, proxy.r);
    gsap.set(washRef.current, { opacity: 1 });
    gsap.set(ringRef.current, { opacity: 1 });
    gsap.set(discRef.current, { opacity: 1 });
    gsap.set(slipRef.current, { opacity: 0, y: 12 });
    pinFoldStates(foldTrRef.current, foldBlRef.current, true);
    const tl = gsap.timeline({ onComplete });
    tl.to(proxy, { r: R, duration: 0.30, ease: "power2.inOut", onUpdate: () => setPortalClips(origin.x, origin.y, proxy.r) }, 0)
      .to(foldTrRef.current, { opacity: 1, x: 0, y: 0, duration: 0.18, ease: "power2.out" }, 0.08)
      .to(foldBlRef.current, { opacity: 1, x: 0, y: 0, duration: 0.18, ease: "power2.out" }, 0.11)
      .to(slipRef.current, { opacity: 1, y: 0, duration: 0.16, ease: "power2.out" }, 0.12);
    return tl;
  }, []);

  const portalReveal = useCallback((origin: { x: number; y: number }, dir: "forward" | "back", onComplete: () => void) => {
    const R = coverRadius(origin.x, origin.y);
    const tl = gsap.timeline({ onComplete });
    if (dir === "forward") {
      /* Der Ring wächst über das Blickfeld hinaus, das Papier löst sich in
         der angekommenen Seite auf (P1 Reveal). Der Kupfer-Ring verlischt
         DABEI unter der noch deckenden Papierfläche — sonst bleibt seine
         voll deckende Fläche als Kupfer-Wand stehen und die Seite poppt
         erst beim Unmount der Portal-Ebene hart herein. */
      const proxy = { r: R };
      setPortalClips(origin.x, origin.y, R);
      gsap.set(washRef.current, { opacity: 1 });
      gsap.set(slipRef.current, { opacity: 1, y: 0 });
      pinFoldStates(foldTrRef.current, foldBlRef.current, false);
      tl.to(slipRef.current, { opacity: 0, duration: 0.10, ease: "power1.out" }, 0)
        .to(foldTrRef.current, { opacity: 0, x: 34, y: -34, duration: 0.14, ease: "power2.in" }, 0)
        .to(foldBlRef.current, { opacity: 0, x: -34, y: 34, duration: 0.14, ease: "power2.in" }, 0.02)
        .to(proxy, { r: R * 1.45 + 80, duration: 0.40, ease: "power2.out", onUpdate: () => setPortalClips(origin.x, origin.y, proxy.r) }, 0)
        .to(ringRef.current, { opacity: 0, duration: 0.12, ease: "power1.in" }, 0.02)
        .to(washRef.current, { opacity: 0, duration: 0.20, ease: "power1.in" }, 0.10)
        .to(discRef.current, { opacity: 0, duration: 0.24, ease: "power1.out" }, 0.14);
    } else {
      /* Invertiert: der Ring zieht sich auf den Ursprungspunkt zurück. Vor
         dem Öffnen landet das Dokument exakt am Knick der Produktregion —
         Zustand = reine Scroll-Funktion, daher deterministisch (P3-14). */
      const anchorId = (window as unknown as { __ephemoraFoldAnchor?: { id: string; at: number } }).__ephemoraFoldAnchor?.id;
      if (anchorId) {
        const y = foldAnchorScrollY(anchorId);
        if (y !== null) window.scrollTo({ top: y, behavior: "auto" });
      }
      const proxy = { r: R };
      setPortalClips(origin.x, origin.y, R);
      gsap.set(washRef.current, { opacity: 1 });
      gsap.set(slipRef.current, { opacity: 1, y: 0 });
      pinFoldStates(foldTrRef.current, foldBlRef.current, false);
      tl.to(slipRef.current, { opacity: 0, duration: 0.08, ease: "power1.out" }, 0)
        .to(foldTrRef.current, { opacity: 0, x: 34, y: -34, duration: 0.12, ease: "power2.in" }, 0)
        .to(foldBlRef.current, { opacity: 0, x: -34, y: 34, duration: 0.12, ease: "power2.in" }, 0.02)
        .to(proxy, { r: 0, duration: 0.42, ease: "power2.inOut", onUpdate: () => setPortalClips(origin.x, origin.y, proxy.r) }, 0.02)
        .to(washRef.current, { opacity: 0, duration: 0.18, ease: "power1.out" }, 0.24);
    }
    return tl;
  }, []);

  /* Reduced Motion (P1): 150 ms Crossfade auf der Papierfläche — ohne Ring,
     Fold oder Titelkarte; danach steht die Seite (D10). */
  const portalCrossfade = useCallback((phase: "cover" | "reveal", onComplete: () => void) => {
    const tl = gsap.timeline({ onComplete });
    if (phase === "cover") {
      gsap.set(flatRef.current, { opacity: 0 });
      tl.to(flatRef.current, { opacity: 1, duration: 0.15, ease: "linear" });
    } else {
      gsap.set(flatRef.current, { opacity: 1 });
      tl.to(flatRef.current, { opacity: 0, duration: 0.15, ease: "linear" });
    }
    return tl;
  }, []);

  const finalize = useCallback(() => {
    closeTimeline.current = null;
    revealTimeline.current = null;
    timers.current = [];
    portalCtx.current = null;
    endPortal();
    setPhase("idle");
    origin.current = null;
    setWorld("");
  }, []);

  const reveal = useCallback(() => {
    pendingReveal = null;
    clearTimers();
    focusPending.current = true;
    setPhase("reveal");
    const portal = portalCtx.current;
    revealTimeline.current = portal
      ? portalReveal(portal.origin, portal.dir, finalize)
      : animateReveal(finalize);
  }, [animateReveal, clearTimers, finalize, portalReveal]);

  /* Only clear safety timeouts on unmount. Killing timelines here would also
     fire during StrictMode's simulated remount in dev and strand a reveal. */
  useEffect(() => () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  /* Remount case (first route segment changed, e.g. home → product or the
     return portal): the incoming provider starts idle but owns the sheet that
     is still covering the viewport. Open it here — with the same mode that
     covered it. */
  useLayoutEffect(() => {
    const pending = pendingReveal;
    if (!pending || pending.from === pathname || phase !== "idle") return;
    pendingReveal = null;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      /* Reduced back-portal: still land at the region fold, instantly. */
      if (pending.mode === "portal" && pending.dir === "back" && pending.anchor) {
        const y = foldAnchorScrollY(pending.anchor);
        if (y !== null) window.scrollTo({ top: y, behavior: "auto" });
      }
      requestAnimationFrame(focusWorldTarget);
      window.dispatchEvent(new CustomEvent("ephemora:world-transition", { detail: { active: false } }));
      return;
    }
    if (pending.mode === "portal" && pending.origin) {
      // One-shot cross-remount handoff: runs before paint, so the portal
      // opens fully covering and cannot flash the arrived page.
      portalCtx.current = { origin: pending.origin, dir: pending.dir ?? "forward" };
      beginPortal();
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setWorld(pending.world);
      markArrivalChoreo();
      setPhase("reveal");
      revealTimeline.current = portalReveal(pending.origin, pending.dir ?? "forward", () => {
        focusPending.current = true;
        finalize();
      });
      return;
    }
    setWorld(pending.world);
    markArrivalChoreo();
    setPhase("reveal");
    revealTimeline.current = animateReveal(() => {
      focusPending.current = true;
      finalize();
    });
  }, [pathname, phase, animateReveal, finalize, portalReveal]);

  /* Layout effect: run before paint so the destination never flashes bare. */
  useLayoutEffect(() => {
    if (phase === "cover" && origin.current !== null && pathname !== origin.current) {
      markArrivalChoreo();
      reveal();
    }
  }, [pathname, phase, reveal]);

  useEffect(() => {
    if (phase !== "idle" || !focusPending.current) return;
    focusPending.current = false;
    const frame = requestAnimationFrame(() => {
      const dialog = document.querySelector<HTMLElement>('[role="dialog"][aria-modal="true"]');
      if (dialog) {
        const target = dialog.querySelector<HTMLElement>(
          'button:not([disabled]):not([aria-hidden="true"]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]',
        ) ?? dialog;
        focusWithFallback(target);
      } else {
        const main = document.querySelector<HTMLElement>("main");
        const target = main && !main.hasAttribute("inert")
          ? document.querySelector<HTMLElement>("[data-world-focus]") ?? main
          : document.querySelector<HTMLElement>("[data-cover-enter]");
        focusWithFallback(target);
      }
      navigationRequested.current = false;
      window.dispatchEvent(new CustomEvent("ephemora:world-transition", { detail: { active: false } }));
    });
    return () => cancelAnimationFrame(frame);
  }, [phase, pathname]);

  const goToWorld = useCallback((href: string, nextWorld: string, opts?: { portal?: boolean; origin?: { x: number; y: number } }) => {
    if (phase !== "idle" || navigationRequested.current) return;
    clearTimers();

    /* ---------- Portal mode (Teil II, P1) ---------- */
    const portalOrigin = opts?.origin ?? null;
    if (opts?.portal && portalOrigin) {
      const back = !href.startsWith("/world/");
      navigationRequested.current = true;
      stampWorldNavigation();
      recordNavPush(href);
      beginScrollCalmWindow();
      let anchorId: string | null = null;
      if (back) {
        try {
          anchorId = new URL(href, window.location.href).hash.replace(/^#/, "") || null;
        } catch {
          anchorId = null;
        }
        if (anchorId) {
          (window as unknown as { __ephemoraFoldAnchor?: { id: string; at: number } }).__ephemoraFoldAnchor = { id: anchorId, at: Date.now() };
        }
      }
      /* Rückportale mit Anker landen an der Falz-Verankerung; ohne Anker und
         alle Vorwärtsportale beginnen oben. */
      pushScrollPending = back ? anchorId === null : true;
      pendingReveal = {
        from: pathname,
        world: nextWorld,
        mode: "portal",
        dir: back ? "back" : "forward",
        origin: portalOrigin,
        anchor: anchorId,
      };
      portalCtx.current = { origin: portalOrigin, dir: back ? "back" : "forward" };
      focusPending.current = true;
      window.dispatchEvent(new CustomEvent("ephemora:world-transition", { detail: { active: true } }));
      beginPortal();
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) {
        flushSync(() => {
          setWorld(nextWorld);
          setPhase("cover");
        });
        closeTimeline.current = portalCrossfade("cover", () => {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => router.push(href, back ? { scroll: false } : { scroll: true }));
          });
        });
      } else if (back) {
        flushSync(() => {
          setWorld(nextWorld);
          setPhase("cover");
        });
        closeTimeline.current = portalCoverBack(portalOrigin, () => {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => router.push(href, { scroll: false }));
          });
        });
      } else {
        flushSync(() => {
          setWorld(nextWorld);
          setPhase("cover");
        });
        closeTimeline.current = portalCoverForward(portalOrigin, () => {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => router.push(href));
          });
        });
      }
      /* Safety net: if the route never resolves, open the sheet again rather
         than trapping the visitor behind an inert, covered page. */
      timers.current.push(setTimeout(() => {
        if (overlayRef.current?.dataset.phase !== "cover") return;
        reveal();
      }, 2200));
      return;
    }

    const routeSheet = !href.startsWith("/world/")
      ? document.querySelector<HTMLElement>("[data-route-sheet]")
      : null;
    if (!routeSheet) {
      document.querySelectorAll<HTMLElement>("[data-route-sheet]").forEach((sheet) => {
        sheet.style.display = "none";
      });
    }
    navigationRequested.current = true;
    recordNavPush(href);
    focusPending.current = true;
    /* Ankerlose Wechsel beginnen oben; ein Ziel mit Hash scrollt zu seinem
       Ankerelement. */
    pushScrollPending = !href.includes("#");
    if (href.startsWith("/world/")) {
      pendingReveal = { from: pathname, world: nextWorld };
    } else {
      focusPending.current = false;
    }
    if (routeSheet) {
      window.dispatchEvent(new CustomEvent("ephemora:route-sheet-cover", {
        detail: { direction: "back", label: nextWorld },
      }));
    }
    window.dispatchEvent(new CustomEvent("ephemora:world-transition", { detail: { active: true } }));

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      beginScrollCalmWindow();
      router.push(href);
      return;
    }

    if (routeSheet) {
      const label = routeSheet.querySelector<HTMLElement>(".world-transition__route-label");
      const rule = routeSheet.querySelector<HTMLElement>(".world-transition__route-rule");
      const kicker = routeSheet.querySelector<HTMLElement>(".world-transition__route-kicker");
      const seal = routeSheet.querySelector<HTMLElement>(".world-transition__route-seal");
      if (label) label.textContent = nextWorld;
      routeSheet.style.display = "block";
      routeSheet.style.pointerEvents = "auto";
      flushSync(() => {
        setWorld(nextWorld);
        setPhase("cover");
        setRouteLeaving(true);
      });
      gsap.set(routeSheet, {
        scaleY: 1,
        yPercent: 101,
        rotationX: 0,
        opacity: 1,
        transformOrigin: "bottom center",
      });
      gsap.set(label, { opacity: 0, y: 8 });
      gsap.set(rule, { opacity: 0, scaleX: 0, transformOrigin: "left center" });
      if (kicker) gsap.set(kicker, { opacity: 0, y: 6 });
      if (seal) gsap.set(seal, { opacity: 0, scale: 0.62, rotation: -22, transformOrigin: "center center" });
      closeTimeline.current = gsap.timeline({
        onComplete: () => requestAnimationFrame(() => requestAnimationFrame(() => router.push(href))),
      });
      closeTimeline.current
        .to(routeSheet, { yPercent: 0, duration: 0.24, ease: "power3.inOut" }, 0)
        .to(kicker ?? [], { opacity: 1, y: 0, duration: 0.14, ease: "power2.out" }, 0.06)
        .to(label, { opacity: 1, y: 0, duration: 0.16, ease: "power2.out" }, 0.08)
        .to(rule, { opacity: 1, scaleX: 1, duration: 0.16, ease: "power2.out" }, 0.10)
        .to(seal ?? [], { opacity: 1, scale: 1, rotation: -8, duration: 0.18, ease: "back.out(1.7)" }, 0.12);
      timers.current.push(setTimeout(() => {
        if (!routeSheet.isConnected) return;
        closeTimeline.current?.kill();
        closeTimeline.current = gsap.timeline({
          onComplete: () => {
            routeSheet.style.display = "none";
            routeSheet.style.pointerEvents = "none";
            setRouteLeaving(false);
            setPhase("idle");
            navigationRequested.current = false;
            window.dispatchEvent(new CustomEvent("ephemora:world-transition", { detail: { active: false } }));
          },
        }).to(routeSheet, { yPercent: 102, opacity: 0, duration: 0.44, ease: "power3.inOut" });
      }, 2200));
      return;
    }

    /* Product-family changes keep the split-fold treatment. Leaving the
       product world uses the same single paper sheet as the home entry path. */
    if (href.startsWith("/world/")) stampWorldNavigation();
    beginScrollCalmWindow();
    origin.current = pathname;
    flushSync(() => {
      setWorld(nextWorld);
      setPhase("cover");
    });
    closeTimeline.current = animateCover(() => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => router.push(href));
      });
    });
    /* Safety net: if the route never resolves, open the sheet again rather
       than trapping the visitor behind an inert, covered page. */
    timers.current.push(setTimeout(() => {
      if (overlayRef.current?.dataset.phase !== "cover") return;
      reveal();
    }, 2200));
  }, [animateCover, clearTimers, pathname, phase, portalCoverBack, portalCoverForward, portalCrossfade, reveal, router]);

  return (
    <WorldTransitionContext.Provider value={{ goToWorld }}>
      <div className="contents" data-world-phase={phase} inert={phase !== "idle"}>
        {children}
      </div>
      <div ref={overlayRef} className="world-transition" data-phase={routeLeaving ? "idle" : phase} aria-hidden="true">
        {/* Portal layers (Teil II): nur sichtbar, solange data-portal="on"
            steht — der Split-Fold behält seine Ruhe zustände für Produkt-
            familien-Übergänge (P4: nur Timeline-Inhalt getauscht). */}
        <div className="world-transition__portal">
          <div ref={washRef} className="world-transition__wash" />
          <div ref={ringRef} className="world-transition__ring" />
          <div ref={discRef} className="world-transition__disc">
            <span ref={foldTrRef} className="world-transition__foldC world-transition__foldC--tr" />
            <span ref={foldBlRef} className="world-transition__foldC world-transition__foldC--bl" />
            <div ref={slipRef} className="world-transition__slip">
              <span className="world-transition__slipName">{world}</span>
              <span className="world-transition__slipRule" />
              <span className="world-transition__slipMeta">Record · Filed 2026</span>
            </div>
          </div>
          <div ref={flatRef} className="world-transition__flat" />
        </div>
        <div className="world-transition__panel world-transition__panel--left">
          <span className="world-transition__fold" />
        </div>
        <div className="world-transition__panel world-transition__panel--right">
          <span className="world-transition__fold" />
        </div>
        <div className="world-transition__seam" />
        <div className="world-transition__label">
          <span>EPHEMØRA</span>
          <strong>{world}</strong>
          <span className="world-transition__rule" />
          <span className="world-transition__seal" aria-hidden="true">Ø</span>
        </div>
      </div>
      <p className="sr-only" role="status" aria-live="polite">
        {phase === "cover" ? `Opening ${world}` : phase === "reveal" ? `${world || "World"} ready` : ""}
      </p>
    </WorldTransitionContext.Provider>
  );
}

type WorldLinkProps = Omit<ComponentProps<typeof Link>, "href" | "onClick"> & {
  href: string;
  world: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
};

export function WorldLink({ href, world, onClick, ...props }: WorldLinkProps) {
  const transition = useContext(WorldTransitionContext);
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      !transition ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      props.target === "_blank" ||
      props["aria-current"] === "page"
    ) return;
    event.preventDefault();
    transition.goToWorld(href, world);
  };

  return <Link {...props} href={href} onClick={handleClick} />;
}
