// Live check for the Create an App builder: compiles a template the way the builder does,
// sends it to the real instApped build service (POST /build, HTML source), follows the
// build and downloads the test APK. Run by hand from builder-test.yml (live_build input).
// Usage: node scripts/builder-live-build.mjs <out.apk> [template-id]
import { createRequire } from "node:module";
import { readFileSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const C = require("../site/builder/core.js");
const T = require("../site/builder/templates.js");
const API = process.env.INSTAPPED_API || "https://api.instapped.com";
const out = process.argv[2] || "builder-live-test.apk";
const tpl = T.TEMPLATES.find((t) => t.id === (process.argv[3] || "cafe"));
const runtime = readFileSync(new URL("../site/builder/runtime.js", import.meta.url), "utf8");
const p = C.fromTemplate(tpl, "Builder Live Test");
p.app.packageName = "com.castel.builderlivetest";
const issues = C.validate(p).filter((i) => i.level === "error");
if (issues.length) { console.error("Checks failed:", issues); process.exit(1); }
const r = await fetch(API + "/build", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(C.buildRequest(p, { runtime })) });
const j = await r.json().catch(() => ({}));
console.log("POST /build ->", r.status, JSON.stringify({ ok: j.ok, buildId: j.buildId, tier: j.tier, sourceType: j.sourceType, error: j.error }));
if (!j.buildId) process.exit(1);
const t0 = Date.now();
let s = {};
while (Date.now() - t0 < 30 * 60000) {
  await new Promise((res) => setTimeout(res, 20000));
  s = await (await fetch(API + "/build/" + j.buildId + "?t=" + Date.now())).json().catch(() => ({}));
  console.log(Math.round((Date.now() - t0) / 1000) + "s", s.status, s.progress || "", s.message || "", s.error || "");
  if (s.status === "success" || s.status === "completed" || s.status === "failed") break;
}
if (s.status !== "success" && s.status !== "completed") { console.error("::error title=Live build::" + (s.error || "did not finish")); process.exit(2); }
const dl = await fetch(API + "/download/" + j.buildId + "/apk");
const buf = Buffer.from(await dl.arrayBuffer());
if (!dl.ok || buf.slice(0, 2).toString() !== "PK" || buf.length < 100000) { console.error("::error title=Live build::APK download failed (" + dl.status + ", " + buf.length + " bytes)"); process.exit(3); }
writeFileSync(out, buf);
writeFileSync(out + ".build-id", j.buildId);
console.log("::notice title=Live build::test APK " + buf.length + " bytes from build " + j.buildId);
