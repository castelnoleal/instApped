// Browser test of the builder's help tutorial, Pro extras, the code view and the template preview size.
// Run with: COMMUNITY_WORKER=../instApped-Community/worker/src/index.js node tests/builder-help.mjs
import { chromium } from "playwright";
import fs from "node:fs";
import { server, member } from "./builder-stack.mjs";

const PORT = 4395, BASE = "http://127.0.0.1:" + PORT;
await new Promise((r) => server.listen(PORT, "127.0.0.1", r));
const SHOTS = process.env.SHOTS_DIR || "help-shots";
fs.mkdirSync(SHOTS, { recursive: true });
let lastStep = "start", lastAt = Date.now(), watchPage = null;
const assert = (c, m) => { if (!c) throw new Error("FAIL: " + m); console.log("PASS: " + m); lastStep = m; lastAt = Date.now(); };
const watchdog = setInterval(async () => {
  if (Date.now() - lastAt < 60000) return;
  clearInterval(watchdog); console.error("STUCK after: " + lastStep);
  try { if (watchPage) await Promise.race([watchPage.screenshot({ path: SHOTS + "/stuck.png" }), new Promise((r) => setTimeout(r, 8000))]); } catch (e) {}
  process.exit(1);
}, 5000);

const browser = await chromium.launch();
const errors = [];
let proKey = "";
async function newCtx(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 }, ...opts });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, body: "" }));
  await ctx.route("https://api.instapped.com/**", async (route) => {
    const u = new URL(route.request().url()), h = { "access-control-allow-origin": "*", "content-type": "application/json" };
    if (u.pathname === "/license/verify") { const b = JSON.parse(route.request().postData() || "{}"); const ok = b.key === "PRO-TEST-KEY"; return route.fulfill({ status: 200, headers: h, body: JSON.stringify(ok ? { ok: true, valid: true, plan: "pro", name: "Pro" } : { ok: true, valid: false, plan: "free" }) }); }
    return route.fulfill({ status: 404, headers: h, body: "{}" });
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|Content Security Policy|Blocked script execution/.test(m.text())) errors.push("console: " + m.text()); });
  await page.addInitScript((t) => { try { if (!localStorage.getItem("ic_session")) localStorage.setItem("ic_session", t); } catch {} }, await member(BASE, "help" + Math.random().toString(36).slice(2) + "@example.com"));
  page.setDefaultTimeout(20000);
  watchPage = page;
  return { ctx, page };
}
const pasteCode = (page, from, to) => page.evaluate(([a, b]) => { const ta = document.querySelector("#cpBody textarea"); const i = ta.value.indexOf(a); if (i < 0) return false; ta.focus(); ta.setSelectionRange(i, i + a.length); ta.dispatchEvent(new Event("paste", { bubbles: true })); document.execCommand("insertText", false, b); return true; }, [from, to]);
const typeCode = (page, from, to) => page.evaluate(([a, b]) => { const ta = document.querySelector("#cpBody textarea"); const i = ta.value.indexOf(a); if (i < 0) return false; ta.focus(); ta.setSelectionRange(i, i + a.length); document.execCommand("insertText", false, b); return true; }, [from, to]);

try {
  const { page } = await newCtx();
  await page.goto(BASE + "/builder/");

  /* ---------- help on the home screen ---------- */
  await page.locator("#helpFab").waitFor();
  assert(await page.locator("#helpFab").isVisible(), "a Help button shows on the builder's home screen");
  await page.click("#helpFab");
  await page.locator("#helpSheet .hcard").first().waitFor();
  const cards = await page.locator("#helpSheet .hcard").count();
  assert(cards >= 8, "help lists the guides, free and Pro (" + cards + ")");
  assert(await page.locator("#helpSheet .hcard.sug").count() === 1, "one guide is suggested for the current screen");
  await page.locator("#helpSheet .hcard", { hasText: "Getting started" }).click();
  await page.locator("#helpSheet .hstage .hsc").waitFor();
  assert(await page.locator("#helpSheet .hstep h3").textContent() === "Choose how to start", "a guide opens on its first step with an animation");
  const anim = await page.locator("#helpSheet .hsc .hf").evaluate((e) => getComputedStyle(e).animationName);
  assert(anim && anim !== "none", "the step's animation runs (" + anim + ")");
  await page.click("#hShow");
  await page.locator("#helpSpot .hs-hole").waitFor();
  assert(true, "Show me points at the real start buttons");
  await page.screenshot({ path: SHOTS + "/1-help-spot.png" });
  await page.click("#helpSpot .hs-tip button");
  await page.click("#hNext");
  assert(/Browse templates/.test(await page.locator("#helpSheet .hstep h3").textContent()), "Next moves to the next step");
  await page.click("#hBack");
  await page.fill("#hQ", "picture");
  await page.locator("#helpSheet .hhit").first().waitFor();
  assert(await page.locator("#helpSheet .hhit").count() >= 2, "searching the tutorial finds matching steps");
  await page.fill("#hQ", "");
  await page.locator("#helpSheet .hcard.lk", { hasText: "Google Play" }).click();
  await page.locator("#helpSheet .hpro").waitFor();
  assert(await page.locator("#hNext").isDisabled(), "a Pro guide shows its first step and locks the rest without Pro");
  await page.screenshot({ path: SHOTS + "/2-help-pro.png" });
  await page.click("#hClose");
  /* ---------- the guide for connecting Claude or ChatGPT ---------- */
  await page.click("#helpFab");
  if (await page.locator("#hBack").count()) await page.click("#hBack");
  await page.locator("#helpSheet .hcard", { hasText: "Connect Claude or ChatGPT" }).click();
  await page.locator("#helpSheet .hfr.on").waitFor();
  assert(await page.locator("#helpSheet .hbeats li").count() === 3, "the connector guide gives numbered instructions");
  assert(await page.locator("#helpSheet .hbeats li.on").getAttribute("data-bi") === "0", "the first instruction lights up with its picture");
  await page.waitForFunction(() => { const l = document.querySelector("#helpSheet .hbeats li.on"); return l && l.getAttribute("data-bi") === "1"; }, null, { timeout: 6000 });
  assert(await page.locator("#helpSheet .hfr.on").getAttribute("data-fi") === "1", "the next instruction lights up as its picture plays");
  await page.click("#helpSheet .hbeats li[data-bi='2']");
  assert(await page.locator("#helpSheet .hfr.on").getAttribute("data-fi") === "2", "tapping an instruction shows its picture");
  await page.click("#hPlay");
  assert(await page.locator("#helpSheet .hstage.paused").count() === 1, "the animation can be paused");
  for (let k = 0; k < 3; k++) await page.click("#hNext");
  assert(/Add it in Claude/.test(await page.locator("#helpSheet .hstep h3").textContent()) && await page.locator("#helpSheet .hbeats li").count() === 4, "the guide walks through adding instApped in Claude");
  await page.waitForTimeout(1600);
  await page.locator("#helpSheet .hstage").screenshot({ path: SHOTS + "/2b-help-connect.png" });
  await page.click("#hNext");
  assert(/Add it in ChatGPT/.test(await page.locator("#helpSheet .hstep h3").textContent()), "and in ChatGPT");
  await page.click("#hClose");
  const totalSteps = await page.evaluate(() => window.IABuilderHelp.chapters.reduce((n, c) => n + c.steps.length, 0));
  assert(totalSteps >= 50, "the tutorial covers " + totalSteps + " editing steps");

  /* ---------- templates: Pro bonus and the preview size ---------- */
  await page.goto(BASE + "/builder/#/new/templates");
  await page.locator(".tcard").first().waitFor();
  assert(await page.locator(".tcard.is-pro").count() === 6, "six Pro bonus templates show in the gallery");
  assert(await page.locator(".tcard.is-pro .tpro").first().isVisible(), "Pro templates carry a Pro badge");
  await page.locator('.tcard[data-tpl="services"]').click();
  await page.locator("#tplDlg[open]").waitFor();
  await page.waitForFunction(() => { const f = document.querySelector("#tplFrame"); return f && f.getAttribute("data-scale"); });
  const fit = await page.evaluate(() => { const f = document.querySelector("#tplFrame"); return { scale: Number(f.getAttribute("data-scale")), w: f.style.width }; });
  assert(fit.w === "380px" && fit.scale < 1, "the template preview lays out at phone width and scales down (scale " + fit.scale + ")");
  const heroLines = await page.frameLocator("#tplFrame").locator(".ia-hero h2").first().evaluate((h) => Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight)));
  assert(heroLines <= 3, "the banner title is no longer squeezed into one word a line (" + heroLines + " lines)");
  await page.locator("#tplDlg").screenshot({ path: SHOTS + "/3-preview.png" });
  await page.click("#tplDlg [data-close]");
  await page.locator('.tcard[data-tpl="restaurant"]').click();
  await page.locator("#tplDlg[open]").waitFor();
  assert(await page.locator("#tplUse").textContent() === "Unlock with Pro", "a Pro template asks for Pro before use");
  await page.click("#tplUse");
  await page.locator("#pgKey").waitFor();
  await page.fill("#pgKey", "WRONG");
  await page.click("#askFoot .btn.primary");
  await page.locator("#toast.on", { hasText: "isn't a Pro license" }).waitFor();
  assert(true, "a key that isn't Pro doesn't unlock it");
  await page.locator('.tcard[data-tpl="restaurant"]').click();
  await page.click("#tplUse");
  await page.fill("#pgKey", "PRO-TEST-KEY");
  await page.click("#askFoot .btn.primary");
  await page.locator("#tplDlg[open]").waitFor();
  await page.waitForFunction(() => document.querySelector("#tplUse").textContent === "Use this template");
  assert(true, "a Pro license unlocks the bonus template");
  await page.click("#tplUse");
  await page.waitForFunction(() => /#\/(local|p)\//.test(location.hash));
  await page.locator("#rail [data-tab=edit]").waitFor();
  assert(true, "the Pro template opens in the editor");

  /* ---------- code view in a template app ---------- */
  assert(await page.locator("#codeBtn").isVisible(), "Code view is offered in a desktop browser");
  assert(!(await page.locator("#helpFab").isVisible()) && await page.locator("#edHelp").isVisible(), "in the editor, Help sits in the top bar");
  await page.click("#codeBtn");
  await page.locator("#codePane:not([hidden]) textarea").waitFor();
  assert(/"blocks": \[/.test(await page.inputValue("#cpBody textarea")), "the code view shows the page's code");
  await page.frameLocator("#canvas").locator('[data-type="hero"]').first().click();
  await page.locator("#cpBody .cv-sel").waitFor();
  assert(/"type": "hero"/.test(await page.locator("#cpBody .cv-sel").textContent()), "clicking the banner marks its code");
  await page.screenshot({ path: SHOTS + "/4-code-builder.png" });
  assert(await typeCode(page, "Slow-cooked, served warm", "Coded live title"), "typing in the code");
  await page.frameLocator("#canvas").locator("text=Coded live title").waitFor();
  assert(true, "the app changes as the code is typed");
  await typeCode(page, '"blocks": [', '"blocks": [[');
  await page.locator("#cpStatus.bad").waitFor();
  assert(true, "broken code waits instead of breaking the app");
  await typeCode(page, '"blocks": [[', '"blocks": [');
  await page.waitForFunction(() => document.querySelector("#cpStatus").textContent === "Updated");
  assert(await page.locator("#rail [data-tab=code]").count() === 1, "template apps have a Code tab on a computer");
  await page.click("#rail [data-tab=code]");
  await page.locator("#cpHtml").waitFor();
  assert(await page.locator("#codePane:not([hidden])").count() === 1 && await page.locator("#panel").isHidden(), "the Code tab opens the code on the left, in place of the panel");
  await page.frameLocator("#canvas").locator('[data-type="hero"]').first().click();
  await page.locator("#cpBody .cv-sel").waitFor();
  assert(await pasteCode(page, "Coded live title", "Pasted title"), "pasting into the marked code");
  await page.frameLocator("#canvas").locator("text=Pasted title").waitFor({ timeout: 2500 });
  assert(true, "pasted code shows on the phone right away");
  /* ---------- Undo covers the code ---------- */
  await page.waitForTimeout(500);
  await page.click("#undoBtn");
  await page.frameLocator("#canvas").locator("text=Coded live title").waitFor();
  assert(/Coded live title/.test(await page.inputValue("#cpBody textarea")), "Undo takes back a code change, on the phone and in the code");
  await page.locator("#cpBody .cv-band:not([hidden])").waitFor();
  assert(true, "the lines Undo changed light up in the code");
  await page.click("#redoBtn");
  await page.frameLocator("#canvas").locator("text=Pasted title").waitFor();
  assert(true, "Redo puts the code change back");
  await page.focus("#cpBody textarea");
  await page.keyboard.press("Control+z");
  await page.frameLocator("#canvas").locator("text=Coded live title").waitFor();
  assert(true, "Ctrl+Z in the code undoes through the builder");
  await page.keyboard.press("Control+Shift+z");
  await page.frameLocator("#canvas").locator("text=Pasted title").waitFor();
  await page.click("#histBtn");
  await page.locator("#askBody .hx").first().waitFor();
  assert(await page.locator("#askBody .hx").count() >= 2, "Changes lists each change");
  await page.locator("#askBody .hx summary").first().click();
  await page.locator("#askBody .hx-diff .a").first().waitFor();
  assert(/Pasted title/.test(await page.locator("#askBody .hx-diff").first().textContent()), "a change shows the lines it changed");
  await page.screenshot({ path: SHOTS + "/4b-changes.png" });
  await page.click("#askFoot >> text=Close");
  await page.click("#cpHtml");
  await page.click("#askFoot .btn.primary");
  await page.waitForFunction(() => /#\/(local|p)\//.test(location.hash) && document.querySelector("#ed").classList.contains("htmlmode"));
  await page.click("#layoutMode"); // the still page, for rearranging
  await page.frameLocator("#hcanvas").locator("text=Pasted title").waitFor();
  assert(true, "Edit as HTML makes an HTML copy of the template app with every page");
  assert(await page.evaluate(() => [...document.querySelectorAll("#pageSel option")].length) >= 3, "the HTML copy keeps all the pages");
  await page.click("[data-dev=desktop]");
  await page.waitForTimeout(400);
  const hb = await page.frameLocator("#hcanvas").locator(".ia-hero h2").first().boundingBox();
  await page.mouse.click(hb.x + 4, hb.y + hb.height / 2);
  await page.waitForFunction(() => { const m = document.querySelector("#cpBody .cv-sel"); return m && /Pasted title/.test(m.textContent) && /<h2/.test(m.textContent); });
  assert(true, "in the HTML copy, clicking the banner title marks its HTML");
  assert(await typeCode(page, "Pasted title", "Hand-coded title"), "editing the copy's HTML");
  await page.frameLocator("#hcanvas").locator("text=Hand-coded title").waitFor();
  assert(true, "the HTML copy changes as the code is typed");

  /* ---------- Pro pieces and code view in an imported site ---------- */
  await page.goto(BASE + "/builder/");
  await page.locator("[data-start=import]").waitFor();
  await page.evaluate(() => {
    const dt = new DataTransfer();
    dt.items.add(new File(['<!doctype html><html><head><title>Mine</title></head><body><header id="top"><h1 id="t">Hello code</h1></header><p id="p">Text</p></body></html>'], "mine.html", { type: "text/html" }));
    const home = document.getElementById("v-home");
    home.dispatchEvent(new DragEvent("dragenter", { dataTransfer: dt, bubbles: true }));
    home.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, bubbles: true }));
  });
  await page.click("#layoutMode");
  await page.frameLocator("#hcanvas").locator("text=Hello code").waitFor();
  await page.click("[data-tab=add]");
  await page.locator(".ptag").waitFor();
  assert(await page.locator('[data-snip="p-pricing"]').isVisible(), "Pro pieces show in Add, unlocked with the Pro license");
  assert(await page.locator("#ed.code-left").count() === 0 && await page.locator("#panel").isVisible(), "another tab puts the panel back where the code was");
  await page.click("#codeBtn");
  await page.locator("#codePane:not([hidden]) textarea").waitFor();
  assert(/<h1 id="t">Hello code<\/h1>/.test(await page.inputValue("#cpBody textarea")), "Code view opens the code on the left with the page's HTML");
  await page.frameLocator("#hcanvas").locator("#t").click();
  await page.waitForFunction(() => { const m = document.querySelector("#cpBody .cv-sel"); return m && /<h1 id="t">/.test(m.textContent); });
  assert(true, "clicking the heading marks exactly its HTML");
  assert(await typeCode(page, "Hello code", "Hello live"), "typing inside the marked HTML");
  await page.frameLocator("#hcanvas").locator("text=Hello live").waitFor();
  assert(true, "the page changes right away");
  // Click the right end of the paragraph: the picked heading's small toolbar sits over its left side.
  await page.click("[data-dev=desktop]");
  await page.waitForFunction(() => parseFloat(document.querySelector("#hcanvas").style.width) >= 1180);
  await page.waitForTimeout(400);
  const pb = await page.frameLocator("#hcanvas").locator("#p").boundingBox();
  await page.mouse.click(pb.x + 5, pb.y + pb.height / 2); // the picked heading's toolbar sits right-aligned below it
  await page.waitForFunction(() => { const m = document.querySelector("#cpBody .cv-sel"); return m && /<p id="p">/.test(m.textContent); });
  await typeCode(page, "<title>Mine</title>", "<title>Mine 2</title>");
  await page.waitForFunction(() => document.querySelector("#cpStatus").textContent === "Updated", null, { timeout: 8000 });
  assert(true, "edits outside the marked part update the page when typing pauses");
  const pb2 = await page.frameLocator("#hcanvas").locator("#p").boundingBox();
  await page.mouse.click(pb2.x + 5, pb2.y + pb2.height / 2);
  await page.waitForFunction(() => { const m = document.querySelector("#cpBody .cv-sel"); return m && /<p id="p">/.test(m.textContent); });
  assert(await pasteCode(page, '<p id="p">Text</p>', '<p id="p">Text</p><section id="pasted"><h2>Pasted section</h2><a href="#">Pasted button</a></section>'), "pasting new HTML into the marked code");
  await page.frameLocator("#hcanvas").locator("text=Pasted section").waitFor({ timeout: 2500 });
  assert(true, "pasted HTML shows on the page right away");
  const proCopy = await page.evaluate(() => { const ta = document.querySelector("#cpBody textarea"); ta.focus(); ta.setSelectionRange(0, ta.value.length); const dt = new DataTransfer(); ta.dispatchEvent(new ClipboardEvent("copy", { clipboardData: dt, bubbles: true, cancelable: true })); return dt.getData("text/plain"); });
  assert(!/instapped-mark/.test(proCopy), "with Pro, copied code has no mark");
  await page.screenshot({ path: SHOTS + "/5-code-html.png" });
  await page.click("#edHelp");
  await page.locator("#helpSheet .hcard.sug", { hasText: "Editing your own site" }).waitFor();
  assert(true, "in an imported site, Help suggests the guide for it");
  await page.locator("#helpSheet .hcard", { hasText: "Code view" }).click();
  assert(/Open the code/.test(await page.locator("#helpSheet .hstep h3").textContent()), "desktop browsers get the code view guide");
  await page.click("#hClose");

  /* ---------- phones get no code editing ---------- */
  const ph = await newCtx({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36" });
  await ph.page.goto(BASE + "/builder/");
  await ph.page.evaluate(() => {
    const dt = new DataTransfer();
    dt.items.add(new File(['<!doctype html><title>P</title><h1>On a phone</h1>'], "p.html", { type: "text/html" }));
    const home = document.getElementById("v-home");
    home.dispatchEvent(new DragEvent("dragenter", { dataTransfer: dt, bubbles: true }));
    home.dispatchEvent(new DragEvent("drop", { dataTransfer: dt, bubbles: true }));
  });
  await ph.page.locator("#rail [data-tab=edit]").waitFor();
  assert(await ph.page.locator("#rail [data-tab=code]").count() === 0, "on a phone there's no Code tab");
  assert(!(await ph.page.locator("#codeBtn").isVisible()), "on a phone there's no code view button");
  await ph.page.click("#phoneToggle");
  await ph.page.click("#layoutMode");
  await ph.page.frameLocator("#hcanvas").locator("text=On a phone").click();
  await ph.page.locator("#panel h3").waitFor();
  assert(await ph.page.locator("#hHtml").count() === 0, "on a phone, the Edit panel has no HTML box");
  const sc = await ph.page.locator("#hcanvas").getAttribute("data-scale");
  assert(!sc || Number(sc) <= 1, "the phone-size canvas fits the screen without squeezing");
  await ph.page.click("#edHelp");
  await ph.page.locator("#helpSheet .hcard").first().waitFor();
  assert(await ph.page.locator("#helpSheet .hcard", { hasText: "Code view" }).count() === 0, "on a phone, Help leaves out the code view guide");
  await ph.page.screenshot({ path: SHOTS + "/6-phone-help.png" });

  assert(!errors.length, "no errors in the page (" + errors.join(" | ") + ")");
  console.log("ALL HELP TESTS PASSED");
  clearInterval(watchdog);
} catch (e) {
  console.error(e.message);
  console.error("errors:", errors.join("\n"));
  try { console.error("state", lastStep, JSON.stringify(await watchPage.evaluate(() => ({ code: window.__iabCode && window.__iabCode(), scale: document.querySelector("#hcanvas") && document.querySelector("#hcanvas").getAttribute("data-scale"), dev: localStorage.getItem("iab.hdevice"), mark: (document.querySelector("#cpBody .cv-sel") || {}).textContent, active: document.activeElement && (document.activeElement.id || document.activeElement.className) })))); } catch (x) { console.error("no state", x.message); }
  process.exitCode = 1;
  try { await watchPage.screenshot({ path: SHOTS + "/failed.png" }); } catch (x) {}
  clearInterval(watchdog);
} finally {
  await browser.close();
  server.close();
  process.exit(process.exitCode || 0);
}
