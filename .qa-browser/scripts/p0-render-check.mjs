import { chromium } from "/Users/mimiai/ephemora-site-v2-atlas/node_modules/playwright-core/index.mjs";

const BASE = "http://127.0.0.1:3001";
const browser = await chromium.launch({
  executablePath: "/Users/mimiai/Library/Caches/ms-playwright/chromium-1243/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
  args: ["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"],
});

async function check(path, mustInclude, mustNot) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });

  await page.goto(BASE + path, { waitUntil: "domcontentloaded", timeout: 20000 });
  // enter the cover if present
  try {
    await page.waitForSelector("#paper-cover button:not([disabled])", { timeout: 8000 });
    await page.click("#paper-cover button:not([disabled])");
    await page.waitForTimeout(600);
  } catch { /* no cover this load */ }
  await page.waitForTimeout(1200);

  // GSAP ScrollTrigger keeps [data-reveal] at opacity/visibility until scrolled;
  // force-reveal so innerText sees the full copy, then read.
  await page.evaluate(async () => {
    const style = document.createElement("style");
    style.textContent = "[data-reveal]{opacity:1!important;visibility:visible!important;transform:none!important}";
    document.head.appendChild(style);
    const h = document.body.scrollHeight;
    for (let y = 0; y <= h; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 80));
    }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(800);

  const text = (await page.locator("body").innerText()) + "\n" + (await page.locator("body").textContent());
  const results = { path, errors, missing: [], foundDead: [] };
  for (const s of mustInclude) if (!text.includes(s)) results.missing.push(s);
  const html = await page.content();
  for (const s of mustNot) if (html.includes(s)) results.foundDead.push(s);
  // dead anchors check: any <a href> containing github 404 repos
  const hrefs = await page.$$eval("a[href]", (as) => as.map((a) => a.getAttribute("href")));
  results.deadLinks = hrefs.filter((h) => h && (h.includes("bemlerlabs") || h.includes("MichaelS1011/ephemora-cell") || h.includes("install.sh")));
  results.emptyAnchors = hrefs.filter((h) => h === "" || h === "#" || h === null).length;
  console.log(JSON.stringify(results, null, 1));
  await ctx.close();
}

await check("/world/enterprise",
  ["16 of 18 vectors are not-applicable-by-design and were NOT measured", "2 scenarios live-verified", "Talk to the founder"],
  ["18/18 scenarios contained", "in-toto", "TUF"]);
await check("/world/ephe",
  ["In development"],
  ["bemlerlabs", "github.com", "install.sh"]);

await browser.close();
console.log("DONE");
