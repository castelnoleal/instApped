/* instApped builder core: project format, clean-up, checks, compiling and change summaries.
 * © 2026 instApped. All rights reserved.
 * Runs in the browser and in Node (tests), with no dependencies.
 */
(function (root) {
  "use strict";
  var FORMAT = "instapped-builder-project";
  var FORMAT_VERSION = 1;
  var LIMITS = { pages: 30, blocksPerPage: 60, items: 60, text: 10000, short: 200, imageBytes: 3000000, projectBytes: 12000000 };
  var DEFAULT_ANDROID_COLOR = "#080B14";

  function rid(prefix) {
    var s = "";
    try { var a = new Uint8Array(6); (root.crypto || require("crypto").webcrypto).getRandomValues(a); for (var i = 0; i < a.length; i++) s += a[i].toString(36); }
    catch (e) { s = Math.random().toString(36).slice(2, 10); }
    return (prefix || "") + s.slice(0, 9);
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function str(v, max) { return typeof v === "string" ? v.slice(0, max || LIMITS.short) : v == null ? "" : String(v).slice(0, max || LIMITS.short); }
  function hex(v, d) { return /^#[0-9a-f]{6}$/i.test(String(v || "")) ? String(v).toUpperCase() : d; }
  function slugId(v) { var s = String(v || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32); return s || rid("p"); }

  /** Suggests an Android package name from the app name. */
  function packageFromName(name) {
    var s = String(name || "").toLowerCase().normalize ? String(name || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "") : String(name || "").toLowerCase();
    s = s.replace(/[^a-z0-9]+/g, "");
    if (!s) s = "myapp";
    if (/^[0-9]/.test(s)) s = "app" + s;
    return "com.myapps." + s.slice(0, 30);
  }
  function validPackage(v) { return typeof v === "string" && /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(v) && v.length <= 150; }

  /* ---------- cleaning ---------- */
  // Block props are free-form but bounded: strings, numbers, booleans, small arrays and objects, 4 levels deep.
  function cleanValue(v, depth) {
    if (depth > 4) return undefined;
    if (typeof v === "string") return /^data:image\//.test(v) ? (v.length <= LIMITS.imageBytes * 1.4 ? v : "") : v.slice(0, LIMITS.text);
    if (typeof v === "number") return isFinite(v) ? v : 0;
    if (typeof v === "boolean") return v;
    if (Array.isArray(v)) return v.slice(0, LIMITS.items).map(function (x) { return cleanValue(x, depth + 1); }).filter(function (x) { return x !== undefined; });
    if (v && typeof v === "object") {
      var out = {}, keys = Object.keys(v).slice(0, 40);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (!/^[A-Za-z][A-Za-z0-9_]{0,40}$/.test(k)) continue;
        var c = cleanValue(v[k], depth + 1);
        if (c !== undefined) out[k] = c;
      }
      return out;
    }
    return undefined;
  }

  /**
   * Returns a clean, complete copy of any project-like object: known shape, limits applied,
   * unknown block types dropped, ids made unique. Imports and AI proposals go through this.
   */
  function normalize(input, opts) {
    opts = opts || {};
    var known = opts.blockTypes || null; // list of allowed block types, or null for any [a-z]+ type
    var p = input && typeof input === "object" ? input : {};
    if (p.format === FORMAT && p.project) p = p.project;
    var appIn = p.app && typeof p.app === "object" ? p.app : {};
    var name = str(appIn.name || p.name, 40).trim() || "My app";
    var out = {
      format: FORMAT, formatVersion: FORMAT_VERSION,
      id: /^[A-Za-z0-9_-]{4,64}$/.test(String(p.id || "")) ? p.id : rid("prj_"),
      name: str(p.name || name, 80).trim() || name,
      description: str(p.description, 500),
      template: str(p.template, 40),
      app: {
        name: name,
        packageName: validPackage(appIn.packageName) ? appIn.packageName : packageFromName(name),
        versionName: /^\d+(\.\d+){0,2}$/.test(String(appIn.versionName || "")) ? String(appIn.versionName) : "1.0.0",
        versionCode: Math.max(1, Math.min(2100000000, Math.floor(Number(appIn.versionCode) || 1))),
        icon: typeof appIn.icon === "string" && /^data:image\/(png|jpe?g|webp);base64,/.test(appIn.icon) && appIn.icon.length < LIMITS.imageBytes * 1.4 ? appIn.icon : "",
        iconAuto: appIn.iconAuto !== false,
        orientation: ["auto", "portrait", "landscape", "any"].indexOf(appIn.orientation) >= 0 ? appIn.orientation : "portrait",
        offline: appIn.offline !== false,
        cacheMode: ["off", "standard", "offline", "aggressive"].indexOf(appIn.cacheMode) >= 0 ? appIn.cacheMode : "offline",
        androidColors: appIn.androidColors === true,
        splash: {
          mode: appIn.splash && appIn.splash.mode === "art" ? "art" : "icon",
          image: appIn.splash && typeof appIn.splash.image === "string" && /^data:image\/(png|jpe?g|webp);base64,/.test(appIn.splash.image) && appIn.splash.image.length < LIMITS.imageBytes * 2.8 ? appIn.splash.image : "",
          minMs: Math.max(0, Math.min(5000, Math.round(Number(appIn.splash && appIn.splash.minMs != null ? appIn.splash.minMs : 600)) || 0))
        },
        backNavigation: appIn.backNavigation !== false,
        pullToRefresh: appIn.pullToRefresh === true,
        keepAwake: appIn.keepAwake === true,
        lastBuiltCode: Math.max(0, Math.floor(Number(appIn.lastBuiltCode) || 0))
      },
      theme: {},
      nav: { type: "tabs", items: [] },
      pages: []
    };
    var t = p.theme && typeof p.theme === "object" ? p.theme : {};
    out.theme = {
      primary: hex(t.primary, "#3157D5"), onPrimary: hex(t.onPrimary, "#FFFFFF"), background: hex(t.background, "#F6F7FB"),
      surface: hex(t.surface, "#FFFFFF"), text: hex(t.text, "#141A2E"), muted: hex(t.muted, "#61697F"), accent: hex(t.accent, "#F2A93B"),
      font: ["system", "rounded", "serif", "mono", "condensed"].indexOf(t.font) >= 0 ? t.font : "system",
      headingFont: ["system", "rounded", "serif", "mono", "condensed"].indexOf(t.headingFont) >= 0 ? t.headingFont : (["system", "rounded", "serif", "mono", "condensed"].indexOf(t.font) >= 0 ? t.font : "system"),
      look: ["flat", "bold", "soft", "paper", "night"].indexOf(t.look) >= 0 ? t.look : "classic",
      radius: Math.max(0, Math.min(28, Math.round(Number(t.radius == null ? 14 : t.radius)) || 0))
    };
    var pageIds = {}, blockIds = {};
    (Array.isArray(p.pages) ? p.pages : []).slice(0, LIMITS.pages).forEach(function (pg) {
      if (!pg || typeof pg !== "object") return;
      var id = slugId(pg.id || pg.title);
      while (pageIds[id]) id = id + "-" + rid("").slice(0, 3);
      pageIds[id] = 1;
      var blocks = [];
      (Array.isArray(pg.blocks) ? pg.blocks : []).slice(0, LIMITS.blocksPerPage).forEach(function (bl) {
        if (!bl || typeof bl !== "object" || !/^[a-z]{2,20}$/.test(String(bl.type || ""))) return;
        if (known && known.indexOf(bl.type) < 0) return;
        var bid = /^[A-Za-z0-9_-]{3,40}$/.test(String(bl.id || "")) && !blockIds[bl.id] ? bl.id : rid("b");
        blockIds[bid] = 1;
        blocks.push({ id: bid, type: bl.type, props: cleanValue(bl.props && typeof bl.props === "object" ? bl.props : {}, 0) || {} });
      });
      out.pages.push({ id: id, title: str(pg.title, 40).trim() || "Page", icon: /^[a-z]{2,20}$/.test(String(pg.icon || "")) ? pg.icon : "star", hideTitle: pg.hideTitle === true, blocks: blocks });
    });
    if (!out.pages.length) out.pages.push({ id: "home", title: "Home", icon: "home", hideTitle: false, blocks: [] });
    var navIn = p.nav && typeof p.nav === "object" ? p.nav : {};
    out.nav.type = ["tabs", "drawer", "none"].indexOf(navIn.type) >= 0 ? navIn.type : "tabs";
    out.nav.items = (Array.isArray(navIn.items) ? navIn.items : []).filter(function (it) { return it && pageIds[it.page]; }).slice(0, 30).map(function (it) {
      return { page: it.page, label: str(it.label, 24).trim() || "Page", icon: /^[a-z]{2,20}$/.test(String(it.icon || "")) ? it.icon : "star" };
    });
    return out;
  }

  /** A new project from a template (or blank), with fresh ids. */
  function fromTemplate(tpl, name) {
    var t = tpl ? clone(tpl) : { pages: [{ id: "home", title: "Home", icon: "home", blocks: [{ type: "heading", props: { text: "Welcome", size: "l" } }, { type: "text", props: { text: "Start adding pages and blocks from the panel.", card: false } }] }], theme: {}, nav: { type: "tabs" } };
    var appName = String(name || (tpl && tpl.pages && tpl.pages[0] && tpl.pages[0].title) || "My app").slice(0, 40);
    var p = normalize({ id: rid("prj_"), name: appName, template: tpl ? tpl.id : "blank", description: tpl ? tpl.description : "", app: { name: appName }, theme: t.theme, nav: t.nav, pages: t.pages });
    var soon = new Date(Date.now() + 21 * 864e5); soon.setHours(9, 0, 0, 0);
    var soonText = soon.getFullYear() + "-" + String(soon.getMonth() + 1).padStart(2, "0") + "-" + String(soon.getDate()).padStart(2, "0") + "T09:00";
    p.pages.forEach(function (pg) { pg.blocks.forEach(function (b) { b.id = rid("b"); if (b.type === "countdown" && !b.props.date) b.props.date = soonText; }); });
    return p;
  }

  /* ---------- checks ---------- */
  // Each issue: { level: "error"|"warning", message, fix: { tab, page, block } }.
  function validate(p, opts) {
    opts = opts || {};
    var issues = [];
    function add(level, message, fix) { issues.push({ level: level, message: message, fix: fix || null }); }
    var app = p.app || {};
    if (!app.name || !String(app.name).trim()) add("error", "Give your app a name.", { tab: "app" });
    else if (String(app.name).length > 40) add("error", "Keep the app name to 40 characters or fewer.", { tab: "app" });
    if (!validPackage(app.packageName)) add("error", "The package name must look like com.yourname.app: lowercase letters, numbers and dots, starting with a letter.", { tab: "app" });
    else if (/^com\.(example|instapped)\./.test(app.packageName) || app.packageName === "com.instapped.app") add("error", "Use your own package name. Names starting with com.example or com.instapped can't be used.", { tab: "app" });
    else if (/^com\.myapps\./.test(app.packageName)) add("warning", "Your package name is the suggested one. Change it to your own (like com.yourbusiness.app) before publishing, because it can't change after release.", { tab: "app" });
    if (!/^\d+(\.\d+){0,2}$/.test(String(app.versionName || ""))) add("error", "The version name must look like 1.0.0.", { tab: "app" });
    if (!(app.versionCode >= 1)) add("error", "The version code must be a whole number of 1 or more.", { tab: "app" });
    if (app.lastBuiltCode && app.versionCode <= app.lastBuiltCode) add("error", "Raise the version code above " + app.lastBuiltCode + " so phones accept the update.", { tab: "app", action: "bumpVersion" });
    if (!app.icon) add("warning", "No app icon yet. A simple icon with your app's first letter will be made for you.", { tab: "app" });
    if (!opts.premium && app.androidColors) add("warning", "Using your app colours for the status bar and splash needs instApped Pro. Free builds use the standard dark colour.", { tab: "app" });
    if (!opts.premium && app.splash && app.splash.mode === "art") add("warning", "Splash art needs instApped Pro. Free builds show your icon on the splash screen.", { tab: "app" });
    if (app.splash && app.splash.mode === "art" && !app.splash.image) add("warning", "Splash art is on, but no image was added. The icon will be used.", { tab: "app" });
    var pages = p.pages || [];
    if (!pages.length) add("error", "Add at least one page.", { tab: "pages" });
    var ids = {}; pages.forEach(function (pg) { ids[pg.id] = 1; });
    var nav = p.nav || {};
    var navCount = (nav.items && nav.items.length) || pages.length;
    if (nav.type === "tabs" && navCount > 5) add("warning", "Only the first 5 pages fit in the bottom tabs. Use a side menu, or link other pages from buttons.", { tab: "nav" });
    pages.forEach(function (pg) {
      if (!pg.blocks.length) add("warning", "The page \u201c" + pg.title + "\u201d is empty.", { tab: "pages", page: pg.id });
      pg.blocks.forEach(function (b) {
        var pr = b.props || {};
        var fix = { tab: "edit", page: pg.id, block: b.id };
        var actions = [];
        if (pr.action) actions.push(pr.action);
        (pr.items || []).forEach(function (it) { if (it && it.action) actions.push(it.action); });
        actions.forEach(function (a) {
          if (!a || !a.type) return;
          var v = String(a.value || "").trim();
          if (a.type === "page" && v && !ids[v]) add("error", "A link on \u201c" + pg.title + "\u201d goes to a page that no longer exists.", fix);
          else if (a.type === "url" && v && !/^https?:\/\/[^\s"'<>]+$/i.test(v)) add("error", "A web link on \u201c" + pg.title + "\u201d must start with https://.", fix);
          else if (a.type === "email" && v && !/^[^\s@"<>]+@[^\s@"<>]+\.[^\s@"<>]+$/.test(v)) add("error", "An email link on \u201c" + pg.title + "\u201d isn't a valid address.", fix);
          else if ((a.type === "call" || a.type === "sms" || a.type === "whatsapp") && v && !/^\+?[0-9 ()-]{3,20}$/.test(v)) add("error", "A phone link on \u201c" + pg.title + "\u201d isn't a valid number.", fix);
          else if (a.type !== "page" && a.type !== "" && !v) add("warning", "A link on \u201c" + pg.title + "\u201d is empty and won't do anything.", fix);
        });
        if (b.type === "form" && pr.sendTo && !/^[^\s@"<>]+@[^\s@"<>]+\.[^\s@"<>]+$/.test(String(pr.sendTo))) add("warning", "The form on \u201c" + pg.title + "\u201d has an email address that isn't valid, so answers are only saved on the phone.", fix);
        if (b.type === "countdown" && !isFinite(Date.parse(String(pr.date || "")))) add("warning", "The countdown on \u201c" + pg.title + "\u201d has no date yet.", fix);
        if (b.type === "media" && pr.src && !/^https:\/\//i.test(String(pr.src))) add("error", "Audio and video links must start with https://.", fix);
        [pr.src, pr.image].concat((pr.images || []).map(function (g) { return g && g.src; })).concat((pr.items || []).map(function (it) { return it && it.image; })).forEach(function (s) {
          if (typeof s === "string" && s && !/^(data:image\/|https:\/\/)/i.test(s)) add("error", "An image on \u201c" + pg.title + "\u201d must be uploaded or use an https:// link.", fix);
        });
        if (b.type === "quiz") (pr.questions || []).forEach(function (q, i) { var n = String(q.options || "").split(",").filter(function (x) { return x.trim(); }).length; if (!(q.answer >= 1 && q.answer <= n)) add("error", "Question " + (i + 1) + " of the quiz on \u201c" + pg.title + "\u201d needs a correct answer number between 1 and " + n + ".", fix); });
      });
    });
    var size = JSON.stringify(p).length;
    if (size > LIMITS.projectBytes) add("error", "The project is too large to build (" + Math.round(size / 1e6) + " MB). Use smaller images.", { tab: "app" });
    return issues;
  }

  /* ---------- compiling ---------- */
  function htmlEsc(v) { return String(v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function scriptJson(o) { return JSON.stringify(o).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029"); }
  /** What goes into the built app: the screens and theme, never builder-only details. */
  function appData(p) {
    return { id: p.id, app: { name: p.app.name }, theme: p.theme, nav: p.nav, pages: p.pages };
  }
  /** One self-contained HTML file for the app. `runtimeSource` is the text of runtime.js. */
  function compile(p, runtimeSource) {
    if (!runtimeSource || String(runtimeSource).indexOf("IABuilderRuntime") < 0) throw new Error("The app runtime is missing.");
    var safeRuntime = String(runtimeSource).replace(/<\/script/gi, "<\\/script");
    var csp = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: https:; media-src https:; font-src data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
    return "<!doctype html>\n<html lang=\"en\"><head><meta charset=\"utf-8\">" +
      "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1,viewport-fit=cover\">" +
      "<meta http-equiv=\"Content-Security-Policy\" content=\"" + csp + "\">" +
      "<meta name=\"theme-color\" content=\"" + htmlEsc(p.theme.primary) + "\">" +
      "<meta name=\"generator\" content=\"instApped builder\">" +
      "<title>" + htmlEsc(p.app.name) + "</title></head><body><div id=\"ia-root\"></div>" +
      "<script type=\"application/json\" id=\"ia-project\">" + scriptJson(appData(p)) + "</script>" +
      "<script>" + safeRuntime + "</script></body></html>\n";
  }

  /* ---------- build request ---------- */
  /** The body for POST /build on the instApped build service, built from the project. */
  function buildRequest(p, opts) {
    opts = opts || {};
    var html = compile(p, opts.runtime);
    var b64 = opts.base64 || function (s) { return Buffer.from(s, "utf8").toString("base64"); };
    var colors = p.app.androidColors && opts.premium;
    var splashArt = p.app.splash.mode === "art" && p.app.splash.image && opts.premium;
    var icon = p.app.icon || opts.autoIcon || "";
    var orient = p.app.orientation === "auto" ? "unspecified" : p.app.orientation === "any" ? "fullUser" : p.app.orientation;
    return {
      appName: p.app.name, packageName: p.app.packageName, versionName: p.app.versionName, versionCode: p.app.versionCode,
      orientation: orient, sourceMode: "html", sourceType: "html", sourceFileName: "index.html", sourceUrl: "",
      sourceBase64: b64(html),
      iconBase64: icon ? icon.split(",")[1] : "", iconFileName: icon ? (/^data:image\/jpe?g/.test(icon) ? "app-icon.jpg" : /^data:image\/webp/.test(icon) ? "app-icon.webp" : "app-icon.png") : "",
      backNavigation: p.app.backNavigation !== false, zoom: false, fullscreen: false, externalLinks: true,
      offlineStorage: p.app.offline !== false, autoUpdate: false, cacheMode: p.app.offline === false ? "standard" : p.app.cacheMode,
      signing: false, licenseKey: opts.licenseKey || "", projectId: String(p.id).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 80), previousBuildId: opts.previousBuildId || "", testBuild: false,
      themeColor: colors ? p.theme.primary : DEFAULT_ANDROID_COLOR, splashBackground: colors ? p.theme.primary : DEFAULT_ANDROID_COLOR,
      splashMode: splashArt ? "art" : "icon", splashFit: "cover", splashMinMs: p.app.splash.minMs,
      splashBase64: splashArt ? p.app.splash.image.split(",")[1] : "", splashFileName: splashArt ? (/^data:image\/jpe?g/.test(p.app.splash.image) ? "splash.jpg" : /^data:image\/webp/.test(p.app.splash.image) ? "splash.webp" : "splash.png") : "",
      pullToRefresh: !!p.app.pullToRefresh, keepAwake: !!p.app.keepAwake, allowCamera: false, allowMicrophone: false, allowLocation: false, allowCleartext: false,
      updateAlerts: false, playUpdates: true, updateFeedUrl: "", updateCheckHours: 12, pageNotifications: false, playBilling: false, appLinks: true,
      internalHosts: [], userAgentSuffix: "instApped-Builder/1"
    };
  }

  /* ---------- change summary (for AI proposals and version restores) ---------- */
  function summarizeChanges(a, b, labelFor) {
    var out = [];
    labelFor = labelFor || function (t) { return t; };
    a = a || { pages: [] }; b = b || { pages: [] };
    if ((a.app || {}).name !== (b.app || {}).name) out.push("App name: \u201c" + ((a.app || {}).name || "") + "\u201d \u2192 \u201c" + ((b.app || {}).name || "") + "\u201d");
    var ta = a.theme || {}, tb = b.theme || {};
    var themeKeys = ["primary", "background", "surface", "text", "accent", "font", "headingFont", "radius", "look"].filter(function (k) { return ta[k] !== tb[k]; });
    if (themeKeys.length) out.push("Theme: changed " + themeKeys.join(", "));
    if ((a.nav || {}).type !== (b.nav || {}).type) out.push("Navigation: " + ((a.nav || {}).type || "tabs") + " \u2192 " + ((b.nav || {}).type || "tabs"));
    var pa = {}, pb = {};
    (a.pages || []).forEach(function (p) { pa[p.id] = p; });
    (b.pages || []).forEach(function (p) { pb[p.id] = p; });
    (b.pages || []).forEach(function (p) {
      if (!pa[p.id]) { out.push("New page \u201c" + p.title + "\u201d with " + p.blocks.length + " block" + (p.blocks.length === 1 ? "" : "s")); return; }
      var o = pa[p.id], changes = [];
      if (o.title !== p.title) changes.push("renamed to \u201c" + p.title + "\u201d");
      var ob = {}, nb = {};
      o.blocks.forEach(function (x) { ob[x.id] = x; });
      p.blocks.forEach(function (x) { nb[x.id] = x; });
      var added = p.blocks.filter(function (x) { return !ob[x.id]; }), removed = o.blocks.filter(function (x) { return !nb[x.id]; });
      var edited = p.blocks.filter(function (x) { return ob[x.id] && JSON.stringify(ob[x.id].props) !== JSON.stringify(x.props); });
      var orderA = o.blocks.filter(function (x) { return nb[x.id]; }).map(function (x) { return x.id; }).join(), orderB = p.blocks.filter(function (x) { return ob[x.id]; }).map(function (x) { return x.id; }).join();
      if (added.length) changes.push("added " + added.map(function (x) { return labelFor(x.type); }).join(", "));
      if (removed.length) changes.push("removed " + removed.map(function (x) { return labelFor(x.type); }).join(", "));
      if (edited.length) changes.push("edited " + edited.map(function (x) { return labelFor(x.type); }).join(", "));
      if (orderA !== orderB) changes.push("reordered blocks");
      if (changes.length) out.push("Page \u201c" + p.title + "\u201d: " + changes.join("; "));
    });
    (a.pages || []).forEach(function (p) { if (!pb[p.id]) out.push("Removed page \u201c" + p.title + "\u201d"); });
    return out;
  }

  /** Export wrapper: the project file people can keep, move or edit by hand. */
  function exportFile(p) { return { format: FORMAT, formatVersion: FORMAT_VERSION, exportedAt: new Date().toISOString(), project: p }; }

  var api = { FORMAT: FORMAT, FORMAT_VERSION: FORMAT_VERSION, LIMITS: LIMITS, rid: rid, clone: clone, normalize: normalize, fromTemplate: fromTemplate, validate: validate, compile: compile, appData: appData, buildRequest: buildRequest, summarizeChanges: summarizeChanges, exportFile: exportFile, packageFromName: packageFromName, validPackage: validPackage };
  root.IABuilderCore = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
