/* instApped builder: the "made with instApped" mark. © 2026 instApped. All rights reserved.
   Free plans carry a small "made with instApped" credit on everything that leaves the builder as code:
   downloaded HTML and ZIP files, the HTML inside project files, and code copied out of the code view.
   Paid plans get the same files without it. APKs get their mark from the build service, on the server,
   so a page can't switch that one off.

   The mark puts itself back: it lives in a closed shadow root that page styles can't reach, and it
   re-attaches itself if a script or someone in the browser's tools takes it out. A copy without
   scripts still shows the plain credit. */
(function (root) {
  "use strict";
  var TEXT = "made with instApped";
  var HOME = "https://instapped.com/?ref=made-with";
  var COMMENT = "<!-- " + TEXT + " \u00b7 https://instapped.com -->";
  // One line, so it travels whole when copied. Keep it free of "</script" and of backticks.
  var SCRIPT = "<script data-instapped-mark>(function(d,w){var T=" + JSON.stringify(TEXT) + ",H=" + JSON.stringify(HOME) + ",K='made-with-instapped',h,sr;" +
    "function css(){return ':host{all:initial!important;position:fixed!important;left:10px!important;bottom:10px!important;z-index:2147483647!important;display:block!important;opacity:1!important;visibility:visible!important;pointer-events:auto!important;transform:none!important;clip-path:none!important;filter:none!important}a{all:initial;display:inline-block;font:500 12px/1 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#fff;background:rgba(16,26,46,.78);padding:6px 10px;border-radius:14px;text-decoration:none;cursor:pointer;letter-spacing:.01em;box-shadow:0 2px 8px rgba(0,0,0,.18)}a:hover{background:rgba(16,26,46,.92)}'}" +
    "function make(){h=d.createElement(K);h.setAttribute('aria-label',T);try{sr=h.attachShadow({mode:'closed'});sr.innerHTML='<style>'+css()+'</style><a target=\"_blank\" rel=\"noopener\"></a>';var a=sr.querySelector('a');a.href=H;a.textContent=T}catch(e){h.textContent=T;h.style.cssText='position:fixed;left:10px;bottom:10px;z-index:2147483647;font:500 12px system-ui;color:#fff;background:rgba(16,26,46,.78);padding:6px 10px;border-radius:14px'}}" +
    "function fix(){if(!h)make();var r=d.documentElement;if(!r)return;if(h.parentNode!==r)r.appendChild(h);if(h.getAttribute('style'))h.removeAttribute('style');if(h.hidden)h.hidden=false}" +
    "function go(){fix();try{new MutationObserver(fix).observe(d.documentElement,{childList:true,subtree:false,attributes:false});new MutationObserver(function(){if(h&&(h.getAttribute('style')||h.hidden))fix()}).observe(h,{attributes:true})}catch(e){}w.setInterval(fix,1500)}" +
    "if(w[K])return;w[K]=1;if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',go);else go()})(document,window)</script>";
  var NOSCRIPT = '<noscript data-instapped-mark><a href="' + HOME + '" style="position:fixed;left:10px;bottom:10px;z-index:2147483647;font:500 12px system-ui,sans-serif;color:#fff;background:rgba(16,26,46,.78);padding:6px 10px;border-radius:14px;text-decoration:none">' + TEXT + "</a></noscript>";
  var BLOCK = COMMENT + "\n" + SCRIPT + "\n" + NOSCRIPT;

  var RE_COMMENT = /<!--\s*made with instApped[^>]*-->\s*/gi;
  var RE_SCRIPT = /<script data-instapped-mark>[\s\S]*?<\/script>\s*/gi;
  var RE_NOSCRIPT = /<noscript data-instapped-mark>[\s\S]*?<\/noscript>\s*/gi;

  /** Takes out marks the builder added before, so a page never carries two. */
  function strip(html) { return String(html).replace(RE_SCRIPT, "").replace(RE_NOSCRIPT, "").replace(RE_COMMENT, ""); }
  /** Whether this text already carries the mark. */
  function has(html) { return /<script data-instapped-mark>/i.test(String(html)); }
  /** A whole page with the mark, placed just before </body> (or at the end when there's no body). */
  function page(html) {
    var t = strip(html), i = t.search(/<\/body\s*>/i);
    if (i < 0) i = t.search(/<\/html\s*>/i);
    return i < 0 ? t.replace(/\s*$/, "\n") + BLOCK + "\n" : t.slice(0, i) + BLOCK + "\n" + t.slice(i);
  }
  /** Text copied out of the code view. A whole page gets the mark before </body>; a part gets it at the end. */
  function clip(text) {
    var t = String(text || "");
    if (!t.trim()) return t;
    if (/<\/body\s*>|<\/html\s*>/i.test(t)) return page(t);
    return strip(t).replace(/\s*$/, "") + "\n" + BLOCK + "\n";
  }
  /** Which files of a project are pages that should carry the mark. */
  function isPagePath(p) { return /\.html?$/i.test(String(p)); }
  /** A copy of an imported site's files with every page marked (or cleaned, for paid plans). */
  function files(map, paid) {
    var out = {};
    Object.keys(map || {}).forEach(function (k) {
      var f = map[k];
      out[k] = f && typeof f.text === "string" && isPagePath(k) ? { type: f.type, text: paid ? strip(f.text) : page(f.text) } : f;
    });
    return out;
  }

  root.IABuilderMark = { TEXT: TEXT, BLOCK: BLOCK, strip: strip, has: has, page: page, clip: clip, files: files };
  if (typeof module === "object" && module.exports) module.exports = root.IABuilderMark;
})(typeof window !== "undefined" ? window : globalThis);
