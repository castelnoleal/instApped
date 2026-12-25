// Publishing from the builder: the factory (create.instapped.com and the instApped app) opens
// ?handoff=CODE, fetches the app the builder sent, and has it ready to build. Expired codes say so.
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const html = await readFile("factory/index.html", "utf8");
const server = createServer((req, res) => { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(html); });
await new Promise((r) => server.listen(4187, "127.0.0.1", r));
const browser = await chromium.launch({ headless: true });
const assert = (c, m) => { if (!c) throw new Error("FAIL: " + m); console.log("PASS: " + m); };
const errors = [];
const GOOD = "A".repeat(16) + "b".repeat(16), ZIPC = "Z".repeat(32), OLD = "x".repeat(32);
const ICON = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
// A tiny real ZIP (index.html with "Zipped site") made once with Python's zipfile.
const ZIP = "UEsDBBQAAAAAAOWemV0pBAF6IwAAACMAAAAKAAAAaW5kZXguaHRtbDwhZG9jdHlwZSBodG1sPjxoMT5aaXBwZWQgc2l0ZTwvaDE+UEsBAhQDFAAAAAAA5Z6ZXSkEAXojAAAAIwAAAAoAAAAAAAAAAAAAAIABAAAAAGluZGV4Lmh0bWxQSwUGAAAAAAEAAQA4AAAASwAAAAAA";
const seen = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.route("https://api.instapped.com/**", (r) => r.fulfill({ status: 200, headers: { "access-control-allow-origin": "*", "content-type": "application/json" }, body: '{"ok":false}' }));
  await ctx.route("https://instapped.com/community/api/builder/handoff/**", (r) => {
    const code = r.request().url().split("/").pop(); seen.push(code);
    const h = { "access-control-allow-origin": "*", "content-type": "application/json" };
    if (code === GOOD) return r.fulfill({ status: 200, headers: h, body: JSON.stringify({ html: "<!doctype html><title>Harbor</title><h1>Fresh every morning</h1>", zip: "", app: { name: "Harbor Café", packageName: "com.harbor.cafe", versionName: "1.4.0", versionCode: 9, icon: ICON } }) });
    if (code === ZIPC) return r.fulfill({ status: 200, headers: h, body: JSON.stringify({ html: "", zip: ZIP, app: { name: "Lumen Shop", packageName: "com.lumen.shop", versionName: "2.0.0", versionCode: 3, icon: "" } }) });
    return r.fulfill({ status: 404, headers: h, body: JSON.stringify({ error: { message: "This link has expired. Send the app from the builder again." } }) });
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:4187/?handoff=" + GOOD);
  await page.waitForFunction(() => { try { return S && S.name === "Harbor Café" && S.html && /Fresh every morning/.test(S.html); } catch (e) { return false; } }, null, { timeout: 10000 });
  const st = await page.evaluate(() => ({ pkg: S.pkg, vname: S.vname, vcode: S.vcode, icon: !!S.icon, url: location.search, stype: S.stype }));
  assert(st.pkg === "com.harbor.cafe" && st.vname === "1.4.0" && st.vcode === 9, "app name, package and version come from the builder");
  assert(st.icon && st.stype === "file", "the icon and the app's HTML are in the project");
  assert(!/handoff/.test(st.url), "the one-time code is taken out of the address");
  assert(await page.locator("#v-create").evaluate((e) => e.classList.contains("on")), "the Create view is open, ready to build");
  await page.reload();
  await page.waitForTimeout(500);
  assert(seen.filter((c) => c === GOOD).length === 1, "reloading doesn't fetch the hand-off again");

  await page.goto("http://127.0.0.1:4187/?handoff=" + ZIPC);
  await page.waitForFunction(() => { try { return S && S.name === "Lumen Shop" && /\.zip$/i.test(S.fileName); } catch (e) { return false; } }, null, { timeout: 10000 });
  assert(true, "an imported site arrives as a ZIP project");

  await page.goto("http://127.0.0.1:4187/?handoff=" + OLD);
  await page.waitForFunction(() => /expired/.test(document.body.innerText), null, { timeout: 8000 });
  assert(true, "an old code says it has expired");
  await ctx.close();
} finally { await browser.close(); server.close(); }
if (errors.length) { console.error(errors); process.exit(1); }
console.log("FACTORY HANDOFF PASSED");
