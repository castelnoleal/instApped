// Unit tests for the Create an App builder's core (site/builder): templates, clean-up of
// imported or AI-made projects, checks, compiling to one HTML file and the build request.
// Run with: node --test tests/builder-core.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const C = require("../site/builder/core.js");
const T = require("../site/builder/templates.js");
const R = require("../site/builder/runtime.js");
const runtime = readFileSync(new URL("../site/builder/runtime.js", import.meta.url), "utf8");
const KNOWN = Object.keys(R.BLOCKS);

test("every category has a template, and every template uses known blocks, icons and page links", () => {
  for (const c of T.CATEGORIES) assert.ok(T.TEMPLATES.some((t) => t.category === c.id), "category " + c.id + " has a template");
  for (const t of T.TEMPLATES) {
    assert.ok(t.description && t.features.length >= 3, t.id + " describes what it can do");
    const p = C.fromTemplate(t);
    const ids = new Set(p.pages.map((x) => x.id));
    for (const pg of p.pages) {
      assert.ok(R.ICONS[pg.icon], t.id + " page icon " + pg.icon);
      for (const b of pg.blocks) {
        assert.ok(KNOWN.includes(b.type), t.id + " block " + b.type);
        const acts = [b.props.action, ...(b.props.items || []).map((i) => i && i.action)].filter((a) => a && a.type === "page");
        for (const a of acts) assert.ok(ids.has(a.value), t.id + " links to page " + a.value);
        assert.doesNotThrow(() => R.BLOCKS[b.type].html(b.props, { project: p }), t.id + " " + b.type + " renders");
      }
    }
    const errors = C.validate(p).filter((i) => i.level === "error");
    assert.deepEqual(errors, [], t.id + " has no errors");
  }
});

test("templates get fresh ids each time and future countdown dates", () => {
  const t = T.TEMPLATES.find((x) => x.id === "event");
  const a = C.fromTemplate(t), b = C.fromTemplate(t);
  assert.notEqual(a.id, b.id);
  assert.notEqual(a.pages[0].blocks[0].id, b.pages[0].blocks[0].id);
  const cd = a.pages[0].blocks.find((x) => x.type === "countdown");
  assert.ok(Date.parse(cd.props.date) > Date.now());
});

test("normalize keeps a project's shape and drops what doesn't belong", () => {
  const dirty = {
    format: C.FORMAT, project: {
      id: "<bad id>", name: "x".repeat(500),
      app: { name: "  ", packageName: "Not.Valid", versionName: "one", versionCode: -4, icon: "javascript:alert(1)", orientation: "sideways" },
      theme: { primary: "red", radius: 99, font: "comic" },
      nav: { type: "tabs", items: [{ page: "missing", label: "x" }, { page: "home", label: "Home", icon: "home" }] },
      pages: [{ id: "home", title: "Home", blocks: [{ type: "script", props: {} }, { type: "text", props: { text: "Hi", "__proto__": { polluted: true }, "bad key": 1 } }] }, { id: "home", title: "Again", blocks: [] }]
    }
  };
  const p = C.normalize(dirty, { blockTypes: KNOWN });
  assert.match(p.id, /^prj_/);
  assert.equal(p.name.length, 80);
  assert.equal(p.app.name, "My app");
  assert.equal(p.app.packageName, "com.myapps.myapp");
  assert.equal(p.app.versionName, "1.0.0");
  assert.equal(p.app.versionCode, 1);
  assert.equal(p.app.icon, "");
  assert.equal(p.app.orientation, "portrait");
  assert.equal(p.theme.primary, "#3157D5");
  assert.equal(p.theme.radius, 28);
  assert.equal(p.theme.font, "system");
  assert.equal(p.pages[0].blocks.length, 1, "unknown block type dropped");
  assert.deepEqual(Object.keys(p.pages[0].blocks[0].props), ["text"]);
  assert.equal({}.polluted, undefined);
  assert.notEqual(p.pages[0].id, p.pages[1].id, "duplicate page ids made unique");
  assert.deepEqual(p.nav.items.map((i) => i.page), ["home"]);
});

test("text, links and pictures from a project can't inject script", () => {
  const html = R.BLOCKS.text.html({ text: '<img src=x onerror=alert(1)>**hi**' });
  assert.ok(!html.includes("<img"));
  assert.match(html, /<b>hi<\/b>/);
  assert.equal(R.actionHref({ type: "url", value: "javascript:alert(1)" }), "");
  assert.equal(R.actionHref({ type: "url", value: 'https://ok.example/"><script>' }), "");
  assert.equal(R.actionHref({ type: "email", value: "a@b.co" }), "mailto:a@b.co");
  assert.equal(R.actionHref({ type: "whatsapp", value: "+63 912 345 6789" }), "https://wa.me/639123456789");
  assert.equal(R.safeImg("http://plain.example/a.png"), "");
  assert.equal(R.safeImg("data:text/html;base64,PHNjcmlwdD4="), "");
  const list = R.BLOCKS.list.html({ items: [{ title: "</div><script>x</script>", action: { type: "url", value: "javascript:x" } }] });
  assert.ok(!list.includes("<script>"));
  assert.ok(!list.includes("javascript:"));
});

test("checks catch broken links, bad package names and an old version code", () => {
  const p = C.fromTemplate(null, "Test");
  p.app.packageName = "com.example.app";
  p.app.lastBuiltCode = 3; p.app.versionCode = 3;
  p.pages[0].blocks.push({ id: "bb1", type: "button", props: { label: "Go", action: { type: "page", value: "gone" } } });
  p.pages[0].blocks.push({ id: "bb2", type: "button", props: { label: "Web", action: { type: "url", value: "ftp://x" } } });
  p.pages[0].blocks.push({ id: "bb3", type: "image", props: { src: "http://x/y.png" } });
  p.pages[0].blocks.push({ id: "bb4", type: "quiz", props: { questions: [{ q: "?", options: "a, b", answer: 5 }] } });
  const errs = C.validate(p).filter((i) => i.level === "error").map((i) => i.message).join("\n");
  assert.match(errs, /com\.example/);
  assert.match(errs, /Raise the version code above 3/);
  assert.match(errs, /page that no longer exists/);
  assert.match(errs, /must start with https/);
  assert.match(errs, /uploaded or use an https/);
  assert.match(errs, /correct answer number between 1 and 2/);
  const fix = C.validate(p).find((i) => /no longer exists/.test(i.message)).fix;
  assert.deepEqual(fix, { tab: "edit", page: p.pages[0].id, block: "bb1" });
  p.app.androidColors = true;
  assert.ok(C.validate(p).some((i) => i.level === "warning" && /needs instApped Pro/.test(i.message)));
  assert.ok(!C.validate(p, { premium: true }).some((i) => /Pro/.test(i.message)));
});

test("compiling makes one self-contained HTML file that can't be broken out of", () => {
  const p = C.fromTemplate(T.TEMPLATES[0], "Café </script><script>alert(1)</script>");
  p.pages[0].blocks[0].props.title = "</script><script>alert(2)</script>";
  const html = C.compile(p, runtime);
  assert.ok(html.startsWith("<!doctype html>"));
  assert.match(html, /Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'/);
  assert.match(html, /connect-src 'none'/);
  assert.equal((html.match(/<\/script>/g) || []).length, 2, "only the two real script tags close");
  const json = html.slice(html.indexOf('id="ia-project">') + 16, html.indexOf("</script>"));
  assert.equal(JSON.parse(json).pages[0].blocks[0].props.title, "</script><script>alert(2)</script>");
  assert.ok(!html.includes("packageName"), "builder-only details stay out of the app");
  assert.throws(() => C.compile(p, ""), /runtime is missing/);
});

test("the build request reuses the HTML build path and respects the free plan", () => {
  const p = C.fromTemplate(T.TEMPLATES[0], "Harbor");
  p.app.packageName = "com.castel.harbor"; p.app.androidColors = true; p.app.splash.mode = "art"; p.app.splash.image = "data:image/png;base64,AAAA";
  const free = C.buildRequest(p, { runtime, autoIcon: "data:image/png;base64,QUJD" });
  assert.equal(free.sourceType, "html"); assert.equal(free.sourceFileName, "index.html");
  assert.equal(free.themeColor, "#080B14"); assert.equal(free.splashMode, "icon"); assert.equal(free.signing, false);
  assert.equal(free.iconBase64, "QUJD"); assert.equal(free.iconFileName, "app-icon.png");
  assert.equal(free.offlineStorage, true); assert.equal(free.cacheMode, "offline");
  assert.match(Buffer.from(free.sourceBase64, "base64").toString(), /IABuilderRuntime/);
  const pro = C.buildRequest(p, { runtime, premium: true, licenseKey: "IAL1.x.y", previousBuildId: "11111111-2222-4333-8444-555555555555" });
  assert.equal(pro.themeColor, p.theme.primary); assert.equal(pro.splashMode, "art"); assert.equal(pro.splashBase64, "AAAA");
  assert.equal(pro.licenseKey, "IAL1.x.y"); assert.equal(pro.previousBuildId, "11111111-2222-4333-8444-555555555555");
});

test("change summaries name pages and blocks that were added, edited, removed or moved", () => {
  const a = C.fromTemplate(T.TEMPLATES.find((t) => t.id === "planner"));
  const b = JSON.parse(JSON.stringify(a));
  b.pages[0].blocks[0].props.title = "Now";
  b.pages[0].blocks.reverse();
  b.pages.splice(2, 1);
  b.pages.push({ id: "new", title: "Stats", icon: "chart", blocks: [{ id: "n1", type: "stats", props: {} }] });
  b.theme.primary = "#000000";
  const s = C.summarizeChanges(a, b, (t) => R.BLOCKS[t].label).join("\n");
  assert.match(s, /Theme: changed primary/);
  assert.match(s, /edited To-do list/);
  assert.match(s, /reordered blocks/);
  assert.match(s, /Removed page \u201cNotes\u201d/);
  assert.match(s, /New page \u201cStats\u201d with 1 block/);
});

test("export files open again unchanged", () => {
  const p = C.fromTemplate(T.TEMPLATES[3], "Course");
  const file = JSON.parse(JSON.stringify(C.exportFile(p)));
  assert.equal(file.format, C.FORMAT);
  assert.deepEqual(C.normalize(file, { blockTypes: KNOWN }), p);
});
