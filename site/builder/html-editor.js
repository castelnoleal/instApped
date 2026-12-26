/* instApped builder: the live editor for imported HTML pages.
   The page is shown in a frame on this site with its scripts switched off (a content security policy
   and renamed script tags), so nothing in an imported page can run here or reach the account. People
   select any element, type over text, drag elements to a new place (in the flow, or freely), add
   buttons and ready-made features, and change styles. Saving turns the page back into the original
   HTML with the changes, its scripts and its own file references restored. */
(function (root) {
  "use strict";
  var HP = root.IABuilderHtml;
  var UI = "data-iab-ui";
  var CSP = "default-src * data: blob: 'unsafe-inline'; script-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'; frame-src 'none'";
  var TEXT_TAGS = /^(H[1-6]|P|A|BUTTON|SPAN|LI|LABEL|STRONG|EM|B|I|SMALL|TD|TH|FIGCAPTION|BLOCKQUOTE|DT|DD|CAPTION|SUMMARY|LEGEND|Q|CITE|MARK|U|S|TIME|CODE)$/;
  var CONTAINERS = /^(BODY|MAIN|SECTION|DIV|ARTICLE|HEADER|FOOTER|NAV|ASIDE|FORM|UL|OL|FIGURE|DETAILS|FIELDSET|TD|LI|BLOCKQUOTE)$/;
  var SINGLE_LINE = /^(H[1-6]|A|BUTTON|SPAN|LABEL|LI|SUMMARY|SMALL|STRONG|EM|B|I|TIME|CAPTION|LEGEND|DT|TH|TD)$/;
  var VOID = /^(IMG|INPUT|BR|HR|META|LINK|SOURCE|TRACK|WBR|AREA|COL|EMBED)$/;

  function Editor(frame, opts) {
    this.frame = frame;
    this.o = opts || {};
    this.blobs = {}; // project path -> blob: URL
    this.back = {};  // blob: URL -> project path
    this.undo = []; this.redo = [];
    this.sel = null; this.mode = "flow"; this.editing = null;
  }
  var E = Editor.prototype;

  /* ---------- loading a page ---------- */
  E.blobFor = function (path) {
    var f = this.o.project().files[path];
    if (!f) return null;
    if (this.blobs[path] && this.blobs[path].f === f) return this.blobs[path].u;
    var u = URL.createObjectURL(new Blob([HP.fileBytes(f)], { type: f.type || HP.mimeOf(path) }));
    this.blobs[path] = { u: u, f: f }; this.back[u] = path;
    return u;
  };
  E.cssWithBlobs = function (fromPath, css) {
    var self = this, p = this.o.project();
    return css.replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/gi, function (all, q, ref) {
      var t = HP.resolve(fromPath, ref); if (!t || !p.files[t]) return all;
      return "url(\"" + self.blobFor(t) + "\")";
    });
  };
  E.prepare = function (path) {
    var self = this, p = this.o.project(), html = HP.fileText(p.files[path] || { text: "" });
    this.doctype = (/^\s*<!doctype[^>]*>/i.exec(html) || ["<!DOCTYPE html>"])[0].trim();
    var doc = new DOMParser().parseFromString(html, "text/html");
    var all = function (sel) { return Array.prototype.slice.call(doc.querySelectorAll(sel)); };
    all("script").forEach(function (s) { if (s.hasAttribute("type")) s.setAttribute("data-iab-type", s.getAttribute("type")); else s.setAttribute("data-iab-notype", ""); s.setAttribute("type", "text/x-iab-off"); });
    all("*").forEach(function (el) {
      Array.prototype.slice.call(el.attributes).forEach(function (a) {
        if (/^on/i.test(a.name)) { el.setAttribute("data-iab-on-" + a.name.slice(2).toLowerCase(), a.value); el.removeAttribute(a.name); }
      });
      if (el.hasAttribute("style")) { el.setAttribute("data-iab-style0", el.getAttribute("style")); el.setAttribute("style", self.cssWithBlobs(path, el.getAttribute("style"))); }
    });
    all("iframe[src],iframe[srcdoc],object,embed").forEach(function (f) {
      ["src", "srcdoc", "data"].forEach(function (a) { if (f.hasAttribute(a)) { f.setAttribute("data-iab-x-" + a, f.getAttribute(a)); f.removeAttribute(a); } });
      f.setAttribute("data-iab-embed", "");
    });
    all('link[rel~="stylesheet"][href]').forEach(function (l) {
      var t = HP.resolve(path, l.getAttribute("href")); if (!t || !p.files[t]) return;
      var st = doc.createElement("style");
      st.setAttribute("data-iab-css", l.outerHTML);
      if (l.media) st.media = l.media;
      st.textContent = self.cssWithBlobs(t, HP.fileText(p.files[t]));
      l.replaceWith(st);
    });
    all("style:not([data-iab-css])").forEach(function (st) { st.setAttribute("data-iab-css0", st.textContent); st.textContent = self.cssWithBlobs(path, st.textContent); });
    ["src", "poster", "href"].forEach(function (attr) {
      all("[" + attr + "]").forEach(function (el) {
        if (el.tagName === "SCRIPT" || el.tagName === "A" || el.tagName === "AREA" || el.tagName === "BASE" || (attr === "href" && el.tagName !== "LINK" && el.tagName !== "IMAGE" && el.tagName !== "USE")) return;
        var t = HP.resolve(path, el.getAttribute(attr)); if (t && p.files[t]) el.setAttribute(attr, self.blobFor(t));
      });
    });
    all("[srcset]").forEach(function (el) {
      el.setAttribute("data-iab-srcset0", el.getAttribute("srcset"));
      el.setAttribute("srcset", el.getAttribute("srcset").split(",").map(function (part) { var b = part.trim().split(/\s+/), t = HP.resolve(path, b[0]); if (t && p.files[t]) b[0] = self.blobFor(t); return b.join(" "); }).join(", "));
    });
    var head = doc.head || doc.documentElement.insertBefore(doc.createElement("head"), doc.body);
    var meta = doc.createElement("meta"); meta.setAttribute("http-equiv", "Content-Security-Policy"); meta.setAttribute("content", CSP); meta.setAttribute(UI, "");
    head.insertBefore(meta, head.firstChild);
    var ui = doc.createElement("style"); ui.setAttribute(UI, "");
    ui.textContent = "[data-iab-embed]{min-height:60px;background:repeating-linear-gradient(45deg,#eef0f5,#eef0f5 10px,#e4e7ee 10px,#e4e7ee 20px)!important}" +
      "[contenteditable=true]{outline:2px dashed #e0a52e!important;outline-offset:2px;cursor:text}" +
      "html.iab-dragging,html.iab-dragging *{cursor:grabbing!important;user-select:none!important}" +
      "html.iab-free [data-iab-sel]{cursor:move}[data-iab-ui] button{touch-action:none}" +
      "img,a,[draggable]{-webkit-user-drag:none;user-drag:none}";
    head.appendChild(ui);
    return { html: this.doctype + "\n" + doc.documentElement.outerHTML };
  };
  E.load = function (path, keepHistory) {
    var self = this;
    this.path = path;
    if (!keepHistory) { this.undo = []; this.redo = []; }
    this.sel = null; this.editing = null;
    var prep = this.prepare(path);
    return new Promise(function (ok) {
      self.frame.onload = function () { self.attach(); self.base = self.serialize(); ok(); };
      self.frame.srcdoc = prep.html;
    });
  };

  /* ---------- turning the edited page back into its own HTML ---------- */
  E.serialize = function () {
    var self = this, doc = this.frame.contentDocument;
    if (!doc || !doc.documentElement) return "";
    var clone = doc.documentElement.cloneNode(true);
    var all = function (sel) { return Array.prototype.slice.call(clone.querySelectorAll(sel)); };
    all("[" + UI + "]").forEach(function (n) { n.remove(); });
    all("[data-iab-ce]").forEach(function (n) { n.removeAttribute("contenteditable"); n.removeAttribute("data-iab-ce"); });
    all("[data-iab-sel]").forEach(function (n) { n.removeAttribute("data-iab-sel"); });
    all("script[data-iab-type]").forEach(function (s) { s.setAttribute("type", s.getAttribute("data-iab-type")); s.removeAttribute("data-iab-type"); });
    all("script[data-iab-notype]").forEach(function (s) { s.removeAttribute("type"); s.removeAttribute("data-iab-notype"); });
    all("*").forEach(function (el) {
      Array.prototype.slice.call(el.attributes).forEach(function (a) {
        if (a.name.indexOf("data-iab-on-") === 0) { el.setAttribute("on" + a.name.slice(12), a.value); el.removeAttribute(a.name); }
        else if (a.name.indexOf("data-iab-x-") === 0) { el.setAttribute(a.name.slice(11), a.value); el.removeAttribute(a.name); }
      });
      if (el.hasAttribute("data-iab-embed")) el.removeAttribute("data-iab-embed");
      if (el.hasAttribute("data-iab-style0")) {
        // Unchanged inline styles go back exactly as written; changed ones keep the change, with file references restored below.
        var now = el.getAttribute("style") || "", orig = el.getAttribute("data-iab-style0");
        if (now === self.cssWithBlobs(self.path, orig)) el.setAttribute("style", orig);
        el.removeAttribute("data-iab-style0");
      }
      if (el.hasAttribute("data-iab-srcset0")) { el.setAttribute("srcset", el.getAttribute("data-iab-srcset0")); el.removeAttribute("data-iab-srcset0"); }
    });
    all("style[data-iab-css]").forEach(function (st) {
      var tpl = clone.ownerDocument.createElement("template"); tpl.innerHTML = st.getAttribute("data-iab-css");
      st.replaceWith(tpl.content.firstChild || tpl.content);
    });
    // <style> blocks go back exactly as they were written.
    all("style[data-iab-css0]").forEach(function (st) { st.textContent = st.getAttribute("data-iab-css0"); st.removeAttribute("data-iab-css0"); });
    clone.classList.remove("iab-dragging", "iab-free"); if (!clone.getAttribute("class")) clone.removeAttribute("class");
    var html = this.doctype + "\n" + clone.outerHTML;
    // blob: addresses become the page's own references to its files again.
    Object.keys(this.back).forEach(function (u) { if (html.indexOf(u) >= 0) html = html.split(u).join(HP.relative(self.path, self.back[u])); });
    return html.replace(/\s*\n?$/, "\n");
  };
  E.commit = function (label, mergeKey) {
    var html = this.serialize();
    if (html === this.base) return;
    var now = Date.now();
    if (!(mergeKey && this.lastKey === mergeKey && now - this.lastAt < 1500)) { this.undo.push({ path: this.path, html: this.base, label: label || "Change", at: now }); if (this.undo.length > 80) this.undo.shift(); }
    else if (this.undo.length) this.undo[this.undo.length - 1].at = now;
    this.lastKey = mergeKey || null; this.lastAt = now;
    this.redo = [];
    this.base = html;
    if (this.o.onChange) this.o.onChange(this.path, html, label);
  };
  // A history step is a page's whole HTML (or, with file: true, a stylesheet's or script's text) from before a change.
  E.applyHistory = function (from, to) {
    var st = from.pop(); if (!st) return false;
    var proj = this.o.project(), f = proj.files[st.path];
    var cur = !st.file && st.path === this.path ? this.base : (f ? f.text : "");
    to.push({ path: st.path, html: cur, label: st.label, at: st.at, file: st.file });
    if (st.file) {
      proj.files[st.path] = { type: (f && f.type) || "text/plain", text: st.html };
      if (this.o.onFile) this.o.onFile(st.path, st.html);
      this.lastLoad = this.load(this.path, true);
      return true;
    }
    if (f) f.text = st.html;
    if (this.o.onChange) this.o.onChange(st.path, st.html, "history");
    this.lastLoad = this.load(st.path, true);
    return true;
  };
  /** Adds a step made outside the canvas, such as typing in the code. Steps made close together on the same file count as one. */
  E.pushHistory = function (path, before, label, file) {
    var now = Date.now(), top = this.undo[this.undo.length - 1];
    if (top && top.path === path && !!top.file === !!file && top.label === label && now - top.at < 2500) top.at = now;
    else { this.undo.push({ path: path, html: before, label: label, at: now, file: !!file }); if (this.undo.length > 80) this.undo.shift(); }
    this.redo = [];
  };
  E.doUndo = function () { this.endEdit(); return this.applyHistory(this.undo, this.redo); };
  E.doRedo = function () { this.endEdit(); return this.applyHistory(this.redo, this.undo); };

  /* ---------- the overlay: hover, selection, toolbar and drop line ---------- */
  E.attach = function () {
    var self = this, doc = this.frame.contentDocument, win = this.frame.contentWindow;
    this.doc = doc; this.win = win;
    var layer = doc.createElement("div"); layer.setAttribute(UI, "");
    layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483646";
    layer.innerHTML = '<div data-k="hover" style="position:fixed;border:1.5px solid #6d8cff;pointer-events:none;display:none;border-radius:2px"></div>' +
      '<div data-k="sel" style="position:fixed;border:2px solid #3157d5;pointer-events:none;display:none;border-radius:2px;box-shadow:0 0 0 9999px rgba(49,87,213,.04)"><span data-k="tag" style="position:absolute;left:-2px;top:-22px;background:#3157d5;color:#fff;font:600 11px/20px system-ui,sans-serif;padding:0 7px;border-radius:5px 5px 5px 0;white-space:nowrap"></span></div>' +
      '<div data-k="line" style="position:fixed;background:#e0a52e;pointer-events:none;display:none;border-radius:2px;box-shadow:0 0 0 2px rgba(224,165,46,.25)"></div>' +
      '<div data-k="bar" style="position:fixed;display:none;pointer-events:auto;background:#101a2e;border-radius:10px;padding:3px;gap:2px;box-shadow:0 6px 18px rgba(0,0,0,.25)"></div>';
    doc.documentElement.appendChild(layer);
    this.layer = layer;
    this.k = {}; Array.prototype.slice.call(layer.querySelectorAll("[data-k]")).forEach(function (n) { self.k[n.getAttribute("data-k")] = n; });
    var bar = this.k.bar;
    var btn = function (act, title, path) { return '<button type="button" data-act="' + act + '" title="' + title + '" aria-label="' + title + '" style="all:unset;cursor:pointer;width:30px;height:28px;display:inline-grid;place-items:center;border-radius:7px;color:#fff"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + path + '"/></svg></button>'; };
    bar.innerHTML = btn("drag", "Drag to move", "M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3") +
      btn("parent", "Select the part around it", "M12 19V5M5 12l7-7 7 7") +
      btn("up", "Move up", "M7 14l5-5 5 5") + btn("down", "Move down", "M7 10l5 5 5-5") +
      btn("dup", "Duplicate", "M9 9h11v11H9zM5 15H4V4h11v1") + btn("del", "Delete", "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3");
    bar.style.display = "none";
    Array.prototype.slice.call(bar.querySelectorAll("button")).forEach(function (b) {
      b.addEventListener("mouseenter", function () { b.style.background = "rgba(255,255,255,.14)"; });
      b.addEventListener("mouseleave", function () { b.style.background = ""; });
    });
    bar.addEventListener("pointerdown", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      e.preventDefault(); e.stopPropagation();
      var act = b.getAttribute("data-act");
      if (act === "drag") return self.startDrag(e, self.sel, false);
      if (act === "parent") return self.selectParent();
      if (act === "up") return self.move(-1);
      if (act === "down") return self.move(1);
      if (act === "dup") return self.duplicate();
      if (act === "del") return self.remove();
    }, true);
    var isUi = function (n) { return n && n.closest && n.closest("[" + UI + "]"); };
    doc.addEventListener("mouseover", function (e) { if (self.dragging || isUi(e.target)) return; self.hover = e.target; self.paint(); }, true);
    doc.addEventListener("mouseout", function (e) { if (!e.relatedTarget) { self.hover = null; self.paint(); } }, true);
    doc.addEventListener("click", function (e) {
      if (isUi(e.target)) return;
      if (self.editing && self.editing.contains(e.target)) return;
      e.preventDefault(); e.stopPropagation();
      if (self.suppressClick) { self.suppressClick = false; return; }
      self.endEdit();
      self.select(e.target);
    }, true);
    doc.addEventListener("dblclick", function (e) { if (isUi(e.target)) return; e.preventDefault(); self.select(e.target); self.startEdit(e.target); }, true);
    doc.addEventListener("submit", function (e) { e.preventDefault(); }, true);
    // The browser's own drag (of pictures, links or selected text) would fight with moving parts.
    doc.addEventListener("dragstart", function (e) { if (!(self.editing && self.editing.contains(e.target))) e.preventDefault(); }, true);
    doc.addEventListener("pointerdown", function (e) {
      if (isUi(e.target) || e.button !== 0) return;
      if (self.editing && self.editing.contains(e.target)) return;
      var t = e.target;
      // With a finger, dragging the page scrolls it; parts move with the toolbar's move handle instead.
      if (e.pointerType === "mouse" && self.sel && (t === self.sel || self.sel.contains(t)) && self.sel !== doc.body) { e.preventDefault(); self.armDrag(e); }
    }, true);
    doc.addEventListener("keydown", function (e) { self.key(e); }, true);
    win.addEventListener("scroll", function () { self.paint(); }, true);
    win.addEventListener("resize", function () { self.paint(); });
    doc.documentElement.classList.toggle("iab-free", this.mode === "free");
  };
  E.paint = function () {
    if (!this.k) return;
    var k = this.k, self = this;
    function place(box, el, pad) {
      if (!el || !el.getBoundingClientRect || !el.isConnected) { box.style.display = "none"; return null; }
      var r = el.getBoundingClientRect(); pad = pad || 0;
      box.style.display = "block"; box.style.left = (r.left - pad) + "px"; box.style.top = (r.top - pad) + "px"; box.style.width = (r.width + pad * 2) + "px"; box.style.height = (r.height + pad * 2) + "px";
      return r;
    }
    place(k.hover, this.hover && this.hover !== this.sel && !this.dragging ? this.hover : null, 1);
    var r = place(k.sel, this.sel, 2);
    if (r && this.sel) {
      k.tag.textContent = this.label(this.sel);
      k.tag.style.top = r.top < 26 ? "auto" : "-22px"; k.tag.style.bottom = r.top < 26 ? "-22px" : "auto";
      if (!this.dragging && this.sel !== this.doc.body && !this.editing) {
        var vw = this.win.innerWidth, vh = this.win.innerHeight;
        k.bar.style.display = "flex";
        var bw = k.bar.offsetWidth || 190, bh = 34;
        var left = Math.min(Math.max(4, r.right - bw), vw - bw - 4), top = r.top - bh - 8;
        if (top < 4) top = Math.min(r.bottom + 8, vh - bh - 4);
        k.bar.style.left = left + "px"; k.bar.style.top = top + "px";
      } else k.bar.style.display = "none";
    } else k.bar.style.display = "none";
  };
  E.label = function (el) {
    var names = { A: "Link", BUTTON: "Button", IMG: "Picture", P: "Text", H1: "Heading", H2: "Heading", H3: "Heading", H4: "Heading", H5: "Heading", H6: "Heading", UL: "List", OL: "List", LI: "List item", SECTION: "Section", HEADER: "Header", FOOTER: "Footer", NAV: "Menu", FORM: "Form", INPUT: "Input", TEXTAREA: "Text box", SELECT: "Choice", VIDEO: "Video", AUDIO: "Audio", BODY: "Page", MAIN: "Main", DIV: "Box", SPAN: "Text", TABLE: "Table", IFRAME: "Embed", LABEL: "Label", ARTICLE: "Article", ASIDE: "Side box", FIGURE: "Figure", HR: "Divider", SVG: "Drawing" };
    var tag = el.tagName.toUpperCase();
    var n = names[tag] || tag.toLowerCase();
    var cls = el.id ? "#" + el.id : (el.classList && el.classList[0] ? "." + el.classList[0] : "");
    return n + (cls ? " " + cls.slice(0, 24) : "");
  };

  /* ---------- selecting ---------- */
  E.select = function (el) {
    if (el && el.closest && el.closest("[" + UI + "]")) return;
    if (el && (el === this.doc.documentElement || el === this.doc.head)) el = this.doc.body;
    if (this.sel && this.sel !== el && this.sel.removeAttribute) this.sel.removeAttribute("data-iab-sel");
    this.sel = el || null;
    if (el && el.setAttribute && el !== this.doc.body) el.setAttribute("data-iab-sel", "");
    this.paint();
    if (this.o.onSelect) this.o.onSelect(this.info());
  };
  E.selectParent = function () { if (this.sel && this.sel.parentElement && this.sel !== this.doc.body) this.select(this.sel.parentElement); };
  E.selectPath = function (i) { var chain = this.chain(); if (chain[i]) this.select(chain[i]); };
  E.chain = function () { var out = [], n = this.sel; while (n && n.nodeType === 1 && n !== this.doc.documentElement) { out.unshift(n); n = n.parentElement; } return out; };
  E.info = function () {
    var el = this.sel;
    if (!el) return null;
    var cs = this.win.getComputedStyle(el);
    var simpleText = TEXT_TAGS.test(el.tagName) && !Array.prototype.some.call(el.children, function (c) { return !/^(BR|B|I|STRONG|EM|SPAN|SMALL|U|S|MARK|CODE)$/.test(c.tagName); });
    return {
      tag: el.tagName.toLowerCase(), label: this.label(el), isBody: el === this.doc.body,
      chain: this.chain().map(this.label.bind(this)),
      text: simpleText ? el.textContent : null,
      href: el.tagName === "A" ? this.ref(el.getAttribute("href")) : null,
      target: el.getAttribute("target") || "",
      src: el.tagName === "IMG" ? this.ref(el.getAttribute("src")) : null,
      alt: el.tagName === "IMG" ? el.getAttribute("alt") || "" : null,
      placeholder: /^(INPUT|TEXTAREA)$/.test(el.tagName) ? el.getAttribute("placeholder") || "" : null,
      id: el.id || "", cls: el.getAttribute("class") || "",
      style: { color: cs.color, background: cs.backgroundColor, fontSize: parseFloat(cs.fontSize) || 16, fontWeight: cs.fontWeight, fontStyle: cs.fontStyle, textAlign: cs.textAlign, padding: parseFloat(cs.paddingTop) || 0, margin: parseFloat(cs.marginTop) || 0, radius: parseFloat(cs.borderTopLeftRadius) || 0, width: el.style.width || "", display: cs.display, hasBgImage: cs.backgroundImage && cs.backgroundImage !== "none", position: el.style.position, left: el.style.left, top: el.style.top },
      html: this.cleanOuter(el)
    };
  };
  /** Where an element sits in the saved page: [start, end] in the text that serialize() gives. */
  E.locate = function (el) {
    el = el || this.sel;
    if (!el || !el.parentNode || !this.doc || el === this.doc.documentElement) return null;
    var MARK = "data-iab-loc", END = "iab-loc-end", c = this.doc.createComment(END);
    el.setAttribute(MARK, "1");
    if (el.nextSibling) el.parentNode.insertBefore(c, el.nextSibling); else el.parentNode.appendChild(c);
    var html;
    try { html = this.serialize(); } finally { el.removeAttribute(MARK); c.remove(); }
    var m = " " + MARK + '="1"', i = html.indexOf(m), j = html.indexOf("<!--" + END + "-->");
    if (i < 0 || j < 0) return null;
    var start = html.lastIndexOf("<", i), end = j - m.length;
    return start >= 0 && end > start ? [start, end] : null;
  };
  E.ref = function (v) { if (!v) return ""; return this.back[v] ? HP.relative(this.path, this.back[v]) : v; };
  E.cleanOuter = function (el) {
    var c = el.cloneNode(true), self = this;
    [c].concat(Array.prototype.slice.call(c.querySelectorAll("*"))).forEach(function (n) {
      n.removeAttribute("data-iab-sel"); if (n.hasAttribute("data-iab-ce")) { n.removeAttribute("contenteditable"); n.removeAttribute("data-iab-ce"); }
      n.removeAttribute("data-iab-style0"); n.removeAttribute("data-iab-srcset0");
    });
    var h = c.outerHTML;
    Object.keys(this.back).forEach(function (u) { if (h.indexOf(u) >= 0) h = h.split(u).join(HP.relative(self.path, self.back[u])); });
    return h;
  };

  /* ---------- typing over text ---------- */
  E.startEdit = function (el) {
    if (!el || VOID.test(el.tagName) || el === this.doc.body && el.children.length) return;
    this.endEdit();
    this.editing = el;
    el.setAttribute("contenteditable", "true"); el.setAttribute("data-iab-ce", "");
    el.focus();
    try { var r = this.doc.createRange(); r.selectNodeContents(el); r.collapse(false); var s = this.win.getSelection(); s.removeAllRanges(); s.addRange(r); } catch (e) {}
    var self = this;
    el.addEventListener("blur", function onBlur() { el.removeEventListener("blur", onBlur); if (self.editing === el) self.endEdit(); });
    this.paint();
  };
  E.endEdit = function (silent) {
    var el = this.editing; if (!el) return;
    this.editing = null;
    el.removeAttribute("contenteditable"); el.removeAttribute("data-iab-ce");
    if (!silent) this.commit("Text");
    this.paint();
  };
  E.key = function (e) {
    var mod = e.ctrlKey || e.metaKey;
    if (this.editing) {
      if (e.key === "Escape" || (e.key === "Enter" && !e.shiftKey && SINGLE_LINE.test(this.editing.tagName))) { e.preventDefault(); this.endEdit(); }
      return;
    }
    if (mod && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) this.doRedo(); else this.doUndo(); if (this.o.onHistory) this.o.onHistory(); return; }
    if (mod && e.key.toLowerCase() === "y") { e.preventDefault(); this.doRedo(); if (this.o.onHistory) this.o.onHistory(); return; }
    if (!this.sel) return;
    if (mod && e.key.toLowerCase() === "d") { e.preventDefault(); this.duplicate(); return; }
    if ((e.key === "Delete" || e.key === "Backspace") && this.sel !== this.doc.body) { e.preventDefault(); this.remove(); return; }
    if (e.key === "Escape") { e.preventDefault(); this.selectParent(); return; }
    if (e.key === "Enter") { e.preventDefault(); this.startEdit(this.sel); return; }
    if (this.mode === "free" && /^Arrow/.test(e.key) && this.sel !== this.doc.body) {
      e.preventDefault(); var step = e.shiftKey ? 10 : 1;
      this.nudge(e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0, e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0);
      this.commit("Move", "nudge");
    }
  };

  /* ---------- changing the page ---------- */
  E.move = function (dir) {
    var el = this.sel; if (!el || el === this.doc.body) return;
    var sib = dir < 0 ? el.previousElementSibling : el.nextElementSibling;
    while (sib && sib.hasAttribute(UI)) sib = dir < 0 ? sib.previousElementSibling : sib.nextElementSibling;
    if (!sib) return;
    if (dir < 0) sib.before(el); else sib.after(el);
    this.paint(); this.commit("Move");
  };
  E.duplicate = function () {
    var el = this.sel; if (!el || el === this.doc.body) return;
    var c = el.cloneNode(true); c.removeAttribute("data-iab-sel"); if (c.id) c.id = c.id + "-copy";
    el.after(c); this.select(c); this.commit("Duplicate");
  };
  E.remove = function () {
    var el = this.sel; if (!el || el === this.doc.body) return;
    var next = el.nextElementSibling || el.previousElementSibling || el.parentElement;
    el.remove(); this.select(next && !next.hasAttribute(UI) ? next : this.doc.body); this.commit("Delete");
  };
  E.nudge = function (dx, dy) {
    var el = this.sel, cs = this.win.getComputedStyle(el);
    if (cs.position === "static") el.style.position = "relative";
    el.style.left = Math.round((parseFloat(el.style.left) || 0) + dx) + "px";
    el.style.top = Math.round((parseFloat(el.style.top) || 0) + dy) + "px";
    this.paint();
  };
  E.setMode = function (m) { this.mode = m === "free" ? "free" : "flow"; if (this.doc) this.doc.documentElement.classList.toggle("iab-free", this.mode === "free"); };
  E.setText = function (v) { if (!this.sel) return; this.sel.textContent = v; this.paint(); this.commit("Text", "text"); };
  E.setAttr = function (name, v, merge) {
    if (!this.sel) return;
    if (v === "" || v == null) this.sel.removeAttribute(name);
    else if ((name === "src" || name === "href") && this.o.project().files[HP.resolve(this.path, v) || ""] && (name === "src" || this.sel.tagName === "LINK")) this.sel.setAttribute(name, this.blobFor(HP.resolve(this.path, v)));
    else this.sel.setAttribute(name, v);
    this.paint(); this.commit("Change", merge ? name : null);
  };
  E.setStyle = function (prop, v, merge) {
    if (!this.sel) return;
    this.sel.style.setProperty(prop, v);
    this.paint(); this.commit("Style", merge ? "style:" + prop : null);
  };
  E.setImage = function (path) {
    if (!this.sel) return;
    var u = this.blobFor(path);
    if (this.sel.tagName === "IMG") { this.sel.setAttribute("src", u); this.sel.removeAttribute("srcset"); this.sel.removeAttribute("data-iab-srcset0"); }
    else this.sel.style.backgroundImage = "url(\"" + u + "\")";
    this.paint(); this.commit("Picture");
  };
  E.replaceHtml = function (html) {
    if (!this.sel) return false;
    var t = this.doc.createElement("template"); t.innerHTML = html.trim();
    var nodes = Array.prototype.slice.call(t.content.childNodes);
    if (!nodes.length) return false;
    var self = this;
    nodes.forEach(function (n) { if (n.nodeType === 1) self.neutralize(n); });
    if (this.sel === this.doc.body) { this.doc.body.innerHTML = ""; nodes.forEach(function (n) { self.doc.body.appendChild(n); }); this.select(this.doc.body); }
    else { var first = nodes.filter(function (n) { return n.nodeType === 1; })[0]; this.sel.replaceWith.apply(this.sel, nodes); this.select(first || this.doc.body); }
    this.commit("HTML");
    return true;
  };
  /** New elements get the same treatment as the page: scripts off, handlers kept aside, project files shown. */
  E.neutralize = function (el) {
    var self = this;
    [el].concat(Array.prototype.slice.call(el.querySelectorAll("*"))).forEach(function (n) {
      if (n.tagName === "SCRIPT") { if (n.hasAttribute("type")) n.setAttribute("data-iab-type", n.getAttribute("type")); else n.setAttribute("data-iab-notype", ""); n.setAttribute("type", "text/x-iab-off"); }
      Array.prototype.slice.call(n.attributes).forEach(function (a) { if (/^on/i.test(a.name)) { n.setAttribute("data-iab-on-" + a.name.slice(2).toLowerCase(), a.value); n.removeAttribute(a.name); } });
      if (/^(IFRAME|OBJECT|EMBED)$/.test(n.tagName)) { ["src", "srcdoc", "data"].forEach(function (a) { if (n.hasAttribute(a)) { n.setAttribute("data-iab-x-" + a, n.getAttribute(a)); n.removeAttribute(a); } }); n.setAttribute("data-iab-embed", ""); }
      ["src", "poster"].forEach(function (a) { if (n.hasAttribute(a) && n.tagName !== "SCRIPT") { var t = HP.resolve(self.path, n.getAttribute(a)); if (t && self.o.project().files[t]) n.setAttribute(a, self.blobFor(t)); } });
    });
  };
  /** Adds new elements from HTML: after the selected element, or inside it when it's an empty box or the page. */
  E.insert = function (html, where) {
    var t = this.doc.createElement("template"); t.innerHTML = html.trim();
    var el = t.content.firstElementChild; if (!el) return;
    var self = this; Array.prototype.slice.call(t.content.children).forEach(function (n) { self.neutralize(n); });
    var nodes = Array.prototype.slice.call(t.content.childNodes);
    if (where && where.ref) this.placeNodes(nodes, where.ref, where.pos);
    else {
      var s = this.sel, body = this.doc.body;
      var mainBox = body.querySelector("main") || body;
      if (!s || s === body) mainBox.append.apply(mainBox, nodes);
      else if (CONTAINERS.test(s.tagName) && !s.children.length && !s.textContent.trim()) s.append.apply(s, nodes);
      else s.after.apply(s, nodes);
    }
    this.select(el);
    try { el.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) {}
    this.commit("Add");
    if (this.o.onInsert) this.o.onInsert(el);
    return el;
  };
  E.placeNodes = function (nodes, ref, pos) {
    if (pos === "inside") ref.append.apply(ref, nodes);
    else if (pos === "before") ref.before.apply(ref, nodes);
    else ref.after.apply(ref, nodes);
  };

  /* ---------- dragging ---------- */
  /** Follows the pointer until it's released. Moves can reach the page itself or the builder around it
      (browsers differ for a frame without scripts of its own), so both are heard, in page coordinates. */
  E.track = function (onMove, onUp) {
    var self = this, doc = this.doc, frame = this.frame, ended = false, last = null;
    function local(ev) {
      if (ev.view === self.win || (ev.target && ev.target.ownerDocument === doc)) return { x: ev.clientX, y: ev.clientY };
      var r = frame.getBoundingClientRect(), sc = r.width / (frame.offsetWidth || r.width) || 1;
      return { x: (ev.clientX - r.left) / sc, y: (ev.clientY - r.top) / sc };
    }
    function mv(ev) { if (ended) return; var p = local(ev); if (last && last.x === p.x && last.y === p.y) return; last = p; onMove(p.x, p.y, ev); }
    function up(ev) { if (ended) return; ended = true; off(); var p = ev && ev.clientX != null ? local(ev) : last || { x: 0, y: 0 }; onUp(p.x, p.y); }
    function noSel(ev) { ev.preventDefault(); }
    var docs = [doc, document];
    function each(fn) {
      docs.forEach(function (d) {
        fn(d, "pointermove", mv); fn(d, "mousemove", mv); fn(d, "pointerup", up); fn(d, "mouseup", up); fn(d, "pointercancel", up); fn(d, "selectstart", noSel);
      });
    }
    function off() { each(function (d, t, f) { d.removeEventListener(t, f, true); }); }
    each(function (d, t, f) { d.addEventListener(t, f, true); });
    return { stop: function () { if (!ended) { ended = true; off(); } } };
  };
  E.armDrag = function (e) {
    var self = this, sx = e.clientX, sy = e.clientY, el = this.sel, t = null;
    t = this.track(function (x, y, ev) {
      if (Math.abs(x - sx) + Math.abs(y - sy) > 6) { t.stop(); self.startDrag(ev, el, false, { x: sx, y: sy }); }
    }, function () {});
  };
  /** Finds where a dragged element would land at a point in the page. */
  E.dropAt = function (x, y, dragged) {
    var doc = this.doc, layer = this.layer;
    layer.style.display = "none";
    var t = doc.elementFromPoint(x, y);
    layer.style.display = "";
    if (!t || t === doc.documentElement) t = doc.body;
    while (t && t !== doc.body && (dragged && (t === dragged || dragged.contains(t)) || VOID.test(t.tagName) && false)) t = t.parentElement;
    if (!t) return null;
    if (dragged && dragged.contains(t)) return null;
    var r = t.getBoundingClientRect();
    if (t === doc.body || (CONTAINERS.test(t.tagName) && !Array.prototype.some.call(t.children, function (c) { return !c.hasAttribute(UI) && c !== dragged; }))) {
      return { ref: t === doc.body ? (doc.body.querySelector("main") || doc.body) : t, pos: "inside", rect: r };
    }
    var parent = t.parentElement, pcs = parent ? this.win.getComputedStyle(parent) : null;
    var row = pcs && (/flex/.test(pcs.display) && !/column/.test(pcs.flexDirection) || /grid/.test(pcs.display) && r.width < parent.getBoundingClientRect().width * 0.7) || /^inline/.test(this.win.getComputedStyle(t).display);
    // Near the middle of a box that holds other elements: drop inside it, at the end.
    if (CONTAINERS.test(t.tagName) && t !== doc.body && r.height > 60 && y > r.top + r.height * 0.3 && y < r.bottom - r.height * 0.3 && x > r.left + r.width * 0.2 && x < r.right - r.width * 0.2 && !row) {
      var last = Array.prototype.filter.call(t.children, function (c) { return !c.hasAttribute(UI) && c !== dragged; }).pop();
      if (last) return { ref: last, pos: "after", rect: last.getBoundingClientRect(), row: false };
    }
    var before = row ? x < r.left + r.width / 2 : y < r.top + r.height / 2;
    return { ref: t, pos: before ? "before" : "after", rect: r, row: row };
  };
  E.showLine = function (d) {
    var l = this.k.line;
    if (!d) { l.style.display = "none"; return; }
    var r = d.rect;
    l.style.display = "block";
    if (d.pos === "inside") { l.style.left = r.left + 6 + "px"; l.style.width = Math.max(20, r.width - 12) + "px"; l.style.top = Math.min(r.bottom - 6, r.top + r.height / 2) + "px"; l.style.height = "4px"; }
    else if (d.row) { l.style.top = r.top + "px"; l.style.height = r.height + "px"; l.style.width = "4px"; l.style.left = (d.pos === "before" ? r.left - 3 : r.right - 1) + "px"; }
    else { l.style.left = r.left + "px"; l.style.width = r.width + "px"; l.style.height = "4px"; l.style.top = (d.pos === "before" ? r.top - 3 : r.bottom - 1) + "px"; }
  };
  E.startDrag = function (e, el, isNew, from) {
    if (!el || el === this.doc.body) return;
    var self = this, doc = this.doc;
    this.endEdit();
    this.dragging = true; this.hover = null; this.dbg = { started: true };
    doc.documentElement.classList.add("iab-dragging");
    var free = this.mode === "free" && !isNew;
    var sx = from ? from.x : e.clientX, sy = from ? from.y : e.clientY;
    var cs = this.win.getComputedStyle(el);
    var baseLeft = parseFloat(el.style.left) || 0, baseTop = parseFloat(el.style.top) || 0;
    if (free && cs.position === "static") el.style.position = "relative";
    el.style.opacity = free ? "" : "0.45";
    var target = null;
    this.track(function (x, y, ev) {
      if (ev && ev.cancelable) ev.preventDefault();
      if (free) { el.style.left = Math.round(baseLeft + x - sx) + "px"; el.style.top = Math.round(baseTop + y - sy) + "px"; self.paint(); return; }
      target = self.dropAt(x, y, el); self.showLine(target);
      self.dbg = { x: Math.round(x), y: Math.round(y), at: target ? (target.ref.id || target.ref.tagName) + ":" + target.pos : "none", moves: (self.dbg && self.dbg.moves || 0) + 1 };
      self.autoScroll(y);
    }, function () {
      doc.documentElement.classList.remove("iab-dragging");
      el.style.opacity = ""; if (!el.getAttribute("style")) el.removeAttribute("style");
      self.dragging = false; self.showLine(null); self.suppressClick = true;
      setTimeout(function () { self.suppressClick = false; }, 50);
      if (!free && target) self.placeNodes([el], target.ref, target.pos);
      self.select(el);
      self.commit("Move");
    });
  };
  E.autoScroll = function (y) {
    var h = this.win.innerHeight;
    if (y < 40) this.win.scrollBy(0, -14); else if (y > h - 40) this.win.scrollBy(0, 14);
  };
  /** Drags a new element in from the Add panel: the pointer is captured by the panel button, so positions come from the parent page. */
  E.dragNew = function (html, ev, captureEl) {
    var self = this, frame = this.frame, doc = this.doc;
    var ghost = document.createElement("div");
    ghost.className = "iab-ghost"; ghost.textContent = captureEl ? captureEl.getAttribute("data-label") || "New" : "New";
    document.body.appendChild(ghost);
    var target = null, moved = false, sx = ev.clientX, sy = ev.clientY;
    function local(e2) { var r = frame.getBoundingClientRect(), sc = r.width / (frame.offsetWidth || r.width); return { x: (e2.clientX - r.left) / sc, y: (e2.clientY - r.top) / sc, inside: e2.clientX >= r.left && e2.clientX <= r.right && e2.clientY >= r.top && e2.clientY <= r.bottom }; }
    function mv(e2) {
      if (Math.abs(e2.clientX - sx) + Math.abs(e2.clientY - sy) > 5) moved = true;
      ghost.style.left = e2.clientX + 12 + "px"; ghost.style.top = e2.clientY + 12 + "px";
      var l = local(e2);
      if (l.inside) { target = self.dropAt(l.x, l.y, null); self.showLine(target); self.autoScroll(l.y); } else { target = null; self.showLine(null); }
    }
    function up(e2) {
      captureEl.removeEventListener("pointermove", mv); captureEl.removeEventListener("pointerup", up); captureEl.removeEventListener("pointercancel", up);
      ghost.remove(); self.showLine(null);
      if (!moved) { self.insert(html); return; }
      if (target) self.insert(html, target);
    }
    try { captureEl.setPointerCapture(ev.pointerId); } catch (x) {}
    captureEl.addEventListener("pointermove", mv); captureEl.addEventListener("pointerup", up); captureEl.addEventListener("pointercancel", up);
  };
  E.destroy = function () { Object.keys(this.blobs).forEach(function (k) { try { URL.revokeObjectURL(this.blobs[k].u); } catch (e) {} }, this); this.blobs = {}; this.back = {}; };

  root.IABuilderHtmlEditor = { create: function (frame, opts) { return new Editor(frame, opts); }, CSP: CSP };
})(window);
