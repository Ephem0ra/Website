# EPHEMØRA — Website

The public website of EPHEMØRA, including the interactive playground
**"The Evolution of Artificial Intelligence"** — a cinematic, fully
procedural 3D diorama built entirely in code (no external models,
textures or footage).

## Stack

- [Next.js](https://nextjs.org) (App Router, static export)
- [React Three Fiber](https://r3f.docs.pmnd.rs) + [three.js](https://threejs.org)
- [GSAP](https://gsap.com)

## Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The playground runs at
[`/playground/`](http://localhost:3000/playground/).

## Production

`npm run build` performs a fully static export into `out/`, built for the
canonical base URL in `src/lib/site.ts` (the GitHub Pages domain root).
Deployment to GitHub Pages happens automatically via
the included GitHub Actions workflow on every push to `main`.

## Structure

```
src/app/            Routes (home, world product records, playground, privacy, licenses)
src/components/     Home, product pages and the diorama playground
src/lib/            Product records, site URLs, JSON-LD
public/brand/       Brand assets (lockups, marks, wordmarks)
public/evidence/    Verifiable product receipts
```
