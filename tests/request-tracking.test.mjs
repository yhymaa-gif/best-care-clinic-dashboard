// متابعة المريض لطلب موعده: رقم متابعة + رمز الجهاز. كل البيانات مصطنعة.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { seed, call, getStore } from './qa3-server-harness.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = name => readFileSync(join(root, name), 'utf8');
const { default: handler } = await import('../netlify/functions/appointment-requests.mjs');
const anon = async (body, ip = '10.0.0.1') => {
  const response = await handler(new Request('https://qa3.local/api/appointment-requests', { method: 'POST', headers: { origin: 'https://qa3.local', 'content-type': 'application/json', 'x-nf-client-connection-ip': ip }, body: JSON.stringify(body) }));
  return { status: response.status, data: await response.json() };
};
const submit = (extra = {}, ip) => anon({ name: 'سارة محمد', phone: '0500000000', service: 'examination', startedAt: Date.now() - 5000, ...extra }, ip);

test('الإرسال يعيد رقم متابعة من 8 أرقام ورمزًا للجهاز، والخادم يحفظ تجزئة الرمز فقط', async () => {
  await seed();
  const sent = await submit();
  assert.equal(sent.status, 201); assert.match(sent.data.trackCode, /^\d{8}$/); assert.match(sent.data.trackToken, /^[0-9a-f]{48}$/);
  const stored = await getStore({ name: 'clinic-appointment-requests' }).get(`requests/${sent.data.requestId}`);
  assert.equal(stored.trackCode, sent.data.trackCode); assert.match(stored.trackHash, /^[0-9a-f]{64}$/);
  assert.ok(!JSON.stringify(stored).includes(sent.data.trackToken), 'الرمز السري لا يُخزَّن نصًا');
});

test('الحالة تظهر برمز الجهاز أو بالجوال + رقم المتابعة، وتتبع تحديث الداشبورد', async () => {
  await seed();
  const sent = await submit(), { requestId: id, trackCode: code, trackToken: token } = sent.data;
  let status = await anon({ action: 'status', id, token });
  assert.equal(status.status, 200);
  assert.deepEqual(Object.keys(status.data).sort(), ['code', 'createdAt', 'found', 'ok', 'preferredDate', 'reactivatedAt', 'service', 'status', 'times', 'updatedAt']);
  assert.equal(status.data.status, 'new'); assert.equal(status.data.code, code);
  for (const next of ['contacted', 'booked', 'closed']) {
    const patched = await call(handler, 'admin', 'PATCH', '/api/appointment-requests', { id, status: next, note: 'ملاحظة داخلية للموظف' });
    assert.equal(patched.status, 200); assert.equal(patched.data.request.trackCode, code); assert.equal('trackHash' in patched.data.request, false);
    status = await anon({ action: 'status', phone: '0500000000', code });
    assert.equal(status.data.status, next);
    assert.ok(status.data.times[next] >= status.data.times.new && status.data.times.new === status.data.createdAt, 'تاريخ كل مرحلة يصل للمريض');
    assert.ok(Object.values(status.data.times).every(value => Number.isFinite(value)) && Object.keys(status.data.times).every(key => ['new', 'contacted', 'no_answer', 'booked', 'closed'].includes(key)));
    assert.ok(!JSON.stringify(status.data).includes('ملاحظة داخلية'), 'ملاحظات الموظفين لا تصل للمريض');
    assert.ok(!JSON.stringify(status.data).includes('سارة') && !JSON.stringify(status.data).includes('0500000000'), 'لا اسم ولا جوال في الرد');
  }
  const list = await call(handler, 'admin', 'GET', '/api/appointment-requests');
  assert.equal(list.data.requests[0].trackCode, code); assert.equal('trackHash' in list.data.requests[0], false);
});

test('لا كشف بالجوال وحده، والرد واحد عند أي خطأ', async () => {
  await seed();
  const sent = await submit(), { requestId: id, trackCode: code, trackToken: token } = sent.data;
  const wrong = [
    { action: 'status', phone: '0500000000' },
    { action: 'status', phone: '0500000000', code: code === '12345678' ? '87654321' : '12345678' },
    { action: 'status', phone: '0511111111', code },
    { action: 'status', code },
    { action: 'status', id, token: 'a'.repeat(48) },
    { action: 'status', id },
    { action: 'status', id: 'requests/../settings', token },
    { action: 'status' }
  ];
  for (const body of wrong) { const result = await anon(body); assert.equal(result.status, 200); assert.deepEqual(result.data, { ok: true, found: false }); }
});

test('حد للمحاولات يمنع تخمين رقم المتابعة، ولا يستهلك حد إرسال الطلبات', async () => {
  await seed();
  const sent = await submit({}, '10.0.0.9');
  for (let i = 0; i < 30; i += 1) assert.equal((await anon({ action: 'status', phone: '0500000000', code: String(10000000 + i) }, '10.0.0.9')).status, 200);
  const blocked = await anon({ action: 'status', phone: '0500000000', code: sent.data.trackCode }, '10.0.0.9');
  assert.equal(blocked.status, 429);
  assert.equal((await submit({ phone: '0500000001' }, '10.0.0.9')).status, 201, 'الاستعلامات لا تمنع إرسال طلب');
  assert.equal((await anon({ action: 'status', phone: '0500000000', code: sent.data.trackCode }, '10.0.0.8')).data.found, true);
});

test('الطلب المكرر خلال دقائق يعيد رقم المتابعة نفسه بلا رمز جديد', async () => {
  await seed();
  const first = await submit(), again = await submit();
  assert.equal(again.data.duplicate, true); assert.equal(again.data.trackCode, first.data.trackCode); assert.equal(again.data.trackToken, undefined);
});

test('الصفحة: بطاقة الحالة ونموذج المتابعة ثنائيا اللغة، والجهاز لا يحفظ اسمًا ولا جوالًا', () => {
  const html = read('appointment-request.html'), js = read('appointment-request.js'), css = read('appointment-request.css'), worker = read('service-worker.js');
  for (const id of ['trackCard', 'trackOpen', 'trackForm', 'trackPhone', 'trackCode', 'codeBox', 'wizard']) assert.ok(html.includes(`id="${id}"`), id);
  assert.match(html, /appointment-request\.js\?v=20261226t[45]/); assert.match(html, /appointment-request\.css\?v=20261226t4/);
  assert.match(js, /T\(`تواصل معك فريق الاستقبال \$\{when\(times2\.contacted\)\}/); assert.match(js, /li\.append\(el\('time','',shortDay\(at\)\)\)/);
  assert.match(js, /localStorage\.setItem\(TRACK_KEY,JSON\.stringify\(\{id:value\.id,token:value\.token,code:value\.code,at:Date\.now\(\)\}\)\)/);
  assert.match(js, /body:JSON\.stringify\(\{action:'status',\.\.\.payload\}\)/, 'الاستعلام في جسم الطلب لا في الرابط');
  assert.doesNotMatch(js, /appointment-requests\?[^'`]*(phone|code|token)/);
  assert.match(js, /T\('استلمنا طلبك','Received'\)/); assert.match(js, /T\('تواصلنا معك','We contacted you'\)/); assert.match(js, /T\('تم حجز موعدك','Appointment booked'\)/);
  assert.match(css, /\.track-steps li\.now i\{/); assert.match(css, /prefers-reduced-motion:reduce\)\{\.track-steps/);
  assert.match(worker, /-track1[^']*'/);
});

test('تنشيط الطلب: صاحبه فقط، المغلق يعود جديدًا، بينهما ساعة على الأقل، والمحجوز لا يُنشَّط', async () => {
  await seed();
  const sent = await submit(), { requestId: id, trackCode: code, trackToken: token } = sent.data;
  const store = getStore({ name: 'clinic-appointment-requests' });
  for (const body of [{ action: 'reactivate', phone: '0500000000' }, { action: 'reactivate', phone: '0511111111', code }, { action: 'reactivate', id, token: 'b'.repeat(48) }]) {
    assert.deepEqual((await anon(body)).data, { ok: true, found: false });
  }
  assert.equal((await store.get(`requests/${id}`)).reactivatedAt, 0, 'محاولة بلا إثبات لا تغيّر الطلب');
  let result = await anon({ action: 'reactivate', id, token });
  assert.equal(result.data.reactivated, true); assert.equal(result.data.status, 'new'); assert.ok(result.data.reactivatedAt > 0);
  let stored = await store.get(`requests/${id}`);
  assert.equal(stored.reactivations, 1); assert.equal(stored.history.at(-1).by, 'المريض'); assert.equal(stored.trackCode, code); assert.match(stored.trackHash, /^[0-9a-f]{64}$/);
  result = await anon({ action: 'reactivate', phone: '0500000000', code });
  assert.equal(result.data.reactivated, false); assert.equal(result.data.reason, 'recent'); assert.equal((await store.get(`requests/${id}`)).reactivations, 1);
  // بعد ساعة وأكثر، وطلب أغلقته الإدارة: يعود «جديدًا» ويظهر للإدارة
  await call(handler, 'admin', 'PATCH', '/api/appointment-requests', { id, status: 'closed' });
  stored = await store.get(`requests/${id}`); await store.setJSON(`requests/${id}`, { ...stored, reactivatedAt: Date.now() - 7 * 60 * 60 * 1000 });
  result = await anon({ action: 'reactivate', id, token });
  assert.equal(result.data.reactivated, true); assert.equal(result.data.status, 'new');
  const list = await call(handler, 'admin', 'GET', '/api/appointment-requests');
  assert.equal(list.data.requests[0].status, 'new'); assert.equal(list.data.requests[0].reactivations, 2); assert.ok(list.data.requests[0].reactivatedAt > 0);
  // المحجوز لا يُنشَّط
  await call(handler, 'admin', 'PATCH', '/api/appointment-requests', { id, status: 'booked' });
  stored = await store.get(`requests/${id}`); await store.setJSON(`requests/${id}`, { ...stored, reactivatedAt: Date.now() - 7 * 60 * 60 * 1000 });
  result = await anon({ action: 'reactivate', id, token });
  assert.equal(result.data.reactivated, false); assert.equal(result.data.reason, 'booked'); assert.equal(result.data.status, 'booked');
});

test('حد التنشيط: مرتان في اليوم لكل مريض، والثالثة تُرفض حتى اليوم التالي', async () => {
  await seed();
  const sent = await submit(), { requestId: id, trackToken: token } = sent.data;
  const store = getStore({ name: 'clinic-appointment-requests' }), limits = getStore({ name: 'clinic-appointment-request-limits' });
  const { createHash } = await import('node:crypto');
  const key = `reactivations/${createHash('sha256').update('reactivate|0500000000').digest('hex')}`;
  const rewind = async () => { const stored = await store.get(`requests/${id}`); await store.setJSON(`requests/${id}`, { ...stored, reactivatedAt: Date.now() - 2 * 60 * 60 * 1000 }); };
  let result = await anon({ action: 'reactivate', id, token });
  assert.equal(result.data.reactivated, true); assert.equal(result.data.left, 1);
  await rewind(); result = await anon({ action: 'reactivate', id, token });
  assert.equal(result.data.reactivated, true); assert.equal(result.data.left, 0);
  await rewind(); result = await anon({ action: 'reactivate', id, token });
  assert.equal(result.data.reactivated, false); assert.equal(result.data.reason, 'limit'); assert.equal(result.data.left, 0);
  assert.equal((await store.get(`requests/${id}`)).reactivations, 2, 'المحاولة الثالثة لا تغيّر الطلب');
  assert.equal((await limits.get(key)).count, 2); assert.doesNotMatch(key, /0500000000/, 'الجوال لا يُخزَّن في مفتاح الحد');
  // يوم جديد: يعود الحد
  await limits.setJSON(key, { day: '2000-01-01', count: 2 });
  result = await anon({ action: 'reactivate', id, token });
  assert.equal(result.data.reactivated, true); assert.equal(result.data.left, 1);
  const js = read('appointment-request.js');
  assert.match(js, /data\.reason==='limit'\?T\('نشّطت طلبك مرتين اليوم/); assert.match(js, /بقي لك تنشيط واحد اليوم/);
});

test('تنشيط الطلب في الواجهتين: زر للمريض وشارة للإدارة', () => {
  const js = read('appointment-request.js'), admin = read('appointment-requests.js');
  assert.match(js, /T\('تنشيط الطلب','Reactivate request'\)/); assert.match(js, /if\(track\.status!=='booked'\)button\('reactivate'/);
  assert.match(js, /body:JSON\.stringify\(\{action:'reactivate',\.\.\.query\}\)/);
  assert.match(admin, /latest\?\.by==='المريض'/); assert.match(admin, /نشّطه المريض/); assert.match(admin, /متابعة \$\{escape\(item\.trackCode\)\}/);
});

test('حالة «تم التواصل ولم يتم الرد»: تُحفظ، تصل للمريض بتاريخها، والتنشيط يعيدها جديدًا', async () => {
  await seed();
  const sent = await submit(), { requestId: id, trackToken: token } = sent.data;
  const patched = await call(handler, 'admin', 'PATCH', '/api/appointment-requests', { id, status: 'no_answer' });
  assert.equal(patched.status, 200); assert.equal(patched.data.request.status, 'no_answer');
  let status = await anon({ action: 'status', id, token });
  assert.equal(status.data.status, 'no_answer'); assert.ok(status.data.times.no_answer >= status.data.times.new);
  const again = await anon({ action: 'reactivate', id, token });
  assert.equal(again.data.reactivated, true); assert.equal(again.data.status, 'new');
  assert.equal((await call(handler, 'admin', 'PATCH', '/api/appointment-requests', { id, status: 'unknown' })).status, 400);
});

test('الخيارات السريعة في الواجهات: تم التواصل، لم يتم الرد، تم الحجز', () => {
  const admin = read('appointment-requests.js'), html = read('appointment-requests.html'), ui = read('ui-v2.js'), dash = read('dashboard.js'), js = read('appointment-request.js');
  assert.match(admin, /\[\['contacted','📞 تم التواصل'\],\['no_answer','📵 لم يتم الرد'\],\['booked','✓ تم الحجز'\],\['closed','✕ إغلاق الطلب'\]\]/);
  assert.match(admin, /no_answer:'تم التواصل ولم يتم الرد'/); assert.match(admin, /data-quick-status=/);
  assert.match(html, /<option value="no_answer">لم يتم الرد<\/option>/);
  assert.match(ui, /T\('📵 لم يرد — عاود الاتصال','📵 No answer — call again'\)/);
  assert.match(dash, /no_answer:'لم يرد'/); assert.match(dash, /no_answer:'No answer'/);
  assert.match(js, /T\('اتصلنا ولم يتم الرد','We called, no answer'\)/); assert.match(js, /const OPEN=\['new','contacted','no_answer'\]/);
});

test('شاشة متابعة الحجوزات منفصلة: تبويبات بسيطة، صفوف مختصرة، وتفاصيل كاملة بخيارات التحديث', () => {
  const ui = read('ui-v2.js'), dash = read('dashboard.js'), page = read('appointment-requests.js'), html = read('appointment-requests.html');
  assert.match(html, /<h1>متابعة الحجوزات<\/h1>/); assert.match(html, /<nav class="tabs" id="tabs" role="tablist"/); assert.match(html, /<section id="detailBox" class="detail" role="dialog" aria-modal="true"/);
  assert.match(page, /const TABS=\[\['need','يحتاج إجراء',needsAction\],\['urgent','⚡ عاجل من الطبيب',urgentOpen\],\['contacted','تم التواصل',[^\]]+\],\['booked','تم الحجز',[^\]]+\],\['all','الكل',\(\)=>true\]\];/, 'خمسة تبويبات فقط');
  assert.match(page, /tab:'need'/, 'الشاشة تفتح على ما يحتاج إجراء');
  assert.match(page, /function rowHtml\(item\)\{/); assert.match(page, /function cardHtml\(item\)\{/); assert.match(page, /box\.innerHTML=`<header class="detail-top">/);
  assert.match(page, /detailId:new URLSearchParams\(location\.search\)\.get\('focus'\)\|\|''/, 'التنبيه يفتح تفاصيل الطلب مباشرة');
  assert.match(page, /المريض يرى الآن في رابط الحجز/); assert.match(page, /event\.key==='Escape'&&state\.detailId/);
  assert.match(page, /\$\('detailBox'\)\.addEventListener\('click',onAction\)/);
  assert.match(dash, /return \{items,feed,stats,noFile,labs:/);
  const block = dash.slice(dash.indexOf('adminAlerts(){'), dash.indexOf('setAppointmentRequestStatus(id,status,button)'));
  assert.doesNotMatch(block, /fetch\(|setInterval|setTimeout/, 'لا استطلاع ولا استدعاء إضافي');
  assert.doesNotMatch(block, /note/, 'ملاحظات الموظفين لا تدخل تنبيهات صفحة الإدارة');
  assert.match(ui, /T\('فتح الشاشة','Open screen'\)/);
});
