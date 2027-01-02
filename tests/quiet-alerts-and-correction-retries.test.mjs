import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import { __test as state } from '../netlify/functions/state.mjs';

const read = file => readFile(new URL(`../${file}`, import.meta.url), 'utf8');
const patient = (status, extra = {}) => ({ id: 'synthetic-1', name: 'مريض اختباري', file: '1', start: '10:00', status, ...extra });
const clinic = { id: 'clinic-1', name: 'عيادة اختبار', roomNumber: '1' };

test('routine progress pushes are quiet; arrivals and cancellations still alert', () => {
  assert.equal(state.pushEvents([patient('arrived')], [patient('active')], {}, {}, clinic)[0].quiet, true);
  assert.equal(state.pushEvents([patient('active')], [patient('done')], {}, {}, clinic)[0].quiet, true);
  assert.equal(state.pushEvents([patient('waiting')], [patient('arrived')], {}, {}, clinic)[0].quiet, false);
  assert.equal(state.pushEvents([patient('waiting')], [patient('cancel')], {}, {}, clinic)[0].quiet, false);
  assert.equal(state.pushEvents([patient('done', { treatmentPlanPrintedAt: 1 })], [patient('done', { treatmentPlanPrintedAt: 2 })], {}, {}, clinic)[0].quiet, true);
  assert.equal(state.pushEvents([patient('done')], [patient('done', { paymentRequestedAt: 5 })], {}, {}, clinic)[0].quiet, undefined, 'payment orders alert normally');
});

test('push payload and service worker honour quiet notifications', async () => {
  const [push, worker] = await Promise.all([read('netlify/functions/lib/push.mjs'), read('service-worker.js')]);
  assert.match(push, /quiet: event\.quiet === true,/);
  // Chrome يرفض showNotification إذا اجتمع silent:true مع أي vibrate (حتى مصفوفة فارغة)، فكان التنبيه الهادئ لا يظهر.
  assert.ok(worker.includes('...(payload.quiet===true?{renotify:false,silent:true}:{renotify:true,vibrate:[160,70,180]}),'));
  assert.doesNotMatch(worker, /silent:true,vibrate/);
});

test('in-page alerts skip routine progress but keep scanning for real alerts', async () => {
  const script = await read('dashboard.js');
  const code = script.slice(script.indexOf('const QUIET_ALERT_STATUSES='), script.indexOf('function playAlertSound('));
  const context = vm.createContext({ VIEW_MODE: 'clinic' });
  vm.runInContext(code, context);
  assert.equal(context.remoteNotificationIsQuiet({ status: 'active' }), true);
  assert.equal(context.remoteNotificationIsQuiet({ status: 'done' }), true);
  assert.equal(context.remoteNotificationIsQuiet({ status: 'arrived' }), false);
  assert.equal(context.remoteNotificationIsQuiet({ type: 'payment' }), false);
  context.VIEW_MODE = 'admin';
  assert.equal(context.remoteNotificationIsQuiet({ status: 'done' }), false, 'administration still hears completions');
  assert.ok(script.includes('if(!remoteNotificationIsQuiet(statusNotification))return statusNotification;'));
  assert.ok(script.includes('const notification=detected&&!remoteNotificationIsQuiet(detected)?detected:null;'));
});

test('toasts are capped at two and not repeated', async () => {
  const script = await read('dashboard.js');
  assert.ok(script.includes('while(wrap&&wrap.children.length>=2)wrap.firstElementChild.remove();'));
  assert.ok(script.includes('if(now-Number(recentToasts.get(key)||0)<4000)return;'));
});

test('rejected directory corrections are parked, not retried every minute', async () => {
  const script = await read('dashboard.js');
  assert.ok(script.includes('const PERMANENT_CORRECTION_STATUSES=new Set([400,403,404,409,422]);'));
  assert.ok(script.includes('error.status=response.status;throw error'));
  assert.ok(script.includes('storeParkedPatientDirectoryCorrections([...known.values()]);'), 'kept, not deleted');
  assert.ok(script.includes('!parkedIds.has(String(correction.id))'), 'parked items are not reloaded into the active queue');
  assert.ok(script.includes("sync.parkedCorrectionsRetried=true;"), 'retried once per app load');
  const code = script.slice(script.indexOf('function correctionRetryDelay('), script.indexOf('function loadLocal('));
  const context = vm.createContext({});
  vm.runInContext(code, context);
  assert.deepEqual([1, 2, 3, 10].map(n => context.correctionRetryDelay(n)), [60000, 120000, 240000, 900000]);
});
