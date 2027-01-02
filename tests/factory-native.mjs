// Browser test: app projects (React Native, Expo, Flutter, Capacitor, Android Studio).
// Uploading a project ZIP is recognised, explained in the checks, and sent to the build
// service as a native build. An HTML ZIP stays an HTML app. No Aster pieces remain.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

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
const RN = zip({
  'Harbor/package.json': JSON.stringify({ name: 'harbor', dependencies: { react: '19.2.0', 'react-native': '0.89.1' } }),
  'Harbor/App.tsx': 'export default function App(){return null}',
  'Harbor/android/settings.gradle': "include ':app'",
  'Harbor/android/app/build.gradle': 'android { defaultConfig { applicationId "com.harbor" } }',
  'Harbor/node_modules/left-pad/index.js': 'module.exports=1',
});
const EXPO = zip({ 'package.json': JSON.stringify({ dependencies: { expo: '~55.0.0', 'react-native': '0.89.1' } }), 'app.json': '{"expo":{"name":"Trail"}}' });
const FLUTTER = zip({ 'pubspec.yaml': 'name: pocket\n', 'lib/main.dart': 'void main(){}' });
const RN_NO_ANDROID = zip({ 'package.json': JSON.stringify({ dependencies: { 'react-native': '0.89.1' } }) });
const WEB = zip({ 'index.html': '<!doctype html><meta name="viewport" content="width=device-width"><h1>Hi</h1>', 'package.json': '{"name":"site","dependencies":{"vite":"7"}}' });

const builds = [];
async function api(route) {
  const q = route.request(), url = q.url();
  const json = (d, status = 200) => route.fulfill({ status, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
  if (url.endsWith('/build') && q.method() === 'POST') { builds.push(JSON.parse(q.postData())); return json({ ok: true, buildId: '7c1e2a90-4b1d-4f7a-9a51-000000000001' }); }
  if (url.includes('/build/')) return json({ status: 'success', buildApkUrl: 'https://api.instapped.com/download/x/apk', buildAabUrl: 'https://api.instapped.com/download/x/aab' });
  return json({ ok: false });
}
const site = createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html); });
await new Promise((r) => site.listen(4199, '127.0.0.1', r));
const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 412, height: 880 }, isMobile: true, hasTouch: true });
  await ctx.route('https://api.instapped.com/**', api);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.goto('http://127.0.0.1:4199/?platform=android');
  await page.waitForTimeout(600);
  const checks = async () => { await page.locator('#steps button[data-i="5"]').click(); await page.click('#runCheck'); const t = await page.locator('#checks').textContent(); await page.locator('#steps button[data-i="0"]').click(); return t; };

  assert(!/Aster/.test(await page.locator('body').textContent()), 'no Aster pieces in the app');
  await page.getByRole('button', { name: 'App project', exact: true }).click();
  assert(await page.locator('#nativeHint').isVisible(), 'App project explains which projects work');
  assert((await page.locator('#nativeHint').textContent()).match(/React Native.*Expo.*Flutter.*Capacitor.*Android Studio/s), 'React Native, Expo, Flutter, Capacitor and Android Studio are named');
  assert((await page.locator('#srcFile').getAttribute('accept')) === '.zip' && (await page.locator('#dropS').textContent()).includes('ZIP'), 'it asks for a ZIP of the project');
  assert(await page.locator('#ldBox').isHidden(), 'web-app data options are hidden for app projects');

  // React Native inside a folder, node_modules included by mistake
  await page.locator('#srcFile').setInputFiles({ name: 'Harbor.zip', mimeType: 'application/zip', buffer: RN });
  await page.waitForTimeout(500);
  let t = await checks();
  assert(t.includes('React Native 0.89.1 project in "Harbor"'), 'a React Native project is recognised, version and folder included');
  assert(t.includes('node_modules'), 'leaving node_modules in the ZIP gets a tip');
  await page.locator('#steps button[data-i="1"]').click();
  await page.locator('[data-k="name"]').fill('Harbor');
  await page.locator('[data-k="pkg"]').fill('com.harbor.app');
  await page.locator('#steps button[data-i="6"]').click();
  await page.click('#buildBtn');
  await page.locator('#dl:not([hidden])').waitFor({ timeout: 20000 });
  const b = builds.at(-1);
  assert(b.sourceMode === 'native' && b.sourceType === 'native' && b.nativeFramework === 'react-native', 'the build is sent as a React Native app project');
  assert(b.sourceFileName === 'Harbor.zip' && Buffer.from(b.sourceBase64, 'base64').equals(RN), 'with the whole project ZIP');
  assert(!b.localDomain, 'and no web-app address');

  // Expo without an android folder, Flutter, and a React Native project missing android/
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await page.locator('#steps button[data-i="0"]').click();
  await page.locator('#srcFile').setInputFiles({ name: 'trail.zip', mimeType: 'application/zip', buffer: EXPO });
  await page.waitForTimeout(400);
  t = await checks();
  assert(t.includes('Expo') && t.includes('Expo prebuild'), 'an Expo project is recognised and its Android folder is created for you');
  await page.locator('#srcFile').setInputFiles({ name: 'pocket.zip', mimeType: 'application/zip', buffer: FLUTTER });
  await page.waitForTimeout(400);
  assert((await checks()).includes('Flutter project'), 'a Flutter project is recognised');
  await page.locator('#srcFile').setInputFiles({ name: 'bare.zip', mimeType: 'application/zip', buffer: RN_NO_ANDROID });
  await page.waitForTimeout(400);
  assert((await checks()).includes('has no android folder'), 'a React Native project without android/ says what is missing');
  await page.locator('#srcFile').setInputFiles({ name: 'site.zip', mimeType: 'application/zip', buffer: WEB });
  await page.waitForTimeout(400);
  assert((await checks()).includes('No React Native, Expo, Flutter'), 'a website ZIP under App project says it is not an app project');
  await page.locator('#srcFile').setInputFiles({ name: 'site.html', mimeType: 'text/html', buffer: Buffer.from('<h1>x</h1>') });
  assert((await page.locator('#toast').textContent()).includes('Zip your project'), 'App project only takes ZIPs');

  // An app project uploaded under HTML or ZIP switches by itself
  await page.getByRole('button', { name: 'HTML or ZIP', exact: true }).click();
  await page.locator('#srcFile').setInputFiles({ name: 'site.zip', mimeType: 'application/zip', buffer: WEB });
  await page.waitForTimeout(400);
  assert(await page.evaluate(() => S.stype) === 'file', 'a website ZIP stays an HTML app');
  await page.locator('#srcFile').setInputFiles({ name: 'Harbor.zip', mimeType: 'application/zip', buffer: RN });
  await page.waitForTimeout(800);
  assert(await page.evaluate(() => S.stype) === 'native', 'a React Native ZIP under HTML or ZIP switches to App project');
  assert(await page.locator('.seg[data-k=stype] button[data-v=native]').evaluate((e) => e.classList.contains('on')), 'and the App project tab shows it');
  await ctx.close();
  assert(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
} finally {
  await browser.close();
  site.close();
  console.log(results.join('\n'));
}
