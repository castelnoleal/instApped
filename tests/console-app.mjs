// Browser test for the instApped Console (api.instapped.com/console).
// The real build-service worker serves the console and its /admin API, with an
// in-memory license store; the console HTML comes "from main" (this checkout).
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import worker from '../cloudflare-worker/worker.js';

const html = await readFile(resolve('console/index.html'), 'utf8');
const results = [];
const assert = (ok, msg) => { if (!ok) throw new Error('FAIL: ' + msg); results.push('PASS: ' + msg); };
const OWNER = 'console-owner-token';
const kv = new Map();
const env = {
  GITHUB_TOKEN: 'gh', GITHUB_OWNER: 'o', GITHUB_REPO: 'r', CASTEL_SIGNING_ACCESS_TOKEN: OWNER, LICENSE_SECRET: 'console-test-secret',
  LICENSES: {
    get: async (k) => kv.get(k) ?? null,
    put: async (k, v) => { kv.set(k, v); },
    delete: async (k) => { kv.delete(k); },
    list: async ({ prefix = '', limit = 1000 } = {}) => ({ keys: [...kv.keys()].filter((k) => k.startsWith(prefix)).slice(0, limit).map((name) => ({ name })), list_complete: true }),
  },
};

const realFetch = globalThis.fetch;
globalThis.fetch = async (url, opt = {}) => {
  url = String(url);
  if (url.includes('/contents/console/index.html')) return new Response(JSON.stringify({ content: Buffer.from(html).toString('base64') }), { status: 200 });
  if (url.startsWith('https://api.github.com')) {
    if (url.includes('/actions/workflows/build-app.yml/runs')) return new Response(JSON.stringify({ workflow_runs: [{ id: 7, html_url: 'https://github.com/o/r/actions/runs/7', status: 'completed', conclusion: 'success', created_at: new Date().toISOString(), head_branch: 'build-x' }] }), { status: 200 });
    if (/\/repos\/o\/r$/.test(url)) return new Response(JSON.stringify({ full_name: 'o/r', private: true, size: 10, default_branch: 'main', html_url: 'https://github.com/o/r' }), { status: 200 });
    return new Response('{}', { status: 200 });
  }
  return realFetch(url, opt);
};

const PORT = 4195;
const server = createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const r = await worker.fetch(new Request(`http://localhost:${PORT}` + req.url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) }), env);
  const headers = {};
  r.headers.forEach((v, k) => { headers[k] = v; });
  res.writeHead(r.status, headers);
  res.end(Buffer.from(await r.arrayBuffer()));
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

const browser = await chromium.launch({ headless: true });
const errors = [];
const shots = process.env.CONSOLE_SHOTS;
if (shots) await mkdir(shots, { recursive: true });
const snap = async (page, name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png`, fullPage: false }); };

try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/401|Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  const toast = async (text) => { await page.locator('#toast.on', { hasText: text }).waitFor({ timeout: 5000 }); };

  // Sign in
  await page.goto(`http://localhost:${PORT}/console`);
  assert(await page.locator('text=Owner access only').isVisible(), 'console asks the owner to sign in');
  assert((await page.title()).includes('instApped Console'), 'the sign-in page is titled instApped Console');
  await page.fill('input[name=token]', OWNER);
  await page.click('button[type=submit]');
  await page.waitForURL(/\/console$/);
  await page.locator('h1', { hasText: 'instApped Console' }).waitFor();
  assert(await page.locator('.top img').evaluate((i) => i.complete && i.naturalWidth > 0), 'the official logo shows in the header');
  await page.locator('#svcPill', { hasText: 'Builds running' }).waitFor();
  assert(true, 'home loads stats and shows builds running');
  await snap(page, '1-home');

  // Codes: 30-day Pro, 3 codes, 2 people each
  await page.click('#tabs [data-tab=codes]');
  await page.locator('#cList .empty').waitFor();
  await page.click('#cDays [data-v="30"]');
  await page.fill('#cQty', '3');
  await page.fill('#cUses', '2');
  await page.fill('#cNote', 'Giveaway');
  await page.click('#cGo');
  await toast('Codes created');
  assert(await page.locator('#cOut .code').count() === 3, 'three codes are created at once');
  assert(await page.locator('#cList .item').count() === 3, 'new codes appear in the list');
  const stored = [...kv.entries()].filter(([k]) => k.startsWith('code:')).map(([, v]) => JSON.parse(v));
  assert(stored.length === 3 && stored.every((c) => c.plan === 'pro' && c.days === 30 && c.maxUses === 2 && c.note === 'Giveaway'), 'codes are saved with plan, days, uses and note');

  // Custom lifetime Business code
  await page.click('#cPlan [data-v=business]');
  await page.click('#cDays [data-v=life]');
  await page.fill('#cCode', 'vip-friends');
  await page.click('#cGo');
  await toast('Codes created');
  const vip = JSON.parse(kv.get('code:VIP-FRIENDS'));
  assert(vip.plan === 'business' && vip.days === 0, 'a custom lifetime Business code is created');
  await snap(page, '2-codes');

  // Custom number of days
  await page.click('#cPlan [data-v=pro]');
  await page.click('#cDays [data-v=custom]');
  assert(await page.locator('#cCustomWrap').isVisible(), 'custom shows a days field');
  await page.fill('#cCustom', '45');
  await page.fill('#cCode', 'DAYS45');
  await page.click('#cGo');
  await toast('Codes created');
  assert(JSON.parse(kv.get('code:DAYS45')).days === 45, 'a custom-length code is created');

  // Search, edit, disable, enable
  await page.fill('#cSearch', 'vip');
  assert(await page.locator('#cList .item').count() === 1, 'search finds a code');
  await page.click('#cList [data-c=edit]');
  await page.locator('#dCode[open]').waitFor();
  await page.uncheck('#eLife');
  await page.fill('#eDays', '14');
  await page.fill('#eUses', '5');
  await page.click('#eSave');
  await toast('Code updated');
  const vip2 = JSON.parse(kv.get('code:VIP-FRIENDS'));
  assert(vip2.days === 14 && vip2.maxUses === 5, 'editing changes days and people per code');
  await page.click('#cList [data-c=disable]');
  await page.locator('#dAsk[open]').waitFor();
  await page.click('#askYes');
  await toast('Code disabled');
  assert(JSON.parse(kv.get('code:VIP-FRIENDS')).disabled === true, 'disabling a code saves it');
  await page.click('#cList [data-c=enable]');
  await toast('Code turned on');
  assert(JSON.parse(kv.get('code:VIP-FRIENDS')).disabled === false, 'a disabled code can be turned on again');
  await page.fill('#cSearch', '');
  await page.click('#cFilter [data-v=disabled]');
  assert(await page.locator('#cList .empty').isVisible(), 'the Disabled filter shows no codes when none are disabled');
  await page.click('#cFilter [data-v=all]');
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#cCsv')]);
  assert(/instapped-codes-.*\.csv$/.test(download.suggestedFilename()), 'codes export to CSV');

  // Copy a share message
  await page.click('#cList .item:first-child [data-c=copy]');
  await toast('Code copied');
  assert(true, 'a code can be copied');

  // Keys: issue a complimentary Pro key, then revoke it
  await page.click('#tabs [data-tab=keys]');
  await page.click('#kDays [data-v="90"]');
  await page.fill('#kNote', 'Tester');
  await page.click('#kGo');
  await toast('Key created');
  assert((await page.locator('#kOut .mono').textContent()).startsWith('IAL1.'), 'a license key is created');
  await page.click('#kPlan [data-v=app]');
  assert(await page.locator('#kPkgWrap').isVisible() && !(await page.locator('#kDaysWrap').isVisible()), 'App Pass asks for the package instead of days');
  await page.fill('#kPkg', 'com.example.shop');
  await page.click('#kGo');
  await page.locator('#kOut', { hasText: 'com.example.shop' }).waitFor({ timeout: 5000 });
  assert((await page.locator('#kOut').textContent()).includes('App Pass'), 'an App Pass key names its app');
  await page.locator('#kList [data-k=revoke]').first().waitFor();
  assert(await page.locator('#kList .item').count() === 2, 'given keys are listed');
  await page.locator('#kList [data-k=revoke]').first().click();
  await page.click('#askYes');
  await toast('License revoked');
  assert([...kv.keys()].some((k) => k.startsWith('revoked:comp:')), 'a key is revoked');
  await snap(page, '3-keys');

  // Announcements: create a promo banner for free users on the website
  await page.click('#tabs [data-tab=ann]');
  await page.locator('#aList .empty').waitFor();
  await page.click('section[data-tab=ann] [data-act=newAnn]');
  await page.locator('#dAnn[open]').waitFor();
  await page.fill('#anTitle', 'Holiday sale');
  await page.fill('#anBody', '30% off Pro this week.');
  await page.click('#anTone [data-v=promo]');
  await page.click('#anAud [data-v=free]');
  await page.click('#anWhere [data-v=play]');
  await page.fill('#anCtaU', 'https://instapped.com');
  assert((await page.locator('#anPrev').getAttribute('class')).includes('tone-promo') && (await page.locator('#anPrev b').textContent()) === 'Holiday sale', 'the preview follows the editor');
  await snap(page, '4-announcement-editor');
  await page.click('#anSave');
  await toast('Announcement published');
  const ann = JSON.parse(kv.get('config:announcements'))[0];
  assert(ann.title === 'Holiday sale' && ann.tone === 'promo' && ann.audience === 'free' && ann.where.join() === 'web' && ann.ctaLabel === 'Learn more', 'the announcement is saved with its targeting');
  await page.locator('#aList .pill', { hasText: 'Live' }).waitFor();
  assert(true, 'the announcement is listed as live');
  // Public endpoint shows it to free web users only
  const pub = await (await realFetch(`http://localhost:${PORT}/announcements?edition=web&plan=free`)).json();
  const pubPaid = await (await realFetch(`http://localhost:${PORT}/announcements?edition=web&plan=pro`)).json();
  assert(pub.announcements.length === 1 && pubPaid.announcements.length === 0, 'free web users get it, paid users do not');
  await page.click('#aList [data-a=toggle]');
  await toast('Turned off');
  assert(JSON.parse(kv.get('config:announcements'))[0].enabled === false, 'an announcement can be turned off');
  await page.click('#aList [data-a=edit]');
  await page.click('#anDel');
  await page.click('#askYes');
  await toast('Deleted');
  assert(JSON.parse(kv.get('config:announcements')).length === 0, 'an announcement can be deleted');

  // Service: pause builds
  await page.click('#tabs [data-tab=more]');
  await page.locator('#bList .item').first().waitFor();
  assert(await page.locator('#bList', { hasText: 'Built' }).isVisible(), 'recent builds load');
  await page.check('#svPause');
  await page.fill('#svMsg', 'Back in an hour.');
  await page.click('#svGo');
  await toast('Builds paused');
  assert(await page.locator('#svcPill', { hasText: 'Builds paused' }).isVisible(), 'the header shows builds paused');
  const b = await realFetch(`http://localhost:${PORT}/build`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' });
  const bj = await b.json();
  assert(b.status === 503 && bj.code === 'builds_paused' && bj.error === 'Back in an hour.', 'users get the pause message when building');

  // Banner ad
  await page.fill('#adTitle', 'Try instApped Pro');
  await page.fill('#adUrl', 'https://instapped.com');
  await page.click('#adGo');
  await toast('Banner saved');
  assert(JSON.parse(kv.get('config:ad')).title === 'Try instApped Pro', 'the banner ad is saved');
  await snap(page, '5-more');

  // App update notice for older app versions
  await page.click('#tabs [data-tab=ann]');
  await page.click('#uNew');
  await page.locator('#dUpd[open]').waitFor();
  assert((await page.locator('#uPkg').inputValue()) === 'com.instapped.app', 'the update notice starts with the instApped app');
  await page.fill('#uCode', '7');
  await page.fill('#uName', '1.2.0');
  await page.fill('#uMsg', 'New help center and faster builds.');
  await page.click('#uSave');
  await toast('Update notice saved');
  const feed = await (await realFetch(`http://localhost:${PORT}/app-update/com.instapped.app`)).json();
  assert(feed.versionCode === 7 && feed.versionName === '1.2.0', 'the app update feed reports the new version');
  await page.locator('#uList [data-u=toggle]').click();
  await toast('Turned off');
  assert((await (await realFetch(`http://localhost:${PORT}/app-update/com.instapped.app`)).json()).versionCode === 0, 'turning it off stops the notice');

  // Help center article
  await page.click('#hNew');
  await page.locator('#dArt[open]').waitFor();
  await page.fill('#hTitle', 'Connect a custom domain');
  await page.fill('#hBody', 'Point your domain to your host first.\n\n- Then rebuild your app.');
  await page.click('#hCat [data-v=guide]');
  await page.click('#hAud [data-v=premium]');
  await page.click('#hSave');
  await toast('Article added');
  const help = await (await realFetch(`http://localhost:${PORT}/help`)).json();
  assert(help.articles.length === 1 && help.articles[0].category === 'guide' && help.articles[0].audience === 'premium', 'the article reaches the help center');

  // Feedback inbox
  await realFetch(`http://localhost:${PORT}/feedback`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ kind: 'idea', message: 'Please add iOS builds too.', email: 'fan@example.com', context: { edition: 'web', appVersion: 'web' } }) });
  await page.click('#tabs [data-tab=home]');
  await page.locator('#fBadge:not([hidden])').waitFor({ timeout: 5000 });
  assert((await page.locator('#sFeedback').textContent()) === '1', 'home shows new feedback');
  await page.click('#tabs [data-tab=inbox]');
  await page.locator('#fList .item').first().waitFor();
  assert((await page.locator('#fList').textContent()).includes('Please add iOS builds too.'), 'the inbox shows the message');
  assert(await page.locator('#fList a[href^="mailto:fan@example.com"]').count() >= 1, 'with a way to reply by email');
  await page.click('#fList [data-f=done]');
  await page.locator('#fList .empty').waitFor();
  const reports = [...kv.entries()].filter(([k]) => k.startsWith('feedback:')).map(([, v]) => JSON.parse(v));
  assert(reports[0].status === 'done', 'reports can be marked done');

  // Home reflects it all; no horizontal scroll on a phone
  await page.click('#tabs [data-tab=home]');
  await page.locator('#pauseNote:not([hidden])').waitFor();
  assert((await page.locator('#sCodesTotal').textContent()) === '5', 'home counts the codes');
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nothing overflows the phone screen');

  // Sign out
  await page.goto(`http://localhost:${PORT}/console/logout`);
  await page.goto(`http://localhost:${PORT}/console`);
  assert(await page.locator('text=Owner access only').isVisible(), 'signing out locks the console');
  const r = await realFetch(`http://localhost:${PORT}/admin/codes`);
  assert(r.status === 401, 'the admin API refuses requests without the owner session');

  assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
} finally {
  await browser.close();
  server.close();
  console.log(results.join('\n'));
}
