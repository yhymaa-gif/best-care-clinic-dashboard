import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = name => readFileSync(fileURLToPath(new URL(`../${name}`, import.meta.url)), 'utf8');
await import('../booking-reminder.js');
const R = globalThis.BestCareBookingReminder, MIN = 60 * 1000, now = Date.UTC(2027, 0, 16, 12, 0);   // السبت 15:00 بتوقيت الرياض (داخل الدوام)

test('التذكير المنبثق: التنشيط فورًا، والجديد العادي بعد 15 دقيقة، وعاجل الطبيب من اليوم التالي، ولا تذكير لما تم التعامل معه', () => {
  const items = [
    { id: 'a', name: 'مريض تجريبي ١', status: 'new', at: now - 5 * MIN },
    { id: 'b', name: 'مريض تجريبي ٢', status: 'new', at: now - 20 * MIN },
    { id: 'c', name: 'مريض تجريبي ٣', status: 'contacted', reactivated: true, at: now - MIN },
    { id: 'd', name: 'مريض تجريبي ٤', status: 'new', urgent: true, at: now - MIN },
    { id: 'e', name: 'مريض تجريبي ٥', status: 'contacted', at: now - 90 * MIN },
    { id: 'f', name: 'مريض تجريبي ٦', status: 'no_answer', at: now - 90 * MIN },
    { id: 'g', name: 'مريض تجريبي ٧', status: 'booked', urgent: true, at: now - 90 * MIN },
  ];
  const list = R.due(items, now, {});
  assert.deepEqual(list.map(entry => [entry.id, entry.kind]), [['c', 'reactivated'], ['b', 'waiting']], 'عاجل الطبيب لا يُذكَّر به في يوم إرساله');
  assert.deepEqual(R.due(items, now, {}, 'c').map(entry => entry.id), ['b'], 'الطلب المفتوح حاليًا لا يُنبَّه عنه');
  const DAY = 24 * 60 * MIN, next = now + DAY;
  assert.deepEqual(R.due(items, next, {}).map(entry => entry.id)[0], 'd', 'عاجل الطبيب يتصدر التذكير من اليوم التالي');
  assert.equal(R.due(items, next - 2 * 60 * MIN, {}).length, 0, 'قبل 2 ظهرًا (13:00) لا تذكير');
  assert.equal(R.due(items, next - 61 * MIN, {}).length, 0, '13:59 لا تذكير'); assert.ok(R.due(items, next - 60 * MIN, {}).some(entry => entry.id === 'd'), '14:00 يبدأ التذكير');
  const seenUrgent = R.remember({}, items, R.due(items, next, {}), next);
  assert.equal(R.due(items, next + 29 * MIN, seenUrgent).length, 0); assert.ok(R.due(items, next + 31 * MIN, seenUrgent).some(entry => entry.id === 'd'), 'يتكرر كل 30 دقيقة');
  assert.equal(R.START_HOUR, 14);
});

test('التذكير المنبثق: يتأجل 30 دقيقة بعد عرضه، ويعود فورًا عند تنشيط جديد، وتُنظَّف الذاكرة', () => {
  const items = [{ id: 'b', name: 'مريض تجريبي', status: 'new', at: now - 20 * MIN }, { id: 'c', name: 'مريض تجريبي', status: 'new', reactivated: true, at: now - MIN }];
  const shown = R.due(items, now, {});
  const seen = R.remember({ gone: { key: 'waiting:1', at: 1 } }, items, shown, now);
  assert.deepEqual(Object.keys(seen).sort(), ['b', 'c'], 'طلب لم يعد في القائمة يُحذف من الذاكرة');
  assert.equal(R.due(items, now + 29 * MIN, seen).length, 0);
  assert.deepEqual(R.due(items, now + 31 * MIN, seen).map(entry => entry.id), ['c', 'b'], 'يتكرر ما دام بلا إجراء');
  const again = items.map(item => item.id === 'c' ? { ...item, at: now + 5 * MIN } : item);
  assert.deepEqual(R.due(again, now + 6 * MIN, seen).map(entry => entry.id), ['c'], 'تنشيط جديد يُنبَّه عنه فورًا');
  assert.equal(R.WAIT_MS, 15 * MIN); assert.equal(R.REPEAT_MS, 30 * MIN);
});

test('التذكير المنبثق: مربوط بصفحة الإدارة وشاشة الحجوزات بلا استطلاع جديد ولا بيانات مرضى مخزّنة', () => {
  const js = read('booking-reminder.js'), dash = read('dashboard.js'), ui = read('ui-v2.js'), page = read('appointment-requests.html'), admin = read('appointment-requests.js'), worker = read('service-worker.js');
  assert.doesNotMatch(js, /setInterval|setTimeout|fetch\(/, 'لا استطلاع ولا استدعاء جديد');
  assert.match(js, /next\[entry\.id\]=\{key:entry\.key,at:now\}/, 'المخزَّن: معرّف ووقت فقط');
  assert.match(js, /role','alertdialog'/); assert.match(js, /min-height:44px/); assert.match(js, /prefers-reduced-motion:reduce/);
  assert.match(js, /T\('ذكّرني بعد 30 دقيقة','Remind me in 30 min'\)/); assert.match(js, /data:\{url:'\/appointment-requests\.html'\}/);
  assert.match(dash, /'ui-v2-quickplan-logic\.js','booking-reminder\.js','ui-v2\.js'/);
  assert.match(ui, /window\.BestCareBookingReminder\?\.check\(open\.map\(/);
  assert.match(page, /<script src="\.\/booking-reminder\.js\?v=20261227r2"><\/script>\n<script src="\.\/appointment-requests\.js/);
  assert.match(admin, /R\?\.check\(state\.items\.map\(/); assert.match(admin, /skipId:state\.detailId/);
  assert.match(worker, /'\.\/booking-reminder\.js',/); assert.match(worker, /-hub-screen-attn[^']*'/);
});

test('شاشة الحجوزات: تبويب «عاجل من الطبيب» وحركات لافتة تتوقف مع تقليل الحركة', () => {
  const page = read('appointment-requests.html'), admin = read('appointment-requests.js'), ui = read('ui-v2.js'), css = read('ui-v2.css'), dash = read('dashboard.js');
  assert.match(admin, /\['urgent','⚡ عاجل من الطبيب',urgentOpen\]/); assert.match(admin, /const urgentOpen=item=>item\.source==='doctor_earliest'&&OPEN\.includes\(item\.status\)/);
  assert.match(admin, /<span class="pill urgent">⚡ عاجل من الطبيب<\/span>/); assert.match(admin, /is-fresh/);
  assert.match(page, /\.tabs\{grid-template-columns:repeat\(5,minmax\(0,1fr\)\)\}/);
  assert.match(page, /@media\(prefers-reduced-motion:reduce\)\{\.tabs button\.hot b,[^}]*\.req-row\.is-fresh\{animation:none\}\}/);
  assert.match(ui, /chip\('c-urgent',T\('⚡ عاجل من الطبيب','⚡ Urgent from doctor'\),stats\.urgent\)/); assert.match(ui, /v2-al-bell/); assert.match(ui, /v2-al-bump/);
  assert.match(dash, /urgent:items\.filter\(entry=>entry\.urgentDoctor&&entry\.status!=='booked'\)\.length/);
  assert.match(css, /@keyframes v2alRing/); assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{body\.ui-v2 #v2AdminAlerts\.has-need \.v2-al-bell/);
});

test('شاشة الحجوزات: قائمة الطلبات حاوية مغلقة، فلا يمسح أول عرض الإعدادات والتصفية ولا يتعطل التحديث التالي', () => {
  const page = read('appointment-requests.html');
  const start = page.indexOf('<section id="requestList"'), end = page.indexOf('</section>', start), inside = page.slice(start, end);
  assert.ok(start > 0 && end > start);
  for (const id of ['statusFilter', 'sourceFilter', 'visibleCount', 'updatedAt', 'closedDays', 'capClinic']) {
    assert.ok(!inside.includes(`id="${id}"`), `${id} خارج القائمة`); assert.ok(page.includes(`id="${id}"`), id);
  }
  assert.equal((page.match(/<section\b/g) || []).length, (page.match(/<\/section>/g) || []).length, 'وسوم section متوازنة');
});
