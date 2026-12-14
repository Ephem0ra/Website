"use client";

/* THE FUTURE OF TECHNOLOGY — AI & QUANTUM COMPUTING
   React shell: mounts the three.js engine into a full-bleed container and
   renders the premium minimal interface (spec section 8):
   - project title (top left), camera presets (top right)
   - legend for the three areas
   - timeline: play/pause, restart, scrubber with phase milestones,
     day counter, current phase
   - info panel for picked objects

   The engine is created in an effect (client-only), torn down cleanly on
   unmount (StrictMode-safe). UI panels use solid translucent darks — no
   backdrop blur, so the overlay never taxes the compositor (house lesson
   from the Safari scroll audit). */

import { useEffect, useRef, useState } from "react";
import {
  createEngine,
  type Engine,
  type EngineState,
} from "./engine";
import { PHASES } from "./timeline";
import styles from "./diorama.module.css";

interface PickInfo {
  title: string;
  body: string;
}

const PRESET_BUTTONS: Array<{ id: "overview" | "datacenter" | "neural" | "qlab"; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "datacenter", label: "Data Center" },
  { id: "neural", label: "Neural Network" },
  { id: "qlab", label: "Q-Lab" },
];

export default function Diorama() {
  const holder = useRef<HTMLDivElement>(null);
  const engine = useRef<Engine | null>(null);
  const slider = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<EngineState>({
    t: 0, day: 0, phaseId: 1, mode: "build", playing: true, ready: false,
  });
  const [fatal, setFatal] = useState<string | null>(null);
  const [info, setInfo] = useState<PickInfo | null>(null);
  const [preset, setPreset] = useState<string>("overview");

  useEffect(() => {
    if (!holder.current) return;
    const reduced =
      typeof matchMedia === "function" &&
      matchMedia("(prefers-reduced-motion: reduce)").matches;
    let e: Engine | null = null;
    try {
      e = createEngine(holder.current, { reduced });
    } catch (err) {
      /* WebGL unavailable: leave a clean note instead of a blank page. */
      const msg = String(err).slice(0, 200);
      queueMicrotask(() => setFatal(msg));
      return;
    }
    engine.current = e;
    /* Dev-only QA probe (Playwright): live renderer stats + presets. */
    if (process.env.NODE_ENV !== "production") {
      (window as unknown as { __diorama?: Engine }).__diorama = e;
    }
    e.onState((s) => {
      setState({ ...s, ready: true });
      if (slider.current) slider.current.value = String(s.t);
    });
    e.onPick((p) => setInfo(p));
    return () => {
      e?.dispose();
      engine.current = null;
    };
  }, []);

  const ready = state.ready;
  const phase = PHASES.find((p) => p.id === state.phaseId) ?? PHASES[0];

  return (
    <div className={styles.root}>
      <div ref={holder} className={styles.stage3d} aria-label="Interactive 3D diorama: the evolution of an artificial intelligence on the main platform, with the Q-LAB quantum computing miniature floating beside it" />
      {fatal ? (
        <div className={styles.fatal}>
          This experience needs WebGL. {fatal}
        </div>
      ) : null}

      {/* Project title */}
      <header className={styles.titleBox}>
        <p className={styles.kicker}>EPHEMØRA · Interactive Diorama</p>
        <h1 className={styles.title}>The Evolution of Artificial Intelligence</h1>
        <p className={styles.subtitle}>From an empty site to a working AI — with Q-LAB, the birth of a quantum computer, floating beside it</p>
      </header>

      {/* Camera presets */}
      <nav className={styles.presets} aria-label="Camera positions">
        {PRESET_BUTTONS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`${styles.presetBtn} ${preset === p.id ? styles.presetOn : ""}`}
            disabled={!ready}
            onClick={() => {
              setPreset(p.id);
              engine.current?.setPreset(p.id);
            }}
          >
            {p.label}
          </button>
        ))}
      </nav>

      {/* Center play cue: only at the start — pausing mid-way is inspecting,
           not an invitation; the footer button keeps working everywhere. */}
      {!state.playing && ready && state.t < 0.5 ? (
        <button
          type="button"
          className={styles.playCue}
          onClick={() => engine.current?.setPlaying(true)}
        >
          <b aria-hidden="true">▶</b>
          <span>Play the time-lapse</span>
        </button>
      ) : null}

      {/* Info panel */}
      {info ? (
        <aside className={styles.infoPanel}>
          <button
            type="button"
            className={styles.infoClose}
            aria-label="Close info panel"
            onClick={() => setInfo(null)}
          >
            ×
          </button>
          <h2>{info.title}</h2>
          <p>{info.body}</p>
        </aside>
      ) : null}

      {/* Timeline + controls */}
      <footer className={styles.controls}>
        <div className={styles.btnRow}>
          <button
            type="button"
            className={styles.ctl}
            disabled={!ready}
            aria-label={state.playing ? "Pause the construction time-lapse" : "Play the construction time-lapse"}
            onClick={() => engine.current?.setPlaying(!state.playing)}
          >
            {state.playing ? "❙❙" : "▶"}
          </button>
          <button
            type="button"
            className={styles.ctl}
            disabled={!ready}
            aria-label="Restart the construction time-lapse"
            onClick={() => {
              setPreset("overview");
              engine.current?.restart();
            }}
          >
            ⟲
          </button>
          <div className={styles.track}>
            <input
              ref={slider}
              className={styles.slider}
              type="range"
              min={0}
              max={60}
              step={0.1}
              defaultValue={0}
              disabled={!ready}
              aria-label="Scrub the construction timeline"
              onChange={(ev) => {
                const v = Number(ev.target.value);
                setState((s) => ({ ...s, t: v }));
                engine.current?.seek(v);
              }}
            />
            <div className={styles.ticks} aria-hidden="true">
              {PHASES.map((p) => (
                <i key={p.id} className={styles.tick} style={{ left: `${(p.start / 60) * 100}%` }} title={p.name} />
              ))}
            </div>
          </div>
          <div className={styles.readout}>
            <span className={styles.day}>DAY {String(state.day).padStart(3, "0")}<em>/180</em></span>
            <span className={styles.phaseName}>
              {state.mode === "rewind" ? "⟲ rewinding" : `PHASE ${phase.id} · ${phase.name}`}
            </span>
          </div>
        </div>
        <p className={styles.hint}>
          Drag to orbit · scroll to zoom · right-drag or two fingers to pan · double-click an object to focus · the time-lapse only moves when you play or scrub
        </p>
      </footer>
    </div>
  );
}
