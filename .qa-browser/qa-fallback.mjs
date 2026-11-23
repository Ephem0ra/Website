import { chromium } from "file:///Users/mimiai/ephemora-site-v2-atlas/node_modules/playwright-core/index.mjs";
import fs from "node:fs";
const BASE = "http://localhost:3001";
const ART = ".qa-browser/artifacts";
const EXES = [
  "/Users/mimiai/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
  "/Users/mimiai/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-mac-arm64/chrome-headless-shell",
];
const EXE = EXES.find((p) => fs.existsSync(p));
const browser = await chromium.launch({ executablePath: EXE, args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });

/* 1. learn chunk URLs */
const introUrls = new Set();
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on("request", (r) => { if (/[Ii]ntro|[Tt]hree/i.test(r.url())) introUrls.add(r.url()); });
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 90000 });
  await page.waitForTimeout(8000);
  await ctx.close();
}
console.log("chunk URLs seen:", [...introUrls].slice(0, 20));

/* pointer-events chain check (uses same normal page conceptually) */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 90000 });
  await page.waitForSelector("#paper-cover canvas", { timeout: 60000 }).catch(() => {});
  const chain = await page.evaluate(() => {
    const c = document.querySelector("#paper-cover canvas");
    const out = [];
    let el = c;
    for (let i = 0; i < 6 && el; i++) {
      out.push({ tag: el.tagName, cls: (el.className?.baseVal ?? String(el.className)).slice(0, 60), pe: getComputedStyle(el).pointerEvents, ah: el.getAttribute?.("aria-hidden") });
      el = el.parentElement;
    }
    return out;
  });
  console.log("canvas ancestor chain:", JSON.stringify(chain, null, 1));
  await ctx.close();
}

/* 2. WebGL-stubbed fallback: getContext('webgl*') -> null */
async function fallbackProbe(mode) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errs = [], perrs = [];
  page.on("console", (m) => { if (m.type() === "error" && !/favicon/i.test(m.text())) errs.push(m.text().slice(0, 250)); });
  page.on("pageerror", (e) => perrs.push(String(e).slice(0, 250)));
  if (mode === "webgl") {
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...a) {
        if (typeof type === "string" && /webgl/i.test(type)) return null;
        return orig.call(this, type, ...a);
      };
    });
  } else {
    const pats = [...introUrls].map((u) => u.split("/").pop().split("?")[0]).filter((s) => /intro/i.test(s));
    console.log("abort patterns:", pats);
    await page.route((u) => pats.some((p) => u.href.includes(p)) && /\.(js|mjs)/.test(u.href), (r) => r.abort());
  }
  const t0 = Date.now();
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 90000 });
  await page.waitForSelector("#paper-cover", { timeout: 30000 });
  const ok = await page.waitForFunction(() => {
    const h1 = document.querySelector("#paper-cover h1");
    if (!h1) return false;
    const cs = getComputedStyle(h1.closest("div"));
    const b = document.querySelector("#paper-cover button");
    return cs.opacity === "1" && b && !b.disabled;
  }, null, { timeout: 25000, polling: 150 }).then(() => true).catch(() => false);
  const dt = Date.now() - t0;
  const state = await page.evaluate(() => ({
    canvas: !!document.querySelector("#paper-cover canvas"),
    label: document.querySelector("#paper-cover button")?.textContent?.trim() ?? null,
    disabled: document.querySelector("#paper-cover button")?.disabled ?? null,
    poster: !!document.querySelector("[data-poster]"),
  }));
  // click enter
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
  await page.screenshot({ path: `${ART}/qa-nocanvas-${mode}.png` });
  console.log(`\n[${mode}] revealed+enabled=${ok} in ${dt}ms state=${JSON.stringify(state)} flow=${JSON.stringify(flow)}`);
  console.log(`[${mode}] consoleErrors=${JSON.stringify(errs)}`);
  console.log(`[${mode}] pageErrors=${JSON.stringify(perrs)}`);
  await ctx.close();
}
await fallbackProbe("chunkblock");
await fallbackProbe("webgl");

/* 3. reduced-motion label persistence: does button ever get the verbatim enter label? */
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  const errs = [], perrs = [];
  page.on("console", (m) => { if (m.type() === "error" && !/favicon/i.test(m.text())) errs.push(m.text().slice(0, 250)); });
  page.on("pageerror", (e) => perrs.push(String(e).slice(0, 250)));
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 90000 });
  const gotVerbatim = await page.waitForFunction(() => {
    const b = document.querySelector("#paper-cover button");
    return b && !b.disabled && b.textContent.includes("Enter the paper world");
  }, null, { timeout: 20000, polling: 300 }).then(() => true).catch(() => false);
  const state = await page.evaluate(() => {
    const b = document.querySelector("#paper-cover button");
    return { label: b?.textContent?.trim(), disabled: b?.disabled };
  });
  console.log(`\n[reduced-label] verbatimLabelWithin20s=${gotVerbatim} finalState=${JSON.stringify(state)} consoleErrors=${JSON.stringify(errs)} pageErrors=${JSON.stringify(perrs)}`);
  await ctx.close();
}
await browser.close();
