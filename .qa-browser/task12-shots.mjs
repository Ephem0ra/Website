/* task12 evidence shots (three-artist). Names fixed: task12-*.png
   Sub-worlds direct; home journey via cover + scroll with data-journey-t
   feedback loop (QA hook page.tsx:90 — journey.t = min(progress·11, 8)). */
import { chromium } from "file:///Users/mimiai/ephemora-site-v2-atlas/node_modules/playwright-core/index.mjs";
import { existsSync } from "node:fs";

/* PL note: headless shell 1243 is the guaranteed-revision binary; the full
   Chrome-for-Testing app is preferred (real GPU-less GL stack) when present. */
const EXES = [
  "/Users/mimiai/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
  "/Users/mimiai/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell",
];
const EXE = EXES.find(existsSync) ?? EXES[0];
const OUT = "/Users/mimiai/ephemora-paper-world/.qa-browser/artifacts/";
const BASE = "http://localhost:3001";

const browser = await chromium.launch({
  executablePath: EXE,
  args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.setDefaultTimeout(120000);

async function settle(ms = 5000) {
  await page.evaluate(() => document.fonts.ready.catch(() => {}));
  await page.waitForSelector("canvas", { timeout: 90000 });
  await page.waitForTimeout(ms);
}

async function subworld(id, name) {
  await page.goto(`${BASE}/world/${id}`, { waitUntil: "domcontentloaded" });
  await settle(6000);
  await page.screenshot({ path: OUT + name });
  console.log("shot", name);
}

await subworld("cell", "task12-world-cell.png");
await subworld("enterprise", "task12-world-enterprise.png");
await subworld("proofgate", "task12-world-proofgate.png");

/* home: cover -> enter -> scroll with journey.t feedback */
await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
await page.waitForSelector("#paper-cover button:not([disabled])", { timeout: 90000 });
await page.waitForTimeout(800);
await page.click("#paper-cover button:not([disabled])");
await page.keyboard.press("Enter");
await settle(5000);

const readT = () =>
  page.evaluate(() => parseFloat(document.querySelector("main#top")?.dataset.journeyT ?? "-1"));
const scrollGeom = () =>
  page.evaluate(() => {
    const m = document.querySelector("main#top");
    if (!m) return { start: 0, span: 1 };
    const r = m.getBoundingClientRect();
    const start = r.top + scrollY;
    return { start, span: Math.max(1, r.height - innerHeight) };
  });

async function gotoT(target, extraWait = 2600) {
  const { start, span } = await scrollGeom();
  for (let i = 0; i < 10; i++) {
    const cur = await readT();
    const err = target - cur;
    if (Math.abs(err) < 0.05) break;
    await page.evaluate((y) => window.scrollTo(0, y), start + ((Math.max(0, cur) < 0 ? target : cur) / 11) * span + err / 11 * span);
    await page.waitForTimeout(900);
  }
  await page.waitForTimeout(extraWait);
  return readT();
}

const tCell = await gotoT(2.2);
await page.screenshot({ path: OUT + "task12-home-cell.png" });
console.log("shot task12-home-cell.png t=", tCell);

/* proofgate: park just short, then a single jump so the run fires fresh */
await gotoT(5.85, 1500);
await gotoT(6.2, 0); // fires the Eleven Run at t>=6.1
await page.waitForTimeout(900);
await page.screenshot({ path: OUT + "task12-home-proofgate-run.png" });
console.log("shot task12-home-proofgate-run.png t=", await readT());
await page.waitForTimeout(2600);
await page.screenshot({ path: OUT + "task12-home-proofgate.png" });
console.log("shot task12-home-proofgate.png t=", await readT());

const tEnt = await gotoT(7.2);
await page.screenshot({ path: OUT + "task12-home-enterprise.png" });
console.log("shot task12-home-enterprise.png t=", tEnt);

await browser.close();
console.log("done");
