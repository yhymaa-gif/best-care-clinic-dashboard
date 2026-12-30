// طلب المالك 2026-12-31: حسينة تفتح الصفحات، تعرض قوائم عاجلة، تلخّص المريض في بطاقة، وتذكّر بمن طلب موعدًا.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const dash = readFileSync(new URL('../dashboard.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../ui-v2.css', import.meta.url), 'utf8');
const start = dash.indexOf('// ===== حسينة المطوّرة'), end = dash.indexOf('function yahyaAssistantAnswer(question){');
const block = dash.slice(start, end);

test('everything is local: no network, no store, no amounts', () => {
  assert.ok(start > 0 && end > start);
  assert.doesNotMatch(block, /fetch\(|request\(|getStore|XMLHttpRequest|sendBeacon/);
  assert.doesNotMatch(block, /unitPrice|afterPrice|paymentAmount|ريال|SAR/);
});

test('pages open on request, and administration pages stay administration-only', () => {
  for (const id of ['requests', 'scan', 'patientsdb', 'stats', 'entry']) assert.match(block, new RegExp(`\\{id:'${id}',[^\\n]*admin:true\\}`), `${id} is admin-only`);
  for (const id of ['plans', 'quick', 'lab', 'display']) assert.doesNotMatch(block, new RegExp(`\\{id:'${id}',[^\\n]*admin:true\\}`));
  assert.match(block, /if\(page\.admin&&!yahyaAssistantIsAdmin\(\)\)\{yahyaAssistantAddMessage\(/);
  assert.match(block, /if\(!verb&&!bare\)return false;/, 'a how-to question that merely mentions a page does not navigate');
});

test('quick lists match whole words, so «تم التواصل» is not read as «وصل»', () => {
  const normalize = v => String(v || '').toLocaleLowerCase('ar').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/[\u064B-\u065F]/g, '');
  const tokens = q => normalize(q).replace(/[؟?!.,،]/g, ' ').split(/\s+/).filter(Boolean);
  const arrived = ['وصل', 'وصلوا', 'واصل', 'واصلين', 'الواصلين', 'الواصل', 'arrived'];
  assert.equal(tokens('من وصل؟').some(t => arrived.includes(t)), true);
  assert.equal(tokens('تم التواصل مع المريض').some(t => arrived.includes(t)), false);
  assert.match(block, /\(list\.tokens\|\|\[\]\)\.some\(token=>tokens\.includes\(yahyaAssistantNormalize\(token\)\)\)/);
  for (const id of ['needappt', 'arrived', 'waiting', 'unpaid', 'nofile', 'done', 'next']) assert.match(block, new RegExp(`\\{id:'${id}'`));
});

test('patient summary is a card built with textContent (no HTML injection)', () => {
  assert.match(block, /function yahyaAssistantPatientCard\(patient\)/);
  const card = block.slice(block.indexOf('function yahyaAssistantPatientCard'), block.indexOf('const yahyaAssistantReminderState'));
  assert.doesNotMatch(card, /innerHTML/);
  assert.match(card, /name\.textContent=record\.name/);
});

test('reminder for patients who asked for an appointment: admin only, from the same list, at most every 30 minutes unless the count grows', () => {
  assert.match(block, /if\(!yahyaAssistantIsAdmin\(\)\|\|VIEW_MODE!=='admin'\)\{if\(asked\)yahyaAssistantAddMessage\(/);
  assert.match(block, /const items=needAppointmentItems\(\);/);
  assert.match(block, /Date\.now\(\)-yahyaAssistantReminderState\.at>30\*60\*1000\|\|count>yahyaAssistantReminderState\.count/);
  assert.match(block, /run:\(\)=>needAppointmentAdd\(item\.id\)/, 'one tap from the reminder to booking');
  assert.match(dash, /renderNeedAppointment\(\);yahyaAssistantReminderBadge\(\);/);
  assert.match(css, /\.yahya-message-actions \.yahya-message-action\{min-height:44px;/);
});

// طلب المالك 2026-12-31: من وظائف حسينة طلب الاتصال بالمريض المتأخر
test('late-patient call reminder: 10 minutes past the start, today only, call link only for a valid Saudi mobile', () => {
  assert.match(block, /const YAHYA_LATE_AFTER_MINUTES=10;/);
  assert.match(block, /if\(selectedDate&&selectedDate!==today\(\)\)return\[\];/, 'never for a past or future day');
  assert.match(block, /\['waiting','late'\]\.includes\(p\.status\)&&p\.start/, 'arrived, done and cancelled patients are never called');
  assert.match(block, /return \/\^05\\d\{8\}\$\/\.test\(digits\)\?digits:/);
  assert.match(block, /run:\(\)=>\{location\.href=`tel:\$\{phone\}`\}/, 'opens the phone dialler — nothing is sent on the clinic’s behalf');
  assert.match(block, /Date\.now\(\)-Number\(yahyaAssistantReminderState\.lateAt\|\|0\)>10\*60\*1000\|\|late>Number\(yahyaAssistantReminderState\.lateCount\|\|0\)/);
  // محاكاة حساب التأخر
  const lateOf = (startMs, nowMs) => Math.floor((nowMs - startMs) / 60000);
  assert.equal(lateOf(0, 9 * 60000) >= 10, false);
  assert.equal(lateOf(0, 10 * 60000) >= 10, true);
});

// طلب المالك 2026-12-31: تذكير بتأكيد مواعيد الغد وإرسالها للطبيب
test('daily reminders: confirm tomorrow’s appointments from 2 PM, send them to the doctor from 8 PM, only when tomorrow is a working day', () => {
  assert.match(block, /\{id:'confirm',fromHour:14,ar:'تواصل مع مرضى الغد وأكّد مواعيدهم'/);
  assert.match(block, /\{id:'send',fromHour:20,ar:'أرسل مواعيد الغد للطبيب'/);
  assert.match(block, /if\(!\[0,1,2,3\]\.includes\(tomorrow\.weekday\)\)return\[\];/, 'Sunday–Wednesday, the same working days as the header counter');
  assert.match(readFileSync(new URL('../ui-v2.js', import.meta.url), 'utf8'), /const isWork=d=>d\.getDay\(\)<=3;/);
  assert.match(block, /if\(VIEW_MODE!=='admin'\)return\[\];/, 'not on the doctor screen');
  // محاكاة: الأحد 20:30 بتوقيت الرياض ← المهمتان مستحقتان؛ الأربعاء (غده الخميس) ← لا شيء
  const due = (weekdayTomorrow, hour, done = []) => [0, 1, 2, 3].includes(weekdayTomorrow) ? [['confirm', 14], ['send', 20]].filter(([id, from]) => hour >= from && !done.includes(id)).map(([id]) => id) : [];
  assert.deepEqual(due(1, 20), ['confirm', 'send']);
  assert.deepEqual(due(1, 15), ['confirm']);
  assert.deepEqual(due(1, 21, ['confirm']), ['send']);
  assert.deepEqual(due(4, 21), []);
  assert.match(block, /localStorage\.setItem\(YAHYA_TASKS_KEY,JSON\.stringify\(\{date:yahyaAssistantRiyadhDay\(\)\.date,done:/, 'done is per device and resets each day');
});

// طلب المالك 2026-12-31: خيار «هدوء حسينة نصف ساعة»
test('quiet mode: 30 minutes, hides the badge and the automatic reminders, direct questions still work, per device', () => {
  assert.match(block, /YAHYA_QUIET_MS=30\*60\*1000/);
  assert.match(block, /if\(!count\|\|yahyaAssistantIsQuiet\(\)\)\{badge\?\.remove\(\);return\}/);
  assert.equal((block.match(/if\(yahyaAssistantIsQuiet\(\)\|\|panel\.hidden/g) || []).length, 3, 'all three automatic reminders respect quiet mode');
  assert.match(block, /return until>Date\.now\(\)\?until:0/, 'ends by itself');
  assert.doesNotMatch(block.slice(block.indexOf('function yahyaAssistantListAnswer'), block.indexOf('function yahyaAssistantPatientCard')), /yahyaAssistantIsQuiet/, 'asking her directly is never blocked');
  assert.match(block, /en\?'🔕 Quiet for 30 min':'🔕 هدوء نصف ساعة'/);
  assert.match(css, /\.yahya-quick-quiet\{min-height:44px;/);
});
