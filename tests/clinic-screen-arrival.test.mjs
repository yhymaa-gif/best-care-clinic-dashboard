import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = f => readFile(new URL(`../${f}`, import.meta.url), 'utf8');

test('clinic screen: arrival alert banner for newly arrived patients only (not those already arrived when the screen opened)', async () => {
  const [js, T, css] = await Promise.all([read('waiting-display.js'), read('ui-v2-templates.js'), read('waiting-display.css')]);
  const start = js.indexOf('const ARRIVAL_SHOW_MS'), end = js.indexOf('// رقم النسخة يظهر صغيرًا');
  let chimes = 0;
  const run = new Function('chime', `${js.slice(start, end)}; return { noteArrivals, get alert(){ return arrivalAlert } };`);
  const ctx = run(() => { chimes += 1; });
  const a = { first: 'أحمد', time: '16:45', status: 'arrived', arrivedAt: 1000 };
  ctx.noteArrivals([a]);
  assert.equal(ctx.alert, null, 'first snapshot seeds silently');
  ctx.noteArrivals([a]);
  assert.equal(ctx.alert, null);
  const b = { first: 'سالم', time: '17:00', status: 'arrived', arrivedAt: 2000 };
  ctx.noteArrivals([a, b]);
  assert.deepEqual(ctx.alert.names, ['سالم']);
  assert.equal(chimes, 1);
  ctx.noteArrivals([a, b]);
  assert.equal(chimes, 1, 'no repeat for the same arrival');
  assert.match(js, /noteArrivals\(snapshot\.items\);/);
  assert.match(js, /T\(`🔔 وصل المريض: \$\{names\}`, `🔔 Patient arrived: \$\{names\}`\)/);
  assert.match(T, /wd-arrival-alert/);
  assert.match(T, /\{\{ arrivalNow \}\}/);
  assert.match(css, /body\.wd-dark \.v2-root \.wd-arrival-alert\{/);
});

test('clinic screen procedure timers are silent (flash only)', async () => {
  const timer = await read('waiting-display-timer.js');
  assert.doesNotMatch(timer, /AudioContext|beep\(|createOscillator/);
  assert.match(timer, /is-flash/);
});

test('quick plan: one "also needs?" prompt per root-canal line applies post/crown removal to all its teeth', async () => {
  const logic = await read('ui-v2-quickplan-logic.js');
  assert.match(logic, /const moreGroups = \[\]; more\.forEach/);
  assert.match(logic, /L\('الأسنان ', 'Teeth '\) \+ teeth\.join/);
  assert.match(logic, /\[\.\.\.lines, \{ id: nid\(\), proc: a, teeth: teeth\.filter\(\(t\) => !has\(t\)\), ph: 1, link: g\.lineId \}\]/);
  assert.doesNotMatch(logic, /const mores = more\.map\(\(m\) =>/);
});
