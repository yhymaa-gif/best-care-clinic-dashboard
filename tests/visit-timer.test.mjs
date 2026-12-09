import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = file => readFile(new URL(file, root), 'utf8');

async function load() {
  const script = await read('dashboard.js');
  const code = script.slice(script.indexOf('function visitTimerStart('), script.indexOf('function tickVisitTimers('));
  const context = vm.createContext({ lang: 'ar', Date, escapeHtml: v => String(v) });
  vm.runInContext(code, context);
  return { script, context };
}

test('visit timer sits above the patient name and ticks locally', async () => {
  const { script } = await load();
  const css = await read('dashboard.css');
  assert.ok(script.includes('<td><span class="patient-name-stack">${visitTimerMarkup(p)}'));
  assert.ok(script.includes('setInterval(tickVisitTimers,1000);'));
  assert.ok(!/tickVisitTimers[\s\S]{0,600}fetch\(/.test(script.slice(script.indexOf('function tickVisitTimers('), script.indexOf('setInterval(tickVisitTimers'))), 'no network calls');
  assert.match(css, /\.visit-timer\.tone-long\{/);
  assert.match(css, /html\[data-theme="dark"\] \.visit-timer\.is-done/);
});

test('timer runs from arrival to completion', async () => {
  const { context } = await load();
  assert.equal(context.visitTimerMarkup({ status: 'waiting' }), '');
  assert.equal(context.visitTimerMarkup({ status: 'cancel', arrivedAt: 1 }), '');
  const live = context.visitTimerMarkup({ status: 'active', arrivedAt: Date.now() - 65_000 });
  assert.match(live, /data-visit-timer-start=/);
  assert.match(live, /01:0[5-6]/);
  const done = context.visitTimerMarkup({ status: 'done', arrivedAt: 1_000_000, completedAt: 1_000_000 + 45 * 60_000 });
  assert.match(done, /مدة الزيارة <b>45 د<\/b>/);
  assert.match(done, /tone-mid/);
  assert.equal(context.visitTimerFormat(2 * 3600_000 + 5 * 60_000, false), '2 س 05 د');
  assert.equal(context.visitTimerFormat(3725_000, true), '1:02:05');
  const started = context.visitTimerMarkup({ status: 'active', actualStartedAt: Date.now() - 1000 });
  assert.match(started, /is-live/, 'falls back to treatment start when arrival was not recorded');
});
