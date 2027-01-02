import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { seed, call, getStore } from './qa3-server-harness.mjs';

const root = new URL('../', import.meta.url);
const read = name => readFile(new URL(name, root), 'utf8');

/* مراجعة أمنية 2026-12-26: هذه الاختبارات تمنع تراجع الحماية مستقبلًا */
test('every server function requires a signed-in user, except the service-token import endpoints', async () => {
  const files = (await readdir(new URL('netlify/functions/', root))).filter(name => name.endsWith('.mjs'));
  const serviceToken = new Set(['appointment-imports.mjs', 'appointment-imports-preview.mjs']);
  const ownSession = new Set(['auth.mjs']);
  for (const name of files) {
    const source = await read(`netlify/functions/${name}`);
    if (serviceToken.has(name)) { assert.match(await read('netlify/functions/lib/appointment-import-handler.mjs'), /secret\.length < 32[\s\S]*timingSafeEqual|timingSafeEqual[\s\S]*secret\.length < 32/); continue; }
    if (ownSession.has(name)) continue;
    // دالة مجدولة (ملخص التنبيهات كل ساعة): تُشغَّل بالجدولة فقط، بلا مسار عام ولا قراءة لأي مدخلات من الطلب
    if (name === 'push-digest.mjs') { assert.match(source, /export const config = \{ schedule: '0 \* \* \* \*' \};/); assert.doesNotMatch(source, /path:|request\.|searchParams|\.json\(\)/); continue; }
    // النسخ الاحتياطي اليومي: دالة مجدولة لا تقرأ أي مدخلات من الطلب
    if (name === 'backup-daily.mjs') { assert.match(source, /export const config = \{ schedule: '30 19 \* \* \*' \};/); assert.doesNotMatch(source, /path:|request\.|searchParams|\.json\(\)/); continue; }
    // دالة الخلفية للنسخ: لا جلسة مستخدم، لكنها ترفض أي طلب بلا رمز يومي مشتق من سر الجلسات (مقارنة ثابتة الزمن)، ولا تُرجع أي بيانات
    if (name === 'backup-run-background.mjs') {
      assert.match(source, /if \(!validRunToken\(secret, dateKey, request\.headers\.get\('x-backup-token'\)\)\) return new Response\(null, \{ status: 403 \}\);/);
      assert.match(await read('netlify/functions/lib/backup-run.mjs'), /timingSafeEqual\(expected, given\)/);
      assert.doesNotMatch(source, /JSON\.stringify\(result\)[\s\S]*new Response\(JSON/);
      continue;
    }
    // سحب النسخة إلى لابتوب المالك: رمز خدمة طويل بمقارنة ثابتة الزمن، GET فقط، والمخرج مشفّر دائمًا، بلا كتابة أو حذف
    if (name === 'backup-export.mjs') {
      assert.match(source, /String\(secret \|\| ''\)\.length < 32[\s\S]*timingSafeEqual\(a, b\)/);
      assert.match(source, /if \(!authorized\(secret, request\.headers\.get\('x-backup-token'\)\)\) return json\(\{ error: 'Forbidden' \}, 403\);/);
      assert.match(source, /if \(request\.method !== 'GET'\) return json\(\{ error: 'Method not allowed' \}, 405\);/);
      assert.match(source, /const file = encryptForDownload\(Buffer\.from\(data\), key\);/);
      assert.doesNotMatch(source, /\.set\(|\.setJSON\(|\.delete\(/);
      continue;
    }
    assert.match(source, /requireUser\(/, `${name} must call requireUser`);
  }
});

test('session cookie is HttpOnly, Secure and SameSite; passwords use scrypt; comparisons are timing-safe', async () => {
  const auth = await read('netlify/functions/auth.mjs');
  assert.match(auth, /HttpOnly; Secure; SameSite=Lax/);
  assert.match(auth, /scryptSync\(/); assert.match(auth, /timingSafeEqual\(/);
  assert.match(auth, /consumeRateLimit\(/, 'sign-in attempts are rate limited');
});

test('security headers and a strict content security policy stay in place', async () => {
  const toml = await read('netlify.toml');
  for (const header of ['X-Content-Type-Options = "nosniff"', 'X-Frame-Options = "DENY"', 'Strict-Transport-Security = "max-age=63072000', 'Referrer-Policy = "strict-origin-when-cross-origin"']) assert.ok(toml.includes(header), header);
  const csp = /Content-Security-Policy = "([^"]+)"/.exec(toml)[1];
  assert.match(csp, /default-src 'self'/); assert.match(csp, /script-src 'self'( 'wasm-unsafe-eval')?(;|$)/); assert.doesNotMatch(csp, /'unsafe-eval'|script-src[^;]*'unsafe-inline'|script-src[^;]*(https?:|\*)/); assert.match(csp, /script-src-attr 'none'/);
  assert.match(csp, /object-src 'none'/); assert.match(csp, /frame-ancestors 'none'/); assert.match(csp, /connect-src 'self'/);
  assert.doesNotMatch(csp, /script-src[^;]*('unsafe-inline'|'unsafe-eval'|https?:|\*)/);
});

test('no credentials or private keys are committed to the repository', () => {
  const pattern = '(sk_live_|-----BEGIN [A-Z ]*PRIVATE KEY|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{30,}|xox[bp]-[A-Za-z0-9-]{20,}|re_[A-Za-z0-9]{28,})';
  let hits = '';
  try { hits = execFileSync('git', ['grep', '-n', '-I', '-E', pattern, '--', '.', ':!package-lock.json', ':!assets/ocr', ':!assets/vendor', ':!tests/security-audit.test.mjs'], { cwd: root, encoding: 'utf8' }); } catch (error) { if (error.status !== 1) throw error; }
  assert.equal(hits.trim(), '', 'possible secret committed');
  const tracked = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' }).split('\n');
  assert.deepEqual(tracked.filter(name => /(^|\/)\.env(\.|$)|\.pem$|master_patients|(^|\/)node_modules(\/|$)/i.test(name)), []);
});

test('public booking endpoints never expose patient data and reject script injection as plain text', async () => {
  process.env.BOOKING_CALENDAR_CACHE_MS = '0';
  await seed();
  const handler = (await import('../netlify/functions/appointment-requests.mjs')).default;
  await getStore({ name: 'clinic-dashboard-config' }).setJSON('clinics', { clinics: [{ id: 'clinic-3', doctorName: 'د. يحيى هادي', active: true }] });
  const calendar = await call(handler, null, 'GET', '/api/appointment-requests?public=calendar');
  const first = calendar.data.days.find(day => !day.closed).date;
  await getStore({ name: 'clinic-dashboard-days', consistency: 'strong' }).setJSON(`clinics/clinic-3/days/${first}`, { patients: [{ id: 'p1', name: 'مريض سري', file: '900001', phone: '0500000000', nationalId: '1000000000', start: '17:00', end: '18:00', status: 'waiting' }] });
  const live = await call(handler, null, 'GET', '/api/appointment-requests?public=calendar');
  assert.doesNotMatch(JSON.stringify(live.data), /مريض سري|900001|0500000000|1000000000|patients|clinic-3|phone|nationalId/);
  assert.deepEqual(Object.keys(live.data.days.find(day => day.date === first)).sort(), ['closed', 'date', 'full', 'left', 'weekday']);
  for (const [method, path] of [['GET', '/api/appointment-requests'], ['GET', '/api/appointment-requests?settings=closed-days'], ['GET', '/api/appointment-requests?settings=booking-capacity'], ['PUT', '/api/appointment-requests?settings=booking-capacity']]) {
    assert.equal((await call(handler, null, method, path, method === 'PUT' ? { clinicId: 'clinic-3', perDay: 1 } : undefined)).status, 401, `${method} ${path} anonymous`);
    assert.equal((await call(handler, 'nurse', method, path, method === 'PUT' ? { clinicId: 'clinic-3', perDay: 1 } : undefined)).status, 403, `${method} ${path} clinic user`);
  }
  const sent = await call(handler, null, 'POST', '/api/appointment-requests', { name: '<img src=x onerror=alert(1)>', phone: '0500000097', service: 'other', serviceOther: '<script>alert(1)</script>', startedAt: Date.now() - 5000 });
  assert.equal(sent.status, 201);
  assert.doesNotMatch(JSON.stringify(sent.data), /900001|مريض سري/);
});

test('the public calendar is cached briefly so anonymous traffic cannot multiply storage reads', async () => {
  await seed();
  const handler = (await import('../netlify/functions/appointment-requests.mjs')).default;
  process.env.BOOKING_CALENDAR_CACHE_MS = '60000';
  try {
    const store = getStore({ name: 'clinic-appointment-requests', consistency: 'strong' });
    const first = await handler(new Request('https://qa3.local/api/appointment-requests?public=calendar'));
    assert.match(first.headers.get('cache-control') || '', /public, max-age=60/);
    const day = (await first.json()).days[0].date;
    await store.setJSON('settings/closed-days', { closedDays: [{ date: day, reason: '' }] });
    const cached = await (await handler(new Request('https://qa3.local/api/appointment-requests?public=calendar'))).json();
    assert.equal(cached.days[0].closed, false, 'served from the short cache');
    /* إرسال الطلب يتحقق مباشرة بلا تخزين */
    const refused = await call(handler, null, 'POST', '/api/appointment-requests', { name: 'طالب تجريبي', phone: '0500000098', service: 'examination', startedAt: Date.now() - 5000, preferredDate: day });
    assert.equal(refused.status, 400);
  } finally { process.env.BOOKING_CALENDAR_CACHE_MS = '0'; }
});

test('Excel files are only parsed inside an isolated worker; sign-in codes stay rate limited', async () => {
  const auth = await read('netlify/functions/auth.mjs'), dash = await read('dashboard.js'), worker = await read('excel-worker.js'), index = await read('index.html');
  /* قرار د. يحيى 2026-12-26: رمز التحقق يبقى 4 أرقام حاليًا؛ الحماية القائمة: 5 محاولات لكل رمز وحد لطلبات الرموز */
  assert.match(auth, /challenge\.attempts >= 5/); assert.match(auth, /consumeRateLimit\(request, 'otp-request'/);
  assert.doesNotMatch(dash, /window\.XLSX|xlsx\.full\.min\.js/, 'the page itself never loads the spreadsheet library');
  assert.doesNotMatch(index, /xlsx\.full\.min\.js/);
  assert.match(dash, /new Worker\('\.\/excel-worker\.js\?v=/); assert.match(dash, /worker\.terminate\(\)/);
  assert.match(worker, /importScripts\('\.\/assets\/vendor\/xlsx\.full\.min\.js/);
});
