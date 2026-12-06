// Browser test: announcements and the builds-paused notice, posted from the
// instApped Console, show inside the factory (website and Play app).
// The real build-service worker answers https://api.instapped.com with an in-memory store.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import worker from '../cloudflare-worker/worker.js';
import { saveAnnouncement, setService } from '../cloudflare-worker/announcements.js';

const html = await readFile(resolve('factory/index.html'), 'utf8');
const results = [];
const assert = (ok, msg) => { if (!ok) throw new Error('FAIL: ' + msg); results.push('PASS: ' + msg); };
const kv = new Map();
const env = {
  GITHUB_TOKEN: 'gh', GITHUB_OWNER: 'o', GITHUB_REPO: 'r', CASTEL_SIGNING_ACCESS_TOKEN: 'owner', LICENSE_SECRET: 'news-test-secret',
  LICENSES: {
    get: async (k) => kv.get(k) ?? null, put: async (k, v) => { kv.set(k, v); }, delete: async (k) => { kv.delete(k); },
    list: async ({ prefix = '', limit = 1000 } = {}) => ({ keys: [...kv.keys()].filter((k) => k.startsWith(prefix)).slice(0, limit).map((name) => ({ name })), list_complete: true }),
  },
};
const callWorker = async (url, method, headers, body) => {
  const r = await worker.fetch(new Request(url, { method, headers, body }), env);
  const h = {}; r.headers.forEach((v, k) => { h[k] = v; });
  h['access-control-allow-origin'] = '*';
  return { status: r.status, headers: h, body: Buffer.from(await r.arrayBuffer()) };
};
const site = createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(html); });
await new Promise((r) => site.listen(4196, '127.0.0.1', r));

const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
const errors = [];
async function open({ ua, width = 412 } = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, isMobile: width < 700, hasTouch: width < 700, ...(ua ? { userAgent: ua } : {}) });
  await ctx.route('https://api.instapped.com/**', async (route) => {
    const q = route.request();
    const r = await callWorker(q.url(), q.method(), q.headers(), q.postDataBuffer() || undefined);
    route.fulfill({ status: r.status, headers: r.headers, body: r.body });
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.goto('http://127.0.0.1:4196/');
  await page.waitForTimeout(500);
  return { ctx, page };
}

try {
  // Nothing posted: nothing shows.
  {
    const { ctx, page } = await open();
    assert(await page.locator('#news .nw').count() === 0, 'no announcements, no banner');
    await ctx.close();
  }

  await saveAnnouncement(env, { title: 'New: splash screens', body: 'Add splash art in Pro.', tone: 'update', ctaLabel: 'See how', ctaUrl: 'https://instapped.com' });
  await saveAnnouncement(env, { title: 'Scheduled maintenance', body: 'Sunday 2am.', tone: 'warning', pinned: true });
  await saveAnnouncement(env, { title: 'Play only', body: 'Thanks for using the app.', where: ['play'] });
  await saveAnnouncement(env, { title: 'Paid only', body: 'Thanks for upgrading.', audience: 'paid' });
  await saveAnnouncement(env, { title: 'Welcome to instApped', body: 'Build your first app in minutes.', style: 'popup', tone: 'promo' });

  // Website, free user
  {
    const { ctx, page } = await open();
    await page.locator('#newsDlg[open]').waitFor({ timeout: 5000 });
    assert((await page.locator('#newsTitle').textContent()) === 'Welcome to instApped', 'a pop-up announcement opens');
    await page.click('#newsOk');
    const titles = await page.locator('#news .nw b').allTextContents();
    assert(titles.includes('New: splash screens') && titles.includes('Scheduled maintenance'), 'banners show on the website');
    assert(!titles.includes('Play only') && !titles.includes('Paid only'), 'Play-only and paid-only announcements are hidden from free website users');
    assert(titles[0] === 'Scheduled maintenance', 'pinned announcements come first');
    if (process.env.NEWS_SHOT) await page.screenshot({ path: process.env.NEWS_SHOT });
    assert(await page.locator('#news .nw-warning .nwx').count() === 0, 'a pinned announcement cannot be closed');
    const cta = page.locator('#news .nw-update .nwc');
    assert((await cta.textContent()) === 'See how' && (await cta.getAttribute('href')) === 'https://instapped.com' && (await cta.getAttribute('target')) === '_blank', 'the button opens its link in a new tab');
    await page.click('#news .nw-update .nwx');
    assert(await page.locator('#news .nw-update').count() === 0, 'a banner can be closed');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'banners never widen the phone screen');
    await page.reload();
    await page.waitForTimeout(600);
    assert(await page.locator('#news .nw-update').count() === 0, 'a closed banner stays closed');
    assert(!(await page.locator('#newsDlg').evaluate((d) => d.open)), 'the pop-up shows only once');
    await ctx.close();
  }

  // Play app
  {
    const { ctx, page } = await open({ ua: 'Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile instApped-Play/lite' });
    await page.locator('#newsDlg[open]').waitFor({ timeout: 5000 });
    await page.click('#newsOk');
    const titles = await page.locator('#news .nw b').allTextContents();
    assert(titles.includes('Play only'), 'Play-only announcements show in the Play app');
    await ctx.close();
  }

  // Builds paused
  await setService(env, { buildsPaused: true, pauseMessage: 'Back in an hour.' });
  {
    const { ctx, page } = await open({ width: 1280 });
    await page.locator('#newsDlg[open]').waitFor({ timeout: 5000 });
    await page.click('#newsOk');
    const note = page.locator('#news .nw-warning', { hasText: 'Building is paused' });
    await note.waitFor({ timeout: 5000 });
    assert((await note.textContent()).includes('Back in an hour.'), 'the builds-paused notice shows with the owner\'s message');
    assert(await note.locator('.nwx').count() === 0, 'the paused notice cannot be closed');
    await ctx.close();
  }

  assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
} finally {
  await browser.close();
  site.close();
  console.log(results.join('\n'));
}
