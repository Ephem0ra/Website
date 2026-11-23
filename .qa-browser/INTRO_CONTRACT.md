# REALISTIC 3D PAPER INTRO — Interface-Vertrag & Dateieigentum
> Supervisor-Artefakt (lead). Beide Lanes arbeiten GEGEN DIESEN Vertrag, damit der
> Merge konfliktfrei ist. Bei Vertragsänderung: lead informieren, NIE still ändern.

## Ziel
Der Startbildschirm (`page.tsx` → `Cover.tsx`, id=`paper-cover`) ist heute eine FLACHE
DOM-Papierfläche mit CSS-Körnung + geklebter Mittel-Falz + SVG-Siegel (siehe Baseline:
`.qa-browser/artifacts/intro-baseline-desktop-00.png`). Das wird ersetzt durch ein ECHTES
3D-Blatt, das sich beim ersten Laden physisch um eine echte zentrale Falzachse auffaltet.

## 4 Phasen (Akzeptanz)
- Phase 1: geschlossener/zusammengelegter Zustand (Blatt liegt gefaltet, Rücken sichtbar).
- Phase 2: physikalisches Auffalten um die ECHTE zentrale Falzachse (kein starrer Rigid-
  Body-Klapp-Riegel; progressive Biegung/Dehnung der Fläche, Schwerkraft-Feeling).
- Phase 3: vollständig offen, flach, hochwertige Papieroberfläche; INHALT erscheint erst,
  wenn das Blatt hinreichend offen ist. Minimale Restbewegung (subtiler Settle).
- Phase 4: interaktiv — subtile Maus-/Scroll-Reaktion (Parallax/Licht), startet die
  Animation NICHT neu.

## Architektur-Entscheidung (verbindlich)
Physisches Blatt = 3D-Canvas-Hintergrund. DER VOLLSTÄNDIGE TEXT-CONTENT bleibt CRISPES
DOM-HTML OVERLAY auf dem Canvas (NICHT als Textur baken → Text bleibt perfekt lesbar,
verzerrt/clippt nicht, Körnung dominiert nicht). Content-Reveal wird vom Fortschritt des
Auffaltens getriggert (progress-gated fade/slide).

## Dateieigentum (KEINE Überschneidung — Konfliktregel)
- LANE A (three-artist) owns: `src/components/three/IntroPaper.tsx` (NEU),
  `src/components/three/materials.ts` (Papier-Realismus-Upgrade),
  optional `src/components/three/WaxSeal.tsx` (NEU, 3D-Wachssiegel).
  → Edited NICHT: `page.tsx`, `Cover.tsx`.
- LANE B (ux-frontend) owns: `src/components/Cover.tsx`, `src/app/page.tsx`
  (nur der Cover-/Intro-Abschnitt; Journey-Inhalt unverändert lassen).
  → Edited NICHT: `materials.ts`, `IntroPaper.tsx`, `WaxSeal.tsx`-Internal.

## VERBINDLICHE Interface-Schnittstelle (Lane A exportiert, Lane B konsumiert)
```ts
// src/components/three/IntroPaper.tsx
export interface IntroPaperHandle {
  play(): void;              // Start/Neustart der Auffalt-Sequenz (Idempotent; Phase 4 startet NICHT neu)
  setPointer(x: number, y: number): void; // normalisierte -1..1 Maus für subtile Parallax/Licht (Phase 4)
}
export interface IntroPaperProps {
  reduced?: boolean;   // prefers-reduced-motion → Blatt sofort offen, keine Choreografie
  coarse?: boolean;    // pointer:coarse / mobil → vereinfacht, näher, schneller, weniger Segmente
  lowPower?: boolean;  // GPU-Arm → reduzierte Segmente/Schatten, trotzdem überzeugend
  progress?: (p: number) => void; // 0..1 während Phase 1→3; Lane B gate-t Content-Reveal darauf
  onOpen?: () => void; // einmal, wenn hinreichend offen (≈ p>=0.9) → Lane B blendet Content ein
  className?: string;
}
export const IntroPaper: React.ForwardRefExoticComponent<
  IntroPaperProps & React.RefAttributes<IntroPaperHandle>
>;
```
- Canvas: `pointer-events-none` auf dem Canvas-Wrapper (Maus zeigt Lane B via setPointer),
  dyn. import (ssr:false) wie `page.tsx` es für `Experience` bereits tut.
- Kein Content-Text im Canvas — nur das physische Blatt + Siegel + Licht + Schatten.

## Content-Strings (Lane B, WÖRTLICH beibehalten — nicht umformulieren)
- Kicker: `EPHEMORA – IN FORMATION` (rot, mono, uppercase, tracking)
- H1: `Software that knows when to leave.` (display, groß, zentriert, carbon)
- Sub: `Scroll into a paper world. Each product does one job, stays inside its bounds while it works, and leaves cleanly when it is done.`
- Value: `Ephemora runs AI agents and untrusted code in isolated, single-use environments. Built for teams shipping agents that touch real systems. Every run is sealed, recorded, then removed. What survives is a cryptographically signed run record (Ed25519) with a verifiable sha256.`
- CTA: `ENTER THE PAPER WORLD` (+ ↓), → bestehender onEnter-Journey-Fluss bleibt
- Footer-Zeile: `A COMPANY IN FORMATION · NOTHING TO BUY YET`
(Falls vorhanden aus `@/lib/products` `coverCopy` beziehen — Strings NICHT hart erfinden;
die bestehenden `coverCopy.*`-Felder sind die Wahrheit. Obige sind Lesart der Baseline.)

## Papier-Look (Lane A — das ist der Kern der Abnahme)
- WARMS IVORIGWEISS (NICHT das kühle Bone #E9E7E2 allein — wärmer, Richtung Elfenbein/Cream),
  sehr feine Fasern, subtile Oberflächen-Unregelmäßigkeiten, perspektivisch variierende
  Faserstruktur, realistische Lichtstreuung, MATTE, glaubwürdige Dicke (echtes Kartonsheet,
  sichtbare Kante/Dicke an Blatträndern), geschnittene Kanten, Falz-Knicke (crease),
  subtile Buckel. NICHT grau/körnig-digital, NICHT schmutzig/Beton/Stein/Leinwand.
  Körnung DARF den Text nicht dominieren.
- Kanten/3D: saubere, leicht natürliche Kanten, minimale unregelmäßige Kontur, sichtbare
  Dicke, subtile Kontakt-Schatten, leicht angehobene Ecken, subtile Krümmung, echte
  Perspektive, Ablösung vom Hintergrund.
- Licht: weiches Ambient + subtile Richtung + echte Kontakt-Schatten + AO + dynamische
  Schatten WÄHREND des Auffaltens, subtile Lichtverläufe. KEINE übertriebenen Highlights,
  KEINE Plastik-Reflexionen.
- Hintergrund RUHIGER: die unruhigen grauen Zickzack-Bänder oben/unten (Cover.tsx data-band)
  entschärfen/beruhigen (Lane B entfernt/entschärft sie; Lane A liefert ruhigen Canvas-Grund).
- Wachs-Siegel: ECHTES Wachs (Oberflächenhöhe, Unregelmäßigkeiten, natürliche Reflexion,
  sichtbares Relief/Prägung, glaubwürdige Verbindung zum Papier), NICHT flacher roter Kreis.
  Aktuelle visuelle Position (unten rechts) beibehalten.

## Tech
- Three.js / @react-three/fiber 9.8.2 + drei 10.7.9 + three 0.187.0 (vorhanden). GSAP 3.15.1.
- Echte Mesh-Deformation (subdividierte Plane, Biegung um Falzachse), KEINE Mesh-Artefakte.
- Keine unnötigen neuen Libs. Reine CSS-Animation nur, wenn sie den räumlichen Effekt
  erreichen würde — hier ausdrücklich NICHT (deshalb 3D).
- **AGENTS.md-Regel zwingend: Dies ist NICHT das Next.js aus dem Training. Vor jedem Code
  die passende Guide in `node_modules/next/dist/docs/` lesen (vom Repo-Root aus auflösen).**

## Verifikation / Dev-Setup (für Selbsttest beider Lanes)
- Dev-Server läuft bereits: `http://localhost:3001` (NICHT 127.0.0.1 — Next16 Cross-Origin
  blockiert R3F-Hydration). `node .qa-browser/intro-shots.mjs <label>` schießt Start-Screen
  desktop(1440x900)+mobile(390x844) über die Auffalt-Zeit und loggt Console-Errors.
- QA-Artefakte: `.qa-browser/artifacts/*.png`.
