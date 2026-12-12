// Announcements, the service switch and owner stats for the instApped Console.
//
// Announcements are messages the owner posts to everyone using instApped:
// a slim banner at the top of the factory or a pop-up shown once. They can
// target the website or the Play app, free or paid users, and run between a
// start and an end time. Every factory loads GET /announcements, so a change
// shows on the next open, with no app update.
//
// The service switch pauses new builds (for maintenance or a GitHub billing
// block) with a message users see; the owner can still build.
//
// KV (LICENSES):
//   config:announcements  → [announcement, ...] (newest first, at most MAX_ITEMS)
//   config:service        → { buildsPaused, pauseMessage, updatedAt }

const MAX_ITEMS = 50;
const TONES = ["info", "update", "promo", "warning"];
const STYLES = ["banner", "popup"];
const AUDIENCES = ["all", "free", "paid"];
const WHERE = ["web", "play"];
const fail = (message, status) => Object.assign(new Error(message), { status });
const text = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const safeLink = (v) => typeof v === "string" && /^(https:\/\/|mailto:|#)/i.test(v) && v.length <= 500;

function needStore(env) {
  if (!env.LICENSES) throw fail("Announcements need the LICENSES store on the build service (run the Set up licensing workflow). Add Workers KV Storage: Edit to the Cloudflare token, then re-run Deploy instApped Build Bridge.", 503);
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

function newId() {
  const b = new Uint8Array(5);
  crypto.getRandomValues(b);
  return "an-" + Date.now().toString(36) + "-" + Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

function isoOrEmpty(v) {
  if (v === undefined || v === null || v === "") return "";
  const t = typeof v === "number" ? v : Date.parse(String(v));
  if (!Number.isFinite(t)) throw fail("A start or end time isn't a valid date.", 400);
  return new Date(t).toISOString();
}

/** Keeps only the fields the factory understands, each checked. */
export function cleanAnnouncement(input) {
  const a = input && typeof input === "object" ? input : null;
  if (!a) throw fail("Send the announcement as JSON.", 400);
  const out = {
    id: /^an-[a-z0-9-]{4,40}$/.test(String(a.id || "")) ? a.id : newId(),
    title: text(a.title, 90),
    body: text(a.body, 600),
    tone: TONES.includes(a.tone) ? a.tone : "info",
    style: STYLES.includes(a.style) ? a.style : "banner",
    audience: AUDIENCES.includes(a.audience) ? a.audience : "all",
    where: Array.isArray(a.where) ? WHERE.filter((w) => a.where.includes(w)) : WHERE.slice(),
    enabled: a.enabled !== false,
    pinned: a.pinned === true,
    push: a.push === true,
    startAt: isoOrEmpty(a.startAt),
    endAt: isoOrEmpty(a.endAt),
  };
  if (!out.title && !out.body) throw fail("Write a title or a message.", 400);
  if (!out.where.length) throw fail("Choose where it shows: the website, the Play app, or both.", 400);
  if (out.startAt && out.endAt && Date.parse(out.endAt) <= Date.parse(out.startAt)) throw fail("The end time must be after the start time.", 400);
  const label = text(a.ctaLabel, 30), url = String(a.ctaUrl || "").trim();
  if (url) {
    if (!safeLink(url)) throw fail("The button link must start with https://, mailto: or #.", 400);
    out.ctaUrl = url;
    out.ctaLabel = label || "Learn more";
  }
  return out;
}

const isLive = (a, now) => a.enabled && (!a.startAt || Date.parse(a.startAt) <= now) && (!a.endAt || Date.parse(a.endAt) > now);

/** Owner: every announcement, with whether each is showing right now. */
export async function listAnnouncements(env, now = Date.now()) {
  const items = await readJson(env, "config:announcements", []);
  return {
    available: Boolean(env.LICENSES),
    announcements: items.map((a) => ({ ...a, live: isLive(a, now), scheduled: a.enabled && a.startAt && Date.parse(a.startAt) > now, ended: Boolean(a.endAt) && Date.parse(a.endAt) <= now })),
  };
}

/** Owner: create (no id or a new id) or update (existing id). */
export async function saveAnnouncement(env, input) {
  needStore(env);
  const items = await readJson(env, "config:announcements", []);
  const a = cleanAnnouncement(input);
  const i = items.findIndex((x) => x.id === a.id);
  const now = new Date().toISOString();
  if (i >= 0) items[i] = { ...a, createdAt: items[i].createdAt || now, updatedAt: now };
  else {
    if (items.length >= MAX_ITEMS) throw fail(`You can keep up to ${MAX_ITEMS} announcements. Delete old ones first.`, 400);
    items.unshift({ ...a, createdAt: now, updatedAt: now });
  }
  await env.LICENSES.put("config:announcements", JSON.stringify(items));
  return { announcement: items.find((x) => x.id === a.id), created: i < 0 };
}

export async function deleteAnnouncement(env, { id }) {
  needStore(env);
  const items = await readJson(env, "config:announcements", []);
  const left = items.filter((x) => x.id !== id);
  if (left.length === items.length) throw fail("That announcement doesn't exist.", 404);
  await env.LICENSES.put("config:announcements", JSON.stringify(left));
  return { deleted: id };
}

// ---------------------------------------------------------------- service

export async function getService(env) {
  const s = await readJson(env, "config:service", {});
  return { buildsPaused: s.buildsPaused === true, pauseMessage: s.pauseMessage || "", updatedAt: s.updatedAt || "" };
}

export async function setService(env, { buildsPaused, pauseMessage }) {
  needStore(env);
  const s = {
    buildsPaused: buildsPaused === true,
    pauseMessage: text(pauseMessage, 300) || "Builds are paused for maintenance. Please try again soon.",
    updatedAt: new Date().toISOString(),
  };
  await env.LICENSES.put("config:service", JSON.stringify(s));
  return s;
}

/** What a factory shows: live announcements for its edition and plan, and the service state. */
export async function publicAnnouncements(env, { edition, plan }, now = Date.now()) {
  const where = /^play/.test(String(edition || "")) ? "play" : "web";
  const paid = ["pro", "business"].includes(String(plan || ""));
  const items = (await readJson(env, "config:announcements", []))
    .filter((a) => isLive(a, now) && a.where.includes(where) && (a.audience === "all" || (a.audience === "paid") === paid))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned))
    .slice(0, 5)
    .map(({ id, title, body, tone, style, pinned, ctaLabel, ctaUrl, updatedAt }) => ({ id, title, body, tone, style, pinned, ctaLabel, ctaUrl, updatedAt }));
  const s = await getService(env);
  return { ok: true, announcements: items, service: { buildsPaused: s.buildsPaused, message: s.buildsPaused ? s.pauseMessage : "" } };
}

// ---------------------------------------------------------------- stats

async function countPrefix(env, prefix, each) {
  let n = 0, cursor;
  do {
    const l = await env.LICENSES.list({ prefix, limit: 1000, ...(cursor ? { cursor } : {}) });
    for (const k of l.keys || []) { n++; if (each) await each(k); }
    cursor = l.list_complete === false ? l.cursor : null;
  } while (cursor && n < 20000);
  return n;
}

/** Owner: totals for the console's home screen. */
export async function ownerStats(env, now = Date.now()) {
  const service = await getService(env);
  const ann = await readJson(env, "config:announcements", []);
  if (!env.LICENSES) return { available: false, service, announcements: { total: ann.length, live: 0 } };
  const codes = { total: 0, active: 0, redemptions: 0, disabled: 0 };
  await countPrefix(env, "code:", async (k) => {
    let r = {};
    try { r = JSON.parse(await env.LICENSES.get(k.name)) || {}; } catch {}
    codes.total++;
    codes.redemptions += Number(r.uses || 0);
    if (r.disabled) codes.disabled++;
    else if ((!r.redeemBy || r.redeemBy > now) && Number(r.uses || 0) < Number(r.maxUses || 1)) codes.active++;
  });
  return {
    available: true,
    service,
    codes,
    licenses: {
      website: await countPrefix(env, "session:"),
      googlePlay: await countPrefix(env, "play:"),
      complimentary: await countPrefix(env, "issued:"),
      trials: await countPrefix(env, "trial:"),
      revoked: await countPrefix(env, "revoked:"),
    },
    announcements: { total: ann.length, live: ann.filter((a) => isLive(a, now)).length },
  };
}
