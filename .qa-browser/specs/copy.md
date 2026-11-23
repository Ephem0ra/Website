# Final EN Copy — Ephemora Paper World

**Autor:** copywriter (delegiert von `lead`) · **Datum:** 2026-11-23
**Scope:** NUR diese Datei. Kein Code, kein Design. task-Status bleibt in_progress — Abnahme durch PL.
**Grundlagen (Konfliktrang):** 1. `research.md` (faktische Verdikte) → 2. `pmm.md` Rev. 2 (§3 CLAIMS-DIREKTIVE, §6 Maßnahmen) → 3. AGENTS.md.
**Wahrheitsregel:** Keine erfundene Zahl/Logo/Testimonial. Nicht belegte Zahlen sind als `[illustrativ — nicht verifiziert]` gebrandmarkt.

**Global-Wortlaut-Regel (gilt für JEDEN Proof-Text der ganzen Site, auch evidence.ts-Labels):**
Der Lauf-Beleg heißt ausschließlich:
> **a cryptographically signed run record (Ed25519) with a verifiable sha256**

Verboten überall: „DSSE", „DSSE v1", „in-toto", „TUF", „verifiable by any standard tool / any standard verifier" (research.md Claim #2/#3 — Fremd-Verifier lehnt den PAE ab). `ephemora-cell verify … --key cell-receipt.pub` als Verifikationsweg nennen ist erlaubt.

---

## 1 · Cover (`Cover.tsx` + `coverCopy` in products.ts)

Rollenverteilung gemäß pmm.md §6 P1: `value` wandert vom Cover in den Hero (dort §2). Cover behält maximal EINE Subline. Die Status-Zeile ist faktisch wahr (pmm Claim #15) und BLEIBT sinngemäß erhalten — kein Löschen, kein Umformulieren zu einem Faktfehler.

| Feld | FINALER STRING (EN) | Begründung (DE) | Verdikt-Ref. |
|---|---|---|---|
| kicker | `EPHEMØRA — IN FORMATION` | Bewusst beibehalten: ehrlich, kein Über-Claim, passt zum „in formation"-Trust-Ton. | pmm Claim #15/#16 (BELEGT) |
| headline | `Software that knows when to leave.` | Bewusst beibehalten: unverwechselbarer Marken-Hook, keine Fakt-Behauptung. | pmm §1.1 |
| subline (einzige) | `Scroll into a paper world. Each product does one job, stays inside its bounds while it works, and leaves cleanly when it is done.` | Unverändert behalten — die `value`-Zeile wandert in den Hero, damit das Cover max. EINE Subline trägt (Redundanz-Programm pmm §6 P1). | pmm §6 P1 |
| value → HERO | (siehe §2, wandert) | Nicht auf dem Cover löschen, sondern umziehen: Rollenverteilung Cover = Einlass, Hero = Wertversprechen. | pmm §6 P1 |
| button | `Enter the paper world` | Bewusst beibehalten: verlinkt nicht „kaufen", reißt keine Erwartung; kein buy-Verb. | pmm §3 „nothing to buy yet"-Zelle (VERBOTEN: buy-Verben) |
| status line | `A company in formation · nothing to buy yet` | BLEIBT sinngemäß wörtlich: faktisch wahr (kein Preis/Checkout/Cart; Cell = gratis PyPI). Löschen wäre selbst ein Über-Claim auf einer Evidence-Marke. | pmm Claim #15; research.md (kein Kauf im Repo) |
| cell badge (Chip, wenn auf Cover sichtbar) | `Available — free on PyPI · nothing to buy` | Klärt Tonfall-Kollision Cover↔Cell-Chip: „Available" = frei installierbar, nicht käuflich; Evidence/Wert steht vorn, Status danach; kein kaufen-Verb. | pmm §3 Auflösung 1–3 |

---

## 2 · Zone 00 Hero (`page.tsx` L168–191)

Der Hero übernimmt die wandernde value-Zeile (pmm §6 P1) und den tragenden Markensatz (pmm §1.1). Bewusst beibehalten: Kicker + heroWords-H1.

| Feld | FINALER STRING (EN) | Begründung (DE) | Verdikt-Ref. |
|---|---|---|---|
| kicker | `The paper world` | Bewusst beibehalten — Ortsmarke, kein Claim. | pmm §1.1 |
| headline (heroWords) | `One sheet per task. Folded, used, gone.` | Bewusst beibehalten: Merksatz des Papiers; die pmm-Empfehlung („Every run sealed…") wandert als Marken-Zeile in die Subline, damit die Wort-Falt-Animation unangetastet bleibt. | pmm §1.1 |
| subline | `Every run sealed. Every result provable. Then gone. Ephemora runs AI agents and untrusted code in sealed, single-use environments — what survives is a cryptographically signed run record (Ed25519) with a verifiable sha256.` | Aufnahme der vom Cover gewanderten value-Zeile, komprimiert auf den Markensatz §1.1 + den erlaubten Proof-Wortlaut (kein DSSE-Standard-Hinweis). Kein Kauf-/Preis-Framing. | pmm §1.1, §6 P1; §3-Zelle „Cell Laufzeit-Beleg" (ERLAUBT); research.md Claim #2/#3 |
| principle · Purpose | `Purpose — Every task starts with a reason and an end.` | Bewusst beibehalten — Absichtserklärung ohne Belegdruck. | pmm §1.1 |
| principle · Boundary | `Boundary — It can only touch what it was allowed to touch.` | Bewusst beibehalten — Kernversprechen des Sandbox-Modells; für Cell durch Blockier-Vektoren gestützt. | research.md Claim #1 |
| principle · Evidence | `Evidence — What happened leaves a signed record you can check after it is gone.` | Präzisiert: „provable" → konkret „signed record you can check"; deckt sich mit erlaubtem Ed25519-Wortlaut, ohne Standard-Anspielung. | §3-Zelle „Cell Laufzeit-Beleg"; research.md Claim #2 |

---

## 3 · Produkt-Heros (`ProductWorld.tsx` L101 scrollCue; Hooks aus `product-detail.ts`)

Grundlage: pmm §1.2-Empfehlungen. Kein scroll-craft-Klischee („scroll to explore/understand"), kein „01 / 06"-Zähler — das 6× identische `Scroll to understand ↓` (ProductWorld.tsx L101) wird durch produktspezifisches Feld `scrollCue` ersetzt.

### 3.1 Cell

| Feld | FINALER STRING (EN) | Begründung (DE) | Verdikt-Ref. |
|---|---|---|---|
| hook | `Code runs sealed. Your machine never knows it was there.` | pmm §1.2-Empfehlung übernommen; ersetzt mehrdeutiges „keep everything you do". | pmm §1.2 |
| subline | `A sealed, single-use sandbox — keyless, dependency-free. 8/8 blocking vectors verified: 3 by live capability scan, 5 by runtime/errno probe. Every run leaves a cryptographically signed run record (Ed25519) with a verifiable sha256.` | Bewusst beibehalten: PyPI-Verfügbarkeit, der präzisierter Vektor-Wortlaut (nicht pauschal „live capability scan"), erlaubter Receipt-Wortlaut statt DSSE. | research.md Claim #1 (TEILWEISE), Claim #2/#3; §3-Zellen „Cell 8/8", „Cell Laufzeit-Beleg" |
| primary CTA | `Install from PyPI — free` | PyPI-CTA, aber mit „free" gegen Kauf-Missverständnis; kein buy-Verb. | pmm Claim #6 (BELEGT); §3 „nothing to buy yet" |
| secondary CTA | `Read the source` | Unverändert beibehalten (BUSL-Text im Proof-Block regelt Lizenz-Ehrlichkeit). | research.md Claim #8 |
| scrollCue | `Open the sealed room ↓` | Produktspezifisch, neugierig machend, kein scroll-Klischee, kein Zähler. | pmm §6 P1(b) |

### 3.2 EPHE

| Feld | FINALER STRING (EN) | Begründung (DE) | Verdikt-Ref. |
|---|---|---|---|
| hook | `It acts inside your lines. Outside: it can't.` | pmm §1.2-Empfehlung; Rahmen als Design-Absicht — der Beleg-Status steht sofort ehrlich darunter. | pmm §1.2; §3-Zelle „EPHE checked before acts" |
| subline | `Designed to check every action against the rules you set, and record it after. In development with engineering partner Bemlerlabs — no public run evidence yet.` | Bewusst beibehalten: „Designed to … — not yet publicly evidenced"-Rahmung, ehrlicher Status direkt im Hero; Bemlerlabs nur erwähnt, nicht trust-erhöht. | pmm Claim #7/#9; evidence.ts L258/L274 |
| primary CTA | `Source available to partners — talk to us` (mailto:ephem0ra@proton.me?subject=EPHE%20source%20access) | Ersetzt „View on GitHub": Repo ist 404; kein GitHub-Link, kein install.sh, kein v0.7.1-Pin. | pmm Claim #8 (WIDERSPRUCH); §3-Zelle „EPHE source public"; research.md Claim #4 |
| secondary CTA | `—` (bewusst entfernt — es gibt keinen ehrlich verlinkbaren zweiten Link) | Jeder zweite externe Link wäre erfunden; Redundanz-Schutz vor 404. | pmm Claim #8; pmm §4 (Bemlerlabs 404) |
| snippet (products.ts) | `""` (bewusst geleert) | Der `curl … install.sh` One-Liner führt ins 404 und ist als Installer-Claim verboten. | pmm Claim #8; research.md Claim #4 |
| scrollCue | `See what is real today ↓` | ehrlicher Status als Neugier-Haken statt Feature-Versprechen. | pmm §6 P1(b); Claim #7 |

### 3.3 ØMEGA

| Feld | FINALER STRING (EN) | Begründung (DE) | Verdikt-Ref. |
|---|---|---|---|
| hook | `An agent says “I verified.” ØMEGA is the rulebook that makes it show its work.` | pmm §1.2-Hook, aber als Methode/Regelwerk gefasst statt als Runtime-Verifikations-Claim („shows you the verification" wäre Runtime-Andeutung → verboten). | §3-Zelle „ØMEGA 7 Schritte" (VERBOTEN: runtime-Claim); research.md Claim #5 |
| subline | `Seven fixed steps — scan, verify, think, strategize, execute, validate, report. No model, no runtime. One rule at the center: never claim what you did not verify. Apache-2.0, word-for-word in the public repo.` | Bewusst beibehalten: die 7 Schritte sind exakt im Repo belegt; Apache-2.0 verifiziert; keine Benchmark-/Leistungs-Andeutung. | pmm Claim #10 (BELEGT); §3-Zelle „ØMEGA 7 Schritte" |
| primary CTA | `Read the method on GitHub` | Repo existiert (API 200); Framing „method". | research.md Claim #5 |
| secondary CTA | `Ask about the method` (mailto:ephem0ra@proton.me?subject=ØMEGA%20method) | Kontakt statt erfundener Demo. | — |
| scrollCue | `Walk the seven steps ↓` | Produktspezifisch, verankert an der belegten Schritt-Zahl. | pmm §6 P1(b); Claim #10 |

### 3.4 Skyline

| Feld | FINALER STRING (EN) | Begründung (DE) | Verdikt-Ref. |
|---|---|---|---|
| hook | `Walk a codebase like a city. Teach it like one.` | Bewusst beibehalten — pmm selbst: stärkster, unverwechselbarster Hook. | pmm §1.2; research.md Claim #8 |
| subline | `Folders are districts, files are buildings, findings light up as beacons. Built for schools and universities to teach real code — runs entirely on your machine. Apache-2.0.` | Bewusst beibehalten: Bild + Zielgruppe + local-first; Apache-2.0 verifiziert. | pmm Claim #11 (BELEGT) |
| primary CTA | `Open the repo on GitHub` | Repo existiert (API 200), Lizenz Apache-2.0 ✓. | research.md Claim #8 |
| secondary CTA | `Plan a classroom pilot` (mailto:ephem0ra@proton.me?subject=Skyline%20classroom%20pilot) | Klarer, kleiner nächster Schritt für die Bildungs-Zielgruppe; kein Feature-Claim. | pmm §1.2 |
| scrollCue | `Tour the districts ↓` | Produktspezifisch (Stadt-Metapher), kein Klischee, kein Zähler. | pmm §6 P1(b) |

### 3.5 ProofGate

| Feld | FINALER STRING (EN) | Begründung (DE) | Verdikt-Ref. |
|---|---|---|---|
| hook | `Ship on proof. Not on someone's word.` | pmm §1.2: proaktiv statt passiv-aggressiv; ersetzt „No code change passes on someone's word." | pmm §1.2 |
| subline | `An agent gets paid only when independent evidence checks out — it runs inside Cell and holds no payment key. Testnet prototype: 11 passing, offline, in the public testnet repo. You can run them yourself.` | Bewusst beibehalten: „11 passing, offline" numerisch korrekt (exakt 11 `def test_` im Repo). Für ProofGate bleibt „re-run yourself" erlaubt — das Verbot gilt nur für Enterprise. Kein G2-unabhängig-Framing (Grounding folgt durch Engineering). | research.md Claim #6; pmm Claim #12; §3-Zellen „ProofGate", „Enterprise 18/18" |
| primary CTA | `Open the testnet repo` | Kein „View on GitHub" als Beleg-Inszenierung; ehrlich „testnet repo". | pmm Claim #12 |
| secondary CTA | `Run the 11 checks yourself` (href: Repo-Testdatei `apps/api/tests/test_verifier_negative.py`) | Konkreter, prüfbarer Selbsttest — genau das Differenzierende. | research.md Claim #6 |
| scrollCue | `Watch the payout fail honestly ↓` | Produktkern (Negativ-Pfad: kein Beweis → kein Geld), kein Klischee. | pmm §6 P1(b) |

### 3.6 Enterprise

| Feld | FINALER STRING (EN) | Begründung (DE) | Verdikt-Ref. |
|---|---|---|---|
| hook | `Policy in. Signed proof out. Nothing in between escapes.` | pmm §1.2-Empfehlung; der zwingende Caveat (kein Over-Claim) steht im sichtbaren proof-Text darunter (§4). | pmm §1.2; §3-Zelle „Enterprise 18/18" |
| subline | `One governed pipeline: policy, guard, execute, signed proof. Not released — nothing to install or buy today. Ephemora is a company in formation; talk to us if you want to shape what this becomes.` | Erwartungsmanagement schon im Hero: nicht released, nichts zu kaufen, Mitgestalten statt kaufen; „signed proof" nur im erlaubten Ed25519-Wortlaut-Kontext. | pmm Claim #13; evidence.ts L301/L331; §3-Zelle „nothing to buy yet" |
| primary CTA | `Talk to the founder` (mailto:ephem0ra@proton.me) | Bewusst beibehalten; Prozess + Zeithorizont folgen als eigene Zeile (§4). | — |
| secondary CTA | `—` (bewusst entfernt — kein externes Artefakt existiert) | Jeder zweite Link wäre erfunden. | pmm Claim #13 |
| scrollCue | `See what is measured — and what isn't ↓` | Bewusst beibehalten: macht den Pflicht-Caveat zum Vertrauens-Feature statt Verstecken. | §3-Zelle „Enterprise 18/18" |

---

## 4 · Enterprise-Erwartungsmanagement (`product-detail.ts`, enterprise-Feld `proof` + CTA-Prozess)

Vollständiger sichtbarer Text. Der PFLICHT-Caveat steht **im sichtbaren Text**, nicht nur in einer condition-Fußnote; **„you can re-run every check yourself" darf hier NICHT stehen** (Host-Evidenz REDACTED; Verbot aus §3-Zelle „Enterprise 18/18").

| Feld | FINALER STRING (EN) | Begründung (DE) | Verdikt-Ref. |
|---|---|---|---|
| proof (vollständig) | `Ephemora Enterprise is not released. There is nothing to install or buy today. Evidence so far, stated honestly: 2 scenarios live-verified (10/10 probes blocked, 0 escapes); 16 of 18 vectors are not-applicable-by-design and were NOT measured; pipeline not released. The benchmark mapping is UK AISI sandbox_escape_bench (2026-09-10); raw host evidence is redacted, so re-running checks yourself is not possible today — we will say so plainly on any call. Ephemora is a company in formation — talk to us if you want to shape what this becomes.` | Bewusst beibehalten: verlangt exakt den Pflicht-Caveat-Wortlaut der Aufgabe, plus Transparenz über REDACTED und die klare Absage des „selbst nachprüfen"-Versprechens an Enterprise. Keine Implikation, Cell sei in diesem Run scored (die Bedingung gehört zu Cell, nicht hierher). | research.md Claim #7 (RISIKO: Irreführung durch Auslassung); pmm Claim #13; §3-Zelle „Enterprise 18/18" |
| process line (unter CTA) | `What happens after the mail: you write us — the founder replies personally, typically within 2 working days [illustrativ — nicht verifiziert; vom Founder zu bestätigen] — then a 30-minute call about your pipeline. No sales funnel, no reseller.` | Verlangter „was passiert nach der Mail"-Prozess mit Zeithorizont; der Zeithorizont ist eine Betriebs-Zusage, keine belegte Zahl → als illustrativ gebrandmarkt. Kein Kauf-/Verknappungs-Framing. | §3-Zelle „nothing to buy yet"; Wahrheitsregel |
| CTA (primary) | `Talk to the founder` (mailto:ephem0ra@proton.me) | Bewusst beibehalten — ehrlich, direkt, kein Formular-Funnel. | — |

---

## 5 · DSSE/Proof-Wortlaut — GANZE SEITE (verbindliche Ersetzungstabelle)

| Stelle | IST (zu ersetzen) | FINAL (EN) | Begründung (DE) | Verdikt-Ref. |
|---|---|---|---|---|
| überall | „DSSE v1 envelope" / „DSSE receipt" / „signed receipt … DSSE" | `a cryptographically signed run record (Ed25519) with a verifiable sha256` | Einziger erlaubter Wortlaut; PAE ist kein echtes DSSE (LE32 statt ASCII), Fremd-Verifier lehnt ab. | research.md Claim #2/#3; pmm §3-Zelle „Cell Laufzeit-Beleg" |
| proofgate product-detail proof | „A cryptographically signed DSSE envelope stands behind every payout." | `Every payout claim stands behind a cryptographically signed run record (Ed25519) with a verifiable sha256.` | Streicht das DSSE-Label, behält das Beweismuster. | research.md Claim #2/#3 |
| cell product-detail step 3 | „… remains — evidence you can check later." | `When the job ends, the sandbox is destroyed. What survives is a cryptographically signed run record (Ed25519) with a verifiable sha256 — verify it with ephemora-cell verify cell-receipt.json --key cell-receipt.pub.` | Erlaubter Wortlaut + der real funktionierende CLI-Verifikationsweg. | pmm §3 (ERLAUBT-Spalte) |
| cell benefit #3 | „Nothing survives the run except a signed record" | `Nothing survives the run except a cryptographically signed run record (Ed25519) with a verifiable sha256.` | Konsistenz des einen Beweissatzes. | pmm §3 |
| VERBOTEN überall | „DSSE standard", „in-toto", „TUF", „verifiable by any standard tool/verifier" | — (gestrichen) | Jeder dieser Hinweise ist faktisch falsch und darf nicht sinngemäß auftauchen. | research.md Claim #2/#3 |

---

## 6 · Lizenz-Erklärungen (je 1 Satz, zielgruppfreundlich, kein OSS-Washing)

| Feld | FINALER STRING (EN) | Begründung (DE) | Verdikt-Ref. |
|---|---|---|---|
| license line · BUSL (cell/ephe/proofgate) | `Licensed under BUSL-1.1 — the source is available to read and review, but it is not open source.` | Ein Satz, ehrlich: source-available ≠ open source; verhindert OSS-Washing. | pmm Claim #14 (BELEGT); §3-Zelle „Lizenzen"; evidence.ts L7-Regel |
| license line · Apache (omega/skyline) | `Licensed under Apache-2.0 — genuinely open source: use it, fork it, teach with it.` | Ein Satz, zielgruppentauglich (Builders/Lehrende); Apache ist verifiziert OSS. | pmm Claim #10/#11; research.md Claim #5/#8 |
| license line · enterprise | `Proprietary. Not released — nothing to install or buy today.` | Bewusst beibehalten: proprietary + Erwartungsmanagement in einem Satz. | pmm Claim #13/#15 |

---

## 7 · NITRO — korrekt übernommene Zeile aus pmm.md L152 (kaputtes Tabellen-Pipe repariert)

In pmm.md fehlt in der Zeile „EPHE checked before acts" das Trenn-`|` vor der VERBOTEN-Zelle (`…evidenced" |Behaupten,…`). Hier korrekt übernommen:

| Claim | VERDIKT | ERLAUBT | VERBOTEN |
|-------|---------|---------|----------|
| EPHE „checked before acts" | WIDERSPRUCH (extern nicht verifizierbar) | Als **Design-Absicht** rahmen: "Designed to check every action against your rules — not yet publicly evidenced" + ehrlicher Status | Behaupten, die Prüfung sei bereits belegt/verifizierbar |

---

## 8 · src/lib-Ready-Werte (für task-14 — exakt so eintragbar)

**products.ts — `coverCopy`:** `value` löschen und Inhalt in `page.tsx`-Hero-Subline übernehmen (Wortlaut siehe §2). `sub`, `kicker`, `title`, `enter` bleiben. `ephe`: `snippet: ""`, `cta: { label: "Source available to partners — talk to us", href: "mailto:ephem0ra@proton.me?subject=EPHE%20source%20access" }`, `href` auf dieselbe mailto setzen (KEIN GitHub-Link). `cell`: `cta.label: "Install from PyPI — free"`; Cell-Status-Badge-Zeile: `Available — free on PyPI · nothing to buy`.

### scrollCue je Produkt (neues Feld `scrollCue: string`)
| Produkt | FINALER scrollCue |
|---|---|
| cell | `Open the sealed room ↓` |
| ephe | `See what is real today ↓` |
| omega | `Walk the seven steps ↓` |
| skyline | `Tour the districts ↓` |
| proofgate | `Watch the payout fail honestly ↓` |
| enterprise | `See what is measured — and what isn't ↓` |

### ephe-Statusstring (products.ts `status` + product-detail proof-Anker; deckt sich mit evidence.ts L258/L274)
`In development — no public run evidence yet`

### enterprise-Caveat (product-detail.ts `proof`, PFLICHT-Wortlaut)
`2 scenarios live-verified (10/10 probes blocked, 0 escapes); 16 of 18 vectors are not-applicable-by-design and were NOT measured; pipeline not released`

### DSSE-Ein_Satz (einziger erlaubter Proof-Wortlaut, überall)
`a cryptographically signed run record (Ed25519) with a verifiable sha256`

### Lizenz-Sätze
- BUSL (cell/ephe/proofgate): `Licensed under BUSL-1.1 — the source is available to read and review, but it is not open source.`
- Apache-2.0 (omega/skyline): `Licensed under Apache-2.0 — genuinely open source: use it, fork it, teach with it.`
- Enterprise: `Proprietary. Not released — nothing to install or buy today.`

### CTA-Labels (final)
| Produkt | primary | secondary |
|---|---|---|
| cell | `Install from PyPI — free` | `Read the source` |
| ephe | `Source available to partners — talk to us` (mailto) | — (entfernt) |
| omega | `Read the method on GitHub` | `Ask about the method` (mailto) |
| skyline | `Open the repo on GitHub` | `Plan a classroom pilot` (mailto) |
| proofgate | `Open the testnet repo` | `Run the 11 checks yourself` |
| enterprise | `Talk to the founder` (mailto) | — (entfernt) |

---

*Ende copy.md. Kein Task-Status auf completed — Abnahme durch PL. Bewusst-beibehalten-Kennzeichnung: alle Felder, die „bewusst beibehalten" begründet bekommen, sind bewusste Beibehaltungen des Ist-Zustands.*
