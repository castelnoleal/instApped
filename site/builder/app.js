/* instApped builder app (instapped.com/builder). © 2026 instApped. All rights reserved.
 *
 * Accounts are instApped Community accounts: on instapped.com the builder shares the Community
 * sign-in (same site), so someone signed in there is signed in here. Projects of signed-in members
 * are saved to their account through /community/api/builder; everyone else saves on this device.
 * Builds go to the instApped build service as one HTML file, the same path the HTML upload uses.
 */
(function () {
  "use strict";
  var R = window.IABuilderRuntime, T = window.IABuilderTemplates, C = window.IABuilderCore, MK = window.IABuilderMark, DF = window.IABuilderDiff, AS = window.IABuilderAppSamples;
  var CFG = window.IAB_CONFIG || {};
  // Chosen on create.instapped.com (?platform=ios or android); decides which build the Build window offers first.
  var PLAT = (new URLSearchParams(location.search).get("platform") || "").toLowerCase();
  try { if (PLAT === "ios" || PLAT === "android") sessionStorage.setItem("iab.platform", PLAT); else PLAT = sessionStorage.getItem("iab.platform") || "android"; } catch (e) { if (PLAT !== "ios") PLAT = "android"; }
  var WEBSITE_MODE = /^\/website-builder(?:\/|$)/.test(location.pathname);
  var API = CFG.communityApi || (location.origin + "/community/api");
  var BUILD_API = CFG.buildApi || "https://api.instapped.com";
  var TOKEN_KEY = "ic_session";
  var LOCAL_INDEX = "iab.local.index", LOCAL_PREFIX = "iab.local.", BACKUP_PREFIX = "iab.backup.", LICENSE_KEY = "iab.license", AI_PREF = "iab.ai";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = R.esc;
  var EXTRA_ICONS = { undo: "M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3", redo: "M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3", up: "M6 15l6-6 6 6", down: "M6 9l6 6 6-6", copy: "M9 9h11v11H9zM5 15H4V4h11v1", eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z", palette: "M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.5 0-1-.8-1.3-.8-2.2 0-.8.7-1.3 1.5-1.3H17a4 4 0 0 0 4-4c0-5-4-9-9-9zM7.5 12h.01M10 7.5h.01M15 7.5h.01", phone2: "M7 2h10v20H7zM11 18h2", history: "M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 2", share: "M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4", file2: "M6 3h8l5 5v13H6zM14 3v5h5M9 13h6M9 17h6", download: "M12 3v12M7 10l5 5 5-5M4 21h16", upload: "M12 21V9M7 14l5-5 5 5M4 3h16", key: "M15 7a4 4 0 1 1-3.9 5H9v2H7v2H4v-3l6.1-6.1A4 4 0 0 1 15 7zM16 9h.01" , code: "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16", type: "M4 7V5h16v2M9 19h6M12 5v14", text: "M4 6h16M4 10h16M4 14h10M4 18h12", pointer: "M5 3l14 8-6 2-2 6z", minus: "M5 12h14", move: "M12 3v18M3 12h18", layout: "M3 4h18v16H3zM3 9h18M9 9v11", columns: "M3 4h18v16H3zM12 4v16", card: "M4 4h16v16H4zM4 13h16", help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01", layers: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5", map: "M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14", tag: "M3 12V3h9l9 9-9 9zM7.5 7.5h.01", quote: "M7 7h4v4c0 3-2 5-4 6M15 7h4v4c0 3-2 5-4 6", device: "M7 2h10v20H7zM11 18h2", tablet: "M5 3h14v18H5zM11 18h2", desktop: "M3 4h18v12H3zM8 20h8M12 16v4", hand: "M8 13V5a1.5 1.5 0 0 1 3 0v6M11 11V4a1.5 1.5 0 0 1 3 0v7M14 11V5.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7 6 6 0 0 1-5-3l-2.5-4.5a1.5 1.5 0 0 1 2.5-1.6L8 14", filter: "M3 5h18l-7 8v6l-4 2v-8z", sort: "M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4", zip: "M6 2h9l5 5v15H6zM11 4h2M11 7h2M11 10h2M10 13h4v4h-4z", lock: "M6 11h12v10H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11", crown: "M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z", chart: "M4 20V10M10 20V4M16 20v-7M22 20H2", book: "M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11", play2: "M8 5l11 7-11 7z" };
  function ic(name, size) {
    if (EXTRA_ICONS[name]) return '<svg width="' + (size || 20) + '" height="' + (size || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + EXTRA_ICONS[name] + '"/></svg>';
    return R.icon(name, size || 20);
  }
  function paintIcons(root) { $$("[data-ic]", root).forEach(function (el) { if (!el.firstChild) el.innerHTML = ic(el.getAttribute("data-ic")); }); }
  function toast(m) { var t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove("on"); }, 2600); }
  function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
  function when(iso) { if (!iso) return ""; var d = new Date(iso); if (isNaN(d)) return ""; var s = (Date.now() - d) / 1000; if (s < 60) return "just now"; if (s < 3600) return Math.floor(s / 60) + " min ago"; if (s < 86400) return Math.floor(s / 3600) + " h ago"; return d.toLocaleDateString(); }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function blockLabel(t) { return (R.BLOCKS[t] && R.BLOCKS[t].label) || t; }

  /* ---------- state ---------- */
  var S = {
    token: localStorage.getItem(TOKEN_KEY) || "", user: null, projects: null,
    proj: null, meta: null, role: "owner", cloud: false, rev: 0,
    page: null, sel: null, tab: "pages", hist: [], fut: [], lastMerge: "", lastMergeAt: 0,
    saving: false, dirty: false, saveErr: "", aiProposal: null, aiPreviewing: false, chat: [], runtimeText: ""
  };

  /* ---------- network ---------- */
  function api(path, opts) {
    opts = opts || {};
    var headers = { accept: "application/json" };
    if (S.token) headers.authorization = "Bearer " + S.token;
    if (opts.body !== undefined) headers["content-type"] = "application/json";
    var bodyText = opts.body !== undefined ? JSON.stringify(opts.body) : undefined;
    var init = { method: opts.method || "GET", headers: headers, body: bodyText };
    if (opts.keepalive && bodyText && bodyText.length < 60000) init.keepalive = true;
    return fetch(API + "/" + path, init).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error((j && j.error && j.error.message) || "Something went wrong (" + r.status + ")."); e.status = r.status; e.data = j; throw e; }
        return j;
      });
    }, function () { var e = new Error("Can't connect right now. Check your internet connection."); e.offline = true; throw e; });
  }
  function loadRuntime() {
    if (S.runtimeText) return Promise.resolve(S.runtimeText);
    return fetch("/builder/runtime.js", { cache: "no-cache" }).then(function (r) { return r.text(); }).then(function (t) { S.runtimeText = t; return t; });
  }

  /* ---------- account ---------- */
  function refreshUser() {
    if (!S.token) { S.user = null; paintAccount(); return Promise.resolve(null); }
    return api("auth/session").then(function (j) {
      S.user = j.user || null;
      if (!S.user) { S.token = ""; localStorage.removeItem(TOKEN_KEY); }
      paintAccount(); return S.user;
    }).catch(function (e) { if (e.status === 401) { S.token = ""; localStorage.removeItem(TOKEN_KEY); } S.user = null; paintAccount(); return null; });
  }
  function paintAccount() {
    var b = $("#acctBtn");
    b.textContent = S.user ? "Sign out" : "Sign in";
    b.title = S.user ? "Signed in as " + (S.user.email || "") : "";
  }
  $("#acctBtn").onclick = function () {
    if (S.user) { ask("Sign out?", "<p>You'll stay signed in to Community on other devices. Projects in your account stay there.</p>", [["Cancel"], ["Sign out", "primary", function () { localStorage.removeItem(TOKEN_KEY); S.token = ""; S.user = null; S.projects = null; if (S.proj) leaveEditor(); location.href = "/community/"; }]]); return; }
    signIn();
  };
  /* Sign in, create an account, or continue with Google, all inside the builder.
     The account is the instApped Community account; the builder is on the same site, so it shares the sign-in. */
  var GOOGLE_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  var authCfg = null, gisLoading = null;
  function authConfig() {
    if (authCfg) return Promise.resolve(authCfg);
    return api("auth/config").then(function (j) { authCfg = j || {}; return authCfg; }).catch(function () { return {}; });
  }
  function loadGis() {
    if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
    if (!gisLoading) gisLoading = new Promise(function (ok, no) {
      var sc = document.createElement("script"); sc.src = "https://accounts.google.com/gsi/client"; sc.async = true;
      sc.onload = ok; sc.onerror = function () { gisLoading = null; no(new Error("Google sign-in didn't load.")); };
      document.head.appendChild(sc);
    });
    return gisLoading;
  }
  function signedIn(j, msg, after) {
    S.token = j.session.access_token; localStorage.setItem(TOKEN_KEY, S.token); S.user = j.user; S.projects = null;
    closeAsk(); paintAccount(); toast(msg); if (after) after(); else route();
  }
  function signIn(after, mode) {
    mode = mode === "signup" ? "signup" : "signin";
    var up = mode === "signup";
    var body = '<div class="signin">' +
      '<div class="seg" role="tablist" aria-label="Sign in or create an account"><button type="button" role="tab" id="siTabIn" aria-selected="' + !up + '"' + (up ? "" : ' class="on"') + '>Sign in</button><button type="button" role="tab" id="siTabUp" aria-selected="' + up + '"' + (up ? ' class="on"' : "") + '>Create account</button></div>' +
      '<p class="note" style="margin:0 0 12px">' + (up ? "Your instApped account works here and on instApped Community." : "Use your instApped account, the same one you use on instApped Community.") + "</p>" +
      '<div class="g-wrap" id="gWrap" hidden><button type="button" class="btn g-btn" id="gBtn" disabled>' + GOOGLE_SVG + "<span>" + (up ? "Sign up with Google" : "Continue with Google") + '</span></button><div class="or-line">or use your email</div></div>' +
      '<form id="siForm" novalidate>' +
      (up ? '<div class="fld"><label for="siName">Your name</label><input class="in-t" id="siName" autocomplete="name" maxlength="60" placeholder="How you\'ll appear to others"></div>' : "") +
      '<div class="fld"><label for="siEmail">Email</label><input class="in-t" id="siEmail" type="email" inputmode="email" autocapitalize="off" autocomplete="' + (up ? "email" : "username") + '" placeholder="you@example.com"></div>' +
      '<div class="fld"><label for="siPw">Password</label><div class="pwrow"><input class="in-t" id="siPw" type="password" autocomplete="' + (up ? "new-password" : "current-password") + '"><button type="button" class="btn sm ghost" id="siShow" aria-label="Show password">Show</button></div>' + (up ? '<p class="hint" style="margin:4px 0 0">At least 8 characters.</p>' : "") + "</div>" +
      (up ? "" : '<p style="margin:-4px 0 0;text-align:right"><button type="button" class="linkbtn" id="siForgot">Forgot password?</button></p>') +
      '<button type="submit" hidden></button></form>' +
      '<p class="err-t" id="siErr" role="alert" hidden></p><p class="ok-t" id="siOk" role="status" hidden></p>' +
      '<p class="note" style="margin:12px 0 0">' + (up ? 'Already have an account? <button type="button" class="linkbtn" id="siSwap">Sign in</button>' : 'New here? <button type="button" class="linkbtn" id="siSwap">Create an account</button>') + "</p></div>";
    function err(m) { var e = $("#siErr"); $("#siOk").hidden = true; e.textContent = m; e.hidden = !m; }
    function busy(on, label) { var b = $("#askFoot .btn.primary"); if (b) { b.disabled = !!on; b.textContent = label; } }
    function submit() {
      var email = $("#siEmail").value.trim(), pw = $("#siPw").value;
      if (!/^\S+@\S+\.\S+$/.test(email)) { err("Enter a valid email address."); return false; }
      if (!pw) { err("Enter a password."); return false; }
      if (up && pw.length < 8) { err("Use a password with at least 8 characters."); return false; }
      err("");
      busy(true, up ? "Creating account…" : "Signing in…");
      var req = up ? api("auth/signup", { method: "POST", body: { email: email, password: pw, display_name: ($("#siName").value.trim() || undefined) } })
        : api("auth/login", { method: "POST", body: { email: email, password: pw } });
      req.then(function (j) {
        signedIn(j, up ? (j.verify_sent ? "Account created. Check your email to confirm your address." : "Account created") : "Signed in", after);
      }).catch(function (e) { busy(false, up ? "Create account" : "Sign in"); err(e.message); });
      return false;
    }
    ask(up ? "Create your instApped account" : "Sign in to instApped", body, [["Cancel"], [up ? "Create account" : "Sign in", "primary", submit]]);
    $("#siForm").onsubmit = function (e) { e.preventDefault(); submit(); };
    $("#siTabIn").onclick = function () { if (up) signIn(after, "signin"); };
    $("#siTabUp").onclick = function () { if (!up) signIn(after, "signup"); };
    $("#siSwap").onclick = function () { signIn(after, up ? "signin" : "signup"); };
    $("#siShow").onclick = function () { var i = $("#siPw"), show = i.type === "password"; i.type = show ? "text" : "password"; this.textContent = show ? "Hide" : "Show"; this.setAttribute("aria-label", show ? "Hide password" : "Show password"); };
    if (!up) $("#siForgot").onclick = function () {
      var email = $("#siEmail").value.trim();
      if (!/^\S+@\S+\.\S+$/.test(email)) { err("Type your email above, then tap Forgot password again."); $("#siEmail").focus(); return; }
      var btn = this; btn.disabled = true;
      api("auth/reset", { method: "POST", body: { email: email } }).then(function () {
        err(""); var ok = $("#siOk"); ok.textContent = "If an account uses " + email + ", a link to choose a new password is on its way. Open it, then come back and sign in."; ok.hidden = false;
      }).catch(function (e) { err(e.message); }).then(function () { btn.disabled = false; });
    };
    // Continue with Google: Google's own pop-up, then the account server checks the token. Hidden where Google blocks it (Android in-app web views).
    if (!/; wv\)/.test(navigator.userAgent)) authConfig().then(function (cfg) {
      if (!cfg.google_client_id || !$("#gWrap")) return;
      $("#gWrap").hidden = false;
      return loadGis().then(function () {
        var gBtn = $("#gBtn"); if (!gBtn) return;
        var client = google.accounts.oauth2.initTokenClient({
          client_id: cfg.google_client_id, scope: "openid email profile", prompt: "select_account",
          callback: function (r) {
            if (!r || !r.access_token) { gBtn.disabled = false; if (r && r.error) err("Google sign-in was cancelled."); return; }
            api("auth/google", { method: "POST", body: { access_token: r.access_token } }).then(function (j) {
              signedIn(j, j.created ? "Welcome to instApped. Your account is ready." : "Signed in with Google", after);
            }).catch(function (e) { gBtn.disabled = false; err(e.message); });
          },
          error_callback: function () { gBtn.disabled = false; }
        });
        // The pop-up must open straight from the tap, or the browser blocks it, so the client is ready before the tap.
        gBtn.disabled = false;
        gBtn.onclick = function () { err(""); gBtn.disabled = true; client.requestAccessToken(); };
      });
    }).catch(function () { var w = $("#gWrap"); if (w) w.hidden = true; });
    setTimeout(function () { var e = $(up ? "#siName" : "#siEmail"); if (e) e.focus(); }, 50);
  }

  /* ---------- dialogs ---------- */
  function ask(title, html, buttons) {
    var d = $("#askDlg");
    $("#askTitle").textContent = title;
    $("#askBody").innerHTML = html;
    var f = $("#askFoot"); f.innerHTML = "";
    (buttons || [["OK", "primary"]]).forEach(function (b) {
      var el = document.createElement("button"); el.type = "button"; el.className = "btn sm " + (b[1] || ""); el.textContent = b[0];
      el.onclick = function () { var keep = b[2] ? b[2]() === false : false; if (!keep) closeAsk(); };
      f.appendChild(el);
    });
    if (!d.open) d.showModal();
  }
  function closeAsk() { var d = $("#askDlg"); if (d.open) d.close(); }
  $$("dialog").forEach(function (d) {
    d.addEventListener("click", function (e) { if (e.target.closest("[data-close]")) d.close(); });
  });

  /* ---------- routing ---------- */
  function showView(id) {
    ["v-home", "v-templates", "v-aistart", "v-edit"].forEach(function (v) { $("#" + v).hidden = v !== id; });
    $("#siteHead").hidden = id === "v-edit"; document.body.classList.toggle("ed-on", id === "v-edit");
    window.scrollTo(0, 0);
  }
  function route() {
    var h = location.hash || "#/";
    var m;
    if ((m = h.match(/^#\/p\/(prj_[a-z0-9]+)$/))) return openCloud(m[1]);
    if ((m = h.match(/^#\/local\/([A-Za-z0-9_-]+)$/))) return openLocal(m[1]);
    if (S.proj && S.dirty) flushSave();
    leaveEditor();
    if (h === "#/new/templates") { showView("v-templates"); renderTemplates(); return; }
    if ((m = h.match(/^#\/new\/templates\/([a-z0-9-]+)$/))) { showView("v-templates"); renderTemplates(); openTemplate(m[1]); return; }
    if (h === "#/new/ai") { showView("v-aistart"); renderAiStart(); return; }
    showView("v-home"); renderHome();
  }
  window.addEventListener("hashchange", route);
  document.addEventListener("click", function (e) { var g = e.target.closest("[data-go]"); if (g) { e.preventDefault(); location.hash = g.getAttribute("data-go"); } });

  /* ---------- dashboard ---------- */
  function avatar(app, name) { var c = (app && app.color) || "#3157D5"; return '<span class="av" style="background:' + esc(c) + '">' + esc(String((app && app.name) || name || "A").trim().charAt(0).toUpperCase() || "A") + "</span>"; }
  function buildTag(b) { if (!b) return ""; return b.status === "success" ? '<span class="tag ok">Built</span>' : b.status === "failed" ? '<span class="tag err">Build failed</span>' : b.status === "replaced" ? "" : '<span class="tag run">Building</span>'; }
  /* The projects dashboard: search, filters, sort, and cards with quick actions. */
  var D = { q: "", filter: lsGet("iab.dfilter", "all"), sort: lsGet("iab.dsort", "recent") };
  function kindOf(p) { return p.kind === "html" ? "html" : "builder"; }
  function thumb(p) {
    var c = (p.app && p.app.color) || "#3157D5", html = kindOf(p) === "html";
    return '<span class="pthumb" style="--c:' + esc(c) + ";--c2:" + esc(SMP.shade(c, -0.35)) + '">' + avatar(p.app, p.name) + '<i class="kind" title="' + (html ? "Imported site" : "Builder app") + '">' + ic(html ? "code" : "grid", 14) + "</i></span>";
  }
  function projCard(p, local, k) {
    var html = kindOf(p) === "html";
    var tags = (html ? '<span class="tag imp">Imported</span>' : "") + (local ? '<span class="tag">On this device</span>' : p.role === "owner" ? (p.shared ? '<span class="tag">Shared</span>' : "") : '<span class="tag">' + (p.role === "editor" ? "Editor" : "View only") + "</span>") + buildTag(p.last_build);
    var href = local ? "#/local/" + p.id : "#/p/" + p.id;
    var meta = "Edited " + when(p.updated_at) + (p.app && p.app.versionName ? " \u00b7 v" + p.app.versionName : "") + (!local && p.role !== "owner" && p.owner_name ? " \u00b7 by " + p.owner_name : "");
    var items = local ? (S.user ? '<button type="button" data-up="' + esc(p.id) + '">' + ic("upload", 16) + " Save to my account</button>" : "") + '<button type="button" data-ldup="' + esc(p.id) + '">' + ic("copy", 16) + ' Duplicate</button><button type="button" class="danger" data-ldel="' + esc(p.id) + '">' + ic("trash", 16) + " Delete</button>"
      : '<button type="button" data-dup="' + esc(p.id) + '">' + ic("copy", 16) + " Duplicate</button>" + (p.role === "owner" ? '<button type="button" class="danger" data-del="' + esc(p.id) + '">' + ic("trash", 16) + " Delete</button>" : "");
    var acts = '<a class="btn xs primary" href="' + esc(href) + '">Open</a>' + (items ? '<span class="pmore"><button class="iconbtn" type="button" data-pm aria-haspopup="menu" aria-expanded="false" aria-label="More for ' + esc(p.name) + '"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg></button><span class="pmenu" role="menu" hidden>' + items + "</span></span>" : "");
    return '<article class="pcard" style="--i:' + (k || 0) + '">' + thumb(p) + '<div class="tx"><a class="pname" href="' + esc(href) + '">' + esc(p.name) + "</a><div class=\"tags\">" + tags + "</div><small>" + esc(meta) + '</small><div class="acts">' + acts + "</div></div></article>";
  }
  function dashFilter(list) {
    var q = D.q.toLowerCase();
    list = list.filter(function (p) {
      if (D.filter === "builder" && kindOf(p) !== "builder") return false;
      if (D.filter === "html" && kindOf(p) !== "html") return false;
      if (D.filter === "shared" && !(p.shared || (p.role && p.role !== "owner"))) return false;
      if (D.filter === "built" && !(p.last_build && p.last_build.status === "success")) return false;
      return !q || (p.name + " " + ((p.app && p.app.name) || "") + " " + (p.owner_name || "")).toLowerCase().indexOf(q) >= 0;
    });
    return list.sort(function (a, b) { return D.sort === "name" ? String(a.name).localeCompare(String(b.name)) : String(b.updated_at || "").localeCompare(String(a.updated_at || "")); });
  }
  function paintDashTools(all) {
    var counts = { all: all.length, builder: 0, html: 0, shared: 0, built: 0 };
    all.forEach(function (p) { counts[kindOf(p)]++; if (p.shared || (p.role && p.role !== "owner")) counts.shared++; if (p.last_build && p.last_build.status === "success") counts.built++; });
    $("#pfilt").innerHTML = [["all", "All"], ["builder", "Apps"], ["html", "Sites"], ["shared", "Shared"], ["built", "Built"]].filter(function (f) { return f[0] === "all" || counts[f[0]]; }).map(function (f) { return '<button type="button" class="chip' + (D.filter === f[0] ? " on" : "") + '" data-pf="' + f[0] + '" aria-pressed="' + (D.filter === f[0]) + '">' + f[1] + ' <span class="ct">' + counts[f[0]] + "</span></button>"; }).join("");
    $$("[data-pf]").forEach(function (b) { b.onclick = function () { D.filter = b.getAttribute("data-pf"); lsSet("iab.dfilter", D.filter); renderHome(); }; });
    $("#psort").value = D.sort;
  }
  function localList() { return lsGet(LOCAL_INDEX, []).map(function (l) { var full = lsGet(LOCAL_PREFIX + l.id, null); return { id: l.id, name: l.name, app: l.app, updated_at: l.updated_at, kind: full && full.kind === "html" ? "html" : "builder", last_build: (lsGet(LOCAL_PREFIX + l.id + ".builds", []).slice(-1)[0]) || null }; }); }
  function paintContinue(cloud, locals) {
    var all = cloud.map(function (p) { return { p: p, local: false }; }).concat(locals.map(function (p) { return { p: p, local: true }; }));
    all.sort(function (a, b) { return String(b.p.updated_at || "").localeCompare(String(a.p.updated_at || "")); });
    var top = all[0], el = $("#dcont");
    if (!top || D.q) { el.innerHTML = ""; return; }
    var p = top.p, c = (p.app && p.app.color) || "#3157D5", href = top.local ? "#/local/" + p.id : "#/p/" + p.id;
    el.innerHTML = '<a class="dcont" href="' + esc(href) + '" style="--c:' + esc(c) + ";--c2:" + esc(SMP.shade(c, -0.35)) + '"><span class="dc-ph"><i><b>' + esc(String(p.name || "A").trim().charAt(0).toUpperCase() || "A") + '</b></i></span><span class="dc-tx"><small>Continue where you left off</small><b>' + esc(p.name) + "</b><span>Edited " + esc(when(p.updated_at)) + (top.local ? " \u00b7 on this device" : "") + '</span></span><span class="btn sm primary">Continue ' + ic("right", 16) + "</span></a>";
  }
  function bindMenus(root) {
    $$("[data-pm]", root).forEach(function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        var m = b.nextElementSibling, open = m.hidden;
        $$(".pmenu").forEach(function (x) { x.hidden = true; }); $$("[data-pm]").forEach(function (x) { x.setAttribute("aria-expanded", "false"); });
        m.hidden = !open; b.setAttribute("aria-expanded", String(open));
        if (open) { var f = m.querySelector("button"); if (f) f.focus(); }
      };
    });
  }
  document.addEventListener("click", function (e) { if (!e.target.closest(".pmore")) $$(".pmenu").forEach(function (x) { x.hidden = true; }); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") $$(".pmenu").forEach(function (x) { x.hidden = true; }); });
  function renderHome() {
    paintIcons($("#v-home"));
    var box = $("#cloudBox"), locals = localList();
    var cloud = S.user && S.projects ? S.projects : [];
    paintDashTools(cloud.concat(locals));
    paintContinue(cloud, locals);
    $("#ptools").hidden = cloud.length + locals.length < 4;
    if ($("#ptools").hidden && (D.filter !== "all" || D.q)) { D.filter = "all"; D.q = ""; $("#pq").value = ""; paintDashTools(cloud.concat(locals)); }
    if (!S.user) {
      box.innerHTML = '<div class="empty dempty"><span class="de-art" aria-hidden="true"><i></i><i></i><i></i></span><b>' + (WEBSITE_MODE ? (locals.length ? "Keep your websites safe in your account" : "Your websites will show here") : (locals.length ? "Keep your apps safe in your account" : "Your apps will show here")) + '</b><p>Sign in to see your projects and save new ones to your instApped account.</p><span style="display:inline-flex;gap:8px"><button class="btn sm primary" type="button" id="homeSignIn">Sign in</button><button class="btn sm" type="button" id="homeSignUp">Create account</button></span></div>';
      $("#homeSignIn").onclick = function () { signIn(); };
      $("#homeSignUp").onclick = function () { signIn(null, "signup"); };
    } else if (!S.projects) {
      box.innerHTML = '<div class="plist">' + [0, 1, 2].map(function () { return '<div class="pskel"><span></span><div><i></i><i></i><i></i></div></div>'; }).join("") + "</div>";
      api("builder/projects").then(function (j) { S.projects = j.projects || []; if (location.hash === "" || location.hash === "#/") renderHome(); }).catch(function (e) { box.innerHTML = '<div class="empty">' + esc(e.message) + "</div>"; });
    } else if (!S.projects.length) {
      box.innerHTML = '<div class="empty dempty"><span class="de-art" aria-hidden="true"><i></i><i></i><i></i></span><b>' + (WEBSITE_MODE ? "Make your first website" : "Make your first app") + '</b><p>No projects in your account yet. Start one above, or drop an HTML or ZIP file here.</p></div>';
    } else {
      var shown = dashFilter(S.projects.slice());
      box.innerHTML = shown.length ? '<div class="plist">' + shown.map(function (p, k) { return projCard(p, false, k); }).join("") + "</div>" : '<div class="empty">Nothing matches. Try another word or filter.</div>';
    }
    var lshown = dashFilter(locals);
    $("#localWrap").hidden = !locals.length;
    $("#localList").innerHTML = lshown.length ? lshown.map(function (p, k) { return projCard(p, true, k); }).join("") : '<div class="empty" style="grid-column:1/-1">Nothing matches on this device.</div>';
    $$("[data-del]", box).forEach(function (b) { b.onclick = function () { var id = b.getAttribute("data-del"); var p = S.projects.filter(function (x) { return x.id === id; })[0]; ask("Delete \u201c" + (p ? p.name : "") + "\u201d?", "<p>This deletes the project, its saved versions and its build history from your account. Apps already installed on phones keep working. This can't be undone.</p>", [["Cancel"], ["Delete project", "danger", function () { api("builder/projects/" + id, { method: "DELETE" }).then(function () { S.projects = S.projects.filter(function (x) { return x.id !== id; }); renderHome(); toast("Project deleted"); }).catch(function (e) { toast(e.message); }); }]]); }; });
    $$("[data-dup]", box).forEach(function (b) { b.onclick = function () { duplicateCloud(b.getAttribute("data-dup")); }; });
    $$("[data-up]").forEach(function (b) { b.onclick = function () { uploadLocal(b.getAttribute("data-up")); }; });
    $$("[data-ldup]").forEach(function (b) { b.onclick = function () { var p = lsGet(LOCAL_PREFIX + b.getAttribute("data-ldup"), null); if (!p) return; p = norm(p); p.id = C.rid("prj_"); p.name = (p.name + " copy").slice(0, 80); p.app.lastBuiltCode = 0; if (saveLocal(p)) { toast("Duplicated"); renderHome(); } else toast("This browser's storage is full."); }; });
    bindMenus($("#v-home"));
    $$("[data-ldel]").forEach(function (b) { b.onclick = function () { var id = b.getAttribute("data-ldel"); ask("Delete this draft?", "<p>It's only saved in this browser, so it can't be brought back.</p>", [["Cancel"], ["Delete", "danger", function () { removeLocal(id); renderHome(); }]]); }; });
  }
  function duplicateCloud(id) {
    toast("Making a copy…");
    api("builder/projects/" + id).then(function (j) {
      var p = norm(j.project); p.id = C.rid("prj_"); p.name = (p.name + " copy").slice(0, 80); p.app.lastBuiltCode = 0;
      return api("builder/projects", { method: "POST", body: { project: p } });
    }).then(function () { S.projects = null; renderHome(); toast("Copy made. It's private to you."); }).catch(function (e) { toast(e.message); });
  }
  $("#pq").oninput = debounce(function () { D.q = $("#pq").value.trim(); renderHome(); }, 120);
  $("#psort").onchange = function () { D.sort = this.value; lsSet("iab.dsort", D.sort); renderHome(); };
  $$("[data-start]").forEach(function (b) {
    b.onclick = function () {
      var k = b.getAttribute("data-start");
      if (k === "templates") location.hash = "#/new/templates";
      else if (k === "ai") location.hash = "#/new/ai";
      else if (k === "import") $("#siteFile").click();
      else if (WEBSITE_MODE) createBlankWebsite();
      else createProject(C.fromTemplate(null, "My app"));
    };
  });

  /* ---------- local drafts ---------- */
  function saveLocal(p) {
    var idx = lsGet(LOCAL_INDEX, []).filter(function (x) { return x.id !== p.id; });
    idx.unshift({ id: p.id, name: p.name, app: { name: p.app.name, color: p.theme.primary, versionName: p.app.versionName }, updated_at: new Date().toISOString() });
    if (!lsSet(LOCAL_PREFIX + p.id, p)) return false;
    lsSet(LOCAL_INDEX, idx);
    return true;
  }
  function removeLocal(id) { localStorage.removeItem(LOCAL_PREFIX + id); localStorage.removeItem(LOCAL_PREFIX + id + ".builds"); localStorage.removeItem(LOCAL_PREFIX + id + ".vers"); localStorage.removeItem("iab.sessver." + id); lsSet(LOCAL_INDEX, lsGet(LOCAL_INDEX, []).filter(function (x) { return x.id !== id; })); }
  function uploadLocal(id) {
    var p = lsGet(LOCAL_PREFIX + id, null);
    if (!p) return toast("That draft wasn't found.");
    p = norm(p);
    api("builder/projects", { method: "POST", body: { project: p } }).then(function (j) { removeLocal(id); S.projects = null; toast("Saved to your account"); location.hash = "#/p/" + j.id; }).catch(function (e) { toast(e.message); });
  }

  /* ---------- creating projects ---------- */
  function createBlankWebsite() {
    try {
      var p = HP.fromFiles([{ name: "index.html", data: "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>My website</title><style>body{margin:0;font:16px/1.6 Arial,sans-serif;color:#17263d;background:#f8fafc}nav{padding:20px 6%;background:white;border-bottom:1px solid #dbe3ee;font-weight:bold}main{max-width:1024px;margin:auto;padding:64px 6%}h1{font-size:clamp(32px,6vw,64px);line-height:1.1;margin:0 0 18px}p{max-width:640px;color:#52647d}footer{padding:20px 6%;border-top:1px solid #dbe3ee}</style></head><body><nav>My website</nav><main><h1>Welcome to my website</h1><p>Introduce yourself, your business, or your next big idea. Edit this text and make the page yours.</p></main><footer>My website</footer></body></html>" }], { fileName: "My website" });
      p.id = C.rid("prj_");
      return createProject(p);
    } catch (e) { toast(e.message || "Could not start the website."); }
  }
  function createProject(p) {
    p = norm(p);
    if (S.user) {
      return api("builder/projects", { method: "POST", body: { project: p } }).then(function (j) { S.projects = null; location.hash = "#/p/" + j.id; }).catch(function (e) {
        if (e.status === 401) { S.user = null; paintAccount(); }
        saveLocal(p); toast("Saved on this device for now: " + e.message); location.hash = "#/local/" + p.id;
      });
    }
    saveLocal(p); location.hash = "#/local/" + p.id;
    return Promise.resolve();
  }

  /* ---------- templates ---------- */
  // Complete apps and websites (app-samples.js) sit beside the templates made of blocks.
  T = WEBSITE_MODE
    ? { CATEGORIES: [{ id: "web", label: "Websites", icon: "globe" }], TEMPLATES: AS.WEBSITES }
    : { CATEGORIES: [{ id: "apps", label: "Complete apps", icon: "sparkle" }].concat(T.CATEGORIES), TEMPLATES: AS.APPS.concat(T.TEMPLATES) };
  var tplCat = "all", tplPick = null;
  function catOf(id) { return T.CATEGORIES.filter(function (c) { return c.id === id; })[0] || { label: "", icon: "star" }; }
  function tplCard(t, k) {
    var cat = catOf(t.category);
    return '<button type="button" class="tcard' + (t.pro ? " is-pro" : "") + (t.web ? " is-web" : "") + '" data-tpl="' + t.id + '" style="--i:' + Math.min(k, 12) + ";--p:" + t.theme.primary + ";--a:" + t.theme.accent + ";--bg:" + t.theme.background + '">' +
      '<span class="tlive" data-live="' + t.id + '"></span>' + (t.pro ? '<span class="tpro">' + ic(PRO.on ? "crown" : "lock", 12) + "Pro</span>" : "") +
      '<span class="bd"><b>' + esc(t.name) + "</b><p>" + esc(t.description) + "</p><ul>" + t.features.slice(0, 3).map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + '</ul><span class="tgo">' + (t.file && !t.web ? "Try it" : "Preview") + " " + ic("right", 14) + "</span></span></button>";
  }
  function tplOf(id) { return T.TEMPLATES.filter(function (x) { return x.id === id; })[0]; }
  /* A complete app's or website's own file, with the person's name in its title and headings (never inside its script). */
  function sampleHtml(t, name) {
    return fetch(t.file, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error("This template didn't load. Check your connection and try again."); return r.text(); }).then(function (html) {
      if (!name || name === t.sample) return html;
      var i = html.indexOf("<script>"); if (i < 0) i = html.length;
      return html.slice(0, i).split(t.sample).join(esc(name)) + html.slice(i);
    });
  }
  /* The cards show the real template running, small. Each one loads when it comes near the screen. */
  var liveSeen = typeof IntersectionObserver === "function" ? new IntersectionObserver(function (list) { list.forEach(function (e) { if (e.isIntersecting) { liveSeen.unobserve(e.target); liveCard(e.target); } }); }, { rootMargin: "300px" }) : null;
  function liveCard(box) {
    var t = tplOf(box.getAttribute("data-live")); if (!t || box.firstChild) return;
    var f = document.createElement("iframe");
    f.setAttribute("sandbox", "allow-scripts"); f.tabIndex = -1; f.setAttribute("aria-hidden", "true"); f.title = "";
    box.appendChild(f); liveSize(box);
    if (t.file) sampleHtml(t).then(function (html) { f.srcdoc = html; }).catch(function () {});
    else loadRuntime().then(function () { frameRender(f, C.fromTemplate(t), { editing: false }); });
  }
  function liveSize(box) { var f = box.firstChild, w = box.parentNode.classList.contains("is-web") ? 1180 : 390; if (!f || !box.clientWidth) return; f.style.width = w + "px"; f.style.height = Math.round(box.clientHeight / (box.clientWidth / w)) + "px"; f.style.transform = "scale(" + box.clientWidth / w + ")"; }
  window.addEventListener("resize", debounce(function () { $$("[data-live]").forEach(liveSize); }, 150));
  function renderTemplates() {
    var q = $("#tq").value.trim().toLowerCase();
    function match(t) {
      if (!q) return true;
      return (t.name + " " + t.description + " " + t.features.join(" ") + " " + t.keywords + " " + catOf(t.category).label).toLowerCase().indexOf(q) >= 0;
    }
    var cats = $("#tcats");
    cats.innerHTML = '<button class="chip' + (tplCat === "all" ? " on" : "") + '" data-cat="all" type="button" aria-pressed="' + (tplCat === "all") + '">' + ic("grid", 15) + "All <span class=\"ct\">" + T.TEMPLATES.filter(match).length + "</span></button>" + T.CATEGORIES.map(function (c) { var n = T.TEMPLATES.filter(function (t) { return t.category === c.id && match(t); }).length; return '<button type="button" class="chip' + (tplCat === c.id ? " on" : "") + '" data-cat="' + c.id + '" aria-pressed="' + (tplCat === c.id) + '">' + R.icon(c.icon, 15) + esc(c.label) + ' <span class="ct">' + n + "</span></button>"; }).join("");
    $$("[data-cat]", cats).forEach(function (b) { b.onclick = function () { tplCat = b.getAttribute("data-cat"); renderTemplates(); }; });
    var list = T.TEMPLATES.filter(function (t) { return (tplCat === "all" || t.category === tplCat) && match(t); });
    $("#tcount").textContent = list.length + " template" + (list.length === 1 ? "" : "s");
    var grid = $("#tgrid"), k = 0;
    if (!list.length) grid.innerHTML = '<div class="empty">No templates match. Try another word, start blank, or bring your own site.</div>';
    else if (tplCat === "all" && !q) {
      grid.innerHTML = T.CATEGORIES.map(function (c) {
        var ts = list.filter(function (t) { return t.category === c.id; }); if (!ts.length) return "";
        return '<section class="tsec"><h2><span class="ci" style="--c:' + ts[0].theme.primary + '">' + R.icon(c.icon, 18) + "</span>" + esc(c.label) + ' <small>' + ts.length + " template" + (ts.length === 1 ? "" : "s") + '</small><button type="button" class="linkbtn" data-seecat="' + c.id + '">See only these</button></h2><div class="tgrid">' + ts.map(function (t) { return tplCard(t, k++); }).join("") + "</div></section>";
      }).join("");
    } else grid.innerHTML = '<div class="tgrid">' + list.map(function (t) { return tplCard(t, k++); }).join("") + "</div>";
    $$("[data-live]", grid).forEach(function (b) { if (liveSeen) liveSeen.observe(b); else liveCard(b); });
    $$("[data-tpl]", grid).forEach(function (b) { b.onclick = function () { openTemplate(b.getAttribute("data-tpl")); }; });
    $$("[data-seecat]", grid).forEach(function (b) { b.onclick = function () { tplCat = b.getAttribute("data-seecat"); renderTemplates(); window.scrollTo({ top: $("#tcats").offsetTop - 70, behavior: "smooth" }); }; });
  }
  $("#tq").oninput = debounce(renderTemplates, 120);
  function openTemplate(id) {
    var t = tplOf(id);
    if (!t) return;
    tplPick = t;
    $("#tplTitle").textContent = t.name;
    $("#tplDesc").textContent = t.description;
    $("#tplFeat").innerHTML = t.features.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + (t.file ? "" : "<li>" + t.pages.length + " pages: " + esc(t.pages.map(function (p) { return p.title; }).join(", ")) + "</li>");
    $("#tplName").value = t.pages[0].title;
    $("#tplFeat").innerHTML += t.file ? (codeOk() ? "<li>All of its code opens beside it. Click any part to find its line.</li>" : "<li>Open it on a computer to see and change its code.</li>") : "<li>Sample pictures are drawn placeholders. Replace them with your own photos anytime.</li>" + (t.pro ? "<li><b>Bonus template for instApped Pro.</b> " + (PRO.on ? "It's unlocked on your license." : "Anyone can preview it; using it needs Pro.") + "</li>" : "");
    $("#tplUse").textContent = t.pro && !PRO.on ? "Unlock with Pro" : "Use this template";
    $("#tplWhere").textContent = S.user ? "It will be saved to your instApped account as a private draft." : "You're not signed in, so it will be saved in this browser. You can move it to your account later.";
    $("#tplDlg").showModal();
    $("#tplDlg").classList.toggle("web", !!t.web);
    var frame = $("#tplFrame");
    frameState.delete(frame); frame.removeAttribute("srcdoc");
    if (t.file) { if (!t.web) fitPhone(frame); sampleHtml(t).then(function (html) { if (tplPick === t) frame.srcdoc = html; }).catch(function (e) { toast(e.message); }); return; }
    loadRuntime().then(function () { frameRender($("#tplFrame"), C.fromTemplate(t), { editing: false }); });
  }
  $("#tplUse").onclick = function () {
    if (!tplPick) return;
    if (tplPick.pro && !PRO.on) { var pick = tplPick; $("#tplDlg").close(); proGate("The " + pick.name + " template is a Pro bonus template.", function () { openTemplate(pick.id); }); return; }
    if (tplPick.file) {
      var t = tplPick, name = $("#tplName").value.trim() || t.sample, use = $("#tplUse");
      use.disabled = true;
      sampleHtml(t, name).then(function (html) {
        var site = HP.fromFiles([{ name: "index.html", data: html }], { fileName: name });
        site.id = C.rid("prj_"); site.name = name; site.app = Object.assign({}, site.app, { name: name.slice(0, 30), color: t.theme.primary });
        $("#tplDlg").close(); return createProject(site);
      }).catch(function (e) { toast(e.message); }).then(function () { use.disabled = false; });
      return;
    }
    var p = C.fromTemplate(tplPick, $("#tplName").value.trim() || tplPick.pages[0].title);
    $("#tplDlg").close();
    createProject(p);
  };

  /* ---------- the sandboxed app frame ---------- */
  // Every phone in the builder runs the app runtime in a sandboxed frame with no access to this page.
  var frameState = new WeakMap();
  function frameDoc() {
    return "<!doctype html><html><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><style id=\"s\"></style></head><body><div id=\"ia-root\"></div><script>" + S.runtimeText.replace(/<\/script/gi, "<\\/script") + "<\/script><script>(function(){var app=null,R=window.IABuilderRuntime;window.addEventListener('message',function(e){var d=e.data||{};if(d.type!=='render')return;document.getElementById('s').textContent=R.css(d.project);if(app)app.destroy();var root=document.getElementById('ia-root');app=R.render(root,d.project,{editing:d.editing,noHash:true,page:d.page,selected:d.selected,onSelect:function(p,b,d){parent.postMessage({type:'ia-select',page:p,block:b,part:d||null},'*')},onNavigate:function(p){parent.postMessage({type:'ia-nav',page:p},'*')}});if(d.selected){var el=root.querySelector('[data-bid=\"'+String(d.selected).replace(/[^A-Za-z0-9_-]/g,'')+'\"]');if(el&&el.scrollIntoView)el.scrollIntoView({block:'nearest'})}});parent.postMessage({type:'ia-ready'},'*')})();<\/script></body></html>";
  }
  function fitPhone(frame) { var box = frame && frame.parentElement; if (box && box.classList.contains("phone") && window.IABuilderFit) IABuilderFit.fit(box); }
  function frameRender(frame, project, opts) {
    fitPhone(frame);
    var st = frameState.get(frame);
    var msg = { type: "render", project: C.appData(project), editing: !!opts.editing, page: opts.page || null, selected: opts.selected || null };
    if (!st || opts.reload) {
      st = { ready: false, pending: msg, last: msg };
      frameState.set(frame, st);
      frame.srcdoc = frameDoc();
      return;
    }
    st.last = msg;
    if (!st.ready) { st.pending = msg; return; }
    frame.contentWindow.postMessage(msg, "*");
  }
  window.addEventListener("message", function (e) {
    var d = e.data || {};
    $$("iframe").forEach(function (f) {
      if (e.source !== f.contentWindow) return;
      var st = frameState.get(f);
      if (f.id === "prevFrame" && d.type === "iab-page" && typeof d.page === "string" && isHtml() && S.proj.files[d.page]) { openHtmlPreview(d.page); return; }
      if (d.type === "ia-ready" && st) { st.ready = true; var m = st.pending || st.last; st.pending = null; if (m) f.contentWindow.postMessage(m, "*"); }
      if (f.id === "canvas" && d.type === "ia-select" && typeof d.block === "string") { S.page = d.page; selectBlock(d.block, d.part); }
      if (f.id === "canvas" && d.type === "ia-nav" && typeof d.page === "string" && d.page !== S.page) { S.page = d.page; S.sel = null; paintPageSel(); if (S.tab === "pages" || S.tab === "edit") renderPanel(); }
    });
  });

  /* ---------- opening projects ---------- */
  function openCloud(id) {
    if (S.proj && S.proj.id === id && S.cloud) { showView("v-edit"); return; }
    if (!S.token) { showView("v-home"); renderHome(); signIn(function () { openCloud(id); }); return; }
    showView("v-edit"); $("#panel").innerHTML = '<p class="hint">Opening…</p>';
    Promise.all([api("builder/projects/" + id), loadRuntime(), S.user ? null : refreshUser()]).then(function (r) {
      var j = r[0];
      if (!j.project) throw new Error("This project has nothing saved yet.");
      var backup = lsGet(BACKUP_PREFIX + id, null), mine = j.role === "owner" || j.role === "editor";
      var fresh = backup && backup.project && JSON.stringify(backup.project) !== JSON.stringify(j.project) && mine;
      // The last edit, saved on this device when the editor closed, comes back by itself if the account hadn't got it yet.
      if (fresh && backup.rev === j.rev) {
        startEditor(norm(backup.project), { cloud: true, meta: j.meta, role: j.role, rev: j.rev });
        S.dirty = true; paintSave(); flushSave(); toast("Your last edit is back and saved to your account");
        return;
      }
      if (backup && !fresh) localStorage.removeItem(BACKUP_PREFIX + id);
      startEditor(norm(j.project), { cloud: true, meta: j.meta, role: j.role, rev: j.rev });
      showResume();
      // Someone else saved since this device's last edit: ask which to keep.
      if (fresh) {
        ask("Your last edit wasn\u2019t saved", "<p>This device has changes from " + esc(when(backup.at)) + " that didn't reach your account, and the project was changed somewhere else since. Keep your changes from this device?</p>", [["Use the newer one", "", function () { localStorage.removeItem(BACKUP_PREFIX + id); }], ["Keep my changes", "primary", function () { mutate(function () { S.proj = norm(backup.project); }); if (isHtml()) startEditor(S.proj, { cloud: true, meta: S.meta, role: S.role, rev: S.rev }), S.dirty = true, paintSave(); scheduleSave(); }]]);
      }
    }).catch(function (e) {
      if (e.status === 401) { S.token = ""; localStorage.removeItem(TOKEN_KEY); S.user = null; paintAccount(); showView("v-home"); renderHome(); signIn(function () { openCloud(id); }); return; }
      showView("v-home"); renderHome(); ask("Couldn't open the project", "<p>" + esc(e.message) + "</p>");
    });
  }
  function openLocal(id) {
    if (S.proj && S.proj.id === id && !S.cloud) { showView("v-edit"); return; }
    var p = lsGet(LOCAL_PREFIX + id, null);
    if (!p) { location.hash = "#/"; toast("That draft wasn't found on this device."); return; }
    showView("v-edit");
    loadRuntime().then(function () { startEditor(norm(p), { cloud: false, role: "owner", meta: null, rev: 0 }); showResume(); });
  }
  function startEditor(p, o) {
    S.proj = p; S.cloud = o.cloud; S.meta = o.meta; S.role = o.role || "owner"; S.rev = o.rev || 0;
    S.page = p.kind === "html" ? p.main : p.pages[0].id; S.sel = null; S.hist = []; S.fut = []; S.histMeta = []; S.futMeta = []; S.sess = { changed: false, opened: Date.now(), start: JSON.stringify(p) }; S.savedAt = Date.now(); S.dirty = false; S.saveErr = ""; S.aiProposal = null; S.aiPreviewing = false; S.chat = [];
    if (!canEdit() && S.tab !== "versions" && S.tab !== "share") S.tab = "pages";
    if (!TABS().some(function (t) { return t[0] === S.tab; })) S.tab = "pages";
    $("#edName").value = p.name; $("#edName").disabled = !canEdit();
    var html = isHtml(p);
    $("#ed").classList.toggle("htmlmode", html);
    $("#phoneWrap").hidden = html; $("#webWrap").hidden = !html; $$(".hbar").forEach(function (b) { b.hidden = !html || !canEdit(); });
    paintRail(); renderPanel(); paintPageSel(); paintUndo(); paintSave();
    $("#actionTools").hidden=!html;
    if(!html){runFrame.removeAttribute("srcdoc");mirror.removeAttribute("srcdoc");}
    if (html) startHtmlEditor(); else { if (HE) { HE.destroy(); HE = null; } frameState.delete($("#canvas")); renderCanvas(true); }
    if (S.tab === "code" || (lsGet("iab.codeview", 0) === 1 && canEdit() && codeOk())) { S.tab = "code"; paintRail(); }
    CV.file = null; setCodeView(S.tab === "code");
    $("#stageNote").textContent = !canEdit() ? "View only: you can look around and preview, but not change this project." : html ? "Click anything to select it, double-click text to type, drag to move it. Your page's scripts are paused while you edit; Try it runs them." : "Tap a block on the phone to edit it. This is the editing view: links and buttons don't act here. Use Try it or Preview to use the app.";
  }
  function leaveEditor() { if (S.proj) {saveOnLeave(); for(const id of ["runFrame","mirrorFrame","prevFrame"])$("#"+id).removeAttribute("srcdoc");} hideResume(); S.proj = null; }
  function canEdit() { return S.role === "owner" || S.role === "editor"; }

  /* ---------- editing core: changes, undo/redo, autosave ---------- */
  function snap() { return JSON.stringify(S.proj); }
  // Applies a change. Typing in the same field within a moment counts as one undo step.
  function mutate(fn, mergeKey) {
    if (!S.proj || !canEdit()) return;
    var now = Date.now();
    var merge = mergeKey && mergeKey === S.lastMerge && now - S.lastMergeAt < 1200;
    if (!merge && !isHtml()) { S.hist.push(snap()); S.histMeta.push({ key: mergeKey || "", at: now, page: S.page }); if (S.hist.length > 150) { S.hist.shift(); S.histMeta.shift(); } S.fut = []; S.futMeta = []; }
    else if (merge && S.histMeta.length) S.histMeta[S.histMeta.length - 1].at = now;
    sessionStarted();
    S.lastMerge = mergeKey || ""; S.lastMergeAt = now;
    fn();
    changed();
  }
  function changed(opts) {
    S.dirty = true; S.saveErr = "";
    paintUndo(); paintSave(); scheduleSave();
    renderCanvas();
    if (!(opts && opts.keepPanel)) { /* panel re-render handled by caller when needed */ }
  }
  // Undo and redo cover every change: panels, the canvas and typing in the code. Code still waiting to be applied goes in first.
  function undo() { if (!S.proj || !canEdit()) return; flushCode(); if (isHtml()) return htmlUndo(); if (!S.hist.length) return; jsonHistory(true); }
  function redo() { if (!S.proj || !canEdit()) return; flushCode(); if (isHtml()) return htmlRedo(); if (!S.fut.length) return; jsonHistory(false); }
  function jsonHistory(back) {
    var prev = S.proj, meta = (back ? S.histMeta.pop() : S.futMeta.pop()) || {};
    if (back) { S.fut.push(snap()); S.futMeta.push(meta); S.proj = JSON.parse(S.hist.pop()); }
    else { S.hist.push(snap()); S.histMeta.push(meta); S.proj = JSON.parse(S.fut.pop()); }
    S.lastMerge = "";
    if (meta.page && S.proj.pages.some(function (p) { return p.id === meta.page; })) S.page = meta.page;
    fixSelection(); changed(); renderPanel(); paintPageSel(); $("#edName").value = S.proj.name;
    var what = meta.key === "code" ? "code edit" : (C.summarizeChanges(back ? S.proj : prev, back ? prev : S.proj, blockLabel)[0] || "change");
    toast((back ? "Undone: " : "Redone: ") + shortLabel(what));
    if (CV.on) {
      var old = prev.pages.filter(function (p) { return p.id === S.page; })[0];
      CV.lastSel = null; refreshCode(false);
      var d = DF.lines(old ? pageJson(old).text : "", CV.st && CV.st.text);
      if (!d.same) CV.ed.markChange(d.first, d.last, true);
    }
  }
  function shortLabel(t) { t = String(t || "change"); t = t.charAt(0).toLowerCase() + t.slice(1); return t.length > 90 ? t.slice(0, 88) + "\u2026" : t; }
  function stepLabel(st) { if (!st) return "change"; if (st.file) return "code edit in " + st.path; var l = st.label || "Change"; return ({ HTML: "code edit", Code: "code edit", Text: "text edit", Move: "move", Duplicate: "duplicate", Delete: "delete", Style: "style change", Picture: "picture change", Add: "added piece", Change: "change" }[l] || l.toLowerCase()) + (S.proj && S.proj.pages.length > 1 ? " on " + st.path : ""); }
  function undoTitle(back) {
    if (isHtml()) { var st = HE && (back ? HE.undo : HE.redo).slice(-1)[0]; return st ? (back ? "Undo " : "Redo ") + stepLabel(st) : back ? "Undo" : "Redo"; }
    var m = (back ? S.histMeta : S.futMeta).slice(-1)[0];
    if (!m) return back ? "Undo" : "Redo";
    if (m.key === "code") return (back ? "Undo" : "Redo") + " code edit";
    try { var a = JSON.parse((back ? S.hist : S.fut).slice(-1)[0]); var l = C.summarizeChanges(back ? a : S.proj, back ? S.proj : a, blockLabel)[0]; if (l) return (back ? "Undo: " : "Redo: ") + shortLabel(l); } catch (e) {}
    return back ? "Undo" : "Redo";
  }
  ["undoBtn", "redoBtn"].forEach(function (id) { var b = $("#" + id); ["mouseenter", "focus"].forEach(function (ev) { b.addEventListener(ev, function () { b.title = undoTitle(id === "undoBtn") + (id === "undoBtn" ? " (Ctrl+Z)" : " (Ctrl+Shift+Z)"); }); }); });
  function fixSelection() { if (!pageOf(S.page)) S.page = S.proj.pages[0].id; if (S.sel && !blockOf(S.sel)) S.sel = null; }
  function paintUndo() {
    var u, r;
    if (isHtml()) { u = !!(HE && HE.undo.length); r = !!(HE && HE.redo.length); } else { u = !!S.hist.length; r = !!S.fut.length; }
    $("#undoBtn").disabled = !u || !canEdit(); $("#redoBtn").disabled = !r || !canEdit(); $("#histBtn").disabled = !(u || r) || !canEdit();
  }
  $("#undoBtn").onclick = undo; $("#redoBtn").onclick = redo; $("#histBtn").onclick = openHistory; $("#saveSt").onclick = function () { if (S.proj && canEdit() && !$("#histBtn").disabled) openHistory(); };
  /* History: each change since the project was opened, newest first, with the lines it changed. Changes not saved yet are marked. */
  function histEntries() {
    var out = [], cur = null, i, j;
    if (isHtml()) {
      if (!HE) return out;
      var u = HE.undo, rd = HE.redo;
      var after = function (list, i, dir) { var st = list[i]; for (var k = i + 1; k < list.length; k++) if (list[k].path === st.path && !!list[k].file === !!st.file) return list[k].html; return (S.proj.files[st.path] || {}).text || ""; };
      for (i = u.length - 1; i >= 0 && out.length < 40; i--) out.push({ st: u[i], label: stepLabel(u[i]), at: u[i].at, steps: u.length - i, back: true, before: u[i].html, after: after(u, i), path: u[i].path });
      for (j = rd.length - 1; j >= 0 && out.length < 60; j--) {
        var st = rd[j], prevText = (S.proj.files[st.path] || {}).text || "";
        for (var k = rd.length - 1; k > j; k--) if (rd[k].path === st.path && !!rd[k].file === !!st.file) prevText = rd[k].html;
        out.push({ st: st, label: stepLabel(st), at: st.at, steps: rd.length - j, back: false, before: prevText, after: st.html, path: st.path });
      }
      return out;
    }
    for (i = S.hist.length - 1; i >= 0 && out.length < 40; i--) out.push({ meta: S.histMeta[i] || {}, at: (S.histMeta[i] || {}).at, steps: S.hist.length - i, back: true, beforeS: S.hist[i], afterS: i + 1 < S.hist.length ? S.hist[i + 1] : null });
    for (j = S.fut.length - 1; j >= 0 && out.length < 60; j--) out.push({ meta: S.futMeta[j] || {}, at: (S.futMeta[j] || {}).at, steps: S.fut.length - j, back: false, beforeS: j + 1 < S.fut.length ? S.fut[j + 1] : null, afterS: S.fut[j] });
    return out;
  }
  function histDetail(e) {
    var lines = [], a, b, page;
    if (isHtml()) { a = e.before; b = e.after; lines = [(e.st.file ? "File " : "Page ") + e.path]; }
    else {
      var pa = JSON.parse(e.beforeS || snap()), pb = JSON.parse(e.afterS || snap());
      lines = e.meta.key === "code" ? ["Code edit on the " + ((pb.pages.filter(function (x) { return x.id === e.meta.page; })[0] || {}).title || "") + " page"] : [];
      lines = lines.concat(C.summarizeChanges(pa, pb, blockLabel));
      page = e.meta.page;
      var oa = pa.pages.filter(function (x) { return x.id === page; })[0], ob = pb.pages.filter(function (x) { return x.id === page; })[0];
      if (!oa || !ob || JSON.stringify(oa) === JSON.stringify(ob)) { pb.pages.some(function (x) { var y = pa.pages.filter(function (z) { return z.id === x.id; })[0]; if (!y || JSON.stringify(x) !== JSON.stringify(y)) { ob = x; oa = y; return true; } return false; }); }
      a = oa ? pageJson(oa).text : ""; b = ob ? pageJson(ob).text : "";
    }
    var d = DF.lines(a, b), rows = DF.view(d, { context: 2, cap: 40, width: 110 });
    return (lines.length ? "<ul class=\"hx-l\">" + lines.slice(0, 6).map(function (l) { return "<li>" + esc(l) + "</li>"; }).join("") + "</ul>" : "") +
      (rows.length ? '<div class="hx-sum">' + (d.removed ? '<span class="r">\u2212' + d.removed + "</span>" : "") + (d.added ? '<span class="a">+' + d.added + "</span>" : "") + " lines" + (d.first ? ", from line " + d.first : "") + '</div><pre class="hx-diff">' + rows.map(function (r) { return '<span class="' + (r.k === "+" ? "a" : r.k === "-" ? "r" : r.k === " " ? "c" : "m") + '"><i>' + (r.k === "-" || !r.n ? "" : r.n) + "</i>" + esc(r.k === "+" || r.k === "-" ? r.k + " " + r.t : "  " + r.t) + "</span>"; }).join("") + "</pre>" : '<p class="note">No code lines changed.</p>');
  }
  function openHistory() {
    if (!S.proj) return;
    flushCode();
    var list = histEntries();
    var done = list.filter(function (e) { return e.back; }), undone = list.filter(function (e) { return !e.back; });
    var unsaved = done.filter(function (e) { return (e.at || 0) > (S.savedAt || 0); }).length;
    var item = function (e, k) {
      var label = e.label || (e.meta && e.meta.key === "code" ? "Code edit" : null);
      if (!label) { try { label = C.summarizeChanges(JSON.parse(e.beforeS || snap()), JSON.parse(e.afterS || snap()), blockLabel)[0] || "Change"; } catch (x) { label = "Change"; } }
      label = label.charAt(0).toUpperCase() + label.slice(1);
      var nsv = e.back && (e.at || 0) > (S.savedAt || 0);
      return '<details class="hx' + (e.back ? "" : " und") + '" style="--k:' + k + '" data-hx="' + k + '"><summary><span class="hx-dot' + (nsv ? " ns" : "") + '"></span><span class="hx-t"><b>' + esc(label.length > 80 ? label.slice(0, 78) + "\u2026" : label) + "</b><small>" + (e.at ? esc(when(new Date(e.at).toISOString())) : "") + (e.back ? (nsv ? " \u00b7 not saved yet" : " \u00b7 saved") : " \u00b7 undone") + '</small></span></summary><div class="hx-b"><div class="hx-d">Loading\u2026</div><button type="button" class="btn xs" data-hgo="' + k + '">' + (e.back ? (e.steps === 1 ? "Undo this change" : "Undo back to here (" + e.steps + " changes)") : (e.steps === 1 ? "Redo this change" : "Redo up to here (" + e.steps + " changes)")) + "</button></div></details>";
    };
    var all = undone.reverse().concat(done);
    ask("Changes", '<p class="hint" style="margin-top:0">' + (S.dirty || unsaved ? ('<b>' + (unsaved || 1) + " change" + ((unsaved || 1) === 1 ? "" : "s") + " not saved yet.</b> They save by themselves in a moment, and when you leave.") : "Every change is saved.") + " Open a change to see the lines it changed.</p>" +
      (all.length ? '<div class="hxs">' + all.map(function (e, k) { return item(e, k); }).join("") + "</div>" : '<p class="note">No changes yet.</p>'),
      [["Close"], S.dirty ? ["Save now", "primary", function () { flushSave().then(function () { toast("Saved"); }); }] : null].filter(Boolean));
    $$("#askBody details.hx").forEach(function (dt) {
      dt.addEventListener("toggle", function () { if (!dt.open || dt.dataset.ok) return; dt.dataset.ok = "1"; var e = all[Number(dt.getAttribute("data-hx"))]; try { $(".hx-d", dt).innerHTML = histDetail(e); } catch (x) { $(".hx-d", dt).textContent = "Couldn't show this change."; } });
    });
    $$("#askBody [data-hgo]").forEach(function (b) {
      b.onclick = function () {
        var e = all[Number(b.getAttribute("data-hgo"))]; closeAsk();
        for (var n = 0; n < e.steps; n++) { if (e.back) undo(); else redo(); }
        if (e.steps > 1) setTimeout(function () { toast((e.back ? "Undid " : "Redid ") + e.steps + " changes"); }, 30);
      };
    });
  }
  document.addEventListener("keydown", function (e) {
    if ($("#v-edit").hidden || !(e.ctrlKey || e.metaKey)) return;
    var typing = e.target.closest && e.target.closest("input,textarea,select,[contenteditable]");
    var k = e.key.toLowerCase();
    if (k === "s") { e.preventDefault(); flushSave(); return; }
    if (typing) return;
    if (k === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
    else if ((k === "z" && e.shiftKey) || k === "y") { e.preventDefault(); redo(); }
  });
  function paintSave() {
    var el = $("#saveSt");
    el.classList.toggle("err", !!S.saveErr);
    if (!canEdit()) el.textContent = "View only";
    else if (S.saveErr) el.textContent = S.saveErr;
    else if (S.saving) el.textContent = "Saving…";
    else if (S.dirty) el.textContent = "Unsaved changes";
    else el.textContent = S.cloud ? "Saved to your account" : "Saved on this device";
    var ws = $("#websiteSave");
    if (ws) { ws.hidden = !WEBSITE_MODE || S.cloud || !canEdit(); ws.textContent = S.user ? "Save to account" : "Sign in to save"; }
  }
  if ($("#websiteSave")) $("#websiteSave").onclick = function () {
    if (!S.proj || S.cloud || !canEdit()) return;
    var id = S.proj.id;
    flushSave().then(function () {
      if (S.dirty || S.saveErr) return toast("Save the local draft before moving it to your account.");
      function move() { if (S.user) uploadLocal(id); }
      if (S.user) move(); else signIn(move, "signin");
    });
  };
  var scheduleSave = debounce(function () { flushSave(); }, 1400);
  function flushSave(opts) {
    if (!S.proj || !S.dirty || !canEdit()) return Promise.resolve();
    var p = S.proj;
    if (!S.cloud) {
      if (saveLocal(p)) { S.dirty = false; S.saveErr = ""; S.savedAt = Date.now(); } else S.saveErr = "This browser's storage is full. Export the project or use smaller images.";
      paintSave(); return Promise.resolve();
    }
    if (S.verWait && !(opts && opts.keepalive)) { var w = S.verWait; return w.then(function () { return flushSave(opts); }); }
    if (S.saving) { S.again = true; return Promise.resolve(); }
    S.saving = true; paintSave();
    var body = { project: p, base_rev: S.rev };
    var sentJson = JSON.stringify(p);
    return api("builder/projects/" + p.id, { method: "PUT", body: body, keepalive: opts && opts.keepalive }).then(function (j) {
      S.saving = false;
      var here = S.proj && S.proj.id === p.id;
      if (!here) {
        // The editor was closed while this save was on its way: send the last edit too.
        if (JSON.stringify(p) !== sentJson) api("builder/projects/" + p.id, { method: "PUT", body: { project: p, base_rev: j.rev } }).then(function () { localStorage.removeItem(BACKUP_PREFIX + p.id); }).catch(function () {});
        else localStorage.removeItem(BACKUP_PREFIX + p.id);
        S.again = false; return;
      }
      S.rev = j.rev;
      if (JSON.stringify(S.proj) === sentJson) { S.dirty = false; S.savedAt = Date.now(); }
      localStorage.removeItem(BACKUP_PREFIX + p.id);
      S.saveErr = ""; paintSave();
      if (S.again || S.dirty) { S.again = false; scheduleSave(); }
    }).catch(function (e) {
      S.saving = false;
      if (e.status === 409) { conflict(e.data || {}); paintSave(); return; }
      lsSet(BACKUP_PREFIX + p.id, { rev: S.rev, at: new Date().toISOString(), project: p });
      S.saveErr = e.offline ? "Offline: saved on this device, will sync" : "Not saved: " + e.message;
      paintSave();
      if (e.offline) setTimeout(function () { if (S.dirty) flushSave(); }, 8000);
    });
  }
  window.addEventListener("online", function () { if (S.dirty) flushSave(); });
  // Going back, closing the tab or the app, or switching away saves the last edit without asking. A copy stays on the device until the account has it.
  function saveOnLeave() {
    if (!S.proj || !canEdit()) return;
    flushCode(); if (HE && HE.editing) HE.endEdit();
    if (!S.dirty) return;
    if (S.cloud) lsSet(BACKUP_PREFIX + S.proj.id, { rev: S.rev, at: new Date().toISOString(), project: S.proj });
    flushSave({ keepalive: true });
  }
  window.addEventListener("beforeunload", saveOnLeave);
  window.addEventListener("pagehide", saveOnLeave);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") saveOnLeave(); });

  /* ---------- versions from earlier sessions ----------
     The first change after opening a project keeps how it looked before as a version, so coming back later
     you can open the last edit or an earlier one. On this device the versions stay in this browser. */
  var SESS_GAP = 20 * 60 * 1000;
  function stamp(d) { return (d || new Date()).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); }
  function sessionStarted() {
    if (!S.proj || !S.sess || S.sess.changed || !canEdit()) return;
    S.sess.changed = true; hideResume();
    var id = S.proj.id, key = "iab.sessver." + id;
    if (Date.now() - lsGet(key, 0) < SESS_GAP) return;
    lsSet(key, Date.now());
    var label = "Before your edits, " + stamp(new Date(S.sess.opened));
    if (S.cloud) S.verWait = api("builder/projects/" + id + "/versions", { method: "POST", body: { label: label } }).catch(function () {}).then(function () { S.verWait = null; });
    else addLocalVersion(id, S.sess.start, label);
  }
  function localVers(id) { return lsGet(LOCAL_PREFIX + id + ".vers", []); }
  function addLocalVersion(id, projText, label) {
    var list = localVers(id);
    try { list.unshift({ id: "lv" + Date.now().toString(36), label: label.slice(0, 80), at: new Date().toISOString(), project: typeof projText === "string" ? JSON.parse(projText) : projText }); } catch (e) { return; }
    list = list.slice(0, 6);
    while (list.length && !lsSet(LOCAL_PREFIX + id + ".vers", list)) list.pop();
  }
  function lastSaved() {
    if (!S.proj) return "";
    if (!S.cloud) { var e = lsGet(LOCAL_INDEX, []).filter(function (x) { return x.id === S.proj.id; })[0]; return e ? e.updated_at : ""; }
    var c = (S.projects || []).filter(function (x) { return x.id === S.proj.id; })[0]; return c ? c.updated_at : "";
  }
  function hideResume() { var b = $("#resumeBar"); if (b && !b.hidden) { b.classList.remove("on"); setTimeout(function () { if (!b.classList.contains("on")) b.hidden = true; }, 260); } }
  // Coming back to a project: it opens on the last edit, and earlier versions are one tap away.
  function showResume() {
    var bar = $("#resumeBar"); if (!bar) return; bar.hidden = true; bar.classList.remove("on");
    if (!S.proj || !canEdit()) return;
    var pid = S.proj.id;
    var get = S.cloud ? api("builder/projects/" + pid + "/versions").then(function (j) { return j.versions || []; }) : Promise.resolve(localVers(pid));
    get.then(function (vs) {
      if (!S.proj || S.proj.id !== pid || S.sess.changed || !vs.length) return;
      var ls = lastSaved();
      bar.innerHTML = '<span class="rb-ic">' + ic("history", 18) + '</span><span class="rb-t"><b>You\u2019re on your last edit</b><small>' + (ls ? "Saved " + esc(when(ls)) + ". " : "") + 'Or open an earlier version:</small></span><span class="rb-vs">' +
        vs.slice(0, 3).map(function (v, k) { return '<button type="button" class="rb-v" style="--k:' + k + '" data-rv="' + esc(v.id) + '"><b>' + esc(v.label) + "</b><small>" + esc(when(v.at)) + "</small></button>"; }).join("") +
        '</span><button type="button" class="iconbtn rb-x" id="rbClose" aria-label="Keep the last edit">' + ic("close", 16) + "</button>";
      bar.hidden = false; requestAnimationFrame(function () { bar.classList.add("on"); });
      $("#rbClose").onclick = hideResume;
      $$("[data-rv]", bar).forEach(function (b) { b.onclick = function () { var id = b.getAttribute("data-rv"); if (S.cloud) restoreVersion(id); else restoreLocalVersion(id); }; });
    }).catch(function () {});
  }
  function restoreLocalVersion(vid) {
    var v = localVers(S.proj.id).filter(function (x) { return x.id === vid; })[0]; if (!v) return;
    var old = norm(v.project); old.id = S.proj.id; old.app.lastBuiltCode = S.proj.app.lastBuiltCode; old.app.versionCode = Math.max(old.app.versionCode, S.proj.app.versionCode);
    var changes = isHtml(old) || isHtml() ? htmlChanges(S.proj, old) : C.summarizeChanges(S.proj, old, blockLabel);
    ask("Open \u201c" + v.label + "\u201d?", "<p>The project goes back to this version, and you can keep editing it. Your last edit is kept as a version first, so you can come back to it.</p>" + (changes.length ? "<ul>" + changes.slice(0, 12).map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>" : '<p class="note">It matches what you have now.</p>'), [["Cancel"], ["Open this version", "primary", function () {
      flushCode(); addLocalVersion(S.proj.id, JSON.parse(JSON.stringify(S.proj)), "Your last edit, " + stamp());
      hideResume();
      startEditor(old, { cloud: false, meta: null, role: "owner", rev: 0 });
      S.sess.changed = true; S.dirty = true; paintSave(); flushSave(); toast("Opened \u201c" + v.label + "\u201d");
    }]]);
  }
  function applyRemote(j) {
    var page = S.page, sel = S.sel;
    S.proj = norm(j.project); S.rev = j.rev; S.dirty = false; S.hist = []; S.fut = []; S.histMeta = []; S.futMeta = []; S.saveErr = "";
    if (isHtml()) {
      if (!S.proj.files[page]) page = S.proj.main;
      paintPageSel(); loadHtmlPage(page).then(function () { CV.lastSel = null; refreshCode(false); });
    } else {
      if (!S.proj.pages.some(function (p) { return p.id === page; })) page = S.proj.pages[0].id;
      S.page = page; S.sel = sel && blockOf(sel) ? sel : null;
      paintPageSel(); renderCanvas(); refreshCode(false);
    }
    $("#edName").value = S.proj.name;
    if (S.tab !== "ai") renderPanel();
    paintUndo(); paintSave();
    toast((j.saved_by_name || "Someone") + " changed this project");
  }
  setInterval(function () {
    if (!S.proj || !S.cloud || S.saving || S.dirty || CV.typing || document.visibilityState !== "visible") return;
    var id = S.proj.id;
    api("builder/projects/" + id + "/rev").then(function (j) {
      if (!S.proj || S.proj.id !== id || S.dirty || S.saving || !(j.rev > S.rev)) return;
      return api("builder/projects/" + id).then(function (g) { if (S.proj && S.proj.id === id && !S.dirty && !S.saving && g.rev > S.rev) applyRemote(g); });
    }).catch(function () {});
  }, 5000);
  function conflict(d) {
    ask("Changed somewhere else", "<p>" + esc(d.saved_by_name || "Someone") + " saved this project " + esc(when(d.saved_at)) + ", after you opened it. Which version should stay?</p><p class=\"note\">Keeping yours replaces their changes. Loading theirs replaces the changes you made since then.</p>", [
      ["Load their version", "", function () { var id = S.proj.id; S.proj = null; S.dirty = false; openCloud(id); }],
      ["Keep mine", "primary", function () { S.rev = d.rev; flushSave(); }]
    ]);
  }
  $("#edName").oninput = function () { var v = this.value; mutate(function () { S.proj.name = v.slice(0, 80); }, "name"); };
  $("#edBack").onclick = function () { flushSave(); S.projects = null; location.hash = "#/"; };

  /* ---------- canvas ---------- */
  function pageOf(id) { return S.proj.pages.filter(function (p) { return p.id === id; })[0] || null; }
  function blockOf(id) { for (var i = 0; i < S.proj.pages.length; i++) for (var j = 0; j < S.proj.pages[i].blocks.length; j++) if (S.proj.pages[i].blocks[j].id === id) return S.proj.pages[i].blocks[j]; return null; }
  function curPage() { return pageOf(S.page) || S.proj.pages[0]; }
  var renderCanvas = function (reload) {
    if (!S.proj) return;
    if (isHtml()) { if (reload === true) loadHtmlPage(S.page); return; }
    var shown = S.aiPreviewing && S.aiProposal ? S.aiProposal.project : S.proj;
    var page = pageOf.call(null, S.page) ? S.page : shown.pages[0].id;
    if (S.aiPreviewing && !shown.pages.some(function (p) { return p.id === page; })) page = shown.pages[0].id;
    frameRender($("#canvas"), shown, { editing: !S.aiPreviewing, page: page, selected: S.aiPreviewing ? null : S.sel, reload: reload === true });
    $("#stageNote").classList.toggle("aiprev", !!S.aiPreviewing);
    if (S.aiPreviewing) $("#stageNote").textContent = "Previewing the AI's proposal. Nothing has changed in your project yet.";
    syncCode();
  };
  function paintPageSel() {
    var sel = $("#pageSel");
    sel.innerHTML = S.proj.pages.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === S.page ? " selected" : "") + ">" + esc(p.title) + "</option>"; }).join("");
  }
  $("#pageSel").onchange = function () { if (isHtml()) { loadHtmlPage(this.value); if (S.tab === "pages" || S.tab === "edit") renderPanel(); return; } S.page = this.value; S.sel = null; renderCanvas(); if (S.tab === "pages" || S.tab === "edit") renderPanel(); };
  function selectBlock(id, part) {
    if (!blockOf(id)) return;
    S.sel = id;
    S.part = part && typeof part === "object" && (typeof part.text === "string" || typeof part.src === "string") ? { block: id, text: part.text, src: part.src, n: Number(part.n) || 0, at: Date.now() } : null;
    for (var i = 0; i < S.proj.pages.length; i++) if (S.proj.pages[i].blocks.some(function (b) { return b.id === id; })) S.page = S.proj.pages[i].id;
    paintPageSel();
    if (canEdit() && S.tab !== "code") setTab("edit"); else renderPanel();
    renderCanvas();
    showPartField();
  }
  /* The clicked words: their field in the Edit panel lights up too. */
  function showPartField() {
    if (!S.part || S.part.block !== S.sel || S.tab !== "edit" || S.part.text == null) return;
    var k = 0, want = plain(S.part.text), hit = $$("#panel input, #panel textarea").filter(function (i) { return i.type !== "file" && plain(i.value) === want && k++ === S.part.n; })[0];
    if (!hit) return;
    hit.classList.add("hit"); hit.scrollIntoView({ block: "center" });
    setTimeout(function () { hit.classList.remove("hit"); }, 2200);
  }
  function plain(t) { return String(t == null ? "" : t).replace(/[*_]/g, "").replace(/\s+/g, " ").trim(); }
  /* The line of a block's code that holds the clicked words or picture. */
  function partRange(text, range) {
    var p = S.part; if (!p || !range || p.block !== S.sel) return null;
    var want = p.src != null ? p.src : plain(p.text), found = [], at = range[0];
    text.slice(range[0], range[1]).split("\n").forEach(function (line) {
      var m = line.match(/^(\s*)(?:"(?:[^"\\]|\\.)*": )?("(?:[^"\\]|\\.)*"),?$/), v = null;
      if (m) { try { v = JSON.parse(m[2]); } catch (e) {} }
      if (v && !/^\s*"(id|type|icon)": /.test(line) && (p.src != null ? v === want : plain(v) === want || "WhatsApp " + v === want)) found.push([at + m[1].length, at + line.length]);
      at += line.length + 1;
    });
    return found[Math.min(p.n, found.length - 1)] || null;
  }
  $("#phoneToggle").onclick = function () { var ed = $("#ed"); ed.classList.toggle("show-phone"); this.textContent = ed.classList.contains("show-phone") ? "Edit" : "Phone"; };

  /* ---------- panel tabs ---------- */
  var BTABS = [["pages", "Pages", "file2"], ["add", "Add", "plus"], ["edit", "Edit", "edit"], ["theme", "Theme", "palette"], ["nav", "Menu", "menu"], ["code", "Code", "code"], ["app", "App", "settings"], ["ai", "AI", "sparkle"], ["versions", "Versions", "history"], ["share", "Share", "share"]];
  var HTABS = [["pages", "Pages", "file2"], ["add", "Add", "plus"], ["edit", "Edit", "edit"], ["code", "Code", "code"], ["app", "App", "settings"], ["ai", "AI", "sparkle"], ["versions", "Versions", "history"], ["share", "Share", "share"]];
  function TABS() { return (isHtml() ? HTABS : BTABS).filter(function (t) { return t[0] !== "code" || codeOk(); }); }
  function paintRail() {
    var tabs = TABS().filter(function (t) { return canEdit() || ["pages", "versions", "share"].indexOf(t[0]) >= 0; });
    $("#rail").innerHTML = tabs.map(function (t) { return '<button type="button" data-tab="' + t[0] + '" class="' + (S.tab === t[0] ? "on" : "") + '" aria-pressed="' + (S.tab === t[0]) + '">' + ic(t[2]) + "<span>" + t[1] + "</span></button>"; }).join("");
    $$("[data-tab]", $("#rail")).forEach(function (b) { b.onclick = function () { setTab(b.getAttribute("data-tab")); }; });
  }
  function setTab(t) { if (t === "code" && !codeOk()) t = "pages"; if (t !== "code") CV.prevTab = t; S.tab = t; setCodeView(t === "code"); paintRail(); renderPanel(); var ed = $("#ed"); if (ed.classList.contains("show-phone")) { ed.classList.remove("show-phone"); $("#phoneToggle").textContent = "Phone"; } }
  function renderPanel() {
    if (!S.proj) return;
    var p = $("#panel");
    var fn = isHtml() ? ({ pages: panelHPages, add: panelHAdd, edit: panelHEdit, code: panelCodeBehind, app: panelApp, ai: panelHAi, versions: panelVersions, share: panelShare }[S.tab] || panelHPages)
      : ({ pages: panelPages, add: panelAdd, edit: panelEdit, theme: panelTheme, nav: panelNav, code: panelCodeBehind, app: panelApp, ai: panelAi, versions: panelVersions, share: panelShare }[S.tab] || panelPages);
    fn(p);
    paintIcons(p);
  }

  /* Pages and blocks */
  function panelPages(el) {
    var pg = curPage();
    var ro = !canEdit();
    el.innerHTML = '<h3>Pages</h3><p class="hint">Pick a page to edit it. ' + (ro ? "" : "Use the arrows to change the order.") + '</p><div class="items" id="pgList">' + S.proj.pages.map(function (p, i) {
      return '<div class="it' + (p.id === pg.id ? " on" : "") + '" data-pg="' + esc(p.id) + '"><span class="lab" data-a="open">' + R.icon(p.icon, 18) + "<span>" + esc(p.title) + "</span><small>" + p.blocks.length + "</small></span>" + (ro ? "" : '<button class="iconbtn" data-a="up" aria-label="Move up"' + (i ? "" : " disabled") + ">" + ic("up") + '</button><button class="iconbtn" data-a="down" aria-label="Move down"' + (i < S.proj.pages.length - 1 ? "" : " disabled") + ">" + ic("down") + '</button><button class="iconbtn" data-a="del" aria-label="Delete page"' + (S.proj.pages.length > 1 ? "" : " disabled") + ">" + R.icon("trash", 16) + "</button>") + "</div>";
    }).join("") + "</div>" + (ro ? "" : '<button class="btn sm" type="button" id="addPage" style="margin-top:10px">' + ic("plus", 16) + " Add page</button>") +
      (ro ? "" : '<h4>This page</h4><div class="fld"><label for="pgTitle">Title</label><input class="in-t" id="pgTitle" maxlength="40" value="' + esc(pg.title) + '"></div><div class="fld"><span class="lbl">Icon</span>' + iconPicker("pgIcon", pg.icon) + '</div><label class="chk"><input type="checkbox" id="pgHide"' + (pg.hideTitle ? " checked" : "") + "> Hide the title bar on this page</label>") +
      '<h4>Blocks on \u201c' + esc(pg.title) + '\u201d</h4><div class="items" id="blkList">' + (pg.blocks.length ? pg.blocks.map(function (b, i) {
        return '<div class="it' + (b.id === S.sel ? " on" : "") + '" data-b="' + esc(b.id) + '"><span class="lab" data-a="sel">' + R.icon((R.BLOCKS[b.type] || {}).icon || "star", 18) + "<span>" + esc(blockLabel(b.type)) + '</span><small>' + esc(blockSnippet(b)) + "</small></span>" + (ro ? "" : '<button class="iconbtn" data-a="up" aria-label="Move up"' + (i ? "" : " disabled") + ">" + ic("up") + '</button><button class="iconbtn" data-a="down" aria-label="Move down"' + (i < pg.blocks.length - 1 ? "" : " disabled") + ">" + ic("down") + '</button><button class="iconbtn" data-a="dup" aria-label="Duplicate">' + ic("copy") + '</button><button class="iconbtn" data-a="del" aria-label="Delete block">' + R.icon("trash", 16) + "</button>") + "</div>";
      }).join("") : '<p class="note">No blocks yet.' + (ro ? "" : " Open Add to put some on this page.") + "</p>") + "</div>";
    $$("#pgList .it").forEach(function (row) {
      var id = row.getAttribute("data-pg");
      row.onclick = function (e) {
        var a = e.target.closest("[data-a]"); if (!a) return;
        var act = a.getAttribute("data-a"), i = S.proj.pages.findIndex(function (p) { return p.id === id; });
        if (act === "open") { S.page = id; S.sel = null; paintPageSel(); renderCanvas(); renderPanel(); return; }
        if (act === "up" || act === "down") { mutate(function () { var ps = S.proj.pages, j = act === "up" ? i - 1 : i + 1; var t = ps[i]; ps[i] = ps[j]; ps[j] = t; }); paintPageSel(); renderPanel(); }
        if (act === "del") { var pgx = S.proj.pages[i]; ask("Delete the page \u201c" + pgx.title + "\u201d?", "<p>It has " + pgx.blocks.length + " block" + (pgx.blocks.length === 1 ? "" : "s") + ". You can undo this.</p>", [["Cancel"], ["Delete page", "danger", function () { mutate(function () { S.proj.pages.splice(i, 1); S.proj.nav.items = S.proj.nav.items.filter(function (n) { return n.page !== id; }); }); fixSelection(); paintPageSel(); renderPanel(); }]]); }
      };
    });
    if (!ro) {
      $("#addPage").onclick = function () {
        var n = S.proj.pages.length + 1, id = "page-" + C.rid("").slice(0, 5);
        mutate(function () { S.proj.pages.push({ id: id, title: "Page " + n, icon: "star", hideTitle: false, blocks: [{ id: C.rid("b"), type: "heading", props: { text: "Page " + n, size: "l" } }] }); if (S.proj.nav.items.length) S.proj.nav.items.push({ page: id, label: "Page " + n, icon: "star" }); });
        S.page = id; S.sel = null; paintPageSel(); renderCanvas(); renderPanel();
      };
      $("#pgTitle").oninput = function () { var v = this.value; mutate(function () { curPage().title = v.slice(0, 40); }, "pgtitle:" + pg.id); paintPageSel(); };
      $("#pgTitle").onchange = function () { renderPanel(); };
      bindIconPicker("pgIcon", function (v) { mutate(function () { curPage().icon = v; }); renderPanel(); });
      $("#pgHide").onchange = function () { var v = this.checked; mutate(function () { curPage().hideTitle = v; }); };
    }
    $$("#blkList .it").forEach(function (row) {
      var id = row.getAttribute("data-b");
      row.onclick = function (e) {
        var a = e.target.closest("[data-a]"); if (!a) return;
        var act = a.getAttribute("data-a"), bl = curPage().blocks, i = bl.findIndex(function (b) { return b.id === id; });
        if (act === "sel") { selectBlock(id); return; }
        if (act === "up" || act === "down") mutate(function () { var j = act === "up" ? i - 1 : i + 1; var t = bl[i]; bl[i] = bl[j]; bl[j] = t; });
        if (act === "dup") mutate(function () { var c = JSON.parse(JSON.stringify(bl[i])); c.id = C.rid("b"); bl.splice(i + 1, 0, c); S.sel = c.id; });
        if (act === "del") mutate(function () { bl.splice(i, 1); if (S.sel === id) S.sel = null; });
        renderPanel();
      };
    });
  }
  function blockSnippet(b) { var p = b.props || {}; var s = p.title || p.text || p.label || p.q || ""; return String(s).replace(/\*/g, "").slice(0, 28); }

  /* Add blocks */
  function panelAdd(el) {
    var pg = curPage();
    el.innerHTML = '<h3>Add a block</h3><p class="hint">Blocks go on \u201c' + esc(pg.title) + '\u201d' + (S.sel ? ", after the selected block" : ", at the end") + ".</p>" + R.GROUPS.map(function (g) {
      return "<h4>" + esc(g) + '</h4><div class="pal">' + Object.keys(R.BLOCKS).filter(function (k) { return R.BLOCKS[k].group === g; }).map(function (k) { return '<button type="button" data-add="' + k + '">' + R.icon(R.BLOCKS[k].icon, 19) + "<span>" + esc(R.BLOCKS[k].label) + "</span></button>"; }).join("") + "</div>";
    }).join("");
    $$("[data-add]", el).forEach(function (b) {
      b.onclick = function () {
        var type = b.getAttribute("data-add"), nb = { id: C.rid("b"), type: type, props: R.BLOCKS[type].defaults() };
        mutate(function () { var bl = curPage().blocks, i = S.sel ? bl.findIndex(function (x) { return x.id === S.sel; }) : -1; if (i >= 0) bl.splice(i + 1, 0, nb); else bl.push(nb); });
        S.sel = nb.id; setTab("edit"); renderCanvas(); toast(R.BLOCKS[type].label + " added");
      };
    });
  }

  /* Block inspector */
  var ACTION_TYPES = [["", "Nothing"], ["page", "Another page"], ["url", "A website"], ["call", "Phone call"], ["sms", "Text message"], ["whatsapp", "WhatsApp"], ["email", "Email"], ["map", "Map (address)"]];
  var F = {
    hero: [["title", "text", "Title"], ["subtitle", "textarea", "Subtitle"], ["image", "image", "Background picture"], ["align", "select", "Text position", [["left", "Left"], ["center", "Centre"]]], ["buttonLabel", "text", "Button label (leave empty for no button)"], ["action", "action", "Button opens"]],
    heading: [["text", "text", "Text"], ["size", "select", "Size", [["l", "Large"], ["m", "Medium"], ["s", "Small label"]]]],
    text: [["text", "textarea", "Text (use **bold** and *italic*)"], ["card", "bool", "Show it on a card"]],
    image: [["src", "image", "Picture"], ["caption", "text", "Caption"]],
    button: [["label", "text", "Label"], ["style", "select", "Style", [["primary", "Filled"], ["secondary", "Outline"]]], ["action", "action", "Opens"]],
    divider: [], spacer: [["size", "number", "Height in pixels"]],
    list: [["items", "list", "Items", [["title", "text", "Title"], ["subtitle", "text", "Description"], ["meta", "text", "Price or note"], ["icon", "icon", "Icon"], ["image", "image", "Picture (instead of the icon)"], ["action", "action", "Tapping opens"]], { title: "New item", subtitle: "", meta: "", icon: "star", image: "", action: { type: "", value: "" } }]],
    cards: [["columns", "select", "Columns", [[1, "1"], [2, "2"], [3, "3"]]], ["items", "list", "Cards", [["title", "text", "Title"], ["text", "text", "Text"], ["icon", "icon", "Icon"], ["image", "image", "Picture"], ["action", "action", "Tapping opens"]], { title: "New card", text: "", icon: "star", image: "", action: { type: "", value: "" } }]],
    gallery: [["images", "list", "Pictures", [["src", "image", "Picture"], ["caption", "text", "Caption"]], { src: "", caption: "" }]],
    stats: [["items", "list", "Numbers", [["value", "text", "Number"], ["label", "text", "Label"]], { value: "1", label: "Label" }]],
    faq: [["items", "list", "Questions", [["q", "text", "Question"], ["a", "textarea", "Answer"]], { q: "New question", a: "" }]],
    schedule: [["items", "list", "Times", [["time", "text", "Time"], ["title", "text", "What"], ["detail", "text", "Where or detail"]], { time: "12:00", title: "New item", detail: "" }]],
    contact: [["phone", "text", "Phone"], ["whatsapp", "text", "WhatsApp number"], ["email", "text", "Email"], ["address", "textarea", "Address (opens the map)"], ["hours", "text", "Opening hours"]],
    links: [["items", "list", "Links", [["label", "text", "Label"], ["icon", "icon", "Icon"], ["action", "action", "Opens"]], { label: "New link", icon: "link", action: { type: "url", value: "https://" } }]],
    media: [["kind", "select", "Type", [["video", "Video"], ["audio", "Audio"]]], ["src", "text", "File link (https://…)"], ["title", "text", "Title"]],
    form: [["title", "text", "Title"], ["fields", "list", "Fields", [["label", "text", "Label"], ["type", "select", "Type", [["text", "Short text"], ["textarea", "Long text"], ["email", "Email"], ["tel", "Phone"], ["number", "Number"], ["date", "Date"], ["select", "Choice"]]], ["options", "text", "Choices, separated by commas (for Choice)"], ["required", "bool", "Required"]], { label: "New field", type: "text", options: "", required: false }], ["submitLabel", "text", "Button label"], ["sendTo", "text", "Also email answers to (opens the phone's email app)"], ["successText", "text", "Thank-you message"]],
    todo: [["title", "text", "Title"], ["items", "strings", "Starting items"], ["allowAdd", "bool", "People can add their own items"]],
    notes: [["title", "text", "Title"], ["placeholder", "text", "Hint in the empty box"]],
    habits: [["title", "text", "Title"], ["habits", "strings", "Habits"]],
    expenses: [["title", "text", "Title"], ["currency", "text", "Currency sign"], ["categories", "text", "Categories, separated by commas"]],
    quiz: [["title", "text", "Title"], ["questions", "list", "Questions", [["q", "text", "Question"], ["options", "text", "Answers, separated by commas"], ["answer", "number", "Number of the right answer (1 = first)"]], { q: "New question", options: "Yes, No", answer: 1 }]],
    countdown: [["title", "text", "Title"], ["date", "datetime", "Counts down to"], ["doneText", "text", "Message when it's time"]],
    timer: [["title", "text", "Title"], ["minutes", "number", "Minutes"]],
    memory: [["title", "text", "Title"], ["icons", "text", "Card pictures (icon names, separated by commas)"]]
  };
  function getPath(obj, path) { return path.reduce(function (o, k) { return o == null ? o : o[k]; }, obj); }
  function setPath(obj, path, v) { var o = obj; for (var i = 0; i < path.length - 1; i++) { if (o[path[i]] == null || typeof o[path[i]] !== "object") o[path[i]] = typeof path[i + 1] === "number" ? [] : {}; o = o[path[i]]; } o[path[path.length - 1]] = v; }
  function fieldHtml(f, base, val) {
    var key = f[0], type = f[1], label = f[2], id = "f_" + base.concat(key).join("_"), dp = esc(JSON.stringify(base.concat(key)));
    if (type === "bool") return '<label class="chk"><input type="checkbox" data-p="' + dp + '" data-t="bool"' + (val ? " checked" : "") + "> " + esc(label) + "</label>";
    var h = '<div class="fld"><label for="' + id + '">' + esc(label) + "</label>";
    if (type === "text") h += '<input class="in-t" id="' + id + '" data-p="' + dp + '" value="' + esc(val == null ? "" : val) + '">';
    else if (type === "textarea") h += '<textarea class="in-t" id="' + id + '" data-p="' + dp + '">' + esc(val == null ? "" : val) + "</textarea>";
    else if (type === "number") h += '<input class="in-t" type="number" id="' + id + '" data-p="' + dp + '" data-t="num" value="' + esc(val == null ? "" : val) + '">';
    else if (type === "datetime") h += '<input class="in-t" type="datetime-local" id="' + id + '" data-p="' + dp + '" value="' + esc(val || "") + '">';
    else if (type === "select") h += '<select class="in-t" id="' + id + '" data-p="' + dp + '"' + (typeof f[3][0][0] === "number" ? ' data-t="num"' : "") + ">" + f[3].map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select>";
    else if (type === "image") { var s = R.safeImg(val || ""); h += '<div class="imgf">' + (s ? '<img class="th" src="' + esc(s) + '" alt="">' : '<span class="th">' + R.icon("image", 20) + "</span>") + '<button class="btn xs" type="button" data-img="' + dp + '">' + (s ? "Change" : "Upload") + "</button>" + (s ? '<button class="btn xs ghost" type="button" data-imgclear="' + dp + '">Remove</button>' : "") + '</div><input class="in-t" style="margin-top:6px" placeholder="…or paste an https:// picture link" data-p="' + dp + '" value="' + esc(/^https:/.test(val || "") ? val : "") + '">'; }
    else if (type === "icon") h = '<div class="fld"><span class="lbl">' + esc(label) + "</span>" + iconPicker(id, val || "star", dp);
    else if (type === "action") {
      var a = val || {}, at = a.type || "";
      h += '<select class="in-t" id="' + id + '" data-p="' + esc(JSON.stringify(base.concat(key, "type"))) + '" data-rerender="1">' + ACTION_TYPES.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === at ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>";
      var vp = esc(JSON.stringify(base.concat(key, "value")));
      if (at === "page") h += '<select class="in-t" style="margin-top:6px" data-p="' + vp + '"><option value="">Choose a page</option>' + S.proj.pages.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === a.value ? " selected" : "") + ">" + esc(p.title) + "</option>"; }).join("") + "</select>";
      else if (at) h += '<input class="in-t" style="margin-top:6px" data-p="' + vp + '" value="' + esc(a.value || "") + '" placeholder="' + esc({ url: "https://…", call: "+63 912 345 6789", sms: "+63 912 345 6789", whatsapp: "+63 912 345 6789", email: "name@example.com", map: "Street, city" }[at] || "") + '">';
    }
    else if (type === "strings") h += '<textarea class="in-t" id="' + id + '" data-p="' + dp + '" data-t="lines">' + esc((val || []).join("\n")) + '</textarea><small class="note">One per line.</small>';
    else if (type === "list") {
      var arr = Array.isArray(val) ? val : [];
      h = '<div class="fld"><span class="lbl">' + esc(label) + '</span><div class="sub-list">' + arr.map(function (it, i) {
        return '<div class="sub-it"><div class="row head"><b>' + (i + 1) + ". " + esc(String((it && (it.title || it.label || it.q || it.value || it.caption)) || "").slice(0, 30)) + '</b><button class="iconbtn" type="button" data-li="up" data-lp="' + dp + '" data-i="' + i + '" aria-label="Move up"' + (i ? "" : " disabled") + ">" + ic("up") + '</button><button class="iconbtn" type="button" data-li="down" data-lp="' + dp + '" data-i="' + i + '" aria-label="Move down"' + (i < arr.length - 1 ? "" : " disabled") + ">" + ic("down") + '</button><button class="iconbtn" type="button" data-li="del" data-lp="' + dp + '" data-i="' + i + '" aria-label="Remove">' + R.icon("trash", 16) + "</button></div>" + f[3].map(function (sf) { return fieldHtml(sf, base.concat(key, i), it ? it[sf[0]] : ""); }).join("") + "</div>";
      }).join("") + '<button class="btn xs" type="button" data-li="add" data-lp="' + dp + '">' + ic("plus", 14) + " Add</button></div>";
      return h + "</div>";
    }
    return h + "</div>";
  }
  function iconPicker(id, val, dp) {
    return '<div class="iconpick" id="' + id + '"' + (dp ? ' data-pi="' + dp + '"' : "") + ">" + Object.keys(R.ICONS).map(function (n) { return '<button type="button" data-icon="' + n + '" class="' + (n === val ? "on" : "") + '" title="' + n + '" aria-label="' + n + '">' + R.icon(n, 18) + "</button>"; }).join("") + "</div></div>";
  }
  function bindIconPicker(id, fn) { var el = document.getElementById(id); if (el) el.onclick = function (e) { var b = e.target.closest("[data-icon]"); if (b) fn(b.getAttribute("data-icon")); }; }
  function panelEdit(el) {
    var b = S.sel && blockOf(S.sel);
    if (!b) { el.innerHTML = '<h3>Edit</h3><p class="hint">Tap a block on the phone, or pick one under Pages, to edit it here.</p>'; return; }
    var def = R.BLOCKS[b.type] || {};
    el.innerHTML = '<div class="row" style="margin-bottom:4px">' + R.icon(def.icon || "star", 20) + '<h3 class="grow">' + esc(blockLabel(b.type)) + '</h3><button class="btn xs ghost" type="button" id="blkDup">' + ic("copy", 14) + ' Duplicate</button><button class="btn xs ghost danger" type="button" id="blkDel">Delete</button></div><p class="hint">Changes show on the phone straight away.</p><div id="flds">' + (F[b.type] || []).map(function (f) { return fieldHtml(f, [], b.props[f[0]]); }).join("") + "</div>" + ((F[b.type] || []).length ? "" : '<p class="note">This block has no settings.</p>');
    var flds = $("#flds", el);
    flds.addEventListener("input", function (e) { onField(e, b, false); });
    flds.addEventListener("change", function (e) { onField(e, b, true); });
    flds.addEventListener("click", function (e) {
      var ib = e.target.closest("[data-icon]");
      if (ib && ib.parentNode.getAttribute("data-pi")) { var path = JSON.parse(ib.parentNode.getAttribute("data-pi")); mutate(function () { setPath(b.props, path, ib.getAttribute("data-icon")); }); renderPanel(); return; }
      var li = e.target.closest("[data-li]");
      if (li) {
        var lp = JSON.parse(li.getAttribute("data-lp")), act = li.getAttribute("data-li"), i = Number(li.getAttribute("data-i"));
        var spec = (F[b.type] || []).filter(function (f) { return f[0] === lp[lp.length - 1]; })[0] || findSpec(F[b.type], lp);
        mutate(function () {
          var arr = getPath(b.props, lp); if (!Array.isArray(arr)) { arr = []; setPath(b.props, lp, arr); }
          if (act === "add") arr.push(JSON.parse(JSON.stringify((spec && spec[4]) || {})));
          else if (act === "del") arr.splice(i, 1);
          else { var j = act === "up" ? i - 1 : i + 1; var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
        });
        renderPanel(); return;
      }
      var im = e.target.closest("[data-img]");
      if (im) { pickImage(function (data) { mutate(function () { setPath(b.props, JSON.parse(im.getAttribute("data-img")), data); }); renderPanel(); }); return; }
      var ic2 = e.target.closest("[data-imgclear]");
      if (ic2) { mutate(function () { setPath(b.props, JSON.parse(ic2.getAttribute("data-imgclear")), ""); }); renderPanel(); }
    });
    $("#blkDel", el).onclick = function () { mutate(function () { var bl = curPage().blocks; bl.splice(bl.findIndex(function (x) { return x.id === b.id; }), 1); S.sel = null; }); renderPanel(); };
    $("#blkDup", el).onclick = function () { mutate(function () { var bl = curPage().blocks, i = bl.findIndex(function (x) { return x.id === b.id; }); var c = JSON.parse(JSON.stringify(b)); c.id = C.rid("b"); bl.splice(i + 1, 0, c); S.sel = c.id; }); renderPanel(); };
  }
  function findSpec(list, path) { var key = path[path.length - 1]; var found = null; (function walk(l) { (l || []).forEach(function (f) { if (f[0] === key && f[1] === "list") found = f; if (f[1] === "list") walk(f[3]); }); })(list); return found; }
  function onField(e, b, isChange) {
    var t = e.target; if (!t.hasAttribute("data-p")) return;
    if (t.type === "checkbox" ? !isChange : (isChange && t.tagName !== "SELECT" && t.type !== "datetime-local")) return;
    if (t.tagName === "SELECT" && !isChange) return;
    var path = JSON.parse(t.getAttribute("data-p")), kind = t.getAttribute("data-t"), v;
    if (kind === "bool") v = t.checked;
    else if (kind === "num") v = t.value === "" ? "" : Number(t.value);
    else if (kind === "lines") v = t.value.split("\n").map(function (x) { return x.trim(); }).filter(Boolean);
    else v = t.value;
    mutate(function () { setPath(b.props, path, v); }, "f:" + b.id + ":" + path.join("."));
    if (t.getAttribute("data-rerender") || t.tagName === "SELECT" && path[path.length - 1] === "type") renderPanel();
  }

  /* Images: resized in the browser so projects stay small. */
  function pickImage(cb, opts) {
    opts = opts || {};
    var inp = document.createElement("input"); inp.type = "file"; inp.accept = "image/png,image/jpeg,image/webp";
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      if (f.size > 15e6) return toast("Use a picture under 15 MB.");
      var rd = new FileReader();
      rd.onload = function () {
        var img = new Image();
        img.onload = function () {
          var max = opts.max || 1400, w = img.width, h = img.height;
          if (opts.square) { var s = Math.min(w, h), c0 = document.createElement("canvas"); c0.width = c0.height = 512; c0.getContext("2d").drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, 512, 512); return cb(c0.toDataURL("image/png")); }
          var k = Math.min(1, max / Math.max(w, h)), c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          var png = f.type === "image/png" && c.width * c.height < 400000;
          cb(c.toDataURL(png ? "image/png" : "image/jpeg", 0.85));
        };
        img.onerror = function () { toast("That picture couldn't be opened."); };
        img.src = rd.result;
      };
      rd.readAsDataURL(f);
    };
    inp.click();
  }

  /* Theme */
  var PALETTES = [["#3157D5", "#F2A93B", "#F6F7FB"], ["#7A4B2A", "#E0A458", "#FBF6F0"], ["#16794A", "#FFB020", "#F2F7F4"], ["#6A3FB5", "#FF7A59", "#F7F4FC"], ["#B23A48", "#F2C14E", "#FBF5F6"], ["#111111", "#E5484D", "#F4F4F4"], ["#2E7D9A", "#F28C8C", "#F1F7F9"], ["#E4572E", "#29B6F6", "#FFF6EF"]];
  function panelTheme(el) {
    var t = S.proj.theme;
    var cols = [["primary", "Main colour"], ["onPrimary", "Text on main colour"], ["background", "Background"], ["surface", "Cards"], ["text", "Text"], ["muted", "Secondary text"], ["accent", "Accent"]];
    var fonts = [["system", "Clean (phone default)"], ["rounded", "Rounded"], ["serif", "Classic serif"], ["condensed", "Condensed"], ["mono", "Typewriter"]];
    el.innerHTML = "<h3>Theme</h3><p class=\"hint\">Colours, fonts and corners for the whole app.</p><h4>Quick palettes</h4><div class=\"presets\">" + PALETTES.map(function (p, i) { return '<button type="button" data-pal="' + i + '" style="background:linear-gradient(135deg,' + p[0] + " 50%," + p[1] + ' 50%)" aria-label="Palette ' + (i + 1) + '"></button>'; }).join("") + '</div><h4>Colours</h4><div class="colors">' + cols.map(function (c) { return '<label><input type="color" data-col="' + c[0] + '" value="' + esc(t[c[0]]) + '">' + esc(c[1]) + "</label>"; }).join("") + '</div><h4>Fonts</h4><div class="fld"><label for="thFont">Body text</label><select class="in-t" id="thFont">' + fonts.map(function (f) { return '<option value="' + f[0] + '"' + (t.font === f[0] ? " selected" : "") + ">" + f[1] + "</option>"; }).join("") + '</select></div><div class="fld"><label for="thHead">Headings</label><select class="in-t" id="thHead">' + fonts.map(function (f) { return '<option value="' + f[0] + '"' + (t.headingFont === f[0] ? " selected" : "") + ">" + f[1] + "</option>"; }).join("") + '</select></div><div class="fld"><label for="thLook">Design style</label><select class="in-t" id="thLook">' + R.LOOKS.map(function (l) { return '<option value="' + l[0] + '"' + ((t.look || "classic") === l[0] ? " selected" : "") + ">" + l[1] + "</option>"; }).join("") + '</select></div><div class="fld"><label for="thR">Corner roundness: <span id="thRv">' + t.radius + '</span></label><input type="range" id="thR" min="0" max="28" value="' + t.radius + '"></div><p class="note">Fonts use what the phone already has, so the app needs no download.</p>';
    $$("[data-pal]", el).forEach(function (b) { b.onclick = function () { var p = PALETTES[+b.getAttribute("data-pal")]; mutate(function () { t.primary = p[0]; t.accent = p[1]; t.background = p[2]; t.onPrimary = "#FFFFFF"; t.surface = "#FFFFFF"; }); renderPanel(); }; });
    $$("[data-col]", el).forEach(function (inp) { inp.oninput = function () { var k = inp.getAttribute("data-col"), v = inp.value.toUpperCase(); mutate(function () { t[k] = v; }, "col:" + k); }; });
    $("#thFont").onchange = function () { var v = this.value; mutate(function () { t.font = v; }); };
    $("#thLook").onchange = function () { var v = this.value; mutate(function () { t.look = v; }); };
    $("#thHead").onchange = function () { var v = this.value; mutate(function () { t.headingFont = v; }); };
    $("#thR").oninput = function () { var v = Number(this.value); $("#thRv").textContent = v; mutate(function () { t.radius = v; }, "radius"); };
  }

  /* Navigation */
  function panelNav(el) {
    var n = S.proj.nav;
    var items = n.items.length ? n.items : S.proj.pages.map(function (p) { return { page: p.id, label: p.title, icon: p.icon }; });
    var inMenu = {}; items.forEach(function (i) { inMenu[i.page] = i; });
    el.innerHTML = '<h3>Menu</h3><p class="hint">How people move between pages.</p><div class="fld"><label for="navType">Style</label><select class="in-t" id="navType"><option value="tabs"' + (n.type === "tabs" ? " selected" : "") + '>Tabs at the bottom (up to 5)</option><option value="drawer"' + (n.type === "drawer" ? " selected" : "") + '>Side menu</option><option value="none"' + (n.type === "none" ? " selected" : "") + ">No menu (use buttons to link pages)</option></select></div>" +
      (n.type === "none" ? "" : "<h4>Pages in the menu</h4>" + '<div class="items">' + S.proj.pages.map(function (p) { var it = inMenu[p.id]; return '<div class="it"><label class="chk" style="margin:0;flex:1"><input type="checkbox" data-nav="' + esc(p.id) + '"' + (it ? " checked" : "") + "> " + esc(p.title) + "</label>" + (it ? '<input class="in-t" style="width:120px;padding:6px 8px" data-navlabel="' + esc(p.id) + '" value="' + esc(it.label) + '" aria-label="Menu label for ' + esc(p.title) + '" maxlength="24">' : "") + "</div>"; }).join("") + "</div>" + (n.type === "tabs" && items.length > 5 ? '<p class="err-t">Only the first 5 fit in the tabs.</p>' : "") + '<p class="note">Menu icons use each page\u2019s icon. Change them under Pages.</p>');
    $("#navType").onchange = function () { var v = this.value; mutate(function () { n.type = v; }); renderPanel(); };
    function commitItems(fn) { mutate(function () { if (!n.items.length) n.items = items.map(function (i) { return { page: i.page, label: i.label, icon: i.icon }; }); fn(); n.items.forEach(function (i) { var p = pageOf(i.page); if (p) i.icon = p.icon; }); }); }
    $$("[data-nav]", el).forEach(function (c) { c.onchange = function () { var id = c.getAttribute("data-nav"), on = c.checked; commitItems(function () { if (on) { var p = pageOf(id); var order = S.proj.pages.map(function (x) { return x.id; }); n.items.push({ page: id, label: p.title.slice(0, 24), icon: p.icon }); n.items.sort(function (a, b) { return order.indexOf(a.page) - order.indexOf(b.page); }); } else n.items = n.items.filter(function (i) { return i.page !== id; }); }); renderPanel(); }; });
    $$("[data-navlabel]", el).forEach(function (inp) { inp.oninput = function () { var id = inp.getAttribute("data-navlabel"), v = inp.value; commitItems(function () { n.items.forEach(function (i) { if (i.page === id) i.label = v.slice(0, 24) || "Page"; }); }); }; });
  }

  /* App settings */
  function autoIcon(p) {
    var c = document.createElement("canvas"); c.width = c.height = 512;
    var x = c.getContext("2d");
    var g = x.createLinearGradient(0, 0, 512, 512); g.addColorStop(0, p.theme.primary); g.addColorStop(1, p.theme.accent);
    x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    x.fillStyle = p.theme.onPrimary; x.font = "700 260px system-ui,-apple-system,Segoe UI,Roboto,sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText((String(p.app.name || "A").trim().charAt(0) || "A").toUpperCase(), 256, 270);
    return c.toDataURL("image/png");
  }
  function panelApp(el) {
    var a = S.proj.app;
    var icon = a.icon || autoIcon(S.proj);
    el.innerHTML = '<h3>App settings</h3><p class="hint">What Android shows for your app, and how it behaves.</p>' +
      '<div class="fld"><label for="apName">App name on the phone</label><input class="in-t" id="apName" maxlength="40" value="' + esc(a.name) + '"></div>' +
      '<div class="fld"><label for="apPkg">Package name</label><input class="in-t" id="apPkg" value="' + esc(a.packageName) + '" spellcheck="false" autocapitalize="off"><small class="note">Your app\u2019s permanent ID, like com.yourbusiness.app. It can\u2019t change after you publish.</small></div>' +
      '<div class="row"><div class="fld grow"><label for="apVn">Version name</label><input class="in-t" id="apVn" value="' + esc(a.versionName) + '"></div><div class="fld grow"><label for="apVc">Version code</label><input class="in-t" type="number" min="1" id="apVc" value="' + esc(a.versionCode) + '"></div></div>' +
      (a.lastBuiltCode ? '<p class="note" style="margin-top:-6px">Last built with version code ' + a.lastBuiltCode + ". Each update needs a higher code.</p>" : "") +
      '<h4>Icon</h4><div class="imgf"><img class="th" src="' + esc(icon) + '" alt="App icon" style="width:64px;height:64px;border-radius:16px"><div><button class="btn xs" type="button" id="apIcon">Upload icon</button>' + (a.icon ? ' <button class="btn xs ghost" type="button" id="apIconClear">Use the automatic icon</button>' : '<p class="note" style="margin:6px 0 0">Automatic icon from your app name and colours.</p>') + "</div></div>" +
      '<h4>Splash screen</h4><div class="fld"><select class="in-t" id="apSplash"><option value="icon"' + (a.splash.mode === "icon" ? " selected" : "") + '>Show the icon</option><option value="art"' + (a.splash.mode === "art" ? " selected" : "") + ">Show a picture (Pro)</option></select></div>" + (a.splash.mode === "art" ? '<div class="imgf" style="margin-bottom:12px">' + (a.splash.image ? '<img class="th" src="' + esc(a.splash.image) + '" alt="">' : '<span class="th">' + R.icon("image", 20) + "</span>") + '<button class="btn xs" type="button" id="apSplashImg">' + (a.splash.image ? "Change picture" : "Upload picture") + "</button></div>" : "") +
      '<h4>Behaviour</h4><div class="fld"><label for="apOr">Screen orientation</label><select class="in-t" id="apOr"><option value="portrait"' + (a.orientation === "portrait" ? " selected" : "") + '>Portrait</option><option value="landscape"' + (a.orientation === "landscape" ? " selected" : "") + '>Landscape</option><option value="auto"' + (a.orientation === "auto" ? " selected" : "") + '>Follow the phone</option><option value="any"' + (a.orientation === "any" ? " selected" : "") + ">Any, including upside down</option></select></div>" +
      '<label class="chk"><input type="checkbox" id="apOff"' + (a.offline ? " checked" : "") + "> Works offline (recommended)</label>" +
      '<label class="chk"><input type="checkbox" id="apBack"' + (a.backNavigation ? " checked" : "") + "> Phone\u2019s back button goes to the previous page</label>" +
      '<label class="chk"><input type="checkbox" id="apAwake"' + (a.keepAwake ? " checked" : "") + "> Keep the screen on while the app is open</label>" +
      '<label class="chk"><input type="checkbox" id="apCol"' + (a.androidColors ? " checked" : "") + "> Use my main colour for the status bar and splash (Pro)</label>";
    function bind(id, ev, fn, merge) { var e = $("#" + id, el); if (e) e[ev] = function () { var v = e.type === "checkbox" ? e.checked : e.value; mutate(function () { fn(v); }, merge); }; }
    bind("apName", "oninput", function (v) { a.name = v.slice(0, 40); }, "apname");
    bind("apPkg", "oninput", function (v) { a.packageName = v.trim().toLowerCase(); }, "appkg");
    bind("apVn", "oninput", function (v) { a.versionName = v.trim(); }, "apvn");
    bind("apVc", "oninput", function (v) { a.versionCode = Math.max(0, Math.floor(Number(v) || 0)); }, "apvc");
    bind("apOr", "onchange", function (v) { a.orientation = v; });
    bind("apOff", "onchange", function (v) { a.offline = v; a.cacheMode = v ? "offline" : "standard"; });
    bind("apBack", "onchange", function (v) { a.backNavigation = v; });
    bind("apAwake", "onchange", function (v) { a.keepAwake = v; });
    bind("apCol", "onchange", function (v) { a.androidColors = v; });
    $("#apSplash", el).onchange = function () { var v = this.value; mutate(function () { a.splash.mode = v; }); renderPanel(); };
    $("#apIcon", el).onclick = function () { pickImage(function (d) { mutate(function () { a.icon = d; }); renderPanel(); }, { square: true }); };
    if ($("#apIconClear", el)) $("#apIconClear", el).onclick = function () { mutate(function () { a.icon = ""; }); renderPanel(); };
    if ($("#apSplashImg", el)) $("#apSplashImg", el).onclick = function () { pickImage(function (d) { mutate(function () { a.splash.image = d; }); renderPanel(); }, { max: 1600 }); };
    $("#apName", el).onchange = function () { renderPanel(); };
  }

  /* Versions */
  function panelVersions(el) {
    if (!S.cloud) { var lv = localVers(S.proj.id); el.innerHTML = '<h3>Versions</h3>' + (lv.length ? '<p class="hint">Versions from your earlier edits on this device. Open one to keep editing from there.</p><div class="items">' + lv.map(function (v) { return '<div class="it"><span class="lab"><span>' + esc(v.label) + "</span><small>" + esc(when(v.at)) + '</small></span><button class="btn xs" type="button" data-lver="' + esc(v.id) + '">Open</button></div>'; }).join("") + "</div>" : "") + '<p class="hint">Saved versions live in your instApped account. ' + (S.user ? 'Save this draft to your account to keep versions.</p><button class="btn sm primary" type="button" id="toAcct">Save to my account</button>' : 'Sign in, then save this draft to your account.</p><button class="btn sm primary" type="button" id="toAcct">Sign in</button>') + exportBlock(); $("#toAcct").onclick = function () { if (!S.user) return signIn(function () { location.hash = "#/local/" + S.proj.id; }); flushSave(); uploadLocal(S.proj.id); }; bindExport(el); $$("[data-lver]", el).forEach(function (b) { b.onclick = function () { restoreLocalVersion(b.getAttribute("data-lver")); }; }); return; }
    el.innerHTML = '<h3>Versions</h3><p class="hint">Every build keeps the exact project it was built from. You can also save a version yourself before a big change.</p>' + (canEdit() ? '<div class="row"><input class="in-t grow" id="verLabel" placeholder="Name this version (optional)" maxlength="80"><button class="btn sm" type="button" id="verSave">Save version</button></div>' : "") + '<div class="items" id="verList" style="margin-top:12px"><p class="note">Loading…</p></div>' + exportBlock();
    bindExport(el);
    if ($("#verSave", el)) $("#verSave", el).onclick = function () { var label = $("#verLabel").value.trim() || "Saved version"; flushSave().then(function () { return api("builder/projects/" + S.proj.id + "/versions", { method: "POST", body: { label: label } }); }).then(function () { toast("Version saved"); renderPanel(); }).catch(function (e) { toast(e.message); }); };
    api("builder/projects/" + S.proj.id + "/versions").then(function (j) {
      var list = $("#verList"); if (!list) return;
      list.innerHTML = (j.versions || []).length ? j.versions.map(function (v) { return '<div class="it"><span class="lab"><span>' + esc(v.label) + "</span><small>" + esc(when(v.at)) + (v.by_name ? " · " + esc(v.by_name) : "") + "</small></span>" + (canEdit() ? '<button class="btn xs" type="button" data-ver="' + esc(v.id) + '">Restore</button>' : "") + "</div>"; }).join("") : '<p class="note">No versions yet.</p>';
      $$("[data-ver]", list).forEach(function (b) { b.onclick = function () { restoreVersion(b.getAttribute("data-ver")); }; });
    }).catch(function (e) { var l = $("#verList"); if (l) l.innerHTML = '<p class="err-t">' + esc(e.message) + "</p>"; });
  }
  function restoreVersion(vid) {
    api("builder/projects/" + S.proj.id + "/versions/" + vid).then(function (j) {
      var old = norm(j.version.project);
      old.id = S.proj.id; old.app.lastBuiltCode = S.proj.app.lastBuiltCode; old.app.versionCode = Math.max(old.app.versionCode, S.proj.app.versionCode);
      var changes = isHtml(old) || isHtml() ? htmlChanges(S.proj, old) : C.summarizeChanges(S.proj, old, blockLabel);
      ask("Restore \u201c" + j.version.label + "\u201d?", "<p>Your project goes back to this version. You can undo this.</p>" + (changes.length ? "<ul>" + changes.slice(0, 12).map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>" : "<p class=\"note\">It matches what you have now.</p>") + "<p class=\"note\">The version code stays at " + old.app.versionCode + " so the next build still updates installed apps. Your last edit is kept as a version first.</p>", [["Cancel"], ["Restore", "primary", function () { var wasHtml = isHtml(); hideResume(); var keepCur = flushSave().then(function () { return api("builder/projects/" + S.proj.id + "/versions", { method: "POST", body: { label: "Your last edit, " + stamp() } }); }).catch(function () {}); S.verWait = keepCur.then(function () { S.verWait = null; }); S.sess.changed = true; mutate(function () { S.proj = old; }); if (wasHtml || isHtml()) { startEditor(S.proj, { cloud: S.cloud, meta: S.meta, role: S.role, rev: S.rev }); S.dirty = true; paintSave(); scheduleSave(); toast("Version restored"); return; } fixSelection(); paintPageSel(); renderPanel(); toast("Version restored"); }]]);
    }).catch(function (e) { toast(e.message); });
  }
  function exportBlock() { if (isHtml()) return exportHtmlBlock(); return '<h4>Export and import</h4><p class="note">Take your project anywhere. The project file opens again in the builder; the HTML file is the finished app, which you can also upload in instApped\u2019s Website or HTML builder.</p><div class="row" style="flex-wrap:wrap"><button class="btn xs" type="button" id="exProj">' + ic("download", 14) + ' Project file</button><button class="btn xs" type="button" id="exHtml">' + ic("download", 14) + (WEBSITE_MODE ? " Website as HTML" : " App as HTML") + '</button>' + (canEdit() ? '<button class="btn xs" type="button" id="imProj">' + ic("upload", 14) + " Replace from file</button>" : "") + "</div>" + markNote(); }
  /* Downloads carry the "made with instApped" mark unless the plan is paid. */
  function paidPlan() { return (PRO.checked ? Promise.resolve(PRO.on) : refreshPro()).catch(function () { return false; }); }
  function markedProject(p, paid) { var c = JSON.parse(JSON.stringify(p)); if (c.files) c.files = MK.files(c.files, paid); return c; }
  function markNote() { return PRO.on ? "" : '<p class="note">On the free plan, downloaded pages carry a small \u201cmade with instApped\u201d mark. instApped Pro removes it.</p>'; }
  function download(name, text, type) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }
  function fileBase() { return (S.proj.app.name || "app").replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-|-$/g, "") || "app"; }
  function bindExport(el) {
    if (isHtml()) return bindHtmlExport(el);
    $("#exProj", el).onclick = function () { download(fileBase() + ".instapped.json", JSON.stringify(C.exportFile(S.proj), null, 2), "application/json"); };
    $("#exHtml", el).onclick = function () { Promise.all([loadRuntime(), paidPlan()]).then(function (r) { var html = C.compile(S.proj, r[0]); download(fileBase() + ".html", r[1] ? MK.strip(html) : MK.page(html), "text/html"); }); };
    if ($("#imProj", el)) $("#imProj", el).onclick = function () { importInto = "replace"; $("#importFile").click(); };
  }
  var importInto = "new";
  $("#importBtn").onclick = function () { importInto = "new"; $("#importFile").click(); };
  $("#importFile").onchange = function () {
    var f = this.files && this.files[0]; this.value = "";
    if (!f) return;
    if (/\.(zip|html?|[jt]sx?)$/i.test(f.name)) {
      if (importInto === "replace" && S.proj) return replaceWithSite(f);
      return importSite(f);
    }
    readProjectFile(f);
  };
  function replaceWithSite(f) {
    readImport(f).then(function (p) {
      var keep = S.proj;
      p.id = keep.id; p.name = keep.name; p.app = keep.app;
      ask("Replace this project with " + esc(f.name) + "?", "<p>The site in the file replaces what's in the editor. Your app settings (name, icon, version) stay. Saved versions keep the old one.</p>", [["Cancel"], ["Replace", "primary", function () { mutate(function () { S.proj = p; }); startEditor(S.proj, { cloud: S.cloud, meta: S.meta, role: S.role, rev: S.rev }); S.dirty = true; paintSave(); scheduleSave(); }]]);
    }).catch(function (e) { ask("Couldn't import that", "<p>" + esc(e.message) + "</p>"); });
  }
  function readProjectFile(f) {
    if (f.size > 20e6) return toast("That file is too large.");
    f.text().then(function (txt) {
      var raw; try { raw = JSON.parse(txt); } catch (e) { return toast("That isn't an instApped project file."); }
      if (!raw || (raw.format !== C.FORMAT && !Array.isArray(raw.pages))) return toast("That isn't an instApped project file.");
      var p = norm(raw);
      if (importInto === "replace" && S.proj) {
        var keep = S.proj;
        p.id = keep.id; p.app.lastBuiltCode = keep.app.lastBuiltCode; p.app.versionCode = Math.max(p.app.versionCode, keep.app.versionCode);
        var changes = isHtml(keep) || isHtml(p) ? htmlChanges(keep, p) : C.summarizeChanges(keep, p, blockLabel);
        ask("Replace this project?", "<p>The file replaces what's in the editor." + (isHtml(keep) || isHtml(p) ? " Saved versions keep the old one." : " You can undo this.") + "</p><ul>" + changes.slice(0, 12).map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>", [["Cancel"], ["Replace", "primary", function () { var swap = isHtml(keep) || isHtml(p); mutate(function () { S.proj = p; }); if (swap) { startEditor(S.proj, { cloud: S.cloud, meta: S.meta, role: S.role, rev: S.rev }); S.dirty = true; paintSave(); scheduleSave(); return; } fixSelection(); paintPageSel(); renderPanel(); $("#edName").value = p.name; }]]);
      } else { p.id = C.rid("prj_"); p.app.lastBuiltCode = 0; createProject(p); toast("Project imported"); }
    });
  }

  /* Sharing and Community */
  function legacyPublishLink(){var p=S.proj||{},app=p.app||{};return "/builder/publish/#name="+encodeURIComponent(app.name||p.name||"")+"&pid="+encodeURIComponent(("web_"+String(p.id||"").replace(/[^A-Za-z0-9_-]/g,"")).slice(0,40))+"&version="+encodeURIComponent(app.versionName||"1.0.0");}
  function panelShare(el) {
    if (!S.cloud) { el.innerHTML = '<h3>Share</h3><p class="hint">To share a project with other people or on Community, save it to your instApped account first.</p>' + (S.user ? '<button class="btn sm primary" type="button" id="toAcct2">Save to my account</button>' : '<button class="btn sm primary" type="button" id="toAcct2">Sign in</button>'); $("#toAcct2").onclick = function () { if (!S.user) return signIn(function () { location.hash = "#/local/" + S.proj.id; }); flushSave(); uploadLocal(S.proj.id); }; el.innerHTML += '<h4>iOS web app marketplace</h4><p class="note">Export and host your web app, then publish its HTTPS URL.</p><a class="btn sm" href="'+esc(legacyPublishLink())+'" target="_blank" rel="noopener">Publish web app</a>'; $("#toAcct2").onclick = function () { if (!S.user) return signIn(function () { location.hash = "#/local/" + S.proj.id; }); flushSave(); uploadLocal(S.proj.id); }; return; }
    var m = S.meta, owner = S.role === "owner";
    el.innerHTML = '<h3>Share</h3><p class="hint">' + (owner ? "Projects are private until you add people here." : "Shared with you by " + esc(m.owner_name || "the owner") + ".") + "</p>" +
      (owner ? '<div class="fld"><label for="visSel">Who can open it</label><select class="in-t" id="visSel"><option value="private"' + (m.visibility !== "members" ? " selected" : "") + '>Only me and people I add</option><option value="members"' + (m.visibility === "members" ? " selected" : "") + ">Any signed-in instApped member with the link (view only)</option></select></div>" : "") +
      "<h4>People</h4>" + ((m.collaborators || []).length ? '<div class="items">' + m.collaborators.map(function (c) { return '<div class="it"><span class="lab"><span>' + esc(c.name) + "</span><small>" + (c.role === "editor" ? "Can edit" : "Can view") + (c.email ? " · " + esc(c.email) : "") + "</small></span>" + (owner || (S.user && c.user_id === S.user.id) ? '<button class="btn xs ghost" type="button" data-rm="' + esc(c.user_id) + '">' + (owner ? "Remove" : "Leave") + "</button>" : "") + "</div>"; }).join("") + "</div>" : '<p class="note">Nobody else yet.</p>') +
      (owner ? '<div class="row" style="margin-top:10px;flex-wrap:wrap"><input class="in-t grow" id="shEmail" type="email" placeholder="Their instApped account email"><select class="in-t" id="shRole" style="width:auto"><option value="viewer">Can view</option><option value="editor">Can edit</option></select><button class="btn sm" type="button" id="shAdd">Add</button></div><p class="note">They need an instApped Community account. Editors can change and build the app; only you can delete it or share it.</p>' : "") +
      '<h4>Link</h4><div class="row"><input class="in-t grow" readonly id="shLink" value="' + esc(location.origin + (WEBSITE_MODE ? "/website-builder/#/p/" : "/builder/#/p/") + S.proj.id) + '"><button class="btn xs" type="button" id="shCopy">Copy</button></div>' +
      "<h4>Testing on Community</h4>" + communityBlock() + (owner ? '<h4>iOS web app marketplace</h4><p class="note">Publish a hosted web app to iOS Appstore Legacy without changing your Android listing.</p><a class="btn sm" href="'+esc(legacyPublishLink())+'" target="_blank" rel="noopener">Publish web app</a>' : "");
    if (owner) {
      $("#visSel").onchange = function () { var v = this.value; api("builder/projects/" + S.proj.id, { method: "PATCH", body: { visibility: v } }).then(function (j) { S.meta = j.meta; toast(v === "members" ? "Members with the link can view it" : "Only people you add can open it"); }).catch(function (e) { toast(e.message); renderPanel(); }); };
      $("#shAdd").onclick = function () { var email = $("#shEmail").value.trim(), role = $("#shRole").value; if (!email) return; api("builder/projects/" + S.proj.id + "/collaborators", { method: "POST", body: { email: email, role: role } }).then(function (j) { S.meta = j.meta; toast("Shared"); renderPanel(); }).catch(function (e) { toast(e.message); }); };
    }
    $$("[data-rm]", el).forEach(function (b) { b.onclick = function () { var uid = b.getAttribute("data-rm"); api("builder/projects/" + S.proj.id + "/collaborators/" + uid, { method: "DELETE" }).then(function (j) { if (!owner) { S.projects = null; location.hash = "#/"; return; } S.meta = j.meta; renderPanel(); }).catch(function (e) { toast(e.message); }); }; });
    $("#shCopy").onclick = function () { var i = $("#shLink"); i.select(); try { navigator.clipboard.writeText(i.value); } catch (e) { document.execCommand("copy"); } toast("Link copied"); };
    bindCommunity(el);
  }
  function latestOkBuild() { var b = ((S.meta && S.meta.builds) || []).filter(function (x) { return x.status === "success"; }); return b[b.length - 1] || null; }
  function communityBlock() {
    var b = latestOkBuild();
    if (S.role !== "owner") return '<p class="note">The owner can share finished builds on Community.</p>';
    if (!b) return '<p class="note">Once a build succeeds, you can share it on instApped Community so testers can install it. Nothing is shared until you choose to.</p>';
    return '<p class="note">' + (S.meta.community_app_id ? "This app is listed on Community. Share again to give testers your newest build." : "Share version " + esc(b.versionName) + " so Community testers can install it. You choose whether it shows publicly.") + '</p><div class="fld"><label for="cmShort">Short description</label><input class="in-t" id="cmShort" maxlength="200" placeholder="What the app does, in one line"></div><label class="chk"><input type="checkbox" id="cmPub" checked> Show it on Community and accept testers</label><button class="btn sm" type="button" id="cmShare">' + (S.meta.community_app_id ? "Share newest build" : "Share for testing") + "</button>" + (S.meta.community_app_id ? ' <a class="btn sm ghost" href="/community/" target="_blank" rel="noopener">Open Community</a>' : "");
  }
  function bindCommunity(el) {
    var btn = $("#cmShare", el); if (!btn) return;
    btn.onclick = function () {
      var b = latestOkBuild(); if (!b) return;
      var pub = $("#cmPub", el).checked;
      ask(pub ? "Share on Community?" : "Save the Community listing?", pub ? "<p>Your app and its newest test build will show on instApped Community, and members can ask to test it. You can unpublish it there anytime.</p>" : "<p>The listing is saved as a hidden draft on Community.</p>", [["Cancel"], [pub ? "Share for testing" : "Save draft", "primary", function () {
        api("builder/projects/" + S.proj.id + "/share-test", { method: "POST", body: { build_id: b.id, short_description: $("#cmShort", el).value.trim(), publish: pub, testing_open: pub } }).then(function (j) { S.meta = j.meta; toast(j.published ? "Shared on Community" : "Saved on Community as a draft"); renderPanel(); }).catch(function (e) { toast(e.message); });
      }]]);
    };
  }

  /* ---------- AI ---------- */
  var AI = { providers: null, models: {}, pref: lsGet(AI_PREF, { provider: "anthropic", model: {} }) };
  function aiLoad() {
    if (!S.user) return Promise.resolve(null);
    return api("builder/ai").then(function (j) { AI.providers = j.providers; return j.providers; });
  }
  function aiModels(provider) {
    if (AI.models[provider]) return Promise.resolve(AI.models[provider]);
    return api("builder/ai/models/" + provider).then(function (j) { AI.models[provider] = j; if (!AI.pref.model[provider]) AI.pref.model[provider] = j.default_model; lsSet(AI_PREF, AI.pref); return j; });
  }
  var COSTS = '<div class="callout"><b>About charges</b>AI requests go to your own OpenAI or Anthropic account through their official API, and they bill that account for each request by the amount of text sent and received. A ChatGPT Plus or Claude Pro subscription doesn\u2019t include API access, so you need an API key and credit from the provider\u2019s developer platform. instApped doesn\u2019t charge for AI. Each change here sends your project\u2019s text (not your pictures) to the provider.</div>';
  function aiConnectForm(provider) {
    var label = provider === "openai" ? "OpenAI" : "Anthropic";
    var where = provider === "openai" ? "platform.openai.com, under API keys" : "console.anthropic.com, under API keys";
    return '<div class="card"><b>Connect ' + label + '</b><p class="note" style="margin:4px 0 10px">Create an API key at ' + where + '. Your key is stored encrypted on instApped\u2019s server and only used for your own requests. It never goes into your app, its files, exports or anyone else\u2019s project, and it\u2019s never shown again. You can remove it anytime.</p><div class="row"><input class="in-t grow" type="password" id="aiKey" autocomplete="off" spellcheck="false" placeholder="Paste your ' + label + ' API key"><button class="btn sm primary" type="button" id="aiKeySave">Connect</button></div><p class="err-t" id="aiKeyErr" hidden></p></div>';
  }
  function aiHeader(el, after) {
    if (!S.user) { el.innerHTML += COSTS + '<p class="hint">Sign in to connect an AI provider. Templates and the visual editor work without AI.</p><button class="btn sm primary" type="button" id="aiSignIn">Sign in</button>'; $("#aiSignIn").onclick = function () { signIn(function () { route(); }); }; return; }
    if (!AI.providers) { el.innerHTML += '<p class="note">Loading…</p>'; aiLoad().then(function () { renderAiAgain(); }).catch(function (e) { el.innerHTML += '<p class="err-t">' + esc(e.message) + "</p>"; }); return; }
    var pv = AI.pref.provider in AI.providers ? AI.pref.provider : "anthropic";
    var conn = AI.providers[pv] && AI.providers[pv].connected;
    el.innerHTML += '<div class="row" style="margin-bottom:10px"><select class="in-t" id="aiProv" style="width:auto"><option value="anthropic"' + (pv === "anthropic" ? " selected" : "") + '>Anthropic (Claude)</option><option value="openai"' + (pv === "openai" ? " selected" : "") + '>OpenAI</option></select>' + (conn ? '<select class="in-t grow" id="aiModel" aria-label="Model"><option>Loading models…</option></select><button class="iconbtn" type="button" id="aiKeyDel" title="Remove this key" aria-label="Remove this key">' + R.icon("trash", 16) + "</button>" : "") + "</div>" + (conn ? "" : COSTS + aiConnectForm(pv));
    $("#aiProv").onchange = function () { AI.pref.provider = this.value; lsSet(AI_PREF, AI.pref); renderAiAgain(); };
    if (!conn) {
      $("#aiKeySave").onclick = function () {
        var k = $("#aiKey").value.trim(); if (!k) return;
        this.disabled = true; this.textContent = "Checking…";
        api("builder/ai/keys/" + pv, { method: "PUT", body: { api_key: k } }).then(function (j) { AI.providers[pv] = { connected: true, added_at: j.added_at }; AI.models[pv] = { models: j.models, default_model: j.default_model }; AI.pref.model[pv] = j.default_model; lsSet(AI_PREF, AI.pref); toast("Connected"); renderAiAgain(); }).catch(function (e) { var er = $("#aiKeyErr"); if (er) { er.textContent = e.message; er.hidden = false; } var b = $("#aiKeySave"); if (b) { b.disabled = false; b.textContent = "Connect"; } });
      };
      return;
    }
    $("#aiKeyDel").onclick = function () { ask("Remove your " + (pv === "openai" ? "OpenAI" : "Anthropic") + " key?", "<p>The builder won't be able to use AI with this provider until you connect a key again.</p>", [["Cancel"], ["Remove", "danger", function () { api("builder/ai/keys/" + pv, { method: "DELETE" }).then(function () { AI.providers[pv].connected = false; delete AI.models[pv]; renderAiAgain(); }); }]]); };
    aiModels(pv).then(function (j) {
      var sel = $("#aiModel"); if (!sel) return;
      var cur = AI.pref.model[pv] || j.default_model;
      sel.innerHTML = (j.models || []).map(function (m) { return '<option' + (m === cur ? " selected" : "") + ">" + esc(m) + "</option>"; }).join("") || '<option value="">No models available</option>';
      sel.onchange = function () { AI.pref.model[pv] = sel.value; lsSet(AI_PREF, AI.pref); };
    }).catch(function (e) { var sel = $("#aiModel"); if (sel) sel.innerHTML = '<option value="">' + esc(e.message) + "</option>"; });
    after(pv);
  }
  var renderAiAgain = function () { if (!$("#v-edit").hidden) renderPanel(); else renderAiStart(); };
  // Pictures stay on the device: they are swapped for short tokens before anything goes to a provider.
  function stripImages(p) {
    var map = {}, n = 0;
    var copy = JSON.parse(JSON.stringify(p, function (k, v) { if (typeof v === "string" && /^data:image\//.test(v)) { var t = "img:" + (++n); map[t] = v; return t; } return v; }));
    delete copy.app.icon; if (copy.app.splash) delete copy.app.splash.image;
    return { project: { app: { name: copy.app.name }, theme: copy.theme, nav: copy.nav, pages: copy.pages }, map: map };
  }
  function restoreImages(obj, map) { return JSON.parse(JSON.stringify(obj), function (k, v) { if (typeof v === "string" && /^img:\d+$/.test(v)) return map[v] || ""; return v; }); }
  function aiSend(pv, text, mode, base) {
    var model = AI.pref.model[pv] || (AI.models[pv] && AI.models[pv].default_model) || "";
    var stripped = base ? stripImages(base) : { project: null, map: {} };
    S.chat.push({ role: "user", content: text });
    return api("builder/ai/chat", { method: "POST", body: { provider: pv, model: model, mode: mode, project: stripped.project, messages: S.chat } }).then(function (j) {
      S.chat.push({ role: "assistant", content: j.reply || "Done." });
      if (!j.project) return { reply: j.reply, project: null, summary: [] };
      var merged = restoreImages(j.project, stripped.map);
      var next = base ? JSON.parse(JSON.stringify(base)) : C.fromTemplate(null, (merged.app && merged.app.name) || "My app");
      next.theme = merged.theme || next.theme; next.nav = merged.nav || next.nav; next.pages = merged.pages || next.pages;
      if (merged.app && merged.app.name) { next.app.name = String(merged.app.name).slice(0, 40); if (!base) { next.name = next.app.name; next.app.packageName = C.packageFromName(next.app.name); } }
      var clean = C.normalize(next, { blockTypes: Object.keys(R.BLOCKS) });
      if (base) { clean.id = base.id; clean.app = base.app; clean.app.name = next.app.name; clean.name = base.name; }
      var diff = base ? C.summarizeChanges(base, clean, blockLabel) : [];
      return { reply: j.reply, project: clean, summary: j.summary || [], diff: diff };
    }).catch(function (e) { S.chat.pop(); throw e; });
  }
  /* ---------- the instApped connector: people use their own Claude or ChatGPT plan ----------
     Claude or ChatGPT connects to instApped (a remote MCP server at /community/mcp) after the person
     allows it on instApped's own page. Changes it makes save to the account and show here right away. */
  var CONNECTOR = API.replace(/\/api\/?$/, "") + "/mcp";
  function connectorHtml() {
    var reach = !S.cloud ? '<div class="callout"><b>Save this project to your account first</b>Claude and ChatGPT can only reach projects saved to your instApped account. This one is saved only in this browser.' + (S.user ? "" : " Sign in, then save it.") + '<div style="margin-top:8px"><button class="btn xs" type="button" id="cnSave">' + (S.user ? "Save to my account" : "Sign in") + "</button></div></div>" : "";
    return '<div class="cn" id="cnBox"><h4>Use your Claude or ChatGPT plan</h4><p class="hint">Add instApped as a connector in Claude or ChatGPT, then ask there for changes to your apps. It runs on the plan you already have, and the changes show here as they happen.</p>' + reach +
      '<div class="fld"><label for="cnUrl">Connector address</label><div class="row"><input class="in-t grow" id="cnUrl" readonly value="' + esc(CONNECTOR) + '" spellcheck="false"><button class="btn xs" type="button" id="cnCopy">Copy</button></div></div>' +
      '<details class="cn-how"><summary>In Claude</summary><ol><li>On claude.ai or in the Claude app, open <b>Customize</b>, then <b>Connectors</b>.</li><li>Choose <b>Add custom connector</b>, name it instApped, paste the address and choose <b>Add</b>.</li><li>Choose <b>Connect</b>, sign in to instApped if asked, and choose <b>Allow</b>.</li><li>In a chat, turn instApped on from <b>+</b> then <b>Connectors</b>, and ask for example: \u201cIn instApped, change the banner title of my " + esc(S.proj ? S.proj.name : "app") + " app.\u201d</li></ol><p class="note">Claude\u2019s free plan can add one custom connector; paid plans can add more. On a Team or Enterprise plan, an Owner adds it in Organization settings first.</p></details>' +
      '<details class="cn-how"><summary>In ChatGPT</summary><ol><li>On chatgpt.com, open <b>Plugins</b>, choose <b>+</b>, then <b>Add custom MCP server</b>.</li><li>Name it instApped, paste the address as the <b>Server URL</b> and choose <b>OAuth</b>.</li><li>Choose <b>I understand and want to continue</b>, then <b>Create as a plugin</b>, and install it.</li><li>Sign in to instApped if asked and choose <b>Allow</b>. In a chat, type <b>@</b>, pick instApped and ask for the change.</li></ol><p class="note">Which ChatGPT plans and work accounts can add custom servers is set by OpenAI and your admin.</p></details>' +
      '<p class="note"><button class="btn xs ghost" type="button" id="cnGuide">Show me how, step by step</button></p><p class="note">Claude or ChatGPT can see your projects and change pages and files. It can\u2019t build, publish, share or spend money. instApped keeps a saved version before its changes, so you can go back in Versions.</p>' +
      (S.user ? '<button class="btn xs ghost danger" type="button" id="cnOff">Disconnect all connections</button>' : "") + "</div>";
  }
  function bindConnector(el) {
    var gd = $("#cnGuide", el); if (gd && window.IABuilderHelp) gd.onclick = function () { IABuilderHelp.open("connect"); };
    var c = $("#cnCopy", el); if (c) c.onclick = function () { var i = $("#cnUrl", el); i.select(); try { navigator.clipboard.writeText(i.value); } catch (e) { document.execCommand("copy"); } toast("Connector address copied"); };
    var sv = $("#cnSave", el); if (sv) sv.onclick = function () { if (!S.user) return signIn(function () { location.hash = "#/local/" + S.proj.id; }); flushSave(); uploadLocal(S.proj.id); };
    var off = $("#cnOff", el); if (off) off.onclick = function () {
      ask("Disconnect Claude and ChatGPT?", "<p>Every app you connected to instApped loses access now. You stay signed in here, and you can connect again anytime.</p>", [["Cancel"], ["Disconnect all", "danger", function () {
        fetch(API.replace(/\/api\/?$/, "") + "/oauth/revoke-all", { method: "POST", headers: { authorization: "Bearer " + S.token } }).then(function (r) { toast(r.ok ? "All connections ended" : "Couldn't disconnect. Try again."); }, function () { toast("Can't connect right now."); });
      }]]);
    };
  }
  function panelHAi(el) {
    el.innerHTML = '<h3>AI</h3>' + connectorHtml();
    bindConnector(el);
  }
  function panelAi(el) {
    el.innerHTML = '<h3>AI workspace</h3><p class="hint">Ask for pages, features or changes. You see a summary and a preview before anything changes, and you can edit everything by hand afterwards.</p>' + connectorHtml() + "<h4>Or use an AI key here</h4>";
    bindConnector(el);
    aiHeader(el, function (pv) {
      var box = document.createElement("div");
      box.innerHTML = '<div class="chat" id="aiChat">' + S.chat.map(function (m) { return '<div class="msg ' + (m.role === "user" ? "me" : "ai") + '">' + esc(m.content) + "</div>"; }).join("") + "</div>" + (S.aiProposal ? proposalHtml(S.aiProposal) : "") + '<textarea class="in-t" id="aiIn" placeholder="For example: add a page with our opening hours and a booking form"></textarea><div class="row" style="margin-top:8px"><button class="btn sm primary" type="button" id="aiGo">Send</button><span class="note" id="aiSt"></span></div><p class="note">Each request is billed by ' + (pv === "openai" ? "OpenAI" : "Anthropic") + " to your account.</p>";
      el.appendChild(box);
      bindProposal(el);
      $("#aiGo").onclick = function () {
        var text = $("#aiIn").value.trim(); if (!text) return;
        if (S.aiProposal) { S.aiProposal = null; S.aiPreviewing = false; renderCanvas(); }
        var btn = this; btn.disabled = true; $("#aiSt").textContent = "Thinking… this can take a minute.";
        $("#aiChat").insertAdjacentHTML("beforeend", '<div class="msg me">' + esc(text) + "</div>");
        $("#aiIn").value = "";
        aiSend(pv, text, "edit", S.proj).then(function (r) {
          if (r.project && (r.diff.length || r.summary.length)) S.aiProposal = r;
          renderPanel();
        }).catch(function (e) { btn.disabled = false; $("#aiSt").textContent = ""; toast(e.message); $("#aiIn").value = text; renderPanel(); });
      };
    });
  }
  function proposalHtml(p) {
    var items = p.diff && p.diff.length ? p.diff : p.summary;
    return '<div class="prop" id="aiProp"><b>Proposed changes</b><ul>' + items.slice(0, 20).map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + '</ul><div class="row" style="flex-wrap:wrap"><button class="btn xs" type="button" id="aiPrev">' + (S.aiPreviewing ? "Stop previewing" : "Preview on the phone") + '</button><button class="btn xs primary" type="button" id="aiApply">Apply changes</button><button class="btn xs ghost" type="button" id="aiDrop">Discard</button></div></div>';
  }
  function bindProposal(el) {
    if (!$("#aiProp", el)) return;
    $("#aiPrev").onclick = function () { S.aiPreviewing = !S.aiPreviewing; renderCanvas(); renderPanel(); if (S.aiPreviewing && window.matchMedia("(max-width:980px)").matches) $("#phoneToggle").click(); };
    $("#aiApply").onclick = function () { var p = S.aiProposal.project; S.aiProposal = null; S.aiPreviewing = false; mutate(function () { S.proj = p; }); fixSelection(); paintPageSel(); renderPanel(); toast("Changes applied. Undo is available."); };
    $("#aiDrop").onclick = function () { S.aiProposal = null; S.aiPreviewing = false; renderCanvas(); renderPanel(); };
  }
  // The "Describe it to AI" start: nothing is saved until the person accepts the result.
  var aiStartResult = null;
  function renderAiStart() {
    var el = $("#aiStartBox");
    el.innerHTML = "";
    aiHeader(el, function (pv) {
      var w = document.createElement("div");
      w.innerHTML = '<div class="fld"><label for="aiDesc">What should the ' + (WEBSITE_MODE ? "website" : "app") + ' do?</label><textarea class="in-t" id="aiDesc" style="min-height:120px" placeholder="For example: an app for my bakery in Cebu with our menu and prices, opening hours, a way to pre-order for pickup, and a page about us"></textarea></div><div class="row"><button class="btn sm primary" type="button" id="aiMake">' + (WEBSITE_MODE ? "Create my website" : "Create my app") + '</button><span class="note" id="aiMakeSt"></span></div><div id="aiResult" style="margin-top:18px"></div>';
      el.appendChild(w);
      if (aiStartResult) showAiStartResult();
      $("#aiMake").onclick = function () {
        var d = $("#aiDesc").value.trim(); if (d.length < 10) return toast("Describe the app in a sentence or two.");
        var b = this; b.disabled = true; $("#aiMakeSt").textContent = "Designing your app… this can take a minute.";
        S.chat = [];
        aiSend(pv, d, "create", null).then(function (r) {
          b.disabled = false; $("#aiMakeSt").textContent = "";
          if (!r.project) { $("#aiResult").innerHTML = '<p class="msg ai">' + esc(r.reply || "The AI couldn't make an app from that. Try describing it differently.") + "</p>"; return; }
          aiStartResult = r; showAiStartResult();
        }).catch(function (e) { b.disabled = false; $("#aiMakeSt").textContent = ""; toast(e.message); });
      };
    });
  }
  function showAiStartResult() {
    var r = aiStartResult, box = $("#aiResult"); if (!box) return;
    box.innerHTML = '<div class="tdlg"><div><p class="msg ai" style="max-width:none">' + esc(r.reply || "Here's a first version.") + "</p>" + (r.summary.length ? "<ul>" + r.summary.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>" : "") + "<p class=\"note\">" + r.project.pages.length + " pages: " + esc(r.project.pages.map(function (p) { return p.title; }).join(", ")) + '</p><div class="row" style="flex-wrap:wrap"><button class="btn sm primary" type="button" id="aiKeep">Use this app</button><button class="btn sm" type="button" id="aiAgain">Try again</button></div><p class="note">After this you can keep refining it in the AI tab, or change anything by hand.</p></div><div class="phone sm"><iframe id="aiStartFrame" title="AI result preview" sandbox="allow-scripts"></iframe></div></div>';
    loadRuntime().then(function () { frameRender($("#aiStartFrame"), r.project, { editing: false, reload: true }); });
    $("#aiKeep").onclick = function () { var p = r.project; var chat = S.chat.slice(); aiStartResult = null; createProject(p).then(function () { S.chat = chat; }); };
    $("#aiAgain").onclick = function () { aiStartResult = null; box.innerHTML = ""; };
  }

  /* ---------- imported HTML projects ---------- */
  // Sites people made elsewhere (one HTML file, or a ZIP with pages, styles, scripts and pictures).
  // They're edited live on the page itself: select anything, type over text, drag things to a new place,
  // add buttons and ready-made features, change styles, or edit the code. Saving keeps the site's own HTML.
  var HP = window.IABuilderHtml, SMP = window.IABuilderSamples, HE = null;
  var H = { device: lsGet(WEBSITE_MODE ? "iab.website.hdevice" : "iab.hdevice", WEBSITE_MODE ? "desktop" : "phone"), info: null, codeFile: null };
  function isHtml(p) { p = p || S.proj; return !!(p && p.kind === "html"); }
  function norm(p) { return p && p.kind === "html" ? HP.normalize(p) : C.normalize(p, { blockTypes: Object.keys(R.BLOCKS) }); }
  function readImport(file) {
    var name = file.name || "site";
    if (file.size > 60e6) return Promise.reject(new Error("That file is larger than 60 MB."));
    if (/\.zip$/i.test(name) || file.type === "application/zip" || file.type === "application/x-zip-compressed") {
      return file.arrayBuffer().then(function (buf) { return IAZip.read(new Uint8Array(buf)); }).then(function (list) { return nativeImport.fromFiles(list, { fileName: name.replace(/\.zip$/i, "") }); });
    }
    if (/\.[jt]sx?$/i.test(name))return file.text().then(t=>nativeImport.fromFiles([{name:"App."+name.split(".").pop(),data:t}],{fileName:name}));
    if (/\.html?$/i.test(name) || file.type === "text/html") return file.text().then(function (t) { return HP.fromFiles([{ name: "index.html", data: t }], { fileName: name.replace(/\.html?$/i, "") }); });
    return Promise.reject(new Error("Choose HTML, a ZIP project, or a React Native JS, JSX, TS or TSX entry file."));
  }
  function importSite(file) {
    toast("Opening " + (file.name || "your site") + "…");
    readImport(file).then(function (p) {
      p.id = C.rid("prj_");
      var n = Object.keys(p.files).length;
      createProject(p).then(function () { toast("Imported " + p.pages.length + " page" + (p.pages.length === 1 ? "" : "s") + " and " + n + " file" + (n === 1 ? "" : "s")); });
    }).catch(function (e) { ask("Couldn't import that", "<p>" + esc(e.message) + "</p>"); });
  }
  $("#siteFile").onchange = function () { var f = this.files && this.files[0]; this.value = ""; if (f) importSite(f); };
  // Drop an HTML file or a ZIP anywhere on the projects page.
  (function () {
    var home = $("#v-home"), drop = $("#dropZone"), depth = 0;
    function hasFiles(e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], "Files") >= 0; }
    home.addEventListener("dragenter", function (e) { if (!hasFiles(e)) return; e.preventDefault(); depth++; drop.classList.add("on"); });
    home.addEventListener("dragover", function (e) { if (!hasFiles(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = "copy"; });
    home.addEventListener("dragleave", function () { depth = Math.max(0, depth - 1); if (!depth) drop.classList.remove("on"); });
    home.addEventListener("drop", function (e) {
      if (!hasFiles(e)) return; e.preventDefault(); depth = 0; drop.classList.remove("on");
      var f = e.dataTransfer.files[0]; if (!f) return;
      if (/\.json$/i.test(f.name)) { importInto = "new"; readProjectFile(f); } else importSite(f);
    });
  })();

  /* The editing canvas for imported pages. */
  var DEVICES = { phone: 390, tablet: 820, desktop: 0 };
  /* A phone or tablet keeps its real width: when the stage is narrower, the page is scaled down instead of squeezed. */
  const runFrame=$("#runFrame"),mirror=$("#mirrorFrame");
  let chosen=null,hit=null,trail=[],running=true,playing=false,mapping=false,mirrorPath='',replay=[];
  function postRun(data){runFrame.contentWindow.postMessage(data,"*");}
  function info(text){$("#actionInfo").textContent=text;}
  function resetAction(){
    chosen=hit=null;
    $("#goNext").disabled=$("#inspectAction").disabled=$("#showFuture").disabled=true;
    $("#actionEdit").hidden=$("#actionSource").hidden=true;
    $("#mirrorBox").hidden=true;
    mirror.removeAttribute("srcdoc");
    fitDevice();
  }
  function stageMode(){
    $("#hcanvas").hidden=running;runFrame.hidden=!running;
    $("#layoutMode").textContent=running?"Layout":"Live";
    $("#playStage").textContent=playing?"Select":"Interact";
    $("#playStage").setAttribute("aria-pressed",String(playing));
    for(const id of ["playStage","goNext","inspectAction","mapAction"])$("#"+id).hidden=!running;
    $("#showFuture").hidden=!mapping||!running;
    $("#mapAction").setAttribute("aria-pressed",String(mapping));
    info(!running?"Drag or double-click static elements.":playing?"Use the app, then choose Select to inspect.":"Select a control to edit it or follow its action.");
    postRun({cmd:"play",on:playing});
    fitDevice();
  }
  function loadStage(){

    if(!isHtml())return;
    trail=[];playing=false;resetAction();stageMode();
    runFrame.srcdoc=IABActions.doc(S.proj,S.page,false);
  }
  function markAction(){
    if(!hit||!CV.on||!CV.ed||!S.proj.files[hit.file])return;
    flushCode();
    CV.file=hit.file===S.page?null:hit.file;
    refreshCode(false);
    const text=S.proj.files[hit.file].text;
    CV.ed.setText(text,false);
    CV.st={mode:"file",path:hit.file,text,range:null};
    CV.ed.setRange([hit.pos,hit.end],true);
    CV.ed.ta.setSelectionRange(hit.pos,hit.end);
    $("#cpHint").textContent=hit.file+" · Line "+hit.line+" · Edit the highlighted source.";
  }
  function describe(){
    const fn=chosen.handler.replace(/\s+/g," ").slice(0,100);
    const action=chosen.href||fn||hit?.snippet.match(/(?:onPress|onclick|onClick)\s*[:=].{1,64}/i)?.[0]||"Destination determined at runtime";
    info((chosen.label||chosen.tag).slice(0,48)+" → "+action+(hit?" · "+hit.file+":"+hit.line:" · Source unavailable"));
  }
  function selectAction(d){
    if(!["path","tag","id","handler","href","label"].every(k=>typeof d[k]==="string")||!d.path||!(d.text===null||typeof d.text==="string"))return;
    flushCode();resetAction();chosen=d;
    let node;
    try{node=HE.doc.querySelector(d.path);}catch(_){}
    if(node&&node.localName===d.tag&&node.id===d.id&&!node.closest("script,style,head")){
      if(!$("#ed").classList.contains("show-phone"))HE.select(node);
    }
    hit=IABActions.locate(S.proj,S.page,d);
    if(node&&node.localName===d.tag&&node.id===d.id&&!node.closest("script,style,head")&&(!hit||(!d.handler&&!d.href))){
      const r=HE.locate(node);
      if(r){
        // The editor's copy can differ slightly from the file (its doctype line, for one), so find the same markup in the file itself.
        const mine=S.proj.files[S.page].text,part=HE.base.slice(r[0],r[1]);
        let at=-1;
        for(let i=mine.indexOf(part);i>=0;i=mine.indexOf(part,i+1))if(at<0||Math.abs(i-r[0])<Math.abs(at-r[0]))at=i;
        if(at>=0)hit={file:S.page,pos:at,end:at+part.length,line:mine.slice(0,at).split("\n").length,snippet:part.slice(0,350)};
      }
    }
    $("#goNext").disabled=$("#inspectAction").disabled=$("#showFuture").disabled=false;
    $("#actionEdit").hidden=!canEdit();
    $("#actionText").value=d.text??"";
    $("#actionText").disabled=d.text===null;
    $("#actionTint").checked=false;
    describe();markAction();
  }
  $("#actionColor").oninput=()=>$("#actionTint").checked=true;
  $("#applyAction").onclick=function(){
    if(!chosen||!canEdit())return;
    const rule={path:chosen.path,tag:chosen.tag,before:chosen.text,text:chosen.text===null?null:$("#actionText").value,color:$("#actionTint").checked?$("#actionColor").value:""};
    if(!rule.color&&rule.before===rule.text)return;
    flushCode();
    saveLiveRule(S.page,rule);
    postRun({cmd:"edit",text:rule.text,color:rule.color});
    resetAction();info("Saved to this page. Select another element to continue.");
    HE.load(S.page,true).then(()=>refreshCode(false));
  };
  $("#layoutMode").onclick=()=>{running=!running;playing=false;resetAction();stageMode();};
  $("#playStage").onclick=()=>{playing=!playing;resetAction();stageMode();};
  $("#mapAction").onclick=()=>{
    mapping=!mapping;$("#showFuture").hidden=!mapping;
    $("#mapAction").setAttribute("aria-pressed",String(mapping));
    if(!mapping){$("#mirrorBox").hidden=true;mirror.removeAttribute("srcdoc");fitDevice();}
    if(chosen)describe();
  };
  $("#inspectAction").onclick=()=>{
    if(!chosen)return;
    if(hit&&codeOk()){setTab("code");markAction();}
    $("#actionSource").hidden=false;
    $("#actionSource").textContent=hit?hit.snippet:chosen.handler||"No matching source found.";
    if(hit&&!codeOk()&&canEdit()){
      const field=document.createElement("textarea"),save=document.createElement("button");
      const loc=hit,source=S.proj.files[loc.file].text;
      field.value=source.slice(loc.pos,loc.end);field.className="in-t";save.className="btn xs";save.textContent="Save code";
      save.onclick=async()=>{
        const file=S.proj.files[loc.file];
        if(!file||file.text!==source||!canEdit())return info("Select the control again before editing.");
        const next=source.slice(0,loc.pos)+field.value+source.slice(loc.end);
        const project=S.proj;
        file.text=next;
        try{await nativeImport.rebuild(project);}catch(e){file.text=source;return info(e.message);}
        if(project!==S.proj)return;
        HE.pushHistory(loc.file,source,"Code",true);
        S.dirty=true;paintSave();paintUndo();scheduleSave();sessionStarted();loadHtmlPage(S.page);
      };
      $("#actionSource").append(field,save);
    }
    describe();
  };
  $("#goNext").onclick=()=>{
    if(!chosen)return;
    trail.push(chosen.path);
    postRun({cmd:"go"});resetAction();info("Action sent. Select another control or choose Interact.");
  };
  function showMirror(path,paths){
    replay=paths;mirrorPath=path;
    $("#mirrorBox").hidden=false;$("#futureTitle").textContent="Opening…";fitDevice();
    mirror.srcdoc=IABActions.doc(S.proj,path,true);
  }
  $("#showFuture").onclick=()=>{
    if(!chosen)return;
    if(/^(?:https?:|mailto:|tel:|\/\/)/i.test(chosen.href))return info("External destination: "+chosen.href);
    showMirror(S.page,trail.concat(chosen.path));
  };
  window.addEventListener("message",e=>{
    const mini=e.source===mirror.contentWindow;
    if(!isHtml()||(!mini&&e.source!==runFrame.contentWindow)||!e.data)return;
    const d=e.data;
    if(mini&&$("#mirrorBox").hidden)return;
    if(d.type==="iab-page"&&typeof d.page==="string"&&HP.isPage(d.page)&&Object.hasOwn(S.proj.files,d.page)){
      if(mini)showMirror(d.page,[]);
      else{flushCode();CV.file=null;loadHtmlPage(d.page).then(()=>refreshCode(true));}
      return;
    }
    if(mini){
      if(d.stage==="ready")mirror.contentWindow.postMessage({cmd:"replay",paths:replay},"*");
      if(d.stage==="replayed")$("#futureTitle").textContent=mirrorPath===S.page?(String(d.title||"Action preview").slice(0,50)):mirrorPath;
      if(d.stage==="miss"||d.stage==="failure")$("#futureTitle").textContent="Cannot replay";
      return;
    }
    if(d.stage==="followed"&&playing&&typeof d.path==="string"&&trail.length<40)trail.push(d.path);
    if(d.stage==="select"&&running&&!playing)selectAction(d);
    if(d.stage==="failure")info("Preview: "+String(d.message).slice(0,160));
    if(d.stage==="miss")info("The screen changed. Select the control again.");
    if(d.stage==="ready")postRun({cmd:"play",on:playing});
  });
  function fitDevice(){
    const wrap=$("#webWrap"),dev=$("#webDev");
    if(!wrap.clientWidth||wrap.hidden)return;
    const mini=!$("#mirrorBox").hidden, gap=mini?12:0;
    const space=wrap.clientWidth-gap;
    const avail=mini?Math.floor(space*.64):space;
    const height=Math.max(340,wrap.clientHeight);
    const border=H.device==="desktop"?0:20;
    const width=DEVICES[H.device]||Math.max(avail,1180); // "Computer" keeps a computer's width and scales down
    const h=H.device==="phone"?844:H.device==="tablet"?1080:Math.round(height*Math.max(1,width/avail));
    function size(box,frames,k,b){
      box.style.width=(width*k+b)+"px";box.style.height=(h*k+b)+"px";
      frames.forEach(f=>{
        f.style.width=width+"px";f.style.height=h+"px";
        f.style.transform="scale("+k+")";f.dataset.scale=k.toFixed(4);
      });
    }
    size(dev,[$("#hcanvas"),runFrame],Math.max(.05,Math.min(1,(avail-border)/width,(height-border)/h)),border);
    if(mini)size($("#mirrorView"),[mirror],Math.min((space-avail)/width,(height-42)/h,.55),0);
  }
  if (typeof ResizeObserver === "function") { var devRO = new ResizeObserver(function () { if (!$("#webWrap").hidden) fitDevice(); }); devRO.observe($("#webWrap")); }
  function paintDevice() {
    var w = DEVICES[H.device] || 0, dev = $("#webDev");
    dev.classList.toggle("framed", !!w);
    fitDevice();
    $$("[data-dev]").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-dev") === H.device); b.setAttribute("aria-pressed", b.getAttribute("data-dev") === H.device); });
  }
  $$("[data-dev]").forEach(function (b) { b.onclick = function () { H.device = b.getAttribute("data-dev"); lsSet(WEBSITE_MODE ? "iab.website.hdevice" : "iab.hdevice", H.device); paintDevice(); if (HE) setTimeout(function () { HE.paint(); }, 60); }; });
  $$("[data-mode]").forEach(function (b) {
    b.onclick = function () {
      if(running)$("#layoutMode").click();var m = b.getAttribute("data-mode"); if (HE) HE.setMode(m);
      $$("[data-mode]").forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); });
      toast(m === "free" ? "Free move: drag anything to any spot. Arrow keys nudge it." : "In order: drag things to a new place between the others.");
    };
  });
  function startHtmlEditor() {
    running=true;
    if (HE) HE.destroy();
    H.info = null; H.codeFile = null;
    HE = IABuilderHtmlEditor.create($("#hcanvas"), {
      project: function () { return S.proj; },
      onChange: function (path, html) {
        if (!S.proj || !S.proj.files[path] || !canEdit()) return;
        S.proj.files[path] = { type: "text/html", text: html };
        var pg = S.proj.pages.filter(function (x) { return x.id === path; })[0];
        S.dirty = true; S.saveErr = ""; paintUndo(); paintSave(); scheduleSave(); sessionStarted();
        if (pg && S.tab === "pages") renderPanel();
        loadStage();syncCode();
      },
      onSelect: function (info) { H.info = info; if (S.tab === "edit") renderPanel(); else if (info && canEdit() && S.tab !== "add" && S.tab !== "code") setTab("edit"); syncCode(); },
      onHistory: function () { paintUndo(); if (S.tab === "edit" || S.tab === "code") renderPanel(); syncCode(); },
      onFile: function () { S.dirty = true; S.saveErr = ""; paintSave(); scheduleSave(); sessionStarted(); },
      onInsert: function () { if (canEdit()) setTab("edit"); }
    });
    IABuilderHtmlEditor.current = HE;
    HE.setMode($$("[data-mode].on")[0] ? $$("[data-mode].on")[0].getAttribute("data-mode") : "flow");
    paintDevice();
    return loadHtmlPage(S.page);
  }
  function loadHtmlPage(path) {
    if (!HE || !S.proj.files[path]) return Promise.resolve();
    S.page = path; H.info = null;loadStage();
    paintPageSel();
    return HE.load(path, true).then(function () {
      var d = HE.doc;
      if (!canEdit() && d) d.documentElement.style.pointerEvents = "none";
      paintUndo();
      if (S.tab === "edit" || S.tab==="pages") renderPanel();
    });
  }
  function htmlUndo() { htmlHistory(true); }
  function htmlRedo() { htmlHistory(false); }
  function htmlHistory(back) {
    if (!HE || !canEdit()) return;
    HE.endEdit();
    var st = (back ? HE.undo : HE.redo).slice(-1)[0]; if (!st) return;
    var path = st.path, before = (S.proj.files[path] || {}).text || "";
    if (!(back ? HE.doUndo() : HE.doRedo())) return;
    var after = (S.proj.files[path] || {}).text || "";
    if (!st.file && HE.path !== S.page) { S.page = HE.path; paintPageSel(); }
    if(st.file && S.proj.files["instapped-web.js"]){
      const project=S.proj;
      nativeImport.rebuild(project).then(()=>{if(S.proj===project){loadStage();scheduleSave();}}).catch(e=>codeStatus(e.message,true));
    }else loadStage();
    paintUndo(); renderPanel();
    toast((back ? "Undone: " : "Redone: ") + stepLabel(st));
    (HE.lastLoad || Promise.resolve()).then(function () {
      paintUndo();
      if (!CV.on || !CV.ed) return;
      CV.file = st.file ? path : null; CV.lastSel = null; refreshCode(false);
      var d = DF.lines(before, after);
      if (!d.same) CV.ed.markChange(d.first, d.last, true);
    });
  }

  /* ---------- the code view (desktop browsers only) ----------
     The page's code on the left, where the panel is, with the page on the right. Picking a part on the canvas marks its code; typing in the code
     changes the page right away. Builder apps show the page's data; imported sites show their HTML. */
  var CV = { on: false, ed: null, st: null, timer: 0, typing: false, lastSel: null, file: null, prevTab: "pages" };
  function codeOk() { return !!(window.IABuilderCode && IABuilderCode.allowed()); }
  function paintCodeBtn() { var b = $("#codeBtn"); if (!b) return; b.hidden = !codeOk() || !S.proj; b.classList.toggle("on", !!CV.full); b.setAttribute("aria-pressed", String(!!CV.full)); }
  function codeStatus(t, bad) { var el = $("#cpStatus"); if (el) { el.textContent = t || ""; el.classList.toggle("bad", !!bad); } }
  /* Two sizes: docked on the right of a wide window, always there so each click on the page shows its code;
     or the Code tab, where the code takes the left side in place of the panel. */
  function dockOk() { return codeOk() && canEdit() && window.innerWidth >= 1180 && lsGet("iab.dock", 1) === 1; }
  function setCodeView(on) {
    var was = CV.on, full = !!on && codeOk() && !!S.proj;
    if (full) lsSet("iab.dock", 1);
    CV.full = full; CV.dock = !full && !!S.proj && dockOk(); CV.on = CV.full || CV.dock;
    $("#codePane").hidden = !CV.on; $("#ed").classList.toggle("code-left", CV.full); $("#ed").classList.toggle("code-dock", CV.dock);
    if (CV.on) {
      if (!CV.ed) CV.ed = IABuilderCode.create($("#cpBody"), { label: "Code of this page", onInput: codeInput, onCaret: codeCaret, onCopy: codeCopy, onUndo: function () { undo(); }, onRedo: function () { redo(); } });
      CV.ed.setReadOnly(!canEdit()); if (!was) { CV.lastSel = null; refreshCode(true); }
    }
    paintCodeBtn(); if (S.proj) lsSet("iab.codeview", CV.full ? 1 : 0);
    if(CV.on&&!was&&isHtml()&&hit)markAction();
    setTimeout(function () { if (S.proj && isHtml()) fitDevice(); }, 40);
  }
  window.addEventListener("resize", debounce(function () { if (S.proj && !CV.full && dockOk() !== !!CV.dock) setCodeView(false); }, 150));
  // Code copied out of the code view carries the "made with instApped" mark on free plans.
  function codeCopy(text) {
    if (PRO.on || !CV.st || CV.st.mode === "json") return text;
    if (CV.st.mode === "file" && !/\.(html?|svg)$/i.test(CV.st.path)) return /\.css$/i.test(CV.st.path) ? text.replace(/\s*$/, "") + "\n/* " + MK.TEXT + " \u00b7 https://instapped.com */\n" : /\.js$/i.test(CV.st.path) ? text.replace(/\s*$/, "") + "\n// " + MK.TEXT + " \u00b7 https://instapped.com\n" : text;
    return MK.clip(text);
  }
  function codeLang(path) { return /\.css$/i.test(path) ? "css" : /\.(html?|svg|xml)$/i.test(path) ? "html" : /\.json$/i.test(path) ? "json" : "text"; }
  function paintFileSel() {
    var sel = $("#cpFileSel"), html = isHtml();
    sel.hidden = !html; $("#cpFiles").hidden = !html || !canEdit(); $("#cpFile").hidden = html;
    if (!html) return;
    var pages = S.proj.pages.map(function (p) { return p.id; });
    var others = Object.keys(S.proj.files).filter(function (f) { return S.proj.files[f].text != null && pages.indexOf(f) < 0; }).sort();
    var cur = CV.file || S.page;
    sel.innerHTML = '<optgroup label="Pages">' + S.proj.pages.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === cur ? " selected" : "") + ">" + esc(p.id) + "</option>"; }).join("") + "</optgroup>" +
      (others.length ? '<optgroup label="Styles, scripts and other files">' + others.map(function (f) { return '<option value="' + esc(f) + '"' + (f === cur ? " selected" : "") + ">" + esc(f) + "</option>"; }).join("") + "</optgroup>" : "");
  }
  function pageJson(page) {
    var head = "{\n", keys = Object.keys(page).filter(function (k) { return k !== "blocks"; }), ranges = {};
    keys.forEach(function (k) { head += "  " + JSON.stringify(k) + ": " + JSON.stringify(page[k]) + ",\n"; });
    var text = head + '  "blocks": [\n';
    (page.blocks || []).forEach(function (bl, i) {
      var t = JSON.stringify(bl, null, 2).split("\n").map(function (l) { return "    " + l; }).join("\n");
      ranges[bl.id] = [text.length + 4, text.length + t.length];
      text += t + (i < page.blocks.length - 1 ? ",\n" : "\n");
    });
    return { text: text + "  ]\n}\n", ranges: ranges };
  }
  function refreshCode(scroll) {
    if (!CV.on || !CV.ed || !S.proj) return;
    if (isHtml() && CV.file && (!S.proj.files[CV.file] || S.proj.files[CV.file].text == null || HP.isPage(CV.file))) CV.file = null;
    if (isHtml() && CV.file) {
      var ft = S.proj.files[CV.file].text;
      CV.st = { mode: "file", path: CV.file, text: ft, range: null };
      CV.ed.setLang(codeLang(CV.file)); CV.ed.setText(ft, !scroll); CV.ed.setRange(null, false);
      paintFileSel();
      $("#cpHint").textContent = "Your changes to " + CV.file + " show on the page when you pause typing. Click a part of the page to go back to its code.";
    } else if (isHtml()) {
      var text = HE && HE.base ? HE.base : (S.proj.files[S.page] || {}).text || "";
      var r = HE && HE.sel && HE.doc && HE.sel !== HE.doc.body ? HE.locate(HE.sel) : null;
      CV.st = { mode: "html", text: text, range: r };
      CV.ed.setLang("html"); CV.ed.setText(text, !scroll); CV.ed.setRange(r, !!(scroll && r));
      paintFileSel(); $("#cpHtml").hidden = true;
      $("#cpHint").textContent = r ? "The marked code is the part you picked. Type in it and the page changes as you go." : "Click a part of the page to find its code. Type anywhere and the page updates when you pause.";
    } else {
      var pg = curPage(), pj = pageJson(pg), rr = S.sel && pj.ranges[S.sel] || null;
      CV.st = { mode: "json", text: pj.text, ranges: pj.ranges, range: rr };
      CV.ed.setLang("json"); CV.ed.setText(pj.text, !scroll); var pr = partRange(pj.text, rr);
      CV.ed.setRange(rr, !!(scroll && rr), pr);
      paintFileSel(); $("#cpFile").textContent = pg.title + " page";
      $("#cpHtml").hidden = !canEdit();
      $("#cpHint").textContent = pr ? "The bright line is what you clicked. Change it here and the app updates when you pause." : rr ? "The marked code is the block you picked. Change a value and the app updates when you pause." : "Click a block on the phone to find its code. Each block's settings are listed under blocks.";
    }
    codeStatus("");
  }
  function syncCode() {
    if (!CV.on || CV.typing || !CV.ed) return;
    var key = isHtml() ? (HE && HE.sel) : S.page + "|" + S.sel + "|" + (S.part && S.part.block === S.sel ? S.part.at : "");
    var moved = key !== CV.lastSel;
    if (moved && CV.file) { if (!(HE && HE.sel && HE.sel !== HE.doc.body)) { CV.lastSel = key; return refreshCode(false); } CV.file = null; }
    // A new pick on the canvas always shows its code; other changes wait while someone types in the code.
    if (CV.ed.focused() && !moved) return;
    if (moved) { if (isHtml()) { clearTimeout(CV.timer); CV.pend = null; } else flushCode(); if (CV.ed.focused()) CV.ed.ta.blur(); }
    CV.lastSel = key;
    refreshCode(moved);
  }
  function codeLater(fn, ms) { clearTimeout(CV.timer); CV.pend = fn; CV.timer = setTimeout(function () { var f = CV.pend; CV.pend = null; if (f) f(); }, ms); }
  function flushCode() { if (!CV.pend) return; clearTimeout(CV.timer); var f = CV.pend; CV.pend = null; try { f(); } catch (e) {} }
  function codeInput(text, how) {
    clearTimeout(CV.timer); CV.pend = null;
    var quick = how && how.paste; // pasted code shows right away

    if (!canEdit() || !CV.st) return;
    codeStatus("Typing\u2026");
    var st = CV.st;
    if (st.mode === "file") {
      st.text = text;
      codeLater(function () {
        var path = st.path; if (!S.proj.files[path] || S.proj.files[path].text === text) { codeStatus(""); return; }
        if (HE) HE.pushHistory(path, S.proj.files[path].text, "Code", true);
        S.proj.files[path] = { type: S.proj.files[path].type, text: text };
        S.dirty = true; S.saveErr = ""; paintSave(); paintUndo(); scheduleSave(); sessionStarted();
        if (!HE) { codeStatus("Saved"); return; }
        CV.typing = true;
        const current=S.proj;
        nativeImport.rebuild(current).then(()=>{
          if(S.proj!==current)return;
          scheduleSave();loadStage();
          return HE.load(S.page,true).then(()=>{CV.typing=false;codeStatus("Updated");});
        }).catch(e=>{CV.typing=false;codeStatus(e.message,true);});
      }, quick ? 60 : 600);
      return;
    }
    if (st.mode === "html") {
      var r = st.range;
      if (r && HE && HE.sel) {
        var pre = st.text.slice(0, r[0]), suf = st.text.slice(r[1]);
        if (text.slice(0, r[0]) === pre && text.length >= pre.length + suf.length && text.slice(text.length - suf.length) === suf) {
          var nr = [r[0], text.length - suf.length], frag = text.slice(nr[0], nr[1]);
          st.text = text; st.range = nr; CV.ed.setRange(nr, false);
          codeLater(function () {
            if (!frag.trim()) { codeStatus("Waiting for code", true); return; }
            CV.typing = true; var ok = false;
            try { ok = HE.replaceHtml(frag); } finally { CV.typing = false; }
            CV.lastSel = HE && HE.sel; codeStatus(ok ? "Updated" : "Waiting for valid code", !ok);
          }, quick ? 30 : 300);
          return;
        }
      }
      st.text = text; st.range = null; CV.ed.setRange(null, false);
      codeLater(function () {
        if (!HE || text === HE.base) { codeStatus(""); return; }
        HE.pushHistory(S.page, HE.base, "HTML", false);
        var path = S.page;
        CV.typing = true;
        S.proj.files[path] = { type: S.proj.files[path].type, text: text };
        var pg = S.proj.pages.filter(function (p) { return p.id === path; })[0]; if (pg) pg.title = HP.titleOf(text, pg.title);
        S.dirty = true; S.saveErr = ""; paintSave(); scheduleSave(); sessionStarted();
        loadStage();HE.load(path, true).then(function () { CV.typing = false; CV.lastSel = null; paintUndo(); codeStatus("Updated"); });
      }, quick ? 60 : 700);
      return;
    }
    codeLater(function () {
      var obj;
      try { obj = JSON.parse(text); } catch (e) { codeStatus("Waiting for valid code: " + String(e.message || e).slice(0, 70), true); return; }
      if (!obj || typeof obj !== "object" || !Array.isArray(obj.blocks)) { codeStatus("The page needs a \u201cblocks\u201d list", true); return; }
      var pid = S.page, test = JSON.parse(JSON.stringify(S.proj)), idx = -1;
      test.pages.forEach(function (p, i) { if (p.id === pid) idx = i; });
      if (idx < 0) return;
      obj.id = pid; test.pages[idx] = obj;
      var n;
      try { n = norm(test); } catch (e) { codeStatus("That code can't be used: " + String(e.message || e).slice(0, 70), true); return; }
      CV.typing = true;
      try { mutate(function () { S.proj.pages = n.pages; fixSelection(); }, "code"); } finally { CV.typing = false; }
      var pj = pageJson(curPage());
      if (pj.text === text) { st.text = text; st.ranges = pj.ranges; st.range = S.sel && pj.ranges[S.sel] || null; CV.ed.setRange(st.range, false, partRange(pj.text, st.range)); }
      else { st.text = text; st.ranges = null; st.range = null; CV.ed.setRange(null, false); }
      codeStatus("Updated");
    }, quick ? 40 : 450);
  }
  function codeCaret(pos) {
    var st = CV.st;
    if (!st || st.mode !== "json" || !st.ranges || CV.ed.getText() !== st.text) return;
    var hit = null; Object.keys(st.ranges).forEach(function (id) { var r = st.ranges[id]; if (pos >= r[0] && pos <= r[1]) hit = id; });
    if (hit && hit !== S.sel) { S.sel = hit; S.part = null; CV.lastSel = S.page + "|" + hit + "|"; st.range = st.ranges[hit]; CV.ed.setRange(st.range, false); renderCanvas(); if (S.tab === "edit") renderPanel(); }
  }
  window.__iabCode = function () { return { on: CV.on, typing: CV.typing, focused: CV.ed && CV.ed.focused(), sel: HE && HE.sel && HE.sel.outerHTML.slice(0, 60), last: CV.lastSel && CV.lastSel.outerHTML ? CV.lastSel.outerHTML.slice(0, 60) : String(CV.lastSel), range: CV.st && CV.st.range, tab: S.tab }; };
  /* Behind the code: while the Code tab is open the code fills the left side, so the panel stays empty. */
  function panelCodeBehind(el) { el.innerHTML = ""; }
  function makeHtmlCopy() {
    ask("Make an HTML copy?", "<p>This makes a new project with the HTML and CSS of every page of \u201c" + esc(S.proj.name) + "\u201d. Interactive parts like to-do lists, quizzes and timers become plain HTML. This app stays as it is.</p>", [["Cancel"], ["Make the copy", "primary", function () {
      var copy;
      try { copy = templateToHtml(S.proj); } catch (e) { toast("Couldn't make the HTML copy: " + (e.message || e)); return; }
      copy.id = C.rid("prj_"); copy.name = (S.proj.name + " (HTML)").slice(0, 80); copy.app = JSON.parse(JSON.stringify(S.proj.app)); copy.app.lastBuiltCode = 0;
      flushSave();
      createProject(copy).then(function () { toast("HTML copy ready. Click any part to see its code."); });
    }]]);
  }
  function templateToHtml(p) {
    var doc = document;
    var data = C.appData(p);
    var fileOf = function (id, i) { return i === 0 ? "index.html" : String(id).replace(/[^A-Za-z0-9_-]+/g, "-").toLowerCase() + ".html"; };
    var map = {}; data.pages.forEach(function (pg, i) { map[pg.id] = fileOf(pg.id, i); });
    var files = { "css/app.css": { type: "text/css", text: R.css(data) } }, pages = [];
    var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
    data.pages.forEach(function (pg) {
      var host = doc.createElement("div"); host.style.cssText = "position:absolute;left:-99999px;top:0;width:390px"; doc.body.appendChild(host);
      var mount = doc.createElement("div"); mount.id = "ia-root"; host.appendChild(mount);
      var app = R.render(mount, data, { editing: false, noHash: true, page: pg.id });
      Array.prototype.forEach.call(mount.querySelectorAll("a[href^='#/']"), function (a) { var id = decodeURIComponent(a.getAttribute("href").slice(2)); if (map[id]) a.setAttribute("href", map[id]); });
      Array.prototype.forEach.call(mount.querySelectorAll(".ia-toast"), function (n) { n.remove(); });
      var body = mount.outerHTML;
      try { if (app && app.destroy) app.destroy(); } catch (e) {}
      host.remove();
      var html = "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>" + esc(pg.title) + "</title>\n<link rel=\"stylesheet\" href=\"css/app.css\">\n</head>\n<body>\n" + body + "\n</body>\n</html>\n";
      files[map[pg.id]] = { type: "text/html", text: html };
      pages.push({ id: map[pg.id], title: pg.title });
    });
    return HP.normalize({ kind: "html", name: p.name, app: p.app, theme: p.theme, files: files, pages: pages, main: "index.html" });
  }

  $("#codeBtn").onclick = function () { setTab(CV.full ? (CV.prevTab || "pages") : "code"); };
  $("#cpClose").onclick = function () { if (CV.dock) { lsSet("iab.dock", 0); setCodeView(false); toast("Code hidden. Open it again with Code view."); return; } lsSet("iab.dock", 0); setTab(CV.prevTab && CV.prevTab !== "code" ? CV.prevTab : "pages"); };
  $("#cpFileSel").onchange = function () {
    var v = this.value;
    if (HP.isPage(v)) { CV.file = null; if (v !== S.page) loadHtmlPage(v).then(function () { refreshCode(true); }); else refreshCode(true); }
    else { CV.file = v; CV.lastSel = HE && HE.sel; refreshCode(true); }
  };
  $("#cpFiles").onclick = function () { filesDialog(); };
  $("#cpHtml").onclick = function () { makeHtmlCopy(); };

  /* ---------- instApped Pro in the builder ----------
     Pro is the same license as builds: a key checked by the build service. Pro unlocks the bonus templates,
     the Pro pieces for imported sites and the Pro guides in Help. */
  var PRO = { on: false, checked: false };
  function refreshPro() {
    return checkPlan().then(function (pl) {
      var on = !!(pl && pl.plan && pl.plan !== "free");
      var was = PRO.on; PRO.on = on; PRO.checked = true;
      if (was !== on) {
        if (!$("#v-templates").hidden) renderTemplates();
        if (S.proj && S.tab === "add") renderPanel();
        if (window.IABuilderHelp) IABuilderHelp.refresh();
      }
      return on;
    });
  }
  function proGate(what, then) {
    ask("Part of instApped Pro", "<p>" + esc(what) + " Add your instApped Pro license key to unlock it, along with bonus templates, Pro pieces and Pro guides.</p>" +
      '<div class="fld"><label for="pgKey">License key</label><input class="in-t" id="pgKey" value="' + esc(licenseKey()) + '" spellcheck="false" autocomplete="off" placeholder="Your license or promo key"></div>' +
      '<p class="note">No key yet? See <a href="/#plans" target="_blank" rel="noopener">instApped plans</a>. Free features keep working either way.</p>',
      [["Not now"], ["Unlock", "primary", function () {
        var v = $("#pgKey").value.trim(); if (!v) { toast("Enter your license key."); return false; }
        localStorage.setItem(LICENSE_KEY, v); B.plan = null;
        refreshPro().then(function (on) { toast(on ? "Pro is on. Enjoy the extras." : "That key isn't a Pro license."); if (on && then) then(); });
      }]]);
  }

  /* Ready-made pieces people can drag onto their page. Inline styles, so they look right on any site. */
  var FONT = "font-family:inherit;";
  function pal() { return { a: (S.proj && S.proj.theme && S.proj.theme.primary) || "#3157D5", b: (S.proj && S.proj.theme && S.proj.theme.accent) || "#F2A93B" }; }
  var SNIPS = [
    ["Basics", [
      ["heading", "Heading", "type", function () { return '<h2 style="' + FONT + 'margin:24px 16px 8px;font-size:28px;line-height:1.2">Your heading</h2>'; }],
      ["text", "Text", "text", function () { return '<p style="margin:8px 16px;font-size:16px;line-height:1.6">Write something here. Double-click to type over it.</p>'; }],
      ["button", "Button", "pointer", function (c) { return '<a href="#" style="display:inline-block;margin:10px 16px;padding:12px 22px;border-radius:12px;background:' + c.a + ';color:#fff;font-weight:600;text-decoration:none;' + FONT + '">Tap me</a>'; }],
      ["link", "Link", "link", function (c) { return '<a href="#" style="color:' + c.a + ';margin:0 16px;font-weight:600">A link</a>'; }],
      ["picture", "Picture", "image", function (c) { return '<img src="' + SMP.pic("photo", [c.a, c.b, "#fff"]) + '" alt="Picture" style="display:block;width:calc(100% - 32px);max-width:720px;margin:12px 16px;border-radius:14px;aspect-ratio:4/3;object-fit:cover">'; }],
      ["divider", "Divider", "minus", function () { return '<hr style="border:0;border-top:1px solid rgba(0,0,0,.12);margin:20px 16px">'; }],
      ["spacer", "Space", "move", function () { return '<div style="height:40px" aria-hidden="true"></div>'; }],
      ["list", "List", "list", function () { return '<ul style="margin:8px 16px;padding-left:22px;line-height:1.8"><li>First thing</li><li>Second thing</li><li>Third thing</li></ul>'; }]
    ]],
    ["Layout", [
      ["section", "Section", "layout", function () { return '<section style="padding:32px 16px;background:rgba(0,0,0,.035);border-radius:16px;margin:16px"><h2 style="margin:0 0 8px;' + FONT + '">New section</h2><p style="margin:0">Add anything to this section.</p></section>'; }],
      ["cols2", "Two columns", "columns", function () { return '<div style="display:flex;flex-wrap:wrap;gap:16px;margin:16px"><div style="flex:1 1 220px;padding:16px;border-radius:14px;background:rgba(0,0,0,.04)"><h3 style="margin:0 0 6px">Left</h3><p style="margin:0">Text for the first column.</p></div><div style="flex:1 1 220px;padding:16px;border-radius:14px;background:rgba(0,0,0,.04)"><h3 style="margin:0 0 6px">Right</h3><p style="margin:0">Text for the second column.</p></div></div>'; }],
      ["cols3", "Three columns", "grid", function () { var c = '<div style="flex:1 1 160px;padding:16px;border-radius:14px;background:rgba(0,0,0,.04);text-align:center"><b style="display:block;font-size:22px">10+</b><span>Something</span></div>'; return '<div style="display:flex;flex-wrap:wrap;gap:12px;margin:16px">' + c + c + c + "</div>"; }],
      ["card", "Card", "card", function (c) { return '<div style="margin:16px;border-radius:16px;overflow:hidden;background:#fff;color:#1b1f2a;box-shadow:0 8px 24px rgba(0,0,0,.1);max-width:420px"><img src="' + SMP.pic("product", [c.a, c.b, "#fff"]) + '" alt="" style="display:block;width:100%;aspect-ratio:16/9;object-fit:cover"><div style="padding:14px 16px 16px"><h3 style="margin:0 0 4px">Card title</h3><p style="margin:0 0 12px;color:#5b6170">A short description.</p><a href="#" style="display:inline-block;padding:9px 16px;border-radius:10px;background:' + c.a + ';color:#fff;text-decoration:none;font-weight:600">Learn more</a></div></div>'; }],
      ["hero", "Big banner", "star", function (c) { return '<section style="margin:0;padding:56px 20px;text-align:center;color:#fff;background:linear-gradient(135deg,' + c.a + ',' + SMP.shade(c.a, -0.35) + ')"><h1 style="margin:0 0 10px;font-size:34px;line-height:1.15;' + FONT + '">A bold headline</h1><p style="margin:0 auto 20px;max-width:520px;opacity:.9">One sentence about what you offer.</p><a href="#" style="display:inline-block;padding:13px 24px;border-radius:12px;background:' + c.b + ';color:#1b1405;font-weight:700;text-decoration:none">Get started</a></section>'; }]
    ]],
    ["Features", [
      ["form", "Contact form", "mail", function (c) { return '<form style="margin:16px;display:flex;flex-direction:column;gap:10px;max-width:460px" onsubmit="event.preventDefault();this.innerHTML=\'<p>Thanks! We\\\'ll get back to you.</p>\'"><label style="font-weight:600">Name<input name="name" required style="display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:10px;border:1px solid #ccd;border-radius:10px;font:inherit"></label><label style="font-weight:600">Email<input name="email" type="email" required style="display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:10px;border:1px solid #ccd;border-radius:10px;font:inherit"></label><label style="font-weight:600">Message<textarea name="message" rows="4" style="display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:10px;border:1px solid #ccd;border-radius:10px;font:inherit"></textarea></label><button type="submit" style="padding:12px;border:0;border-radius:12px;background:' + c.a + ';color:#fff;font:600 16px inherit;cursor:pointer">Send</button></form>'; }],
      ["faq", "Questions (FAQ)", "help", function () { var q = function (a, b) { return '<details style="border:1px solid rgba(0,0,0,.12);border-radius:12px;padding:12px 14px;margin:8px 0"><summary style="font-weight:600;cursor:pointer">' + a + '</summary><p style="margin:8px 0 0">' + b + "</p></details>"; }; return '<div style="margin:16px">' + q("What are your opening hours?", "Monday to Saturday, 9 AM to 6 PM.") + q("Do you deliver?", "Yes, within the city.") + "</div>"; }],
      ["gallery", "Gallery", "image", function (c) { var k = ["photo", "nature", "city", "people", "food", "travel"]; return '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px;margin:16px">' + k.map(function (x, i) { return '<img src="' + SMP.pic(x, i) + '" alt="" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:12px;display:block">'; }).join("") + "</div>"; }],
      ["slider", "Picture slider", "layers", function () { var k = ["travel", "nature", "city", "food"]; return '<div style="display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;margin:16px;padding-bottom:6px">' + k.map(function (x, i) { return '<img src="' + SMP.pic(x, i + 2) + '" alt="" style="flex:0 0 85%;max-width:560px;aspect-ratio:16/10;object-fit:cover;border-radius:14px;scroll-snap-align:center">'; }).join("") + "</div>"; }],
      ["video", "Video (YouTube)", "play", function () { return '<div style="margin:16px;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#000"><iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ" title="Video" style="width:100%;height:100%;border:0" allow="accelerometer;encrypted-media;picture-in-picture" allowfullscreen loading="lazy"></iframe></div>'; }],
      ["map", "Map", "map", function () { return '<div style="margin:16px;aspect-ratio:4/3;border-radius:14px;overflow:hidden"><iframe src="https://maps.google.com/maps?q=Manila&output=embed" title="Map" style="width:100%;height:100%;border:0" loading="lazy"></iframe></div>'; }],
      ["prices", "Price list", "tag", function () { var r = function (a, b) { return '<div style="display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid rgba(0,0,0,.08)"><span>' + a + '</span><b>' + b + "</b></div>"; }; return '<div style="margin:16px;max-width:520px">' + r("Basic", "₱499") + r("Standard", "₱899") + r("Premium", "₱1,499") + "</div>"; }],
      ["quote", "Review", "quote", function (c) { return '<figure style="margin:16px;padding:18px;border-left:4px solid ' + c.b + ';background:rgba(0,0,0,.035);border-radius:12px"><blockquote style="margin:0;font-size:17px;font-style:italic">“Great service, and fast. I recommend them to everyone.”</blockquote><figcaption style="margin-top:8px;font-weight:600">Maria, customer</figcaption></figure>'; }],
      ["countdown", "Countdown", "clock", function (c) { var when = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10); return '<div class="iab-countdown" data-until="' + when + 'T09:00:00" style="margin:16px;padding:18px;border-radius:14px;background:' + c.a + ';color:#fff;text-align:center;' + FONT + '"><div style="opacity:.85;font-size:14px">Starts in</div><div data-cd style="font-size:30px;font-weight:700;letter-spacing:.02em">14 days</div><script>(function(){var s=document.currentScript,b=s.parentNode,o=b.querySelector("[data-cd]");function t(){var d=new Date(b.getAttribute("data-until"))-new Date();if(d<=0){o.textContent="Now";return}var D=Math.floor(d/864e5),h=Math.floor(d%864e5/36e5),m=Math.floor(d%36e5/6e4),x=Math.floor(d%6e4/1e3);o.textContent=D+"d "+h+"h "+m+"m "+x+"s"}t();setInterval(t,1000)})();<\/script></div>'; }],
      ["nav", "Top menu", "menu", function (c) { return '<nav style="display:flex;align-items:center;gap:16px;padding:14px 16px;background:#fff;color:#1b1f2a;box-shadow:0 1px 0 rgba(0,0,0,.08);flex-wrap:wrap"><b style="margin-right:auto;font-size:18px">Brand</b><a href="#" style="color:inherit;text-decoration:none">Home</a><a href="#" style="color:inherit;text-decoration:none">About</a><a href="#" style="color:' + c.a + ';font-weight:600;text-decoration:none">Contact</a></nav>'; }],
      ["footer", "Footer", "layout", function () { return '<footer style="margin-top:32px;padding:24px 16px;text-align:center;font-size:14px;opacity:.75;border-top:1px solid rgba(0,0,0,.1)">© ' + new Date().getFullYear() + ' Your name. All rights reserved.</footer>'; }],
      ["top", "Back to top", "up", function (c) { return '<a href="#" style="position:fixed;right:16px;bottom:16px;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:' + c.a + ';color:#fff;text-decoration:none;font-size:22px;box-shadow:0 6px 18px rgba(0,0,0,.2);z-index:50" aria-label="Back to top">↑</a>'; }]
    ]],
    ["Contact buttons", [
      ["call", "Call", "phone", function (c) { return btnStyle(c.a, "tel:+639000000000", "Call us"); }],
      ["whatsapp", "WhatsApp", "chat", function () { return btnStyle("#25D366", "https://wa.me/639000000000", "Chat on WhatsApp"); }],
      ["messenger", "Messenger", "chat", function () { return btnStyle("#0866FF", "https://m.me/yourpage", "Message us"); }],
      ["email", "Email", "mail", function (c) { return btnStyle(c.a, "mailto:hello@example.com", "Email us"); }],
      ["sms", "Text message", "chat", function (c) { return btnStyle(c.a, "sms:+639000000000", "Send a text"); }],
      ["directions", "Directions", "map", function (c) { return btnStyle(c.a, "https://maps.google.com/?q=Manila", "Get directions"); }]
    ]],
    ["Pro pieces", [
      ["p-pricing", "Price plans", "tag", function (c) { var card = function (n, p, f, hot) { return '<div style="flex:1 1 200px;border-radius:16px;padding:20px;background:' + (hot ? c.a : "#fff") + ";color:" + (hot ? "#fff" : "#1a1a1a") + ';box-shadow:0 10px 30px -18px rgba(0,0,0,.35);border:1px solid rgba(0,0,0,.06)"><div style="font-weight:700;font-size:15px;opacity:.85">' + n + '</div><div style="font-size:32px;font-weight:800;margin:8px 0">' + p + '</div><ul style="margin:0 0 14px;padding-left:18px;line-height:1.8;font-size:14px">' + f.map(function (x) { return "<li>" + x + "</li>"; }).join("") + '</ul><a href="#" style="display:block;text-align:center;padding:11px;border-radius:10px;font-weight:700;text-decoration:none;background:' + (hot ? "#fff" : c.a) + ";color:" + (hot ? c.a : "#fff") + '">Choose</a></div>'; }; return '<section style="' + FONT + 'margin:20px 16px;display:flex;flex-wrap:wrap;gap:14px">' + card("Basic", "₱499", ["1 user", "Email help"]) + card("Plus", "₱899", ["5 users", "Priority help", "Reports"], true) + card("Team", "₱1,499", ["20 users", "Phone help", "Everything in Plus"]) + "</section>"; }, true],
      ["p-reviews", "Reviews", "quote", function (c) { var r = function (n, t) { return '<figure style="margin:0;flex:0 0 78%;scroll-snap-align:start;background:#fff;border-radius:16px;padding:18px;box-shadow:0 8px 24px -16px rgba(0,0,0,.35)"><div style="color:' + c.b + ';letter-spacing:2px">★★★★★</div><blockquote style="margin:8px 0;font-size:15px;line-height:1.6">' + t + '</blockquote><figcaption style="font-weight:700;font-size:14px">' + n + "</figcaption></figure>"; }; return '<section style="' + FONT + 'margin:20px 0"><h2 style="margin:0 16px 10px;font-size:22px">What people say</h2><div style="display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;padding:4px 16px 14px">' + r("Ana", "Fast, friendly and easy to book. I tell all my friends.") + r("Marco", "The best service in town. Worth every peso.") + r("Joy", "I use this every week. It just works.") + "</div></section>"; }, true],
      ["p-slider", "Picture slider", "layers", function (c) { var s = function (t, g) { return '<div style="flex:0 0 100%;scroll-snap-align:center;height:200px;border-radius:16px;display:flex;align-items:flex-end;padding:16px;color:#fff;font-weight:800;font-size:20px;background:' + g + '">' + t + "</div>"; }; return '<section style="' + FONT + 'margin:16px"><div style="display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;border-radius:16px">' + s("New arrivals", "linear-gradient(135deg," + c.a + "," + c.b + ")") + s("Weekend sale", "linear-gradient(135deg," + c.b + ",#222)") + s("Free delivery", "linear-gradient(135deg,#222," + c.a + ")") + '</div><p style="margin:6px 0 0;font-size:12px;opacity:.6;text-align:center">Swipe to see more. Click a slide and use Change picture to use your photos.</p></section>'; }, true],
      ["p-team", "Team cards", "users", function (c) { var m = function (n, r, g) { return '<div style="text-align:center;background:#fff;border-radius:16px;padding:16px 10px;box-shadow:0 8px 22px -16px rgba(0,0,0,.35)"><div style="width:64px;height:64px;margin:0 auto 8px;border-radius:50%;background:' + g + '"></div><div style="font-weight:700">' + n + '</div><div style="font-size:13px;opacity:.7">' + r + "</div></div>"; }; return '<section style="' + FONT + 'margin:20px 16px"><h2 style="margin:0 0 10px;font-size:22px">Meet the team</h2><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px">' + m("Ana Cruz", "Founder", "linear-gradient(135deg," + c.a + "," + c.b + ")") + m("Marco Lim", "Head chef", "linear-gradient(135deg," + c.b + ",#222)") + m("Joy Tan", "Customer care", "linear-gradient(135deg,#222," + c.a + ")") + "</div></section>"; }, true],
      ["p-features", "Feature grid", "grid", function (c) { var f = function (i, t, d) { return '<div style="background:#fff;border-radius:14px;padding:16px;box-shadow:0 8px 22px -16px rgba(0,0,0,.35)"><div style="width:38px;height:38px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:20px;background:' + c.a + '22;color:' + c.a + '">' + i + '</div><div style="font-weight:700;margin:10px 0 4px">' + t + '</div><div style="font-size:14px;opacity:.75;line-height:1.5">' + d + "</div></div>"; }; return '<section style="' + FONT + 'margin:20px 16px;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px">' + f("⚡", "Fast", "Ready in minutes.") + f("🔒", "Safe", "Your data stays yours.") + f("💬", "Helpful", "Real people answer.") + f("📱", "Mobile", "Made for phones.") + "</section>"; }, true],
      ["p-stats", "Big numbers", "chart", function (c) { var n = function (v, l) { return '<div style="flex:1;text-align:center"><div style="font-size:30px;font-weight:800;color:' + c.a + '">' + v + '</div><div style="font-size:13px;opacity:.7">' + l + "</div></div>"; }; return '<section style="' + FONT + 'margin:20px 16px;display:flex;gap:8px;background:#fff;border-radius:16px;padding:18px 8px;box-shadow:0 8px 24px -16px rgba(0,0,0,.35)">' + n("10k+", "Happy customers") + n("4.9", "Rating") + n("24/7", "Support") + "</section>"; }, true],
      ["p-callbar", "Sticky call bar", "phone", function (c) { return '<div style="' + FONT + 'position:sticky;bottom:0;z-index:5;display:flex;gap:8px;padding:10px 12px;background:rgba(255,255,255,.95);box-shadow:0 -6px 20px -12px rgba(0,0,0,.4)"><a href="tel:+639000000000" style="flex:1;text-align:center;padding:12px;border-radius:12px;background:' + c.a + ';color:#fff;font-weight:700;text-decoration:none">Call</a><a href="https://wa.me/639000000000" style="flex:1;text-align:center;padding:12px;border-radius:12px;background:#25D366;color:#fff;font-weight:700;text-decoration:none">WhatsApp</a></div>'; }, true],
      ["p-newsletter", "Sign-up box", "mail", function (c) { return '<form onsubmit="return false" style="' + FONT + 'margin:20px 16px;padding:20px;border-radius:16px;background:linear-gradient(135deg,' + c.a + ',' + c.b + ');color:#fff"><div style="font-size:20px;font-weight:800">Get our news</div><p style="margin:6px 0 12px;opacity:.9">Deals and updates, once a month.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><input type="email" placeholder="Your email" style="flex:1 1 180px;padding:12px;border-radius:10px;border:0;font:inherit"><button type="submit" style="padding:12px 18px;border-radius:10px;border:0;background:#fff;color:' + c.a + ';font-weight:800;font:inherit">Sign up</button></div></form>'; }, true]
    ]]
  ];
  function btnStyle(bg, href, label) { return '<a href="' + href + '" style="display:inline-flex;align-items:center;gap:8px;margin:8px 16px;padding:12px 20px;border-radius:999px;background:' + bg + ';color:#fff;font-weight:600;text-decoration:none">' + label + "</a>"; }
  function snip(id) { for (var g = 0; g < SNIPS.length; g++) for (var i = 0; i < SNIPS[g][1].length; i++) if (SNIPS[g][1][i][0] === id) return SNIPS[g][1][i]; return null; }

  /* Panels for imported pages */
  function panelHPages(el) {
    var ro = !canEdit(), files = Object.keys(S.proj.files), assets = files.filter(function (f) { return !HP.isPage(f); });
    var mb = (HP.size(S.proj) / 1048576).toFixed(1);
    el.innerHTML = '<h3>Pages</h3><p class="hint">Pick a page to edit it live. The first page is the one the app opens with.</p><div class="items" id="hpList">' + S.proj.pages.map(function (p, i) {
      return '<div class="it' + (p.id === S.page ? " on" : "") + '" data-pg="' + esc(p.id) + '"><span class="lab" data-a="open">' + ic(p.id === S.proj.main ? "home" : "file2", 18) + "<span>" + esc(p.title) + "</span><small>" + esc(p.id) + "</small></span>" + (ro ? "" : '<button class="iconbtn" data-a="main" aria-label="Open the app on this page" title="Open the app on this page"' + (p.id === S.proj.main ? " disabled" : "") + ">" + ic("home", 16) + '</button><button class="iconbtn" data-a="dup" aria-label="Duplicate page" title="Duplicate">' + ic("copy") + '</button><button class="iconbtn" data-a="del" aria-label="Delete page" title="Delete"' + (S.proj.pages.length > 1 ? "" : " disabled") + ">" + ic("trash", 16) + "</button>") + "</div>";
    }).join("") + "</div>" + (ro ? "" : '<div class="row" style="margin-top:10px;flex-wrap:wrap"><button class="btn sm" type="button" id="hpAdd">' + ic("plus", 16) + ' Add page</button><button class="btn sm ghost" type="button" id="hpFiles">' + ic("upload", 16) + " Add files</button></div>") +
      '<h4>This site</h4><p class="note">' + S.proj.pages.length + " page" + (S.proj.pages.length === 1 ? "" : "s") + ", " + assets.length + " other file" + (assets.length === 1 ? "" : "s") + " (styles, scripts, pictures). " + mb + " MB of 10 MB.</p>" +
      '<div class="callout"><b>How editing works</b>Select a control to change its label or colour. Inspect opens the matching code. Go to next runs that control. Use Interact for normal taps and typing, or Layout to drag static elements. Mapping can replay local actions in a second preview. Form values and server state are not copied.</div>';
    $$("#hpList .it").forEach(function (row) {
      var id = row.getAttribute("data-pg");
      row.onclick = function (e) {
        var a = e.target.closest("[data-a]"); if (!a) return;
        var act = a.getAttribute("data-a");
        if (act === "open") { loadHtmlPage(id); renderPanel(); return; }
        if (act === "main") { mutate(function () { S.proj.main = id; var i = S.proj.pages.findIndex(function (p) { return p.id === id; }); var p = S.proj.pages.splice(i, 1)[0]; S.proj.pages.unshift(p); }); paintPageSel(); renderPanel(); toast("The app opens on this page now"); return; }
        if (act === "dup") { var src = S.proj.pages.filter(function (p) { return p.id === id; })[0]; var path; mutate(function () { path = HP.addPage(S.proj, src.title + " copy", id); }); loadHtmlPage(path); renderPanel(); return; }
        if (act === "del") {
          var pg = S.proj.pages.filter(function (p) { return p.id === id; })[0];
          ask("Delete the page \u201c" + pg.title + "\u201d?", "<p>Links to " + esc(id) + " on other pages will stop working. This can't be undone, but saved versions keep it.</p>", [["Cancel"], ["Delete page", "danger", function () {
            mutate(function () { delete S.proj.files[id]; S.proj.pages = S.proj.pages.filter(function (p) { return p.id !== id; }); if (S.proj.main === id) S.proj.main = S.proj.pages[0].id; });
            loadHtmlPage(S.page === id ? S.proj.main : S.page); renderPanel();
          }]]);
        }
      };
    });
    if (ro) return;
    $("#hpAdd").onclick = function () {
      ask("Add a page", '<div class="fld"><label for="npName">Page name</label><input class="in-t" id="npName" maxlength="40" value="New page"></div><label class="chk"><input type="checkbox" id="npCopy" checked> Start from a copy of \u201c' + esc((S.proj.pages.filter(function (p) { return p.id === S.page; })[0] || {}).title || "") + "\u201d (keeps its look)</label>", [["Cancel"], ["Add page", "primary", function () {
        var name = $("#npName").value.trim() || "New page", copy = $("#npCopy").checked, path;
        mutate(function () { path = HP.addPage(S.proj, name, copy ? S.page : null); });
        if (copy) { var t = S.proj.files[path].text; var doc = new DOMParser().parseFromString(t, "text/html"); var main = doc.querySelector("main") || doc.body; if (main) { main.innerHTML = '\n<h1 style="margin:24px 16px">' + esc(name) + '</h1>\n<p style="margin:8px 16px">Start adding to this page.</p>\n'; } S.proj.files[path].text = (/^\s*<!doctype[^>]*>/i.exec(t) || ["<!DOCTYPE html>"])[0] + "\n" + doc.documentElement.outerHTML; }
        loadHtmlPage(path); renderPanel(); toast("Page added. Link to it from a button: select the button, then pick the page.");
      }]]);
    };
    $("#hpFiles").onclick = function () { addFiles(function () { renderPanel(); }); };
  }
  function addFiles(done, accept) {
    var inp = document.createElement("input"); inp.type = "file"; inp.multiple = true; if (accept) inp.accept = accept;
    inp.onchange = function () {
      var list = Array.prototype.slice.call(inp.files || []); if (!list.length) return;
      Promise.all(list.map(function (f) { return f.arrayBuffer().then(function (b) { return { name: f.name, bytes: new Uint8Array(b) }; }); })).then(function (got) {
        var added = [];
        mutate(function () {
          got.forEach(function (g) {
            var base = HP.cleanPath(g.name.replace(/[^\w.\- ]+/g, "-").replace(/\s+/g, "-")) || "file", path = (HP.isPage(base) || /\.(css|js)$/i.test(base) ? "" : "assets/") + base, n = 2;
            while (S.proj.files[path]) path = path.replace(/(\.[^.]+)?$/, function (x) { return "-" + n + x; }), n++;
            S.proj.files[path] = HP.isText(path) ? { type: HP.mimeOf(path), text: new TextDecoder().decode(g.bytes) } : { type: HP.mimeOf(path), data: HP.dataUrl(path, g.bytes) };
            if (HP.isPage(path)) S.proj.pages.push({ id: path, title: HP.titleOf(S.proj.files[path].text, path) });
            added.push(path);
          });
        });
        if (HP.size(S.proj) > HP.LIMIT) toast("The project is over 10 MB now. Remove or shrink files before you save.");
        else toast(added.length + " file" + (added.length === 1 ? "" : "s") + " added");
        paintPageSel(); if (done) done(added);
      });
    };
    inp.click();
  }
  /** A picture people pick, saved into the project's files (shrunk to a sensible size). */
  function addPicture(cb) {
    pickImage(function (d) {
      var ext = /^data:image\/png/.test(d) ? "png" : "jpg", path = "assets/picture-" + C.rid("").slice(0, 6) + "." + ext;
      S.proj.files[path] = { type: ext === "png" ? "image/png" : "image/jpeg", data: d };
      S.dirty = true; scheduleSave();
      cb(path);
    }, { max: 1600 });
  }
  function panelHAdd(el) {
    el.innerHTML = '<h3>Add to the page</h3><p class="hint">Drag a piece onto the page and drop it where the gold line shows. Or tap it to add it ' + (H.info && !H.info.isBody ? "after the selected part" : "at the end") + ".</p>" +
      '<div class="pal" style="margin-bottom:6px"><button type="button" id="hAddPic">' + ic("upload", 19) + "<span>Your own picture</span></button></div>" +
      SNIPS.map(function (g) { var pro = g[1][0] && g[1][0][4]; return "<h4>" + esc(g[0]) + (pro ? ' <span class="ptag">' + ic(PRO.on ? "crown" : "lock", 12) + (PRO.on ? "Pro" : "Pro, locked") + "</span>" : "") + '</h4><div class="pal' + (pro && !PRO.on ? " locked" : "") + '">' + g[1].map(function (s) { return '<button type="button" class="drag" data-snip="' + s[0] + '" data-label="' + esc(s[1]) + '">' + ic(s[2], 19) + "<span>" + esc(s[1]) + '</span><i class="grip" aria-hidden="true">⋮⋮</i></button>'; }).join("") + "</div>"; }).join("");
    $$("[data-snip]", el).forEach(function (b) {
      b.addEventListener("pointerdown", function (e) {
        if (e.button !== 0 || !HE) return;
        e.preventDefault();
        var s = snip(b.getAttribute("data-snip"));
        if (s[4] && !PRO.on) { proGate("The " + s[1] + " piece is one of the Pro pieces.", function () { renderPanel(); }); return; }
        HE.dragNew(s[3](pal()), e, b);
      });
      b.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); var s = snip(b.getAttribute("data-snip")); if (s[4] && !PRO.on) { proGate("The " + s[1] + " piece is one of the Pro pieces.", function () { renderPanel(); }); return; } HE.insert(s[3](pal())); toast(s[1] + " added"); } });
    });
    $("#hAddPic", el).onclick = function () { addPicture(function (path) { HE.insert('<img src="' + HP.relative(S.page, path) + '" alt="" style="display:block;max-width:100%;margin:12px auto;border-radius:12px">'); toast("Picture added"); }); };
  }
  function toHex(c) {
    var m = /rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)(?:[ ,/]+([\d.]+))?/.exec(c || "");
    if (!m) return /^#[0-9a-f]{6}$/i.test(c || "") ? c : "#000000";
    if (m[4] !== undefined && Number(m[4]) === 0) return null;
    return "#" + [m[1], m[2], m[3]].map(function (x) { return ("0" + Number(x).toString(16)).slice(-2); }).join("");
  }
  function panelHEdit(el) {
    var i = H.info;
    if (!i) { el.innerHTML = '<h3>Edit</h3><p class="hint">Click anything on the page to select it. Its settings show up here.</p><div class="callout"><b>Tips</b>Double-click text to type over it. Press Esc to select the part around it. Delete removes it, Ctrl+D duplicates it, and Ctrl+Z undoes.</div>'; return; }
    var st = i.style, bg = toHex(st.background), tc = toHex(st.color) || "#000000";
    var pages = S.proj.pages.map(function (p) { return '<option value="' + esc(HP.relative(S.page, p.id)) + '">' + esc(p.title) + "</option>"; }).join("");
    var moved = st.position === "relative" && (st.left || st.top);
    el.innerHTML = '<h3>' + esc(i.label) + '</h3><p class="hint crumbs">' + i.chain.map(function (c, k) { return '<button type="button" class="linkbtn" data-crumb="' + k + '">' + esc(c) + "</button>"; }).join(" \u203a ") + "</p>" +
      (i.isBody ? "" : '<div class="row" style="flex-wrap:wrap;margin-bottom:6px"><button class="btn xs" type="button" data-h="up">' + ic("up", 14) + ' Up</button><button class="btn xs" type="button" data-h="down">' + ic("down", 14) + ' Down</button><button class="btn xs" type="button" data-h="dup">' + ic("copy", 14) + ' Duplicate</button><button class="btn xs ghost danger" type="button" data-h="del">' + ic("trash", 14) + " Delete</button></div>") +
      (i.text != null ? '<div class="fld"><label for="hText">Text</label><textarea class="in-t" id="hText" rows="3">' + esc(i.text) + "</textarea></div>" : (i.isBody ? "" : '<p class="note">To change the words, double-click them on the page.</p>')) +
      (i.href != null ? '<div class="fld"><label for="hHref">Link goes to</label><input class="in-t" id="hHref" value="' + esc(i.href) + '" spellcheck="false" placeholder="https://, tel:, mailto: or a page"><div class="row" style="margin-top:6px"><select class="in-t" id="hHrefPage"><option value="">Link to one of your pages…</option>' + pages + '</select></div><label class="chk"><input type="checkbox" id="hBlank"' + (i.target === "_blank" ? " checked" : "") + "> Open in a new window</label></div>" : (/^(button|div|span|img|li|h\d|p)$/.test(i.tag) && !i.isBody ? '<button class="btn xs ghost" type="button" id="hMakeLink">' + ic("link", 14) + " Make it a link</button>" : "")) +
      (i.src != null ? '<h4>Picture</h4><div class="imgf"><span class="th" style="background:var(--surface-2) center/cover no-repeat url(&quot;' + esc(HE.sel.getAttribute("src") || "") + '&quot;)"></span><div><button class="btn xs" type="button" id="hImg">Replace picture</button></div></div><div class="fld" style="margin-top:8px"><label for="hAlt">Description for screen readers</label><input class="in-t" id="hAlt" value="' + esc(i.alt) + '"></div>' : (st.hasBgImage ? '<h4>Background picture</h4><button class="btn xs" type="button" id="hBgImg">Replace background picture</button>' : "")) +
      (i.placeholder != null ? '<div class="fld"><label for="hPh">Hint text</label><input class="in-t" id="hPh" value="' + esc(i.placeholder) + '"></div>' : "") +
      '<h4>Style</h4><div class="colors"><label><input type="color" id="hColor" value="' + esc(tc) + '"> Text colour</label><label><input type="color" id="hBg" value="' + esc(bg || "#ffffff") + '"> Background' + (bg ? "" : " (none)") + "</label></div>" +
      '<div class="fld" style="margin-top:12px"><label for="hSize">Text size <span id="hSizeV">' + Math.round(st.fontSize) + 'px</span></label><input type="range" id="hSize" min="10" max="72" value="' + Math.round(st.fontSize) + '"></div>' +
      '<div class="row" style="flex-wrap:wrap;gap:6px;margin-bottom:12px"><div class="seg sm" role="group" aria-label="Alignment">' + ["left", "center", "right"].map(function (a) { return '<button type="button" data-align="' + a + '" class="' + (st.textAlign === a || (a === "left" && st.textAlign === "start") ? "on" : "") + '">' + a.charAt(0).toUpperCase() + a.slice(1) + "</button>"; }).join("") + '</div><button type="button" class="btn xs' + (Number(st.fontWeight) >= 600 ? " primary" : "") + '" id="hBold"><b>B</b></button><button type="button" class="btn xs' + (st.fontStyle === "italic" ? " primary" : "") + '" id="hItal"><i>I</i></button></div>' +
      '<div class="row"><div class="fld grow"><label for="hPad">Inside space</label><input type="range" id="hPad" min="0" max="64" value="' + Math.min(64, Math.round(st.padding)) + '"></div><div class="fld grow"><label for="hMar">Outside space</label><input type="range" id="hMar" min="0" max="64" value="' + Math.min(64, Math.max(0, Math.round(st.margin))) + '"></div></div>' +
      '<div class="row"><div class="fld grow"><label for="hRad">Rounded corners</label><input type="range" id="hRad" min="0" max="40" value="' + Math.min(40, Math.round(st.radius)) + '"></div><div class="fld grow"><label for="hW">Width</label><select class="in-t" id="hW"><option value="">As it is</option><option value="100%"' + (st.width === "100%" ? " selected" : "") + ">Full width</option><option value=\"75%\"" + (st.width === "75%" ? " selected" : "") + ">Three quarters</option><option value=\"50%\"" + (st.width === "50%" ? " selected" : "") + ">Half</option><option value=\"fit-content\"" + (st.width === "fit-content" ? " selected" : "") + ">Fit the content</option></select></div></div>" +
      (moved ? '<p class="note">Moved freely by ' + esc((st.left || "0") + ", " + (st.top || "0")) + '. <button class="linkbtn" type="button" id="hUnmove">Put it back</button></p>' : "") +
      '<details class="adv"><summary>More: name, class' + (codeOk() ? " and HTML" : "") + '</summary><div class="row" style="margin-top:10px"><div class="fld grow"><label for="hId">ID</label><input class="in-t" id="hId" value="' + esc(i.id) + '" spellcheck="false"></div><div class="fld grow"><label for="hCls">Class</label><input class="in-t" id="hCls" value="' + esc(i.cls) + '" spellcheck="false"></div></div>' + (codeOk() ? '<div class="fld"><label for="hHtml">HTML of this part</label><textarea class="in-t code" id="hHtml" rows="8" spellcheck="false">' + esc(i.html) + '</textarea></div><div class="row"><button class="btn xs" type="button" id="hHtmlApply">Apply HTML</button><button class="btn xs ghost" type="button" id="hShowCode">' + ic("code", 14) + " Show in code view</button></div>" : "") + "</details>";
    $$("[data-crumb]", el).forEach(function (b) { b.onclick = function () { HE.selectPath(+b.getAttribute("data-crumb")); }; });
    $$("[data-h]", el).forEach(function (b) { b.onclick = function () { var a = b.getAttribute("data-h"); if (a === "up") HE.move(-1); else if (a === "down") HE.move(1); else if (a === "dup") HE.duplicate(); else if (a === "del") HE.remove(); }; });
    var t = $("#hText", el); if (t) t.oninput = function () { HE.setText(t.value); };
    var hr = $("#hHref", el); if (hr) { hr.oninput = function () { HE.setAttr("href", hr.value.trim(), true); }; $("#hHrefPage", el).onchange = function () { if (this.value) { hr.value = this.value; HE.setAttr("href", this.value); } }; $("#hBlank", el).onchange = function () { HE.setAttr("target", this.checked ? "_blank" : ""); if (this.checked) HE.setAttr("rel", "noopener"); }; }
    var ml = $("#hMakeLink", el); if (ml) ml.onclick = function () { var inner = HE.cleanOuter(HE.sel); HE.replaceHtml('<a href="#" style="text-decoration:none;color:inherit;display:' + (HE.win.getComputedStyle(HE.sel).display === "inline" ? "inline" : "block") + '">' + inner + "</a>"); };
    var im = $("#hImg", el); if (im) im.onclick = function () { addPicture(function (path) { HE.setImage(path); renderPanel(); }); };
    var bi = $("#hBgImg", el); if (bi) bi.onclick = function () { addPicture(function (path) { HE.setImage(path); renderPanel(); }); };
    var al = $("#hAlt", el); if (al) al.oninput = function () { HE.setAttr("alt", al.value, true); };
    var ph = $("#hPh", el); if (ph) ph.oninput = function () { HE.setAttr("placeholder", ph.value, true); };
    $("#hColor", el).oninput = function () { HE.setStyle("color", this.value, true); };
    $("#hBg", el).oninput = function () { HE.setStyle("background-color", this.value, true); };
    $("#hSize", el).oninput = function () { $("#hSizeV").textContent = this.value + "px"; HE.setStyle("font-size", this.value + "px", true); };
    $$("[data-align]", el).forEach(function (b) { b.onclick = function () { HE.setStyle("text-align", b.getAttribute("data-align")); renderPanel(); }; });
    $("#hBold", el).onclick = function () { HE.setStyle("font-weight", Number(st.fontWeight) >= 600 ? "400" : "700"); renderPanel(); };
    $("#hItal", el).onclick = function () { HE.setStyle("font-style", st.fontStyle === "italic" ? "normal" : "italic"); renderPanel(); };
    $("#hPad", el).oninput = function () { HE.setStyle("padding", this.value + "px", true); };
    $("#hMar", el).oninput = function () { HE.setStyle("margin", this.value + "px", true); };
    $("#hRad", el).oninput = function () { HE.setStyle("border-radius", this.value + "px", true); };
    $("#hW", el).onchange = function () { if (this.value) HE.setStyle("width", this.value); else { HE.sel.style.removeProperty("width"); HE.commit("Style"); } HE.paint(); };
    var um = $("#hUnmove", el); if (um) um.onclick = function () { ["position", "left", "top"].forEach(function (k) { HE.sel.style.removeProperty(k); }); if (!HE.sel.getAttribute("style")) HE.sel.removeAttribute("style"); HE.commit("Move"); HE.paint(); renderPanel(); };
    $("#hId", el).onchange = function () { HE.setAttr("id", this.value.trim().replace(/\s+/g, "-")); };
    $("#hCls", el).onchange = function () { HE.setAttr("class", this.value.trim()); };
    var hha = $("#hHtmlApply", el); if (hha) hha.onclick = function () { if (!HE.replaceHtml($("#hHtml").value)) toast("That HTML is empty."); };
    var hsc = $("#hShowCode", el); if (hsc) hsc.onclick = function () { setCodeView(true); };
  }
  /* Files of an imported site: add pictures, styles and scripts, make a new file, or delete one. */
  function filesDialog() {
    var ro = !canEdit();
    var all = Object.keys(S.proj.files).sort();
    var size = function (f) { var x = S.proj.files[f]; return Math.max(1, Math.round((x.text != null ? x.text.length : (x.data || "").length * 0.75) / 1024)) + " KB"; };
    ask("Files", '<p class="hint">Pick a file at the top of the code to edit it. Pictures and other files are used by your pages.</p><div class="items flist">' + all.map(function (f) {
      var lone = HP.isPage(f) && S.proj.pages.length < 2;
      return '<div class="it"><span class="lab"><span>' + esc(f) + "</span><small>" + size(f) + "</small></span>" + (ro || lone ? "" : '<button class="iconbtn" type="button" data-rmf="' + esc(f) + '" aria-label="Delete ' + esc(f) + '">' + ic("trash", 16) + "</button>") + "</div>";
    }).join("") + "</div>", ro ? [["Close"]] : [["Close"], ["New file", "", function () { newFileDialog(); return false; }], ["Add files", "primary", function () { closeAsk(); addFiles(function () { paintFileSel(); }); }]]);
    paintIcons($("#askBody"));
    $$("#askBody [data-rmf]").forEach(function (b) { b.onclick = function () { removeFile(b.getAttribute("data-rmf")); }; });
  }
  function newFileDialog() {
    ask("New file", '<div class="fld"><label for="nfName">File name</label><input class="in-t" id="nfName" placeholder="styles.css, script.js or about.html" spellcheck="false"></div>', [["Cancel"], ["Create", "primary", function () {
      var name = HP.cleanPath($("#nfName").value.trim()); if (!name) return false;
      if (S.proj.files[name]) { toast("That file already exists."); return false; }
      mutate(function () { S.proj.files[name] = { type: HP.mimeOf(name), text: HP.isPage(name) ? HP.blankPage(name.replace(/\.html?$/i, "")) : "" }; if (HP.isPage(name)) S.proj.pages.push({ id: name, title: name }); });
      paintPageSel();
      if (HP.isPage(name)) { CV.file = null; loadHtmlPage(name).then(function () { refreshCode(true); }); }
      else { CV.file = name; refreshCode(true); }
    }]]);
  }
  function removeFile(path) {
    ask("Delete " + path + "?", "<p>Anything on your pages that uses it stops showing it. This can't be undone, but saved versions keep it.</p>", [["Cancel"], ["Delete", "danger", function () {
      mutate(function () { delete S.proj.files[path]; S.proj.pages = S.proj.pages.filter(function (p) { return p.id !== path; }); if (S.proj.main === path) S.proj.main = S.proj.pages[0].id; });
      if (CV.file === path) CV.file = null; paintPageSel();
      (path === S.page || HP.isPage(path) ? loadHtmlPage(S.proj.files[S.page] ? S.page : S.proj.main) : loadHtmlPage(S.page)).then(function () { refreshCode(true); });
      renderPanel();
    }]]);
  }
  function htmlChanges(a, b) {
    var out = [], fa = a.files || {}, fb = b.files || {};
    Object.keys(fb).forEach(function (k) { if (!fa[k]) out.push("Adds " + k); else if (JSON.stringify(fa[k]) !== JSON.stringify(fb[k])) out.push("Changes " + k); });
    Object.keys(fa).forEach(function (k) { if (!fb[k]) out.push("Removes " + k); });
    if ((a.app || {}).name !== (b.app || {}).name) out.push("App name: \u201c" + a.app.name + "\u201d \u2192 \u201c" + b.app.name + "\u201d");
    return out;
  }
  function zipBytes(p) { return IAZip.write(HP.zipFiles(p)); }
  function exportHtmlBlock() {
    return '<h4>Download</h4><p class="note">Take your site anywhere: the ZIP has every page and file, ready for any web host or for instApped\u2019s Website or HTML builder. The single HTML file puts the page you\u2019re on, with its styles and pictures, in one file.</p><div class="row" style="flex-wrap:wrap"><button class="btn xs" type="button" id="exZip">' + ic("download", 14) + ' Site as ZIP</button><button class="btn xs" type="button" id="exOne">' + ic("download", 14) + ' This page as one HTML file</button><button class="btn xs" type="button" id="exProj">' + ic("download", 14) + " Project file</button></div>" + markNote();
  }
  function bindHtmlExport(el) {
    $("#exZip", el).onclick = function () { paidPlan().then(function (paid) { download(fileBase() + ".zip", zipBytes(markedProject(S.proj, paid)), "application/zip"); }); };
    $("#exOne", el).onclick = function () { paidPlan().then(function (paid) { var html = HP.inline(S.proj, S.page); download(fileBase() + (S.page === S.proj.main ? "" : "-" + S.page.replace(/\.html?$/i, "").replace(/[^\w-]+/g, "-")) + ".html", paid ? MK.strip(html) : MK.page(html), "text/html"); }); };
    $("#exProj", el).onclick = function () { paidPlan().then(function (paid) { download(fileBase() + ".instapped.json", JSON.stringify(C.exportFile(markedProject(S.proj, paid))), "application/json"); }); };
  }

  /* ---------- preview ---------- */
  // Only the isolated preview runs this picker. The parent owns the controls and commit.
  function picker(){
    var active=false, selected;
    window.addEventListener("message",function(e){
      if(e.source!==parent || !e.data)return;
      if(e.data.type==="pick")active=e.data.on;
      if(e.data.type==="patched" && selected) {
        var register=window[Symbol.for("instapped.preview.edits")];
        if(register)return register(e.data.rule);
        if(e.data.text!=null)selected.textContent=e.data.text;
        if(e.data.color)selected.style.color=e.data.color;
      }
    });
    window.addEventListener("click",function(e){
      if(!active)return;
      active=false;
      e.preventDefault(); e.stopImmediatePropagation();
      selected=e.target;
      var path=[], n=selected;
      while(n && n!==document.documentElement){
        if(n.id && document.getElementById(n.id)===n){path.unshift("#"+CSS.escape(n.id));break;}
        path.unshift(n.localName+":nth-child("+(Array.prototype.indexOf.call(n.parentElement.children,n)+1)+")");
        n=n.parentElement;
      }
      parent.postMessage({type:"picked",path:path.join(">"),text:selected.children.length?null:selected.textContent,tag:selected.localName},"*");
    },true);
  }
  // A generated view may be mounted again after routing. Match the original label
  // as well as its location so a different screen sharing a container is left alone.
  function applyLive(rule){
    var key=Symbol.for("instapped.preview.edits");
    if(!window[key]){
      var edits=new Map();
      function update(){
        edits.forEach(function(rules,path){
          var el=document.querySelector(path);
          if(!el)return;
          var text=el.children.length?null:el.textContent, color="";
          rules.forEach(function(r){
            if(el.localName!==r.tag || (r.before!==null && text!==r.before && text!==r.text))return;
            if(r.text!==null)text=r.text;
            if(r.color)color=r.color;
          });
          if(text!==null && el.textContent!==text)el.textContent=text;
          if(color)el.style.color=color;
        });
      }
      new MutationObserver(update).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
      window[key]=function(r){
        if(!edits.has(r.path))edits.set(r.path,[]);
        edits.get(r.path).push(r);
        update();
      };
    }
    window[key](rule);
  }
  var live=$("#liveTools"), pick=$("#livePick"), target=null;
  function picking(on){
    target=null;
    $("#liveForm").hidden=true;
    pick.textContent=on?"Cancel selection":"Edit element";
    live.querySelector("small").textContent=on?"Tap an element to select it.":"Tap the app to use it.";
    pick.setAttribute("aria-pressed",String(on));
    $("#prevFrame").contentWindow.postMessage({type:"pick",on:on},"*");
  }
  pick.onclick=function(){picking(pick.getAttribute("aria-pressed")!=="true");};
  window.addEventListener("message",function(e){
    var d=e.data;
    if(e.source!==$("#prevFrame").contentWindow || !d || d.type!=="picked" || !$("#prevDlg").open ||
       live.hidden || pick.getAttribute("aria-pressed")!=="true" || !canEdit() ||
       typeof d.path!=="string" || !d.path || typeof d.tag!=="string" ||
       (d.text!==null && typeof d.text!=="string"))return;
    // A pick consumes one tap only. Resume the app even before Apply.
    picking(false);
    target=d;
    $("#liveForm").hidden=false;
    $("#liveText").disabled=d.text===null;
    $("#liveText").value=d.text===null?"Select a label to edit text":d.text;
    $("#liveTint").checked=false;
  });
  $("#liveColor").oninput=function(){$("#liveTint").checked=true;};
  $("#liveApply").onclick=function(){
    if(!target || !canEdit() || !HE)return;
    var path=H.prevPage, file=S.proj.files[path];
    var rule={path:target.path,tag:target.tag,before:target.text,text:target.text===null?null:$("#liveText").value,color:$("#liveTint").checked?$("#liveColor").value:""};
    if(!rule.color && rule.text===rule.before)return picking(false);
    saveLiveRule(path,rule);
    $("#prevFrame").contentWindow.postMessage({type:"patched",rule:rule,text:rule.text,color:rule.color},"*");
    picking(false);
    loadHtmlPage(path).then(function(){refreshCode(true);});
  };
  function saveLiveRule(path,rule){
    var file=S.proj.files[path];
    var code="("+applyLive.toString()+")("+JSON.stringify(rule).replace(/</g,"\\u003c")+");";
    HE.pushHistory(path,file.text,"Preview edit",true);
    var end=file.text.search(/<\/body\s*>\s*(?:<\/html\s*>)?\s*$/i);
    if(end<0)end=file.text.length;
    file.text=file.text.slice(0,end)+"\n<script data-browser-edit>"+code+"</script>"+file.text.slice(end);
    S.dirty=true; S.saveErr=""; paintSave(); paintUndo(); scheduleSave(); sessionStarted();
  }
  function openPreview() {
    live.hidden=true;
    flushCode();
    if (!S.proj) return;
    if (isHtml()) return openHtmlPreview(S.page);
    $("#prevDlg").showModal();
    frameState.delete($("#prevFrame"));
    loadRuntime().then(function () { frameRender($("#prevFrame"), S.proj, { editing: false, page: S.proj.pages[0].id, reload: true }); });
  }
  $("#previewBtn").onclick = openPreview;
  $("#stagePreview").onclick = openPreview;
  // Imported sites run with their own scripts here, in a frame with no access to this page or the account.
  function openHtmlPreview(path) {
    var dlg = $("#prevDlg");
    if (!dlg.open) dlg.showModal();
    dlg.classList.add("web"); dlg.classList.toggle("wide", H.device !== "phone");
    H.prevPage = path;
    var f = $("#prevFrame");
    frameState.set(f, { ready: true, html: true });
    live.hidden=!canEdit(); picking(false);
    fitPhone(f);
    if(window.IABuilderFit) IABuilderFit.apply(f.parentElement);
    f.srcdoc = HP.inline(S.proj, path, { nav: true, preview: true }).replace(/<head[^>]*>/i,function(h){return h+"<script>("+picker.toString()+")()</script>";});
  }
  $("#prevDlg").addEventListener("close", function () { this.classList.remove("web", "wide"); });
  $("#prevRestart").onclick = function () { if (isHtml()) return openHtmlPreview(S.proj.main);  frameState.delete($("#prevFrame")); frameRender($("#prevFrame"), S.proj, { editing: false, reload: true }); };
  $("#prevBuild").onclick = function () { $("#prevDlg").close(); openBuild(); };

  /* ---------- sending an app to instApped (the Android app, or the website on a computer) ---------- */
  var ANDROID = /Android/i.test(navigator.userAgent);
  var FACTORY_URL = "https://create.instapped.com/", PLAY_APP_ID = "com.instapped.app";
  function sendToInstapped(plat) {
    if (!S.user) return signIn(function () { openBuild(); }, "signin");
    var ios = plat === "ios", label = ios ? "Make the iPhone app" : ANDROID ? "Publish with the instApped app" : "Open in instApped";
    var btn = $(ios ? "#bIos" : "#bHand"); btn.disabled = true; btn.textContent = "Sending…";
    flushSave();
    var p = S.proj;
    var body = { project_id: S.cloud ? p.id : "", app: { name: p.app.name, packageName: p.app.packageName, versionName: p.app.versionName, versionCode: p.app.versionCode, icon: p.app.icon || autoIcon(p) } };
    (isHtml(p) ? Promise.resolve(null) : loadRuntime()).then(function (rt) {
      if (isHtml(p)) body.zip = HP.b64FromBytes(zipBytes(p)); else body.html = C.compile(p, rt);
      return api("builder/handoff", { method: "POST", body: body });
    }).then(function (j) {
      var web = FACTORY_URL + "?platform=" + (ios ? "ios" : "android") + "&handoff=" + encodeURIComponent(j.code);
      btn.disabled = false; btn.textContent = label;
      if (ANDROID && !ios) location.href = "intent://open?handoff=" + encodeURIComponent(j.code) + "#Intent;scheme=instapped;package=" + PLAY_APP_ID + ";S.browser_fallback_url=" + encodeURIComponent(web) + ";end";
      else { var w = window.open(web, "_blank", "noopener"); if (!w) location.href = web; }
      toast(ANDROID && !ios ? "Opening the instApped app…" : "Opened in instApped. The link works for 30 minutes.");
    }).catch(function (e) { btn.disabled = false; btn.textContent = label; toast(e.message); });
  }

  /* ---------- build ---------- */
  var B = { plan: null, planKey: null, running: false };
  function licenseKey() { return String(localStorage.getItem(LICENSE_KEY) || "").trim(); }
  function checkPlan() {
    var key = licenseKey();
    if (!key) { B.plan = { plan: "free" }; B.planKey = ""; return Promise.resolve(B.plan); }
    if (B.planKey === key && B.plan) return Promise.resolve(B.plan);
    return fetch(BUILD_API + "/license/verify", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key: key }) }).then(function (r) { return r.json(); }).then(function (j) { B.plan = j && j.valid ? { plan: j.plan, name: j.name } : { plan: "free", error: (j && j.reason) || "This license key isn't valid." }; B.planKey = key; return B.plan; }).catch(function () { B.plan = { plan: "free", error: "Couldn't check the license key right now." }; return B.plan; });
  }
  function buildHistory() {
    if (S.cloud) return ((S.meta && S.meta.builds) || []).slice().reverse();
    return lsGet(LOCAL_PREFIX + S.proj.id + ".builds", []).slice().reverse();
  }
  function openBuild() {
    if (!S.proj) return;
    flushSave();
    $("#buildDlg").showModal();
    if (WEBSITE_MODE) {
      var body = $("#buildBody");
      body.innerHTML = '<div class="callout"><b>Export your website</b>Download files that you can upload to your own web host. Exporting does not publish them online.</div>' + exportBlock();
      bindExport(body);
      return;
    }
    paintBuild();
  }
  $("#buildBtn").onclick = openBuild;
  function paintBuild() {
    var body = $("#buildBody");
    body.innerHTML = '<p class="note">Checking your app…</p>';
    checkPlan().then(function (plan) {
      var premium = plan.plan && plan.plan !== "free";
      var issues = isHtml() ? HP.validate(S.proj, { premium: premium }) : C.validate(S.proj, { premium: premium });
      var errors = issues.filter(function (i) { return i.level === "error"; }), warns = issues.filter(function (i) { return i.level === "warning"; });
      var hist = buildHistory();
      var iosCard = '<div class="plat-card"><div><b>iPhone and iPad</b><span>Opens this app in instApped, where you can download a Home Screen app (PWA) or build an IPA.</span></div><button class="btn sm' + (PLAT === "ios" ? " primary" : "") + '" type="button" id="bIos"' + (errors.length ? " disabled" : "") + ">Make the iPhone app</button></div>";
      body.innerHTML = (PLAT === "ios" ? iosCard : "") + '<div class="callout"><b>Android: a test APK, not a release</b>This builds an APK you can install on an Android phone to test. Nothing is published to Google Play or Community. Builds usually take a few minutes.</div>' +
        "<h4 style=\"margin-top:0\">Checks</h4>" + (issues.length ? issues.map(function (i, k) { return '<div class="iss ' + i.level + '"><span class="dot"></span><span>' + esc(i.message) + "</span>" + (i.fix ? '<button class="btn xs" type="button" data-fix="' + k + '">' + (i.fix.action === "bumpVersion" ? "Raise it" : "Fix") + "</button>" : "") + "</div>"; }).join("") : '<div class="iss"><span class="dot" style="background:var(--ok)"></span><span>Everything looks ready.</span></div>') +
        '<h4>Plan</h4><div class="row"><input class="in-t grow" id="licIn" placeholder="License key or promo license (optional)" value="' + esc(licenseKey()) + '" spellcheck="false" autocomplete="off"><button class="btn xs" type="button" id="licSave">Save</button></div><p class="note">' + (premium ? "Using " + esc(plan.name || plan.plan) + ". Pro features are on." : (plan.error ? esc(plan.error) + " " : "") + "Free plan: up to 5 builds a day, and the app shows a small \u201cmade with instApped\u201d mark. Get a license in instApped under Plans.") + "</p>" +
        '<div id="bRun" style="margin:16px 0"><button class="btn primary" type="button" id="bGo"' + (errors.length || B.running ? " disabled" : "") + ">Build test APK</button>" + (errors.length ? '<p class="err-t">Fix the ' + errors.length + " item" + (errors.length === 1 ? "" : "s") + " marked in red first.</p>" : warns.length ? '<p class="note">' + warns.length + " suggestion" + (warns.length === 1 ? "" : "s") + " above won\u2019t stop the build.</p>" : "") + '</div><div id="bProg" hidden><div class="row" style="justify-content:space-between"><b id="bPhase">Starting</b><span class="note" id="bPct">0%</span></div><div class="prog" style="margin:8px 0"><i id="bBar"></i></div><p class="note" id="bTip"></p></div><div id="bDone"></div>' +
        (PLAT === "ios" ? "" : iosCard) + "<h4>Build history</h4>" + (hist.length ? '<div class="bhist">' + hist.slice(0, 10).map(histRow).join("") + "</div>" : '<p class="note">No builds yet.</p>') +
        '<h4>Publishing</h4><p class="note">Publishing is a separate step you take when your test build works. A signed, Play-ready AAB needs instApped Pro.</p><div class="row" style="flex-wrap:wrap"><button class="btn sm" type="button" id="bPlay"' + (errors.length || B.running ? " disabled" : "") + ">Build for Google Play (signed AAB)</button>" +
        '<button class="btn sm gold" type="button" id="bHand"' + (errors.length ? " disabled" : "") + ">" + (ANDROID ? "Publish with the instApped app" : "Open in instApped") + '</button></div><p class="note" style="margin-top:6px">' + (ANDROID ? "Sends this app to the instApped app on your phone, where you can set up its Play listing, sign it and build it. If the app isn't installed, it opens instApped on the web." : "Opens this app in instApped on the web, with every setting for builds, signing and publishing.") + "</p>";
      $$("[data-fix]", body).forEach(function (b) { b.onclick = function () { var i = issues[+b.getAttribute("data-fix")]; applyFix(i.fix); }; });
      $("#licSave").onclick = function () { var v = $("#licIn").value.trim(); if (v) localStorage.setItem(LICENSE_KEY, v); else localStorage.removeItem(LICENSE_KEY); B.plan = null; paintBuild(); refreshPro(); };
      $("#bGo").onclick = function () { startBuild(false, premium); };
      $("#bHand").onclick = function () { sendToInstapped("android"); };
      $("#bIos").onclick = function () { sendToInstapped("ios"); };
      $("#bPlay").onclick = function () {
        if (!premium) { ask("Google Play builds need Pro", "<p>A signed AAB for Google Play is part of instApped Pro. Add a license key above, then try again. Test APKs stay free.</p>"); return; }
        ask("Build for Google Play?", "<p>This makes a signed AAB of version " + esc(S.proj.app.versionName) + " (" + S.proj.app.versionCode + ") for you to upload to Google Play Console yourself. Nothing is published automatically.</p>", [["Cancel"], ["Build signed AAB", "primary", function () { startBuild(true, premium); }]]);
      };
    });
  }
  function histRow(h) {
    var st = h.status === "success" ? '<span class="tag ok">Ready</span>' : h.status === "failed" ? '<span class="tag err">Failed</span>' : h.status === "replaced" ? '<span class="tag">Replaced by a newer build</span>' : '<span class="tag run">Building</span>';
    return '<div class="bh"><div class="tx"><b>Version ' + esc(h.versionName || "") + " (" + esc(h.versionCode || "") + ")</b> " + st + "<small>" + esc(when(h.at)) + (h.by_name ? " · " + esc(h.by_name) : "") + (h.error ? " · " + esc(h.error) : "") + "</small></div>" + (h.status === "success" ? '<a class="btn xs" href="' + esc(BUILD_API + "/download/" + h.id + "/apk") + '" rel="noopener">' + ic("download", 14) + " APK</a>" : h.status !== "failed" && h.status !== "replaced" ? '<button class="btn xs" type="button" data-resume="' + esc(h.id) + '">Check</button>' : "") + "</div>";
  }
  document.addEventListener("click", function (e) { var r = e.target.closest("[data-resume]"); if (r) { var h = buildHistory().filter(function (x) { return x.id === r.getAttribute("data-resume"); })[0]; if (h) trackBuild(h.id, h, false); } });
  function applyFix(fix) {
    if (fix.action === "bumpVersion") { mutate(function () { S.proj.app.versionCode = S.proj.app.lastBuiltCode + 1; }); paintBuild(); if (S.tab === "app") renderPanel(); return; }
    $("#buildDlg").close();
    if (isHtml()) { if (fix.page) loadHtmlPage(fix.page); setTab(fix.tab === "code" ? "code" : fix.tab === "pages" ? "pages" : "app"); return; }
    if (fix.page) { S.page = fix.page; paintPageSel(); }
    if (fix.block) { selectBlock(fix.block); return; }
    setTab(fix.tab === "nav" ? "nav" : fix.tab === "pages" ? "pages" : "app");
    renderCanvas();
  }
  function recordBuild(entry) {
    if (S.cloud) return api("builder/projects/" + S.proj.id + "/builds", { method: "POST", body: { build_id: entry.id, versionName: entry.versionName, versionCode: entry.versionCode } }).then(function (j) { S.meta = j.meta; }).catch(function () {});
    var list = lsGet(LOCAL_PREFIX + S.proj.id + ".builds", []); list.push(entry); lsSet(LOCAL_PREFIX + S.proj.id + ".builds", list.slice(-30)); return Promise.resolve();
  }
  function updateBuild(id, status, error) {
    if (S.cloud) return api("builder/projects/" + S.proj.id + "/builds/" + id, { method: "PATCH", body: { status: status, error: error || "" } }).then(function (j) { S.meta = j.meta; }).catch(function () {});
    var list = lsGet(LOCAL_PREFIX + S.proj.id + ".builds", []);
    list.forEach(function (x, i) { if (x.id === id) { x.status = status; x.error = error || ""; } else if (status === "success" && x.status === "success") x.status = "replaced"; });
    lsSet(LOCAL_PREFIX + S.proj.id + ".builds", list); return Promise.resolve();
  }
  function b64(s) { var bytes = new TextEncoder().encode(s), out = ""; for (var i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(out); }
  function startBuild(signed, premium) {
    if (B.running) return;
    B.running = true;
    $("#bGo").disabled = true; $("#bPlay").disabled = true;
    $("#bProg").hidden = false; $("#bDone").innerHTML = "";
    setProg(4, "Preparing your app", "Turning your project into an app file.");
    var p = S.proj;
    var prev = buildHistory().filter(function (h) { return h.status === "success"; })[0];
    loadRuntime().then(function (rt) {
      var req = C.buildRequest(isHtml(p) ? C.normalize({ app: p.app, theme: p.theme, id: p.id }) : p, { runtime: rt, base64: b64, licenseKey: licenseKey(), premium: premium, previousBuildId: prev ? prev.id : "", autoIcon: p.app.icon ? "" : autoIcon(p) });
      if (isHtml(p)) {
        // An imported site goes to the build service as a ZIP with all its pages and files, like the ZIP upload in instApped.
        req.sourceType = "Uploaded HTML/ZIP"; req.sourceFileName = "site.zip"; req.sourceBase64 = HP.b64FromBytes(zipBytes(p));
        req.userAgentSuffix = "instApped-Builder/1";
      }
      if (signed) req.signing = true;
      setProg(8, "Sending to the build service", "");
      return fetch(BUILD_API + "/build", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(req) }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.ok === false) { var e = new Error(j.error || "The build service returned an error (" + r.status + ")."); e.code = j.code; throw e; } return j; }); });
    }).then(function (j) {
      var entry = { id: j.buildId, at: new Date().toISOString(), versionName: p.app.versionName, versionCode: p.app.versionCode, status: "queued", by_name: S.user ? (S.user.display_name || "") : "" };
      return recordBuild(entry).then(function () { trackBuild(j.buildId, entry, signed); });
    }).catch(function (e) {
      B.running = false;
      var hint = e.code === "free_limit" ? " Free builds reset each day." : e.code === "upgrade_required" ? " Turn off the Pro features in App settings, or add a license key." : e.code === "builds_paused" ? "" : "";
      setProg(0, "The build didn't start", e.message + hint);
      $("#bBar").style.width = "0";
      $("#bGo").disabled = false; $("#bPlay").disabled = false;
    });
  }
  function setProg(pct, phase, tip) { var b = $("#bBar"); if (!b) return; b.style.width = pct + "%"; $("#bPct").textContent = Math.round(pct) + "%"; $("#bPhase").textContent = phase; if (tip != null) $("#bTip").textContent = tip; }
  function trackBuild(id, entry, signed) {
    B.running = true;
    if ($("#bProg")) $("#bProg").hidden = false;
    var started = Date.parse(entry.at) || Date.now(), tries = 0, reported = "";
    function tick() {
      if (!$("#buildDlg").open) { B.running = false; return; }
      tries++;
      fetch(BUILD_API + "/build/" + id + "?t=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (s) {
        var st = s.status || "running";
        if (st === "success" || st === "completed") {
          B.running = false;
          setProg(100, "Your app is ready", "");
          var bumped = S.proj.app.versionCode;
          mutate(function () { S.proj.app.lastBuiltCode = entry.versionCode; if (S.proj.app.versionCode <= entry.versionCode) S.proj.app.versionCode = entry.versionCode + 1; });
          updateBuild(id, "success").then(function () {
            $("#bDone").innerHTML = '<div class="card" style="border-color:var(--ok)"><b>Test APK ready</b><p class="note" style="margin:4px 0 10px">Install it on an Android phone to try it. You may need to allow installs from your browser. The version code is now ' + S.proj.app.versionCode + " for your next build.</p>" + '<div class="row" style="flex-wrap:wrap"><a class="btn sm primary" id="apkLink" href="' + esc(BUILD_API + "/download/" + id + "/apk") + '">' + ic("download", 16) + " Download test APK</a>" + (signed ? '<a class="btn sm" href="' + esc(BUILD_API + "/download/" + id + "/aab") + '">' + ic("download", 16) + " Download AAB</a>" : "") + (S.cloud && S.role === "owner" ? '<button class="btn sm" type="button" id="toShare">Share for testing\u2026</button>' : "") + "</div></div>";
            var ts = $("#toShare"); if (ts) ts.onclick = function () { $("#buildDlg").close(); setTab("share"); };
            if (bumped !== S.proj.app.versionCode && S.tab === "app") renderPanel();
          });
          return;
        }
        if (st === "failed" || s.ok === false && tries > 3) {
          B.running = false;
          var msg = s.error || "The build failed.";
          setProg(100, "The build failed", msg);
          $("#bBar").style.width = "100%"; $("#bBar").style.background = "#d23c3c";
          updateBuild(id, "failed", msg);
          $("#bDone").innerHTML = '<p class="note">Check the items above, then try again. If it keeps failing, use Send feedback in instApped with the time of this build.</p><button class="btn sm" type="button" id="bRetry">Try again</button>';
          $("#bRetry").onclick = function () { $("#bBar").style.background = ""; paintBuild(); };
          return;
        }
        if (st !== reported && (st === "running" || st === "queued")) { reported = st; if (st === "running") updateBuild(id, "running"); }
        var mins = (Date.now() - started) / 60000;
        var pct = s.progress ? Math.max(10, Math.min(97, Number(s.progress))) : Math.min(95, 10 + mins * 14);
        setProg(pct, st === "queued" ? "Waiting for a build machine" : (s.message || "Building your Android app"), mins > 12 ? "This is taking longer than usual. You can close this window; the build keeps going and shows up in Build history." : "You can keep editing while it builds.");
        setTimeout(tick, tries < 6 ? 5000 : 8000);
      }).catch(function () { setTimeout(tick, 10000); });
    }
    tick();
  }

  /* ---------- start ---------- */
  paintIcons(document);
  paintAccount();
  /* The builder needs an instApped Community account: people without one sign in on Community first, then come straight back here.
     A saved sign-in that can't be checked right now (no internet) is kept, so nobody is locked out of a project. */
  function needAccount() {
    if (S.user || S.token) return false;
    location.replace("/community/?next=" + encodeURIComponent(location.pathname + location.search + location.hash));
    return true;
  }
  refreshUser().then(function () { if (!needAccount()) { document.documentElement.classList.remove("gate"); route(); } });
  refreshPro();
  if (window.IABuilderHelp) IABuilderHelp.init({
    context: function () {
      var view = !$("#v-edit").hidden && S.proj ? "edit" : !$("#v-templates").hidden ? "templates" : "home";
      return { view: view, mode: S.proj ? (isHtml() ? "html" : "builder") : null, code: codeOk(), tabs: S.proj ? TABS().map(function (t) { return t[0]; }) : [] };
    },
    isPro: function () { return PRO.on; },
    unlock: function (then) { proGate("Pro guides are part of instApped Pro.", then); },
    openTab: function (t) { if (S.proj && TABS().some(function (x) { return x[0] === t; })) setTab(t); }
  });
})();
