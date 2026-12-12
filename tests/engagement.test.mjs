// Unit tests for app update notices, the feedback inbox, help articles,
// phone-notification announcements and CORS for the bundled HTML edition.
// Run with: node --test tests/
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import worker from "../cloudflare-worker/worker.js";
import { cleanAppUpdate, appUpdateFeed, cleanArticle, submitFeedback } from "../cloudflare-worker/engagement.js";
import { saveAnnouncement } from "../cloudflare-worker/announcements.js";

const OWNER = "owner-token-engagement";
function kv() {
  const m = new Map();
  return {
    m,
    get: async (k) => (m.has(k) ? m.get(k) : null),
    put: async (k, v) => { m.set(k, v); },
    delete: async (k) => { m.delete(k); },
    list: async ({ prefix = "" } = {}) => ({ keys: [...m.keys()].filter((k) => k.startsWith(prefix)).sort().map((name) => ({ name })), list_complete: true }),
  };
}
let env;
beforeEach(() => {
  env = { GITHUB_TOKEN: "gh", GITHUB_OWNER: "o", GITHUB_REPO: "r", CASTEL_SIGNING_ACCESS_TOKEN: OWNER, LICENSE_SECRET: "secret-engagement", LICENSES: kv() };
  globalThis.fetch = async (url) => { throw new Error("unexpected fetch " + url); };
});
const call = async (path, { method = "GET", body, headers = {} } = {}) => {
  const r = await worker.fetch(new Request("https://api.instapped.com" + path, { method, headers: { "Content-Type": "application/json", ...headers }, body: body == null ? undefined : JSON.stringify(body) }), env);
  return { r, json: await r.clone().json().catch(() => null) };
};
const owner = (path, body) => call(path, { method: body ? "POST" : "GET", body: body ? { ownerToken: OWNER, ...body } : undefined, headers: body ? {} : { "X-Castel-Signing-Access": OWNER } });

test("update notices are validated", () => {
  assert.throws(() => cleanAppUpdate({ pkg: "Not A Package", versionCode: 3 }), /package ID/);
  assert.throws(() => cleanAppUpdate({ pkg: "com.instapped.app", versionCode: 0 }), /version code/);
  assert.throws(() => cleanAppUpdate({ pkg: "com.instapped.app", versionCode: 3, minVersionCode: 5 }), /oldest allowed/);
  assert.throws(() => cleanAppUpdate({ pkg: "com.instapped.app", versionCode: 3, url: "http://x.com" }), /https/);
  const u = cleanAppUpdate({ pkg: "COM.instapped.app", versionCode: "7", versionName: " 1.2.0 ", message: "New!" });
  assert.equal(u.pkg, "com.instapped.app");
  assert.equal(u.versionCode, 7);
  assert.equal(u.versionName, "1.2.0");
  assert.equal(u.enabled, true);
});

test("the update feed reports the newest version only while the notice is on", async () => {
  let f = await appUpdateFeed(env, "com.instapped.app");
  assert.equal(f.versionCode, 0, "no notice → no update");
  const save = await owner("/admin/app-updates", { update: { pkg: "com.instapped.app", versionCode: 9, versionName: "1.4.0", minVersionCode: 4, title: "Update ready", message: "Faster builds." } });
  assert.equal(save.r.status, 200);
  const { r, json } = await call("/app-update/com.instapped.app");
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), "*");
  assert.deepEqual([json.versionCode, json.minVersionCode, json.versionName, json.title, json.message], [9, 4, "1.4.0", "Update ready", "Faster builds."]);
  assert.equal((await call("/app-update/com.instapped.app.json")).json.versionCode, 9, ".json form works too");
  assert.equal((await call("/app-update/com.other.app")).json.versionCode, 0, "other apps are unaffected");
  await owner("/admin/app-updates", { update: { pkg: "com.instapped.app", versionCode: 9, enabled: false } });
  assert.equal((await call("/app-update/com.instapped.app")).json.versionCode, 0, "turned off → no update");
  const list = await owner("/admin/app-updates");
  assert.equal(list.json.updates.length, 1);
  await owner("/admin/app-updates/delete", { pkg: "com.instapped.app" });
  assert.equal((await owner("/admin/app-updates")).json.updates.length, 0);
});

test("announcements marked as phone notifications ride along in the feed", async () => {
  await saveAnnouncement(env, { title: "Website only", body: "x", where: ["web"], push: true });
  await saveAnnouncement(env, { title: "Not pushed", body: "x", where: ["play"] });
  assert.equal((await appUpdateFeed(env, "com.instapped.app")).announcement, undefined);
  const { announcement } = await saveAnnouncement(env, { title: "Holiday sale", body: "30% off Pro", where: ["play"], push: true, ctaUrl: "https://instapped.com" });
  const f = await appUpdateFeed(env, "com.instapped.app");
  assert.equal(f.announcement.title, "Holiday sale");
  assert.equal(f.announcement.url, "https://instapped.com");
  assert.ok(f.announcement.id.startsWith(announcement.id + ":"), "id changes when the announcement is edited, so it notifies again");
});

test("feedback is stored, rate limited and managed from the inbox", async () => {
  const bad = await call("/feedback", { method: "POST", body: { message: "hi" } });
  assert.equal(bad.r.status, 400);
  const badMail = await call("/feedback", { method: "POST", body: { message: "The build failed twice", email: "nope" } });
  assert.equal(badMail.r.status, 400);
  const ok = await call("/feedback", { method: "POST", headers: { "CF-Connecting-IP": "1.2.3.4" }, body: { kind: "bug", message: "The build failed twice today.", email: "me@example.com", context: { edition: "play-billing", appVersion: "1.0.0 (3)", lastError: "x".repeat(900) } } });
  assert.equal(ok.r.status, 200);
  assert.equal(ok.json.received, true);
  const list = await owner("/admin/feedback");
  assert.equal(list.json.feedback.length, 1);
  const r = list.json.feedback[0];
  assert.equal(r.kind, "bug");
  assert.equal(r.status, "new");
  assert.equal(r.context.lastError.length, 400, "long fields are trimmed");
  assert.equal(list.json.unread, 1);
  const stats = await owner("/admin/stats");
  assert.equal(stats.json.feedback.unread, 1, "home shows unread feedback");
  await owner("/admin/feedback/update", { id: r.id, status: "done" });
  assert.equal((await owner("/admin/feedback")).json.unread, 0);
  for (let i = 0; i < 6; i++) await submitFeedback(env, { message: "Another useful report " + i }, { ip: "9.9.9.9" });
  await assert.rejects(submitFeedback(env, { message: "One report too many" }, { ip: "9.9.9.9" }), /several reports/);
  await submitFeedback(env, { message: "A different person can still send" }, { ip: "8.8.8.8" });
  await owner("/admin/feedback/delete", { id: r.id });
  assert.equal((await owner("/admin/feedback")).json.feedback.length, 7, "6 + 1 from another person");
});

test("help articles: validated, saved, and only showing ones are public", async () => {
  assert.throws(() => cleanArticle({ title: "", body: "Some text here" }), /title/);
  assert.throws(() => cleanArticle({ title: "T", body: "short" }), /sentence/);
  const a = await owner("/admin/help", { article: { title: "Custom domains", body: "Point your domain to your host first.", category: "tip", order: 5 } });
  assert.equal(a.json.created, true);
  await owner("/admin/help", { article: { id: "t-blank", title: "Blank screen (updated)", body: "Replaces the built-in article.", category: "tip" } });
  await owner("/admin/help", { article: { title: "Hidden draft", body: "Not ready to show yet.", enabled: false } });
  const pub = await call("/help");
  assert.equal(pub.r.headers.get("Access-Control-Allow-Origin"), "*");
  assert.deepEqual(pub.json.articles.map((x) => x.title), ["Custom domains", "Blank screen (updated)"]);
  assert.equal((await owner("/admin/help")).json.articles.length, 3);
  await owner("/admin/help/delete", { id: "t-blank" });
  assert.equal((await call("/help")).json.articles.length, 1);
});

test("owner routes stay owner-only", async () => {
  for (const path of ["/admin/app-updates", "/admin/feedback", "/admin/help"]) {
    const { r } = await call(path);
    assert.equal(r.status, 401, path);
  }
});

test("the bundled HTML edition (app pages) may call the API; other sites may not", async () => {
  const app = await call("/feedback", { method: "POST", headers: { Origin: "https://appassets.androidplatform.net" }, body: { message: "Sent from the app edition" } });
  assert.equal(app.r.headers.get("Access-Control-Allow-Origin"), "https://appassets.androidplatform.net");
  const web = await call("/feedback", { method: "POST", headers: { Origin: "https://create.instapped.com" }, body: { message: "Sent from the website" } });
  assert.equal(web.r.headers.get("Access-Control-Allow-Origin"), "https://create.instapped.com");
  const evil = await call("/feedback", { method: "POST", headers: { Origin: "https://evil.example" }, body: { message: "Sent from elsewhere" } });
  assert.equal(evil.r.headers.get("Access-Control-Allow-Origin"), "https://create.instapped.com");
  const pre = await worker.fetch(new Request("https://api.instapped.com/build", { method: "OPTIONS", headers: { Origin: "https://appassets.androidplatform.net" } }), env);
  assert.equal(pre.headers.get("Access-Control-Allow-Origin"), "https://appassets.androidplatform.net");
});
