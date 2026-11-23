# Motion — EPHEMØRA Paper World (task-11)

Status: Entwurf zur Abnahme durch den PL. **Kein Code — nur Spec** (Tabellen + Pseudocode-Zeilen, GSAP-API-Namen erlaubt). Bewusst **NICHT completed** — PL nimmt ab.
Adressaten: task-12 (3D-Engineer), Frontend (`page.tsx` / `ProductWorld.tsx`).
Maßgebliche Grundlagen (alle PL-abgenommen):
- `art-direction.md` §1 Thread Pull + **SYNC-VERTRAG §1.1**, §1.2 Abschluss-Moment, §2 Device-Matrix Peaks/Gags, §3.2 Bewegungsmuster, §6.2 Licht, §7 P0–P4.
- `ux.md` Closure-Entscheidung Wax-Seal-Block (§f), Header-Blende (§b), **SECTIONS-Modell (§a A1–A5)**.
Quell-Anker: `page.tsx:74–90` ScrollTrigger (Schreiber), `page.tsx:91–102` Reveal, `page.tsx:109–116` word-fold, `page.tsx:398–401` Progress-Bar, `page.tsx:405–411` Zone-Chip, `ProductWorld.tsx:52–61` Reveal, `RedThread.tsx` (3D-Echo), `journey.ts` (Kontrakt), `ProductForms.tsx:20–23` (LCG Seed 23), `globals.css` (Haus-Tokens, `.btn-press`, `prefers-reduced-motion` L170).

Haus-Easing **`cubic-bezier(.22,.61,.36,1)` = Pflichtkurve für ALLES** (Art-Dir §1.1/§6). Einzige dokumentierte Ausnahme: Drag-Decay nutzt `power3` (in §1.1 ausdrücklich benannt; kurven-nah an der Hauskurve). **Bounce / Elastic / Back sind verboten** — Papier hat Gewicht und Reibung. Ausnahme `cubic-bezier(.34,1.56,.64,1)` existiert bereits als `.btn-press`-Settle (globals.css:105); sie bleibt exklusiv dem Tap-Down-Feed-Back vorbehalten und wandert nicht in Scroll-/Reveal-/Peak-Motion.

---

## 0. Unified-Token-Sheet (Klammer über alles — wird in §5 zur Referenztabelle ausgeschrieben)

`ease.house = cubic-bezier(.22,.61,.36,1)` · `ease.decay = power3.out` · `ease.press = cubic-bezier(.34,1.56,.64,1)` (nur `.btn-press:active`).
Reduktions-Grundregel: **`journey.reduced === true` ⇒ jede Bewegung auf 0 s / statisch**, nur Opacity-Fades (≤0.2 s) erlaubt, nie transform/scale/stagger/scrub-Drift. Referenz: globals.css:170 deaktiviert `.btn-press:active`/`.lift-hover` bereits per `!important` — Motion folgt demselben Muster (degrade to static, never to “no content”).

---

## 1. SIGNATURE — „The Thread Pull“ als umsetzbare Motion-SPEC

Ersetzt **beide** Makro-Anzeigen: Progress-Bar (`page.tsx:398–401`) **und** Zone-Chip (`page.tsx:405–411`). Der DOM-Rail ist ihr Ersatz, nicht ihr Nachbar (Art-Dir §1.3: sonst wieder nur Deko). Der 3D-`RedThread` bleibt als räumliches Echo bestehen (Marken-Doppelung, kein Duplikat — Art-Dir §1.1).

### 1.1 Geometrie & Look des Rails

| Element | Wert | Begründung |
|---|---|---|
| Rail-Spur | `position:fixed right`, Breite **44 px**, volle Höhe, `z-40` | Art-Dir §1.1; 44 px = Mindest-Touchziel (WCAG 2.5.5), damit der Drag auch per Finger trägt |
| Faden | **2 px** Linie `#B32F22` auf Papier-Grund, zentriert in der Spur | Art-Dir §1.1; equals 3D-Thread-Signalrot `--c-red-ink` (AA 5.08:1) |
| Pull-Tab | **12 × 24 px** Papierröllchen, `#E9E7E2`, gezeichnete Deckelleiste oben, Schatten `0 2px 6px rgba(10,12,15,.35)` | Art-Dir §1.1; schmales Röllchen = „gezogenes Papier“, Schatten sitzt über dem wechselnden Hintergrund |
| Knoten | 9 Knoten = `STOPS` (`journey.ts:6–8`), gleichmäßig über Track-Höhe verteilt (Index i → `top = i/(STOPS.length-1)`), Ø 8 px | `journey.ts` STOPS = 9; Knoten-spricht-zu-Kamera-Stop |
| Readout (替代 Zone-Chip) | IBM Plex Mono **10 px**, uppercase, tracking `0.18em`, `#2A2E33` auf Papier-Kärtchen; Produktname + `status`-Mikrozeile aus `products.ts` | Art-Dir §1.1; Chip wird vollständig ersetzt, Mikrozeile = ehrlicher Status (Truth-Rule Art-Dir §5) |

### 1.2 SYNC-MECHANIK — der SYNC-VERTRAG (Art-Dir §1.1) als Pseudocode

> **Der einzige Grundsatz: ScrollTrigger bleibt EINTRAGS-LESER und EINTRAGS-SCHREIBER von `journey.t`. Der Pull-Tab schreibt NIE direkt auf `journey.t`.** Kein Dual-Writer → keine Drift (aktuell `page.tsx:80 journey.t = self.progress * (STOPS.length - 1)` — diese Zeile bleibt der einzige Schreiber, unverändert).

```
// page.tsx — ScrollTrigger bleibt UNVERÄNDERT der einzige journey.t-Schreiber:
ScrollTrigger.create({ trigger: journeyRef, start:"top top", end:"bottom bottom",
  scrub:0.6,
  onUpdate:(self)=>{ journey.t = self.progress*(STOPS.length-1); rail.setTabY(self.progress); /* …Knoten-Logik §1.4 */ } })

// ThreadRail — der Tab ist NUR ein Scroll-Stellvertreter (Proxy auf window.scrollTo):
onDrag(tab):
  const pRaw = clamp01(pointerY / trackHeight)
  const p    = rubberband(pRaw)                 // §1.3
  // KEIN journey.t hier. Nur:
  window.scrollTo(0, p * (document.documentElement.scrollHeight - innerHeight))
  // ScrollTrigger.observe → onUpdate → journey.t  (Rückweg, wie heute)
```

Implementation: GSAP `Draggable(type:"y", bounds:railRef)` **und** `onDrag → window.scrollTo`, **oder** ohne Draggable-Plugin: Pointer-Events + `gsap.quickTo(tabEl,"y",...)` für den visuellen Tab-Nachzug. Der Tab-`y` ist rein kosmetisch (folgt `journey.t` aus `onUpdate`); die Autorität liegt beim Scroll-Offset.
Begründung Proxy statt Direkt-Write: `journey.t` wird pro Frame von `CameraRig`/`ProductForms`/`RedThread` gelesen; zwei Schreibquellen würden bei Trägheit/Decay oszillieren. Ein-Schreiber-Modell = deterministisch und mit dem bestehenden `journey`-Kontrakt (`journey.ts:17–22`, „no store library“) kompatibel. **Kein Scroll-Hijack**: Wheel / Tastatur / Touch bleiben nativ — der Pull ist additiv (Art-Dir §1.1).

### 1.3 Haptik — Rubberband / Decay / Einrasten (Zahlen begründet)

| Phase | Wert | GSAP/Pseudocode | Begründung |
|---|---|---|---|
| Rubberband (Enden) | Faktor **0.35** | `p>1 → 1+(p-1)*0.35`; `p<0 → p*0.35` | Art-Dir §1.1; 0.35 = spürbarer Widerstand ohne Gummi-Optik; >0.5 wirkt gummiartig (verboten) |
| Loslassen → Decay | **0.4 s `power3.out`** | `gsap.to(window,{scrollTo:y, duration:0.4, ease:"power3.out"})` | Art-Dir §1.1; `power3` = explizit benannt; 0.4 s genug Trägheit, zu schwer wird fad |
| Einrasten an Zone | **60 ms Nudge** | `gsap.to(tabEl,{y:snapY,duration:0.06,ease:"power1.out"})` | Art-Dir §1.1; 60 ms = „Klick“ unter der Wahrnehmungsschwelle für Verzögerung, aber über „nichts passiert“ |
| Snap-Zonen | Stop-Grenzen bei `i/(STOPS.length-1) ± 0.045` | Magnet-Schwelle | 1/22 ≈ halbe Knoten-Lücke; verhindert Snap-Flattern zwischen zwei Knoten |
| Verboten | **kein Bounce, kein Elastic, kein Back** | — | Art-Dir §1.1; Papier hat Reibung |
| Haus-Easing | `ease:"cubic-bezier(.22,.61,.36,1)"` | CustomEase `"house"` registrieren | Pflicht für Tab-Nachzug, Knoten-Pulse, Readout-Fade |

CustomEase-Registrierung (Pseudocode, Frontend): `CustomEase.create("house","M0,0 C.22,.61 .36,1 1,1")` — einmalig bei `gsap.registerPlugin` in `page.tsx:70`-Nähe.

### 1.4 Knoten-Füllung & Pulse (Art-Dir §1.1)

```
onJourneyT(t):
  const reached = Math.floor(t + 0.5)              // Knoten „erreicht“ ab Stop-Mitte
  nodes.forEach((n,i)=>{
    const target = i<=reached ? 1.0 : 0.2          // Füllung #B32F22
    gsap.to(n.fill,{scaleX:target,duration:0.25, ease:"house", overwrite:"auto"})
    if(justReached(i)){                            // nur beim Überschreiten, 1×
      gsap.fromTo(n.dot,{scale:1.15},{scale:1.0,duration:0.25,ease:"house"})  // Pulse
    }
  })
  readout.textContent = labelFor(round(progress*(SECTIONS-1))) // §2 SECTIONS-Modell
```

| Kennzahl | Wert | Begründung |
|---|---|---|
| Füllung | `0.2 → 1.0` | Art-Dir §1.1; 0.2 = „noch nicht, aber vorhanden“ (Geisterkontur), 1.0 = sicher |
| Füll-Dauer | **250 ms** | Art-Dir §1.1; lesbar, bevor der nächste Stop dran ist (~1 Zone ≈ 400–700 ms Scroll) |
| Scale-Pulse | **1.15 → 1.0**, 250 ms | Art-Dir §1.1; 1.15 = wahrnehmbarer „Tropfen“ ohne Clipping |
| Trigger | `t` überschreitet `i−0.5` (Stop-Mitte) | verhindert doppeltes Feuern bei Scrub-Rückwärts |

### 1.5 A11y & Reduced-Motion

| Fall | Verhalten | Begründung |
|---|---|---|
| Rail-Rolle | `role="slider"`, `aria-valuemin=0`, `aria-valuemax=8`, `aria-valuenow=round(t)`, `aria-label="Journey-Fortschritt"` | Art-Dir §1.1; Slider über Stop-Index, nicht Pixel |
| Tastatur | ← / ↓ = −1 Stop, → / ↑ = +1 Stop, Home/End = 0/8; `scrollTo`-Proxy wie Drag | Art-Dir §1.1; ±1 Stop, bedienbar ohne Zeiger |
| Reduced-Motion (`journey.reduced`) | Rail **statisch**, Tab ohne Drag, **Knoten = echte `<button>`** (Klick = Smooth-Scroll zur Zone), Readout statisch | Art-Dir §1.1; kein Drag, kein Rubberband, kein Decay, kein Pulse |
| Kein JS / SSR | Rail `aria-hidden` optional,内容 bleibt über nativen Scroll erreichbar (kein Hijack) | Bestand `page.tsx:56–64` inert-Muster respektieren |

Abnahme (Art-Dir §7 P1): „ohne Scrollen mit der Maus per Faden durch die Journey kommen“ — erfüllt durch §1.2–1.5.

---

## 2. CLOSURE-KOORDINATION — das **Duett** zweier Quellen zu EINEM Moment

**Konflikt (zwei Quellen, beide mit mailto):**
- **3D-Kanal** — Art-Dir §1.2: beim letzten Kamera-Stop `thread` lösen sich die 6 Produktformen in ~400 `THREE.Points` Papierstaub auf (LCG Seed 23, `ProductForms.tsx:20–23`, curl-Drift **2.2 s**, Opacity-Fade house-eased, einmal/Session via sessionStorage, Reduced-Motion: nur Fade-out der Formen). **Ein Blatt bleibt** stehen (Session-Beleg, `Sheet.tsx`-Muster): „You pulled the thread.“ + Datum + „6 worlds · nothing stored“ + mailto `?subject=Thread pulled — I want to talk`.
- **DOM-Kanal** — ux.md §f: Wax-Seal-Closure-Block am Ende von `#contact` mit mailto-CTA.

Beide wären je ein eigener Moment mit eigenem Klick-Ziel → **zwei konkurrierende Abschlüsse**. ux.md §a verschiebt außerdem `#family/#company/#contact` in `journeyRef` (`SECTIONS`=12, `cameraT=min(f,8)`), d.h. `thread` (t=8) und `#contact` (progress≈1.0) sind scroll-seitig **nicht** derselbe Punkt.

**Harmonisierungs-Entscheidung (PL-Abstimmung nötig — siehe §6):** Der Abschluss ist **ein Moment mit Staffelstab in zwei Kanälen**:
- Der **3D-Kanal = Abschied** (Emotion, Hintergrund, **nicht klickbar**). Er trägt den *Beleg-Text* („You pulled the thread.“ / „6 worlds · nothing stored“), aber **keinen klickbaren mailto** — das Blatt ist `pointer-events:none` (3D-Ebene, `page.tsx:125–127` Canvas-Ebene).
- Der **DOM-Kanal = Ankunft/Handlung** (Vordergrund, **der einzige klickbare mailto**). Der Wax-Seal-Block am Ende von `#contact` erbt das mailto `?subject=Thread pulled — I want to talk` (CRO-Lücke „mailto ohne Subject“, `product-detail.ts:188`).
- Der 3D-Session-Beleg verweist visuell nach unten auf das DOM-Siegel („See the seal ↓“ als Canvas-Text, kein Link) → Blick führt vom Blatt zum Siegel → **ein** Klickpfad.

**Timing-Duett (Scroll-Position als Taktgeber, nicht Zeit):**

| Beat | Trigger (Scroll-/t-Lage) | Dauer | Was passiert | Kanal | Überblendung |
|---|---|---|---|---|---|
| **A — Staub-Release** | `journey.t ≥ 7.85` (thread-Annäherung) **und** progress ≈ 0.80–0.83 (§2 ux: thread-Zone 75–83 %) | **2.2 s** curl-Drift | 6 Formen opacity → 0 (house-eased, 2.2 s); ~400 Punkte freigesetzt; **ein Blatt bleibt** | 3D (z-0) | beginnt, wenn Nutzer thread erreicht |
| **B — Blatt steht** | mit A | bis Seiten-Ende | Session-Beleg-Blatt statisch, kein mailto, ↓-Hinweis | 3D (z-0) | bleibt als Kulisse hinter DOM-Scroll |
| **C — Wax-Seal-Blende** | Block-Top bei **55 % Viewport** (progress ≈ 0.90) | **0.90→0.96** | Wax-Seal schlägt auf: Stempel `translateY(8px)→0`, `scale 1.06→1.0`, **90 ms** Impact (identisch Ritual-Stamp-Familie §4), Siegel-Rand-Papierstaub-Ring 30 Pkt | DOM (z-40) | **setzt ein, während A noch drifft** → Überlapp = ein Moment |
| **D — Siegel-Text** | nach C, progress ≥ 0.96 | 250 ms stagger 0.03 | mailto-Zeile + Subject tauchen Buchstabe-weise (Mono 11 px) | DOM (z-40) | C ist abgeschlossen, A ist zu ~50 % weg |

**Crossfade-Regel (der eigentliche „ein statt zwei“-Trick):** A (3D-Staub) und C (DOM-Siegel) sind **zeitlich überlappt**, räumlich getrennt (Hintergrund-Canvas vs. Vordergrund-DOM). Der Staub-Fade-out (2.2 s, house-eased) läuft genau dann aus, wenn der Siegel-Stempel landet (~0.9 s nach Block-Eintritt). Ergebnis: die Welt **vergeht** (A) im selben Atemzug, in dem das Siegel **gesetzt** wird (C). Kein zweiter Klick, kein zweites Warten.

```
// 3D (ProductForms/RedThread-Leser, useFrame auf journey.t):
if(!journey.reduced && journey.t>=7.85 && !sessionStorage.getItem("eph.threadDust")){
  sessionStorage.setItem("eph.threadDust","1")
  releaseDust({count:400, seedLCG:23, drift:"curl", dur:2.2, ease:"house"})  // Formen opacity→0
  keepSheet()                                                                 // EIN PlaneGeometry bleibt
}
if(journey.reduced && journey.t>=7.85){ formsFadeOut({dur:0.0,dur:0}) /* forms opacity→0 instantly */ } // nur Fade-out, Art-Dir §1.2

// DOM (Wax-Seal-Block in #contact, ux.md §f):
gsap.fromTo(sealEl,{y:8,scale:1.06,autoAlpha:0},{y:0,scale:1.0,autoAlpha:1,duration:0.09,ease:"house",
  scrollTrigger:{trigger:sealBlock,start:"top 55%",once:true}})
gsap.to(sealText,{autoAlpha:1,duration:0.25,stagger:0.03,ease:"house",delay:0.09}) // mailto + subject
```

**Reduced-Motion-Fallback Closure:** 3D-Staub **gar nicht** (nur sofortiger Form-Fade-out, Art-Dir §1.2), Blatt statisch sichtbar; DOM-Wax-Seal **ohne** Stempel-/Scale-Animation, nur `autoAlpha` (0→1, 0 s / max 0.2 s), mailto sofort klickbar. Der Moment bleibt als *statisches Bild* erhalten — nichts animiert ungefragt (Art-Dir §7 P4).

---

## 3. REVEAL-PHYSIK VEREINHEITLICHEN (Divergenz `page.tsx:94–102` ↔ `ProductWorld.tsx:52–61`)

**Ist-Divergenz (verifiziert):**

| Parameter | `page.tsx:94–102` | `ProductWorld.tsx:52–61` | Soll |
|---|---|---|---|
| `y` | 44 | 40 | **typ-abhängig** (s.u.) |
| `duration` | 0.7 | 0.7 | **typ-abhängig, 0.6–0.8-Familie** |
| `ease` | `power3.out` | `power3.out` | **`"house"`** (Pflicht, Art-Dir §6) |
| `start` | `"top 78%"` | `"top 82%"` | **einheitlich `"top 82%"`** |
| `toggleActions` | `"play reverse play reverse"` | `"play none none reverse"` | **einheitlich `"play none none reverse"`** |

**Warum die Vereinheitlichung:**
- `ease` → `"house"`: Haus-Easing-Pflicht (Art-Dir §1.1/§6); `power3.out` ist nur Annäherung.
- `start` → 82 %: der frühere Wert (78 %) lässt Panels zu früh erscheinen, bevor sie lesbar im Bild sind; 82 % = beide Welten erscheinen, wenn wirklich sichtbar.
- `toggleActions` → `"play none none reverse"`: der `page.tsx`-Wert (`play reverse play reverse`) re-blendet beim Zurück- **und** Vorscrollen → Papier „atmet“ nervig. `"play none none reverse"` = erscheint einmal beim Reinkommen, **bleibt**, verschwindet erst beim vollständigen Verlassen → stabiler, weniger Repetition (Art-Dir-Prinzip „nichts springt“).

**Eine Kurve, eine Dauer-Familie — Tabelle pro Elementtyp** (`[data-reveal data-kind="…"]`):

| Elementtyp | `y` | `duration` | `ease` | `start` | `toggleActions` | Stagger | Begründung |
|---|---|---|---|---|---|---|---|
| **Headline** | 40 px | **0.80 s** | house | top 82 % | play none none reverse | 0.07 (wortweise wie `page.tsx:115`) | Primär → mehr Zeit zum Setzen; y 40 wie Bestand |
| **Panel** (Produkt-/Text-Panel) | 44 px | **0.70 s** | house | top 82 % | play none none reverse | — | Kern-Content, `page.tsx`-Bestandswert |
| **Karte** (Audience-/Produkt-/Claim-Karte) | 36 px | **0.60 s** | house | top 85 % | play none none reverse | 0.12 (Grid) | Sekundär, schneller + früher (85 %) da Raster |
| **Bild / Billboard** | 28 px | **0.60 s** | house | top 85 % | play none none reverse | — | Deko-Verankerung, kleinster Hub, nie Hauptrolle |

```
// EIN Reveal-Helper, beide Dateien rufen ihn auf (Pseudocode):
const REVEAL = { headline:{y:40,d:0.8,st:0.07}, panel:{y:44,d:0.7}, card:{y:36,d:0.6,st:0.12}, image:{y:28,d:0.6} }
function reveal(el){
  const kind = el.dataset.kind || "panel"; const r = REVEAL[kind]
  if(journey.reduced){ gsap.set(el,{autoAlpha:1,y:0}); return }        // wie page.tsx:93
  gsap.fromTo(el,{autoAlpha:0,y:r.y},{autoAlpha:1,y:0,duration:r.d,ease:"house",stagger:r.st??0,
    scrollTrigger:{trigger:el,start:"top 82%",toggleActions:"play none none reverse"}})
}
```

Hero-`word-fold` (`page.tsx:109–116`) bleibt Sonderfall: Einmal-Intro beim `enter`, `ease:"house"` (statt `power3.out`), Stagger 0.07 beibehalten, Reduced-Motion `gsap.set` (Bestand).

---

## 4. PEAK-TIMING je Device-Familie (Art-Dir §2)

**Master-Regel (Art-Dir §2 + §7 P3):** *Peak feuert, wenn die Zone **≥ 0.6 erreicht** ist, **genau einmal**, und **nur in der eigenen Zone**.* Operationalisiert über den `journey.t`-Kontinuumsindex (`page.tsx:80`), mit Latch pro Verweil-Dauer:

```
// Zone i gilt als erreicht, wenn:  t >= i + 0.1        (= 60 % der Zone-Spanne [i-0.5, i+0.5])
// Peak armed, solange:            |t - i| <= 0.5
// Latch ( feuerte ) zurückgesetzt wenn: |t - i| > 0.55 (klar verlassen)  -> re-armt bei Re-Entry
// Guard: ein Peak-Handler liest AUSSCHLIESSLICH seine Zone i; sonst return.
if(journey.reduced){ peakStatic(i); return }   // je Peak-Fallback s. Tabelle
```

| Zone (i) | Family | Peak | Trigger-Schwelle `journey.t` | Peak-Motion (Zahl + Ease) | Trigger-Bedingung (extra) | Reduced-Motion-Fallback |
|---|---|---|---|---|---|---|
| **cell (2)** | Ritual-Press | **Stamp-Impact** | `t ≥ 2.1`, Latch bis t<1.45 | Siegel-Drop **8 px → 0**, **90 ms**, `house`; Staubring 30 Pkt; Beleg-Text Buchstabe-weise | einmalige Drück-Sequenz (`Sheet.tsx`), kein Re-Arm je Session nach Abschluss | Siegel statisch, kein 8-px-Drop; `ember`-Hover emissive aus |
| **ephe (3)** | Boundary-Ink | **Closing-Ping** | `t ≥ 3.1`, Latch bis t<2.45 | Lücke schnappt **300 ms** `house`; Punkt prallt rotes ✗ | **und** Nutzer hat Polygon geschlossen (Drag-Input) | Linie vollständig vorgezeichnet, ✗ statisch, kein 300-ms-Ping |
| **omega (4)** | Detent-Paging | **Detent-Klaps** | je Detent d=0..6: `t ≥ 4 - 0.5 + (d+0.6)/7*…` → pro Panel-Einrasten | Rotation um Scharnier, Einrasten **180 ms** `house`, `crease`-Overlay (`ProductForms.tsx:109–121`) | 7 Panels, je Detent 1 Klaps; Scroll-Snap | Panels offen, kein Klaps; Ring-Close statisch |
| **skyline (5)** | Golden-Minute | **Golden-Minute-Pass** | `t ≥ 5.1`, Latch bis t<4.45 | Sonne sinkt scrub-gekoppelt; Fenster amber `#f0b45e` **Stagger 0.15 s** | nur in zone, Sonne via `t`-scrub (§6.2 skyline 12°) | Fenster statisch amber, Sonne fix mittig, kein Stagger |
| **proofgate (6)** | Slot-&-Sort | **The Eleven Run** | `t ≥ 6.1`, Latch bis t<5.45 | 11 Karten fliegen sequentiell; Wurf **350 ms `power2.out`**, Landung 2 px + Staubpuff (**kein** Squash, **kein** Konfetti) | Kartenstapel vorhanden; Schlussstempel „11 passing · offline“ | Karten gestapelt sichtbar, kein Run, Stempel statisch |
| **enterprise (7)** | Ink-Draw-On | **Schematic-Seal** | drawRange scrubbt über `t∈[7.0,7.5]`; Seal bei `t ≥ 7.45` | letztes Segment + Siegel „SCHEMATIC — NOT RELEASED“, Stamp wie cell (8 px/90 ms) | Selbstzeichnen 60–80 px/s (Art-Dir §3.2) | Zeichnung vollständig sichtbar, Siegel statisch, kein drawRange-Scrub |

*Nicht-Peak-Zonen:* `hero (0)`, `vision (1)`, `thread (8)` haben **keinen** Peak — thread ist der Closure-Kanal (§2), hero/vision Makro-Ebene (word-fold §3). Peaks spielen nie gleichzeitig (Art-Dir §2 „nicht gleichzeitig“): der Latch `|t-i|≤0.5` schließt Überlapp zweier Zonen praktisch aus (Zentren 1.0 apart).

**Einmaligkeit garantieren:** Modul-weites `const fired = new Set<number>()`; `if(fired.has(i) && |t-i|<=0.5) return`. Re-Arm (Löschen aus `fired`) erst bei `|t-i|>0.55`. So erfüllt der Abnahmetest §7 P3 („Peaks triggern genau einmal und nur in der eigenen Zone“) auch bei Scrub-Hin-und-Her.

`power2.out` (proofgate-Wurf) und `power3` (Drag-Decay) sind die **einzigen** benannten Nicht-Haus-Kurven, weil Art-Dir §3.2/§1.1 sie wortwörtlich verlangen; alles andere läuft auf `"house"`.

---

## 5. MOTION-GUIDELINES — Referenztabelle für Frontend/3D

### 5.1 Easing-Token

| Token | Wert | Verwendung | Quelle |
|---|---|---|---|
| `ease.house` | `cubic-bezier(.22,.61,.36,1)` | **Pflicht**: Reveal, Knoten, Tab-Nachzug, Readout, Closure-Fades, Closing-Ping, Stamp | Art-Dir §1.1/§6; globals.css `.lift-hover`/.`.nav-link` nutzen ihn bereits |
| `ease.decay` | `power3.out` | ausschließlich Drag-Loslass-Trägheit | Art-Dir §1.1 (benannt) |
| `ease.throw` | `power2.out` | ausschließlich proofgate-Kartenwurf, Detent-Ring-Fahrt | Art-Dir §3.2 (benannt) |
| `ease.press` | `cubic-bezier(.34,1.56,.64,1)` | **nur** `.btn-press:active` (Tap-Down-Feed-Back) | globals.css:105 (Bestand, exklusiv) |
| `ease.linear` | `none` | drawRange-Scrub enterprise (scrub ist linear per Scroll) | §4 |
| verboten | bounce / elastic / back / expo | — | Art-Dir §1.1 (Papier hat Reibung) |

### 5.2 Timing-Token (Dauer-Familie)

| Token | Wert | Verwendung | Begründung |
|---|---|---|---|
| `dur.impact` | **90 ms** | Stamp-Impact (cell + Schematic-Seal) | Art-Dir §2 (8 px/90 ms); unter 100 ms = „Schlag“, nicht „Animation“ |
| `dur.snap` | **60 ms** | Rail-Einrasten | Art-Dir §1.1 |
| `dur.klaps` | **180 ms** | Detent-Einrasten omega | Art-Dir §3.2 |
| `dur.ping` | **300 ms** | Boundary-Ink Closing-Ping | Art-Dir §2 |
| `dur.fill` | **250 ms** | Knoten-Füllung + Readout-Fade | Art-Dir §1.1 |
| `dur.decay` | **400 ms** | Drag-Decay | Art-Dir §1.1 |
| `dur.reveal.{headline,panel,card,image}` | **800 / 700 / 600 / 600 ms** | Reveal-Familie (§3) | Dauer ∝ Primärität |
| `dur.stagger.window` | **150 ms** | Golden-Minute-Fenster | Art-Dir §2 (0.15 s) |
| `dur.stagger.word` | **70 ms** | Hero word-fold | Bestand `page.tsx:115` |
| `dur.stagger.card` | **120 ms** | Karten-Raster | §3 |
| `dur.throws` | **350 ms** | proofgate-Kartenwurf | Art-Dir §3.2 |
| `dur.dust` | **2200 ms** | Closure-Papierstaub curl | Art-Dir §1.2 |
| `dur.draw` | **60–80 px/s** | enterprise Ink-Draw | Art-Dir §3.2 |

### 5.3 Press-/Haptik-Token

| Token | Wert | Verwendung |
|---|---|---|
| `press.rubberband` | **0.35** | Rail-Enden-Widerstand (§1.3) |
| `press.railTab` | **12 × 24 px** | Papierröllchen (§1.1) |
| `press.railTrack` | **44 px** | Touch-Ziel-Breite (§1.1) |
| `press.stampDrop` | **8 px** | Stamp-Impact-Höhe (§4) |
| `press.nodePulse` | **1.15 → 1.0** | Knoten-Pulse (§1.4) |
| `press.dustCount` | **~400** | Closure-Punkte, LCG Seed 23 (§2) |
| `press.nodeFill` | **0.2 → 1.0** | Knoten-Füllung (§1.4) |

---

## 6. UMSETZUNGSPRIORITÄT (Art-Dir §7 P0–P4, motion-seitig geschnitten)

| P | Motion-Lieferung | Dateien | Abnahmetest |
|---|---|---|---|
| **P1** | Thread-Pull-Rail: DOM-Rail ersetzt Bar+Chip (`page.tsx:398–411` gelöscht), `ThreadRail` neu, **Scroll-Proxy-Sync** (§1.2), Rubberband/Decay/Snap (§1.3), Knoten-Füllung/Pulse (§1.4), A11y-slider + Reduced-Motion (§1.5) | `page.tsx`, neuer `ThreadRail` | `journey.t` bleibt EIN Schreiber (grep); ohne Scrollen per Faden durch Journey (Art-Dir §7 P1) |
| **P1** | Reveal-Vereinheitlichung (§3): ein Helper, `"house"`-Ease, `start:"top 82%"`, `toggleActions:"play none none reverse"`, Typ-Familie | `page.tsx:91–102`, `ProductWorld.tsx:52–61` | beide Dateien rufen identischen `reveal()`; keine Divergenz mehr |
| **P1** | Closure-Duett (§2): 3D-Staub + Blatt (nur Fade/bei reduced), DOM-Wax-Seal als **einziger** mailto, überlapptes Crossfade | `ProductForms.tsx`/`RedThread`-Leser, `#contact`-Block | Ein Klick-Pfad; sessionStorage einmal/Session; reduced = kein Staub |
| **P3** | Peaks je Familie (§4): Trigger-Fenster, Latch „genau einmal/nur eigene Zone“, Reduced-Fallback je Peak | je Welt-Komponente | Art-Dir §7 P3: Peak feuert genau einmal, nur eigene Zone |
| **P4** | Haus-Easing-Audit: jede Bewegung auf `ease.house`; Bounce/Elastic/Back-Audit; Reduced-Motion-Pass durch alle Peaks + Rail | global | Art-Dir §7 P4: nichts animiert ungefragt |

**PL-Entscheidung nötig (blockiert P1-Closure nicht, aber D2):** Bestätigung, dass der **klickbare mailto ausschließlich im DOM-Wax-Seal-Block** lebt und das 3D-Blatt nur Beleg-Text ohne Link trägt (§2 Harmonisierung). Andernfalls konkurrieren zwei Klick-Ziele.

**Nicht enthalten / Grenzen:** Diese Spec erzeugt keinen Code; sie definiert Kurven, Zahlen, Trigger und Pseudocode. Shader-/Geometrie-Details (Staub-Points-Aufbau, `setDrawRange`, curl-Noise) sind task-12; DOM-Markup des Rails ist Frontend. `journey.ts` bleibt unverändert (nur **Leser/Proxy**, kein neuer Schreiber).

*Ende. Status bewusst nicht completed — PL nimmt ab.*
