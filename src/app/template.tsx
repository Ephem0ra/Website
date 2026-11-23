"use client";
import { useEffect, useRef } from "react";
import gsap from "gsap";

/* Next template re-mounts on every navigation. A sheet of paper folds up and
   away, so each route change feels like a new paper world being revealed. */
export default function Template({ children }: { children: React.ReactNode }) {
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sheet.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.display = "none";
      return;
    }
    gsap.fromTo(
      el,
      { scaleY: 1, opacity: 1 },
      {
        scaleY: 0, opacity: 0, duration: 0.75, ease: "power3.inOut", transformOrigin: "top center",
        onComplete: () => { el.style.display = "none"; },
      }
    );
  }, []);
  return (
    <>
      {children}
      <div
        ref={sheet}
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[60] bg-paper-warm [clip-path:polygon(0_0,100%_0,100%_96%,88%_100%,72%_95%,54%_100%,36%_95%,18%_100%,0_96%)]"
      />
    </>
  );
}