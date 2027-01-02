/* instApped builder: the code view.
   A plain-text code editor with colours, line numbers and a highlighted range: the part picked on the
   canvas shows as a marked block in the code, and typing in the code changes the app right away.
   Built from a transparent textarea over a coloured copy of the same text, so it needs no library. */
(function (root) {
  "use strict";
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }

  /* ---------- colours ---------- */
  function colourHtml(src) {
    var out = "", re = /(<!--[\s\S]*?(?:-->|$))|(<\/?)([A-Za-z][\w:-]*)((?:[^>"']|"[^"]*"|'[^']*')*)(\/?>)?|(<!DOCTYPE[^>]*>)/gi, last = 0, m;
    while ((m = re.exec(src))) {
      out += esc(src.slice(last, m.index));
      if (m[1]) out += '<i class="c-cm">' + esc(m[1]) + "</i>";
      else if (m[6]) out += '<i class="c-dt">' + esc(m[6]) + "</i>";
      else {
        out += '<i class="c-pn">' + esc(m[2]) + '</i><i class="c-tg">' + esc(m[3]) + "</i>";
        out += (m[4] || "").replace(/([^\s=]+)(\s*=\s*)?("[^"]*"|'[^']*'|[^\s"'=<>`]+)?|[^\S\n]+|\n/g, function (a, name, eq, val) {
          if (!name) return esc(a);
          return '<i class="c-at">' + esc(name) + "</i>" + (eq ? '<i class="c-pn">' + esc(eq) + "</i>" : "") + (val ? '<i class="c-st">' + esc(val) + "</i>" : "");
        });
        if (m[5]) out += '<i class="c-pn">' + esc(m[5]) + "</i>";
      }
      last = re.lastIndex;
      if (m[0] === "") re.lastIndex++;
    }
    return out + esc(src.slice(last));
  }
  function colourJson(src) {
    return esc(src).replace(/(&quot;|")((?:\\.|[^"\\])*)"(\s*:)?|\b(true|false|null)\b|-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/g, function (a, q, body, colon, kw) {
      if (q) return colon ? '<i class="c-at">"' + body + '"</i>' + colon : '<i class="c-st">"' + body + '"</i>';
      if (kw) return '<i class="c-kw">' + a + "</i>";
      return '<i class="c-nm">' + a + "</i>";
    });
  }
  function colourCss(src) {
    return esc(src).replace(/(\/\*[\s\S]*?\*\/)|([^{}\n;]+)(\{)|([\w-]+)(\s*:)/g, function (a, cm, sel, br, prop, colon) {
      if (cm) return '<i class="c-cm">' + cm + "</i>";
      if (sel) return '<i class="c-tg">' + sel + "</i>" + br;
      return '<i class="c-at">' + prop + "</i>" + colon;
    });
  }
  var COLOUR = { html: colourHtml, json: colourJson, css: colourCss, text: esc };

  /* ---------- the editor ---------- */
  function create(host, opts) {
    opts = opts || {};
    host.classList.add("cv");
    host.innerHTML = '<div class="cv-gut" aria-hidden="true"></div><div class="cv-main"><div class="cv-band" aria-hidden="true" hidden></div><pre class="cv-pre" aria-hidden="true"></pre>' +
      '<textarea class="cv-ta" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" aria-label="' + esc(opts.label || "Code") + '"></textarea></div>';
    var gut = host.querySelector(".cv-gut"), pre = host.querySelector(".cv-pre"), ta = host.querySelector(".cv-ta"), band = host.querySelector(".cv-band");
    var api = { lang: opts.lang || "html", range: null, ta: ta, pre: pre, chg: null };
    var chgTimer = 0;
    var raf = 0;
    function lines(t) { var n = 1, i = -1; while ((i = t.indexOf("\n", i + 1)) >= 0) n++; return n; }
    function paint() {
      raf = 0;
      var t = ta.value, c = COLOUR[api.lang] || esc, r = api.range;
      var html;
      var q = api.part;
      if (r && q && q[0] >= r[0] && q[1] <= r[1] && q[1] > q[0] && r[1] <= t.length) html = c(t.slice(0, r[0])) + '<mark class="cv-sel">' + c(t.slice(r[0], q[0])) + '<mark class="cv-part">' + c(t.slice(q[0], q[1])) + "</mark>" + c(t.slice(q[1], r[1])) + "</mark>" + c(t.slice(r[1]));
      else if (r && r[0] >= 0 && r[1] > r[0] && r[1] <= t.length) html = c(t.slice(0, r[0])) + '<mark class="cv-sel">' + c(t.slice(r[0], r[1])) + "</mark>" + c(t.slice(r[1]));
      else html = c(t);
      pre.innerHTML = html + "\n";
      var n = lines(t), g = "";
      var a = r ? lines(t.slice(0, r[0])) : 0, b = r ? lines(t.slice(0, r[1])) : 0;
      var ch = api.chg, pa = q && r ? lines(t.slice(0, q[0])) : 0, pb = pa ? lines(t.slice(0, q[1])) : 0;
      for (var i = 1; i <= n; i++) { var cls = (i >= a && i <= b && r ? "on" : "") + (pa && i >= pa && i <= pb ? " part" : "") + (ch && i >= ch[0] && i <= ch[1] ? " chg" : ""); g += cls ? '<b class="' + cls.trim() + '">' + i + "</b>" : "<b>" + i + "</b>"; }
      gut.innerHTML = g;
      sync();
    }
    function lineH() { return parseFloat(getComputedStyle(ta).lineHeight) || 18; }
    function sync() {
      pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; gut.scrollTop = ta.scrollTop;
      if (api.chg) { var lh = lineH(), pt = parseFloat(getComputedStyle(ta).paddingTop) || 0; band.hidden = false; band.style.top = (pt + (api.chg[0] - 1) * lh - ta.scrollTop) + "px"; band.style.height = ((api.chg[1] - api.chg[0] + 1) * lh) + "px"; }
      else band.hidden = true;
    }
    function later() { if (!raf) raf = requestAnimationFrame(paint); }
    ta.addEventListener("scroll", sync);
    var pasted = false;
    ta.addEventListener("paste", function () { pasted = true; });
    ta.addEventListener("input", function (e) {
      if (api.chg) { api.chg = null; band.hidden = true; }
      later();
      var how = { paste: pasted || (e && e.inputType === "insertFromPaste") }; pasted = false;
      if (opts.onInput) opts.onInput(ta.value, how);
    });
    ta.addEventListener("keydown", function (e) {
      // Undo and redo in the code go through the builder's own history, so they cover every kind of change.
      var k = (e.key || "").toLowerCase();
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (k === "z" || k === "y") && opts.onUndo) {
        e.preventDefault();
        if (k === "y" || e.shiftKey) { if (opts.onRedo) opts.onRedo(); } else opts.onUndo();
        return;
      }
      if (e.key === "Tab" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        var s = ta.selectionStart, en = ta.selectionEnd;
        ta.setRangeText("  ", s, en, "end");
        ta.dispatchEvent(new Event("input"));
      }
    });
    // Copy and cut can add to what goes on the clipboard (the "made with instApped" mark on free plans).
    function clip(e) {
      if (!opts.onCopy || !e.clipboardData) return;
      var s = ta.selectionStart, en = ta.selectionEnd; if (en <= s) return;
      var t = ta.value.slice(s, en), out = opts.onCopy(t);
      if (out == null || out === t) return;
      e.preventDefault();
      e.clipboardData.setData("text/plain", out);
      if (e.type === "cut" && !ta.readOnly) { ta.setRangeText("", s, en, "start"); ta.dispatchEvent(new Event("input")); }
    }
    ta.addEventListener("copy", clip);
    ta.addEventListener("cut", clip);
    ["click", "keyup"].forEach(function (ev) { ta.addEventListener(ev, function () { if (opts.onCaret) opts.onCaret(ta.selectionStart); }); });
    api.setText = function (t, keepScroll) { var st = ta.scrollTop; if (ta.value !== t) ta.value = t; if (keepScroll) ta.scrollTop = st; paint(); };
    api.getText = function () { return ta.value; };
    api.setLang = function (l) { api.lang = l; paint(); };
    /** Marks a range. `part` is a smaller range inside it, such as one setting of a block, marked more strongly and scrolled to. */
    api.setRange = function (r, scroll, part) {
      api.range = r && r[1] > r[0] ? [r[0], r[1]] : null;
      api.part = api.range && part ? [part[0], part[1]] : null;
      paint();
      if (scroll && api.range) {
        var lh = parseFloat(getComputedStyle(ta).lineHeight) || 18;
        var line = lines(ta.value.slice(0, (api.part || api.range)[0])) - 1;
        ta.scrollTop = Math.max(0, (line - (api.part ? 6 : 3)) * lh); ta.scrollLeft = 0;
        sync();
      }
    };
    /** Marks lines (1-based, inclusive) that just changed, such as after Undo, and scrolls them into view. */
    api.markChange = function (first, last, scroll) {
      clearTimeout(chgTimer);
      api.chg = first > 0 ? [first, Math.max(first, last || first)] : null;
      band.classList.remove("fade"); void band.offsetWidth;
      paint();
      if (scroll && api.chg) {
        var lh = lineH(), top = (api.chg[0] - 1) * lh, bottom = api.chg[1] * lh;
        if (top < ta.scrollTop || bottom > ta.scrollTop + ta.clientHeight) ta.scrollTop = Math.max(0, top - 3 * lh);
        sync();
      }
      if (api.chg) chgTimer = setTimeout(function () { band.classList.add("fade"); chgTimer = setTimeout(function () { api.chg = null; paint(); }, 900); }, 3200);
    };
    api.focused = function () { return document.activeElement === ta; };
    api.setReadOnly = function (ro) { ta.readOnly = !!ro; host.classList.toggle("ro", !!ro); };
    paint();
    return api;
  }

  /* Whether code editing is offered: desktop browsers only, never on a phone or tablet or inside the instApped app. */
  function allowed(win) {
    win = win || root;
    var ua = (win.navigator && win.navigator.userAgent) || "";
    if (/instApped|Android|iPhone|iPad|iPod|Mobile|Silk|Kindle/i.test(ua)) return false;
    var fine = win.matchMedia ? win.matchMedia("(pointer: fine)").matches : true;
    var wide = Math.max((win.screen && win.screen.width) || 0, win.innerWidth || 0) >= 1024;
    return fine && wide;
  }

  root.IABuilderCode = { create: create, allowed: allowed, colour: COLOUR };
  if (typeof module === "object" && module.exports) module.exports = root.IABuilderCode;
})(typeof window !== "undefined" ? window : globalThis);
