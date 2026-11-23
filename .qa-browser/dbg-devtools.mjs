import { chromium } from "/Users/mimiai/ephemora-site-v2-atlas/node_modules/playwright-core/index.mjs";
import { existsSync } from "node:fs";
const EXES = [
  "/Users/mimiai/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
  "/Users/mimiai/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell",
];
const browser = await chromium.launch({ executablePath: EXES.find((e) => existsSync(e)) ?? EXES[0], args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.addInitScript(() => {
  window.__three_objs = [];
  window.__THREE_DEVTOOLS__ = { dispatchEvent: (e) => { if (e && e.detail) window.__three_objs.push(e.detail); } };
});
await page.goto("http://localhost:3001/", { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForSelector("#paper-cover button:not([disabled])", { timeout: 90000 });
await page.click("#paper-cover button:not([disabled])");
await page.keyboard.press("Enter").catch(() => {});
await page.waitForTimeout(4000);
const info = await page.evaluate(() => ({
  hook: typeof window.__THREE_DEVTOOLS__,
  n: (window.__three_objs || []).length,
  kinds: (window.__three_objs || []).slice(0, 30).map((o) => o.constructor?.name),
  hasGL: !!(window.__three_objs || []).find((o) => o.isWebGLRenderer),
  hasScene: !!(window.__three_objs || []).find((o) => o.isScene),
  hasCam: !!(window.__three_objs || []).find((o) => o.isCamera),
}));
console.log(JSON.stringify(info, null, 2));
await browser.close();
