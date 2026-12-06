// Free trial for the Google Play app of instApped.
//
// One trial per phone, recorded on the build service, so uninstalling,
// clearing data or reinstalling never starts a new one.
//
// - The app's CastelTrust bridge gives a device ID: SHA-256 of the phone's
//   Android ID and the package name. Android keeps that ID across uninstalls
//   (it only changes after a factory reset).
// - The service stores trial:<HMAC(device ID)> in the LICENSES KV namespace
//   with no expiry, and issues a normal signed Pro license key that ends when
//   the trial ends. Builds are checked on the server, so changing the phone's
//   clock or the page can't extend it.
// - With TRIAL_INTEGRITY=required, a trial only starts when Google Play
//   Integrity confirms the request comes from the real instApped app from
//   Google Play on a genuine phone, so it can't be scripted with made-up IDs.
//
// Variables:
//   TRIAL_DAYS       trial length in days (default 3)
//   TRIAL_PLAN       "pro" (default) or "business"
//   TRIAL_INTEGRITY  "auto" (default): check Play Integrity when the app sends a token
//                    "required": no trial without a passing Play Integrity verdict
//                    "off": never check
//   TRIAL_IP_DAILY   new trials allowed per IP address per day (default 6)

import { issueLicense, safeEqual, PLAN_INFO } from "./billing.js";
import { accessToken, playPackages } from "./play.js";

const enc = new TextEncoder();
const DEVICE_RE = /^[0-9a-f]{64}$/;
const NONCE_MAX_AGE = 10 * 60000;
const INTEGRITY_SCOPE = "https://www.googleapis.com/auth/playintegrity";

export const trialDays = (env) => {
  const d = Math.round(Number(env?.TRIAL_DAYS || 3));
  return d >= 1 && d <= 30 ? d : 3;
};
export const trialPlan = (env) => (env?.TRIAL_PLAN === "business" ? "business" : "pro");
export const integrityMode = (env) => (["required", "off"].includes(env?.TRIAL_INTEGRITY) ? env.TRIAL_INTEGRITY : "auto");

const fail = (message, status, extra = {}) => Object.assign(new Error(message), { status, ...extra });

function b64url(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
const b64urlText = (t) => b64url(enc.encode(t));
function fromB64urlText(s) {
  const pad = s.length % 4 ? "=".repeat(4 - (s.length % 4)) : "";
  return new TextDecoder().decode(Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/") + pad), (c) => c.charCodeAt(0)));
}

async function hmac(secret, data) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}
const hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

export function validDevice(v) { return typeof v === "string" && DEVICE_RE.test(v); }

/** The KV key for a device. Keyed with LICENSE_SECRET so the store never holds the raw ID. */
export async function deviceKey(env, device) {
  return hex(await hmac(env.LICENSE_SECRET, "trial-device." + device));
}

function needStore(env) {
  if (!env.LICENSE_SECRET) throw fail("Licensing isn't configured on the build service.", 503);
  if (!env.LICENSES) throw fail("Free trials need the LICENSES store on the build service. Add Workers KV Storage: Edit to the Cloudflare token, then re-run Deploy instApped Build Bridge.", 503);
}

function describe(env, rec, now = Date.now()) {
  const active = rec.exp > now;
  return {
    ok: true,
    used: true,
    active,
    plan: rec.plan,
    name: PLAN_INFO[rec.plan]?.name || "Pro",
    start: rec.start,
    exp: rec.exp,
    days: trialDays(env),
    ...(active ? { key: rec.key } : {}),
    message: active ? "" : `Your free trial ended on ${new Date(rec.exp).toISOString().slice(0, 10)}. Trials are once per phone.`,
  };
}

async function readTrial(env, device) {
  const raw = await env.LICENSES.get("trial:" + (await deviceKey(env, device)));
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

/** Has this phone used its trial? Returns the key again while it's running (e.g. after a reinstall). */
export async function trialStatus(env, { device }) {
  needStore(env);
  if (!validDevice(device)) throw fail("This app can't identify the phone for a free trial.", 400);
  const rec = await readTrial(env, device);
  if (rec) {
    if (await env.LICENSES.get("revoked:" + rec.ref)) return { ...describe(env, { ...rec, exp: Math.min(rec.exp, Date.now()) }), revoked: true, message: "This phone's free trial was ended." };
    return describe(env, rec);
  }
  return { ok: true, used: false, active: false, plan: trialPlan(env), name: PLAN_INFO[trialPlan(env)].name, days: trialDays(env), integrity: integrityMode(env) };
}

/** A short-lived signed nonce for Play Integrity, tied to the device. */
export async function trialNonce(env, { device }, now = Date.now()) {
  if (!env.LICENSE_SECRET) throw fail("Licensing isn't configured on the build service.", 503);
  if (!validDevice(device)) throw fail("This app can't identify the phone for a free trial.", 400);
  const body = `${device}.${now}`;
  const sig = b64url(await hmac(env.LICENSE_SECRET, "trial-nonce." + body));
  return { ok: true, nonce: b64urlText(`${body}.${sig}`), integrity: integrityMode(env) };
}

async function checkNonce(env, nonce, device, now = Date.now()) {
  let text = "";
  try { text = fromB64urlText(String(nonce || "")); } catch { return false; }
  const [d, t, sig] = text.split(".");
  if (d !== device || !(now - Number(t) < NONCE_MAX_AGE) || Number(t) > now + 60000) return false;
  return safeEqual(sig, b64url(await hmac(env.LICENSE_SECRET, `trial-nonce.${d}.${t}`)));
}

/** Ask Google to decode a Play Integrity token and check the verdict. */
export async function checkIntegrity(env, { token, nonce, packageName }, fetchImpl = fetch) {
  const pkg = String(packageName || "");
  if (!playPackages(env).includes(pkg)) return { ok: false, reason: "This app isn't allowed to start instApped trials." };
  const auth = await accessToken(env, INTEGRITY_SCOPE);
  const r = await fetchImpl(`https://playintegrity.googleapis.com/v1/${encodeURIComponent(pkg)}:decodeIntegrityToken`, {
    method: "POST",
    headers: { Authorization: "Bearer " + auth, "Content-Type": "application/json" },
    body: JSON.stringify({ integrity_token: String(token) }),
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) return { ok: false, config: r.status === 403 || r.status === 401, reason: "Google Play couldn't check this app" + (d?.error?.message ? `: ${d.error.message}` : ".") };
  const p = d.tokenPayloadExternal || {};
  const req = p.requestDetails || {};
  if (req.requestPackageName !== pkg || req.nonce !== nonce) return { ok: false, reason: "The Play Integrity answer doesn't match this request." };
  if (p.appIntegrity?.appRecognitionVerdict !== "PLAY_RECOGNIZED") return { ok: false, reason: "Free trials need instApped installed from Google Play." };
  const verdicts = p.deviceIntegrity?.deviceRecognitionVerdict || [];
  if (!verdicts.includes("MEETS_DEVICE_INTEGRITY") && !verdicts.includes("MEETS_STRONG_INTEGRITY")) return { ok: false, reason: "Free trials aren't available on this phone (it didn't pass Google Play's device check)." };
  return { ok: true };
}

async function ipAllowed(env, ip) {
  const limit = Math.max(1, Number(env.TRIAL_IP_DAILY || 6));
  const k = `trialip:${new Date().toISOString().slice(0, 10)}:${ip}`;
  const n = Number((await env.LICENSES.get(k)) || 0);
  if (n >= limit) return false;
  await env.LICENSES.put(k, String(n + 1), { expirationTtl: 60 * 60 * 30 });
  return true;
}

/**
 * Start the free trial for a phone, once. Calling it again returns the same trial
 * (its key while it runs, or "ended"), never a new one.
 */
export async function startTrial(env, { device, nonce, integrityToken, packageName, ip = "unknown" }, fetchImpl = fetch) {
  needStore(env);
  if (!validDevice(device)) throw fail("This app can't identify the phone for a free trial.", 400);
  const existing = await readTrial(env, device);
  if (existing) return describe(env, existing);

  const mode = integrityMode(env);
  if (mode !== "off") {
    const hasToken = typeof integrityToken === "string" && integrityToken.length > 20;
    if (!hasToken && mode === "required") throw fail("Free trials need the instApped app from Google Play. Update the app and try again.", 403, { code: "integrity" });
    if (hasToken) {
      if (!(await checkNonce(env, nonce, device))) throw fail("The trial request expired. Try again.", 400, { code: "nonce" });
      const v = await checkIntegrity(env, { token: integrityToken, nonce, packageName }, fetchImpl).catch((e) => ({ ok: false, config: true, reason: e.message }));
      // In "auto" mode a Play Integrity set-up problem on our side doesn't block people;
      // a failed verdict always does.
      if (!v.ok && (mode === "required" || !v.config)) throw fail(v.reason, 403, { code: "integrity" });
    }
  }
  if (!(await ipAllowed(env, ip))) throw fail("Too many free trials were started from this network today. Try again tomorrow.", 429);

  const start = Date.now();
  const plan = trialPlan(env);
  const exp = start + trialDays(env) * 86400000;
  const id = await deviceKey(env, device);
  const ref = "trial:" + id.slice(0, 16);
  const key = await issueLicense(env.LICENSE_SECRET, { plan, exp, ref });
  const rec = { plan, start, exp, ref, key, pkg: String(packageName || "").slice(0, 150) };
  await env.LICENSES.put("trial:" + id, JSON.stringify(rec));
  return { ...describe(env, rec), started: true };
}
