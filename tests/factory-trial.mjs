// Browser tests for the Play app's free trial (one per phone, survives reinstalls),
// premium codes, the owner's code tools, and phones held sideways.
// The real build-service worker answers every API call.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import worker from '../cloudflare-worker/worker.js';

const html = await readFile(resolve('factory/index.html'), 'utf8');
const results = [];
const assert = (ok, msg) => { if (!ok) throw new Error('FAIL: ' + msg); results.push('PASS: ' + msg); };
const OWNER = 'owner-trial-token';
const kvStore = new Map();
const env = {
  GITHUB_TOKEN: 'gh', GITHUB_OWNER: 'o', GITHUB_REPO: 'r', CASTEL_SIGNING_ACCESS_TOKEN: OWNER, LICENSE_SECRET: 'browser-trial-secret',
  LICENSES: {
    get: async k => kvStore.get(k) ?? null,
    put: async (k, v) => { kvStore.set(k, String(v)); },
    delete: async k => { kvStore.delete(k); },
    list: async ({ prefix = '' } = {}) => ({ keys: [...kvStore.keys()].filter(k => k.startsWith(prefix)).map(name => ({ name })), list_complete: true }),
  },
};
const realFetch = globalThis.fetch;
globalThis.fetch = async (url, opt = {}) => {
  url = String(url);
  if (url.includes('/contents/factory/index.html')) return new Response(JSON.stringify({ content: Buffer.from(html).toString('base64') }), { status: 200 });
  if (url.startsWith('https://api.github.com')) return new Response('{}', { status: 200 });
  return realFetch(url, opt);
};
const callWorker = async (url, method, headers, body) => {
  const r = await worker.fetch(new Request(url, { method, headers, body }), env);
  const h = {}; r.headers.forEach((v, k) => { h[k] = v; });
  h['access-control-allow-origin'] = '*';
  return { status: r.status, headers: h, body: Buffer.from(await r.arrayBuffer()) };
};
const api = createServer(async (req, res) => {
  const chunks = []; for await (const c of req) chunks.push(c);
  const r = await callWorker('http://localhost:4185' + req.url, req.method, req.headers, ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks));
  res.writeHead(r.status, r.headers); res.end(r.body);
});
await new Promise(r => api.listen(4185, '127.0.0.1', r));
const site = createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(html); });
await new Promise(r => site.listen(4186, '127.0.0.1', r));

const launch = { headless: true };
if (process.env.CHROME_PATH) launch.executablePath = process.env.CHROME_PATH;
const browser = await chromium.launch(launch);
const errors = [];
const watch = (page, label) => {
  page.on('pageerror', e => errors.push(label + ' pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(label + ' console: ' + m.text()); });
};
const DEVICE = 'a'.repeat(64);
const UA = 'Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile instApped-Play/lite';

/** A fresh install of the Play app on the same phone: new storage, same device ID. */
async function phone(device = DEVICE, viewport = { width: 412, height: 900 }) {
  const ctx = await browser.newContext({ viewport, userAgent: UA, isMobile: true, hasTouch: true });
  await ctx.addInitScript(id => {
    const reply = (cb, d) => setTimeout(() => window[cb] && window[cb](d), 10);
    window.CastelTrust = { available: () => true, id: cb => reply(cb, { id }), integrity: (n, cb) => reply(cb, { error: 'Play Integrity not available in the test' }) };
    window.CastelApp = { appInfo: () => JSON.stringify({ packageName: 'com.instapped.app', versionName: '1.0.0', versionCode: 1 }), isOnline: () => true };
  }, device);
  await ctx.route('https://api.instapped.com/**', async route => {
    const q = route.request();
    const r = await callWorker(q.url(), q.method(), q.headers(), q.postDataBuffer() || undefined);
    route.fulfill({ status: r.status, headers: r.headers, body: r.body });
  });
  const page = await ctx.newPage();
  watch(page, 'phone');
  await page.goto('http://127.0.0.1:4186/');
  await page.waitForTimeout(400);
  return { ctx, page };
}


/** create.instapped.com in an ordinary browser (web edition). */
async function web(ctxOpts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 900 }, isMobile: true, hasTouch: true, ...ctxOpts });
  await ctx.route('https://api.instapped.com/**', async route => {
    const q = route.request();
    const r = await callWorker(q.url(), q.method(), q.headers(), q.postDataBuffer() || undefined);
    route.fulfill({ status: r.status, headers: r.headers, body: r.body });
  });
  const page = await ctx.newPage();
  watch(page, 'web');
  await page.goto('http://127.0.0.1:4186/');
  await page.waitForTimeout(400);
  return { ctx, page };
}

try {
  // ------------------------------------------------------------- free trial
  {
    const { ctx, page } = await phone();
    await page.click('nav button[data-view=settings]');
    await page.waitForSelector('#trialBox:not([hidden])');
    assert(/Try Pro free for 3 days/.test(await page.locator('#trialBox').innerText()), 'a new phone is offered the 3-day Pro trial');
    // The upgrade prompt offers it too.
    await page.click('nav button[data-view=create]');
    await page.evaluate(() => { const el = document.querySelector('[data-k=upd]'); el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); });
    await page.waitForFunction(() => document.querySelector('#upDlg').open);
    assert(await page.locator('#upTrial').isVisible(), 'the upgrade prompt has a free-trial button');
    await page.click('#upTrial');
    await page.waitForFunction(() => document.querySelector('#planChip').textContent === 'Pro');
    assert(!(await page.locator('#upDlg').evaluate(d => d.open)), 'starting the trial closes the prompt and unlocks Pro');
    await page.click('nav button[data-view=settings]');
    assert(/Free trial: instApped Pro until/.test(await page.locator('#licStatus').textContent()), 'Settings shows the trial and when it ends');
    assert(await page.locator('#trialBox').isHidden(), 'no trial offer while the trial runs');
    await ctx.close();
  }
  {
    // Uninstall + reinstall: storage is gone, the trial comes back from the server.
    const { ctx, page } = await phone();
    await page.waitForFunction(() => document.querySelector('#planChip').textContent === 'Pro');
    assert(true, 'reinstalling restores the running trial');
    await ctx.close();
  }
  {
    // The trial ends; reinstalling never starts a new one.
    const k = [...kvStore.keys()].find(x => x.startsWith('trial:'));
    const rec = JSON.parse(kvStore.get(k)); rec.exp = Date.now() - 60000; kvStore.set(k, JSON.stringify(rec));
    const { ctx, page } = await phone();
    await page.click('nav button[data-view=settings]');
    await page.waitForSelector('#trialBox:not([hidden])');
    const box = await page.locator('#trialBox').innerText();
    assert(/free trial has ended/i.test(box) && /once per phone/.test(box), 'an ended trial stays ended after reinstalling');
    assert(await page.locator('#trialGo').isHidden(), 'no button to start another trial');
    assert((await page.locator('#planChip').textContent()) === 'Free', 'the phone is back on Free');
    const again = await page.evaluate(() => startTrial().then(() => document.querySelector('#planChip').textContent));
    assert(again === 'Free', 'calling the trial again from the page does not unlock anything');

    // ---------------------------------------------------------- premium code
    const made = await (await realFetch('http://127.0.0.1:4185/admin/codes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ownerToken: OWNER, plan: 'business', days: 30, code: 'MEIOCG-VIP', maxUses: 5 }) })).json();
    assert(made.ok, 'owner can create a code through the API');
    await page.fill('#licKey', 'meiocg-vip');
    await page.click('#licSave');
    await page.waitForFunction(() => document.querySelector('#planChip').textContent === 'Business');
    assert(/active until/.test(await page.locator('#licStatus').textContent()), 'redeeming a code unlocks Business with an end date');
    await page.fill('#licKey', 'MEIOCG-VIP');
    await page.click('#licSave');
    await page.waitForTimeout(300);
    assert(/already redeemed/.test(await page.locator('#toast').textContent()), 'the same phone can\'t redeem a code twice');
    await page.fill('#licKey', 'WRONG-CODE');
    await page.click('#licSave');
    await page.waitForTimeout(300);
    assert(/isn't valid/.test(await page.locator('#toast').textContent()), 'a wrong code says so');
    await ctx.close();
  }
  {
    // Another phone: no trial used yet, code works for it too.
    const { ctx, page } = await phone('b'.repeat(64));
    await page.click('nav button[data-view=settings]');
    await page.waitForSelector('#trialBox:not([hidden])');
    assert(await page.locator('#trialGo').isVisible(), 'a different phone still gets its own trial');
    await ctx.close();
  }


  // ------------------------------------------- licenses survive full storage and clean-ups
  {
    await (await realFetch('http://127.0.0.1:4185/admin/codes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ownerToken: OWNER, plan: 'business', days: 30, code: 'KEEP-ME', maxUses: 50 }) })).json();
    const { ctx, page } = await web();
    await page.click('nav button[data-view=settings]');
    assert(await page.locator('#token').count() === 1 && !(await page.locator('#token').isVisible()), 'no owner access field in public Settings');
    assert(!(await page.locator('[data-g=endpoint]').isVisible()), 'no build service URL in public Settings');
    // Fill the site's storage the way big project icons do.
    const filled = await page.evaluate(() => { const big = 'x'.repeat(400000); let i = 0; try { for (; i < 60; i++) localStorage.setItem('filler-' + i, big); } catch {} return i; });
    assert(filled > 3 && filled < 60, 'storage is full (' + filled + ' chunks)');
    await page.fill('#licKey', 'KEEP-ME');
    await page.click('#licSave');
    await page.waitForFunction(() => document.querySelector('#planChip').textContent === 'Business');
    const status = await page.locator('#licStatus').textContent();
    assert(/active until .*\(3\d days left\)|\(30 days left\)/.test(status), 'Settings shows the end date and days left: ' + status);
    await page.reload(); await page.waitForTimeout(500);
    assert((await page.locator('#planChip').textContent()) === 'Business', 'the code is remembered after closing, even with full storage');
    const exp1 = await page.evaluate(() => LIC.exp);
    await page.evaluate(() => localStorage.clear());
    await page.reload(); await page.waitForTimeout(800);
    assert((await page.locator('#planChip').textContent()) === 'Business', 'the code is remembered even after site storage is cleared');
    assert((await page.evaluate(() => LIC.exp)) === exp1, 'the end date stays the same; it never restarts');
    await page.click('nav button[data-view=create]');
    await page.waitForTimeout(100);
    await ctx.close();
  }
  {
    const { ctx, page } = await web();
    // A fresh browser: Free, so the preview shows the made-with mark.
    assert((await page.locator('#planChip').textContent()) === 'Free', 'a new browser starts on Free');
    assert(!(await page.locator('#wmark').evaluate(e => e.hidden)), 'Free: the preview shows the "made with instApped" mark');
    const adText = await page.locator('.ad strong').textContent();
    assert(adText === 'Publish on Google Play', 'with no saved ad, the built-in ad shows');
    assert(await page.locator('.ad img.ad-ico').count() === 1, 'the banner shows the instApped icon');
    await ctx.close();
  }

  // ------------------------------------- promo codes: one box in Settings, and a way to premium in Plans
  {
    await (await realFetch('http://127.0.0.1:4185/admin/codes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ownerToken: OWNER, plan: 'pro', days: 14, code: 'PLANS-PROMO', maxUses: 5 }) })).json();
    const { ctx, page } = await web();
    await page.click('nav button[data-view=settings]');
    assert(await page.locator('#codeIn').count() === 0, 'Settings has a single box, not separate key and code fields');
    assert(await page.locator('#licKey').isVisible() && /promo code/i.test(await page.locator('#licKey').evaluate(e => e.closest('label').textContent)), 'the one box is for a promo code or license key');
    assert(await page.locator('#licManage').isHidden(), 'no license to manage on a Free plan');
    await page.evaluate(() => openPlans());
    await page.waitForSelector('#plansDlg[open]');
    assert(await page.locator('#promoBox').isVisible(), 'Plans lists a promo code as a way to unlock premium');
    await page.fill('#promoIn', 'plans-promo');
    await page.click('#promoGo');
    await page.waitForFunction(() => document.querySelector('#planChip').textContent === 'Pro');
    assert(!(await page.locator('#plansDlg').evaluate(d => d.open)), 'the Plans pop-up closes once the code works');
    assert(/active until/.test(await page.locator('#licStatus').textContent()), 'a promo code from Plans unlocks Pro with an end date');
    assert(await page.locator('#licManage').isVisible(), 'the license can now be managed (copy or remove)');
    await page.evaluate(() => { document.querySelector('#licKey').value = 'NOT-A-CODE'; });
    await page.click('#licSave');
    await page.waitForTimeout(300);
    assert(/isn't valid/.test(await page.locator('#toast').textContent()), 'a wrong code in Settings says so');
    await ctx.close();
  }

  // ------------------------------------------------------ phones held sideways
  for (const [w, h] of [[800, 360], [915, 412], [360, 780]]) {
    const { ctx, page } = await phone('c'.repeat(64), { width: w, height: h });
    const fit = await page.evaluate(() => {
      const nav = document.querySelector('nav').getBoundingClientRect();
      const foot = document.querySelector('#v-create .foot');
      const fr = foot ? foot.getBoundingClientRect() : { top: innerHeight };
      return { scroll: document.documentElement.scrollWidth <= innerWidth, nav: { w: nav.width, h: nav.height }, contentHeight: fr.top - document.querySelector('header').getBoundingClientRect().bottom };
    });
    assert(fit.scroll, `${w}×${h}: nothing is wider than the screen`);
    if (w > h) {
      assert(fit.nav.h >= h - 1 && fit.nav.w < 120, `${w}×${h}: the tab bar becomes a side rail`);
      assert(fit.contentHeight > h * 0.55, `${w}×${h}: most of the height is left for the page (${Math.round(fit.contentHeight)}px)`);
    } else {
      assert(fit.nav.w >= w - 1, `${w}×${h}: the tab bar stays at the bottom in portrait`);
    }
    await ctx.close();
  }

  // --------------------------------------------------- owner: premium codes
  {
    const ctx = await browser.newContext({ viewport: { width: 1300, height: 950 } });
    const page = await ctx.newPage();
    watch(page, 'master');
    await page.goto('http://localhost:4185/master');
    await page.fill('input[name=token]', OWNER);
    await page.click('button[type=submit]');
    await page.waitForSelector('#planChip');
    await page.click('nav button[data-view=owner]');
    await page.selectOption('#cPlan', 'pro');
    await page.fill('#cDays', '14');
    await page.fill('#cQty', '3');
    await page.fill('#cUses', '2');
    await page.fill('#cBy', new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10));
    await page.fill('#cNote', 'Launch giveaway');
    await page.click('#cMake');
    await page.waitForSelector('#cOut:not([hidden])');
    const codes = (await page.locator('#cCodes').inputValue()).split('\n');
    assert(codes.length === 3 && codes.every(c => /^IA-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(c)), 'owner creates a batch of codes');
    assert(/14 days · 2 people each · redeem by/.test(await page.locator('#cMeta').textContent()), 'the batch shows length, uses and redeem-by date');
    await page.check('#cLife');
    await page.fill('#cQty', '1');
    await page.fill('#cCode', 'forever-pro');
    await page.fill('#cBy', '');
    await page.click('#cMake');
    await page.waitForFunction(() => document.querySelector('#cCodes').value === 'FOREVER-PRO');
    assert(/lifetime/.test(await page.locator('#cMeta').textContent()), 'owner creates a lifetime custom code');
    await page.click('#cLoad');
    await page.waitForSelector('#cList table');
    assert((await page.locator('#cList tr').count()) >= 5, 'all codes are listed');
    page.on('dialog', d => d.accept());
    await page.click('[data-coff="FOREVER-PRO"]');
    await page.waitForFunction(() => /Disabled/.test(document.querySelector('#cList').innerText));
    const dead = await (await realFetch('http://127.0.0.1:4185/license/redeem', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: 'FOREVER-PRO' }) })).json();
    assert(!dead.ok, 'a disabled code can\'t be redeemed');
    // Edit a code.
    await page.click('[data-cedit="FOREVER-PRO"]');
    await page.waitForFunction(() => document.querySelector('#codeDlg').open);
    await page.fill('#ceUses', '7');
    await page.check('#ceOn');
    await page.click('#ceSave');
    await page.waitForFunction(() => /0 \/ 7/.test(document.querySelector('#cList').innerText));
    assert(true, 'owner edits a code (more people, turned back on)');
    // Banner ad: publish from master, see it on the website.
    await page.waitForFunction(() => /built-in|Live ad|isn't set up/.test(document.querySelector('#aeMeta').textContent));
    assert((await page.locator('#aeTitle').inputValue()) === 'Publish on Google Play', 'the ad editor loads the current ad');
    await page.fill('#aeLabel', 'Holiday deal');
    await page.fill('#aeTitle', 'Pro is 50% off this week');
    await page.fill('#aeCta', 'Get it');
    await page.click('#aeSave');
    await page.waitForFunction(() => /Published/.test(document.querySelector('#aeMeta').textContent));
    {
      const w = await web();
      await w.page.waitForFunction(() => document.querySelector('.ad strong')?.textContent === 'Pro is 50% off this week');
      assert((await w.page.locator('.ad-cta').textContent()) === 'Get it', 'the published ad shows on the website and app');
      await w.ctx.close();
    }
    await page.click('#aeReset');
    await page.waitForFunction(() => /No saved ad/.test(document.querySelector('#aeMeta').textContent));
    assert(true, 'owner can go back to the built-in ad');
    // Lifetime complimentary key.
    await page.selectOption('#oPlan', 'business');
    await page.check('#oLife');
    await page.click('#oIssue');
    await page.waitForFunction(() => /for life/.test(document.querySelector('#oMeta').textContent));
    assert(true, 'owner can issue a lifetime Business key');
    await page.click('#lLoad');
    await page.waitForSelector('#lList table');
    assert(/Free trial/.test(await page.locator('#lList').innerText()), 'free trials appear in the license list');
    await ctx.close();
  }

  assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  console.log(results.join('\n'));
} finally {
  await browser.close();
  api.close(); site.close();
}
