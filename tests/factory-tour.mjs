// The guided tour: offered to new people, replayed from Settings, and never touching the person's own project.
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const html = await readFile("factory/index.html", "utf8");
const server = createServer((q, s) => { s.writeHead(200, { "content-type": "text/html; charset=utf-8" }); s.end(html); });
await new Promise((r) => server.listen(4191, "127.0.0.1", r));
const BASE = "http://127.0.0.1:4191/", browser = await chromium.launch();
const assert = (c, m) => { if (!c) throw new Error("FAIL: " + m); console.log("PASS: " + m); };
const errors = [], posts = [];
const open = async (opts, { fresh = true, query = "" } = {}) => {
  const ctx = await browser.newContext(opts);
  // The tour leaves scripted browsers alone, so this one says it isn't.
  if (fresh) await ctx.addInitScript(() => Object.defineProperty(navigator, "webdriver", { get: () => false }));
  await ctx.route(/^https?:\/\/(?!127)/, (r) => { if (r.request().method() === "POST") posts.push(r.request().url()); return r.fulfill({ headers: { "access-control-allow-origin": "*", "content-type": "application/json" }, body: '{"ok":false}' }); });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(BASE + query);
  return page;
};
const PHONE = { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true };
const shown = (p) => p.locator("#tour").isVisible();
const title = (p) => p.locator("#trTitle").innerText();
const told = (p) => p.waitForFunction(() => !document.querySelector("#trNow").hidden && /next/.test(document.querySelector("#trNow b").textContent), null, { timeout: 30000 });
/** Goes to the end, checking at every stop that the part shown is on screen and the card doesn't hide it. */
async function walk(page, from) {
  const seen = [from];
  for (;;) {
    if (await page.locator("#trAgain").count()) await told(page);
    await page.waitForTimeout(450);
    const r = await page.evaluate(() => {
      const c = document.querySelector("#trCard").getBoundingClientRect(), h = document.querySelector("#trHole").getBoundingClientRect();
      const over = Math.max(0, Math.min(c.right, h.right) - Math.max(c.left, h.left)) * Math.max(0, Math.min(c.bottom, h.bottom) - Math.max(c.top, h.top));
      return { free: 1 - over / (h.width * h.height), h: h.height, fits: c.top >= 0 && c.left >= 0 && c.right <= innerWidth && c.bottom <= innerHeight && h.top >= 0 && h.bottom <= innerHeight };
    });
    if (!(r.fits && r.h > 20 && r.free > 0.45)) throw new Error("FAIL: " + seen.at(-1) + " isn't clearly visible " + JSON.stringify(r));
    if (await page.locator("#trNext").innerText() !== "Next") return seen;
    await page.click("#trNext"); seen.push(await title(page));
  }
}
try {
  // Someone new, on a phone.
  let page = await open(PHONE);
  await page.locator("#tour").waitFor();
  assert(await title(page) === "Welcome to instApped", "a new visitor is offered the tour");
  await page.click("#trNext");
  await page.click('[data-tp="android"]');
  const first = await title(page);
  await told(page);
  assert(await page.locator("#dropT").innerText() === "sunny-cafe.html" && await page.locator("#tp").getAttribute("data-s") === "app", "adding a file shows the file on the page and the app on the small phone");
  const box = await page.locator("#trHole").boundingBox();
  await page.mouse.click(box.x + 20, box.y + 20);
  await page.waitForFunction(() => document.querySelector("#trNow").hidden);
  assert(await page.locator("#dropT").innerText() !== "sunny-cafe.html", "tapping the lit-up part plays it again instead of pressing it");
  const android = await walk(page, first);
  assert(["Name your app", "Let customers reach you", "Check for problems", "Build it"].every((t) => android.includes(t)), "every step is shown in full on a phone: " + android.length + " stops");
  await page.click("#trNext"); await page.waitForTimeout(300);
  assert(!(await shown(page)) && await page.locator("#platPick").isVisible(), "it ends where they can make their own app");
  assert(await page.evaluate(() => !localStorage["castel.projects"] && S.name === "" && history.state.o === "") && !posts.some((u) => /\/build|\/upload/.test(u)), "nothing was saved and nothing was built");
  await page.reload(); await page.waitForTimeout(500);
  assert(!(await shown(page)), "it isn't offered twice");

  // Someone with a project, on a computer: the tour must give everything back.
  page = await open({ viewport: { width: 1366, height: 800 } }, { fresh: false, query: "?platform=ios" });
  assert(!(await shown(page)), "scripted browsers aren't interrupted");
  await page.setInputFiles("#srcFile", { name: "Mine.html", mimeType: "text/html", buffer: Buffer.from("<title>Mine</title><h1>Mine</h1>") });
  await page.waitForFunction(() => document.querySelector("#ptitle").textContent === "Mine");
  await page.click('#steps [data-i="3"]');
  await page.click('nav [data-view="settings"]');
  const before = await page.evaluate(() => [localStorage["castel.projects"], JSON.stringify(S), step, history.length]);
  await page.click("#tourGo");
  await page.click('[data-tp="ios"]');
  const iphone = await walk(page, await title(page));
  assert(iphone.includes("The quick way: Home Screen app") && !iphone.includes("Let customers reach you"), "iPhone gets its own stops");
  await page.keyboard.press("ArrowLeft"); await page.waitForTimeout(200);
  assert(await title(page) === "Everything stays in Projects" && await page.locator("#plist .pc").count() === 1 && /Sunny Cafe/.test(await page.locator("#plist").innerText()), "the sample stands in for the project list");
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  const after = await page.evaluate(() => [localStorage["castel.projects"], JSON.stringify(S), step, history.length]);
  assert(JSON.stringify(after.slice(0, 3)) === JSON.stringify(before.slice(0, 3)), "their project is exactly as it was");
  assert(await page.locator("#v-settings").isVisible() && !(await shown(page)), "Escape returns to Settings");
  await page.click('nav [data-view="projects"]');
  assert(/Mine/.test(await page.locator("#plist").innerText()) && !/Sunny/.test(await page.locator("#plist").innerText()), "Projects lists only their own app");
  const pc = await page.locator("#plist .pc").boundingBox();
  assert(pc.height < 160, "a project stays compact on a computer");

  // The phone's back button closes it.
  await page.click('nav [data-view="settings"]'); await page.click("#tourGo"); await page.click('[data-tp="android"]'); await page.waitForTimeout(300);
  await page.goBack({ waitUntil: "commit" }).catch(() => {}); await page.waitForTimeout(300);
  assert(!(await shown(page)) && await page.locator("#v-settings").isVisible() && await page.evaluate(() => S.name) === "Mine", "Back closes the tour and stays on the page");

  // The Google Play app, small phone and phone held sideways.
  for (const viewport of [{ width: 360, height: 640 }, { width: 800, height: 380 }]) {
    page = await open({ ...PHONE, viewport }, { query: "?edition=play-billing" });
    await page.click("#trNext");
    const stops = await walk(page, await title(page));
    assert(!stops.includes("Choose what you're building for") && !stops.some((t) => /iPhone/.test(t)), "the Play app's tour is Android only and fits " + viewport.width + "×" + viewport.height);
  }
  assert(!errors.length, "no script errors " + errors.join("; "));
} catch (e) { console.error(e.message); process.exitCode = 1; } finally { await browser.close(); server.closeAllConnections(); server.close(); }
