# EPHEMØRA — Design Language (binding)

## The sentence
**Verify, not claim.** Every visual decision must either show the code, hold the
boundary, or preserve the record. If it does none of those, remove it.

## Colour is evidence, not decoration
| Token | Meaning | Only used for |
|---|---|---|
| Signal red `#c43c2d` | boundary / refusal / stop | the line the run cannot cross, a rejected claim, focus rings |
| Data blue `#2f6fe4` | verified data / the run | measured values, the live core, verified states |
| Gold `#d9a82e` | receipt / record | stamps, receipts, the surviving artefact |
| Paper `#e9e7e2` | draft / process | sheets, boards, in-progress surfaces |
| Carbon `#0a0c0f` | control | frames, chrome, authoritative type |

Never use red for a decorative highlight, blue for a background wash, or gold
for a call-to-action. Colour carries meaning; a decorative use spends trust.

## The mark
One letterform: the Fraunces **Ø**, always in ember `#e8543f` — the same glyph the
wordmark carries, not a redrawn circle. Everything else is ink: carbon `#0a0c0f` on
paper, paper `#e9e7e2` on carbon.

`scripts/build-brand.py` is the source of truth. It draws paths out of the Fraunces
cut the site itself serves (wght 650, opsz 24, tracking −0.045 em) and writes
`public/brand/*.svg`, `public/brand/png/*` and `src/app/icon.svg`. There is no
`<text>` anywhere: an asset must never depend on a font the reader has installed.
Regenerate with `npx next build`, then the script; `scripts/export-brand-png.mjs`
rebuilds the PNGs and the size proofs. The suffix of each file names the background
it is meant for.

| Asset | Files | Minimum | Clear space |
|---|---|---|---|
| Wordmark | `ephemora-wordmark-on-{light,dark}.svg` | 80 px wide | ½ cap |
| Mark | `ephemora-mark-on-{light,dark}.svg` | 40 px | ¼ of the tile |
| Filled mark (app icon) | `ephemora-mark-filled-on-{light,dark}.svg` | 16 px | ¼ of the tile |
| Lockup, horizontal | `ephemora-lockup-horizontal-on-{light,dark}.svg` | 204 px wide | ½ cap |
| Lockup, stacked | `ephemora-lockup-stacked-on-{light,dark}.svg` | 152 px wide | ½ cap |

Nothing sits inside the clear space — no rule, no caption, no panel edge.

The minimums are measured, not chosen. Cap height is 0.1211 × wordmark width, so
80 px puts cap at 9.7 px and 66 px lets the serifs fill in. The glyph's slash is
0.0496 × cap and falls under one device pixel below a 40 px tile, which is why the
app-icon variant alone thickens it to 0.14 × ring. `scripts/measure-glyph.py`
reprints the numbers from the outline.

Never: recolour the Ø, stretch either axis, set the wordmark in a face other than
Fraunces, or place any of it over the raw 3D scene without a scrim.

Fraunces is used under the SIL Open Font License 1.1 — the served file carries
"Copyright 2020 The Fraunces Project Authors (github.com/undercasetype/Fraunces)"
and `scripts.sil.org/OFL` in its own name table. The brand pack ships outlines, not
a redistributed font file. EPHEMØRA is the name of the company in formation and is
used here as its mark; no third-party logo appears on the site.

## Three motion tempi
1. **Paper moves heavy** — `ease-in-out`, 0.5–0.9 s. Sheets, panels, cards,
   route sheets, scroll reveals. Weight communicates material.
2. **Red moves fast and hard** — `snap`, 0.12–0.38 s. Boundary ticks, a
   rejected word, a stamp landing. Urgency only where a limit is enforced.
3. **Data moves in ticks** — discrete steps, no easing theatre. Gauges,
   counters, radar, numbered states. Precision over smoothness.

One orchestrated moment per view. Motion that answers an action is welcome;
ambient motion that merely exists is not. `prefers-reduced-motion` resolves the
final state without travel.

## Copy
Active voice, plain nouns, sentence case. Name what a tool does and what it does
not do. No revolutionary / unbreakable / 100 % secure / trustless / unhackable.
A claim without a record stays a claim — label it as such.
