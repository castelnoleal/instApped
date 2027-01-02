// Unit tests for the build service (cloudflare-worker): plans, license keys
// and plan enforcement on /build. There is no online checkout.
// Run with: node --test tests/
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import worker from "../cloudflare-worker/worker.js";
import { issueLicense, verifyLicense, premiumFeaturesUsed, APP_PASS_EXP } from "../cloudflare-worker/billing.js";
import { adminIssue } from "../cloudflare-worker/owner.js";
import { localPricing, currencyForCountry } from "../cloudflare-worker/currency.js";

const SECRET = "test-license-secret-0123456789";
const OWNER = "owner-token-abc";

function kv() {
  const m = new Map();
  return { m, get: async (k) => (m.has(k) ? m.get(k) : null), put: async (k, v) => { m.set(k, v); } };
}

let env, calls, sessions, githubPuts;
beforeEach(() => {
  calls = [];
  githubPuts = [];
  sessions = new Map();
  env = {
    GITHUB_TOKEN: "gh", GITHUB_OWNER: "o", GITHUB_REPO: "r",
    CASTEL_SIGNING_ACCESS_TOKEN: OWNER,
    LICENSE_SECRET: SECRET,
    LICENSES: kv(),
  };
  globalThis.fetch = async (url, opt = {}) => {
    url = String(url);
    calls.push({ url, opt });
    if (url.startsWith("https://api.github.com")) {
      if (url.includes("/git/ref/heads/main")) return new Response(JSON.stringify({ object: { sha: "abc" } }), { status: 200 });
      if (opt.method === "PUT") githubPuts.push({ path: url.split("/contents/")[1], body: JSON.parse(opt.body) });
      return new Response("{}", { status: 201 });
    }
    throw new Error("unexpected fetch " + url);
  };
});

const call = async (path, { method = "GET", body, headers = {} } = {}) => {
  const r = await worker.fetch(new Request("https://api.instapped.com" + path, { method, headers, body: body == null ? undefined : typeof body === "string" ? body : JSON.stringify(body) }), env);
  return { status: r.status, json: await r.json() };
};
const manifestOf = () => JSON.parse(Buffer.from(githubPuts.find((p) => p.path.endsWith("manifest.json")).body.content, "base64").toString());
const baseBuild = { appName: "Test App", packageName: "com.test.app", versionName: "1.0.0", versionCode: 1, sourceMode: "website", sourceUrl: "https://example.com" };

// ------------------------------------------------------------ license keys

test("license keys verify, carry the plan, and reject tampering and expiry", async () => {
  const exp = Date.now() + 86400000;
  const key = await issueLicense(SECRET, { plan: "pro", exp, ref: "cs_1" });
  assert.match(key, /^IAL1\.[\w-]+\.[\w-]+$/);
  const ok = await verifyLicense(SECRET, key);
  assert.equal(ok.valid, true);
  assert.equal(ok.plan, "pro");
  const [, body, sig] = key.split(".");
  const forged = Buffer.from(JSON.stringify({ v: 1, plan: "business", exp, ref: "cs_1" })).toString("base64url");
  assert.equal((await verifyLicense(SECRET, `IAL1.${forged}.${sig}`)).valid, false, "changing the plan breaks the signature");
  assert.equal((await verifyLicense("other-secret", key)).valid, false, "a different secret rejects the key");
  const old = await issueLicense(SECRET, { plan: "pro", exp: Date.now() - 1000, ref: "x" });
  const expired = await verifyLicense(SECRET, old);
  assert.equal(expired.valid, false);
  assert.equal(expired.expired, true);
  assert.equal((await verifyLicense(SECRET, "garbage")).valid, false);
  assert.equal((await verifyLicense("", key)).valid, false);
  assert.ok(body.length > 10);
});

test("premium feature detection", () => {
  assert.deepEqual(premiumFeaturesUsed({}), []);
  assert.deepEqual(premiumFeaturesUsed({ themeColor: "#080b14", splashBackground: "#080B14" }), []);
  const ids = premiumFeaturesUsed({ signing: true, splashMode: "art", themeColor: "#FFFFFF", updateAlerts: true, pageNotifications: true }).map((f) => f.id);
  assert.deepEqual(ids, ["signing", "splashArt", "colours", "updateAlerts", "pageNotifications"]);
});

test("GET /plans lists the plans with peso prices and there is no checkout", async () => {
  const { status, json } = await call("/plans");
  assert.equal(status, 200);
  assert.deepEqual(json.plans.map((p) => p.id), ["free", "launch", "pro", "app", "business"]);
  assert.equal(json.currency, "PHP");
  assert.equal(json.paymentsEnabled, undefined);
  const by = Object.fromEntries(json.plans.map((p) => [p.id, p.prices]));
  assert.deepEqual(by.pro, { monthly: 49900, annual: 499000 });
  assert.deepEqual(by.business, { monthly: 169000, annual: 1690000 });
  assert.deepEqual(by.app, { once: 149000 });
  assert.deepEqual(by.launch, { once: 29900 });
  assert.equal(json.local, undefined, "no conversion without a known country");
  for (const path of ["/checkout", "/license/claim", "/license/recover", "/webhooks/paymongo"]) {
    const r = await call(path, { method: "POST", body: {} });
    assert.ok([401, 404, 405, 503].includes(r.status), path + " is gone (got " + r.status + ")");
  }
});

test("prices convert to the visitor's currency from their country and today's rate", async () => {
  assert.equal(currencyForCountry("us"), "USD");
  assert.equal(currencyForCountry("DE"), "EUR");
  assert.equal(currencyForCountry("JP"), "JPY");
  assert.equal(currencyForCountry("PH"), "PHP");
  assert.equal(currencyForCountry("ZZ"), "");
  const real = globalThis.fetch;
  let rateCalls = 0;
  globalThis.fetch = async (url) => {
    if (String(url).startsWith("https://open.er-api.com/v6/latest/PHP")) { rateCalls++; return new Response(JSON.stringify({ result: "success", rates: { PHP: 1, USD: 0.0172, EUR: 0.0159 } }), { status: 200 }); }
    return real(url);
  };
  try {
    const us = await localPricing({ cf: { country: "US" } });
    assert.equal(us.currency, "USD");
    assert.equal(us.rate, 0.0172);
    assert.equal(us.country, "US");
    const de = await localPricing({ cf: { country: "DE" } });
    assert.equal(de.currency, "EUR");
    assert.equal(rateCalls, 1, "the rate feed is cached between visitors");
    assert.equal(await localPricing({ cf: { country: "PH" } }), null, "Filipino visitors keep pesos");
    assert.equal(await localPricing({}), null, "no country, no conversion");
    assert.equal(await localPricing({ cf: { country: "JP" } }), null, "a currency missing from the feed stays in pesos");
    const payload = (await import("../cloudflare-worker/billing.js")).plansPayload(env, us);
    assert.equal(payload.local.currency, "USD");
  } finally { globalThis.fetch = real; }
});

test("free builds work, get the instApped badge, and premium options return 402", async () => {
  const ok = await call("/build", { method: "POST", body: baseBuild });
  assert.equal(ok.status, 202);
  assert.equal(ok.json.tier, "free");
  const m = manifestOf();
  assert.equal(m.brandBadge, true);
  assert.equal(m.tier, "free");
  for (const extra of [{ signing: true }, { splashMode: "art", splashBase64: "AAAA", splashFileName: "s.png" }, { themeColor: "#FFFFFF" }, { updateAlerts: true }, { pageNotifications: true }]) {
    const r = await call("/build", { method: "POST", body: { ...baseBuild, ...extra } });
    assert.equal(r.status, 402, JSON.stringify(extra));
    assert.equal(r.json.code, "upgrade_required");
    assert.ok(r.json.features.length === 1);
  }
});

test("a Pro license unlocks premium options and removes the badge; expired keys don't", async () => {
  const key = await issueLicense(SECRET, { plan: "pro", exp: Date.now() + 86400000, ref: "cs_p" });
  const r = await call("/build", { method: "POST", body: { ...baseBuild, licenseKey: key, signing: true, themeColor: "#FFFFFF", updateAlerts: true } });
  assert.equal(r.status, 202);
  assert.equal(r.json.tier, "pro");
  assert.equal(r.json.signing, true);
  const m = manifestOf();
  assert.equal(m.brandBadge, false);
  assert.equal(m.signing, true);
  assert.equal(m.themeColor, "#FFFFFF");
  const old = await issueLicense(SECRET, { plan: "pro", exp: Date.now() - 1, ref: "cs_old" });
  const denied = await call("/build", { method: "POST", body: { ...baseBuild, licenseKey: old, signing: true } });
  assert.equal(denied.status, 402);
  assert.match(denied.json.error, /expired/);
});

test("revoked licenses fall back to free", async () => {
  const key = await issueLicense(SECRET, { plan: "business", exp: Date.now() + 86400000, ref: "cs_rev" });
  await env.LICENSES.put("revoked:cs_rev", "1");
  const r = await call("/build", { method: "POST", body: { ...baseBuild, licenseKey: key, signing: true } });
  assert.equal(r.status, 402);
  assert.match(r.json.error, /revoked/);
});

test("the owner token counts as Business and is the only way to request test builds", async () => {
  const owner = await call("/build", { method: "POST", body: { ...baseBuild, signing: true, signingAccessToken: OWNER, testBuild: true } });
  assert.equal(owner.status, 202);
  assert.equal(owner.json.tier, "business");
  const stranger = await call("/build", { method: "POST", body: { ...baseBuild, testBuild: true } });
  assert.equal(stranger.status, 403);
  const v = await call("/license/verify", { method: "POST", body: { ownerToken: OWNER } });
  assert.equal(v.json.plan, "business");
});

test("free plan daily build limit", async () => {
  env.FREE_DAILY_BUILDS = "2";
  const headers = { "CF-Connecting-IP": "203.0.113.9", "Content-Type": "application/json" };
  assert.equal((await call("/build", { method: "POST", body: baseBuild, headers })).status, 202);
  assert.equal((await call("/build", { method: "POST", body: baseBuild, headers })).status, 202);
  const third = await call("/build", { method: "POST", body: baseBuild, headers });
  assert.equal(third.status, 429);
  assert.equal(third.json.code, "free_limit");
  const key = await issueLicense(SECRET, { plan: "pro", exp: Date.now() + 86400000, ref: "cs_q" });
  assert.equal((await call("/build", { method: "POST", body: { ...baseBuild, licenseKey: key }, headers })).status, 202, "paid plans aren't limited");
});

test("health reports the premium revision", async () => {
  const { json } = await call("/health");
  assert.equal(json.revision, "instapped-native-v1");
});

// ------------------------------------------------------------- App Pass

test("App Pass keys carry their package ID, which can't be changed", async () => {
  const key = await issueLicense(SECRET, { plan: "app", exp: APP_PASS_EXP, ref: "cs_a", pkg: "com.shop.app" });
  const v = await verifyLicense(SECRET, key);
  assert.equal(v.valid, true);
  assert.equal(v.plan, "app");
  assert.equal(v.pkg, "com.shop.app");
  const sig = key.split(".")[2];
  const forged = Buffer.from(JSON.stringify({ v: 1, plan: "app", exp: APP_PASS_EXP, ref: "cs_a", pkg: "com.other.app" })).toString("base64url");
  assert.equal((await verifyLicense(SECRET, `IAL1.${forged}.${sig}`)).valid, false, "changing the package breaks the signature");
  await assert.rejects(issueLicense(SECRET, { plan: "app", exp: APP_PASS_EXP, ref: "x" }), /package ID/);
  await assert.rejects(issueLicense(SECRET, { plan: "app", exp: APP_PASS_EXP, ref: "x", pkg: "Not A Package" }), /package ID/);
});

test("an App Pass unlocks Pro features only for its own app", async () => {
  const key = await issueLicense(SECRET, { plan: "app", exp: APP_PASS_EXP, ref: "cs_a", pkg: "com.test.app" });
  const r = await call("/build", { method: "POST", body: { ...baseBuild, licenseKey: key, signing: true, themeColor: "#FFFFFF" } });
  assert.equal(r.status, 202);
  assert.equal(r.json.tier, "pro");
  assert.equal(manifestOf().brandBadge, false);
  assert.equal(manifestOf().signing, true);
  const other = await call("/build", { method: "POST", body: { ...baseBuild, packageName: "com.other.app", licenseKey: key, signing: true } });
  assert.equal(other.status, 402);
  assert.match(other.json.error, /App Pass is for com\.test\.app/);
  const freeOther = await call("/build", { method: "POST", body: { ...baseBuild, packageName: "com.other.app", licenseKey: key } });
  assert.equal(freeOther.status, 202, "free options still build for other apps");
  assert.equal(freeOther.json.tier, "free");
});

test("an App Pass build isn't held to the free daily limit", async () => {
  env.FREE_DAILY_BUILDS = "1";
  const key = await issueLicense(SECRET, { plan: "app", exp: APP_PASS_EXP, ref: "cs_a", pkg: "com.test.app" });
  for (let i = 0; i < 3; i++) assert.equal((await call("/build", { method: "POST", body: { ...baseBuild, licenseKey: key } })).status, 202);
});

test("the owner can issue a complimentary App Pass", async () => {
  await assert.rejects(adminIssue(env, { plan: "app" }), /package ID/);
  const out = await adminIssue(env, { plan: "app", pkg: "com.gift.app", note: "launch partner" });
  assert.equal(out.plan, "app");
  assert.equal(out.pkg, "com.gift.app");
  assert.equal(out.name, "App Pass");
  const v = await verifyLicense(SECRET, out.key);
  assert.equal(v.pkg, "com.gift.app");
});

// ----------------------------------------------------------- Launch Pass

test("an ended Launch Pass falls back to Free and points to the App Pass", async () => {
  const key = await issueLicense(SECRET, { plan: "launch", exp: Date.now() - 1000, ref: "cs_l", pkg: "com.test.app" });
  const r = await call("/build", { method: "POST", body: { ...baseBuild, licenseKey: key, signing: true } });
  assert.equal(r.status, 402);
  assert.match(r.json.error, /Launch Pass for com\.test\.app has ended\. Get an App Pass/);
  const v = await call("/license/verify", { method: "POST", body: { key } });
  assert.equal(v.json.valid, false);
  assert.equal(v.json.expired, true);
  assert.equal(v.json.pkg, "com.test.app");
});

test("the owner can issue a Launch Pass", async () => {
  const out = await adminIssue(env, { plan: "launch", pkg: "com.gift.app" });
  assert.equal(out.plan, "launch");
  assert.ok(Math.abs(out.exp - (Date.now() + 7 * 86400000)) < 5000);
});

test("the Music player switch reaches the build manifest; off leaves auto-detection alone", async () => {
  const on = await call("/build", { method: "POST", body: { ...baseBuild, mediaPlayer: true } });
  assert.equal(on.status, 202);
  assert.equal(manifestOf().mediaPlayer, true);
  githubPuts = [];
  await call("/build", { method: "POST", body: { ...baseBuild, mediaPlayer: false } });
  assert.equal("mediaPlayer" in manifestOf(), false);
});

// ------------------------------------------------------------ Create an App builder (instapped.com/builder)

test("the builder on instapped.com may call the API, and its HTML builds use the normal HTML path", async () => {
  const { createRequire } = await import("node:module");
  const require = createRequire(import.meta.url);
  const core = require("../site/builder/core.js");
  const templates = require("../site/builder/templates.js");
  const { readFileSync } = await import("node:fs");
  const runtime = readFileSync(new URL("../site/builder/runtime.js", import.meta.url), "utf8");
  const verify = await worker.fetch(new Request("https://api.instapped.com/license/verify", { method: "POST", headers: { Origin: "https://instapped.com", "Content-Type": "application/json" }, body: JSON.stringify({ key: "nope" }) }), env);
  assert.equal(verify.headers.get("Access-Control-Allow-Origin"), "https://instapped.com");
  const other = await worker.fetch(new Request("https://api.instapped.com/license/verify", { method: "POST", headers: { Origin: "https://instapped.com.evil.example" }, body: "{}" }), env);
  assert.equal(other.headers.get("Access-Control-Allow-Origin"), "https://create.instapped.com");
  const p = core.fromTemplate(templates.TEMPLATES.find((t) => t.id === "cafe"), "Harbor Café");
  p.app.packageName = "com.castel.harbor";
  const body = core.buildRequest(p, { runtime, licenseKey: "", premium: false, autoIcon: "data:image/png;base64,iVBORw0KGgo=" });
  const r = await worker.fetch(new Request("https://api.instapped.com/build", { method: "POST", headers: { Origin: "https://instapped.com", "Content-Type": "application/json" }, body: JSON.stringify(body) }), env);
  assert.equal(r.status, 202);
  assert.equal(r.headers.get("Access-Control-Allow-Origin"), "https://instapped.com");
  const m = manifestOf();
  assert.equal(m.sourceMode, "html");
  assert.equal(m.sourceFileName, "index.html");
  assert.equal(m.packageName, "com.castel.harbor");
  assert.equal(m.tier, "free");
  assert.equal(m.brandBadge, true);
  assert.equal(m.offlineStorage, true);
  const source = githubPuts.filter((x) => /source-\d+\.bin$/.test(x.path)).map((x) => x.body.content).join("");
  const html = Buffer.from(source, "base64").toString("utf8");
  assert.match(html, /IABuilderRuntime/);
  assert.match(html, /Fresh every morning/);
  assert.match(html, /Content-Security-Policy/);
});

test("app projects (React Native, Expo, Flutter…) go to the native build workflow", async () => {
  const r = await call("/build", { method: "POST", body: { ...baseBuild, sourceMode: "native", sourceUrl: "", nativeFramework: "react-native", sourceFileName: "MyApp.zip", sourceBase64: "UEsFBgAAAAAAAAAAAAAAAAAAAAAAAA==" } });
  assert.equal(r.status, 202);
  assert.equal(r.json.sourceType, "native");
  const m = manifestOf();
  assert.equal(m.sourceMode, "native");
  assert.equal(m.nativeFramework, "react-native");
  assert.equal(m.sourceType, "App project (react-native)");
  assert.equal(m.sourceChunkCount, 1);
  assert.ok(calls.some((c) => c.url.includes("/actions/workflows/build-native.yml/dispatches")));
  assert.ok(!calls.some((c) => c.url.includes("/actions/workflows/build-app.yml/dispatches")));
  // An unknown framework name is dropped (the workflow detects it), and a project must be a ZIP.
  calls.length = 0; githubPuts.length = 0;
  assert.equal((await call("/build", { method: "POST", body: { ...baseBuild, sourceMode: "native", nativeFramework: "rm -rf", sourceFileName: "a.zip", sourceBase64: "UEsFBg==" } })).status, 202);
  assert.equal(manifestOf().nativeFramework, "");
  assert.equal((await call("/build", { method: "POST", body: { ...baseBuild, sourceMode: "native", sourceFileName: "a.html", sourceBase64: "PGgxPg==" } })).status, 400);
  assert.equal((await call("/build", { method: "POST", body: { ...baseBuild, sourceMode: "native", sourceFileName: "a.zip" } })).status, 400);
});

// ------------------------------------------------------------ iPhone and iPad builds

test("/build sends iPhone builds to the iOS workflow without Android-only options", async () => {
  const r = await call("/build", { method: "POST", body: { ...baseBuild, platform: "ios", signing: true, updateAlerts: true, playBilling: true } });
  assert.equal(r.status, 202);
  const m = manifestOf();
  assert.equal(m.platform, "ios");
  assert.equal(m.signing, false);
  assert.equal(m.updateAlerts, false);
  assert.equal(m.playBilling, false);
  assert.ok(calls.some((c) => c.url.includes("/actions/workflows/build-ios.yml/dispatches")));
  assert.ok(!calls.some((c) => c.url.includes("/actions/workflows/build-app.yml/dispatches")));
  assert.equal((await call("/build", { method: "POST", body: { ...baseBuild, platform: "ios", sourceMode: "native", sourceFileName: "a.zip", sourceBase64: "UEsFBg==" } })).status, 400);
  // The plan rules are the same as for Android.
  assert.equal((await call("/build", { method: "POST", body: { ...baseBuild, platform: "ios", themeColor: "#FFFFFF" } })).status, 402);
});

test("/build without a platform stays an Android build", async () => {
  await call("/build", { method: "POST", body: baseBuild });
  assert.equal(manifestOf().platform, undefined);
  assert.ok(calls.some((c) => c.url.includes("/actions/workflows/build-app.yml/dispatches")));
});
