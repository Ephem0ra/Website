/* Latency-immune fold capture: record VIDEO (real compositor cadence) instead of
   screenshots, so swiftshader screenshot cost does not skew the fold timing.
   Usage: node .qa-browser/fold-video.mjs [label]
   Then: ffmpeg extracts frames (see console hint). Dev server localhost:3001. */
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "file:///Users/mimiai/ephemora-site-v2-atlas/node_modules/playwright-core/index.mjs";

const EXES = [
  "/Users/mimiai/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
  "/Users/mimiai/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell",
];
const EXE = EXES.find(existsSync) ?? EXES[0];
const BASE = "http://localhost:3001";
const LABEL = process.argv[2] || "vid";
const ROOT = "/Users/mimiai/ephemora-paper-world/.qa-browser/artifacts/";
const VD = ROOT + "vid-" + LABEL;
mkdirSync(VD, { recursive: true });

const browser = await chromium.launch({
  executablePath: EXE,
  args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"],
});

async function record(viewport, name, seconds = 4) {
  const page = await browser.newPage({
    viewport,
    reducedMotion: "no-preference",
    recordVideo: { dir: VD, size: { width: viewport.width, height: viewport.height } },
  });
  const errs = [];
  page.on("pageerror", (e) => errs.push("pageerror: " + e.message.slice(0, 160)));
  page.on("console", (m) => { if (m.type() === "error" && !/favicon/i.test(m.text())) errs.push("console: " + m.text().slice(0, 160)); });
  await page.goto(BASE + "/", { waitUntil: "load" });
  await page.waitForTimeout(3500);            // warm: cache three.js chunks
  await page.reload({ waitUntil: "commit" });  // record the fold from here
  await page.waitForTimeout(seconds * 1000);
  const vpath = await page.video().path();
  await page.close();                          // flushes the webm
  console.log(`video ${name}: ${vpath} | errors:`, errs.length ? errs : "none");
  return vpath;
}

const d = await record({ width: 1440, height: 900 }, "desktop");
const m = await record({ width: 390, height: 844 }, "mobile");
await browser.close();
console.log("extract with:\n  ffmpeg -y -i " + d + " -vf fps=10 " + VD + "/desk-%03d.png");
console.log("  ffmpeg -y -i " + m + " -vf fps=10 " + VD + "/mob-%03d.png");
console.log("done video " + LABEL);
