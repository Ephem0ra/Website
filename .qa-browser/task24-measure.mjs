// task-24 proofgate-fixer — overflow measurement + block screenshots
// usage: node .qa-browser/task24-measure.mjs before|after
import { chromium } from '/Users/mimiai/ephemora-site-v2-atlas/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';

const PREFIX = process.argv[2] || 'before';
const BASE = 'http://localhost:3001';
const ART = '.qa-browser/artifacts/';
const EXEC = '/Users/mimiai/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing';

const MEASURE = () => {
  const de = document.documentElement;
  const sw = de.scrollWidth;
  const iw = window.innerWidth;
  const sx = window.scrollX;
  const offenders = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed') continue; // fixed never contributes to scrollWidth
    const r = el.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    const right = r.right + sx;
    const left = r.left + sx;
    if (right > sw + 0.5 || left < -0.5) {
      offenders.push({
        tag: el.tagName,
        cls: String(el.className).slice(0, 90),
        left: Math.round(left),
        right: Math.round(right),
      });
    }
  }
  // the proofgate <pre> specifically
  let pre = null;
  const pres = [...document.querySelectorAll('pre')];
  const hit = pres.find((p) => p.textContent.includes('test_verifier_negative'));
  if (hit) {
    const r = hit.getBoundingClientRect();
    pre = {
      clientWidth: hit.clientWidth,
      scrollWidth: hit.scrollWidth,
      rectRightDoc: Math.round(r.right + sx),
      wrapped: hit.scrollWidth <= hit.clientWidth + 1,
      whiteSpace: getComputedStyle(hit).whiteSpace,
      overflowWrap: getComputedStyle(hit).overflowWrap,
      wordBreak: getComputedStyle(hit).wordBreak,
      overflowX: getComputedStyle(hit).overflowX,
    };
  }
  return { sw, iw, sx, offenderCount: offenders.length, offenders: offenders.slice(0, 15), pre };
};

async function enterIfNeeded(page) {
  const cover = await page.$('#paper-cover');
  if (!cover) return;
  try {
    await page.waitForSelector('#paper-cover button:not([disabled])', { timeout: 8000 });
    const btn = await page.$('#paper-cover button:not([disabled])');
    if (btn) await btn.click();
  } catch {
    const btn = await page.$('#paper-cover button');
    if (btn) await btn.click().catch(() => {});
  }
  await page.waitForTimeout(2000);
}

async function settle(page) {
  // let scroll-triggered reveals settle down the page
  await page.evaluate(async () => {
    for (let y = 0; y <= document.body.scrollHeight; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(800);
}

const browser = await chromium.launch({
  executablePath: EXEC,
  args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'],
});
const results = {};
try {
  // ---------- / at 1440, 390, 320 ----------
  for (const [w, h] of [[1440, 900], [390, 844], [320, 700]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 45000 });
    await enterIfNeeded(page);
    await settle(page);
    results[`home-${w}`] = await page.evaluate(MEASURE);
    const pre = page.locator('pre', { hasText: 'test_verifier_negative' }).first();
    if ((w === 1440 || w === 390) && (await pre.count())) {
      await pre.scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      await pre.screenshot({ path: `${ART}task24-${PREFIX}-block-${w}.png` });
      results[`home-${w}`].screenshot = `${ART}task24-${PREFIX}-block-${w}.png`;
    }
    await ctx.close();
  }
  // ---------- /world/proofgate at 390, 320 ----------
  for (const [w, h] of [[390, 844], [320, 700]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(`${BASE}/world/proofgate`, { waitUntil: 'networkidle', timeout: 45000 });
    await enterIfNeeded(page);
    await settle(page);
    results[`world-${w}`] = await page.evaluate(MEASURE);
    await ctx.close();
  }
} finally {
  await browser.close();
}
fs.writeFileSync(`${ART}task24-${PREFIX}-results.json`, JSON.stringify(results, null, 2));
const brief = Object.fromEntries(Object.entries(results).map(([k, v]) => [k, {
  sw: v.sw, iw: v.iw, offenders: v.offenderCount, first: v.offenders?.[0], pre: v.pre && {
    cw: v.pre.clientWidth, sw: v.pre.scrollWidth, wrapped: v.pre.wrapped, ws: v.pre.whiteSpace,
  },
}]));
console.log(JSON.stringify(brief, null, 2));
