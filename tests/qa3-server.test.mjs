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

// ---------------------------------------------------------------- R1
test('R1: confirm_consent before administration approval is rejected with a bilingual ADMIN_APPROVAL_REQUIRED', async () => {
  await seed();
  const plan = await submitAndApprove();
  await prepareForSignature(plan.costPlan);
  const early = await adminPost('admin', plan.costPlan, { action: 'confirm_consent', expectedRevision: versionRecord(plan.costPlan.planNo).revision, signerName: 'مريض تجريبي', note: 'وافق حضوريًا' });
  assert.equal(early.status, 409);
  assert.equal(early.data.code, 'ADMIN_APPROVAL_REQUIRED');
  assert.match(early.data.errorAr, arabic);
  assert.match(early.data.error, /Administration approval/);
  assert.equal(versionRecord(plan.costPlan.planNo).plan.meta.status, 'submitted', 'nothing was written');
  assert.equal((await approveCosted(plan.costPlan)).status, 200);
  const confirmed = await adminPost('admin', plan.costPlan, { action: 'confirm_consent', expectedRevision: versionRecord(plan.costPlan.planNo).revision, signerName: 'مريض تجريبي', note: 'وافق حضوريًا' });
  assert.equal(confirmed.status, 200, JSON.stringify(confirmed.data));
});

test('R1: PUT to approved_signed on a quick-plan costed plan requires administration approval; legacy plans are unchanged', async () => {
  await seed();
  const plan = await submitAndApprove();
  await prepareForSignature(plan.costPlan);
  const loaded = await editorLoad(plan.costPlan);
  Object.assign(loaded.plan.meta, adminVerifiedMeta());
  loaded.plan.signatures.signerName = 'مريض تجريبي';
  loaded.plan.meta.adminApprovalStatus = 'approved'; // forged by the client: ignored, the server owns it
  const blocked = await editorSave(plan.costPlan, loaded.plan);
  assert.equal(blocked.status, 409);
  assert.equal(blocked.data.code, 'ADMIN_APPROVAL_REQUIRED');
  assert.equal(versionRecord(plan.costPlan.planNo).plan.meta.status, 'submitted');
  assert.equal((await approveCosted(plan.costPlan)).status, 200);
  const fresh = await editorLoad(plan.costPlan);
  Object.assign(fresh.plan.meta, adminVerifiedMeta());
  fresh.plan.signatures.signerName = 'مريض تجريبي';
  assert.equal((await editorSave(plan.costPlan, fresh.plan)).status, 200);
  // A plan without adminApprovalStatus (legacy / not from a Quick Plan) keeps the existing behaviour.
  const legacyScope = { patientId: 'qa3-legacy', date: '2026-12-01', planNo: 'TP-QA3-LEGACY', clinicId: 'clinic-1' };
  const draft = { meta: { planNo: legacyScope.planNo, status: 'submitted', administrationPreparedAt: Date.now() }, patient: { fullName: 'مريض قديم تجريبي', fileNo: '900099' }, phases: [] };
  assert.equal((await editorSave(legacyScope, draft)).status, 200);
  const signedLegacy = { ...draft, meta: { ...draft.meta, ...adminVerifiedMeta() }, signatures: { signerName: 'مريض قديم تجريبي' } };
  assert.equal((await editorSave(legacyScope, signedLegacy)).status, 200, 'legacy plans need no administration approval');
});

test('R1: the patient signature link is not created, nor signed, before administration approval', async () => {
  await seed();
  const plan = await submitAndApprove();
  await prepareForSignature(plan.costPlan);
  const scope = { clinicId: 'clinic-1', patientId: plan.costPlan.patientId, date: plan.costPlan.date, planNo: plan.costPlan.planNo };
  const early = await call(consent, 'admin', 'POST', '/api/treatment-plan-consent', { action: 'create', ...scope });
  assert.equal(early.status, 409);
  assert.equal(early.data.code, 'ADMIN_APPROVAL_REQUIRED');
  assert.equal((await approveCosted(plan.costPlan)).status, 200);
  const created = await call(consent, 'admin', 'POST', '/api/treatment-plan-consent', { action: 'create', ...scope });
  assert.equal(created.status, 200, JSON.stringify(created.data));
  const token = new URL(created.data.url).searchParams.get('token');
  // Re-opened approval (simulated directly in storage) blocks signing even with a valid link.
  const store = planStore();
  for (const [key, value] of store.values) {
    if (value?.plan?.meta?.planNo === scope.planNo) { value.plan.meta.adminApprovalStatus = 'pending'; store.values.set(key, value); }
  }
  const sign = await call(consent, null, 'POST', '/api/treatment-plan-consent', { action: 'sign', token, consentVersion: 2 });
  assert.equal(sign.status, 409);
  assert.equal(sign.data.code, 'ADMIN_APPROVAL_REQUIRED');
});
