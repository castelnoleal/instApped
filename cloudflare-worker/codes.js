// Premium codes: short codes the owner creates and hands out (promos,
// giveaways, resellers, clients). Redeeming one gives a normal signed license
// key, so it works in the Play app, on create.instapped.com and in builds.
//
// KV (LICENSES):
//   code:<CODE>              {plan, days, redeemBy, maxUses, uses, note, at, disabled, refs[]}
//   coderedeem:<CODE>:<who>  "1" once a phone (or license) has redeemed that code
//
// days = 0 means lifetime. redeemBy = 0 means the code itself never expires.

import { issueLicense, verifyLicense, tierRank, PLAN_INFO, APP_PASS_EXP } from "./billing.js";
import { validDevice, deviceKey } from "./trial.js";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I
const CODE_RE = /^[A-Z0-9][A-Z0-9-]{3,31}$/;
const MAX_REFS = 500;
const fail = (message, status) => Object.assign(new Error(message), { status });

export function normalizeCode(v) {
  return String(v || "").trim().toUpperCase().replace(/[\s_]+/g, "-").replace(/-+/g, "-");
}

export function randomCode() {
  const b = new Uint8Array(12);
  crypto.getRandomValues(b);
  const c = Array.from(b, (x) => ALPHABET[x % ALPHABET.length]).join("");
  return `IA-${c.slice(0, 4)}-${c.slice(4, 8)}-${c.slice(8, 12)}`;
}

function needStore(env) {
  if (!env.LICENSE_SECRET) throw fail("Set LICENSE_SECRET first.", 503);
  if (!env.LICENSES) throw fail("Promo codes need the LICENSES store on the build service. Add Workers KV Storage: Edit to the Cloudflare token, then re-run Deploy instApped Build Bridge.", 503);
}

async function readCode(env, code) {
  const raw = await env.LICENSES.get("code:" + code);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

/** Owner: create one or more codes. */
export async function createCodes(env, { plan, days, lifetime, redeemBy, maxUses, quantity, code, note }) {
  needStore(env);
  if (!["pro", "business"].includes(plan)) throw fail("Codes can unlock Pro or Business.", 400);
  const d = lifetime ? 0 : Math.round(Number(days));
  if (!lifetime && !(d >= 1 && d <= 3660)) throw fail("Days must be between 1 and 3660, or choose lifetime.", 400);
  let by = 0;
  if (redeemBy) {
    by = typeof redeemBy === "number" ? redeemBy : Date.parse(String(redeemBy));
    if (!Number.isFinite(by)) throw fail("The redeem-by date isn't valid.", 400);
    if (by <= Date.now()) throw fail("The redeem-by date must be in the future.", 400);
  }
  const uses = Math.round(Number(maxUses || 1));
  if (!(uses >= 1 && uses <= 100000)) throw fail("Uses per code must be between 1 and 100000.", 400);
  const qty = Math.round(Number(quantity || 1));
  if (!(qty >= 1 && qty <= 100)) throw fail("Create between 1 and 100 codes at a time.", 400);
  const custom = normalizeCode(code);
  if (custom) {
    if (qty !== 1) throw fail("A custom code can only be created one at a time.", 400);
    if (!CODE_RE.test(custom)) throw fail("Custom codes use 4–32 letters, numbers and dashes.", 400);
    if (await readCode(env, custom)) throw fail("That code already exists.", 409);
  }
  const out = [];
  for (let i = 0; i < qty; i++) {
    let c = custom;
    while (!c) { const r = randomCode(); if (!(await readCode(env, r))) c = r; }
    const rec = { plan, days: d, redeemBy: by, maxUses: uses, uses: 0, note: String(note || "").slice(0, 200), at: Date.now(), disabled: false, refs: [] };
    await env.LICENSES.put("code:" + c, JSON.stringify(rec));
    out.push({ code: c, ...rec });
  }
  return { codes: out, plan, name: PLAN_INFO[plan].name, days: d, redeemBy: by, maxUses: uses };
}

/** Owner: every code on record. */
export async function listCodes(env) {
  if (!env.LICENSES) return { available: false, codes: [] };
  const out = [];
  let cursor;
  do {
    const l = await env.LICENSES.list({ prefix: "code:", limit: 1000, ...(cursor ? { cursor } : {}) });
    for (const k of l.keys || []) {
      let rec = {};
      try { rec = JSON.parse(await env.LICENSES.get(k.name)); } catch {}
      const { refs, ...rest } = rec || {};
      out.push({ code: k.name.slice(5), ...rest, redeemed: (refs || []).length });
    }
    cursor = l.list_complete === false ? l.cursor : null;
  } while (cursor && out.length < 3000);
  out.sort((a, b) => (b.at || 0) - (a.at || 0));
  return { available: true, codes: out };
}

/** Owner: stop a code from being redeemed; optionally revoke the keys it already gave out. */
export async function disableCode(env, { code, revokeKeys }) {
  needStore(env);
  const c = normalizeCode(code);
  const rec = await readCode(env, c);
  if (!rec) throw fail("That code doesn't exist.", 404);
  rec.disabled = true;
  await env.LICENSES.put("code:" + c, JSON.stringify(rec));
  let revoked = 0;
  if (revokeKeys) for (const ref of rec.refs || []) { await env.LICENSES.put("revoked:" + ref, String(Date.now())); revoked++; }
  return { code: c, disabled: true, revoked };
}

/**
 * Redeem a code. Returns a license key. Redeeming extends an active license of
 * the same plan (or a lower one) instead of replacing its remaining time.
 */
export async function redeemCode(env, { code, device, currentKey }) {
  needStore(env);
  const c = normalizeCode(code);
  if (!CODE_RE.test(c)) throw fail("That isn't a valid code.", 400);
  const rec = await readCode(env, c);
  if (!rec) throw fail("That code isn't valid. Check it and try again.", 404);
  if (rec.disabled) throw fail("That code is no longer active.", 410);
  if (rec.redeemBy && rec.redeemBy <= Date.now()) throw fail("That code expired on " + new Date(rec.redeemBy).toISOString().slice(0, 10) + ".", 410);
  if ((rec.uses || 0) >= rec.maxUses) throw fail("That code has already been used.", 410);

  let who = "";
  if (validDevice(device)) who = "d" + (await deviceKey(env, device)).slice(0, 24);
  if (who && (await env.LICENSES.get(`coderedeem:${c}:${who}`))) throw fail("This phone has already redeemed that code.", 409);

  const now = Date.now();
  let start = now;
  if (currentKey) {
    const cur = await verifyLicense(env.LICENSE_SECRET, currentKey);
    if (cur.valid && !cur.pkg) {
      if (tierRank(cur.plan) > tierRank(rec.plan) && rec.days) throw fail(`You already have instApped ${PLAN_INFO[cur.plan].name}, which includes everything this code unlocks.`, 409);
      if (tierRank(cur.plan) <= tierRank(rec.plan) && cur.exp > now && !String(cur.ref || "").startsWith("trial:")) start = cur.exp;
    }
  }
  const exp = rec.days ? Math.min(start + rec.days * 86400000, APP_PASS_EXP) : APP_PASS_EXP;
  rec.uses = (rec.uses || 0) + 1;
  const ref = `code:${c}:${rec.uses}`;
  const key = await issueLicense(env.LICENSE_SECRET, { plan: rec.plan, exp, ref });
  if ((rec.refs || []).length < MAX_REFS) (rec.refs = rec.refs || []).push(ref);
  await env.LICENSES.put("code:" + c, JSON.stringify(rec));
  if (who) {
    await env.LICENSES.put(`coderedeem:${c}:${who}`, String(now));
    // Remember the phone's best promo license, so it comes back after an app
    // update that starts with empty storage, a reinstall or cleared app data.
    const prev = await readDeviceLicense(env, who);
    const better = !prev || prev.exp <= now || tierRank(rec.plan) > tierRank(prev.plan) || (tierRank(rec.plan) === tierRank(prev.plan) && exp >= prev.exp);
    if (better) await env.LICENSES.put(`devlic:${who}`, JSON.stringify({ key, plan: rec.plan, exp, ref, code: c, at: now }));
  }
  return { ok: true, key, plan: rec.plan, name: PLAN_INFO[rec.plan].name, exp, lifetime: !rec.days, code: c };
}

async function readDeviceLicense(env, who) {
  try { const raw = await env.LICENSES.get(`devlic:${who}`); return raw ? JSON.parse(raw) : null; } catch { return null; }
}

/**
 * The promo-code license this phone redeemed, if it's still running and wasn't revoked.
 * The app asks for it when it starts without a license on the phone.
 */
export async function restoreDeviceLicense(env, { device }, now = Date.now()) {
  needStore(env);
  if (!validDevice(device)) return { ok: true, found: false };
  const who = "d" + (await deviceKey(env, device)).slice(0, 24);
  const rec = await readDeviceLicense(env, who);
  if (!rec) return { ok: true, found: false };
  const lic = await verifyLicense(env.LICENSE_SECRET, rec.key);
  if (!lic.valid || !(lic.exp > now)) return { ok: true, found: false, expired: lic.exp > 0 && lic.exp <= now };
  if (await env.LICENSES.get("revoked:" + (lic.ref || rec.ref))) return { ok: true, found: false, revoked: true };
  return { ok: true, found: true, key: rec.key, plan: lic.plan, name: PLAN_INFO[lic.plan].name, exp: lic.exp, lifetime: lic.exp >= APP_PASS_EXP };
}

/**
 * Owner: change a code after it's made: plan, length, redeem-by date, people allowed,
 * note, or turn it back on. Keys already given out keep the terms they were issued with.
 */
export async function updateCode(env, { code, plan, days, lifetime, redeemBy, maxUses, note, enabled }) {
  needStore(env);
  const c = normalizeCode(code);
  const rec = await readCode(env, c);
  if (!rec) throw fail("That code doesn't exist.", 404);
  if (plan !== undefined) {
    if (!["pro", "business"].includes(plan)) throw fail("Codes can unlock Pro or Business.", 400);
    rec.plan = plan;
  }
  if (lifetime === true) rec.days = 0;
  else if (days !== undefined && days !== null && days !== "") {
    const d = Math.round(Number(days));
    if (!(d >= 1 && d <= 3660)) throw fail("Days must be between 1 and 3660, or choose lifetime.", 400);
    rec.days = d;
  }
  if (redeemBy !== undefined) {
    if (!redeemBy) rec.redeemBy = 0;
    else {
      const by = typeof redeemBy === "number" ? redeemBy : Date.parse(String(redeemBy));
      if (!Number.isFinite(by)) throw fail("The redeem-by date isn't valid.", 400);
      if (by <= Date.now()) throw fail("The redeem-by date must be in the future.", 400);
      rec.redeemBy = by;
    }
  }
  if (maxUses !== undefined && maxUses !== null && maxUses !== "") {
    const u = Math.round(Number(maxUses));
    if (!(u >= 1 && u <= 100000)) throw fail("People per code must be between 1 and 100000.", 400);
    rec.maxUses = u;
  }
  if (note !== undefined) rec.note = String(note || "").slice(0, 200);
  if (enabled === true) rec.disabled = false;
  if (enabled === false) rec.disabled = true;
  await env.LICENSES.put("code:" + c, JSON.stringify(rec));
  const { refs, ...rest } = rec;
  return { code: c, ...rest, redeemed: (refs || []).length };
}
