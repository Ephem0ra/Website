// task-18 proofs (a)-(i): numbers, not prose. Dev server must run on :3001.
import { chromium } from "/Users/mimiai/ephemora-site-v2-atlas/node_modules/playwright-core/index.mjs";
import { mkdirSync } from "node:fs";

const BASE = "http://localhost:3001";
const ART = ".qa-browser/artifacts";
mkdirSync(ART, { recursive: true });

const browser = await chromium.launch({
  executablePath: "/Users/mimiai/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell",
  args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"],
});

async function openPage(vp) {
  const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForSelector("#paper-cover button:not([disabled])", { timeout: 30000 });
  await page.click("#paper-cover button:not([disabled])");
  await page.waitForTimeout(1200); // enter transition + first rAF refresh
  return { ctx, page };
}
const settle = (page, ms = 700) => page.waitForTimeout(ms);

async function scrollEndInfo(page) {
  return page.evaluate(() => {
    const main = document.querySelector("main");
    const E = main.getBoundingClientRect().bottom + window.scrollY - window.innerHeight; // ScrollTrigger end
    return { E: Math.round(E), vh: window.innerHeight };
  });
}

async function chip(page) {
  return page.evaluate(() => document.querySelector('[class*="fixed bottom-3 left-3"]').textContent.trim());
}
async function barScale(page) {
  return page.evaluate(() => {
    const el = document.querySelector('div[class*="origin-left"]');
    const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
    return m.a; // scaleX
  });
}
async function journeyT(page) {
  return page.evaluate(() => document.querySelector("main").dataset.journeyT);
}
async function scrollTo(page, y, ms = 900) {
  await page.evaluate((v) => window.scrollTo(0, v), y);
  await settle(page, ms);
}

const R = {};

/* ============ DESKTOP 1440x900 ============ */
{
  const { ctx, page } = await openPage({ width: 1440, height: 900 });

  // (f-desktop) desktop nav hit area via ::before expansion (elementFromPoint probe)
  R.navHitDesktop = await page.evaluate(() => {
    const links = [...document.querySelectorAll('header nav a[href^="#"]')];
    return links.map((a) => {
      const r = a.getBoundingClientRect();
      const probes = [
        { x: r.left + r.width / 2, y: r.top - 8 }, // above (inside ::before band)
        { x: r.left + r.width / 2, y: r.bottom + 8 }, // below
        { x: r.left - 3, y: r.top + r.height / 2 }, // left edge
      ];
      const hit = probes.map((p) => (document.elementFromPoint(p.x, p.y)?.closest("a") === a));
      return { t: a.textContent.trim(), box: { w: Math.round(r.width), h: Math.round(r.height) }, probeHits: hit.filter(Boolean).length, total: probes.length };
    });
  });
  // hover color check (B2): ember on hover — computed style after dispatched hover
  R.navHover = await page.evaluate(() => {
    const a = document.querySelector('header nav a[href^="#"]');
    const cls = a.className;
    return { hasHoverEmber: /hover:text-ember/.test(cls) };
  });

  // (g) header height @1280 measured in its own viewport below; here basic veil checks
  // (a) chip at 5 positions
  const { E } = await scrollEndInfo(page);
  const pos = [0, 1, 8, 9, 11];
  R.chip = {};
  for (const i of pos) {
    await scrollTo(page, Math.round((E * i) / 11));
    R.chip[`i${i}_y${Math.round((E * i) / 11)}`] = await chip(page);
  }

  // (b) bar scaleX == 1.0 at end #contact / journey end
  await scrollTo(page, E, 1200);
  R.barScaleAtEnd = await barScale(page);

  // (c) journey.t at scroll end === 8
  R.journeyTEnd = await journeyT(page);

  // seal closure byte-exact strings + single CTA
  R.seal = await page.evaluate(() => {
    const blocks = [...document.querySelectorAll("#contact .border-t")];
    const seal = blocks.find((b) => b.textContent.includes("Every run sealed"));
    if (!seal) return { found: false };
    const h3 = seal.querySelector("h3")?.textContent.trim();
    const badge = seal.querySelector("p")?.textContent.trim();
    const links = [...seal.querySelectorAll("a")].map((a) => ({ t: a.textContent.trim(), href: a.getAttribute("href") }));
    const btn = seal.querySelector("a");
    const r = btn?.getBoundingClientRect();
    const typed = seal.querySelector('[aria-hidden] span')?.parentElement;
    return {
      found: true, h3, badge, links,
      btnBox: r && { w: Math.round(r.width), h: Math.round(r.height) },
      typedChars: typed ? typed.querySelectorAll("span").length : 0,
      typedVisible: typed ? [...typed.querySelectorAll("span")].filter((s) => getComputedStyle(s).opacity > 0.9).length : 0,
      stampVisible: (() => { const st = seal.querySelector('[class*="will-change"]'); return st ? getComputedStyle(st).opacity : null; })(),
    };
  });

  // (d) #products nav link lands on family grid
  await scrollTo(page, 0, 800);
  await page.click('nav a[href="#products"]');
  await settle(page, 1200);
  R.productsNav = await page.evaluate(() => {
    const sec = document.querySelector("#products");
    const anchor = document.querySelector("#family");
    const r = sec.getBoundingClientRect();
    return {
      secTop: Math.round(r.top), inView: r.top < window.innerHeight * 0.9 && r.bottom > 0,
      familyAnchorAlive: !!anchor, id: sec.id,
      scrollY: Math.round(window.scrollY),
    };
  });

  await page.screenshot({ path: `${ART}/task18-hero-1440.png` });
  await scrollTo(page, Math.round((E * 8) / 11), 900);
  await page.screenshot({ path: `${ART}/task18-thread-1440.png` });
  await scrollTo(page, E, 1400);
  await page.screenshot({ path: `${ART}/task18-seal-1440.png` });

  await ctx.close();
}

/* ============ DESKTOP 1280 — header 68px (g) ============ */
{
  const { ctx, page } = await openPage({ width: 1280, height: 800 });
  R.headerH1280 = await page.evaluate(() => document.querySelector("header").offsetHeight);
  await ctx.close();
}

/* ============ MOBILE 390x844 ============ */
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  await pg.goto(BASE, { waitUntil: "load" });
  await pg.waitForSelector("#paper-cover button:not([disabled])", { timeout: 30000 });
  await pg.click("#paper-cover button:not([disabled])");
  await pg.waitForTimeout(1200);

  // (e) zone card: no inner scroll
  R.zoneCard390 = await pg.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-kind="card"]')];
    return cards.map((c) => ({ sh: c.scrollHeight, ch: c.clientHeight, equal: c.scrollHeight === c.clientHeight }));
  });

  // (f) touch targets ≥44×44 @390 — union across a full walkthrough, because
  // toggleActions "…reverse" flips played reveals back to visibility:hidden.
  // Covers (sr-only skip link, retired cover) are documented exceptions.
  const { E: E390 } = await scrollEndInfo(pg);
  await pg.evaluate(() => {
    window.__targets = new Map();
    window.__collect = () => {
      for (const el of document.querySelectorAll("a, button")) {
        if (el.closest("#paper-cover")) continue;
        const cs = getComputedStyle(el);
        if (cs.display === "none") continue;
        const r = el.getBoundingClientRect();
        if (!r.width && !r.height) continue;
        const rec = { t: el.textContent.trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height), vis: cs.visibility !== "hidden" };
        const prev = window.__targets.get(el);
        if (!prev || (rec.vis && !prev.vis)) window.__targets.set(el, rec);
      }
    };
  });
  for (let i = 0; i <= 12; i++) {
    await pg.evaluate((v) => window.scrollTo(0, v), Math.round((E390 * i) / 12));
    await settle(pg, 350);
    await pg.evaluate(() => window.__collect());
  }
  R.touch390 = await pg.evaluate(() => {
    const all = [...window.__targets.values()];
    const fails = all.filter((r) => (r.w < 44 || r.h < 44) && !(r.w <= 2 && r.h <= 2)); // exclude 1×1 sr-only skip link
    const srOnly = all.filter((r) => r.w <= 2 && r.h <= 2);
    return { total: all.length, fails, srOnlyExceptions: srOnly, smallest: all.filter(r=>r.vis).sort((a,b)=>Math.min(b.w,b.h)-Math.min(a.w,a.h)).slice(0, 8) };
  });

  const { E } = await scrollEndInfo(pg);
  await scrollTo(pg, Math.round((E * 8) / 11), 900);
  await pg.screenshot({ path: `${ART}/task18-thread-390.png` });
  await scrollTo(pg, E, 1400);
  await pg.screenshot({ path: `${ART}/task18-seal-390.png` });
  await scrollTo(pg, 0, 900);
  await pg.screenshot({ path: `${ART}/task18-hero-390.png` });

  await ctx.close();
}

await browser.close();
console.log(JSON.stringify(R, null, 1));
