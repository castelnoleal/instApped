// Unit tests for the instApped Console: the /console page and sign-in,
// announcements, the service switch (paused builds) and owner stats.
// Run with: node --test tests/
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import worker from "../cloudflare-worker/worker.js";
import { resetConsoleCache, resetMasterCache } from "../cloudflare-worker/owner.js";
import { cleanAnnouncement, publicAnnouncements } from "../cloudflare-worker/announcements.js";

const OWNER = "owner-token-console";
const CONSOLE = "<!doctype html><html><head><title>instApped Console</title></head><body>CONSOLE_BODY</body></html>";

function kv() {
  const m = new Map();
  return {
    m,
    get: async (k) => (m.has(k) ? m.get(k) : null),
    put: async (k, v) => { m.set(k, v); },
    delete: async (k) => { m.delete(k); },
    list: async ({ prefix = "" } = {}) => ({ keys: [...m.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }),
  };
}

let env, calls;
beforeEach(() => {
  resetConsoleCache();
  resetMasterCache();
  calls = [];
  env = { GITHUB_TOKEN: "gh", GITHUB_OWNER: "o", GITHUB_REPO: "r", CASTEL_SIGNING_ACCESS_TOKEN: OWNER, LICENSE_SECRET: "secret-for-console-tests", LICENSES: kv() };
  globalThis.fetch = async (url, opt = {}) => {
    url = String(url);
    calls.push({ url, opt });
    if (url.includes("/contents/console/index.html")) return new Response(JSON.stringify({ content: Buffer.from(CONSOLE).toString("base64") }), { status: 200 });
    if (url.startsWith("https://api.github.com")) {
      if (url.includes("/git/ref/heads/main")) return new Response(JSON.stringify({ object: { sha: "abc" } }), { status: 200 });
      return new Response("{}", { status: 201 });
    }
    throw new Error("unexpected fetch " + url);
  };
});

const req = (path, { method = "GET", body, headers = {}, form } = {}) => {
  const init = { method, headers: { ...headers } };
  if (form) { init.body = new URLSearchParams(form).toString(); init.headers["Content-Type"] = "application/x-www-form-urlencoded"; }
  else if (body != null) init.body = typeof body === "string" ? body : JSON.stringify(body);
  return worker.fetch(new Request("https://api.instapped.com" + path, init), env);
};
const json = async (r) => ({ status: r.status, ...(await r.json()) });

async function login(next = "/console") {
  const r = await req("/master/login", { method: "POST", form: { token: OWNER, next } });
  assert.equal(r.status, 303);
  assert.equal(r.headers.get("Location"), next);
  return r.headers.get("Set-Cookie").split(";")[0];
}
const owner = async (path, body) => json(await req(path, { method: body ? "POST" : "GET", body, headers: { Cookie: await login() } }));

// ------------------------------------------------------------- page

test("/console asks for the owner token, then opens the console from main", async () => {
  const r = await req("/console");
  assert.equal(r.status, 401);
  const html = await r.text();
  assert.match(html, /instApped Console/);
  assert.match(html, /name="next" value="\/console"/, "signing in comes back to the console");
  assert.doesNotMatch(html, /CONSOLE_BODY/);
  assert.equal(r.headers.get("X-Frame-Options"), "DENY");

  const bad = await req("/master/login", { method: "POST", form: { token: "nope", next: "/console" } });
  assert.equal(bad.status, 401);
  const badHtml = await bad.text();
  assert.match(badHtml, /That token isn't right/);
  assert.match(badHtml, /value="\/console"/);

  const cookie = await login();
  const page = await req("/console", { headers: { Cookie: cookie } });
  assert.equal(page.status, 200);
  assert.match(await page.text(), /CONSOLE_BODY/);
  assert.ok(calls.some((c) => c.url.includes("/contents/console/index.html?ref=main")));
});

test("the sign-in only redirects to the console or master", async () => {
  await login("/master");
  const r = await req("/master/login", { method: "POST", form: { token: OWNER, next: "https://evil.example" } });
  assert.equal(r.headers.get("Location"), "/master");
});

test("signing out of the console clears the session", async () => {
  const r = await req("/console/logout");
  assert.equal(r.status, 303);
  assert.match(r.headers.get("Set-Cookie"), /ia_owner=; Path=\/; Max-Age=0/);
});

// ------------------------------------------------------------- announcements

test("owner tools need the owner", async () => {
  assert.equal((await req("/admin/announcements")).status, 401);
  assert.equal((await req("/admin/stats")).status, 401);
  assert.equal((await req("/admin/service", { method: "POST", body: { buildsPaused: true } })).status, 401);
});

test("announcements are checked before they're saved", () => {
  assert.throws(() => cleanAnnouncement({}), /title or a message/);
  assert.throws(() => cleanAnnouncement({ title: "x", ctaUrl: "javascript:alert(1)" }), /https:\/\//);
  assert.throws(() => cleanAnnouncement({ title: "x", where: [] }), /website, the Play app/);
  assert.throws(() => cleanAnnouncement({ title: "x", startAt: "2027-01-02", endAt: "2027-01-01" }), /after the start/);
  const a = cleanAnnouncement({ title: " New: muSync ", body: "b", tone: "nope", style: "popup", ctaUrl: "https://instapped.com", extra: "dropped" });
  assert.equal(a.title, "New: muSync");
  assert.equal(a.tone, "info");
  assert.equal(a.style, "popup");
  assert.equal(a.ctaLabel, "Learn more");
  assert.deepEqual(a.where, ["web", "play"]);
  assert.equal(a.extra, undefined);
});

test("create, edit, list and delete announcements", async () => {
  const c = await owner("/admin/announcements", { announcement: { title: "Maintenance tonight", body: "Builds pause at 11 PM.", tone: "warning", style: "banner", pinned: true } });
  assert.equal(c.status, 200);
  assert.equal(c.created, true);
  const id = c.announcement.id;
  const e = await owner("/admin/announcements", { announcement: { ...c.announcement, title: "Maintenance at 11 PM" } });
  assert.equal(e.created, false);
  assert.equal(e.announcement.title, "Maintenance at 11 PM");
  assert.equal(e.announcement.createdAt, c.announcement.createdAt);
  const l = await owner("/admin/announcements");
  assert.equal(l.announcements.length, 1);
  assert.equal(l.announcements[0].live, true);
  const d = await owner("/admin/announcements/delete", { id });
  assert.equal(d.deleted, id);
  assert.equal((await owner("/admin/announcements")).announcements.length, 0);
  assert.equal((await owner("/admin/announcements/delete", { id })).status, 404);
});

test("users get live announcements for their app and plan only", async () => {
  const now = Date.now();
  const save = (a) => owner("/admin/announcements", { announcement: a });
  await save({ title: "Everyone" });
  await save({ title: "Play only", where: ["play"] });
  await save({ title: "Free users", audience: "free", style: "popup" });
  await save({ title: "Paid users", audience: "paid" });
  await save({ title: "Later", startAt: new Date(now + 86400000).toISOString() });
  await save({ title: "Over", startAt: new Date(now - 2 * 86400000).toISOString(), endAt: new Date(now - 86400000).toISOString() });
  await save({ title: "Off", enabled: false });
  await save({ title: "Pinned", pinned: true });

  const titles = async (q) => (await json(await req("/announcements" + q))).announcements.map((a) => a.title);
  assert.deepEqual(await titles("?edition=web&plan=free"), ["Pinned", "Free users", "Everyone"]);
  assert.deepEqual(await titles("?edition=play-billing&plan=pro"), ["Pinned", "Paid users", "Play only", "Everyone"]);
  const r = await req("/announcements?edition=web");
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), "*");
  assert.match(r.headers.get("Cache-Control"), /max-age=60/);
  const one = (await r.json()).announcements[0];
  assert.deepEqual(Object.keys(one).sort(), ["body", "ctaLabel", "ctaUrl", "id", "pinned", "style", "title", "tone", "updatedAt"].filter((k) => k in one).sort());
  assert.equal(one.audience, undefined, "targeting details stay private");
});

test("with no store, users get an empty list, not an error", async () => {
  delete env.LICENSES;
  const r = await json(await req("/announcements?edition=web"));
  assert.equal(r.status, 200);
  assert.deepEqual(r.announcements, []);
  assert.equal(r.service.buildsPaused, false);
  assert.match((await owner("/admin/announcements", { announcement: { title: "x" } })).error, /LICENSES store/);
});

// ------------------------------------------------------------- service switch

const build = (extra = {}, headers = {}) => req("/build", { method: "POST", headers, body: { appName: "A", packageName: "com.test.app", versionName: "1.0.0", versionCode: 1, sourceType: "website", websiteUrl: "https://example.com", ...extra } });

test("pausing builds shows the owner's message to users; the owner can still build", async () => {
  const s = await owner("/admin/service", { buildsPaused: true, pauseMessage: "Back at 9 AM." });
  assert.equal(s.service.buildsPaused, true);
  const blocked = await json(await build());
  assert.equal(blocked.status, 503);
  assert.equal(blocked.code, "builds_paused");
  assert.equal(blocked.error, "Back at 9 AM.");
  const pub = await json(await req("/announcements?edition=web"));
  assert.deepEqual(pub.service, { buildsPaused: true, message: "Back at 9 AM." });
  const ownerBuild = await build({ signingAccessToken: OWNER });
  assert.notEqual(ownerBuild.status, 503, "the owner token bypasses the pause");
  const ownerSession = await build({}, { Cookie: await login() });
  assert.notEqual(ownerSession.status, 503, "the owner session bypasses the pause");
  await owner("/admin/service", { buildsPaused: false });
  assert.notEqual((await build()).status, 503);
  assert.deepEqual((await json(await req("/announcements?edition=web"))).service, { buildsPaused: false, message: "" });
});

test("a pause without a message uses a clear default", async () => {
  const s = await owner("/admin/service", { buildsPaused: true });
  assert.match(s.service.pauseMessage, /paused for maintenance/);
});

// ------------------------------------------------------------- stats

test("stats count codes, licenses, trials and live announcements", async () => {
  const L = env.LICENSES;
  const future = Date.now() + 86400000;
  await L.put("code:A", JSON.stringify({ plan: "pro", uses: 1, maxUses: 1 }));
  await L.put("code:B", JSON.stringify({ plan: "pro", uses: 2, maxUses: 10 }));
  await L.put("code:C", JSON.stringify({ plan: "pro", uses: 0, maxUses: 5, disabled: true }));
  await L.put("code:D", JSON.stringify({ plan: "pro", uses: 0, maxUses: 5, redeemBy: Date.now() - 1000 }));
  await L.put("code:E", JSON.stringify({ plan: "business", uses: 0, maxUses: 1, redeemBy: future }));
  await L.put("session:cs_1", "k"); await L.put("play:t1", "{}"); await L.put("play:t2", "{}");
  await L.put("issued:comp:1", "{}"); await L.put("trial:x", "{}"); await L.put("revoked:r1", "1");
  await owner("/admin/announcements", { announcement: { title: "Live" } });
  await owner("/admin/announcements", { announcement: { title: "Off", enabled: false } });
  const s = await owner("/admin/stats");
  assert.equal(s.status, 200);
  assert.deepEqual(s.codes, { total: 5, active: 2, redemptions: 3, disabled: 1 });
  assert.deepEqual(s.licenses, { website: 1, googlePlay: 2, complimentary: 1, trials: 1, revoked: 1 });
  assert.deepEqual(s.announcements, { total: 2, live: 1 });
  assert.equal(s.revision, "instapped-console-v1");
  assert.equal(s.config.ownerToken, true);
});
