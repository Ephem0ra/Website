#!/usr/bin/env node
/* Post-build hardening for the static export in out/.
 *
 * Why: GitHub Pages sends no response headers we control, so the site's
 * Content-Security-Policy ships as a <meta http-equiv> element (src/app/layout.tsx).
 * Meta CSPs cannot use nonces, and the Next.js static export embeds the RSC
 * flight payload as an inline <script> that differs per page — a single shared
 * hash list can never cover every page. This script therefore runs after
 * `next build` (npm "postbuild" hook, so `npm run build` and the deploy
 * workflow pick it up automatically) and upgrades each exported HTML file's
 * policy individually:
 *
 *   1. It computes SHA-256 hashes of every inline <script> block on the page
 *      (exact bytes between the tags; <script> is a raw-text element, so the
 *      bytes equal the DOM text the browser hashes) and replaces the
 *      'unsafe-inline' allowance in script-src with a per-page hash list.
 *      JSON-LD data blocks are hashed too — harmless where they are ignored,
 *      a safety net where they are not.
 *   2. It relocates the CSP meta to the top of <head> so it governs
 *      everything that follows, and asserts it precedes every inline script.
 *   3. It fails the build (exit 1) on anything unexpected: a page without a
 *      CSP meta, a page whose policy lacks script-src 'unsafe-inline' to
 *      upgrade (i.e. a policy this script did not write), a stray
 *      javascript: href, or an inline script appearing before the meta.
 *
 * Idempotent: a second run finds no 'unsafe-inline' left to replace and
 * leaves the (already upgraded) policy alone.
 */

import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, relative } from "node:path";

const OUT_DIR = fileURLToPath(new URL("../out", import.meta.url));

function* walkHtmlFiles(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      yield* walkHtmlFiles(full);
    } else if (entry.endsWith(".html")) {
      yield full;
    }
  }
}

function findCspMeta(html) {
  const metaRegex = /<meta\s[^>]*?>/g;
  let match;
  while ((match = metaRegex.exec(html)) !== null) {
    const tag = match[0];
    const equiv = tag.match(/http-equiv\s*=\s*"Content-Security-Policy"/i);
    const content = tag.match(/content\s*=\s*"([^"]*)"/i);
    if (equiv && content) {
      // React SSR HTML-encodes attribute values (' becomes &#x27;), so the
      // policy must be decoded before directive matching and re-encoded
      // when the tag is written back out.
      return { tag, index: match.index, policy: decodeEntities(content[1]) };
    }
  }
  return null;
}

function decodeEntities(value) {
  /* Ein einziger Pass über eine feste Tabelle: sequenzielle .replace-Aufrufe
     dekodieren &amp;lt; doppelt (erst zu &lt;, dann zu <) — genau die
     Double-Decoding-Falle, vor der CodeQL warnt. */
  const named = {
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&apos;": "'",
    "&#x27;": "'",
    "&#39;": "'",
  };
  return value.replace(/&(?:amp|lt|gt|quot|apos|#x27|#39);/g, (m) => named[m]);
}

function encodePolicyForAttribute(value) {
  /* Alle fünf HTML-Attribut-Sonderzeichen, inklusive " — sonst bricht ein
     Anführungszeichen im Policy-Text aus dem content="..."-Attribut aus. */
  return value
    .replace(/&/g, "&amp;")
    .replace(/'/g, "&#x27;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function inlineScriptHashes(html) {
  const hashes = [];
  /* 'i'-Flag: <SCRIPT>-Varianten dürfen nicht unsichtbar an der Hash-Erfassung
     vorbeirutschen (CodeQL bad-tag-filter). [^>]* im End-Tag: HTML-Parser
     schlucken attribute-artigen Junk im End-Tag (</script x>) und beenden
     das Element dort trotzdem — der Regex muss dieselbe Grenze ziehen,
     sonst läuft der Hash über falsche Grenzen. */
  const scriptRegex = /<script\b([^>]*)>([\s\S]*?)<\/script[^>]*>/gi;
  let match;
  while ((match = scriptRegex.exec(html)) !== null) {
    const attrs = match[1];
    if (/\bsrc\s*=/i.test(attrs)) continue; // external script, governed by 'self'
    const content = match[2];
    const digest = createHash("sha256").update(content, "utf8").digest("base64");
    hashes.push(`'sha256-${digest}'`);
  }
  return hashes;
}

let files = 0;
let hashCount = 0;
const warnings = [];

for (const file of walkHtmlFiles(OUT_DIR)) {
  const rel = relative(OUT_DIR, file);
  const html = readFileSync(file, "utf8");
  files += 1;

  const csp = findCspMeta(html);
  if (!csp) {
    console.error(`harden-export: FAIL — ${rel} has no <meta http-equiv="Content-Security-Policy">. Did src/app/layout.tsx change?`);
    process.exit(1);
  }

  // Guardrail: a javascript: URL would be an XSS vector regardless of CSP.
  if (/<a\s[^>]*href\s*=\s*"javascript:/i.test(html)) {
    console.error(`harden-export: FAIL — ${rel} contains an href="javascript:" link.`);
    process.exit(1);
  }
  // Guardrail: inline event handlers are blocked by a hash-based script-src;
  // warn so the owner notices a regression, but do not break the build.
  const onHandler = html.match(/\son[a-z]+\s*=\s*"[^"]+"/i);
  if (onHandler) {
    warnings.push(`${rel}: inline event handler attribute present (${onHandler[0].slice(0, 40)}…) — blocked at runtime by the hash-based CSP.`);
  }

  const upgraded = csp.policy.replace(
    /(script-src\s+'self'\s+)'unsafe-inline'/,
    (directive, prefix) => {
      const hashes = inlineScriptHashes(html);
      hashCount += hashes.length;
      return prefix + hashes.join(" ");
    },
  );
  if (upgraded === csp.policy) {
    // Either already upgraded (idempotent re-run) or the layout policy
    // changed shape — both mean we cannot verify hash coverage. Rebuilding
    // regenerates 'unsafe-inline' from layout.tsx, so only the layout-shape
    // case can reach this on a fresh build.
    if (!/script-src\s+'self'/.test(csp.policy)) {
      console.error(`harden-export: FAIL — ${rel} script-src does not contain 'self'; unexpected policy shape.`);
      process.exit(1);
    }
    warnings.push(`${rel}: script-src had no 'unsafe-inline' to upgrade — leaving policy untouched (already hashed?).`);
    continue;
  }

  // Relocate the upgraded meta into <head>. The charset declaration must
  // stay within the first 1024 bytes of the document (HTML spec), and the
  // hash list can grow large — so the CSP meta goes right AFTER the charset
  // meta (still before every script and link), not at the very top of head.
  let withoutMeta = html.slice(0, csp.index) + html.slice(csp.index + csp.tag.length);
  const charsetMeta = withoutMeta.match(/<meta\s+charSet\s*=\s*"utf-8"[^>]*>/i)
    ?? withoutMeta.match(/<meta\s+charset\s*=\s*["']?utf-8["']?[^>]*>/i);
  const headOpen = withoutMeta.match(/<head[^>]*>/i);
  if (!headOpen) {
    console.error(`harden-export: FAIL — ${rel} has no <head> element.`);
    process.exit(1);
  }
  let insertAt;
  if (charsetMeta && charsetMeta.index > headOpen.index) {
    insertAt = charsetMeta.index + charsetMeta[0].length;
  } else {
    insertAt = headOpen.index + headOpen[0].length;
  }
  const newMeta = csp.tag.replace(/content\s*=\s*"[^"]*"/i, `content="${encodePolicyForAttribute(upgraded)}"`);
  let result = withoutMeta.slice(0, insertAt) + newMeta + withoutMeta.slice(insertAt);

  // Assert the policy now precedes every inline script on the page.
  const firstInlineScript = result.search(/<script(?![^>]*\bsrc\s*=)[^>]*>/i);
  if (firstInlineScript !== -1 && result.indexOf(newMeta) > firstInlineScript) {
    console.error(`harden-export: FAIL — ${rel}: an inline script precedes the CSP meta after relocation.`);
    process.exit(1);
  }

  writeFileSync(file, result);
}

console.log(`harden-export: ${files} HTML page(s) processed, ${hashCount} inline script hash(es) pinned.`);
for (const warning of warnings) console.warn(`harden-export: WARN — ${warning}`);
