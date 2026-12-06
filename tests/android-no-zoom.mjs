// Browser test: when "Pinch to zoom" is off, built apps can't zoom.
// Runs the Android template's NO_ZOOM_SCRIPT (taken from MainActivity.java) in
// mobile Chromium, the engine Android WebView uses.
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const java = readFileSync('android-template/app/src/main/java/com/castel/generatedapp/MainActivity.java', 'utf8');
const results = [];
const assert = (ok, msg) => { if (!ok) throw new Error('FAIL: ' + msg); results.push('PASS: ' + msg); };
const decl = java.match(/NO_ZOOM_SCRIPT = ([\s\S]*?);\n/);
assert(decl, 'the template has a no-zoom script');
const js = [...decl[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => JSON.parse('"' + m[1] + '"')).join('');
assert(/if \(!ENABLE_ZOOM\) \{[\s\S]{0,400}setTextZoom\(100\)[\s\S]{0,400}addDocumentStartJavaScript\(webView, NO_ZOOM_SCRIPT/.test(java), 'zoom off fixes text size and adds the script at page start');
assert(/if \(!ENABLE_ZOOM\) \{\s*view\.evaluateJavascript\(NO_ZOOM_SCRIPT, null\);/.test(java), 'the script also runs when a page finishes loading');
assert(/public void onScaleChanged[\s\S]{0,700}if \(ENABLE_ZOOM\) return;[\s\S]{0,700}view\.zoomBy\(factor\)/.test(java), 'any zoom that slips through is undone');

const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
const page = async (lock, body) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  if (lock) await ctx.addInitScript(js);
  const p = await ctx.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.setContent(body);
  return { p, errors, cdp: await ctx.newCDPSession(p) };
};
const pinch = async ({ p, cdp }) => {
  await cdp.send('Input.synthesizePinchGesture', { x: 200, y: 300, scaleFactor: 2.5, relativeSpeed: 800 });
  await p.waitForTimeout(300);
  return p.evaluate(() => visualViewport.scale);
};
const html = '<html><head><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body><p>Hello</p><input id="i" style="font-size:10px;margin-top:500px"></body></html>';

try {
  const control = await page(false, html);
  assert(await pinch(control) > 2, 'without the lock a pinch zooms the page (control)');

  const t = await page(true, html);
  const meta = await t.p.$eval('meta[name=viewport]', (m) => m.content);
  assert(meta.includes('width=device-width') && meta.includes('viewport-fit=cover'), 'the page keeps its own width and safe-area setting');
  assert(meta.includes('maximum-scale=1') && meta.includes('user-scalable=no'), 'the viewport is locked at 1x');
  // The same tag the generator writes into the app's pages at build time.
  const locked = await page(false, html.replace(/content="[^"]*"/, `content="${meta}"`));
  const s = await pinch(locked);
  assert(Math.abs(s - 1) < 0.01, 'a locked page does not zoom when pinched (scale ' + s.toFixed(2) + ')');
  await t.p.evaluate(() => { document.querySelector('meta[name=viewport]').content = 'width=device-width,maximum-scale=5'; });
  await t.p.waitForTimeout(50);
  assert((await t.p.$eval('meta[name=viewport]', (m) => m.content)).includes('user-scalable=no'), 'a page that re-enables zoom is locked again');
  await t.p.evaluate(() => { const m = document.createElement('meta'); m.name = 'viewport'; m.content = 'width=device-width'; document.head.append(m); });
  await t.p.waitForTimeout(50);
  assert((await t.p.$$eval('meta[name=viewport]', (ms) => ms.every((m) => m.content.includes('user-scalable=no')))), 'viewport tags added later are locked too');
  assert(t.errors.length === 0, 'no page errors');

  const bare = await page(true, '<html><head></head><body style="width:1200px">Desktop page</body></html>');
  assert(await bare.p.$$eval('meta[name=viewport]', (ms) => ms.length) === 0, 'pages without a viewport tag keep their layout');
} finally {
  await browser.close();
  console.log(results.join('\n'));
}
