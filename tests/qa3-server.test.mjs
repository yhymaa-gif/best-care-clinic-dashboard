// QA3 — server rules for the owner flow: Quick Plan → dentist approval → costed plan →
// administration approval → patient consent. Plan: docs/CHECKPOINT-qa2-sync.md (الجولة 3).
// All users, patients and prices are fictional.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  USERS, seed, call, submit, submitAndApprove, update, quickAction, editorLoad, editorSave, adminPost, adminList,
  versionRecord, registry, consent, treatmentPlan, item, allItems, getStore, PRICED, PATIENTS, quickPlansModule, planStore
} from './qa3-server-harness.mjs';

const arabic = /[؀-ۿ]/;
const prepareForSignature = async costPlan => {
  const loaded = await editorLoad(costPlan);
  Object.assign(loaded.plan.meta, { status: 'submitted', administrationPreparedAt: Date.now(), administrationPreparedBy: 'الإدارة' });
  const saved = await editorSave(costPlan, loaded.plan);
  assert.equal(saved.status, 200, JSON.stringify(saved.data));
};
const adminVerifiedMeta = () => ({
  status: 'approved_signed', consentMethod: 'admin_verified', consentEvidenceId: 'admin-verified-qa3', consentVerifiedAt: Date.now(),
  consentVerifiedBy: USERS.admin.displayName, consentVerificationNote: 'تأكيد حضوري تجريبي', patientAcceptedAt: Date.now(), patientAcceptedBy: 'مريض تجريبي'
});
const approveCosted = async costPlan => adminPost('admin', costPlan, { action: 'approve', expectedRevision: versionRecord(costPlan.planNo).revision });

// ---------------------------------------------------------------- R1 (owner final 2026-12-12)
// The dental assistant's submission approves the costed plan for pricing: no administration step before
// patient consent, the signature link or the editor's approved_signed. Source deletion still blocks (Q2).
test('R1 (final): confirm_consent needs no administration step; the signature preparation is still required', async () => {
  await seed();
  const plan = await submitAndApprove();
  const notReady = await adminPost('admin', plan.costPlan, { action: 'confirm_consent', expectedRevision: versionRecord(plan.costPlan.planNo).revision, signerName: 'مريض تجريبي', note: 'وافق حضوريًا' });
  assert.equal(notReady.status, 409);
  assert.equal(notReady.data.code, 'NOT_READY_FOR_CONSENT');
  assert.match(notReady.data.errorAr, arabic);
  await prepareForSignature(plan.costPlan);
  const confirmed = await adminPost('admin', plan.costPlan, { action: 'confirm_consent', expectedRevision: versionRecord(plan.costPlan.planNo).revision, signerName: 'مريض تجريبي', note: 'وافق حضوريًا' });
  assert.equal(confirmed.status, 200, JSON.stringify(confirmed.data));
  assert.equal(versionRecord(plan.costPlan.planNo).plan.meta.status, 'approved_signed');
});

test('R1 (final): PUT to approved_signed works without an administration step; client approval fields stay server-owned; legacy plans unchanged', async () => {
  await seed();
  const plan = await submitAndApprove();
  await prepareForSignature(plan.costPlan);
  const loaded = await editorLoad(plan.costPlan);
  Object.assign(loaded.plan.meta, adminVerifiedMeta());
  loaded.plan.signatures.signerName = 'مريض تجريبي';
  Object.assign(loaded.plan.meta, { adminApprovalStatus: 'approved', adminApprovedBy: 'forged' }); // ignored, the server owns it
  const saved = await editorSave(plan.costPlan, loaded.plan);
  assert.equal(saved.status, 200, JSON.stringify(saved.data));
  const meta = versionRecord(plan.costPlan.planNo).plan.meta;
  assert.equal(meta.status, 'approved_signed');
  assert.match(meta.adminApprovedBy, /مساعدة الطبيب/);
  const legacyScope = { patientId: 'qa3-legacy', date: '2026-12-01', planNo: 'TP-QA3-LEGACY', clinicId: 'clinic-1' };
  const draft = { meta: { planNo: legacyScope.planNo, status: 'submitted', administrationPreparedAt: Date.now() }, patient: { fullName: 'مريض قديم تجريبي', fileNo: '900099' }, phases: [] };
  assert.equal((await editorSave(legacyScope, draft)).status, 200);
  const signedLegacy = { ...draft, meta: { ...draft.meta, ...adminVerifiedMeta() }, signatures: { signerName: 'مريض قديم تجريبي' } };
  assert.equal((await editorSave(legacyScope, signedLegacy)).status, 200, 'legacy plans need no administration approval');
});

test('R1 (final): the patient signature link is created and signed without an administration step, even for a legacy pending record', async () => {
  await seed();
  const plan = await submitAndApprove();
  await prepareForSignature(plan.costPlan);
  const scope = { clinicId: 'clinic-1', patientId: plan.costPlan.patientId, date: plan.costPlan.date, planNo: plan.costPlan.planNo };
  const store = planStore();
  for (const [key, value] of store.values) {
    if (value?.plan?.meta?.planNo === scope.planNo) { value.plan.meta.adminApprovalStatus = 'pending'; store.values.set(key, value); }
  }
  const created = await call(consent, 'admin', 'POST', '/api/treatment-plan-consent', { action: 'create', ...scope });
  assert.equal(created.status, 200, JSON.stringify(created.data));
  const token = new URL(created.data.url).searchParams.get('token');
  const sign = await call(consent, null, 'POST', '/api/treatment-plan-consent', { action: 'sign', token, consentVersion: 2 });
  assert.notEqual(sign.data.code, 'ADMIN_APPROVAL_REQUIRED');
});

// ---------------------------------------------------------------- R3
const registryRecordFor = async planNo => Object.values((await registry()).records).find(entry => entry.planNo === planNo);

test('Final flow: the submission approves at once — never listed for administration; approve is an idempotent no-op', async () => {
  await seed();
  const plan = (await submit()).data.plan;
  const record = await registryRecordFor(plan.costPlan.planNo);
  assert.equal(record.sourceQuickPlanStatus, 'pending_review', 'the Quick Plan itself stays editable (submitted)');
  assert.equal(record.adminApprovalStatus, 'approved');
  const early = await adminList();
  assert.equal(early.status, 200);
  assert.equal(early.data.pending.length, 0);
  assert.equal(early.data.counts.awaitingDoctor, 0);
  const before = versionRecord(plan.costPlan.planNo).revision;
  const approved = await approveCosted(plan.costPlan);
  assert.equal(approved.status, 200, JSON.stringify(approved.data));
  assert.equal(approved.data.alreadyApproved, true);
  assert.equal(versionRecord(plan.costPlan.planNo).revision, before, 'nothing rewritten');
});

test('R3 (final): the list needs no Quick Plan read at all — legacy records without a mirror are not pending either', async () => {
  await seed();
  await submitAndApprove();
  const quickStore = getStore({ name: 'clinic-quick-treatment-plans' });
  const originalGet = quickStore.get;
  let reads = 0;
  quickStore.get = async (...args) => { reads += 1; return originalGet.apply(quickStore, args); };
  try {
    assert.equal((await adminList()).data.pending.length, 0);
    const regStore = getStore({ name: 'clinic-treatment-plan-registry' });
    const current = await regStore.get('registry/global');
    for (const record of Object.values(current.records)) { delete record.sourceQuickPlanStatus; record.adminApprovalStatus = 'pending'; }
    await regStore.setJSON('registry/global', current);
    assert.equal((await adminList()).data.pending.length, 0, 'a legacy pending record counts as approved');
    assert.equal(reads, 0);
  } finally { quickStore.get = originalGet; }
});

// ---------------------------------------------------------------- R4
test('R4: deleting the Quick Plan marks its costed plan sourceDeleted without deleting or cancelling it; approve is refused', async () => {
  await seed();
  const plan = await submitAndApprove();
  const deleted = await quickAction('admin', plan, 'delete');
  assert.equal(deleted.status, 200, JSON.stringify(deleted.data));
  const record = await registryRecordFor(plan.costPlan.planNo);
  assert.equal(record.sourceDeleted, true);
  assert.equal(record.sourceQuickPlanStatus, 'deleted');
  assert.ok(record.sourceDeletedAt > 0);
  assert.notEqual(record.status, 'cancelled');
  const list = await adminList();
  assert.equal(list.data.pending.length, 0);
  const costed = versionRecord(plan.costPlan.planNo);
  assert.ok(costed, 'the costed plan itself still exists');
  assert.equal(costed.plan.meta.status, 'draft');
  const refused = await approveCosted(plan.costPlan);
  assert.equal(refused.status, 409);
  assert.equal(refused.data.code, 'SOURCE_DELETED');
  assert.match(refused.data.errorAr, arabic);
});

// ---------------------------------------------------------------- R5
test('R5: a second submission for the same patient/clinic/day is refused whatever the first status; no override flag', async () => {
  await seed();
  const first = await submitAndApprove({ key: 'first-plan-1' });
  for (const [who, extra] of [['nurse', {}], ['admin', { allowSameDayDuplicate: true }], ['doctor', { allowSameDayDuplicate: true }]]) {
    const second = await submit({ key: `second-${who}`, who, extra });
    assert.equal(second.status, 409, `${who}: ${JSON.stringify(second.data)}`);
    assert.equal(second.data.code, 'DUPLICATE_SAME_DAY');
    assert.equal(second.data.existingPlanId, first.id);
    assert.match(second.data.reviewUrl, new RegExp(`quick-plan-review\\.html\\?clinic=clinic-1&id=${first.id}`));
    assert.match(second.data.errorAr, arabic);
    assert.equal(second.data.costPlan?.planNo, first.costPlan.planNo, 'the first costed plan is returned for linking');
  }
  assert.doesNotMatch(String(quickPlansModule.default), /allowSameDayDuplicate/, 'the override flag is gone from the handler');
  // A deleted first plan frees the day.
  const deleted = await quickAction('admin', first, 'delete');
  assert.equal(deleted.status, 200);
  assert.equal((await submit({ key: 'after-delete' })).status, 201);
});

test('R5: a cancelled costed plan frees the day; another patient is unaffected', async () => {
  await seed();
  const first = (await submit({ mrn: PATIENTS[1], key: 'cancel-first' })).data.plan;
  assert.equal((await submit({ mrn: PATIENTS[2], key: 'other-patient' })).status, 201);
  assert.equal((await submit({ mrn: PATIENTS[1], key: 'cancel-second' })).status, 409);
  const loaded = await editorLoad(first.costPlan);
  Object.assign(loaded.plan.meta, { status: 'cancelled', cancelledAt: Date.now(), cancelledBy: USERS.admin.displayName, cancellationReason: 'إلغاء تجريبي' });
  assert.equal((await editorSave(first.costPlan, loaded.plan)).status, 200);
  assert.equal((await submit({ mrn: PATIENTS[1], key: 'cancel-third' })).status, 201);
});

// ---------------------------------------------------------------- R6
test('R6: editing the Quick Plan keeps the stored price of existing items; only new items take the current catalog price', async () => {
  await seed();
  const plan = (await submit({ items: [item('16', 'root-canal')] })).data.plan;
  const priceOf = (code, planNo = plan.costPlan.planNo) => allItems(versionRecord(planNo).plan).find(entry => entry.code === code);
  assert.equal(priceOf('root-canal').unitPriceAfter, 400);
  await getStore({ name: 'clinic-treatment-catalog' }).setJSON('catalog/clinic-1', {
    items: PRICED.map(entry => entry.id === 'root-canal' ? { ...entry, beforePrice: 950, afterPrice: 900 } : entry.id === 'cosmetic-filling' ? { ...entry, beforePrice: 800, afterPrice: 777 } : entry)
  });
  const edited = await update('doctor', plan, [item('16', 'root-canal'), item('36', 'root-canal'), item('15', 'cosmetic-filling')]);
  assert.equal(edited.status, 200, JSON.stringify(edited.data));
  const rootCanal = priceOf('root-canal');
  assert.equal(rootCanal.qty, 2);
  assert.equal(rootCanal.unitPriceAfter, 400, 'existing item is not re-priced');
  assert.equal(rootCanal.unitPriceBefore, 500);
  assert.equal(priceOf('cosmetic-filling').unitPriceAfter, 777, 'a new item takes the current catalog price');
  assert.equal(priceOf('cosmetic-filling').unitPriceBefore, 800);
  // A further edit still synchronizes (the stored hash matches the preserved prices).
  const again = await update('doctor', edited.data.plan, [item('16', 'root-canal'), item('15', 'cosmetic-filling')]);
  assert.equal(again.status, 200, JSON.stringify(again.data));
  assert.equal(priceOf('root-canal').unitPriceAfter, 400);
  assert.equal(priceOf('root-canal').qty, 1);
  assert.equal(priceOf('cosmetic-filling').unitPriceAfter, 777);
});

// ---------------------------------------------------------------- R7
test('R7: more than MAX_QUICK_PLAN_ITEMS procedures is refused with TOO_MANY_ITEMS (bilingual, with the limit), not "At least one procedure"', async () => {
  await seed();
  const limit = quickPlansModule.MAX_QUICK_PLAN_ITEMS;
  assert.equal(limit, 60, 'exported limit');
  const teeth = ['11', '12', '13', '14', '15', '16', '17', '21', '22', '23', '24', '25', '26', '27', '31', '32', '33', '34', '35', '36', '37', '41', '42', '43', '44', '45', '46', '47'];
  const many = count => Array.from({ length: count }, (_, index) => item(teeth[index % teeth.length], 'cosmetic-filling'));
  const tooMany = await submit({ items: many(limit + 1) });
  assert.equal(tooMany.status, 400);
  assert.equal(tooMany.data.code, 'TOO_MANY_ITEMS');
  assert.equal(tooMany.data.limit, limit);
  assert.match(tooMany.data.errorAr, arabic);
  assert.doesNotMatch(tooMany.data.error, /At least one procedure/);
  const empty = await submit({ items: [] });
  assert.equal(empty.status, 400);
  assert.equal(empty.data.error, 'At least one procedure is required', 'legacy text kept for an empty plan');
  assert.equal(empty.data.code, 'NO_ITEMS');
  const atLimit = await submit({ items: many(limit) });
  assert.equal(atLimit.status, 201, JSON.stringify(atLimit.data));
  const tooManyUpdate = await update('doctor', atLimit.data.plan, many(limit + 1));
  assert.equal(tooManyUpdate.status, 400);
  assert.equal(tooManyUpdate.data.code, 'TOO_MANY_ITEMS');
  assert.equal(tooManyUpdate.data.limit, limit);
});

// ---------------------------------------------------------------- R8
test('R8: the server drops a possible bone graft / sinus lift whose tooth has no surgical implant, even without optionalItems', async () => {
  await seed();
  const optional = (toothNumber, procedureId) => ({ toothNumber, procedureId, matchState: 'manual', originalInput: 'optional' });
  const created = await submit({
    items: [item('46', 'implant-surgery'), item('16', 'root-canal')],
    optionalItems: [optional('46', 'bone-graft'), optional('26', 'sinus-lift'), optional('16', 'remove-crown')]
  });
  assert.equal(created.status, 201, JSON.stringify(created.data));
  const plan = created.data.plan;
  assert.deepEqual(plan.optionalItems.map(entry => `${entry.procedureId}@${entry.toothNumber}`), ['bone-graft@46', 'remove-crown@16'], 'orphan sinus lift dropped at submission; other possible items kept');
  const costed = () => allItems(versionRecord(plan.costPlan.planNo).plan);
  assert.ok(costed().some(entry => entry.code === 'bone-graft' && entry.pendingConfirmation));
  assert.ok(!costed().some(entry => entry.code === 'sinus-lift'));
  // The client removes the implant but does not send optionalItems.
  const edited = await update('doctor', plan, [item('16', 'root-canal')]);
  assert.equal(edited.status, 200, JSON.stringify(edited.data));
  assert.deepEqual(edited.data.plan.optionalItems.map(entry => entry.procedureId), ['remove-crown']);
  assert.ok(edited.data.plan.audit.some(entry => entry.action === 'optional_items_updated'));
  assert.ok(!costed().some(entry => entry.code === 'bone-graft'), 'the orphan possible item left the costed plan');
  assert.ok(costed().some(entry => entry.code === 'remove-crown' && entry.pendingConfirmation));
});
