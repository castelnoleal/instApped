/* instApped builder runtime.
 * © 2026 instApped. All rights reserved.
 *
 * Renders a builder project (pages, blocks, navigation, theme) into a working app.
 * The same file runs in the builder's phone preview and inside the built Android app,
 * so what people preview is what they get. It needs no network and no libraries.
 *
 * Every piece of text from the project is written with textContent or escaped, and
 * links are limited to http(s), tel, mailto, sms and WhatsApp, so a project file
 * can't inject script into the app.
 */
(function (root) {
  "use strict";

  /* ---------- icons (24×24, stroke) ---------- */
  var ICONS = {
    home: "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10",
    list: "M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01",
    calendar: "M4 6h16v15H4zM4 10h16M8 3v5M16 3v5",
    user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0",
    users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M18 14a6 6 0 0 1 4 7",
    star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z",
    heart: "M12 20s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9z",
    cart: "M3 4h2l2.5 11h11L21 7H6.2M9 20h.01M18 20h.01",
    bag: "M5 8h14l-1 13H6zM9 8V6a3 3 0 0 1 6 0v2",
    info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7h.01",
    phone: "M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z",
    mail: "M3 5h18v14H3zM3 6l9 7 9-7",
    pin: "M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12zM12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
    clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 3",
    check: "M5 12l5 5L20 7",
    tasks: "M4 4h16v16H4zM8 12l3 3 5-6",
    book: "M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z",
    play: "M7 4l13 8-13 8z",
    music: "M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
    image: "M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15.5 9h.01",
    camera: "M4 7h4l2-3h4l2 3h4v13H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
    settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7.1 19.7l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 14H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.3 7.1l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 3.1V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 20.9 10H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
    search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5",
    bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",
    chat: "M4 5h16v11H9l-5 4z",
    money: "M3 7h18v10H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 10v4M18 10v4",
    chart: "M4 20V10M10 20V4M16 20v-7M22 20H2",
    wallet: "M3 7h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H3zM3 7l12-3v3M17 14h.01",
    activity: "M3 12h4l3-8 4 16 3-8h4",
    leaf: "M5 19c0-9 6-14 15-14 0 9-5 15-14 15zM5 19l8-8",
    ticket: "M3 8a2 2 0 0 0 0 4v4h18v-4a2 2 0 0 1 0-4V4H3zM14 4v16",
    gift: "M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9C9 9 7 4 10 4c2 0 2 5 2 5zM12 9c3 0 5-5 2-5-2 0-2 5-2 5z",
    trophy: "M8 4h8v6a4 4 0 0 1-8 0zM8 6H4a4 4 0 0 0 4 4M16 6h4a4 4 0 0 1-4 4M12 14v4M8 21h8",
    game: "M6 9h12a4 4 0 0 1 0 8c-1.5 0-2.5-1-3.5-2h-5C8.5 16 7.5 17 6 17a4 4 0 0 1 0-8zM8 11v4M6 13h4M16 12h.01M18 14h.01",
    grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
    file: "M6 3h8l5 5v13H6zM14 3v5h5",
    edit: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4",
    link: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",
    globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18",
    plus: "M12 5v14M5 12h14",
    menu: "M4 6h16M4 12h16M4 18h16",
    close: "M6 6l12 12M18 6L6 18",
    right: "M9 5l7 7-7 7",
    back: "M15 5l-7 7 7 7",
    sparkle: "M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z",
    shop: "M4 9l1-5h14l1 5M4 9h16v11H4zM4 9a3 3 0 0 0 5 1 3 3 0 0 0 6 0 3 3 0 0 0 5-1M10 20v-5h4v5",
    coffee: "M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 10h1a3 3 0 0 1 0 6h-1M8 2v3M12 2v3",
    briefcase: "M3 7h18v13H3zM8 7V4h8v3M3 13h18",
    school: "M2 9l10-5 10 5-10 5zM6 11v5c3 2 9 2 12 0v-5M22 9v6",
    trash: "M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3",
    fire: "M12 21c-4 0-7-3-7-7 0-4 4-6 4-10 3 2 5 5 5 8 1-1 2-2 2-4 2 2 3 4 3 6 0 4-3 7-7 7z",
    timer: "M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2 2M9 2h6"
  };
  function icon(name, size) {
    var d = ICONS[name] || ICONS.star;
    var s = size || 22;
    return '<svg class="ia-ic" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
  }

  /* ---------- helpers ---------- */
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  // **bold**, *italic* and line breaks. Everything else stays plain text.
  function richText(v) {
    return esc(v).replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>").replace(/\*([^*\n]+)\*/g, "<i>$1</i>").replace(/\n/g, "<br>");
  }
  var SAFE_IMG = /^(data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,[A-Za-z0-9+/=]+|https:\/\/[^\s"'<>]+)$/i;
  function safeImg(src) { return typeof src === "string" && SAFE_IMG.test(src.trim()) ? src.trim() : ""; }
  function safeMedia(src) { return typeof src === "string" && /^https:\/\/[^\s"'<>]+$/i.test(src.trim()) ? src.trim() : ""; }
  // Turns a button or item action into a link, or "" when it isn't safe.
  function actionHref(a) {
    if (!a || typeof a !== "object") return "";
    var v = String(a.value || "").trim();
    switch (a.type) {
      case "page": return v ? "#/" + encodeURIComponent(v) : "";
      case "url": return /^https?:\/\/[^\s"'<>]+$/i.test(v) ? v : "";
      case "call": return /^\+?[0-9 ()-]{3,20}$/.test(v) ? "tel:" + v.replace(/[^0-9+]/g, "") : "";
      case "sms": return /^\+?[0-9 ()-]{3,20}$/.test(v) ? "sms:" + v.replace(/[^0-9+]/g, "") : "";
      case "email": return /^[^\s@"<>]+@[^\s@"<>]+\.[^\s@"<>]+$/.test(v) ? "mailto:" + v : "";
      case "whatsapp": return /^\+?[0-9 ()-]{6,20}$/.test(v) ? "https://wa.me/" + v.replace(/[^0-9]/g, "") : "";
      case "map": return v ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(v) : "";
      default: return "";
    }
  }
  function linkAttrs(a) {
    var h = actionHref(a);
    if (!h) return "";
    var ext = a.type !== "page";
    return ' href="' + esc(h) + '"' + (ext ? ' target="_blank" rel="noopener"' : "");
  }
  function uid() { return Math.random().toString(36).slice(2, 10); }

  var FONTS = {
    system: 'system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif',
    rounded: 'ui-rounded,"SF Pro Rounded","Nunito","Varela Round",system-ui,sans-serif',
    serif: 'Georgia,"Times New Roman",ui-serif,serif',
    mono: 'ui-monospace,"SF Mono",Menlo,Consolas,monospace',
    condensed: '"Roboto Condensed","Arial Narrow",system-ui,sans-serif'
  };
  function hex(v, d) { return /^#[0-9a-f]{6}$/i.test(String(v || "")) ? v : d; }

  /* ---------- styles ---------- */
  /* Design styles: the same blocks, drawn differently. */
  var LOOKS = [["classic", "Classic"], ["flat", "Flat and open"], ["bold", "Bold outlines"], ["soft", "Soft and floating"], ["paper", "Printed paper"], ["night", "Night glass"]];
  var LOOK_CSS = {
    flat: ".ia-top{background:var(--ia-bg);color:var(--ia-text);font-size:26px;padding-top:calc(22px + env(safe-area-inset-top));padding-bottom:6px}.ia-main{gap:20px}.ia-card,.ia-tile,.ia-stats div,.ia-faq details,.ia-links a{box-shadow:none;border:1px solid color-mix(in srgb,var(--ia-text) 13%,transparent)}.ia-list{background:none;border-radius:0}.ia-row{padding:14px 0;border-bottom-color:color-mix(in srgb,var(--ia-text) 13%,transparent)}.ia-hero{background:var(--ia-primary);padding:34px 22px}.ia-hero h2{font-size:32px}.ia-stats{gap:0}.ia-stats div{border:0;background:none;text-align:left;padding:4px 0}.ia-stats b{font-size:30px}.ia-tabs{border-top:0;background:var(--ia-bg);box-shadow:0 -1px 0 color-mix(in srgb,var(--ia-text) 13%,transparent)}",
    bold: ".ia-app{--ln:2.5px solid var(--ia-text)}.ia-top{border-bottom:var(--ln);font-weight:800;text-transform:uppercase;letter-spacing:.02em}.ia-main{gap:18px}.ia-hero,.ia-card,.ia-list,.ia-tile,.ia-stats div,.ia-faq details,.ia-links a{border:var(--ln);box-shadow:5px 5px 0 var(--ia-text)}.ia-hero{background:var(--ia-accent);color:var(--ia-text)}.ia-hero h2{font-size:32px;font-weight:900;letter-spacing:-.02em}.ia-hero img{opacity:.18}.ia-btn,.ia-btn.light{border:var(--ln);box-shadow:3px 3px 0 var(--ia-text);font-weight:800}.ia-btn:active{transform:translate(3px,3px);box-shadow:none}.ia-btn.light{background:var(--ia-primary);color:var(--ia-on-primary)}.ia-btn.secondary{box-shadow:3px 3px 0 var(--ia-text)}.ia-row{border-bottom:var(--ln)}.ia-tile .ti{border-bottom:var(--ln)}.ia-in{border:var(--ln)}.ia-tabs{border-top:var(--ln)}.ia-tabs a.on{background:var(--ia-accent);color:var(--ia-text);font-weight:800}.ia-h.s{color:var(--ia-text);font-weight:800}",
    soft: ".ia-top{background:none;color:var(--ia-text);justify-content:center;font-size:19px}.ia-app{background:radial-gradient(120% 60% at 100% 0,color-mix(in srgb,var(--ia-accent) 26%,transparent),transparent),radial-gradient(120% 60% at 0 30%,color-mix(in srgb,var(--ia-primary) 16%,transparent),transparent)}.ia-hero{padding:34px 24px;box-shadow:0 18px 34px -18px color-mix(in srgb,var(--ia-primary) 75%,transparent)}.ia-card,.ia-tile,.ia-stats div,.ia-list,.ia-links a,.ia-faq details{box-shadow:0 12px 28px -18px color-mix(in srgb,var(--ia-primary) 60%,transparent)}.ia-tile{padding:8px}.ia-tile .ti{border-radius:calc(var(--ia-r)*.75)}.ia-row .th{border-radius:50%}.ia-btn{border-radius:99px}.ia-tabs{left:14px;right:14px;bottom:calc(12px + env(safe-area-inset-bottom));border:0;border-radius:99px;padding:4px 8px;box-shadow:0 14px 34px -12px rgba(0,0,0,.35)}.ia-tabs a{padding:7px 2px}.ia-has-tabs .ia-main{padding-bottom:120px}",
    paper: ".ia-top{background:var(--ia-bg);color:var(--ia-text);justify-content:center;border-bottom:3px double var(--ia-text);margin:0 16px;padding-left:0;padding-right:0;text-align:center;font-size:22px}.ia-main{gap:20px}.ia-hero{background:none;color:var(--ia-text);border-radius:0;padding:4px 0 20px;border-bottom:1px solid var(--ia-text)}.ia-hero img{position:static;inset:auto;height:190px;opacity:1;order:-1;filter:sepia(.25)}.ia-hero h2{font-size:34px;line-height:1.05;font-weight:600}.ia-btn{border-radius:0}.ia-btn.light{background:none;color:var(--ia-primary);padding:0;text-decoration:underline;text-underline-offset:5px}.ia-card,.ia-tile,.ia-stats div,.ia-list,.ia-faq details,.ia-links a{background:none;box-shadow:none;border-radius:0}.ia-card{padding:0}.ia-row{padding:14px 0;border-bottom:1px dotted var(--ia-text)}.ia-tile .tb{padding:10px 0}.ia-row .th,.ia-tile .ti,.ia-img{border-radius:0}.ia-stats{border:1px solid var(--ia-text);border-width:1px 0;gap:0}.ia-stats div+div{border-left:1px solid var(--ia-text)}.ia-faq details,.ia-links a{border-bottom:1px solid var(--ia-text);margin:0;padding:14px 0}.ia-tabs{background:var(--ia-bg);border-top:1px solid var(--ia-text)}",
    night: ".ia-app{background:radial-gradient(90% 50% at 85% 0,color-mix(in srgb,var(--ia-primary) 42%,transparent),transparent),radial-gradient(80% 40% at 0 75%,color-mix(in srgb,var(--ia-accent) 24%,transparent),transparent)}.ia-top{background:none;color:var(--ia-text)}.ia-hero{background:linear-gradient(140deg,color-mix(in srgb,var(--ia-primary) 80%,transparent),color-mix(in srgb,var(--ia-accent) 45%,transparent))}.ia-card,.ia-tile,.ia-stats div,.ia-list,.ia-faq details,.ia-links a{background:color-mix(in srgb,var(--ia-surface) 62%,transparent);border:1px solid rgba(255,255,255,.11);box-shadow:none}.ia-row,.ia-chk,.ia-sched div{border-bottom-color:rgba(255,255,255,.1)}.ia-in{border-color:rgba(255,255,255,.2)}.ia-tabs{background:color-mix(in srgb,var(--ia-bg) 82%,transparent);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-top-color:rgba(255,255,255,.1)}.ia-row .mt,.ia-stats b,.ia-tabs a.on,.ia-total,.ia-timer b,.ia-sched time,.ia-contact a .ia-ic,.ia-links a .ia-ic{color:var(--ia-accent)}.ia-row .th,.ia-tile .ti{background:rgba(255,255,255,.08);color:var(--ia-accent)}.ia-btn.secondary{background:none;color:var(--ia-text);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.35)}.ia-days button{border-color:rgba(255,255,255,.28)}.ia-quiz .opt{border-color:rgba(255,255,255,.2)}"
  };
  function css(p) {
    var t = (p && p.theme) || {};
    var r = Math.max(0, Math.min(28, Number(t.radius == null ? 14 : t.radius)));
    var font = FONTS[t.font] || FONTS.system;
    var head = FONTS[t.headingFont] || font;
    return [
      ":root{--ia-primary:" + hex(t.primary, "#3157D5") + ";--ia-on-primary:" + hex(t.onPrimary, "#FFFFFF") + ";--ia-bg:" + hex(t.background, "#F6F7FB") + ";--ia-surface:" + hex(t.surface, "#FFFFFF") + ";--ia-text:" + hex(t.text, "#141A2E") + ";--ia-muted:" + hex(t.muted, "#61697F") + ";--ia-accent:" + hex(t.accent, "#F2A93B") + ";--ia-r:" + r + "px;--ia-font:" + font + ";--ia-head:" + head + "}",
      "*{box-sizing:border-box}html,body{margin:0;height:100%}body{background:var(--ia-bg);color:var(--ia-text);font:16px/1.5 var(--ia-font);-webkit-tap-highlight-color:transparent;overscroll-behavior-y:contain}",
      ".ia-app{min-height:100%;display:flex;flex-direction:column}",
      ".ia-top{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:10px;padding:14px 16px;background:var(--ia-primary);color:var(--ia-on-primary);font:600 18px/1.2 var(--ia-head);padding-top:calc(14px + env(safe-area-inset-top))}",
      ".ia-top button{background:none;border:0;color:inherit;padding:4px;display:grid;place-items:center;cursor:pointer}",
      ".ia-top h1{font:inherit;margin:0;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".ia-main{flex:1;padding:16px 16px 24px;display:flex;flex-direction:column;gap:14px;max-width:720px;width:100%;margin:0 auto}",
      ".ia-has-tabs .ia-main{padding-bottom:96px}",
      ".ia-tabs{position:fixed;left:0;right:0;bottom:0;z-index:6;display:flex;background:var(--ia-surface);border-top:1px solid rgba(0,0,0,.08);padding-bottom:env(safe-area-inset-bottom)}",
      ".ia-tabs a{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 2px 9px;color:var(--ia-muted);text-decoration:none;font-size:11.5px;min-width:0}",
      ".ia-tabs a span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".ia-tabs a.on{color:var(--ia-primary);font-weight:600}",
      ".ia-drawer{position:fixed;inset:0;z-index:9;display:none}.ia-drawer.open{display:block}",
      ".ia-drawer .sh{position:absolute;inset:0;background:rgba(0,0,0,.4)}",
      ".ia-drawer nav{position:absolute;top:0;bottom:0;left:0;width:min(290px,82%);background:var(--ia-surface);padding:calc(18px + env(safe-area-inset-top)) 10px 18px;display:flex;flex-direction:column;gap:2px;overflow:auto}",
      ".ia-drawer nav b{font:600 18px var(--ia-head);padding:6px 12px 14px}",
      ".ia-drawer nav a{display:flex;align-items:center;gap:12px;padding:12px;border-radius:var(--ia-r);color:var(--ia-text);text-decoration:none}",
      ".ia-drawer nav a.on{background:color-mix(in srgb,var(--ia-primary) 12%,transparent);color:var(--ia-primary);font-weight:600}",
      ".ia-card{background:var(--ia-surface);border-radius:var(--ia-r);padding:16px;box-shadow:0 1px 2px rgba(0,0,0,.05),0 4px 16px rgba(0,0,0,.04)}",
      ".ia-h{font-family:var(--ia-head);margin:0;line-height:1.2}.ia-h.l{font-size:26px}.ia-h.m{font-size:20px}.ia-h.s{font-size:16px;text-transform:uppercase;letter-spacing:.06em;color:var(--ia-muted)}",
      ".ia-p{margin:0}.ia-muted{color:var(--ia-muted)}",
      ".ia-hero{border-radius:var(--ia-r);padding:26px 20px;background:linear-gradient(135deg,var(--ia-primary),color-mix(in srgb,var(--ia-primary) 55%,var(--ia-accent)));color:var(--ia-on-primary);display:flex;flex-direction:column;gap:10px;position:relative;overflow:hidden}",
      ".ia-hero.center{text-align:center;align-items:center}",
      ".ia-hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.35}",
      ".ia-hero>*{position:relative}.ia-hero h2{font:700 28px/1.15 var(--ia-head);margin:0}.ia-hero p{margin:0;opacity:.92}",
      ".ia-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:13px 18px;border-radius:var(--ia-r);border:0;background:var(--ia-primary);color:var(--ia-on-primary);font:600 15px var(--ia-font);text-decoration:none;cursor:pointer;width:100%}",
      ".ia-btn.secondary{background:var(--ia-surface);color:var(--ia-primary);box-shadow:inset 0 0 0 1.5px var(--ia-primary)}",
      ".ia-btn.light{background:var(--ia-on-primary);color:var(--ia-primary);width:auto;align-self:flex-start}.ia-hero.center .ia-btn.light{align-self:center}",
      ".ia-btn.sm{padding:8px 12px;font-size:14px;width:auto}",
      ".ia-img{width:100%;display:block;border-radius:var(--ia-r);object-fit:cover;max-height:320px}",
      ".ia-ph{display:grid;place-items:center;aspect-ratio:16/9;border-radius:var(--ia-r);background:color-mix(in srgb,var(--ia-primary) 10%,var(--ia-surface));color:var(--ia-primary)}",
      ".ia-cap{font-size:13px;color:var(--ia-muted);margin-top:6px}",
      ".ia-list{display:flex;flex-direction:column;background:var(--ia-surface);border-radius:var(--ia-r);overflow:hidden}",
      ".ia-row{display:flex;align-items:center;gap:12px;padding:13px 14px;color:inherit;text-decoration:none;border-bottom:1px solid rgba(0,0,0,.06)}.ia-row:last-child{border-bottom:0}",
      ".ia-row .th{width:46px;height:46px;border-radius:calc(var(--ia-r)*.7);flex:none;object-fit:cover;display:grid;place-items:center;background:color-mix(in srgb,var(--ia-primary) 12%,transparent);color:var(--ia-primary)}",
      ".ia-row .tx{flex:1;min-width:0}.ia-row .tx b{display:block;font-weight:600}.ia-row .tx small{display:block;color:var(--ia-muted);font-size:13.5px}",
      ".ia-row .mt{font-weight:600;color:var(--ia-primary);white-space:nowrap}",
      ".ia-cards{display:grid;gap:12px}.ia-cards.c2{grid-template-columns:1fr 1fr}.ia-cards.c3{grid-template-columns:1fr 1fr 1fr}",
      ".ia-tile{background:var(--ia-surface);border-radius:var(--ia-r);overflow:hidden;color:inherit;text-decoration:none;display:flex;flex-direction:column;box-shadow:0 1px 2px rgba(0,0,0,.05)}",
      ".ia-tile .ti{aspect-ratio:4/3;object-fit:cover;width:100%;display:grid;place-items:center;background:color-mix(in srgb,var(--ia-primary) 12%,transparent);color:var(--ia-primary)}",
      ".ia-tile .tb{padding:10px 12px 12px}.ia-tile .tb b{display:block;font-size:15px}.ia-tile .tb small{color:var(--ia-muted);font-size:13px;display:block}",
      ".ia-gal{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ia-gal img,.ia-gal .ia-ph{width:100%;aspect-ratio:1;object-fit:cover;border-radius:calc(var(--ia-r)*.7)}",
      ".ia-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:10px}.ia-stats div{background:var(--ia-surface);border-radius:var(--ia-r);padding:14px;text-align:center}.ia-stats b{display:block;font:700 22px var(--ia-head);color:var(--ia-primary)}.ia-stats small{color:var(--ia-muted)}",
      ".ia-faq details{background:var(--ia-surface);border-radius:var(--ia-r);padding:12px 14px;margin-bottom:8px}.ia-faq summary{font-weight:600;cursor:pointer}.ia-faq p{margin:8px 0 0;color:var(--ia-muted)}",
      ".ia-hr{border:0;border-top:1px solid rgba(0,0,0,.1);margin:4px 0}",
      ".ia-field{display:flex;flex-direction:column;gap:6px;margin-bottom:12px}.ia-field label{font-size:14px;font-weight:600}",
      ".ia-in{width:100%;padding:12px;border-radius:calc(var(--ia-r)*.7);border:1.5px solid rgba(0,0,0,.14);background:var(--ia-bg);color:var(--ia-text);font:16px var(--ia-font)}",
      ".ia-in:focus{outline:none;border-color:var(--ia-primary)}textarea.ia-in{min-height:110px;resize:vertical}",
      ".ia-chk{display:flex;align-items:center;gap:12px;padding:10px 2px;border-bottom:1px solid rgba(0,0,0,.06)}.ia-chk:last-child{border-bottom:0}",
      ".ia-chk input{width:22px;height:22px;accent-color:var(--ia-primary);flex:none}.ia-chk span{flex:1}.ia-chk.done span{text-decoration:line-through;color:var(--ia-muted)}",
      ".ia-x{background:none;border:0;color:var(--ia-muted);padding:4px;cursor:pointer;display:grid;place-items:center}",
      ".ia-add{display:flex;gap:8px;margin-top:10px}.ia-add .ia-in{flex:1}",
      ".ia-habit{display:flex;align-items:center;gap:8px;padding:8px 0}.ia-habit b{flex:1;font-weight:600;font-size:15px}",
      ".ia-days{display:flex;gap:4px}.ia-days button{width:30px;height:30px;border-radius:50%;border:1.5px solid rgba(0,0,0,.15);background:none;font-size:11px;color:var(--ia-muted);cursor:pointer}.ia-days button.on{background:var(--ia-primary);border-color:var(--ia-primary);color:var(--ia-on-primary)}",
      ".ia-total{font:700 28px var(--ia-head);color:var(--ia-primary)}",
      ".ia-quiz .opt{display:block;width:100%;text-align:left;padding:12px;margin-top:8px;border-radius:calc(var(--ia-r)*.7);border:1.5px solid rgba(0,0,0,.12);background:var(--ia-bg);color:var(--ia-text);font:15px var(--ia-font);cursor:pointer}",
      ".ia-quiz .opt.ok{border-color:#1f9d55;background:#e7f7ee;color:#0f5132}.ia-quiz .opt.no{border-color:#c0392b;background:#fdecea;color:#842029}",
      ".ia-cd{display:flex;gap:10px;justify-content:center;text-align:center}.ia-cd div{min-width:64px}.ia-cd b{display:block;font:700 30px var(--ia-head);color:var(--ia-primary)}.ia-cd small{color:var(--ia-muted)}",
      ".ia-sched{display:flex;flex-direction:column}.ia-sched div{display:flex;gap:14px;padding:12px 0;border-bottom:1px solid rgba(0,0,0,.06)}.ia-sched div:last-child{border-bottom:0}.ia-sched time{font-weight:700;color:var(--ia-primary);min-width:64px}",
      ".ia-mem{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.ia-mem button{aspect-ratio:1;border-radius:calc(var(--ia-r)*.7);border:0;background:var(--ia-primary);color:var(--ia-on-primary);display:grid;place-items:center;cursor:pointer}.ia-mem button.up{background:var(--ia-surface);color:var(--ia-primary);box-shadow:inset 0 0 0 2px var(--ia-primary)}.ia-mem button.got{opacity:.45}",
      ".ia-timer{text-align:center}.ia-timer b{display:block;font:700 48px var(--ia-head);color:var(--ia-primary);letter-spacing:.02em}",
      ".ia-contact a{display:flex;align-items:center;gap:12px;padding:10px 0;color:inherit;text-decoration:none}.ia-contact a .ia-ic{color:var(--ia-primary)}",
      ".ia-links{display:flex;flex-direction:column;gap:8px}.ia-links a{display:flex;align-items:center;gap:12px;padding:13px 14px;border-radius:var(--ia-r);background:var(--ia-surface);color:inherit;text-decoration:none;font-weight:600}.ia-links a .ia-ic{color:var(--ia-primary)}",
      ".ia-media audio,.ia-media video{width:100%;border-radius:var(--ia-r);display:block}",
      ".ia-empty{color:var(--ia-muted);font-size:14px;margin:6px 0 0}",
      ".ia-toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#141a2e;color:#fff;padding:10px 16px;border-radius:999px;font-size:14px;z-index:20;opacity:0;transition:opacity .2s;pointer-events:none}.ia-toast.on{opacity:1}",
      LOOK_CSS[t.look] || "",
      /* Editor mode: blocks highlight and select instead of acting. */
      ".ia-edit [data-bid]{position:relative;cursor:pointer;outline:2px solid transparent;outline-offset:3px;border-radius:var(--ia-r);transition:outline-color .12s}",
      ".ia-edit [data-bid]:hover{outline-color:rgba(49,87,213,.35)}.ia-edit [data-bid].sel{outline-color:#3157D5}",
      ".ia-edit .ia-blank{border:2px dashed rgba(0,0,0,.18);border-radius:var(--ia-r);padding:26px;text-align:center;color:var(--ia-muted)}"
    ].join("\n");
  }

  /* ---------- local data (per app, on the phone) ---------- */
  function store(p) {
    var prefix = "ia:" + String((p && p.id) || "app") + ":";
    return {
      get: function (k, d) { try { var v = localStorage.getItem(prefix + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
      set: function (k, v) { try { localStorage.setItem(prefix + k, JSON.stringify(v)); } catch (e) {} }
    };
  }

  /* ---------- blocks ---------- */
  // Each block: { label, icon, group, defaults(), html(props, ctx) } and optional mount(el, props, ctx).
  var BLOCKS = {
    hero: {
      label: "Hero banner", icon: "sparkle", group: "Basics",
      defaults: function () { return { title: "Welcome", subtitle: "Say what your app does in one line.", image: "", align: "left", buttonLabel: "", action: { type: "page", value: "" } }; },
      html: function (b) {
        var img = safeImg(b.image);
        var btn = b.buttonLabel ? '<a class="ia-btn light"' + linkAttrs(b.action) + ">" + esc(b.buttonLabel) + "</a>" : "";
        return '<section class="ia-hero ' + (b.align === "center" ? "center" : "") + '">' + (img ? '<img src="' + esc(img) + '" alt="">' : "") + "<h2>" + esc(b.title) + "</h2>" + (b.subtitle ? "<p>" + richText(b.subtitle) + "</p>" : "") + btn + "</section>";
      }
    },
    heading: {
      label: "Heading", icon: "edit", group: "Basics",
      defaults: function () { return { text: "Section title", size: "m" }; },
      html: function (b) { var s = ["l", "m", "s"].indexOf(b.size) >= 0 ? b.size : "m"; return '<h2 class="ia-h ' + s + '">' + esc(b.text) + "</h2>"; }
    },
    text: {
      label: "Text", icon: "file", group: "Basics",
      defaults: function () { return { text: "Write something here. Use **bold** and *italic*.", card: false }; },
      html: function (b) { return '<div class="' + (b.card ? "ia-card" : "") + '"><p class="ia-p">' + richText(b.text) + "</p></div>"; }
    },
    image: {
      label: "Image", icon: "image", group: "Basics",
      defaults: function () { return { src: "", caption: "" }; },
      html: function (b) {
        var src = safeImg(b.src);
        return "<figure style=\"margin:0\">" + (src ? '<img class="ia-img" src="' + esc(src) + '" alt="' + esc(b.caption) + '">' : '<div class="ia-ph">' + icon("image", 34) + "</div>") + (b.caption ? '<figcaption class="ia-cap">' + esc(b.caption) + "</figcaption>" : "") + "</figure>";
      }
    },
    button: {
      label: "Button", icon: "link", group: "Basics",
      defaults: function () { return { label: "Get started", style: "primary", action: { type: "page", value: "" } }; },
      html: function (b) { return '<a class="ia-btn ' + (b.style === "secondary" ? "secondary" : "") + '"' + linkAttrs(b.action) + ">" + esc(b.label) + "</a>"; }
    },
    divider: { label: "Divider", icon: "menu", group: "Basics", defaults: function () { return {}; }, html: function () { return '<hr class="ia-hr">'; } },
    spacer: { label: "Space", icon: "grid", group: "Basics", defaults: function () { return { size: 16 }; }, html: function (b) { return '<div style="height:' + Math.max(4, Math.min(120, Number(b.size) || 16)) + 'px"></div>'; } },
    list: {
      label: "List", icon: "list", group: "Content",
      defaults: function () { return { items: [{ title: "First item", subtitle: "A short description", meta: "", icon: "star", image: "", action: { type: "", value: "" } }, { title: "Second item", subtitle: "Another description", meta: "", icon: "heart", image: "", action: { type: "", value: "" } }] }; },
      html: function (b) {
        var items = Array.isArray(b.items) ? b.items : [];
        if (!items.length) return '<p class="ia-empty">No items yet.</p>';
        return '<div class="ia-list">' + items.map(function (it) {
          var img = safeImg(it.image), href = linkAttrs(it.action), tag = href ? "a" : "div";
          return "<" + tag + ' class="ia-row"' + href + ">" + (img ? '<img class="th" src="' + esc(img) + '" alt="">' : '<span class="th">' + icon(it.icon || "star") + "</span>") + '<span class="tx"><b>' + esc(it.title) + "</b>" + (it.subtitle ? "<small>" + esc(it.subtitle) + "</small>" : "") + "</span>" + (it.meta ? '<span class="mt">' + esc(it.meta) + "</span>" : href ? icon("right", 18) : "") + "</" + tag + ">";
        }).join("") + "</div>";
      }
    },
    cards: {
      label: "Card grid", icon: "grid", group: "Content",
      defaults: function () { return { columns: 2, items: [{ title: "Card one", text: "Details", icon: "star", image: "", action: { type: "", value: "" } }, { title: "Card two", text: "Details", icon: "heart", image: "", action: { type: "", value: "" } }] }; },
      html: function (b) {
        var c = [1, 2, 3].indexOf(Number(b.columns)) >= 0 ? Number(b.columns) : 2;
        var items = Array.isArray(b.items) ? b.items : [];
        return '<div class="ia-cards c' + c + '">' + items.map(function (it) {
          var img = safeImg(it.image), href = linkAttrs(it.action), tag = href ? "a" : "div";
          return "<" + tag + ' class="ia-tile"' + href + ">" + (img ? '<img class="ti" src="' + esc(img) + '" alt="">' : '<span class="ti">' + icon(it.icon || "star", 30) + "</span>") + '<span class="tb"><b>' + esc(it.title) + "</b>" + (it.text ? "<small>" + esc(it.text) + "</small>" : "") + "</span></" + tag + ">";
        }).join("") + "</div>";
      }
    },
    gallery: {
      label: "Gallery", icon: "camera", group: "Content",
      defaults: function () { return { images: [{ src: "", caption: "" }, { src: "", caption: "" }, { src: "", caption: "" }, { src: "", caption: "" }] }; },
      html: function (b) {
        var im = Array.isArray(b.images) ? b.images : [];
        return '<div class="ia-gal">' + im.map(function (g) { var s = safeImg(g.src); return s ? '<img src="' + esc(s) + '" alt="' + esc(g.caption) + '">' : '<div class="ia-ph">' + icon("image", 26) + "</div>"; }).join("") + "</div>";
      }
    },
    stats: {
      label: "Numbers", icon: "chart", group: "Content",
      defaults: function () { return { items: [{ value: "24/7", label: "Open" }, { value: "4.9", label: "Rating" }, { value: "10k", label: "Members" }] }; },
      html: function (b) { return '<div class="ia-stats">' + (b.items || []).map(function (s) { return "<div><b>" + esc(s.value) + "</b><small>" + esc(s.label) + "</small></div>"; }).join("") + "</div>"; }
    },
    faq: {
      label: "Questions", icon: "info", group: "Content",
      defaults: function () { return { items: [{ q: "How does it work?", a: "Explain it here." }, { q: "Is it free?", a: "Explain it here." }] }; },
      html: function (b) { return '<div class="ia-faq">' + (b.items || []).map(function (f) { return "<details><summary>" + esc(f.q) + "</summary><p>" + richText(f.a) + "</p></details>"; }).join("") + "</div>"; }
    },
    schedule: {
      label: "Schedule", icon: "calendar", group: "Content",
      defaults: function () { return { items: [{ time: "09:00", title: "Opening", detail: "Main hall" }, { time: "10:30", title: "Session one", detail: "Room A" }] }; },
      html: function (b) { return '<div class="ia-card ia-sched">' + (b.items || []).map(function (s) { return "<div><time>" + esc(s.time) + "</time><span><b>" + esc(s.title) + "</b>" + (s.detail ? '<br><small class="ia-muted">' + esc(s.detail) + "</small>" : "") + "</span></div>"; }).join("") + "</div>"; }
    },
    contact: {
      label: "Contact", icon: "phone", group: "Content",
      defaults: function () { return { phone: "", email: "", whatsapp: "", address: "", hours: "" }; },
      html: function (b) {
        var rows = [];
        if (b.phone) rows.push(["phone", b.phone, { type: "call", value: b.phone }]);
        if (b.whatsapp) rows.push(["chat", "WhatsApp " + b.whatsapp, { type: "whatsapp", value: b.whatsapp }]);
        if (b.email) rows.push(["mail", b.email, { type: "email", value: b.email }]);
        if (b.address) rows.push(["pin", b.address, { type: "map", value: b.address }]);
        if (b.hours) rows.push(["clock", b.hours, null]);
        if (!rows.length) return '<div class="ia-card"><p class="ia-empty">Add a phone number, email or address.</p></div>';
        return '<div class="ia-card ia-contact">' + rows.map(function (r) { var h = r[2] ? linkAttrs(r[2]) : ""; return "<" + (h ? "a" : "div") + h + ' style="display:flex;align-items:center;gap:12px;padding:10px 0">' + icon(r[0]) + "<span>" + esc(r[1]) + "</span></" + (h ? "a" : "div") + ">"; }).join("") + "</div>";
      }
    },
    links: {
      label: "Links", icon: "link", group: "Content",
      defaults: function () { return { items: [{ label: "Our website", icon: "globe", action: { type: "url", value: "https://example.com" } }] }; },
      html: function (b) { return '<div class="ia-links">' + (b.items || []).map(function (l) { return "<a" + linkAttrs(l.action) + ">" + icon(l.icon || "link") + "<span>" + esc(l.label) + "</span></a>"; }).join("") + "</div>"; }
    },
    media: {
      label: "Audio or video", icon: "play", group: "Content",
      defaults: function () { return { kind: "video", src: "", title: "" }; },
      html: function (b) {
        var s = safeMedia(b.src);
        if (!s) return '<div class="ia-card"><div class="ia-ph">' + icon(b.kind === "audio" ? "music" : "play", 32) + '</div><p class="ia-empty">Add an https link to an audio or video file.</p></div>';
        return '<div class="ia-card ia-media">' + (b.title ? '<b style="display:block;margin-bottom:8px">' + esc(b.title) + "</b>" : "") + (b.kind === "audio" ? '<audio controls preload="none" src="' + esc(s) + '"></audio>' : '<video controls preload="metadata" playsinline src="' + esc(s) + '"></video>') + "</div>";
      }
    },
    form: {
      label: "Form", icon: "edit", group: "Interactive",
      defaults: function () { return { title: "Contact us", fields: [{ label: "Name", type: "text", required: true }, { label: "Message", type: "textarea", required: true }], submitLabel: "Send", sendTo: "", successText: "Thanks! We got your message." }; },
      html: function (b) {
        var fields = (b.fields || []).map(function (f, i) {
          var t = ["text", "email", "tel", "number", "date", "textarea", "select"].indexOf(f.type) >= 0 ? f.type : "text";
          var input = t === "textarea" ? '<textarea class="ia-in" name="f' + i + '"' + (f.required ? " required" : "") + "></textarea>"
            : t === "select" ? '<select class="ia-in" name="f' + i + '"' + (f.required ? " required" : "") + ">" + String(f.options || "").split(",").map(function (o) { return o.trim(); }).filter(Boolean).map(function (o) { return "<option>" + esc(o) + "</option>"; }).join("") + "</select>"
            : '<input class="ia-in" type="' + t + '" name="f' + i + '"' + (f.required ? " required" : "") + ">";
          return '<div class="ia-field"><label>' + esc(f.label) + (f.required ? " *" : "") + "</label>" + input + "</div>";
        }).join("");
        return '<form class="ia-card" novalidate>' + (b.title ? '<h3 class="ia-h m" style="margin-bottom:12px">' + esc(b.title) + "</h3>" : "") + fields + '<button class="ia-btn" type="submit">' + esc(b.submitLabel || "Send") + '</button><p class="ia-empty ok" hidden></p></form>';
      },
      mount: function (el, b, ctx) {
        var form = el.querySelector("form");
        if (!form) return;
        form.addEventListener("submit", function (e) {
          e.preventDefault();
          if (ctx.editing) return;
          if (!form.checkValidity()) { form.reportValidity(); return; }
          var entry = { at: new Date().toISOString() };
          (b.fields || []).forEach(function (f, i) { entry[f.label || "Field " + (i + 1)] = (form.elements["f" + i] || {}).value || ""; });
          var saved = ctx.store.get("form:" + ctx.bid, []); saved.push(entry); ctx.store.set("form:" + ctx.bid, saved.slice(-200));
          var to = String(b.sendTo || "").trim();
          if (/^[^\s@"<>]+@[^\s@"<>]+\.[^\s@"<>]+$/.test(to)) {
            var body = Object.keys(entry).map(function (k) { return k + ": " + entry[k]; }).join("\n");
            var a = document.createElement("a");
            a.href = "mailto:" + to + "?subject=" + encodeURIComponent(b.title || "Form") + "&body=" + encodeURIComponent(body);
            a.target = "_blank"; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove();
          }
          form.reset();
          var ok = form.querySelector(".ok"); ok.textContent = b.successText || "Saved."; ok.hidden = false;
        });
      }
    },
    todo: {
      label: "To-do list", icon: "tasks", group: "Interactive",
      defaults: function () { return { title: "To-do", items: ["Plan the week", "Reply to messages"], allowAdd: true }; },
      html: function (b) { return '<div class="ia-card"><h3 class="ia-h m">' + esc(b.title) + '</h3><div class="ia-todo"></div>' + (b.allowAdd !== false ? '<form class="ia-add"><input class="ia-in" placeholder="Add an item" maxlength="200"><button class="ia-btn sm" type="submit">' + icon("plus", 18) + "</button></form>" : "") + "</div>"; },
      mount: function (el, b, ctx) {
        var key = "todo:" + ctx.bid;
        var list = ctx.store.get(key, null);
        if (!list) list = (b.items || []).map(function (t) { return { id: uid(), t: String(t), d: false }; });
        var box = el.querySelector(".ia-todo");
        function draw() {
          box.innerHTML = list.length ? list.map(function (x) { return '<div class="ia-chk' + (x.d ? " done" : "") + '" data-id="' + esc(x.id) + '"><input type="checkbox"' + (x.d ? " checked" : "") + ' aria-label="Done"><span>' + esc(x.t) + '</span><button class="ia-x" aria-label="Remove">' + icon("close", 16) + "</button></div>"; }).join("") : '<p class="ia-empty">Nothing here. Add your first item.</p>';
        }
        function save() { if (!ctx.editing) ctx.store.set(key, list); draw(); }
        box.addEventListener("click", function (e) {
          if (ctx.editing) return;
          var row = e.target.closest(".ia-chk"); if (!row) return;
          var it = list.filter(function (x) { return x.id === row.getAttribute("data-id"); })[0]; if (!it) return;
          if (e.target.closest(".ia-x")) list = list.filter(function (x) { return x !== it; });
          else if (e.target.matches("input")) it.d = e.target.checked;
          save();
        });
        var f = el.querySelector(".ia-add");
        if (f) f.addEventListener("submit", function (e) { e.preventDefault(); if (ctx.editing) return; var i = f.querySelector("input"); var v = i.value.trim(); if (!v) return; list.push({ id: uid(), t: v, d: false }); i.value = ""; save(); });
        draw();
      }
    },
    notes: {
      label: "Notes", icon: "book", group: "Interactive",
      defaults: function () { return { title: "Notes", placeholder: "Write a note…" }; },
      html: function (b) { return '<div class="ia-card"><h3 class="ia-h m">' + esc(b.title) + '</h3><form class="ia-add"><textarea class="ia-in" maxlength="4000" placeholder="' + esc(b.placeholder) + '"></textarea></form><button class="ia-btn sm save" style="margin-top:8px">Save note</button><div class="ia-notes"></div></div>'; },
      mount: function (el, b, ctx) {
        var key = "notes:" + ctx.bid, list = ctx.store.get(key, []), box = el.querySelector(".ia-notes"), ta = el.querySelector("textarea");
        function draw() { box.innerHTML = list.length ? list.slice().reverse().map(function (n) { return '<div class="ia-chk" data-id="' + esc(n.id) + '"><span>' + richText(n.t) + '<br><small class="ia-muted">' + esc(new Date(n.at).toLocaleString()) + '</small></span><button class="ia-x" aria-label="Delete">' + icon("trash", 16) + "</button></div>"; }).join("") : '<p class="ia-empty">No notes yet.</p>'; }
        el.querySelector(".save").addEventListener("click", function () { if (ctx.editing) return; var v = ta.value.trim(); if (!v) return; list.push({ id: uid(), t: v, at: Date.now() }); ta.value = ""; ctx.store.set(key, list); draw(); });
        box.addEventListener("click", function (e) { if (ctx.editing || !e.target.closest(".ia-x")) return; var id = e.target.closest(".ia-chk").getAttribute("data-id"); list = list.filter(function (n) { return n.id !== id; }); ctx.store.set(key, list); draw(); });
        draw();
      }
    },
    habits: {
      label: "Habit tracker", icon: "fire", group: "Interactive",
      defaults: function () { return { title: "This week", habits: ["Drink water", "Walk 20 minutes", "Read"] }; },
      html: function (b) { return '<div class="ia-card"><h3 class="ia-h m">' + esc(b.title) + '</h3><div class="ia-hb"></div></div>'; },
      mount: function (el, b, ctx) {
        var key = "habits:" + ctx.bid, data = ctx.store.get(key, {}), box = el.querySelector(".ia-hb");
        var days = []; for (var i = 6; i >= 0; i--) { var d = new Date(); d.setDate(d.getDate() - i); days.push(d.toISOString().slice(0, 10)); }
        function draw() {
          box.innerHTML = (b.habits || []).map(function (h, hi) {
            return '<div class="ia-habit"><b>' + esc(h) + '</b><span class="ia-days">' + days.map(function (d) { var on = data[hi + ":" + d]; return '<button data-k="' + hi + ":" + d + '" class="' + (on ? "on" : "") + '" aria-label="' + esc(h + " " + d) + '">' + esc(new Date(d + "T12:00:00").toLocaleDateString(undefined, { weekday: "narrow" })) + "</button>"; }).join("") + "</span></div>";
          }).join("") || '<p class="ia-empty">Add habits in the builder.</p>';
        }
        box.addEventListener("click", function (e) { var k = e.target.closest("button"); if (!k || ctx.editing) return; var kk = k.getAttribute("data-k"); data[kk] = !data[kk]; ctx.store.set(key, data); draw(); });
        draw();
      }
    },
    expenses: {
      label: "Expense tracker", icon: "wallet", group: "Interactive",
      defaults: function () { return { title: "Spending", currency: "₱", categories: "Food, Transport, Bills, Fun" }; },
      html: function (b) {
        var cats = String(b.categories || "").split(",").map(function (c) { return c.trim(); }).filter(Boolean);
        return '<div class="ia-card"><h3 class="ia-h m">' + esc(b.title) + '</h3><div class="ia-total">' + esc(b.currency) + '0.00</div><small class="ia-muted">This month</small><form class="ia-add" style="flex-wrap:wrap"><input class="ia-in" name="n" placeholder="What for?" maxlength="80" style="flex-basis:100%"><input class="ia-in" name="a" type="number" step="0.01" min="0" placeholder="Amount" required><select class="ia-in" name="c">' + cats.map(function (c) { return "<option>" + esc(c) + "</option>"; }).join("") + '</select><button class="ia-btn sm" type="submit">Add</button></form><div class="ia-exp" style="margin-top:8px"></div></div>';
      },
      mount: function (el, b, ctx) {
        var key = "exp:" + ctx.bid, list = ctx.store.get(key, []), box = el.querySelector(".ia-exp"), tot = el.querySelector(".ia-total"), cur = String(b.currency || "");
        function money(n) { return cur + (Number(n) || 0).toFixed(2); }
        function draw() {
          var m = new Date().toISOString().slice(0, 7);
          tot.textContent = money(list.filter(function (x) { return String(x.at).slice(0, 7) === m; }).reduce(function (s, x) { return s + Number(x.a); }, 0));
          box.innerHTML = list.slice(-30).reverse().map(function (x) { return '<div class="ia-chk" data-id="' + esc(x.id) + '"><span><b>' + esc(x.n || x.c) + '</b><br><small class="ia-muted">' + esc(x.c) + " · " + esc(String(x.at).slice(0, 10)) + '</small></span><b>' + esc(money(x.a)) + '</b><button class="ia-x" aria-label="Delete">' + icon("trash", 16) + "</button></div>"; }).join("");
        }
        var f = el.querySelector("form");
        f.addEventListener("submit", function (e) { e.preventDefault(); if (ctx.editing) return; var a = Number(f.a.value); if (!(a > 0)) return; list.push({ id: uid(), n: f.n.value.trim(), a: a, c: f.c.value, at: new Date().toISOString() }); f.reset(); ctx.store.set(key, list); draw(); });
        box.addEventListener("click", function (e) { if (ctx.editing || !e.target.closest(".ia-x")) return; var id = e.target.closest(".ia-chk").getAttribute("data-id"); list = list.filter(function (x) { return x.id !== id; }); ctx.store.set(key, list); draw(); });
        draw();
      }
    },
    quiz: {
      label: "Quiz", icon: "trophy", group: "Interactive",
      defaults: function () { return { title: "Quick quiz", questions: [{ q: "Which planet is the largest?", options: "Earth, Jupiter, Mars", answer: 2 }, { q: "How many days are in a week?", options: "5, 7, 10", answer: 2 }] }; },
      html: function (b) { return '<div class="ia-card ia-quiz"><h3 class="ia-h m">' + esc(b.title) + '</h3><div class="qz"></div></div>'; },
      mount: function (el, b, ctx) {
        var qs = (b.questions || []).filter(function (q) { return q && q.q; }), i = 0, score = 0, box = el.querySelector(".qz");
        function opts(q) { return String(q.options || "").split(",").map(function (o) { return o.trim(); }).filter(Boolean); }
        function draw() {
          if (!qs.length) { box.innerHTML = '<p class="ia-empty">Add questions in the builder.</p>'; return; }
          if (i >= qs.length) {
            var best = Math.max(score, ctx.store.get("quiz:" + ctx.bid, 0)); if (!ctx.editing) ctx.store.set("quiz:" + ctx.bid, best);
            box.innerHTML = '<p style="font-size:18px;margin:10px 0"><b>You scored ' + score + " of " + qs.length + '</b></p><p class="ia-muted" style="margin:0 0 12px">Best: ' + best + '</p><button class="ia-btn again">Play again</button>'; return;
          }
          var q = qs[i];
          box.innerHTML = '<p class="ia-muted" style="margin:6px 0 2px">Question ' + (i + 1) + " of " + qs.length + '</p><p style="font-weight:600;margin:0 0 4px">' + esc(q.q) + "</p>" + opts(q).map(function (o, k) { return '<button class="opt" data-k="' + (k + 1) + '">' + esc(o) + "</button>"; }).join("");
        }
        box.addEventListener("click", function (e) {
          if (ctx.editing) return;
          if (e.target.closest(".again")) { i = 0; score = 0; draw(); return; }
          var o = e.target.closest(".opt"); if (!o || box.dataset.lock) return;
          var right = Number(qs[i].answer) === Number(o.getAttribute("data-k"));
          if (right) score++;
          o.classList.add(right ? "ok" : "no");
          var good = box.querySelector('.opt[data-k="' + Number(qs[i].answer) + '"]'); if (good) good.classList.add("ok");
          box.dataset.lock = "1";
          setTimeout(function () { delete box.dataset.lock; i++; draw(); }, 900);
        });
        draw();
      }
    },
    countdown: {
      label: "Countdown", icon: "clock", group: "Interactive",
      defaults: function () { var d = new Date(Date.now() + 14 * 864e5); return { title: "Starts in", date: d.toISOString().slice(0, 16), doneText: "It's happening now!" }; },
      html: function (b) { return '<div class="ia-card" style="text-align:center"><h3 class="ia-h s" style="margin-bottom:10px">' + esc(b.title) + '</h3><div class="ia-cd"></div></div>'; },
      mount: function (el, b, ctx) {
        var box = el.querySelector(".ia-cd"), t = Date.parse(b.date || "");
        function draw() {
          if (!isFinite(t)) { box.innerHTML = '<p class="ia-empty">Set a date in the builder.</p>'; return; }
          var s = Math.max(0, Math.floor((t - Date.now()) / 1000));
          if (!s) { box.innerHTML = "<p style=\"margin:0;font-weight:600\">" + esc(b.doneText) + "</p>"; return; }
          var parts = [[Math.floor(s / 86400), "days"], [Math.floor(s % 86400 / 3600), "hours"], [Math.floor(s % 3600 / 60), "min"], [s % 60, "sec"]];
          box.innerHTML = parts.map(function (p) { return "<div><b>" + p[0] + "</b><small>" + p[1] + "</small></div>"; }).join("");
        }
        draw(); ctx.every(draw, 1000);
      }
    },
    timer: {
      label: "Focus timer", icon: "timer", group: "Interactive",
      defaults: function () { return { title: "Focus", minutes: 25 }; },
      html: function (b) { return '<div class="ia-card ia-timer"><h3 class="ia-h s">' + esc(b.title) + '</h3><b class="tv"></b><div style="display:flex;gap:8px"><button class="ia-btn go">Start</button><button class="ia-btn secondary rs">Reset</button></div></div>'; },
      mount: function (el, b, ctx) {
        var total = Math.max(1, Math.min(180, Number(b.minutes) || 25)) * 60, left = total, end = 0, run = false, tv = el.querySelector(".tv"), go = el.querySelector(".go");
        function show() { var m = Math.floor(left / 60), s = left % 60; tv.textContent = (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s; go.textContent = run ? "Pause" : left < total ? "Resume" : "Start"; }
        ctx.every(function () { if (!run) return; left = Math.max(0, Math.round((end - Date.now()) / 1000)); if (!left) { run = false; ctx.toast("Time's up"); try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {} } show(); }, 500);
        go.addEventListener("click", function () { if (ctx.editing) return; run = !run; if (run) end = Date.now() + left * 1000; show(); });
        el.querySelector(".rs").addEventListener("click", function () { if (ctx.editing) return; run = false; left = total; show(); });
        show();
      }
    },
    memory: {
      label: "Memory game", icon: "game", group: "Interactive",
      defaults: function () { return { title: "Find the pairs", icons: "star, heart, music, leaf, gift, trophy" }; },
      html: function (b) { return '<div class="ia-card"><h3 class="ia-h m">' + esc(b.title) + '</h3><p class="ia-muted mv" style="margin:2px 0 10px"></p><div class="ia-mem"></div><button class="ia-btn secondary sm nw" style="margin-top:12px">New game</button></div>'; },
      mount: function (el, b, ctx) {
        var names = String(b.icons || "").split(",").map(function (s) { return s.trim(); }).filter(function (s) { return ICONS[s]; }).slice(0, 8);
        if (names.length < 2) names = ["star", "heart", "music", "leaf"];
        var grid = el.querySelector(".ia-mem"), mv = el.querySelector(".mv"), deck, up, moves, got;
        function deal() { deck = names.concat(names).map(function (n) { return { n: n, k: Math.random() }; }).sort(function (a, c) { return a.k - c.k; }); up = []; moves = 0; got = 0; draw(); }
        function draw() {
          grid.innerHTML = deck.map(function (c, i) { var open = c.got || up.indexOf(i) >= 0; return '<button data-i="' + i + '" class="' + (c.got ? "got up" : open ? "up" : "") + '" aria-label="Card">' + (open ? icon(c.n, 26) : "") + "</button>"; }).join("");
          var best = ctx.store.get("mem:" + ctx.bid, 0);
          mv.textContent = got === names.length ? "Done in " + moves + " moves" + (best ? " · best " + best : "") : "Moves: " + moves;
        }
        grid.addEventListener("click", function (e) {
          var bt = e.target.closest("button"); if (!bt || ctx.editing || up.length === 2) return;
          var i = Number(bt.getAttribute("data-i")); if (deck[i].got || up.indexOf(i) >= 0) return;
          up.push(i); draw();
          if (up.length === 2) {
            moves++;
            setTimeout(function () {
              if (deck[up[0]].n === deck[up[1]].n) { deck[up[0]].got = deck[up[1]].got = true; got++; if (got === names.length) { var best = ctx.store.get("mem:" + ctx.bid, 0); if (!best || moves < best) ctx.store.set("mem:" + ctx.bid, moves); } }
              up = []; draw();
            }, 650);
          }
        });
        el.querySelector(".nw").addEventListener("click", function () { if (!ctx.editing) deal(); });
        deal();
      }
    }
  };
  var GROUPS = ["Basics", "Content", "Interactive"];

  /* ---------- the app shell ---------- */
  function pageById(p, id) { var ps = p.pages || []; for (var i = 0; i < ps.length; i++) if (ps[i].id === id) return ps[i]; return ps[0] || null; }
  function navItems(p) {
    var nav = p.nav || {}, pages = p.pages || [];
    var items = Array.isArray(nav.items) && nav.items.length ? nav.items : pages.map(function (pg) { return { page: pg.id, label: pg.title, icon: pg.icon }; });
    return items.filter(function (it) { return pages.some(function (pg) { return pg.id === it.page; }); }).slice(0, nav.type === "tabs" ? 5 : 30);
  }

  /**
   * Renders the project into `mount` (an element). Options:
   *   editing: true  → blocks select instead of acting (builder canvas)
   *   page: id       → page to show first
   *   selected: block id to highlight
   *   onSelect(pageId, blockId), onNavigate(pageId)
   * Returns { show(pageId), destroy() }.
   */
  function render(mount, project, opts) {
    opts = opts || {};
    var p = project || { pages: [] };
    var st = store(p), timers = [], current = null, doc = mount.ownerDocument;
    var nav = p.nav || {}, type = ["tabs", "drawer", "none"].indexOf(nav.type) >= 0 ? nav.type : "tabs";
    var items = navItems(p);
    if (type === "tabs" && items.length < 2) type = "none";
    mount.className = "ia-app" + (type === "tabs" ? " ia-has-tabs" : "") + (opts.editing ? " ia-edit" : "");
    var toastEl;
    function toast(m) { if (!toastEl) { toastEl = doc.createElement("div"); toastEl.className = "ia-toast"; mount.appendChild(toastEl); } toastEl.textContent = m; toastEl.classList.add("on"); setTimeout(function () { toastEl.classList.remove("on"); }, 1800); }
    function every(fn, ms) { timers.push(setInterval(fn, ms)); }
    function clearTimers() { timers.forEach(clearInterval); timers = []; }

    function show(id) {
      var pg = pageById(p, id);
      clearTimers();
      current = pg ? pg.id : null;
      var title = pg ? pg.title : (p.app && p.app.name) || "App";
      var home = (p.pages && p.pages[0] && p.pages[0].id) === current;
      var inTabs = items.some(function (it) { return it.page === current; });
      var showBack = !home && !(type === "tabs" && inTabs) && type !== "drawer";
      var top = (pg && pg.hideTitle) ? "" : '<header class="ia-top">' + (type === "drawer" ? '<button class="ia-menu" aria-label="Menu">' + icon("menu") + "</button>" : showBack ? '<button class="ia-back" aria-label="Back">' + icon("back") + "</button>" : "") + "<h1>" + esc(title) + "</h1></header>";
      var blocks = pg ? (pg.blocks || []) : [];
      var body = blocks.map(function (bl) {
        var def = BLOCKS[bl.type];
        if (!def) return "";
        var sel = opts.selected === bl.id ? " sel" : "";
        var inner; try { inner = def.html(bl.props || {}, { project: p }); } catch (e) { inner = '<p class="ia-empty">This block could not be shown.</p>'; }
        return '<div class="ia-b' + sel + '" data-bid="' + esc(bl.id) + '" data-type="' + esc(bl.type) + '">' + inner + "</div>";
      }).join("");
      if (!blocks.length) body = opts.editing ? '<div class="ia-blank">This page is empty. Add a block from the panel.</div>' : '<p class="ia-empty">Nothing here yet.</p>';
      var tabs = type === "tabs" ? '<nav class="ia-tabs">' + items.map(function (it) { return '<a href="#/' + esc(encodeURIComponent(it.page)) + '" class="' + (it.page === current ? "on" : "") + '">' + icon(it.icon || "star") + "<span>" + esc(it.label) + "</span></a>"; }).join("") + "</nav>" : "";
      var drawer = type === "drawer" ? '<div class="ia-drawer"><div class="sh"></div><nav><b>' + esc((p.app && p.app.name) || "Menu") + "</b>" + items.map(function (it) { return '<a href="#/' + esc(encodeURIComponent(it.page)) + '" class="' + (it.page === current ? "on" : "") + '">' + icon(it.icon || "star") + "<span>" + esc(it.label) + "</span></a>"; }).join("") + "</nav></div>" : "";
      mount.innerHTML = top + '<main class="ia-main">' + body + "</main>" + tabs + drawer;
      toastEl = null;
      // Interactive blocks.
      Array.prototype.forEach.call(mount.querySelectorAll("[data-bid]"), function (el) {
        var bl = blocks.filter(function (x) { return x.id === el.getAttribute("data-bid"); })[0];
        var def = bl && BLOCKS[bl.type];
        if (def && def.mount) { try { def.mount(el, bl.props || {}, { bid: bl.id, store: st, editing: !!opts.editing, every: every, toast: toast }); } catch (e) { if (root.console) console.error(e); } }
      });
      var menu = mount.querySelector(".ia-menu"), dr = mount.querySelector(".ia-drawer");
      if (menu && dr) { menu.onclick = function () { dr.classList.add("open"); }; dr.querySelector(".sh").onclick = function () { dr.classList.remove("open"); }; }
      var back = mount.querySelector(".ia-back");
      if (back) back.onclick = function () { if (opts.editing || !root.history || history.length < 2) go(p.pages[0].id); else history.back(); };
      if (!opts.editing) mount.scrollTop = 0;
      if (opts.onNavigate) opts.onNavigate(current);
    }
    function go(id) { if (opts.editing || opts.noHash) show(id); else location.hash = "#/" + encodeURIComponent(id); }

    /* Which part of a block was clicked: its text or picture, and which one of several alike. The builder finds its line of code from this. */
    function partOf(block, el) {
      if (el.tagName === "IMG") return { src: el.getAttribute("src") || "", n: 0 };
      if (el.closest("svg")) el = el.closest("svg").parentNode;
      while (el !== block && !String(el.textContent || "").trim()) el = el.parentNode;
      if (el === block) return null;
      var t = String(el.value || el.textContent || el.placeholder || "").trim(), n = 0;
      if (!t || t.length > 3000) return null;
      var same = Array.prototype.filter.call(block.querySelectorAll(el.tagName), function (x) { return String(x.textContent || "").trim() === t; });
      n = Math.max(0, same.indexOf(el));
      return { text: t, n: n };
    }
    function onClick(e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (opts.editing) {
        var b = e.target.closest && e.target.closest("[data-bid]");
        var tab = e.target.closest && e.target.closest(".ia-tabs a,.ia-drawer nav a");
        if (tab) { e.preventDefault(); show(decodeURIComponent(tab.getAttribute("href").slice(2))); return; }
        if (e.target.closest && e.target.closest(".ia-menu,.ia-drawer .sh,.ia-back")) return;
        if (a || (e.target.closest && e.target.closest("button,input,select,textarea,label,summary"))) e.preventDefault();
        if (b && opts.onSelect) { opts.onSelect(current, b.getAttribute("data-bid"), partOf(b, e.target)); }
        return;
      }
      if (a && opts.noHash) {
        var h = a.getAttribute("href");
        if (h.indexOf("#/") === 0) { e.preventDefault(); show(decodeURIComponent(h.slice(2))); }
      }
    }
    function onHash() { var h = String(location.hash || ""); if (h.indexOf("#/") === 0) show(decodeURIComponent(h.slice(2))); }
    mount.addEventListener("click", onClick);
    if (!opts.editing && !opts.noHash) root.addEventListener("hashchange", onHash);
    var start = opts.page || (!opts.editing && !opts.noHash && String(location.hash).indexOf("#/") === 0 ? decodeURIComponent(String(location.hash).slice(2)) : null) || (p.pages && p.pages[0] && p.pages[0].id);
    show(start);
    return {
      show: show,
      current: function () { return current; },
      destroy: function () { clearTimers(); mount.removeEventListener("click", onClick); root.removeEventListener("hashchange", onHash); }
    };
  }

  /** Boots a built app: reads the embedded project and renders it full screen. */
  function boot() {
    var el = document.getElementById("ia-project");
    if (!el) return;
    var project;
    try { project = JSON.parse(el.textContent); } catch (e) { document.body.textContent = "This app's data could not be read."; return; }
    var style = document.createElement("style"); style.textContent = css(project); document.head.appendChild(style);
    var mount = document.getElementById("ia-root") || document.body.appendChild(document.createElement("div"));
    render(mount, project, {});
  }

  var api = { version: 1, ICONS: ICONS, icon: icon, BLOCKS: BLOCKS, GROUPS: GROUPS, FONTS: FONTS, LOOKS: LOOKS, css: css, render: render, boot: boot, esc: esc, actionHref: actionHref, safeImg: safeImg };
  root.IABuilderRuntime = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root.document && root.document.getElementById && root.document.getElementById("ia-project")) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  }
})(typeof window !== "undefined" ? window : globalThis);
