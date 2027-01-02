import test from 'node:test';
process.env.BOOKING_CALENDAR_CACHE_MS = '0';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { seed, call, getStore } from './qa3-server-harness.mjs';

const handler = (await import('../netlify/functions/appointment-requests.mjs')).default;
const read = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
const days = () => getStore({ name: 'clinic-dashboard-days', consistency: 'strong' });
const fake = (n, status = 'waiting') => Array.from({ length: n }, (_, i) => ({ id: `t${i}`, name: `مريض تجريبي ${i}`, start: '17:00', status }));

test('booking days follow the dashboard day list: full closes, a cancellation reopens', async () => {
  await seed();
  const open = await call(handler, null, 'GET', '/api/appointment-requests?public=calendar');
  assert.equal(open.status, 200);
  const [first, second] = open.data.days.filter(day => !day.closed).map(day => day.date);
  assert.equal(open.data.capacityLinked, false);
  assert.equal(open.data.days[0].full, undefined);

  assert.equal((await call(handler, 'doctor', 'PUT', '/api/appointment-requests?settings=booking-capacity', { clinicId: 'clinic-3', perDay: 3 })).status, 403);
  assert.equal((await call(handler, 'admin', 'PUT', '/api/appointment-requests?settings=booking-capacity', { clinicId: '', perDay: 3 })).status, 400);
  assert.equal((await call(handler, 'admin', 'PUT', '/api/appointment-requests?settings=booking-capacity', { clinicId: 'clinic-3', perDay: 2.5 })).status, 400);
  const saved = await call(handler, 'admin', 'PUT', '/api/appointment-requests?settings=booking-capacity', { clinicId: 'clinic-3', perDay: 3 });
  assert.equal(saved.status, 200);
  assert.deepEqual(saved.data.capacity, { clinicId: 'clinic-3', perDay: 3, auto: false });

  await days().setJSON(`clinics/clinic-3/days/${first}`, { patients: fake(3) });
  await days().setJSON(`clinics/clinic-3/days/${second}`, { patients: fake(2) });
  let calendar = (await call(handler, null, 'GET', '/api/appointment-requests?public=calendar')).data;
  const day = date => calendar.days.find(entry => entry.date === date);
  assert.equal(calendar.capacityLinked, true);
  assert.equal(day(first).full, true); assert.equal(day(first).left, 0);
  assert.equal(day(second).full, false); assert.equal(day(second).left, 1);
  /* العام لا يرى إلا العدد المتبقي */
  assert.doesNotMatch(JSON.stringify(calendar), /مريض|name|patients|clinic-3/);

  const request = date => call(handler, null, 'POST', '/api/appointment-requests', { name: 'طالب تجريبي', phone: '0500000093', service: 'examination', startedAt: Date.now() - 5000, source: 'dr-yahyahadi', preferredDate: date });
  const refused = await request(first);
  assert.equal(refused.status, 400); assert.match(refused.data.error, /fully booked/);

  /* إلغاء موعد واحد يعيد فتح اليوم */
  await days().setJSON(`clinics/clinic-3/days/${first}`, { patients: [...fake(2), { id: 'c', name: 'مريض تجريبي ملغى', status: 'cancel' }] });
  calendar = (await call(handler, null, 'GET', '/api/appointment-requests?public=calendar')).data;
  assert.equal(day(first).full, false); assert.equal(day(first).left, 1);

  /* بلا عيادة: الربط معطّل */
  await call(handler, 'admin', 'PUT', '/api/appointment-requests?settings=booking-capacity', { clinicId: '', perDay: 0 });
  calendar = (await call(handler, null, 'GET', '/api/appointment-requests?public=calendar')).data;
  assert.equal(calendar.capacityLinked, false);
});

test('booking and admin pages show full days and the capacity link', async () => {
  const js = await read('appointment-request.js'), admin = await read('appointment-requests.js'), html = await read('appointment-requests.html');
  assert.match(js, /b\.disabled=Boolean\(day\.closed\|\|day\.full\)/);
  assert.match(js, /T\('ممتلئ','Full'\)/); assert.match(js, /T\('باقي '\+day\.left,day\.left\+' left'\)/);
  assert.match(admin, /settings=booking-capacity/);
  assert.match(html, /id="capClinic"/); assert.match(html, /id="capPerDay"/);
});

test('capacity follows the day schedule itself: a full 5-10 pm list closes the day, a cancellation reopens it', async () => {
  await seed();
  const { scheduleLoad, minutesOf } = (await import('../netlify/functions/appointment-requests.mjs')).__test;
  assert.equal(minutesOf('17:30'), 1050); assert.equal(minutesOf('5:30 PM'), 1050); assert.equal(minutesOf('٥'), -1);
  const slot = (start, end, status = 'waiting') => ({ id: start, name: 'مريض تجريبي', start, end, status });
  /* الجدول مفتوح 2 ظهرًا – 10 مساءً: 16 موعدًا من 30 دقيقة */
  const fullDay = ['14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00'].map((start, i) => slot(start, `${15 + i}:00`));
  assert.deepEqual(scheduleLoad(fullDay), { booked: 8, slotsLeft: 0 });
  assert.deepEqual(scheduleLoad([]), { booked: 0, slotsLeft: 16 });
  assert.equal(scheduleLoad([slot('14:00', '14:30')]).slotsLeft, 15, 'afternoon appointments use capacity');
  assert.equal(scheduleLoad([slot('17:00', '17:30'), slot('09:00', '10:00')]).slotsLeft, 15, 'outside working hours does not use capacity');
  assert.equal(scheduleLoad([slot('17:00', '')]).slotsLeft, 15, 'no end time counts as one slot');
  assert.equal(scheduleLoad([{ id: 'u', status: 'waiting' }]).slotsLeft, 15, 'no time at all still uses one slot');

  /* عيادة الدكتور تُعرف تلقائيًا من اسم الطبيب عندما لا تحدد الإدارة شيئًا */
  await getStore({ name: 'clinic-dashboard-config' }).setJSON('clinics', { clinics: [{ id: 'clinic-1', doctorName: 'د. آخر', active: true }, { id: 'clinic-3', doctorName: 'د. يحيى هادي', active: true }] });
  let calendar = (await call(handler, null, 'GET', '/api/appointment-requests?public=calendar')).data;
  assert.equal(calendar.capacityLinked, true);
  const first = calendar.days.find(day => !day.closed).date, day = () => calendar.days.find(entry => entry.date === first);
  assert.equal(day().left, 16); assert.equal(day().full, false);
  await days().setJSON(`clinics/clinic-3/days/${first}`, { patients: fullDay });
  calendar = (await call(handler, null, 'GET', '/api/appointment-requests?public=calendar')).data;
  assert.equal(day().full, true);
  await days().setJSON(`clinics/clinic-3/days/${first}`, { patients: [...fullDay.slice(0, 7), { ...fullDay[7], status: 'cancel' }] });
  calendar = (await call(handler, null, 'GET', '/api/appointment-requests?public=calendar')).data;
  assert.equal(day().full, false); assert.equal(day().left, 2);
  const settings = (await call(handler, 'admin', 'GET', '/api/appointment-requests?settings=booking-capacity')).data;
  assert.equal(settings.capacity.clinicId, 'clinic-3'); assert.equal(settings.capacity.auto, true);
});
