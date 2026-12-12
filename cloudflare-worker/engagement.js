// App update notices, the feedback inbox and help articles for the instApped Console.
//
// Update notices: the owner sets the newest version of an Android app built
// with instApped (by package ID). The app's update feed (GET /app-update/<pkg>)
// returns it; the app compares it with its own installed version code, so only
// people on an older version see the notice (in the app and as a phone
// notification), and it stops once they update. Turned off, the feed reports
// no update. The feed also carries the newest announcement marked "send as a
// phone notification".
//
// Feedback: people send bug reports, ideas and questions from Settings
// (POST /feedback). The owner reads them in the Console inbox.
//
// Help: the owner adds help articles and Play Store guides that show in the
// help panel of every factory, next to the ones built into the factory.
//
// KV (LICENSES):
//   config:appUpdates  → { apps: { [pkg]: update } }
//   config:help        → { articles: [article, ...] }
//   feedback:<sortkey> → report
//   rl:fb:<ip>:<hour>  → count (expires after an hour)

const fail = (message, status, code) => Object.assign(new Error(message), { status, ...(code ? { code } : {}) });
const text = (v, n) => (typeof v === "string" ? v.replace(/\r\n?/g, "\n").trim().slice(0, n) : "");
const PKG = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;
const MAX_FEEDBACK_PER_HOUR = 6;
const MAX_ARTICLES = 60;
const KINDS = ["bug", "idea", "question", "other"];
const STATUSES = ["new", "seen", "done"];

function needStore(env) {
  if (!env.LICENSES) throw fail("This needs the LICENSES store on the build service (run the Set up licensing workflow), then re-run Deploy instApped Build Bridge.", 503);
}

async function readJson(env, key, fallback) {
  if (!env.LICENSES) return fallback;
  try {
    const raw = await env.LICENSES.get(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function rand(n = 4) {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

// ---------------------------------------------------------------- update notices

export function cleanAppUpdate(input) {
  const a = input && typeof input === "object" ? input : null;
  if (!a) throw fail("Send the update notice as JSON.", 400);
  const pkg = String(a.pkg || "").trim().toLowerCase();
  if (!PKG.test(pkg)) throw fail("Enter the app's package ID, like com.instapped.app.", 400);
  const versionCode = Number(a.versionCode);
  if (!Number.isInteger(versionCode) || versionCode < 1 || versionCode > 2100000000) throw fail("The newest version code must be a whole number, like 12. It's the version code of the build you published.", 400);
  let minVersionCode = Number(a.minVersionCode || 0);
  if (!Number.isInteger(minVersionCode) || minVersionCode < 0) minVersionCode = 0;
  if (minVersionCode > versionCode) throw fail("The oldest allowed version can't be newer than the newest version.", 400);
  const url = String(a.url || "").trim();
  if (url && !(/^https:\/\/[^\s"]+$/i.test(url) && url.length <= 500)) throw fail("The update link must start with https://. Leave it empty to open the app's Google Play page.", 400);
  return {
    pkg,
    enabled: a.enabled !== false,
    versionCode,
    minVersionCode,
    versionName: text(a.versionName, 30),
    title: text(a.title, 80),
    message: text(a.message, 300),
    url,
  };
}

export async function listAppUpdates(env) {
  const cfg = await readJson(env, "config:appUpdates", { apps: {} });
  return { available: Boolean(env.LICENSES), updates: Object.values(cfg.apps || {}).sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || ""))) };
}

export async function saveAppUpdate(env, input) {
  needStore(env);
  const u = cleanAppUpdate(input);
  const cfg = await readJson(env, "config:appUpdates", { apps: {} });
  cfg.apps = cfg.apps || {};
  if (!cfg.apps[u.pkg] && Object.keys(cfg.apps).length >= 30) throw fail("You can keep update notices for up to 30 apps. Delete one first.", 400);
  cfg.apps[u.pkg] = { ...u, updatedAt: new Date().toISOString() };
  await env.LICENSES.put("config:appUpdates", JSON.stringify(cfg));
  return { update: cfg.apps[u.pkg] };
}

export async function deleteAppUpdate(env, { pkg }) {
  needStore(env);
  const cfg = await readJson(env, "config:appUpdates", { apps: {} });
  if (!cfg.apps || !cfg.apps[pkg]) throw fail("There's no update notice for that app.", 404);
  delete cfg.apps[pkg];
  await env.LICENSES.put("config:appUpdates", JSON.stringify(cfg));
  return { deleted: pkg };
}

/** The update feed an app reads (format of the Android template's UpdateFeed). */
export async function appUpdateFeed(env, pkg, now = Date.now()) {
  pkg = String(pkg || "").toLowerCase();
  const out = { ok: true, packageName: pkg, versionCode: 0, minVersionCode: 0, versionName: "", title: "", message: "", url: "" };
  if (!PKG.test(pkg)) return out;
  const cfg = await readJson(env, "config:appUpdates", { apps: {} });
  const u = cfg.apps && cfg.apps[pkg];
  if (u && u.enabled) Object.assign(out, { versionCode: u.versionCode, minVersionCode: u.minVersionCode || 0, versionName: u.versionName || "", title: u.title || "", message: u.message || "", url: u.url || "", updatedAt: u.updatedAt || "" });
  // The newest live announcement marked "also send as a phone notification" (Play app).
  const anns = await readJson(env, "config:announcements", []);
  const push = anns.find((a) => a.push && a.enabled && (a.where || []).includes("play") && (!a.startAt || Date.parse(a.startAt) <= now) && (!a.endAt || Date.parse(a.endAt) > now) && (a.audience === "all" || !a.audience));
  if (push) out.announcement = { id: push.id + ":" + (push.updatedAt || ""), title: push.title || "", body: push.body || "", url: /^https:\/\//i.test(push.ctaUrl || "") ? push.ctaUrl : "" };
  return out;
}

// ---------------------------------------------------------------- feedback

export async function submitFeedback(env, input, { ip = "unknown", now = Date.now() } = {}) {
  needStore(env);
  const b = input && typeof input === "object" ? input : {};
  const message = text(b.message, 2000);
  if (message.length < 5) throw fail("Tell us a bit more (at least a few words).", 400);
  const email = text(b.email, 120);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw fail("That email address doesn't look right. Leave it empty if you'd rather not share it.", 400);
  const hour = Math.floor(now / 3600000);
  const rlKey = `rl:fb:${ip}:${hour}`;
  const used = Number(await env.LICENSES.get(rlKey).catch(() => 0)) || 0;
  if (used >= MAX_FEEDBACK_PER_HOUR) throw fail("You've sent several reports in the last hour. Please try again later, or email instapped@gmail.com.", 429, "rate_limited");
  await env.LICENSES.put(rlKey, String(used + 1), { expirationTtl: 3700 });
  const id = `${(9999999999999 - now).toString().padStart(13, "0")}-${rand()}`;
  const ctx = b.context && typeof b.context === "object" ? b.context : {};
  const report = {
    id,
    kind: KINDS.includes(b.kind) ? b.kind : "other",
    message,
    email,
    status: "new",
    at: new Date(now).toISOString(),
    context: {
      edition: text(ctx.edition, 20),
      plan: text(ctx.plan, 20),
      appVersion: text(ctx.appVersion, 40),
      device: text(ctx.device, 200),
      screen: text(ctx.screen, 40),
      lastError: text(ctx.lastError, 400),
      project: text(ctx.project, 80),
      online: ctx.online !== false,
    },
  };
  await env.LICENSES.put(`feedback:${id}`, JSON.stringify(report));
  return { ok: true, id, received: true };
}

export async function listFeedback(env, { limit = 200 } = {}) {
  if (!env.LICENSES) return { available: false, feedback: [] };
  const out = [];
  let cursor;
  do {
    const l = await env.LICENSES.list({ prefix: "feedback:", limit: 1000, ...(cursor ? { cursor } : {}) });
    for (const k of l.keys || []) {
      if (out.length >= limit) break;
      try { const r = JSON.parse(await env.LICENSES.get(k.name)); if (r) out.push(r); } catch {}
    }
    cursor = l.list_complete === false && out.length < limit ? l.cursor : null;
  } while (cursor);
  out.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return { available: true, feedback: out, unread: out.filter((r) => r.status === "new").length };
}

export async function updateFeedback(env, { id, status }) {
  needStore(env);
  if (!/^[0-9]{13}-[0-9a-f]{8}$/.test(String(id || ""))) throw fail("Unknown report.", 404);
  const raw = await env.LICENSES.get(`feedback:${id}`);
  if (!raw) throw fail("That report doesn't exist anymore.", 404);
  const r = JSON.parse(raw);
  if (!STATUSES.includes(status)) throw fail("Status must be new, seen or done.", 400);
  r.status = status;
  await env.LICENSES.put(`feedback:${id}`, JSON.stringify(r));
  return { report: r };
}

export async function deleteFeedback(env, { id }) {
  needStore(env);
  if (!/^[0-9]{13}-[0-9a-f]{8}$/.test(String(id || ""))) throw fail("Unknown report.", 404);
  await env.LICENSES.delete(`feedback:${id}`);
  return { deleted: id };
}

// ---------------------------------------------------------------- help articles

export function cleanArticle(input) {
  const a = input && typeof input === "object" ? input : null;
  if (!a) throw fail("Send the article as JSON.", 400);
  const out = {
    id: /^[a-z0-9][a-z0-9-]{1,40}$/.test(String(a.id || "")) ? a.id : "hc-" + Date.now().toString(36) + rand(2),
    title: text(a.title, 100),
    body: text(a.body, 6000),
    category: a.category === "guide" ? "guide" : "tip",
    audience: a.audience === "premium" ? "premium" : "all",
    enabled: a.enabled !== false,
    order: Number.isFinite(Number(a.order)) ? Math.max(-999, Math.min(999, Math.round(Number(a.order)))) : 100,
  };
  if (!out.title) throw fail("Give the article a title.", 400);
  if (out.body.length < 10) throw fail("Write the article (at least a sentence).", 400);
  return out;
}

export async function listArticles(env) {
  const cfg = await readJson(env, "config:help", { articles: [] });
  return { available: Boolean(env.LICENSES), articles: (cfg.articles || []).slice().sort((a, b) => a.order - b.order) };
}

export async function saveArticle(env, input) {
  needStore(env);
  const a = cleanArticle(input);
  const cfg = await readJson(env, "config:help", { articles: [] });
  const list = cfg.articles || [];
  const i = list.findIndex((x) => x.id === a.id);
  const now = new Date().toISOString();
  if (i >= 0) list[i] = { ...a, createdAt: list[i].createdAt || now, updatedAt: now };
  else {
    if (list.length >= MAX_ARTICLES) throw fail(`You can keep up to ${MAX_ARTICLES} articles. Delete old ones first.`, 400);
    list.push({ ...a, createdAt: now, updatedAt: now });
  }
  await env.LICENSES.put("config:help", JSON.stringify({ articles: list }));
  return { article: list.find((x) => x.id === a.id), created: i < 0 };
}

export async function deleteArticle(env, { id }) {
  needStore(env);
  const cfg = await readJson(env, "config:help", { articles: [] });
  const left = (cfg.articles || []).filter((x) => x.id !== id);
  if (left.length === (cfg.articles || []).length) throw fail("That article doesn't exist.", 404);
  await env.LICENSES.put("config:help", JSON.stringify({ articles: left }));
  return { deleted: id };
}

/** What the factory's help panel loads: the owner's enabled articles. */
export async function publicArticles(env) {
  const cfg = await readJson(env, "config:help", { articles: [] });
  return {
    ok: true,
    articles: (cfg.articles || []).filter((a) => a.enabled).sort((a, b) => a.order - b.order)
      .map(({ id, title, body, category, audience, order, updatedAt }) => ({ id, title, body, category, audience, order, updatedAt })),
  };
}
