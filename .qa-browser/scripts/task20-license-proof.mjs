/* task-20 BUSL disclosure proof: footer screenshots @1440/@390 + per-route
   full-license-sentence occurrence count. Read-only against dev server :3001. */
import { chromium } from "/Users/mimiai/ephemora-site-v2-atlas/node_modules/playwright-core/index.mjs";

const BASE = "http://localhost:3001";
const OUT = "/Users/mimiai/ephemora-paper-world/.qa-browser/artifacts";

const browser = await chromium.launch({
  executablePath:
    "/Users/mimiai/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell",
  args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"],
});

const SENTENCES = {
  "BUSL-full": "Licensed under BUSL-1.1 — the source is available to read and review, but it is not open source.",
  "BUSL-partners": "Licensed under BUSL-1.1 — the source is available to partners to read and review, but it is not open source.",
  "Apache-full": "Licensed under Apache-2.0 — genuinely open source: use it, fork it, teach with it.",
  "Footer-note": "Business Source License 1.1, source-available, not open source",
};

function countAll(hay, needle) {
  let n = 0, i = 0;
  while ((i = hay.indexOf(needle, i)) !== -1) { n++; i += needle.length; }
  return n;
}

async function enterIfNeeded(page) {
  // "/" is pre-enter inert: the cover button starts disabled and enables ~2610ms; wait for it.
  const btn = page.locator("#paper-cover button:not([disabled])").first();
  const enabled = await btn.waitFor({ state: "visible", timeout: 15000 }).then(() => true).catch(() => false);
  if (enabled) {
    await btn.click();
    await page.waitForTimeout(1500);
  }
  const cover = page.locator("#paper-cover");
  if (await cover.count()) await cover.waitFor({ state: "hidden", timeout: 10000 }).catch(() => {});
}

const results = [];
for (const [label, size] of [["1440", { width: 1440, height: 900 }], ["390", { width: 390, height: 844 }]]) {
  const ctx = await browser.newContext({ viewport: size });
  const page = await ctx.newPage();
  await page.goto(`${BASE}/`, { waitUntil: "load", timeout: 60000 });
  await enterIfNeeded(page);
  await page.locator("footer").last().scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);
  await page.locator("footer").last().screenshot({ path: `${OUT}/task20-footer-${label}.png` });
  // home-page sentence census
  const homeHtml = await page.content();
  results.push(["/", label, Object.fromEntries(Object.entries(SENTENCES).map(([k, v]) => [k, countAll(homeHtml, v)]))]);
  await ctx.close();
}

// per-subpage sentence census (no cover gate on subpages)
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
for (const id of ["cell", "ephe", "omega", "skyline", "proofgate", "enterprise"]) {
  const page = await ctx.newPage();
  await page.goto(`${BASE}/world/${id}`, { waitUntil: "load", timeout: 60000 });
  await page.waitForTimeout(800);
  const html = await page.content();
  results.push([`/world/${id}`, "1440", Object.fromEntries(Object.entries(SENTENCES).map(([k, v]) => [k, countAll(html, v)]))]);
  await page.close();
}
await ctx.close();
await browser.close();

for (const [route, vp, counts] of results) {
  console.log(`${route} @${vp}: ` + Object.entries(counts).map(([k, n]) => `${k}=${n}`).join("  "));
}
console.log("DONE");
