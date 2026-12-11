"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import gsap from "gsap";
import { WorldTransitionProvider, worldTransitionRecent, beginScrollCalmWindow, labelForPath } from "@/components/WorldTransition";

/* Module state survives template remounts (client navigation re-instantiates
   the template but keeps this module alive). It carries the cover→reveal
   hand-off across the route boundary. */
let direction: "forward" | "back" = "forward";
let destinationLabel = "";
let covering = false;
let routeFocusPending = false;
let sheetTimeline: gsap.core.Timeline | null = null;

/* A window flag (not a module flag) survives React StrictMode's double effect
   invocation in dev, so a hard load never plays a reveal on first paint. */
function isFirstBoot(): boolean {
  const w = window as unknown as Record<string, boolean | undefined>;
  if (w.__ephemoraRouteSheetBooted) return false;
  w.__ephemoraRouteSheetBooted = true;
  return true;
}

const tidy = (path: string) => (path.length > 1 ? path.replace(/\/+$/, "") : path);

function focusRouteTarget() {
  const dialog = document.querySelector<HTMLElement>('[role="dialog"][aria-modal="true"]');
  const main = document.querySelector<HTMLElement>("main");
  const target = dialog
    ? dialog.querySelector<HTMLElement>('button:not([disabled]), a[href], [tabindex="0"]') ?? dialog
    : document.querySelector<HTMLElement>("[data-world-focus]") ?? main;
  if (!target || target.hasAttribute("inert")) return;
  const added = !target.hasAttribute("tabindex");
  if (added) target.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
  if (added) target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
}

/** usePathname() is basePath-free; location.pathname is not. Their difference
 *  is the deployed basePath ("/Website" in production builds, "" in dev),
 *  derived rather than hardcoded. */
function basePathFor(currentPath: string): string {
  const locationPath = tidy(window.location.pathname);
  const current = tidy(currentPath);
  if (current === "/") return locationPath === "/" ? "" : locationPath;
  if (locationPath.endsWith(current)) {
    return locationPath.slice(0, locationPath.length - current.length);
  }
  return "";
}

export default function Template({ children }: { children: React.ReactNode }) {
  const sheet = useRef<HTMLDivElement>(null);
  const initialBoot = useRef<boolean | null>(null);
  const pathname = usePathname();
  const router = useRouter();

  /* Universal cover for ordinary <Link> navigation (home → world, home →
     playground, playground → home). Product pages own a provider overlay and
     are deliberately left to WorldTransition. */
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (
        covering ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      /* Portal links (Teil II) own their transition: WorldTransition plays
         the ring portal from the click point, this sheet stays out. */
      if (anchor.closest("[data-portal-link]")) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;
      const raw = anchor.getAttribute("href") ?? "";
      if (!raw || raw.startsWith("#") || /^(mailto:|tel:|javascript:|data:|https?:|\/\/)/i.test(raw)) return;
      /* The WorldTransition provider now lives at template level, so its
         overlay is always in the document; step aside only while it is
         actively covering (cover/reveal). Idle overlays must not silence the
         universal route sheet for ordinary links (product↔product, home↔
         playground keep today's sheet). */
      const worldOverlay = document.querySelector<HTMLElement>(".world-transition");
      if (worldOverlay?.dataset.phase && worldOverlay.dataset.phase !== "idle") return;

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      const samePage = tidy(url.pathname) === tidy(window.location.pathname);
      if (samePage && !url.search) return;

      const base = basePathFor(pathname);
      let dest = url.pathname;
      if (base && (dest === base || dest.startsWith(`${base}/`))) dest = dest.slice(base.length) || "/";
      const target = `${dest}${url.search}${url.hash}`;

      direction = dest === "/" ? "back" : "forward";
      destinationLabel = labelForPath(dest);
      routeFocusPending = true;

      event.preventDefault();
      covering = true;
      /* Any scroll the browser or the router applies around the upcoming
         commit must land instantly, not as a smooth glide. */
      beginScrollCalmWindow();
      window.dispatchEvent(new CustomEvent("ephemora:world-transition", { detail: { active: true } }));

      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced || !sheet.current) {
        covering = false;
        router.push(target);
        return;
      }

      const el = sheet.current;
      const label = el.querySelector<HTMLElement>(".world-transition__route-label");
      const rule = el.querySelector<HTMLElement>(".world-transition__route-rule");
      if (label) label.textContent = destinationLabel;
      el.style.display = "block";
      el.style.pointerEvents = "auto";
      sheetTimeline?.kill();

      gsap.set(el, {
        scaleY: 1,
        yPercent: direction === "back" ? 101 : -101,
        rotationX: 0,
        opacity: 1,
        transformOrigin: direction === "forward" ? "top center" : "bottom center",
      });
      gsap.set(label, { opacity: 0, y: 8 });
      gsap.set(rule, { opacity: 0, scaleX: 0, transformOrigin: "left center" });
      sheetTimeline = gsap.timeline({ onComplete: () => router.push(target) });
      sheetTimeline
        .to(el, { yPercent: 0, duration: 0.34, ease: "power3.inOut" }, 0)
        .to(label, { opacity: 1, y: 0, duration: 0.18, ease: "power2.out" }, 0.10)
        .to(rule, { opacity: 1, scaleX: 1, duration: 0.20, ease: "power2.out" }, 0.14);

      window.setTimeout(() => { covering = false; }, 2200);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [pathname, router]);

  // Native fragment entries lose Next's history state; keep Back/Forward restorable.
  useEffect(() => {
    const onHashClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      const raw = anchor?.getAttribute("href") ?? "";
      if (!anchor || !raw.startsWith("#") || (anchor.target && anchor.target !== "_self")) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname !== window.location.pathname || url.search !== window.location.search) return;
      let id = url.hash.slice(1);
      try { id = decodeURIComponent(id); } catch {}
      const target = id ? document.getElementById(id) : null;
      if (!target) return;

      event.preventDefault();
      const oldURL = window.location.href;
      if (url.hash !== window.location.hash) {
        window.history.pushState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
      }
      target.scrollIntoView({ block: "start", behavior: "auto" });
      const addedTabIndex = !target.hasAttribute("tabindex");
      if (addedTabIndex) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
      if (addedTabIndex) target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
      window.dispatchEvent(new HashChangeEvent("hashchange", { oldURL, newURL: url.href }));
    };
    document.addEventListener("click", onHashClick, true);
    return () => document.removeEventListener("click", onHashClick, true);
  }, []);

  useEffect(() => {
    const onPop = () => {
      direction = "back";
      /* The browser starts restoring the previous scroll position for the
         popped entry right after this handler returns. With the global
         smooth-scroll rule live, that restoration is an animated, seconds-long
         glide — pin it to instant scrolling before it fires. */
      beginScrollCalmWindow();
    };
    const onRouteSheetCover = (event: Event) => {
      const detail = (event as CustomEvent<{ direction?: "forward" | "back"; label?: string }>).detail;
      direction = detail.direction ?? "back";
      destinationLabel = detail.label ?? "Ephemora";
      routeFocusPending = true;
    };
    window.addEventListener("popstate", onPop);
    window.addEventListener("ephemora:route-sheet-cover", onRouteSheetCover);
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("ephemora:route-sheet-cover", onRouteSheetCover);
    };
  }, []);

  /* Reveal: the incoming sheet starts fully covering and leaves in the
     opposite direction to its arrival. Back-navigation lifts the sheet off
     the bottom edge with a slight corner tilt; forward collapses it upward. */
  useLayoutEffect(() => {
    covering = false;
    const el = sheet.current;
    if (!el) return;

    const overlay = document.querySelector<HTMLElement>(".world-transition");
    const providerActive = overlay?.dataset.phase === "cover" || overlay?.dataset.phase === "reveal";
    // StrictMode replays the effect; the first page must not steal keyboard focus.
    initialBoot.current ??= isFirstBoot();
    if (!initialBoot.current) beginScrollCalmWindow();
    const skip =
      initialBoot.current ||
      providerActive ||
      worldTransitionRecent() ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (skip) {
      el.style.display = "none";
      el.style.pointerEvents = "none";
      if (routeFocusPending && !initialBoot.current) {
        routeFocusPending = false;
        requestAnimationFrame(() => {
          focusRouteTarget();
          window.dispatchEvent(new CustomEvent("ephemora:world-transition", { detail: { active: false } }));
        });
      }
      return;
    }

    const label = el.querySelector<HTMLElement>(".world-transition__route-label");
    const rule = el.querySelector<HTMLElement>(".world-transition__route-rule");
    /* History pops arrive here without a click handler having set a label,
       so always derive it from the route that actually landed. */
    destinationLabel = labelForPath(pathname);
    if (label) label.textContent = destinationLabel;
    el.style.display = "block";
    el.style.pointerEvents = "auto";
    sheetTimeline?.kill();
    gsap.set(el, {
      scaleY: 1,
      yPercent: 0,
      rotationX: 0,
      opacity: 1,
      transformOrigin: direction === "forward" ? "top center" : "bottom center",
    });
    gsap.set(label, { opacity: 1, y: 0 });
    gsap.set(rule, { opacity: 1, scaleX: 1 });

    sheetTimeline = gsap.timeline({
      onComplete: () => {
        el.style.display = "none";
        el.style.pointerEvents = "none";
        routeFocusPending = false;
        window.dispatchEvent(new CustomEvent("ephemora:world-transition", { detail: { active: false } }));
        focusRouteTarget();
      },
    });

    if (direction === "forward") {
      sheetTimeline
        .to([label, rule].filter(Boolean), { opacity: 0, y: -8, duration: 0.14, ease: "power2.out" }, 0)
        .to(rule, { scaleX: 0, duration: 0.14, ease: "power2.out" }, 0)
        .to(el, { scaleY: 0, duration: 0.42, ease: "power3.inOut" }, 0.04);
    } else {
      sheetTimeline
        .to([label, rule].filter(Boolean), { opacity: 0, duration: 0.12, ease: "power2.out" }, 0)
        .to(el, { yPercent: 102, rotationX: -3, opacity: 0, duration: 0.44, ease: "power3.inOut" }, 0.04);
    }
    return () => { sheetTimeline?.kill(); };
  }, [pathname]);

  return (
    <WorldTransitionProvider>
      {children}
      <div
        ref={sheet}
        aria-hidden
        data-route-sheet
        style={{ display: "none" }}
        className="world-transition__route-sheet"
      >
        <span className="world-transition__route-mark">
          <span className="world-transition__route-rule" />
          <span className="world-transition__route-label" />
        </span>
      </div>
    </WorldTransitionProvider>
  );
}
