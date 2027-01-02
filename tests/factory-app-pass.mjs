// Browser test for the one-time passes (App Pass and Launch Pass): a pass key the owner gives you,
// unlocking Pro features only for its package ID, and managing passes. No online checkout.
// The build service is mocked.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const html = await readFile(resolve('factory/index.html'), 'utf8');
const server = createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
  res.end(html);
});
await new Promise(r => server.listen(4176, '127.0.0.1', r));

const results = [];
const assert = (ok, msg) => { if (!ok) throw new Error('FAIL: ' + msg); results.push('PASS: ' + msg); };
const errors = [];
const state = { builds: [] };
const PASS_EXP = Date.UTC(2100, 0, 1);
const passKey = (pkg, plan = 'app', exp = PASS_EXP) => 'IAL1.' + Buffer.from(JSON.stringify({ v: 1, plan, exp, ref: 'cs_pass', pkg })).toString('base64url') + '.sig';
const LAUNCH_EXP = Date.now() + 8 * 86400000;
const PLANS = { ok: true, currency: 'PHP', plans: [
  { id: 'free', name: 'Free', tagline: 'Build and test.', features: ['Test APKs'], prices: { monthly: 0, annual: 0 } },
  { id: 'launch', name: 'Launch Pass', oneTime: true, tagline: 'Publish one app for a week.', features: ['Pro features for one app for 7 days'], prices: { once: 29900 } },
  { id: 'pro', name: 'Pro', tagline: 'Publish on Google Play.', features: ['Signed AAB'], prices: { monthly: 49900, annual: 499000 } },
  { id: 'app', name: 'App Pass', oneTime: true, tagline: 'Publish one app.', features: ['Pro features for one app, for good'], prices: { once: 149000 } },
  { id: 'business', name: 'Business', tagline: 'For companies.', features: ['Publishing kit'], prices: { monthly: 169000, annual: 1690000 } } ] };

async function api(route) {
  const req = route.request(), url = req.url(), body = req.postData() ? JSON.parse(req.postData()) : {};
  const json = (d, status = 200) => route.fulfill({ status, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: JSON.stringify(d) });
  if (url.endsWith('/plans')) return json(PLANS);
  if (url.endsWith('/license/verify')) {
    const key = String(body.key || '');
    if (!key.startsWith('IAL1.')) return json({ ok: true, valid: false, plan: 'free', reason: "That isn't an instApped license key." });
    const p = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString());
    if (p.exp < Date.now()) return json({ ok: true, valid: false, expired: true, plan: p.plan, exp: p.exp, pkg: p.pkg, reason: `The Launch Pass for ${p.pkg} has ended. Get an App Pass to keep updating this app.` });
    return json({ ok: true, valid: true, plan: p.plan, exp: p.exp, ...(p.pkg ? { pkg: p.pkg } : {}), name: p.plan === 'app' ? 'App Pass' : p.plan === 'launch' ? 'Launch Pass' : p.plan });
  }
  if (url.endsWith('/build') && req.method() === 'POST') {
    state.builds.push(body);
    return json({ ok: true, buildId: '11111111-2222-3333-4444-555555555555' });
  }
  if (url.includes('/build/')) return json({ status: 'success', buildApkUrl: 'x', buildAabUrl: 'y' });
  return json({ ok: true });
}

const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 1400, height: 950 } });
  await context.route('https://api.instapped.com/**', api);
  const page = await context.newPage();
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto('http://127.0.0.1:4176/?platform=android');
  await page.waitForTimeout(300);
  const plansOpen = () => page.locator('#plansDlg').evaluate(d => d.open);
  const chip = () => page.locator('#planChip').textContent();

  // Plans lists the passes with their prices, but there is no way to buy one online.
  await page.locator('.seg[data-k=stype] button[data-v=url]').click();
  await page.locator('[data-k=url]').fill('example.com');
  await page.locator('#steps button[data-i="1"]').click();
  await page.locator('[data-k=name]').fill('Shop App');
  await page.locator('[data-k=pkg]').fill('com.shop.app');
  await page.locator('[data-k=pkg]').dispatchEvent('change');
  await page.locator('#planChip').click();
  assert(await page.locator('.plan').count() === 5, 'five plans are shown, including the Launch Pass and App Pass');
  assert((await page.locator('.plan[data-plan=launch] .price').textContent()).includes('₱299') && (await page.locator('.plan[data-plan=app] .price').textContent()).includes('₱1,490'), 'the passes show their one-time prices');
  assert(await page.locator('[data-buy]').count() === 0 && /coming soon/i.test(await page.locator('.plan[data-plan=app]').textContent()) && await page.locator('.plan[data-plan=app] [data-getcode]').count() === 1, 'passes say Google Play is coming soon and offer a promo code');
  assert(JSON.stringify(await page.locator('.plan').evaluateAll(n => n.map(x => x.dataset.plan))) === JSON.stringify(['free','launch','pro','app','business']), 'plans are in order: Free, Launch Pass, Pro, App Pass, Business');
  await page.locator('#plansClose').click();

  // Signing is gated and points at a promo code or license key.
  await page.locator('#steps button[data-i="6"]').click();
  await page.locator('.row:has([data-k=sign])').click();
  assert(await plansOpen(), 'signing on Free opens the Plans pop-up');
  const why = await page.locator('#plansWhy').textContent();
  assert(why.includes('promo code or license key') && !/pay once|pass/i.test(why), 'the pop-up points to a promo code or license key, not a purchase');
  await page.locator('#plansClose').click();

  // The owner gives an App Pass key; pasting it into the one code box unlocks this app.
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.locator('#licKey').fill(passKey('com.shop.app'));
  await page.locator('#licSave').click();
  await page.waitForTimeout(400);
  assert((await page.locator('#passList').textContent()).includes('com.shop.app · App Pass'), 'a pasted App Pass key is added for its app');
  assert((await page.locator('#licKey').inputValue()) === '', 'and the box is cleared');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  assert((await chip()) === 'App Pass', 'the plan badge shows App Pass for this app');
  assert(await page.locator('#ad-slot').isHidden(), 'no ads while working on the passed app');

  // Pro options work for this app, and the build sends the pass.
  await page.locator('#steps button[data-i="6"]').click();
  await page.locator('.row:has([data-k=sign])').click();
  assert(await page.locator('[data-k=sign]').isChecked(), 'signing can be turned on for the passed app');
  await page.locator('#buildBtn').click();
  await page.waitForTimeout(6500);
  const last = state.builds.at(-1);
  assert(last && last.licenseKey === passKey('com.shop.app') && last.packageName === 'com.shop.app' && last.signing === true, 'the build sends the App Pass key');

  // A different app is back on Free.
  await page.locator('#steps button[data-i="1"]').click();
  await page.locator('[data-k=pkg]').fill('com.other.app');
  await page.locator('[data-k=pkg]').dispatchEvent('change');
  await page.waitForTimeout(100);
  assert((await chip()) === 'Free', 'another package ID is on Free');
  await page.locator('[data-k=pkg]').fill('com.shop.app');
  await page.locator('[data-k=pkg]').dispatchEvent('change');
  await page.waitForTimeout(100);
  assert((await chip()) === 'App Pass', 'switching back restores the pass');

  // Settings lists passes; a pasted pass key is added as a pass, not a subscription.
  await page.reload();
  await page.waitForTimeout(400);
  assert((await chip()) === 'App Pass', 'the pass persists after reload');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  assert((await page.locator('#passList').textContent()).includes('com.shop.app · App Pass'), 'Settings lists the App Pass');
  assert((await page.locator('#licStatus').textContent()).includes('com.shop.app'), 'the plan status names the passed app');
  await page.locator('#licKey').fill(passKey('com.gift.app'));
  await page.locator('#licSave').click();
  await page.waitForTimeout(300);
  assert((await page.locator('#passList').textContent()).includes('com.gift.app'), 'a pasted App Pass key is added to the passes');
  assert((await page.locator('#licKey').inputValue()) === '', 'and is not kept as the subscription license');
  page.once('dialog', d => d.accept());
  await page.locator('#passList [data-pdel]').first().click();
  await page.waitForTimeout(200);
  assert(!(await page.locator('#passList').textContent()).includes('com.gift.app'), 'a pass can be removed from the device');

  // Launch Pass key from the owner: Pro features for one app for a few days.
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await page.locator('#steps button[data-i="1"]').click();
  await page.locator('[data-k=pkg]').fill('com.cheap.app');
  await page.locator('[data-k=pkg]').dispatchEvent('change');
  await page.waitForTimeout(100);
  assert((await chip()) === 'Free', 'a new app starts on Free');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.locator('#licKey').fill(passKey('com.cheap.app', 'launch', LAUNCH_EXP));
  await page.locator('#licSave').click();
  await page.waitForTimeout(400);
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  assert((await chip()) === 'Launch Pass', 'the badge shows Launch Pass for this app');
  await page.locator('#steps button[data-i="6"]').click();
  if (await page.locator('[data-k=sign]').isChecked()) await page.locator('.row:has([data-k=sign])').click();
  await page.locator('.row:has([data-k=sign])').click();
  assert(await page.locator('[data-k=sign]').isChecked() && !(await plansOpen()), 'signing works with a Launch Pass');
  await page.locator('#buildBtn').click();
  await page.waitForTimeout(6500);
  assert(state.builds.at(-1).licenseKey === passKey('com.cheap.app', 'launch', LAUNCH_EXP), 'the build sends the Launch Pass key');

  // An ended Launch Pass no longer unlocks anything.
  await page.evaluate(() => { const k = 'instapped.passes'; const v = JSON.parse(localStorage.getItem(k)); v.find(x => x.pkg === 'com.cheap.app').exp = Date.now() - 1000; localStorage.setItem(k, JSON.stringify(v)); });
  await page.reload();
  await page.waitForTimeout(400);
  assert((await chip()) === 'Free', 'an ended Launch Pass falls back to Free');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  assert((await page.locator('#passList').textContent()).includes('com.cheap.app · Launch Pass (ended)'), 'Settings shows the Launch Pass has ended');
  await page.locator('#licKey').fill(passKey('com.old.app', 'launch', Date.now() - 1000));
  await page.locator('#licSave').click();
  await page.waitForTimeout(300);
  assert((await page.locator('#toast').textContent()).includes('has ended'), 'pasting an ended Launch Pass explains it has ended');

  if (errors.length) throw new Error('Browser errors:\n' + errors.join('\n'));
  results.push('PASS: no browser errors');
  console.log(results.join('\n'));
  console.log(`\n${results.length} pass checks passed.`);
} finally {
  await browser.close();
  await new Promise(r => server.close(r));
}
