import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const read = f => readFile(new URL(`../${f}`, import.meta.url), 'utf8');

async function loadInstall() {
  const ctx = vm.createContext({});
  vm.runInContext(await read('install.js'), ctx);
  return ctx.BestCareInstall;
}

const UA = {
  androidChrome: 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36',
  androidFirefox: 'Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1',
  windowsEdge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
  windowsFirefox: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
  macSafari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15'
};

test('install page: one mode per device — native prompt when offered, platform steps otherwise', async () => {
  const { detectPlatform, pickInstallMode } = await loadInstall();
  const mode = (env, state = {}) => pickInstallMode(detectPlatform(env), state);

  assert.equal(mode({ userAgent: UA.androidChrome }, { hasPrompt: true }), 'prompt');
  assert.equal(mode({ userAgent: UA.windowsEdge }, { hasPrompt: true }), 'prompt');
  // لا نافذة أصلية: خطوات يدوية حسب الجهاز، لا زر ميت
  assert.equal(mode({ userAgent: UA.androidChrome }), 'android');
  assert.equal(mode({ userAgent: UA.windowsEdge }), 'desktop');
  assert.equal(mode({ userAgent: UA.macSafari, platform: 'MacIntel', maxTouchPoints: 0 }), 'mac');
  assert.equal(mode({ userAgent: UA.androidFirefox }), 'unsupported');
  assert.equal(mode({ userAgent: UA.windowsFirefox }), 'unsupported');
  // iOS لا يتيح التثبيت برمجيًا إطلاقًا، وiPadOS يعرّف نفسه كـ Mac بلمس
  assert.equal(mode({ userAgent: UA.iphone }), 'ios');
  assert.equal(mode({ userAgent: UA.macSafari, platform: 'MacIntel', maxTouchPoints: 5 }), 'ios');
  // المثبّت يغلب كل شيء
  for (const ua of Object.values(UA)) assert.equal(mode({ userAgent: ua }, { standalone: true, hasPrompt: true }), 'installed');
});

test('install page: direct link is the extensionless /install on the same origin and folder', async () => {
  const { installLinkFor } = await loadInstall();
  assert.equal(installLinkFor({ origin: 'https://x.app', pathname: '/install' }), 'https://x.app/install');
  assert.equal(installLinkFor({ origin: 'https://x.app', pathname: '/install.html' }), 'https://x.app/install');
  assert.equal(installLinkFor({ origin: 'https://x.app', pathname: '/sub/install.html' }), 'https://x.app/sub/install');
});

test('install page: bilingual copy has the same keys and step lists in both languages', async () => {
  const { INSTALL_COPY } = await loadInstall();
  assert.deepEqual(Object.keys(INSTALL_COPY.ar).sort(), Object.keys(INSTALL_COPY.en).sort());
  for (const key of Object.keys(INSTALL_COPY.ar)) {
    assert.equal(Array.isArray(INSTALL_COPY.ar[key]), Array.isArray(INSTALL_COPY.en[key]), key);
    if (Array.isArray(INSTALL_COPY.ar[key])) assert.equal(INSTALL_COPY.ar[key].length, INSTALL_COPY.en[key].length, key);
  }
});

test('install page: installable, CSP-safe, cached by the service worker, and holds no patient data calls', async () => {
  const [html, js, sw, check] = await Promise.all([read('install.html'), read('install.js'), read('service-worker.js'), read('scripts/check-syntax.mjs')]);
  assert.match(html, /<link rel="manifest" href="\.\/manifest\.webmanifest">/);
  assert.match(html, /<script src="\.\/install\.js" defer><\/script>/);
  // CSP: script-src 'self' و script-src-attr 'none' — لا سكربت داخل الصفحة ولا معالجات inline ولا مصادر خارجية
  assert.equal((html.match(/<script\b/g) || []).length, 2);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/);
  assert.doesNotMatch(html, /\son[a-z]+=/i);
  assert.doesNotMatch(html + js, /https?:\/\//);
  assert.match(html, /id="installNowBtn" class="primary" type="button"/);
  assert.match(html, /min-height:48px/);
  assert.doesNotMatch(js, /fetch\(|\/api\/|XMLHttpRequest/);
  assert.match(sw, /'\.\/install\.html',\n\s*'\.\/install\.js',/);
  assert.match(sw, /^const CACHE_NAME='[^']*-inst(-[a-z0-9-]+)?';/);
  assert.match(check, /'install\.js'/);
});

test('dashboard: install button shows on every device until the app runs installed, and never dead-ends', async () => {
  const [js, html] = await Promise.all([read('dashboard.js'), read('index.html')]);
  assert.match(html, /<button id="installBtn" type="button" hidden>/);
  assert.match(js, /\nif\(!isStandalone\(\)\)\$\('installBtn'\)\.hidden=false;/);
  assert.doesNotMatch(js, /if\(isIosDevice\(\)&&!isStandalone\(\)\)\$\('installBtn'\)\.hidden=false/);
  const a = js.indexOf('async function installApp(){'), b = js.indexOf('\n}', a);
  const body = js.slice(a, b);
  assert.match(body, /if\(isIosDevice\(\)\)\{openIosInstallGuide\(\);return\}/);
  assert.match(body, /deferredInstallPrompt\.prompt\(\)/);
  // إغلاق نافذة التثبيت لا يخفي الزر؛ يختفي عند القبول فقط
  assert.match(body, /if\(choice&&choice\.outcome==='accepted'\)\$\('installBtn'\)\.hidden=true/);
  assert.match(body, /location\.href='\.\/install\.html';\s*$/);
});

test('install page: device info detects a phone forced into «Desktop site» mode, and holds no personal data', async () => {
  const { deviceInfoLines } = await loadInstall();
  const flag = env => deviceInfoLines(env).find(line => line.startsWith('desktop-site-mode:'));
  // جوال عادي
  assert.equal(flag({ userAgent: UA.androidChrome, maxTouchPoints: 5, screenWidth: 412, innerWidth: 412 }), 'desktop-site-mode: no');
  // جوال والمتصفح يعرّف نفسه ككمبيوتر أو يرسم الصفحة عريضة
  assert.equal(flag({ userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36', maxTouchPoints: 5, screenWidth: 412, innerWidth: 980 }), 'desktop-site-mode: YES');
  assert.equal(flag({ userAgent: UA.androidChrome, maxTouchPoints: 5, screenWidth: 412, innerWidth: 1100 }), 'desktop-site-mode: YES');
  // كمبيوتر حقيقي
  assert.equal(flag({ userAgent: UA.windowsEdge, maxTouchPoints: 0, screenWidth: 1920, innerWidth: 1280 }), 'desktop-site-mode: no');
  const lines = deviceInfoLines({ userAgent: UA.androidChrome, maxTouchPoints: 5, screenWidth: 412, screenHeight: 915, innerWidth: 412, devicePixelRatio: 2.63, visualScale: 1, savedView: 'desktop', standalone: false });
  assert.deepEqual([...lines].map(line => line.split(':')[0]), ['mobile-ua', 'touch', 'screen', 'window', 'dpr', 'zoom', 'saved-view', 'standalone', 'desktop-site-mode']);
});
