// بلاغ المالك 2027-01-01: جوال بقي على نسخة قديمة يومًا كاملًا لأن الصفحة المفتوحة لا تتحدث إلا بضغط «تحديث الآن».
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const dash = readFileSync(new URL('../dashboard.js', import.meta.url), 'utf8');
const block = dash.slice(dash.indexOf('let pwaStale=false;'), dash.indexOf('\n}', dash.indexOf('function pwaAutoReload(){')) + 2);

function run({ stale = true, dirty = false, pushing = false, active = null, modal = false, online = true, lastAuto = 0, now = 1_000_000_000, fields = [] }) {
  let reloads = 0; const store = new Map(lastAuto ? [['bestcare_pwa_auto_at', String(lastAuto)]] : []);
  const ctx = vm.createContext({ sync: { dirty, pushing }, navigator: { onLine: online }, Date: { now: () => now }, Number, String,
    document: { activeElement: active, querySelector: () => (modal ? {} : null), querySelectorAll: () => fields },
    sessionStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }, location: { reload: () => { reloads += 1; } } });
  vm.runInContext(`${block};pwaStale=${stale};globalThis.out=pwaAutoReload()`, ctx);
  return { result: ctx.out, reloads };
}

test('a stale page reloads by itself only at a safe moment', () => {
  assert.deepEqual(run({}), { result: true, reloads: 1 });
  assert.equal(run({ stale: false }).reloads, 0, 'nothing to do when the page is current');
  assert.equal(run({ dirty: true }).reloads, 0, 'never while a save is pending');
  assert.equal(run({ pushing: true }).reloads, 0);
  assert.equal(run({ active: { tagName: 'INPUT' } }).reloads, 0, 'never while typing');
  assert.equal(run({ active: { tagName: 'DIV', isContentEditable: true } }).reloads, 0);
  assert.equal(run({ modal: true }).reloads, 0, 'never with a window open');
  assert.equal(run({ online: false }).reloads, 0, 'never offline');
  assert.equal(run({ fields: [{ offsetParent: {}, value: 'نص لم يُحفظ', defaultValue: '' }] }).reloads, 0, 'never while a visible field holds unsaved text');
  assert.equal(run({ fields: [{ offsetParent: null, value: 'x', defaultValue: '' }, { offsetParent: {}, value: '', defaultValue: '' }] }).reloads, 1, 'hidden or empty fields do not block');
  assert.equal(run({ active: { tagName: 'BUTTON' } }).reloads, 1);
});

test('at most one automatic reload every 10 minutes (no reload loops)', () => {
  const now = 1_000_000_000;
  assert.equal(run({ now, lastAuto: now - 9 * 60 * 1000 }).reloads, 0);
  assert.equal(run({ now, lastAuto: now - 11 * 60 * 1000 }).reloads, 1);
});

test('wired to the new-version signal and to hiding/returning; first install is not an update; no new function calls', () => {
  assert.match(dash, /const hadController=Boolean\(navigator\.serviceWorker\.controller\);/);
  assert.match(dash, /if\(!pwaReloadRequested&&!pending\)\{if\(hadController\)\{pwaStale=true;if\(document\.hidden\)pwaAutoReload\(\)\}return\}/);
  assert.match(dash, /document\.addEventListener\('visibilitychange',\(\)=>\{if\(pwaAutoReload\(\)\)return;if\(!document\.hidden\)checkApplicationUpdate\(\)\}\);/);
  assert.doesNotMatch(block, /fetch\(|\/api\/|setInterval/);
  assert.match(dash, /\$\('pwaUpdateBtn'\)\.addEventListener\('click'/, 'the manual «تحديث الآن» button stays');
});
