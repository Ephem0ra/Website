# Art Direction — EPHEMØRA Paper World (task-10)

Status: Entwurf zur Abnahme durch den PL. Kein Code — Richtwerte, Hex, Motion-Charakter, Datei-Anker.
Adressaten: task-11 (Motion-Designer), task-12 (3D-Engineer).
Grundlagen: `pmm.md`, `research.md`, `cro.md`, `copy.md`; Bestand: `src/app/globals.css`, `src/components/`, `src/components/three/`.
Haus-Tokens: `--c-paper #E9E7E2` · `--c-carbon #0A0C0F` · `--c-red-ink #B32F22` (einziges Signal-Rot, AA-verifiziert) · `--c-ember #e8543f` (nur Burn-Moment) · `--c-cobalt #2f6fed` (nur technisches Blau) · `--c-amber #f0b45e` (nur Falt-Kantenlicht) · House-Easing `cubic-bezier(.22,.61,.36,1)`.

---

## 0. Diagnose in einem Satz

Die Seite sieht aus wie eine gut ausgeleuchtete, aber gesichtslose Graphit-Papier-Landschaft: ein weißes Licht für alle sechs Welten, ein totes unbelichtetes Billboard pro Zone (`RoomCopy.tsx:74–78`, `meshBasicMaterial` → unbelichtetes Flack-Weiß), zweimal derselbe Vault (`ProductForms.tsx:148–159`, cell **und** enterprise teilen jede Geometrie), und kein Moment, an dem jemand sagt „das habe ich noch nicht gesehen“.

---

## 1. SIGNATURE-MOVE: „The Thread Pull“ — Urteil: BEHALTEN, mit vier Verschärfungen

Der rote Faden ist bereits das Marken-Asset der Seite: 3D-Thread zwischen allen Zonen (`RedThread.tsx`), Progress-Bar (`page.tsx:398–401`), Zone-Chip (`page.tsx:405–411`). Er ist heute Dekoration. Der Signature-Move macht ihn zum **einen Steuerungselement**: Der Besucher zieht am Faden, und die Welt bewegt sich — Fortschrittsbar und Chip werden überflüssig und ersetzt. Das ist die Antwort auf das Audit-Urteil „kein Signature-Moment“ und zugleich die CRO-Antwort auf „0 CTA above the fold after enter“ (`cro.md`), weil der Faden-Ende-Moment direkt in den Kontakt-Mailto führt.

### 1.1 Mechanik (Makro-Ebene, Home-Journey)

- **Rail**: fester vertikaler Faden rechtsbündig, 44 px breite Spur, volle Höhe, Faden 2 px `#B32F22` auf dem Papier-Grund. Der 3D-`RedThread` bleibt als räumliches Echo erhalten — der DOM-Rail ist sein Steuerungs-Zwilling (Marken-Doppelung, kein Duplikat).
- **Pull-Tab**: ein kleines gerissenes Papierröllchen (12×24 px, `#E9E7E2`, gezeichnete Deckelleiste oben, Schatten `0 2px 6px rgba(10,12,15,.35)`) sitzt auf dem Faden an der aktuellen Position `journey.t`. Drag = Scrub.
- **Sync-Vertrag (wichtig, Konfliktvermeidung)**: ScrollTrigger bleibt der **einzige Schreiber** von `journey.t` (`page.tsx:74–84`). Der Pull-Tab schreibt **nicht** direkt auf `journey.t`, sondern proxyt auf `window.scrollTo(0, progress × trackHeight)` → ScrollTrigger `onUpdate` schreibt wie bisher. Kein Dual-Writer, keine Drift. Implementation: GSAP `Draggable` (Type `y`, `bounds` rail) + `onDrag → scrollTo`; oder ohne Draggable-Plugin: Pointer-Events + `quickTo`.
- **Haptik**: Ziehen mit Gummiband-Widerstand an den Enden (Rubberband-Faktor 0.35), Loslassen → Trägheits-Decay 0.4 s `power3`, Einrasten an Zone-Grenzen mit 60-ms-Nudge. **Kein Bounce, kein Elastic** — Papier hat Gewicht und Reibung, alle Easings `cubic-bezier(.22,.61,.36,1)` oder `power3`.
- **Knoten = Navigation**: Die 9 STOPS (`src/lib/journey.ts`) werden zu Faden-Knoten. Erreicht: Knoten füllt `#B32F22` (von 0.2 auf 1.0, 250 ms), kurzer Scale-Pulse 1.15→1.0. Aktiver Knoten zeigt Readout (ersetzt Zone-Chip komplett): IBM Plex Mono 10 px, uppercase, tracking `0.18em`, `#2A2E33` auf Papier-Kärtchen; Produktname + Statusmikrozeile aus `products.ts` `status` (z. B. „Testnet prototype“). Klick auf Knoten = Smooth-Scroll zur Zone.
- **Kein Scroll-Hijack**: Wheel/Keys/Touch bleiben nativ. Der Pull ist additiv. Reduced-Motion: Rail statisch, Knoten sind echte Buttons, kein Drag.
- **A11y**: Rail = `role="slider"`, `aria-valuemin/max/now` über Stop-Index, Pfeiltasten ±1 Stop.

### 1.2 Abschluss-Moment (der „ein Bild, das bleibt“)

Beim Erreichen des letzten Stop (`thread`, `page.tsx:273–284`):

1. **Staub**: Aus den sechs Produktformen werden ~400 Punkte aus deren Vertex-Positionen samplebar (Positions-Attribute, kein Mesh-Bau), als `THREE.Points` freigesetzt; Geschwindigkeit + Drift über den bestehenden deterministischen LCG (Seed 23, Muster in `ProductForms.tsx:20–23`). Kein Gravitation-Fall — Papierstaub schwebt: curl-artige Drift, 2,2 s, Opacity-Fade house-eased. Einmalig pro Session (sessionStorage-Flag), nie bei Reduced-Motion (dann: Formen blenden schlicht aus).
2. **Ein Blatt bleibt**: Genau eine `PlaneGeometry`-Seite (bestehendes Muster: `Sheet.tsx`) steht zurück — der **Session-Beleg**, vorgedruckt (Canvas-Textur, §6.1): `You pulled the thread.` · IBM Plex Mono 11 px · Datum · „6 worlds · nothing stored“ (ehrlich: es gibt kein Tracking). Darunter der Kontakt als einziger CTA: `ephem0ra@proton.me` mit Subject `?subject=Thread pulled — I want to talk` (schließt die CRO-Lücke „mailto ohne Subject“, `product-detail.ts:188`).

### 1.3 Warum Machbar und warum nicht verwerfen

Alles läuft über den bestehenden Kontrakt `journey` (`src/lib/journey.ts`: ein mutables Objekt, „no store library needed“) und GSAP, das schon überall liegt. Kein neuer Render-Pass, kein Postprocessing. Der Move ist **nur** glaubwürdig, wenn er das Steuerungserlebnis selbst ist — deshalb ersetzt er Bar + Chip statt sie zu ergänzen (sonst: Deko wie bisher).

Grenze des Moves: Er differenziert die **Journey**, nicht die Welten — dafür ist §2/§3 zuständig.

---

## 2. DEVICE-MATRIX — 6 Welten, 6 grundverschiedene Geräte-Familien

Regel: kein Muster zweimal. Jedes Welt hat genau **einen** „Engineered Peak“ (das eine inszenierte Highlight, auf das die Kette zuläuft) und einen Signatur-Gag. Peaks werden nicht gleichzeitig abgespielt — Peak spielt erst, wenn die Zone ≥ 0.6 reached ist.

| Welt | Geräte-Familie (Interaktions-/Kompositionsmuster) | Engineered Peak (das eine Highlight) | Signatur-Gag |
|---|---|---|---|
| **cell** | **Ritual-Press** — einmalige Einweg-Sequenz durch Drücken: Sheet faltet → Ember-Spark → vanish → Wachssiegel (`Sheet.tsx` besteht bereits, ausbauen) | **Stamp-Impact**: Siegel schlägt auf (8 px Drop, 90 ms), Staubring aus 30 Punkten, Beleg-Text mit sha256-Zeile erscheint Buchstabe-weise | Vault-Schloss-Bügel ist ein rotes Wachssiegel; beim Hover wird das Wachs emissiv wärmer (`ember` 0→0.15) |
| **ephe** | **Boundary-Ink** — Pointer malt: Nutzer zieht per Drag die Begrenzungslinie (Ink-Linie entlang Pointer-Pfad, polygon schließt sich), der Agent-Punkt versucht auszubrechen | **Closing-Ping**: letzte Lücke der Linien schnappt zu (Haus-Easing, 300 ms), Punkt prallt mit rotem ✗ von der Linie ab | Der Wimpel am Mast hat ein angenähtes Etikett mit aufgestickter Statuszeile „in development“ (Text aus `products.ts:41`) |
| **omega** | **Detent-Paging** — Scroll-Snap-Panorame: 7-fach Akkordeon-Faltschema (die sieben Schritte der Apache-Methode), je Detent klappt genau eine Panel auf, Scroll-arretiert | **Ring-Close**: Das 7. Panel fällt, die 4 Balken des bestehenden Rings (`ProductForms.tsx` omega-Ring) fahren in ihre Ecken — Zyklus schließt sich mit einem Klick-Licht | Rotes Faden-Lesezeichen ragt aus dem Buch; Seiten-Ecken dog-eared |
| **skyline** | **Free-Wander Diorama** — freies Schieben: Drag panned die Kamera lateral über drei districts (Ausbaustufe des bestehenden Drag-Look in `CameraRig.tsx` auf Pfad-X), Bezirke sind Papier-Schilder | **Golden-Minute-Pass**: über Scroll sinkt die Sonne (Key sinkt §6.2 skyline), Schatten langen über die Terrace, Fensterausschnitte glimmen amber `#f0b45e` nacheinander auf (0.15 s Stagger) | Ein Papiermotte (Kontinuität: Cover-Motte, `Cover.tsx:69–71`) flattert deterministisch LCG-seed zwischen zwei Türmen |
| **proofgate** | **Slot-&-Sort** — Karte einwerfen: Karten-Stapel vorn; Klick schiebt eine Claim-Karte unter der angehobenen Balken-Latte durch; geprüft → Stapel rechts + Sage-Stempel, verworfen → reißt seitlich raus | **The Eleven Run**: Latte hebt, alle 11 Karten (`def test_*` aus dem Evidence-Bestand) fliegen nacheinander durch und stampen gestapelt, Schlussstempel „11 passing · offline“ | Latte ist ein Locher; beim Durchwurf: Papier-Schnipsel, **kein** Konfetti |
| **enterprise** | **Ink-Draw-On** — Blueprint self-draw: Scroll zieht eine Leitungsschema-Zeichnung Strich für Strich auf (LineSegments + `setDrawRange` scrub) | **Schematic-Seal**: letztes Segment schließt, Wachssiegel stampft „SCHEMATIC — NOT RELEASED“ — nie eine Produkt-UI-Imitation | Architekten-Maßstab-Lineal unten rechts; Rasterpapier-Unterlage; Annotations-Callouts tauchen Mono-10-px auf |

Zusätzlich Makro-Gerät: **Thread Pull** (§1) als siebte Familie, aber Journey-Ebene, nicht Welt-Ebene.

Geräte-Konsequenz für die Text-Panels (`ProductWorld.tsx:67–68`, identische `panel`-Class 6×): Panel-Form folgt dem Gerät (ephe-Panel als Wimpel-Tag mit Hänge-Faden; proofgate-Panel als Kartenstapel mit versetzten Rändern; enterprise-Panel als Zeichenbrett mit Klemme). Kein Panel mehr wie das Nachbarn-Panel.

---

## 3. DIFFERENZIERUNG DER 6 WELTEN — Form, Bewegung, Licht, Textur

### 3.1 Form-Motive (Regel: Vault gehört ausschließlich cell)

`products.ts:4` definiert `ProductForm = vault | flag | book | towers | cards`, aber der Bestand widerspricht: enterprise teilt sich die Vault-Geometrie mit cell (`ProductForms.tsx:148–159`), ephe („flag“) sind zwei Plattenstapel, omega („book“) ist ein Ring, proofgate („cards“) ist ein Tor. **Neu-/Umverteilung, damit jedes Motiv trägt, was es sagt:**

| Welt | Motiv | Silhouetten-Archetyp (muss unverwechselbar sein) | Begründung |
|---|---|---|---|
| cell | **Vault** (exklusiv) | kompakter, schwerer Block, Mitte, niedrig + breit | „A sealed room for untrusted code“ — ein Tresen aus Karton |
| ephe | **Flag** (echte Flagge, ersetzt Zwillingstapel) | vertikale Einzellinie: Mast + flatternder Wimpel über flacher Arena-Ebene | „keeps to the lines you draw“ — eine drawn line ist eine Linie, kein Stapel |
| omega | **Book** (Akkordeon-Buch, ersetzt Ring als Hauptform; 4-Balken-Ring bleibt als Ring-Motiv im Schluss-Close) | aufgestelltes hochformatiges Flächenblatt an der Wand (2D-Komposition, frontal) | Sieben-Schritte-Methode = Buch mit 7 Seiten, verifizierbar im Apache-Repo |
| skyline | **Towers** | horizontale gezackte Skyline, breit, niedrige Skyline-Kante | „codebase you can walk like a city“ |
| proofgate | **Cards + Gate** | Portal: zwei Säulen + Latte = **Negativraum**-Gerät (die Mitte ist leer — die Karten fliegen hindurch) | Verifizierung = ein Durchlass, kein Objekt |
| enterprise | **Blueprint-Slab** (Vellum-Platte, kein Vault!) | flache liegende Plan-Tafel, Kamera kommt auf 30–45° Draufsicht | „Not released“ = Zeichnung, kein Produkt. Kein Tresor, der etwas verschließt, das es nicht gibt |

Silhouetten-Check-Regel (Abnahmekriterium): Screenshot jeder Zone in Hellgraustufen-Umrandung — keine zwei Konturen dürfen gleich sein: Block / Linie / Fläche / Sägezahn / Portal-Rahmen / flache Tafel. `PRESENCE` in `ProductForms.tsx:16` anpassen: enterprise 1.45 → 1.1 (die größte Form zu haben ist für das schwächste Produkt falsch herum).

### 3.2 Bewegungsmuster (Motion-Charakter je Welt, alles house-eased)

- **cell**: langsam, schwer, mechanisch. Falt-Segmente 0.5–0.7 s, Vault-Deckel klemmt 60 ms vor dem Aufschwingen (Weight).
- **ephe**: dünn, nervös, Luft: Wimpel Micro-Flutter (Sinus-Amplitude ≤ 2°, 0.8 Hz), Linien-Zeichnen 400 px/s Pointer-Geschwindigkeit, kein Overshoot.
- **omega**: präzise, buchbinderisch: Detent-Klaps = Rotation um Scharnier mit `crease`-Overlay (`ProductForms.tsx:109–121`), Einrasten 180 ms.
- **skyline**: träge Panorama-Trägheit; Schatten bewegen sich als Hauptakteure.
- **proofgate**: schnell, bürokratisch-freudig: Karten-Wurf 350 ms `power2.out`, Stapel-Landung 4 px Squash **nicht** erlaubt — stattdessen 2 px Absenken + Staubpuff.
- **enterprise**: ruhiges Selbstzeichnen 60–80 px/s, Annotations-Fade 250 ms, nichts springt.

### 3.3 Licht je Welt → §6.2 (Licht ist hier das Differenzierungshauptwerkzeug, nicht Farbe).

### 3.4 Textur je Welt → §6.1 (Papiersorten-Zuordnung).

---

## 4. VERBANNTE KLISCHEES + konkrete Alternativen

| Verbannt | Warum | Alternative (bereits im Entwurf verankert) |
|---|---|---|
| Hero-Gradient / Aurora-Blob / Mesh-Gradient | generisch; zerstört die Papier-Illusion | Realer Papier-Horizont + Nebel (`Experience.tsx:136–139`) bleibt die einzige „Atmosphäre“; Hero-Drama ist der Sheet-Fold (`globals.css .word-fold`, `Cover.tsx`) |
| Weich-rund-gebevelte Low-Poly-Clay-Dioramen-Look (der Makro-Fehler des Audits) | sieht aus wie Spielzeug, nicht wie Handarbeit | Scharfe Kanten erzwingen: `bevelSize ≤ 0.02` (bestehend `ProductForms.tsx:75–80`), alle Silhouetten mit `deckle()`-Riss, kein abgerundetes Box-Modeling; Materialprogramm §6.1 |
| Austauschbare Karten-Grids / 6× gleiches Panel | Template-Gefühl (auch CRO: 6× „Scroll to understand ↓“) | Panel-Form folgt Gerät (§2); Scroll-Cues je Produkt unterschiedlich (pmm.md `scrollCue`-Feld) |
| Glassmorphismus / Backdrop-Blur | kein Material dieser Welt | Papierkarten mit Washi-Tape-Streifen (`#f0b45e`-getönt, 22 px breit, 3° Rotation) |
| Fake-Trust: Logo-Wand, Testimonials, „trusted by“, erfundene Metriken | research.md-Truth-Rule: keine erfundenen Zahlen/Logos | Bewiesenes zeigen: sha256 + Receipt im `EvidenceStamp`-Panel; Statuszeilen wörtlich aus `products.ts`; „in formation“-Badge bleibt |
| Multi-Akzent-Regenbogen | verwässert das eine Signal | `#B32F22` = einziges Sättigungs-Signal; `#f0b45e`/`#2f6fed`/`#5c7a52` rein funktional (Falt-Licht / Plan / Pass-Stempel) |
| Autoplay-Orbit-Kamera | Karussell = Jahrmarkt | Kamera folgt nur Nutzer-Input (Bestandsregel `CameraRig.tsx`, beibehalten) |

---

## 5. TONALITÄT — „company in formation“ ist eine Designvorgabe, kein Disclaimer

Design darf nichts versprechen, was `research.md` nicht deckt:

1. **ephe**: keine GitHub-/Installer-/Screenshot-Behauptungen. Die Boundary-Ink-Demo (§2) ist ausdrücklich **schematisch** und trägt den sichtbaren Label-Pflichttext aus `copy.md:173` („In development — no public run evidence yet“) auf dem Billboard (§6.3), nicht versteckt im Panel.
2. **enterprise**: nichts zeigen, das wie eine gelaunchte Pipeline aussieht. Nur Blueprint/Plan-Sprache (§3.1) + Pflicht-Caveat-Wortlaut aus `copy.md:120` auf Tafel oder Panel. Das „SCHEMATIC — NOT RELEASED“-Siegel ist Teil der Ästhetik, nicht ein Dämpfer.
3. **Zahlen**: nur verifizierte, nur im verifizierten Wortlaut (11 passing, 10/10 probes blocked usw. gemäß `research.md`-Freigaben); die 8/8-Formulierung für cell nie ohne live/-runtime-Differenzierung visuell glätten.
4. **Beweis-Inszenierung ≠ Beweis**: Stempel, Siegel und Sage-Haken sind *Handschrifts*-Rhetorik für echte Records (sha256/Ed25519 aus `EvidenceStamp.tsx`), nie decoratives Schmuck-Trust. Ein gestempeltes Objekt ohne Evidence-Record dahinter ist im Review zu streichen.
5. Visuelle Ehrlichkeit hat Vorrang vor Pracht: eine leere Zone mit ehrlichem Status-Schild schlägt eine gefüllte Zone mit Blindtext-Logos.

---

## 6. MATERIAL · LICHT · KOMPOSITION (Kern-Risiko-Abschnitt, Lead-Vorgabe)

### 6.1 Echte Papier-Materialität statt mattem Clay-Look (task-12, `src/components/three/materials.ts`)

Ausgangslage: `makePaperMaterial()` liefert schon Grain-Bump + Roughness-Map (0.70–0.95) + Sheen + einen Translucency-Shader-Chunk — aber alles wirkt einheitlich matt, weil (a) dieselben Werte überall liegen, (b) keine Bedruckung existiert, (c) Risskanten nicht als Faserkanten lesen.

**Grundregeln (alle Materialien):**
- `MeshPhysicalMaterial`, **`metalness: 0` ausnahmslos**, `clearcoat: 0`, IOR irrelevant — kein Metall, kein Lack.
- Key-Kante = **Bruch, nicht Rundung**: Deckel-/Risskanten via bestehendem `deckle()` (Amplitude ≥ 0.05 auf Silhouetten-Segmenten), Bevels maximal wie Bestand. Die Kante bricht das Licht in einer hairline hellen Zeile — das erzeugt „geschnittenes Papier“ statt Clay-Bauchigkeit.
- Grain-Skalierung: die 512-px-Textur auf großen Bahnen mit `repeat ≈ 2–3` pro World-Unit, `anisotropy = renderer.capabilities.getMaxAnisotropy()` — auf der geparkten Fokus-Kamera muss Faser sichtbar sein, sonst Clay.

**Faser-Charakter (einmalige Textur-Erweiterung in `buildTextures()`):**
- Bisherige isotrope Value-Noise behalten; **additiv eine gerichtete Faserschicht**: Noise mit gestrecktem Sample `noise(x · S, y · S · 8)` (Fasern horizontal), Gewicht 0.18, Amplitude ±8 % des Bump-Werts. Das liest als Papierfasern, nicht als Rauschgrau.
- Bump-Amplitude (Scale) je Papiersorte, s. Sortentabelle.

**Bedruckte Fläche vs. matte Fläche (der wichtigste einzelne Fix):**
- „Printed“-Seiten bekommen eine Canvas-Textur als `map`: Albedo `#2A2E33`-Ink auf `#E9E7E2`; an Ink-Pixeln `roughnessMap ≈ 0.55–0.68` (Druck füllt die Zahnung → Seiden-Glanz), außerhalb `0.85–0.95`. Diese **Glanz-Differenz** (matt vs. gestrichen) ist DAS Merkmal von echtem Druck auf Papier und kostet nur eine zweite Textur-Zone.
- Ink nie reines Schwarz (Clay/SaaS-Look), immer `#2A2E33`; Funktionsrot nur `#B32F22`.
- Typo auf Prints: Namen Inter Tight 600, Labels IBM Plex Mono 10–11 px uppercase `0.18em`, einzelne „Voice“-Zeile Fraunces Italic 300.

**Bruch-/Knick-Kanten:**
- Cut-Edges: `makeCutEdgeMaterial()` bleibt (0.7× abgedunkelt, roughness 1, translucency 0.12), **plus** Fuzz: 2–3 % helle Sprenkel in der Edge-Textur (Fasern, die am Riss das Licht fangen).
- **Falzbruch**: auf dem bestehenden `creaseMat`-Rillen-Overlay (`ProductForms.tsx:109–121`) in der Kerbe dunkler + rauer (Mini-Overlay-Textur: Kern `#5A6068`, roughness 1), Schulter hell. Gebrochene Falzgrate = gelebtes Papier.

**Subsurface-Andeutung:**
- Bestehenden `PAPER_TRANSLUCENCY_CHUNK` (in `lights_fragment_end`) um Warm-Wrap erweitern: bei `dotN < 0` einen warmen Anteil `paperColor · uPaperTrans · (1 + amber-tint)` addieren — dünnes Papier glüht gegen das Rim-Licht (`Experience.tsx:58`, `#AFC6DC` 1.4). Stärke je Sorte: 0.4 Standard, 0.55–0.7 für ephe/Himmel-Papiere, 0.12 Cut-Edges (Bestand).

**Palette-Konsistenz-Fix**: `materials.ts:19` `redInk: #C0392B` ≠ CSS `--c-red-ink #B32F22`. Auf **`#B32F22`** vereinheitlichen (der AA-verifizierte Wert); `ember` nur in `Sheet.tsx`-Kontext.

**Papiersorten-Zuordnung (roughness-Bereich / bumpScale / translucency / Grammatur-Gefühl):**

| Welt | Sorte | roughness face | bumpScale | translucency | Kante |
|---|---|---|---|---|---|
| cell | 600 gsm kaltgepresster Board, ungestrichen | 0.86–0.94 | 0.55 | 0.20 | Deckelleiste, dezent |
| ephe | Seidenpapier/dünn | 0.80–0.92 | 0.40 | **0.55–0.70** | stark gerissen (deckle amp 0.08) |
| omega | bedruckter Werktext, teils gestrichen | 0.55–0.70 (Print) / 0.85–0.92 (Rand) | 0.30 (Print) / 0.50 | 0.35 | sauber geschnitten, dog-ears |
| skyline | Kraftkarton, warmgetönt | 0.84–0.94 | 0.60 | 0.15 (Löcher ausnehmen) | Fensterausschnitte = Cut, dahinter emissive |
| proofgate | Index-Karten-Karton | 0.82–0.90 | 0.45 | 0.30 | gestanzt (Loch-Marker) |
| enterprise | Vellum/Pauspapier | 0.60–0.75 | 0.25 | **0.65** (Unterlage schemenhaft durchscheinend) | Schnittkante, Lineal-Loch |

### 6.2 Key-Light je Produkt (task-12, `Experience.tsx:21–62 LightRig`)

Bestand: **eine** weiße Key (`#F2F4F8`, 2.8) folgt nur der X-Position → alle sechs Silhouetten gebacken wie ein Produkt. Lösung: LightRig interpoliert zwischen **Per-Zone-Presets** mit `lerp(frac(journey.t))` (Smootherstep wie `CameraRig.tsx:14`), Key-Target folgt wie heute.

| Zone | Key-Farbe / -Intensität | Richtung/Elevation | Charakter (Härte · Key/Fill-Verhältnis) | Accent |
|---|---|---|---|---|
| hero | `#F2F1EC` 2.6 | hoch 55°, camera-rechts | weich, 4:1 | none |
| vision | `#F2F4F8` 2.8 | Bestand | neutral, 4.5:1 | none |
| cell | **`#DCE6F2` 3.2** | steil 65° von vorn-rechts | **hart**, 6:1, Rim `#AFC6DC` 1.8 | Wachssiegel emissive `#e8543f` max 0.15 |
| ephe | **`#FBEFD9` 2.4** | tiefe Seitenlage 25°, camera-links | weich 3:1, Boden-Bounce `#f0b45e` 0.3 links | — |
| omega | **`#F5F7FA` 2.2`** | hoch + breit | **flachste** Kontrast (2.5:1), Rim 0.8 — Klarheit = Beweis-Optik | — |
| skyline | **`#F0C089` 2.6** | sehr tief 12°, camera-rechts (skrubbing) | 5:1, lange Wurfschatten; Ambient 0.15→0.10 | Fenster emissive `#f0b45e` 0.9 |
| proofgate | **`#FDF3E0` 3.0`** | Überkopf 75° | härteste, 7:1; Lichtkegel-Hinweis: additive plane opacity 0.06 durch das Tor; 60 Staubpunkte LCG-drift | Latte rot `#B32F22` |
| enterprise | **`#CFE0F5` 1.8** (Schreibtischlampe, kühl) | leicht schräg 40° | dunkelste Zone, Ambient 0.08; die Zeichnungselfstleuchtheit trägt: Linien-emissive `#2f6fed` 0.8 | „SCHEMATIC“-Siegel rot |

Umsetzungshinweise: nur color/intensity/position der drei Lights + ambient/hemi interpolieren (billig, keine Material-Kompilierung); Fensterglimmen = `emissiveIntensity`-Tween pro material, nicht pro Frame; Fog bleibt global (`#141920`). Weichheit/Härte zusätzlich über `shadow.bias`/`radius`-Feintuning je Preset, aber **kein** Shadow-Map-Resident-Wechsel zur Laufzeit (Rekompilierungs-Ruckler vermeiden — `SoftShadows` global lassen).

### 6.3 Das tote weiße Billboard — Entscheidung: **BELEBEN** (nicht löschen)

Befund: `RoomCopy.tsx:74–78` rendert pro Produkt-Zone eine Plane mit `meshBasicMaterial` `#E9E7E2` opacity 0.9 — unbelichtet, daher tot weiß, und unbedruckt (der Text-Kommentar verspricht Wall-Typografie, die nicht mehr gerendert wird). Löschen wäre falsch: ohne Karte fallen die copy-Zeilen gegen das unruhige Backdrop.

**Beleben-Spec:**
- Material ersetzen: `makePaperMaterial(PALETTE.paper)` (belichtet! mit Bump/Roughness/Translucency), Transparenz raus (opakes Blatt), plus Print-Layer (§6.1).
- Inhalt (ausschließlich verifizierter Bestand aus `products.ts`, Single Source, wie RoomCopy-Kommentar es ohnehin verlangt): **Zeile 1** Produktname Inter Tight 600 (Ink `#2A2E33`), **Zeile 2** Mono-Kicker 10 px `0.18em` uppercase, **Zeile 3** die ehrliche `status`-Zeile wörtlich (`Available — free on PyPI · nothing to buy` / `In development — no public run evidence yet` / `Open source` / `Testnet prototype` / `Not released`), Funktionsrot nur für Status-Stempel-Anstrich.
- Physisch machen: ein Eckenspanner aus Washi-Tape (`#f0b45e`, 22 px, 3° rotiert, 60 % Deckkraft), statischer Sheet-Bow (bestehende `sheet()`-Wölbung, Amplitude 0.02–0.035), eine Kante `deckle()`-gerissen, die restlichen drei geschnitten.
- hero/vision/thread-Zonen-Karten: Manifest-Zeilen aus `copy.md` statt Produktname (z. B. Thread-Zone: „Everything else is paper.“).
- Regel für die Zukunft: **`meshBasicMaterial` ist im Weltraum verboten**, ausgenommen additive Licht-Effekte (Kegel, Spark).

### 6.4 Silhouetten-Varianz (Quercheck zu §3.1)

Zusätzliche Kompositions-Hebel, damit die 6 Zonen nicht gleich *gerahmt* sind: Fokus-Kamera je Zone (Muster `FocusCamera.tsx`): cell frontal leicht von unten (Tresor-Autorität), ephe Gegenlicht-Silhouette des Wimpels, omega frontal-plan (Buch-Lekture), skyline 20° seitlicher Panorama-Winkel, proofgate durch-das-Tor-durch-Blick (Negativraum zentriert), enterprise Draufsicht 35–45° (Zeichentisch). `PRESENCE`-Skalen: cell 1.25 · ephe 0.95 (dünn hoch) · omega 1.10 · skyline 1.15 · proofgate 1.20 · enterprise 1.10.

---

## 7. UMSETZUNGS-PRIORITÄT (für task-11 + task-12)

1. **P0 — Anti-„graue Mono-Landschaft“ (größter Effekt/Stunde):** Per-Zone-Key-Lights (§6.2, `Experience.tsx` LightRig) + Billboard-Belebung inkl. `meshBasicMaterial`-Verbot (§6.3, `RoomCopy.tsx`) + Palette-Fix `redInk #B32F22` + enterprise **aus dem Vault befreien** (Blueprint-Slab, §3.1/§6.4). Damit ist die Audit-Blamage (Monochrom + totes Billboard + doppeltes Objekt) weg.
2. **P1 — Signature-Move:** Thread-Pull-Rail mit Knoten (Bar + Chip ersetzen), Scroll-Proxy-Sync, Rubberband-Haptik, Abschluss-Beleg mit mailto (§1, `page.tsx:398–411` ersetzt, neuer `ThreadRail`, `journey.ts` unverändert).
3. **P2 — Papier-Materialprogramm:** Faserschicht, Glanz-Differenz Print/Matt, Fuzz-Kanten, Falzbruch, Translucency-Tiers, Sortentabelle (§6.1, `materials.ts`).
4. **P3 — Geräte-Familien:** pro Welt ein Peak + gag gemäß §2 (Ritual-Ausbau, Boundary-Ink, Detent-Buch, Golden-Minute, Eleven-Run, Draw-On) + Panel-Form je Gerät (§2).
5. **P4 — Finish:** Papier-Staub-Finale (§1.2), Motte, Lichtkegel-Staubpunkte, Washi-Tape-Details, Reduced-Motion-Pass durch alle Peaks.

Abnahmetest je P: (P0) drei Graustufen-Screenshots beliebiger Zonen sind unterscheidbar und kein Pixel `#E9E7E2`-Flachfläche ohne Belichtung; (P1) ohne Scrollen mit der Maus per Faden durch die Journey kommen; (P3) Peaks triggern genau einmal und nur in der eigenen Zone; (P4) Reduced-Motion: alles bedienbar, nichts animiert ungewollt.

---

## 6.5 Hintergrund-Tiefenstaffelung + Ambient Life (Lane A, Post-`b9355fd`) — BINDEND

Der Hintergrund ist kein Set-Deko-Rest mehr, sondern eine gestaffelte Papier-Landschaft mit
Eigenleben. Verbindliche Lesart der Bildebenen (Kamera → Unendlich):

1. **Runway + Ground-Filler** — Planken, Wachssiegel, Blätter/Kiesel/Scraps (instanced, LCG-11),
   RedThread **gepinnt** (Wachs-Disk + Pin + Stitch-Ticks, `#B32F22`, metalness 0).
2. **Terrassen** — drei gerissene Bahnen; oberste Bahn `paperWarm #D9D8D3` (nie wieder eine große
   `#E9E7E2`-Fläche ohne Belichtung), weißer Cardstock-Core **nur** als Deckle-Kante.
3. **Baumlinie** — Scallop-Bogen je Zone (5–9 Kappen laut Zonentabelle), Facetten-Papierbäume (≤4/Zone).
4. **Hügel / Far Ridge** — Höhen-Multiplikator je Zone (0.7–1.6), silhouetten-differenziert.
5. **Zone-Wolken + Deep-Sky-Bank** — dünnes Papier (translucency 0.55, glüht gegen Rim-Licht),
   26-fache Parallax-Bank y 6.5–15.5.
6. **Origami-Ranges / Cyclorama** — Bestand (fog-exempt pro Set-Wall-Entscheidung, belichtet).
7. **Himmel** — LIT Vertex-Gradient (`makeSkyMaterial`, MeshStandard, fog:true).
   `meshBasicMaterial` im Weltraum bleibt verboten; die ehemalige Himmel-Decal-Verletzung ist repariert.

**Per-Zone-Identität (ersetzt „eine Platte für alle“):** `ZONE_STYLES` in `PaperScenery.tsx`
(ridge / trees / bunting / cloudY / scallops / terrace / extras, Hand-Tuning zu §6.2). Kernregeln:
skyline = hoch-jagged, kein Bunting; enterprise = am spärlichsten (Schreibtischlampen-Zone);
ephe/quburn = baumreichste, Bunting; cell/enterprise/skyline = andächtig ohne Bunting.

**Ambient-Life-Vertrag (`BackdropLife.tsx`):** Das Weltbild atmet ohne Nutzerinput — Vogelzug (44),
Wolken-Sway, Deep-Sky-Parallax, Bunting-/Streamer-Sway (Amplitude ≤ 0.13 rad, Frequenzen ≤ 1.1 Hz,
Haus-Charakter, **kein Bounce/Elastic/Back**), ⅓ der Scraps schweben, Papiermotte über skyline
(§2-Gag). Deterministisch (LCG-11-Basis × Frame-Clock), zero Allokation im Frame, keine neuen
Sättigungstöne: Rot-Anteile nutzen ausschließlich `#B32F22` (Signal, ~⅕ der Pennants wie bei den
Wachssiegeln), Amber bleibt Faltkanten-/Fensterlicht vorbehalten. Reduced-Motion:
`journey.reduced ⇒` eine statische Pose beim Mount, danach keine einzige Mutation → Pixel-Diff 0.000 %.
`journey.t` wird nie geschrieben, kein Peak gefeuert, die Kamera nie bewegt.
