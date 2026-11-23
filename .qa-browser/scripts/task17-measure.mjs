/* task-17 measurement: mobile 390×844 touch targets + hero scrim, desktop 1280 header heights.
   Usage: node task17-measure.mjs            (mobile pass on / and /world/cell)
          node task17-measure.mjs desktop    (header height at 1280 on / and /world/cell) */
import { chromium } from "/Users/mimiai/ephemora-site-v2-atlas/node_modules/playwright-core/index.mjs";

const EXEC = "/Users/mimiai/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing";
const BASE = "http://127.0.0.1:3001";
const desktop = process.argv.includes("desktop");

const browser = await chromium.launch({ executablePath: EXEC, args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });
const out = {};

async function openPage(path) {
  const ctx = await browser.newContext(desktop ? { viewport: { width: 1280, height: 800 } } : { viewport: { width: 390, height: 844 } });
  const p = await ctx.newPage();
  await p.goto(BASE + path, { waitUntil: "networkidle", timeout: 30000 });
  try {
    await p.waitForSelector("#paper-cover button:not([disabled])", { timeout: 10000 });
    await p.click("#paper-cover button:not([disabled])");
    await p.waitForTimeout(600);
  } catch {}
  await p.addStyleTag({ content: "[data-reveal]{opacity:1!important;visibility:visible!important;transform:none!important}" });
  return p;
}

async function boxes(p, label, selector) {
  const els = await p.$$(selector);
  const rows = [];
  for (const el of els) {
    const b = await el.boundingBox();
    if (!b) continue; // hidden (e.g. desktop-only nav at 390)
    const text = (await el.innerText().catch(() => "")).replace(/\s+/g, " ").trim().slice(0, 24);
    rows.push({ label, text, w: Math.round(b.width), h: Math.round(b.height), ok44: b.width >= 44 && b.height >= 44 });
  }
  return rows;
}

for (const path of ["/", "/world/cell"]) {
  const p = await openPage(path);
  if (desktop) {
    const h = await p.$("header");
    const b = h && (await h.boundingBox());
    out[path] = { headerHeight1280: b ? Math.round(b.height) : null };
  } else {
    const rows = [];
    rows.push(...(await boxes(p, "header-link", "header a")));
    rows.push(...(await boxes(p, "footer-link", "footer a")));
    rows.push(...(await boxes(p, "mailto", 'a[href^="mailto:"]')));
    rows.push(...(await boxes(p, "main-small-link", "main a")).filter((r) => r.h < 80 && r.text.length <= 45 && !r.text.startsWith("Skip")));
    // hero halo (task-17 G1a): child div behind content block + G1c 24px safety margin
    const hero = await p.$("main > section:first-of-type > [data-reveal]");
    let heroStyle = null;
    if (hero) {
      heroStyle = await hero.evaluate((el) => {
        const halo = el.querySelector(":scope > div[aria-hidden]");
        const hb = halo && halo.getBoundingClientRect();
        const hcs = halo && getComputedStyle(halo);
        const words = [...el.querySelectorAll("h1, p")].map((n) => n.getBoundingClientRect());
        const text = words.length && {
          top: Math.min(...words.map((b) => b.top)),
          bottom: Math.max(...words.map((b) => b.bottom)),
          left: Math.min(...words.map((b) => b.left)),
          right: Math.max(...words.map((b) => b.right)),
        };
        return {
          containerBackgroundImage: getComputedStyle(el).backgroundImage,
          halo: hcs ? { display: hcs.display, backgroundImage: hcs.backgroundImage.slice(0, 130) } : null,
          haloBox: hb ? { top: hb.top, bottom: hb.bottom, left: hb.left, right: hb.right } : null,
          textBox: text || null,
        };
      });
    }
    out[path] = { touchTargets: rows, heroContainer: heroStyle };
  }
  await p.context().close();
}
console.log(JSON.stringify(out, null, 1));
await browser.close();
