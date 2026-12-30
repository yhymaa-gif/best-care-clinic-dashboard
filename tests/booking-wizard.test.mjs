// طلب موعد بالأزرار + أيام الإجازة/الإغلاق (طلب د. يحيى 2026-12-26). كل البيانات مصطنعة.
import test from 'node:test';
process.env.BOOKING_CALENDAR_CACHE_MS = '0';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { seed, call, getStore } from './qa3-server-harness.mjs';
const mod = await import('../netlify/functions/appointment-requests.mjs');
const api = mod.default, t = mod.__test;
const read = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
const req = (who, method, body, qs = '') => call(api, who, method, `/api/appointment-requests${qs}`, body);
const base = (extra = {}) => ({ name: 'مراجع تجريبي', phone: '0500000091', service: 'examination', startedAt: Date.now() - 5000, source: 'dr-yahyahadi', ...extra });

test('booking calendar lists only upcoming working days (Sun–Wed), starting tomorrow, and marks closed days', () => {
  const now = Date.UTC(2026, 11, 26, 8); // السبت 26 ديسمبر 2026، 11:00 الرياض
  const calendar = t.bookingCalendar([{ date: '2026-12-28', reason: 'إجازة' }], now);
  assert.equal(calendar.today, '2026-12-26');
  assert.deepEqual(calendar.days.slice(0, 5).map(day => [day.date, day.closed]), [['2026-12-27', false], ['2026-12-28', true], ['2026-12-29', false], ['2026-12-30', false], ['2027-01-03', false]]);
  assert.ok(calendar.days.every(day => t.WORK_WEEKDAYS.includes(day.weekday)), 'no Thu/Fri/Sat');
  assert.equal(calendar.days.filter(day => !day.closed).length, 12, 'closed days do not reduce the number of open choices');
});

test('public calendar needs no login and exposes dates only (no closure reasons)', async () => {
  await seed();
  const tomorrowish = t.bookingCalendar([]).days[1].date;
  assert.equal((await req('admin', 'PUT', { closedDays: [{ date: tomorrowish, reason: 'سبب داخلي' }] }, '?settings=closed-days')).status, 200);
  const res = await req(null, 'GET', null, '?public=calendar');
  assert.equal(res.status, 200);
  assert.equal(res.data.days.find(day => day.date === tomorrowish).closed, true);
  assert.doesNotMatch(JSON.stringify(res.data), /سبب داخلي/);
});

test('closed-days settings: admin only, validated, and reflected on the booking page calendar', async () => {
  await seed();
  assert.equal((await req('doctor', 'PUT', { closedDays: [] }, '?settings=closed-days')).status, 403);
  assert.equal((await req(null, 'GET', null, '?settings=closed-days')).status, 401);
  assert.equal((await req('admin', 'PUT', { closedDays: [{ date: '2026-02-31' }] }, '?settings=closed-days')).status, 400);
  assert.equal((await req('admin', 'PUT', { closedDays: 'x' }, '?settings=closed-days')).status, 400);
  const day = t.bookingCalendar([]).days[0].date;
  const saved = await req('admin', 'PUT', { closedDays: [{ date: day, reason: ' إجازة  ' }, { date: day, reason: 'مكرر' }] }, '?settings=closed-days');
  assert.deepEqual(saved.data.closedDays, [{ date: day, reason: 'إجازة' }]);
  assert.equal((await req('admin', 'GET', null, '?settings=closed-days')).data.calendar.days[0].closed, true);
  const reopened = await req('admin', 'PUT', { closedDays: [] }, '?settings=closed-days');
  assert.equal(reopened.data.calendar.days[0].closed, false);
});

test('request with a preferred working day reaches the dashboard list; ID is optional', async () => {
  await seed();
  const day = t.bookingCalendar([]).days[2].date;
  const sent = await req(null, 'POST', base({ preferredDate: day, preferredPeriod: 'evening' }));
  assert.equal(sent.status, 201);
  const list = await req('admin', 'GET', null, '?limit=10');
  assert.equal(list.data.requests.length, 1);
  const record = list.data.requests[0];
  assert.equal(record.preferredDate, day);
  assert.equal(record.preferredPeriod, 'evening');
  assert.equal(record.identity, '');
  assert.equal(record.status, 'new');
  assert.equal(record.source, 'dr-yahyahadi');
});

test('a closed day, a non-working day or a past day is rejected; a bad ID is rejected; "any day" is accepted', async () => {
  await seed();
  const calendar = t.bookingCalendar([]);
  const closedDay = calendar.days[0].date;
  await req('admin', 'PUT', { closedDays: [{ date: closedDay }] }, '?settings=closed-days');
  assert.equal((await req(null, 'POST', base({ preferredDate: closedDay }))).status, 400);
  const friday = (() => { const d = new Date(`${calendar.today}T00:00:00Z`); do { d.setUTCDate(d.getUTCDate() + 1); } while (d.getUTCDay() !== 5); return d.toISOString().slice(0, 10); })();
  assert.equal((await req(null, 'POST', base({ phone: '0500000092', preferredDate: friday }))).status, 400);
  assert.equal((await req(null, 'POST', base({ phone: '0500000093', preferredDate: calendar.today }))).status, 400);
  assert.equal((await req(null, 'POST', base({ phone: '0500000094', identity: '123' }))).status, 400);
  const any = await req(null, 'POST', base({ phone: '0500000095', preferredDate: '', preferredPeriod: 'any' }));
  assert.equal(any.status, 201);
  const stored = [...getStore({ name: 'clinic-appointment-requests' }).values.entries()].filter(([key]) => key.startsWith('requests/'));
  assert.equal(stored.length, 1, 'only the valid request was stored');
  assert.equal(stored[0][1].preferredDate, '');
});

test('old records without a preferred day still load', () => {
  const record = t.publicRecord({ id: 'x', name: 'قديم', phone: '0500000001', service: 'examination', createdAt: 1 });
  assert.equal(record.preferredDate, '');
  assert.equal(record.preferredPeriod, '');
  assert.equal(t.publicRecord({ preferredDate: '2026-13-40', preferredPeriod: 'noon' }).preferredDate, '');
});

test('booking page is a button wizard wired to the calendar, and the dashboard shows the preference and manages closed days', async () => {
  const html = await read('appointment-request.html'), js = await read('appointment-request.js'), css = await read('appointment-request.css');
  const admin = await read('appointment-requests.js'), adminHtml = await read('appointment-requests.html'), v2 = await read('ui-v2.js'), dash = await read('dashboard.js'), sw = await read('service-worker.js');
  assert.doesNotMatch(html, /<select/, 'no dropdowns');
  assert.doesNotMatch(html, /\son[a-z]+=/, 'no inline handlers (CSP)');
  assert.match(html, /id="serviceTiles" role="radiogroup"/);
  assert.match(html, /id="dayGrid" role="radiogroup"/);
  assert.match(js, /fetch\('\/api\/appointment-requests\?public=calendar'/);
  assert.match(js, /preferredDate:state\.anyDay\?'':state\.date,website:/);
  assert.doesNotMatch(js, /preferredPeriod|morning|evening/, 'no morning/evening choice');
  assert.match(js, /الدكتور متواجد من الساعة 5 عصرًا حتى 10 مساءً/);
  assert.match(js, /اختيارك مبدئي وغير نهائي/);
  assert.match(js, /b\.disabled=Boolean\(day\.closed\|\|day\.full\)/, 'closed days cannot be chosen');
  assert.match(css, /\.tile\{[^}]*min-height:96px/);
  assert.match(css, /\.primary,\.ghost\{min-height:54px/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)/);
  assert.match(admin, /اليوم المفضل \(غير نهائي\)/);
  assert.match(admin, /method:'PUT',headers:\{'content-type':'application\/json'\},credentials:'include',body:JSON\.stringify\(\{closedDays:next\}\)/);
  assert.match(adminHtml, /id="closedDays"/);
  assert.match(dash, /preferredDate:\/\^\\d\{4\}-\\d\{2\}-\\d\{2\}\$\/\.test\(item\.preferredDate\|\|''\)\?item\.preferredDate:''/);
  // اليوم المفضل يظهر في صف الطلب بشاشة «متابعة الحجوزات» المنفصلة
  assert.match(await read('appointment-requests.js').catch(() => ''), /day\?' · 📅 '\+escape\(day\)/);
  assert.match(sw, /'\.\/appointment-request\.css'/);
});

test('service tiles: consultation and "continue my previous plan" added; cleaning and implants removed from the booking page only', async () => {
  const js = await read('appointment-request.js'), dash = await read('dashboard.js'), admin = await read('appointment-requests.js');
  assert.match(js, /\['consultation','استشارة','Consultation'\],\['continue_plan','إكمال خطتي العلاجية السابقة'/);
  assert.doesNotMatch(js, /\['cleaning',|\['implants',/);
  assert.ok(t.serviceValues.includes('consultation') && t.serviceValues.includes('continue_plan'));
  assert.ok(t.serviceValues.includes('cleaning') && t.serviceValues.includes('implants'), 'old requests keep their service');
  assert.equal(t.publicRecord({ service: 'continue_plan' }).service, 'continue_plan');
  for (const source of [dash, admin]) assert.match(source, /consultation:'استشارة',continue_plan:'إكمال خطة علاجية سابقة'/);
  await seed();
  const sent = await req(null, 'POST', base({ phone: '0500000096', service: 'continue_plan' }));
  assert.equal(sent.status, 201);
  assert.equal((await req('admin', 'GET', null, '?limit=5')).data.requests[0].service, 'continue_plan');
});

test('/location short link points to the same Google place as the review link', async () => {
  const config = await read('netlify.toml');
  const place = config.match(/placeid=([A-Za-z0-9_-]+)/)[1];
  assert.match(config, new RegExp(`from = "/location"\\n  to = "https://www\\.google\\.com/maps/search/\\?api=1&query=[^"]+&query_place_id=${place}"\\n  status = 302`));
});

test('booking page says it is for Dr. Yahya only, and its icons animate (with reduced-motion respected)', async () => {
  const js = await read('appointment-request.js'), css = await read('appointment-request.css'), html = await read('appointment-request.html');
  assert.match(js, /هذا الحجز خاص بعيادة الدكتور يحيى هادي فقط/);
  assert.match(js, /حجز موعد مع د\. يحيى هادي/);
  assert.match(html, /id="doctorLine"/);
  assert.match(css, /\.tile \.ic\{[^}]*animation:bob 3\.2s ease-in-out infinite/);
  assert.match(css, /\.tile\[aria-checked="true"\] \.ic\{animation:picked/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{\*\{transition:none!important;animation:none!important\}\}/);
});

test('booking link: preview card tags, clean /book address, drawn icons', async () => {
  const html = await read('appointment-request.html'), js = await read('appointment-request.js'), toml = await read('netlify.toml'), sw = await read('service-worker.js');
  assert.match(html, /property="og:image" content="https:\/\/bestcaredentalclinicsdash\.netlify\.app\/assets\/og-booking\.jpg"/);
  assert.match(html, /property="og:title" content="احجز موعدك مع د\. يحيى هادي"/);
  assert.match(html, /name="twitter:card" content="summary_large_image"/);
  assert.match(html, /rel="apple-touch-icon"/);
  const { stat } = await import('node:fs/promises');
  const size = (await stat(new URL('../assets/og-booking.jpg', import.meta.url))).size;
  assert.ok(size > 10000 && size < 300000, `og image size ${size}`);
  assert.match(toml, /from = "\/book"\s+to = "\/appointment-request\.html"\s+status = 200/);
  assert.match(js, /test\(location\.pathname\)\?'dr-yahyahadi':'direct'/);
  assert.match(sw, /if\(page==='book'\)return '\.\/appointment-request\.html';/);
  assert.match(js, /const ICONS=\{/);
  assert.match(js, /createElementNS\(SVGNS,'svg'\)/);
  assert.doesNotMatch(js.slice(js.indexOf('const SERVICES=['), js.indexOf('const WEEKDAYS=')), /[🔍⚡🦷🩺👑✨💬📋➕]/u);
  assert.doesNotMatch(js, /innerHTML/);
});

test('booking header shows the doctor photo with an animated ring', async () => {
  const html = await read('appointment-request.html'), css = await read('appointment-request.css');
  assert.match(html, /class="me" src="\.\/assets\/dr-yahya\.webp"[^>]*alt="د\. يحيى هادي"/);
  assert.match(css, /\.avatar::before\{[^}]*conic-gradient[^}]*animation:spin 6s linear infinite/);
  const { stat } = await import('node:fs/promises');
  assert.ok((await stat(new URL('../assets/dr-yahya.webp', import.meta.url))).size < 40000);
});

test('booking assistant: approved ready answers, keyword matching, no network and no storage', async () => {
  const src = await read('booking-assistant.js'), html = await read('appointment-request.html');
  assert.match(html, /id="baFab"/); assert.match(html, /booking-assistant\.js\?v=/);
  assert.doesNotMatch(src, /XMLHttpRequest|localStorage|sessionStorage|innerHTML/);
  // الاتصال الوحيد المسموح: فهم السؤال الحر عبر دالة العيادة نفسها
  assert.deepEqual(src.match(/fetch\('[^']*'/g), ["fetch('/api/booking-assistant'"]);
  const win = {}, doc = { documentElement: { lang: 'ar' }, readyState: 'loading', addEventListener() {}, getElementById: () => null };
  new Function('window', 'document', src)(win, doc);
  const { match, topics } = win.BookingAssistant;
  const one = (q, id) => assert.deepEqual(match(q), [id], q);
  one('بكم الحشوة؟', 'p_filling'); one('كم سعر علاج العصب', 'p_rct'); one('أسعار العدسات', 'p_veneer');
  one('كم جلسة', 'sessions'); one('هل فيه تقسيط', 'installments'); one('تقبلون التأمين؟', 'insurance');
  one('وين موقع العيادة', 'location'); one('عندي ألم شديد', 'urgent'); one('ابغى الغي الموعد', 'cancel');
  one('هل تسوون زراعة', 'referred'); one('عمر ولدي 9', 'children'); one('how much is a crown', 'p_crown');
  one('هل عندكم عروض؟', 'offers'); one('فيه خصم', 'offers');
  assert.equal(topics.offers.a[0], 'تابع حسابات العيادة وتأكد بنفسك.');
  assert.deepEqual(match('xyz'), []);
  assert.match(topics.p_exam.a[0], /150 ريال في غير أوقات العروض/);
  assert.match(topics.p_filling.a[0], /450/); assert.match(topics.p_rct.a[0], /1000/); assert.match(topics.p_rerct.a[0], /1100/);
  assert.match(topics.p_crown.a[0], /1650/); assert.match(topics.p_veneer.a[0], /2000/); assert.match(topics.p_whitening.a[0], /500/);
  assert.match(topics.aftercare.a[0], /الأدوية يحددها الطبيب فقط/);
  assert.doesNotMatch(topics.aftercare.a[0], /ملغ|mg|حبة|بروفين|بنادول|اموكس/);
  for (const [id, t] of Object.entries(topics)) { assert.equal(t.q.length, 2, id); assert.equal(t.a.length, 2, id); for (const n of t.next || []) assert.ok(topics[n], `${id} -> ${n}`); }
});

test('booking page is always light with a white background; map chip stands out; assistant stays above the browser bar', async () => {
  const html = await read('appointment-request.html'), css = await read('appointment-request.css');
  assert.match(html, /<html lang="ar" dir="rtl" data-theme="light" data-force-theme="light">/);
  assert.match(await read('theme-boot.js'), /dataset\.forceTheme==='light'\)theme='light'/);
  assert.match(css, /html,body\{background:#ffffff\}/);
  assert.match(css, /a\.fact\.fact-map\{[^}]*background:var\(--coral\)[^}]*animation:mapPulse/);
  assert.match(css, /100dvh - 150px/);
});
