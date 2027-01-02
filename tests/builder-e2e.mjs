// End-to-end test of the Create an App builder (site/builder) in a real browser:
// template → edit → save to the account → preview → checks → build → test APK link,
// plus the AI path, sharing roles, versions, import/export, local drafts and the phone layout.
// The build service is replaced by a stand-in here; the live build is checked separately.
// Run with: COMMUNITY_WORKER=../instApped-Community/worker/src/index.js node tests/builder-e2e.mjs
import { chromium } from "playwright";
import { server, r2, files, aiCalls, offlineMember } from "./builder-stack.mjs";

const PORT = 4391, BASE = "http://127.0.0.1:" + PORT;
await new Promise((r) => server.listen(PORT, "127.0.0.1", r));
const results = [];
const assert = (c, m) => { if (!c) throw new Error("FAIL: " + m); results.push("PASS: " + m); console.log("PASS: " + m); };
const signup = async (email) => { const r = await fetch(BASE + "/community/api/auth/signup", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password: "password123", display_name: email.split("@")[0] }) }); return (await r.json()).session.access_token; };
const api = async (path, token, init = {}) => (await fetch(BASE + "/community/api/" + path, { ...init, headers: { authorization: "Bearer " + token, "content-type": "application/json", ...(init.headers || {}) } })).json();
const OWNER = await signup("owner@example.com"), FRIEND = await signup("friend@example.com");
const BUILD_ID = "11111111-2222-4333-8444-555555555555";
const buildPosts = [];
let polls = 0;
const browser = await chromium.launch();
const errors = [];
async function newCtx(token, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, acceptDownloads: true, ...opts });
  await ctx.route("https://api.instapped.com/**", async (route) => {
    const u = new URL(route.request().url()), h = { "access-control-allow-origin": "*", "content-type": "application/json" };
    if (u.pathname === "/build" && route.request().method() === "POST") { buildPosts.push(JSON.parse(route.request().postData())); return route.fulfill({ status: 202, headers: h, body: JSON.stringify({ ok: true, buildId: BUILD_ID, status: "queued" }) }); }
    if (u.pathname.startsWith("/build/")) { polls++; return route.fulfill({ status: 200, headers: h, body: JSON.stringify(polls < 2 ? { status: "running", progress: 40, message: "Compiling" } : { status: "success", buildApkUrl: "https://api.instapped.com/download/" + BUILD_ID + "/apk" }) }); }
    if (u.pathname === "/license/verify") return route.fulfill({ status: 200, headers: h, body: JSON.stringify({ ok: true, valid: false, plan: "free" }) });
    return route.fulfill({ status: 404, headers: h, body: "{}" });
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push("console: " + m.text()); });
  if (!token) await offlineMember(page);
  await page.goto(BASE + "/builder/" + (token ? "guide/" : ""));
  if (token) { await page.evaluate((t) => localStorage.setItem("ic_session", t), token); await page.goto(BASE + "/builder/"); }
  return { ctx, page };
}
const canvasText = (page) => page.frameLocator("#canvas").locator("body").innerText();

try {
  /* ---------- template → edit → save ---------- */
  const { page } = await newCtx(OWNER);
  await page.waitForSelector("text=No projects in your account yet");
  assert(true, "dashboard loads for a signed-in member");
  await page.click("[data-start=templates]");
  await page.fill("#tq", "quiz");
  assert(await page.locator(".tcard").count() >= 2, "template search finds quiz templates");
  await page.fill("#tq", "");
  for (const cat of ["business", "productivity", "education", "community", "finance", "health", "events", "media", "games"]) {
    await page.click("[data-cat=" + cat + "]");
    assert(await page.locator(".tcard").count() >= 1, "category " + cat + " has templates");
  }
  await page.click("[data-cat=business]");
  await page.click("[data-tpl=cafe]");
  await page.frameLocator("#tplFrame").locator("text=Fresh every morning").waitFor();
  assert(true, "template preview renders in a sandboxed frame");
  assert(await page.locator("#tplFrame").getAttribute("sandbox") === "allow-scripts", "preview frame is sandboxed without same-origin access");
  await page.fill("#tplName", "Harbor Test Café");
  await page.click("#tplUse");
  await page.waitForFunction(() => /#\/p\/prj_/.test(location.hash));
  const pid = (await page.evaluate(() => location.hash)).split("/").pop();
  assert(true, "template project created in the account");
  await page.frameLocator("#canvas").locator("[data-type=hero]").click();
  await page.waitForSelector("#flds");
  assert((await page.locator("#panel h3").first().innerText()) === "Hero banner", "tapping a block on the phone opens its editor");
  await page.locator("#flds input[data-p='[\"title\"]']").fill("Fresh bread, made today");
  await page.waitForTimeout(300);
  assert(/Fresh bread, made today/.test(await canvasText(page)), "editing a field updates the phone straight away");
  await page.click("#undoBtn"); await page.waitForTimeout(250);
  assert(/Fresh every morning/.test(await canvasText(page)), "undo restores the previous text");
  await page.click("#redoBtn"); await page.waitForTimeout(250);
  assert(/Fresh bread, made today/.test(await canvasText(page)), "redo brings the change back");
  await page.click("[data-tab=add]");
  await page.click("[data-add=todo]");
  await page.waitForTimeout(250);
  assert(await page.frameLocator("#canvas").locator("[data-type=todo]").count() === 1, "adding a block shows it on the phone");
  await page.click("[data-tab=pages]");
  const labels = async () => page.locator("#blkList .it .lab span:first-of-type").allInnerTexts();
  const order1 = await labels();
  const ti = order1.indexOf("To-do list");
  await page.locator("#blkList .it").nth(ti).locator("[data-a=up]").click();
  await page.waitForTimeout(200);
  const order2 = await labels();
  console.log("block order:", order1.join(", "), "->", order2.join(", "));
  assert(ti > 0 && order2.indexOf("To-do list") === ti - 1, "blocks can be reordered");
  await page.click("#addPage");
  await page.fill("#pgTitle", "Specials");
  await page.waitForTimeout(150);
  assert((await page.locator("#pageSel option").allInnerTexts()).includes("Specials"), "pages can be added and renamed");
  await page.click("[data-tab=nav]");
  await page.selectOption("#navType", "drawer");
  await page.waitForTimeout(250);
  assert(await page.frameLocator("#canvas").locator(".ia-menu").count() === 1, "navigation can switch to a side menu");
  await page.selectOption("#navType", "tabs");
  await page.click("[data-tab=theme]");
  await page.click("[data-pal='2']");
  await page.selectOption("#thFont", "serif");
  await page.waitForFunction(() => document.querySelector("#saveSt").textContent === "Saved to your account", null, { timeout: 10000 });
  assert(true, "autosave saves to the account");
  const sv = await api("builder/projects/" + pid, OWNER);
  assert(sv.project.theme.primary === "#16794A" && sv.project.theme.font === "serif" && sv.project.pages.some((p) => p.title === "Specials"), "the account has the latest edits (revision " + sv.rev + ")");
  assert([...files.keys()].includes("data/builder_projects/" + pid + ".json"), "project record kept in the private data repo");
  assert(!(await (await r2.get("builder/projects/" + pid + "/current.json")).text()).includes("Specials"), "project content is stored encrypted");

  /* ---------- versions from earlier sessions, saving on the way out, and coming back ---------- */
  const sessVers = await api("builder/projects/" + pid + "/versions", OWNER);
  assert((sessVers.versions || []).some((v) => /^Before your edits/.test(v.label)), "the first change keeps how the project looked before as a version");
  await page.fill("#edName", "Harbor Leave Test");
  await page.click("#edBack");
  let leftName = "";
  for (let k = 0; k < 40 && leftName !== "Harbor Leave Test"; k++) { await page.waitForTimeout(250); leftName = (await api("builder/projects/" + pid, OWNER)).project.name; }
  assert(leftName === "Harbor Leave Test", "going back saves the last edit straight away");
  await page.locator(".dcont", { hasText: "Harbor Leave Test" }).waitFor();
  assert(/continue where you left off/i.test(await page.locator(".dcont").textContent()), "the dashboard offers to continue the last app");
  await page.locator(".pcard [data-pm]").first().click();
  await page.locator(".pmenu:not([hidden])").waitFor();
  assert(/Duplicate/.test(await page.locator(".pmenu:not([hidden])").innerText()), "a card's More menu holds Duplicate and Delete");
  await page.keyboard.press("Escape");
  await page.screenshot({ path: "builder-dashboard.png" });
  await page.click(".dcont");
  await page.locator("#resumeBar.on").waitFor();
  assert(/Before your edits/.test(await page.locator("#resumeBar").innerText()), "coming back shows earlier versions to open");
  await page.click("#rbClose");
  await page.fill("#edName", "Harbor Test Café");
  await page.waitForFunction(() => document.querySelector("#saveSt").textContent === "Saved to your account", null, { timeout: 10000 });
  await page.reload();
  await page.locator("#edName").waitFor();
  await page.fill("#edName", "Harbor Reload Test");
  await page.reload();
  await page.waitForFunction(() => document.querySelector("#edName") && document.querySelector("#edName").value === "Harbor Reload Test", null, { timeout: 10000 });
  assert(true, "closing or reloading the page keeps the last edit");
  await page.fill("#edName", "Harbor Test Café");
  await page.waitForFunction(() => document.querySelector("#saveSt").textContent === "Saved to your account", null, { timeout: 10000 });

  /* ---------- preview vs build ---------- */
  await page.click("#previewBtn");
  await page.waitForSelector("#prevDlg[open]");
  assert(/not an APK/.test(await page.locator("#prevDlg .callout").innerText()), "preview says clearly that it isn't an APK");
  const pf = page.frameLocator("#prevFrame");
  await pf.locator(".ia-tabs a", { hasText: "Menu" }).click();
  await pf.locator("text=Espresso").waitFor();
  assert(true, "preview is interactive: tabs move between pages");
  await pf.locator(".ia-tabs a", { hasText: "Harbor" }).click();
  await pf.locator("[data-type=todo] input.ia-in").fill("Buy flour");
  await pf.locator("[data-type=todo] form.ia-add button").click();
  assert(/Buy flour/.test(await pf.locator("[data-type=todo]").innerText()), "interactive blocks work in the preview");
  await page.click("#prevDlg [data-close]");

  /* ---------- checks ---------- */
  await page.click("[data-tab=app]");
  await page.fill("#apPkg", "com.example.app");
  await page.waitForTimeout(200);
  await page.click("#buildBtn");
  await page.waitForSelector("#bGo");
  assert(await page.locator("#bGo").isDisabled(), "build is blocked while a check fails");
  assert(/com\.example/.test(await page.locator("#buildBody .iss.error").first().innerText()), "the failing check explains what to change");
  await page.locator("#buildBody .iss.error [data-fix]").first().click();
  await page.waitForSelector("#apPkg");
  assert(!(await page.locator("#buildDlg").evaluate((d) => d.open)), "Fix takes you to the setting");
  await page.fill("#apPkg", "com.castel.harbortest");
  await page.waitForTimeout(200);

  /* ---------- build → APK ---------- */
  await page.click("#buildBtn");
  await page.waitForSelector("#bGo:not([disabled])");
  await page.click("#bGo");
  await page.waitForSelector("text=Test APK ready", { timeout: 30000 });
  const href = await page.getAttribute("#apkLink", "href");
  assert(href === "https://api.instapped.com/download/" + BUILD_ID + "/apk", "the test APK download link is shown");
  const bp = buildPosts[0];
  assert(bp.sourceType === "html" && bp.sourceFileName === "index.html" && bp.packageName === "com.castel.harbortest" && bp.versionCode === 1, "the build goes through the HTML build path with the project's package and version");
  assert(bp.iconBase64.length > 200 && bp.iconFileName === "app-icon.png", "an icon is made automatically when none was uploaded");
  assert(bp.themeColor === "#080B14" && bp.signing === false && bp.offlineStorage === true, "free-plan colours, no signing, offline on");
  const html = Buffer.from(bp.sourceBase64, "base64").toString("utf8");
  assert(html.includes("IABuilderRuntime") && html.includes("Fresh bread, made today") && html.includes("Content-Security-Policy"), "the built app holds the runtime and the edited screens");
  await page.waitForTimeout(2000);
  const after = await api("builder/projects/" + pid, OWNER);
  assert(after.meta.builds.length === 1 && after.meta.builds[0].status === "success", "build history records the successful build");
  assert(after.project.app.lastBuiltCode === 1 && after.project.app.versionCode === 2, "the version code moves up for the next update");
  const vers = await api("builder/projects/" + pid + "/versions", OWNER);
  assert(vers.versions.some((v) => /Built version 1\.0\.0 \(1\)/.test(v.label)), "each build keeps a version of the project");
  await page.click("#buildDlg [data-close]");
  await page.click("#buildBtn");
  await page.waitForSelector(".bhist");
  assert(/Ready/.test(await page.locator(".bhist").innerText()), "build history shows in the build window");
  await page.click("#buildDlg [data-close]");

  /* ---------- rebuild keeps the project ---------- */
  await page.click("[data-tab=pages]");
  await page.click("#buildBtn");
  await page.waitForSelector("#bGo:not([disabled])");
  polls = 0;
  await page.click("#bGo");
  await page.waitForSelector("text=Test APK ready", { timeout: 30000 });
  assert(buildPosts[1].versionCode === 2 && buildPosts[1].previousBuildId === BUILD_ID, "rebuilding sends the next version and replaces the previous build");
  await page.click("#buildDlg [data-close]");

  /* ---------- versions: restore ---------- */
  await page.click("[data-tab=versions]");
  await page.waitForSelector("[data-ver]");
  await page.locator("#verLabel").fill("Before cleanup");
  await page.click("#verSave");
  await page.waitForTimeout(800);
  assert(/Before cleanup/.test(await page.locator("#verList").innerText()), "versions can be saved by hand");

  /* ---------- export / import ---------- */
  const [dl] = await Promise.all([page.waitForEvent("download"), page.click("#exProj")]);
  const exported = JSON.parse(await (await import("node:fs/promises")).readFile(await dl.path(), "utf8"));
  assert(exported.format === "instapped-builder-project" && exported.project.pages.length >= 5, "the project exports as a file");
  const [dl2] = await Promise.all([page.waitForEvent("download"), page.click("#exHtml")]);
  const appHtml = await (await import("node:fs/promises")).readFile(await dl2.path(), "utf8");
  assert(/IABuilderRuntime/.test(appHtml), "the app exports as one HTML file");
  assert(/<script data-instapped-mark>/.test(appHtml) && /made with instApped/.test(appHtml) && appHtml.indexOf("data-instapped-mark") < appHtml.lastIndexOf("</body>"), "on the free plan the exported app carries the made with instApped mark");

  /* ---------- sharing and Community ---------- */
  await page.click("[data-tab=share]");
  await page.fill("#shEmail", "friend@example.com");
  await page.selectOption("#shRole", "viewer");
  await page.click("#shAdd");
  await page.waitForSelector("text=Can view");
  assert(true, "the owner can share with another member");
  await page.fill("#cmShort", "Order coffee ahead");
  await page.click("#cmShare");
  await page.click("#askFoot .btn.primary");
  await page.waitForSelector("text=This app is listed on Community");
  const apps = await api("db/apps", OWNER);
  assert(apps.data.some((a) => a.instapped_pid === pid && a.is_published && a.testing_open), "Share for testing creates a Community listing with the build");

  const fr = await newCtx(FRIEND);
  await fr.page.waitForSelector(".pcard");
  assert(/View only/.test(await fr.page.locator(".pcard").innerText()), "the shared project shows on the friend's dashboard as view only");
  await fr.page.click(".pcard a.btn");
  await fr.page.waitForSelector("#v-edit:not([hidden])");
  await fr.page.waitForTimeout(500);
  assert((await fr.page.locator("#saveSt").innerText()) === "View only" && await fr.page.locator("[data-tab=add]").count() === 0, "viewers can't edit");
  const other = await signup("stranger@example.com");
  const st = await fetch(BASE + "/community/api/builder/projects/" + pid, { headers: { authorization: "Bearer " + other } });
  assert(st.status === 404, "private drafts stay hidden from other members");

  /* ---------- AI path ---------- */
  await page.click("[data-tab=ai]");
  await page.waitForSelector("#aiKey");
  assert(/doesn\u2019t include API access/.test(await page.locator("#panel .callout").innerText()), "AI charges are explained before use");
  await page.fill("#aiKey", "sk-test-valid-0000000000000000");
  await page.click("#aiKeySave");
  await page.waitForSelector('#aiModel option:has-text("claude-opus-5-6")', { state: "attached" });
  assert(true, "the Anthropic key connects and models load");
  assert(!(await page.content()).includes("sk-test-valid"), "the key isn't kept in the page");
  assert(!JSON.stringify(await page.evaluate(() => ({ ...localStorage }))).includes("sk-test-valid"), "the key isn't stored in the browser");
  await page.fill("#aiIn", "Add a page with our opening hours");
  await page.click("#aiGo");
  await page.waitForSelector("#aiProp", { timeout: 15000 });
  assert(/New page \u201cOpening hours\u201d/.test(await page.locator("#aiProp").innerText()), "the AI proposal shows a change summary first");
  const call = aiCalls.filter((c) => c.path === "/v1/messages").pop();
  assert(call && !JSON.stringify(call.body).includes("data:image"), "pictures aren't sent to the AI provider");
  assert(!(await page.locator("#pageSel option").allInnerTexts()).includes("Opening hours"), "nothing changes before applying");
  await page.click("#aiPrev");
  await page.waitForTimeout(300);
  assert(/Previewing the AI/.test(await page.locator("#stageNote").innerText()), "the proposal can be previewed on the phone");
  await page.click("#aiApply");
  await page.waitForTimeout(300);
  assert((await page.locator("#pageSel option").allInnerTexts()).includes("Opening hours"), "applying adds the page");
  await page.click("#undoBtn");
  await page.waitForTimeout(300);
  assert(!(await page.locator("#pageSel option").allInnerTexts()).includes("Opening hours"), "AI changes can be undone");
  await page.click("#edBack");

  /* ---------- AI start path ---------- */
  await page.click("[data-start=ai]");
  await page.waitForSelector("#aiDesc");
  await page.fill("#aiDesc", "An app for my bakery with a menu and pre-orders for pickup");
  await page.click("#aiMake");
  await page.frameLocator("#aiStartFrame").locator("text=Fresh bread daily").waitFor({ timeout: 15000 });
  assert(true, "Describe it to AI shows a preview before saving");
  await page.click("#aiKeep");
  await page.waitForFunction(() => /#\/p\/prj_/.test(location.hash));
  assert((await page.locator("#edName").inputValue()) === "Bakery Buddy", "the AI-made app opens in the visual editor");

  /* ---------- drafts on the device when the account can't be reached, phone layout ---------- */
  const anon = await newCtx(null, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await anon.page.waitForSelector("text=Sign in to see your projects");
  await anon.page.click("[data-start=blank]");
  await anon.page.waitForFunction(() => /#\/local\//.test(location.hash));
  await anon.page.waitForTimeout(400);
  assert(await anon.page.locator("#panel").isVisible() && !(await anon.page.locator("#stage").isVisible()), "on a phone the panel and the preview take turns");
  await anon.page.click("#phoneToggle");
  assert(await anon.page.locator("#stage").isVisible(), "the Phone button shows the app");
  const overflow = await anon.page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  assert(!overflow, "nothing overflows sideways on a phone");
  await anon.page.waitForTimeout(1600);
  const idx = await anon.page.evaluate(() => JSON.parse(localStorage.getItem("iab.local.index") || "[]"));
  assert(idx.length === 1, "work saves on the device when the account can't be reached");

} finally {
  console.log("errors:", errors);
  await browser.close();
  server.close();
}
if (errors.length) { console.error("Page errors:\n" + errors.join("\n")); process.exit(1); }
console.log(results.length + " checks passed");
