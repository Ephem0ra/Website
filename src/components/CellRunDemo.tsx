'use client';
import { useState, useEffect, useRef } from 'react';
import { evidence } from '@/lib/evidence';
import Link from 'next/link';

const CODE = ['from ephemora_cell import run', 'result = run("examples/hello.wasm",', '           isolated=True, allow=["stdout"])', 'print(result.output)  # hello from inside', '# greedy variant adds the next line:', 'open("/etc/passwd").read()  # not in allowlist'];
const CONSTRAINTS = ['net: none', 'fs: none', 'cpu: 2s', 'mem: 128 MB'];

const PHASES = [
  'Ready. Pick a job and press Run.',
  'Sealed. The code can reach only what you allow.',
  'Running inside the boundary.',
  'blocked: fs.open — not in the allowlist',
  'zero dwell — the sandbox is destroyed. Nothing survives.',
  'Signed record remains. Open the wax seal to verify it.',
];

const panel = 'paper-unfold min-w-0 max-md:max-w-full rounded-[3px] border border-rule/35 bg-paper p-6 shadow-[0_12px_34px_-14px_rgba(21,18,15,0.5)] md:p-9';
const label = 'font-mono text-[11px] uppercase tracking-[0.18em] text-red-ink';

export function CellRunDemo() {
  const [phase, setPhase] = useState(0);
  const [variant, setVariant] = useState<'polite' | 'greedy'>('polite');
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const run = () => {
    clearTimers();
    setPhase(0);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setPhase(5);
      return;
    }
    const schedule = (fn: () => void, ms: number) => {
      timers.current.push(window.setTimeout(fn, ms));
    };
    schedule(() => setPhase(1), 0);
    schedule(() => setPhase(2), 800);
    if (variant === 'greedy') schedule(() => setPhase(3), 1600);
    schedule(() => setPhase(4), 2400);
    schedule(() => setPhase(5), 3200);
  };

  const reset = () => {
    clearTimers();
    setPhase(0);
  };

  return (
    <section className="flex min-h-[60vh] items-center px-6 py-16 md:px-16">
      <div data-reveal className={panel}>
        <h2 className={label}>Watch a run</h2>
        <p className="mt-3 font-mono text-[10px] leading-relaxed text-rule">
          Illustrative run — deterministic animation of a real Cell run. Nothing executes in your browser. The receipt is real and verifiable — open the seal below.
        </p>

        <div className="mt-4 flex gap-2">
          {(['polite', 'greedy'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setVariant(v)}
              aria-pressed={variant === v}
              className={`btn-press inline-flex min-h-[44px] items-center transition-colors duration-200 ease-[cubic-bezier(.22,.61,.36,1)] rounded-[2px] border px-3 font-mono text-[11px] ${
                variant === v ? 'border-carbon bg-carbon text-paper' : 'border-rule/40 text-ink-soft hover:border-carbon'
              }`}
            >
              a {v} job
            </button>
          ))}
        </div>

        <pre className={`mt-4 min-w-0 overflow-x-auto rounded-[3px] bg-carbon p-4 font-mono text-[12px] leading-relaxed text-paper transition-opacity duration-300 ease-[cubic-bezier(.22,.61,.36,1)] max-md:whitespace-pre-wrap max-md:break-all ${phase >= 4 ? 'opacity-40' : ''}`}>
          <code>
            {CODE.map((line, n) => (
              <span
                key={line}
                className={`block transition-colors duration-300 ease-[cubic-bezier(.22,.61,.36,1)] ${phase >= 2 && n === 1 ? 'text-cobalt' : ''} ${phase >= 3 && n === 5 ? 'text-red-ink line-through' : ''}`}
              >
                {line}
              </span>
            ))}
          </code>
        </pre>

        <div className="mt-4 flex flex-wrap gap-2">
          {CONSTRAINTS.map((c) => (
            <span
              key={c}
              className={`rounded-[2px] border border-cobalt/40 px-2 py-1 font-mono text-[10px] text-cobalt transition-opacity duration-300 ease-[cubic-bezier(.22,.61,.36,1)] ${phase >= 1 ? '' : 'opacity-50'}`}
            >
              {c}
            </span>
          ))}
        </div>

        <p className="mt-4 font-mono text-[11px] text-ink-soft" aria-live="polite">
          {PHASES[phase]}
        </p>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={run}
            className="btn-press mt-5 inline-flex min-h-[44px] items-center justify-center rounded-[2px] bg-carbon px-5 py-2.5 text-sm font-semibold text-paper hover:bg-red-ink focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-red-ink"
          >
            Run
          </button>
          <button
            onClick={reset}
            className="btn-press mt-5 inline-flex min-h-[44px] items-center justify-center rounded-[2px] border border-carbon/40 px-5 py-2.5 text-sm font-semibold text-carbon hover:bg-carbon hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-red-ink"
          >
            Reset
          </button>
        </div>

        {phase === 5 && (
          <>
            <pre
              id="proof"
              tabIndex={-1}
              className="mt-4 min-w-0 scroll-mt-24 overflow-x-auto rounded-[3px] bg-carbon p-3 font-mono text-[10px] text-paper outline-none max-md:whitespace-pre-wrap max-md:break-all"
            >
              <code>{(evidence.cell.receipt?.verifyCommand ?? '') + '\n' + 'keyid ephemora-host-2026-11-20'}</code>
            </pre>
            <Link
              href="/world/cell#proof"
              onClick={(e) => {
                // Same-route hash: a client-side <Link> nav does not reliably
                // re-scroll to the anchor, so drive the jump explicitly and keep
                // the href as the no-JS / shareable fallback.
                e.preventDefault();
                const el = document.getElementById('proof');
                if (!el) {
                  window.location.hash = 'proof';
                  return;
                }
                const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
                el.focus();
                // Reflect the target in the URL without triggering a second nav.
                window.history.replaceState(window.history.state, '', '/world/cell#proof');
              }}
              className="btn-press mt-4 inline-block rounded-[2px] border border-carbon/40 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-carbon hover:bg-carbon hover:text-paper"
            >
              Open the wax seal
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
