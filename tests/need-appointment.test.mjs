// طلب المالك 2026-12-31: قائمة «يحتاج موعد» في شاشة الإدارة، تتغذى من رابط الحجز وطلبات الطبيب، وتتناقص عند الحجز.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const dash = readFileSync(new URL('../dashboard.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../ui-v2.css', import.meta.url), 'utf8');
const start = dash.indexOf('function needAppointmentItems()'), end = dash.indexOf('async function refreshAppointmentRequests(');
const block = dash.slice(start, end);

test('the list is built from the requests already loaded — no new fetch, store or timer loop', () => {
  assert.ok(start > 0 && end > start);
  assert.match(block, /\(appointmentRequests\.items\|\|\[\]\)\.filter\(item=>\['new','contacted','no_answer'\]\.includes\(item\.status\)\)/, 'booked and closed requests leave the list');
  assert.doesNotMatch(block, /fetch\(|request\(|setInterval\(|getStore/);
  assert.match(dash, /updateAdminInterventionBadge\(\);renderNeedAppointment\(\);/, 're-rendered whenever the requests are re-rendered');
});

test('priority: urgent doctor requests, then patient-reactivated, then oldest; three missed calls sink to the end', () => {
  assert.match(block, /const rank=item=>misses\(item\)>=3\?3:item\.source==='doctor_earliest'\?0:\(Number\(item\.reactivatedAt\|\|0\)>0&&item\.status==='new'\)\?1:2;/);
  assert.match(block, /sort\(\(a,b\)=>a\.rank-b\.rank\|\|Number\(a\.item\.createdAt\|\|0\)-Number\(b\.item\.createdAt\|\|0\)\)/);
  // محاكاة الترتيب ببيانات مصطنعة
  const misses = item => (item.history || []).filter(e => e.status === 'no_answer').length;
  const rank = item => misses(item) >= 3 ? 3 : item.source === 'doctor_earliest' ? 0 : (Number(item.reactivatedAt || 0) > 0 && item.status === 'new') ? 1 : 2;
  const items = [
    { id: 'link-old', source: 'public', status: 'new', createdAt: 1 },
    { id: 'doctor', source: 'doctor_earliest', status: 'new', createdAt: 5 },
    { id: 'three-misses', source: 'doctor_earliest', status: 'no_answer', createdAt: 0, history: [{ status: 'no_answer' }, { status: 'no_answer' }, { status: 'no_answer' }] },
    { id: 'reactivated', source: 'public', status: 'new', createdAt: 9, reactivatedAt: 9 },
    { id: 'link-new', source: 'public', status: 'contacted', createdAt: 3 },
  ];
  const order = items.map(item => ({ item, rank: rank(item) })).sort((a, b) => a.rank - b.rank || a.item.createdAt - b.item.createdAt).map(e => e.item.id);
  assert.deepEqual(order, ['doctor', 'reactivated', 'link-old', 'link-new', 'three-misses']);
});

test('three actions per name: add to appointments, contacted, no answer — statuses go through the existing PATCH', () => {
  assert.match(block, /data-need-add="\$\{escapeHtml\(item\.id\)\}"/);
  assert.match(block, /data-need-status="contacted"/);
  assert.match(block, /data-need-status="no_answer"/);
  assert.match(block, /updateAppointmentRequestStatus\(mark\.dataset\.needId,mark\.dataset\.needStatus,mark\)/);
  assert.match(block, /sessionStorage\.setItem\('bestcare_appointment_entry_draft_v1'/, 'adding reuses the entry draft that marks the request booked after saving');
  assert.match(block, /request:\{id:item\.id,/);
});

test('admin only, bilingual, escaped, 44px targets, and no duplicate rows in the bookings bar', () => {
  assert.match(block, /if\(VIEW_MODE!=='admin'\|\|authUser\?\.role!=='admin'\)return;/);
  assert.match(block, /en\?'Needs an appointment':'يحتاج موعد'/);
  assert.match(block, /\$\{escapeHtml\(item\.name\|\|'—'\)\}/);
  assert.match(css, /\.need-appt-actions button\{min-height:44px;/);
  assert.match(css, /\.need-appt-tab\{min-height:44px;/);
  assert.match(css, /body:has\(#needAppointmentCard:not\(\[hidden\]\)\) #v2AdminAlerts \.v2-al-rows\{display:none!important\}/);
});
