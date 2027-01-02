// Test stack for the Create an App builder: serves site/ and runs the real instApped Community
// Worker (accounts and builder API) against in-memory stand-ins for the private GitHub data repo,
// the R2 bucket and the AI providers. Used by tests/builder-e2e.mjs.
// COMMUNITY_WORKER points at instApped-Community's worker/src/index.js (CI checks it out).
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { webcrypto } from "node:crypto";
const SITE = process.env.SITE || new URL("../site", import.meta.url).pathname;
const WORKER = process.env.COMMUNITY_WORKER || new URL("../community/worker/src/index.js", import.meta.url).pathname;
const PORT = Number(process.env.PORT || 4300);
const realFetch = globalThis.fetch;
const files = new Map(); let shaN = 0;
const ghJson = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "content-type": "application/json" } });
export const aiCalls = [];
globalThis.fetch = async (input, init = {}) => {
  const url = typeof input === "string" ? input : input.url;
  const u = new URL(url);
  if (u.hostname === "api.github.com") {
    const m = u.pathname.match(/^\/repos\/[^/]+\/[^/]+\/(contents|git\/trees)\/(.*)$/);
    const method = (init.method || "GET").toUpperCase();
    if (m && m[1] === "git/trees") return ghJson({ tree: [...files.entries()].map(([path, f]) => ({ type: "blob", path, sha: f.sha })) });
    if (m && m[1] === "contents") {
      const path = decodeURIComponent(m[2]);
      if (method === "GET") { const f = files.get(path); return f ? ghJson({ content: f.content, sha: f.sha }) : ghJson({ message: "Not Found" }, 404); }
      const body = JSON.parse(init.body || "{}");
      if (method === "PUT") { const ex = files.get(path); if (ex && body.sha !== ex.sha) return ghJson({ message: "sha mismatch" }, 409); const sha = "s" + (++shaN); files.set(path, { content: body.content, sha }); return ghJson({ content: { sha } }); }
      if (method === "DELETE") { files.delete(path); return ghJson({}); }
    }
    return ghJson({ message: "unhandled" }, 500);
  }
  if (u.hostname === "stub-ai.local") {
    const body = JSON.parse(init.body || "{}");
    aiCalls.push({ path: u.pathname, headers: init.headers, body });
    const auth = (init.headers || {})["x-api-key"] || (init.headers || {}).authorization || "";
    if (!/sk-test-valid/.test(auth)) return new Response(JSON.stringify({ error: { message: "invalid key" } }), { status: 401 });
    if (u.pathname.endsWith("/v1/models")) return ghJson({ data: [{ id: "claude-opus-5-6" }, { id: "claude-sonnet-5-6" }, { id: "gpt-5.2" }, { id: "gpt-4.1-mini" }] });
    const sys = body.system || (body.messages || []).find(m => m.role === "system")?.content || "";
    const last = (body.messages || []).filter(m => m.role === "user").pop().content;
    const create = /Create a complete first version/.test(sys);
    let project;
    if (create) project = { app: { name: "Bakery Buddy" }, theme: { primary: "#8A4B2A", onPrimary: "#FFFFFF", background: "#FFF8F0", surface: "#FFFFFF", text: "#2A1A10", muted: "#7A6050", accent: "#E8A040", font: "rounded", headingFont: "serif", radius: 16 }, nav: { type: "tabs", items: [] }, pages: [ { id: "home", title: "Bakery Buddy", icon: "home", blocks: [{ id: "b1", type: "hero", props: { title: "Fresh bread daily", subtitle: "Order ahead for pickup", align: "left", buttonLabel: "Pre-order", action: { type: "page", value: "order" } } }] }, { id: "menu", title: "Menu", icon: "list", blocks: [{ id: "b2", type: "list", props: { items: [{ title: "Pandesal", subtitle: "10 pieces", meta: "₱50", icon: "star" }] } }] }, { id: "order", title: "Pre-order", icon: "bag", blocks: [{ id: "b3", type: "form", props: { title: "Pre-order", fields: [{ label: "Name", type: "text", required: true }], submitLabel: "Send" } }] } ] };
    else { const cur = JSON.parse(last.slice(last.indexOf("{"), last.lastIndexOf("\n\nRequest:"))); cur.pages.push({ id: "hours", title: "Opening hours", icon: "clock", blocks: [{ id: "h1", type: "contact", props: { hours: "Mon-Sat 7:00-19:00", address: "Cebu City" } }] }); project = cur; }
    const out = JSON.stringify({ reply: create ? "Here's a first version of your bakery app." : "I added an Opening hours page.", summary: create ? ["3 pages"] : ["Added Opening hours page"], project });
    if (u.pathname.endsWith("/v1/messages")) return ghJson({ content: [{ type: "thinking", thinking: "" }, { type: "text", text: out }], stop_reason: "end_turn", usage: { input_tokens: 100, output_tokens: 200 } });
    return ghJson({ choices: [{ message: { content: out }, finish_reason: "stop" }], usage: { prompt_tokens: 1, completion_tokens: 1 } });
  }
  // Google's token check, for "Continue with Google": tokens named goog-ok-<who> are good, anything else is refused.
  if (u.hostname === "oauth2.googleapis.com" && u.pathname === "/tokeninfo") {
    const at = u.searchParams.get("access_token") || "";
    if (!at.startsWith("goog-ok-")) return ghJson({ error: "invalid_token" }, 400);
    return ghJson({ aud: process.env.GOOGLE_AUD || "test-client.apps.googleusercontent.com", sub: "g-" + at.slice(8), expires_in: "3599", scope: "openid email profile" });
  }
  if (u.hostname === "openidconnect.googleapis.com" && u.pathname === "/v1/userinfo") {
    const at = String((init.headers || {}).authorization || "").replace(/^Bearer /, "");
    if (!at.startsWith("goog-ok-")) return ghJson({ error: "invalid_token" }, 401);
    const who = at.slice(8);
    return ghJson({ sub: "g-" + who, email: who + "@gmail.com", email_verified: true, name: who[0].toUpperCase() + who.slice(1) + " Tester" });
  }
  // Community checks shared builds with the build service; the stand-in says they exist unless BUILDER_LIVE=1.
  if (u.hostname === "api.instapped.com" && process.env.BUILDER_LIVE !== "1" && /^\/build\/[0-9a-f-]{36}$/.test(u.pathname)) return ghJson({ status: "success", buildApkUrl: "https://api.instapped.com/download/x/apk" });
  return realFetch(input, init);
};
class R2 { constructor() { this.m = new Map(); }
  async get(k) { const o = this.m.get(k); if (!o) return null; return { text: async () => typeof o.v === "string" ? o.v : new TextDecoder().decode(o.v), body: o.v, customMetadata: o.meta }; }
  async put(k, v, opts = {}) { if (opts.onlyIf && opts.onlyIf.etagDoesNotMatch === "*" && this.m.has(k)) return null; this.m.set(k, { v, meta: opts.customMetadata || {} }); return {}; }
  async head(k) { const o = this.m.get(k); return o ? { customMetadata: o.meta } : null; }
  async delete(k) { for (const x of [].concat(k)) this.m.delete(x); }
  async list({ prefix = "" } = {}) { return { objects: [...this.m.keys()].filter(k => k.startsWith(prefix)).sort().map(key => ({ key, customMetadata: this.m.get(key).meta })), truncated: false }; } }
export const r2 = new R2(); export { files };
const key = Buffer.from(webcrypto.getRandomValues(new Uint8Array(32))).toString("base64");
export const env = { GITHUB_TOKEN: "t", GITHUB_OWNER: "o", GITHUB_DATA_REPO: "d", GITHUB_DATA_BRANCH: "main", DATA_ENCRYPTION_KEY: key, SESSION_SECRET: "x".repeat(64), BUILDS: r2, FRONTEND_ORIGINS: "https://instapped.com", INSTAPPED_API: process.env.INSTAPPED_API || "https://api.instapped.com", ADMIN_USER_IDS: "", OPENAI_BASE_URL: "https://stub-ai.local", ANTHROPIC_BASE_URL: "https://stub-ai.local", GOOGLE_CLIENT_ID: "test-client.apps.googleusercontent.com" };
const worker = (await import(WORKER)).default;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json" };
export const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1:" + PORT);
  if (url.pathname.startsWith("/community/api/") || url.pathname === "/community/mcp" || url.pathname.startsWith("/community/oauth/") || url.pathname.startsWith("/community/.well-known/")) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const r = new Request("https://instapped.com" + url.pathname + url.search, { method: req.method, headers: req.headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : Buffer.concat(chunks) });
    const out = await worker.fetch(r, env);
    res.writeHead(out.status, Object.fromEntries(out.headers)); res.end(Buffer.from(await out.arrayBuffer())); return;
  }
  // The Community page itself, where people sign in before the builder. Here it talks to this stack's Worker.
  if (url.pathname === "/community/" || /^\/community\/[\w.-]+$/.test(url.pathname)) {
    const name = url.pathname.slice(11) || "index.html";
    try {
      let f = await readFile(join(WORKER, "../../..", name));
      if (name === "index.html") f = f.toString().replace("location.hostname==='instapped.com'", "true");
      res.writeHead(200, { "content-type": TYPES[extname(name)] || "application/octet-stream", "cache-control": "no-store" }); res.end(f);
    } catch { res.writeHead(404); res.end("not found"); }
    return;
  }
  let p = url.pathname; if (p === "/builder") { res.writeHead(301, { location: "/builder/" }); return res.end(); }
  if (p.endsWith("/")) p += "index.html";
  try { const f = await readFile(join(SITE, normalize(p).replace(/^(\.\.[/\\])+/, ""))); res.writeHead(200, { "content-type": TYPES[extname(p)] || "application/octet-stream", "cache-control": "no-store" }); res.end(f); }
  catch { res.writeHead(404); res.end("not found"); }
});
/** The builder needs an account. Makes one and returns its session token, for localStorage "ic_session". */
export async function member(base, email) {
  const r = await realFetch(base + "/community/api/auth/signup", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password: "password123", display_name: email.split("@")[0] }) });
  return (await r.json()).session.access_token;
}
/** Someone whose saved sign-in can't be checked (no connection): the builder lets them in and keeps work on the device. */
export async function offlineMember(page) {
  await page.addInitScript(() => { try { if (!localStorage.getItem("ic_session")) localStorage.setItem("ic_session", "saved-sign-in"); } catch {} });
  await page.route("**/community/api/auth/session", (r) => r.abort());
}
if (process.argv[1] && process.argv[1].endsWith("builder-stack.mjs")) server.listen(PORT, "127.0.0.1", () => console.log("stack on " + PORT));
