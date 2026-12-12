// The banner ad at the top of create.instapped.com and the instApped app.
// The owner edits it in the master edition (Owner tools → Top banner ad); every
// copy of the factory loads it from GET /ad, so a change shows everywhere
// (website and app) within a few minutes, with no app update. Free plan only.
//
// KV (LICENSES): config:ad → the ad JSON. No KV or nothing saved → the built-in ad.

const MAX_TEXT = 140;
const fail = (message, status) => Object.assign(new Error(message), { status });
const isColor = (v) => typeof v === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v);
const safeLink = (v) => typeof v === "string" && /^(https:\/\/|#|mailto:)/i.test(v) && v.length <= 500;
const safeImage = (v) => typeof v === "string" && (/^https:\/\//i.test(v) ? v.length <= 500 : /^data:image\/(png|jpeg|webp|gif);base64,/i.test(v) && v.length <= 400000);

/** Keeps only the fields the factory understands, each checked. */
export function cleanAd(input) {
  const a = input && typeof input === "object" ? input : null;
  if (!a) throw fail("Send the ad as JSON.", 400);
  const text = (v, n = MAX_TEXT) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  const out = { enabled: a.enabled !== false };
  out.id = text(a.id, 60) || "ad-" + Date.now().toString(36);
  out.type = a.type === "image" ? "image" : "text";
  for (const k of ["label", "title", "body", "cta", "alt"]) { const v = text(a[k]); if (v) out[k] = v; }
  if (a.url !== undefined && a.url !== "") { if (!safeLink(a.url)) throw fail("The button link must start with https://, # or mailto:.", 400); out.url = a.url; }
  if (a.image) { if (!safeImage(a.image)) throw fail("The image must be an https:// link or a PNG, JPEG, WebP or GIF under 300 KB.", 400); out.image = a.image; }
  if (a.imageMobile) { if (!safeImage(a.imageMobile)) throw fail("The phone image must be an https:// link or a small image.", 400); out.imageMobile = a.imageMobile; }
  if (out.type === "image" && !out.image) throw fail("An image ad needs an image.", 400);
  out.icon = a.icon !== false;
  out.newTab = a.newTab === true;
  out.dismissible = a.dismissible !== false;
  // Closing hides the banner only for this many minutes (and never across a reload or new open).
  const mins = Math.round(Number(a.returnMinutes));
  out.returnMinutes = mins >= 1 && mins <= 60 ? mins : 3;
  for (const k of ["background", "color", "accent"]) if (isColor(a[k])) out[k] = a[k];
  for (const k of ["startAt", "endAt"]) if (a[k] && Number.isFinite(Date.parse(a[k]))) out[k] = new Date(Date.parse(a[k])).toISOString();
  if (a.audience && ["all", "free"].includes(a.audience)) out.audience = a.audience;
  return out;
}

export async function getAd(env) {
  if (!env.LICENSES) return null;
  const raw = await env.LICENSES.get("config:ad");
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

export async function setAd(env, input) {
  if (!env.LICENSES) throw fail("Saving the ad needs the LICENSES store on the build service. Add Workers KV Storage: Edit to the Cloudflare token, then re-run Deploy instApped Build Bridge.", 503);
  const ad = cleanAd(input);
  ad.updatedAt = new Date().toISOString();
  await env.LICENSES.put("config:ad", JSON.stringify(ad));
  return ad;
}

export async function resetAd(env) {
  if (!env.LICENSES) throw fail("The ad store isn't set up.", 503);
  await env.LICENSES.delete("config:ad");
  return { reset: true };
}
