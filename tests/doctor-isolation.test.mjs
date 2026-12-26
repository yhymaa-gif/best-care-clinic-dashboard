import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createHmac, randomBytes } from 'node:crypto';
import { seed, getStore, submit, PATIENTS } from './qa3-server-harness.mjs';

/* فصل حسابات الأطباء (2026-12-26): كل طبيب يدخل باسم مستخدم خاص ولا يرى من بيانات طبيب آخر
   إلا بيانات المريض العامة (الاسم، رقم الملف، الجوال، الهوية). */
const load = async name => (await import(`../netlify/functions/${name}.mjs`)).default;
const sha = value => createHash('sha256').update(String(value)).digest('hex');
async function login(user) {
  const raw = randomBytes(16).toString('hex');
  await getStore({ name: 'clinic-dashboard-auth-sessions' }).setJSON(`sessions/${sha(raw)}`, { user, tokenSignature: createHmac('sha256', process.env.AUTH_SESSION_SECRET).update(raw).digest('hex'), lastSeenAt: Date.now(), expiresAt: Date.now() + 864e5 });
  await getStore({ name: 'clinic-dashboard-auth-users' }).setJSON(`users/${user.username}`, user);
  return raw;
}
async function as(token, fn, path, method = 'GET', body) {
  const handler = await load(fn);
  const response = await handler(new Request(`https://qa3.local${path}`, { method, headers: { origin: 'https://qa3.local', 'content-type': 'application/json', cookie: `bc_session=${token}` }, ...(body ? { body: JSON.stringify(body) } : {}) }));
  return { status: response.status, text: await response.text() };
}
const PRIVATE = /SECRET-PROC-C1|SECRET-PAY-C1|clinic-1|2026-12-27/;

test('a second doctor signs in separately and cannot reach the first doctor\'s data', async () => {
  await seed();
  await getStore({ name: 'clinic-dashboard-config' }).setJSON('clinics', { version: 2, clinics: [{ id: 'clinic-1', name: 'عيادة 1', doctorName: 'د. أول', active: true }, { id: 'clinic-2', name: 'عيادة 2', doctorName: 'د. ثاني', active: true }] });
  const plan = await submit({ mrn: PATIENTS[0] });
  assert.equal(plan.status, 201);
  await getStore({ name: 'clinic-dashboard-days', consistency: 'strong' }).setJSON('days/2026-12-27', { revision: 1, patients: [{ id: 'd1', name: 'مريض تجريبي 1', file: PATIENTS[0], phone: '0500000001', start: '17:00', end: '17:30', procedure: 'SECRET-PROC-C1', status: 'waiting', paymentNote: 'SECRET-PAY-C1' }] });
  const doctor2 = await login({ username: 'qa-doctor-2', displayName: 'د. ثاني', role: 'clinic', clinicId: 'clinic-2', jobTitle: 'doctor' });

  /* كل طلب مباشر لبيانات عيادة الطبيب الأول يُرفض */
  for (const [fn, path] of [
    ['state', '/api/state?clinic=clinic-1&date=2026-12-27'], ['state', '/api/state?clinic=clinic-1&month=2026-12'], ['state', '/api/state?date=2026-12-27'],
    ['patients', '/api/patients?clinic=clinic-1'], ['patient-lookup', `/api/patient-lookup?clinic=clinic-1&type=file&value=${PATIENTS[0]}`],
    ['patient-profile', `/api/patient-profile?clinic=clinic-1&type=file&value=${PATIENTS[0]}`], ['quick-treatment-plans', `/api/quick-treatment-plans?clinic=clinic-1&mrn=${PATIENTS[0]}`],
    ['lab-cases', '/api/lab-cases?clinic=clinic-1'], ['lab-cases', '/api/lab-cases?clinic=clinic-2&scope=all'], ['treatment-catalog', '/api/treatment-catalog?clinic=clinic-1'],
    ['treatment-plan-registry', '/api/treatment-plan-registry?clinic=clinic-1'], ['treatment-plan-admin-approval', '/api/treatment-plan-admin-approval?clinic=clinic-1'],
    ['admin-patients', '/api/admin-patients?date=2026-12-27'], ['statistics', '/api/statistics'], ['appointment-requests', '/api/appointment-requests'],
  ]) {
    const result = await as(doctor2, fn, path);
    assert.ok([400, 403].includes(result.status), `${path} -> ${result.status}`);
    assert.doesNotMatch(result.text, /SECRET|مريض تجريبي|0500000001/, path);
  }

  /* طلب «كل العيادات» من غير الإدارة يُعامل كعيادته فقط */
  const all = await as(doctor2, 'patient-lookup', `/api/patient-lookup?clinic=all&type=file&value=${PATIENTS[0]}`);
  assert.equal(all.status, 200); assert.doesNotMatch(all.text, PRIVATE); assert.match(all.text, /"source":"shared-directory"/);

  /* داخل عيادته لا يظهر شيء من خطط أو مواعيد الطبيب الأول */
  for (const [fn, path] of [['patients', '/api/patients?clinic=clinic-2'], ['quick-treatment-plans', `/api/quick-treatment-plans?clinic=clinic-2&mrn=${PATIENTS[0]}`], ['quick-treatment-plans', `/api/quick-treatment-plans?clinic=clinic-2&id=${plan.data.plan?.id || plan.data.id}`], ['clinics', '/api/clinics'], ['presence', '/api/presence']]) {
    const result = await as(doctor2, fn, path);
    assert.doesNotMatch(result.text, /SECRET|مريض تجريبي|0500000001|د\. أول/, path);
  }

  /* بيانات المريض العامة مشتركة: الهوية فقط، بلا عيادة ولا تاريخ ولا تفاصيل */
  for (const query of [`type=file&value=${PATIENTS[0]}`, 'type=phone&value=0500000001', `type=query&value=${encodeURIComponent('مريض تجريبي 1')}`]) {
    const result = await as(doctor2, 'patient-lookup', `/api/patient-lookup?clinic=clinic-2&${query}`);
    assert.equal(result.status, 200, query);
    const data = JSON.parse(result.text), match = data.matches.find(item => item.patient.file === PATIENTS[0]);
    assert.ok(match, `shared identity found by ${query}`);
    assert.deepEqual(match, { patient: { id: '', name: 'مريض تجريبي 1', file: PATIENTS[0], phone: '0500000001', nationalId: '' }, clinicId: 'clinic-2', sourceDate: '', source: 'shared-directory' });
    assert.doesNotMatch(result.text, PRIVATE, query);
  }
  const profile = await as(doctor2, 'patient-profile', `/api/patient-profile?clinic=clinic-2&type=file&value=${PATIENTS[0]}`);
  assert.equal(profile.status, 200);
  const body = JSON.parse(profile.text);
  assert.equal(body.patient.name, 'مريض تجريبي 1');
  assert.deepEqual([body.appointments, body.plans, body.quickPlans, body.labs, body.prescriptions], [[], [], [], [], []]);
  assert.deepEqual(body.summary, { appointments: 0, plans: 0, quickPlans: 0, prescriptions: 0, labs: 0, openPayments: 0, communications: 0 });
  assert.doesNotMatch(profile.text, PRIVATE);

  /* الطبيب الأول ما زال يرى مريضه كاملًا كما كان */
  const own = await as(await login({ username: 'qa-doctor-1', displayName: 'د. أول', role: 'clinic', clinicId: 'clinic-1', jobTitle: 'doctor' }), 'patient-lookup', `/api/patient-lookup?clinic=clinic-1&type=file&value=${PATIENTS[0]}`);
  assert.match(own.text, /"source":"directory"|"source":"treatment-plan"|"source":"appointment"/);
});

test('a doctor account cannot write into another doctor\'s clinic', async () => {
  await seed();
  const doctor2 = await login({ username: 'qa-doctor-2', displayName: 'د. ثاني', role: 'clinic', clinicId: 'clinic-2', jobTitle: 'doctor' });
  for (const [fn, path, method, body] of [
    ['state', '/api/state?clinic=clinic-1&date=2026-12-27', 'PUT', { patients: [] }],
    ['treatment-catalog', '/api/treatment-catalog?clinic=clinic-1', 'PUT', { items: [] }],
    ['clinics', '/api/clinics', 'PUT', { clinics: [] }],
    ['quick-treatment-plans', '/api/quick-treatment-plans', 'POST', { clinicId: 'clinic-1', patientMrn: PATIENTS[0], patientName: 'x', items: [] }],
  ]) {
    const result = await as(doctor2, fn, path, method, body);
    assert.equal(result.status, 403, `${method} ${path} -> ${result.status}`);
  }
});
