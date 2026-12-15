# Security Policy

## Supported versions

The site at https://ephemora.github.io is a static export built from the
`main` branch of this repository. Only the latest deployed version is
supported — there are no long-term support branches.

## Reporting a vulnerability

Please report vulnerabilities through **GitHub's private vulnerability
reporting** for this repository (Security → Report a vulnerability). This
keeps the report confidential until a fix is deployed.

If private reporting is not possible for you, open a topic in the
[public community repository](https://github.com/MichaelS1011/Ephemora-Skyline)
and mark it clearly as a **security** report — but please prefer the private
channel for anything exploitable.

We aim to acknowledge reports within **7 days** and will keep you informed
about progress towards a fix.

## Scope

**In scope**

- The website code in this repository (pages, components, build pipeline,
  GitHub Actions workflows).
- Anything served from https://ephemora.github.io (HTML, JavaScript, CSS,
  static assets).
- Supply-chain issues in the npm dependencies of this repository.

**Out of scope**

- The open-source products this site presents (Ephemora Skyline, Cell,
  QuBurn, ProofGate) — report those in their respective repositories.
- The files under `public/evidence/`. These cryptographic receipts
  (public keys and signatures) are **published on purpose** — they are the
  product content itself, not a leak. Do not report their presence.
- Automated scanner output without a concrete, reproducible issue.

## What the site is (and is not)

- The site is a **fully static export** (Next.js `output: "export"`) served
  by GitHub Pages. There is no backend, no database, no cookies, no
  authentication and no server-side form handling. The contact form
  composes a `mailto:` draft in your own email client; nothing is sent or
  stored by the website.
- The only client-side storage is one localStorage entry (`ephemora-motion`,
  plus the sound preference described on the /privacy page) and one
  sessionStorage entry (`ephemora-intro-seen`) — all on your device, nothing
  is transmitted.
- All third-party content is linked, not embedded: the site loads **no**
  external scripts, fonts, images or trackers. See the Content-Security-
  Policy in the document head.

## Safe harbor

We consider good-faith security research to be authorized and will not
pursue action against anyone who

- makes a good-faith effort to avoid privacy violations, data destruction
  and service degradation,
- only tests against their own accounts or clearly test data,
- reports findings promptly and does not disclose them before a fix is
  deployed.
