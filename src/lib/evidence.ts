/* Ephemora evidence layer — every EvidenceStamp grounds in a REAL, reparseable
   source. G2 gate: no invented numbers, no invented receipts.

   Rules honored here:
   - detection != blocking (Cell 8/8 is BLOCKING — but by two mechanisms: 3 of 8
     vectors blocked by the live capability scan, 5 of 8 blocked at runtime via
     errno probes; the scan alone does not prove blocking for all 8)
   - mean != median (cold/warm means and p50 carried separately, n carried)
   - BUSL-1.1 = source-available, never written as "open source"
   - Apache-2.0 = open source
   - company in formation; Enterprise not released; zero-mail ephem0ra@proton.me
   - no product ever pins this site's own files as its "source" (no self-hash)

   Every pinned source is exactly one of three honest kinds:
   (a) a real file on disk — path + sha256 (local artifact; if it lives in a
       private checkout, `note` says so and it is NOT presented as public);
   (b) a public remote artifact — url + sha256; scripts/verify-evidence.ts
       re-fetches the bytes and re-hashes them on every gate run;
   (c) an honest status label — label only, for products with no public
       artifact to hash. Never invent hashes, repos or dates.
   Every facts[].proof is an exact substring of at least one of the record's
   sources (fetched or read, decoded as UTF-8) — scripts/verify-evidence.ts
   reparses and asserts both. */

export interface EvidenceSource {
  path?: string; // (a) absolute path to the real file on disk
  url?: string; // (b) public URL; the gate fetches these bytes and hashes them
  sha256?: string; // sha256 of the pinned bytes — required for (a) and (b), omitted only for (c)
  date?: string; // ISO date of the artifact (not the pin date)
  repo?: string; // provenance, e.g. "github.com/owner/x @ <commit> (main)"
  label?: string; // (c) honest source statement when nothing public exists to pin
  note?: string; // reader-visible caveat, e.g. a private-checkout label
}

export interface EvidenceFact {
  label: string;
  value: string;
  condition?: string; // n + cold/warm + platform + date, exactly as the source states
  proof?: string; // exact substring that must appear in one of the record's sources
}

export interface EvidenceReceipt {
  dsse: string; // the cryptographically signed run record (Ed25519), JSON — verified with the command below
  publicKeyHint: string;
  verifyCommand: string;
  publicKeyPem?: string; // the key that verifies the sample above
}

export interface EvidenceRecord {
  productId: string;
  kind: "signed-receipt" | "measured" | "method" | "artifact" | "status";
  headline: string;
  facts: EvidenceFact[];
  source: EvidenceSource;
  sources?: EvidenceSource[]; // extra real files this record also grounds in
  receipt?: EvidenceReceipt;
  honestStatus?: string;
}

export const evidence: Record<string, EvidenceRecord> = {
  cell: {
    productId: "cell",
    kind: "signed-receipt",
    headline: "8 of 8 attack vectors blocked — and every run leaves a cryptographically signed run record (Ed25519) with a verifiable sha256",
    facts: [
      {
        label: "Containment (blocking, not detection)",
        value: "8 of 8 attack vectors blocked",
        condition:
          "3 of 8 blocked by the live capability scan (shell_access, fork, network → NOTCAPABLE); 5 of 8 blocked at runtime (errno/exit probes: fsync, host_fs, symlink, threading, env) — scan output artifact 2026-10-03",
        proof: '"blocked": 8',
      },
      {
        label: "Vectors covered",
        value: "shell_access, fork, network, fsync, host_fs, symlink, threading, env",
        condition: "8 vectors, all blocked — by two mechanisms: 3 by the capability scan, 5 by runtime probes",
        proof: "shell_access",
      },
      {
        label: "Cold start, Cell vs Docker (mean)",
        value: "0.485 ms vs 185.885 ms",
        condition: "cell_cold n=300, docker n=100, macOS-M5, wasmtime 47.0.1, 2026-09-14",
        proof: '"mean_ms": 0.485',
      },
      {
        label: "Cold start, Cell (median p50)",
        value: "0.402 ms",
        condition: "cell_cold n=300 — median, not mean",
        proof: '"p50_ms": 0.402',
      },
      {
        label: "Warm start, Cell (mean)",
        value: "0.432 ms",
        condition: "cell_warm n=300",
        proof: '"mean_ms": 0.432',
      },
      {
        label: "Warm start, Cell (median p50)",
        value: "0.395 ms",
        condition: "cell_warm n=300 — median, not mean",
        proof: '"p50_ms": 0.395',
      },
      {
        label: "Docker p95 (python:3.12-slim)",
        value: "215.504 ms",
        condition: "docker n=100, 2026-09-14",
        proof: '"p95_ms": 215.504',
      },
      {
        label: "Cross-platform test suite",
        value: "272 passed / 0 failed on macOS; 271 passed / 1 skipped / 0 failed on DGX Spark (arm64)",
        condition: "wasmtime 47.0.1, 2026-08-20",
        proof: '"passed": 272',
      },
      {
        label: "Scale — throughput",
        value: "469.02 exec/s on macOS (n=100, 8 workers)",
        condition: "scale probe, 2026-08-20",
        proof: "469.02",
      },
      {
        label: "Signed receipt (ADR-008)",
        value: "a cryptographically signed run record (Ed25519) with a verifiable sha256",
        condition: "Ed25519, keyid ephemora-host-2026-11-20; sample produced by the shipped signer",
        proof: "DSSE_TYPE_EXECUTION_REPORT",
      },
    ],
    source: {
      path: "/Users/mimiai/ephemora-cell/benchmarks/results/2026-10-03/02_cell_8_vector_verify.json",
      sha256: "5bc3827716d47d97a18193d5b534496de08046be336e90a462bcbd19d2c4bd29",
      date: "2026-10-03",
      note: "Benchmark output from the private ephemora-cell repo (GitHub: 404) — pinned file on this machine; not publicly fetchable.",
    },
    sources: [
      {
        path: "/Users/mimiai/ephemora-cell/benchmarks/results/2026-09-14/competitive_benchmark.json",
        sha256: "df0801f330ce9919030c519210a55dcc9ed62708e8e716369dc71ebaf6d139d3",
        date: "2026-09-14",
        note: "Benchmark output from the private ephemora-cell repo (GitHub: 404) — pinned file on this machine; not publicly fetchable.",
      },
      {
        path: "/Users/mimiai/ephemora-cell/benchmarks/results/cross-platform-results.json",
        sha256: "b4a9d3ff7b80aeaf00d008b76c11367a2fb4113052bb24f0a4283949c4ea7c11",
        date: "2026-08-20",
        note: "Benchmark output from the private ephemora-cell repo (GitHub: 404) — pinned file on this machine; not publicly fetchable.",
      },
      {
        path: "/Users/mimiai/ephemora-cell/benchmarks/results/scale-results.json",
        sha256: "b3f24753d8e079beb055a603299d930dc567f8beafe0c2c085251b8d242fca2e",
        date: "2026-08-20",
        note: "Benchmark output from the private ephemora-cell repo (GitHub: 404) — pinned file on this machine; not publicly fetchable.",
      },
      {
        path: "/Users/mimiai/ephemora-cell/ephemora_cell/execution_report.py",
        sha256: "8cd4e09a08ae4a42327a3a082c20ab3fde20ae1e1315790ce3a642be5d50dde9",
        date: "2026-10-21",
        repo: "PyPI: ephemora-cell==1.1.0 — sdist sha256 f4ec76bb53617dd53c1f2037fb93cf6d41b46ff240bd4ca4083b6821066a4820",
        note: "Source module from the local ephemora-cell checkout; the packaged module ships on PyPI, but this copy was not byte-compared to the sdist at pin time.",
      },
      {
        path: "/Users/mimiai/ephemora-paper-world/public/evidence/cell/cell-receipt.json",
        sha256: "59488266c230823681a8b6d8fae3698afda2b89c5053903bb3ffd4c4c7d697f3",
        date: "2026-11-20",
      },
      {
        path: "/Users/mimiai/ephemora-paper-world/public/evidence/cell/cell-receipt.pub",
        sha256: "38ee96a6277311ff917c11c398eab39023a9f589859d25afa759804d3e4220ee",
        date: "2026-11-20",
      },
    ],
    receipt: {
      dsse: "{\"payloadType\":\"https://ephemora.dev/execution-report.v1\",\"payload\":\"eyJlbGFwc2VkX21zIjoyLCJldmlkZW5jZSI6eyJpc3N1ZWRfYXQiOiIyMDI2LTExLTIwVDA5OjIxOjQ4LjU5ODQ2NCswMDowMCIsInJlcG9ydF9pZCI6IjQwYmQ5YWIxY2E2NDRhZDRiZTg1MWI1YjhhYzFkNTNjIiwic2NoZW1hIjoiZXBoZW1vcmEtZXhlY3V0aW9uLWV2aWRlbmNlLnYxIn0sImV4aXRfY29kZSI6MCwiZnVlbF9idWRnZXQiOm51bGwsImZ1ZWxfY29uc3VtZWQiOm51bGwsImZ1ZWxfdXRpbGl6YXRpb24iOm51bGwsIm1lbW9yeV9tYiI6bnVsbCwic2VjdXJpdHlfYmFzZWxpbmUiOnsiYWxsb3dfZnN5bmMiOmZhbHNlLCJleGNlcHRpb25zX2VuYWJsZWQiOmZhbHNlLCJmdWVsIjoxMDAwMDAwLCJmdW5jdGlvbl9yZWZlcmVuY2VzX2VuYWJsZWQiOmZhbHNlLCJnY19lbmFibGVkIjpmYWxzZSwibWF4X3dhc21fYnl0ZXMiOjMzNTU0NDMyLCJtZW1vcnk2NCI6ZmFsc2UsIm1lbW9yeV9saW1pdF9ieXRlcyI6MTM0MjE3NzI4LCJtdWx0aV9tZW1vcnkiOmZhbHNlLCJwcmVvcGVucyI6W10sInN0YWNrX3N3aXRjaGluZ19lbmFibGVkIjpmYWxzZSwidGFpbF9jYWxsc19lbmFibGVkIjpmYWxzZSwidGhyZWFkc19lbmFibGVkIjpmYWxzZSwid2FzbXRpbWVfdmVyc2lvbiI6IjQ5LjAuMCJ9LCJzdGF0dXMiOiJzdWNjZXNzIiwic3RkZXJyX2J5dGVzIjowLCJzdGRvdXRfYnl0ZXMiOjAsIndhcm5pbmdzIjpbXX0=\",\"signatures\":[{\"alg\":\"EdDSA\",\"sig\":\"vNSaG3zueDKLY8tt99TdKnPNcHYXL91P0D2QQ7W6W5gJzNxWIH4g5cpaT1EjVlzgIr0/MA6RTCOl4x6C4gCbBw==\",\"keyid\":\"ephemora-host-2026-11-20\"}]}",
      publicKeyHint: "sha256:ef7c0e2e2885fcbf59c8a0b7b957192a7cf1ee614525627ba2ec4c860854db98 (Ed25519, keyid ephemora-host-2026-11-20)",
      verifyCommand: "ephemora-cell verify cell-receipt.json --key cell-receipt.pub",
      publicKeyPem: "-----BEGIN PUBLIC KEY-----\nMCowBQYDK2VwAyEAE/GgA7sX/bbSWY5cl6cfhTsWW8R16Ucb4kAAA+3He+c=\n-----END PUBLIC KEY-----\n",
    },
  },

  skyline: {
    productId: "skyline",
    kind: "artifact",
    headline: "A real 3D city rendered by the app — and a classroom mode that ships with it",
    facts: [
      {
        label: "Artifact",
        value: "docs/assets/demo-city-loop.gif — the demo city render",
        proof: "demo-city-loop.gif",
      },
      {
        label: "Render provenance",
        value: "27-second clip, filmed as it happens — no cuts, no sped-up frames",
        proof: "27-second clip",
      },
      {
        label: "Shipped version",
        value: "0.4.12",
        condition: "released 2026-11-19",
        proof: "0.4.12",
      },
      {
        label: "Teaching mode",
        value: "Two finished exercises with planted flaws and answer keys (teaching/uebungen/)",
        proof: "teaching/uebungen/",
      },
      {
        label: "Local-first",
        value: "Backend binds to 127.0.0.1; no telemetry, nothing uploaded",
        proof: "Nothing is uploaded",
      },
      {
        label: "License",
        value: "Apache-2.0 (open source)",
        proof: "Apache-2.0",
      },
    ],
    source: {
      path: "/Users/mimiai/ephemora-skyline/docs/assets/demo-city-loop.gif",
      sha256: "f7c21ef2f2e69348ea73ff8211412cb8ad03ea7ccbf3914de92e85141ed3821c",
      date: "2026-10-22",
      url: "https://github.com/MichaelS1011/ephemora-skyline",
      repo: "github.com/MichaelS1011/ephemora-skyline @ d5094f93 (main)",
      note: "Local checkout of ephemora-skyline; the repo is public but this checkout was not re-diffed against HEAD at pin time.",
    },
    sources: [
      {
        path: "/Users/mimiai/ephemora-skyline/README.md",
        sha256: "3b5d2656b9153c792d8f00e5f2ed3cd5395dde5733da6a4ccea3da3e0aa034e2",
        date: "2026-11-19",
        note: "Local checkout of ephemora-skyline — see source note.",
      },
      {
        path: "/Users/mimiai/ephemora-skyline/package.json",
        sha256: "b6c494e1a3c374885c32277219619438372a3bc58be62eb3b7b7d4bea035c24f",
        date: "2026-11-19",
        note: "Local checkout of ephemora-skyline — see source note.",
      },
      {
        path: "/Users/mimiai/ephemora-skyline/teaching/README.md",
        sha256: "7d1a6282756e232c20756babc9f86fddd7e0863559bcecbe3a5dde0282b9bccf",
        date: "2026-11-14",
        note: "Local checkout of ephemora-skyline — see source note.",
      },
    ],
  },

  omega: {
    productId: "omega",
    kind: "method",
    headline: "Seven functions, one rule: never claim what you did not verify",
    facts: [
      {
        label: "The seven functions",
        value: "scan, verify, think, strategize, execute, validate, report",
        proof: "The seven functions",
      },
      {
        label: "What it is",
        value: "A ruleset — no model, no runtime, no security boundary",
        proof: "not a model, not an agent runtime, not a security boundary",
      },
      {
        label: "License",
        value: "Apache-2.0 (open source)",
        proof: "Apache License 2.0",
      },
      {
        label: "Run evidence",
        value: "None published — a method, not a benchmark",
        proof: "and not as a benchmark",
      },
    ],
    source: {
      url: "https://raw.githubusercontent.com/MichaelS1011/0mega-Modus/2a63f0a4ba423f1fecfa36627c9e38034a160e08/README.md",
      sha256: "7f6b5308ee1ed15e6dd323e8dd2b7f74b41d3f05106b94651aea0b03c0fb119e",
      date: "2026-11-18",
      repo: "github.com/MichaelS1011/0mega-Modus @ 2a63f0a4 (main) — fetched and re-hashed by the G2 gate",
    },
    sources: [
      {
        url: "https://raw.githubusercontent.com/MichaelS1011/0mega-Modus/2a63f0a4ba423f1fecfa36627c9e38034a160e08/LICENSE",
        sha256: "84fe9cc4e82535d921ec9e7b2a80c35e99cf91f8ba6bad1c29e2723ee1c095ac",
        date: "2026-11-18",
        repo: "github.com/MichaelS1011/0mega-Modus @ 2a63f0a4 (main) — fetched and re-hashed by the G2 gate",
      },
    ],
  },

  ephe: {
    productId: "ephe",
    kind: "status",
    headline: "In development — no public run evidence yet",
    facts: [
      { label: "Status", value: "In development" },
      {
        label: "License",
        value: "BUSL-1.1 (source-available, not open source)",
      },
      { label: "Built with", value: "Bemlerlabs" },
    ],
    source: {
      label:
        "source: private — shared with partners. No public repository (checked 2026-11-23); nothing here is hash-pinned.",
      note: "Status statement only — deliberately no sha256, because there is no public artifact to verify.",
    },
    honestStatus: "In development — no public run evidence yet",
  },

  proofgate: {
    productId: "proofgate",
    kind: "status",
    headline: "Testnet prototype — you can re-run every check yourself",
    facts: [
      { label: "Status", value: "Testnet prototype", proof: "Testnet only" },
      {
        label: "License",
        value: "BUSL-1.1 (source-available, not open source)",
        proof: "BUSL-1.1",
      },
    ],
    source: {
      url: "https://raw.githubusercontent.com/MichaelS1011/ephemora-proofgate/3f6937cc6bccb75a0a80886e2644667b8d42eb9a/README.md",
      sha256: "a30910daf1dbf83e04f4fa91ed8918988039f6fc0fe9da5c5ad9934852c30ad8",
      date: "2026-11-19",
      repo: "github.com/MichaelS1011/ephemora-proofgate @ 3f6937cc (main) — fetched and re-hashed by the G2 gate",
    },
    sources: [
      {
        url: "https://raw.githubusercontent.com/MichaelS1011/ephemora-proofgate/3f6937cc6bccb75a0a80886e2644667b8d42eb9a/LICENSE",
        sha256: "cae589eaca702978da68c8538e061b2a9725ad09f0efdfe9833755f0873df823",
        date: "2026-11-19",
        repo: "github.com/MichaelS1011/ephemora-proofgate @ 3f6937cc (main) — fetched and re-hashed by the G2 gate",
      },
    ],
  },

  enterprise: {
    productId: "enterprise",
    kind: "status",
    headline: "Not released — nothing to install or buy",
    facts: [
      {
        label: "Status",
        value: "Not released — nothing to install or buy",
      },
      { label: "Contact", value: "ephem0ra@proton.me" },
      { label: "License", value: "Proprietary" },
      {
        label: "Containment evidence (Enterprise pipeline)",
        value:
          "2 scenarios live-verified (10/10 probes blocked, 0 escapes); 16 of 18 vectors are not-applicable-by-design and were NOT measured; pipeline not released",
        condition:
          "UK AISI sandbox_escape_bench mapping, 2026-09-10 — measured against the Ephemora Enterprise pipeline; the source-available Cell was NOT scored by this run",
        proof: "18/18 contained",
      },
    ],
    source: {
      path: "/Users/mimiai/ephemora-cell/benchmarks/sandbox_escape_18_evidence/results_2026-09-10.json",
      sha256: "16763d284138f4e311a99202b39c35923eafd06684e8c0336ad9b2e0ecec109c",
      date: "2026-09-10",
      note: "Output from the private ephemora-cell repo (GitHub: 404) — pinned file on this machine, re-checkable with partners; not publicly fetchable.",
    },
    honestStatus: "Not released — nothing to install or buy",
  },
};
