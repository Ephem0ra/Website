/* Ephemora sub-world copy — deeper customer-facing detail per product.
   Messaging hierarchy per product: hook = ONE core message (job + for whom),
   problem = why the visitor should care, steps = 3 plain-language pillars,
   benefits = outcomes, proof = honest status/licence, cta = clear next step.
   No invented metrics. Company in formation. Enterprise not released.
   BUSL-1.1 is source-available, never "open source". Apache-2.0 is open source.
   Contact: ephem0ra@proton.me (zero, not letter O). */

export interface DetailStep { t: string; b: string }

export interface ProductDetail {
  hook: string;
  problem: string;
  steps: DetailStep[];
  benefits: string[];
  proof: string;
  cta: { label: string; href: string; external: boolean };
  secondary?: { label: string; href: string; external: boolean };
}

export const details: Record<string, ProductDetail> = {
  cell: {
    hook: "Run code you don't trust. Keep everything you do.",
    problem:
      "You let AI agents, plugins, or third-party scripts run real commands on a real machine. Every run is a bet that the code behaves — with your files, keys, and network one mistake away. Cell takes the bet off the table: the code runs sealed, and your machine stays yours.",
    steps: [
      {
        t: "Seal it",
        b: "The code starts in a single-use sandbox — keyless, with no dependencies to wire up. It reaches only what you explicitly allow.",
      },
      {
        t: "Enforce while it runs",
        b: "The boundaries hold during execution, not just at startup. The code cannot reach past them mid-job.",
      },
      {
        t: "Destroy it, keep the proof",
        b: "When the job ends, the sandbox is destroyed. What survives is a cryptographically signed run record (Ed25519) with a verifiable sha256 — verify it with ephemora-cell verify cell-receipt.json --key cell-receipt.pub.",
      },
    ],
    benefits: [
      "Untrusted code never touches the rest of your system",
      "Keyless and dependency-free — no accounts, no services to run",
      "Nothing survives the run except a cryptographically signed run record (Ed25519) with a verifiable sha256",
      "A built-in MCP connector plugs it into your AI assistant",
    ],
    proof:
      "Verifiable today: pip install ephemora-cell from PyPI. Licensed under BUSL-1.1 — the source is available to read and review, but it is not open source. Verify any run: ephemora-cell verify cell-receipt.json --key cell-receipt.pub.",
    cta: { label: "Install from PyPI", href: "https://pypi.org/project/ephemora-cell/", external: true },
    secondary: { label: "Read the source", href: "https://pypi.org/project/ephemora-cell/", external: true },
  },
  ephe: {
    hook: "An AI assistant that keeps to the lines you draw.",
    problem:
      "Handing real work to an AI assistant means handing it your files and tools — and hoping it exercises judgement you can't audit. EPHE flips the deal: you set what it may read, write, and do, and it cannot act outside that. You stop trusting its judgement and start checking its boundaries.",
    steps: [
      {
        t: "Draw the boundary",
        b: "You define what EPHE may read, write, and act on. Everything else is off limits by default.",
      },
      {
        t: "Checked before it acts",
        b: "Every action is measured against your rules before it happens. Outside the boundary, it doesn't run.",
      },
      {
        t: "Recorded after it acts",
        b: "Every action leaves a record. You get the full account of what it did — not a summary you take on faith.",
      },
    ],
    benefits: [
      "An assistant you can hand real work to",
      "No action outside the rules you set",
      "A complete, checkable record of every action",
    ],
    proof:
      "EPHE is in development with engineering partner Bemlerlabs — no public run evidence yet. Licensed under BUSL-1.1 — the source is available to partners to read and review, but it is not open source. Ephemora is a company in formation: there is nothing to buy today.",
    cta: { label: "Source available to partners — talk to us", href: "mailto:ephem0ra@proton.me?subject=EPHE%20source%20access", external: false },
    secondary: { label: "Talk to us", href: "mailto:ephem0ra@proton.me", external: false },
  },
  omega: {
    hook: "Make your AI agent show its work.",
    problem:
      "If you run AI agents, you've seen it: 'done, tests passing' — and nothing was run. Fluency reads as competence, and agents are fluent. ØMEGA is a method that ends the guessing: an agent may only claim what it has verified, and it has to show the evidence.",
    steps: [
      {
        t: "A method, not software",
        b: "No model, no runtime, nothing to install. ØMEGA is a rulebook you hand to the agent you already use.",
      },
      {
        t: "Seven steps, fixed order",
        b: "Scan, verify, think, strategize, execute, validate, report. Evidence comes before conclusions — the order is the point.",
      },
      {
        t: "Claim only what's verified",
        b: "The core rule: never claim what you did not verify. No evidence? The agent says so instead of guessing.",
      },
    ],
    benefits: [
      "Works with the agent you already have",
      "Reports grounded in checked evidence",
      "Free to use, adapt, and share under Apache-2.0",
    ],
    proof:
      "Verifiable today: the full rulebook is public on GitHub, open source under Apache-2.0. What you read in the repository is the whole method.",
    cta: { label: "View on GitHub", href: "https://github.com/MichaelS1011/0mega-Modus", external: true },
  },
  skyline: {
    hook: "Walk a codebase like a city. Teach it like one.",
    problem:
      "Students learn software from diagrams that never match real code, and teachers have no way to show where risk actually lives. Skyline makes structure visible: a real codebase becomes a place a class can walk through together — and security findings light up where they belong.",
    steps: [
      {
        t: "Code becomes a city",
        b: "Point Skyline at a codebase. Folders become districts, files become buildings. The system stops being abstract.",
      },
      {
        t: "Risk lights up in place",
        b: "Security findings appear as beacons on the buildings they belong to. Students see where a problem lives — not a list to memorise.",
      },
      {
        t: "Built for the classroom",
        b: "Classroom exercises and an offline package let schools and universities teach from real code. Local-first: nothing leaves the machine.",
      },
    ],
    benefits: [
      "A walkable way to teach software structure",
      "Security findings shown where they live",
      "Classroom exercises for schools and universities",
      "Offline and local-first — nothing leaves the machine",
    ],
    proof:
      "Verifiable today: open source under Apache-2.0, public on GitHub, with a teaching mode, classroom exercises, and an offline package. It runs entirely on your machine.",
    cta: { label: "View source", href: "https://github.com/MichaelS1011/ephemora-skyline", external: true },
    secondary: { label: "Talk to us", href: "mailto:ephem0ra@proton.me", external: false },
  },
  proofgate: {
    hook: "No code change passes on someone's word.",
    problem:
      "Every merge is a chain of claims: it was tested, it was scanned, it's safe to ship. When a claim is wrong, you find out in production. ProofGate is a gate that checks the attached proof — tests, scans, signatures — before a change moves forward. Evidence, not assurance.",
    steps: [
      {
        t: "Arrive with proof",
        b: "A change reaches the gate with its evidence attached: test results, scan reports, signatures.",
      },
      {
        t: "The gate checks it",
        b: "ProofGate verifies the evidence itself. A claim alone moves nothing.",
      },
      {
        t: "Pass or hold",
        b: "Verified changes pass. Missing or failing proof holds the change back. 'Trust me' becomes 'check it yourself'.",
      },
    ],
    benefits: [
      "No change ships on assertion alone",
      "Tests, scans, and signatures checked together",
      "Evidence anyone can re-check",
    ],
    proof:
      "ProofGate is a Testnet prototype. The source is public on GitHub under the BUSL-1.1 licence — source-available, not open source. Ephemora is a company in formation: there is nothing to buy today.",
    cta: { label: "View source", href: "https://github.com/MichaelS1011/ephemora-proofgate", external: true },
    secondary: { label: "Talk to us", href: "mailto:ephem0ra@proton.me", external: false },
  },
  enterprise: {
    hook: "One governed pipeline, from policy to signed proof.",
    problem:
      "Platform teams running AI-generated or untrusted code stitch the safeguards together themselves: policy in one tool, a sandbox in another, evidence somewhere else. The gaps between tools are where things slip through. Ephemora Enterprise is being built as one pipeline — policy, guard, execute, signed proof — governed end to end.",
    steps: [
      {
        t: "Policy",
        b: "Your team defines what may run, where, and under which rules. Every later stage answers to it.",
      },
      {
        t: "Guard",
        b: "Code is generated, guarded, and scanned before it runs — inside the same pipeline, not a separate tool.",
      },
      {
        t: "Execute and prove",
        b: "Approved code runs in a sealed sandbox, and the run ends with signed evidence. One record, end to end.",
      },
    ],
    benefits: [
      "One pipeline instead of stitched-together tools",
      "Policy enforced at every stage",
      "Signed evidence for every run",
    ],
    proof:
      "Ephemora Enterprise is not released. There is nothing to install or buy today. Evidence so far, stated honestly: 2 scenarios live-verified (10/10 probes blocked, 0 escapes); 16 of 18 vectors are not-applicable-by-design and were NOT measured; pipeline not released. Ephemora is a company in formation — talk to us if you want to shape what this becomes.",
    cta: { label: "Talk to the founder", href: "mailto:ephem0ra@proton.me?subject=Ephemora%20Enterprise%20conversation", external: false },
  },
};
