# PMM Positioning Paper — Ephemora Paper World

**Author:** Product Marketing Manager  
**Date:** 2026-11-23  
**Scope:** Produkt-Positionierung & Botschafts-Architektur. Kein Code, kein Design, keine SEO.  
**Revision 2 (QA):** Beide Lead-Korrekturen eingearbeitet. (1) P0 "nothing to buy yet = faktisch falsch" **zurückgenommen** — Zeile ist faktisch wahr, bleibt; Rest nur Tonfall/Badge-Frage (§3/§6/TOP-5). (2) §3-Claims-Audit vollständig durch die **verifizierten Verdikte aus research.md** (PL-gegengeprüft) ersetzt inkl. neuer **Copywriter-Direktive** (erlaubt/verboten je Claim); §1.2-Anker, §4 (Bemlerlabs 404), §5 (Enterprise-Caveat) und TOP-5 nachgezogen.

---

## 1. BOTSCHAFTS-ARCHITEKTUR

### 1.1 Tragender Markensatz (Value Proposition)

**Aktuell (Cover.tsx L100, products.ts L100):**
> "Ephemora runs AI agents and untrusted code in isolated, single-use environments. Built for teams shipping agents that touch real systems. Every run is sealed, recorded, then removed. What survives is a signed record of what ran, what it touched, and what it produced."

**Bewertung:** Solide, aber 4 Sätze lang — kein Merksatz. Der Hero (page.tsx L178) komprimiert auf:
> "One sheet per task. Folded, used, gone."

**Empfehlung — ein tragender Markensatz:**

> **"Every run sealed. Every result provable. Then gone."**

Dieser Satz trägt die drei Prinzipien (Boundary, Evidence, Ephemerality) und bedient das Zielgruppen-Versprechen (Nachprüfbarkeit für security-/compliance-orientierte Teams). Er ist unverwechselbar, weil kein Wettbewerber "ephemeral" + "evidence" kombiniert.

---

### 1.2 Produkt-Hooks: EIN Kernnutzen + EIN differenzierender Beweis

| Produkt | Status quo (product-detail.ts) | Problem |
|---------|-------------------------------|---------|
| cell | "Run code you don't trust. Keep everything you do." | Gut, aber "keep everything you do" ist mehrdeutig (Files? Daten? Kontrolle?) |
| ephe | "An AI assistant that keeps to the lines you draw." | Generisch — "boundaries you set" sagen alle Agent-Frameworks |
| omega | "Make your AI agent show its work." | Klarer Lehrbuch-Ton, differenziert wenig vom Agent-Eval-Landscape |
| skyline | "Walk a codebase like a city. Teach it like one." | Stark, unverwechselbar |
| proofgate | "No code change passes on someone's word." | Gut, aber "someone's word" wirkt passiv-aggressiv statt proaktiv |
| enterprise | "One governed pipeline, from policy to signed proof." | Korrekt, aber abstrakt — kein Bild |

**Empfehlung je Produkt — UNVERWECHSELBLARER Hook + Beweis-Anker:**

| Produkt | Hook (ersetzt) | Beweis-Anker (Research-verifiziert, s. §3) |
|---------|---------------|--------------|
| **Cell** | "Code runs sealed. Your machine never knows it was there." | 8/8 Blockier-Vektoren verifiziert — davon 3 per Live-Capability-Scan, 5 per Runtime-/errno-Probe (research.md Claim #1) + signierter Lauf-Beleg (Ed25519) |
| **EPHE** | "It acts inside your lines. Outside: it can't." | Ehrlicher Status ist der Beleg: "In development — no public run evidence yet" (evidence.ts L258). GitHub-/Installer-Claims sind **verboten** (research.md Claim #4) |
| **ØMEGA** | "An agent says 'I verified' — ØMEGA shows you the verification." | 7-Schritte-Methode wortgleich im Apache-2.0-Repo; korrekt als Methode, nicht Benchmark vermarktet (research.md Claim #5) |
| **Skyline** | "Walk a codebase like a city. Teach it like one." *(beibehalten)* | Offline/local-first; Apache-2.0 + Repo verifiziert (research.md Claim #8) |
| **ProofGate** | "Ship on proof. Not on someone's word." *(aktiv → proaktiv)* | "11 passing, offline" — Repo existiert, exakt 11 `def test_`-Methoden (research.md Claim #6); Evidence-Pin auf echtes Test-File **ausstehend** |
| **Enterprise** | "Policy in. Signed proof out. Nothing in between escapes." | 2 Szenarien live beprobt: 10/10 Proben blockiert, 0 Escapes; 16/18 architektonisch N/A — Caveat **im sichtbaren Text** (research.md Claim #7) |

---

### 1.3 Template-Problem: "Scroll to understand ↓"

**Befund (ProductWorld.tsx L101):**
```tsx
<p className="mt-8 font-mono text-[11px] uppercase tracking-[0.2em] text-ink-soft">Scroll to understand ↓</p>
```

Dies ist **auf allen 6 Produktseiten identisch**. Es fungiert als Scroll-Cue, trägt aber null Botschaft — der Nutzer sieht die Produkt-Hero (Hook + CTA + Status/License) und dann exakt denselben Satz. Das liest sich wie ein austauschbares Template.

**Empfehlung:** Ersetze durch einen produktspezifischen Scroll-Anker, der neugierig macht auf den nächsten Block (Problem oder Steps):

| Produkt | Scroll-Cue (Vorschlag) |
|---------|----------------------|
| cell | "See the boundaries ↓" |
| ephe | "How the gate works ↓" |
| omega | "The seven steps ↓" |
| skyline | "From folder to district ↓" |
| proofgate | "What the gate checks ↓" |
| enterprise | "What one pipeline means ↓" |

Dies erfordert eine Erweiterung des `ProductDetail`-Interfaces um ein Feld `scrollCue`.

---

## 2. DOPPELTER EINSTIEG: Cover vs. Zone 00 Hero

### Befund

| | Cover (Cover.tsx) | Zone 00 Hero (page.tsx L168–191) |
|---|---|---|
| **Position** | `id="paper-cover"`, z-50, fixed inset-0 — VOLLBILD-ÜBERLAGERUNG | `min-h-screen`, Teil des `<main>`-Scrolljourneys, z-10 |
| **Kicker** | "EPHEMØRA — IN FORMATION" | "The paper world" |
| **Headline** | "Software that knows when to leave." | "One sheet per task. Folded, used, gone." |
| **Value** | Langer Absatz: was Ephemora tut (products.ts L100) | Kürzer: Each sheet is software, bounded, removed, signed record remains |
| **CTA** | Button: "Enter the paper world ↓" | Scroll-Cue (implizit) |
| **Status-Zeile** | "A company in formation · nothing to buy yet" (L121) | — |
| **Wax-Seal** | Deko-Siegel (L122–145) | — |

### Diagnose

Beide Blöcke kommunizieren **dieselbe Botschaft** (Ephemeral + Bounded + Signed Record), aber in unterschiedlichem Ton. Der Nutzer sieht nacheinander:
1. Cover-Screen → liest Value Proposition + "Enter the paper world"
2. Klick auf Enter → Zone 00 Hero erscheint → liest dieselbe Value Proposition in anderer Formulierung

Das erzeugt Redundanz und kostet den entscheidenden ersten Scroll-Moment.

### Empfehlung — Rollenverteilung

| Block | Rolle | Inhalt |
|-------|-------|--------|
| **Cover** (Attention-Gate) | **Marken-Tor.** Ein Satz, ein Bild, ein CTA. Neugier wecken. Nicht erklären. | Nur: Kicker + Headline + Button. Value-Lines hier **streichen** oder auf eine kurze Subline reduzieren. |
| **Zone 00 Hero** (Value-Versprechen) | **Das eigentliche Value-Versprechen.** Hier erfährt der Nutzer WAS er bekommt. | "One sheet per task…" + Subline + Principles-Triptychon (Purpose/Boundary/Evidence). |

**Konkret:** Die lange `coverCopy.value`-Zeile (products.ts L100, gerendert in Cover.tsx L107) gehört an den Hero, nicht aufs Cover. Das Cover sollte max. eine Zeile Subline haben ("Bounded execution for AI agents. Sealed, recorded, removed.") — kurz genug, um in 1.5 Sekunden erfasst zu werden.

---

## 3. CLAIMS-LISTE — AUTORITATIV (Research-verifizierte Verdikte)

**Autoritative Grundlage:** `.qa-browser/specs/research.md` (research-analyst, 2026-11-23), am Code vom PL gegengeprüft. Diese Tabelle + die Copywriter-Direktive darunter sind **verbindlich für den Copywriter**; bei Abweichung gilt research.md. Verifikationsbasis: G2-Self-Check EXIT=0, alle 13 sha256-Pins gegen Platte geprüft; zentrale Einschränkung: bei Status-Records (omega/ephe/proofgate) ist die einzige Quelle die **eigene products.ts** → Substring-Grounding dort **tautologisch** (research.md §0).

**Verdikt-Skala:** BELEGT · TEILWEISE · WIDERSPRUCH · RISIKO

| # | Claim | Code-Quelle | VERDIKT (research.md) |
|---|-------|-------------|------------------------|
| 1 | **Cell: 8/8 attack vectors blocked** | evidence.ts L55–57 | **TEILWEISE** — 8/8 wörtlich belegt (results-JSON, sha256 ✓), aber nur **3/8** sind Live-Capability-Scan (WASI-NOTCAPABLE), **5/8** Runtime-/errno-Proben. Substanz bleibt, "Scan"-Metapher war zu breit. (Claim #1) |
| 2 | **Cell: Cold start 0.485 ms vs. Docker 185.885 ms** | evidence.ts L67–69 | **BELEGT** (Pins ✓) — aber Vergleich WASM-Preview1 vs. volles Docker; Äpfel/Birnen-Gefahr, Setup nicht Zeile-für-Zeile nachgebaut (Confidence mittel). Nur mit Kontext n/Plattform/Datum. (Claim #2, Benchmark) |
| 3 | **Cell: "DSSE v1" signierter Receipt** | evidence.ts L108–112; `public/evidence/cell/` | **WIDERSPRUCH gegen das "DSSE"-Label** — Signatur ist echt (Ed25519, verifiziert inkl. unabhängiger `dsse_verify`), aber der PAE nutzt **LE32-Binär-Längen statt ASCII/Dezimal des offiziellen DSSE-Standards** → ein Fremd-Verifier (in-toto/TUF/securesystemslib) **lehnt ab**. Artefakt bleibt, Label muss weg. (Claim #2) |
| 4 | **Cell: 272 tests passed / 0 failed** | evidence.ts L97–99 | **BELEGT** ✓ |
| 5 | **Cell: 469.02 exec/s (macOS, 8 workers)** | evidence.ts L102–105 | **BELEGT** ✓ |
| 6 | **Cell: "Available" + pip-install** | products.ts L29 | **BELEGT — stärkste Verifikation der ganzen Prüfung:** Live-Install in frische venv EXIT=0, PyPI v1.1.0, BUSL-1.1, 10 Releases. **HALTEN.** (Claim #3) |
| 7 | **EPHE: "Every action checked before it acts"** | product-detail.ts L61, products.ts L39 | **WIDERSPRUCH (Kopie vs. Erreichbarkeit)** — Pre-Action-Gate extern nicht verifizierbar; evidence.ts ist hier selbst ehrlich: "In development — no public run evidence yet" (L258/L274). Der Widerspruch sitzt in der **Marketing-Kopie**, nicht im Evidence-Layer. (Claim #4) |
| 8 | **EPHE: "source is public on GitHub" + CTA + install.sh v0.7.1** | product-detail.ts L75–78; products.ts L41, L43 | **WIDERSPRUCH** — `github.com/bemlerlabs/ephe` → **HTTP 404** (alle Kasing-Varianten), API 404, Org `bemlerlabs` existiert **ohne öffentliche Repos**, `install.sh` → **404**. "Source public on GitHub" ist derzeit nicht belegbar, der One-Line-Installer ist **gebrochen**. (Claim #4) |
| 9 | **EPHE: "Built with Bemlerlabs"** | products.ts L39–41, evidence.ts L266 | **RISIKO** — Kooperation ist erklärte Tatsache der Site-Daten, aber jeder "Beleg" ist selbst-referenziell und der Link läuft ins 404. erwähnen ja, **Trust-Elevation verboten** (s. §4). (Claim #4) |
| 10 | **ØMEGA: 7 Schritte, Apache-2.0, "method not benchmark"** | products.ts L50 | **BELEGT** — Repo existiert (200), listet **exakt** die 7 Schritte + Rigor-Modi; LICENSE = Apache-2.0 ✓; Site vermarktet korrekt als Methode. **HALTEN.** (Claim #5) |
| 11 | **Skyline: local-first, Apache-2.0** | product-detail.ts L121 | **BELEGT** — LICENSE lokal Apache-2.0, Repo API 200 ✓ (Claim #8) |
| 12 | **ProofGate: "11 passing, offline"** | products.ts L81; Record evidence.ts L277–296 | **BELEGT (substanziell), Grounding ausstehend** — Repo `MichaelS1011/Ephemora-ProofGate` existiert, `test_verifier_negative.py` enthält **exakt 11 `def test_`-Methoden**, offline. ABER: evidence.ts pinnt nur products.ts (tautologisch, G2-Prüfung nicht unabhängig); Tests laufen unter `skipUnless` auf Fixture-Keys. → **"Grounding auf echtes Repo+sha256 der Testdatei ausstehend."** (Claim #6) |
| 13 | **Enterprise: "18/18 scenarios contained; 10/10 probes blocked"** | evidence.ts L311–315 | **RISIKO — Irreführung durch Auslassung** — Artefakt zeigt `scenarios_na_per_design: 16`, nur **2 Szenarien live beprobt** (10/10 Proben blockiert, 0 Escapes); Rohe Host-Evidenz **REDACTED**; Pipeline **not released** → "re-run every check yourself" gilt hier **nicht**. Die condition zitiert "Cell NOT scored", aber **nicht** das 16/18-N/A. Offener Caveat **im sichtbaren Text** verlangt, nicht nur in condition. (Claim #7) |
| 14 | **Lizenzen: BUSL-1.1 = source-available; Apache-2.0 = OSS; Enterprise proprietary** | products.ts L29/L41/L52/L63/L79/L89 | **BELEGT** — kein OSS-Washing; BUSL korrekt als "source-available, not open source" (auch evidence.ts L7 Regel); PyPI-Badge BUSL ✓. **HALTEN.** (Claim #8) |
| 15 | **"A company in formation · nothing to buy yet"** | Cover.tsx L121 | **BELEGT (faktisch wahr)** — kein Preis/Checkout/Cart im Repo, Cell = gratis pip-Install. Kein Faktenfehler; Rest = Tonfall/Sichtbarkeit vs. Cell-Badge (unten). |
| 16 | **"not yet a legal entity"** | page.tsx L332 | **BELEGT** — transparent, ehrlich. |

### "Nothing to buy yet" — Fazit nach QA-Korrektur (PL-Grep, 2026-11-23)

**Zurückgenommen:** Die Erst-Einstufung "faktisch falsch" war unzulässig. Grep belegt: **kein Preis, kein Checkout, kein Cart im gesamten Repo**; Cell = kostenloser pip-Install. Cover.tsx L121 "A company in formation · nothing to buy yet" ist damit **faktisch wahr**. Die Zeile wird **nicht gelöscht und nicht umformuliert** — das Löschen einer wahren Aussage wäre auf einer Evidence-Marke selbst ein Über-Claim.

**Die echte Baustelle ist Tonfall/Sichtbarkeit, nicht Fakt:** Das Cover sagt "nothing to buy yet", während der Cell-Chip "Available" sagt plus CTA "Install Cell" (products.ts L29). Beides ist korrekt — "Available" meint *frei installierbar*, käuflich ist nichts — aber der Leser muss sich das selbst zusammenbauen. Auflösung als Reihenfolge-/Badge-Frage:

1. **Badge-Klärung:** Cell-Status zu "Available — free on PyPI · nothing to buy". Das "nothing to buy" wandert bewusst **mit auf die Produktseite**, damit sich Cover-Aussage und Produkt-Badge bestätigen statt zu widersprechen.
2. **Reihenfolge:** Evidence/Wert zuerst, Verfügbarkeits-Status danach. Das "Available"-Badge nie unkommentiert neben preisartig wirkenden CTAs ("Get Cell" bleibt neutraler Install-CTA).
3. **Kein neuer Claim:** keine "buy"-Verben, keine Preis-Andeutung, keine Verknappungs-Sprache. So bleibt die Ehrlichkeit der Cover-Zeile der Trust-Gewinn, statt ihn zu kosten.

### Copywriter-Direktive: erlaubte / verbotene Formulierungen je Claim

Verbindlich für `/` und alle 6 Subpages. Quelle der Verdikte: research.md (PL-gegengeprüft). "Verboten" heißt: kein Text der Site darf das — auch nicht sinngemäß.

| Claim | VERDIKT | ERLAUBT | VERBOTEN |
|-------|---------|---------|----------|
| Cell Laufzeit-Beleg | WIDERSPRUCH (nur beim "DSSE"-Label) | **"kryptografisch signierter Lauf-Beleg (Ed25519) mit prüfbarem sha256"**; "signierter Execution-Receipt (DSSE-artiges Envelope)"; Verweis auf `ephemora-cell verify … --key cell-receipt.pub` | Jede Andeutung, der Receipt sei **"nach DSSE-Standard"** oder **"von jedem Standard-Tool / in-toto / TUF verifizierbar"** — ein Fremd-Verifier lehnt den PAE ab (research.md Claim #2) |
| EPHE "source public on GitHub" + Installer | WIDERSPRUCH | Nur was evidence.ts selbst ehrlich sagt: **"In development — no public run evidence yet"**; "Built with Bemlerlabs"; **"source available to partners / repo private during development"** | GitHub-Link als Beleg für öffentliche Quellen; Hinweis auf `install.sh`/One-Line-Installer; Versions-Pin `v0.7.1` — alles 404 (research.md Claim #4) |
| EPHE "checked before acts" | WIDERSPRUCH (extern nicht verifizierbar) | Als **Design-Absicht** rahmen: "Designed to check every action against your rules — not yet publicly evidenced" + ehrlicher Status |Behaupten, die Prüfung sei bereits belegt/verifizierbar |
| Cell "Available" + pip | BELEGT | Genau so stehen lassen (Available, pip, PyPI v1.1.0, kostenlos) | Kauf-/Preis-Framing, "buy"-Verben, Versions-Claims > 1.1.0 |
| Cell 8/8-Vektoren | TEILWEISE | **"8/8 Blockier-Vektoren verifiziert — davon 3 per Live-Capability-Scan, 5 per Runtime-/errno-Probe"** | Pauschal "live capability scan" für alle 8; "100 % sicher"-Framing |
| Cell Cold Start 0.485 ms | BELEGT (Vergleich Fairness mittel) | Zahl mit n=300/n=100, Plattform (macOS-M5), Datum, wasmtime-Version — WASM-Sandbox vs. Container klar benennen | "400× schneller"-Extrapolation ohne Kontext |
| ØMEGA 7 Schritte | BELEGT | Wie heute: 7 Schritte, **Methode/Regelwerk**, Apache-2.0 | Benchmark-/Performance-Andeutung; "verifiziert Ergebnisse" als runtime-Claim |
| ProofGate "11 passing, offline" | BELEGT, Grounding ausstehend | "11 Negativ-/Positiv-Tests, offline ausführbar — im öffentlichen Testnet-Repo" + Hinweis "evidence pin auf Test-File folgt" | Darstellung als **G2-unabhängig geerdet**, solange der Source-Pin auf products.ts zeigt |
| Enterprise 18/18 | RISIKO (Irreführung durch Auslassung) | **"2 Szenarien live beprobt: 10/10 Proben blockiert, 0 Escapes; 16 Szenarien sind architektonisch N/A (nicht gemessen); Pipeline nicht released"** — Caveat im sichtbaren Text | "18/18 scenarios contained" ohne Caveat im Text (condition-Fußnote genügt nicht); "you can re-run every check yourself" für Enterprise (Host-Evidenz REDACTED); Implikation, Cell sei mit dem Run scored |
| Lizenzen | BELEGT | BUSL-1.1 = **"source-available, not open source"**; Apache-2.0 = open source; Enterprise = proprietary | "open source" für BUSL-Produkte (Cell, ephe, ProofGate) — ohnehin Regel in evidence.ts L7 |
| "nothing to buy yet" | BELEGT (wahr) | Genau so beibehalten (Cover.tsx L121); optional ergänzend am Cell-Badge: "free on PyPI · nothing to buy" | "buy"-Verben, Preis-Andeutung, Verknappung — und **kein Löschen der wahren Cover-Zeile** |

---

### Befund

Bemlerlabs wird erwähnt an:
- products.ts L39 (`plain`), L40 (`bullets`), L41 (`href`)
- product-detail.ts L75 (proof-Text)
- evidence.ts L266 (Fact "Built with", proof: "Bemlerlabs")
- page.tsx L337 (Company-Section: "Engineering partner: Bemlerlabs (Ephe)")

**IST-Sichtbarkeit:**
- Auf der **EPHE-Produktseite**: Erwähnt in `plain`-Text (Hero-Area der Hauptseite) und im `proof`-Block (Scroll-Ebene).
- Auf der **Hauptseite**: In der Company-Section (Zone 10) als eine von 4 Definition-List-Zeilen.
- **NICHT sichtbar:** Kein Logo, keine Verlinkung zu einer Bemlerlabs-Website (nur GitHub org), keine separate Trust-Sektion.

**Research-Fakt (Claim #4):** `github.com/bemlerlabs/ephe` → HTTP **404** (alle Kasing-Varianten), API 404; die Org `bemlerlabs` existiert, hat aber **keine öffentlichen Repos**; `install.sh` v0.7.1 → **404**.

### Empfehlung (nach Research-Korrektur)

1. **Keine Trust-Elevation.** Jeder "Beleg" der Kooperation ist derzeit selbst-referenziell (products.ts/Evidence-Fact) und die einzigen externen Link-Ziele laufen ins 404. Ein Trust-Badge/Siegel, das auf 404 zeigt, ist für eine Evidence-Marke der Maximal-Schaden. Die ursprüngliche Empfehlung (Hero-Badge + Verlinkung) gilt **erst wieder**, wenn Repo oder Unternehmensseite öffentlich sind.
2. **Erwähnung bleibt — als Status, nicht als Beweis.** "Built with Bemlerlabs" (evidence.ts L266) und "Engineering partner: Bemlerlabs (Ephe)" (page.tsx L337) sind ehrliche Status-Angaben der Site-Daten und dürfen stehen.
3. **ephe-Seite sofort ent-scharfen (Kopie, kein Code):** product-detail.ts L75–78 "source is public on GitHub … under BUSL" + CTA "View source" → github.com/bemlerlabs/ephe muss weichen bis zur Veröffentlichung: **"source available to partners — talk to us"** + CTA → mailto ephem0ra@proton.me. Install-Snippet (products.ts L43) entfernen, bis der Pfad funktioniert (research.md Claim #4 AKTION).
4. **Hintergrund-Check klären:** Existiert eine Bemlerlabs-Website/LinkedIn oder eine gemeinsame öffentliche Referenz? Belegbar erst dann: Badge "In development with Bemlerlabs" + Verlinkung. Bis dahin gilt Ziffer 1.

---

## 5. ENTERPRISE-ERWARTUNGSMANAGEMENT

### Befund

- products.ts L86–94: Status "Not released", snippet: "" (leer), CTA = mailto:ephem0ra@proton.me
- product-detail.ts L163–189: Problem gut beschrieben (Pipeline-Stitching), aber proof = "not released, nothing to install or buy today"
- evidence.ts L300–331: Hat EINEN Fact (18/18 contained) — aber explizit Enterprise-pipeline-spezifisch, NICHT über Cell verifizierbar
- Kein Prozess, kein Zeithorizont, kein Ansprechpartner definiert

**Das Problem:** Enterprise ist die verkaufswichtigste Seite für CTOs/Security-Teams, aber sie liefert nach dem Klick auf "Talk to us" nur eine Mailadresse. Der Nutzer weiß nicht:
- Was passiert nach dem Klick?
- Wer antwortet?
- Wie lange dauert eine Antwort?
- Was wird von ihm erwartet?
- Worauf kann er sich konkret einlassen?

### Empfehlung — Vorgabe an Copywriter/CRO

**Nach dem Mailto-Klick MUSS der Nutzer Folgendes erwarten dürfen (und auf der Seite lesen können):**

| Feld | Vorgabe | Platzierung |
|------|---------|-------------|
| **Prozess** | "You write → We reply within 3 business days → Intro call (30 min) → Scoping of your pipeline → Pilot proposal." | Unter CTA auf der Enterprise-Seite |
| **Zeithorizont** | "First design partners onboarding Q1 2027" (falls zutreffend) oder "currently in design-partner phase" | Im proof-Block |
| **Ansprechpartner** | "Michael Soppa — initiator. He replies himself." | Neben mailto (baut Vertrauen: kein Vertriebs-Team) |
| **Erwartung an den Nutzer** | "Tell us: what code runs in your pipeline today, what you need sealed, and what a signed proof would unblock." | Als Subline unter dem CTA |

**Kein Marketing-Blabla:** Keine "Book a demo"-Floskel, kein "Fill out our form". Ein konkreter Prozess-Satz + eine konkrete Bitte an den Nutzer.

**Zusätzlich:** Der 18/18-Claim (evidence.ts L311) sollte auf der Enterprise-Seite sichtbar im EvidenceInspector auftauchen — er ist dort bereits verankert (`EvidenceStamp productId="enterprise"`), also muss er nur im `proof`-Text referenziert werden, statt nur "not released" zu sagen. **Bedingung (Research Claim #7):** die Referenz darf nie "18/18 scenarios contained" ohne den offenen Caveat im sichtbaren Text sein — "2 Szenarien live beprobt: 10/10 Proben blockiert, 0 Escapes; 16 Szenarien architektonisch N/A (nicht gemessen); Pipeline nicht released". "You can re-run every check yourself" ist für Enterprise tabu (Host-Evidenz REDACTED).

---

## 6. STATUS/LIZENZ-KLARHEIT: BUSL-1.1 + "Pre-release"

### Befund

- BUSL-1.1 korrekt als "source-available" gekennzeichnet (products.ts, product-detail.ts, evidence.ts L7)
- Pre-release-Status auf 5/6 Seiten (alles außer Cell) mit "nothing to buy" / "not released" kommuniziert
- Cell ist verfügbar (PyPI) und der Cover sagt "nothing to buy yet" — beides **faktisch wahr** (nichts ist käuflich; Cell ist gratis installierbar). Die Wahrnehmungsspannung ("Available"-Badge vs. "nothing to buy") ist eine Tonfall-/Badge-Frage, kein Faktenfehler — Auflösung siehe §3, "nothing to buy yet".

### Problem

1. **BUSL-1.1 ist unbekannt:** Die Zielgruppe (technical founders, CTOs) kennt MIT/Apache, aber BUSL-1.1 ist selten. Ohne Erklärung lesen sie "not open source" → Misstrauen ("vielleicht closed source, vielleicht lock-in").

2. **Pre-release vs. Evidence:** Der Nutzer sieht sha256-gepinnte Quellen und signierte Lauf-Belege → erwartet Produktreife. Dann: "not released" → "Wofür dann der Aufwand?"

### Empfehlung

**BUSL-1.1 — Erklärung einbauen (ein Satz, nicht mehr):**

> "BUSL-1.1 means: the full source is public and readable today, the licence converts to Apache-2.0 after four years. You can audit everything now. You just cannot resell it as a competing product."

Platzierung: Im `proof`-Text von cell, ephe, proofgate (product-detail.ts) — dort steht bereits "source-available, not open source" → um diesen einen Erklär-Satz ergänzen.

**Pre-release — als Feature rahmen statt als Mangel:**

| Statt | Besser |
|-------|--------|
| "Not released. Nothing to install or buy." | "Pre-release: built in public. The source is public and auditable, the evidence is real, the company is forming. Early partners shape what ships." (Bei BUSL-Produkten nie "the source is open" — es heißt source-available, s. Direktive §3) |
| Cell-Badge nur "Available" | "Available — free on PyPI · nothing to buy" (die wahre Cover-Zeile "nothing to buy yet" bleibt unverändert; das Badge bestätigt sie, statt ihr zu widersprechen) |

Der "in-public-building"-Rahmen nutzt die Evidence-Landschaft als Beweis von Fortschritt statt als Widerspruch zum Status.

---

## TOP-5 PRIORITÄTEN

| # | Priorität | Aktion | Begründung (Datei:Zeile) |
|---|-----------|--------|--------------------------|
| **P0** | **EPHE: gebrochene Quell-Claims ent-schärfen** | "source is public on GitHub" + CTA "View source" + install.sh v0.7.1 → alles 404 (research.md Claim #4). Für eine Evidence-Marke ist ein ins Leere führender "View source" der größte einzelne Vertrauensschaden auf der Seite. Bis zur Veröffentlichung: "source available to partners — talk to us", CTA → mailto. | products.ts:41,43; product-detail.ts:75–78 |
| **P0** | **Enterprise: 16/18-N/A-Caveat in den sichtbaren Text** | "18/18 scenarios contained" ohne Caveat = Irreführung durch Auslassung (research.md Claim #7). Vorgabe-Formulierung: "2 Szenarien live beprobt: 10/10 Proben blockiert, 0 Escapes; 16 Szenarien architektonisch N/A (nicht gemessen); Pipeline nicht released". "re-run every check yourself" für Enterprise streichen. | evidence.ts:311–315; product-detail.ts:163–189 |
| **P0** | **DSSE-Label korrigieren** | "DSSE receipt/DSSE v1" → "kryptografisch signierter Lauf-Beleg (Ed25519) mit prüfbarem sha256"; jede Andeutung von Standard-/in-toto/TUF-Verifizierbarkeit streichen, bis der PAE spec-konform ist. Signatur selbst ist echt — nur das Label ist ein WIDERSPRUCH (research.md Claim #2). | evidence.ts:108–112; §3 Direktive |
| **P1** | **Verfügbarkeits-Ton: Cover ↔ Cell-Badge** | Cover-Zeile "nothing to buy yet" **bleibt** (faktisch wahr — kein Preis/Checkout im Repo, Cell frei via pip; kein Faktenfehler, keine Löschung). Auflösung als Badge-/Reihenfolge-Frage: Cell-Badge → "Available — free on PyPI · nothing to buy"; Verfügbarkeits-Status erst nach Evidence/Wert. | Cover.tsx:121; products.ts:29 |
| **P1** | **Template- & Redundanz-Programm** | (a) Cover/Hero-Rollenverteilung: coverCopy.value (products.ts L100–101) vom Cover in den Hero; Cover max. eine Subline. (b) 6× identisches "Scroll to understand ↓" → produktspezifisches `scrollCue`-Feld. Beides: austauschbares Template-Feeling vs. Evidence-Anspruch. | Cover.tsx:100,107; page.tsx:168–191; ProductWorld.tsx:101 |

**P2 (Engineering, keine Copy-Änderung):** ProofGate-Grounding nachrüsten — evidence.ts-`source` von products.ts auf das echte Repo `MichaelS1011/Ephemora-ProofGate` + Test-File `test_verifier_negative.py` mit sha256 umstellen, damit die G2-Prüfung unabhängig wird; Claim selbst ist haltbar ("11 passing, offline" numerisch korrekt, research.md Claim #6). Gleiches Muster bei ephe (L268–273) und omega beheben.

---

*End of positioning paper.*
