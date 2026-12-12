// Unit tests for the free trial (one per phone, survives reinstalls) and
// premium codes. Run with: node --test tests/trial-codes.test.mjs
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import worker from "../cloudflare-worker/worker.js";
import { verifyLicense, APP_PASS_EXP, issueLicense } from "../cloudflare-worker/billing.js";

const SECRET = "test-license-secret-0123456789";
const OWNER = "owner-token-abc";
const device = (s) => createHash("sha256").update("phone-" + s).digest("hex");

function kv() {
  const m = new Map();
  return {
    m,
    get: async (k) => (m.has(k) ? m.get(k) : null),
    put: async (k, v) => { m.set(k, String(v)); },
    delete: async (k) => { m.delete(k); },
    list: async ({ prefix = "" } = {}) => ({ keys: [...m.keys()].filter((k) => k.startsWith(prefix)).map((name) => ({ name })), list_complete: true }),
  };
}

let env, integrity;
beforeEach(() => {
  env = { CASTEL_SIGNING_ACCESS_TOKEN: OWNER, LICENSE_SECRET: SECRET, LICENSES: kv(), GITHUB_TOKEN: "gh", GITHUB_OWNER: "o", GITHUB_REPO: "r" };
  integrity = null;
  globalThis.fetch = async (url, opt = {}) => {
    url = String(url);
    if (url === "https://oauth2.googleapis.com/token") return new Response(JSON.stringify({ access_token: "tok", expires_in: 3600 }), { status: 200 });
    if (url.startsWith("https://playintegrity.googleapis.com/v1/")) {
      assert.equal(opt.headers.Authorization, "Bearer tok");
      return integrity(JSON.parse(opt.body));
    }
    throw new Error("unexpected fetch " + url);
  };
});

const call = async (path, body, headers = {}) => {
  const r = await worker.fetch(new Request("https://api.instapped.com" + path, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body || {}) }), env);
  return { status: r.status, json: await r.json() };
};
const owner = (path, body) => call(path, { ownerToken: OWNER, ...body });

// -------------------------------------------------------------------- trial

test("a phone gets one 3-day Pro trial; asking again never starts a new one", async () => {
  const d = device(1);
  const before = await call("/trial/status", { device: d });
  assert.equal(before.json.used, false);
  assert.equal(before.json.days, 3);

  const t = await call("/trial/start", { device: d, packageName: "com.instapped.app" });
  assert.equal(t.status, 200);
  assert.equal(t.json.started, true);
  assert.equal(t.json.active, true);
  const v = await verifyLicense(SECRET, t.json.key);
  assert.equal(v.valid, true);
  assert.equal(v.plan, "pro");
  assert.ok(Math.abs(v.exp - (Date.now() + 3 * 86400000)) < 5000);

  // Reinstall: the app has no key any more, but the server still knows the phone.
  const again = await call("/trial/start", { device: d });
  assert.equal(again.json.started, undefined);
  assert.equal(again.json.exp, t.json.exp, "same trial, same end date");
  const status = await call("/trial/status", { device: d });
  assert.equal(status.json.active, true);
  assert.equal(status.json.key, t.json.key, "status restores the running trial after a reinstall");

  // The verify endpoint marks it as a trial.
  const ver = await call("/license/verify", { key: t.json.key });
  assert.equal(ver.json.trial, true);
});

test("an ended trial stays ended, with no key handed back", async () => {
  const d = device(2);
  await call("/trial/start", { device: d });
  const k = [...env.LICENSES.m.keys()].find((x) => x.startsWith("trial:"));
  const rec = JSON.parse(env.LICENSES.m.get(k));
  rec.exp = Date.now() - 1000;
  env.LICENSES.m.set(k, JSON.stringify(rec));
  const s = await call("/trial/start", { device: d });
  assert.equal(s.json.active, false);
  assert.equal(s.json.used, true);
  assert.equal(s.json.key, undefined);
  assert.match(s.json.message, /ended/);
});

test("the store never holds the raw device ID, and bad IDs are refused", async () => {
  const d = device(3);
  await call("/trial/start", { device: d });
  for (const [k, v] of env.LICENSES.m) { assert.ok(!k.includes(d)); assert.ok(!v.includes(d)); }
  assert.equal((await call("/trial/start", { device: "not-a-device" })).status, 400);
});

test("TRIAL_INTEGRITY=required needs a passing Play Integrity verdict", async () => {
  env.TRIAL_INTEGRITY = "required";
  env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON = JSON.stringify({ client_email: "sa@x.iam.gserviceaccount.com", private_key: await testKey() });
  const d = device(4);
  const no = await call("/trial/start", { device: d, packageName: "com.instapped.app" });
  assert.equal(no.status, 403, "no token, no trial");

  const { json: { nonce } } = await call("/trial/nonce", { device: d });
  integrity = ({ integrity_token }) => new Response(JSON.stringify({ tokenPayloadExternal: {
    requestDetails: { requestPackageName: "com.instapped.app", nonce },
    appIntegrity: { appRecognitionVerdict: integrity_token === "good-token-xxxxxxxxxxxx" ? "PLAY_RECOGNIZED" : "UNRECOGNIZED_VERSION" },
    deviceIntegrity: { deviceRecognitionVerdict: ["MEETS_DEVICE_INTEGRITY"] },
  } }), { status: 200 });
  const bad = await call("/trial/start", { device: d, nonce, integrityToken: "bad-token-xxxxxxxxxxxxx", packageName: "com.instapped.app" });
  assert.equal(bad.status, 403);
  assert.match(bad.json.error, /Google Play/);
  const ok = await call("/trial/start", { device: d, nonce, integrityToken: "good-token-xxxxxxxxxxxx", packageName: "com.instapped.app" });
  assert.equal(ok.status, 200);
  assert.equal(ok.json.active, true);

  // A nonce for another phone doesn't work.
  const other = await call("/trial/start", { device: device(5), nonce, integrityToken: "good-token-xxxxxxxxxxxx", packageName: "com.instapped.app" });
  assert.equal(other.status, 400);
});

test("too many new trials from one network in a day are refused", async () => {
  env.TRIAL_IP_DAILY = "2";
  const h = { "CF-Connecting-IP": "1.2.3.4" };
  assert.equal((await call("/trial/start", { device: device(10) }, h)).status, 200);
  assert.equal((await call("/trial/start", { device: device(11) }, h)).status, 200);
  assert.equal((await call("/trial/start", { device: device(12) }, h)).status, 429);
  assert.equal((await call("/trial/start", { device: device(10) }, h)).status, 200, "an existing trial still answers");
});

// -------------------------------------------------------------------- codes

test("only the owner can create codes", async () => {
  const r = await call("/admin/codes", { plan: "pro", days: 30 });
  assert.equal(r.status, 401);
});

test("owner creates codes; redeeming gives a key with the code's length", async () => {
  const c = await owner("/admin/codes", { plan: "business", days: 30, maxUses: 2, quantity: 3, note: "Promo" });
  assert.equal(c.status, 200);
  assert.equal(c.json.codes.length, 3);
  assert.match(c.json.codes[0].code, /^IA-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  const code = c.json.codes[0].code;

  const r = await call("/license/redeem", { code: code.toLowerCase(), device: device(20) });
  assert.equal(r.status, 200);
  const v = await verifyLicense(SECRET, r.json.key);
  assert.equal(v.plan, "business");
  assert.ok(Math.abs(v.exp - (Date.now() + 30 * 86400000)) < 5000);
  assert.equal((await call("/license/verify", { key: r.json.key })).json.code, true);

  assert.equal((await call("/license/redeem", { code, device: device(20) })).status, 409, "same phone can't redeem twice");
  assert.equal((await call("/license/redeem", { code, device: device(21) })).status, 200);
  assert.equal((await call("/license/redeem", { code, device: device(22) })).status, 410, "max uses reached");

  const l = await worker.fetch(new Request("https://api.instapped.com/admin/codes", { headers: { "X-Castel-Signing-Access": OWNER } }), env).then((x) => x.json());
  assert.equal(l.codes.length, 3);
  assert.equal(l.codes.find((x) => x.code === code).uses, 2);
  assert.equal(l.codes.find((x) => x.code === code).refs, undefined, "list hides refs");
});

test("lifetime codes, custom codes, redeem-by dates and disabling", async () => {
  const life = await owner("/admin/codes", { plan: "pro", lifetime: true, code: "kodex vip" });
  assert.equal(life.json.codes[0].code, "KODEX-VIP");
  const r = await call("/license/redeem", { code: "KODEX-VIP" });
  assert.equal(r.json.lifetime, true);
  assert.equal((await verifyLicense(SECRET, r.json.key)).exp, APP_PASS_EXP);
  assert.equal((await owner("/admin/codes", { plan: "pro", days: 5, code: "KODEX-VIP" })).status, 409);

  assert.equal((await owner("/admin/codes", { plan: "pro", days: 5, redeemBy: Date.now() - 1000 })).status, 400);
  const timed = await owner("/admin/codes", { plan: "pro", days: 5, redeemBy: Date.now() + 86400000, maxUses: 10 });
  const tc = timed.json.codes[0].code;
  const rec = JSON.parse(env.LICENSES.m.get("code:" + tc));
  rec.redeemBy = Date.now() - 1;
  env.LICENSES.m.set("code:" + tc, JSON.stringify(rec));
  const late = await call("/license/redeem", { code: tc });
  assert.equal(late.status, 410);
  assert.match(late.json.error, /expired/);

  const d = await owner("/admin/codes", { plan: "pro", days: 7, maxUses: 5 });
  const dc = d.json.codes[0].code;
  const got = await call("/license/redeem", { code: dc, device: device(30) });
  const off = await owner("/admin/codes/disable", { code: dc, revokeKeys: true });
  assert.equal(off.json.revoked, 1);
  assert.equal((await call("/license/redeem", { code: dc, device: device(31) })).status, 410);
  assert.equal((await call("/license/verify", { key: got.json.key })).json.valid, false, "keys from a disabled code are revoked");
  assert.equal((await call("/license/redeem", { code: "NOPE-NOPE" })).status, 404);
});

test("a code extends an active license of the same plan, not a trial", async () => {
  const c = await owner("/admin/codes", { plan: "pro", days: 10, maxUses: 5 });
  const code = c.json.codes[0].code;
  const curExp = Date.now() + 20 * 86400000;
  const cur = await issueLicense(SECRET, { plan: "pro", exp: curExp, ref: "cs_x" });
  const r = await call("/license/redeem", { code, currentKey: cur, device: device(40) });
  assert.ok(Math.abs(r.json.exp - (curExp + 10 * 86400000)) < 5000);

  const trial = (await call("/trial/start", { device: device(41) })).json.key;
  const r2 = await call("/license/redeem", { code, currentKey: trial, device: device(41) });
  assert.ok(Math.abs(r2.json.exp - (Date.now() + 10 * 86400000)) < 5000, "trial days aren't stacked");

  const biz = await issueLicense(SECRET, { plan: "business", exp: Date.now() + 86400000, ref: "cs_b" });
  assert.equal((await call("/license/redeem", { code, currentKey: biz, device: device(42) })).status, 409, "no downgrade");
});

test("owner can issue lifetime Pro and Business keys", async () => {
  const r = await owner("/admin/license", { plan: "business", lifetime: true, note: "Partner" });
  assert.equal(r.status, 200);
  assert.equal(r.json.lifetime, true);
  assert.equal((await verifyLicense(SECRET, r.json.key)).exp, APP_PASS_EXP);
});

test("deviceTrust reaches the build manifest only for the owner", async () => {
  const puts = [];
  globalThis.fetch = async (url, opt = {}) => {
    url = String(url);
    if (url.startsWith("https://api.github.com")) {
      if (url.includes("/git/ref/heads/main")) return new Response(JSON.stringify({ object: { sha: "abc" } }), { status: 200 });
      if (opt.method === "PUT") puts.push({ path: url.split("/contents/")[1], body: JSON.parse(opt.body) });
      return new Response("{}", { status: 201 });
    }
    throw new Error("unexpected fetch " + url);
  };
  const base = { appName: "instApped", packageName: "com.instapped.app", versionName: "1.0.0", versionCode: 1, sourceMode: "website", sourceUrl: "https://create.instapped.com/", deviceTrust: true, orientation: "fullUser" };
  const manifest = () => JSON.parse(Buffer.from(puts.find((p) => p.path.endsWith("manifest.json")).body.content, "base64").toString());
  const mine = await worker.fetch(new Request("https://api.instapped.com/build", { method: "POST", body: JSON.stringify({ ...base, signingAccessToken: OWNER }) }), env);
  assert.equal(mine.status, 202, await mine.clone().text());
  assert.equal(manifest().deviceTrust, true);
  assert.equal(manifest().orientation, "fullUser");
  puts.length = 0;
  const theirs = await worker.fetch(new Request("https://api.instapped.com/build", { method: "POST", body: JSON.stringify({ ...base, packageName: "com.someone.app" }) }), env);
  assert.equal(theirs.status, 202, await theirs.clone().text());
  assert.equal(manifest().deviceTrust, undefined);
});

async function testKey() {
  const { generateKeyPairSync } = await import("node:crypto");
  return generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({ type: "pkcs8", format: "pem" });
}


// -------------------------------------------------------------------- codes: edit

test("owner can edit a code: uses, length, redeem-by, note, turn back on", async () => {
  const c = (await owner("/admin/codes", { plan: "pro", days: 7, maxUses: 1, code: "EDIT-ME" })).json.codes[0];
  assert.equal((await call("/license/redeem", { code: c.code, device: device(60) })).status, 200);
  assert.equal((await call("/license/redeem", { code: c.code, device: device(61) })).status, 410, "used up");
  const u = await owner("/admin/codes/update", { code: "edit-me", maxUses: 3, days: 14, plan: "business", note: "More seats" });
  assert.equal(u.status, 200);
  assert.equal(u.json.maxUses, 3);
  assert.equal(u.json.refs, undefined);
  const r = await call("/license/redeem", { code: c.code, device: device(61) });
  assert.equal(r.status, 200);
  assert.equal(r.json.plan, "business");
  assert.ok(Math.abs(r.json.exp - (Date.now() + 14 * 86400000)) < 5000);
  await owner("/admin/codes/disable", { code: c.code });
  assert.equal((await call("/license/redeem", { code: c.code, device: device(62) })).status, 410);
  await owner("/admin/codes/update", { code: c.code, enabled: true, lifetime: true });
  const life = await call("/license/redeem", { code: c.code, device: device(62) });
  assert.equal(life.json.lifetime, true);
  assert.equal((await owner("/admin/codes/update", { code: c.code, maxUses: 0 })).status, 400);
  assert.equal((await owner("/admin/codes/update", { code: "NOPE-NOPE" })).status, 404);
  assert.equal((await call("/admin/codes/update", { code: c.code, maxUses: 9 })).status, 401, "owner only");
});

// -------------------------------------------------------------------- banner ad

const getAd = async () => {
  const r = await worker.fetch(new Request("https://api.instapped.com/ad"), env);
  return { status: r.status, json: await r.json(), cors: r.headers.get("access-control-allow-origin") };
};

test("the owner's banner ad is served to every copy of the factory", async () => {
  let a = await getAd();
  assert.equal(a.status, 200);
  assert.equal(a.json.ad, null, "nothing saved: the factory uses its built-in ad");
  assert.equal(a.cors, "*");

  assert.equal((await call("/admin/ad", { ad: { title: "x" } })).status, 401, "owner only");
  const bad = await owner("/admin/ad", { ad: { title: "Hi", url: "javascript:alert(1)" } });
  assert.equal(bad.status, 400);
  const saved = await owner("/admin/ad", { ad: { title: "Holiday sale", label: "instApped Pro", cta: "See plans", url: "#plans", background: "#000000", accent: "#ff0000", html: "<script>x</script>", evil: 1, returnMinutes: 5 } });
  assert.equal(saved.status, 200);
  assert.equal(saved.json.ad.html, undefined, "only known fields are kept");
  assert.equal(saved.json.ad.evil, undefined);
  a = await getAd();
  assert.equal(a.json.ad.title, "Holiday sale");
  assert.equal(a.json.ad.returnMinutes, 5);
  assert.equal((await owner("/admin/ad", { ad: { title: "x", returnMinutes: 999 } })).json.ad.returnMinutes, 3, "out-of-range falls back to 3 minutes");
  assert.equal(a.json.ad.accent, "#ff0000");
  assert.ok(a.json.ad.id);

  const off = await owner("/admin/ad", { ad: { enabled: false } });
  assert.equal(off.json.ad.enabled, false);
  const reset = await owner("/admin/ad/reset", {});
  assert.equal(reset.status, 200);
  assert.equal((await getAd()).json.ad, null);
});

test("the ad endpoint still answers without the store", async () => {
  delete env.LICENSES;
  assert.equal((await getAd()).json.ad, null);
  assert.equal((await owner("/admin/ad", { ad: { title: "x" } })).status, 503);
});

test("a phone's promo-code license comes back after an update or reinstall", async () => {
  const code = (await owner("/admin/codes", { plan: "pro", days: 30, maxUses: 5, code: "KEEP-ME" })).json.codes[0].code;
  assert.equal((await call("/license/restore", { device: device("x") })).json.found, false, "nothing to restore yet");
  const r = await call("/license/redeem", { code, device: device("x") });
  assert.equal(r.status, 200);
  const back = await call("/license/restore", { device: device("x") });
  assert.equal(back.json.found, true);
  assert.equal(back.json.key, r.json.key, "the same license, with the same end date");
  assert.equal(back.json.exp, r.json.exp);
  assert.equal(back.json.plan, "pro");
  assert.equal((await call("/license/restore", { device: device("other") })).json.found, false, "other phones get nothing");
  assert.equal((await call("/license/restore", {})).json.found, false, "browsers without a phone ID get nothing");
  const lic = await verifyLicense(SECRET, r.json.key);
  await owner("/admin/revoke", { ref: lic.ref });
  assert.equal((await call("/license/restore", { device: device("x") })).json.found, false, "revoked licenses don't come back");
});

test("a better promo replaces the remembered one; a lesser one doesn't", async () => {
  const biz = (await owner("/admin/codes", { plan: "business", days: 30, code: "BIZ-30" })).json.codes[0].code;
  const pro = (await owner("/admin/codes", { plan: "pro", days: 365, code: "PRO-365" })).json.codes[0].code;
  await call("/license/redeem", { code: biz, device: device("y") });
  await call("/license/redeem", { code: pro, device: device("y") });
  assert.equal((await call("/license/restore", { device: device("y") })).json.plan, "business");
});

test("only HTML builds may keep another address's data (localDomain)", async () => {
  const puts = [];
  globalThis.fetch = async (url, opt = {}) => {
    url = String(url);
    if (url.startsWith("https://api.github.com")) {
      if (url.includes("/git/ref/heads/main")) return new Response(JSON.stringify({ object: { sha: "abc" } }), { status: 200 });
      if (opt.method === "PUT") puts.push({ path: url.split("/contents/")[1], body: JSON.parse(opt.body) });
      return new Response("{}", { status: 201 });
    }
    throw new Error("unexpected fetch " + url);
  };
  const manifest = () => JSON.parse(Buffer.from(puts.find((p) => p.path.endsWith("manifest.json")).body.content, "base64").toString());
  const html = Buffer.from("<!doctype html><title>x</title><p>hi</p>").toString("base64");
  const base = { appName: "instApped", packageName: "com.instapped.create", versionName: "1.1.0", versionCode: 4 };
  let r = await worker.fetch(new Request("https://api.instapped.com/build", { method: "POST", body: JSON.stringify({ ...base, sourceMode: "html", sourceBase64: html, sourceFileName: "instapped-app.html", localDomain: "https://Create.instapped.com/" }) }), env);
  assert.equal(r.status, 202, await r.clone().text());
  assert.equal(manifest().localDomain, "create.instapped.com");
  puts.length = 0;
  r = await worker.fetch(new Request("https://api.instapped.com/build", { method: "POST", body: JSON.stringify({ ...base, sourceMode: "html", sourceBase64: html, sourceFileName: "a.html", localDomain: "not a domain" }) }), env);
  assert.equal(manifest().localDomain, undefined, "invalid addresses are dropped");
  puts.length = 0;
  r = await worker.fetch(new Request("https://api.instapped.com/build", { method: "POST", body: JSON.stringify({ ...base, sourceMode: "website", sourceUrl: "https://create.instapped.com/", localDomain: "create.instapped.com" }) }), env);
  assert.equal(manifest().localDomain, undefined, "website apps never get it");
});
