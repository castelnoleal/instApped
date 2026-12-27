// instApped plans and license keys (promo codes, owner-issued keys and trials all end up as keys).
//
// License keys are signed tokens (HMAC-SHA256 with LICENSE_SECRET), so the
// build service can verify them without a database:
//   IAL1.<base64url(JSON {v,plan,exp,ref[,pkg]})>.<base64url(signature)>
// An App Pass ("app" plan) is a one-time pass the owner issues that unlocks Pro features
// for one Android package ID for good; its key carries that package ID.
// A Launch Pass ("launch" plan) is the budget option: a one-time pass that
// unlocks Pro features for one package ID for LAUNCH_DAYS, enough to publish.
// Optional Cloudflare KV binding LICENSES stores issued keys for recovery,
// revocations, and free-tier daily build counts.

export const TIERS = ["free", "pro", "business"];
/** Plans a license key can carry. "app" is the one-time App Pass for a single app. */
export const PAID_PLANS = ["pro", "business", "app", "launch"];
/** One-time passes tied to a single package ID. */
export const PASS_PLANS = ["app", "launch"];
export const isPassPlan = (plan) => PASS_PLANS.includes(plan);
/** How long a Launch Pass unlocks Pro features for its app. */
export const LAUNCH_DAYS = 7;
/** App Pass keys don't run out; this far-off date marks them as permanent. */
export const APP_PASS_EXP = Date.UTC(2100, 0, 1);
const PKG_RE = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;
export const validPackage = (v) => typeof v === "string" && v.length <= 150 && PKG_RE.test(v);

export const PLAN_INFO = {
  free: {
    name: "Free",
    tagline: "Build and test Android apps from any web project.",
    features: [
      "HTML, ZIP and website apps, with files up to 20 MB",
      "Test APK builds",
      "Offline storage, links, permissions and more",
      "Small \"made with instApped\" mark in the corner of the app",
    ],
  },
  pro: {
    name: "Pro",
    tagline: "Everything you need to publish on Google Play.",
    features: [
      "Signed, Play-ready AAB releases",
      "Splash art, app colour and no instApped mark",
      "Large projects: files up to 150 MB",
      "Update alerts, update feed and page notifications",
      "No ads in the factory",
    ],
  },
  app: {
    name: "App Pass",
    tagline: "Pay once for one app. No subscription.",
    oneTime: true,
    features: [
      "One-time payment for one app, for good",
      "Unlimited edits, production builds and Google Play releases",
      "Files up to 150 MB",
      "Splash art, app colour and no instApped mark",
      "Subject to the Terms of Service",
    ],
  },
  launch: {
    name: "Launch Pass",
    tagline: "Publish one app for a week. No subscription.",
    oneTime: true,
    features: [
      `Pro features for one app for ${LAUNCH_DAYS} days`,
      "Build and fix your signed, Play-ready release",
      "Files up to 150 MB",
      "Splash art, app colour and no instApped mark",
      "Upgrade to an App Pass any time for future updates",
    ],
  },
  business: {
    name: "Business",
    tagline: "Publish apps for clients and your company.",
    features: [
      "Everything in Pro",
      "Publishing kit: store listing assets and text",
      "Privacy policy generator and Data safety answers",
      "Google Play submission checklist",
    ],
  },
};

export const CURRENCY = "PHP";

// Prices are in centavos (1/100 of a peso) and are shown in the visitor's own currency
// by currency.js. Override with the PRICING_JSON variable, e.g. {"pro":{"monthly":49900,"annual":499000},...}.
export const DEFAULT_PRICES = {
  pro: { monthly: 49900, annual: 499000 },
  business: { monthly: 169000, annual: 1690000 },
  app: { once: 149000 },
  launch: { once: 29900 },
};

export const tierRank = (tier) => Math.max(0, TIERS.indexOf(tier));

export function prices(env) {
  try {
    const custom = env && env.PRICING_JSON ? JSON.parse(env.PRICING_JSON) : null;
    if (custom && typeof custom === "object") {
      const out = {};
      for (const plan of PAID_PLANS) {
        out[plan] = {};
        for (const period of Object.keys(DEFAULT_PRICES[plan])) {
          const v = Number(custom?.[plan]?.[period]);
          out[plan][period] = Number.isInteger(v) && v >= 2000 ? v : DEFAULT_PRICES[plan][period];
        }
      }
      return out;
    }
  } catch {}
  return DEFAULT_PRICES;
}

/** What each plan includes and costs (in pesos). `local` says how to show the prices in the visitor's currency. */
export function plansPayload(env, local = null) {
  const p = prices(env);
  return {
    ok: true,
    currency: CURRENCY,
    ...(local ? { local } : {}),
    plans: ["free", "launch", "pro", "app", "business"].map((id) => ({
      id,
      ...PLAN_INFO[id],
      prices: id === "free" ? { monthly: 0, annual: 0 } : p[id],
    })),
  };
}

// ------------------------------------------------------------------ crypto

const enc = new TextEncoder();
const dec = new TextDecoder();

function b64url(bytes) {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(s) {
  const pad = s.length % 4 ? "=".repeat(4 - (s.length % 4)) : "";
  const raw = atob(s.replace(/-/g, "+").replace(/_/g, "/") + pad);
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function hmacBytes(secret, data) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

function hex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function safeEqual(a, b) {
  const x = enc.encode(String(a ?? ""));
  const y = enc.encode(String(b ?? ""));
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}

// ---------------------------------------------------------------- licenses

export async function issueLicense(secret, { plan, exp, ref, pkg }) {
  if (!secret) throw new Error("LICENSE_SECRET is not configured");
  if (!PAID_PLANS.includes(plan)) throw new Error("Unknown plan");
  if (isPassPlan(plan) && !validPackage(pkg)) throw new Error("A pass needs a valid package ID");
  const payload = { v: 1, plan, exp: Math.floor(exp), ref: String(ref || "") };
  if (isPassPlan(plan)) payload.pkg = pkg;
  const body = b64url(enc.encode(JSON.stringify(payload)));
  const sig = b64url(await hmacBytes(secret, "IAL1." + body));
  return `IAL1.${body}.${sig}`;
}

export async function verifyLicense(secret, key, now = Date.now()) {
  if (!secret) return { valid: false, reason: "Licensing isn't configured on this build service." };
  const parts = String(key || "").trim().split(".");
  if (parts.length !== 3 || parts[0] !== "IAL1") return { valid: false, reason: "That isn't an instApped license key." };
  const expected = b64url(await hmacBytes(secret, "IAL1." + parts[1]));
  if (!safeEqual(expected, parts[2])) return { valid: false, reason: "That license key isn't valid." };
  let payload;
  try { payload = JSON.parse(dec.decode(fromB64url(parts[1]))); } catch { return { valid: false, reason: "That license key is damaged." }; }
  if (!PAID_PLANS.includes(payload.plan)) return { valid: false, reason: "Unknown plan in license key." };
  if (isPassPlan(payload.plan) && !validPackage(payload.pkg)) return { valid: false, reason: "That pass is damaged." };
  const pkg = isPassPlan(payload.plan) ? { pkg: payload.pkg } : {};
  if (!(payload.exp > now)) return { valid: false, expired: true, plan: payload.plan, exp: payload.exp, ref: payload.ref, ...pkg,
    reason: payload.plan === "launch" ? `The Launch Pass for ${payload.pkg} has ended. Get an App Pass to keep updating this app.` : "This license has expired. Renew it on the Plans page." };
  return { valid: true, plan: payload.plan, exp: payload.exp, ref: payload.ref, ...pkg };
}

/**
 * Decide the caller's tier. The owner's signing token always counts as Business.
 * An App Pass or Launch Pass counts as Pro, but only for builds of the package ID it was bought for.
 */
export async function resolveTier(env, { licenseKey, ownerToken, packageName }) {
  if (ownerToken && env.CASTEL_SIGNING_ACCESS_TOKEN && safeEqual(ownerToken, env.CASTEL_SIGNING_ACCESS_TOKEN)) {
    return { tier: "business", owner: true };
  }
  if (licenseKey) {
    const v = await verifyLicense(env.LICENSE_SECRET, licenseKey);
    if (v.valid) {
      if (env.LICENSES && v.ref) {
        try { if (await env.LICENSES.get("revoked:" + v.ref)) return { tier: "free", licenseError: "This license was revoked. Contact support." }; } catch {}
      }
      if (isPassPlan(v.plan)) {
        const name = PLAN_INFO[v.plan].name;
        if (packageName && packageName === v.pkg) return { tier: "pro", exp: v.exp, appPass: v.pkg, pass: v.plan };
        return { tier: "free", appPass: v.pkg, licenseError: `This ${name} is for ${v.pkg}. Use that package ID, or get a pass for this app.` };
      }
      return { tier: v.plan, exp: v.exp };
    }
    return { tier: "free", licenseError: v.reason };
  }
  return { tier: "free" };
}

/** Premium options a build request asks for, each with the lowest plan that includes it. */
export function premiumFeaturesUsed(o) {
  const used = [];
  const def = (c) => !c || String(c).toUpperCase() === "#080B14";
  if (o.signing) used.push({ id: "signing", label: "Signed Play-ready AAB", minTier: "pro" });
  if (o.splashMode === "art") used.push({ id: "splashArt", label: "Splash art", minTier: "pro" });
  if (!def(o.themeColor) || !def(o.splashBackground)) used.push({ id: "colours", label: "App and splash colours", minTier: "pro" });
  if (o.updateAlerts) used.push({ id: "updateAlerts", label: "Update alerts", minTier: "pro" });
  if (o.pageNotifications) used.push({ id: "pageNotifications", label: "Page notifications", minTier: "pro" });
  if (o.playBilling) used.push({ id: "playBilling", label: "Google Play Billing", minTier: "business" });
  return used;
}

// ---------------------------------------------------------- free-tier limit

export async function freeBuildAllowed(env, clientId) {
  if (!env.LICENSES) return { allowed: true };
  const limit = Math.max(1, Number(env.FREE_DAILY_BUILDS || 5));
  const day = new Date().toISOString().slice(0, 10);
  const k = `free:${day}:${clientId}`;
  try {
    const used = Number((await env.LICENSES.get(k)) || 0);
    if (used >= limit) return { allowed: false, limit };
    await env.LICENSES.put(k, String(used + 1), { expirationTtl: 60 * 60 * 30 });
    return { allowed: true, remaining: limit - used - 1, limit };
  } catch {
    return { allowed: true };
  }
}
