/* Intro paper-unfold QA shots. Usage: node .qa-browser/intro-shots.mjs [label]
   Captures the start screen at fold stages on desktop + mobile and logs
   console errors. Dev server on http://localhost:3001 must be up (NOT 127.0.0.1 —
   Next16 cross-origin dev block breaks R3F hydration). */
import { existsSync } from "node:fs";
import { chromium } from "file:///Users/mimiai/ephemora-site-v2-atlas/node_modules/playwright-core/index.mjs";

const EXES = [
  "/Users/mimiai/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
  "/Users/mimiai/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell",
];
const EXE = EXES.find(existsSync) ?? EXES[0];
const OUT = "/Users/mimiai/ephemora-paper-world/.qa-browser/artifacts/";
const BASE = "http://localhost:3001";
const LABEL = process.argv[2] || "v1";

const browser = await chromium.launch({
  executablePath: EXE,
  args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"],
});

async function shoot(viewport, name, { enter = false, waits = [120, 400, 900, 1600, 2600, 3600] } = {}) {
  const page = await browser.newPage({ viewport });
  const errs = [];
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message.slice(0, 200)));
  page.on("console", (m) => { if (m.type() === "error" && !/favicon/i.test(m.text())) errs.push("console: " + m.text().slice(0, 200)); });
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => document.fonts.ready.catch(() => {}));
  await page.waitForTimeout(1500);
  let i = 0;
  for (const w of waits) {
    await page.waitForTimeout(w - (i === 0 ? 0 : 0));
    await page.screenshot({ path: `${OUT}intro-${LABEL}-${name}-${String(i).padStart(2, "0")}.png` });
    i++;
  }
  if (enter) {
    const btn = await page.$("#paper-cover button:not([disabled])");
    if (btn) { await btn.click(); await page.keyboard.press("Enter"); }
    await page.waitForTimeout(3000);
    await page.screenshot({ path: `${OUT}intro-${LABEL}-${name}-entered.png` });
  }
  console.log(`shots ${name}: intro-${LABEL}-${name}-00..${i - 1} | errors:`, errs.length ? errs : "none");
  await page.close();
}

await shoot({ width: 1440, height: 900 }, "desktop", { enter: true });
await shoot({ width: 390, height: 844 }, "mobile");
await browser.close();
console.log("done " + LABEL);
