/* Fold-sequence QA: sample the ACTUAL unfold from navigation time with tight
   absolute offsets, forcing prefers-reduced-motion: no-preference so we test
   the real fold, not the instant-open fallback.
   Usage: node .qa-browser/fold-shots.mjs [label]
   Dev server on http://localhost:3001 (localhost, NOT 127.0.0.1). */
import { existsSync } from "node:fs";
import { chromium } from "file:///Users/mimiai/ephemora-site-v2-atlas/node_modules/playwright-core/index.mjs";

const EXES = [
  "/Users/mimiai/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
  "/Users/mimiai/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell",
];
const EXE = EXES.find(existsSync) ?? EXES[0];
const OUT = "/Users/mimiai/ephemora-paper-world/.qa-browser/artifacts/";
const BASE = "http://localhost:3001";
const LABEL = process.argv[2] || "fold";

const browser = await chromium.launch({
  executablePath: EXE,
  args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"],
});

async function shoot(viewport, name, offsets) {
  const page = await browser.newPage({ viewport, reducedMotion: "no-preference" });
  const errs = [];
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message.slice(0, 200)));
  page.on("console", (m) => { if (m.type() === "error" && !/favicon/i.test(m.text())) errs.push("console: " + m.text().slice(0, 200)); });
  // Warm pass: load once so the three.js chunks are cached, then reload and
  // sample from the reload to see the TRUE fold arc without module-load blank.
  await page.goto(BASE + "/", { waitUntil: "load" });
  await page.waitForTimeout(3500);
  const t0 = Date.now();
  await page.reload({ waitUntil: "commit" });
  let i = 0;
  for (const abs of offsets) {
    const wait = abs - (Date.now() - t0);
    if (wait > 0) await page.waitForTimeout(wait);
    await page.screenshot({ path: `${OUT}fold-${LABEL}-${name}-${String(abs).padStart(4, "0")}.png` });
    i++;
  }
  // report the journey progress + reveal state the page exposes
  const state = await page.evaluate(() => {
    const c = document.getElementById("paper-cover");
    const cv = c?.querySelector("canvas");
    return {
      coverPresent: !!c,
      canvasPresent: !!cv,
      canvasSize: cv ? `${cv.width}x${cv.height}` : null,
      journeyT: document.getElementById("top")?.getAttribute("data-journey-t") ?? null,
    };
  }).catch((e) => ({ err: String(e) }));
  console.log(`fold ${name}: ${i} frames (0..${offsets.at(-1)}ms) | state`, JSON.stringify(state), "| errors:", errs.length ? errs : "none");
  await page.close();
}

const OFFSETS = [0, 120, 240, 360, 480, 600, 760, 950, 1200, 1600, 2200, 3000];
await shoot({ width: 1440, height: 900 }, "desktop", OFFSETS);
await shoot({ width: 390, height: 844 }, "mobile", OFFSETS);
await browser.close();
console.log("done fold " + LABEL);
