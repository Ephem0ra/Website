/* G2 gate self-check: reparse every evidence source, assert sha256 + each
   facts[].proof substring + the DSSE receipt envelope structure.
   A source is one of three honest kinds:
   (a) local file: path + sha256 — re-read and hashed from disk
   (b) remote artifact: url + sha256 — fetched here and hashed (public verifiability)
   (c) private status label: label only — no bytes to hash, nothing claimed verifiable
   Run: node --experimental-strip-types scripts/verify-evidence.ts
   Exit 0 = every stamp grounds in a real, reparseable, hash-pinned source. */
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { evidence } from "../src/lib/evidence.ts";

let failures = 0;
const ok = (m: string) => console.log("  ok   " + m);
const bad = (m: string) => {
  failures++;
  console.log("  FAIL " + m);
};

async function fetchRemote(url: string): Promise<Buffer | null> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(20000) });
      if (!res.ok) {
        if (attempt === 3) {
          bad(`remote source HTTP ${res.status}: ${url}`);
          return null;
        }
        continue;
      }
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      if (attempt === 3) {
        bad(`remote source fetch error after 3 attempts: ${url}: ${(e as Error).message}`);
        return null;
      }
    }
  }
  return null;
}

for (const [id, rec] of Object.entries(evidence)) {
  console.log(`[${id}] ${rec.kind} — ${rec.headline.slice(0, 50)}`);
  const srcs = [rec.source, ...(rec.sources ?? [])];
  let corpus = "";
  for (const s of srcs) {
    let buf: Buffer | null = null;
    let name: string;
    if (s.path) {
      if (!s.sha256) {
        bad(`local source missing sha256: ${s.path}`);
        continue;
      }
      if (!existsSync(s.path)) {
        bad(`missing source ${s.path}`);
        continue;
      }
      name = s.path.split("/").pop() ?? s.path;
      buf = readFileSync(s.path);
    } else if (s.url) {
      if (!s.sha256) {
        bad(`remote source missing sha256: ${s.url}`);
        continue;
      }
      name = `remote:${(s.url.split("/").pop() ?? s.url)}`;
      buf = await fetchRemote(s.url);
      if (!buf) continue;
    } else if (s.label) {
      ok(`label source (private, nothing to hash): ${s.label.slice(0, 60)}…`);
      continue;
    } else {
      bad(`source is neither path+sha256, url+sha256, nor label`);
      continue;
    }
    const sha = createHash("sha256").update(buf).digest("hex");
    if (sha === s.sha256) ok(`sha256 ${name}`);
    else bad(`sha256 mismatch ${name}: got ${sha.slice(0, 12)} want ${(s.sha256 ?? "").slice(0, 12)}`);
    corpus += buf.toString("utf8") + "\n";
  }
  for (const f of rec.facts) {
    if (f.proof && !corpus.includes(f.proof)) bad(`proof not in any source: "${f.proof}"`);
  }
  if (rec.receipt) {
    try {
      const env = JSON.parse(rec.receipt.dsse);
      if (env.payloadType === "https://ephemora.dev/execution-report.v1") ok("receipt payloadType v1");
      else bad("receipt payloadType wrong: " + env.payloadType);
      if (env.signatures?.[0]?.alg === "EdDSA") ok("receipt alg EdDSA");
      else bad("receipt alg wrong");
      const payload = JSON.parse(Buffer.from(env.payload, "base64").toString("utf8"));
      ok("receipt payload decodes: " + Object.keys(payload).slice(0, 5).join(","));
      if (!rec.receipt.publicKeyPem?.includes("BEGIN PUBLIC KEY")) bad("receipt missing publicKeyPem");
    } catch (e) {
      bad("receipt parse error: " + (e as Error).message);
    }
  }
}

console.log(failures === 0 ? "\nG2 SELF-CHECK PASS — every stamp grounded" : `\nG2 SELF-CHECK FAIL (${failures} failures)`);
process.exit(failures === 0 ? 0 : 1);
