"use client";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { evidence, type EvidenceRecord } from "@/lib/evidence";

/* A physical wax seal that opens a readable inspector for the product's REAL
   evidence (src/lib/evidence.ts). Everything inside is text: the facts, the
   source sha256, the cryptographically signed run record (Ed25519) with a
   verifiable sha256, and the verify command — no claim is visual-only.

   A11y contract:
   - the seal is a real <button> (aria-label, aria-expanded, aria-controls)
   - the panel is a modal dialog (role, aria-modal, aria-labelledby)
   - focus moves in on open, is trapped while open, and returns to the seal on Esc
   - evidence is readable as text (definition list + <pre> for the receipt)
   - reduced motion: no fold/animation, instant open */

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

function SealSvg() {
  // reuses the Cover wax-seal visual language: displaced red-ink wax, relief
  // ring, debossed Ø. Marked aria-hidden — the accessible name lives on the button.
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-[0_3px_2px_rgba(21,18,15,0.55)]" aria-hidden="true">
      <defs>
        <filter id="stampWaxSeal" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="4" seed="3" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id="stampWaxGrain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="5" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <radialGradient id="stampWaxGrad" cx="42%" cy="38%" r="68%">
          <stop offset="0%" stopColor="#a3281c" />
          <stop offset="70%" stopColor="#8b1e14" />
          <stop offset="100%" stopColor="#6e1810" />
        </radialGradient>
        <clipPath id="stampWaxClip">
          <circle cx="50" cy="50" r="42" />
        </clipPath>
      </defs>
      <circle cx="50" cy="50" r="42" fill="url(#stampWaxGrad)" filter="url(#stampWaxSeal)" />
      <g clipPath="url(#stampWaxClip)">
        <rect width="100" height="100" filter="url(#stampWaxGrain)" opacity="0.12" className="mix-blend-multiply" />
      </g>
      <circle cx="50" cy="50" r="33" fill="none" stroke="#5e140d" strokeWidth="2.5" opacity="0.55" filter="url(#stampWaxSeal)" />
      <ellipse cx="38" cy="33" rx="13" ry="7" fill="#ffffff" opacity="0.16" filter="url(#stampWaxSeal)" />
      <text x="50" y="52" textAnchor="middle" dominantBaseline="central" fontFamily="Fraunces, Georgia, serif" fontSize="34" fill="#5e140d" filter="url(#stampWaxSeal)">
        Ø
      </text>
    </svg>
  );
}

function SourceLine({ source }: { source: EvidenceRecord["source"] }) {
  // Three honest source kinds: local file (path+sha256), remote artifact
  // (url+sha256, re-fetched by the gate) or a private status label (no bytes).
  const linkClass = "link-ink text-red-ink";
  return (
    <li className="font-mono text-[11px] leading-relaxed text-ink-soft break-words">
      {source.label ? (
        <span className="text-carbon">{source.label}</span>
      ) : source.path ? (
        <span className="text-carbon">{source.path}</span>
      ) : source.url ? (
        <a href={source.url} target="_blank" rel="noopener noreferrer" className={linkClass}>
          {source.url}
        </a>
      ) : null}
      {source.sha256 ? (
        <>
          <br />
          sha256{" "}
          <span title={source.sha256}>
            {source.sha256.slice(0, 16)}…{source.sha256.slice(-8)}
          </span>
          {source.date ? <> · {source.date}</> : null}
        </>
      ) : source.date ? (
        <>
          <br />
          {source.date}
        </>
      ) : null}
      {source.path && source.url ? (
        <>
          {" "}·{" "}
          <a href={source.url} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {source.url}
          </a>
        </>
      ) : null}
      {source.repo ? (
        <>
          <br />
          <span className="opacity-80">{source.repo}</span>
        </>
      ) : null}
      {source.note ? (
        <>
          <br />
          <span className="opacity-70">{source.note}</span>
        </>
      ) : null}
    </li>
  );
}

function Inspector({ record, panelId, headingId, onClose }: {
  record: EvidenceRecord;
  panelId: string;
  headingId: string;
  onClose: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  const trap = useCallback((e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key !== "Tab" || !panelRef.current) return;
    const nodes = Array.from(panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (el) => el.offsetParent !== null
    );
    if (nodes.length === 0) {
      e.preventDefault();
      panelRef.current.focus();
      return;
    }
    const first = nodes[0];
    const last = nodes[nodes.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || !panelRef.current.contains(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }, [onClose]);

  // focus the first control on mount; keep Esc/Tab handled here while open
  useEffect(() => {
    const first = panelRef.current?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panelRef.current)?.focus();
    document.addEventListener("keydown", trap, true);
    return () => document.removeEventListener("keydown", trap, true);
  }, [trap]);

  // body-scroll-lock: while the modal is open the background must not scroll.
  // Both html and body are locked (page scroll lives on html/body and, on the
  // subpages, inside <main>; locking the root prevents wheel/touch from moving
  // what is behind the dialog). Prior values are saved and restored on unmount.
  useEffect(() => {
    const { documentElement, body } = document;
    const prevHtml = documentElement.style.overflow;
    const prevBody = body.style.overflow;
    const prevPad = body.style.paddingRight;
    const scrollbar = window.innerWidth - documentElement.clientWidth;
    documentElement.style.overflow = "hidden";
    body.style.overflow = "hidden";
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
    return () => {
      documentElement.style.overflow = prevHtml;
      body.style.overflow = prevBody;
      body.style.paddingRight = prevPad;
    };
  }, []);

  const copyVerify = async () => {
    if (!record.receipt) return;
    try {
      await navigator.clipboard.writeText(record.receipt.verifyCommand);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard blocked — the command is still selectable text
    }
  };

  const kindLabel =
    record.kind === "signed-receipt" ? "Signed receipt"
      : record.kind === "status" ? "Status"
        : record.kind === "measured" ? "Measured"
          : record.kind === "method" ? "Method"
            : "Artifact";

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 sm:p-6">
      <button
        type="button"
        aria-label="Close evidence inspector"
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-carbon/55"
      />
      <div
        ref={panelRef}
        id={panelId}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        tabIndex={-1}
        className="paper-unfold pointer-events-auto relative max-h-[86vh] w-full max-w-2xl overscroll-contain overflow-y-auto rounded-[3px] border border-rule/35 bg-paper p-6 shadow-[0_18px_44px_-16px_rgba(21,18,15,0.65),inset_0_1px_0_rgba(255,252,245,0.7)] md:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-red-ink">
              {record.productId} · {kindLabel} · evidence
            </p>
            <h2 id={headingId} className="mt-2 font-display text-xl font-semibold leading-snug tracking-tight text-carbon md:text-2xl">
              {record.headline}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="btn-press shrink-0 rounded-[2px] border border-carbon/30 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-carbon hover:border-red-ink/50 hover:text-red-ink"
          >
            Esc ✕
          </button>
        </div>

        {record.honestStatus ? (
          <p className="mt-4 rounded-[2px] border border-red-ink/30 bg-paper-shade/40 px-3 py-2 text-sm font-medium text-red-ink">
            {record.honestStatus}
          </p>
        ) : null}

        {record.facts.length > 0 ? (
          <dl className="mt-6 divide-y divide-rule/20 border-y border-rule/20">
            {record.facts.map((f) => (
              <div key={f.label} className="grid gap-1 py-3 sm:grid-cols-[minmax(0,14rem)_1fr] sm:gap-4">
                <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">{f.label}</dt>
                <dd className="text-[15px] leading-relaxed text-carbon">
                  {f.value}
                  {f.condition ? <span className="block text-[13px] text-ink-soft">{f.condition}</span> : null}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}

        <div className="mt-6">
          <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-red-ink">Grounded in</h3>
          <ul className="mt-2 space-y-2">
            <SourceLine source={record.source} />
            {record.sources?.map((s, i) => (
              <SourceLine key={s.path ?? s.url ?? s.label ?? `src-${i}`} source={s} />
            ))}
          </ul>
        </div>

        {record.receipt ? (
          <div className="mt-6">
            <h3 className="font-mono text-[11px] uppercase tracking-[0.18em] text-red-ink">Signed receipt</h3>
            <p className="mt-2 text-[13px] text-ink-soft">{record.receipt.publicKeyHint}</p>
            <pre className="mt-3 max-h-56 overflow-auto rounded-[2px] border border-rule/30 bg-carbon-raised p-3 font-mono text-[11px] leading-relaxed text-paper break-words whitespace-pre-wrap">
              {record.receipt.dsse}
            </pre>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <code className="min-w-0 flex-1 rounded-[2px] border border-rule/30 bg-paper-shade/40 px-3 py-2 font-mono text-[12px] text-carbon break-all">
                {record.receipt.verifyCommand}
              </code>
              <button
                type="button"
                onClick={copyVerify}
                className="btn-press rounded-[2px] border border-carbon/40 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.16em] text-carbon hover:border-red-ink/50 hover:text-red-ink"
              >
                {copied ? "Copied" : "Copy command"}
              </button>
            </div>
            <p className="mt-2 text-[12px] leading-relaxed text-ink-soft">
              Verify it yourself: download the <a className="underline underline-offset-2 hover:text-red-ink" href="/evidence/cell/cell-receipt.json" download>receipt</a> and the <a className="underline underline-offset-2 hover:text-red-ink" href="/evidence/cell/cell-receipt.pub" download>public key</a>, then run the command locally.
            </p>
          </div>
        ) : null}

        <p className="mt-6 font-mono text-[10px] uppercase tracking-[0.16em] text-ink-soft">
          Evidence reparseable — every sha256 is re-verified by the G2 gate (local file or fetched remote artifact); private sources are labelled, never hashed.
        </p>
        {/* visually hidden live region for the copy announcement */}
        <span aria-live="polite" className="sr-only">{copied ? "Verify command copied" : ""}</span>
      </div>
    </div>
  );
}

export function EvidenceStamp({ productId }: { productId: string }) {
  const record = evidence[productId];
  const [open, setOpen] = useState(false);
  const sealRef = useRef<HTMLButtonElement>(null);
  const uid = useId().replace(/[:]/g, "");
  const panelId = `evidence-panel-${uid}`;
  const headingId = `evidence-heading-${uid}`;

  const close = useCallback(() => {
    setOpen(false);
    // return focus to the seal that opened the inspector
    requestAnimationFrame(() => sealRef.current?.focus());
  }, []);

  // Keyboard access for the WebGL canvas on this subpage. The <Canvas> lives in
  // the locked Experience/FocusCamera tree, so we reach its DOM element here —
  // this component mounts on every subpage regardless of pointer/reduced-motion
  // (unlike Cursor), so the canvas is reachable by keyboard for all users.
  useEffect(() => {
    let tries = 0;
    let raf = 0;
    const label = `3D paper world for ${productId}. Arrow keys look around.`;
    const apply = () => {
      const canvas = document.querySelector("canvas");
      if (!canvas) {
        if (tries++ < 20) raf = requestAnimationFrame(apply);
        return;
      }
      if (canvas.tabIndex < 0) canvas.tabIndex = 0;
      if (!canvas.getAttribute("aria-label")) canvas.setAttribute("aria-label", label);
      canvas.setAttribute("aria-keyshortcuts", "ArrowUp ArrowDown ArrowLeft ArrowRight");
    };
    apply();
    return () => cancelAnimationFrame(raf);
  }, [productId]);

  // graceful: no evidence for this id -> render nothing
  if (!record) return null;

  return (
    <>
      <button
        ref={sealRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Evidence for ${record.productId}: ${record.headline}`}
        aria-expanded={open}
        aria-controls={panelId}
        className="group btn-press pointer-events-auto fixed bottom-6 right-5 z-[60] flex h-14 w-14 items-center justify-center rounded-full transition-transform duration-200 hover:scale-105 motion-reduce:transition-none sm:h-16 sm:w-16"
      >
        <span className="block h-full w-full origin-center rotate-[-8deg]">
          <SealSvg />
        </span>
        <span className="sr-only">Open evidence inspector</span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-2 -top-2 rounded-[2px] border border-red-ink/40 bg-paper px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.16em] text-red-ink opacity-70 transition-opacity duration-200 ease-[cubic-bezier(.22,.61,.36,1)] sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100"
        >
          Proof
        </span>
      </button>
      {open ? <Inspector record={record} panelId={panelId} headingId={headingId} onClose={close} /> : null}
    </>
  );
}
