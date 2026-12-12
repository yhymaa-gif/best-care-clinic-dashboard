// QA4 server contract tests (Q1 safety layers, Q2 deleted source, Q4 optional-item limit).
// Plan: docs/CHECKPOINT-qa2-sync.md (الجولة 4). All data is fictional.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  USERS, seed, submit, submitAndApprove, editorLoad, editorSave, adminPost, adminList, versionRecord, getStore, call, qp, item, PATIENTS, consent
} from './qa3-server-harness.mjs';

const registryFn = (await import('../netlify/functions/treatment-plan-registry.mjs')).default;
const registryStore = () => getStore({ name: 'clinic-treatment-plan-registry' });
const registryRecord = async planNo => Object.values((await registryStore().get('registry/global'))?.records || {}).find(record => record.planNo === planNo);
const SERVER_OWNED = ['adminApprovalStatus', 'adminApprovedAt', 'adminApprovedBy', 'adminApprovalRequestedAt', 'sourceQuickPlanStatus', 'sourceDeleted', 'sourceDeletedAt'];
// Simulates the QA4 lost-update outcome: plan copy approved, registry record still pending.
async function corruptRegistryToPending(planNo) {
  const store = registryStore();
  const data = await store.get('registry/global');
  const [canonical] = Object.entries(data.records).find(([, record]) => record.planNo === planNo);
  data.records[canonical] = { ...data.records[canonical], adminApprovalStatus: 'pending', adminApprovedAt: 0, adminApprovedBy: '' };
  await store.setJSON('registry/global', data);
}
const approveCost = cost => adminPost('admin', cost, { action: 'approve', expectedRevision: versionRecord(cost.planNo).revision });
async function prepareForConsent(cost) {
  const loaded = await editorLoad(cost, 'admin');
  loaded.plan.meta.status = 'submitted';
  loaded.plan.meta.administrationPreparedAt = Date.now();
  loaded.plan.meta.administrationPreparedBy = 'الإدارة';
  const saved = await editorSave(cost, loaded.plan, 'admin');
  assert.equal(saved.status, 200, JSON.stringify(saved.data));
}
async function deleteQuickPlan(plan) {
  const current = (await qp('admin', 'GET', null, `?clinic=clinic-1&id=${plan.id}`)).data.plan;
  const deleted = await qp('admin', 'PATCH', { clinicId: 'clinic-1', id: plan.id, expectedRevision: current.revision, action: 'delete' });
  assert.equal(deleted.status, 200, JSON.stringify(deleted.data));
}
const confirmBody = cost => ({ action: 'confirm_consent', expectedRevision: versionRecord(cost.planNo).revision, signerName: 'مريض تجريبي', note: 'وافق حضوريًا بعد الشرح' });
const assertSourceDeleted = (result, label) => {
  assert.equal(result.status, 409, `${label}: ${result.status} ${JSON.stringify(result.data)}`);
  assert.equal(result.data.code, 'SOURCE_DELETED', label);
  assert.match(result.data.error, /deleted/i, `${label}: English text`);
  assert.match(result.data.errorAr, /حُذفت الخطة السريعة/, `${label}: Arabic text`);
};
async function approvedAndPrepared() {
  await seed();
  const plan = await submitAndApprove();
  const cost = plan.costPlan;
  assert.equal((await approveCost(cost)).status, 200);
  await prepareForConsent(cost);
  return { plan, cost };
}

// ---------- Q1 ----------
test('Q1a: registry PUT ignores server-owned approval fields from the client and keeps the stored ones', async () => {
  await seed();
  const plan = await submitAndApprove();
  const cost = plan.costPlan;
  const before = await registryRecord(cost.planNo);
  assert.equal(before.adminApprovalStatus, 'pending');
  const forged = Object.fromEntries(SERVER_OWNED.map(field => [field, /At$/.test(field) ? 123 : field === 'sourceDeleted' ? true : field === 'adminApprovalStatus' ? 'approved' : 'forged']));
  const put = await call(registryFn, 'admin', 'PUT', '/api/treatment-plan-registry?clinic=clinic-1', {
    patient: { fileNo: PATIENTS[0], fullName: 'مريض تجريبي' }, status: 'draft', planNo: cost.planNo, sourceType: 'quick_plan',
    sourcePatientId: cost.patientId, sourceDate: cost.date, ...forged
  });
  assert.equal(put.status, 200, JSON.stringify(put.data));
  const after = await registryRecord(cost.planNo);
  for (const field of SERVER_OWNED) assert.deepEqual(after[field], before[field], `${field} is server-owned`);
  assert.deepEqual(Object.keys(put.data).sort(), ['ok', 'record', 'revision', 'updatedAt'], 'reply shape unchanged');
});

test('Q1c: approve on an already approved plan rewrites the approval into a stale registry record', async () => {
  await seed();
  const plan = await submitAndApprove();
  const cost = plan.costPlan;
  assert.equal((await approveCost(cost)).status, 200);
  await corruptRegistryToPending(cost.planNo);
  const again = await approveCost(cost);
  assert.equal(again.status, 200);
  assert.equal(again.data.alreadyApproved, true, 'reply unchanged: alreadyApproved');
  const record = await registryRecord(cost.planNo);
  const meta = versionRecord(cost.planNo).plan.meta;
  assert.equal(record.adminApprovalStatus, 'approved');
  assert.equal(record.adminApprovedAt, meta.adminApprovedAt);
  assert.equal(record.adminApprovedBy, USERS.admin.displayName);
});

test('Q1d: confirm_consent rewrites the approval fields into the registry so the plan leaves the queue', async () => {
  const { cost } = await approvedAndPrepared();
  await corruptRegistryToPending(cost.planNo);
  const confirmed = await adminPost('admin', cost, confirmBody(cost));
  assert.equal(confirmed.status, 200, JSON.stringify(confirmed.data));
  const record = await registryRecord(cost.planNo);
  assert.equal(record.adminApprovalStatus, 'approved');
  assert.equal(record.status, 'approved_signed');
  const list = (await adminList()).data;
  assert.equal([...list.pending, ...list.awaitingDoctor].filter(entry => entry.planNo === cost.planNo).length, 0, 'not stuck in the queue');
});

test('Q1e: GET list heals a pending registry record from the plan copy (one read per pending record)', async () => {
  await seed();
  const plan = await submitAndApprove();
  const cost = plan.costPlan;
  assert.equal((await approveCost(cost)).status, 200);
  await corruptRegistryToPending(cost.planNo);
  const plans = getStore({ name: 'clinic-treatment-plans' });
  const originalGet = plans.get;
  let versionReads = 0;
  plans.get = async (key, ...rest) => { if (key.includes('/versions/')) versionReads += 1; return originalGet.call(plans, key, ...rest); };
  let list;
  try { list = (await adminList()).data; } finally { plans.get = originalGet; }
  assert.ok(versionReads <= 2, `one check read, plus one re-read only while repairing (${versionReads})`);
  // Owner decision 2026-12-12: an approved plan leaves the queue (consent is optional); the healed copy says approved.
  assert.equal(list.pending.find(candidate => candidate.planNo === cost.planNo), undefined, 'the reply uses the plan copy: approved, not listed');
  assert.equal(list.counts.awaitingAdministration, 0);
  assert.equal((await registryRecord(cost.planNo)).adminApprovalStatus, 'approved', 'the registry is corrected');
  // Steady state: the healed (approved) record needs no plan read; a genuinely pending record needs exactly one.
  const other = await submitAndApprove({ mrn: PATIENTS[1] });
  versionReads = 0;
  plans.get = async (key, ...rest) => { if (key.includes('/versions/')) versionReads += 1; return originalGet.call(plans, key, ...rest); };
  let again;
  try { again = (await adminList()).data; } finally { plans.get = originalGet; }
  assert.equal(versionReads, 1, 'exactly one plan read per pending record, none for the healed one');
  assert.equal(again.pending.find(entry => entry.planNo === other.costPlan.planNo)?.adminApprovalStatus, 'pending', 'a real pending record stays pending');
});

// ---------- Q2 ----------
test('Q2: control — without deletion confirm_consent succeeds (same setup as the SOURCE_DELETED tests)', async () => {
  const { cost } = await approvedAndPrepared();
  const confirmed = await adminPost('admin', cost, confirmBody(cost));
  assert.equal(confirmed.status, 200, JSON.stringify(confirmed.data));
});

test('Q2: deleted source Quick Plan → confirm_consent 409 SOURCE_DELETED, plan unchanged, no evidence', async () => {
  const { plan, cost } = await approvedAndPrepared();
  await deleteQuickPlan(plan);
  const before = versionRecord(cost.planNo);
  const confirmed = await adminPost('admin', cost, confirmBody(cost));
  assertSourceDeleted(confirmed, 'confirm_consent');
  assert.equal(versionRecord(cost.planNo).revision, before.revision);
  assert.equal([...getStore({ name: 'clinic-treatment-plan-consents' }).values.keys()].filter(key => key.startsWith('evidence/')).length, 0);
});

test('Q2: deleted source Quick Plan → signature link creation and patient signature 409 SOURCE_DELETED', async () => {
  const { plan, cost } = await approvedAndPrepared();
  const scope = { clinicId: 'clinic-1', patientId: cost.patientId, date: cost.date, planNo: cost.planNo };
  const link = await call(consent, 'admin', 'POST', '/api/treatment-plan-consent', { action: 'create', ...scope });
  assert.equal(link.status, 200, `control: link before deletion ${JSON.stringify(link.data)}`);
  const token = new URL(link.data.url).searchParams.get('token');
  await deleteQuickPlan(plan);
  assertSourceDeleted(await call(consent, 'admin', 'POST', '/api/treatment-plan-consent', { action: 'create', ...scope }), 'create link');
  const signed = await call(consent, null, 'POST', '/api/treatment-plan-consent', {
    action: 'sign', token, consentVersion: 2, accepted: true, understood: true, financialAccepted: true,
    signerName: 'مريض تجريبي', signature: 'data:image/png;base64,iVBORw0KGgo' + 'A'.repeat(500)
  });
  assertSourceDeleted(signed, 'sign');
  assert.equal(versionRecord(cost.planNo).plan.meta.status, 'submitted', 'not signed');
});

test('Q2: deleted source Quick Plan → editor PUT to approved_signed 409 SOURCE_DELETED; other saves still work', async () => {
  const { plan, cost } = await approvedAndPrepared();
  const signedPlan = async () => {
    const loaded = (await editorLoad(cost, 'admin')).plan;
    const now = Date.now();
    Object.assign(loaded.meta, {
      status: 'approved_signed', consentMethod: 'admin_verified', consentEvidenceId: 'admin-verified-qa4-test', consentVerifiedAt: now,
      consentVerifiedBy: USERS.admin.displayName, consentVerificationNote: 'تحقق تجريبي', patientAcceptedAt: now, patientAcceptedBy: 'مريض تجريبي'
    });
    loaded.signatures = { ...(loaded.signatures || {}), signerName: 'مريض تجريبي' };
    return loaded;
  };
  await deleteQuickPlan(plan);
  assertSourceDeleted(await editorSave(cost, await signedPlan(), 'admin'), 'PUT approved_signed');
  const loaded = (await editorLoad(cost, 'admin')).plan;
  loaded.clinical.notes = 'ملاحظة تجريبية بعد الحذف';
  assert.equal((await editorSave(cost, loaded, 'admin')).status, 200, 'a normal save is not blocked');
});

test('Q2: control — editor PUT to approved_signed without deletion succeeds', async () => {
  const { cost } = await approvedAndPrepared();
  const loaded = (await editorLoad(cost, 'admin')).plan;
  const now = Date.now();
  Object.assign(loaded.meta, {
    status: 'approved_signed', consentMethod: 'admin_verified', consentEvidenceId: 'admin-verified-qa4-test', consentVerifiedAt: now,
    consentVerifiedBy: USERS.admin.displayName, consentVerificationNote: 'تحقق تجريبي', patientAcceptedAt: now, patientAcceptedBy: 'مريض تجريبي'
  });
  loaded.signatures = { ...(loaded.signatures || {}), signerName: 'مريض تجريبي' };
  const saved = await editorSave(cost, loaded, 'admin');
  assert.equal(saved.status, 200, JSON.stringify(saved.data));
});

// ---------- Q4 ----------
const TEETH = ['16', '17', '26', '27', '36', '37', '46', '47', '15', '14', '25', '24', '35', '34', '45', '44', '13', '23', '33', '43', '12'];
const optional = teeth => teeth.map(tooth => ({ toothNumber: tooth, procedureId: 'bone-graft', matchState: 'manual', originalInput: 'optional' }));
const assertTooManyOptional = (result, label) => {
  assert.equal(result.status, 400, `${label}: ${result.status} ${JSON.stringify(result.data)}`);
  assert.equal(result.data.code, 'TOO_MANY_OPTIONAL_ITEMS', label);
  assert.equal(result.data.limit, 20, label);
  assert.match(result.data.error, /20/);
  assert.match(result.data.errorAr, /البنود المحتملة/);
};

test('Q4: POST and PATCH both refuse more than 20 optional items with TOO_MANY_OPTIONAL_ITEMS', async () => {
  await seed();
  const implants = TEETH.map(tooth => item(tooth, 'implant-surgery'));
  assertTooManyOptional(await submit({ items: implants, optionalItems: optional(TEETH) }), 'POST 21');
  assert.equal([...getStore({ name: 'clinic-quick-treatment-plans' }).values.keys()].filter(key => key.includes('/plans/')).length, 0, 'nothing stored');
  const created = await submit({ items: implants, optionalItems: optional(TEETH.slice(0, 20)) });
  assert.equal(created.status, 201, `POST 20 accepted ${JSON.stringify(created.data)}`);
  assert.equal(created.data.plan.optionalItems.length, 20);
  const patched = await qp('doctor', 'PATCH', { clinicId: 'clinic-1', id: created.data.plan.id, expectedRevision: created.data.plan.revision, action: 'update', items: implants, optionalItems: optional(TEETH) });
  assertTooManyOptional(patched, 'PATCH 21');
});
