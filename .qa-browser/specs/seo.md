# seo.md — SEO-Spec ephemora-paper-world (task-22)

> **Status:** REKONSTRUIERT 2026-11-23 von `seo-exec` nach Verlust der Original-Spec
> (task-6-Akzeptanz in Memory-Matrix belegt, Wortlaut nirgends gerettet).
> Grundlagen: bindende task-22-Briefing-Regeln + `.qa-browser/specs/research.md`
> (DSSE-Befund Claim #2, GitHub-404-Befunde Claim #4/#5) + real abgelesene
> Routenstruktur + Next-16-Docs (`node_modules/next/dist/docs/`).
> **Zweck:** Abnahme durch `lead` — vor Abnahme kein Implementierungs-Code.

## 0. Geltungsbereich & Schreibrechte

Änderungen ausschließlich an:

| Datei | Art |
|---|---|
| `src/app/layout.tsx` | Metadata ergänzen/korrigieren + JSON-LD-Injektion |
| `src/app/sitemap.ts` | NEU |
| `src/app/robots.ts` | NEU |
| `src/app/opengraph-image.tsx` | NEU (OG-Bild, 1200×630) |
| `src/lib/jsonld.ts` | NEU (JSON-LD-Datenbauer, liest nur `products.ts`/`evidence.ts`) |
| `src/app/page.tsx` | **NUR** die Copyright-Jahreszahl (Zeile `© 2026 …`), Rest byte-identisch (task-20 BUSL-Zeile!) |

**Verboten:** `src/components/three/**`, `ProductWorld.tsx`, `Cover.tsx`,
Inhalte von `evidence.ts`, Closure/Seal-Texte, Journey-Logik, Hero-Copy,
`src/app/world/[id]/page.tsx` (enthält bereits korrektes `generateMetadata` — bleibt unangetastet).

## 1. Routeninventar (real abgelesen)

Öffentliche Routen, exakt 7:

1. `/`
2. `/world/cell`
3. `/world/ephe`
4. `/world/omega`
5. `/world/skyline`
6. `/world/proofgate`
7. `/world/enterprise`

Kanonische Basis: `https://ephemora.io` (bereits in `layout.tsx` als
`metadataBase` gesetzt; **OFFENER PUNKT:** Beleg für die Domain fehlt, da
research.md nur `ephemora.dev` im Receipt-Payload-Typ zeigt — Default:
bestehendes `ephemora.io` beibehalten, lead entscheidet).

## 2. Metadata pro Route (Next-16 Metadata API)

Konventionen aus `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md`:
statisches `export const metadata: Metadata` oder `generateMetadata`
(Server Components). Deprecated in `metadata`: `themeColor`, `colorScheme`,
`viewport` → gehören in das separate `viewport`-Export (hier nicht betroffen).

### 2.1 Root — `src/app/layout.tsx` (statistisches `metadata`-Objekt)

- `metadataBase: new URL("https://ephemora.io")` (vorhanden, behalten).
- `title`, `description`: vorhanden (Hero-konform, keine neuen Claims) — behalten.
- `openGraph`: vorhanden (title/description/siteName/type/locale) — **ergänze
  `images` nicht manuell**; das OG-Bild kommt über die Datei-Konvention (§4),
  die Next automatisch als absolutes `og:image` inkl. width/height/type/alt emittiert.
- `twitter`: vorhanden (`card: "summary_large_image"`, title, description) — behalten.
- Cache-Components-Regel (next.config: `cacheComponents: true`): Root-Metadata
  bleibt ein **rein statisches Export-Objekt** (kein `generateMetadata`, keine
  Runtime-APIs) → keine "route should be dynamic"-Fehler. Falls jemals
  `generateMetadata` + `'use cache'` nötig wird: `metadataBase` muss dort als
  **String** serialisiert zurückgegeben werden (URL-Instanzen unsupported) —
  hier nicht anwendbar, nur als Warnung dokumentiert.

### 2.2 Subpages — `/world/[id]`

`src/app/world/[id]/page.tsx` hat bereits ein korrektes `generateMetadata`
(title `"<Name> — EPHEMØRA"`, description aus `product-detail.ts`-Hook bzw.
Tagline, `alternates.canonical`, `openGraph` title/description/url/siteName/
type=article, `twitter` card=summary). **Spec-Entscheidung: unverändert lassen**
(außerhalb des Schreibscopes; erfüllt "openGraph/twitter je Route").
Das Root-OG-Bild (§4) wird von allen Subpages geerbt → `og:image` auch im
Subpage-`<head>` vorhanden.

## 3. Sitemap & Robots (App-Router-Konventionen)

### 3.1 `src/app/sitemap.ts` (NEU)

`export default function sitemap(): MetadataRoute.Sitemap` — statisches Array
aller 7 Routen, relative Pfade gegen `metadataBase`:

- `/` — `changeFrequency: "monthly"`, `priority: 1.0`
- `/world/<id>` × 6 — `changeFrequency: "monthly"`, `priority: 0.8`
- **KEIN `lastModified`** — erfundene Daten verbieten sich (research.md-Regel
  "never invent hashes, repos or dates").

### 3.2 `src/app/robots.ts` (NEU)

`export default function robots(): MetadataRoute.Robots`:

- `rules: { userAgent: "*", allow: "/" }` (keine sensiblen Pfade vorhanden).
- `sitemap: "https://ephemora.io/sitemap.xml"` (absolut).
- `host` weggelassen (kein Canonical-Host-Need). v16.3-Feld `other` nicht nötig.

## 4. OG-Bild — `src/app/opengraph-image.tsx` (NEU, Datei-Konvention)

Konvention aus `…/04-functions/opengraph-image.md` + `image-response.md`:
Code-generiert via `ImageResponse` aus `next/og` (satori/resvg, Flexbox-CSS-
Subset; Bundle < 500 KB; Fonts nur ttf/otf/woff).

```ts
export const alt = "EPHEMØRA — Software that knows when to leave.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export default function Image() { return new ImageResponse(<div … />, { ...size }); }
```

- Root-Segment → gilt für `/` und wird von allen Subpages geerbt.
- Layout: Paper-World-Anmutung (Hintergrund `paper-warm`-Ton, Carbon-Text),
  EPHEMØRA-Wortmarke, Tagline `coverCopy.title`, Subline
  `EPHEMØRA — in formation · bounded execution, signed evidence` —
  **ausschließlich Wörter aus `products.ts`/`coverCopy`**, keine Metriken,
  kein "DSSE", keine GitHub-/Install-Hinweise.
- Font: zunächst Default-Font von `next/og` (deckt Latin + Latin-1 ab → `Ø`/`ø`
  U+00D8/U+00F8); **Beweispflicht:** geliefertes PNG visuell auf `Ø` prüfen,
  sonst explizit `fonts` mit eingebettetem Subset nachreichen.
- Cached by default (Request-time-APIs nicht verwendet) → kompatibel mit
  Cache Components.

## 5. JSON-LD — `src/lib/jsonld.ts` (NEU) + Injektion im Root-Layout

Daten **ausschließlich** aus `src/lib/products.ts` und `src/lib/evidence.ts`
(Tatsachen-Felder kopiert, nicht umformuliert). Injektion als
`<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(…) }} />`
im Root-`layout.tsx` (Organization 1× + SoftwareApplication 6×; gültig anywhere
im Dokument; Subpage-Datei darf nicht angefasst werden).

### 5.1 Organization (1×)

```
{ "@context": "https://schema.org", "@type": "Organization",
  "name": "EPHEMØRA", "url": "https://ephemora.io",
  "description": coverCopy.value,
  "email": "ephem0ra@proton.me" }   // belegt: mailto-Hrefs in products.ts
```

Kein `foundingDate`, keine `sameAs`-Socials (nicht belegt → weggelassen).

### 5.2 SoftwareApplication (6×, pro `products[]`-Eintrag)

Basisfelder (alle Datenquellen `products.ts`):

```
{ "@type": "SoftwareApplication",
  "name": p.name,                       // exakt products.ts
  "applicationCategory": "DeveloperApplication",   // Schema.org-Klassifikation, kein Produkt-Claim
  "description": p.plain,               // enthält bereits die erlaubte Ed25519-Formulierung
  "url": "https://ephemora.io/world/" + p.id,
  "provider": { "@type": "Organization", "name": "EPHEMØRA" } }
```

Produkt-Spezifika — **Installierbarkeit wird nie behauptet, außer belegt**:

| Produkt | Zusätzliche Felder (nur belegt) | Weggelassen |
|---|---|---|
| cell | `downloadUrl`: PyPI-`href`; `license`: SPDX-URL BUSL-1.1 | `offers` (kein Preis in products.ts) |
| ephe | `license`: SPDX-URL BUSL-1.1 | **kein** `codeRepository`/`sameAs` (GitHub 404 — research.md Claim #4), kein downloadUrl |
| omega | `codeRepository`+`sameAs`: GitHub-`href`; `license`: SPDX-URL Apache-2.0 | — |
| skyline | `codeRepository`+`sameAs`: GitHub-`href`; `license`: SPDX-URL Apache-2.0 | — |
| proofgate | `codeRepository`+`sameAs`: GitHub-`href`; `license`: SPDX-URL BUSL-1.1 | — |
| enterprise | nur Basis + **Teaser**: `description` = `p.plain` ( enthält "pipeline not released. There is nothing to install or buy today.") | downloadUrl, codeRepository, offers |

SPDX-Encoding (`https://spdx.org/licenses/BUSL-1.1.html` / `…/Apache-2.0.html`)
ist Standard-Encoding des in `products.ts` genannten Lizenznamens, kein neuer
Claim. **`offers`/Preise insgesamt weggelassen** (Währung wäre erfunden).

### 5.3 Wortlaut-Verbote (research.md-Verdicts, BINDEND)

1. **Kein Verweis auf "standard-verifiable DSSE" / in-toto / TUF-Interop** in
   SEO-Ausgaben; das Token `DSSE` darf in keinem JSON-LD-/OG-String erscheinen.
   Allein defensibel (so aus `products.ts` kopiert):
   *"cryptographically signed run record (Ed25519) with a verifiable sha256"*.
2. **ephe:** keine GitHub-/Repo-/Installer-Referenzen (404-Gefahr, Claim #4);
   nur weiche Formulierungen aus `products.ts` ("In development",
   "Source available to partners").
3. **Enterprise:** ausschließlich Teaser "Not released"; nie
   Installierbarkeit/Verfügbarkeit behaupten (Claim #3-Regel).
4. Keine erfundenen Zahlen, Daten, Repos, Hashes, Testimonials, Aggregate-Ratings.

## 6. Footer-Jahr — `src/app/page.tsx`, EIN Zeichen-Change

Zeile 504: `© 2026 EPHEMØRA · in formation` →
`© {new Date().getFullYear()} EPHEMØRA · in formation`.
Alles andere (BUSL-Zeile task-20, Nav, ThreadRail) byte-identisch;
`git diff` muss exakt eine Zeile mit nur dem Jahreszahlen-Wechsel zeigen.
Hinweis: `page.tsx` ist `"use client"` → Jahreszahl rendert im statischen
Shell mit Build-/Request-Zeit und beim Hydraten mit Client-Zeit; akzeptabel.

## 7. Beweispflicht (Abnahme-Artefakte, Dev-Server :3001, gehört lead — nie neu starten)

1. `curl http://localhost:3001/sitemap.xml` → HTTP 200, XML mit allen 7 `<url>`-Einträgen.
2. `curl http://localhost:3001/robots.txt` → HTTP 200, `User-agent: *`, `Allow: /`, Sitemap-Zeile.
3. `curl` `<head>` von `/`, `/world/cell`, `/world/proofgate`: `og:`, `twitter:`-Felder
   inkl. `og:image` (absolutes URL auf das OG-PNG) und `twitter:card`.
4. JSON-LD: Node-Skript — alle `<script type="application/ld+json">`-Blöcke der
   3 Seiten per `JSON.parse` validiert; Output im Report (7 Blöcke/Seite erwartet:
   1 Organization + 6 SoftwareApplication).
5. OG-PNG ausgeliefert: `curl -o /dev/null -w "%{http_code}" <og-image-url>` → 200,
   `file`-Ausweis 1200×630 PNG.
6. `git diff src/app/page.tsx` → nur die Jahreszahl.
7. `node_modules/.bin/tsc --noEmit` → EXIT=0.
8. Kein Screenshot nötig.

## 8. Offene Punkte für lead-Entscheidung

1. **Domain**: `https://ephemora.io` beibehalten (aktueller layout-Stand) —
   bestätigt? (research.md zeigt nur `ephemora.dev` als Receipt-Payload-URL.)
2. **JSON-LD im Root-Layout** statt segment-spezifisch (Schreibgrund:
   `[id]/page.tsx` tabu) — akzeptiert?
3. **`offers` komplett weggelassen** (auch cell/"free") — konservativ, akzeptiert?
4. **OG-Bild**: 1 zentrales Brand-Bild via Datei-Konvention (Subpages erben) —
   oder will lead pro-Produkt-OG-Bilder (6 weitere Dateien, mehr Aufwand)?
