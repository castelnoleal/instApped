/* instApped builder: projects imported from your own HTML or ZIP.
   A project keeps the site's files as they are (pages, styles, scripts, pictures) in `files`,
   and the same app settings as a builder project in `app`, so saving, sharing, versions
   and builds work the same way. */
(function (root) {
  "use strict";
  var C = root.IABuilderCore;
  var MIME = {
    html: "text/html", htm: "text/html", css: "text/css", js: "text/javascript", mjs: "text/javascript", json: "application/json",
    svg: "image/svg+xml", txt: "text/plain", xml: "application/xml", webmanifest: "application/manifest+json", md: "text/markdown", csv: "text/csv",
    png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", webp: "image/webp", avif: "image/avif", ico: "image/x-icon", bmp: "image/bmp",
    mp3: "audio/mpeg", wav: "audio/wav", ogg: "audio/ogg", m4a: "audio/mp4", mp4: "video/mp4", webm: "video/webm",
    woff: "font/woff", woff2: "font/woff2", ttf: "font/ttf", otf: "font/otf", eot: "application/vnd.ms-fontobject", pdf: "application/pdf", wasm: "application/wasm"
  };
  var TEXT = { jsx:1, ts:1, tsx:1, html: 1, htm: 1, css: 1, js: 1, mjs: 1, json: 1, svg: 1, txt: 1, xml: 1, webmanifest: 1, md: 1, csv: 1 };
  var LIMIT = 10 * 1024 * 1024; // what one project can hold, so it saves to an account (12 MB) with room to spare
  function ext(path) { var m = /\.([a-z0-9]+)$/i.exec(path || ""); return m ? m[1].toLowerCase() : ""; }
  function mimeOf(path) { return MIME[ext(path)] || "application/octet-stream"; }
  function isText(path) { return !!TEXT[ext(path)]; }
  function isPage(path) { return /\.html?$/i.test(path || ""); }
  function dirOf(path) { var i = path.lastIndexOf("/"); return i < 0 ? "" : path.slice(0, i + 1); }
  function cleanPath(p) {
    var parts = String(p || "").replace(/\\/g, "/").split("/"), out = [];
    for (var i = 0; i < parts.length; i++) {
      var s = parts[i];
      if (!s || s === ".") continue;
      if (s === "..") { if (!out.length) return null; out.pop(); continue; }
      out.push(s);
    }
    return out.join("/");
  }
  /** The project file a reference in `fromPath` points to, or null when it's outside the project (a website, data:, #, mailto: and so on). */
  function resolve(fromPath, ref) {
    ref = String(ref || "").trim();
    if (!ref || /^(#|[a-z][a-z0-9+.-]*:|\/\/)/i.test(ref)) return null;
    var clean = ref.split("#")[0].split("?")[0];
    if (!clean) return null;
    try { clean = decodeURI(clean); } catch (e) {}
    return cleanPath(clean.charAt(0) === "/" ? clean : dirOf(fromPath) + clean);
  }
  /** The reference to write in `fromPath` for project file `target`. */
  function relative(fromPath, target) {
    var from = dirOf(fromPath).split("/").filter(Boolean), to = target.split("/");
    var i = 0; while (i < from.length && i < to.length - 1 && from[i] === to[i]) i++;
    var up = []; for (var k = i; k < from.length; k++) up.push("..");
    return up.concat(to.slice(i)).map(function (s) { return encodeURIComponent(s).replace(/%2F/g, "/"); }).join("/");
  }
  function b64FromBytes(bytes) { var s = "", chunk = 0x8000; for (var i = 0; i < bytes.length; i += chunk) s += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk)); return btoa(s); }
  function bytesFromDataUrl(u) { var i = u.indexOf(","), bin = atob(u.slice(i + 1)), out = new Uint8Array(bin.length); for (var k = 0; k < bin.length; k++) out[k] = bin.charCodeAt(k); return out; }
  function dataUrl(path, bytes) { return "data:" + mimeOf(path) + ";base64," + b64FromBytes(bytes); }
  function fileText(f) { return f.text != null ? f.text : f.data ? new TextDecoder().decode(bytesFromDataUrl(f.data)) : ""; }
  function fileBytes(f) { return f.text != null ? new TextEncoder().encode(f.text) : bytesFromDataUrl(f.data); }
  function fileDataUrl(path, f) { return f.data || ("data:" + (f.type || mimeOf(path)) + ";charset=utf-8;base64," + b64FromBytes(new TextEncoder().encode(f.text || ""))); }
  function titleOf(html, fallback) {
    var m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html || "");
    var t = m ? m[1].replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim() : "";
    if (t) { var d = document.createElement("textarea"); d.innerHTML = t; t = d.value; }
    return (t || fallback || "Page").slice(0, 60);
  }
  function pageName(path) { return path.replace(/^.*\//, "").replace(/\.html?$/i, "").replace(/[-_]+/g, " ").replace(/^\w/, function (c) { return c.toUpperCase(); }) || "Page"; }
  function size(p) { var n = 0; Object.keys(p.files || {}).forEach(function (k) { var f = p.files[k]; n += k.length + (f.text != null ? f.text.length : (f.data || "").length); }); return n; }

  /** Builds a project from files: [{name, data: Uint8Array|string}] (a ZIP's contents, or one HTML file). */
  function fromFiles(list, opts) {
    opts = opts || {};
    var items = list.map(function (f) { return { name: cleanPath(f.name), data: f.data }; }).filter(function (f) {
      return f.name && !/(^|\/)(__MACOSX|\.git|node_modules)(\/|$)/.test(f.name) && !/(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini)$/i.test(f.name) && !/(^|\/)\.[^/]+$/.test(f.name);
    });
    if (!items.some(function (f) { return isPage(f.name); })) throw new Error("No web page was found. Add an .html file, or a ZIP with an index.html inside.");
    // A ZIP made from a folder keeps that folder in every name: take it off.
    while (items.length && items.every(function (f) { return f.name.indexOf("/") > 0 && f.name.split("/")[0] === items[0].name.split("/")[0]; })) {
      items.forEach(function (f) { f.name = f.name.slice(f.name.indexOf("/") + 1); });
    }
    var files = {};
    items.forEach(function (f) {
      var bytes = typeof f.data === "string" ? new TextEncoder().encode(f.data) : f.data;
      files[f.name] = isText(f.name) ? { type: mimeOf(f.name), text: typeof f.data === "string" ? f.data : new TextDecoder().decode(bytes) } : { type: mimeOf(f.name), data: dataUrl(f.name, bytes) };
    });
    var pagesList = Object.keys(files).filter(isPage).sort(function (a, b) {
      var da = a.split("/").length, db = b.split("/").length;
      if (/(^|\/)index\.html?$/i.test(a) && da === 1) return -1; if (/(^|\/)index\.html?$/i.test(b) && db === 1) return 1;
      return da - db || a.localeCompare(b);
    });
    var main = pagesList[0];
    var appName = (opts.name || titleOf(files[main].text, pageName(opts.fileName || main))).slice(0, 40);
    var p = normalize({ id: opts.id, name: appName, kind: "html", main: main, files: files, app: { name: appName }, pages: pagesList.map(function (path) { return { id: path, title: titleOf(files[path].text, pageName(path)) }; }) });
    if (size(p) > LIMIT) throw new Error("This site is larger than 10 MB once imported. Make pictures and videos smaller, or leave out files the site doesn't use, then try again.");
    return p;
  }
  /** Cleans up an imported project read from storage or a file, keeping app settings in the same shape as builder projects. */
  function normalize(input) {
    var p = input && typeof input === "object" ? input : {};
    var base = C.normalize({ id: p.id, name: p.name, description: p.description, template: "imported", app: p.app, theme: p.theme, pages: [{ id: "home", title: "Home", blocks: [] }] });
    var files = {};
    Object.keys(p.files || {}).forEach(function (k) {
      var path = cleanPath(k), f = p.files[k];
      if (!path || !f || typeof f !== "object") return;
      if (typeof f.text === "string") files[path] = { type: String(f.type || mimeOf(path)), text: f.text };
      else if (typeof f.data === "string" && /^data:[^,]*;base64,/.test(f.data)) files[path] = { type: String(f.type || mimeOf(path)), data: f.data };
    });
    var pagePaths = Object.keys(files).filter(isPage);
    var seen = {}, pages = [];
    (Array.isArray(p.pages) ? p.pages : []).forEach(function (pg) { if (pg && files[pg.id] && !seen[pg.id]) { seen[pg.id] = 1; pages.push({ id: pg.id, title: String(pg.title || pageName(pg.id)).slice(0, 60) }); } });
    pagePaths.sort().forEach(function (path) { if (!seen[path]) { seen[path] = 1; pages.push({ id: path, title: titleOf(files[path].text, pageName(path)) }); } });
    base.kind = "html";
    base.files = files;
    base.pages = pages;
    base.main = files[p.main] && isPage(p.main) ? p.main : (pages[0] ? pages[0].id : "index.html");
    if (!pages.length) { base.files["index.html"] = { type: "text/html", text: blankPage(base.app.name) }; base.pages = [{ id: "index.html", title: base.app.name }]; base.main = "index.html"; }
    delete base.nav;
    return base;
  }
  function blankPage(title) {
    return "<!DOCTYPE html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>" + escText(title || "My page") + "</title>\n<style>\nbody{margin:0;font-family:system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif;color:#1d2433;background:#f6f7fb}\nmain{max-width:760px;margin:0 auto;padding:32px 20px}\nh1{font-size:32px;margin:0 0 12px}\np{line-height:1.6}\n</style>\n</head>\n<body>\n<main>\n<h1>" + escText(title || "My page") + "</h1>\n<p>Tap here to change this text, or add buttons, pictures and more from the Add panel.</p>\n</main>\n</body>\n</html>\n";
  }
  function escText(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function addPage(p, name, copyFrom) {
    var base = (String(name || "page").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "page"), path = base + ".html", n = 2;
    while (p.files[path]) path = base + "-" + (n++) + ".html";
    var html = copyFrom && p.files[copyFrom] ? fileText(p.files[copyFrom]) : blankPage(name || "New page");
    if (copyFrom) html = html.replace(/<title[^>]*>[\s\S]*?<\/title>/i, "<title>" + escText(name || "New page") + "</title>");
    p.files[path] = { type: "text/html", text: html };
    p.pages.push({ id: path, title: String(name || "New page").slice(0, 60) });
    return path;
  }

  /* ---------- one self-contained page, for preview and the single-file download ---------- */
  function cssInline(p, cssPath, css, depth) {
    depth = depth || 0;
    css = css.replace(/@import\s+(?:url\()?\s*["']?([^"')\s]+)["']?\s*\)?\s*;?/gi, function (all, ref) {
      var t = resolve(cssPath, ref); if (!t || !p.files[t] || depth > 4) return all;
      return cssInline(p, t, fileText(p.files[t]), depth + 1);
    });
    return css.replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/gi, function (all, q, ref) {
      var t = resolve(cssPath, ref); if (!t || !p.files[t]) return all;
      return "url(\"" + fileDataUrl(t, p.files[t]) + "\")";
    });
  }
  /** The page at `path` as one HTML file, with its styles, scripts and pictures inside it. */
  function inline(p, path, opts) {
    opts = opts || {};
    var html = fileText(p.files[path] || { text: "" });
    var doc = new DOMParser().parseFromString(html, "text/html");
    Array.prototype.slice.call(doc.querySelectorAll('link[rel~="stylesheet"][href]')).forEach(function (l) {
      var t = resolve(path, l.getAttribute("href")); if (!t || !p.files[t]) return;
      var st = doc.createElement("style"); if (l.media) st.media = l.media;
      st.textContent = cssInline(p, t, fileText(p.files[t])); l.replaceWith(st);
    });
    Array.prototype.slice.call(doc.querySelectorAll("style")).forEach(function (st) { st.textContent = cssInline(p, path, st.textContent); });
    Array.prototype.slice.call(doc.querySelectorAll("[style]")).forEach(function (el) { el.setAttribute("style", cssInline(p, path, el.getAttribute("style"))); });
    // Resolve module imports relative to each original file, including cycles.
    // Each module gets one private import-map key, even in a nested ZIP.
    const imports=Object.create(null);
    function moduleCode(source,base){
      return source.replace(/(\b(?:from|import)\s*(?:\(\s*)?)(["'])(\.{1,2}\/[^"'\n]+|\/[^/"'\n][^"'\n]*)\2/g,function(match,prefix,q,ref){
        const target=resolve(base,ref);
        if(!target||!Object.hasOwn(p.files,target)||!/\.m?js$/i.test(target))return match;
        const key="iab-module:"+encodeURIComponent(target);
        if(!Object.hasOwn(imports,key)){
          imports[key]="";
          const text=moduleCode(fileText(p.files[target]),target);
          imports[key]=fileDataUrl(target,{type:"text/javascript",text});
        }
        return prefix+q+key+q;
      });
    }
    for(const script of doc.querySelectorAll('script[type="module"]')){
      const target=resolve(path,script.getAttribute("src"));
      if(script.hasAttribute("src")&&(!target||!Object.hasOwn(p.files,target)))continue;
      const text=target?fileText(p.files[target]):script.textContent;
      script.removeAttribute("src");
      script.textContent=moduleCode(text,target||path).replace(/<\/script/gi,"<\\/script");
    }
    if(Object.keys(imports).length){
      const map=doc.createElement("script");
      map.type="importmap";map.textContent=JSON.stringify({imports});
      doc.head.prepend(map);
    }
    Array.prototype.slice.call(doc.querySelectorAll("script[src]")).forEach(function (s) {
      var t = resolve(path, s.getAttribute("src")); if (!t || !p.files[t]) return;
      if(s.hasAttribute("defer")){
        s.setAttribute("src",fileDataUrl(t,p.files[t]));return;
      }
      s.removeAttribute("src"); s.textContent = fileText(p.files[t]).replace(/<\/script/gi, "<\\/script");
    });
    ["src", "poster", "data-src"].forEach(function (attr) {
      Array.prototype.slice.call(doc.querySelectorAll("[" + attr + "]")).forEach(function (el) {
        if (el.tagName === "SCRIPT" || el.tagName === "IFRAME") return;
        var t = resolve(path, el.getAttribute(attr)); if (t && p.files[t]) el.setAttribute(attr, fileDataUrl(t, p.files[t]));
      });
    });
    Array.prototype.slice.call(doc.querySelectorAll("[srcset]")).forEach(function (el) {
      el.setAttribute("srcset", el.getAttribute("srcset").split(",").map(function (part) {
        var bits = part.trim().split(/\s+/), t = resolve(path, bits[0]);
        if (t && p.files[t]) bits[0] = fileDataUrl(t, p.files[t]);
        return bits.join(" ");
      }).join(", "));
    });
    Array.prototype.slice.call(doc.querySelectorAll('link[rel~="icon"][href]')).forEach(function (l) { var t = resolve(path, l.getAttribute("href")); if (t && p.files[t]) l.setAttribute("href", fileDataUrl(t, p.files[t])); });
    if (opts.nav) {
      // In the preview, links to the project's other pages open them in place.
      Array.prototype.slice.call(doc.querySelectorAll("a[href]")).forEach(function (a) {
        var t = resolve(path, a.getAttribute("href")); if (t && p.files[t] && isPage(t)) a.setAttribute("data-iab-page", t);
      });
      var s = doc.createElement("script");
      s.textContent = "document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[data-iab-page]');if(!a)return;e.preventDefault();parent.postMessage({type:'iab-page',page:a.getAttribute('data-iab-page')},'*')},true);";
      (doc.body || doc.documentElement).appendChild(s);
    }
    if (opts.preview) {
      // The preview frame is kept apart from the builder, so browser storage isn't available there: pages get one in memory.
      var sh = doc.createElement("script");
      sh.textContent = "(function(){function M(){var d={};return{getItem:function(k){return Object.prototype.hasOwnProperty.call(d,k)?d[k]:null},setItem:function(k,v){d[k]=String(v)},removeItem:function(k){delete d[k]},clear:function(){d={}},key:function(i){return Object.keys(d)[i]||null},get length(){return Object.keys(d).length}}}['localStorage','sessionStorage'].forEach(function(n){try{window[n].length}catch(e){try{Object.defineProperty(window,n,{value:M(),configurable:true})}catch(x){}}})})();";
      var head = doc.head || doc.documentElement;
      head.insertBefore(sh, head.firstChild);
    }
    var dt = /^\s*<!doctype[^>]*>/i.exec(html);
    return (dt ? dt[0] : "<!DOCTYPE html>") + "\n" + doc.documentElement.outerHTML;
  }

  /* ---------- ZIP for downloads and builds ---------- */
  function zipFiles(p) {
    var out = Object.keys(p.files).sort().map(function (k) { return { name: k, data: fileBytes(p.files[k]) }; });
    if (!p.files["index.html"]) {
      // Android opens index.html first: when the main page has another name, index.html sends people there.
      var target = relative("index.html", p.main);
      out.unshift({ name: "index.html", data: new TextEncoder().encode("<!DOCTYPE html><html><head><meta charset=\"utf-8\"><meta http-equiv=\"refresh\" content=\"0;url=" + target + "\"><title>" + escText(p.app.name) + "</title></head><body><a href=\"" + target + "\">Open " + escText(p.app.name) + "</a></body></html>") });
    }
    return out;
  }

  /* ---------- checks before a build ---------- */
  function validate(p, opts) {
    var issues = C.validate({ app: p.app, nav: { type: "none" }, pages: [{ id: "x", title: "x", blocks: [{ id: "b", type: "text", props: { text: "x" } }] }] }, opts).filter(function (i) { return i.fix && i.fix.tab === "app"; });
    function add(level, message, fix) { issues.push({ level: level, message: message, fix: fix || null }); }
    if (!p.pages.length) add("error", "Add at least one page.", { tab: "pages" });
    var external = {}, broken = [];
    p.pages.forEach(function (pg) {
      var html = fileText(p.files[pg.id]);
      var doc = new DOMParser().parseFromString(html, "text/html");
      Array.prototype.slice.call(doc.querySelectorAll("a[href],link[href],script[src],img[src],source[src],video[src],audio[src]")).forEach(function (el) {
        var ref = el.getAttribute("href") || el.getAttribute("src");
        if (/^http:\/\//i.test(ref) && el.tagName !== "A") external.http = 1;
        else if (/^(https:)?\/\//i.test(ref) && el.tagName !== "A") external.web = 1;
        var t = resolve(pg.id, ref);
        if (t && !p.files[t] && !/\/$/.test(t) && broken.length < 6 && !(el.tagName === "A" && /\.php$|^api\//.test(t))) broken.push({ page: pg.title, ref: ref });
      });
      if (!doc.body || !doc.body.textContent.trim() && !doc.querySelector("img,svg,canvas,video,iframe")) add("warning", "The page \u201c" + pg.title + "\u201d looks empty. If it builds itself with scripts, check it in Preview.", { tab: "pages", page: pg.id });
    });
    broken.forEach(function (b) { add("warning", "On \u201c" + b.page + "\u201d, " + b.ref + " isn't in the project, so it won't load in the app.", { tab: "code" }); });
    if (external.http) add("warning", "Some files load from http:// addresses. Android blocks those; use https:// links or add the files to the project.", { tab: "code" });
    else if (external.web) add("warning", "Some styles, scripts or pictures load from other websites, so those parts need internet in the app.", { tab: "code" });
    if (size(p) > LIMIT) add("error", "The project is larger than 10 MB. Make pictures smaller or remove unused files.", { tab: "code" });
    return issues;
  }

  var api = { fromFiles: fromFiles, normalize: normalize, resolve: resolve, relative: relative, inline: inline, zipFiles: zipFiles, validate: validate, addPage: addPage, blankPage: blankPage,
    fileText: fileText, fileBytes: fileBytes, fileDataUrl: fileDataUrl, dataUrl: dataUrl, bytesFromDataUrl: bytesFromDataUrl, b64FromBytes: b64FromBytes,
    mimeOf: mimeOf, isText: isText, isPage: isPage, titleOf: titleOf, size: size, LIMIT: LIMIT, cleanPath: cleanPath };
  root.IABuilderHtml = api;
})(typeof window !== "undefined" ? window : globalThis);
