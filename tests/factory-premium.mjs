// Browser test for plans, promo codes, licenses, premium gating and the
// Business publishing kit. The build service is mocked. There is no online checkout.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const html = await readFile(resolve('factory/index.html'), 'utf8');
const server = createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
  res.end(html);
});
await new Promise(r => server.listen(4174, '127.0.0.1', r));

const results = [];
const assert = (ok, msg) => { if (!ok) throw new Error('FAIL: ' + msg); results.push('PASS: ' + msg); };
const errors = [];
const state = { claims: 0, builds: [] };
const licenseFor = plan => 'IAL1.' + Buffer.from(JSON.stringify({ v: 1, plan, exp: Date.now() + 34 * 86400000, ref: 'cs_t1' })).toString('base64url') + '.sig';
const PLANS = { ok: true, currency: 'PHP', plans: [
  { id: 'free', name: 'Free', tagline: 'Build and test.', features: ['Test APKs'], prices: { monthly: 0, annual: 0 } },
  { id: 'pro', name: 'Pro', tagline: 'Publish on Google Play.', features: ['Signed AAB'], prices: { monthly: 49900, annual: 499000 } },
  { id: 'business', name: 'Business', tagline: 'For companies.', features: ['Publishing kit'], prices: { monthly: 169000, annual: 1690000 } } ] };

async function api(route) {
  const req = route.request(), url = req.url(), body = req.postData() ? JSON.parse(req.postData()) : {};
  const json = (d, status = 200) => route.fulfill({ status, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' }, body: JSON.stringify(d) });
  if (url.endsWith('/plans')) return json(state.local ? { ...PLANS, local: state.local } : PLANS);
  if (url.endsWith('/license/redeem')) { state.redeem = body; return json({ ok: true, key: licenseFor('business'), plan: 'business', name: 'Business', exp: Date.now() + 34 * 86400000, lifetime: false }); }
  if (/\/(checkout|license\/claim|license\/recover)$/.test(url)) { state.paymentCalls = (state.paymentCalls || 0) + 1; return json({ ok: false }, 404); }
  if (url.endsWith('/license/verify')) {
    const key = String(body.key || '');
    if (!key.startsWith('IAL1.')) return json({ ok: true, valid: false, plan: 'free', reason: "That isn't an instApped license key." });
    const p = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString());
    return json({ ok: true, valid: true, plan: p.plan, exp: p.exp });
  }
  if (url.endsWith('/build') && req.method() === 'POST') {
    state.builds.push(body);
    if (body.signing && !body.licenseKey) return json({ ok: false, code: 'upgrade_required', error: 'Signed Play-ready AAB needs instApped Pro.' }, 402);
    return json({ ok: true, buildId: '11111111-2222-3333-4444-555555555555' });
  }
  if (url.includes('/build/')) return json({ status: 'success', buildApkUrl: 'x', buildAabUrl: 'y' });
  return json({ ok: true });
}

const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1400, height: 950 } });
  await context.route('https://api.instapped.com/**', api);
  const page = await context.newPage();
  await page.clock.install();
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto('http://127.0.0.1:4174/?platform=android');
  await page.waitForTimeout(300);
  assert((await page.locator('#planChip').textContent()) === 'Free', 'new visitors are on the Free plan');
  assert((await page.locator('#ad-slot').textContent()).includes('See plans'), 'free users see the Pro house ad');
  await page.click('#ad-slot .ad-x');
  assert(await page.locator('#ad-slot').isHidden(), 'closing hides the banner');
  assert(await page.evaluate(() => localStorage.getItem('instapped.ad.dismissed') === null), 'closing is not remembered');
  await page.clock.fastForward('03:05');
  await page.waitForTimeout(200);
  assert(await page.locator('#ad-slot').isVisible(), 'the banner comes back after 3 minutes');
  await page.click('#ad-slot .ad-x');
  await page.reload(); await page.waitForTimeout(300);
  assert(await page.locator('#ad-slot').isVisible(), 'the banner is back on every refresh');

  // Free plan: premium options open the upgrade prompt and stay off.
  await page.locator('.seg[data-k=stype] button[data-v=url]').click();
  await page.locator('[data-k=url]').fill('example.com');
  await page.locator('#steps button[data-i="1"]').click();
  await page.locator('[data-k=name]').fill('Shop App');
  await page.locator('#steps button[data-i="6"]').click();
  const plansOpen = () => page.locator('#plansDlg').evaluate(d => d.open);
  await page.locator('.row:has([data-k=sign])').click();
  assert(await plansOpen(), 'signing on the Free plan opens the Plans pop-up');
  assert((await page.locator('#plansWhy').textContent()).startsWith('Signed Play-ready AAB is part of instApped Pro'), 'the pop-up says which plan the feature needs');
  assert(await page.locator('.plan.need[data-plan=pro]').count() === 1, 'the needed plan is highlighted');
  assert(!(await page.locator('[data-k=sign]').isChecked()), 'signing stays off on the Free plan');
  await page.locator('#plansClose').click();
  assert(!(await plansOpen()), 'Close dismisses the Plans pop-up');
  await page.locator('#steps button[data-i="2"]').click();
  await page.locator('.seg[data-k=splash] button[data-v=art]').click();
  assert((await page.locator('#plansWhy').textContent()).startsWith('Splash art'), 'splash art is gated');
  await page.keyboard.press('Escape');
  assert(!(await plansOpen()), 'Escape dismisses the Plans pop-up');
  await page.locator('[data-k=theme]').fill('#FF0000');
  assert((await page.locator('[data-k=theme]').inputValue()) === '#080B14', 'custom colours are reverted on the Free plan');
  await page.locator('#plansClose').click();

  // Plans and checkout.
  assert(await page.locator('nav button', { hasText: 'Plans' }).count() === 0, 'Plans is not a separate menu item');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  assert(await page.locator('#v-settings #plansEntry').isVisible() && !(await page.locator('#v-settings .plan').count()), 'Settings shows a Plans entry, not the plans themselves');
  await page.locator('#plansOpen').click();
  assert(await plansOpen() && await page.locator('#plansWhy').isHidden(), 'View plans in Settings opens the pop-up');
  await page.locator('#plansClose').click();
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await page.locator('#planChip').click();
  assert(await plansOpen() && await page.locator('#v-create').isVisible(), 'the plan chip opens the pop-up over the current page');
  assert(await page.locator('.plan').count() === 3, 'three plans are shown');
  const plansText = await page.locator('#plansDlg').innerText();
  assert(/₱499/.test(plansText) && /₱1,690/.test(plansText), 'Plans shows the peso prices');
  assert(!/PayMongo|GCash|Maya|Already paid|Recover license/i.test(plansText), 'Plans has no PayMongo or recovery box');
  assert(await page.locator('[data-buy]').count() === 0 && await page.locator('#recBtn').count() === 0 && await page.locator('#buyEmail').count() === 0, 'there are no buy buttons, receipt email or recover box');
  assert(await page.locator('#billSeg').isVisible(), 'the monthly/yearly switch is shown');
  await page.locator('#billSeg button[data-v=annual]').click();
  assert((await page.locator('.plan[data-plan=pro] .price').textContent()).includes('₱4,990'), 'yearly prices show in pesos');
  await page.locator('#billSeg button[data-v=monthly]').click();
  assert(await page.locator('#promoBox').isVisible() && /google play/i.test(await page.locator('#webWays').textContent()), 'Plans offers a promo code and says Google Play is coming soon');
  await page.locator('.plan[data-plan=business] [data-getcode]').click();
  await page.waitForTimeout(400);
  assert(await page.evaluate(() => document.activeElement && document.activeElement.id) === 'promoIn', 'the paid plan button takes you to the promo code box');
  await page.fill('#promoIn', 'biz-promo');
  await page.locator('#promoGo').click();
  await page.waitForFunction(() => document.querySelector('#planChip').textContent === 'Business', null, { timeout: 15000 });
  assert(state.redeem && state.redeem.code === 'biz-promo', 'the promo code is sent to be redeemed');
  assert(!(await plansOpen()), 'the Plans pop-up closes when the code works');
  assert(!state.paymentCalls, 'no checkout, claim or recover request is ever made');
  assert(await page.locator('#ad-slot').isHidden(), 'paid plans see no ads');

  // Local currency: the build service says this visitor is in the US, so prices are converted.
  state.local = { country: 'US', currency: 'USD', rate: 0.0172, asOf: new Date().toISOString() };
  const ctx2 = await browser.newContext({ viewport: { width: 412, height: 900 }, locale: 'en-US' });
  await ctx2.route('https://api.instapped.com/**', api);
  const p2 = await ctx2.newPage();
  await p2.goto('http://127.0.0.1:4174/?platform=android');
  await p2.waitForTimeout(500);
  await p2.locator('#planChip').click();
  await p2.waitForFunction(() => /≈/.test(document.querySelector('#planCards').textContent));
  const proPrice = await p2.locator('.plan[data-plan=pro] .price').textContent();
  assert(proPrice.includes('≈ $8.58') && proPrice.includes('₱499') && proPrice.includes('/month'), 'a US visitor sees Pro in dollars with the peso price beside it');
  await p2.locator('#billSeg button[data-v=annual]').click();
  assert((await p2.locator('.plan[data-plan=business] .price').textContent()).includes('≈ $291'), 'yearly prices convert too');
  assert(/USD as an estimate/.test(await p2.locator('#plansNote').textContent()), 'the page says the prices are an estimate in the local currency');
  await ctx2.close();
  state.local = null;

  // Paid: premium options and the publishing kit work.
  await page.locator('#steps button[data-i="6"]').click();
  await page.locator('.row:has([data-k=sign])').click();
  assert(await page.locator('[data-k=sign]').isChecked(), 'signing can be turned on with a paid plan');
  assert(await page.locator('#kitBody').isVisible(), 'the publishing kit is unlocked on Business');
  await page.locator('[data-k=shortDesc]').fill('The fastest way to shop local deals');
  await page.locator('[data-k=fullDesc]').fill('Shop App helps you find deals near you. '.repeat(4));
  await page.locator('[data-k=devEmail]').fill('support@shop.test');
  await page.locator('[data-k=cat]').selectOption('Shopping');
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#kitZip').click()]);
  const zip = await readFile(await download.path());
  assert(zip.readUInt32LE(0) === 0x04034b50 && zip.includes(Buffer.from('privacy-policy.html')) && zip.includes(Buffer.from('store/feature-graphic-1024x500.png')), 'the publishing kit downloads as a ZIP with the policy and graphics');
  await page.locator('#buildBtn').click();
  await page.waitForTimeout(6500);
  const last = state.builds.at(-1);
  assert(last && last.licenseKey && last.signing === true, 'builds send the license key');

  // License survives a reload and shows in Settings.
  await page.reload();
  await page.waitForTimeout(400);
  assert((await page.locator('#planChip').textContent()) === 'Business', 'the license persists after reload');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  assert((await page.locator('#licStatus').textContent()).includes('Business'), 'Settings shows the active plan');

  if (errors.length) throw new Error('Browser errors:\n' + errors.join('\n'));
  results.push('PASS: no browser errors');
  console.log(results.join('\n'));
} finally {
  await browser.close();
  await new Promise(r => server.close(r));
}
