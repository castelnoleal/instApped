// Large source uploads.
//
// A build request carries small sources inside its JSON. Larger ones would not fit in
// the Worker's memory, so the page sends them in parts first:
//
//   POST /upload/start  {size, licenseKey, signingAccessToken, packageName} -> {token, partBytes, parts}
//   POST /upload/part?index=N   (X-Upload-Token, body: the part as base64)  -> {receipt}
//   POST /build         {..., sourceUpload: {token, receipts: [...]}}
//
// Each part is stored as a Git blob and joined to the build's branch when the build is
// queued. Tokens and receipts are signed, so nothing is remembered between requests and a
// build can only use parts that were sent for it.
import { safeEqual } from "./billing.js";

export const MAX_SOURCE_BYTES = 150 * 1024 * 1024; // Pro, Business and passes
export const FREE_SOURCE_BYTES = 20 * 1024 * 1024;
export const PART_BYTES = 4 * 1024 * 1024;
const TOKEN_MS = 3 * 60 * 60 * 1000;

const enc = new TextEncoder();
const fail = (message, status, code) => Object.assign(new Error(message), { status, code });
const base64Length = (bytes) => Math.ceil(bytes / 3) * 4;
const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

async function sign(env, text) {
  const secret = env.LICENSE_SECRET || env.GITHUB_TOKEN;
  if (!secret) throw fail("The build service isn't configured for large uploads.", 503);
  const key = await crypto.subtle.importKey("raw", enc.encode("upload:" + secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(text))));
}

/** Free visitors get twice as many uploads a day as builds, so a broken upload can be retried. */
async function uploadAllowed(env, ip) {
  if (!env.LICENSES) return true;
  const limit = 2 * Math.max(1, Number(env.FREE_DAILY_BUILDS || 5));
  const key = `upload:${new Date().toISOString().slice(0, 10)}:${ip}`;
  try {
    const used = Number((await env.LICENSES.get(key)) || 0);
    if (used >= limit) return false;
    await env.LICENSES.put(key, String(used + 1), { expirationTtl: 60 * 60 * 30 });
  } catch { /* storage trouble must not stop a build */ }
  return true;
}

export async function startUpload(env, { size, tier, ip }) {
  const bytes = Number(size);
  if (!Number.isInteger(bytes) || bytes < 1) throw fail("The upload size is missing.", 400);
  if (bytes > MAX_SOURCE_BYTES) throw fail(`Uploaded source is too large. Keep the file under ${MAX_SOURCE_BYTES / 1048576} MB.`, 413);
  if (tier === "free" && bytes > FREE_SOURCE_BYTES) throw fail(`Files over ${FREE_SOURCE_BYTES / 1048576} MB need instApped Pro, which takes up to ${MAX_SOURCE_BYTES / 1048576} MB. Add a license key or promo code in Settings, or make the file smaller.`, 402, "upgrade_required");
  if (tier === "free" && !(await uploadAllowed(env, ip))) throw fail("You've reached today's limit for large uploads on the free plan. Try again tomorrow, or use a Pro license.", 429, "free_limit");
  const body = `${crypto.randomUUID()}.${bytes}.${Date.now() + TOKEN_MS}`;
  return { token: `${body}.${await sign(env, body)}`, partBytes: PART_BYTES, parts: Math.ceil(bytes / PART_BYTES) };
}

async function readToken(env, token) {
  const [id, size, expires, signature, extra] = String(token || "").split(".");
  if (!signature || extra !== undefined || !safeEqual(signature, await sign(env, `${id}.${size}.${expires}`))) throw fail("This upload isn't valid. Build again.", 400);
  if (Date.now() > Number(expires)) throw fail("This upload took too long and expired. Build again.", 410);
  return { id, size: Number(size), parts: Math.ceil(Number(size) / PART_BYTES) };
}

export async function storePart(env, gh, { token, index, body }) {
  const upload = await readToken(env, token);
  const i = Number(index);
  if (index === null || index === "" || !Number.isInteger(i) || i < 0 || i >= upload.parts) throw fail("Unknown upload part.", 400);
  const bytes = i === upload.parts - 1 ? upload.size - i * PART_BYTES : PART_BYTES;
  const content = await body();
  if (content.length !== base64Length(bytes)) throw fail("This part arrived incomplete.", 400, "part_incomplete");
  const blob = await gh(env, `/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/git/blobs`, { method: "POST", body: JSON.stringify({ encoding: "base64", content }) });
  return { receipt: `${blob.sha}.${await sign(env, `${upload.id}.${i}.${blob.sha}`)}` };
}

/** Checks every receipt and returns the blob of each part, in order. */
export async function uploadedParts(env, { token, receipts } = {}) {
  const upload = await readToken(env, token);
  if (!Array.isArray(receipts) || receipts.length !== upload.parts) throw fail("Some parts of the upload are missing. Build again.", 400);
  return Promise.all(receipts.map(async (receipt, i) => {
    const [sha, signature] = String(receipt || "").split(".");
    if (!/^[0-9a-f]{40}$/.test(sha) || !safeEqual(signature || "", await sign(env, `${upload.id}.${i}.${sha}`))) throw fail("Some parts of the upload aren't valid. Build again.", 400);
    return sha;
  }));
}

/** Adds the stored parts to the build's branch in one commit. */
export async function attachParts(env, gh, { branch, base, shas, message }) {
  const repo = `/repos/${env.GITHUB_OWNER}/${env.GITHUB_REPO}/git`;
  const post = (path, body, method = "POST") => gh(env, repo + path, { method, body: JSON.stringify(body) });
  const head = (await gh(env, `${repo}/ref/heads/${branch}`)).object.sha;
  const tree = await post("/trees", { base_tree: head, tree: shas.map((sha, i) => ({ path: `${base}/source-${String(i).padStart(4, "0")}.bin`, mode: "100644", type: "blob", sha })) });
  const commit = await post("/commits", { message, tree: tree.sha, parents: [head] });
  await post(`/refs/heads/${branch}`, { sha: commit.sha }, "PATCH");
}
