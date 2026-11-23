/* task25 probe v2 (paper-forge) — FOKUS-LAUF gem. Lead 20:47:
   nur hoverProof + clickNav (cell + enterprise) + korrigierte home-Metriken
   (der v1-Run hat die Stub-Szene des unsichtbaren Zweit-Canvases erwischt)
   + WEBGL_debug_renderer_info. Shots: NUR hover-cell (+hover-enterprise
   Bonus). Report: task25-after-report-v2.json */
import { chromium } from "file:///Users/mimiai/ephemora-site-v2-atlas/node_modules/playwright-core/index.mjs";
import { existsSync, writeFileSync } from "node:fs";

const PREFIX = "task25-after";
const EXES = [
  "/Users/mimiai/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
  "/Users/mimiai/Library/Caches/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-mac-arm64/chrome-headless-shell",
];
const EXE = EXES.find(existsSync) ?? EXES[0];
const OUT = "/Users/mimiai/ephemora-paper-world/.qa-browser/artifacts/";
const BASE = "http://localhost:3001";
const report = { prefix: PREFIX, run: "v2-hover-clicknav" };

const browser = await chromium.launch({
  executablePath: EXE,
  args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.setDefaultTimeout(120000);

await page.addInitScript(() => {
  window.__three_objs = [];
  window.__THREE_DEVTOOLS__ = {
    dispatchEvent: (e) => { if (e && e.detail) window.__three_objs.push(e.detail); },
  };
  const hook = (r) => {
    if (r.__hooked) return;
    r.__hooked = true;
    const orig = r.render.bind(r);
    r.render = (s, c) => { r.__lastScene = s; r.__lastCam = c; return orig(s, c); };
  };
  setInterval(() => {
    (window.__three_objs || []).forEach((o) => { if (o.isWebGLRenderer) hook(o); });
  }, 300);
  window.__threeGet = () => {
    const cands = (window.__three_objs || [])
      .filter((o) => o.isWebGLRenderer && o.__lastScene && o.__lastCam)
      .map((r) => {
        let meshes = 0;
        r.__lastScene.traverse((o) => { if (o.isMesh) meshes++; });
        const rect = r.domElement ? r.domElement.getBoundingClientRect() : { width: 0, height: 0 };
        const area = (rect.width || 0) * (rect.height || 0);
        return { r, score: meshes * 1e9 + area };
      });
    cands.sort((x, y) => y.score - x.score);
    const top = cands[0];
    return top ? { gl: top.r, scene: top.r.__lastScene, camera: top.r.__lastCam } : null;
  };
});

async function settle(ms = 4000) {
  await page.evaluate(() => document.fonts.ready.catch(() => {}));
  await page.waitForFunction(
    () => [...document.querySelectorAll("canvas")].some((c) => {
      const r = c.getBoundingClientRect();
      return r.width > 50 && r.height > 50;
    }),
    null,
    { timeout: 90000 },
  );
  await page.waitForTimeout(ms);
}

async function enterHome() {
  await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#paper-cover button:not([disabled])", { timeout: 90000 });
  await page.waitForTimeout(800);
  await page.click("#paper-cover button:not([disabled])");
  await page.keyboard.press("Enter");
  await settle(4000);
  /* LEAD-HÄRTE: erst wenn der Object-Scan >=6 echte r3f-Handler-Gruppen
     (Formen) findet, gilt der Eintritt als fertig. Poll 500ms / 25s. */
  const t0 = Date.now();
  let n = -1;
  while (Date.now() - t0 < 25000) {
    n = await page.evaluate(() => {
      const st = window.__threeGet();
      if (!st) return -1;
      let c = 0;
      st.scene.traverse((o) => {
        const h = o.__r3f && o.__r3f.handlers;
        if (h && h.onPointerOver && h.onClick && o.isGroup) c++;
      });
      return c;
    });
    console.log("gate: handler groups =", n, `(${((Date.now() - t0) / 1000).toFixed(1)}s)`);
    if (n >= 6) break;
    await page.waitForTimeout(500);
  }
  report.enterGate = { groups: n, waitedMs: Date.now() - t0 };
  if (n < 6) throw new Error("entry gate: only " + n + " handler groups in 25s");
}

const readT = () =>
  page.evaluate(() => parseFloat(document.querySelector("main#top")?.dataset.journeyT ?? "-1"));
const scrollGeom = () =>
  page.evaluate(() => {
    const m = document.querySelector("main#top");
    if (!m) return { start: 0, span: 1 };
    const r = m.getBoundingClientRect();
    return { start: r.top + scrollY, span: Math.max(1, r.height - innerHeight) };
  });
async function gotoT(target, extraWait = 2600) {
  const { start, span } = await scrollGeom();
  for (let i = 0; i < 10; i++) {
    const cur = await readT();
    const err = target - cur;
    if (Math.abs(err) < 0.05) break;
    await page.evaluate((y) => window.scrollTo(0, y), start + ((Math.max(0, cur) < 0 ? target : cur) / 11) * span + (err / 11) * span);
    await page.waitForTimeout(900);
  }
  await page.waitForTimeout(extraWait);
  return readT();
}

async function metrics(label) {
  const m = await page.evaluate(async () => {
    const st = window.__threeGet();
    if (!st) return { err: "no three devtools" };
    let tri = 0, calls = 0, meshes = 0;
    st.scene.traverse((o) => { if (o.isMesh && o.visible) meshes++; });
    const sample = () => {
      const i = st.gl.info.render;
      tri = Math.max(tri, i.triangles);
      calls = Math.max(calls, i.calls);
    };
    await new Promise((res) => {
      let n = 0;
      const loop = () => { sample(); if (++n < 60) requestAnimationFrame(loop); else res(); };
      requestAnimationFrame(loop);
    });
    let manual = 0, mm = 0;
    st.scene.traverse((o) => {
      if (o.isMesh && o.visible && o.geometry?.attributes?.position) {
        const g = o.geometry;
        const cnt = g.index ? g.index.count : g.attributes.position.count;
        manual += (cnt / 3) * (o.isInstancedMesh ? o.count : 1);
        mm++;
      }
    });
    return { glTriangles: tri, glCalls: calls, sceneTriangles: Math.round(manual), meshes: mm, pickedMeshesTotal: meshes, dpr: st.gl.getPixelRatio() };
  });
  report[label] = m;
  console.log(label, JSON.stringify(m));
}

async function targetProduct() {
  return page.evaluate(() => {
    const st = window.__threeGet();
    if (!st) return { err: "no three devtools" };
    const cam = st.camera;
    const V3 = cam.position.constructor;
    const groups = [];
    st.scene.traverse((o) => {
      const h = o.__r3f && o.__r3f.handlers;
      if (h && h.onPointerOver && h.onClick && o.isGroup) groups.push(o);
    });
    if (!groups.length) return { err: "no handler groups" };
    let best = null;
    for (const g of groups) {
      let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9, n = 0;
      g.traverse((o) => {
        if (!o.isMesh || !o.visible || !o.geometry?.attributes?.position) return;
        const v = new V3();
        o.getWorldPosition(v);
        v.project(cam);
        if (v.z > 1) return;
        const sx = ((v.x + 1) / 2) * innerWidth;
        const sy = ((1 - v.y) / 2) * innerHeight;
        if (sx < -400 || sx > innerWidth + 400) return;
        minX = Math.min(minX, sx); maxX = Math.max(maxX, sx);
        minY = Math.min(minY, sy); maxY = Math.max(maxY, sy);
        n++;
      });
      if (n < 2) continue;
      const cx = (minX + maxX) / 2;
      const d = Math.abs(cx - innerWidth / 2);
      if (!best || d < best.d) best = { g, d, rect: { minX, maxX, minY, maxY, n } };
    }
    if (!best) return { err: "no on-screen handler group" };
    window.__tgt = best.g;
    window.__tgtHalo = best.g.children.find((c) => c.isMesh && c.material?.transparent && c.material?.blending === 2) || null;
    return { rect: best.rect, groups: groups.length, lift: best.g.position.y, halo: !!window.__tgtHalo };
  });
}

async function hoverProduct(label) {
  const t = await targetProduct();
  if (t.err) { const r = { err: t.err }; report[label] = r; console.log(label, JSON.stringify(r)); return { ok: false }; }
  const { minX, maxX, minY, maxY } = t.rect;
  const cands = [[0.5, 0.5], [0.5, 0.4], [0.5, 0.6], [0.4, 0.5], [0.6, 0.5], [0.5, 0.25], [0.5, 0.75], [0.3, 0.55], [0.7, 0.45]];
  for (const [fx, fy] of cands) {
    const sx = minX + (maxX - minX) * fx;
    const sy = minY + (maxY - minY) * fy;
    if (sx < 5 || sx > 1435 || sy < 5 || sy > 895) continue;
    await page.mouse.move(sx - 30, sy + 30, { steps: 5 });
    await page.mouse.move(sx, sy, { steps: 8 });
    await page.waitForTimeout(700);
    const state = await page.evaluate(() => {
      const g = window.__tgt;
      if (!g) return { err: "lost target" };
      const halo = window.__tgtHalo;
      return {
        lift: +g.position.y.toFixed(3),
        cursor: document.body.style.cursor,
        haloOpacity: halo ? +halo.material.opacity.toFixed(3) : null,
        haloVisible: halo ? halo.visible : null,
      };
    });
    if (state.lift > 0.1 && state.cursor === "pointer") {
      const r = { ok: true, sx: Math.round(sx), sy: Math.round(sy), groups: t.groups, ...state };
      report[label] = r;
      console.log(label, JSON.stringify(r));
      return { ok: true, sx, sy, state };
    }
    console.log(label, "cand", fx, fy, JSON.stringify(state));
  }
  const r = { ok: false, note: "no candidate lifted the group", rect: t.rect };
  report[label] = r;
  console.log(label, JSON.stringify(r));
  return { ok: false };
}

async function clickNav(label, expectedPath) {
  const h = await hoverProduct(label.replace("clickNav", "hoverProof"));
  if (!h.ok) { const r = { ok: false, note: "hover failed" }; report[label] = r; return false; }
  await page.mouse.move(h.sx, h.sy, { steps: 3 });
  await page.waitForTimeout(200);
  await page.mouse.click(h.sx, h.sy);
  try { await page.waitForURL("**" + expectedPath, { timeout: 25000 }); } catch { /* record below */ }
  const r = { toUrl: page.url(), ok: page.url().includes(expectedPath) };
  report[label] = r;
  console.log(label, JSON.stringify(r));
  return r.ok;
}

/* WEBGL_debug_renderer_info — swiftshader-Nachweis für die FPS-Einordnung */
report.webglRenderer = await page.evaluate(async () => {
  const c = document.createElement("canvas");
  const gl = c.getContext("webgl") || c.getContext("experimental-webgl");
  if (!gl) return "no webgl";
  const ext = gl.getExtension("WEBGL_debug_renderer_info");
  return ext ? { vendor: gl.getParameter(ext.UNMASKED_VENDOR_WEBGL), renderer: gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) } : "no debug ext";
});
console.log("webglRenderer", JSON.stringify(report.webglRenderer));

/* ---- Produkt 1: cell ---- */
await enterHome();
const tCell = await gotoT(2.2);
report.tCell = tCell;
await metrics("home_cell_metrics_v2");
const cellHover = await hoverProduct("hoverProof_cell");
if (cellHover.ok) {
  await page.screenshot({ path: OUT + `${PREFIX}-hover-cell.png` });
  console.log("shot", `${PREFIX}-hover-cell.png`);
}
await clickNav("clickNav_cell", "/world/cell");

/* ---- Produkt 2: enterprise ---- */
await enterHome();
const tEnt = await gotoT(7.2);
report.tEnterprise = tEnt;
await metrics("home_enterprise_metrics_v2");
const entHover = await hoverProduct("hoverProof_enterprise");
if (entHover.ok) {
  await page.screenshot({ path: OUT + `${PREFIX}-hover-enterprise.png` });
  console.log("shot", `${PREFIX}-hover-enterprise.png`);
}
await clickNav("clickNav_enterprise", "/world/enterprise");

writeFileSync(OUT + `${PREFIX}-report-v2.json`, JSON.stringify(report, null, 2));
console.log("REPORT_V2", JSON.stringify(report));
await browser.close();
console.log("done");
