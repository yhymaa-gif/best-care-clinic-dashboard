// QA4 Q1/Q3 — registry PUT racing administration approval, and double confirm_consent evidence.
// Plan: docs/CHECKPOINT-qa2-sync.md (الجولة 4). All data is fictional.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  USERS, seed, submitAndApprove, editorLoad, editorSave, adminPost, versionRecord, getStore, call, PATIENTS
} from './qa3-server-harness.mjs';

const registryFn = (await import('../netlify/functions/treatment-plan-registry.mjs')).default;
const ticks = count => Array.from({ length: count }).reduce(promise => promise.then(() => new Promise(resolve => setImmediate(resolve))), Promise.resolve());
const registryRecord = async planNo => Object.values((await getStore({ name: 'clinic-treatment-plan-registry' }).get('registry/global'))?.records || {}).find(record => record.planNo === planNo);
// What treatment-plan.js sends after opening a submitted plan / after a save.
const registryPut = (cost, mrn, extra = {}) => call(registryFn, 'doctor', 'PUT', '/api/treatment-plan-registry?clinic=clinic-1', {
  patient: { fileNo: mrn, fullName: 'مريض تجريبي' }, status: 'draft', planNo: cost.planNo, sourceType: 'quick_plan',
  sourcePatientId: cost.patientId, sourceDate: cost.date, ...extra
});

test('Q1: approve injected between the registry PUT read and its write keeps the approval in the registry', async () => {
  await seed();
  const plan = await submitAndApprove();
  const cost = plan.costPlan;
  let approveResult = null;
  globalThis.__QA3_BEFORE_SET = async ({ store, key }) => {
    if (store !== 'clinic-treatment-plan-registry' || key !== 'registry/global') return;
    globalThis.__QA3_BEFORE_SET = null; // one shot: the registry PUT's own write
    approveResult = await adminPost('admin', cost, { action: 'approve', expectedRevision: versionRecord(cost.planNo).revision });
  };
  const put = await registryPut(cost, PATIENTS[0]);
  globalThis.__QA3_BEFORE_SET = null;
  assert.ok(approveResult, 'the approval was injected between read and write');
  assert.equal(approveResult.status, 200, JSON.stringify(approveResult.data));
  assert.equal(put.status, 200, JSON.stringify(put.data));
  assert.equal(versionRecord(cost.planNo).plan.meta.adminApprovalStatus, 'approved');
  const record = await registryRecord(cost.planNo);
  assert.equal(record.adminApprovalStatus, 'approved', 'the registry PUT must not erase the approval');
  assert.match(record.adminApprovedBy, /مساعدة الطبيب/, 'owner final 2026-12-12: approved by the submission');
  assert.equal(put.data.record.adminApprovalStatus, 'approved', 'the PUT reply reflects the stored approval');
});

test('Q1: 50 concurrent approve × registry PUT runs keep the registry equal to the plan copy', async () => {
  let mismatches = 0, approvals = 0, puts = 0;
  const samples = [];
  for (let run = 0; run < 50; run += 1) {
    await seed();
    const mrn = PATIENTS[run % PATIENTS.length];
    const plan = await submitAndApprove({ mrn });
    const cost = plan.costPlan;
    const revision = versionRecord(cost.planNo).revision;
    const [put, approve] = await Promise.all([
      ticks(run % 12).then(() => registryPut(cost, mrn)),
      ticks((run * 5) % 9).then(() => adminPost('admin', cost, { action: 'approve', expectedRevision: revision }))
    ]);
    assert.ok([200, 409].includes(put.status), `run ${run}: registry PUT ${put.status} ${JSON.stringify(put.data)}`);
    assert.equal(approve.status, 200, `run ${run}: approve ${approve.status} ${JSON.stringify(approve.data)}`);
    if (put.status === 200) puts += 1;
    approvals += 1;
    const meta = versionRecord(cost.planNo).plan.meta, record = await registryRecord(cost.planNo);
    if (record.adminApprovalStatus !== meta.adminApprovalStatus || Number(record.adminApprovedAt || 0) !== Number(meta.adminApprovedAt || 0)) {
      mismatches += 1; samples.push(`run ${run}: registry ${record.adminApprovalStatus} vs plan ${meta.adminApprovalStatus}`);
    }
  }
  assert.equal(mismatches, 0, `registry lost the approval in ${mismatches}/50 runs: ${samples.slice(0, 3).join(' | ')}`);
  assert.ok(approvals === 50 && puts > 0, `both sides succeeded (approvals ${approvals}, puts ${puts})`);
});

async function prepareForConsent(cost) {
  const loaded = await editorLoad(cost, 'admin');
  loaded.plan.meta.status = 'submitted';
  loaded.plan.meta.administrationPreparedAt = Date.now();
  loaded.plan.meta.administrationPreparedBy = 'الإدارة';
  const saved = await editorSave(cost, loaded.plan, 'admin');
  if (saved.status !== 200) throw new Error(`prepare failed ${saved.status} ${JSON.stringify(saved.data)}`);
}

test('Q3: 60 concurrent double confirm_consent runs leave no orphan evidence record', async () => {
  let orphans = 0, winners = 0;
  for (let run = 0; run < 60; run += 1) {
    await seed();
    const plan = await submitAndApprove({ mrn: PATIENTS[run % PATIENTS.length] });
    const cost = plan.costPlan;
    const approved = await adminPost('admin', cost, { action: 'approve', expectedRevision: versionRecord(cost.planNo).revision });
    assert.equal(approved.status, 200, JSON.stringify(approved.data));
    await prepareForConsent(cost);
    const body = { action: 'confirm_consent', expectedRevision: versionRecord(cost.planNo).revision, signerName: 'مريض تجريبي', note: 'وافق حضوريًا بعد الشرح' };
    const [first, second] = await Promise.all([
      adminPost('admin', cost, body),
      ticks(run % 6).then(() => adminPost('admin', cost, { ...body, note: 'وافق حضوريًا مرة ثانية' }))
    ]);
    const succeeded = [first, second].filter(result => result.status === 200 && !result.data.alreadyConfirmed);
    assert.equal(succeeded.length, 1, `run ${run}: exactly one confirmation wins (${first.status}/${second.status})`);
    winners += succeeded.length;
    const consents = getStore({ name: 'clinic-treatment-plan-consents' });
    const evidence = [...consents.values.keys()].filter(key => key.startsWith('evidence/'));
    const meta = versionRecord(cost.planNo).plan.meta;
    if (evidence.length !== 1) orphans += 1;
    assert.ok(consents.values.has(`evidence/${meta.consentEvidenceId}`), `run ${run}: the signed plan's evidence exists`);
    assert.equal(consents.values.get(`evidence/${meta.consentEvidenceId}`).note, meta.consentVerificationNote, `run ${run}: evidence matches the stored consent`);
  }
  assert.equal(orphans, 0, `orphan evidence in ${orphans}/60 runs`);
  assert.equal(winners, 60);
});
