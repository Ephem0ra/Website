/* TEMPORARY artist self-test harness — deleted before hand-back.
   node .qa-browser/intro-self.mjs <label> [times csv]  */
import { chromium } from "/Users/mimiai/ephemora-site-v2-atlas/node_modules/playwright-core/index.mjs";
import { mkdirSync } from "node:fs";

const LABEL = process.argv[2] ?? "selftest";
const MARKS = (process.argv[3] ?? "0,350,800,1400,2100,3000,4200").split(",").map(Number);
const OUT = ".qa-browser/artifacts";
mkdirSync(OUT, { recursive: true });

const EXE =
  process.env.HOME +
  "/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";

const browser = await chromium.launch({
  executablePath: EXE,
  args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--disable-lcd-text"],
});
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errs = [];
page.on("pageerror", (e) => errs.push("pageerror: " + e.message));
page.on("console", (m) => { if (m.type() === "error") errs.push("console: " + m.text().slice(0, 300)); });

await page.goto("http://localhost:3001/introtest?introtest=1&manual=1", { waitUntil: "networkidle" });
await page.waitForFunction(() => !!window.__intro, null, { timeout: 30000 });
await page.waitForTimeout(400);
const t0 = Date.now();
await page.evaluate(() => window.__intro.play());
let i = 0;
for (const ms of MARKS) {
  const wait = t0 + ms - Date.now();
  if (wait > 0) await page.waitForTimeout(wait);
  const fired = Date.now() - t0;   // honest capture time — screenshots drift
  const p = await page.evaluate(() => window.__p ?? -1);
  await page.screenshot({ path: `${OUT}/self-${LABEL}-${String(i).padStart(2, "0")}.png` });
  console.log(`shot ${i}: requested ${ms}ms -> captured ${fired}ms  progress=${p}`);
  i++;
}
const probe = await page.evaluate(() => {
  const c = document.querySelector("canvas");
  if (!c) return { canvas: false };
  const gl = c.getContext("webgl2") || c.getContext("webgl");
  return { canvas: true, w: c.width, h: c.height, lost: gl ? gl.isContextLost() : "no-ctx" };
});
console.log(JSON.stringify(probe));
console.log(errs.length ? "ERRORS:\n" + errs.slice(0, 12).join("\n") : "NO CONSOLE ERRORS");
await browser.close();
