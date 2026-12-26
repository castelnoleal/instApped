/* instApped builder: Help.
   A help button on every builder screen that opens a short, animated, step-by-step tutorial.
   Each step has a small looping animation, plain instructions and, where it helps, "Show me",
   which points at the real control on the page. Pro guides unlock with an instApped Pro license. */
(function (root) {
  "use strict";
  var doc = root.document, H = null, ST = { ch: null, i: 0, q: "" };
  var DONE_KEY = "iab.help.done", NUDGE_KEY = "iab.help.nudged";
  function $(s, r) { return (r || doc).querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ls(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function lss(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- the tutorial ---------- */
  var CH = [
    { id: "start", icon: "sparkle", title: "Getting started", sub: "Pick a start, save and find your projects", steps: [
      { t: "Choose how to start", sc: "start", d: "On the builder's home screen, pick one of four ways: <b>Start from a template</b>, <b>Start blank</b>, <b>Describe it to AI</b>, or <b>Bring your own site</b> to upload an HTML file or ZIP.", go: { view: "home", sel: ".start-grid, [data-start]" } },
      { t: "Browse templates", sc: "gallery", d: "Use the category buttons to narrow the list, or search by what your app is for. Tap a template to see it on a phone, then tap <b>Use this template</b>. The sample pictures are placeholders you can replace.", go: { view: "templates", sel: "#tcats" } },
      { t: "Name it and save", sc: "save", d: "Give your app a name. When you're signed in, it's saved to your instApped account as a private draft. Not signed in? It's kept in this browser, and you can move it to your account later." },
      { t: "Find your projects", sc: "list", d: "Your projects show on the home screen. Search by name, filter by kind, sort them, or duplicate one to try an idea without touching the original.", go: { view: "home", sel: "#ptools, #plist" } }
    ] },
    { id: "builder", icon: "edit", title: "Editing a template app", sub: "Blocks, words, pictures, colours, pages and buttons", mode: "builder", steps: [
      { t: "Pick a block", sc: "tap", d: "Tap any part of the app on the phone, like the banner at the top. It gets a gold outline, and its settings open in the <b>Edit</b> panel.", go: { view: "edit", mode: "builder", sel: "#phoneWrap" } },
      { t: "Change the words", sc: "type", d: "In the Edit panel, type over the title, text or button label. The phone updates as you type." },
      { t: "Change a picture", sc: "picture", d: "In a block with a picture, tap <b>Change picture</b> and pick a photo from your device. Pictures are made smaller automatically so your app stays light." },
      { t: "Colours and fonts", sc: "color", d: "Open <b>Theme</b> to change the main colour, the background, corner roundness and fonts. Every page follows the theme.", go: { view: "edit", mode: "builder", tab: "theme" } },
      { t: "Add a block", sc: "add", d: "Open <b>Add</b> and tap a block, like a gallery, form, price list or countdown. It's added after the block you picked.", go: { view: "edit", mode: "builder", tab: "add" } },
      { t: "Move blocks", sc: "move", d: "Pick a block and use the up and down arrows in the Edit panel to move it. The order on the phone changes right away." },
      { t: "Copy or delete a block", sc: "remove", d: "In the Edit panel, use <b>Duplicate</b> to make a copy or <b>Delete</b> to remove it. Undo brings it back." },
      { t: "Pages and the menu", sc: "pages", d: "Open <b>Pages</b> to add, rename or reorder pages. Open <b>Menu</b> to choose tabs at the bottom or a menu at the top.", go: { view: "edit", mode: "builder", tab: "pages" } },
      { t: "What a button does", sc: "button", d: "Pick a button, then choose what it does: open a page, call, WhatsApp, email, a map or a website. Buttons don't act while you edit; use Try it to test them." },
      { t: "Forms", sc: "form", d: "Add a form for bookings or orders. Choose the questions, and where the answers go. People's answers stay on their phone unless you add a place to send them." },
      { t: "Undo and redo", sc: "undo", d: "Made a mistake? Tap <b>Undo</b>, or press Ctrl+Z on a computer. Redo puts it back.", go: { view: "edit", sel: "#undoBtn" } },
      { t: "Change it with AI", sc: "ai", d: "Open <b>AI</b> and say what to change, like \u201cadd a menu page with prices\u201d. You see the change first and keep it only if you like it. It uses your own OpenAI or Anthropic key.", go: { view: "edit", mode: "builder", tab: "ai" } }
    ] },
    { id: "html", icon: "upload", title: "Editing your own site", sub: "Import HTML or ZIP, then drag, move and add", mode: "html", steps: [
      { t: "Bring your site in", sc: "import", d: "Tap <b>Bring your own site</b>, or drop an HTML file or ZIP on the builder's home screen. Pages, styles, scripts and pictures come along.", go: { view: "home", sel: "[data-start=import]" } },
      { t: "Pick anything", sc: "tapweb", d: "Click any part of your page to select it. Its name shows on a small label, and its settings open in <b>Edit</b>. Press Esc to pick the part around it.", go: { view: "edit", mode: "html", sel: "#webWrap" } },
      { t: "Type over text", sc: "typeweb", d: "Double-click text and type right on the page. Click somewhere else when you're done." },
      { t: "Drag to move", sc: "move", d: "Drag a selected part and drop it where the gold line shows. On a phone, drag the handle on the small toolbar." },
      { t: "Move it freely", sc: "free", d: "Switch to <b>Free move</b> to place a part anywhere, not just between others. Arrow keys nudge it on a computer.", go: { view: "edit", mode: "html", sel: "[data-mode=free]" } },
      { t: "Add pieces", sc: "add", d: "Open <b>Add</b> and drag a piece, like a button, card, form or WhatsApp button, onto your page. Or tap it to add it after the part you picked.", go: { view: "edit", mode: "html", tab: "add" } },
      { t: "Style it", sc: "color", d: "In <b>Edit</b>, change colours, text size, spacing, corners and width. Changes show right away." },
      { t: "Replace pictures", sc: "picture", d: "Pick a picture and tap <b>Change picture</b>. The new file is added to your site." },
      { t: "Links and buttons", sc: "button", d: "Pick a link or button and choose where it goes: another page of your site, a website, a phone number or WhatsApp." },
      { t: "Pages and files", sc: "pages", d: "Open <b>Pages</b> to switch pages, add a page or rename one. Use the Page menu above the canvas to jump between them.", go: { view: "edit", mode: "html", tab: "pages" } },
      { t: "Phone, tablet and computer", sc: "device", d: "Use the screen size buttons to see your page as a phone, a tablet or a computer would.", go: { view: "edit", mode: "html", sel: "[data-dev]" } },
      { t: "Keyboard shortcuts", sc: "keys", d: "On a computer: <b>Delete</b> removes, <b>Ctrl+D</b> duplicates, <b>Ctrl+Z</b> undoes, <b>Esc</b> picks the part around, and arrows nudge in Free move." }
    ] },
    { id: "code", icon: "code", title: "Code view", sub: "On a computer: see and edit the code live", desktop: true, steps: [
      { t: "Open the code", sc: "codeopen", d: "On a computer, open <b>Code</b> in the left bar, or tap <b>Code view</b> above the page. The code takes the left side and your page stays on the right. Code is only on desktop browsers.", go: { view: "edit", sel: "#codeBtn" } },
      { t: "Click to find the code", sc: "code", d: "Click any part of the page, like the banner. Its code is marked in gold and scrolled into view, so you always know which lines you're changing." },
      { t: "Edit it live", sc: "codetype", d: "Type in the marked code and the page changes as you go. Type anywhere else and the page updates when you pause. Undo works here too." },
      { t: "Template apps", sc: "codejson", d: "In a template app, the code view lists each block's settings. Click a block on the phone to mark it, or click inside a block's code to pick it on the phone." },
      { t: "Styles and scripts", sc: "files", d: "In an imported site, pick a file at the top of the code, like your stylesheet or a script, to edit it. <b>Files</b> adds pictures and new files. Code you copy or download on the free plan carries a small \u201cmade with instApped\u201d mark.", go: { view: "edit", mode: "html", tab: "code" } }
    ] },
    { id: "finish", icon: "download", title: "Try, build and share", sub: "Preview, APK, export, versions and sharing", steps: [
      { t: "Try your app", sc: "preview", d: "Tap <b>Preview</b> to use your app like a real one: buttons, links and forms all work there.", go: { view: "edit", sel: "#previewBtn, #stagePreview" } },
      { t: "Name and icon", sc: "icon", d: "Open <b>App</b> to set the app's name, icon, version and splash screen.", go: { view: "edit", tab: "app" } },
      { t: "Build a test APK", sc: "build", d: "Tap <b>Build APK</b>. The builder checks your app first and lists anything to fix, then builds an Android app you can install.", go: { view: "edit", sel: "#buildBtn" } },
      { t: "Install it", sc: "install", d: "Open the download on your Android phone and allow installing from your browser if asked. Your app shows on the home screen." },
      { t: "Save as HTML or ZIP", sc: "export", d: "From the build window or App tab, download your app as one HTML file, a ZIP of the whole site, or a project file you can import later." },
      { t: "Versions", sc: "versions", d: "Open <b>Versions</b> to save a named version or go back to an earlier one. Your current work is kept as a version first.", go: { view: "edit", tab: "versions" } },
      { t: "Share it", sc: "share", d: "When you're signed in, open <b>Share</b> to invite people to view or edit, or share it on instApped Community for testers.", go: { view: "edit", tab: "share" } },
      { t: "Publish with the instApped app", sc: "publish", d: "On an Android phone, <b>Publish with the instApped app</b> sends your app into the instApped app to publish. On a computer, it opens instApped on the web." }
    ] },
    { id: "pro-play", pro: true, icon: "crown", title: "Pro: publish on Google Play", sub: "Signed releases, version numbers, store checklist", steps: [
      { t: "Build a signed AAB", sc: "build", d: "With Pro, the build window has <b>Build for Google Play</b>. It makes a signed AAB file that you upload in Google Play Console yourself. Nothing is published for you." },
      { t: "Version numbers", sc: "versions", d: "Each upload needs a higher version code. The builder raises it after each Play build. Keep the version name short, like 1.2." },
      { t: "Store listing checklist", sc: "list", d: "Prepare a 512 px icon, a 1024\u00d7500 feature picture, two or more phone screenshots, a short and a full description, and a privacy policy link." },
      { t: "Testers before release", sc: "share", d: "Google Play can ask new personal developer accounts to run a closed test with testers first. Share your app on instApped Community to find testers." }
    ] },
    { id: "pro-brand", pro: true, icon: "palette", title: "Pro: brand your app", sub: "Splash art, status bar colour, no instApped mark", steps: [
      { t: "Splash picture", sc: "picture", d: "In <b>App</b>, set the splash screen to <b>Show a picture</b> and upload your art. It shows while the app opens." },
      { t: "Your colour everywhere", sc: "color", d: "Turn on <b>Use my main colour for the status bar and splash</b> so the phone's top bar matches your brand." },
      { t: "No instApped mark", sc: "icon", d: "Pro builds don't show the small \u201cmade with instApped\u201d mark, so your app carries only your name." }
    ] },
    { id: "pro-extras", pro: true, icon: "star", title: "Pro: bonus templates and pieces", sub: "Six extra templates and eight Pro pieces", steps: [
      { t: "Bonus templates", sc: "gallery", d: "Find the <b>Pro bonus</b> category in templates: restaurant with menu, property listings, clinic appointments, gym and classes, online academy, and travel and tours.", go: { view: "templates", sel: "#tcats" } },
      { t: "Pro pieces", sc: "add", d: "When you edit your own site, the <b>Add</b> panel has Pro pieces: price plans, reviews, a picture slider, team cards, a feature grid, big numbers, a sticky call bar and a sign-up box.", go: { view: "edit", mode: "html", tab: "add" } },
      { t: "Make them yours", sc: "typeweb", d: "Pro pieces use your site's colours. Double-click to change the words, and use Edit to change colours, pictures and links." }
    ] },
    { id: "pro-grow", pro: true, icon: "chart", title: "Pro: grow and update", sub: "Updates, feedback and testers", steps: [
      { t: "Ship updates", sc: "publish", d: "Change your app, build again and upload the new AAB. People who installed from Google Play get the update." },
      { t: "Collect feedback", sc: "form", d: "Add a feedback form or a WhatsApp button so users can tell you what to improve." },
      { t: "Find testers", sc: "share", d: "Post each new build on instApped Community. Testers download your newest build and leave feedback in one place." }
    ] }
  ];

  /* ---------- the little animations ---------- */
  function phone(extra, cls) {
    return '<div class="hp ' + (cls || "") + '"><div class="hp-top"><i></i></div><div class="hp-body">' +
      '<div class="hp-hero"><b class="hp-ht">Fresh every day</b><i></i></div><div class="hp-t"><i></i><i class="s"></i></div>' +
      '<div class="hp-img"><span class="a"></span><span class="b"></span></div><div class="hp-btn">Book now</div>' + (extra || "") +
      '</div><div class="hp-nav"><i></i><i></i><i></i></div></div>';
  }
  function finger(c) { return '<span class="hf ' + (c || "") + '"><span class="hr"></span></span>'; }
  function panel(inner) { return '<div class="hpan">' + inner + "</div>"; }
  function web(extra) {
    return '<div class="hw"><div class="hw-bar"><i></i><i></i><i></i><span></span></div><div class="hw-body"><div class="hw-hero"><b class="hw-ht">Lamps for every room</b></div><div class="hw-row"><i></i><i></i><i></i></div><div class="hw-t"><i></i><i class="s"></i></div>' + (extra || "") + "</div></div>";
  }
  function codeLines(n, hl) { var o = ""; for (var i = 0; i < n; i++) o += '<i class="l' + (i % 4) + (hl && i >= hl[0] && i <= hl[1] ? " hl" : "") + '"></i>'; return o; }
  var SC = {
    start: function () { return '<div class="hs-cards">' + ["Template", "Blank", "AI", "Your site"].map(function (n, i) { return '<div class="hs-card c' + i + '"><i></i><b>' + n + "</b></div>"; }).join("") + "</div>" + finger("f-start"); },
    gallery: function () { return '<div class="hs-chips"><i class="on">All</i><i>Business</i><i>Events</i><i>Pro</i></div><div class="hs-gal">' + [0, 1, 2].map(function (i) { return '<div class="hs-g g' + i + '"><span></span><i></i></div>'; }).join("") + "</div>" + finger("f-gal"); },
    save: function () { return '<div class="hs-dlg"><b>Name your app</b><div class="hs-in"><span class="hs-typed">Harbor Café</span></div><div class="hs-ok">Use this template</div></div><div class="hs-cloud"><span>Saved</span></div>' + finger("f-save"); },
    list: function () { return '<div class="hs-list"><div class="hs-search"><i></i></div>' + [0, 1, 2, 3].map(function (i) { return '<div class="hs-li li' + i + '"><span></span><i></i><i class="s"></i></div>'; }).join("") + "</div>"; },
    tap: function () { return phone("", "sel-hero") + panel('<b>Banner</b><i class="f"></i><i class="f s"></i><i class="sw"></i>') + finger("f-hero"); },
    type: function () { return phone("", "sel-hero typing") + panel('<b>Banner</b><label>Title</label><div class="hs-in"><span class="hs-typed">Fresh every day</span></div><i class="f s"></i>') + finger("f-panel"); },
    picture: function () { return phone("", "sel-img pic") + panel('<b>Picture</b><div class="hs-up"><span></span>Change picture</div>') + finger("f-up"); },
    color: function () { return phone("", "recolor") + panel('<b>Theme</b><div class="hs-sw"><i class="s0"></i><i class="s1"></i><i class="s2"></i><i class="s3"></i></div><i class="f"></i>') + finger("f-sw"); },
    add: function () { return phone('<div class="hp-new">New block</div>', "adding") + panel('<b>Add</b><div class="hs-pal"><i class="p0">Gallery</i><i class="p1">Form</i><i class="p2">Prices</i></div>') + '<span class="hs-ghost">Form</span>' + finger("f-drag"); },
    move: function () { return phone("", "moving") + finger("f-move"); },
    free: function () { return web('<div class="hw-free">Sale!</div>') + finger("f-free"); },
    remove: function () { return phone('<div class="hp-dup">Book now</div>', "removing") + '<div class="hs-tool"><i class="t0"></i><i class="t1"></i><i class="t2"></i></div>' + finger("f-tool"); },
    pages: function () { return phone("", "paging") + panel('<b>Pages</b><div class="hs-pg"><i>Home</i><i>Menu</i><i class="new">Book</i></div><div class="hs-ok sm">Add page</div>') + finger("f-addpg"); },
    button: function () { return phone("", "sel-btn") + panel('<b>Button</b><label>When tapped</label><div class="hs-acts"><i>Open page</i><i class="on">Call</i><i>WhatsApp</i><i>Website</i></div>') + finger("f-act"); },
    form: function () { return phone('<div class="hp-form"><i></i><i></i><i></i><span>Send</span></div>', "formy") + '<div class="hs-check">\u2713</div>'; },
    undo: function () { return phone("", "undoing") + '<div class="hs-ur"><i class="u">\u21b6 Undo</i><i>\u21b7 Redo</i></div>' + finger("f-undo"); },
    ai: function () { return '<div class="hs-chat"><p class="me">Add a menu page with prices</p><p class="ai"><span class="dots"><i></i><i></i><i></i></span><span class="txt">Here\u2019s a menu page. Keep it?</span></p><div class="hs-keep">Keep it</div></div>' + phone('<div class="hp-new">Menu \u00b7 \u20b1180</div>', "adding late"); },
    import: function () { return '<div class="hs-drop"><span>Drop HTML or ZIP</span></div><div class="hs-file">site.zip</div><div class="hs-pages"><i>index.html</i><i>about.html</i><i>css/site.css</i></div>'; },
    tapweb: function () { return web() + '<span class="hs-lbl">header</span>' + finger("f-web"); },
    typeweb: function () { return web("", "") + finger("f-dbl"); },
    device: function () { return '<div class="hs-dev">' + web() + "</div>"; },
    keys: function () { return '<div class="hs-keys"><kbd class="k0">Delete</kbd><kbd class="k1">Ctrl+D</kbd><kbd class="k2">Ctrl+Z</kbd><kbd class="k3">Esc</kbd><kbd class="k4">\u2190 \u2191 \u2192</kbd></div>'; },
    codeopen: function () { return '<div class="hs-split open"><div class="hs-code">' + codeLines(12) + '</div><div class="hs-sl">' + web() + "</div></div>" + finger("f-codebtn"); },
    code: function () { return '<div class="hs-split open"><div class="hs-sl">' + web() + '</div><div class="hs-code find">' + codeLines(12, [3, 6]) + "</div></div>" + finger("f-banner"); },
    codetype: function () { return '<div class="hs-split open live"><div class="hs-sl">' + web() + '</div><div class="hs-code find">' + codeLines(12, [3, 6]) + '<span class="hs-ctyped">&lt;h1&gt;Bright lamps&lt;/h1&gt;</span></div></div>'; },
    codejson: function () { return '<div class="hs-split open"><div class="hs-sl">' + phone("", "sel-hero mini") + '</div><div class="hs-code json find">' + codeLines(12, [2, 5]) + "</div></div>"; },
    files: function () { return '<div class="hs-files"><i class="on">index.html</i><i>css/site.css</i><i>js/app.js</i></div><div class="hs-code solo">' + codeLines(9, [2, 3]) + "</div>"; },
    preview: function () { return phone("", "previewing") + '<div class="hs-play">\u25b6</div>'; },
    icon: function () { return panel('<b>App</b><label>App name</label><div class="hs-in"><span>Harbor Café</span></div><label>Icon</label><div class="hs-ic"><i></i></div>') + '<div class="hs-home"><i></i><i></i><i class="me"></i><i></i></div>'; },
    build: function () { return '<div class="hs-build"><b>Building your app</b><div class="hs-bar"><i></i></div><div class="hs-apk">APK</div></div>'; },
    install: function () { return '<div class="hp home"><div class="hp-top"><i></i></div><div class="hs-note">Download complete</div><div class="hs-grid"><i></i><i></i><i></i><i></i><i></i><i class="me"></i></div></div>'; },
    export: function () { return '<div class="hs-exp"><i class="e0">ZIP</i><i class="e1">HTML</i><i class="e2">Project</i></div><div class="hs-folder"></div>'; },
    versions: function () { return '<div class="hs-vers"><i></i><i></i><i class="cur"></i><i></i></div><div class="hs-ok sm restore">Restore</div>'; },
    share: function () { return '<div class="hs-share"><div class="hs-av a0">A</div><div class="hs-av a1">M</div><div class="hs-av a2">J</div><div class="hs-link">Invite to view or edit</div></div>'; },
    publish: function () { return '<div class="hs-pub"><div class="hw mini"><div class="hw-bar"><i></i><i></i><i></i><span></span></div><div class="hs-pubbtn">Publish</div></div><span class="hs-arrow">\u279c</span><div class="hp mini"><div class="hs-pubapp">instApped</div></div></div>'; }
  };
  function scene(kind) { var f = SC[kind] || SC.tap; return '<div class="hsc sc-' + kind + '" aria-hidden="true">' + f() + "</div>"; }

  /* ---------- the panel ---------- */
  var ICONS = { sparkle: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z", edit: "M4 20h4L19 9l-4-4L4 16zM14 6l4 4", upload: "M12 21V9M7 14l5-5 5 5M4 3h16", code: "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16", download: "M12 3v12M7 10l5 5 5-5M4 21h16", crown: "M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z", palette: "M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.5 0-1-.8-1.3-.8-2.2 0-.8.7-1.3 1.5-1.3H17a4 4 0 0 0 4-4c0-5-4-9-9-9z", star: "M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z", chart: "M4 20V10M10 20V4M16 20v-7M22 20H2", lock: "M6 11h12v10H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11", help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01", x: "M6 6l12 12M18 6L6 18", left: "M15 6l-6 6 6 6", right: "M9 6l6 6-6 6", check: "M5 12l5 5L20 7", search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-5-5", eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" };
  function ic(n, s) { return '<svg width="' + (s || 18) + '" height="' + (s || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (ICONS[n] || ICONS.help) + '"/></svg>'; }
  function ctx() { return H && H.context ? H.context() : { view: "home" }; }
  function isPro() { return !!(H && H.isPro && H.isPro()); }
  function done() { return ls(DONE_KEY, {}); }
  function markDone(ch, i) { var d = done(); d[ch] = d[ch] || []; if (d[ch].indexOf(i) < 0) d[ch].push(i); lss(DONE_KEY, d); }
  function chapters() { var c = ctx(); return CH.filter(function (x) { return !x.desktop || c.code; }); }
  function locked(ch) { return ch.pro && !isPro(); }
  function suggested() {
    var c = ctx();
    if (c.view === "edit") return c.mode === "html" ? "html" : "builder";
    if (c.view === "templates") return "start";
    return "start";
  }

  function build() {
    if ($("#helpFab")) return;
    var st = doc.createElement("style"); st.id = "helpCss"; st.textContent = CSS; doc.head.appendChild(st);
    var fab = doc.createElement("button");
    fab.type = "button"; fab.id = "helpFab"; fab.className = "help-fab"; fab.setAttribute("aria-haspopup", "dialog"); fab.setAttribute("aria-controls", "helpSheet");
    fab.innerHTML = ic("help", 20) + "<span>Help</span>";
    fab.onclick = function () { open(); };
    doc.body.appendChild(fab);
    var sh = doc.createElement("div");
    sh.id = "helpSheet"; sh.className = "help-sheet"; sh.hidden = true; sh.setAttribute("role", "dialog"); sh.setAttribute("aria-modal", "false"); sh.setAttribute("aria-labelledby", "helpTitle");
    doc.body.appendChild(sh);
    doc.addEventListener("keydown", function (e) {
      if (sh.hidden) return;
      if (e.key === "Escape") { if ($("#helpSpot")) endSpot(); else close(); }
      if (ST.ch && !/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || "")) { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }
    });
    var eh = doc.getElementById("edHelp"); if (eh) eh.onclick = function () { open(); };
    if (!ls(NUDGE_KEY, false) && !(root.navigator && root.navigator.webdriver)) setTimeout(nudge, 1800);
  }
  function nudge() {
    if (ls(NUDGE_KEY, false) || !$("#helpFab") || !$("#helpSheet").hidden || doc.body.classList.contains("ed-on")) return;
    lss(NUDGE_KEY, true);
    var b = doc.createElement("div"); b.className = "help-nudge"; b.innerHTML = "<b>New here?</b> Take the quick tour of the builder.<button type=\"button\">Show me</button>";
    doc.body.appendChild(b);
    b.querySelector("button").onclick = function () { b.remove(); open(); };
    setTimeout(function () { b.classList.add("out"); setTimeout(function () { b.remove(); }, 400); }, 9000);
  }
  function open(chId) {
    build();
    var nd = doc.querySelector(".help-nudge"); if (nd) nd.remove();
    var sh = $("#helpSheet"); sh.hidden = false; doc.body.classList.add("help-open");
    $("#helpFab").setAttribute("aria-expanded", "true");
    if (chId) { ST.ch = chId; ST.i = 0; } else if (!ST.ch) ST.ch = null;
    paint();
    var f = sh.querySelector("[data-hfocus]") || sh.querySelector("button"); if (f) f.focus({ preventScroll: true });
  }
  function close() { var sh = $("#helpSheet"); if (!sh) return; sh.hidden = true; doc.body.classList.remove("help-open"); $("#helpFab").setAttribute("aria-expanded", "false"); endSpot(); var back = doc.body.classList.contains("ed-on") ? doc.getElementById("edHelp") : $("#helpFab"); if (back) back.focus({ preventScroll: true }); }
  function chOf(id) { return CH.filter(function (c) { return c.id === id; })[0] || null; }

  function paint() {
    var sh = $("#helpSheet"), ch = ST.ch && chOf(ST.ch);
    if (ch && ch.desktop && !ctx().code) ch = null;
    var head = '<div class="hh"><div class="hh-t">' + (ch ? '<button type="button" class="hb ghost" id="hBack" aria-label="All guides">' + ic("left", 18) + "</button>" : "") + '<h2 id="helpTitle">' + (ch ? esc(ch.title) : "Builder tutorial") + '</h2></div><button type="button" class="hb ghost" id="hClose" aria-label="Close help">' + ic("x", 18) + "</button></div>";
    sh.innerHTML = head + '<div class="hbody">' + (ch ? stepView(ch) : home()) + "</div>";
    $("#hClose").onclick = close;
    var bk = $("#hBack"); if (bk) bk.onclick = function () { ST.ch = null; paint(); };
    if (!ch) bindHome(); else bindStep(ch);
  }
  function home() {
    var c = ctx(), sug = suggested(), d = done(), q = ST.q.trim().toLowerCase();
    var list = chapters();
    var hits = q ? [] : null;
    if (q) list.forEach(function (ch) { ch.steps.forEach(function (s, i) { if ((s.t + " " + s.d.replace(/<[^>]+>/g, "")).toLowerCase().indexOf(q) >= 0) hits.push({ ch: ch, i: i, s: s }); }); });
    var out = '<p class="hlead">Short, animated steps for everything you can do in the builder. Pick a guide, or search for what you want to do.</p>' +
      '<label class="hsearch">' + ic("search", 16) + '<input type="search" id="hQ" placeholder="Search: picture, drag, colours, APK\u2026" value="' + esc(ST.q) + '" data-hfocus></label>';
    if (hits) {
      out += hits.length ? '<div class="hhits">' + hits.slice(0, 12).map(function (h) { return '<button type="button" class="hhit" data-hgo="' + h.ch.id + '" data-i="' + h.i + '"><b>' + esc(h.s.t) + "</b><small>" + esc(h.ch.title) + (locked(h.ch) ? " \u00b7 Pro" : "") + "</small></button>"; }).join("") + "</div>" : '<p class="hempty">Nothing matches. Try another word, like \u201cbutton\u201d or \u201cpage\u201d.</p>';
      return out;
    }
    var free = list.filter(function (ch) { return !ch.pro; }), pro = list.filter(function (ch) { return ch.pro; });
    function card(ch, k) {
      var n = (d[ch.id] || []).length, tot = ch.steps.length, lk = locked(ch);
      return '<button type="button" class="hcard' + (ch.id === sug ? " sug" : "") + (lk ? " lk" : "") + (ch.pro ? " pro" : "") + '" data-hgo="' + ch.id + '" style="--k:' + k + '"><span class="hci">' + ic(lk ? "lock" : ch.icon, 20) + '</span><span class="hct"><b>' + esc(ch.title) + "</b><small>" + esc(ch.sub) + '</small><span class="hpg"><i style="width:' + Math.round(100 * Math.min(n, tot) / tot) + '%"></i></span></span><span class="hcn">' + (ch.id === sug ? '<em>For you now</em>' : "") + (n >= tot ? ic("check", 16) : Math.min(n, tot) + "/" + tot) + "</span></button>";
    }
    out += '<div class="hcards">' + free.map(card).join("") + "</div>";
    out += '<h3 class="hsec">' + ic("crown", 16) + " Pro guides " + (isPro() ? '<span class="hok">Unlocked</span>' : '<span class="hlk">Pro</span>') + "</h3>" +
      (isPro() ? "" : '<p class="hnote">Pro adds guides for Google Play, branding and growth, six bonus templates and eight Pro pieces. You can peek at the first step of each guide.</p>') +
      '<div class="hcards">' + pro.map(function (ch, k) { return card(ch, k + free.length); }).join("") + "</div>";
    if (!c.code) out += '<p class="hnote">' + ic("code", 14) + " The code view and its guide are on the builder in a desktop browser.</p>";
    return out;
  }
  function bindHome() {
    var q = $("#hQ"); if (q) q.oninput = function () { ST.q = q.value; var pos = q.selectionStart; paint(); var n = $("#hQ"); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} };
    Array.prototype.forEach.call($("#helpSheet").querySelectorAll("[data-hgo]"), function (b) { b.onclick = function () { ST.ch = b.getAttribute("data-hgo"); ST.i = Number(b.getAttribute("data-i") || 0); paint(); }; });
  }
  function canShow(s) {
    var g = s.go; if (!g) return false;
    var c = ctx();
    if (g.view && g.view !== c.view) return false;
    if (g.mode && c.mode && g.mode !== c.mode) return false;
    if (g.tab) return c.view === "edit" && !!(c.tabs && c.tabs.indexOf(g.tab) >= 0);
    return !!visible(g.sel);
  }
  function visible(sel) {
    if (!sel) return null;
    var els = doc.querySelectorAll(sel);
    for (var i = 0; i < els.length; i++) { var r = els[i].getBoundingClientRect(); if (r.width > 4 && r.height > 4 && !els[i].closest("[hidden]")) return els[i]; }
    return null;
  }
  function stepView(ch) {
    var lk = locked(ch), i = Math.max(0, Math.min(ST.i, ch.steps.length - 1)), s = ch.steps[i];
    if (lk && i > 0) i = ST.i = 0, s = ch.steps[0];
    var tot = ch.steps.length, show = canShow(s);
    var dots = ch.steps.map(function (x, k) { return '<button type="button" class="hdot' + (k === i ? " on" : "") + (lk && k > 0 ? " lk" : "") + '" data-dot="' + k + '" aria-label="Step ' + (k + 1) + ": " + esc(x.t) + '"' + (k === i ? ' aria-current="step"' : "") + "></button>"; }).join("");
    return '<div class="hstep" data-step="' + i + '"><div class="hstage">' + scene(s.sc) + '</div><div class="hcount">Step ' + (i + 1) + " of " + tot + "</div><h3>" + esc(s.t) + "</h3><p>" + s.d + "</p>" +
      (lk ? '<div class="hpro">' + ic("crown", 18) + '<div><b>The rest of this guide is part of Pro.</b><span>Unlock Pro guides, bonus templates and Pro pieces with your license key.</span></div><button type="button" class="hb primary" id="hUnlock">Unlock</button></div>' : "") +
      '<div class="hdots" role="group" aria-label="Steps">' + dots + '</div><div class="hnav"><button type="button" class="hb" id="hPrev"' + (i === 0 ? " disabled" : "") + ">" + ic("left", 16) + " Back</button>" +
      (s.go ? '<button type="button" class="hb ghost" id="hShow"' + (show ? "" : ' disabled title="Open the screen this step is about to see it there"') + ">" + ic("eye", 16) + " Show me</button>" : "") +
      (i < tot - 1 ? '<button type="button" class="hb primary" id="hNext" data-hfocus' + (lk ? " disabled" : "") + ">Next " + ic("right", 16) + "</button>" : '<button type="button" class="hb primary" id="hDone" data-hfocus>' + ic("check", 16) + " Done</button>") + "</div></div>";
  }
  function bindStep(ch) {
    markDone(ch.id, ST.i);
    var p = $("#hPrev"); if (p) p.onclick = function () { step(-1); };
    var n = $("#hNext"); if (n) n.onclick = function () { step(1); };
    var d = $("#hDone"); if (d) d.onclick = function () { ST.ch = null; paint(); };
    var sh = $("#hShow"); if (sh) sh.onclick = function () { showMe(ch.steps[ST.i]); };
    var u = $("#hUnlock"); if (u) u.onclick = function () { if (H && H.unlock) H.unlock(function () { paint(); }); };
    Array.prototype.forEach.call($("#helpSheet").querySelectorAll("[data-dot]"), function (b) { b.onclick = function () { var k = Number(b.getAttribute("data-dot")); if (locked(ch) && k > 0) return; ST.i = k; paint(); }; });
  }
  function step(dir) {
    var ch = chOf(ST.ch); if (!ch) return;
    var k = ST.i + dir; if (k < 0 || k >= ch.steps.length) return;
    if (locked(ch) && k > 0) return;
    ST.i = k; endSpot(); paint();
  }
  function showMe(s) {
    var g = s.go; if (!g) return;
    if (g.tab && H && H.openTab) H.openTab(g.tab);
    setTimeout(function () {
      var el = g.tab ? visible('[data-tab="' + g.tab + '"]') || visible("#panel") : visible(g.sel);
      if (!el) return;
      spot(el, s);
    }, g.tab ? 120 : 0);
  }
  function spot(el, s) {
    endSpot();
    el.scrollIntoView({ block: "nearest", inline: "nearest" });
    var r = el.getBoundingClientRect(), pad = 6;
    var o = doc.createElement("div"); o.id = "helpSpot"; o.className = "help-spot";
    o.innerHTML = '<div class="hs-hole" style="left:' + (r.left - pad) + "px;top:" + (r.top - pad) + "px;width:" + (r.width + pad * 2) + "px;height:" + (r.height + pad * 2) + 'px"></div><div class="hs-tip" role="status"><b>' + esc(s.t) + "</b><span>" + s.d + '</span><button type="button" class="hb primary">Got it</button></div>';
    doc.body.appendChild(o);
    var tip = o.querySelector(".hs-tip"), tr = tip.getBoundingClientRect(), vw = root.innerWidth, vh = root.innerHeight;
    var top = r.bottom + 14; if (top + tr.height > vh - 10) top = Math.max(10, r.top - tr.height - 14);
    var left = Math.min(Math.max(10, r.left), vw - tr.width - 10);
    tip.style.top = top + "px"; tip.style.left = left + "px";
    o.onclick = function (e) { if (e.target.closest(".hs-tip") && !e.target.closest("button")) return; endSpot(); };
    if (root.innerWidth < 760) $("#helpSheet").classList.add("peek");
  }
  function endSpot() { var o = $("#helpSpot"); if (o) o.remove(); var sh = $("#helpSheet"); if (sh) sh.classList.remove("peek"); }

  var CSS = [
    ".help-fab{position:fixed;right:18px;bottom:18px;z-index:60;display:inline-flex;align-items:center;gap:8px;padding:11px 16px 11px 13px;border-radius:999px;border:0;background:#0d1220;color:#fff;font:600 14px/1 inherit;font-family:inherit;box-shadow:0 12px 30px -10px rgba(13,18,32,.55);cursor:pointer;transition:transform .2s ease,box-shadow .2s ease}",
    ".help-fab:hover{transform:translateY(-2px);box-shadow:0 16px 34px -10px rgba(13,18,32,.6)}.help-fab svg{color:#F2C14E}body.ed-on .help-fab{display:none}",
    ".help-fab::after{content:'';position:absolute;inset:-4px;border-radius:inherit;border:2px solid #F2C14E;opacity:0;animation:hfPulse 3.2s ease-out 1.5s 3}",
    "@keyframes hfPulse{0%{opacity:.8;transform:scale(.92)}70%{opacity:0;transform:scale(1.18)}100%{opacity:0}}",
    "body.help-open .help-fab{opacity:0;pointer-events:none}",
    ".helpbtn{color:#b26a00}",
    ".help-nudge{position:fixed;right:18px;bottom:76px;z-index:61;max-width:270px;background:#fff;color:#14182a;border-radius:14px;padding:12px 14px;box-shadow:0 18px 40px -16px rgba(0,0,0,.45);font-size:14px;line-height:1.45;animation:hnIn .45s cubic-bezier(.2,.8,.2,1)}",
    ".help-nudge b{display:block}.help-nudge button{margin-top:8px;border:0;background:#F2C14E;color:#14182a;font:700 13px inherit;font-family:inherit;padding:7px 12px;border-radius:9px;cursor:pointer}.help-nudge.out{opacity:0;transform:translateY(8px);transition:.35s}",
    "@keyframes hnIn{from{opacity:0;transform:translateY(12px) scale(.96)}}",
    ".help-sheet{position:fixed;z-index:70;right:16px;bottom:16px;top:76px;width:min(430px,calc(100vw - 32px));background:var(--surface,#fff);color:var(--text,#14182a);border-radius:20px;box-shadow:0 30px 70px -24px rgba(0,0,0,.5),0 0 0 1px rgba(0,0,0,.06);display:flex;flex-direction:column;overflow:hidden;animation:hsIn .35s cubic-bezier(.2,.8,.2,1)}",
    "@keyframes hsIn{from{opacity:0;transform:translateY(16px) scale(.98)}}",
    "@media (max-width:760px){.help-sheet{left:0;right:0;bottom:0;top:auto;width:auto;max-height:88dvh;border-radius:20px 20px 0 0}.help-sheet.peek{transform:translateY(calc(100% - 64px));transition:transform .3s}}",
    ".hh{display:flex;align-items:center;justify-content:space-between;padding:12px 12px 10px 16px;border-bottom:1px solid var(--line,rgba(0,0,0,.08))}.hh-t{display:flex;align-items:center;gap:6px;min-width:0}.hh h2{font-size:17px;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
    ".hbody{overflow:auto;padding:14px 16px 18px;flex:1}",
    ".hb{display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--line,rgba(0,0,0,.12));background:var(--surface,#fff);color:inherit;border-radius:10px;padding:9px 13px;font:600 14px/1 inherit;font-family:inherit;cursor:pointer}.hb:disabled{opacity:.45;cursor:default}.hb.ghost{border-color:transparent;background:transparent;padding:8px}.hb.primary{background:#0d1220;color:#fff;border-color:#0d1220}",
    ".hlead{margin:0 0 12px;color:var(--muted,#5b6275);font-size:14px;line-height:1.5}",
    ".hsearch{display:flex;align-items:center;gap:8px;border:1px solid var(--line,rgba(0,0,0,.12));border-radius:12px;padding:0 12px;margin-bottom:14px;color:var(--muted,#5b6275)}.hsearch input{flex:1;border:0;background:transparent;padding:11px 0;font:inherit;color:var(--text,#14182a);outline:none}",
    ".hcards{display:grid;gap:10px}",
    ".hcard{display:flex;align-items:center;gap:12px;text-align:left;width:100%;border:1px solid var(--line,rgba(0,0,0,.1));background:var(--surface,#fff);color:inherit;border-radius:14px;padding:12px;font:inherit;cursor:pointer;animation:hcIn .45s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--k) * 45ms);transition:transform .15s,box-shadow .15s}",
    ".hcard:hover{transform:translateY(-2px);box-shadow:0 12px 26px -18px rgba(0,0,0,.5)}.hcard.sug{border-color:#F2C14E;box-shadow:0 0 0 3px rgba(242,193,78,.22)}",
    "@keyframes hcIn{from{opacity:0;transform:translateY(10px)}}",
    ".hci{flex:none;width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:rgba(49,87,213,.1);color:#3157D5}.hcard.pro .hci{background:rgba(242,169,59,.16);color:#b26a00}.hcard.lk .hci{background:rgba(0,0,0,.06);color:#8a90a2}",
    ".hct{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}.hct b{font-size:15px}.hct small{color:var(--muted,#5b6275);font-size:12.5px;line-height:1.35}",
    ".hpg{display:block;height:4px;border-radius:4px;background:rgba(0,0,0,.07);margin-top:5px;overflow:hidden}.hpg i{display:block;height:100%;background:linear-gradient(90deg,#3157D5,#F2A93B);border-radius:inherit;transition:width .5s}",
    ".hcn{flex:none;display:flex;flex-direction:column;align-items:flex-end;gap:4px;font-size:12px;color:var(--muted,#5b6275)}.hcn em{font-style:normal;font-weight:700;color:#8a5a00;background:rgba(242,193,78,.25);padding:2px 7px;border-radius:999px;font-size:11px}.hcn svg{color:#1f9d57}",
    ".hsec{display:flex;align-items:center;gap:7px;font-size:14px;margin:20px 0 8px}.hsec svg{color:#d08a00}.hok,.hlk{font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px}.hok{background:rgba(31,157,87,.14);color:#1a7f47}.hlk{background:rgba(242,169,59,.2);color:#8a5a00}",
    ".hnote{display:flex;gap:6px;align-items:flex-start;font-size:12.5px;color:var(--muted,#5b6275);line-height:1.45;margin:4px 0 10px}",
    ".hhits{display:grid;gap:6px}.hhit{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;border:1px solid var(--line,rgba(0,0,0,.1));background:transparent;color:inherit;border-radius:10px;padding:10px 12px;font:inherit;cursor:pointer}.hhit small{color:var(--muted,#5b6275)}.hempty{color:var(--muted,#5b6275);font-size:14px}",
    ".hstep h3{margin:6px 0 6px;font-size:18px}.hstep p{margin:0 0 12px;font-size:14.5px;line-height:1.6;color:var(--text,#14182a)}.hcount{font-size:12px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#8a5a00;margin-top:12px}",
    ".hdots{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 14px}.hdot{width:9px;height:9px;border-radius:50%;border:0;padding:0;background:rgba(0,0,0,.15);cursor:pointer;transition:transform .2s,background .2s}.hdot.on{background:#F2A93B;transform:scale(1.3)}.hdot.lk{opacity:.4}",
    ".hnav{display:flex;gap:8px;justify-content:space-between;align-items:center}.hnav .primary{margin-left:auto}",
    ".hpro{display:flex;gap:10px;align-items:center;background:linear-gradient(135deg,rgba(242,193,78,.18),rgba(49,87,213,.08));border-radius:14px;padding:12px;margin:0 0 12px}.hpro>svg{flex:none;color:#b26a00}.hpro div{flex:1;display:flex;flex-direction:column;gap:2px;font-size:13px}.hpro span{color:var(--muted,#5b6275)}",
    ".help-spot{position:fixed;inset:0;z-index:69}.hs-hole{position:fixed;border-radius:12px;box-shadow:0 0 0 9999px rgba(10,14,28,.55);outline:3px solid #F2C14E;animation:hsPulse 1.6s ease-in-out infinite;pointer-events:none}",
    "@keyframes hsPulse{50%{outline-offset:4px;outline-color:rgba(242,193,78,.6)}}",
    ".hs-tip{position:fixed;max-width:300px;background:#fff;color:#14182a;border-radius:14px;padding:12px 14px;box-shadow:0 18px 40px -14px rgba(0,0,0,.5);font-size:13.5px;line-height:1.5;display:flex;flex-direction:column;gap:6px;animation:hnIn .3s}.hs-tip button{align-self:flex-end}",
    /* the stage and its pieces */
    ".hstage{position:relative;height:210px;border-radius:16px;background:radial-gradient(120% 90% at 20% 0%,#eef2ff,transparent 60%),linear-gradient(160deg,#f6f7fb,#eceff7);overflow:hidden}",
    ".hsc{position:absolute;inset:0;--d:4.2s}.hsc *{box-sizing:border-box}",
    ".hp{position:absolute;left:28px;top:14px;width:112px;height:184px;border-radius:18px;background:#0d1220;padding:5px;box-shadow:0 14px 30px -14px rgba(0,0,0,.5)}",
    ".hp>.hp-top{height:16px;border-radius:13px 13px 0 0;background:var(--p,#3157D5);display:flex;align-items:center;padding:0 7px}.hp-top i{width:30px;height:4px;border-radius:3px;background:rgba(255,255,255,.7)}",
    ".hp-body{position:relative;background:#fff;height:calc(100% - 30px);padding:5px;display:flex;flex-direction:column;gap:5px;overflow:hidden}",
    ".hp-nav{height:14px;background:#fff;border-radius:0 0 13px 13px;border-top:1px solid #eee;display:flex;justify-content:space-around;align-items:center}.hp-nav i{width:8px;height:8px;border-radius:3px;background:#cfd5e3}",
    ".hp-hero{position:relative;height:44px;border-radius:7px;background:linear-gradient(135deg,var(--p,#3157D5),var(--a,#F2A93B));padding:6px;color:#fff}.hp-ht{font-size:8px;line-height:1.1;display:block;max-width:70px}.hp-hero i{position:absolute;left:6px;bottom:6px;width:30px;height:7px;border-radius:4px;background:#fff}",
    ".hp-t i{display:block;height:4px;border-radius:3px;background:#dfe3ec;margin:3px 0}.hp-t i.s{width:60%}",
    ".hp-img{position:relative;height:30px;border-radius:6px;overflow:hidden}.hp-img span{position:absolute;inset:0}.hp-img .a{background:linear-gradient(135deg,#b9c6ef,#e8ecf9)}.hp-img .b{background:linear-gradient(135deg,#ffb36b,#ff6f61);opacity:0}",
    ".hp-btn{height:15px;border-radius:7px;background:var(--a,#F2A93B);color:#fff;font-size:7px;font-weight:700;display:flex;align-items:center;justify-content:center}",
    ".hf{position:absolute;width:22px;height:22px;border-radius:50%;background:rgba(255,255,255,.85);border:2px solid #0d1220;box-shadow:0 4px 10px rgba(0,0,0,.25);left:250px;top:200px;z-index:5;animation:hTap var(--d) ease-in-out infinite}",
    ".hf .hr{position:absolute;inset:-6px;border-radius:50%;border:2px solid #F2C14E;opacity:0;animation:hRing var(--d) ease-out infinite}",
    "@keyframes hTap{0%{left:260px;top:205px;opacity:0}12%{opacity:1}38%{left:var(--x);top:var(--y);transform:scale(1)}44%{transform:scale(.8)}50%{transform:scale(1)}85%{left:var(--x);top:var(--y);opacity:1}100%{left:var(--x);top:var(--y);opacity:0}}",
    "@keyframes hRing{0%,42%{opacity:0;transform:scale(.6)}46%{opacity:.9}62%{opacity:0;transform:scale(1.6)}100%{opacity:0}}",
    ".hpan{position:absolute;left:158px;top:22px;width:150px;padding:10px;border-radius:12px;background:#fff;box-shadow:0 12px 28px -14px rgba(0,0,0,.4);display:flex;flex-direction:column;gap:6px;font-size:10px;opacity:0;transform:translateX(12px);animation:hPan var(--d) ease-out infinite}",
    ".hpan b{font-size:11px}.hpan label{font-size:9px;color:#6a7185}.hpan i.f{display:block;height:12px;border-radius:5px;background:#eef1f7}.hpan i.f.s{width:65%}.hpan i.sw{display:block;height:12px;width:40px;border-radius:5px;background:linear-gradient(90deg,#3157D5,#F2A93B)}",
    "@keyframes hPan{0%,40%{opacity:0;transform:translateX(12px)}52%,92%{opacity:1;transform:none}100%{opacity:0}}",
    ".hs-in{height:16px;border-radius:5px;border:1.5px solid #3157D5;background:#fff;padding:0 5px;display:flex;align-items:center;font-size:9px;overflow:hidden;white-space:nowrap}",
    ".hs-typed{display:inline-block;overflow:hidden;white-space:nowrap;border-right:1.5px solid #3157D5;animation:hType var(--d) steps(16) infinite;max-width:100%}",
    "@keyframes hType{0%,50%{width:0}85%,100%{width:100%}}",
    /* selection outlines */
    ".sel-hero .hp-hero,.sel-img .hp-img,.sel-btn .hp-btn{animation:hSel var(--d) infinite}",
    "@keyframes hSel{0%,42%{box-shadow:none}48%,92%{box-shadow:0 0 0 2px #F2C14E,0 0 0 5px rgba(242,193,78,.3)}}",
    ".sc-tap,.sc-type{--x:62px;--y:44px}.sc-type .hf{--x:200px;--y:78px}.sc-type .hpan,.sc-picture .hpan,.sc-color .hpan,.sc-button .hpan,.sc-pages .hpan{animation-name:hPanEarly}",
    "@keyframes hPanEarly{0%{opacity:0;transform:translateX(12px)}10%,92%{opacity:1;transform:none}100%{opacity:0}}",
    ".typing .hp-ht{animation:hHt var(--d) steps(1) infinite}@keyframes hHt{0%,60%{opacity:.25}61%,100%{opacity:1}}",
    ".sc-picture .hf{--x:200px;--y:60px}.hs-up{display:flex;align-items:center;gap:6px;border:1.5px dashed #9aa6c8;border-radius:7px;padding:6px;font-weight:600}.hs-up span{width:14px;height:14px;border-radius:4px;background:linear-gradient(135deg,#ffb36b,#ff6f61)}",
    ".pic .hp-img .b{animation:hSwap var(--d) infinite}@keyframes hSwap{0%,50%{opacity:0;transform:scale(1.15)}62%,100%{opacity:1;transform:none}}",
    ".hs-sw{display:flex;gap:6px}.hs-sw i{width:18px;height:18px;border-radius:50%}.hs-sw .s0{background:#3157D5}.hs-sw .s1{background:#1f9d57}.hs-sw .s2{background:#d6336c}.hs-sw .s3{background:#111827}",
    ".sc-color .hf{--x:200px;--y:52px}.recolor{animation:hRecolor var(--d) infinite}@keyframes hRecolor{0%,46%{--p:#3157D5;--a:#F2A93B}50%,100%{--p:#1f9d57;--a:#0f766e}}",
    ".recolor .hp-top,.recolor .hp-btn,.recolor .hp-hero{transition:background .4s}",
    ".hp-new{height:0;border-radius:6px;background:#e9f6ef;color:#1a7f47;font-size:7px;font-weight:700;display:flex;align-items:center;justify-content:center;overflow:hidden;animation:hNew var(--d) infinite;outline:0 solid #F2C14E}",
    "@keyframes hNew{0%,62%{height:0;margin:-2.5px 0}70%,92%{height:20px;margin:0;outline-width:2px}100%{height:20px}}",
    ".adding .hp-new{order:2}.adding.late .hp-new{animation-delay:.6s}",
    ".hs-pal{display:flex;flex-direction:column;gap:5px}.hs-pal i{font-style:normal;font-size:9px;font-weight:600;padding:5px 7px;border-radius:6px;background:#f1f4fa}.hs-pal .p1{background:#fff3d6}",
    ".hs-ghost{position:absolute;z-index:4;font-size:9px;font-weight:700;padding:4px 8px;border-radius:6px;background:#fff3d6;box-shadow:0 6px 14px rgba(0,0,0,.2);opacity:0;animation:hGhost var(--d) ease-in-out infinite}",
    "@keyframes hGhost{0%,24%{left:172px;top:72px;opacity:0}30%{opacity:1;left:172px;top:72px}58%{left:60px;top:86px;opacity:1}64%,100%{left:60px;top:86px;opacity:0}}",
    ".f-drag{animation-name:hDrag}@keyframes hDrag{0%{left:260px;top:200px;opacity:0}12%{opacity:1}24%{left:182px;top:78px;transform:scale(1)}28%{transform:scale(.85)}58%{left:70px;top:92px;transform:scale(.85)}64%{transform:scale(1)}88%{opacity:1;left:70px;top:92px}100%{opacity:0;left:70px;top:92px}}",
    ".moving .hp-img{animation:hMoveUp var(--d) ease-in-out infinite;z-index:2}.moving .hp-t{animation:hMoveDown var(--d) ease-in-out infinite}",
    "@keyframes hMoveUp{0%,30%{transform:none;box-shadow:none}36%{box-shadow:0 0 0 2px #F2C14E,0 10px 18px rgba(0,0,0,.25)}62%,88%{transform:translateY(-19px);box-shadow:0 0 0 2px #F2C14E}100%{transform:translateY(-19px)}}",
    "@keyframes hMoveDown{0%,36%{transform:none}62%,100%{transform:translateY(35px)}}",
    ".f-move{animation-name:hFMove}@keyframes hFMove{0%{left:260px;top:200px;opacity:0}14%{opacity:1}30%{left:80px;top:104px;transform:scale(1)}34%{transform:scale(.85)}62%{left:80px;top:85px;transform:scale(.85)}68%{transform:scale(1)}88%{opacity:1;left:80px;top:85px}100%{opacity:0;left:80px;top:85px}}",
    ".hw{position:absolute;left:24px;top:16px;width:270px;height:176px;border-radius:12px;background:#fff;box-shadow:0 14px 30px -14px rgba(0,0,0,.45);overflow:hidden}",
    ".hw-bar{height:16px;background:#eef0f5;display:flex;align-items:center;gap:4px;padding:0 7px}.hw-bar i{width:6px;height:6px;border-radius:50%;background:#c9cedb}.hw-bar span{flex:1;height:7px;margin-left:8px;border-radius:4px;background:#fff}",
    ".hw-body{position:relative;padding:8px;display:flex;flex-direction:column;gap:7px}.hw-hero{height:50px;border-radius:8px;background:linear-gradient(120deg,#20304f,#3c5a99);color:#fff;padding:8px}.hw-ht{font-size:11px}",
    ".hw-row{display:flex;gap:6px}.hw-row i{flex:1;height:34px;border-radius:7px;background:#eef1f7}.hw-t i{display:block;height:5px;border-radius:3px;background:#e1e5ee;margin:4px 0}.hw-t i.s{width:55%}",
    ".hw-free{position:absolute;left:200px;top:70px;font-size:9px;font-weight:800;color:#fff;background:#d6336c;padding:4px 8px;border-radius:8px;transform:rotate(-6deg);animation:hFree var(--d) ease-in-out infinite}",
    "@keyframes hFree{0%,30%{transform:translate(0,0) rotate(-6deg);box-shadow:none}36%{box-shadow:0 0 0 2px #F2C14E}66%,100%{transform:translate(-120px,62px) rotate(-6deg);box-shadow:0 0 0 2px #F2C14E}}",
    ".f-free{animation-name:hFFree}@keyframes hFFree{0%{left:260px;top:200px;opacity:0}14%{opacity:1}30%{left:228px;top:96px;transform:scale(1)}34%{transform:scale(.85)}66%{left:108px;top:158px;transform:scale(.85)}72%{transform:scale(1)}88%{opacity:1;left:108px;top:158px}100%{opacity:0;left:108px;top:158px}}",
    ".hs-tool{position:absolute;left:150px;top:96px;display:flex;gap:5px;background:#0d1220;padding:5px;border-radius:8px}.hs-tool i{width:14px;height:14px;border-radius:4px;background:#3a4363}.hs-tool .t1{background:#3157D5}.hs-tool .t2{background:#d23c3c}",
    ".removing .hp-btn{animation:hSel var(--d) infinite}.hp-dup{height:15px;border-radius:7px;background:var(--a,#F2A93B);color:#fff;font-size:7px;font-weight:700;display:flex;align-items:center;justify-content:center;animation:hDup var(--d) infinite}",
    "@keyframes hDup{0%,40%{opacity:0;height:0}48%,64%{opacity:1;height:15px}74%,100%{opacity:0;height:0;margin-top:-5px}}",
    ".sc-remove{--x:180px;--y:98px}.f-tool{animation-name:hTool}@keyframes hTool{0%{left:260px;top:200px;opacity:0}12%{opacity:1}30%{left:171px;top:98px}34%{transform:scale(.8)}40%{transform:none;left:171px}54%{left:191px;top:98px}58%{transform:scale(.8)}64%{transform:none}88%{opacity:1;left:191px}100%{opacity:0;left:191px}}",
    ".hs-pg{display:flex;flex-direction:column;gap:4px}.hs-pg i{font-style:normal;font-size:9px;padding:4px 6px;border-radius:5px;background:#f1f4fa}.hs-pg .new{animation:hPgNew var(--d) infinite;overflow:hidden}",
    "@keyframes hPgNew{0%,50%{max-height:0;padding:0 6px;opacity:0}60%,100%{max-height:20px;padding:4px 6px;opacity:1;background:#fff3d6}}",
    ".hs-ok{align-self:flex-start;background:#0d1220;color:#fff;font-size:9px;font-weight:700;padding:5px 9px;border-radius:7px}.hs-ok.sm{font-size:8.5px}",
    ".sc-pages{--x:180px;--y:112px}.paging .hp-nav i:nth-child(3){animation:hNavNew var(--d) infinite}@keyframes hNavNew{0%,58%{background:#cfd5e3}62%,100%{background:#F2A93B}}",
    ".hs-acts{display:grid;grid-template-columns:1fr 1fr;gap:4px}.hs-acts i{font-style:normal;font-size:8.5px;padding:4px;border-radius:5px;background:#f1f4fa;text-align:center}.hs-acts .on{animation:hActOn var(--d) infinite}@keyframes hActOn{0%,48%{background:#f1f4fa}52%,100%{background:#3157D5;color:#fff}}",
    ".sc-button{--x:236px;--y:86px}",
    ".hp-form{display:flex;flex-direction:column;gap:3px}.hp-form i{height:9px;border-radius:4px;border:1px solid #d5dbe8;animation:hFld var(--d) infinite}.hp-form i:nth-child(2){animation-delay:.2s}.hp-form i:nth-child(3){animation-delay:.4s}.hp-form span{font-size:7px;font-weight:700;color:#fff;background:#3157D5;border-radius:5px;text-align:center;padding:2px}",
    "@keyframes hFld{0%,20%{background:#fff}40%,100%{background:linear-gradient(90deg,#c9d2e8 50%,#fff 50%)}}",
    ".formy .hp-img,.formy .hp-t{display:none}.hs-check{position:absolute;left:170px;top:70px;width:52px;height:52px;border-radius:50%;background:#1f9d57;color:#fff;font-size:28px;display:flex;align-items:center;justify-content:center;animation:hPop var(--d) infinite}",
    "@keyframes hPop{0%,55%{transform:scale(0);opacity:0}65%{transform:scale(1.15);opacity:1}72%,92%{transform:scale(1)}100%{opacity:0}}",
    ".hs-ur{position:absolute;left:168px;top:60px;display:flex;flex-direction:column;gap:8px}.hs-ur i{font-style:normal;font-size:11px;font-weight:700;padding:7px 11px;border-radius:9px;background:#fff;box-shadow:0 6px 16px -8px rgba(0,0,0,.35)}.hs-ur .u{animation:hUndoBtn var(--d) infinite}",
    "@keyframes hUndoBtn{0%,50%{background:#fff}54%,64%{background:#F2C14E}70%,100%{background:#fff}}",
    ".undoing .hp-hero{animation:hUndo var(--d) infinite}@keyframes hUndo{0%,18%{filter:none}24%,52%{filter:hue-rotate(160deg) saturate(1.4)}60%,100%{filter:none}}",
    ".sc-undo{--x:196px;--y:70px}.f-undo{animation-name:hTapLate}@keyframes hTapLate{0%,30%{left:260px;top:205px;opacity:0}40%{opacity:1}52%{left:var(--x);top:var(--y);transform:scale(1)}56%{transform:scale(.8)}60%{transform:scale(1)}88%{opacity:1;left:var(--x);top:var(--y)}100%{opacity:0;left:var(--x);top:var(--y)}}",
    ".hs-chat{position:absolute;left:150px;top:18px;width:160px;display:flex;flex-direction:column;gap:6px}.hs-chat p{margin:0;font-size:9.5px;line-height:1.35;padding:7px 9px;border-radius:10px}.hs-chat .me{align-self:flex-end;background:#3157D5;color:#fff;animation:hBub var(--d) infinite}.hs-chat .ai{background:#fff;box-shadow:0 6px 14px -8px rgba(0,0,0,.3);animation:hBub var(--d) .5s infinite both}",
    "@keyframes hBub{0%,8%{opacity:0;transform:translateY(6px)}16%,94%{opacity:1;transform:none}100%{opacity:0}}",
    ".dots i{display:inline-block;width:4px;height:4px;margin-right:2px;border-radius:50%;background:#9aa3b8;animation:hDot 1s infinite}.dots i:nth-child(2){animation-delay:.15s}.dots i:nth-child(3){animation-delay:.3s}@keyframes hDot{50%{transform:translateY(-3px)}}",
    ".hs-chat .ai{position:relative}.sc-ai .dots{position:absolute;left:9px;top:9px;animation:hOut var(--d) infinite}.sc-ai .txt{animation:hIn2 var(--d) infinite}@keyframes hOut{0%,45%{opacity:1}50%,100%{opacity:0}}@keyframes hIn2{0%,45%{opacity:0}52%,100%{opacity:1}}",
    ".hs-keep{align-self:flex-start;font-size:9px;font-weight:700;color:#fff;background:#1f9d57;padding:5px 9px;border-radius:7px;animation:hPop var(--d) infinite}",
    ".hs-drop{position:absolute;left:24px;top:22px;width:150px;height:110px;border:2px dashed #9aa6c8;border-radius:14px;display:flex;align-items:flex-end;justify-content:center;padding:10px;font-size:10px;font-weight:600;color:#5b6275;animation:hDropZone var(--d) infinite}",
    "@keyframes hDropZone{0%,40%{background:transparent;border-color:#9aa6c8}48%,60%{background:rgba(242,193,78,.15);border-color:#F2C14E}70%,100%{background:transparent}}",
    ".hs-file{position:absolute;left:70px;top:-40px;width:58px;height:70px;border-radius:8px;background:#fff;box-shadow:0 10px 20px -8px rgba(0,0,0,.35);font-size:9px;font-weight:700;display:flex;align-items:flex-end;justify-content:center;padding-bottom:8px;border-top:14px solid #3157D5;animation:hFile var(--d) cubic-bezier(.3,.7,.3,1) infinite}",
    "@keyframes hFile{0%{top:-80px;opacity:0;transform:rotate(-8deg)}20%{opacity:1}48%{top:38px;transform:rotate(0)}60%{top:44px;opacity:1;transform:scale(.6)}70%,100%{top:44px;opacity:0;transform:scale(.3)}}",
    ".hs-pages{position:absolute;left:196px;top:30px;display:flex;flex-direction:column;gap:6px}.hs-pages i{font-style:normal;font-size:9.5px;font-weight:600;background:#fff;padding:6px 9px;border-radius:7px;box-shadow:0 6px 14px -8px rgba(0,0,0,.35);opacity:0;animation:hRow var(--d) infinite}.hs-pages i:nth-child(2){animation-delay:.2s}.hs-pages i:nth-child(3){animation-delay:.4s}",
    "@keyframes hRow{0%,60%{opacity:0;transform:translateX(-8px)}70%,94%{opacity:1;transform:none}100%{opacity:0}}",
    ".hs-lbl{position:absolute;left:32px;top:30px;font-size:8px;font-weight:700;background:#F2C14E;color:#14182a;padding:1px 5px;border-radius:4px;opacity:0;animation:hLbl var(--d) infinite}@keyframes hLbl{0%,44%{opacity:0}50%,92%{opacity:1}100%{opacity:0}}",
    ".sc-tapweb{--x:120px;--y:50px}.sc-tapweb .hw-hero{animation:hSel var(--d) infinite}",
    ".sc-typeweb{--x:84px;--y:44px}.sc-typeweb .hw-ht{animation:hHt var(--d) steps(1) infinite}.f-dbl{animation-name:hDbl}@keyframes hDbl{0%{left:260px;top:200px;opacity:0}12%{opacity:1}34%{left:84px;top:44px;transform:scale(1)}38%{transform:scale(.8)}41%{transform:scale(1)}44%{transform:scale(.8)}47%{transform:scale(1)}88%{opacity:1;left:84px;top:44px}100%{opacity:0;left:84px;top:44px}}",
    ".hs-dev .hw{left:50%;transform:translateX(-50%);animation:hDev 6s ease-in-out infinite}@keyframes hDev{0%,20%{width:96px}35%,55%{width:190px}70%,90%{width:280px}100%{width:96px}}",
    ".hs-keys{position:absolute;inset:0;display:flex;flex-wrap:wrap;gap:10px;align-content:center;justify-content:center;padding:20px}.hs-keys kbd{font:700 12px/1 ui-monospace,Menlo,monospace;background:#fff;border-radius:8px;padding:10px 12px;box-shadow:0 3px 0 #c9cedb,0 8px 16px -10px rgba(0,0,0,.4);animation:hKey 5s infinite}",
    ".hs-keys .k1{animation-delay:1s}.hs-keys .k2{animation-delay:2s}.hs-keys .k3{animation-delay:3s}.hs-keys .k4{animation-delay:4s}@keyframes hKey{0%,4%{transform:none;background:#fff}8%,16%{transform:translateY(3px);box-shadow:0 0 0 #c9cedb;background:#F2C14E}22%,100%{transform:none;background:#fff}}",
    ".hs-split{position:absolute;left:14px;right:14px;top:16px;bottom:16px;display:flex;gap:8px}.hs-sl{position:relative;flex:1}.hs-split .hw{left:0;top:0;width:100%;height:100%}.hs-split .hp{left:50%;top:0;transform:translateX(-50%) scale(.95)}",
    ".hs-code{width:46%;border-radius:12px;background:#0f1424;padding:10px 8px 10px 22px;display:flex;flex-direction:column;gap:5px;position:relative;overflow:hidden}.hs-code::before{content:'';position:absolute;left:0;top:0;bottom:0;width:15px;background:#0b0f1d}",
    ".hs-code i{display:block;height:5px;border-radius:3px;background:#7cc4ff;opacity:.85;width:70%}.hs-code i.l1{background:#f2c14e;width:52%;margin-left:10px}.hs-code i.l2{background:#9be29b;width:62%;margin-left:10px}.hs-code i.l3{background:#8891a8;width:40%}",
    ".sc-codeopen .hs-code{animation:hCodeIn var(--d) ease-out infinite}@keyframes hCodeIn{0%,40%{width:0;padding:10px 0;opacity:0}55%,100%{width:46%;opacity:1}}",
    ".sc-codeopen{--x:150px;--y:24px}",
    ".hs-code.find i.hl{position:relative;animation:hHl var(--d) infinite}@keyframes hHl{0%,46%{box-shadow:none}52%,94%{box-shadow:-14px 0 0 -1px rgba(242,193,78,.0),0 0 0 3px rgba(242,193,78,.35);background:#F2C14E}}",
    ".sc-code{--x:70px;--y:44px}.sc-code .hw-hero{animation:hSel var(--d) infinite}",
    ".hs-ctyped{position:absolute;left:24px;bottom:12px;font:700 8.5px/1 ui-monospace,Menlo,monospace;color:#F2C14E;white-space:nowrap;overflow:hidden;border-right:1.5px solid #fff;animation:hType var(--d) steps(22) infinite;max-width:calc(100% - 30px)}",
    ".sc-codetype .hw-ht{animation:hHt var(--d) steps(1) infinite}.sc-codetype .hw-hero{box-shadow:0 0 0 2px #F2C14E}",
    ".hp.mini{transform:translateX(-50%) scale(.82)!important}.mini.sel-hero .hp-hero{box-shadow:0 0 0 2px #F2C14E}",
    ".hs-files{position:absolute;left:18px;top:18px;display:flex;gap:6px}.hs-files i{font-style:normal;font-size:9.5px;font-weight:600;padding:5px 8px;border-radius:7px 7px 0 0;background:#dfe3ee}.hs-files .on{background:#0f1424;color:#fff}.hs-code.solo{position:absolute;left:18px;right:18px;top:42px;bottom:16px;width:auto}",
    ".hs-play{position:absolute;left:170px;top:76px;width:46px;height:46px;border-radius:50%;background:#0d1220;color:#F2C14E;display:flex;align-items:center;justify-content:center;font-size:16px;animation:hPlay var(--d) infinite}@keyframes hPlay{0%,30%{transform:scale(1)}36%{transform:scale(.85)}42%,100%{transform:scale(1)}}",
    ".previewing .hp-body{animation:hScroll var(--d) ease-in-out infinite}@keyframes hScroll{0%,40%{transform:none}60%,80%{transform:translateY(-30px)}100%{transform:none}}",
    ".hs-home{position:absolute;right:22px;top:40px;width:90px;display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:12px;border-radius:16px;background:linear-gradient(160deg,#20304f,#3c5a99)}.hs-home i{aspect-ratio:1;border-radius:9px;background:rgba(255,255,255,.3)}.hs-home .me{background:linear-gradient(135deg,#F2A93B,#d6336c);animation:hPop var(--d) infinite}",
    ".sc-icon .hpan{left:22px;opacity:1;transform:none;animation:none}.hs-ic i{display:block;width:26px;height:26px;border-radius:7px;background:linear-gradient(135deg,#F2A93B,#d6336c)}",
    ".hs-build{position:absolute;left:30px;right:30px;top:40px;background:#fff;border-radius:14px;padding:16px;box-shadow:0 14px 30px -16px rgba(0,0,0,.4);font-size:12px}.hs-bar{height:8px;border-radius:5px;background:#eef1f7;margin:12px 0;overflow:hidden}.hs-bar i{display:block;height:100%;background:linear-gradient(90deg,#3157D5,#F2A93B);animation:hFill var(--d) ease-in-out infinite}@keyframes hFill{0%{width:0}60%,100%{width:100%}}",
    ".hs-apk{display:inline-flex;font-weight:800;font-size:11px;color:#fff;background:#1f9d57;padding:7px 12px;border-radius:9px;animation:hPop var(--d) infinite}",
    ".hp.home{left:50%;transform:translateX(-50%);background:#0d1220}.hp.home .hp-top{background:#1d2747}.hs-note{margin:6px;font-size:8px;font-weight:700;background:#fff;border-radius:7px;padding:5px;animation:hBub var(--d) infinite}.hs-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:8px}.hs-grid i{aspect-ratio:1;border-radius:7px;background:rgba(255,255,255,.22)}.hs-grid .me{background:linear-gradient(135deg,#F2A93B,#d6336c);animation:hPop var(--d) infinite}",
    ".hs-exp{position:absolute;left:0;right:0;top:20px;display:flex;justify-content:center;gap:14px}.hs-exp i{font-style:normal;font-size:10px;font-weight:800;width:54px;height:64px;border-radius:8px;background:#fff;box-shadow:0 10px 20px -10px rgba(0,0,0,.4);display:flex;align-items:flex-end;justify-content:center;padding-bottom:8px;border-top:12px solid #3157D5;animation:hExp var(--d) infinite}.hs-exp .e1{border-top-color:#F2A93B;animation-delay:.25s}.hs-exp .e2{border-top-color:#1f9d57;animation-delay:.5s}",
    "@keyframes hExp{0%,15%{transform:none;opacity:1}55%{transform:translateY(80px) scale(.5);opacity:0}100%{transform:translateY(80px) scale(.5);opacity:0}}",
    ".hs-folder{position:absolute;left:50%;bottom:22px;width:90px;height:50px;margin-left:-45px;border-radius:6px 10px 10px 10px;background:#F2C14E;box-shadow:0 10px 20px -12px rgba(0,0,0,.4)}",
    ".hs-vers{position:absolute;left:30px;right:30px;top:80px;height:4px;border-radius:3px;background:#d5dbe8;display:flex;justify-content:space-between;align-items:center}.hs-vers i{width:16px;height:16px;border-radius:50%;background:#fff;border:3px solid #9aa6c8}.hs-vers .cur{border-color:#F2A93B;animation:hPop var(--d) infinite}",
    ".restore{position:absolute;left:50%;top:116px;transform:translateX(-50%)}",
    ".hs-share{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;padding:30px}.hs-av{width:42px;height:42px;border-radius:50%;color:#fff;font-weight:800;display:flex;align-items:center;justify-content:center;animation:hPop var(--d) infinite}.hs-av.a0{background:#3157D5}.hs-av.a1{background:#d6336c;animation-delay:.2s}.hs-av.a2{background:#1f9d57;animation-delay:.4s}.hs-link{flex-basis:100%;text-align:center;font-size:11px;font-weight:700;background:#fff;padding:8px;border-radius:9px;box-shadow:0 8px 18px -10px rgba(0,0,0,.35)}",
    ".hs-pub{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:16px}.hs-pub .hw.mini{position:relative;left:auto;top:auto;width:120px;height:90px}.hs-pubbtn{margin:20px auto;width:60px;text-align:center;font-size:9px;font-weight:700;color:#fff;background:#3157D5;padding:5px;border-radius:7px;animation:hPlay var(--d) infinite}",
    ".hs-arrow{font-size:22px;color:#F2A93B;animation:hArrow var(--d) infinite}@keyframes hArrow{0%,35%{transform:translateX(-6px);opacity:.2}55%,100%{transform:translateX(6px);opacity:1}}",
    ".hs-pub .hp.mini{position:relative;left:auto;top:auto;transform:none!important;width:80px;height:130px;display:flex;align-items:center;justify-content:center}.hs-pubapp{color:#fff;font-size:9px;font-weight:800;padding:8px;border-radius:9px;background:#1d2747;animation:hPop var(--d) infinite}",
    ".hs-cards{position:absolute;left:18px;right:18px;top:26px;display:grid;grid-template-columns:1fr 1fr;gap:10px}.hs-card{background:#fff;border-radius:12px;padding:10px;display:flex;align-items:center;gap:8px;font-size:11px;box-shadow:0 8px 18px -12px rgba(0,0,0,.35);animation:hcIn .5s both}.hs-card i{width:20px;height:20px;border-radius:6px;background:#e6ebfa}",
    ".hs-card.c3{animation:hPick var(--d) infinite}@keyframes hPick{0%,44%{box-shadow:0 8px 18px -12px rgba(0,0,0,.35)}50%,92%{box-shadow:0 0 0 2px #F2C14E,0 10px 22px -12px rgba(0,0,0,.4);transform:translateY(-2px)}}",
    ".sc-start{--x:230px;--y:96px}",
    ".hs-chips{position:absolute;left:16px;top:14px;display:flex;gap:6px}.hs-chips i{font-style:normal;font-size:9.5px;font-weight:600;padding:5px 9px;border-radius:999px;background:#fff;box-shadow:0 4px 10px -6px rgba(0,0,0,.3)}.hs-chips .on{background:#0d1220;color:#fff}",
    ".hs-gal{position:absolute;left:16px;right:16px;top:46px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.hs-g{height:130px;border-radius:12px;background:#fff;box-shadow:0 10px 20px -14px rgba(0,0,0,.4);overflow:hidden;animation:hcIn .5s both}.hs-g span{display:block;height:64%;background:linear-gradient(135deg,#3157D5,#F2A93B)}.hs-g.g1 span{background:linear-gradient(135deg,#1f9d57,#9be29b)}.hs-g.g2 span{background:linear-gradient(135deg,#d6336c,#F2C14E)}.hs-g.g1{animation:hcIn .5s .1s both,hPick var(--d) infinite}.hs-g i{display:block;height:6px;margin:8px;border-radius:3px;background:#e1e5ee}",
    ".sc-gallery{--x:150px;--y:110px}",
    ".hs-dlg{position:absolute;left:24px;top:24px;width:170px;background:#fff;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px;font-size:11px;box-shadow:0 14px 30px -16px rgba(0,0,0,.4)}",
    ".hs-cloud{position:absolute;right:26px;top:64px;width:80px;height:50px;border-radius:24px;background:#fff;box-shadow:0 10px 20px -12px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;color:#1a7f47;animation:hPop var(--d) infinite}",
    ".sc-save{--x:80px;--y:108px}.f-save{animation-name:hTapLate}",
    ".hs-list{position:absolute;left:24px;right:24px;top:16px;display:flex;flex-direction:column;gap:7px}.hs-search{height:22px;border-radius:8px;background:#fff;box-shadow:0 4px 10px -6px rgba(0,0,0,.3)}.hs-li{display:flex;align-items:center;gap:8px;background:#fff;border-radius:10px;padding:7px;box-shadow:0 6px 14px -10px rgba(0,0,0,.35);animation:hRow2 var(--d) infinite}.hs-li span{width:22px;height:22px;border-radius:7px;background:linear-gradient(135deg,#3157D5,#F2A93B)}.hs-li i{height:5px;flex:0 0 30%;border-radius:3px;background:#e1e5ee}.hs-li i.s{flex-basis:15%}",
    ".hs-li.li1{animation-delay:.15s}.hs-li.li2{animation-delay:.3s}.hs-li.li3{animation-delay:.45s}@keyframes hRow2{0%{opacity:0;transform:translateX(-10px)}12%,90%{opacity:1;transform:none}100%{opacity:0}}",
    "@media (prefers-reduced-motion:reduce){.hsc *,.hsc *::before,.hcard,.help-fab::after,.help-sheet,.help-nudge{animation-duration:.01ms!important;animation-iteration-count:1!important;animation-delay:0s!important}.hsc .hf{display:none}}"
  ].join("\n");

  root.IABuilderHelp = {
    init: function (hooks) { H = hooks || {}; if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", build); else build(); },
    open: open, close: close,
    refresh: function () { var sh = $("#helpSheet"); if (sh && !sh.hidden) paint(); },
    chapters: CH, scenes: SC
  };
})(window);
