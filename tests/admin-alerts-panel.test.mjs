import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';

const read = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');

test('bookings alert is a sticky bar at the top of the admin page that opens the separate bookings screen', async () => {
  const js = await read('ui-v2.js');
  const css = await read('ui-v2.css');
  assert.match(js, /alertsBox\.id='v2AdminAlerts'/);
  assert.match(js, /app\.insertBefore\(alertsBox,root\)/, 'placed above the patient list, under the page switcher');
  assert.match(js, /window\.addEventListener\('bestcare:alerts',renderAlerts\)/, 'driven by the existing requests load, no new polling');
  assert.match(js, /<a class="v2-al-bar" href="\.\/appointment-requests\.html">/, 'the bar opens the full bookings screen');
  assert.match(js, /href="\.\/appointment-requests\.html\?focus=\$\{encodeURIComponent\(i\.id\)\}"/, 'each alert opens that request in full screen');
  assert.match(js, /\.slice\(0,2\);/, 'at most two alert lines: no clutter on the admin page');
  assert.match(js, /T\('متابعة الحجوزات','Bookings follow-up'\)/);
  assert.match(css, /#v2AdminAlerts\{position:sticky;top:8px;z-index:30;/);
  assert.doesNotMatch(js, /fetch\(['"`]\/api\/appointment-requests/, 'ui-v2 does not fetch requests itself');
});

test('booked requests are faded but stay interactive, and no longer count as overdue alerts', async () => {
  const css = await read('ui-v2.css');
  const dash = await read('dashboard.js');
  const page = await read('admin-notifications.js');
  const pageHtml = await read('admin-notifications.html');
  assert.match(css, /#v2AdminAlerts \.v2-al-item\.st-booked\{opacity:\.55;filter:saturate\(\.4\)\}/);
  assert.match(css, /\.st-booked:hover,body\.ui-v2 #v2AdminAlerts \.v2-al-item\.st-booked:focus-within\{opacity:1;filter:none\}/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)/);
  assert.match(dash, /item\.status!=='closed'&&item\.status!=='booked'&&Date\.now\(\)/, 'badge count ignores booked requests');
  assert.match(dash, /adminAlerts\(\)\{\n\s+if\(VIEW_MODE!=='admin'\|\|authUser\?\.role!=='admin'\)return null;/, 'admin only');
  assert.match(dash, /setAppointmentRequestStatus\(id,status,button\)\{if\(!\['new','contacted','no_answer','booked','closed'\]\.includes\(status\)\)return;/);
  assert.match(page, /const isOverdue=item=>item\.status!=='closed'&&item\.status!=='booked'&&/);
  assert.match(page, /is-booked/);
  assert.match(pageHtml, /\.alert-card\.is-booked\{opacity:\.6/);
});

test('alerts are ranked by what needs action: urgent from doctor, reactivated, no answer, then new', async () => {
  const js = await read('ui-v2.js');
  const css = await read('ui-v2.css');
  assert.match(js, /const rank=i=>!\(i\.status==='new'\|\|i\.status==='no_answer'\|\|i\.reactivated\)\?4:i\.urgentDoctor\?0:i\.reactivated\?1:i\.status==='no_answer'\?2:3;/);
  assert.match(js, /class="v2-al-count"/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{body\.ui-v2 #v2AdminAlerts\.has-need \.v2-al-bar \.v2-al-count\{animation:none\}\}/);
});

test('وارد الخطط السريعة مطوي إلى عدّاد لافت، وضغطة تفتح القائمة', () => {
  const ui = readFileSync(new URL('../ui-v2.js', import.meta.url), 'utf8'), css = readFileSync(new URL('../ui-v2.css', import.meta.url), 'utf8');
  assert.match(ui, /toggle\.id='v2PlansToggle'/); assert.match(ui, /inbox\.classList\.toggle\('v2-plans-collapsed',!open\)/); assert.match(ui, /let open=false;/);
  assert.match(css, /#adminQuickPlanInbox\.v2-plans-collapsed:not\(\.is-empty\) :is\(#adminQuickPlanScope,#adminQuickPlanMessage,#adminQuickPlanLists/);
  assert.match(css, /\.v2-plans-toggle\{display:inline-flex;align-items:center;justify-content:center;min-height:44px/); assert.match(css, /@keyframes v2PlansPulse/);
});

test('عدّاد «تحتاج إجراء» في شريط الإدارة يطابق تبويب شاشة الحجوزات: «تم التواصل» لا يُحسب', () => {
  const ui = readFileSync(new URL('../ui-v2.js', import.meta.url), 'utf8'), page = readFileSync(new URL('../appointment-requests.js', import.meta.url), 'utf8');
  assert.match(ui, /const need=open\.filter\(i=>rank\(i\)<4\)\.length;/); assert.doesNotMatch(ui, /need=open\.length/);
  assert.match(ui, /const rank=i=>!\(i\.status==='new'\|\|i\.status==='no_answer'\|\|i\.reactivated\)\?4:i\.urgentDoctor\?0:i\.reactivated\?1:i\.status==='no_answer'\?2:3;/);
  assert.match(page, /const needsAction=item=>item\.status==='new'\|\|item\.status==='no_answer'\|\|reactivated\(item\);/);
});
