// Owner-only "master" edition of the factory, served at /master by the build
// service. Sign-in uses the owner token (CASTEL_SIGNING_ACCESS_TOKEN) and sets
// an HttpOnly session cookie, so the token never lives in the page. The page
// is the factory from the main branch, fetched live (cached briefly), so the
// master edition always mirrors the public site.

import { safeEqual, issueLicense, PLAN_INFO, validPackage, APP_PASS_EXP, LAUNCH_DAYS, isPassPlan } from "./billing.js";

const COOKIE = "ia_owner";
const SESSION_DAYS = 90;
const enc = new TextEncoder();

function sessionSecret(env) {
  return env.OWNER_SESSION_SECRET || env.LICENSE_SECRET || env.CASTEL_SIGNING_ACCESS_TOKEN || "";
}

async function sign(secret, data) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
  let s = "";
  for (const b of sig) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function createSession(env, now = Date.now()) {
  const exp = now + SESSION_DAYS * 86400000;
  return `v1.${exp}.${await sign(sessionSecret(env), "owner." + exp)}`;
}

export function readCookie(request, name = COOKIE) {
  const header = request.headers.get("Cookie") || "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return "";
}

/** True when the request carries a valid, unexpired owner session cookie. */
export async function isOwnerSession(env, request, now = Date.now()) {
  const secret = sessionSecret(env);
  if (!secret || !env.CASTEL_SIGNING_ACCESS_TOKEN) return false;
  const [v, exp, sig] = readCookie(request).split(".");
  if (v !== "v1" || !(Number(exp) > now) || !sig) return false;
  return safeEqual(sig, await sign(secret, "owner." + exp));
}

/** Owner by session cookie or by the owner token in a header/body field. */
export async function isOwner(env, request, token) {
  if (token && env.CASTEL_SIGNING_ACCESS_TOKEN && safeEqual(token, env.CASTEL_SIGNING_ACCESS_TOKEN)) return true;
  return isOwnerSession(env, request);
}

function cookieHeader(value, maxAge) {
  return `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`;
}

const pageHeaders = (extra = {}) => ({
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
  ...extra,
});

const BRAND_ICON = "data:image/png;base64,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";

function loginPage(message = "", next = "/master") {
  const name = next === "/console" ? "instApped Console" : "instApped master";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${name} — sign in</title>
<style>:root{color-scheme:light dark}body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b101d;color:#e8ebf3;font:15px/1.5 system-ui,-apple-system,Segoe UI,sans-serif;padding:20px}form{width:min(380px,100%);background:#141b2d;border:1px solid #263050;border-radius:16px;padding:24px;display:grid;gap:12px}h1{font-size:19px;margin:0;display:flex;gap:10px;align-items:center}.logo{width:40px;height:40px;object-fit:contain}p{margin:0;color:#94a0b8;font-size:13.5px}input{padding:12px;border-radius:10px;border:1px solid #263050;background:#0b101d;color:inherit;font:inherit}button{padding:12px;border-radius:10px;border:0;background:#e0b050;color:#1a1405;font:inherit;font-weight:700;cursor:pointer}.err{color:#ff8a80}</style></head>
<body><form method="post" action="/master/login"><input type="hidden" name="next" value="${next}"><h1><img class="logo" alt="" src="${BRAND_ICON}">${name}</h1><p>Owner access only. Sign in with your owner access token.</p>
${message ? `<p class="err" role="alert">${message}</p>` : ""}
<input type="password" name="token" autocomplete="current-password" placeholder="Owner access token" required autofocus aria-label="Owner access token">
<button type="submit">Sign in</button></form></body></html>`;
}

let cachedPage = null; // { html, at }

async function factoryHtml(env, fetchFactory) {
  if (cachedPage && Date.now() - cachedPage.at < 60000) return cachedPage.html;
  const html = await fetchFactory();
  cachedPage = { html, at: Date.now() };
  return html;
}

export function resetMasterCache() { cachedPage = null; }

function injectEdition(html) {
  const tag = `<script>window.INSTAPPED_EDITION={edition:"master"};</script>`;
  const out = html.includes("<head>") ? html.replace("<head>", "<head>\n" + tag) : tag + html;
  return out.replace(/<title>[^<]*<\/title>/, "<title>instApped master</title>")
    .replace('<meta name="theme-color" content="#101a2e">', '<meta name="theme-color" content="#101a2e">\n<meta name="robots" content="noindex,nofollow">');
}

async function loginAllowed(env, ip) {
  if (!env.LICENSES) return true;
  const k = `login:${ip}`;
  try {
    const n = Number((await env.LICENSES.get(k)) || 0);
    if (n >= 8) return false;
    await env.LICENSES.put(k, String(n + 1), { expirationTtl: 900 });
  } catch {}
  return true;
}

/**
 * Handle /master routes. Returns a Response, or null when the path isn't one of ours.
 * fetchFactory() must return the factory HTML from the main branch.
 */
export async function handleMaster(request, env, fetchFactory) {
  const u = new URL(request.url);
  if (!u.pathname.startsWith("/master")) return null;
  if (!env.CASTEL_SIGNING_ACCESS_TOKEN) return new Response(loginPage("The owner token isn't configured on the build service."), { status: 503, headers: pageHeaders() });

  if (u.pathname === "/master/login" && request.method === "POST") {
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const form = await request.formData().catch(() => null);
    const next = form?.get("next") === "/console" ? "/console" : "/master";
    if (!(await loginAllowed(env, ip))) return new Response(loginPage("Too many attempts. Wait 15 minutes and try again.", next), { status: 429, headers: pageHeaders() });
    const token = String(form?.get("token") || "");
    if (!safeEqual(token, env.CASTEL_SIGNING_ACCESS_TOKEN)) {
      await new Promise((r) => setTimeout(r, 600));
      return new Response(loginPage("That token isn't right.", next), { status: 401, headers: pageHeaders() });
    }
    return new Response(null, { status: 303, headers: { Location: next, "Set-Cookie": cookieHeader(await createSession(env), SESSION_DAYS * 86400), "Cache-Control": "no-store" } });
  }
  if (u.pathname === "/master/logout") {
    return new Response(null, { status: 303, headers: { Location: "/master", "Set-Cookie": cookieHeader("", 0), "Cache-Control": "no-store" } });
  }
  if ((u.pathname === "/master" || u.pathname === "/master/") && request.method === "GET") {
    if (!(await isOwnerSession(env, request))) return new Response(loginPage(), { status: 401, headers: pageHeaders() });
    try {
      const html = injectEdition(await factoryHtml(env, fetchFactory));
      return new Response(html, { status: 200, headers: pageHeaders() });
    } catch (e) {
      return new Response(loginPage("Couldn't load the factory from GitHub: " + String(e.message || e).slice(0, 160)), { status: 502, headers: pageHeaders() });
    }
  }
  return new Response("Not found", { status: 404, headers: pageHeaders() });
}

// ------------------------------------------------------------- owner console
// The instApped Console (console/index.html on main): codes, keys, announcements,
// the banner ad and the service switch. Same sign-in and session as /master.

let cachedConsole = null; // { html, at }
export function resetConsoleCache() { cachedConsole = null; }

/** Handle /console routes. Returns a Response, or null when the path isn't one of ours. */
export async function handleConsole(request, env, fetchConsole) {
  const u = new URL(request.url);
  if (u.pathname !== "/console" && !u.pathname.startsWith("/console/")) return null;
  if (!env.CASTEL_SIGNING_ACCESS_TOKEN) return new Response(loginPage("The owner token isn't configured on the build service.", "/console"), { status: 503, headers: pageHeaders() });
  if (u.pathname === "/console/logout") {
    return new Response(null, { status: 303, headers: { Location: "/console", "Set-Cookie": cookieHeader("", 0), "Cache-Control": "no-store" } });
  }
  if ((u.pathname === "/console" || u.pathname === "/console/") && request.method === "GET") {
    if (!(await isOwnerSession(env, request))) return new Response(loginPage("", "/console"), { status: 401, headers: pageHeaders() });
    try {
      if (!cachedConsole || Date.now() - cachedConsole.at > 60000) cachedConsole = { html: await fetchConsole(), at: Date.now() };
      return new Response(cachedConsole.html, { status: 200, headers: pageHeaders() });
    } catch (e) {
      return new Response(loginPage("Couldn't load the console from GitHub: " + String(e.message || e).slice(0, 160), "/console"), { status: 502, headers: pageHeaders() });
    }
  }
  return new Response("Not found", { status: 404, headers: pageHeaders() });
}

// ------------------------------------------------------------- owner tools

export function configStatus(env) {
  return {
    github: Boolean(env.GITHUB_TOKEN),
    ownerToken: Boolean(env.CASTEL_SIGNING_ACCESS_TOKEN),
    licenseSecret: Boolean(env.LICENSE_SECRET),
    paymongo: Boolean(env.PAYMONGO_SECRET_KEY),
    paymongoMode: env.PAYMONGO_SECRET_KEY ? (String(env.PAYMONGO_SECRET_KEY).startsWith("sk_live_") ? "live" : "test") : "",
    paymongoWebhook: Boolean(env.PAYMONGO_WEBHOOK_SECRET),
    licenseStore: Boolean(env.LICENSES),
    googlePlay: Boolean(env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON),
    playPackages: String(env.PLAY_PACKAGES || "com.instapped.app"),
    trialIntegrity: ["required", "off"].includes(env.TRIAL_INTEGRITY) ? env.TRIAL_INTEGRITY : "auto",
    trialDays: Number(env.TRIAL_DAYS || 3),
  };
}

/** Issue a complimentary license (for clients, partners or testing). */
export async function adminIssue(env, { plan, days, note, pkg, lifetime }) {
  if (!env.LICENSE_SECRET) throw Object.assign(new Error("Set LICENSE_SECRET first."), { status: 503 });
  if (!["pro", "business", "app", "launch"].includes(plan)) throw Object.assign(new Error("Choose Pro, Business, App Pass or Launch Pass."), { status: 400 });
  const appPkg = String(pkg || "").trim();
  if (isPassPlan(plan) && !validPackage(appPkg)) throw Object.assign(new Error("Enter the app's package ID for the pass."), { status: 400 });
  const forever = plan === "app" || (Boolean(lifetime) && !isPassPlan(plan));
  const d = forever ? 0 : plan === "launch" ? LAUNCH_DAYS : Math.round(Number(days));
  if (!isPassPlan(plan) && !forever && !(d >= 1 && d <= 3660)) throw Object.assign(new Error("Days must be between 1 and 3660."), { status: 400 });
  const rand = new Uint8Array(6);
  crypto.getRandomValues(rand);
  const ref = "comp:" + Array.from(rand, (b) => b.toString(16).padStart(2, "0")).join("");
  const exp = forever ? APP_PASS_EXP : Date.now() + d * 86400000;
  const key = await issueLicense(env.LICENSE_SECRET, { plan, exp, ref, ...(isPassPlan(plan) ? { pkg: appPkg } : {}) });
  if (env.LICENSES) {
    try { await env.LICENSES.put("issued:" + ref, JSON.stringify({ plan, exp, ...(isPassPlan(plan) ? { pkg: appPkg } : {}), note: String(note || "").slice(0, 200), at: Date.now() })); } catch {}
  }
  return { key, plan, exp, ref, name: PLAN_INFO[plan].name, lifetime: forever && !isPassPlan(plan), ...(isPassPlan(plan) ? { pkg: appPkg } : {}) };
}

export async function adminRevoke(env, { ref }) {
  const r = String(ref || "").trim();
  if (!r) throw Object.assign(new Error("Enter the license reference to revoke."), { status: 400 });
  if (!env.LICENSES) throw Object.assign(new Error("Revoking needs the LICENSES KV namespace (see wrangler.toml)."), { status: 503 });
  await env.LICENSES.put("revoked:" + r, String(Date.now()));
  return { revoked: r };
}

function decodeKeyPayload(key) {
  try {
    const part = String(key || "").split(".")[1] || "";
    const raw = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))));
  } catch { return null; }
}

/** Licenses on record: website sales, Google Play sales, complimentary keys, and revoked references. */
export async function listLicenses(env) {
  if (!env.LICENSES) return { available: false, sales: [], play: [], complimentary: [], trials: [], revoked: [] };
  const read = async (prefix, limit = 60) => {
    const out = [];
    try {
      const l = await env.LICENSES.list({ prefix, limit });
      for (const k of l.keys || []) out.push({ key: k.name.slice(prefix.length), value: await env.LICENSES.get(k.name) });
    } catch {}
    return out;
  };
  const revokedRows = await read("revoked:", 200);
  const revokedSet = new Set(revokedRows.map((r) => r.key));
  const sales = (await read("session:")).map(({ key, value }) => { const p = decodeKeyPayload(value) || {}; return { source: "website", ref: p.ref || key, plan: p.plan || "", pkg: p.pkg || "", exp: p.exp || 0, revoked: revokedSet.has(p.ref || key) }; });
  const play = (await read("play:")).map(({ value }) => { let p = {}; try { p = JSON.parse(value); } catch {} return { source: "google-play", ref: p.ref || "", plan: p.plan || "", exp: (p.expiry || 0) + 86400000, revoked: revokedSet.has(p.ref || "") }; });
  const complimentary = (await read("issued:")).map(({ key, value }) => { let p = {}; try { p = JSON.parse(value); } catch {} return { source: "complimentary", ref: key, plan: p.plan || "", pkg: p.pkg || "", exp: p.exp || 0, note: p.note || "", issuedAt: p.at || 0, revoked: revokedSet.has(key) }; });
  const trials = (await read("trial:", 200)).map(({ value }) => { let p = {}; try { p = JSON.parse(value); } catch {} return { source: "trial", ref: p.ref || "", plan: p.plan || "", exp: p.exp || 0, issuedAt: p.start || 0, revoked: revokedSet.has(p.ref || "") }; });
  const revoked = revokedRows.map(({ key, value }) => ({ ref: key, at: Number(value) || 0 }));
  const byExp = (a, b) => (b.exp || 0) - (a.exp || 0);
  return { available: true, sales: sales.sort(byExp), play: play.sort(byExp), complimentary: complimentary.sort(byExp), trials: trials.sort(byExp), revoked };
}
