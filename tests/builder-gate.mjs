// Getting to the builder: the account comes first (on instApped Community), then straight to the page that was asked for.
// Also: old builder addresses, every template running, and clicks on the preview marking the right code.
// Run with: COMMUNITY_WORKER=../instApped-Community/worker/src/index.js node tests/builder-gate.mjs
import { chromium } from "playwright";
import { createRequire } from "node:module";
import { server } from "./builder-stack.mjs";
const { APPS, WEBSITES } = createRequire(import.meta.url)("../site/builder/app-samples.js");

const PORT = 4396, BASE = "http://127.0.0.1:" + PORT;
await new Promise((r) => server.listen(PORT, "127.0.0.1", r));
const assert = (c, m) => { if (!c) throw new Error("FAIL: " + m); console.log("PASS: " + m); };
const browser = await chromium.launch();
const errors = [];
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.fulfill({ status: 200, headers: { "access-control-allow-origin": "*" }, body: r.request().url().includes("create.instapped.com") ? "<title>publisher</title>" : "{}" }));
const page = await ctx.newPage();
page.on("pageerror", (e) => errors.push(page.url() + " " + e.message));
const marked = () => page.evaluate(() => { const m = document.querySelector("#cpBody .cv-part") || document.querySelector("#cpBody .cv-sel"); return m ? m.textContent : ""; });
const until = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 10000 });
const markedCode = (want) => until((w) => { const m = document.querySelector("#cpBody .cv-part") || document.querySelector("#cpBody .cv-sel"); return m && m.textContent.includes(w); }, want);

try {
  /* ---------- an account first ---------- */
  await page.goto(BASE + "/builder/#/new/templates/cafe");
  await page.waitForURL(/\/community\/\?next=/);
  await page.locator("#au-name").waitFor();
  assert(/Create your free account/.test(await page.locator("h1").first().innerText()), "the builder sends people without an account to Community to make one");
  await page.fill("#au-name", "Gia"); await page.fill("#au-email", "gia@example.com"); await page.fill("#au-pw", "password123");
  await page.click("#authBtn");
  await page.waitForURL(/\/builder\/#\/new\/templates\/cafe$/);
  await page.locator("#tplDlg[open]").waitFor();
  assert(true, "after signing up they land on the exact page they asked for");
  await page.goto(BASE + "/community/?next=%2Fbuilder%2F");
  await page.waitForURL(BASE + "/builder/");
  assert(true, "people already signed in go straight through");
  for (const bad of ["https://evil.example/", "//evil.example/builder/", "/builder/../../x y", "/builder//evil.example", "javascript:alert(1)"]) {
    await page.goto(BASE + "/community/?next=" + encodeURIComponent(bad));
    await page.waitForTimeout(250);
    assert(page.url().startsWith(BASE + "/community/"), "a link can't use the sign-in to send people to " + bad);
  }

  /* ---------- old addresses ---------- */
  for (const [old, to] of [["platform", "https://create.instapped.com/"], ["ios", "https://create.instapped.com/?platform=ios"], ["legacy", "https://create.instapped.com/?platform=ios"]]) {
    await page.goto(BASE + "/builder/" + old + "/").catch(() => {});
    await page.waitForURL(to);
    assert(true, "/builder/" + old + "/ now opens " + to);
  }
  await page.goto(BASE + "/builder/guide/");
  await page.evaluate(() => localStorage.setItem("instapped.ios.builder.legacy", JSON.stringify({ name: "My draft", code: "<h1>Kept</h1>" })));
  await page.goto(BASE + "/builder/legacy/");
  const [draft] = await Promise.all([page.waitForEvent("download"), page.click("#save")]);
  assert(draft.suggestedFilename() === "My-draft.html", "a draft from the old iOS builder can still be downloaded");

  /* ---------- every complete app and website runs and opens in the editor ---------- */
  for (const t of [...APPS, ...WEBSITES]) {
    const room = t.web ? "/website-builder/" : "/builder/";
    await page.goto(BASE + room + "#/new/templates"); await page.reload();
    await page.click(`[data-tpl="${t.id}"]`);
    await page.fill("#tplName", "Ana's <Shop>");
    await page.click("#tplUse");
    await until(() => /#\/p\/prj_/.test(location.hash) && document.querySelector("#ed").classList.contains("htmlmode"));
    const run = page.frameLocator("#runFrame");
    await run.locator("body").waitFor();
    await page.waitForTimeout(250);
    const info = await page.locator("#actionInfo").innerText();
    assert(!/^Preview:/.test(info), t.name + " runs in the editor without errors" + (/^Preview:/.test(info) ? " (" + info + ")" : ""));
    const has = await run.locator("body").evaluate((b) => b.ownerDocument.title);
    assert(has === "Ana's <Shop>", t.name + " takes the person's own name");
  }

  /* ---------- click the page, see its code ---------- */
  await page.goto(BASE + "/builder/#/new/templates"); await page.reload();
  await page.click('[data-tpl="cafe"]'); await page.click("#tplUse");
  const phone = page.frameLocator("#canvas");
  await phone.locator("text=Iced latte").first().click();
  await markedCode('"title": "Iced latte"');
  assert(await page.locator("#panel").isVisible() && await page.locator("#codePane").isVisible(), "on a wide screen the settings, the page and the code show together");
  assert((await marked()).trim().startsWith('"title": "Iced latte"'), "clicking words marks exactly their line");
  await phone.locator("text=Warm, with glaze").click();
  await markedCode('"text": "Warm, with glaze"');
  assert(true, "another click moves the mark");
  await phone.locator("[data-type=hero] h2").click();
  await markedCode('"title": "Fresh every morning"');
  assert(await page.evaluate(() => { const g = document.querySelector("#cpBody .cv-gut b.part").getBoundingClientRect(), b = document.querySelector("#cpBody").getBoundingClientRect(); return g.top >= b.top && g.bottom <= b.bottom; }), "the marked line is scrolled into view");
  await page.evaluate(() => { const ta = document.querySelector("#cpBody textarea"), i = ta.value.indexOf("Fresh every morning"); ta.focus(); ta.setSelectionRange(i, i + 5); document.execCommand("insertText", false, "Warm"); });
  await phone.locator("text=Warm every morning").waitFor();
  assert(true, "typing over the marked line changes the page");
  await page.click("#cpClose");
  assert(await page.locator("#codePane").isHidden(), "the code can be closed");
  await page.click("#codeBtn");
  assert(await page.locator("#codePane").isVisible(), "and opened again");

  await page.goto(BASE + "/website-builder/#/new/templates"); await page.reload();
  await page.click('[data-tpl="menu"]'); await page.click("#tplUse");
  await page.frameLocator("#runFrame").locator("h1").click();
  await until(() => (document.querySelector("#cpBody .cv-sel") || {}).textContent === "<h1>Breakfast by the sea</h1>");
  assert(true, "on a website, clicking a heading marks exactly its HTML");
  await page.frameLocator("#runFrame").locator("text=Mango toast").click();
  await until(() => /Mango toast/.test((document.querySelector("#cpBody .cv-sel") || {}).textContent));
  assert(true, "parts made by a script lead to their line in the script");
} finally { await browser.close(); server.close(); }
if (errors.length) { console.error("Page errors:\n" + errors.join("\n")); process.exit(1); }
