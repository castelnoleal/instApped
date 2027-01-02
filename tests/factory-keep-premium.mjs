// Browser test: premium from a promo code stays put (refresh, the HTML app
// edition replacing the website app, and restore by phone after a reinstall),
// and the Play app shows prices even before Google Play subscriptions exist.
// The real build-service worker answers https://api.instapped.com.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import worker from '../cloudflare-worker/worker.js';
import { createCodes, redeemCode } from '../cloudflare-worker/codes.js';

const site = await readFile(resolve('factory/index.html'), 'utf8');
execFileSync('node', ['scripts/build-app-html.mjs', 'play-billing', '/tmp/instapped-app-test.html']);
const bundle = await readFile('/tmp/instapped-app-test.html', 'utf8');
const results = [];
const assert = (ok, msg) => { if (!ok) throw new Error('FAIL: ' + msg); results.push('PASS: ' + msg); };
const kv = new Map();
const env = {
  GITHUB_TOKEN: 'gh', GITHUB_OWNER: 'o', GITHUB_REPO: 'r', CASTEL_SIGNING_ACCESS_TOKEN: 'owner', LICENSE_SECRET: 'keep-test-secret',
  LICENSES: {
    get: async (k) => kv.get(k) ?? null, put: async (k, v) => { kv.set(k, String(v)); }, delete: async (k) => { kv.delete(k); },
    list: async ({ prefix = '', limit = 1000 } = {}) => ({ keys: [...kv.keys()].filter((k) => k.startsWith(prefix)).slice(0, limit).map((name) => ({ name })), list_complete: true }),
  },
};
let serve = site;
const server = createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(serve); });
await new Promise((r) => server.listen(4198, '127.0.0.1', r));
const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
const errors = [];
async function route(ctx) {
  await ctx.route('https://api.instapped.com/**', async (rt) => {
    const q = rt.request();
    const r = await worker.fetch(new Request(q.url(), { method: q.method(), headers: q.headers(), body: q.postDataBuffer() || undefined }), env);
    const h = {}; r.headers.forEach((v, k) => { h[k] = v; }); h['access-control-allow-origin'] = '*';
    rt.fulfill({ status: r.status, headers: h, body: Buffer.from(await r.arrayBuffer()) });
  });
}
// Errors from the uploaded app inside the sandboxed preview frame aren't the factory's.
const watch = (page) => { page.on('pageerror', (e) => { if (!/sandboxed/.test(e.message)) errors.push('pageerror: ' + e.message); }); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); }); };
const chip = (page) => page.locator('#planChip').textContent();

try {
  const [code] = (await createCodes(env, { plan: 'pro', days: 30, quantity: 1, maxUses: 10 })).codes;

  // ---------- website: redeem, refresh, then the HTML app edition at the same address
  const ctx = await browser.newContext({ viewport: { width: 412, height: 880 }, isMobile: true, hasTouch: true });
  await route(ctx);
  const page = await ctx.newPage(); watch(page);
  await page.goto('http://127.0.0.1:4198/?platform=android');
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.locator('#licKey').fill(code.code);
  await page.locator('#licSave').click();
  await page.locator('#planChip', { hasText: 'Pro' }).waitFor({ timeout: 5000 });
  assert(true, 'a promo code unlocks Pro');
  await page.reload();
  await page.waitForTimeout(900);
  assert((await chip(page)) === 'Pro', 'Pro stays after refreshing');
  serve = bundle; // the app updates to the HTML edition served at the same address
  await page.reload();
  await page.waitForTimeout(900);
  assert(await page.evaluate(() => EDITION) === 'play-billing', 'the HTML app edition is running');
  assert((await chip(page)) === 'Pro', 'Pro stays after updating to the HTML app edition at the same address');

  // ---------- the Play app shows prices before Google Play subscriptions exist
  await page.locator('#plansOpen').click().catch(() => {});
  await page.evaluate(() => openPlans());
  await page.locator('#plansDlg[open]').waitFor({ timeout: 3000 });
  const prices = await page.locator('#planCards .price').allTextContents();
  assert(prices.some((p) => /₱|PHP|≈/.test(p)) && !prices.some((p) => p.trim().startsWith('—')), 'the Play app shows plan prices (' + prices.slice(0, 3).join(' | ') + ')');
  await page.click('#plansClose');
  await ctx.close();

  // ---------- restore by phone after a reinstall (empty storage)
  const phone = 'a'.repeat(64);
  const [code2] = (await createCodes(env, { plan: 'business', days: 60, quantity: 1, maxUses: 10 })).codes;
  const redeemed = await redeemCode(env, { code: code2.code, device: phone });
  const fresh = await browser.newContext({ viewport: { width: 412, height: 880 }, isMobile: true, hasTouch: true });
  await fresh.addInitScript(`window.CastelTrust={id:cb=>setTimeout(()=>window[cb]({id:"${phone}"}),20)};`);
  await route(fresh);
  const p2 = await fresh.newPage(); watch(p2);
  await p2.goto('http://127.0.0.1:4198/?platform=android');
  await p2.locator('#planChip', { hasText: 'Business' }).waitFor({ timeout: 8000 });
  assert(true, 'a reinstalled app gets its promo-code plan back from the phone');
  assert((await p2.evaluate(() => LIC.exp)) === redeemed.exp, 'with the same end date');
  assert((await p2.locator('#toast').textContent()).includes('Welcome back'), 'and says so');

  // ---------- uploading the HTML app edition keeps the website app's data
  await p2.getByRole('button', { name: 'Create', exact: true }).click();
  await p2.locator('#srcFile').setInputFiles({ name: 'instapped-app.html', mimeType: 'text/html', buffer: Buffer.from(bundle) });
  await p2.waitForTimeout(600);
  assert((await p2.locator('[data-k=ldomain]').inputValue()) === 'create.instapped.com', 'uploading instApped\'s HTML edition keeps the data of create.instapped.com');
  assert((await p2.evaluate(() => S.deep)) === 'instapped', 'and the app it builds opens apps sent from the Create an App builder');
  await fresh.close();

  assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
} finally {
  await browser.close();
  server.close();
  console.log(results.join('\n'));
}
