/* Ephemora product family — plain-language copy (verified single source).
   No invented metrics. Company in formation. Enterprise not released. */

export type ProductForm = "vault" | "flag" | "book" | "towers" | "cards";

export interface Product {
  id: string;
  name: string;
  form: ProductForm;
  tagline: string;
  plain: string;
  forWhom: string; // audience line, derived from `plain` — no new claim
  bullets: string[];
  status: string;
  license: string;
  href: string;
  problem: string; // the user's concrete pain, one short sentence
  snippet: string; // real install/verify command quoted from the product README; empty when there is no code
  cta: { label: string; href: string }; // href must equal `href` above
  scrollCue: string; // product-specific scroll cue replacing generic "Scroll to understand"
}

export const products: Product[] = [
  {
    id: "cell", name: "Cell", form: "vault",
    tagline: "A sealed room for untrusted code. Used once, then gone.",
    forWhom: "For teams that have to run code they did not write.",
    plain: "Cell runs untrusted code in a sealed, single-use sandbox. The code reaches only what you allow. When the job ends, the sandbox is destroyed — what survives is a cryptographically signed run record (Ed25519) with a verifiable sha256. Keyless, dependency-free, with a built-in MCP connector.",
    bullets: ["Sealed, single-use sandbox", "Touches only what you allow", "Leaves a cryptographically signed run record (Ed25519) with a verifiable sha256"],
    status: "Available — free on PyPI · nothing to buy", license: "Licensed under BUSL-1.1 — the source is available to read and review, but it is not open source.", href: "https://pypi.org/project/ephemora-cell/",
    problem: "You have to run code you did not write, and it can touch everything.",
    snippet: `python -m pip install ephemora-cell
ephemora-cell run examples/hello.wasm --isolated`,
    cta: { label: "Install from PyPI — free", href: "https://pypi.org/project/ephemora-cell/" },
    scrollCue: "Open the sealed room ↓",
  },
  {
    id: "ephe", name: "EPHE", form: "flag",
    tagline: "An AI assistant that keeps to the lines you draw.",
    forWhom: "For teams whose assistants may act only inside set limits.",
    plain: "EPHE is an AI assistant that acts only within boundaries you set. Every action is checked against your rules before it happens and recorded after. In development with engineering partner Bemlerlabs.",
    bullets: ["Acts only where your rules allow", "Every action checked and recorded", "Built with Bemlerlabs"],
    status: "In development — no public run evidence yet", license: "Licensed under BUSL-1.1 — the source is available to partners to read and review, but it is not open source.", href: "mailto:ephem0ra@proton.me?subject=EPHE%20source%20access",
    problem: "An AI assistant can act outside the lines you intended.",
    snippet: "",
    cta: { label: "Source available to partners — talk to us", href: "mailto:ephem0ra@proton.me?subject=EPHE%20source%20access" },
    scrollCue: "See what is real today ↓",
  },
  {
    id: "omega", name: "ØMEGA", form: "book",
    tagline: "A method that makes AI agents show their work.",
    forWhom: "For builders whose agents must prove their work.",
    plain: "ØMEGA is a seven-step verification method for AI agents: scan, verify, think, strategize, execute, validate, report. No model, no runtime — just rules, with one at the center: never claim what you did not verify.",
    bullets: ["Seven fixed steps", "No model, no runtime", "No unverified claims"],
    status: "Open source", license: "Licensed under Apache-2.0 — genuinely open source: use it, fork it, teach with it.", href: "https://github.com/MichaelS1011/0mega-Modus",
    problem: "An agent claims it verified something, but you cannot check.",
    snippet: `git clone https://github.com/MichaelS1011/0mega-Modus.git
cd 0mega-Modus
python scripts/build_release.py`,
    cta: { label: "View on GitHub", href: "https://github.com/MichaelS1011/0mega-Modus" },
    scrollCue: "Walk the seven steps ↓",
  },
  {
    id: "skyline", name: "Skyline", form: "towers",
    tagline: "A codebase you can walk like a city. Built for teaching.",
    forWhom: "For schools and universities teaching real code.",
    plain: "Skyline turns a codebase into a walkable city: folders are districts, files are buildings, and security findings light up as beacons. Built for schools and universities to teach software structure and security on real code. Runs entirely on your machine.",
    bullets: ["Folders as districts, files as buildings", "Security findings as beacons", "Classroom exercises, offline package", "Local-first: nothing leaves the machine"],
    status: "Open source", license: "Licensed under Apache-2.0 — genuinely open source: use it, fork it, teach with it.", href: "https://github.com/MichaelS1011/ephemora-skyline",
    problem: "Students learn code structure on toy examples, not real code.",
    snippet: `git clone https://github.com/MichaelS1011/Ephemora-Skyline.git
cd Ephemora-Skyline
npm install
npm start`,
    cta: { label: "View on GitHub", href: "https://github.com/MichaelS1011/ephemora-skyline" },
    scrollCue: "Tour the districts ↓",
  },
  {
    id: "proofgate", name: "ProofGate", form: "cards",
    tagline: "An agent gets paid only when the proof checks out.",
    forWhom: "For builders paying agents only for verified work.",
    plain: "ProofGate pays an AI agent for finished work only after independent evidence proves it. The agent runs inside Cell and holds no payment key; a verifier outside the workload checks the signed evidence, and a NEAR escrow releases payment exactly once. It is a Testnet prototype. You can re-run every check yourself.",
    bullets: ["Payment only on verified evidence", "The guest holds no payment key", "Re-run every check yourself"],
    status: "Testnet prototype", license: "Licensed under BUSL-1.1 — the source is available to read and review, but it is not open source.", href: "https://github.com/MichaelS1011/ephemora-proofgate",
    problem: "You pay an agent before you know the work is real.",
    snippet: `python3 apps/api/tests/test_verifier_negative.py  # expected: 11 passing, offline`,
    cta: { label: "View on GitHub", href: "https://github.com/MichaelS1011/ephemora-proofgate" },
    scrollCue: "Watch the payout fail honestly ↓",
  },
  {
    id: "enterprise", name: "Ephemora Enterprise", form: "vault",
    tagline: "One governed pipeline for teams. Not released.",
    forWhom: "Not available yet. There is nothing to install or buy.",
    plain: "Ephemora Enterprise is one governed pipeline for teams: policy, guard, execute, signed proof, end to end. Evidence so far, stated honestly: 2 scenarios live-verified (10/10 probes blocked, 0 escapes); 16 of 18 vectors are not-applicable-by-design and were NOT measured; pipeline not released. There is nothing to install or buy today.",
    bullets: ["Policy to signed proof", "Governed end to end", "Not released yet"],
    status: "Not released", license: "Proprietary. Not released — nothing to install or buy today.", href: "mailto:ephem0ra@proton.me",
    problem: "Teams run AI pipelines with no single governed boundary.",
    snippet: "",
    cta: { label: "Talk to the founder", href: "mailto:ephem0ra@proton.me" },
    scrollCue: "See what is measured — and what isn't ↓",
  },
];

export const coverCopy = {
  kicker: "EPHEMØRA — IN FORMATION",
  title: "Software that knows when to leave.",
  value: "Ephemora runs AI agents and untrusted code in isolated, single-use environments. Built for teams shipping agents that touch real systems. Every run is sealed, recorded, then removed. What survives is a cryptographically signed run record (Ed25519) with a verifiable sha256.",
  sub: "Scroll into a paper world. Each product does one job, stays inside its bounds while it works, and leaves cleanly when it is done.",
  enter: "Enter the paper world",
};
