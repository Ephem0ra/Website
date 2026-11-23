# UX/UI — Zustands- & Wireframe-Spezifikation (Paper World)

**Rolle:** UX/UI-Designer (Konzept + Zustände, kein Code).
**Datum:** 2026-11-23 · **Basis:** Quellcode-Lektüre `src/app/page.tsx` (414 Z.), `src/components/Cover.tsx` (150 Z.), `src/components/ProductWorld.tsx` (230 Z.), `src/lib/journey.ts`, `src/app/globals.css`; Vorgaben: `cro.md`, `pmm.md`.
**Hinweis:** Es existiert **kein `Header.tsx`** — der Header ist inline in `page.tsx:136–154`. Alle Zeilenangaben beziehen sich auf den Ist-Stand.
**Status:** Zur Abnahme durch PL — bewusst NICHT completed.

---

## (a) STRUKTUR-DEFEKT — Journey-/Stop-Modell korrigieren

### Ist (verifiziert)

- DOM-Sektionen auf der Seite: **12** — `00 hero` (page.tsx:168), `01 vision` (194), `02–07` Produkte (212–271), `08 thread` (274), dann **außerhalb** `<main>`: `#family` (292, Label „09 · The family"), `#company` (326, „10 · The company"), `#contact` (349, „11 · Contact") + `<footer>` (386).
- `journeyRef` sitzt auf `<main>` (158), enthält aber **nur die Sektionen 00–08**. Der ScrollTrigger (74–90) endet mit `end: "bottom bottom"` am Ende von main.
- Folge 1: Beim Scrollen in family/company/contact ist `self.progress` fix 1 → `journey.t` fix 8 → **Chip friert auf „09 · THREAD"** (87), **Balken hängt bei 100 %** (81).
- Folge 2: `#company` (326) / `#contact` (349) liegen im „Ungetrackten" (kein ScrollTrigger, kein Reveal, keine Zonen-Identität).
- Folge 3: `#products` wird von der Sektion mit `i === 0` belegt (215) = **Cell-Karte**, nicht das Family-Grid.

### SOLL — Zwei-Ebenen-Modell: `SECTIONS` (DOM, 12) ≠ `STOPS` (Kamera, 9)

**Regel A1 — Journey-Contract (`src/lib/journey.ts`):**
Zusätzlich zu `STOPS` (unverändert 9, Kamera) eine zweite Konstante:

```
SECTIONS = ["hero","vision","cell","ephe","omega","skyline","proofgate",
            "enterprise","thread","family","company","contact"]   // 12
```

Kopplungsregel (Kamera folgt DOM, klemmt am Ende):
`cameraT(f) = min(f, 8)` mit `f = progress × (SECTIONS.length − 1)` (kontinuierlich, nicht gerundet — Entprellung bleibt Sache des CameraRig).
Chip-Index: `round(f)` → 0..11. Fortschritt: `progress` über die **ganze Seite** (0 → 1 am Ende von `#contact`).

**Regel A2 — DOM-Struktur (`page.tsx`):**
`#family` (292), `#company` (326), `#contact` (349) **in `<main>` (journeyRef) hineinverschieben**, direkt nach der thread-Sektion (286). Sie sind opak (`bg-paper` / `bg-paper-warm`, eigenes Layer z-10) — die Kamera parkt sichtbar auf thread, der DOMscroll läuft darüber. `<footer>` (386) bleibt außerhalb; der Balken erreicht 100 % am Ende von `#contact` (der Footer ist kurz und selbsterklärend — Alternativen sind vertretbar, aber 100 %-Punkt muss das Ende des Contents sein, nicht von main-alt).

**Regel A3 — ScrollTrigger (page.tsx:74–90):**
Trigger bleibt `journeyRef`, aber mit neuem Mapping:
- `journey.t = Math.min(self.progress * (SECTIONS.length - 1), STOPS.length - 1)`
- Balken: `scaleX(self.progress)` (wie heute — durch A2/A3 läuft er jetzt bis zum echten Seitenende und erreicht 100 % erst dort).
- Chip: `zoneLabels[Math.round(self.progress * (SECTIONS.length - 1))]`.
- `data-reveal` (91–102) wirkt automatisch auch in family/company/contact (jetzt innerhalb des ctx-Scopes `journeyRef`).

**Regel A4 — Chip-Labels (page.tsx:24–25):**
`zoneLabels` aus **`SECTIONS`** ableiten, nicht aus `STOPS` → 12 Chips:
`00 · HERO … 08 · THREAD, 09 · FAMILY, 10 · COMPANY, 11 · CONTACT`.
Anzeige-Matrix:

| Sektion | Chip zeigt | Kamerasicht (t) | Balken |
|---|---|---|---|
| 00 hero | 00 · HERO | 0→1 | 0–8 % |
| 01 vision | 01 · VISION | 1→2 | ~8–17 % |
| 02–07 Produkte | 02·CELL … 07·ENTERPRISE | 2→8 | 17–75 % |
| 08 thread | 08 · THREAD | 7→8 (hält auf 8) | 75–83 % |
| 09 family | **09 · FAMILY** (neu) | hält 8 (thread) | 83–92 % |
| 10 company | **10 · COMPANY** (neu) | hält 8 | 92–96 % |
| 11 contact | **11 · CONTACT** (neu) | hält 8 | 96–100 % |

**Regel A5 — Anker-ID-Schnitt:**
- Produkt-Sektionen (page.tsx:215): Alias `i===0 ? "products"` **streichen** → jede Sektion nur `id={p.id}`.
- `#products` wandert auf das **Family-Grid** (`<section id="family">`, 292) → Nav „Products" (142/150) zeigt auf die Produktübersicht, wie vom Nutzer erwartet. `#family` bleibt als sekundärer Alias bestehen (Deep-Links) oder wird durch `#products` ersetzt (dann Footer-/Subpage-Links mitziehen: ProductWorld.tsx:136 nutzt `/#top` — unverändert ok).

---

## (b) HEADER-KOLLISION — Zustandsregel Nav-Kontrast

### Ist (verifiziert)

Header `page.tsx:136–154`: `fixed top-0 z-40`, Logo + Nav in `text-paper` (#E9E7E2, weiß) **ohne jede Unterlage**. In den Zonen, in denen die `bg-paper/95`-Produktkarten (223) bis unter den Header ragen (Karten sind `items-center` + `py-16` → Oberrand ≈ 64 px = exakt Header-Höhe; betroffen QA-Befund 02/04/07), außerdem in family/company/contact (opaque `bg-paper`): **weiße Nav auf weißer Karte = unsichtbar**.

### SOLL — Ein Zustand, deterministisch: „Header-Blende"

**Regel B1 — Immer-Blende (kein JS-Zustand, kein Flackern):**
Feste obere Scrim-Schicht direkt im Header (or unter das flex-Kind, `absolute inset-x-0 top-0 -z-10`):

```
[background:linear-gradient(to bottom, rgba(10,12,15,0.68) 0%, rgba(10,12,15,0.34) 55%, transparent 100%)]
Höhe: 88 px desktop · 124 px mobile (deckt die Zweizeiler-Header ab)
```

**Kontrastnachweis (erfüllt ≥4.5:1):** `text-paper #E9E7E2` (L≈0.79) auf weißer Karte unter 68 % Carbon-Blende → effective bg ≈ #55575A (L≈0.10) → **≈5.6:1**. Auf dem dunklen 3D-Raum unsichtbar (beide dunkel) → **Bildästhetik bleibt**, die Blende blendet nach 88 px komplett aus.

**Regel B2 — Hover-Ton auf dunkler Blende:**
Aktuell `hover:text-cobalt` (#2f6fed) auf der Blende ≈ 3.1:1 → auf **`hover:text-ember` (#e8543f, Ø-Rot, ≈4.8:1)** setzen oder cobalt auf `#6f9bff` aufhellen (nur Nav-Link-Hover, keine Markenänderung). Fokus-Ring bleibt der bestehende.

**Regel B3 — Zonen-Freigabe:** Mit B1 gilt ein einziger Nav-Zustand für **alle 12 Sektionen** (auch die weißen paper-Sektionen family/company/contact und der carbon-footer — dort steht die helle Nav ohnehin auf dunkel). Kein per-Zonen-Toggling nötig → weniger Bugs, kein Scroll-Jitter.

---

## (c) SCROLL-IN-SCROLL-FALLE — Produktkarten

### Ist (verifiziert)

`page.tsx:223`: Karten-Wrapper `max-h-[85vh] overflow-y-auto` → bei langen Karten (Cell mit Snippet + Bullets + SheetControl) verschachteltes Scrollen: Mausrad über der Karte scrollt die Karte, nicht die Journey → Nutzer verliert die Welt-Camera, Backtrack-Falle; auf Mobile zusätzlich Doppel-Scroll-Gesten-Konflikt.

### SOLL — Zwei erlaubte Zustände (Priority: Z1)

**Z1 (empfohlen) — Karte wächst, Journey scrollt:**
- Klassen-Änderung an 223: `max-h-[85vh] overflow-y-auto` **streichen**, durch `md:max-h-none` bzw. schlicht `h-auto`; die Sektion behält `min-h-screen items-center py-16` (216), die Sektion wächst dann über `100svh` hinaus.
- Die Journey-Messung bleibt gültig, **wenn** die ScrollTrigger-Messung die Abschnittshöhe dynamisch berücksichtigt (Regel A3: Trigger = ganzes main; Abschnittshöhen gehen automatisch ein → Zone-Dauer pro Produkt = Kartenhöhe, nicht fix 100 %). Kamera-Entsprechung: Zone bleibt aktiv, bis der Abschnitts-Anfang die obere 50 %-Linie verlässt (Standard `top center`-Verhalten).
- Längen-Disziplin als Akzeptanzkriterium: Karte ≤ ~140 vh (snippets `max-h`-frei; Pre-Blöcke behalten ihr eigenes `overflow-x-auto`, das ist horizontal und erlaubt).

**Z2 (Fallback für Extremkarten) — Auslagerung:**
Karten, die Z1 sprengen, verlinken nur auf Teaser (name/problem/proof/status/2 CTAs) und der Volltext lebt auf `/world/[id]` (existiert bereits, `ProductWorld.tsx`). Teaser-Höhe max 80 % Viewport, **kein** `overflow-y-auto` — der Rest ist die Subpage.

**Begründung:** Nested Scrolling in einer scroll-getriebenen 3D-Journey bricht das Kernversprechen („scroll = travel"); die Journey-Timeline darf genau **einen** Scrollgeber haben. Z1 erhält die Karte-in-der-Welt-Idee, Z2 schützt vor Textwüsten.

---

## (d) ZONE-08 (THREAD) — H1-Abschneidung

### Ist (verifiziert)

`page.tsx:274–286`: Zentrale Sektion mit `min-h-screen items-center py-16`, H2 „The work goes. / The record stays." (`font-serif md:text-6xl`, hartes `<br/>`), kicker „08 · What remains" in `text-red-ink` über warmem Radial-Fleck (275). Fixe Overlays unten: Balken `bottom-0 h-[3px]` (399) und Chip `bottom-3 left-3` (405–411); Header oben. Auf kurzen Viewports/Mobile rutscht der H2-Block unter die unteren Overlays bzw. Zeilen werden am Viewport-Rand beschnitten; Fraunces-Descender („y" in „stays") laufen bei `leading-tight` auf `text-6xl` in die Grundlinie des darunternden Randes.

### SOLL — Zustandsregel

**Regel D1 — Safe-Box für Zentrumssektionen (00 hero UND 08 thread, 168/274):**
Sektion: `min-h-screen` → **`min-h-[100svh]`** (mobile URL-Bar) + Padding-Formel:
`pt-[calc(5.5rem+env(safe-area-inset-top))]` (unter Header+Blende) und
`pb-[calc(6.5rem+env(safe-area-inset-bottom))]` (über Balken + Chip, Chip-Höhe ≈28 px + Marge).

**Regel D2 — H2-Setzung:** hartes `<br/>` (279) entfernen → `text-balance`; Zeilenhöhe `leading-[1.12]` statt `leading-tight`; `pb-[0.14em]` gegen Fraunces-Descender-Cutoff. Max-Breite `max-w-xl` bleibt.

**Regel D3 — Rot-Korrektur:** Kicker bleibt `text-red-ink` #B32F22 (5.08:1 auf paper — belegt globals.css:16). Der **Faden-Hinweis im Body** („The red thread is the evidence…") bekommt kein Rot — Rot bleibt als Signal auf kicker + Balken beschränkt. Der Radial-Fleck (275) erhält `max-w-[110%] mx-auto`-gleiche Ausdehnung (inset wie hero-169), damit der H2 auf mobile nicht halb auf Welt-Halbton halb auf Fleck steht.

---

## (e) NAV-SCHNITT — #family + mobile Doppelzeile

### Ist (verifiziert)

- Nav verlinkt `#family` nicht (page.tsx:141–145/149–152: Vision/Products/Company/Contact); `Products` → Cell-Karte (s. a).
- Mobile: Header-Zeile 1 = Logo (137), Zeile 2 = Voll-Nav `justify-between` (148–153) → **Doppelzeile**, die ~96 px Höhe dauerhaft belegt und mit der Blende (B1) schwer wirkt.

### SOLL

**Regel E1 — Links:** Desktop + Mobile Nav: `Vision · Products(#products=family-Grid) · Company · Contact`. Ein zusätzlicher expliziter `#family`-Link erübrigt sich, wenn A5 `#products` aufs Grid legt (beides in a definiert); Footer-Nav (389–393) ergänzt `Family` statt Duplikat `Vision`? — Nein: Footer lässt `Vision/Contact` + GitHub, unverändert.

**Regel E2 — Mobile: einzeilig, ausklappbar, kein Menü-State-Risiko:**
- Zeile 2 (148–153) **entfernen**. Header bleibt einzeilig (Logo + Hamburger-Button, Button ≥44×44, Icon „Index").
- Zielzustand (Wireframe): beim Tippen klappt unter dem Header eine **Papierkarte** auf (bg-paper, border-rule/35, shadow wie 68) mit den 4 Links **untereinander**, je `min-h-11`, `font-mono text-[12px] uppercase tracking-[0.16em]`, Trennlinie `border-rule/25` — wie ein Brief-Index. Offen/Zu via `dialog` oder `details` (kein Custom-State nötig); offen liegt ein Blenden-Feld `bg-carbon/40` über dem Rest (Tap schließt). `prefers-reduced-motion`: ohne Animation.
- Akzeptanz: kein Link <44 px; Header-Zeile ≤64 px; Blende (B1) bedeckt den offenen Zustand nicht (Karte z-50).

---

## (f) CLOSURE-MOMENT nach der Journey

### Ist (verifiziert)

Der Faden-Abschnitt endet bei page.tsx:286 mit „The work goes. The record stays." — danach folgen heute die 3 Letters (contact, 349–384), aber **kein Abschluss-Schlag**: der narrative Moment verpufft im Funktions-Absatz; CRO bemängelt CTA-Freiheit des Hero und verstecktes Trust-Thema (cro.md §0/§1).

### SOLL — „Wax Seal · Closure" als eigener Zustand am Ende von #contact (vor dem Footer, ~384)

**Wireframe (1 Block, zentriert, max-w-xl):**
1. **Siegel-Aktion:** Das Wachs-Siegel-Motiv aus Cover (Cover.tsx:122–144, 64 px) erscheint 96 px zentriert; bei Sichtbarkeit (Reveal wie 91–102) „presst" es einmal: scale 1.15→1.0, opacity 0→1, 300 ms (reduced-motion: static).
2. **Closure-Zeile (pmm.md §1.1, wörtlich):**
   > **„Every run sealed. Every result provable. Then gone."**
   font-serif, text-2xl md:text-3xl, text-carbon, über warmem Radial-Fleck (wie 275).
3. **Ehrlichkeits-Zeile (Pflicht, keine erfundenen Beweise — pmm.md §6/cro.md §12):**
   `font-mono text-[11px] uppercase tracking-[0.2em] text-rule`:
   **„A company in formation · nothing to buy yet · source-available · real receipts, re-run it yourself"**
   (Formulierungsteile sind bestehende, verifizierte Claims; keine Zahlen, keine Logos.)
4. **Genau ein Primär-CTA (Intent-Split bleibt darunter erhalten):**
   Primär: „Talk to the founder" → `mailto:ephem0ra@proton.me?subject=...` (Subject-Prefill, cro.md-Befund „ohne Prefill" heilend) als `bg-carbon`-Button (Stil wie 116, 44 px Höhe); Sekundär: „Read the evidence" → `#top`-Reset oder der bestehende Evidence-Pfad. Kein zweiter gleichgewichtiger CTA.

**Warum hier:** Die Journey endet emotional (Faden), nicht transaktional — der Closure übersetzt den Faden in die eine Handlung und liefert die pmm-Positionierung als letzten Merksatz; die 3 Letters bleiben als Intent-Split darunter stehen, ohne die Closure-Achse zu verwässern.

---

## (g) BESTÄTIGTE VISUELLE BUGS

### (g1) Mobile Hero-Kontrast (390 px)

**Ist:** Hero-Textblock `page.tsx:172–184`: H1 `text-carbon`, Subline `text-ink-soft` über dem Radial-Fleck `rgba(233,231,226,0.94)` bei `85%_78% … transparent_85%` (169). Bei 390 px ragt der Blocks-Rand (text-center, max-w-2xl, px-6) über die deckende Fleckmitte → Text steht direkt auf dem unruhigen 3D-Bild; die Scroll-Cue (183) `text-ink-soft/70` ist dort praktisch unlesbar.

**SOLL:**
- **Regel G1a — Halo statt Vollfläche:** Der Fleck (169) wird vom Sektions-Viewport auf den **Content-Block referenziert**: `absolute -inset-x-8 -inset-y-14` um 172 mit weicher Kante:
  `[background:radial-gradient(120%_110%_at_50%_50%,rgba(233,231,226,0.98)_0%,rgba(233,231,226,0.95)_62%,rgba(233,231,226,0.78)_78%,transparent_94%)]`.
  Kein hartes Panel, Welt bleibt an den Rändern sichtbar (keine „weiße Karte"-Ästhetik).
- **Regel G1b — Zielwerte:** Effektiver Hintergrund unter jeder Textzeile ≥ #D9D7D2 → H1 carbon ≥ **12:1**, Subline ink-soft ≥ **10:1** (beide comfortably ≥4.5:1); Scroll-Cue von `text-ink-soft/70` (≈3:1) auf `text-ink-soft` (10.9:1 auf paper) — 70 % Alpha streichen (183 und 188).
- **Regel G1c — Kein Dauer-Scrim im Hero:** Der Header-Blende (B1) endet über dem Hero-Block; der Hero braucht zusätzlich nichts, wenn G1a greift (24 px Sicherheitsrand um gemessene Textbbox = Akzeptanzkriterium bei 360/390/414 px).

### (g2) Touch-Ziele < 44 px

**Ist (Fundstellen):** Header-Logo `a` (page.tsx:137) — text-lg, Höhe ≈28 px; Desktop-Nav-Links (141–144) — `text-[11px]`, **kein Padding** → Trefferhöhe ≈17 px; Contact-CTA-Links (367, 371) `py-2` + 11 px → ≈30 px; Subpage-Footer-Mail (ProductWorld.tsx:224) `text-[11px]` ohne Padding → ≈17 px. (Mobile-Zeile 149–153 hat bereits `min-h-11` — die fällt mit E2 ohnehin weg.)

**SOLL — Regel G2 (gilt für `pointer:coarse`; Desktop-Optik bleibt Bit-für-Bit unverändert):**
Jedes interaktive Element in Header/Cover/Contact/Subpage-Footer erhält:
`@media (pointer: coarse) { min-inline-size: 44px; min-block-size: 44px; display: inline-flex; align-items: center; }`
(Tailwind-Entsprechung: `max-md:inline-flex max-md:min-h-11 max-md:min-w-11 max-md:items-center` oder ein Utility `.tap-ok`).
Konkret: Logo (137) → 44×44 Box, Glyph unverändert 18 px; Desktop-Nav-Links (141–144) → unsichtbare Treffer-Erweiterung per Padding (Sichttext bleibt 11 px mono, gap-7 bleibt); Contact-Links (367/371) und ProductWorld-Mail (224) → `min-h-11`. Akzeptanz: bei 390 px misst Playwright jede Trefferbox ≥44×44; bei 1280 px Desktop ist kein Größen-/Padding-Unterschied sichtbar.

---

## Prioritäten-Reihenfolge (Reihenfolge der Umsetzung)

1. **(a) Journey-Korrektur** — struktureller Defekt, blockiert alles andere an Messung/Navigation (A1→A5).
2. **(g1) Mobile Hero-Kontrast** — Lesbarkeit des Einstiegs auf dem meistgenutzten Viewport.
3. **(b) Header-Blende** — ein Zustand, löst alle Nav-Lesbarkeitsfälle inkl. der neuen Sektionen aus (a).
4. **(g2) Touch-Ziele** — Compliance, geringes Risiko, zusammen mit (b) und (e) in einer Header-Änderung bündelbar.
5. **(c) Nested-Scroll-Z1** — Kern-Interaktion der Journey.
6. **(e) Mobile-Header-Zeile** (E2) + **#family-Links** (E1 — mit A5 identisch, gemeinsam umsetzen).
7. **(d) Zone-08-Closure-Layout** (D1–D3) — sichtbar, aber nicht blockierend.
8. **(f) Closure-Moment** — neuer Inhalt; nach (a) eingebettet und mit (d) abgestimmt am besten aufstellbar.

*Betroffene Dateien gesamt: `src/lib/journey.ts`, `src/app/page.tsx`, `src/components/ProductWorld.tsx` (nur G2/Links), `src/app/globals.css` (nur neue Utilities). Keine 3D-/Shader-Änderungen.*

*Ende. Status bewusst nicht completed — PL nimmt ab.*
