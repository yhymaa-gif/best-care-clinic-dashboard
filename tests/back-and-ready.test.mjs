import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
const read = f => readFile(new URL(`../${f}`, import.meta.url), 'utf8');

test('all standalone pages: «العودة للداشبورد» via the shared script, no «العودة للإدارة» left', async () => {
  for (const page of ['admin-notifications.html', 'appointment-entry.html', 'appointment-requests.html', 'statistics.html', 'treatment-plan.html', 'lab.html', 'nurse.html', 'waiting-display.html', 'quick-plan-review.html', 'quick-plan.html']) {
    const html = await read(page);
    assert.match(html, /back-link.js\?v=/, page);
    assert.doesNotMatch(html, /العودة للإدارة/, page);
  }
  const js = await read('back-link.js');
  const clicks = [];
  const ctx = vm.createContext({ URL, location: { origin: 'https://x.app', assign: u => clicks.push(u) }, document: { referrer: 'https://x.app/?view=admin&clinic=clinic-3', readyState: 'complete', querySelectorAll: () => [], addEventListener: () => {} }, window: {} });
  vm.runInContext(js, ctx);
  const link = { getAttribute: () => './?view=admin' };
  assert.equal(ctx.window.BestCareBackToDashboard.target(link), 'https://x.app/?view=admin&clinic=clinic-3');
  ctx.document.referrer = 'https://evil.example/?view=admin';
  assert.equal(ctx.window.BestCareBackToDashboard.target(link), './?view=admin');
  assert.match(await read('service-worker.js'), /'\.\/back-link.js'/);
});

test('clinic screen: an arrived patient moves to the «now» card when no one is with the dentist', async () => {
  const js = await read('waiting-display.js');
  assert.match(js, /const ready = !active && arrived\.length \? arrived\[0\] : null, shift = ready \? 1 : 0;/);
  assert.match(js, /next: card\(upcoming\[shift\]\), after: card\(upcoming\[shift \+ 1\]\)/);
  assert.match(js, /T\('تفضّل بالدخول الآن', 'Please come in now'\)/);
});

test('payment order: lab form auto-ticks when a prosthetic is chosen (owner 2026-12-27), no inline lab panel in Done, lab modal scrolls instead of clipping', async () => {
  const [dash, ui, css] = await Promise.all([read('dashboard.js'), read('ui-v2.js'), read('ui-v2.css')]);
  assert.match(dash, /else if\(wasHidden\)input\.checked=true;/); assert.match(dash, /if\(!shouldShow\)input\.checked=false;/);
  assert.doesNotMatch(dash, /\$\('labOrderCheck'\)\.checked=true;\$\('labOrderCheck'\)\.dispatchEvent/);
  assert.match(dash, /فتح نموذج المعمل بعد الحفظ \(اختياري\)/);
  assert.match(ui, /const LAB_IN_DONE=false;/);
  assert.match(ui, /const lab=LAB_IN_DONE&&labItems\.length\?/);
  assert.match(css, /#labCaseModal \.modal-card\.lab-case-modal-card\{overflow-y:auto!important;max-height:min\(92vh,calc\(100dvh - 24px\)\)!important/);
});
