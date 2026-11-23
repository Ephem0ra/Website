# "One Sheet, Inspected" — Implementation Plan

> **For Hermes:** Execute task-by-task via delegate_task (longcat/24), disjoint file ownership per wave, coordinator verifies each wave (build + headless + vision + evidence-reparse) before the next. SOPPA gates G0–G3 bind.

**Goal:** Make Ephemora's ephemerality experiential AND its trust moat inspectable — one reusable interactive paper Sheet in the 3D world (fold → run → vanish → signed stamp) plus a REAL EvidenceStamp per product page the visitor breaks open and verifies. Wins Award 2027 (unique craft), investors (defensible proof), customers (check-it-yourself trust). Embodies "Verified. Not claimed."

**Architecture:** Three new units + wiring. `Sheet.tsx` (R3F/GSAP reusable 3D paper object, the universal metaphor). `EvidenceStamp.tsx` (DOM wax-seal inspector showing real evidence). `evidence.ts` (data layer: per-product records pinned to REAL verified JSONs, sha256 + date + source; honest status markers for in-dev/not-released). The world's sheet-vanish leaves a stamp → links to that product's real evidence. One sheet object reused (lazy, not 6 bespoke demos).

**Tech Stack:** Next.js 16, react-three-fiber, drei, GSAP, three. No new heavy deps. Frozen: `materials.ts` GLSL shader, the ground-truth copy in `products.ts`/`product-detail.ts`.

---

## SOPPA frame

### S — Signale und Sinn (value, for whom)
- **Visitor (non-technical):** learns ephemerality by DOING (fold/run/vanish) in ~5s, no reading; then inspects a real proof. The "everyone understands" constraint met experientially.
- **Investor:** sees a cryptographically verifiable signed receipt (DSSE, ADR-008) — defensible in a call, not a claim.
- **Customer:** "check it yourself" — the strongest trust/conversion position.
- Working Backwards: the win is a visitor who UNDERSTANDS without text and TRUSTS because they verified, not because we said so.

### O — Optionen und Risiken (chosen vs alternatives, two futures)
- **Chosen C-hybrid:** one reusable Sheet (world) + real EvidenceStamp (per page). Beats A (6 bespoke page demos: costly, maintenance, mobile perf) and B (6 interactive forms: generic wow, still a claim-animation).
- **Wert-Zukunft:** visitor folds a sheet, watches it vanish, breaks the wax stamp, reads a real DSSE-signed receipt + measured containment, verifies it. Trusts. Converts. Award judges see a unique craft moment nobody else has (real proof, not animation).
- **Schatten-Zukunft:** a pretty vanish animation whose stamp is fake/unverifiable → undermines "Verified. Not claimed.", an investor/auditor catches it, trust collapses. **Mitigation: G2 gate — no stamp ships without a real reparseable source; ungroundable → stripped, never faked.**
- **Option-debt:** Sheet object reusable (low lock-in). Stamps depend on real evidence (verify before claim). In-browser JS DSSE-verify would add a crypto dep + lock-in → deferred (see open questions); lazy first = show real receipt + sha256 + verify command.

### P — Prognosen und Nachweise (metrics + guards + falsification)
- **Zielgröße:** every shipped stamp's numbers reparse a real source JSON (sha256 pinned); Cell stamp shows a genuine DSSE receipt verifiable with the public key.
- **Schutzgröße:** perf (no frame drop on the sheet loop, no per-frame alloc), mobile (no overflow @320/375), a11y (keyboard-inspectable stamp, reduced-motion static fallback, focus rings, evidence as text not just visual), brand (0 invented numbers, detection≠blocking honored).
- **Falsifikation:** if a stamp's evidence cannot be reproduced from a real JSON → strip it. If the sheet drops frames on mobile → simplify the dissolve. If reduced-motion isn't honored → block ship.
- **Nachweishierarchie:** real source JSON + sha256 + reparse > screenshot > claim. Each stamp cites date + n + condition (cold/warm) + source path.

### P — Proben und Ausführung (bounded probe first)
- **Probe = Cell ONLY first** (Phase 1). One product, bounded. Verify the sheet interaction + the stamp grounds in real Cell evidence + perf/a11y/mobile. STOP-threshold: if Cell can't be grounded or the sheet breaks mobile → stop, fix, don't roll out.
- **Then roll to 6** (Phase 2) only after the Cell probe passes G3.
- Responsibility: coordinator (Hermes) verifies each wave; specialists implement disjoint files.

### A — Auswerten und Anpassen (3 reality checks per wave)
- Wirkung (did the stamp ground / sheet render?), Erklärung (why if not), Ziel (valuable for visitor/investor/customer, not just a green build). Outcome = begründete Folgeentscheidung (continue/fix/stop), never a bare success message.

### Gates
- **G0** goal clear (experiential explainability + real trust). ✓
- **G1** risks + ownership clear (disjoint files, perf/a11y/brand guards). ✓
- **G2** evidence sufficient for next step — Phase 0 verifies every stamp source exists + reparses + sha256. NO fake stamps.
- **G3** real-operation checked — headless + vision + reduced-motion + mobile + evidence-reparse before roll-out.

---

## Evidence ground-truth (verified read-only, 2026-11-20)

REAL artifacts confirmed to exist:
- **Cell signed receipt:** `~/ephemora-cell/tests/test_signed_receipt.py` + `ephemora_cell/execution_report.py` — DSSE envelope (`DSSE_TYPE_EXECUTION_REPORT`, `EVIDENCE_SCHEMA`), `canonical_bytes`, `dsse_verify`, `new_execution_evidence`, `verify_execution_attestation`. ADR-008. Public-key verifiable. **This is the stamp's hero artifact.**
- **Cell containment:** `~/ephemora-cell/benchmarks/verify_8_vectors.py` (8/8 blocking) + `sandbox_escape_18_evidence/results_2026-09-10.json`.
- **Cell perf contrast:** `~/ephemora-cell/benchmarks/results/2026-09-14/competitive_benchmark.json` (cell_cold mean ~0.485ms vs docker ~185.885ms; n + cold/warm must be carried). Also `results/2026-08-30/competitive_benchmark.json`.
- **Cell scale/cross-platform:** `benchmarks/results/scale_*.json`, `cross-platform-results.json`, `agentic_workflow.json`.
- **Enterprise/benchmark-evidence suite:** `~/Ephemora/benchmark-evidence/` — `verifier-reference/trusted_keys.json` (signing keys), `sandbox-escape-18/`, `perf-bench/perf_before|after_*.json`, `dgx-ephemora-bench/{cold_start,block_rate}_results.json`, `payload-corpus/corpus_verdicts_*.json`, `nvidia-poc-rerun-2026-09-28/poc_results_v3_*.json`.
- **ØMEGA:** the rulebook (GitHub `MichaelS1011/0mega-Modus`, Apache-2.0) — the 7 steps are the artifact (a method, no run evidence).
- **Skyline:** open source (GitHub `MichaelS1011/ephemora-skyline`, Apache-2.0) — beacon render / teaching mode; Phase 0 must locate a real screenshot/artifact.
- **EPHE / ProofGate:** in development → NO public run evidence yet. Stamp = honest status marker + source link, NOT a fake proof.
- **Enterprise:** not released → status marker "nothing to install or buy", contact CTA.

**Brand gate (non-negotiable):** detection ≠ blocking (Cell 8/8 = blocking; the 99.4% corpus figure = detection, never presented as block). mean ≠ median; carry n + cold/warm. BUSL-1.1 = source-available, never "open source". Apache-2.0 = open source. Zero-email `ephem0ra@proton.me`. Company in formation. No invented numbers.

---

## Data contract — `src/lib/evidence.ts`

```ts
export interface EvidenceRecord {
  productId: string;
  kind: "signed-receipt" | "measured" | "method" | "artifact" | "status";
  headline: string;            // plain-language, e.g. "8 of 8 attacks contained"
  facts: { label: string; value: string; condition?: string }[]; // n + cold/warm carried
  source: { path: string; sha256: string; date: string; url?: string }; // REAL, reparsed
  receipt?: { dsse: string; publicKeyHint: string; verifyCommand: string }; // Cell only
  honestStatus?: string;       // in-dev / not-released products: no fake proof
}
export const evidence: Record<string, EvidenceRecord>;
```
Every `source.sha256` computed from the real file in Phase 0. Every `facts.value` reparsed from the JSON. `status` kind for EPHE/ProofGate/Enterprise carries `honestStatus`, no fabricated facts.

---

## Phases / tasks (bite-sized, exact files, verification)

### Phase 0 — Evidence inventory + verification (G2 gate, read-only → evidence.ts)
**Objective:** ground every stamp in a real, reparseable source. No fake stamps.
**Files:** Create `src/lib/evidence.ts`. Read-only inspect the JSONs above.
**Steps:**
1. For Cell: reparse `verify_8_vectors` result (8/8), `competitive_benchmark.json` (cell vs docker, n+cold/warm), locate a real DSSE receipt sample (run the Cell test fixture or read `execution_report` output). Compute sha256 of each source. Pin date.
2. Skyline: locate a real beacon render/screenshot artifact (repo or evidence dir). If none → `kind:"artifact"` with the repo + teaching-mode description, no fabricated metric.
3. ØMEGA: `kind:"method"`, the 7 steps from the rulebook, Apache-2.0, repo url. No run metric.
4. EPHE/ProofGate: `kind:"status"`, honestStatus "In development — no public run evidence yet", source link. NO facts invented.
5. Enterprise: `kind:"status"`, honestStatus "Not released — nothing to install or buy", contact CTA.
6. Write `evidence.ts`; add a node self-check that reparses each `source.path` + asserts sha256 match + each fact present.
**Verify:** `node` self-check exits 0 (every sha256 matches, every fact reparses). `npx tsc --noEmit` exit 0.
**GATE G2:** any record without a real source → stripped or downgraded to honest status. Coordinator reviews before Phase 1.

### Phase 1 — Cell probe: Sheet + EvidenceStamp (G3 probe gate)
**Objective:** one reusable interactive sheet + one real inspectable stamp, proven on Cell.
**Files:**
- Create `src/components/three/Sheet.tsx` (R3F/GSAP paper sheet: fold→box→run-spark→vanish→stamp; reduced-motion = static fold→stamp; no per-frame alloc; reuse `makePaperMaterial`).
- Create `src/components/EvidenceStamp.tsx` (DOM wax-seal, reuse Cover seal SVG pattern; click/Enter → inspector panel showing `evidence[productId]` facts + source sha256/date + Cell DSSE receipt + verifyCommand; keyboard-accessible, evidence as text, focus-trap + Esc close, aria).
- Modify `src/components/three/ProductForms.tsx` (wire: clicking the Cell form triggers the Sheet run; keep S5 hover-lift spring + signatures).
- Modify `src/components/three/Experience.tsx` (render `<Sheet/>`; **AFTER the environment agent finishes — it owns this file now**).
- Modify `src/app/world/[id]/page.tsx` (render `<EvidenceStamp productId=.../>` for Cell; keep S2 nav).
**Steps:** build Sheet (TDD-ish: a headless probe asserts the fold→vanish→stamp sequence fires); build EvidenceStamp (probe asserts inspector opens on click+Enter, shows real Cell facts, Esc closes); wire Cell; verify.
**Verify:** `npx tsc --noEmit` 0; headless (NODE_PATH=/Users/mimiai/.local/lib/node_modules, chrome-headless-shell, --use-gl=swiftshader): sheet interaction → stamp → inspector shows real Cell evidence, 0 pageerrors/shader errors; vision_analyze the craft; stamp facts reparse the real JSON; reduced-motion static fallback; mobile @320/375 no overflow; keyboard inspect works.
**GATE G3 probe:** Cell works + evidence real + perf/a11y/mobile pass → proceed to Phase 2. Else STOP + fix (don't roll out).

### Phase 2 — Roll to 6 + family map
**Objective:** EvidenceStamp on all 6 pages (real for Cell/Skyline/ØMEGA, honest markers for EPHE/ProofGate/Enterprise); the world sheet reused; a plain family-map so the visitor sees how the 6 fit + which is for them.
**Files:** Modify `src/app/world/[id]/page.tsx` (stamp for all ids), `src/lib/product-detail.ts` (link evidence, keep ground-truth copy), optionally a small family-map section in `src/app/page.tsx` (coordinator-owned; sequence after M2).
**Verify:** each page's stamp grounds (reparse), honest markers show no fake facts, headless all 6 + vision, mobile no overflow, build 0.

### Phase 3 — Integration + QA
**Objective:** ship-clean.
**Verify:** full `npm run build` exit 0 (real, no pipe); headless all pages + sub-worlds; vision; perf (sheet loop no frame drop); mobile 320/375; a11y (keyboard stamp inspect, reduced-motion, focus rings red-ink not blue, aria, contrast); evidence-reparse ALL stamps; banlist grep 0; zero-email correct; licenses/status exact.

---

## Delegation plan (longcat/24, disjoint files, coordinator supervises)

**Dependency:** starts AFTER the current wave (environment=PaperScenery/Experience, M1=Cursor/Cover, M2=Panel/World/globals) completes + coordinator verifies (build + vision). Experience.tsx/ProductWorld.tsx ownership must be free.

- **Wave A (Phase 0):** 1 specialist — Evidence/Verification Engineer (ground-truth-audit lens). Owns `evidence.ts` + read-only JSON inspection. Output: verified records + sha256 self-check. Coordinator reviews G2.
- **Wave B (Phase 1):** 2 specialists parallel — (1) 3D Interaction Artist owns `Sheet.tsx` + `ProductForms.tsx`; (2) Frontend/a11y Engineer owns `EvidenceStamp.tsx` + `world/[id]/page.tsx`. Experience.tsx wiring by coordinator (single owner, avoid conflict). Coordinator verifies G3 probe (build + headless + vision + reparse).
- **Wave C (Phase 2):** 1–2 specialists — Product Marketing + Frontend roll stamps to 6 + family map. Coordinator verifies.
- **Wave D (Phase 3):** 1 QA specialist (reality-checker / ui-finish-gate-reviewer lens) + coordinator final build/vision/a11y/evidence gate.

Each specialist: concrete deliverables (no analysis loop), ~24 iterations, reduced-motion + hover-gate + a11y guards, verify tsc + headless (NO concurrent `npm run build` — coordinator builds). Specialist role passed in context (SPEZIALIST-PFLICHT).

---

## Risks / tradeoffs / open questions
- **Perf/mobile:** sheet dissolve must be cheap; reduced-motion static; test on mobile GPU. Stop-threshold if frame drop.
- **Brand (existential):** fake/unverifiable stamp → G2 strips it. detection≠blocking, mean≠median, n+condition carried.
- **a11y:** stamp inspector keyboard + screen-reader (evidence as text), focus-trap + Esc, reduced-motion.
- **In-browser DSSE verification (open):** JS crypto-verify adds a dep + lock-in. **Lazy first:** show the real receipt JSON + sha256 + `verifyCommand` (visitor runs `ephemora-cell` verify). Full in-browser JS DSSE-verify = later enhancement if demanded. Recommend lazy first.
- **Skyline/ØMEGA artifacts (open):** Phase 0 must locate real artifacts; if none, honest artifact/method record, no fabricated metric.
- **Sheet trigger (open):** click a product form → sheet runs (recommended, reuses ProductForms hover) vs a dedicated "run a sheet" affordance. Recommend form-click.
- **Scope:** one reusable sheet, NOT 6 bespoke demos (YAGNI). Family-map light (copy+layout), not a new heavy section.

## Acceptance (definition of done)
- One reusable Sheet in the world: fold→run→vanish→stamp, reduced-motion fallback, no frame drop, mobile-clean.
- EvidenceStamp per page: Cell shows a REAL DSSE receipt + measured facts (sha256-pinned, reparseable); Skyline/ØMEGA real artifacts; EPHE/ProofGate/Enterprise honest status, no fake facts.
- Every stamp's numbers reparse a real source JSON; 0 invented numbers; detection≠blocking honored.
- Keyboard-inspectable, screen-reader-friendly, focus rings correct, no overflow @320/375.
- Full build 0, headless 0 errors, vision award-grade, banlist 0, zero-email + licenses exact.
- Coordinator verified each wave independently (not specialist self-report).