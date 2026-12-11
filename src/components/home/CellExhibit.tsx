"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import styles from "./CellExhibit.module.css";

/* Illustration island for the Cell exhibit on the home register. The whole
   sequence is a drawn metaphor: the vault closes, an illustrative run line is
   marked, a forbidden file access is stopped at the red boundary, and a paper
   receipt slides out. Nothing here executes code; the receipt links to the
   verified evidence on the canonical detail page (/world/cell#proof). */

type Phase = "idle" | "closing" | "marked" | "stopped" | "receipt";

const STEP_MS: Record<"closing" | "marked" | "stopped", number> = {
  closing: 620,
  marked: 520,
  stopped: 240,
};

const ANNOUNCEMENTS: Record<Phase, string> = {
  idle: "",
  closing: "Vault closing.",
  marked: "Illustrative run line marked.",
  stopped: "File access stopped at the red boundary.",
  receipt: "Paper receipt issued. Read the verified evidence on the Cell page.",
};

function subscribeReducedMotion(onStoreChange: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", onStoreChange);
  return () => mq.removeEventListener("change", onStoreChange);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

export function CellExhibit() {
  const [phase, setPhase] = useState<Phase>("idle");
  const reduced = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );
  const runningRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const play = useCallback(() => {
    if (runningRef.current) return;
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current = [];
    if (reduced) {
      setPhase("receipt");
      return;
    }
    runningRef.current = true;
    setPhase("closing");
    let at = STEP_MS.closing;
    timersRef.current.push(window.setTimeout(() => setPhase("marked"), at));
    at += STEP_MS.marked;
    timersRef.current.push(window.setTimeout(() => setPhase("stopped"), at));
    at += STEP_MS.stopped;
    timersRef.current.push(
      window.setTimeout(() => {
        setPhase("receipt");
        runningRef.current = false;
      }, at),
    );
  }, [reduced]);

  const running = phase === "closing" || phase === "marked" || phase === "stopped";

  return (
    <div className={styles.exhibit} data-phase={phase}>
      <div className={styles.vault} aria-hidden="true">
        <span className={styles.ticks} />
        <span className={styles.idleLabel}>guest code enters · limits fixed before the run</span>
        <span className={styles.door} data-side="left" />
        <span className={styles.door} data-side="right" />
        <span className={styles.runLine}>
          <code>cell run · wasm sample --limit 64MiB --time 2s</code>
          <i className={styles.runMark} />
        </span>
        <span className={styles.fileLine}>
          <code>open ../secrets.env</code>
          <i className={styles.fileStrike} />
        </span>
        <span className={styles.boundary}>
          <b className={styles.boundaryRule} />
          <em>boundary</em>
        </span>
      </div>

      <div className={styles.receipt}>
        <span className={styles.receiptSeal} aria-hidden="true" />
        <strong>exit 0</strong>
        <span>boundary held · output recorded</span>
        <Link className={styles.receiptLink} href="/world/cell#proof">
          Read the verified evidence <span aria-hidden="true">↗</span>
        </Link>
      </div>

      <div className={styles.controls}>
        <button
          type="button"
          className={styles.play}
          onClick={play}
          aria-disabled={running || undefined}
          data-running={running ? "true" : "false"}
        >
          {phase === "idle" ? "Show the boundary run" : running ? "Running…" : "Replay the run"}
        </button>
        <p className={styles.caption}>Illustration only — no code runs in your browser.</p>
      </div>
      <p className={styles.live} aria-live="polite">{ANNOUNCEMENTS[phase]}</p>
    </div>
  );
}
