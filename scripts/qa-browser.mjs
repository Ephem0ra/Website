#!/usr/bin/env node
/* Interactive browser QA for the paper world — real Chromium, real clicks,
   real scroll, screenshots. Read-only against the app; writes only artifacts
   into ./.qa-browser. Mirrors qa-full.mjs launch config but drives interaction.
   Usage: node scripts/qa-browser.mjs   (dev server on :3001 must be up)        */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "/Users/mimiai/ephemora-site-v2-atlas/node_modules/playwright-core/index.mjs";

const BASE = "http://127.0.0.1:3001";
const IDS = ["cell", "ephe", "omega", "skyline", "proofgate", "enterprise"];
const SHELL = "/Users/mimiai/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell";
const OUT = new URL("../.qa-browser/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const report = { meta: { BASE, at: new Date().toISOString() }, pages: {}, issues: [], shots: [] };
const log = [];
const issue = (where, level, msg) => { report.issues.push({ where, level, msg }); log.push(`[${level}] ${where}: ${msg}`); };

const browser = await chromium.launch({ executablePath: SHELL, args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"] });

function watch(page, where) {
  const errs = [];
  page.on("pageerror", (e) => { errs.push({ t: "pageerror", m: e.message }); issue(where, "error", "pageerror: " + e.message.slice(0, 200)); });
  page.on("console", (m) => {
    if (m.type() === "error") { const s = m.text(); if (!/favicon/i.test(s)) { errs.push({ t: "console", m: s }); issue(where, "console-error", s.slice(0, 200)); } }
  });
  page.on("requestfailed", (r) => { const u = r.url(); let same = false; try { same = new URL(u).host === new URL(BASE).host; } catch {} if (same) { errs.push({ t: "net", m: u }); issue(where, "net-fail", u); } });
  return errs;
}

async function shot(page, name, fullPage = false) {
  const p = OUT + name + ".png";
  await page.screenshot({ path: p, fullPage });
  report.shots.push(name + ".png");
}

async function collectClickables(page) {
  return page.evaluate(() => {
    const sel = 'a[href], button:not([hidden]), [role="button"], [data-sheet-control]';
    return [...document.querySelectorAll(sel)].map((el) => {
      const r = el.getBoundingClientRect();
      return {
        tag: el.tagName.toLowerCase(),
        text: (el.innerText || el.getAttribute("aria-label") || el.getAttribute("title") || "").replace(/\s+/g, " ").trim().slice(0, 48),
        href: el.getAttribute("href") || null,
        target: el.getAttribute("target") || null,
        rel: el.getAttribute("rel") || null,
        disabled: el.hasAttribute("disabled"),
        x: Math.round(r.x + window.scrollX), y: Math.round(r.y + window.scrollY),
        w: Math.round(r.width), h: Math.round(r.height),
        visible: r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden",
      };
    }).filter((c) => c.visible);
  });
}

async function enterCover(page) {
  const btn = page.locator("#paper-cover button:not([disabled])").first();
  await btn.waitFor({ state: "visible", timeout: 20000 });
  await btn.click({ force: true });
  await page.waitForFunction(() => {
    const m = document.querySelector("main");
    return m && !m.hasAttribute("inert");
  }, null, { timeout: 8000 });
  await page.waitForTimeout(500);
}

async function scrollProbe(page, tag, steps = 10) {
  const H = await page.evaluate(() => document.body.scrollHeight);
  const vh = await page.evaluate(() => window.innerHeight);
  const reveals = await page.evaluate(() => document.querySelectorAll("[data-reveal]").length);
  let maxVisible = 0, maxProgress = 0, zones = new Set();
  for (let i = 0; i <= steps; i++) {
    const y = Math.round((i / steps) * Math.max(0, H - vh));
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(280);
    const s = await page.evaluate(() => {
      let op = 0;
      const rv = [...document.querySelectorAll("[data-reveal]")];
      for (const el of rv) if (parseFloat(getComputedStyle(el).opacity) >= 0.9) op++;
      const bar = document.querySelector(".origin-left");
      let prog = 0;
      if (bar) { const t = getComputedStyle(bar).transform; const m = /matrix\(([-\d.]+)/.exec(t); prog = m ? parseFloat(m[1]) : 0; }
      const chip = document.querySelector('[class*="bottom-3"] , [class*="bottom-4"]');
      const zone = chip ? chip.textContent.trim() : "";
      return { op, prog, zone };
    });
    maxVisible = Math.max(maxVisible, s.op);
    maxProgress = Math.max(maxProgress, s.prog);
    if (s.zone) zones.add(s.zone);
    await shot(page, `${tag}-scroll-${String(i).padStart(2, "0")}`);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
  return { H, vh, reveals, maxVisible, maxProgress: +maxProgress.toFixed(3), zones: [...zones] };
}

async function overflow(page) {
  return page.evaluate(() => {
    const de = document.documentElement;
    return { scrollW: de.scrollWidth, innerW: window.innerWidth, over: de.scrollWidth - window.innerWidth };
  });
}

// ── HOME (desktop, motion on) ──────────────────────────────────────────────
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = watch(page, "home");
  try {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(600);
    await shot(page, "home-00-cover");
    await enterCover(page);
    await shot(page, "home-01-entered");
    report.pages["/"] = { consoleErrors: errs.length };
    report.pages["/"].scroll = await scrollProbe(page, "home");
    await page.waitForTimeout(400);
    report.pages["/"].clickables = await collectClickables(page);
    const small = report.pages["/"].clickables.filter((c) => c.h < 44 || c.w < 44);
    if (small.length) issue("home", "touch", `${small.length} clickable(s) under 44px: ` + small.map((s) => `${s.text || s.tag} ${s.w}x${s.h}`).slice(0, 6).join(", "));

    // nav anchors
    for (const [label, sel] of [["Vision", '#vision'], ["Products", '#products'], ["Company", '#company'], ["Contact", '#contact']]) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(150);
      const before = await page.evaluate(() => window.scrollY);
      try { await page.click(`nav a[href="${sel}"]`, { force: true, timeout: 3000 }); await page.waitForTimeout(600); } catch (e) { issue("home", "click", `nav ${label} failed: ${e.message.slice(0,80)}`); continue; }
      const after = await page.evaluate(() => window.scrollY);
      report.pages["/"]["nav_" + label] = { from: before, to: after, moved: after > before + 40 };
      if (after <= before + 40) issue("home", "click", `nav ${label} did not scroll (${before}->${after})`);
    }
    await shot(page, "home-02-after-nav");

    // family world link
    try {
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(300);
      await page.click('a[aria-label="Enter the world of Cell"]', { timeout: 5000 });
      await page.waitForURL("**/world/cell", { timeout: 6000 });
      report.pages["/"].familyLink = { ok: true, url: page.url() };
    } catch (e) { report.pages["/"].familyLink = { ok: false }; issue("home", "click", "family 'Enter the world of Cell' nav failed: " + e.message.slice(0, 90)); }

    // footer external + mailto attributes (no click)
    report.pages["/"].links = await page.evaluate(() => {
      const ext = [...document.querySelectorAll('a[target="_blank"]')].map((a) => ({ href: a.getAttribute("href"), rel: a.getAttribute("rel") }));
      const mail = [...document.querySelectorAll('a[href^="mailto:"]')].map((a) => a.getAttribute("href").slice(0, 60));
      return { ext, mailCount: mail.length, mailSample: mail.slice(0, 3) };
    });
    const badRel = (report.pages["/"].links.ext || []).filter((l) => l.href && !/noopener/.test(l.rel || ""));
    if (badRel.length) issue("home", "a11y/seo", `${badRel.length} external link(s) without rel=noopener`);

    // sheet control → 3D run → handoff to /world/cell
    try {
      await page.goto(BASE + "/", { waitUntil: "domcontentloaded" }); await page.waitForTimeout(500);
      await enterCover(page);
      await page.evaluate(() => { document.querySelector('[data-sheet-control]')?.scrollIntoView({ block: "center" }); });
      await page.waitForTimeout(400);
      await page.click("[data-sheet-control]", { force: true });
      await page.waitForFunction(() => document.querySelector('[data-sheet-phase]')?.getAttribute("data-sheet-phase") === "running", null, { timeout: 4000 });
      report.pages["/"].sheetPhase = "running";
      await shot(page, "home-03-sheet-running");
      await page.waitForURL("**/world/cell", { timeout: 5000 });
      report.pages["/"].sheetHandoff = { ok: true, url: page.url() };
    } catch (e) { report.pages["/"].sheetHandoff = { ok: false }; issue("home", "interaction", "sheet run/handoff failed: " + e.message.slice(0, 100)); }
  } catch (e) { issue("home", "fatal", e.message.slice(0, 160)); }
  await page.close();
}

// ── SUBPAGES ───────────────────────────────────────────────────────────────
for (const id of IDS) {
  const where = `/world/${id}`;
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = watch(page, where);
  try {
    await page.goto(BASE + where, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(900);
    await shot(page, `sub-${id}-00-hero`);
    const rec = { consoleErrors: errs.length };
    report.pages[where] = rec;

    rec.scroll = await scrollProbe(page, `sub-${id}`);
    rec.clickables = await collectClickables(page);
    const small = rec.clickables.filter((c) => (c.h < 44 || c.w < 44) && !c.text.toLowerCase().includes("github"));
    if (small.length) issue(where, "touch", `${small.length} clickable(s) under 44px: ` + small.map((s) => `${s.text || s.tag} ${s.w}x${s.h}`).slice(0, 6).join(", "));

    // CTA external rel
    rec.ctas = rec.clickables.filter((c) => c.tag === "a" && (c.href || "").startsWith("http"));
    const badRel = rec.ctas.filter((c) => c.target === "_blank" && !/noopener/.test(c.rel || ""));
    if (badRel.length) issue(where, "a11y/seo", `${badRel.length} external CTA(s) without rel=noopener`);

    // evidence inspector
    try {
      await page.click('button[aria-label*="evidence" i]', { force: true, timeout: 4000 });
      await page.waitForSelector('[role="dialog"]', { timeout: 3000 });
      const focusIn = await page.evaluate(() => ({ tag: document.activeElement?.tagName, inDialog: !!document.activeElement?.closest('[role="dialog"]') }));
      await shot(page, `sub-${id}-01-evidence-open`);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
      const closed = await page.evaluate(() => !document.querySelector('[role="dialog"]'));
      const focusBack = await page.evaluate(() => document.activeElement?.getAttribute("aria-label") || document.activeElement?.tagName);
      rec.evidence = { open: true, focusIn, closed, focusBack };
      if (!focusIn.inDialog) issue(where, "a11y", "evidence dialog: focus not moved into panel");
      if (!closed) issue(where, "a11y", "evidence dialog did not close on Escape");
    } catch (e) { rec.evidence = { open: false, err: e.message.slice(0, 80) }; issue(where, "interaction", "evidence inspector failed: " + e.message.slice(0, 90)); }

    // prev/next + back hrefs
    rec.nav = await page.evaluate(() => {
      const q = (s) => document.querySelector(s)?.getAttribute("href") || null;
      const links = [...document.querySelectorAll('a[href^="/world/"]')].map((a) => a.getAttribute("href"));
      return { back: q('a[href="/"]'), family: [...new Set(links)] };
    });

    // prev/next navigation
    try {
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(300);
      const nextHref = await page.evaluate(() => { const a = [...document.querySelectorAll('nav[aria-label="Product family"] a[href^="/world/"]')]; return a.length > 1 ? a[a.length-1].getAttribute("href") : null; });
      if (nextHref) { await page.click('nav[aria-label="Product family"] a[href^="/world/"]', { timeout: 4000 }); await page.waitForURL("**/world/**", { timeout: 5000 }); rec.nextNav = { ok: true, url: page.url() }; }
    } catch (e) { rec.nextNav = { ok: false, err: e.message.slice(0, 70) }; }

    // CellRunDemo (cell only)
    if (id === "cell") {
      try {
        await page.goto(BASE + where, { waitUntil: "domcontentloaded" }); await page.waitForTimeout(700);
        await page.evaluate(() => [...document.querySelectorAll("h2")].find((h) => /watch a run/i.test(h.textContent))?.scrollIntoView({ block: "center" }));
        await page.waitForTimeout(400);
        await page.getByRole("button", { name: "a greedy job" }).click();
        await page.getByRole("button", { name: "Run", exact: true }).click();
        await page.waitForFunction(() => /Signed record remains/i.test(document.body.innerText), null, { timeout: 6000 });
        const wax = await page.evaluate(() => [...document.querySelectorAll('a[href="/world/cell#proof"]')].length);
        rec.cellRunDemo = { reachedFinal: true, waxLink: wax };
        await shot(page, "sub-cell-run-final");
      } catch (e) { rec.cellRunDemo = { reachedFinal: false, err: e.message.slice(0, 90) }; issue("cell", "interaction", "CellRunDemo failed: " + e.message.slice(0, 90)); }
    }
  } catch (e) { issue(where, "fatal", e.message.slice(0, 160)); }
  await page.close();
}

// ── MOBILE overflow + screenshots ──────────────────────────────────────────
for (const vp of [{ width: 320, height: 700 }, { width: 390, height: 844 }]) {
  const page = await browser.newPage({ viewport: vp, reducedMotion: "reduce", deviceScaleFactor: 2 });
  const where = `mobile-${vp.width}`;
  watch(page, where);
  try {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(500);
    await enterCover(page);
    const top = await overflow(page);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
    await page.waitForTimeout(400);
    await shot(page, `mobile-${vp.width}-home-mid`);
    const mid = await overflow(page);
    report.pages[where] = { homeOverflow: { top, mid } };
    if (top.over > 2 || mid.over > 2) issue(where, "overflow", `home horizontal overflow ${top.over}/${mid.over}px`);
    await page.goto(BASE + "/world/cell", { waitUntil: "domcontentloaded" }); await page.waitForTimeout(700);
    const sub = await overflow(page);
    report.pages[where].subOverflow = sub;
    if (sub.over > 2) issue(where, "overflow", `/world/cell horizontal overflow ${sub.over}px`);
    await shot(page, `mobile-${vp.width}-cell`);
  } catch (e) { issue(where, "fatal", e.message.slice(0, 140)); }
  await page.close();
}

// ── REDUCED MOTION: nothing stuck invisible ────────────────────────────────
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  watch(page, "reduced");
  try {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(500);
    await enterCover(page);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(600);
    const hidden = await page.evaluate(() => [...document.querySelectorAll("[data-reveal]")].filter((el) => parseFloat(getComputedStyle(el).opacity) < 0.9).length);
    const wordsHidden = await page.evaluate(() => [...document.querySelectorAll(".word-fold")].filter((el) => parseFloat(getComputedStyle(el).opacity) < 0.9).length);
    report.pages.reduced = { hiddenReveals: hidden, wordsHidden };
    if (hidden) issue("reduced", "a11y", `${hidden} [data-reveal] element(s) invisible under reduced-motion`);
    if (wordsHidden) issue("reduced", "a11y", `${wordsHidden} headline word(s) invisible under reduced-motion`);
    await shot(page, "reduced-bottom");
  } catch (e) { issue("reduced", "fatal", e.message.slice(0, 140)); }
  await page.close();
}

await browser.close();
writeFileSync(OUT + "report.json", JSON.stringify(report, null, 2));

const byLevel = {};
for (const i of report.issues) byLevel[i.level] = (byLevel[i.level] || 0) + 1;
console.log("\n===== BROWSER QA SUMMARY =====");
console.log("pages:", Object.keys(report.pages).length, "| shots:", report.shots.length, "| issues:", report.issues.length, byLevel);
console.log("\nHome scroll:", JSON.stringify(report.pages["/"]?.scroll));
console.log("Home sheet handoff:", JSON.stringify(report.pages["/"]?.sheetHandoff), "family:", JSON.stringify(report.pages["/"]?.familyLink));
for (const id of IDS) console.log(`sub ${id}: reveals ${report.pages["/world/"+id]?.scroll?.reveals} visible ${report.pages["/world/"+id]?.scroll?.maxVisible} evidence ${JSON.stringify(report.pages["/world/"+id]?.evidence)}`);
console.log("\n-- issues --");
for (const l of log) console.log(l);
console.log("\nreport:", OUT + "report.json");
