import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
await import('../notification-groups.js');
const G = globalThis.BestCareNotifyGroups, MIN = 60 * 1000, now = 1_800_000_000_000;
const push = (category, lines, extra = {}) => ({ category, group: `bc-${category}-clinic-3`, title: 'عنوان', body: lines.join('\n'), lines, clinicLabel: 'عياده 3 · رقم 1 · د. طبيب تجريبي', url: '/?view=admin', ...extra });

test('تجميع التنبيهات: ما يصل من الفئة والعيادة نفسها خلال 5 دقائق يصير بطاقة واحدة، وبعدها بطاقة جديدة', () => {
  const first = G.build(push('lab', ['سُلّمت الحالة للمعمل']), null, now);
  assert.equal(first.merged, false); assert.equal(first.quiet, false); assert.match(first.title, /^🟣 /); assert.equal(first.data.url, '/?view=admin');
  const second = G.build(push('lab', ['أُعيدت الحالة للمعمل']), first.data, now + 2 * MIN);
  assert.equal(second.merged, true); assert.equal(second.tag, first.tag, 'تُحدَّث البطاقة نفسها');
  assert.equal(second.title, '🟣 المعمل · 2 تحديثات — عياده 3 · رقم 1'); assert.equal(second.body, 'سُلّمت الحالة للمعمل\nأُعيدت الحالة للمعمل');
  assert.equal(second.quiet, true, 'تحديث البطاقة المجمّعة صامت'); assert.equal(second.data.url, './notifications.html');
  const later = G.build(push('lab', ['حالة أخرى']), second.data, now + 6 * MIN);
  assert.equal(later.merged, false); assert.notEqual(later.tag, first.tag, 'بعد 5 دقائق من أول تنبيه: بطاقة جديدة ولا تُمسح القديمة');
  const other = G.build(push('lab', ['حالة']), { ...first.data, group: 'bc-lab-clinic-1' }, now + MIN);
  assert.equal(other.merged, false, 'عيادة أخرى لا تُدمج');
});

test('تجميع التنبيهات: السطر المكرر لا يُضاف مرتين، والإلغاء ينبّه في كل مرة، والقائمة الطويلة تُختصر', () => {
  const first = G.build(push('lab', ['سُلّمت الحالة للمعمل']), null, now);
  const dup = G.build(push('lab', ['سُلّمت الحالة للمعمل']), first.data, now + 1000);
  assert.equal(dup.data.items.length, 1); assert.deepEqual(dup.fresh, []); assert.equal(dup.quiet, true);
  const c1 = G.build(push('cancel', ['17:00 · مريض تجريبي أ · أُلغي الموعد'], { title: 'إلغاء موعد مريض' }), null, now);
  assert.match(c1.title, /^🔴 الاستقبال · إلغاء · إلغاء موعد مريض/); assert.equal(c1.color, '#dc2626');
  const c2 = G.build(push('cancel', ['18:00 · مريض تجريبي ب · أُلغي الموعد']), c1.data, now + MIN);
  assert.equal(c2.quiet, false, 'إلغاء جديد ينبّه حتى داخل النافذة'); assert.equal(c2.title, '🔴 الاستقبال · إلغاء · 2 إلغاءات مواعيد — عياده 3 · رقم 1');
  assert.equal(G.build(push('status', ['x'], { quiet: true }), null, now).quiet, true, 'التنبيه الهادئ يبقى هادئًا');
  let data = null; for (let i = 0; i < 10; i += 1) data = G.build(push('add', [`1${i}:00 · مريض ${i}`]), data, now + i * 1000).data;
  const long = G.build(push('add', ['20:00 · مريض أخير']), data, now + 20000);
  assert.equal(long.data.items.length, 11); assert.equal(long.body.split('\n').length, G.MAX_LINES + 1); assert.match(long.body, /^\+4 سابقة\n/);
  assert.equal(G.WINDOW_MS, 5 * MIN);
});

test('الخادم: إضافة عدة مرضى في حفظ واحد = رسالة واحدة بجدول مختصر، والأسماء فقط لمن فعّل إظهارها', async () => {
  const { __test: state } = await import('../netlify/functions/state.mjs'), { notificationCategory } = await import('../netlify/functions/lib/push.mjs');
  const clinic = { id: 'clinic-3', name: 'عياده 3', roomNumber: '1', doctorName: 'طبيب تجريبي' };
  const p = (id, start, status = 'waiting') => ({ id, name: `مريض تجريبي ${id}`, file: `${id}00`, start, status });
  const bulk = state.pushEvents([p('1', '16:00')], [p('1', '16:00'), p('3', '18:00'), p('2', '17:00')], {}, {}, clinic);
  assert.equal(bulk.length, 1, 'رسالة واحدة لا رسالتان'); assert.equal(bulk[0].category, 'add'); assert.equal(bulk[0].count, 2);
  assert.deepEqual(bulk[0].lines, [{ time: '17:00', name: 'مريض تجريبي 2' }, { time: '18:00', name: 'مريض تجريبي 3' }]);
  assert.equal(bulk[0].patientName, '', 'لا اسم مريض في الحدث المجمّع نفسه');
  const one = state.pushEvents([], [p('1', '16:00')], {}, {}, clinic);
  assert.equal(one.length, 1); assert.equal(one[0].category, 'add'); assert.equal(one[0].appointmentTime, '16:00');
  const cancel = state.pushEvents([p('1', '16:00')], [p('1', '16:00', 'cancel')], {}, {}, clinic)[0];
  assert.equal(cancel.category, 'cancel'); assert.equal(cancel.color, '#dc2626'); assert.equal(cancel.appointmentTime, '16:00'); assert.equal(cancel.patientName, 'مريض تجريبي 1');
  assert.equal(notificationCategory({ type: 'lab' }), 'lab'); assert.equal(notificationCategory({ type: 'appointment_request' }), 'booking'); assert.equal(notificationCategory({ category: 'cancel' }), 'cancel');
  const lib = read('netlify/functions/lib/push.mjs');
  assert.match(lib, /const shownName = full => record\.showPatientDetails === true \?/); assert.match(lib, /event\.actionLabel \|\| event\.title\]\.filter\(Boolean\)\.join\(' · '\)/, 'السطر يذكر ما حدث دائمًا'); assert.match(lib, /\[item\.time, shownName\(item\.name\)\]/);
});

test('التنبيهات المجمّعة موصولة في Service Worker وصفحة السجل، بلا استطلاع ولا استدعاءات جديدة', () => {
  const worker = read('service-worker.js'), groups = read('notification-groups.js'), page = read('notifications.js'), html = read('notifications.html'), ui = read('ui-v2.js');
  assert.match(worker, /importScripts\('\.\/notification-groups\.js\?v=20261228n7'\)/); assert.match(worker, /G&&payload\.group&&payload\.category\?\(G\.live\?rolling\(\)\.catch\(\(\)=>grouped\(\)\):grouped\(\)\)\.catch\(legacy\):legacy\(\);/);
  for (const file of ['./notification-groups.js', './notifications.html', './notifications.js']) assert.ok(worker.includes(`'${file}',`), file);
  assert.doesNotMatch(groups, /fetch\(|setInterval|XMLHttpRequest/); assert.doesNotMatch(page, /setInterval/);
  assert.match(page, /fetch\('\/api\/auth\?action=session'/); assert.match(page, /location\.replace\('\.\/'\)/, 'السجل لا يُعرض بلا تسجيل دخول');
  assert.match(html, /section\.cancel th\{background:#fbd5d5/); assert.match(html, /section h2\{[^}]*background:var\(--c\);color:#fff\}/, 'رأس كل بطاقة بلون فئتها'); assert.match(html, /section\{background:color-mix\(in srgb,var\(--c\) 9%,var\(--card\)\);border:2px solid var\(--c\)/);
  assert.match(worker, /icon:`\.\/assets\/icons\/notify-\$\{card\.data\.category\}\.png`/); for (const key of Object.keys(globalThis.BestCareNotifyGroups.CATEGORIES)) assert.ok(worker.includes(`'./assets/icons/notify-${key}.png',`), key); assert.match(html, /min-height:44px/); assert.match(ui, /logBtn\.href='\.\/notifications\.html'/);
});

test('أقصى تلوين في إشعار الجوال: جدول ملوّن يُرسم على الجهاز ويُرفق كصورة، ويسقط بهدوء إن لم يدعمه الجهاز', async () => {
  const worker = read('service-worker.js'), groups = read('notification-groups.js');
  assert.match(worker, /const image=await G\.tableImage\(card\);/); assert.match(worker, /\.\.\.\(image\?\{image\}:\{\}\),/);
  assert.match(groups, /if\(typeof OffscreenCanvas==='undefined'\)return'';/); assert.match(groups, /\}catch\{return''\}\n  \}/);
  assert.match(groups, /return`data:image\/png;base64,\$\{btoa\(binary\)\}`;/, 'الصورة محلية (data URL)، لا رفع ولا خادم');
  assert.doesNotMatch(groups, /fetch\(/);
  const card = G.build(push('cancel', ['17:00 · مريض تجريبي · أُلغي الموعد']), null, now);
  assert.equal(await G.tableImage(card), '', 'خارج المتصفح لا OffscreenCanvas: نص فقط بلا خطأ');
});

test('لكل شاشة تنبيهاتها: الإدارة لا تصل الطبيب، الاستقبال يصل الطبيب والإدارة، المعمل لا يصل الاستقبال، وشاشة العيادة بلا تنبيهات', async () => {
  const { notificationAudience: aud, safeScreen, screenOf } = await import('../netlify/functions/lib/push.mjs');
  assert.deepEqual(aud({ type: 'payment' }), ['admin', 'reception']); assert.deepEqual(aud({ type: 'appointment_request' }), ['admin', 'reception']);
  assert.deepEqual(aud({ type: 'lab' }), ['admin', 'doctor'], 'الاستقبال لا دخل له بالمعمل');
  assert.deepEqual(aud({ category: 'plan', planStatus: 'submitted' }), ['admin'], 'خطة تنتظر الإدارة لا تصل الطبيب');
  assert.deepEqual(aud({ category: 'plan', planStatus: 'approved' }), ['admin', 'doctor']);
  assert.deepEqual(aud({ category: 'status', statusKey: 'arrived' }), ['admin', 'doctor'], 'وصول مريض (من الاستقبال) للطبيب والإدارة');
  assert.deepEqual(aud({ category: 'status', statusKey: 'done' }), ['admin', 'reception'], 'اكتمال الإجراء (من الطبيب) للاستقبال والإدارة');
  assert.deepEqual(aud({ category: 'cancel' }), ['admin', 'reception', 'doctor']); assert.deepEqual(aud({ category: 'add' }), ['admin', 'reception', 'doctor']);
  for (const event of [{ type: 'payment' }, { type: 'lab' }, { category: 'cancel' }, { category: 'add' }, { category: 'status', statusKey: 'arrived' }, {}]) assert.ok(!aud(event).includes('display'), 'شاشة العيادة لا تستقبل شيئًا');
  assert.equal(safeScreen('admin', 'clinic'), 'doctor', 'غير الإداري لا يسجَّل كإدارة'); assert.equal(safeScreen('reception', 'clinic'), 'doctor', 'ادعاء الجهاز وحده لا يكفي'); assert.equal(safeScreen('', 'clinic', 'reception'), 'reception', 'حساب الاستقبال'); assert.equal(safeScreen('admin', 'clinic', 'reception'), 'reception'); assert.equal(safeScreen('display', 'clinic', 'reception'), 'display'); assert.equal(safeScreen('', 'clinic', 'nurse'), 'doctor'); assert.equal(safeScreen('display', 'clinic'), 'display');
  assert.equal(safeScreen('reception', 'admin'), 'reception'); assert.equal(safeScreen('', 'admin'), 'admin');
  assert.equal(screenOf({ role: 'admin' }), 'admin', 'اشتراك قديم بلا شاشة: إدارة'); assert.equal(screenOf({ role: 'clinic' }), 'doctor'); assert.equal(screenOf({ role: 'clinic', screen: 'display' }), 'display');
  const lib = read('netlify/functions/lib/push.mjs'), dash = read('dashboard.js');
  assert.match(lib, /if \(!audience\.includes\(screenOf\(record\)\)\) \{ filtered \+= 1; return; \}/);
  assert.match(dash, /role:VIEW_MODE,screen:pushScreen\(\),/); assert.match(dash, /return document\.body\.classList\.contains\('screen-mode'\)\?'display':'doctor';/);
});

test('وضوح التنبيه: الاسم الأول لمن لم يفعّل التفاصيل، والجدول بلا عمود مريض فارغ', async () => {
  const { readFile } = await import('node:fs/promises');
  const push = await readFile(new URL('../netlify/functions/lib/push.mjs', import.meta.url), 'utf8'), groups = await readFile(new URL('../notification-groups.js', import.meta.url), 'utf8');
  assert.match(push, /const shownName = full => record\.showPatientDetails === true \? String\(full \|\| ''\)\.trim\(\) : \(String\(full \|\| ''\)\.trim\(\)\.split\(\/\\s\+\/\)\[0\] \|\| ''\);/);
  assert.match(push, /\[appointmentTime, eventName, event\.actionLabel \|\| event\.title\]/);
  assert.match(push, /record\.showPatientDetails && event\.patientName\s*\? ` \$\{event\.patientName\}\$\{event\.patientFile/);   // الاسم الكامل ورقم الملف لمن فعّل التفاصيل فقط
  assert.match(groups, /const single=card\.data\.category==='add'\?'name':'action';/); assert.match(groups, /hasName&&hasAction\?'المريض · التحديث':hasName\?'المريض':'التحديث'/);
  assert.match(groups, /rowH=Math\.floor\(\(H-head-cols-foot\)\/shown\.length\),big=rowH>=120/);
});

test('تجميع أدق: تحديث جديد لنفس المريض يستبدل سطره، ومسار الدفع يصل استقبال العيادة', async () => {
  const { readFile } = await import('node:fs/promises');
  await import('../notification-groups.js');
  const G = globalThis.BestCareNotifyGroups, base = { category: 'status', group: 'bc-status-clinic-3', title: 'تحديث', clinicLabel: 'عياده 3 · رقم 1' };
  let card = G.build({ ...base, lines: ['18:15 · فهد · وصل إلى العيادة'] }, null, 1000);
  card = G.build({ ...base, lines: ['18:30 · سارة · وصل إلى العيادة'] }, card.data, 2000);
  card = G.build({ ...base, lines: ['18:15 · فهد · عند الطبيب'] }, card.data, 3000);
  assert.deepEqual(card.data.items.map(item => item.line), ['18:15 · فهد · عند الطبيب', '18:30 · سارة · وصل إلى العيادة']);
  assert.deepEqual(card.fresh, ['18:15 · فهد · عند الطبيب']); assert.equal(card.merged, true);
  card = G.build({ ...base, lines: ['18:15 · فهد · عند الطبيب'] }, card.data, 4000); assert.deepEqual(card.fresh, [], 'المكرر لا يُعاد');
  const add = G.build({ category: 'add', group: 'bc-add-clinic-3', lines: ['16:00 · خالد', '16:30 · منى'] }, null, 1000); assert.equal(add.data.items.length, 2, 'سطور الإضافة لا تُستبدل');
  const push = await readFile(new URL('../netlify/functions/lib/push.mjs', import.meta.url), 'utf8');
  assert.match(push, /if \(event\.type === 'payment' && record\.role !== 'admin' && screenOf\(record\) !== 'reception'\) return;/);
  assert.match(push, /if \(event\.type === 'appointment_request' && record\.role !== 'admin'\) return;/);
  assert.match(push, /safeScreen\(base && !screen \? base\.screen : \(screen \|\| existing\?\.screen\), safeRole\(user\.role\), String\(user\.jobTitle \|\| ''\)\)/);
});

test('عاجل فورًا والباقي ملخص كل ساعة: التصنيف، الحفظ في القائمة، وبطاقة الملخص على الجهاز', async () => {
  const { readFile } = await import('node:fs/promises');
  const { isImmediateEvent } = await import('../netlify/functions/lib/push.mjs');
  assert.equal(isImmediateEvent({ type: 'patient', category: 'status', statusKey: 'arrived' }), true, 'وصول المريض فوري');
  assert.equal(isImmediateEvent({ type: 'patient', category: 'status', statusKey: 'early_arrival' }), true);
  assert.equal(isImmediateEvent({ type: 'patient', category: 'cancel', statusKey: 'cancel' }), true, 'الإلغاء فوري');
  assert.equal(isImmediateEvent({ type: 'payment', immediate: true, title: 'أمر دفع جديد' }), true, 'أمر الدفع الجديد فوري');
  for (const event of [{ type: 'payment', title: 'تم تنفيذ الدفع' }, { type: 'lab' }, { type: 'appointment_request' }, { type: 'patient', category: 'plan' }, { type: 'patient', category: 'add' }, { type: 'patient', category: 'status', statusKey: 'done' }, { type: 'patient', category: 'status', statusKey: 'late' }])
    assert.equal(isImmediateEvent(event), false, JSON.stringify(event));
  const [lib, state, alerts, fn, worker, groups] = await Promise.all(['netlify/functions/lib/push.mjs', 'netlify/functions/state.mjs', 'netlify/functions/alerts.mjs', 'netlify/functions/push-digest.mjs', 'service-worker.js', 'notification-groups.js'].map(name => readFile(new URL(`../${name}`, import.meta.url), 'utf8')));
  assert.match(lib, /if \(!isImmediateEvent\(event\)\) return holdForDigest\(event, excludeClientId\);/);
  assert.match(lib, /if \(!isNotificationDeliveryWindow\(now\)\) return \{ sent: 0, events: items\.length, held: true \};/, 'خارج الدوام تبقى القائمة لأول ساعة دوام');
  assert.doesNotMatch(lib, /syncOnly|PRESENCE_STORE/, 'لا إشارة دفع صامتة');
  assert.match(state, /type:'payment',immediate:true,title:'أمر دفع جديد'/); assert.match(alerts, /immediate: true,/);
  assert.match(fn, /export const config = \{ schedule: '0 \* \* \* \*' \};/); assert.match(fn, /sendDigest/);
  assert.match(worker, /payload\.category==='digest'&&G\.digest\?hourly\(\)\.catch\(legacy\)/);
  await import('../notification-groups.js');
  const G = globalThis.BestCareNotifyGroups;
  const card = G.digest({ category: 'digest', tag: 'bc-digest-1', sections: [{ category: 'payment', count: 3 }, { category: 'lab', count: 1 }, { category: 'bogus', count: 9 }], entries: [['lab', '17:00 · فهد · سُلّمت الحالة للمعمل'], ['payment', '17:20 · سارة · تم تنفيذ الدفع'], ['payment', '17:40 · نورة · تم استلام أمر الدفع'], ['bogus', 'x']] }, 5000);
  assert.equal(card.total, 4); assert.equal(card.title, 'ملخص الساعة · 4 تحديثات'); assert.equal(card.tag, 'bc-digest-1'); assert.equal(card.quiet, false);
  assert.deepEqual(card.sections, [{ category: 'payment', count: 3 }, { category: 'lab', count: 1 }], 'ترتيب ثابت للأقسام، والمجهول يُهمل');
  assert.deepEqual(card.entries.map(entry => entry.category), ['payment', 'payment', 'lab']);
  assert.equal(card.body, 'دفع 3 · معمل 1\n🟡 17:40 · نورة · تم استلام أمر الدفع\n🟣 17:00 · فهد · سُلّمت الحالة للمعمل');
  assert.equal(card.data.url, './notifications.html');
  assert.equal(G.digest({ sections: [{ category: 'plan', count: 12 }], entries: [] }, 1).title, 'ملخص الساعة · 12 تحديثًا');
  assert.match(groups, /async function recordDigest\(card,now\)/);
});

test('بطاقة واحدة متجددة للفوري: العنوان يبدأ بالمهم، الأيقونة بكلمة آخر حدث، ولا تتراكم', async () => {
  const { readFile, stat } = await import('node:fs/promises');
  await import('../notification-groups.js');
  const G = globalThis.BestCareNotifyGroups, clinicLabel = 'عياده 3 · رقم 1 · د. طبيب تجريبي';
  let card = G.live({ category: 'status', group: 'bc-status-clinic-3', title: 'وصول مريض', clinicLabel, lines: ['18:15 · فهد · وصل إلى العيادة'] }, null, 1000);
  assert.equal(card.title, 'وصول · فهد · 18:15'); assert.equal(card.body, 'وصل إلى العيادة — عياده 3'); assert.equal(card.icon, 'arrive'); assert.equal(card.tag, 'bc-live'); assert.equal(card.quiet, false);
  card = G.live({ category: 'cancel', group: 'bc-cancel-clinic-3', clinicLabel, lines: ['19:00 · سارة · أُلغي الموعد'] }, card.data, 2000);
  assert.equal(card.title, 'إلغاء · سارة · 19:00'); assert.equal(card.icon, 'cancel'); assert.equal(card.body, '+ وصول فهد 18:15'); assert.equal(card.tag, 'bc-live', 'البطاقة نفسها تتحدث');
  card = G.live({ category: 'payment', group: 'bc-payment-clinic-3', clinicLabel, lines: ['نورة · أمر دفع جديد'] }, card.data, 3000);
  assert.equal(card.title, 'أمر دفع · نورة'); assert.equal(card.icon, 'payment'); assert.equal(card.body, '+ إلغاء سارة 19:00 · وصول فهد 18:15'); assert.equal(card.count, 3);
  assert.deepEqual(card.data.items.map(item => item.category), ['status', 'cancel', 'payment']);
  const again = G.live({ category: 'payment', clinicLabel, lines: ['نورة · أمر دفع جديد'] }, card.data, 4000);
  assert.equal(again.quiet, true, 'المكرر لا ينبّه'); assert.equal(again.count, 3);
  const stale = G.live({ category: 'status', clinicLabel, lines: ['20:00 · خالد · وصل إلى العيادة'] }, card.data, 1000 + 3 * 60 * 60 * 1000 + 1);
  assert.equal(stale.count, 1, 'بعد 3 ساعات تبدأ بطاقة جديدة');
  const nameless = G.live({ category: 'status', clinicLabel, lines: ['18:15 · وصل إلى العيادة'] }, null, 1);
  assert.equal(nameless.title, 'وصول · وصل إلى العيادة · 18:15');
  const digest = G.digest({ sections: [{ category: 'payment', count: 3 }, { category: 'lab', count: 1 }], entries: [['payment', '17:20 · سارة · تم تنفيذ الدفع'], ['lab', 'فهد · سُلّمت الحالة للمعمل']] }, 5);
  assert.equal(digest.title, 'ملخص الساعة · 4 تحديثات'); assert.equal(digest.body.split('\n')[0], 'دفع 3 · معمل 1');
  const worker = await readFile(new URL('../service-worker.js', import.meta.url), 'utf8');
  assert.match(worker, /icon:`\.\/assets\/icons\/notify-\$\{card\.icon\}\.png`/); assert.match(worker, /notify-digest\.png/);
  assert.match(worker, /G\.live\?rolling\(\)\.catch\(\(\)=>grouped\(\)\):grouped\(\)/);
  for (const key of [...new Set(Object.values(G.WORDS).map(item => item.icon)), 'digest']) { assert.ok(worker.includes(`'./assets/icons/notify-${key}.png',`), key); assert.ok((await stat(new URL(`../assets/icons/notify-${key}.png`, import.meta.url))).size > 500, key); }
});
