#!/usr/bin/env node
/* One runnable QA gate for the paper world. No framework, no fixtures.
   Usage: node scripts/qa-full.mjs   (dev server on 4340 must be up) */
import { execSync } from "node:child_process";
import { chromium } from "/Users/mimiai/ephemora-site-v2-atlas/node_modules/playwright-core/index.mjs";

const ROOT = new URL("..", import.meta.url).pathname;
const BASE = "http://127.0.0.1:4340";
const IDS = ["cell", "ephe", "omega", "skyline", "proofgate", "enterprise"];
const BANNED = ["wsv", "Decoy", "Web 4.0", "m_soppa@outlook.de", "security@ephemora-cell.com", "ephem0ra-ephe@proton.me"];
const SHELL = "/Users/mimiai/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell";

const results = [];
const check = (name, ok, detail = "") => { results.push({ name, ok, detail }); console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail ? " | " + detail : ""}`); };

function run(name, cmd) {
  // static commands only — no user input is interpolated into the shell
  try { execSync(cmd, { cwd: ROOT, stdio: "pipe" }); check(name, true); }
  catch (e) { check(name, false, String(e.stdout || e.message).split("\n").slice(-4).join(" ")); }
}

const html = {};
const browser = await chromium.launch({ executablePath: SHELL, args: ["--no-sandbox", "--use-gl=swiftshader"] });

run("G2 evidence", "npm run verify:evidence");
run("tsc", "npx tsc --noEmit");
run("eslint", "npx eslint .");

for (const path of ["/", ...IDS.map((id) => `/world/${id}`)]) {
  try {
    const res = await fetch(BASE + path);
    html[path] = await res.text();
    check(`HTTP ${path}`, res.status === 200, String(res.status));
  } catch (e) { check(`HTTP ${path}`, false, e.message); }
}

const all = Object.values(html).join("\n");
for (const term of BANNED) check(`banlist ${term}`, !all.includes(term));
check("public email exact", (html["/"] || "").includes("ephem0ra@proton.me"));
check("cell licence BUSL-1.1", (html["/world/cell"] || "").includes("BUSL-1.1"));
check("omega licence Apache-2.0", (html["/world/omega"] || "").includes("Apache-2.0"));
check("enterprise not released", (html["/world/enterprise"] || "").includes("Not released"));

for (const path of ["/", ...IDS.map((id) => `/world/${id}`)]) {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 20000 });
    await page.waitForTimeout(700);
  } catch (e) { errors.push(e.message); }
  check(`browser ${path}`, errors.length === 0, errors.join(" | ").slice(0, 300));
  await page.close();
}
const page = await browser.newPage({ viewport: { width: 320, height: 700 }, reducedMotion: "reduce" });
await page.goto(BASE, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(500);
const sw = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
check("mobile 320 no overflow", sw[0] === sw[1], sw.join("/"));
await browser.close();

const failed = results.filter((r) => !r.ok);
console.log(`\nQA: ${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
