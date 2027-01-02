// Browser test: a 120 MB app project uploads in parts from a phone-size page, survives dropped
// connections, and reaches the build service byte for byte. Small sources stay in the request. Free stops at 20 MB.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const html = await readFile(resolve('factory/index.html'), 'utf8');
const results = [];
const assert = (ok, msg) => { if (!ok) throw new Error('FAIL: ' + msg); results.push('PASS: ' + msg); };

// A tiny "stored" ZIP writer, enough for test projects.
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = (b) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function zip(files) {
  const parts = [], central = []; let off = 0;
  for (const [name, text] of Object.entries(files)) {
    const n = Buffer.from(name), d = Buffer.from(text), crc = crc32(d);
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(20, 4); l.writeUInt32LE(crc, 14); l.writeUInt32LE(d.length, 18); l.writeUInt32LE(d.length, 22); l.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt32LE(crc, 16); c.writeUInt32LE(d.length, 20); c.writeUInt32LE(d.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(off, 42);
    parts.push(l, n, d); central.push(c, n); off += 30 + n.length + d.length;
  }
  const cs = Buffer.concat(central), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(central.length / 2, 8); e.writeUInt16LE(central.length / 2, 10); e.writeUInt32LE(cs.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cs, e]);
}

const project = (mb) => zip({
  'Big/package.json': JSON.stringify({ dependencies: { 'react-native': '0.89.1' } }),
  'Big/android/settings.gradle': "include ':app'",
  'Big/assets/media.bin': randomBytes(mb * 1048576),
});
const big = project(120), small = project(1), tooBig = project(151);
const dir = await mkdtemp(join(tmpdir(), 'large-'));
await writeFile(join(dir, 'big.zip'), big);
await writeFile(join(dir, 'too-big.zip'), tooBig);

const PART = 4 * 1048576, parts = new Map(), builds = [];
let failures = 0, gaveUp = false, busy = 0, mostBusy = 0;
async function api(route) {
  const q = route.request(), url = new URL(q.url());
  const cors = { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'Content-Type, X-Upload-Token' };
  const json = (d, status = 200) => route.fulfill({ status, headers: cors, body: JSON.stringify(d) });
  if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
  if (url.pathname === '/upload/start') return gaveUp ? json({ ok: false, code: 'free_limit', error: "You've reached today's limit for large uploads on the free plan." }, 429) : json({ ok: true, token: 'tok', partBytes: PART, parts: Math.ceil(JSON.parse(q.postData()).size / PART) });
  if (url.pathname === '/upload/part') {
    const i = Number(url.searchParams.get('index'));
    mostBusy = Math.max(mostBusy, ++busy);
    await new Promise((r) => setTimeout(r, 30)); busy--;
    if (failures < 2 && i === 5) { failures++; return failures === 1 ? route.abort() : json({ ok: false, error: 'GitHub 502' }, 502); }
    if (q.headers()['x-upload-token'] !== 'tok') return json({ ok: false, error: 'token' }, 400);
    parts.set(i, Buffer.from(q.postData(), 'base64'));
    return json({ ok: true, receipt: 'r' + i });
  }
  if (url.pathname === '/build' && q.method() === 'POST') { builds.push(JSON.parse(q.postData())); return json({ ok: true, buildId: '7c1e2a90-4b1d-4f7a-9a51-000000000001' }); }
  if (url.pathname.startsWith('/build/')) return json({ status: 'success', buildApkUrl: 'https://api.instapped.com/download/x/apk' });
  return json({ ok: false });
}
const site = createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html); });
await new Promise((r) => site.listen(4198, '127.0.0.1', r));
const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 880 }, isMobile: true, hasTouch: true });
  await ctx.route('https://api.instapped.com/**', api);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await page.goto('http://127.0.0.1:4198/?platform=android');
  await page.waitForTimeout(600);
  const step = (i) => page.locator(`#steps button[data-i="${i}"]`).click();
  const build = async () => { await step(6); await page.click('#buildBtn'); };

  await page.getByRole('button', { name: 'App project', exact: true }).click();
  await page.locator('#srcFile').setInputFiles(join(dir, 'too-big.zip'));
  await page.getByText('under 150 MB').first().waitFor({ timeout: 5000 });
  assert(true, 'a 151 MB file is refused with the new limit');

  await page.locator('#srcFile').setInputFiles(join(dir, 'big.zip'));
  await page.waitForTimeout(1500);
  const plans = await page.locator('dialog[open]').textContent();
  assert(/150 MB/.test(plans), 'on Free, a file over 20 MB opens the plans, which name the 150 MB limit');
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await step(5); await page.click('#runCheck');
  assert((await page.locator('#checks').textContent()).includes('a file over 20 MB'), 'and the check says why it can\'t build');
  await page.evaluate(() => localStorage.setItem('instapped.license', JSON.stringify({ key: 'IAL1.x.y', plan: 'pro', exp: Date.now() + 864e5, owner: false, checked: Date.now() })));
  await page.reload(); await page.waitForTimeout(1500);
  assert((await page.locator('#dropMax').textContent()) === 'Up to 150 MB', 'with Pro, the upload box shows 150 MB');
  await step(5); await page.click('#runCheck');
  assert((await page.locator('#checks').textContent()).includes('React Native 0.89.1 project in "Big"'), 'a 120 MB project is read and recognised');
  await step(1);
  await page.locator('[data-k="name"]').fill('Big'); await page.locator('[data-k="pkg"]').fill('com.big.app');
  await build();
  await page.locator('#dl:not([hidden])').waitFor({ timeout: 120000 });
  const b = builds.at(-1), n = Math.ceil(big.length / PART);
  const whole = Buffer.concat([...Array(n)].map((_, i) => parts.get(i)));
  assert(createHash('sha256').update(whole).digest('hex') === createHash('sha256').update(big).digest('hex'), 'all 120 MB arrive byte for byte');
  assert(failures === 2, 'a dropped connection and a server error only resend that part');
  assert(mostBusy <= 3, 'at most three parts travel at once');
  assert(b.sourceBase64 === '' && b.sourceUpload.token === 'tok' && b.sourceUpload.receipts.every((r, i) => r === 'r' + i) && b.sourceUpload.receipts.length === n, 'the build names every part in order');
  const log = await page.locator('#log').textContent();
  assert(/Uploading 120 MB/.test(log) && /Uploaded 120 of 120 MB/.test(log), 'the log shows upload progress');

  gaveUp = true; const before = builds.length;
  await build();
  await page.getByText("today's limit").first().waitFor({ timeout: 10000 });
  assert(builds.length === before, 'a refused upload explains why and starts no build');
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));

  await step(0);
  await page.locator('#srcFile').setInputFiles({ name: 'small.zip', mimeType: 'application/zip', buffer: small });
  await page.waitForTimeout(500);
  const again = page.waitForRequest((r) => r.url().endsWith('/build') && r.method() === 'POST');
  await build(); await again; await page.waitForTimeout(300);
  assert(!builds.at(-1).sourceUpload && Buffer.from(builds.at(-1).sourceBase64, 'base64').equals(small), 'small projects still travel inside the request');
  assert(errors.length === 0, 'no page errors: ' + errors.join('; '));
} finally {
  console.log(results.join('\n'));
  await browser.close(); site.close(); await rm(dir, { recursive: true, force: true });
}
