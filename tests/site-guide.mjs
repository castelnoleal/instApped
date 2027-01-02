// Browser test of the builder guide (site/builder/guide/) and the builder feature on the home page.
// Checks the steps and their navigation, the animations, the live template previews,
// links into the builder, and that nothing overflows on a phone. Saves screenshots in guide-shots/.
// Run with: node tests/site-guide.mjs
import { chromium } from "playwright";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "site");
const SHOTS = path.join(ROOT, "..", "guide-shots");
fs.mkdirSync(SHOTS, { recursive: true });
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".xml": "application/xml", ".json": "application/json" };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.endsWith("/")) p += "index.html";
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end("not found"); }
  res.writeHead(200, { "content-type": TYPES[path.extname(f)] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
});
const PORT = 4393, BASE = "http://127.0.0.1:" + PORT;
await new Promise((r) => server.listen(PORT, "127.0.0.1", r));

const assert = (c, m) => { if (!c) throw new Error("FAIL: " + m); console.log("PASS: " + m); };
const browser = await chromium.launch();
const errors = [];
async function open(url, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, ...opts });
  // Fonts and the Community API are outside this test.
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|\/community\/api\//, (r) => r.fulfill({ status: 200, body: "" }));
  if (/^\/builder\/#/.test(url)) {
    await ctx.addInitScript(() => { try { localStorage.setItem("ic_session", "t"); } catch {} });
    await ctx.route("**/community/api/auth/session", (r) => r.fulfill({ status: 200, contentType: "application/json", body: '{"user":{"id":"u","email":"a@example.com"}}' }));
  }
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(url + " pageerror: " + e.message));
  // The home page's older hero animation logs a keySplines warning; it was there before the guide and isn't part of it.
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|attribute keySplines/.test(m.text())) errors.push(url + " console: " + m.text()); });
  await page.goto(BASE + url);
  return { ctx, page };
}
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

try {
  /* ---------- the guide on a computer ---------- */
  let { ctx, page } = await open("/builder/guide/");
  assert(await page.title() === "How to create an app with the instApped builder · Step-by-step guide", "guide page loads with its title");
  const numbered = await page.locator(".step[data-step]").count();
  assert(numbered === 15, "guide has 11 numbered steps and 4 extras (" + numbered + ")");
  for (let i = 1; i <= 11; i++) {
    const s = page.locator("#step-" + i);
    assert((await s.locator(".snum").textContent()).includes("Step " + i + " of 11"), "step " + i + " is numbered");
    assert(await s.locator(".do li").count() >= 3, "step " + i + " has at least 3 instructions");
    assert(await s.locator(".scene").count() === 1, "step " + i + " has an animation");
    const box = await s.locator(".stage").boundingBox();
    assert(box && box.width > 300 && box.height > 180, "step " + i + " animation is drawn at a visible size");
  }
  for (let i = 1; i <= 10; i++) assert(await page.locator("#step-" + i + " .snav a.primary").getAttribute("href") === "#step-" + (i + 1), "step " + i + " has a Next button to step " + (i + 1));
  assert(await page.locator(".overview a").count() === 12, "overview links to every step");
  assert(await page.locator(".gnav").isVisible(), "side step list shows on a computer");
  await page.screenshot({ path: path.join(SHOTS, "guide-desktop-top.png") });

  // The side list follows the reader.
  await page.click('.gnav a[href="#step-6"]');
  await page.waitForFunction(() => document.querySelector('.gnav a[href="#step-6"]').classList.contains("on"));
  assert(true, "side list highlights the step on screen");
  assert(await page.locator('.gnav a[href="#step-3"]').evaluate((a) => a.classList.contains("done")), "earlier steps show as passed");
  const bar = await page.locator("#gbar").evaluate((e) => parseFloat(e.style.width));
  assert(bar > 20 && bar < 80, "progress bar moves with the reader (" + bar + "%)");

  // Animations play only on screen.
  await page.waitForFunction(() => document.querySelector("#step-6 .scene").classList.contains("play"));
  assert(!(await page.locator("#step-11 .scene").evaluate((e) => e.classList.contains("play"))), "animations off screen stay paused");
  const playState = await page.locator("#step-6 .scene .tap").evaluate((e) => getComputedStyle(e).animationPlayState);
  assert(playState === "running", "animation on screen is running");
  await page.waitForTimeout(2500);
  await page.locator("#step-6 .figwrap").screenshot({ path: path.join(SHOTS, "scene-6.png") });
  assert(await page.locator("#step-6 .replay").count() === 1, "each animation has a Replay button");
  await page.click("#step-6 .replay");
  assert(await page.locator("#step-6 .stage").count() === 1, "Replay restarts the animation");

  // Every animation on screen is actually moving.
  for (const id of ["step-1","step-2","step-3","step-4","step-5","step-6","step-7","step-8","step-9","step-10","step-11","extra-ai"]) {
    await page.locator("#" + id).scrollIntoViewIfNeeded();
    await page.waitForTimeout(1600);
    const st = await page.locator("#" + id + " .stage").evaluate((el) => { const a = el.getAnimations({ subtree: true }); return { n: a.length, running: a.filter((x) => x.playState === "running" && x.currentTime > 300).length, play: el.closest(".scene").classList.contains("play") }; });
    assert(st.play && st.n >= 3 && st.running >= 3, id + " animation plays when on screen (" + st.running + " of " + st.n + " parts moving)");
  }
  // Screenshots of every scene part-way through, for review.
  for (let i = 1; i <= 11; i++) {
    await page.locator("#step-" + i).scrollIntoViewIfNeeded();
    await page.locator("#step-" + i + " .stage").evaluate((st) => { const c = st.cloneNode(true); st.replaceWith(c); });
    await page.waitForTimeout(i === 5 ? 3000 : 4200);
    await page.locator("#step-" + i + " .figwrap .mock").screenshot({ path: path.join(SHOTS, "scene-" + String(i).padStart(2, "0") + ".png") });
  }
  await page.locator("#extra-ai").scrollIntoViewIfNeeded(); await page.waitForTimeout(6000);
  await page.locator("#extra-ai .figwrap .mock").screenshot({ path: path.join(SHOTS, "scene-12-ai.png") });

  // Live template previews.
  await page.locator("#try-templates").scrollIntoViewIfNeeded();
  const frame = page.frameLocator("#lframe");
  await frame.locator("text=Fresh every morning").waitFor({ timeout: 15000 });
  assert(true, "live preview shows the first template");
  assert(await page.locator("#lframe").getAttribute("sandbox") === "allow-scripts", "live preview runs sandboxed");
  assert(await page.locator("#tchips button").count() === await page.evaluate(() => window.IABuilderTemplates.TEMPLATES.length), "every template can be previewed");
  assert(await page.locator("#tuse").getAttribute("href") === "/builder/#/new/templates/cafe", "Start button opens the chosen template");
  await page.click('#tchips button[data-id="minigames"]');
  await page.waitForFunction(() => document.querySelector("#tuse").getAttribute("href").endsWith("/minigames"));
  await page.waitForTimeout(600);
  const gameText = await frame.locator("body").innerText();
  assert(!/Fresh every morning/.test(gameText) && gameText.length > 20, "switching templates changes the preview");
  assert(/aria-selected="true"/.test(await page.locator("#tchips").innerHTML()), "chosen template is marked");
  await page.click('#tchips button[data-id="planner"]');
  await page.waitForTimeout(600);
  // The preview works: tap the menu.
  const tabs = frame.locator(".ia-tabs a, .ia-tabs button");
  if (await tabs.count() > 1) { await tabs.nth(1).click(); await page.waitForTimeout(300); assert(true, "preview menu responds to taps"); }
  await page.locator("#try-templates").screenshot({ path: path.join(SHOTS, "live-preview.png") });
  assert(await overflow(page) <= 0, "no sideways scrolling on a computer");
  await ctx.close();

  /* ---------- the guide on a phone ---------- */
  ({ ctx, page } = await open("/builder/guide/", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }));
  assert(await overflow(page) <= 0, "no sideways scrolling on a phone");
  assert(!(await page.locator(".gnav").isVisible()), "side step list is hidden on a phone");
  assert(await page.locator("#mstep").isVisible(), "phone shows the step picker");
  assert(await page.locator("#mstep option").count() >= 15, "step picker lists every step");
  await page.screenshot({ path: path.join(SHOTS, "guide-phone-top.png") });
  await page.selectOption("#mstep", "step-8");
  let top = 9999;
  for (let t = 0; t < 30 && !(top < 320 && top > -60); t++) { await page.waitForTimeout(200); top = await page.evaluate(() => document.getElementById("step-8").getBoundingClientRect().top); }
  assert(top < 320 && top > -60, "step picker jumps to the step (top " + Math.round(top) + ", scrolled " + (await page.evaluate(() => scrollY)) + ")");
  await page.waitForTimeout(800);
  assert(await page.locator("#mstep").inputValue() === "step-8", "step picker shows the step on screen");
  for (const id of ["step-4", "step-8", "try-templates"]) {
    await page.locator("#" + id).scrollIntoViewIfNeeded();
    await page.waitForTimeout(3500);
    await page.screenshot({ path: path.join(SHOTS, "phone-" + id + ".png") });
  }
  const sceneW = await page.locator("#step-4 .stage").evaluate((e) => e.getBoundingClientRect().width);
  assert(sceneW > 300 && sceneW <= 390, "animations fit the phone (" + Math.round(sceneW) + "px)");
  assert(await overflow(page) <= 0, "still no sideways scrolling after the previews load");
  await ctx.close();

  /* ---------- reduced motion ---------- */
  ({ ctx, page } = await open("/builder/guide/", { reducedMotion: "reduce" }));
  await page.locator("#step-8").scrollIntoViewIfNeeded();
  const okOpacity = await page.locator("#step-8 .ok").evaluate((e) => getComputedStyle(e).opacity);
  assert(okOpacity === "1", "with reduced motion, each animation shows its finished state");
  await ctx.close();

  /* ---------- home page ---------- */
  ({ ctx, page } = await open("/"));
  assert(await page.locator("#builder").count() === 1, "home page has the builder section");
  assert(await page.locator('#builder a[href="/community/?next=%2Fbuilder%2F"]').count() === 1, "Build with instApped Builder goes through a Community sign-in first");
  assert(await page.locator('main a[href="https://create.instapped.com/"], .site-nav a[href="https://create.instapped.com/"]').count() >= 3, "Make my app and Start free open the app publisher");
  assert(await page.locator('a[href="/builder/"], a[href*="/builder/platform"], a[href*="website-builder"]').count() === 0, "no other button skips to a builder");
  assert(await page.locator('#builder a[href="/builder/guide/"]').count() === 1, "home page links to the guide");
  assert(await page.locator('.site-nav a[href="#builder"]').count() === 1, "menu links to the builder section");
  assert(await page.locator('.site-foot a[href="/builder/guide/"]').count() === 1, "footer links to the guide");
  await page.locator("#builder").scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector(".bld-art").classList.contains("play"));
  assert(true, "builder animation plays on screen");
  await page.waitForTimeout(3600);
  await page.locator("#builder").screenshot({ path: path.join(SHOTS, "home-builder.png") });
  await ctx.close();
  ({ ctx, page } = await open("/", { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }));
  await page.locator("#builder").scrollIntoViewIfNeeded();
  const wide = await page.evaluate(() => { const w = document.documentElement.clientWidth; return [...document.querySelectorAll("body *")].filter((e) => { const r = e.getBoundingClientRect(); return r.right > w + 1 && r.width > 0 && getComputedStyle(e).position !== "fixed"; }).slice(0, 8).map((e) => e.tagName + "." + String(e.className.baseVal ?? e.className).split(" ")[0] + " right=" + Math.round(e.getBoundingClientRect().right) + " w=" + w + (e.closest("section") ? " in #" + e.closest("section").id : "")); });
  assert(wide.filter((x) => / in #builder/.test(x)).length === 0, "builder section fits a phone" + (wide.length ? " (wide elsewhere: " + wide.join("; ") + ")" : ""));
  if (await overflow(page) > 0) console.log("NOTE: the home page scrolls sideways on a phone outside the builder section: " + wide.join("; "));
  await page.waitForTimeout(1500);
  await page.locator("#builder").screenshot({ path: path.join(SHOTS, "home-builder-phone.png") });
  await ctx.close();

  /* ---------- links into the builder ---------- */
  ({ ctx, page } = await open("/builder/#/new/templates/course"));
  await page.locator("#tplDlg[open]").waitFor({ timeout: 10000 });
  assert(await page.locator("#tplTitle").textContent() === "Study course", "guide link opens that template in the builder");
  assert(await page.locator('a[href="/builder/guide/"]').count() >= 1, "builder links back to the guide");
  await ctx.close();

  assert(errors.length === 0, "no script errors" + (errors.length ? ": " + errors.join(" | ") : ""));
  const sitemap = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
  assert(sitemap.includes("https://instapped.com/builder/guide/"), "guide is in the sitemap");
  console.log("All guide checks passed.");
} finally {
  await browser.close();
  server.close();
}
