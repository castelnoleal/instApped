// The factory's "Create an App" entry points send people to instapped.com/builder,
// and the existing Create flow is unchanged.
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const html = await readFile("factory/index.html", "utf8");
const server = createServer((req, res) => { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); res.end(html); });
await new Promise((r) => server.listen(4186, "127.0.0.1", r));
const browser = await chromium.launch({ headless: true });
const assert = (c, m) => { if (!c) throw new Error("FAIL: " + m); console.log("PASS: " + m); };
const errors = [];
try {
  for (const vp of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
    const ctx = await browser.newContext({ viewport: vp });
    await ctx.route("https://api.instapped.com/**", (r) => r.fulfill({ status: 200, headers: { "access-control-allow-origin": "*", "content-type": "application/json" }, body: '{"ok":false}' }));
    await ctx.route("https://instapped.com/builder/**", (r) => r.fulfill({ status: 200, headers: { "content-type": "text/html" }, body: "<title>Builder</title><h1>Create an app</h1>" }));
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("http://127.0.0.1:4186/?platform=android");
    await page.waitForTimeout(150);
    assert(await page.locator("#navBuilder").isVisible(), "App builder is in the menu at " + vp.width + "px");
    assert(await page.locator("#v-create").evaluate((e) => e.classList.contains("on")), "the Create view still opens first");
    assert(await page.locator("#srcFile").count() === 1 && await page.locator('[data-k=stype] [data-v=url]').count() === 1, "HTML/ZIP and website sources are still offered");
    await Promise.all([page.waitForURL("https://instapped.com/builder/?platform=android"), page.click("#navBuilder")]);
    assert(page.url() === "https://instapped.com/builder/?platform=android", "App builder goes to instapped.com/builder with the platform");
    await page.goto("http://127.0.0.1:4186/?platform=android");
    await Promise.all([page.waitForURL("https://instapped.com/builder/?platform=android"), page.click("#builderLink")]);
    assert(true, "the tip under the source choice goes there too");
    await ctx.close();
  }
} finally { await browser.close(); server.close(); }
if (errors.length) { console.error(errors); process.exit(1); }
