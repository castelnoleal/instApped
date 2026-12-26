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
    host.innerHTML = '<div class="cv-gut" aria-hidden="true"></div><div class="cv-main"><pre class="cv-pre" aria-hidden="true"></pre>' +
      '<textarea class="cv-ta" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" aria-label="' + esc(opts.label || "Code") + '"></textarea></div>';
    var gut = host.querySelector(".cv-gut"), pre = host.querySelector(".cv-pre"), ta = host.querySelector(".cv-ta");
    var api = { lang: opts.lang || "html", range: null, ta: ta, pre: pre };
    var raf = 0;
    function lines(t) { var n = 1, i = -1; while ((i = t.indexOf("\n", i + 1)) >= 0) n++; return n; }
    function paint() {
      raf = 0;
      var t = ta.value, c = COLOUR[api.lang] || esc, r = api.range;
      var html;
      if (r && r[0] >= 0 && r[1] > r[0] && r[1] <= t.length) html = c(t.slice(0, r[0])) + '<mark class="cv-sel">' + c(t.slice(r[0], r[1])) + "</mark>" + c(t.slice(r[1]));
      else html = c(t);
      pre.innerHTML = html + "\n";
      var n = lines(t), g = "";
      var a = r ? lines(t.slice(0, r[0])) : 0, b = r ? lines(t.slice(0, r[1])) : 0;
      for (var i = 1; i <= n; i++) g += i >= a && i <= b && r ? '<b class="on">' + i + "</b>" : "<b>" + i + "</b>";
      gut.innerHTML = g;
      sync();
    }
    function sync() { pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; gut.scrollTop = ta.scrollTop; }
    function later() { if (!raf) raf = requestAnimationFrame(paint); }
    ta.addEventListener("scroll", sync);
    var pasted = false;
    ta.addEventListener("paste", function () { pasted = true; });
    ta.addEventListener("input", function (e) {
      later();
      var how = { paste: pasted || (e && e.inputType === "insertFromPaste") }; pasted = false;
      if (opts.onInput) opts.onInput(ta.value, how);
    });
    ta.addEventListener("keydown", function (e) {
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
    api.setRange = function (r, scroll) {
      api.range = r && r[1] > r[0] ? [r[0], r[1]] : null;
      paint();
      if (scroll && api.range) {
        var lh = parseFloat(getComputedStyle(ta).lineHeight) || 18;
        var line = lines(ta.value.slice(0, api.range[0])) - 1;
        ta.scrollTop = Math.max(0, (line - 3) * lh);
        sync();
      }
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
