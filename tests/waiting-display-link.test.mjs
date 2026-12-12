// طلب المالك 2026-12-12: ربط الاستقبال ← شاشة العيادة. hello حديثة من شاشة العيادة (الجهاز نفسه) تجعل سحب المرضى 60 ث
// حتى لو كانت اللوحة مخفية (ملء الشاشة)، وغيابها يعيده 15 د. لا زيادة عن إيقاع اللوحة الظاهرة. بيانات مصطنعة.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const read = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
const between = (text, start, end) => { const a = text.indexOf(start), b = text.indexOf(end, a + 1); assert.ok(a >= 0 && b > a, `slice ${start}`); return text.slice(a, b); };
const [dash, display, ui] = await Promise.all([read('dashboard.js'), read('waiting-display.js'), read('ui-v2.js')]);

function cadenceHarness(hidden) {
  const code = between(dash, 'const POLL_MS=60*1000;', 'function syncCadenceCopy(');
  const ctx = vm.createContext({ Date, Number, Boolean, document: { hidden }, window: {} });
  vm.runInContext(`${code};this.api={syncCadence,setHello:v=>{waitingDisplayHelloAt=v},patientSyncVisible,syncDisplayVisible}`, ctx);
  return ctx.api;
}
// 10:00 بتوقيت الرياض (ساعات العمل)
const WORK = Date.UTC(2026, 11, 12, 7, 0, 0);

test('اللوحة مخفية بلا شاشة عيادة: 15 د؛ hello خلال 90 ث: 60 ث؛ بعد 90 ث: تعود 15 د', () => {
  const api = cadenceHarness(true);
  assert.equal(api.syncCadence(WORK).delay, 15 * 60 * 1000);
  api.setHello(WORK - 30 * 1000);
  assert.equal(api.syncCadence(WORK).delay, 60 * 1000, 'recent hello keeps the visible cadence');
  api.setHello(WORK - 91 * 1000);
  assert.equal(api.syncCadence(WORK).delay, 15 * 60 * 1000, 'stale hello falls back');
  // التغذيات الأخرى (الخطط/المعمل/التنبيهات) لا تتأثر: syncDisplayVisible كما هو
  api.setHello(WORK); assert.equal(api.syncDisplayVisible(), false); assert.equal(api.patientSyncVisible(WORK), true);
});

test('اللوحة الظاهرة: 60 ث كما هي (لا أسرع)', () => {
  const api = cadenceHarness(false);
  assert.equal(api.syncCadence(WORK).delay, 60 * 1000);
  api.setHello(WORK); assert.equal(api.syncCadence(WORK).delay, 60 * 1000);
});

test('hello لنفس العيادة فقط، وتُعيد الجدولة مرة واحدة عند عودة الربط، وتنشر اللقطة', () => {
  const fn = between(dash, 'function waitingDisplayHello(data){', 'function publishWaitingDisplay(){');
  assert.match(fn, /if\(data\?\.clinicId&&String\(data\.clinicId\)!==String\(ACTIVE_CLINIC_ID\)\)return;/);
  assert.match(fn, /if\(!wasLinked&&document\.hidden&&sync\.autoStarted&&!sync\.cycleRunning&&syncCadence\(\)\.workHours\)scheduleAutomaticSync\(syncCadence\(\)\.delay\);/);
  assert.match(fn, /publishWaitingDisplay\(\);/);
  assert.match(dash, /if\(event\.data\?\.type==='hello'\)waitingDisplayHello\(event\.data\)/);
  // كل render (بعد أي مزامنة غيّرت المرضى) ينشر اللقطة
  assert.match(between(dash, 'function render(){', 'function v2PatientSnapshot('), /publishWaitingDisplay\(\);/);
});

test('شاشة العيادة: hello كل 30 ث، وشريط «انقطع الربط» بعد 90 ث بلا لقطة؛ وملاحظة بقاء اللوحة مفتوحة بلغتين', () => {
  assert.match(display, /if \(\+\+beat % 30 === 0\) channel\?\.postMessage\(\{ type: 'hello', clinicId: clinic \}\)/);
  assert.match(display, /const stale = snapshot && nowMs - lastAt > 90000;/);
  assert.match(display, /⚠ انقطع الربط بلوحة العيادة منذ/); assert.match(display, /Lost contact with the clinic dashboard/);
  assert.match(dash, /'The clinic dashboard must stay open on the same device so the screen receives updates\.':'يجب أن تبقى لوحة العيادة مفتوحة على الجهاز نفسه حتى تصل التحديثات للشاشة\.'/);
  assert.match(ui, /noteAr:'يجب أن تبقى لوحة العيادة مفتوحة على الجهاز نفسه',noteEn:'Keep the clinic dashboard open on the same device'/);
  assert.match(ui, /— يجب أن تبقى لوحة العيادة مفتوحة على الجهاز نفسه'\]/);
});
