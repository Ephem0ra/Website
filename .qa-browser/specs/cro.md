# CRO / Conversion-Psychologie — Ephemora Paper World

**Rolle:** CRO / Conversion-Psychologie (nur Analyse + Maßnahmen, kein Code, kein visuelles Design).
**Datum:** 2026-11-23 · **Basis:** Quellcode-Lektüre + Live-Probe gegen `http://127.0.0.1:3001` (Playwright-core, chromium_headless_shell, Desktop 1280×800 + Mobile 390×844).
**Wahrheit:** Keine erfundenen Conversion-Zahlen, keine A/B-Statistiken. Alle „gemessenen" Werte unten sind direkt in der Dev-Page erhoben. Jede Annahme ist als **Hypothese** markiert.

---

## 0. Kernbefund in einem Satz

Die Seite ist **vertrauensseitig außergewöhnlich stark** (echte sha256/DSSE-Receipts, verifizierbare „re-run it yourself"-Beweise, ehrliche Status-Badges), aber **conversion-seitig unterdrückt sie genau die zwei Handlungen, die sie will** — Install (Dev) und qualifiziertes Gespräch (Enterprise/B2B) — hinter einem Entry-Gate, einem CTA-freien Hero und einem im Corner versteckten Trust-Siegel. Der Flaschenhals ist nicht Glaubwürdigkeit, sondern **Handlungs-Sichtbarkeit und Absichts-Führung**.

---

## 1. Gemessene Reibung (Live-Probe, objektiv)

| Messung | Wert | Fundstelle |
|---|---|---|
| Zeit bis Enter-Button **aktivierbar** (Deckel-Gate) | **~2610 ms** disabled („Loading the paper world…") | `Cover.tsx:99`, Button `disabled={!ready \|\| fallback}` |
| Primäre Conversion-CTAs (Install/PyPI/Talk/Get Cell) **above-the-fold nach Enter** | **0** — nur Nav-Anker (Vision/Products/Company/Contact) + Brand + Skip-Link | `page.tsx:218-304` (Hero), Probe `postEnter.aboveFoldLinks` |
| Trust-Siegel „Proof"-Label-Sichtbarkeit (Desktop, ohne Hover) | **opacity: 0** (unsichtbar bis Hover) | `EvidenceStamp.tsx:263-268` `opacity-0 … group-hover:opacity-100` |
| Trust-Siegel auf Mobile | 56×56 px, fixed bottom-24/right-20 — **kein Hover ⇒ Dauerzustand „nur roter Kreis"** | `EvidenceStamp.tsx:256-268`, Probe `mobileEnt` |
| CellRunDemo-CTA „Open the wax seal" → Ziel `#proof` | **Ziel existiert nicht** (`hasProofAnchor: false`) | `CellRunDemo.tsx:120` verlinkt `/world/cell#proof`; kein `id="proof"` in `ProductWorld.tsx` |
| Enterprise-CTA „Talk to us" (Subpage) | `mailto:ephem0ra@proton.me` **ohne Subject-Prefill** | `product-detail.ts:188` |
| Audience-Sektion (Intent-Split Dev/Enterprise/Investor) Position | **erst nach allen 6 Produkt-Zonen** (`id="contact"`) | `page.tsx:354-384` |

**Interpretation:** In den ersten ~2,6 s ist das einzige interaktive Element ein deaktivierter Button. Wer sofort installieren/talken will, muss danach einmal Enter klicken und dann die komplette 6-Zonen-Journey scrollen, bevor irgendein Handlungsknopf erscheint. Das ist die teuerste Reibungskette der Seite.

---

## 2. Das Enter-Gate (Cover) — Ist es ein Conversion-Killer?

**Befund:** Das Gate ist ein Ästhetik-/Brand-Muster (Wachs-Siegel faltet sich zum Motten-Flight, `Cover.tsx:57-73`), kein Conversion-Muster. Es kostet: (a) einen Pflicht-Klick vor jedem Content, (b) ~2,6 s deaktivierten Button, (c) Verlagerung des ersten CTA nach hinten. Die `inert`-Mechanik ist technisch sauber gebaut (SSR-safe via `useSyncExternalStore`, Noscript-Fallback `page.tsx:210-215`, 8 s-Fallback `Cover.tsx:33-37`) — d.h. **der Gate-Mechanismus selbst ist robust; das Problem ist seine Existenz und Botschaft, nicht seine Implementierung.**

**Psychologie (Hypothese, begründet):** Entry-Gates erzeugen eine **Vor-Interaktions-Abbruchmöglichkeit**. Ein Social-/HN-Traffic-Besucher mit 3-Sekunden-Aufmerksamkeit muss erst eine Handlung investieren („Enter"), bevor er den Wert bestätigt bekommt — umgekehrte Beweislast. Der Marktforschungs-Konsens ist: Gate-Klicks senken Reach-of-Content. Dass der Button 2,6 s deaktiviert ist, verstärkt das (kein sofortiges Feedback → „kaputt?").

**Der Marken-Badge „A company in formation · nothing to buy yet" (`Cover.tsx:121`)** — wie beauftragt NICHT als Lüge gewertet (faktisch korrekt; Cell ist gratis pip-Install, Enterprise nichts kaufbar). Aber als **Platzierungs-/Reibungsfehler**:
- Er erscheint am **Aufmerksamkeits-Peak t=0** und rahmt die gesamte Seite als *geschlossene Transaktion*. 
- **Dev-Interessent:** erzeugt Kognitionskonflikt mit dem späteren Cell-„Available"-Chip (`products.ts:29`) und dem „pip install ephemora-cell"-Snippet — „gibt's jetzt was oder nicht?" → Reibung Richtung Zweifel statt Installation.
- **Enterprise/B2B-Lead:** „nothing to buy" ist für ihn *kategorial falsch gerahmt* — er will nicht kaufen, sondern sprechen. Die Botschaft signalisiert implizit „hier gibt es nichts zu holen" und dämpft genau die Gesprächs-Absicht, die Enterprise einwerben soll.

**Maßnahme (P0):** Badge nicht löschen (Wahrheit behalten), sondern **per-Audience differenzieren und positiv-framen**, z. B. *„In formation · Cell: free install today · Enterprise: by conversation"*. Damit wird die Spannung zum „Available"-Chip aufgelöst, ohne Über-Claim: jede Teilaussage ist faktisch gedeckt (`products.ts:29` / `product-detail.ts:187`). **Erwarteter Effekt:** entfernt die No-Action-Primierung vom höchsten Attention-Slot, behält Ehrlichkeit.

**Maßnahme (P1):** Enter-Feedback sofort geben — Button nicht 2,6 s deaktiviert lassen; „Enter" kann sofort klicken und den Fade antreiben, 3D streamt im Hintergrund nach (`ready` nur für den Fade-Fallback nutzen, nicht als Klick-Gate). Optional auf dem Cover **ein** sekundärer Deep-Link „Skip to Cell install →", der die Intent-Stärke bedient.

---

## 3. Conversion-Funnel Home (Stufen + Message-Match)

**Stufen:** Cover (`Cover.tsx`) → Hero (`page.tsx:219-245`) → Vision (L248-274) → 6 Produkt-Zonen (L276-323) → Principles (L325-348) → **Audience-Split** (L354-384) → Footer/mailto.

**Message-Match-Analyse:**
- **Cover → Hero:** Deckel-H1 „Software that knows when to leave." (`products.ts:99`) vs. Hero-H1 „One sheet per task. Folded, used, gone." (`page.tsx:23`). Beide **poetisch-abstrakt**, kein Nutzen-für-mich, kein „was kann ich HIER tun". Message-Match zum Produkt (isolierte Ausführung + signierte Runs) ist *inhaltlich* da, aber nicht als *Absatz-Botschaft* verdichtet. → **Hypothese:** Ein abstrakter H1 kostet bei kaltem Traffic Verstehenszeit; ein jobs-orientierter H1 („Sealed sandbox for untrusted code — pip install in seconds") matched Dev-Suchinttent direkt.
- **Hero → primärer CTA:** **BRICHT HIER.** Kein einziger Conversion-CTA above-the-fold (gemessen, §1). Das Versprechen endet in „Scroll to meet the six · ↓" (`page.tsx:243`) — die einzige „Handlung" ist Scrollen, nicht Handeln. **Das ist der Haupt-Abbruchpunkt.**
- **Weiterleitung:** Produkt-Zonen verlinken sauber auf `/world/[id]` („View <Name> →", `page.tsx:307`) — gute Progression. Aber die **Intent-Verzweigung Dev↔Enterprise passiert erst in der Audience-Sektion am Seitenende** — zu spät. Ein Dev muss 6 Zonen scrollen, bevor ihm „Get Cell" (`page.tsx:49`) angeboten wird, und der **erste Builder-CTA ist ein mailto „Tell us your use case", „Get Cell" nur secondary** (`page.tsx:48-49`) — für Dev-Intent invertiert.

**Priorität:** P0 = primärer CTA in den Hero (oberhalb Falz). P1 = Audience-Split/„Start here" nach oben oder als persistentes Element. P2 = H1-Nutzen-Verdichtung (Copy, nicht Layout).

---

## 4. Subpage-CTA-Analyse (alle 6, Template `ProductWorld.tsx`)

Alle 6 laufen durch dasselbe Template: kicker status·license (L94) → name (L95) → serif hook (L96) → **primärer CTA (L98, top≈464px, im Fold ✓)** → secondary (L99) → „Scroll to understand ↓" (L101) → problem → steps → benefits → proof.

**Stark:** CTA-Hierarchie ist pro Subpage eindeutig (primär fett `bg-carbon`, secondary outline), NEXT STEP ist je Produkt klar:
| Produkt | Primär-CTA | Secondary | NEXT STEP eindeutig? |
|---|---|---|---|
| cell | Install from PyPI (`product-detail.ts:48`) | Read the source | ✅ eindeutig, aber CellRunDemo-„Open the wax seal"→`#proof` führt ins Leere (§1) |
| ephe | View on GitHub (L96) | — | ⚠️ nur GitHub, kein Klarheit was nach Klick passiert (in dev) |
| omega | View on GitHub (L121) | — | ⚠️ Methode, kein Install-Pfad sichtbar |
| skyline | View on GitHub (L146) | — | ⚠️ Classroom-Zielgruppe (Schulen) bekommt nur GitHub, kein „Classroom package" als eigener CTA |
| proofgate | View on GitHub (L167) | — | ⚠️ „re-run every check yourself" (`products.ts:78`, `evidence.ts:280`) ist das stärkste Verkaufsargument aber **kein CTA**, nur Snippet |
| enterprise | Talk to us → mailto (L188) | — | ❌ kein Prozess/Zeithorizont (§5) |

**Befund CTA-Hierarchie allgemein:** Der „Scroll to understand ↓"-Cue (L101) sitzt **direkt unter dem primären CTA** und konkurriert mit ihm um den Klick (s. §7). Der CTA selbst ist aber psychologisch gut platziert (über dem Falz, links, kontrastreich).

---

## 5. Enterprise-Seite — B2B-Lead-Psychologie (P0)

`product-detail.ts:163-189`: hook „One governed pipeline…", proof „not released … talk to us if you want to shape what this becomes", **CTA = nacktes `mailto:ephem0ra@proton.me` ohne Subject, ohne Prozess, ohne Zeithorizont**.

**Was ein B2B-Lead psychologisch braucht, bevor er eine persönliche Mail an einen Gründer schreibt** (Begründung: eine kalte Mail an eine reale Person ist eine *soziale Handlung mit Gesichtsrisiko* — der Schreiber fürchtet, Zeit zu verschwenden, falsch zu qualifizieren, abgewimmelt zu werden):
1. **Vorhersehbarkeit des nächsten Schritts** — „Was passiert nach dem Senden?" fehlt komplett.
2. **Zeithorizont / Response-Erwartung** — keine Antwortzeit-Angabe → Ungewissheit = Aufschub = Abbruch.
3. **Selbst-Qualifikation** — der Lead will wissen „Bin ich der richtige Ansprechpartner?" (z. B. „Für Teams, die bereits Agents produktiv ausführen").
4. **Reduzierte Commitment-Hürde** — eine freie Mail ist kognitiv teuer; ein vorgezeichneter Pfad (3 Zeilen „erzähl uns: Use Case / Team-Größe / Zeitrahmen") senkt die Schwelle.
5. **Konsistenz:** Die Home-Audience-Mailtos **haben** Subject-Prefills (`page.tsx:36-48`), die Enterprise-Subpage **hat keinen** (`product-detail.ts:188`) — inkonsistent und erhöht Reibung (leere Betreff-Mail wird seltener gesendet und leichter ignoriert).

**Konkrete Maßnahmen (P0/P1):**
- (P0) Subject-Prefill auf Enterprise-CTA: `mailto:ephem0ra@proton.me?subject=Enterprise%20%E2%80%94%20pilot` (Muster existiert bereits in `page.tsx:36`). Kein Über-Claim, nur Reibungsabbau.
- (P0) 3–4 Zeilen „Was nach der Mail passiert" unter den CTA: z. B. *„Wir antworten persönlich. Erst Gespräch über euren Use Case, dann ggf. Pilot. Enterprise ist nicht released — wir bauen mit frühen Partnern."* Das nutzt den vorhandenen „co-creation"-Frame (`product-detail.ts:187`) als Prozes-versprechen.
- (P1) Erwartete Antwortzeit als ehrliche, überprüfbare Angabe nur wenn belegbar — **sonst weglassen** (keine erfundene SLA). Alternativ: „Design-Partner"-Low-Commitment-Pfad verlinken (existiert auf Home `page.tsx:39-42`) statt nur freier Mail.
- (P1) Zielgruppen-Qualifikationssatz: „Für Teams, die Agents bereits produktiv ausführen." (reduziert Selbst-Zweifel des Leads).

---

## 6. Trust-/Glaubwürdigkeitssignale — richtig platziert?

**Material ist exzellent, Deployment ist unsichtbar.** Die Beweise (`evidence.ts`: 8/8 blocked, sha256, DSSE-Receipt, `verifyCommand`, 272 tests, n=300-Benchmarks) sind real und maschinell nachprüfbar (`scripts/verify-evidence.ts` laut Header). Aber:
- Das **EvidenceStamp-Siegel ist ein 56–64 px Kreis, fixed bottom-right**, dessen „Proof"-Label per Default `opacity:0` ist (`EvidenceStamp.tsx:263-268`) — **gemessen unsichtbar bis Hover, und auf Mobile nie** (kein Hover). Der stärkste Vertrauens-Asset der Seite versteckt sich hinter einer Interaktion, die Mobile-Nutzer nicht ausführen können.
- Die Proof-*Zeile* im Fließtext (`ProductWorld.tsx:164-168`) beschreibt das Siegel gut („opens the raw source, the sha256, the verify command") — aber als Kleingedrucktes unter benefits, nicht als Vertrauens-Highlight.
- Lizenz-Badges (BUSL-1.1 vs Apache-2.0, korrekt differenziert `product-detail.ts:6`) stehen klein im Kicker (L94) — ehrlich, aber unsichtbar.

**Maßnahme (P0):** Trust aus dem Hover-Gefängnis holen — das „Proof"-Label dauerhaft sichtbar machen (oder Siegel mit permanentem Mikro-Text „Signed receipt — verify" + sha-Prefix). Auf Mobile ist ein dauerhaft sichtbares Label Pflicht. **Erwarteter Effekt:** der verifizierbare Beweis wird überhaupt erst wahrgenommen, bevor er wirken kann.
**Maßnahme (P1):** Auf Cell mindestens **einen** Kern-Beweis (8/8 blocked · 0.4 ms cold) als sichtbare Trust-Zeile near dem Install-CTA platzieren, damit Glaubwürdigkeit *am Entscheidungspunkt* steht, nicht erst nach Scroll + Siegel-Klick.

---

## 7. Soziale Beweise — Vertrauens-Vakuum ohne erfundene Referenzen

**Ehrliche Bewertung:** Es gibt **keine** Kunden/Logos/Testimonials. Das darf nicht erfunden werden. Für eine technical/Dev-B2B-Zielgruppe ist aber **verifizierbarer Beweis ein stärkeres Trust-Signal als Logos** („Proof beats logos"). Die Seite hat diesen Beweis bereits — sie spielt ihn nur nicht als Conversion-Element aus:

**Maßnahmen, das Vakuum ehrlich zu füllen (P1/P2):**
1. **„Re-run it yourself" als echten Proof-CTA erheben** (P1). Bei ProofGate ist „You can re-run every check yourself" (`products.ts:78`) + das Offline-Test-Snippet (`products.ts:81`) das glaubwürdigste Verkaufsargument — aktuell nur Snippet, kein CTA. Eigenen sekundären CTA „Run the checks yourself →" (linkt GitHub-Test-Datei). Verwandelt Passiv-Beweis in eine Handlung.
2. **Bemlerlabs als namentlichen Glaubwürdigkeits-Anker sichtbar machen** (P1). „In development with engineering partner Bemlerlabs" (`products.ts:39`, `evidence.ts:266`) steckt nur im Fließtext — ein benannter realer Partner ist sozialer Beweis; als sichtbare Zeile/Badge auf der EPHE-Seite herausheben (nur real, keine Logo-Erfindung).
3. **Cell-„Available today" als Verifizierbarkeits-Beweis nutzen** (P2): der PyPI-Link ist real; „installable now, from PyPI" ist selbst ein Beweis, kein Claim. Sichtbar als Trust-Chip am Hero/Cell.
4. **Den signierten Receipt selbst als Social-Proof-Ersatz inszenieren** (P2): ein echter, mit `verifyCommand` nachprüfbarer DSSE-Receipt ist mehr wert als ein Testimonial-Spruch — ihn prominent zu zeigen (nicht im Hover-Siegel versteckt) ist die ehrlichste Antwort aufs Vakuum.

**Was man NICHT tun sollte:** erfundene Nutzerzahlen, „trusted by"-Zeilen, anonyme Zitate. Das würde die größte Stärke der Seite (radikale Verifizierbarkeit) zerstören.

---

## 8. Kognitive Last & Mobile

- **6 gleichgewichtige Produkte** auf Home: für einen Dev, der *eine* Sache will (Sandbox), ist die 9-Stop-Journey mit gleichgewichteten Zonen schwer. Es gibt keinen „Start here"/empfohlenen Pfad. **Hypothese:** Absichts-Schwächung durch Choice-Overload; ein empfohlener Einstieg (Cell) würde den Dev-Funnel verkürzen. → P1: Audience-/Intent-Split vor die Produkt-Zonen oder persistent (Dev → Install, Enterprise → Talk).
- **Viele Metadaten** auf Subpages (steps/benefits/proof, `ProductWorld.tsx:139-169`): für kalten Traffic viel Text vor dem nächsten Klick; für die technische Zielgruppe aber passend und vertrauensbildend — **nicht** primär kürzen, sondern *reihenfolge*-seitig CTA-nah priorisieren (Trust-Zeile hoch, s. §6).
- **Mobile:** Overflow ist gefixt (Memory bestätigt). Verbleibende mobile Reibung: (a) Trust-Siegel ohne Hover = nicht entdeckbar (§1/§6, P0), (b) kein Sticky-/Ergebnis-CTA, (c) Siegel fixed bottom-right kann bei langen Panels Bottom-Content überdecken (Box bottom-24/right-20). → P1: mobiles Trust-Label + ggf. Siegel-Position prüfen.

---

## 9. Die 6× identische „Scroll to understand ↓"-Cue (`ProductWorld.tsx:101`)

**Befund:** identischer Cue auf allen 6 Subpages, direkt **unter dem primären CTA** (L98–L101).
**Psychologie (Hypothese, begründet):** Ein Abwärts-Pfeil direkt unter einer Kauf-/Install-Schaltfläche sendet eine **konkurrierende Mikro-Absicht**: „die Antwort ist unten, nicht dieser Button" → Click-Dilution des primären CTA. Weil identisch auf allen Seiten, greift **Habituation/Banner-Blindness**: nach der 2. Seite wird der Cue ignoriert und trägt weder Engagement noch Orientierung bei, kostet aber weiterhin prominenten Platz über dem Falz. Auf der Home existiert zusätzlich ein eigener „Scroll to meet the six ↓" (`page.tsx:243`) — dieselbe Geste doppelt im System.
**Maßnahme (P2):** Cue entweder entfernen oder zu einem dezenten Scroll-Hint verbannen, der nicht mit dem CTA um den Klick konkurriert (z. B. unterhalb des CTA-Blocks, kleiner, oder durch einen konkreten Anker-Text ersetzen: „Warum, nicht wie ↓"). Priorität niedrig, weil kein Blocker, aber messbar click-dilierend.

---

## 10. CRO-Scorecard (je Seite, 1 = schlecht … 10 = stark)

| Seite | Message-Match | CTA-Klarheit | Single-Next-Step | Trust-Deployment | Reibung/Last | Audience-Fit | **Gewichtet** |
|---|---|---|---|---|---|---|---|
| **Home** | 6 (poetische H1s, Inhalt top) | **2** (0 CTAs above-fold) | 3 (nur Scroll-Cue) | 4 (Siegel hover-versteckt) | 4 (6 Zonen, Gate) | 5 (Intent-Split zu spät) | **≈ 3.7 / 10** |
| **Cell** | 9 (Hook + Problem scharf) | 8 (Install top) | **5** (`#proof`-Link tot, Scroll-Cue) | 5 (Beweis unsichtbar) | 7 | 8 (Dev-Fit top) | **≈ 7.0 / 10** |
| **EPHE** | 8 | 6 (nur GitHub) | 6 (kein Klar-nach-Klick) | 5 | 7 | 7 (Bemlerlabs unsichtbar) | **≈ 6.5** |
| **ØMEGA** | 8 | 6 (Methode, kein Pfad) | 6 | 5 | 7 | 7 | **≈ 6.5** |
| **Skyline** | 8 | 5 (Schulen→nur GitHub) | 5 | 5 | 7 | 6 (Classroom-CTA fehlt) | **≈ 6.0** |
| **ProofGate** | 8 | 6 („re-run yourself" kein CTA) | 5 | **6** (Beweis stark, aber versteckt) | 7 | 7 | **≈ 6.5** |
| **Enterprise** | 7 | **2** (nacktes mailto) | **2** (kein Prozess) | 5 | 7 | 4 (B2B-Qualif. fehlt) | **≈ 4.5 / 10** |

**Muster:** Subpages sind strukturell gut (CTA im Fold, ehrliche Proof); Home und Enterprise sind die Conversion-Sorgenkinder — Home wegen fehlendem frühem CTA, Enterprise wegen fehlendem B2B-Prozess.

---

## 11. Priorisierte Maßnahmenliste (P0 → P2)

### P0 — Conversion-Blocker, sofort
1. **Primären CTA in den Home-Hero (oberhalb Falz).** Jetzt: 0 CTAs above-fold (gemessen). Dev-CTA („Get Cell / Install") als primär, Enterprise-/Talk als secondary. Fundstelle `page.tsx:219-245` (Hero-Section). *Effekt:* schließt den Haupt-Abbruchpunkt (Stufe Hero→CTA), verkürzt Dev- und Enterprise-Pfad auf 0 Scroll.
2. **Cover-Badge pro Audience positiv-framen** statt „nothing to buy yet". Fundstelle `Cover.tsx:121`. *Effekt:* entfernt No-Action-Primierung am Attention-Peak, löst Spannung zum „Available"-Chip, kein Über-Claim.
3. **Enterprise-CTA mit Prozess + Subject-Prefill.** `mailto` → `?subject=…` + „Was nach der Mail passiert"-Block (3–4 Zeilen, ehrlich, keine erfundene SLA). Fundstelle `product-detail.ts:187-188`; Muster `page.tsx:36-48`. *Effekt:* senkt Gesichts-/Qualifikationsrisiko des B2B-Leads, erhöht Mail-Intent.
4. **Trust-Siegel aus Hover-Gefängnis holen** (Dauer-Label „Proof/verify" + sha-Präfix, Pflicht auf Mobile). Fundstelle `EvidenceStamp.tsx:263-268`. *Effekt:* stärkster Trust-Asset wird überhaupt wahrgenommen (v. a. Mobile, wo Hover nie greift).

### P1 — Hoher Hebel
5. **Intent-Split (Dev→Install / Enterprise→Talk) nach oben oder persistent.** Jetzt erst `id="contact"` nach 6 Zonen (`page.tsx:354-384`); erster Builder-CTA ist mailto, „Get Cell" nur secondary (`page.tsx:48-49`). *Effekt:* weniger Choice-Overload, direktere Absichts-Führung.
6. **Builder-CTA-Reihenfolge tauschen:** „Get Cell/Install" primär, „Tell us your use case" secondary (`page.tsx:47-49`). *Effekt:* matched Dev-Install-Intent.
7. **CellRunDemo „Open the wax seal" → funktionierendes Ziel.** `#proof`-Anker existiert nicht (`CellRunDemo.tsx:120` vs. `ProductWorld.tsx`). Entweder Anker setzen oder Link direkt auf Siegel-Öffnen legen. *Effekt:* reparuriert Proof-CTA am Peak-Moment (nach „Run").
8. **„Re-run it yourself" als echten Proof-CTA erheben** (v. a. ProofGate, Cell). `products.ts:78,81` / `evidence.ts:280`. *Effekt:* verwandelt stärksten ehrlichen Beweis in Handlung; füllt Social-Proof-Vakuum.
9. **Bemlerlabs als sichtbaren Partner-Anker auf EPHE herausheben** (`products.ts:39`, `evidence.ts:266`). *Effekt:* echter namentlicher Vertrauensanker statt Fließtext.
10. **Ein Kern-Beweis (8/8 blocked · 0.4 ms) near Cell-Install-CTA** statt nur im Hover-Siegel (`ProductWorld.tsx:98` / `evidence.ts:51-77`). *Effekt:* Glaubwürdigkeit am Entscheidungspunkt.
11. **Skyline: eigener Classroom-/Offline-Package-CTA** für Schul-Zielgruppe statt nur „View on GitHub" (`product-detail.ts:146`, `products.ts:64`). *Effekt:* NEXT STEP für die eigentliche Zielgruppe eindeutig.

### P2 — Feinschliff
12. **Scroll-Cue unter dem CTA entschärfen/entfernen** (Click-Dilution + Habituation). `ProductWorld.tsx:101`. *Effekt:* primärer CTA konkurriert nicht mit ↓.
13. **H1-Nutzen-Verdichtung** (Copy): Hero-H1 auf Job+Nutzen statt „Folded, used, gone" (`page.tsx:23`, `products.ts:99`). *Effekt:* besserer kalter-Traffic-Message-Match. (Nur Copy, kein Layout.)
14. **Mobile Trust-Siegel-Overlap prüfen** (fixed bottom-right vs. Panel-Bottom-Content), 390 px. `EvidenceStamp.tsx:256`. *Effekt:* keine verdeckten Bottom-Inhalte auf Mobile.

---

## 12. Was bewusst NICHT empfohlen wird
- **Keine erfundenen Kunden, Logos, Testimonials, Nutzerzahlen, A/B-Statistiken.** Die Seite gewinnt durch Verifizierbarkeit; erfundene Referenzen wären der größte Schaden.
- **Cover-Mechanik nicht „reparieren"** — sie ist technisch robust (Noscript, Fallback, a11y); das Problem sind Botschaft + CTA-Platzierung, nicht der Code.
- **Badge „in formation" nicht löschen** — Ehrlichkeit ist Differenzierer; nur *framen* (§2), nicht tilgen.

*Ende. Status bewusst nicht auf completed gesetzt — Projektleiter nimmt ab.*
