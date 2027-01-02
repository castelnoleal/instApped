// Browser test: help center, offline notice, error explanations, build progress
// with percent, big download buttons, failure help, feedback, popular app
// features, and the update notice for older instApped app versions.
// The real build-service worker answers https://api.instapped.com (in-memory
// store); /build is simulated so builds finish quickly.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import worker from '../cloudflare-worker/worker.js';
import { saveArticle, saveAppUpdate } from '../cloudflare-worker/engagement.js';
import { issueLicense } from '../cloudflare-worker/billing.js';

const html = await readFile(resolve('factory/index.html'), 'utf8');
const results = [];
const assert = (ok, msg) => { if (!ok) throw new Error('FAIL: ' + msg); results.push('PASS: ' + msg); };
const kv = new Map();
const env = {
  GITHUB_TOKEN: 'gh', GITHUB_OWNER: 'o', GITHUB_REPO: 'r', CASTEL_SIGNING_ACCESS_TOKEN: 'owner', LICENSE_SECRET: 'care-test-secret',
  LICENSES: {
    get: async (k) => kv.get(k) ?? null, put: async (k, v) => { kv.set(k, v); }, delete: async (k) => { kv.delete(k); },
    list: async ({ prefix = '', limit = 1000 } = {}) => ({ keys: [...kv.keys()].filter((k) => k.startsWith(prefix)).slice(0, limit).map((name) => ({ name })), list_complete: true }),
  },
};
const builds = [];
let buildMode = 'ok', polls = 0;
async function api(route) {
  const q = route.request(), url = q.url();
  const json = (d, status = 200) => route.fulfill({ status, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
  if (url.endsWith('/build') && q.method() === 'POST') { builds.push(JSON.parse(q.postData())); polls = 0; return json({ ok: true, buildId: '7c1e2a90-4b1d-4f7a-9a51-00000000000' + builds.length }); }
  if (url.includes('/build/')) {
    polls++;
    if (buildMode === 'fail') return json({ status: 'failed', error: 'Gradle task assembleRelease failed.' });
    return json(polls < 2 ? { status: 'running', progress: 47, message: 'Compiling' } : { status: 'success', buildApkUrl: 'https://api.instapped.com/download/x/apk', buildAabUrl: 'https://api.instapped.com/download/x/aab' });
  }
  const r = await worker.fetch(new Request(url, { method: q.method(), headers: q.headers(), body: q.postDataBuffer() || undefined }), env);
  const h = {}; r.headers.forEach((v, k) => { h[k] = v; }); h['access-control-allow-origin'] = '*';
  return route.fulfill({ status: r.status, headers: h, body: Buffer.from(await r.arrayBuffer()) });
}
const site = createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html); });
await new Promise((r) => site.listen(4197, '127.0.0.1', r));
const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
const errors = [];
async function open({ init, width = 412 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 880 }, isMobile: width < 700, hasTouch: width < 700 });
  if (init) await ctx.addInitScript(init);
  await ctx.route('https://api.instapped.com/**', api);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::ERR_INTERNET_DISCONNECTED/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.goto('http://127.0.0.1:4197/?platform=android');
  await page.waitForTimeout(700);
  return { ctx, page };
}

try {
  await saveArticle(env, { title: 'Custom domains for your app', body: 'Point your domain to your host first, then rebuild.', category: 'tip', order: 1 });

  const { ctx, page } = await open();
  // ---------- help center (free plan)
  assert(await page.locator('#helpFab').isVisible() && (await page.locator('#helpFabText').textContent()) === 'Help', 'the Help button shows for free users');
  assert(!(await page.locator('#helpFab').evaluate((e) => e.classList.contains('glow'))), 'it only glows for premium');
  await page.click('#helpFab');
  assert(await page.locator('#helpPanel').isVisible(), 'the help center opens');
  assert(await page.locator('#helpBody .hitem').count() === 11, 'the Google Play guide lists every step');
  assert(await page.locator('#helpBody .hitem.locked').count() === 9, 'free users can read the first 2 steps; the rest are Pro');
  await page.locator('#helpBody .hitem').nth(2).click();
  await page.locator('#plansDlg[open]').waitFor({ timeout: 3000 });
  assert(true, 'a locked step offers Pro');
  await page.click('#plansClose');
  await page.locator('#helpBody .hitem').first().click();
  assert((await page.locator('#helpBody').textContent()).includes('US$25'), 'a guide step opens with its instructions');
  await page.click('#helpTabs [data-t=tips]');
  const tips = await page.locator('#helpBody .hitem b').allTextContents();
  assert(tips.includes('APK or AAB: which file do I need?') && tips.includes('Custom domains for your app'), 'tips include built-in answers and the owner\'s articles');
  assert(tips.includes('Find testers and users on instApped Community'), 'tips explain instApped Community');
  await page.locator('#helpBody .hitem', { hasText: 'APK or AAB' }).click();
  assert((await page.locator('#helpBody').textContent()).includes('Google Play requires'), 'tips open for everyone');
  await page.click('#helpMin');
  assert(await page.locator('#helpPanel.min').isVisible() && (await page.locator('#helpTitle').textContent()).includes('APK or AAB'), 'minimized, it keeps the open article in view');
  assert(await page.locator('#helpBody').isHidden(), 'and gets out of the way');
  await page.click('#helpClose');
  assert(await page.locator('#helpPanel').isHidden(), 'the help center closes');

  // ---------- popular app features
  await page.locator('#srcFile').setInputFiles({ name: 'shop.html', mimeType: 'text/html', buffer: Buffer.from('<!doctype html><html><head><meta name="viewport" content="width=device-width"></head><body><h1>Shop</h1></body></html>') });
  await page.locator('#steps button[data-i="1"]').click();
  await page.locator('[data-k="name"]').fill('Corner Shop');
  await page.locator('[data-k="pkg"]').fill('com.corner.shop');
  assert(await page.locator('#featCard [data-k=appLinks]').isChecked(), 'maps and chat links open in their apps by default');
  await page.selectOption('#featCard [data-k=ctype]', 'whatsapp');
  assert(await page.locator('#ctBox').isVisible() && (await page.locator('#ctValLabel').textContent()) === 'WhatsApp number', 'choosing WhatsApp asks for the number');
  await page.locator('#ctBox [data-k=cval]').fill('abc');
  await page.locator('#steps button[data-i="5"]').click();
  await page.click('#runCheck');
  assert((await page.locator('#checks').textContent()).includes('valid WhatsApp number'), 'the check flags an invalid contact number');
  await page.locator('#steps button[data-i="1"]').click();
  await page.locator('#ctBox [data-k=cval]').fill('+63 917 123 4567');

  // ---------- build with percent, then big downloads
  await page.locator('#steps button[data-i="6"]').click();
  await page.click('#buildBtn');
  await page.locator('#progWrap').waitFor({ state: 'visible', timeout: 3000 });
  assert(/^\d+%$/.test(await page.locator('#progPct').textContent()), 'progress shows a percentage');
  assert((await page.locator('#progPhase').textContent()).length > 3, 'and what is happening');
  assert((await page.locator('#progTipText').textContent()).includes('stay connected'), 'and advice while waiting');
  await page.locator('#dl:not([hidden])').waitFor({ timeout: 20000 });
  assert((await page.locator('#apk').textContent()).includes('Download APK') && await page.locator('#apk').isVisible(), 'a big Download APK button appears when done');
  assert(await page.locator('#progWrap').isHidden(), 'the progress bar makes way for the downloads');
  const sent = builds.at(-1);
  assert(sent.appLinks === true && sent.ratePrompt === false && sent.contactButton?.type === 'whatsapp' && sent.contactButton.value === '+63 917 123 4567', 'the build sends the app features');
  await page.getByRole('button', { name: 'Projects', exact: true }).click();
  const dlb = page.locator('#plist .btn.dlb').first();
  assert((await dlb.textContent()) === 'Download APK', 'Projects shows a clear download button');
  assert((await dlb.boundingBox()).height >= 40, 'project buttons are bigger and easier to tap');

  // ---------- a failed build explains what to do
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  buildMode = 'fail';
  await page.locator('#steps button[data-i="6"]').click();
  await page.click('#buildBtn');
  await page.locator('#failBox:not([hidden])').waitFor({ timeout: 20000 });
  assert((await page.locator('#failTitle').textContent()).length > 5 && await page.locator('#failSteps li').count() >= 2, 'a failed build says why and what to do next');
  assert((await page.locator('#failWhy').textContent()).includes('Gradle'), 'with the reason');
  await page.click('#failReport');
  assert(await page.locator('#v-settings.on').count() === 1 && (await page.locator('#fbMsg').inputValue()).startsWith('What happened:'), 'Report this opens feedback with the problem filled in');

  // ---------- feedback
  await page.locator('#fbMsg').fill('What happened: the build failed. What I was doing: building my shop app.');
  await page.locator('#fbEmail').fill('owner@cornershop.ph');
  await page.click('#fbSend');
  await page.locator('#fbStatus.ok').waitFor({ timeout: 5000 });
  const reports = [...kv.entries()].filter(([k]) => k.startsWith('feedback:')).map(([, v]) => JSON.parse(v));
  assert(reports.length === 1 && reports[0].kind === 'bug' && reports[0].email === 'owner@cornershop.ph' && reports[0].context.edition === 'web' && reports[0].context.lastError.length > 0, 'feedback reaches the inbox with helpful details');
  assert((await page.locator('#contactCard a[href="https://facebook.com/instapped"]').count()) === 1 && (await page.locator('#contactCard a[href^="mailto:instapped@gmail.com"]').count()) === 1, 'Settings links to Facebook and email');

  // ---------- offline notice and error explanations
  await ctx.setOffline(true);
  await page.locator('#netbar:not([hidden])').waitFor({ timeout: 9000 });
  assert((await page.locator('#netbar').textContent()).includes("You're offline"), 'going offline shows a notice');
  await page.click('#netMore');
  const nb = await page.locator('#netbar').textContent();
  assert(nb.includes('Works offline') && nb.includes('Building your app'), 'it lists what works and what needs internet');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await page.locator('#buildBtn').evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await page.click('#buildBtn');
  await page.locator('#errcard:not([hidden])').waitFor({ timeout: 3000 });
  assert((await page.locator('#errTitle').textContent()).includes("Can't reach instApped") && await page.locator('#errSteps li').count() >= 2, 'building offline explains why and how to fix it');
  await page.click('#errOk');
  await ctx.setOffline(false);
  await page.locator('#netbar.ok').waitFor({ timeout: 9000 });
  assert(true, 'coming back online says so');
  await page.locator('#netbar').waitFor({ state: 'hidden', timeout: 5000 });
  assert(true, 'and the notice goes away by itself');
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing widens the phone screen');
  await ctx.close();

  // ---------- premium: glowing guide button, full guide
  const key = await issueLicense(env.LICENSE_SECRET, { plan: 'pro', exp: Date.now() + 30 * 86400e3, ref: 'test:care' });
  const p2 = await open();
  await p2.page.getByRole('button', { name: 'Settings', exact: true }).click();
  await p2.page.locator('#licKey').fill(key);
  await p2.page.locator('#licSave').click();
  await p2.page.waitForTimeout(800);
  assert(await p2.page.locator('#helpFab.glow').isVisible() && (await p2.page.locator('#helpFabText').textContent()) === 'Guide', 'premium users get a glowing Guide button');
  await p2.page.click('#helpFab');
  assert(await p2.page.locator('#helpBody .hitem.locked').count() === 0, 'with every step of the Google Play guide');
  await p2.page.locator('#helpBody .hitem').nth(7).click();
  assert((await p2.page.locator('#helpBody').textContent()).includes('12 testers'), 'including the closed-test rule');
  await p2.page.check('#hDone');
  await p2.page.click('#hBack');
  assert((await p2.page.locator('#helpBody').textContent()).includes('1 of 11 steps done'), 'steps can be ticked off');
  await p2.ctx.close();

  // ---------- update notice in the instApped app (older versions only)
  await saveAppUpdate(env, { pkg: 'com.instapped.app', versionCode: 5, versionName: '1.3.0', message: 'New help center and faster builds.' });
  const fakeApp = (code) => `window.__opened=[];window.CastelApp={appInfo:()=>JSON.stringify({packageName:"com.instapped.app",versionName:"1.0.${code}",versionCode:${code},android:34}),isOnline:()=>true,openExternal:u=>window.__opened.push(u)};`;
  const old = await open({ init: fakeApp(3) });
  await old.page.locator('#upd:not([hidden])').waitFor({ timeout: 5000 });
  assert((await old.page.locator('#upd').textContent()).includes('New help center'), 'an older app version sees the update notice');
  await old.page.click('#updGo');
  assert((await old.page.evaluate(() => window.__opened[0])) === 'https://play.google.com/store/apps/details?id=com.instapped.app', 'Update opens Google Play');
  await old.page.click('#updLater');
  assert(await old.page.locator('#upd').isHidden(), 'Later hides it');
  assert((await old.page.locator('#appVer').textContent()).includes('1.0.3 (3)'), 'Settings shows the app version for support');
  // Community: link in Settings, a tip, and sharing from the app hands Android a link it can open
  assert(await old.page.locator('#comLink[href="https://instapped.com/community/"]').count() === 1, 'Settings links to instApped Community');
  await old.page.getByRole('button', { name: 'Create', exact: true }).click();
  const bigIcon = 'data:image/png;base64,' + 'A'.repeat(200000);
  await old.page.evaluate((icon) => { for (let i = 0; i < 12; i++) P.push(Object.assign(blank(), { id: 'p' + i, name: 'Shop ' + i, pkg: 'com.shop.s' + i, icon, fullDesc: 'x'.repeat(3500) })); }, bigIcon);
  await old.page.getByRole('button', { name: 'Projects', exact: true }).click();
  await old.page.click('#shareCom');
  await old.page.waitForFunction(() => window.__opened.some((u) => u.startsWith('https://instapped.com/community/#/import=')), null, { timeout: 8000 });
  const shared = await old.page.evaluate(() => window.__opened.find((u) => u.includes('/community/')));
  assert(shared.length < 61000, 'sharing from the app keeps the Community link short enough for Android (' + shared.length + ' characters)');
  await old.ctx.close();
  const current = await open({ init: fakeApp(5) });
  await current.page.waitForTimeout(1000);
  assert(await current.page.locator('#upd').isHidden(), 'the updated version never sees it');
  await current.ctx.close();

  assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
} finally {
  await browser.close();
  site.close();
  console.log(results.join('\n'));
}
