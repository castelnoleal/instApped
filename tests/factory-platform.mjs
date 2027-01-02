// Android or iPhone on create.instapped.com: choosing, switching, the Home Screen app (PWA) ZIP and the IPA build.
import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { mkdtempSync, existsSync, readFileSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { tmpdir } from "node:os";

const html = await readFile("factory/index.html", "utf8");
const serve = (port, fn) => new Promise((r) => { const s = createServer(fn); s.listen(port, "127.0.0.1", () => r(s)); });
const server = await serve(4188, (q, s) => { s.writeHead(200, { "content-type": "text/html; charset=utf-8" }); s.end(html); });
const BASE = "http://127.0.0.1:4188/", ID = "11111111-2222-4333-8444-555555555555";
const browser = await chromium.launch();
const assert = (c, m) => { if (!c) throw new Error("FAIL: " + m); console.log("PASS: " + m); };
const errors = [], builds = [];
let site;
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
  await ctx.route("https://api.instapped.com/**", (r) => {
    const u = new URL(r.request().url()), h = { "access-control-allow-origin": "*", "content-type": "application/json" };
    if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: { ...h, "access-control-allow-headers": "*" } });
    if (u.pathname === "/build") { builds.push(r.request().postDataJSON()); return r.fulfill({ status: 202, headers: h, body: JSON.stringify({ ok: true, buildId: ID }) }); }
    if (u.pathname.startsWith("/build/")) return r.fulfill({ headers: h, body: JSON.stringify(builds.at(-1).platform === "ios" ? { status: "success", buildIpaUrl: "https://api.instapped.com/download/" + ID + "/ipa" } : { status: "success", buildApkUrl: "x", buildAabUrl: "y" }) });
    if (u.pathname.startsWith("/download/")) return r.fulfill({ headers: h, body: "file" });
    return r.fulfill({ headers: h, body: '{"ok":false}' });
  });
  await ctx.route("https://instapped.com/**", (r) => r.fulfill({ body: "<h1>Builder</h1>" }));
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(BASE);

  assert(await page.locator("#platPick").isVisible() && !(await page.locator("#steps").isVisible()), "a new visitor is asked Android or iPhone first, on this page");
  await page.click("#navBuilder");
  assert(page.url() === BASE && await page.locator("#toast.on").innerText() === "Choose Android or iPhone first.", "the builder waits until they have chosen");
  await page.click('#platPick [data-plat="android"]');
  const at = async (s) => page.locator(s).boundingBox();
  const head = await at(".chead"), steps = await at("#steps"), card = await at('.step.on .card');
  assert(card.x > steps.x + steps.width - 1 && Math.abs(card.y - steps.y) < 4 && steps.y >= head.y + head.height, "on a computer the steps and the card sit side by side, under the title");
  assert(await page.locator("[data-v=native]").isVisible(), "Android offers app projects");

  // Fill in an Android project, then switch.
  await page.setInputFiles("#srcFile", { name: "Shop.zip", mimeType: "application/zip", buffer: Buffer.from(execFileSync("python3", ["-c", `
import io,zipfile,sys
b=io.BytesIO();z=zipfile.ZipFile(b,"w")
z.writestr("shop/home.html","<!doctype html><html><head><title>Shop</title><link rel=stylesheet href=css/a.css></head><body><h1>$& Shop</h1><a href=sub/more.html>More</a></body></html>")
z.writestr("shop/sub/more.html","<h1>More</h1>");z.writestr("shop/css/a.css","h1{color:rgb(1, 2, 3)}");z.close();sys.stdout.buffer.write(b.getvalue())`])) });
  await page.waitForFunction(() => /Shop/.test(document.querySelector("#ptitle").textContent));
  await page.click('#platSw [data-plat="ios"]');
  assert(await page.locator("#ptitle").innerText() === "Shop" && await page.locator("#dropT").innerText() === "Shop.zip", "switching to iPhone keeps the name and the file");
  assert(!(await page.locator("[data-v=native]").isVisible()), "Android-only choices are hidden for iPhone");
  assert(/platform=ios/.test(page.url()), "the address remembers the platform");
  await page.click('#steps [data-i="1"]');
  assert(await page.locator(".step.on label", { hasText: "Bundle ID" }).isVisible() && !(await page.locator("#featCard").isVisible()), "details use iPhone words");

  // The Home Screen app.
  await page.click('#steps [data-i="6"]');
  const [zip] = await Promise.all([page.waitForEvent("download"), page.click("#pwaBtn")]);
  assert(zip.suggestedFilename() === "shop-home-screen.zip", "the Home Screen app downloads as a ZIP");
  const dir = mkdtempSync(join(tmpdir(), "pwa-")), file = join(dir, "a.zip"), root = join(dir, "site");
  await zip.saveAs(file);
  execFileSync("python3", ["-c", "import sys,zipfile;z=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None;z.extractall(sys.argv[2])", file, root]);
  for (const f of ["index.html", "home.html", "sub/more.html", "css/a.css", "manifest.webmanifest", "sw.js", "instapped-pwa.js", "app-icons/apple-touch-icon.png", "READ ME FIRST.txt"]) assert(existsSync(join(root, f)), "the ZIP has " + f);
  assert(readFileSync(join(root, "sub/more.html"), "utf8").includes('href="../manifest.webmanifest"'), "pages in folders point back to the top");
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webmanifest": "application/manifest+json", ".png": "image/png" };
  site = await serve(4189, async (q, s) => { let p = decodeURIComponent(new URL(q.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html"; try { const d = await readFile(join(root, normalize(p))); s.writeHead(200, { "content-type": types[extname(p)] || "text/plain" }); s.end(d); } catch { s.writeHead(404); s.end(); } });
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1" });
  const app = await phone.newPage();
  app.on("pageerror", (e) => errors.push("pwa: " + e.message));
  await app.goto("http://127.0.0.1:4189/");
  assert(await app.locator("h1").innerText() === "$& Shop", "the page itself is unchanged");
  assert(await app.locator("text=Add to Home Screen").isVisible(), "iPhone visitors see how to add it");
  const manifest = await app.evaluate(async () => (await fetch(document.querySelector("link[rel=manifest]").href)).json());
  assert(manifest.name === "Shop" && manifest.display === "standalone" && manifest.icons.length === 2, "the manifest makes it open like an app");
  await app.evaluate(() => navigator.serviceWorker.ready); await app.waitForTimeout(700);
  site.closeAllConnections(); await new Promise((r) => site.close(r));
  await app.reload();
  assert(await app.locator("h1").evaluate((e) => getComputedStyle(e).color) === "rgb(1, 2, 3)", "it opens without a connection, styles included");
  await app.goto("http://127.0.0.1:4189/sub/more.html");
  assert(await app.locator("h1").innerText() === "More", "so do its other pages");

  // Older iPhones get no service worker, and modern code is pointed out.
  await page.selectOption("[data-k=iosmin]", "7");
  const [old] = await Promise.all([page.waitForEvent("download"), page.click("#pwaBtn")]);
  await old.saveAs(file);
  assert(!execFileSync("python3", ["-c", "import sys,zipfile;print(zipfile.ZipFile(sys.argv[1]).namelist())", file]).toString().includes("'sw.js'"), "older iPhones get a version without a service worker");

  // The IPA.
  await page.click("#buildBtn");
  await page.locator("#ipa:visible").waitFor({ timeout: 20000 });
  assert(builds[0].platform === "ios" && builds[0].signing === false, "Build IPA asks the build service for an iPhone build");
  const [ipa] = await Promise.all([page.waitForEvent("download"), page.click("#ipa")]);
  assert(ipa.suggestedFilename() === "Shop.ipa", "the IPA downloads");
  await page.click('#platSw [data-plat="android"]');
  assert(!(await page.locator("#ipa").isVisible()) && await page.locator("#status").innerText() === "Draft", "the Android side keeps its own build status");
  await page.click("#buildBtn");
  await page.locator("#apk:visible").waitFor({ timeout: 20000 });
  assert(!("platform" in builds[1]) && builds[1].previousBuildId === "", "an Android build doesn't replace the iPhone one");
  await page.click('[data-view="projects"]');
  assert(await page.locator("#plist [data-a=ipa]").isVisible() && await page.locator("#plist [data-a=apk]").isVisible(), "Projects offers both downloads");

  // Website source: a kit to paste in.
  await page.click("#newProj");
  await page.click('#platPick [data-plat="ios"]');
  await page.click('[data-k=stype] [data-v=url]'); await page.fill("[data-k=url]", "example.com");
  await page.click('#steps [data-i="1"]'); await page.fill("[data-k=name]", "My Site");
  await page.click('#steps [data-i="6"]');
  const [kit] = await Promise.all([page.waitForEvent("download"), page.click("#pwaBtn")]);
  await kit.saveAs(file);
  const readme = execFileSync("python3", ["-c", "import sys,zipfile;print(zipfile.ZipFile(sys.argv[1]).read('READ ME FIRST.txt').decode())", file]).toString();
  assert(readme.includes('<link rel="manifest" href="/manifest.webmanifest">'), "a live website gets the lines to paste");

  // Old links and the Google Play app.
  await page.goto(BASE + "?platform=ios&new=1");
  assert(await page.locator("#pwaCard").count() === 1 && await page.locator("body.ios").count() === 1, "?platform=ios opens the iPhone side");
  const play = await (await browser.newContext()).newPage();
  await play.goto(BASE + "?edition=play-billing");
  assert(!(await play.locator("#platPick").isVisible()) && !(await play.locator("#platSw").isVisible()), "the Google Play app goes straight to Android");
} finally { await browser.close(); server.close(); site && site.close(); }
if (errors.length) { console.error(errors); process.exit(1); }
