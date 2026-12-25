// Writes a builder-made app (a template, as the builder compiles it) and its build manifest,
// for the Android emulator check in .github/workflows/builder-test.yml.
// Usage: node scripts/builder-sample.mjs <out-dir> [template-id]
import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const C = require("../site/builder/core.js");
const T = require("../site/builder/templates.js");
const out = process.argv[2] || "builder-test";
const tpl = T.TEMPLATES.find((t) => t.id === (process.argv[3] || "cafe"));
const runtime = readFileSync(new URL("../site/builder/runtime.js", import.meta.url), "utf8");
const p = C.fromTemplate(tpl, "Builder Acceptance");
p.app.packageName = "com.castel.buildertest";
const req = C.buildRequest(p, { runtime });
mkdirSync(out, { recursive: true });
writeFileSync(out + "/index.html", Buffer.from(req.sourceBase64, "base64"));
const manifest = { appName: req.appName, packageName: req.packageName, versionName: req.versionName, versionCode: req.versionCode, sourceType: "Uploaded HTML", sourceMode: "html", sourceFileName: "index.html", orientation: req.orientation, backNavigation: req.backNavigation, zoom: false, fullscreen: false, externalLinks: true, offlineStorage: req.offlineStorage, autoUpdate: false, cacheMode: req.cacheMode, themeColor: req.themeColor, splashBackground: req.splashBackground, brandBadge: true, tier: "free" };
writeFileSync(out + "/manifest.json", JSON.stringify(manifest, null, 2));
console.log("wrote " + out + " (" + Buffer.from(req.sourceBase64, "base64").length + " bytes of HTML)");
