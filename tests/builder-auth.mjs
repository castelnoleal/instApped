// Browser test of signing in inside the builder (site/builder): create an account, sign in with email,
// forgotten password, and Continue with Google, all without leaving instapped.com/builder.
// Google's pop-up is replaced by a stand-in; the real Community Worker checks the token against stand-ins
// for Google's tokeninfo and userinfo (see builder-stack.mjs).
// Run with: COMMUNITY_WORKER=../instApped-Community/worker/src/index.js node tests/builder-auth.mjs
import { chromium } from "playwright";
import { server } from "./builder-stack.mjs";

const PORT = 4392, BASE = "http://127.0.0.1:" + PORT;
await new Promise((r) => server.listen(PORT, "127.0.0.1", r));
const assert = (c, m) => { if (!c) throw new Error("FAIL: " + m); console.log("PASS: " + m); };
const browser = await chromium.launch();
const errors = [];
const FAKE_GIS = "window.google={accounts:{oauth2:{initTokenClient:function(o){window.__gisClientId=o.client_id;return{requestAccessToken:function(){window.__gisRequests=(window.__gisRequests||0)+1;setTimeout(function(){o.callback(window.__gisCancel?{error:'access_denied'}:{access_token:window.__gat||'goog-ok-gina'})},60)}}}}}};";
async function open(opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, ...opts });
  await ctx.route("https://accounts.google.com/gsi/client", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: FAKE_GIS }));
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.fulfill({ status: 200, body: "" }));
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push("console: " + m.text()); });
  page.on("popup", () => errors.push("a new window opened"));
  await unchecked(page);
  return { ctx, page };
}
/* The builder's own sign-in window is for people already inside, such as when a saved sign-in couldn't be checked.
   Everyone else signs in on Community first (tests/builder-gate.mjs). */
async function unchecked(page) {
  const session = "**/community/api/auth/session";
  await page.goto(BASE + "/builder/guide/");
  await page.evaluate(() => localStorage.setItem("ic_session", "unchecked"));
  await page.route(session, (r) => r.abort());
  await page.goto(BASE + "/builder/");
  await page.waitForSelector("text=Sign in to see your projects");
  await page.unroute(session);
}
async function signOut(page) {
  await page.click("#acctBtn"); await page.click("#askFoot >> text=Sign out");
  await page.waitForURL(/\/community\//);
  await unchecked(page);
}
const dlg = (page) => page.locator("#askDlg");
const primary = (page) => page.locator("#askFoot .btn.primary");
const signedInAs = (page) => page.evaluate(() => fetch("/community/api/auth/session", { headers: { authorization: "Bearer " + localStorage.getItem("ic_session") } }).then((r) => r.json()).then((j) => j.user && j.user.email));

try {
  let { ctx, page } = await open();

  /* ---------- create an account inside the builder ---------- */
  await page.click("#homeSignUp");
  await dlg(page).locator("text=Create your instApped account").waitFor();
  assert(true, "Create account on the start screen opens sign-up in the builder");
  assert(await page.locator("#siTabUp").getAttribute("aria-selected") === "true", "sign-up tab is selected");
  assert(!(await dlg(page).locator('a[href="/community/"]').count()), "no link sends people away to Community to sign up");
  await page.locator("#gBtn:not([disabled])").waitFor();
  assert(await page.locator("#gBtn").innerText() === "Sign up with Google", "Google button offers sign-up");
  assert(await page.evaluate(() => window.__gisClientId) === "test-client.apps.googleusercontent.com", "Google pop-up uses instApped's Google app");
  await page.fill("#siName", "Pat Maker");
  await page.fill("#siEmail", "pat@example.com");
  await page.fill("#siPw", "short");
  await primary(page).click();
  await page.locator("#siErr", { hasText: "at least 8 characters" }).waitFor();
  assert(true, "short password is caught before sending");
  await page.click("#siShow");
  assert(await page.locator("#siPw").getAttribute("type") === "text", "Show reveals the password");
  await page.fill("#siPw", "pat-password-1");
  await primary(page).click();
  await page.waitForFunction(() => !document.querySelector("#askDlg").open);
  assert(await page.locator("#acctBtn").innerText() === "Sign out", "new account is signed in to the builder straight away");
  assert(await signedInAs(page) === "pat@example.com", "account server knows the new account");
  await page.waitForSelector("text=No projects in your account yet");
  assert(true, "dashboard shows the new account's projects");

  // Same email again is refused with a clear message.
  await signOut(page);
  await page.click("#homeSignUp");
  await page.fill("#siEmail", "pat@example.com"); await page.fill("#siPw", "another-pass-2");
  await page.press("#siPw", "Enter");
  await page.locator("#siErr:not([hidden])").waitFor();
  assert(/already exists/.test(await page.locator("#siErr").innerText()), "an email that already has an account is refused");

  /* ---------- sign in with email ---------- */
  await page.click("#siSwap");
  await dlg(page).locator("text=Sign in to instApped").waitFor();
  assert(await page.locator("#siTabIn").getAttribute("aria-selected") === "true", "switching to Sign in works");
  assert(await page.locator("#gBtn").innerText() === "Continue with Google", "Google button offers sign-in");
  await page.fill("#siEmail", "pat@example.com"); await page.fill("#siPw", "wrong-password");
  await primary(page).click();
  await page.locator("#siErr:not([hidden])").waitFor();
  assert(/Invalid email or password/.test(await page.locator("#siErr").innerText()), "wrong password shows an error");
  assert(await primary(page).innerText() === "Sign in" && !(await primary(page).isDisabled()), "Sign in button is ready again after an error");

  // Forgotten password: asks for the email first, then sends the request (this stack has no mail service, so it says so).
  await page.fill("#siEmail", "");
  await page.click("#siForgot");
  assert(/Type your email/.test(await page.locator("#siErr").innerText()), "Forgot password asks for the email first");
  await page.fill("#siEmail", "pat@example.com");
  await page.click("#siForgot");
  await page.waitForFunction(() => /isn't available yet|on its way/.test((document.querySelector("#siErr:not([hidden])") || document.querySelector("#siOk:not([hidden])") || {}).textContent || ""));
  assert(true, "Forgot password answers inside the builder");

  await page.fill("#siPw", "pat-password-1");
  await page.press("#siPw", "Enter");
  await page.waitForFunction(() => !document.querySelector("#askDlg").open);
  assert(await signedInAs(page) === "pat@example.com", "email sign-in works inside the builder");
  await signOut(page);

  /* ---------- Continue with Google ---------- */
  await page.click("#acctBtn");
  await page.locator("#gBtn:not([disabled])").waitFor();
  await page.evaluate(() => { window.__gisCancel = true; });
  await page.click("#gBtn");
  await page.locator("#siErr:not([hidden])").waitFor();
  assert(/cancelled/.test(await page.locator("#siErr").innerText()) && !(await page.locator("#gBtn").isDisabled()), "closing Google's window leaves the builder ready to try again");
  await page.evaluate(() => { window.__gisCancel = false; window.__gat = "goog-ok-gina"; });
  await page.click("#gBtn");
  await page.waitForFunction(() => !document.querySelector("#askDlg").open);
  assert(await signedInAs(page) === "gina@gmail.com", "Continue with Google creates the account and signs in, without leaving the builder");
  assert(page.url().startsWith(BASE + "/builder/"), "still on the builder after Google sign-in");
  await page.waitForSelector("text=No projects in your account yet");
  // A project saved by the Google account stays with it.
  await page.click("[data-start=blank]");
  await page.waitForFunction(() => /#\/p\/prj_/.test(location.hash));
  assert(true, "Google account can save a project to its account");
  await page.click("#edBack");
  await signOut(page);

  // Signing in with Google again finds the same account and its project.
  await page.click("#acctBtn");
  await page.locator("#gBtn:not([disabled])").waitFor();
  await page.click("#gBtn");
  await page.waitForFunction(() => !document.querySelector("#askDlg").open);
  await page.locator(".pcard").first().waitFor();
  assert(await page.locator(".pcard").count() === 1, "Google sign-in again opens the same account with its project");

  // A refused Google token shows an error and signs nobody in.
  await signOut(page);
  await page.click("#acctBtn");
  await page.locator("#gBtn:not([disabled])").waitFor();
  await page.evaluate(() => { window.__gat = "forged-token"; });
  await page.click("#gBtn");
  await page.locator("#siErr:not([hidden])").waitFor();
  assert(/couldn't sign you in with Google/.test(await page.locator("#siErr").innerText()), "a token Google doesn't vouch for is refused");
  assert((await page.evaluate(() => localStorage.getItem("ic_session"))) === "unchecked", "nobody is signed in after a refused token");
  await page.click("#askFoot >> text=Cancel");
  await ctx.close();

  /* ---------- Android in-app web views ---------- */
  ({ ctx, page } = await open({ userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36", viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }));
  await page.click("#homeSignIn");
  await page.locator("#siEmail").waitFor();
  await page.waitForTimeout(600);
  assert(!(await page.locator("#gBtn").isVisible()), "Google button is hidden inside Android in-app web views, where Google blocks it");
  await ctx.close();

  /* ---------- phone layout ---------- */
  ({ ctx, page } = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }));
  await page.click("#homeSignUp");
  await page.locator("#gBtn:not([disabled])").waitFor();
  const fit = await page.evaluate(() => { const d = document.querySelector("#askDlg").getBoundingClientRect(); return { l: d.left, r: d.right, w: innerWidth, sw: document.documentElement.scrollWidth - document.documentElement.clientWidth }; });
  assert(fit.l >= 0 && fit.r <= fit.w && fit.sw <= 0, "sign-up window fits a phone screen");
  for (const sel of ["#gBtn", "#siName", "#siEmail", "#siPw", "#askFoot .btn.primary"]) assert(await page.locator(sel).isVisible(), sel + " is visible on a phone");
  await page.screenshot({ path: "builder-auth-phone.png" });
  await ctx.close();

  assert(errors.length === 0, "no script errors and no new windows" + (errors.length ? ": " + errors.join(" | ") : ""));
  console.log("All builder sign-in checks passed.");
} finally {
  await browser.close();
  server.close();
}
