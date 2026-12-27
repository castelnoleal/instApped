// Large source uploads: parts are signed, stored once and joined to the build's branch.
// Run with: node --test tests/uploads.test.mjs
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import worker from "../cloudflare-worker/worker.js";
import { FREE_SOURCE_BYTES, MAX_SOURCE_BYTES, PART_BYTES } from "../cloudflare-worker/uploads.js";
import { issueLicense } from "../cloudflare-worker/billing.js";

const SECRET = "test-license-secret-0123456789";
const build = { appName: "Big App", packageName: "com.big.app", versionName: "1.0.0", versionCode: 1, sourceMode: "native", nativeFramework: "react-native", sourceFileName: "big.zip" };
let env, blobs, trees, moved, puts, dispatched, perRequest;

beforeEach(() => {
  blobs = new Map(); trees = []; moved = []; puts = []; dispatched = []; perRequest = 0;
  const store = new Map();
  env = {
    GITHUB_TOKEN: "gh", GITHUB_OWNER: "o", GITHUB_REPO: "r", CASTEL_SIGNING_ACCESS_TOKEN: "owner-token", LICENSE_SECRET: SECRET,
    LICENSES: { get: async (k) => store.get(k) ?? null, put: async (k, v) => { store.set(k, v); } },
  };
  globalThis.fetch = async (url, opt = {}) => {
    perRequest++;
    const path = String(url).replace("https://api.github.com/repos/o/r", ""), body = opt.body ? JSON.parse(opt.body) : null;
    const json = (d) => new Response(JSON.stringify(d), { status: 200 });
    if (path === "/git/blobs") { const sha = createHash("sha1").update(body.content).digest("hex"); blobs.set(sha, Buffer.from(body.content, "base64")); return json({ sha }); }
    if (path.startsWith("/git/ref/heads/")) return json({ object: { sha: path.endsWith("main") ? "main" : "head" } });
    if (path === "/git/trees") { trees.push(body); return json({ sha: "tree" }); }
    if (path === "/git/commits") return json({ sha: "commit" });
    if (opt.method === "PATCH") { moved.push([path, body]); return json({}); }
    if (path.endsWith("/dispatches")) { dispatched.push(path); return json({}); }
    if (opt.method === "PUT") puts.push([path, body]);
    return json({});
  };
});

const call = async (path, body, headers = {}) => {
  perRequest = 0;
  const r = await worker.fetch(new Request("https://api.instapped.com" + path, { method: "POST", headers, body: typeof body === "string" ? body : JSON.stringify(body) }), env);
  return { status: r.status, json: await r.json(), requests: perRequest };
};
const sendPart = (token, i, bytes) => call("/upload/part?index=" + i, Buffer.from(bytes).toString("base64"), { "X-Upload-Token": token });
async function upload(data, extra = {}) {
  const start = await call("/upload/start", { size: data.length, ...extra });
  assert.equal(start.status, 200, start.json.error);
  const receipts = [];
  for (let i = 0; i < start.json.parts; i++) receipts.push((await sendPart(start.json.token, i, data.subarray(i * PART_BYTES, (i + 1) * PART_BYTES))).json.receipt);
  return { token: start.json.token, receipts };
}
const data = Buffer.alloc(2 * PART_BYTES + 1234, "instApped");

test("a large project arrives whole, in order, in one commit", async () => {
  const sourceUpload = await upload(data);
  const r = await call("/build", { ...build, sourceUpload });
  assert.equal(r.status, 202, r.json.error);
  assert.ok(r.requests < 50, "stays under Cloudflare's 50 requests per call");
  const manifest = JSON.parse(Buffer.from(puts.find(([p]) => p.endsWith("manifest.json"))[1].content, "base64"));
  assert.equal(manifest.sourceChunkCount, 3);
  assert.equal(manifest.sourceUploaded, true);
  assert.equal(trees.length, 1);
  assert.deepEqual(trees[0].tree.map((t) => t.path), [0, 1, 2].map((i) => `build-inputs/${r.json.buildId}/source-000${i}.bin`));
  assert.ok(Buffer.concat(trees[0].tree.map((t) => blobs.get(t.sha))).equals(data));
  assert.equal(moved[0][0], `/git/refs/heads/build-${r.json.buildId}`);
  assert.match(dispatched[0], /build-native\.yml/);
});

test("HTML and ZIP apps can be large too", async () => {
  const r = await call("/build", { ...build, sourceMode: "html", sourceUpload: await upload(data) });
  assert.equal(r.status, 202, r.json.error);
  assert.match(dispatched[0], /build-app\.yml/);
});

test("Free takes 20 MB; Pro, Business and passes take 150 MB", async () => {
  assert.equal(FREE_SOURCE_BYTES, 20 * 1024 * 1024);
  assert.equal(MAX_SOURCE_BYTES, 150 * 1024 * 1024);
  const exp = Date.now() + 86400000, start = (size, extra) => call("/upload/start", { size, packageName: "com.big.app", ...extra });
  assert.equal((await start(FREE_SOURCE_BYTES)).status, 200);
  const free = await start(FREE_SOURCE_BYTES + 1);
  assert.equal(free.status, 402);
  assert.equal(free.json.code, "upgrade_required");
  assert.equal(free.json.requiredPlan, "pro");
  assert.match(free.json.error, /over 20 MB need instApped Pro/);
  for (const plan of ["pro", "business"]) {
    const licenseKey = await issueLicense(SECRET, { plan, exp, ref: plan });
    assert.equal((await start(MAX_SOURCE_BYTES, { licenseKey })).json.parts, 38);
    const over = await start(MAX_SOURCE_BYTES + 1, { licenseKey });
    assert.equal(over.status, 413);
    assert.match(over.json.error, /under 150 MB/);
  }
  assert.equal((await start(MAX_SOURCE_BYTES, { signingAccessToken: "owner-token" })).status, 200);
  const pass = await issueLicense(SECRET, { plan: "app", exp, ref: "p", pkg: "com.big.app" });
  assert.equal((await start(MAX_SOURCE_BYTES, { licenseKey: pass })).status, 200);
  assert.equal((await start(MAX_SOURCE_BYTES, { licenseKey: pass, packageName: "com.other.app" })).status, 402, "a pass covers only its own app");
  const old = await issueLicense(SECRET, { plan: "pro", exp: Date.now() - 1, ref: "old" });
  assert.equal((await start(MAX_SOURCE_BYTES, { licenseKey: old })).status, 402);
  assert.equal((await start(0)).status, 400);
});

test("parts must be complete, belong to the upload and carry a valid token", async () => {
  const { token } = (await call("/upload/start", { size: data.length })).json;
  const cut = await sendPart(token, 0, data.subarray(0, 100));
  assert.equal(cut.status, 400);
  assert.equal(cut.json.code, "part_incomplete");
  assert.equal((await sendPart(token, 3, data.subarray(0, PART_BYTES))).status, 400);
  assert.equal((await call("/upload/part", "AAAA", { "X-Upload-Token": token })).status, 400);
  const [id, , exp, sig] = token.split(".");
  assert.equal((await sendPart(`${id}.4.${exp}.${sig}`, 0, "abcd")).status, 400, "the size can't be changed");
  assert.equal((await sendPart("", 0, "abcd")).status, 400);
  assert.equal(blobs.size, 0);
});

test("a build can't use missing, swapped or made-up parts", async () => {
  const a = await upload(data), b = await upload(Buffer.alloc(data.length, "other"));
  const tryWith = async (receipts, token = a.token) => (await call("/build", { ...build, sourceUpload: { token, receipts } })).status;
  assert.equal(await tryWith(a.receipts.slice(1)), 400);
  assert.equal(await tryWith([a.receipts[1], a.receipts[0], a.receipts[2]]), 400);
  assert.equal(await tryWith([b.receipts[0], ...a.receipts.slice(1)]), 400);
  assert.equal(await tryWith(["a".repeat(40) + ".x", ...a.receipts.slice(1)]), 400);
  assert.equal(await tryWith(a.receipts, "x.y.z.w"), 400);
  assert.equal(dispatched.length, 0);
});

test("an old upload expires", async (t) => {
  const { token } = (await call("/upload/start", { size: 10 })).json;
  t.mock.method(Date, "now", () => new Date().getTime() + 4 * 3600e3);
  assert.equal((await sendPart(token, 0, "0123456789")).status, 410);
});

test("free visitors have a daily limit; Pro does not", async () => {
  for (let i = 0; i < 10; i++) assert.equal((await call("/upload/start", { size: 10 })).status, 200);
  assert.equal((await call("/upload/start", { size: 10 })).status, 429);
  const licenseKey = await issueLicense(SECRET, { plan: "pro", exp: Date.now() + 86400000, ref: "x" });
  assert.equal((await call("/upload/start", { size: 10, licenseKey })).status, 200);
});
