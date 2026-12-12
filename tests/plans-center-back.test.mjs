import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const read = f => readFile(new URL(`../${f}`, import.meta.url), 'utf8');

test('plans center: «العودة للداشبورد» returns to the dashboard page it was opened from (same origin), else by role', async () => {
  const [html, js] = await Promise.all([read('treatment-plans.html'), read('treatment-plans.js')]);
  assert.match(html, /<a id="backToAdmin" class="btn" href="\.\/\?view=admin">العودة للداشبورد<\/a>/);
  assert.match(js, /'العودة للداشبورد':'Back to dashboard'/);
  const a = js.indexOf('var viewerRole='), b = js.indexOf('document.addEventListener(\'click\',event=>{const link=event.target.closest');
  const code = js.slice(a, b);
  const run = (referrer, origin = 'https://x.app') => { const ctx = vm.createContext({ language: 'ar', URL, location: { origin }, document: { referrer }, $: () => null }); vm.runInContext(code, ctx); return ctx; };
  assert.equal(run('https://x.app/?view=admin&clinic=clinic-3&lang=ar').backTarget(), 'https://x.app/?view=admin&clinic=clinic-3&lang=ar');
  assert.equal(run('https://x.app/index.html?view=clinic&clinic=clinic-2').backTarget(), 'https://x.app/index.html?view=clinic&clinic=clinic-2');
  assert.equal(run('https://x.app/quick-plan-review.html').backTarget(), './?view=admin&lang=ar');
  assert.equal(run('https://evil.example/?view=admin').backTarget(), './?view=admin&lang=ar');
  assert.equal(run('').backTarget(), './?view=admin&lang=ar');
  assert.match(js, /event\.preventDefault\(\);location\.assign\(backTarget\(\)\)/);
});

test('service worker: extension-less pretty URLs are cached under their own page, never as index.html', async () => {
  const sw = await read('service-worker.js');
  const a = sw.indexOf('function shellPageFor('), b = sw.indexOf("self.addEventListener('fetch'");
  const shellPageFor = new Function(`${sw.slice(a, b)}; return shellPageFor;`)();
  assert.equal(shellPageFor('/'), './index.html');
  assert.equal(shellPageFor('/index.html'), './index.html');
  assert.equal(shellPageFor('/treatment-plans'), './treatment-plans.html');
  assert.equal(shellPageFor('/treatment-plans.html'), './treatment-plans.html');
  assert.equal(shellPageFor('/quick-plan'), './quick-plan.html');
  assert.equal(shellPageFor('/nurse'), './nurse.html');
  assert.match(sw, /const shellPage=shellPageFor\(url\.pathname\);/);
});
