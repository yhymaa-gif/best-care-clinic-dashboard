import { getStore } from '@netlify/blobs';
import { createHash, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { apiHeaders, canAccessClinic, requireUser, sameOriginRequest } from './lib/session.mjs';
import { sendPushNotifications } from './lib/push.mjs';

const headers = apiHeaders('GET,POST,PUT,PATCH,DELETE,OPTIONS');
const reply = (data, status = 200) => new Response(JSON.stringify(data), { status, headers });
const requestStore = () => getStore({ name: 'clinic-appointment-requests', consistency: 'strong' });
const rateStore = () => getStore({ name: 'clinic-appointment-request-limits', consistency: 'strong' });
/* no_answer: «تم التواصل ولم يتم الرد» (طلب د. يحيى 2026-12-26). حالة مفتوحة تحتاج معاودة الاتصال. */
const statusValues = ['new', 'contacted', 'no_answer', 'booked', 'closed'];
const serviceValues = ['examination', 'pain', 'restorative', 'root_canal', 'prosthodontics', 'implants', 'cosmetic', 'cleaning', 'consultation', 'continue_plan', 'other'];

const periodValues = ['morning', 'evening', 'any'];
/* أيام العمل المعتمدة: الأحد إلى الأربعاء (نفس قاعدة الداشبورد). أيام الإجازة/الإغلاق تضبطها الإدارة وتُحفظ في مخزن الطلبات نفسه. */
const WORK_WEEKDAYS = [0, 1, 2, 3];
const BOOKING_WINDOW_DAYS = 28;
const BOOKING_DAY_LIMIT = 12;
const CLOSED_DAYS_KEY = 'settings/closed-days';
const dateKeyPattern = /^\d{4}-\d{2}-\d{2}$/;
const riyadhDateKey = (ms = Date.now()) => new Date(ms + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
const addDays = (dateKey, count) => { const date = new Date(`${dateKey}T00:00:00Z`); date.setUTCDate(date.getUTCDate() + count); return date.toISOString().slice(0, 10); };
const weekdayOf = dateKey => new Date(`${dateKey}T00:00:00Z`).getUTCDay();
const validDateKey = value => dateKeyPattern.test(value || '') && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
const cleanClosedDays = value => {
  const seen = new Set();
  return (Array.isArray(value) ? value : [])
    .map(entry => ({ date: String(entry?.date || ''), reason: cleanText(entry?.reason, 60) }))
    .filter(entry => validDateKey(entry.date) && !seen.has(entry.date) && seen.add(entry.date))
    .sort((left, right) => left.date.localeCompare(right.date))
    .slice(0, 200);
};
async function readClosedDays(store) {
  const saved = await store.get(CLOSED_DAYS_KEY, { type: 'json', consistency: 'strong' });
  return cleanClosedDays(saved?.closedDays);
}
/* ربط صفحة الحجز بشاشة مواعيد الداشبورد (طلب د. يحيى 2026-12-26):
   الإدارة تحدد عيادة الدكتور وعدد المواعيد الأقصى في اليوم. يُعدّ كل موعد في قائمة ذلك اليوم عدا الملغى،
   فإذا بلغ العدد الحد أُغلق اليوم في صفحة الحجز، وإذا أُلغي موعد عاد اليوم متاحًا تلقائيًا.
   لا يخرج للصفحة العامة إلا العدد المتبقي؛ لا أسماء ولا أي بيانات مرضى. */
const CAPACITY_KEY = 'settings/booking-capacity';
const capacityClinicPattern = /^clinic-([1-9]|1[0-5])$/;
/* السعة تُحسب من جدول اليوم نفسه (قرار د. يحيى 2026-12-26): الجدول مفتوح من 2 ظهرًا حتى 10 مساءً،
   واليوم «ممتلئ» إذا لم يبقَ في جدوله فراغ يكفي موعدًا واحدًا (30 دقيقة). الحد العددي اختياري فوق ذلك. */
const CLINIC_OPEN_MIN = 14 * 60, CLINIC_CLOSE_MIN = 22 * 60, SLOT_MIN = 30;
const cleanCapacity = value => ({
  clinicId: capacityClinicPattern.test(String(value?.clinicId || '')) ? String(value.clinicId) : '',
  perDay: Math.max(0, Math.min(60, Math.floor(Number(value?.perDay) || 0))),
});
/* إن لم تحدد الإدارة شيئًا بعد: عيادة الدكتور يحيى تُعرف من اسم الطبيب في إعدادات العيادات (إذا كانت عيادة واحدة فقط) */
async function detectDoctorClinic() {
  const saved = await getStore({ name: 'clinic-dashboard-config', consistency: 'strong' }).get('clinics', { type: 'json', consistency: 'strong' }).catch(() => null);
  const matches = (Array.isArray(saved?.clinics) ? saved.clinics : []).filter(clinic => clinic && clinic.active !== false && capacityClinicPattern.test(String(clinic.id || '')) && /يحيى|يحيي|yahya/i.test(String(clinic.doctorName || '')));
  return matches.length === 1 ? String(matches[0].id) : '';
}
async function readCapacity(store) {
  const saved = await store.get(CAPACITY_KEY, { type: 'json', consistency: 'strong' });
  if (saved && typeof saved === 'object') return { ...cleanCapacity(saved), auto: false };
  return { clinicId: await detectDoctorClinic(), perDay: 0, auto: true };
}
const dayStateKey = (clinicId, date) => (clinicId === 'clinic-1' ? `days/${date}` : `clinics/${clinicId}/days/${date}`);
const minutesOf = value => {
  const match = /^\s*(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap]m|[صم])?/i.exec(String(value || ''));
  if (!match) return -1;
  let hour = Number(match[1]); const minute = Number(match[2]), mark = (match[3] || '').toLowerCase();
  if (mark === 'pm' || mark === 'م') { if (hour < 12) hour += 12; } else if (mark === 'am' || mark === 'ص') { if (hour === 12) hour = 0; }
  return hour > 23 || minute > 59 ? -1 : hour * 60 + minute;
};
/* كم موعدًا (30 دقيقة) ما زال يتسع له جدول اليوم داخل دوام الدكتور. الملغى لا يُحسب. */
function scheduleLoad(patients) {
  const active = (Array.isArray(patients) ? patients : []).filter(patient => patient && patient.status !== 'cancel');
  const spans = []; let untimed = 0;
  for (const patient of active) {
    const start = minutesOf(patient.start);
    if (start < 0) { untimed += 1; continue; }
    const end = minutesOf(patient.end), from = Math.max(CLINIC_OPEN_MIN, start), to = Math.min(CLINIC_CLOSE_MIN, end > start ? end : start + SLOT_MIN);
    if (to > from) spans.push([from, to]);
  }
  spans.sort((left, right) => left[0] - right[0]);
  let cursor = CLINIC_OPEN_MIN, free = 0;
  for (const [from, to] of spans) { if (from > cursor) free += Math.floor((from - cursor) / SLOT_MIN); cursor = Math.max(cursor, to); }
  if (cursor < CLINIC_CLOSE_MIN) free += Math.floor((CLINIC_CLOSE_MIN - cursor) / SLOT_MIN);
  return { booked: active.length, slotsLeft: Math.max(0, free - untimed) };
}
async function bookedCounts(capacity, dates) {
  const loads = {};
  if (!capacity.clinicId || !dates.length) return loads;
  const days = getStore({ name: 'clinic-dashboard-days', consistency: 'strong' });
  await Promise.all(dates.map(async date => {
    const state = await days.get(dayStateKey(capacity.clinicId, date), { type: 'json', consistency: 'strong' }).catch(() => null);
    loads[date] = scheduleLoad(state?.patients);
  }));
  return loads;
}
function applyCapacity(calendar, capacity, loads) {
  const linked = Boolean(capacity.clinicId);
  return {
    ...calendar,
    capacityLinked: linked,
    days: calendar.days.map(day => {
      if (!linked || day.closed) return day;
      const load = loads[day.date] || { booked: 0, slotsLeft: Math.floor((CLINIC_CLOSE_MIN - CLINIC_OPEN_MIN) / SLOT_MIN) };
      const left = capacity.perDay ? Math.min(load.slotsLeft, Math.max(0, capacity.perDay - load.booked)) : load.slotsLeft;
      return { ...day, full: left <= 0, left };
    }),
  };
}
let calendarCache = { at: 0, value: null };
async function liveCalendar(store, now = Date.now()) {
  const [closedDays, capacity] = await Promise.all([readClosedDays(store), readCapacity(store)]);
  const calendar = bookingCalendar(closedDays, now);
  const loads = await bookedCounts(capacity, calendar.days.filter(day => !day.closed).map(day => day.date));
  const counts = Object.fromEntries(Object.entries(loads).map(([date, load]) => [date, load.booked]));
  return { calendar: applyCapacity(calendar, capacity, loads), capacity, counts, closedDays };
}

/* الأيام القابلة للطلب: أيام العمل القادمة من الغد، مع تعليم المغلق منها. اليوم المفضل «غير نهائي» ويؤكده الاستقبال. */
function bookingCalendar(closedDays, now = Date.now()) {
  const closed = new Set(closedDays.map(entry => entry.date));
  const today = riyadhDateKey(now);
  const days = [];
  for (let offset = 1; offset <= BOOKING_WINDOW_DAYS && days.filter(day => !day.closed).length < BOOKING_DAY_LIMIT; offset += 1) {
    const date = addDays(today, offset);
    if (!WORK_WEEKDAYS.includes(weekdayOf(date))) continue;
    days.push({ date, weekday: weekdayOf(date), closed: closed.has(date) });
  }
  return { today, workWeekdays: WORK_WEEKDAYS, days };
}

const cleanText = (value, max = 120) => String(value || '').trim().replace(/\s+/g, ' ').slice(0, max);
const cleanPhone = value => {
  let phone = String(value || '').replace(/\D/g, '');
  if (phone.startsWith('966')) phone = `0${phone.slice(3)}`;
  if (phone.startsWith('5') && phone.length === 9) phone = `0${phone}`;
  return phone.slice(0, 10);
};
const cleanIdentity = value => String(value || '').replace(/\D/g, '').slice(0, 10);
const cleanHistory = value => (Array.isArray(value) ? value : [])
  .slice(-50)
  .map(entry => ({
    status: statusValues.includes(entry?.status) ? entry.status : 'new',
    note: cleanText(entry?.note, 220),
    at: Number(entry?.at || 0),
    by: cleanText(entry?.by, 80),
  }))
  .filter(entry => entry.at > 0);
const requestIp = request => String(request.headers.get('x-nf-client-connection-ip') || request.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
const ipKey = value => createHash('sha256').update(value).digest('hex');
const submissionFingerprint = ({ phone, identity, service, serviceOther }) => createHash('sha256')
  .update([cleanPhone(phone), cleanIdentity(identity), cleanText(service, 40), cleanText(serviceOther, 100).toLowerCase()].join('|'))
  .digest('hex');
const internalRequestFingerprint = value => createHash('sha256')
  .update(cleanText(value, 180))
  .digest('hex');

async function allowSubmission(request) {
  const key = `limits/${ipKey(requestIp(request))}`;
  const store = rateStore();
  const now = Date.now();
  const saved = await store.get(key, { type: 'json', consistency: 'strong' });
  const current = saved && now < Number(saved.resetAt || 0) ? saved : { count: 0, resetAt: now + 60 * 60 * 1000 };
  current.count = Number(current.count || 0) + 1;
  await store.setJSON(key, current);
  return current.count <= 5;
}

/* متابعة الطلب للمريض (طلب د. يحيى 2026-12-26):
   - رقم متابعة من 8 أرقام يظهر للمريض بعد الإرسال، ورمز سري عشوائي يُحفظ في جهازه (يُخزَّن هنا مجزّأً فقط).
   - الاستعلام إما برمز الجهاز، أو بالجوال + رقم المتابعة معًا. الجوال وحده لا يكشف شيئًا.
   - الرد حالة الطلب فقط: بلا اسم ولا جوال ولا ملاحظات الموظفين. */
const REACTIVATE_GAP_MS = 60 * 60 * 1000;
/* حد التنشيط (طلب د. يحيى 2026-12-26): مرتان في اليوم لكل مريض (بالجوال، مهما تعددت طلباته)، وبينهما ساعة على الأقل. */
const REACTIVATE_PER_DAY = 2;
const reactivationKey = phone => `reactivations/${createHash('sha256').update(`reactivate|${String(phone)}`).digest('hex')}`;
async function reactivationsToday(phone, day) {
  const saved = await rateStore().get(reactivationKey(phone), { type: 'json', consistency: 'strong' });
  return saved && saved.day === day ? Math.max(0, Number(saved.count || 0)) : 0;
}
const sha = value => createHash('sha256').update(String(value)).digest('hex');
const cleanTrackCode = value => { const code = String(value ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, ''); return /^\d{8}$/.test(code) ? code : ''; };
const trackingKey = (phone, code) => `tracking/${sha(`${phone}|${code}`)}`;
const sameHash = (left, right) => { const a = Buffer.from(String(left || ''), 'hex'), b = Buffer.from(String(right || ''), 'hex'); return a.length === 32 && b.length === 32 && timingSafeEqual(a, b); };
/* متى بلغ الطلب كل مرحلة (أول مرة)، من سجل الطلب نفسه. تواريخ فقط: لا ملاحظات ولا اسم الموظف. */
const stageTimes = record => {
  const times = {};
  for (const entry of Array.isArray(record.history) ? record.history : []) {
    if (statusValues.includes(entry?.status) && Number(entry.at) > 0 && !times[entry.status]) times[entry.status] = Number(entry.at);
  }
  if (!times.new && record.createdAt) times.new = record.createdAt;
  return times;
};
const patientStatus = record => ({
  found: true,
  times: stageTimes(record),
  reactivatedAt: record.reactivatedAt || 0,
  code: record.trackCode,
  status: record.status,
  service: record.service,
  preferredDate: record.preferredDate,
  createdAt: record.createdAt,
  updatedAt: record.updatedAt,
});
async function allowLookup(request) {
  const key = `lookups/${ipKey(requestIp(request))}`, store = rateStore(), now = Date.now();
  const saved = await store.get(key, { type: 'json', consistency: 'strong' });
  const current = saved && now < Number(saved.resetAt || 0) ? saved : { count: 0, resetAt: now + 60 * 60 * 1000 };
  current.count = Number(current.count || 0) + 1;
  await store.setJSON(key, current);
  return current.count <= 30;
}
async function trackedRequest(store, body) {
  const token = String(body?.token || ''), id = String(body?.id || '');
  if (/^\d{13}-[0-9a-f-]{36}$/.test(id) && /^[0-9a-f]{48}$/.test(token)) {
    const record = await store.get(`requests/${id}`, { type: 'json', consistency: 'strong' });
    return record && sameHash(sha(token), record.trackHash) ? publicRecord(record) : null;
  }
  const phone = cleanPhone(body?.phone), code = cleanTrackCode(body?.code);
  if (!/^05\d{8}$/.test(phone) || !code) return null;
  const pointer = await store.get(trackingKey(phone, code), { type: 'json', consistency: 'strong' });
  const record = pointer?.requestId ? await store.get(`requests/${pointer.requestId}`, { type: 'json', consistency: 'strong' }) : null;
  return record && cleanPhone(record.phone) === phone && record.trackCode === code ? publicRecord(record) : null;
}

async function listKeys(store, prefix) {
  const keys = [];
  let cursor;
  for (let pageNo = 0; pageNo < 20; pageNo += 1) {
    const page = await store.list({ prefix, ...(cursor ? { cursor } : {}) });
    const entries = Array.isArray(page?.blobs) ? page.blobs : [];
    keys.push(...entries.map(entry => entry.key).filter(Boolean));
    const next = page?.cursor || page?.nextCursor || '';
    if (!next || next === cursor || !entries.length) break;
    cursor = next;
  }
  return keys;
}

const publicRecord = value => ({
  id: cleanText(value?.id, 80),
  patientId: cleanText(value?.patientId, 80),
  name: cleanText(value?.name, 80),
  file: cleanText(value?.file, 40),
  phone: cleanPhone(value?.phone),
  identity: cleanIdentity(value?.identity),
  clinicId: /^clinic-([1-9]|1[0-5])$/.test(value?.clinicId || '') ? value.clinicId : '',
  doctorName: cleanText(value?.doctorName, 80),
  priority: value?.priority === 'urgent' ? 'urgent' : 'normal',
  sourceDate: /^\d{4}-\d{2}-\d{2}$/.test(value?.sourceDate || '') ? value.sourceDate : '',
  service: serviceValues.includes(value?.service) ? value.service : 'other',
  serviceOther: cleanText(value?.serviceOther, 100),
  note: cleanText(value?.note, 220),
  preferredDate: validDateKey(value?.preferredDate) ? value.preferredDate : '',
  preferredPeriod: periodValues.includes(value?.preferredPeriod) ? value.preferredPeriod : '',
  source: cleanText(value?.source, 40) || 'direct',
  status: statusValues.includes(value?.status) ? value.status : 'new',
  createdAt: Number(value?.createdAt || 0),
  updatedAt: Number(value?.updatedAt || 0),
  handledBy: cleanText(value?.handledBy, 80),
  lastActionNote: cleanText(value?.lastActionNote, 220),
  trackCode: cleanTrackCode(value?.trackCode),
  reactivatedAt: Math.max(0, Number(value?.reactivatedAt || 0)) || 0,
  reactivations: Math.max(0, Math.min(99, Number(value?.reactivations || 0))) || 0,
  trackHash: /^[0-9a-f]{64}$/.test(value?.trackHash || '') ? value.trackHash : '',
  history: cleanHistory(value?.history),
});

export default async request => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'GET' && !sameOriginRequest(request)) return reply({ error: 'Invalid request origin' }, 403);

  const store = requestStore();
  const url = new URL(request.url);

  /* عام بلا دخول: تقويم الأيام القابلة للطلب لصفحة الحجز (تواريخ فقط، بلا أسباب الإغلاق ولا أي بيانات مرضى) */
  if (request.method === 'GET' && url.searchParams.get('public') === 'calendar') {
    /* أمان وتكلفة: هذا المسار عام بلا دخول ويقرأ عدة ملفات في كل مرة، فيُخزَّن الناتج دقيقة واحدة
       حتى لا يُستنزف الخادم بطلبات متكررة. التحقق عند إرسال الطلب يبقى مباشرًا بلا تخزين. */
    const ttl = Math.max(0, Number(process.env.BOOKING_CALENDAR_CACHE_MS ?? 60000) || 0), now = Date.now();
    if (!ttl || !calendarCache.value || now - calendarCache.at >= ttl) calendarCache = { at: now, value: (await liveCalendar(store)).calendar };
    return new Response(JSON.stringify(calendarCache.value), { status: 200, headers: { ...headers, 'Cache-Control': `public, max-age=${Math.floor(ttl / 1000)}` } });
  }

  if (request.method === 'POST') {
    let body;
    try { body = await request.json(); } catch { return reply({ error: 'Invalid JSON' }, 400); }
    /* عام بلا دخول: حالة طلب واحد لصاحبه. الرد واحد عند أي خطأ (غير موجود) حتى لا يُستدل به على وجود جوال أو رقم متابعة. */
    if (body?.action === 'status') {
      if (!await allowLookup(request)) return reply({ error: 'Too many requests. Please try again later.' }, 429);
      const record = await trackedRequest(store, body);
      return reply(record && record.trackCode ? { ok: true, ...patientStatus(record) } : { ok: true, found: false });
    }
    /* عام بلا دخول: «تنشيط الطلب» (طلب د. يحيى 2026-12-26). صاحب الطلب نفسه (رمز الجهاز أو الجوال + رقم المتابعة) يعيد طلبه
       إلى واجهة الإدارة: الطلب المغلق يعود «جديدًا»، والمفتوح يُعلَّم ويُنبَّه عليه. مرة كل 6 ساعات، ولا يُنشَّط طلب محجوز. */
    if (body?.action === 'reactivate') {
      if (!await allowLookup(request)) return reply({ error: 'Too many requests. Please try again later.' }, 429);
      const record = await trackedRequest(store, body);
      if (!record || !record.trackCode) return reply({ ok: true, found: false });
      const now = Date.now();
      if (record.status === 'booked') return reply({ ok: true, ...patientStatus(record), reactivated: false, reason: 'booked' });
      const today = riyadhDateKey(now), used = await reactivationsToday(record.phone, today);
      if (used >= REACTIVATE_PER_DAY) return reply({ ok: true, ...patientStatus(record), reactivated: false, reason: 'limit', left: 0 });
      if (now - record.reactivatedAt < REACTIVATE_GAP_MS) return reply({ ok: true, ...patientStatus(record), reactivated: false, reason: 'recent', left: REACTIVATE_PER_DAY - used });
      const status = ['closed', 'no_answer'].includes(record.status) ? 'new' : record.status;
      const updated = publicRecord({
        ...record, status, reactivatedAt: now, reactivations: record.reactivations + 1, updatedAt: now,
        history: [...record.history, { status, note: 'نشّط المريض طلبه من رابط المواعيد', at: now, by: 'المريض' }],
      });
      await store.setJSON(`requests/${record.id}`, updated);
      await rateStore().setJSON(reactivationKey(record.phone), { day: today, count: used + 1 });
      await sendPushNotifications({
        type: 'appointment_request',
        title: 'تنشيط طلب موعد',
        body: `${record.name} نشّط طلبه وينتظر التواصل.`,
        tag: `appointment-request-${record.id}`,
        url: `/appointment-requests.html?focus=${encodeURIComponent(record.id)}`,
      });
      return reply({ ok: true, ...patientStatus(updated), reactivated: true, left: REACTIVATE_PER_DAY - used - 1 });
    }
    const auth = await requireUser(request);
    const internalSource = cleanText(body?.source, 40) === 'doctor_earliest';
    if (internalSource && auth.ok) {
      const clinicId = /^clinic-([1-9]|1[0-5])$/.test(body?.clinicId || '') ? body.clinicId : '';
      if (!clinicId || !canAccessClinic(auth.user, clinicId)) return reply({ error: 'Clinic access denied' }, 403);
      const name = cleanText(body?.name, 80);
      const patientId = cleanText(body?.patientId, 80);
      const file = cleanText(body?.file, 40);
      const phone = cleanPhone(body?.phone);
      const identity = cleanIdentity(body?.identity);
      const idempotencyKey = cleanText(body?.idempotencyKey, 180);
      if (name.length < 2 || !patientId || idempotencyKey.length < 12) return reply({ error: 'Incomplete patient request' }, 400);
      const duplicateStore = rateStore();
      const duplicateKey = `internal/${internalRequestFingerprint(idempotencyKey)}`;
      const duplicate = await duplicateStore.get(duplicateKey, { type: 'json', consistency: 'strong' });
      if (duplicate?.requestId) {
        const existing = await store.get(`requests/${cleanText(duplicate.requestId, 80)}`, { type: 'json', consistency: 'strong' });
        if (existing) return reply({ ok: true, duplicate: true, requestId: existing.id, request: publicRecord(existing) });
      }
      const now = Date.now();
      const id = `${now}-${randomUUID()}`;
      const actor = cleanText(auth.user?.displayName || auth.user?.username || 'الطبيب', 80);
      const record = publicRecord({
        id, patientId, name, file, phone, identity, clinicId,
        doctorName: body?.doctorName,
        priority: 'urgent',
        sourceDate: body?.sourceDate,
        service: 'examination',
        note: cleanText(body?.note, 220) || 'يرجى التواصل مع المريض عاجلًا لتقديم أقرب موعد متاح.',
        source: 'doctor_earliest',
        status: 'new', createdAt: now, updatedAt: now,
        history: [{ status: 'new', note: 'طلب الطبيب التواصل لتقديم أقرب موعد متاح', at: now, by: actor }],
      });
      await store.setJSON(`requests/${id}`, record);
      await duplicateStore.setJSON(duplicateKey, { requestId: id, createdAt: now });
      await sendPushNotifications({
        type: 'appointment_request',
        title: '⚡ طلب أقرب موعد',
        body: `${name}${file ? ` — ملف ${file}` : ''} يحتاج تواصلًا عاجلًا لتقديم أقرب موعد.`,
        tag: `earliest-appointment-${id}`,
        url: `/appointment-requests.html?focus=${encodeURIComponent(id)}`,
        clinicId,
      });
      return reply({ ok: true, requestId: id, request: record }, 201);
    }
    if (internalSource) return reply({ error: auth.error || 'Authentication required' }, auth.status || 401);
    if (!await allowSubmission(request)) return reply({ error: 'Too many requests. Please try again later.' }, 429);
    if (cleanText(body?.website, 40)) return reply({ ok: true });
    const startedAt = Number(body?.startedAt || 0);
    if (!startedAt || Date.now() - startedAt < 1800 || Date.now() - startedAt > 2 * 60 * 60 * 1000) {
      return reply({ error: 'Please review the form and try again.' }, 400);
    }
    const name = cleanText(body?.name, 80);
    const phone = cleanPhone(body?.phone);
    const identity = cleanIdentity(body?.identity);
    const service = serviceValues.includes(body?.service) ? body.service : 'other';
    const serviceOther = cleanText(body?.serviceOther, 100);
    const note = cleanText(body?.note, 220);
    const source = cleanText(body?.source, 40) || 'direct';
    if (name.length < 2) return reply({ error: 'Name is required' }, 400);
    if (!/^05\d{8}$/.test(phone)) return reply({ error: 'A valid Saudi mobile number is required' }, 400);
    /* الهوية اختيارية في طلب الحجز (قرار د. يحيى 2026-12-26)؛ إن أُدخلت فيجب أن تكون صحيحة */
    if (identity && !/^[12]\d{9}$/.test(identity)) return reply({ error: 'A valid identity number is required' }, 400);
    const preferredDate = String(body?.preferredDate || '');
    const preferredPeriod = periodValues.includes(body?.preferredPeriod) ? body.preferredPeriod : '';
    if (preferredDate) {
      const { calendar } = await liveCalendar(store);
      const day = calendar.days.find(entry => entry.date === preferredDate);
      if (!day) return reply({ error: 'Preferred day is not a working day' }, 400);
      if (day.closed) return reply({ error: 'Preferred day is closed' }, 400);
      if (day.full) return reply({ error: 'Preferred day is closed (fully booked)' }, 400);
    }
    if (service === 'other' && serviceOther.length < 2) return reply({ error: 'Service details are required' }, 400);

    const now = Date.now();
    const duplicateStore = rateStore();
    const duplicateKey = `duplicates/${submissionFingerprint({ phone, identity, service, serviceOther })}`;
    const duplicate = await duplicateStore.get(duplicateKey, { type: 'json', consistency: 'strong' });
    if (duplicate && now - Number(duplicate.createdAt || 0) < 10 * 60 * 1000) {
      return reply({
        ok: true,
        duplicate: true,
        requestId: cleanText(duplicate.requestId, 80),
        trackCode: publicRecord(await store.get(`requests/${cleanText(duplicate.requestId, 80)}`, { type: 'json', consistency: 'strong' }) || {}).trackCode,
        message: 'تم استلام طلبك مسبقًا، وسيتم التواصل معك لتحديد الموعد.',
      });
    }
    const id = `${now}-${randomUUID()}`;
    const trackCode = String(randomInt(10000000, 100000000)), trackToken = randomBytes(24).toString('hex');
    const record = publicRecord({
      id,
      trackCode,
      trackHash: sha(trackToken),
      name,
      phone,
      identity,
      service,
      serviceOther,
      note,
      preferredDate,
      preferredPeriod,
      source,
      status: 'new',
      createdAt: now,
      updatedAt: now,
      history: [{ status: 'new', note: 'تم استلام الطلب من رابط المواعيد', at: now, by: 'النظام' }],
    });
    await store.setJSON(`requests/${id}`, record);
    await store.setJSON(trackingKey(phone, trackCode), { requestId: id, createdAt: now });
    await duplicateStore.setJSON(duplicateKey, { requestId: id, createdAt: now });
    await sendPushNotifications({
      type: 'appointment_request',
      title: 'طلب موعد جديد',
      body: `طلب جديد من ${name}${preferredDate ? ` — يفضّل ${preferredDate}${preferredPeriod === 'morning' ? ' صباحًا' : preferredPeriod === 'evening' ? ' مساءً' : ''}` : ''} — يحتاج تواصل الإدارة.`,
      tag: `appointment-request-${id}`,
      url: `/appointment-requests.html?focus=${encodeURIComponent(id)}`,
    });
    return reply({ ok: true, requestId: id, trackCode, trackToken, message: 'سيتم التواصل معك لتحديد أقرب موعد مناسب للفحص والتشخيص.' }, 201);
  }

  const auth = await requireUser(request);
  if (!auth.ok) return reply({ error: auth.error }, auth.status);
  if (auth.user?.role !== 'admin') return reply({ error: 'Admin role required' }, 403);

  /* أيام الإجازة/الإغلاق: تضبطها الإدارة وتنعكس فورًا على صفحة طلب الموعد */
  if (url.searchParams.get('settings') === 'closed-days') {
    if (request.method === 'GET') { const live = await liveCalendar(store); return reply({ closedDays: live.closedDays, calendar: live.calendar, capacity: live.capacity, counts: live.counts }); }
    if (request.method === 'PUT') {
      let payload;
      try { payload = await request.json(); } catch { return reply({ error: 'Invalid JSON' }, 400); }
      if (!Array.isArray(payload?.closedDays)) return reply({ error: 'closedDays must be a list' }, 400);
      if (payload.closedDays.some(entry => !validDateKey(String(entry?.date || '')))) return reply({ error: 'Invalid date' }, 400);
      const closedDays = cleanClosedDays(payload.closedDays);
      calendarCache = { at: 0, value: null };
      await store.setJSON(CLOSED_DAYS_KEY, { closedDays, updatedAt: Date.now(), updatedBy: cleanText(auth.user?.displayName || auth.user?.username, 80) });
      const live = await liveCalendar(store);
      return reply({ ok: true, closedDays, calendar: live.calendar, capacity: live.capacity, counts: live.counts });
    }
    return reply({ error: 'Method not allowed' }, 405);
  }

  /* سعة اليوم وعيادة الدكتور: تربط صفحة الحجز بقائمة مواعيد الداشبورد */
  if (url.searchParams.get('settings') === 'booking-capacity') {
    if (request.method === 'PUT') {
      let payload;
      try { payload = await request.json(); } catch { return reply({ error: 'Invalid JSON' }, 400); }
      const perDay = Number(payload?.perDay);
      if (!Number.isInteger(perDay) || perDay < 0 || perDay > 60) return reply({ error: 'perDay must be a whole number from 0 to 60' }, 400);
      if (perDay > 0 && !capacityClinicPattern.test(String(payload?.clinicId || ''))) return reply({ error: 'A clinic is required' }, 400);
      const capacity = cleanCapacity(payload);
      calendarCache = { at: 0, value: null };
      await store.setJSON(CAPACITY_KEY, { ...capacity, updatedAt: Date.now(), updatedBy: cleanText(auth.user?.displayName || auth.user?.username, 80) });
    } else if (request.method !== 'GET') return reply({ error: 'Method not allowed' }, 405);
    const live = await liveCalendar(store);
    return reply({ ok: true, capacity: live.capacity, calendar: live.calendar, counts: live.counts });
  }

  if (request.method === 'GET') {
    const limit = Math.max(1, Math.min(200, Number(url.searchParams.get('limit') || 100)));
    const keys = await listKeys(store, 'requests/');
    const records = (await Promise.all(keys.slice(-limit * 2).map(key => store.get(key, { type: 'json', consistency: 'strong' }))))
      .filter(Boolean)
      .map(publicRecord)
      .sort((left, right) => right.createdAt - left.createdAt)
      .slice(0, limit);
    return reply({ requests: records.map(({ trackHash, ...rest }) => rest), updatedAt: Date.now() });
  }

  let body;
  try { body = await request.json(); } catch { return reply({ error: 'Invalid JSON' }, 400); }
  const id = cleanText(body?.id, 80);
  if (!/^\d{13}-[a-f0-9-]{36}$/.test(id)) return reply({ error: 'Invalid request id' }, 400);
  const key = `requests/${id}`;
  const existing = await store.get(key, { type: 'json', consistency: 'strong' });
  if (!existing) return reply({ error: 'Request not found' }, 404);

  if (request.method === 'PATCH') {
    const status = statusValues.includes(body?.status) ? body.status : '';
    if (!status) return reply({ error: 'Invalid status' }, 400);
    const actionNote = cleanText(body?.note, 220);
    const actor = auth.user?.displayName || auth.user?.username || '';
    const now = Date.now();
    const previous = publicRecord(existing);
    const changed = status !== previous.status || Boolean(actionNote);
    const history = changed
      ? [...previous.history, { status, note: actionNote || 'تم تحديث حالة الطلب', at: now, by: actor }]
      : previous.history;
    const updated = publicRecord({
      ...existing,
      status,
      updatedAt: changed ? now : Number(existing.updatedAt || now),
      handledBy: actor,
      lastActionNote: actionNote || previous.lastActionNote,
      history,
    });
    await store.setJSON(key, updated);
    const { trackHash, ...visible } = updated;
    return reply({ ok: true, request: visible });
  }

  if (request.method === 'DELETE') {
    await store.delete(key);
    return reply({ ok: true });
  }

  return reply({ error: 'Method not allowed' }, 405);
};

export const __test = { scheduleLoad, minutesOf, applyCapacity, cleanCapacity, dayStateKey, bookingCalendar, cleanClosedDays, riyadhDateKey, validDateKey, WORK_WEEKDAYS, periodValues, cleanPhone, cleanIdentity, publicRecord, submissionFingerprint, internalRequestFingerprint, statusValues, serviceValues };
