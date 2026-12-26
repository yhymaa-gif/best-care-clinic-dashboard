import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');

test('an appointment request can be added straight to the day list, and is marked booked after saving', async () => {
  const [requests, entry, entryHtml, ui, css] = await Promise.all([read('appointment-requests.js'), read('appointment-entry.js'), read('appointment-entry.html'), read('ui-v2.js'), read('ui-v2.css')]);
  assert.match(requests, /data-add-day="\$\{escape\(item\.id\)\}"/);
  assert.match(requests, /\['new','contacted','no_answer'\]\.includes\(item\.status\)/, 'only open requests offer the button');
  assert.match(requests, /sessionStorage\.setItem\('bestcare_appointment_entry_draft_v1'/);
  assert.match(requests, /request:\{id:item\.id,service:service\(item\)/);
  assert.match(requests, /new URLSearchParams\(location\.search\)\.get\('add'\)/);
  assert.match(entry, /handoff\?\.request\?\.id\)await startFromRequest\(handoff\)/);
  assert.match(entry, /status:'booked'/); assert.match(entry, /if\(!isEdit\)await markRequestBooked\(start\)/);
  /* لا ربط تلقائي بالجوال أو الاسم: الهوية فقط */
  assert.match(entry, /type:'national',value:draft\.nationalId/);
  assert.doesNotMatch(entry.slice(entry.indexOf('async function startFromRequest'), entry.indexOf('function readHandoff')), /type:'phone'/);
  assert.match(entryHtml, /id="requestBanner"[^>]*hidden/); assert.match(entryHtml, /id="requestNewPatient"/);
  // التنبيه في صفحة الإدارة يفتح شاشة تفاصيل الطلب، وزر «أضف للجدول» هناك
  assert.match(ui, /appointment-requests\.html\?focus=\$\{encodeURIComponent\(i\.id\)\}/);
  assert.match(ui, /addBtn\.id='v2AddAppt'/); assert.match(css, /#v2AddAppt\{[^}]*min-height:44px/);
});
