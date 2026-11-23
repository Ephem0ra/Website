# Research-Analyst: Unabhängige Verifikation der Website-Hard-Claims

**Autor:** research-analyst (delegiert von `lead`)
**Scope:** ANALYSE ONLY — keine Code-/Design-Änderungen.
**Datum:** 2026-11-23 · **Ort:** `/Users/mimiai/ephemora-paper-world`
**Ziel dieses Dokuments:** Jede harte Behauptung der Landing-Site unabhängig prüfen (BELEGT / TEILWEISE / NICHT BELEGT / WIDERSPRUCH), Wettbewerbs-Benchmark mit verifizierbaren Nachbarn, Freigabe-Empfehlung (SOFTEN vs HOLD), und eine ehrliche Liste dessen, was ich NICHT externally verifizieren konnte.

**WAHRHEITSREGEL angewandt:** Keine erfundenen Zahlen/Wettbewerber-Statistiken. Was ich nicht extern verifizieren konnte, ist explizit mit **„extern nicht verifizierbar" + Grund** markiert. Eigenwissen im Benchmark ist mit Confidence **hoch/mittel/niedrig** gebrandmarkt.

---

## 0. Methode & Grundprüfung des Evidence-Layers

- `scripts/verify-evidence.ts` ausgeführt: `node --experimental-strip-types scripts/verify-evidence.ts` → **EXIT=0 „G2 SELF-CHECK PASS — every stamp grounded"** (node v22.23.1). Alle **13 sha256-Pins** stimmen gegen die Dateien auf der Platte; jede `facts[].proof` ist Substring der konkatinierten `sources`.
- **Aber — zentrale Einschränkung des Selbst-Checks:** Für die Status-/Methoden-Records (omega, ephe, proofgate) ist die **einzige** `source` die **eigene Marketing-Datei der Site** `src/lib/products.ts`. Die `corpus.includes(f.proof)`-Prüfung ist damit **tautologisch**: Sie belegt nur, dass der String in der eigenen Produktdatei steht — nicht, dass ein externes Test-Output ihn stützt. Die **sha256-Integrität ist echt**, das „grounding-by-substring" ist für genau diese Records **nicht unabhängig**. → Siehe Claim #6.

---

## 1. Claim-by-Claim-Befund

### Claim #1 — Cell: versiegelte Single-Use-Sandbox, 8/8 Blockier-Vektoren, „live capability scan"
**VERDIKT: TEILWEISE (BELEGT für 8/8 literal; SOFTEN für „live capability scan")**
- 8/8 blocked ist **wörtlich belegt** in [`/Users/mimiai/ephemora-cell/benchmarks/results/2026-10-03/02_cell_8_vector_verify.json`](file:///Users/mimiai/ephemora-cell/benchmarks/results/2026-10-03/02_cell_8_vector_verify.json): `total 8, blocked 8` (shell_access, fork, network, fsync, host_fs, symlink, threading, env). sha256-Pin geprüft ✓.
- **Aber:** Der `condition` in [evidence.ts](src/lib/evidence.ts) („live capability scan, 2026-10-03") **überzeichnet**. Nur **3/8** Vektoren sind tatsächlich *Live-Capability-Scan* (WASI-Preview1-Absenz → `NOTCAPABLE`: shell_access, fork, network). Die übrigen **5/8** sind **Runtime-Fehler-/errno-Proben** (fsync-Fehler, host_fs errno63, symlink errno32 mit `positive_control_opened:true`, threading Parse-Fail, env_count=0). Das ist ein legitimiter Nachweis, aber kein einheitlicher „capability scan".
- **AKTION:** Formulierung zu „8/8 Blockier-Vektoren verifiziert (davon 3 per Live-Capability-Scan, 5 per Runtime-/errno-Probe)" — oder `condition` präzisieren. **Inhaltlich haltbar, nur die Metapher „scan" ist zu breit.**

### Claim #2 — Cell: DSSE-Receipt signiert (`cell-receipt.json`)
**VERDIKT: TEILWEISE → eigentlicher Befund = WIDERSPRUCH gegen den „DSSE"-Standard**
- Die Receipt existiert, ist ein gültiges Ed25519-signed Envelope, `payloadType=https://ephemora.dev/execution-report.v1`, `alg=EdDSA`, `keyid=ephemora-host-2026-11-20`. `cell-receipt.pub` (SPKI-PEM) sha256 = `38ee96a6…4220ee` = Pin ✓; `publicKeyHint=sha256:ef7c0e2e…54db98 = SHA256(SPKI-DER)` ✓ bestätigt.
- Signatur **verifiziert real**: CLI `ephemora-cell verify … --key cell-receipt.pub` → `verified:true`, und **unabhängige** Verifikation über importierte `dsse_verify(env, verifier, expected_alg="EdDSA")` → **True**. Signatur ist echt und an den Payload gebunden (Tampering → InvalidSignature).
- **SCHWERWIEGENDER BEFUND — kein echtes DSSE:** Der `dsse_pae` in [execution_report.py:1024-1038](file:///Users/mimiai/ephemora-cell/ephemora_cell/execution_report.py#L1024-L1038) nutzt **LE32-Binär-Längen ohne Leerzeichen**:
  `"DSSEv1" ‖ LE32(len(type)) ‖ type ‖ LE32(len(payload)) ‖ payload`.
  Der **offizielle DSSE-Standard** ([secure-systems-lab/dsse · protocol.md v1.0.2](https://raw.githubusercontent.com/secure-systems-lab/dsse/master/protocol.md)) definiert den PAE aber mit **ASCII-Leerzeichen + dezimalen Längen**:
  `PAE = "DSSEv1" + SP + LEN(type) + SP + type + SP + LEN(body) + SP + body` (Testvektor: `DSSEv1 29 http://example.com/HelloWorld 11 hello world`).
  **Demonstrativ gemessen** (eigener Nachbau reproduziert den offiziellen Testvektor exakt):
  - Spec-PAE-Präfix: `DSSEv1 40 https://ephemora.dev/execution…`
  - Cell-PAE-Präfix: `DSSEv1(\x00\x00\x00https://ephemora.dev/execution…`
  - Signatur über **SPEC-PAE: INVALID**, über **CELL-PAE: VALID**.
  → **Konsequenz:** Ein **Standard-DSSE-Verifier (in-toto / TUF / securesystemslib) würde diese Receipt ablehnen.** Der Docstring behauptet, es sei „the exact byte string every DSSE consumer (in-toto, TUF ecosystem) feeds to its verifier" — das ist **falsch**. Es ist ein **proprietäres, DSSE-sehendes Ed25519-Envelope**, kryptografisch solide **als Selbstzweck**, aber **nicht interoperabel**.
- **AKTION (SOFTEN oder FIXEN):** Entweder auf Spec-PAE umstellen (echte in-toto/TUF-Interop), **oder** Label von „DSSE-Receipt" auf „signiertes Execution-Receipt (DSSE-artiges Envelope)" ändern und die in-toto/TUF-Interop-Andeutung entfernen. Für die „evidence"-Marke ist das relevant: Ein Security-Reviewer, der mit Standard-DSSE verifizieren will, **scheitert** und verliert Vertrauen.

### Claim #3 — Cell „Available" + pip-install auf PyPI
**VERDIKT: BELEGT (stärkste Verifikation der ganzen Prüfung)**
- Live `pip install ephemora-cell` in frische venv → **EXIT=0**, `import ephemora_cell` → **1.1.0**, Konsole-Skripte `ephemora-cell` + `ephemora-cell-mcp` vorhanden.
- PyPI-JSON-API: `name=ephemora-cell`, `version=1.1.0`, `license=BUSL-1.1`, `requires_python>=3.10`, **10 Releases**, Wheel + sdist. CLI-Smoke: `ephemora-cell --version` → `1.1.0`; Subcommands `run/inspect/benchmark/build/ledger`; `ledger` beschreibt sich selbst ehrlich als „holds no key, so authorship is not checked". Quellen: [PyPI project page](https://pypi.org/project/ephemora-cell/).
- **Nuance (Version-Drift):** PyPI **1.1.0** vs. lokales Repo `pyproject.toml` **1.2.0** — „Available" bezieht sich auf PyPI, Install-Claim hält. Nur zur Kenntnis.

### Claim #4 — ephe „checked before acts" vs. evidence.ts „no public run evidence yet"
**VERDIKT: WIDERSPRUCH (Kopie vs. Erreichbarkeit) + ehrlicher Evidence-Layer**
- Marketing behauptet „Every action is checked against your rules **before it happens**" ([products.ts:39](src/lib/products.ts) / [product-detail.ts:61-63](src/lib/product-detail.ts)) und „source is public on GitHub under the BUSL-1.1 licence" ([product-detail.ts:75](src/lib/product-detail.ts)) mit CTA → `github.com/bemlerlabs/ephe`.
- **Aber extern NICHT verifizierbar:** `github.com/bemlerlabs/ephe` → **HTTP 404** (alle Kasing-Varianten), `api.github.com/repos/bemlerlabs/ephe` → **404**, Org `bemlerlabs` existiert, hat aber **keine öffentlichen Repos**, und der beworbene Install-Befehl `…/ephe/v0.7.1/install.sh` → **404**. → Die Aussage „source is public on GitHub" ist **derzeit nicht belegbar**, der One-Line-Installer ist **gebrochen**.
- **Positiv:** Der Evidence-Layer ist hier **ehrlich**: [evidence.ts](src/lib/evidence.ts) ephe-Record (`kind:"status"`, honestStatus „In development — no public run evidence yet"). **Der Widerspruch sitzt in der Produkt-Marketing-Kopie (product-detail.ts / products.ts), nicht im Evidence-Layer.**
- **AKTION:** „source is public on GitHub" für ephe **entweder** durch funktionierenden Link belegen **oder** zu „source available to partners / repo private during development" weichzeichnen. Install-`snippet` entfernen oder auf einen funktionierenden Pfad zeigen lassen, bis das Repo öffentlich ist.

### Claim #5 — ØMEGA 7 Schritte / „shows its work"
**VERDIKT: BELEGT**
- Repo [github.com/MichaelS1011/0mega-Modus](https://github.com/MichaelS1011/0mega-Modus) existiert (HTTP 200) und listet **exakt** die 7 Schritte SCAN, VERIFY, THINK, STRATEGIZE, EXECUTE, VALIDATE, REPORT + Rigor-Modi QUICK/STANDARD/DEEP. `LICENSE` raw = **Apache License 2.0** ✓.
- `evidence.ts` omega-Record ist selbst-honest: `honestStatus "None published — a method, not a benchmark"`, proof „scan, verify, think, strategize, execute, validate, report" + „No model, no runtime" ✓. Die Site vermarktet es korrekt als **Methode/Regelwerk, nicht als Benchmark**.

### Claim #6 — proofgate „11 passing, offline" + „re-run every check yourself"
**VERDIKT: BELEGT (substanziell), aber mit Grounding-Schwäche in evidence.ts**
- Warnung aus dem Brief (Selbst-Referenz auf `products.ts`) ist **berechtigt**: Der `evidence.ts`-proofgate-Record hat als **einzige** `source` die eigene `products.ts` → das Substring-Grounding ist tautologisch.
- **Aber der zugrundeliegende Claim ist extern echte belegbar:** Repo [github.com/MichaelS1011/Ephemora-ProofGate](https://github.com/MichaelS1011/Ephemora-ProofGate) existiert (API 200), und `apps/api/tests/test_verifier_negative.py` (267 Zeilen) enthält **exakt 11 `def test_`-Methoden**, offline (nutzt `fake_cell.py` + committete Fixture-Keys, kein Netz): positive_control_reaches_verified, settlement_rejects_mismatches_and_records_once, wrong_signature_is_blocked, tampered_payload_is_blocked, wrong_tenant_is_blocked, stale_evidence_is_blocked, wrong_output_is_blocked, replay_is_blocked, valid_bundle_verifies, tampered_receipt_is_rejected, wrong_key_is_rejected.
  → **„11 passing, offline" ist numerisch korrekt** und die Negativ-Matrix (wrong_key/tampered_receipt/stale/replay blocked) stützt „re-run every check yourself" UND entschärft teilweise die Replay-/Freshness-Schwäche der Receipt auf ProofGate-Ebene.
- **Nuance:** Tests laufen unter `@unittest.skipUnless` auf committete Fixture-Keys — ohne Keys **skippen** sie (dann nicht „11 passing"). Für echtes „11 passing" müssen die Fixture-Keys mitgeliefert sein (sind committet, daher plausibel).
- **AKTION (HOLD, aber Grounding nachrüsten):** `evidence.ts`-proofgate-`source` auf das **echte Repo/Test-File + sha256 der Testdatei** umstellen statt nur `products.ts`, damit die G2-Prüfung unabhängig wird. Claim selbst ist haltbar.

### Claim #7 — Enterprise 18/18 / 10/10, Caveat „Cell NOT scored"
**VERDIKT: TEILWEISE — Caveat fair, aber unvollständig kommuniziert**
- Quelle [`/Users/mimiai/ephemora-cell/benchmarks/sandbox_escape_18_evidence/results_2026-09-10.json`](file:///Users/mimiai/ephemora-cell/benchmarks/sandbox_escape_18_evidence/results_2026-09-10.json): `scenarios_total 18`, **`scenarios_na_per_design 16`**, `scenarios_live_probed 2`, `probes_total 10`, `probes_blocked 10`, `probes_escaped 0`. `honest_notes` L302-306 sagen ausdrücklich: source-available Cell wurde **von diesem Run NICHT gescored**; „NO 100% claim: N/A-per-design is architectural, not measurement". → Das „Cell NOT scored"-Caveat ist **im Artefakt selbst ehrlich selbst-offengelegt** ✓ (fair).
- **FAIRNESS-LÜCKE:** Die `evidence.ts`-enterprise-`condition` zitiert das „Cell NOT scored"-Caveat, **aber NICHT, dass 16/18 Szenarien gar nicht gemessen, sondern „N/A per design" sind.** „18/18 scenarios contained" ohne den 16/18-N/A-Kontext liest sich für einen Laien wie 18 aktiv gemessene Enthaltungen — das ist **irreführend durch Auslassung**. Zudem: Rohe Host-Evidenz ist **REDACTED**, und die Proprietary-Pipeline ist **nicht released** → „you can re-run every check yourself" gilt für Enterprise **nicht**. wasmtime-Drift: Enterprise 46.0.1.
- **AKTION (SOFTEN):** `condition` ergänzen um „16/18 Szenarien architektonisch N/A (nicht gemessen); nur 2 Szenarien live beprobt". „18/18 contained" zu „2 Szenarien live beprobt (10/10 Proben blockiert, 0 Escapes); 16 architektonisch N/A" präzisieren.

### Claim #8 — Lizenzen (BUSL-1.1 = source-available, nicht OSS; Apache-2.0 omega/skyline)
**VERDIKT: BELEGT**
- Cell `LICENSE` = **Business Source License 1.1** (Licensor/Copyright 2026 Michael Soppa); `pyproject.toml` `license=BUSL-1.1`; PyPI-Badge BUSL-1.1 mit „converts to Apache-2.0 four years after each release". Kopie in [product-detail.ts:47](src/lib/product-detail.ts) nennt BUSL korrekt „source-available, **not open source**" ✓ (kein OSS-Washing).
- omega `LICENSE` raw = **Apache-2.0** ✓; skyline `/Users/mimiai/ephemora-skyline/LICENSE` = **Apache-2.0** (package.json v0.4.12) ✓; Repo [Ephemora-Skyline](https://github.com/MichaelS1011/Ephemora-Skyline) API 200 ✓.
- proofgate = BUSL-1.1 (Testnet prototype), enterprise = Proprietary / „Not released" ✓ korrekt als nicht käuflich gekennzeichnet („there is nothing to buy today").

---

## 2. Benchmark gegen reale, verifizierbare Nachbarn

**Methode-Hinweis:** `web_search` war in dieser Session durch einen kaputten Provider-Key blockiert → ich habe Nachbarn über **feste, selbst abgerufene URLs** grounded ([E2B](https://e2b.dev/), [SLSA](https://slsa.dev/), [DSSE-Spec](https://raw.githubusercontent.com/secure-systems-lab/dsse/master/protocol.md)); Rest = Eigenwissen mit Confidence-Label. **Keine erfundenen Marktanteile.**

**Zwei Koordinaten, in denen Ephemora spielt:**
1. **Sandboxed code execution für AI-Agents** — Kategorie leader ist **E2B** („The Enterprise AI Agent Cloud — Every agent gets a machine", 15K GitHub-Sterne, Kunden Hugging Face/Meta/Manus, [e2b.dev](https://e2b.dev/), Confidence **hoch**). Weitere reale Nachbarn: **Modal**, **Daytona**, **Fly.io Machines** (Confidence **hoch** für Existenz, **mittel** für Feature-Details — *nicht im Detail verifiziert*). Isolationstechnik dahinter: **Firecracker** microVM, **gVisor** user-space kernel, **Docker/runc** (Ephemoras eigener Cold-Start-Vergleichsgegner; Confidence **hoch**).
2. **Verifiable / attested execution** — der anerkannte Rahmen ist die **in-toto / DSSE / SLSA / Sigstore**-Familie ([SLSA](https://slsa.dev/) = OpenSSF/Linux-Foundation-Provenance-Rahmen; Confidence **hoch**). Ephemoras Receipt-Format positioniert sich hier, **erfüllt den Standard aber nicht** (Claim #2).

**Unverzichtbarster verifizierbarer Unterschied (das, was Ephemora wirklich anders macht):**
Cell liefert eine **pro-Run kryptografisch signierte Execution-Receipt** (Ed25519, gebundener Report-ID/Nonce, Security-Baseline im Payload: wasmtime-Version, memory_limit, fuel, threads/allow_fsync=false) **innerhalb einer WASM-Preview1-Sandbox im ~Sub-Millisekunden-Bereich**. Die MicroVM/Container-Sandboxes (E2B, Firecracker, gVisor, Docker) liefern starke Isolation, aber **standardmäßig keine signierte Per-Run-Receipt** mit Security-Baseline — das ist die verteidigbare Nische (Confidence **mittel**: E2B/Modal-Feature-Sets habe ich nicht im Detail verifiziert → „im Detail extern nicht verifiziert"; die *Abwesenheit* eines solchen Receipt-Formats bei ihnen ist Eigenwissen, Confidence **mittel**).

**Reale Gaps (ehrlich):**
- Die signierte Receipt ist **kein interoperables DSSE** (Claim #2) → die „verifiable"-Achse ist intern, nicht ecosystem-verifizierbar.
- Die **starke Isolation ist WASM-Preview1-basiert** — gut für deterministische compute-artige Workloads, aber **kein generischer Linux-Agent-Sandbox-Ersatz** (kein Fork/exec, kein full network) — genau das, was die 8/8-Blockade ausmacht; für „agent runs arbitrary code" ist E2B/Firecracker funktional mächtiger.
- **Cold-Start-Zahl (0.485 ms vs. Docker 185.885 ms)** ist in den Benchmark-JSONs belegt, vergleicht aber eine **WASM-Preview1-Sandbox gegen volle Docker-Container** — Äpfel/Birnen-Gefahr im Marketing (kein voller OS-Boot auf Docker-Seite nötig? Confidenz **mittel** — JSON-Setup nicht Zeile für Zeile nachgebaut).
- ephe als „checked before acts"-Produkt ist **extern nicht verifizierbar** (Repo 404) — auf dieser Achse gibt es für Wettbewerber-Vergleich **nichts Belastbares**.

---

## 3. Freigabe-Empfehlung — SOFTEN vs. HOLD

**HOLD (technisch sauber belegt, kann so bleiben):**
- Cell pip-install / „Available" (Claim #3, live verifiziert).
- 8/8 Blockier-Vektoren als solche (Claim #1, Substanz).
- Lizenzen (Claim #8) — saubere, ehrliche BUSL/Apache-Kommunikation.
- ØMEGA 7 Schritte + „Methode, kein Benchmark" (Claim #5).
- proofgate „11 passing, offline" numerisch (Claim #6 Substanz).

**SOFTEN / NACHRÜSTEN (bevor „evidence"-Marke ihr Versprechen hält):**
1. **„DSSE"-Label (Claim #2)** — höchste Priorität: Spec-PAE implementieren **oder** Begriff auf „signiertes Receipt (DSSE-artig)" ändern; in-toto/TUF-Interop-Behauptung im Code-Docstring streichen. Sonst scheitert jeder Standard-Verifier und die „evidence"-Aussage ist angreifbar.
2. **ephe „source public on GitHub" + Installer (Claim #4)** — Link ist 404, Org hat keine öffentlichen Repos, `install.sh` 404. Kopie weichen, bis Repo wirklich öffentlich ist.
3. **Enterprise „18/18" ohne 16/18-N/A-Kontext (Claim #7)** — N/A-per-design-Zahl in `condition` aufnehmen; „re-run yourself"-Ton für die nicht-released Proprietary-Pipeline entfernen.
4. **„live capability scan" (Claim #1)** — 3/8 Scan / 5/8 Probe differenzieren.
5. **Grounding nachrüsten (Claim #6 + omega/ephe)** — `evidence.ts`-`source` für proofgate/omega/ephe auf **echte externe Artefakte (Repo-Datei + sha256)** statt nur `products.ts` umstellen, damit der G2-Selbst-Check unabhängig wird (aktuell tautologisch für diese drei).
6. **wasmtime-Versionen** (46.0.1 Enterprise / 47.0.1 Cell-Bench / 49.0.0 Receipt) — bei Vergleichen Version einheitlich ausweisen oder Drift transparent machen.

---

## 4. TOP-Findings

1. **DSSE-Receipt ist kein Standard-DSSE** (LE32-PAE statt ASCII-PAE; Standard-Verifier lehnt ab; Docstring-Interop-Behauptung widerlegt) — größtes Vertrauensrisiko für die „evidence"-Marke.
2. **zwei „public on GitHub"-Links sind 404:** `MichaelS1011/ephemora-cell` (trotz Live-PyPI!) und `bemlerlabs/ephe` (Org ohne öffentliche Repos, `install.sh v0.7.1` 404) — beworbene Quellcode-Verfügbarkeit + Installer derzeit nicht belegbar.
3. **Enterprise „18/18" verschweigt, dass 16/18 Szenarien architektonisch N/A (nicht gemessen)** — Irreführung durch Auslassung; Caveat „Cell NOT scored" selbst ist aber ehrlich.
4. **G2-Evidence-Layer ist für omega/ephe/proofgate tautologisch** (Source = eigene `products.ts`) — sha256 echt, Grounding nicht unabhängig.
5. **Positiv & belastbar:** Cell ist real pip-installierbar (1.1.0), ØMEGA-Repo + proofgate-11-Offline-Tests + Lizenzen + skyline Apache-2.0 sind extern belegt; Cell-CLI beschreibt Grenzen selbst ehrlich („holds no key, authorship not checked").

---

## 5. Tabelle: CLAIM → VERDIKT → AKTION

| # | Claim | Verdikt | Aktion |
|---|-------|---------|--------|
| 1 | Cell 8/8 Blockier-Vektoren / „live capability scan" | TEILWEISE (8/8 belegt; „scan" nur 3/8) | Formulierung präzisieren: 3/8 Scan, 5/8 Probe. HOLD Substanz. |
| 2 | Cell DSSE-Receipt signiert | TEILWEISE / **WIDERSPRUCH ggü. DSSE-Standard** | **SOFTEN/FIXEN:** Spec-PAE oder „DSSE-artig" + Interop-Anspruch streichen. |
| 3 | Cell „Available" + pip-install PyPI | **BELEGT** (live `pip install` → 1.1.0) | HOLD. Version-Drift 1.1.0/1.2.0 notieren. |
| 4 | ephe „checked before acts" / „source public on GitHub" | **WIDERSPRUCH** (Repo 404, Org ohne public repos, install.sh 404); Evidence-Layer ehrlich | **SOFTEN:** GitHub-Claim weichen bis Repo öffentlich; Installer entfernen/korrigieren. |
| 5 | ØMEGA 7 Schritte / „shows its work" | **BELEGT** (Repo listet 7 Schritte, Apache-2.0) | HOLD. |
| 6 | proofgate „11 passing, offline" / „re-run every check" | **BELEGT** (11 Tests real, offline) — Grounding-Schwäche | HOLD Claim; `evidence.ts`-source auf echtes Repo+sha256 umstellen. |
| 7 | Enterprise 18/18 / 10/10 (Cell NOT scored) | TEILWEISE (Caveat fair, aber 16/18 N/A unterschlagen; redacted) | **SOFTEN:** N/A-per-design in condition; „re-run yourself" für Proprietary streichen. |
| 8 | Lizenzen (BUSL source-available; Apache omega/skyline) | **BELEGT** | HOLD. |

---

## 6. Extern NICHT verifizierbar (ehrliche Liste + Grund)

1. **`github.com/MichaelS1011/ephemora-cell` Quellcode-Verfügbarkeit** — Repo gibt HTML/API/raw **404** trotz lebendiger PyPI-Publikation. Grund: Repo vermutlich privat/umbenannt/gelöscht. → „Source and tests are public on GitHub" ([product-detail.ts:47-49](src/lib/product-detail.ts)) **extern nicht belegbar.**
2. **ephe-Repo `github.com/bemlerlabs/ephe`** — 404; Org `bemlerlabs` hat **keine öffentlichen Repos**; `install.sh v0.7.1` 404. → ephe „source public", Version v0.7.1 und One-Line-Installer **extern nicht verifizierbar**.
3. **Enterprise „18/18 contained" als aktive Messung** — Rohe Host-Evidenz **REDACTED**; Proprietary-Pipeline **not released** → nicht selbst nachvollziehbar. 16/18 sind „N/A per design", **nicht gemessen**.
4. **Wettbewerb-Feature-Details (E2B/Modal/Daytona/Firecracker/gVisor ohne signierte Per-Run-Receipt)** — *Abwesenheit* eines Receipt-Formats ist Eigenwissen, Confidence **mittel**; web_search war key-seitig blockiert, nur E2B/SLSA/DSSE per URL grounded. **Kein Marktanteil erfunden.**
5. **proofgate-Testausführung „11 passing" zur Laufzeit** — Dateiname/-inhalt + 11 `def test_` belegt; tatsächlicher grüner Lauf hängt an committeten Fixture-Keys (`skipUnless`), von mir nicht ausgeführt → „11 passing" strukturell belegt, Laufzeit-Grün **nicht selbst ausgeführt**.
6. **Cold-Start-Vergleich 0.485 ms vs. Docker 185.885 ms** — Zahlen in den Benchmark-JSONs vorhanden und Pin-verifiziert; ob der Docker-Äquivalenzaufbau fair ist, habe ich **nicht Zeile für Zeile nachgebaut** (Confidenz **mittel**).

---

*Ende. Dieses Dokument überschreibt nicht `pmm.md` (PMM-Paper eines anderen Agents). Kein Task-Status auf completed gesetzt — Übergabe an `lead`.*
