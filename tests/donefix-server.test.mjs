// donefix (2026-12-12) — «مكتمل» يجد خطة المريض بسرعة: GET /api/quick-treatment-plans?clinic=&mrn= يعيد خطط هذا الملف فقط
// من مؤشر خفيف في المخزن نفسه (clinics/{c}/by-mrn/{sha}) مع رجوع للخطط القديمة بلا مؤشر. كل البيانات مصطنعة.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { seed, submit, qp, quickAction, call, quickPlans, getStore, PATIENTS, item, quickPlansModule } from './qa3-server-harness.mjs';

const sha = value => createHash('sha256').update(String(value)).digest('hex');
const store = () => getStore({ name: 'clinic-quick-treatment-plans' });
const byMrn = (mrn, who = 'doctor', clinic = 'clinic-1') => qp(who, 'GET', null, `?${new URLSearchParams({ clinic, mrn })}`);
const countReads = async run => {
  const s = store(), original = s.get; let reads = 0;
  s.get = async (...args) => { if (String(args[0]).includes('/plans/')) reads += 1; return original.apply(s, args); };
  try { return { result: await run(), reads: () => reads }; } finally { s.get = original; }
};

test('donefix: ?mrn= returns only that patient’s plans, newest first, deleted excluded', async () => {
  await seed();
  const first = (await submit({ mrn: PATIENTS[0], items: [item('14', 'root-canal'), item('13', 'root-canal')] })).data.plan;
  await submit({ mrn: PATIENTS[1] });
  await submit({ mrn: PATIENTS[2] });
  const res = await byMrn(PATIENTS[0]);
  assert.equal(res.status, 200);
  assert.deepEqual(res.data.plans.map(plan => plan.id), [first.id]);
  assert.deepEqual(res.data.plans[0].items.map(entry => entry.toothNumber).sort(), ['13', '14']);
  assert.equal((await quickAction('admin', first, 'delete')).status, 200);
  assert.deepEqual((await byMrn(PATIENTS[0])).data.plans, [], 'a deleted plan is never returned');
  // without mrn the full list keeps its existing contract
  assert.equal((await qp('doctor', 'GET', null, '?clinic=clinic-1')).data.plans.length, 2);
});

test('donefix: exact non-zero file number only — different, zero, empty, A-prefix and leading-zero files never match (red line 6)', async () => {
  await seed();
  await submit({ mrn: PATIENTS[0] });
  for (const other of ['0', '00', '', 'A' + PATIENTS[0], '0' + PATIENTS[0], PATIENTS[0] + '1', PATIENTS[1]]) {
    const res = await byMrn(other);
    assert.equal(res.status, 200, other);
    assert.deepEqual(res.data.plans, [], `no plan for «${other}»`);
  }
  // Arabic digits normalize to the same exact file
  const arabic = PATIENTS[0].replace(/\d/g, digit => '٠١٢٣٤٥٦٧٨٩'[digit]);
  assert.equal((await byMrn(arabic)).data.plans.length, 1);
});

test('donefix: the index is written on creation and later lookups read only this patient’s plans (no full scan)', async () => {
  await seed();
  const plan = (await submit({ mrn: PATIENTS[0] })).data.plan;
  for (let index = 1; index < 6; index += 1) await submit({ mrn: PATIENTS[index] });
  const key = quickPlansModule.__test.mrnIndexKey('clinic-1', PATIENTS[0]);
  assert.equal(key, `clinics/clinic-1/by-mrn/${sha(PATIENTS[0])}`, 'same store, outside the plans/ prefix (lists and pulse ignore it)');
  assert.deepEqual((await store().get(key)).ids, [plan.id]);
  await byMrn(PATIENTS[0]); // first lookup completes the index (one scan)
  assert.equal((await store().get(key)).complete, true);
  const { result, reads } = await countReads(() => byMrn(PATIENTS[0]));
  assert.equal(result.data.plans.length, 1);
  assert.equal(reads(), 1, 'one plan read for one plan — not one per clinic plan');
  // a new plan for the same file (another day) joins the complete index
  const days = await store().list({ prefix: 'clinics/clinic-1/patient-day/' });
  for (const { key: dayKey } of days.blobs) await store().delete(dayKey);
  const second = (await submit({ mrn: PATIENTS[0], items: [item('11', 'ceramic-crown')] })).data.plan;
  const after = await byMrn(PATIENTS[0]);
  assert.deepEqual(after.data.plans.map(entry => entry.id).sort(), [plan.id, second.id].sort());
});

test('donefix: legacy plans without an index are found by one fallback scan, then indexed', async () => {
  await seed();
  const plan = (await submit({ mrn: PATIENTS[0] })).data.plan;
  await submit({ mrn: PATIENTS[1] });
  const key = quickPlansModule.__test.mrnIndexKey('clinic-1', PATIENTS[0]);
  await store().delete(key); // a plan created before the index existed
  const legacy = await byMrn(PATIENTS[0]);
  assert.deepEqual(legacy.data.plans.map(entry => entry.id), [plan.id]);
  const index = await store().get(key);
  assert.equal(index.complete, true); assert.deepEqual(index.ids, [plan.id]);
  // an index that only knows newer ids (created after deploy) still scans once for older plans
  await store().setJSON(key, { mrn: PATIENTS[0], ids: [], complete: false });
  assert.deepEqual((await byMrn(PATIENTS[0])).data.plans.map(entry => entry.id), [plan.id]);
});

test('donefix: concurrent creations never lose an id; a contended add marks the index incomplete so the next lookup rescans', async () => {
  await seed();
  const { addPlanToMrnIndex, mrnIndexKey, plansForMrn } = quickPlansModule.__test;
  const ids = Array.from({ length: 8 }, (_, index) => sha(`qa-donefix-${index}`));
  await Promise.all(ids.map(id => addPlanToMrnIndex(store(), 'clinic-1', PATIENTS[3], id)));
  const index = await store().get(mrnIndexKey('clinic-1', PATIENTS[3]));
  // onlyIfNew/onlyIfMatch retries keep every id; if contention outlasts the retries the index is marked incomplete
  // (the next lookup rescans the real plans), so a stored plan can never stay hidden.
  assert.ok(ids.every(id => index.ids.includes(id)) || index.complete === false, JSON.stringify(index));
  // a stored plan whose index entry is missing is still found (index not complete → scan)
  const plan = (await submit({ mrn: PATIENTS[4] })).data.plan;
  await store().setJSON(mrnIndexKey('clinic-1', PATIENTS[4]), { mrn: PATIENTS[4], ids: [], complete: false });
  assert.deepEqual((await plansForMrn('clinic-1', PATIENTS[4], store())).map(entry => entry.id), [plan.id]);
});

test('donefix: permissions unchanged — sign-in required and clinic access enforced on the server', async () => {
  await seed();
  await submit({ mrn: PATIENTS[0] });
  assert.equal((await call(quickPlans, null, 'GET', `/api/quick-treatment-plans?clinic=clinic-1&mrn=${PATIENTS[0]}`)).status, 401);
  assert.equal((await byMrn(PATIENTS[0], 'doctor', 'clinic-2')).status, 403, 'a clinic account cannot read another clinic');
  assert.equal((await byMrn(PATIENTS[0], 'admin', 'clinic-2')).data.plans.length, 0, 'plans are scoped by clinic');
  assert.equal((await byMrn(PATIENTS[0], 'doctor', 'clinic-99')).status, 400);
});
