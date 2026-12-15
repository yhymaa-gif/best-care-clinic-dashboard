// QA2 — race and contract tests for the Quick Plan ↔ costed plan synchronization.
// Plan: docs/CHECKPOINT-qa2-sync.md. Runs the real Netlify handlers against an
// in-memory Blobs store with etag / onlyIfMatch / onlyIfNew semantics.
// All users, patients and prices are fictional.
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
import { createHash, createHmac, randomBytes } from 'node:crypto';

const MOCK = `
const STORES = globalThis.__QA2_BLOBS ||= new Map();
let counter = 0;
const tick = () => new Promise(resolve => setImmediate(resolve));
function makeStore(name) {
  const values = new Map(), etags = new Map();
  return {
    name, values, etags,
    async list({ prefix = '' } = {}) { await tick(); return { blobs: [...values.keys()].filter(key => key.startsWith(prefix)).map(key => ({ key, etag: etags.get(key) })) }; },
    async get(key) { await tick(); return values.has(key) ? structuredClone(values.get(key)) : null; },
    async getMetadata(key) { await tick(); return values.has(key) ? { etag: etags.get(key) } : null; },
    async getWithMetadata(key) { await tick(); return values.has(key) ? { data: structuredClone(values.get(key)), etag: etags.get(key) } : null; },
    async setJSON(key, value, options = {}) {
      await tick();
      if (options.onlyIfNew && values.has(key)) return { modified: false };
      if (options.onlyIfMatch && etags.get(key) !== options.onlyIfMatch) return { modified: false };
      values.set(key, structuredClone(value)); etags.set(key, 'etag-' + (++counter));
      return { modified: true, etag: etags.get(key) };
    },
    async delete(key) { await tick(); values.delete(key); etags.delete(key); }
  };
}
export function getStore(options) {
  const name = typeof options === 'string' ? options : options?.name;
  if (!STORES.has(name)) STORES.set(name, makeStore(name));
  return STORES.get(name);
}
`;
register(`data:text/javascript,${encodeURIComponent(`
export async function resolve(specifier, context, next) {
  if (specifier === '@netlify/blobs') return { url: ${JSON.stringify(`data:text/javascript,${encodeURIComponent(MOCK)}`)}, shortCircuit: true };
  return next(specifier, context);
}`)}`);

process.env.AUTH_ENABLED = 'true';
process.env.AUTH_SESSION_SECRET = 'qa2-test-only-not-a-secret-0123456789abcdef';
process.env.APP_ORIGIN = 'https://qa2.local';

const { getStore } = await import('@netlify/blobs');
const quickPlans = (await import('../netlify/functions/quick-treatment-plans.mjs')).default;
const treatmentPlan = (await import('../netlify/functions/treatment-plan.mjs')).default;
const { DEFAULT_CATALOG_ITEMS } = await import('../netlify/functions/treatment-catalog.mjs');
const bridge = await import('../netlify/functions/lib/quick-plan-cost-bridge.mjs');
let adminApproval = null;
try { adminApproval = (await import('../netlify/functions/treatment-plan-admin-approval.mjs')).default; } catch { adminApproval = null; }

const sha = value => createHash('sha256').update(String(value)).digest('hex');
const USERS = {
  nurse: { username: 'qa2-nurse', displayName: 'ممرضة تجريبية', role: 'clinic', clinicId: 'clinic-1', jobTitle: 'nurse' },
  doctor: { username: 'qa2-doctor', displayName: 'د. طبيب تجريبي', role: 'clinic', clinicId: 'clinic-1' },
  other: { username: 'qa2-other', displayName: 'د. عيادة أخرى', role: 'clinic', clinicId: 'clinic-2' },
  admin: { username: 'qa2-admin', displayName: 'إدارة تجريبية', role: 'admin' }
};
const tokens = {};
const PRICED = DEFAULT_CATALOG_ITEMS.map(item => ({ ...item, beforePrice: 500, afterPrice: 400 }));

async function seed() {
  globalThis.__QA2_BLOBS.clear();
  const sessions = getStore({ name: 'clinic-dashboard-auth-sessions' });
  for (const [who, user] of Object.entries(USERS)) {
    const raw = randomBytes(16).toString('hex'); tokens[who] = raw;
    await sessions.setJSON(`sessions/${sha(raw)}`, { user, tokenSignature: createHmac('sha256', process.env.AUTH_SESSION_SECRET).update(raw).digest('hex'), lastSeenAt: Date.now(), expiresAt: Date.now() + 864e5 });
    await getStore({ name: 'clinic-dashboard-auth-users' }).setJSON(`users/${user.username}`, user);
  }
  await getStore({ name: 'clinic-dashboard-config' }).setJSON('clinics', { clinics: [{ id: 'clinic-1', doctorName: USERS.doctor.displayName }, { id: 'clinic-2', doctorName: USERS.other.displayName }] });
  await getStore({ name: 'clinic-patient-directory' }).setJSON('registry/global', {
    records: {
      'qa2-p1': { fullName: 'مريض تجريبي أول', fileNo: '900001', mobile: '0500000001', latestClinicId: 'clinic-1', clinicIds: ['clinic-1'] },
      'qa2-p2': { fullName: 'مريض تجريبي ثان', fileNo: '900002', mobile: '0500000002', latestClinicId: 'clinic-1', clinicIds: ['clinic-1'] }
    },
    aliases: { 'file:900001': 'qa2-p1', 'file:900002': 'qa2-p2' }, revision: 1, updatedAt: 1
  });
  await getStore({ name: 'clinic-treatment-catalog' }).setJSON('catalog/clinic-1', { items: PRICED });
}
async function call(fn, who, method, path, body) {
  const headers = { cookie: `bc_session=${tokens[who]}`, origin: 'https://qa2.local', 'content-type': 'application/json' };
  const response = await fn(new Request(`https://qa2.local${path}`, { method, headers, ...(body ? { body: JSON.stringify(body) } : {}) }));
  return { status: response.status, data: await response.json() };
}
const qp = (who, method, body, qs = '') => call(quickPlans, who, method, `/api/quick-treatment-plans${qs}`, body);
const item = (toothNumber, procedureId) => ({ toothNumber, procedureId, matchState: 'exact', originalInput: `${procedureId} ${toothNumber}` });
async function submit({ mrn = '900001', items = [item('16', 'root-canal')], optionalItems, key = randomBytes(8).toString('hex'), who = 'nurse' } = {}) {
  return qp(who, 'POST', {
    clinicId: 'clinic-1', patientMrn: mrn, patientName: 'x', patientAge: 40, treatingDentist: USERS.doctor.displayName,
    numberingSystem: 'fdi', originalInput: items.map(entry => entry.originalInput).join('\n'), items,
    ...(optionalItems ? { optionalItems } : {}), examinationConfirmed: true, discussionConfirmed: false, idempotencyKey: `qa2-${key}`
  });
}
const update = (who, plan, items, extra = {}) => qp(who, 'PATCH', { clinicId: 'clinic-1', id: plan.id, expectedRevision: plan.revision, action: 'update', items, ...extra });
const planStore = () => getStore({ name: 'clinic-treatment-plans' });
function versionRecord(planNo) {
  return [...planStore().values.entries()].find(([key, value]) => key.includes('/versions/') && value.plan.meta.planNo === planNo)?.[1];
}
const costQuery = costPlan => `?${new URLSearchParams({ patientId: costPlan.patientId, date: costPlan.date, planNo: costPlan.planNo, clinic: costPlan.clinicId })}`;
async function editorLoad(costPlan, who = 'admin') { return (await call(treatmentPlan, who, 'GET', `/api/treatment-plan${costQuery(costPlan)}`)).data; }
async function editorSave(costPlan, plan, who = 'admin') { return call(treatmentPlan, who, 'PUT', `/api/treatment-plan${costQuery(costPlan)}`, { plan }); }
const allItems = plan => plan.phases.flatMap(phase => phase.items);

test('concurrent nurse and doctor PATCHes with the same expectedRevision: exactly one wins, the loser gets a bilingual REVISION_CONFLICT', async () => {
  await seed();
  const created = await submit();
  assert.equal(created.status, 201);
  const plan = created.data.plan;
  const [nurse, doctor] = await Promise.all([
    update('nurse', plan, [item('16', 'root-canal'), item('17', 'cosmetic-filling')]),
    update('doctor', plan, [item('16', 'root-canal'), item('26', 'cosmetic-filling')])
  ]);
  const statuses = [nurse.status, doctor.status].sort();
  assert.deepEqual(statuses, [200, 409]);
  const loser = nurse.status === 409 ? nurse : doctor;
  assert.equal(loser.data.code, 'REVISION_CONFLICT');
  assert.match(loser.data.errorAr || '', /تعارض|عدّل/);
  const latest = await qp('doctor', 'GET', null, `?clinic=clinic-1&id=${plan.id}`);
  assert.equal(latest.data.plan.revision, plan.revision + 1, 'only one revision step is written');
});

test('a stale expectedRevision is rejected without writing and reports the latest revision', async () => {
  await seed();
  const plan = (await submit()).data.plan;
  const first = await update('doctor', plan, [item('16', 'root-canal'), item('11', 'cosmetic-filling')]);
  assert.equal(first.status, 200);
  const stale = await update('nurse', plan, [item('21', 'cosmetic-filling')]);
  assert.equal(stale.status, 409);
  assert.equal(stale.data.error, 'Revision conflict', 'legacy error text is kept for existing callers');
  assert.equal(stale.data.latestRevision, first.data.plan.revision);
  const latest = await qp('doctor', 'GET', null, `?clinic=clinic-1&id=${plan.id}`);
  assert.deepEqual(latest.data.plan.items.map(entry => entry.toothNumber), ['16', '11']);
});

test('a catalog price change after submission no longer blocks editing the Quick Plan (out-of-sequence false positive)', async () => {
  await seed();
  const plan = (await submit()).data.plan;
  await getStore({ name: 'clinic-treatment-catalog' }).setJSON('catalog/clinic-1', { items: PRICED.map(entry => entry.id === 'root-canal' ? { ...entry, afterPrice: 999 } : entry) });
  const edited = await update('doctor', plan, [item('16', 'root-canal'), item('36', 'root-canal')]);
  assert.equal(edited.status, 200, JSON.stringify(edited.data));
  const cost = versionRecord(plan.costPlan.planNo);
  assert.equal(allItems(cost.plan).find(entry => entry.code === 'root-canal').qty, 2);
});

test('an editor save keeps the sync hash; a separate content edit then reports an accurate bilingual "edited separately"', async () => {
  await seed();
  const plan = (await submit()).data.plan;
  const loaded = await editorLoad(plan.costPlan);
  loaded.plan.patient.mobile = '0500000009';
  assert.equal((await editorSave(plan.costPlan, loaded.plan)).status, 200);
  const stored = versionRecord(plan.costPlan.planNo);
  assert.match(stored.plan.meta.sourceQuickPlanSyncHash || '', /^[a-f0-9]{64}$/, 'cleanPlan keeps the sync hash');
  assert.equal(stored.plan.meta.sourceQuickPlanRevision, 1, 'the synced source revision is kept (link audit bumps only the Quick Plan)');
  const ok = await update('doctor', plan, [item('16', 'root-canal'), item('15', 'cosmetic-filling')]);
  assert.equal(ok.status, 200, 'a non-content editor save does not block synchronization');
  const reloaded = await editorLoad(plan.costPlan);
  allItems(reloaded.plan)[0].unitPriceAfter = 123;
  assert.equal((await editorSave(plan.costPlan, reloaded.plan)).status, 200);
  const blocked = await update('doctor', ok.data.plan, [item('16', 'root-canal')]);
  assert.equal(blocked.status, 409);
  assert.match(blocked.data.error, /edited separately/);
  assert.match(blocked.data.error, /عُدّلت/);
});

test('a stale costed-plan editor cannot silently overwrite a newer Quick Plan synchronization', async () => {
  await seed();
  const plan = (await submit()).data.plan;
  const staleEditor = await editorLoad(plan.costPlan);
  const synced = await update('doctor', plan, [item('16', 'root-canal'), item('46', 'implant-surgery')]);
  assert.equal(synced.status, 200);
  staleEditor.plan.patient.mobile = '0500000010';
  const saved = await editorSave(plan.costPlan, staleEditor.plan);
  assert.equal(saved.status, 409);
  assert.equal(saved.data.code, 'QUICK_PLAN_UPDATED');
  assert.ok(allItems(versionRecord(plan.costPlan.planNo).plan).some(entry => entry.code === 'implant-surgery'), 'the newer synchronized item survives');
});

test('jaw scopes reach the costed plan in `scopes`, survive cleanItem, and legacy hashes without scopes are unchanged', async () => {
  await seed();
  const plan = (await submit({ items: [item('UPPER', 'cleaning-gbt'), item('LOWER', 'cleaning-gbt'), item('16', 'root-canal')] })).data.plan;
  const cost = versionRecord(plan.costPlan.planNo);
  const gbt = allItems(cost.plan).find(entry => entry.code === 'cleaning-gbt');
  assert.deepEqual(gbt.scopes, ['UPPER', 'LOWER']);
  assert.equal(gbt.qty, 2);
  const loaded = await editorLoad(plan.costPlan);
  assert.equal((await editorSave(plan.costPlan, loaded.plan)).status, 200);
  assert.deepEqual(allItems(versionRecord(plan.costPlan.planNo).plan).find(entry => entry.code === 'cleaning-gbt').scopes, ['UPPER', 'LOWER']);
  const legacy = { phases: [{ kind: 'initial', title: 't', items: [{ code: 'root-canal', service: 's', teeth: ['16'], qty: 1 }] }], clinical: { notes: '' } };
  const withEmpty = structuredClone(legacy); withEmpty.phases[0].items[0].scopes = [];
  assert.equal(bridge.__test.phaseSyncHash(legacy), bridge.__test.phaseSyncHash(withEmpty), 'empty scopes do not change legacy hashes');
  const edited = await update('doctor', plan, [item('UPPER', 'cleaning-gbt'), item('16', 'root-canal')]);
  assert.equal(edited.status, 200, JSON.stringify(edited.data));
});

test('removing an implant with updated optionalItems removes its orphan possible item from the costed plan', async () => {
  await seed();
  const plan = (await submit({ items: [item('46', 'implant-surgery'), item('16', 'root-canal')], optionalItems: [{ toothNumber: '46', procedureId: 'bone-graft', matchState: 'manual', originalInput: 'optional' }] })).data.plan;
  assert.ok(allItems(versionRecord(plan.costPlan.planNo).plan).some(entry => entry.code === 'bone-graft' && entry.pendingConfirmation));
  const edited = await update('doctor', plan, [item('16', 'root-canal')], { optionalItems: [] });
  assert.equal(edited.status, 200, JSON.stringify(edited.data));
  assert.deepEqual(edited.data.plan.optionalItems || [], []);
  assert.ok(!allItems(versionRecord(plan.costPlan.planNo).plan).some(entry => entry.code === 'bone-graft'));
  const untouched = await update('doctor', edited.data.plan, [item('16', 'root-canal'), item('17', 'root-canal')]);
  assert.equal(untouched.status, 200, 'callers that omit optionalItems keep the previous behaviour');
});

test('two concurrent submissions for the same patient/clinic/day with different idempotency keys create only one plan', async () => {
  await seed();
  const [left, right] = await Promise.all([submit({ key: 'left-key-1' }), submit({ key: 'right-key-2', who: 'doctor' })]);
  assert.deepEqual([left.status, right.status].sort(), [201, 409]);
  const loser = left.status === 409 ? left : right, winner = left.status === 201 ? left : right;
  assert.equal(loser.data.code, 'DUPLICATE_SAME_DAY');
  assert.equal(loser.data.existingPlanId, winner.data.plan.id);
  assert.match(loser.data.error, /[؀-ۿ]/);
  assert.match(loser.data.reviewUrl, /quick-plan-review\.html\?/);
  const costPlans = [...planStore().values.keys()].filter(key => key.includes('/versions/'));
  assert.equal(costPlans.length, 1, 'only one costed plan exists');
  const other = await submit({ mrn: '900002', key: 'other-patient' });
  assert.equal(other.status, 201, 'another patient is unaffected');
  const reused = await qp('nurse', 'POST', { clinicId: 'clinic-1', patientMrn: '900001', numberingSystem: 'fdi', originalInput: 'x', items: [item('11', 'root-canal')], idempotencyKey: 'qa2-left-key-1' });
  assert.equal(reused.status, 409);
  assert.match(reused.data.error, /[؀-ۿ]/, 'idempotency 409 is bilingual');
});

test('category "all" (other procedures) gets its own phase instead of initial', async () => {
  await seed();
  const plan = (await submit({ items: [item('16', 'other'), item('16', 'root-canal')] })).data.plan;
  const cost = versionRecord(plan.costPlan.planNo);
  const initial = cost.plan.phases.find(phase => phase.kind === 'initial');
  assert.ok(!initial.items.some(entry => entry.code === 'other'));
  const other = cost.plan.phases.find(phase => phase.items.some(entry => entry.code === 'other'));
  assert.equal(other.title, 'إجراءات أخرى');
});

test('admin approval (owner final 2026-12-12): approved on creation by the dental assistant submission, never queued; endpoint stays admin-only, clinic-scoped, revision-checked and not forgeable through PUT', async () => {
  await seed();
  assert.ok(adminApproval, 'admin approval endpoint exists (kept for legacy plans)');
  const submitted = (await submit()).data.plan;
  const created = versionRecord(submitted.costPlan.planNo).plan.meta;
  assert.equal(created.adminApprovalStatus, 'approved', 'the submission approves the costed plan for pricing');
  assert.equal(created.adminApprovedVia, 'nurse_submission');
  assert.match(created.adminApprovedBy, /مساعدة الطبيب/);
  assert.ok(created.adminApprovedAt > 0);
  const early = await call(adminApproval, 'admin', 'GET', '/api/treatment-plan-admin-approval?clinic=clinic-1');
  assert.equal(early.data.pending.length, 0, 'no administration queue');
  assert.equal(early.data.counts.awaitingDoctor, 0);
  assert.deepEqual(early.data.awaitingDoctor, []);
  const plan = (await qp('doctor', 'PATCH', { clinicId: 'clinic-1', id: submitted.id, expectedRevision: submitted.revision, action: 'approve' })).data.plan;
  const cost = versionRecord(plan.costPlan.planNo);
  assert.equal((await call(adminApproval, 'doctor', 'GET', '/api/treatment-plan-admin-approval?clinic=clinic-1')).status, 403);
  const body = { action: 'approve', clinicId: 'clinic-1', patientId: plan.costPlan.patientId, date: plan.costPlan.date, planNo: plan.costPlan.planNo, expectedRevision: cost.revision };
  assert.equal((await call(adminApproval, 'doctor', 'POST', '/api/treatment-plan-admin-approval', body)).status, 403);
  assert.equal((await call(adminApproval, 'other', 'POST', '/api/treatment-plan-admin-approval', body)).status, 403);
  assert.equal((await call(adminApproval, 'admin', 'POST', '/api/treatment-plan-admin-approval', { ...body, expectedRevision: cost.revision - 1 })).status, 409);
  // A non-admin editor cannot rewrite the server-owned approval fields through the generic PUT.
  const loaded = await editorLoad(plan.costPlan, 'doctor');
  Object.assign(loaded.plan.meta, { adminApprovalStatus: 'approved', adminApprovedBy: 'forged', adminApprovedAt: 1 });
  assert.equal((await editorSave(plan.costPlan, loaded.plan, 'doctor')).status, 200);
  assert.match(versionRecord(plan.costPlan.planNo).plan.meta.adminApprovedBy, /مساعدة الطبيب/);
  const fresh = versionRecord(plan.costPlan.planNo);
  const [one, two] = await Promise.all([
    call(adminApproval, 'admin', 'POST', '/api/treatment-plan-admin-approval', { ...body, expectedRevision: fresh.revision }),
    call(adminApproval, 'admin', 'POST', '/api/treatment-plan-admin-approval', { ...body, expectedRevision: fresh.revision })
  ]);
  assert.deepEqual([one.status, two.status], [200, 200]);
  assert.equal(one.data.alreadyApproved, true, 'approving an already approved plan writes nothing');
  assert.equal(versionRecord(plan.costPlan.planNo).revision, fresh.revision);
  const registry = await getStore({ name: 'clinic-treatment-plan-registry' }).get('registry/global');
  const record = Object.values(registry.records).find(entry => entry.planNo === plan.costPlan.planNo);
  assert.equal(record.adminApprovalStatus, 'approved');
  // A later content change by a non-admin editor still re-opens the stored field, but the shared rule keeps
  // a Quick-Plan costed plan approved for pricing and out of any queue.
  const reopenEditor = await editorLoad(plan.costPlan, 'doctor');
  allItems(reopenEditor.plan)[0].qty = 2;
  assert.equal((await editorSave(plan.costPlan, reopenEditor.plan, 'doctor')).status, 200);
  assert.equal((await call(adminApproval, 'admin', 'GET', '/api/treatment-plan-admin-approval?clinic=clinic-1')).data.pending.length, 0);
});

test('confirm_consent reuses the existing admin_verified consent model and clears the pending list', async () => {
  await seed();
  const submitted = (await submit({ mrn: '900002' })).data.plan;
  const plan = (await qp('doctor', 'PATCH', { clinicId: 'clinic-1', id: submitted.id, expectedRevision: submitted.revision, action: 'approve' })).data.plan;
  const scope = { clinicId: 'clinic-1', patientId: plan.costPlan.patientId, date: plan.costPlan.date, planNo: plan.costPlan.planNo };
  const post = (who, body) => call(adminApproval, who, 'POST', '/api/treatment-plan-admin-approval', { ...scope, ...body });
  let record = versionRecord(scope.planNo);
  const notReady = await post('admin', { action: 'confirm_consent', expectedRevision: record.revision, signerName: 'مريض تجريبي ثان', note: 'تأكيد حضوري' });
  assert.equal(notReady.status, 409);
  // Owner final 2026-12-12: no administration step before consent; the existing signature preparation still applies.
  assert.equal(notReady.data.code, 'NOT_READY_FOR_CONSENT');
  // Prepare for signature the way the editor does (status submitted), then confirm.
  const loaded = await editorLoad(plan.costPlan);
  loaded.plan.meta.status = 'submitted'; loaded.plan.meta.administrationPreparedAt = Date.now(); loaded.plan.meta.administrationPreparedBy = 'الإدارة';
  assert.equal((await editorSave(plan.costPlan, loaded.plan)).status, 200);
  record = versionRecord(scope.planNo);
  const approved = await post('admin', { action: 'approve', expectedRevision: record.revision });
  assert.equal(approved.status, 200);
  assert.equal((await post('admin', { action: 'confirm_consent', expectedRevision: approved.data.revision, signerName: 'مر', note: 'تأكيد' })).status, 400);
  const confirmed = await post('admin', { action: 'confirm_consent', expectedRevision: approved.data.revision, signerName: 'مريض تجريبي ثان', note: 'وافق المريض حضوريًا بعد الشرح' });
  assert.equal(confirmed.status, 200, JSON.stringify(confirmed.data));
  const meta = versionRecord(scope.planNo).plan.meta;
  assert.equal(meta.status, 'approved_signed');
  assert.equal(meta.consentMethod, 'admin_verified');
  assert.ok(meta.consentEvidenceId && meta.consentVerifiedAt > 0 && meta.patientAcceptedAt > 0);
  // The generic PUT accepts this exact shape as administration-verified consent (existing contract).
  const reload = await editorLoad(plan.costPlan);
  assert.equal((await editorSave(plan.costPlan, reload.plan)).status, 200, 'the signed plan stays saveable unchanged');
  const list = await call(adminApproval, 'admin', 'GET', '/api/treatment-plan-admin-approval?clinic=clinic-1');
  assert.equal(list.data.pending.length, 0);
});

// 2026-12-15: opening the costed plan after a price-list change refreshes its prices from the list.
// That alone must not lock the Quick Plan; a hand-typed price still does.
test('a price-list refresh saved by the costed-plan editor does not block the next Quick Plan edit', async () => {
  await seed();
  const plan = (await submit()).data.plan;
  await getStore({ name: 'clinic-treatment-catalog' }).setJSON('catalog/clinic-1', { items: PRICED.map(entry => entry.id === 'root-canal' ? { ...entry, beforePrice: 650, afterPrice: 550 } : entry) });
  const loaded = await editorLoad(plan.costPlan);
  for (const line of allItems(loaded.plan).filter(entry => entry.code === 'root-canal')) Object.assign(line, { unitPriceBefore: 650, unitPriceAfter: 550, beforePriceSource: 'catalog', afterPriceSource: 'catalog', priceSource: 'catalog' });
  assert.equal((await editorSave(plan.costPlan, loaded.plan)).status, 200);
  const edited = await update('doctor', plan, [item('16', 'root-canal'), item('15', 'cosmetic-filling')]);
  assert.equal(edited.status, 200, JSON.stringify(edited.data));
  const cost = versionRecord(plan.costPlan.planNo);
  const rootCanal = allItems(cost.plan).find(entry => entry.code === 'root-canal');
  assert.equal(rootCanal.unitPriceAfter, 550, 'the refreshed list price is kept');
  assert.ok(allItems(cost.plan).some(entry => entry.code === 'cosmetic-filling'), 'the new procedure reached the costed plan');
  assert.match(cost.plan.meta.sourceQuickPlanStructureHash || '', /^[a-f0-9]{64}$/);
});

test('a hand-typed price in the costed plan still blocks a Quick Plan edit', async () => {
  await seed();
  const plan = (await submit()).data.plan;
  const loaded = await editorLoad(plan.costPlan);
  Object.assign(allItems(loaded.plan)[0], { unitPriceAfter: 321, afterPriceSource: 'manual', priceSource: 'manual' });
  assert.equal((await editorSave(plan.costPlan, loaded.plan)).status, 200);
  const blocked = await update('doctor', plan, [item('16', 'root-canal'), item('15', 'cosmetic-filling')]);
  assert.equal(blocked.status, 409);
  assert.match(blocked.data.error, /edited separately/);
});

test('a procedure saved without a price takes the list price once the administration adds one', async () => {
  await seed();
  await getStore({ name: 'clinic-treatment-catalog' }).setJSON('catalog/clinic-1', { items: PRICED.map(entry => entry.id === 'root-canal' ? { ...entry, beforePrice: '', afterPrice: '' } : entry) });
  const plan = (await submit()).data.plan;
  assert.equal(allItems(versionRecord(plan.costPlan.planNo).plan).find(entry => entry.code === 'root-canal').unitPriceAfter, '');
  await getStore({ name: 'clinic-treatment-catalog' }).setJSON('catalog/clinic-1', { items: PRICED });
  const edited = await update('doctor', plan, [item('16', 'root-canal'), item('15', 'cosmetic-filling')]);
  assert.equal(edited.status, 200, JSON.stringify(edited.data));
  const rootCanal = allItems(versionRecord(plan.costPlan.planNo).plan).find(entry => entry.code === 'root-canal');
  assert.equal(rootCanal.unitPriceAfter, 400);
  assert.equal(rootCanal.afterPriceSource, 'catalog');
});

test('a signature link is refused while a confirmed procedure has no price, and an empty price is not counted as zero', async () => {
  const { __test } = await import('../netlify/functions/treatment-plan-consent.mjs');
  const plan = { phases: [{ items: [
    { service: 'علاج عصب', qty: 1, unitPriceBefore: 500, unitPriceAfter: 400, type: 'billable' },
    { service: 'تاج سيراميك', qty: 1, unitPriceBefore: '', unitPriceAfter: '', type: 'billable' },
    { service: 'خلع', qty: 1, unitPriceAfter: '', type: 'billable', pendingConfirmation: true },
    { service: 'كشف', qty: 1, unitPriceAfter: '', type: 'included' }
  ] }] };
  assert.deepEqual(__test.unpricedServices(plan), ['تاج سيراميك']);
  assert.deepEqual(__test.moneyTotals(plan), { before: 500, after: 400 });
  assert.deepEqual(__test.unpricedServices({ phases: [{ items: [plan.phases[0].items[0]] }] }), []);
});
