// QA acceptance audit — scoped per lead: robust, design-independent checks only.
// (3D sheet realism / fold optics intentionally NOT judged — being redesigned.)
import { chromium } from "file:///Users/mimiai/ephemora-site-v2-atlas/node_modules/playwright-core/index.mjs";
import fs from "node:fs";

const BASE = "http://localhost:3001";
const ART = ".qa-browser/artifacts";
fs.mkdirSync(ART, { recursive: true });

const EXES = [
  "/Users/mimiai/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
  "/Users/mimiai/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-mac-arm64/chrome-headless-shell",
];
const EXE = EXES.find((p) => fs.existsSync(p));
if (!EXE) throw new Error("no chromium executable found");

/* ---- parse coverCopy verbatim from source of truth ---- */
const src = fs.readFileSync("src/lib/products.ts", "utf8");
const block = src.slice(src.indexOf("coverCopy"));
const grab = (k) => {
  const m = block.match(new RegExp(k + ':\\s*"((?:[^"\\\\]|\\\\.)*)"'));
  if (!m) throw new Error("coverCopy." + k + " not found");
  return JSON.parse('"' + m[1] + '"');
};
const copy = {
  kicker: grab("kicker"), title: grab("title"), value: grab("value"),
  sub: grab("sub"), enter: grab("enter"),
};
console.log("coverCopy parsed:", JSON.stringify(copy, null, 1));

const norm = (t) => t.replace(/\s+/g, " ").trim();
const report = { t0: Date.now(), consoleErrors: {}, pageErrors: {}, results: {} };

function attachErrors(page, tag) {
  report.consoleErrors[tag] ??= [];
  report.pageErrors[tag] ??= [];
  page.on("pageerror", (e) => report.pageErrors[tag].push(String(e).slice(0, 300)));
  page.on("console", (m) => {
    if (m.type() === "error" && !/favicon/i.test(m.text())) report.consoleErrors[tag].push(m.text().slice(0, 300));
  });
}

async function waitFor(page, fn, ms = 45000, label = "condition") {
  try { await page.waitForFunction(fn, null, { timeout: ms, polling: 150 }); return true; }
  catch { console.log(`  [timeout] ${label}`); return false; }
}

const PRED_COVER = () => !!document.getElementById("paper-cover");
// content revealed = the overlay div with the h1 not hidden (opacity 1, no blur)
const PRED_CONTENT = () => {
  const h1 = document.querySelector("#paper-cover h1");
  if (!h1) return false;
  const box = h1.closest("div");
  const cs = getComputedStyle(box);
  return cs.opacity === "1" && cs.display !== "none" && !/blur/.test(cs.filter || "");
};
const PRED_ENTER_ENABLED = () => {
  const b = document.querySelector("#paper-cover button");
  return !!b && !b.disabled;
};

function collectTexts(page, copy) {
  return page.evaluate((copy) => {
    const norm = (t) => t.replace(/\s+/g, " ").trim();
    const cover = document.getElementById("paper-cover");
    if (!cover) return { error: "no #paper-cover" };
    const coverText = norm(cover.textContent || "");
    const leaves = [...cover.querySelectorAll("p,h1,h2,button,span,div")].filter((el) => el.children.length === 0);
    const out = {};
    for (const [k, s] of Object.entries(copy)) {
      const ns = norm(s);
      const contains = coverText.includes(ns);
      const leafExact = k === "enter"
        ? leaves.some((el) => norm(el.textContent).startsWith(ns))
        : leaves.some((el) => norm(el.textContent) === ns);
      out[k] = { contains, leafExact, tag: (() => {
        const el = [...cover.querySelectorAll("p,h1,button")].find((e) => norm(e.textContent) === norm(s));
        return el ? el.tagName.toLowerCase() : null;
      })() };
    }
    const canvas = cover.querySelector("canvas");
    out._canvas = canvas ? {
      present: true,
      ariaHiddenAncestor: !!canvas.closest('[aria-hidden="true"]'),
      wrapperPointerNone: getComputedStyle(canvas.parentElement).pointerEvents === "none" ||
        getComputedStyle(canvas.parentElement.parentElement).pointerEvents === "none",
    } : { present: false };
    return out;
  }, copy);
}

async function enterFlow(page, tag) {
  const before = await page.evaluate(() => {
    const norm = (t) => t.replace(/\s+/g, " ").trim();
    const b = document.querySelector("#paper-cover button");
    return { label: b ? norm(b.textContent) : null, disabled: b ? b.disabled : null };
  });
  await page.click("#paper-cover button");
  await page.waitForTimeout(1800); // moth animation ~1.25s then display:none
  const after = await page.evaluate(() => {
    const cover = document.getElementById("paper-cover");
    const main = document.querySelector("main#top");
    return {
      coverHidden: cover ? (cover.style.display === "none" || getComputedStyle(cover).pointerEvents === "none") : true,
      coverAriaHidden: cover ? cover.getAttribute("aria-hidden") : null,
      mainFocused: document.activeElement === main,
      mainInert: main ? main.hasAttribute("inert") : null,
      headerInert: document.querySelector("header")?.hasAttribute("inert") ?? null,
      journeyT: main?.getAttribute("data-journey-t") ?? null,
    };
  });
  return { before, after };
}

const browser = await chromium.launch({
  executablePath: EXE,
  args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"],
});

/* ================= A. desktop happy path ================= */
{
  const tag = "desktop-1440x900";
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  attachErrors(page, tag);
  const resp = await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 90000 });
  report.results.routeDesktop = resp.status();
  await waitFor(page, PRED_COVER, 30000, "#paper-cover");
  const contentOk = await waitFor(page, PRED_CONTENT, 60000, "content revealed");
  await page.screenshot({ path: `${ART}/qa-desktop-open.png` });
  report.results.desktop = {
    contentRevealed: contentOk,
    texts: await collectTexts(page, copy),
    enterFlow: await enterFlow(page, tag),
  };
  await page.screenshot({ path: `${ART}/qa-desktop-after-enter.png` });
  await ctx.close();
}

/* ================= B. reduced motion ================= */
{
  const tag = "reduced-1440x900";
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  attachErrors(page, tag);
  const t0 = Date.now();
  const resp = await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 90000 });
  await waitFor(page, PRED_COVER, 30000, "cover reduced");
  const contentOk = await waitFor(page, PRED_CONTENT, 30000, "reduced content visible");
  const tContent = Date.now() - t0;
  const enterOk = await waitFor(page, PRED_ENTER_ENABLED, 15000, "reduced enter enabled");
  const tEnter = Date.now() - t0;
  await page.screenshot({ path: `${ART}/qa-reduced-open.png` });
  const label = await page.evaluate(() => document.querySelector("#paper-cover button")?.textContent?.trim() ?? null);
  const flow = enterOk ? await enterFlow(page, tag) : null;
  report.results.reducedMotion = { status: resp.status(), contentRevealed: contentOk, contentMs: tContent, enterEnabled: enterOk, enterMs: tEnter, enterLabel: norm(label || ""), enterFlow: flow };
  await ctx.close();
}

/* ================= C. mobile 390x844 ================= */
{
  const tag = "mobile-390x844";
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  attachErrors(page, tag);
  const resp = await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 90000 });
  await waitFor(page, PRED_COVER, 30000, "cover mobile");
  const contentOk = await waitFor(page, PRED_CONTENT, 60000, "content mobile");
  await page.waitForTimeout(1000);
  const geo = await page.evaluate(() => {
    const norm = (t) => t.replace(/\s+/g, " ").trim();
    const de = document.documentElement;
    const cover = document.getElementById("paper-cover");
    const texts = [...cover.querySelectorAll("p,h1,button")].filter((el) => el.offsetParent !== null);
    const problems = [];
    for (const el of texts) {
      const r = el.getBoundingClientRect();
      if (r.left < -1 || r.right > innerWidth + 1) problems.push({ txt: norm(el.textContent).slice(0, 40), why: "outside viewport x", r: { l: r.left, r: r.right } });
      if (el.scrollHeight > el.clientHeight + 2) problems.push({ txt: norm(el.textContent).slice(0, 40), why: "clipped v", sh: el.scrollHeight, ch: el.clientHeight });
      if (el.scrollWidth > el.clientWidth + 2) problems.push({ txt: norm(el.textContent).slice(0, 40), why: "clipped h", sw: el.scrollWidth, cw: el.clientWidth });
      const fs = parseFloat(getComputedStyle(el).fontSize);
      if (fs < 11 && el.tagName !== "SPAN") problems.push({ txt: norm(el.textContent).slice(0, 40), why: "font too small", fs });
    }
    const h1 = cover.querySelector("h1").getBoundingClientRect();
    return {
      pageOverflowX: de.scrollWidth - de.clientWidth,
      pageOverflowYBody: document.body.scrollWidth - document.body.clientWidth,
      innerWidth,
      problems,
      h1Centered: Math.abs((h1.left + h1.right) / 2 - innerWidth / 2) < 2,
      h1Size: parseFloat(getComputedStyle(cover.querySelector("h1")).fontSize),
    };
  });
  await page.screenshot({ path: `${ART}/qa-mobile-open.png` });
  const enterOk = await waitFor(page, PRED_ENTER_ENABLED, 20000, "mobile enter");
  const texts = await collectTexts(page, copy);
  report.results.mobile = { status: resp.status(), contentRevealed: contentOk, ...geo, enterEnabled: enterOk, texts };
  await ctx.close();
}

/* ================= D. no-canvas fallback (block IntroPaper chunk) ================= */
{
  const tag = "fallback-nocanvas";
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  attachErrors(page, tag);
  await page.route((u) => /IntroPaper/i.test(u.href), (r) => r.abort());
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 90000 });
  await waitFor(page, PRED_COVER, 30000, "cover fallback");
  const contentOk = await waitFor(page, PRED_CONTENT, 20000, "fallback content");
  const enterOk = await waitFor(page, PRED_ENTER_ENABLED, 15000, "fallback enter");
  await page.screenshot({ path: `${ART}/qa-nocanvas-fallback.png` });
  const state = await page.evaluate(() => ({
    canvas: !!document.querySelector("#paper-cover canvas"),
    label: document.querySelector("#paper-cover button")?.textContent?.trim() ?? null,
    disabled: document.querySelector("#paper-cover button")?.disabled ?? null,
  }));
  const flow = enterOk ? await enterFlow(page, tag) : null;
  report.results.noCanvasFallback = { contentRevealed: contentOk, enterEnabled: enterOk, ...state, enterFlow: flow };
  await ctx.close();
}

await browser.close();
fs.writeFileSync(`${ART}/qa-report.json`, JSON.stringify(report, null, 1));
console.log("\n==== REPORT ====\n" + JSON.stringify(report, null, 1));
