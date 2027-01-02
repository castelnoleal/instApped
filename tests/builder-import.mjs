// Browser test of bringing your own site into the builder (site/builder): import a ZIP made elsewhere,
// edit it live (select, type, drag in new pieces, reorder, free move, styles, pictures, pages, code),
// save it to the account with its own HTML intact, preview it with its scripts, export it, and build it.
// The build service is replaced by a stand-in. Run with:
// COMMUNITY_WORKER=../instApped-Community/worker/src/index.js node tests/builder-import.mjs
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { server, offlineMember } from "./builder-stack.mjs";

const PORT = 4393, BASE = "http://127.0.0.1:" + PORT;
await new Promise((r) => server.listen(PORT, "127.0.0.1", r));
let lastStep = "start", lastAt = Date.now(), watchPage = null;
const assert = (c, m) => { if (!c) throw new Error("FAIL: " + m); console.log("PASS: " + m); lastStep = m; lastAt = Date.now(); };
// A step that never returns (a busy page) fails the test with a screenshot instead of hanging the job.
const watchdog = setInterval(async () => {
  if (Date.now() - lastAt < 60000) return;
  clearInterval(watchdog);
  console.error("STUCK after: " + lastStep);
  try { if (watchPage) await Promise.race([watchPage.screenshot({ path: (process.env.SHOTS_DIR || "import-shots") + "/stuck.png" }), new Promise((r) => setTimeout(r, 8000))]); } catch (e) { console.error("no screenshot: " + e.message); }
  process.exit(1);
}, 5000);
const signup = async (email) => { const r = await fetch(BASE + "/community/api/auth/signup", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password: "password123", display_name: email.split("@")[0] }) }); return (await r.json()).session.access_token; };
const api = async (p, token, init = {}) => (await fetch(BASE + "/community/api/" + p, { ...init, headers: { authorization: "Bearer " + token, "content-type": "application/json", ...(init.headers || {}) } })).json();
const OWNER = await signup("maker@example.com");
const SHOTS = process.env.SHOTS_DIR || "import-shots";
fs.mkdirSync(SHOTS, { recursive: true });

// A small site made "in another app": a folder with two pages, a stylesheet, a script and pictures.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "iab-"));
const site = path.join(tmp, "my-shop");
fs.mkdirSync(path.join(site, "css"), { recursive: true }); fs.mkdirSync(path.join(site, "js")); fs.mkdirSync(path.join(site, "img"));
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
fs.writeFileSync(path.join(site, "index.html"), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lumen Shop</title>
<link rel="stylesheet" href="css/site.css">
</head>
<body>
<header class="top"><b class="brand">Lumen Shop</b><a href="about.html" id="aboutLink">About us</a></header>
<main id="main">
<h1 id="hello" onclick="hi()">Hello from my shop</h1>
<p id="p1">First paragraph of the shop.</p>
<p id="p2">Second paragraph, to move around.</p>
<img id="logo" src="img/logo.png" alt="Logo" width="80" height="80">
<div id="out"></div>
</main>
<script src="js/app.js"></script>
</body>
</html>
`);
fs.writeFileSync(path.join(site, "about.html"), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>About Lumen</title><link rel="stylesheet" href="css/site.css"></head>
<body><main><h1>About Lumen</h1><p>We make lamps.</p><a href="index.html">Back home</a></main></body></html>
`);
fs.writeFileSync(path.join(site, "css", "site.css"), "body{font-family:sans-serif;margin:0;background:#fafafa url(../img/bg.png)}\n.top{display:flex;justify-content:space-between;padding:12px;background:#222;color:#fff}\n.top a{color:#ffd166}\n");
fs.writeFileSync(path.join(site, "js", "app.js"), "(document.getElementById('out')||{}).textContent='SCRIPT RAN';function hi(){}\ntry{localStorage.setItem('k','v');(document.getElementById('out')||{}).textContent+=' + STORAGE OK'}catch(e){}\n");
fs.writeFileSync(path.join(site, "img", "logo.png"), PNG); fs.writeFileSync(path.join(site, "img", "bg.png"), PNG);
const ZIP = path.join(tmp, "my-shop.zip");
execFileSync("python3", ["-c", "import sys,zipfile,os\nz=zipfile.ZipFile(sys.argv[1],'w',zipfile.ZIP_DEFLATED)\nfor r,d,f in os.walk(sys.argv[2]):\n  for n in f:\n    p=os.path.join(r,n); z.write(p, os.path.relpath(p, os.path.dirname(sys.argv[2])))\nz.writestr('__MACOSX/._index.html','junk')\nz.close()", ZIP, site]);
const zipList = (b64OrBuf) => { const f = path.join(tmp, "check-" + Math.random().toString(36).slice(2) + ".zip"); fs.writeFileSync(f, typeof b64OrBuf === "string" ? Buffer.from(b64OrBuf, "base64") : b64OrBuf); return JSON.parse(execFileSync("python3", ["-c", "import sys,zipfile,json\nz=zipfile.ZipFile(sys.argv[1])\nassert z.testzip() is None\nprint(json.dumps({n:z.read(n).decode('utf8','replace') for n in z.namelist()}))", f]).toString()); };

const BUILD_ID = "22222222-3333-4444-8555-666666666666";
const buildPosts = [];
const browser = await chromium.launch();
const errors = [];
async function newCtx(token, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 }, acceptDownloads: true, ...opts });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, body: "" }));
  await ctx.route("https://api.instapped.com/**", async (route) => {
    const u = new URL(route.request().url()), h = { "access-control-allow-origin": "*", "content-type": "application/json" };
    if (u.pathname === "/build" && route.request().method() === "POST") { buildPosts.push(JSON.parse(route.request().postData())); return route.fulfill({ status: 202, headers: h, body: JSON.stringify({ ok: true, buildId: BUILD_ID, status: "queued" }) }); }
    if (u.pathname.startsWith("/build/")) return route.fulfill({ status: 200, headers: h, body: JSON.stringify({ status: "success" }) });
    if (u.pathname === "/license/verify") return route.fulfill({ status: 200, headers: h, body: JSON.stringify({ ok: true, valid: false, plan: "free" }) });
    return route.fulfill({ status: 404, headers: h, body: "{}" });
  });
  // The edited site must not reach the web from the editor.
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|Content Security Policy|Blocked script execution/.test(m.text())) errors.push("console: " + m.text()); });
  page.setDefaultTimeout(20000);
  watchPage = page;
  if (!token) await offlineMember(page);
  await page.goto(BASE + "/builder/" + (token ? "guide/" : ""));
  if (token) { await page.evaluate((t) => localStorage.setItem("ic_session", t), token); await page.goto(BASE + "/builder/"); }
  return { ctx, page };
}
const ed = (page) => page.frameLocator("#hcanvas");
async function frameBox(page, sel) {
  const fb = await page.locator("#hcanvas").boundingBox();
  const r = await page.locator("#hcanvas").evaluate((f, s) => { const e = f.contentDocument.querySelector(s); const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; }, sel);
  const k = Number(await page.locator("#hcanvas").getAttribute("data-scale")) || 1; // the page may be drawn smaller than it is
  return { x: fb.x + r.x * k, y: fb.y + r.y * k, w: r.w * k, h: r.h * k };
}
const pageHtml = (page) => page.evaluate(() => window.__iabTest && window.__iabTest());
const saved = async (page) => { await page.waitForFunction(() => /Saved to your account/.test(document.querySelector("#saveSt").textContent), null, { timeout: 15000 }); };

try {
  const { page } = await newCtx(OWNER);
  await page.waitForSelector("text=No projects in your account yet");
  assert(await page.locator("[data-start=import]").isVisible(), "start screen offers Bring your own site");

  /* ---------- import a ZIP ---------- */
  await page.setInputFiles("#siteFile", ZIP);
  await page.waitForFunction(() => /#\/p\/prj_/.test(location.hash), null, { timeout: 15000 });
  const pid = (await page.evaluate(() => location.hash)).split("/").pop();
  await page.locator("#webWrap:not([hidden])").waitFor();
  await page.click("#layoutMode"); // the still page, for rearranging
  await ed(page).locator("#hello").waitFor();
  assert(await page.locator("#phoneWrap").isHidden(), "imported sites use the live page editor, not the block phone");
  assert(await page.locator("#hcanvas").getAttribute("sandbox") === "allow-same-origin", "editing frame can't run scripts");
  assert(await page.locator("#edName").inputValue() === "Lumen Shop", "project is named from the page title");
  assert((await page.locator("#pageSel option").allInnerTexts()).join("|") === "Lumen Shop|About Lumen", "both pages were found, main page first");
  assert(await ed(page).locator("#out").innerText() === "", "the site's own scripts are paused in the editor");
  const bg = await page.locator("#hcanvas").evaluate((f) => f.contentWindow.getComputedStyle(f.contentDocument.body).backgroundImage);
  assert(/blob:/.test(bg), "stylesheet and its background picture load from the project files");
  const logoOk = await page.locator("#hcanvas").evaluate((f) => { const i = f.contentDocument.getElementById("logo"); return i.complete && i.naturalWidth === 1; });
  assert(logoOk, "pictures from the ZIP show in the editor");
  let stored = await api("builder/projects/" + pid, OWNER);
  assert(stored.project.kind === "html" && Object.keys(stored.project.files).sort().join(",") === "about.html,css/site.css,img/bg.png,img/logo.png,index.html,js/app.js", "the account keeps every file of the site (folder name and __MACOSX removed)");
  const list = await api("builder/projects", OWNER);
  assert(list.projects[0].kind === "html", "the dashboard knows it's an imported site");

  /* ---------- select and edit text ---------- */
  await ed(page).locator("#hello").click();
  await page.locator("#panel h3", { hasText: "Heading" }).waitFor();
  assert(true, "clicking a heading selects it and opens its settings");
  assert(await ed(page).locator("[data-iab-ui] [data-act=del]").isVisible(), "a toolbar appears on the selected part");
  await page.fill("#hText", "Welcome to Lumen");
  assert(await ed(page).locator("#hello").innerText() === "Welcome to Lumen", "typing in the panel changes the page live");
  await ed(page).locator("#p1").dblclick();
  await page.keyboard.press("End");
  await page.keyboard.type(" Typed on the page.");
  await page.keyboard.press("Escape");
  assert(/Typed on the page\.$/.test(await ed(page).locator("#p1").innerText()), "double-click lets people type over text right on the page");
  await page.screenshot({ path: SHOTS + "/1-select.png" });

  /* ---------- styles ---------- */
  await ed(page).locator("#p2").click();
  await page.locator("#hSize").fill("26");
  await page.locator("#hSize").dispatchEvent("input");
  assert(await ed(page).locator("#p2").evaluate((e) => e.style.fontSize) === "26px", "text size slider changes the selected part");
  await page.click("[data-align=center]");
  assert(await ed(page).locator("#p2").evaluate((e) => e.style.textAlign) === "center", "alignment buttons work");

  /* ---------- drag a new button onto the page ---------- */
  await page.click("[data-tab=add]");
  const src = await page.locator("[data-snip=button]").boundingBox();
  const tgt = await frameBox(page, "#p1");
  await page.mouse.move(src.x + 20, src.y + 15); await page.mouse.down();
  await page.mouse.move(src.x + 80, src.y + 40, { steps: 4 });
  await page.mouse.move(tgt.x + tgt.w / 2, tgt.y + tgt.h - 3, { steps: 8 });
  assert(await ed(page).locator("[data-iab-ui] [data-k=line]").evaluate((l) => l.style.display === "block"), "a gold line shows where it will land");
  await page.screenshot({ path: SHOTS + "/2-drag.png" });
  await page.mouse.up();
  const after = await page.locator("#hcanvas").evaluate((f) => { const p1 = f.contentDocument.getElementById("p1"); const n = p1.nextElementSibling; return n && n.tagName === "A" && n.textContent; });
  assert(after === "Tap me", "dropping a Button puts it right where the line showed");
  await page.locator("#panel h3", { hasText: "Link" }).waitFor();
  await page.fill("#hText", "Order now");
  await page.selectOption("#hHrefPage", { label: "About Lumen" });
  assert(await ed(page).locator("a:has-text('Order now')").getAttribute("href") === "about.html", "the new button links to another page of the site");

  // Tap to add a feature: a contact form goes after the selected part.
  await page.click("[data-tab=add]");
  await page.click("[data-snip=whatsapp]");
  assert(await ed(page).locator("a[href^='https://wa.me/']").count() === 1, "tapping a piece adds it (WhatsApp button)");
  await page.click("[data-tab=add]");
  await page.click("[data-snip=form]");
  assert(await ed(page).locator("form input[name=email]").count() === 1, "a contact form can be added");

  /* ---------- reorder by dragging a selected part ---------- */
  await page.click("[data-dev=desktop]");
  await page.waitForFunction(() => parseFloat(document.getElementById("hcanvas").style.width) >= 1180, null, { timeout: 5000 }).catch(() => {});
  assert(await page.locator("#hcanvas").evaluate((e) => parseFloat(e.style.width) >= 1180), "the computer size lays the page out at a computer's width (" + await page.locator("#webDev").evaluate((e) => Math.round(e.getBoundingClientRect().width)) + "px)");
  await page.locator("#hcanvas").evaluate((f) => f.contentWindow.scrollTo(0, 0));
  await page.waitForTimeout(400);
  await ed(page).locator("#p2").click();
  const p2 = await frameBox(page, "#p2"), h1 = await frameBox(page, "#hello");
  lastStep = "reorder drag starting"; console.log("reorder from", JSON.stringify(p2), "to", JSON.stringify(h1));
  await page.locator("#hcanvas").evaluate((f) => { const c = window.__ev = {}; ["pointerdown", "pointermove", "pointerup", "mousemove", "mouseup"].forEach((t) => f.contentDocument.addEventListener(t, () => { c[t] = (c[t] || 0) + 1; }, true)); });
  await page.mouse.move(p2.x + 30, p2.y + p2.h / 2); await page.mouse.down();
  await page.mouse.move(p2.x + 40, p2.y - 20, { steps: 4 });
  await page.mouse.move(h1.x + 40, h1.y + 4, { steps: 10 });
  await page.mouse.up();
  const order = await page.locator("#hcanvas").evaluate((f) => Array.from(f.contentDocument.getElementById("main").children).map((c) => c.id || c.tagName).slice(0, 3).join(","));
  console.log("events in the page while dragging:", JSON.stringify(await page.evaluate(() => window.__ev)), "editor dragging:", await page.evaluate(() => IABuilderHtmlEditor.current.dragging), "selected:", await page.evaluate(() => IABuilderHtmlEditor.current.sel && IABuilderHtmlEditor.current.sel.id), "drag:", JSON.stringify(await page.evaluate(() => IABuilderHtmlEditor.current.dbg)), "frame:", JSON.stringify(await page.locator("#hcanvas").boundingBox()));
  assert(order.startsWith("p2,hello"), "dragging a part moves it above the heading (" + order + ")");

  /* ---------- free move ---------- */
  await page.click("[data-mode=free]");
  await ed(page).locator("#logo").scrollIntoViewIfNeeded();
  await ed(page).locator("#logo").click();
  const lg = await frameBox(page, "#logo");
  await page.mouse.move(lg.x + 20, lg.y + 20); await page.mouse.down();
  await page.mouse.move(lg.x + 60, lg.y + 40, { steps: 5 }); await page.mouse.move(lg.x + 120, lg.y + 70, { steps: 5 });
  await page.mouse.up();
  const pos = await ed(page).locator("#logo").evaluate((e) => [e.style.position, parseInt(e.style.left), parseInt(e.style.top)]);
  assert(pos[0] === "relative" && pos[1] >= 90 && pos[2] >= 40, "free move places the picture anywhere (" + pos.join(",") + ")");
  await page.keyboard.press("ArrowRight");
  assert(parseInt(await ed(page).locator("#logo").evaluate((e) => e.style.left)) === pos[1] + 1, "arrow keys nudge it");
  await page.click("[data-mode=flow]");

  /* ---------- toolbar: duplicate, delete, undo ---------- */
  await ed(page).locator("#p1").click();
  await ed(page).locator("[data-iab-ui] [data-act=dup]").dispatchEvent("pointerdown");
  assert(await ed(page).locator("#p1-copy").count() === 1, "toolbar duplicates");
  await ed(page).locator("[data-iab-ui] [data-act=del]").dispatchEvent("pointerdown");
  assert(await ed(page).locator("#p1-copy").count() === 0, "toolbar deletes");
  await page.click("#undoBtn");
  await ed(page).locator("#p1-copy").waitFor();
  assert(true, "undo brings it back");
  await page.click("#redoBtn");
  await page.waitForFunction(() => !document.querySelector("#hcanvas").contentDocument.getElementById("p1-copy"));
  assert(true, "redo removes it again");

  /* ---------- saved HTML is the site's own ---------- */
  await saved(page);
  stored = await api("builder/projects/" + pid, OWNER);
  const html = stored.project.files["index.html"].text;
  assert(/Welcome to Lumen/.test(html) && /Typed on the page\./.test(html) && /Order now/.test(html), "text edits are saved");
  assert(/<script src="js\/app\.js"><\/script>/.test(html) && /onclick="hi\(\)"/.test(html), "the site's scripts and handlers are kept exactly");
  assert(/<link rel="stylesheet" href="css\/site\.css">/.test(html) && /src="img\/logo\.png"/.test(html), "links to the site's own files are kept (no inlined copies)");
  assert(!/data-iab|blob:|text\/x-iab-off|Content-Security-Policy|contenteditable/.test(html), "no editor leftovers in the saved page");
  assert(html.indexOf('id="p2"') < html.indexOf('id="hello"'), "the new order is saved");
  assert(/position: relative/.test(html), "the free move is saved");

  /* ---------- pages ---------- */
  await page.click("[data-tab=pages]");
  await page.click("#hpAdd");
  await page.fill("#npName", "Contact");
  await page.click("#askFoot .btn.primary");
  await ed(page).locator("h1", { hasText: "Contact" }).waitFor();
  assert(await ed(page).locator(".top .brand").count() === 1, "a new page starts as a copy, so it keeps the site's header and look");
  await page.selectOption("#pageSel", "about.html");
  await ed(page).locator("text=We make lamps.").waitFor();
  assert(true, "switching pages opens the other page for editing");

  /* ---------- code ---------- */
  await page.click("[data-tab=code]");
  await page.locator("#codePane:not([hidden]) textarea").waitFor();
  const cpBox = await page.locator("#codePane").boundingBox(), stBox = await page.locator("#stage").boundingBox();
  assert(cpBox.x < stBox.x && await page.locator("#panel").isHidden(), "the code takes the left side and the page stays on the right");
  await page.selectOption("#cpFileSel", "css/site.css");
  await page.waitForFunction(() => /font-family/.test(document.querySelector("#cpBody textarea").value));
  const css = await page.inputValue("#cpBody textarea");
  await page.fill("#cpBody textarea", css + "h1{color:rgb(200, 30, 30)}\n");
  await page.waitForFunction(() => { const d = document.querySelector("#hcanvas").contentDocument; const h = d && d.querySelector("h1"); return h && getComputedStyle(h).color === "rgb(200, 30, 30)"; });
  assert(true, "editing the stylesheet in the code updates the page");
  await page.waitForTimeout(400);
  await page.click("#undoBtn");
  await page.waitForFunction(() => { const d = document.querySelector("#hcanvas").contentDocument; const h = d && d.querySelector("h1"); return h && getComputedStyle(h).color !== "rgb(200, 30, 30)"; });
  assert(!/rgb\(200, 30, 30\)/.test(await page.inputValue("#cpBody textarea")) && await page.inputValue("#cpFileSel") === "css/site.css", "Undo takes back a stylesheet edit and shows the stylesheet");
  await page.locator("#cpBody .cv-band:not([hidden])").waitFor();
  await page.click("#redoBtn");
  await page.waitForFunction(() => { const d = document.querySelector("#hcanvas").contentDocument; const h = d && d.querySelector("h1"); return h && getComputedStyle(h).color === "rgb(200, 30, 30)"; });
  assert(/rgb\(200, 30, 30\)/.test(await page.inputValue("#cpBody textarea")), "Redo puts the stylesheet edit back");
  await ed(page).locator("h1").click();
  await page.waitForFunction(() => { const m = document.querySelector("#cpBody .cv-sel"); return m && /<h1/.test(m.textContent); });
  assert(await page.inputValue("#cpFileSel") === "about.html", "clicking a part of the page brings the code back to that page");
  const copied = await page.evaluate(() => { const ta = document.querySelector("#cpBody textarea"); ta.focus(); ta.setSelectionRange(0, ta.value.length); const dt = new DataTransfer(); ta.dispatchEvent(new ClipboardEvent("copy", { clipboardData: dt, bubbles: true, cancelable: true })); return dt.getData("text/plain"); });
  assert(/<script data-instapped-mark>/.test(copied) && copied.indexOf("data-instapped-mark") < copied.lastIndexOf("</body>"), "code copied on the free plan carries the made with instApped mark");

  /* ---------- pictures ---------- */
  await ed(page).locator("h1").click();
  await page.click("[data-tab=add]");
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.click("#hAddPic")]);
  await chooser.setFiles({ name: "photo.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFklEQVR42mP8z8DwnwEJMDGgASYGBgDZgQIB2zL/PQAAAABJRU5ErkJggg==", "base64") });
  await page.waitForFunction(() => { const d = document.querySelector("#hcanvas").contentDocument; return d && d.querySelector("img[src^='blob:']"); });
  await saved(page);
  stored = await api("builder/projects/" + pid, OWNER);
  const pic = Object.keys(stored.project.files).find((k) => /^assets\/picture-/.test(k));
  assert(pic && /src="assets\/picture-[^"]+\.png"/.test(stored.project.files["about.html"].text), "an uploaded picture becomes a file of the site and the page points to it");

  /* ---------- preview runs the site ---------- */
  await page.selectOption("#pageSel", "index.html");
  await page.click("#previewBtn");
  await page.frameLocator("#prevFrame").locator("#out").waitFor();
  await page.waitForFunction(() => true);
  const outTxt = await page.frameLocator("#prevFrame").locator("#out").innerText();
  assert(/SCRIPT RAN/.test(outTxt) && /STORAGE OK/.test(outTxt), "Preview runs the site's scripts (with storage) (" + outTxt + ")");
  assert(/allow-scripts/.test(await page.locator("#prevFrame").getAttribute("sandbox")) && !/allow-same-origin/.test(await page.locator("#prevFrame").getAttribute("sandbox")), "preview stays sandboxed away from the account");
  await page.frameLocator("#prevFrame").locator("#aboutLink").click();
  await page.frameLocator("#prevFrame").locator("text=We make lamps.").waitFor();
  assert(true, "links between pages work in Preview");
  await page.screenshot({ path: SHOTS + "/3-preview.png" });
  await page.click("#prevDlg [data-close]");

  /* ---------- export ---------- */
  await page.click("[data-tab=versions]");
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#exZip")]);
  const zipFile = path.join(tmp, "out.zip"); await dl.saveAs(zipFile);
  const z = zipList(fs.readFileSync(zipFile));
  assert(["index.html", "about.html", "contact.html", "css/site.css", "js/app.js", "img/logo.png"].every((n) => n in z), "Site as ZIP has every page and file");
  assert(/Welcome to Lumen/.test(z["index.html"]), "the ZIP has the edited page");
  assert(/<script data-instapped-mark>/.test(z["index.html"]) && /<script data-instapped-mark>/.test(z["about.html"]) && !/instapped-mark/.test(z["css/site.css"]), "on the free plan every page in the ZIP carries the mark");
  const [dl2] = await Promise.all([page.waitForEvent("download"), page.click("#exOne")]);
  const one = fs.readFileSync(await dl2.path(), "utf8");
  assert(/data:image\/png;base64/.test(one) && /SCRIPT RAN/.test(one) && /font-family:sans-serif/.test(one), "single HTML file has its styles, script and pictures inside");
  assert((one.match(/<script data-instapped-mark>/g) || []).length === 1, "the single HTML file carries the mark once");

  /* ---------- the instApped connector: Claude or ChatGPT works on the project ---------- */
  await saved(page).catch(() => {});
  await page.click("[data-tab=ai]");
  assert(/\/community\/mcp$/.test(await page.inputValue("#cnUrl")), "the AI tab shows the connector address for Claude and ChatGPT");
  const SB = BASE + "/community";
  const reg = await (await fetch(SB + "/oauth/register", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ client_name: "Claude", redirect_uris: ["https://client.test/cb"] }) })).json();
  const { createHash } = await import("node:crypto");
  const ver = "verifier-".repeat(6), chal = createHash("sha256").update(ver).digest("base64url");
  const consent = await page.context().newPage();
  let landed = "";
  await consent.route("https://client.test/**", (r) => { landed = r.request().url(); return r.fulfill({ status: 200, body: "ok" }); });
  await consent.goto(SB + "/oauth/authorize?" + new URLSearchParams({ response_type: "code", client_id: reg.client_id, redirect_uri: "https://client.test/cb", code_challenge: chal, code_challenge_method: "S256", state: "s1" }));
  await consent.locator("#who", { hasText: "Signed in as" }).waitFor();
  assert(/Connect Claude to instApped\?/.test(await consent.locator("h1").textContent()), "the person sees which app asks to connect, on instApped's own page");
  await consent.click("#ok");
  await consent.waitForURL(/client\.test\/cb/);
  const code = new URL(landed).searchParams.get("code");
  assert(code && new URL(landed).searchParams.get("state") === "s1", "allowing it sends the app back with a sign-in code");
  await consent.close();
  const tok = await (await fetch(SB + "/oauth/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: "https://client.test/cb", client_id: reg.client_id, code_verifier: ver }) })).json();
  const mcp = async (method, params) => (await (await fetch(SB + "/mcp", { method: "POST", headers: { "content-type": "application/json", authorization: "Bearer " + tok.access_token }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) })).json()).result;
  const got = await mcp("tools/call", { name: "edit_file", arguments: { project_id: pid, path: "index.html", old_text: "Welcome to Lumen", new_text: "Welcome to Lumen, from Claude" } });
  assert(!got.isError, "Claude changes the page through the connector: " + got.content[0].text);
  await ed(page).locator("text=from Claude").waitFor({ timeout: 15000 });
  assert(true, "the change shows in the open builder by itself");
  await page.locator(".toast", { hasText: "via Claude" }).first().waitFor({ timeout: 5000 }).catch(() => {});

  /* ---------- versions ---------- */
  await page.click("[data-tab=versions]");
  await page.fill("#verLabel", "Before launch");
  await page.click("#verSave");
  await page.locator("#verList [data-ver]").first().waitFor();
  assert(true, "a version of an imported site can be saved");

  /* ---------- build ---------- */
  await page.click("#buildBtn");
  await page.locator("#bGo").waitFor();
  assert(!(await page.locator("#bGo").isDisabled()), "imported site passes the build checks");
  await page.click("#bGo");
  await page.locator("text=Test APK ready").waitFor({ timeout: 20000 });
  const req = buildPosts[buildPosts.length - 1];
  assert(req.sourceFileName === "site.zip" && req.appName === "Lumen Shop", "the build sends the whole site as a ZIP");
  const bz = zipList(req.sourceBase64);
  assert(/Welcome to Lumen/.test(bz["index.html"]) && "js/app.js" in bz && "img/logo.png" in bz, "the built ZIP has the edited pages and files");
  await page.click("#buildDlg [data-close]");

  /* ---------- share ---------- */
  await page.click("[data-tab=share]");
  await page.locator("#shEmail").waitFor();
  assert(true, "imported sites can be shared like any project");

  /* ---------- dashboard ---------- */
  await page.click("#edBack");
  await page.locator(".pcard", { hasText: "Lumen Shop" }).waitFor();
  assert(/Imported/.test(await page.locator(".pcard", { hasText: "Lumen Shop" }).innerText()), "the dashboard marks imported sites");

  /* ---------- signed out: import a single HTML file by dropping it ---------- */
  const guest = await newCtx(null);
  await guest.page.waitForSelector("text=Sign in to see your projects");
  await guest.page.evaluate(() => {
    const dt = new DataTransfer();
    dt.items.add(new File(["<!doctype html><title>Dropped page</title><h1>Dropped in</h1>"], "dropped.html", { type: "text/html" }));
    const home = document.getElementById("v-home");
    home.dispatchEvent(new DragEvent("dragenter", { dataTransfer: dt, bubbles: true }));
    home.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, bubbles: true }));
  });
  await guest.page.waitForFunction(() => /#\/local\//.test(location.hash));
  await guest.page.click("#layoutMode");
  await guest.page.frameLocator("#hcanvas").locator("text=Dropped in").waitFor();
  assert(true, "dropping an HTML file imports it, even when the account can't be reached (saved on the device)");

  /* ---------- phone layout ---------- */
  const phone = await newCtx(OWNER, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await phone.page.goto(BASE + "/builder/#/p/" + pid);
  await phone.page.locator("#rail [data-tab=edit]").waitFor();
  await phone.page.click("#phoneToggle");
  await phone.page.click("#layoutMode");
  await phone.page.frameLocator("#hcanvas").locator("text=Welcome to Lumen").waitFor();
  await phone.page.frameLocator("#hcanvas").locator("text=Welcome to Lumen").click();
  await phone.page.locator("#panel h3", { hasText: "Heading" }).waitFor();
  assert(true, "on a phone, tapping the page selects and opens settings");
  await phone.page.screenshot({ path: SHOTS + "/4-phone.png" });

  assert(!errors.length, "no errors in the page (" + errors.join(" | ") + ")");
  console.log("ALL IMPORT TESTS PASSED");
  clearInterval(watchdog);
} catch (e) {
  console.error(e.message);
  console.error("errors:", errors.join("\n"));
  process.exitCode = 1;
  try { await watchPage.screenshot({ path: SHOTS + "/failed.png" }); } catch (x) {}
  clearInterval(watchdog);
} finally {
  await browser.close();
  server.close();
}
