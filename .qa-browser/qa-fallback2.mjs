import { chromium } from "file:///Users/mimiai/ephemora-site-v2-atlas/node_modules/playwright-core/index.mjs";
import fs from "node:fs";
const BASE = "http://localhost:3001";
const ART = ".qa-browser/artifacts";
const EXE = [
  "/Users/mimiai/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
  "/Users/mimiai/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-mac-arm64/chrome-headless-shell",
].find((p) => fs.existsSync(p));
const browser = await chromium.launch({ executablePath: EXE, args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });

// 1. collect three-chunk urls from a normal load
const chunkUrls = new Set();
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on("response", (r) => { if (/src_components_three_/.test(r.url())) chunkUrls.add(r.url()); });
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 90000 });
  await page.waitForTimeout(9000);
  await ctx.close();
}
// 2. classify by module markers in chunk source
const targets = [];
for (const u of chunkUrls) {
  const txt = await (await fetch(u)).text();
  const hasIntro = /three\/IntroPaper/.test(txt);
  const hasExp = /three\/Experience/.test(txt);
  console.log(u.split("/").pop(), "len=" + txt.length, "IntroPaper=" + hasIntro, "Experience=" + hasExp);
  if (hasIntro && !hasExp) targets.push(u);
}
console.log("block targets:", targets);

// 3. block only those, verify designed fallback path
if (!targets.length) { console.log("SKIP: IntroPaper chunk not isolable"); }
else {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errs = [], perrs = [];
  page.on("console", (m) => { if (m.type() === "error" && !/favicon/i.test(m.text())) errs.push(m.text().slice(0, 200)); });
  page.on("pageerror", (e) => perrs.push(String(e).slice(0, 200)));
  await page.route((u) => targets.some((t) => u.href === t), (r) => r.abort());
  const t0 = Date.now();
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 90000 });
  await page.waitForSelector("#paper-cover", { timeout: 30000 });
  const ok = await page.waitForFunction(() => {
    const h1 = document.querySelector("#paper-cover h1");
    if (!h1) return false;
    const cs = getComputedStyle(h1.closest("div"));
    const b = document.querySelector("#paper-cover button");
    return cs.opacity === "1" && b && !b.disabled;
  }, null, { timeout: 20000, polling: 150 }).then(() => true).catch(() => false);
  const state = await page.evaluate(() => ({
    canvas: !!document.querySelector("#paper-cover canvas"),
    label: document.querySelector("#paper-cover button")?.textContent?.trim() ?? null,
    disabled: document.querySelector("#paper-cover button")?.disabled ?? null,
  }));
  let flow = null;
  if (ok) {
    await page.click("#paper-cover button");
    await page.waitForTimeout(1500);
    flow = await page.evaluate(() => {
      const cover = document.getElementById("paper-cover");
      const main = document.querySelector("main#top");
      return { coverHidden: cover ? (cover.style.display === "none" || getComputedStyle(cover).pointerEvents === "none") : true, mainFocused: document.activeElement === main, mainInert: main?.hasAttribute("inert") ?? null };
    });
  }
  await page.screenshot({ path: `${ART}/qa-nocanvas-chunkblock.png` });
  console.log(`[chunkblock2] revealed+enabled=${ok} in ${Date.now() - t0}ms state=${JSON.stringify(state)} flow=${JSON.stringify(flow)}`);
  console.log(`[chunkblock2] consoleErrors=${JSON.stringify(errs)}`);
  console.log(`[chunkblock2] pageErrors=${JSON.stringify(perrs)}`);
  await ctx.close();
}
await browser.close();
