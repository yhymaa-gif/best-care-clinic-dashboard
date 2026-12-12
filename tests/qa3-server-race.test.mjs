// QA3 R2 — administration approval racing the costed-plan editor PUT must never lose the approval.
// Plan: docs/CHECKPOINT-qa2-sync.md (الجولة 3، R2). All data is fictional.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  USERS, seed, submitAndApprove, editorLoad, editorSave, adminPost, versionRecord, planStore, PATIENTS
} from './qa3-server-harness.mjs';

const legacyRecordFor = planNo => [...planStore().values.entries()].find(([key, value]) => key.includes('/days/') && value.plan?.meta?.planNo === planNo)?.[1];
const ticks = count => Array.from({ length: count }).reduce(promise => promise.then(() => new Promise(resolve => setImmediate(resolve))), Promise.resolve());

test('R2: approve injected between the editor PUT read and its write keeps the approval and the edit', async () => {
  await seed();
  const plan = await submitAndApprove();
  const cost = plan.costPlan;
  const loaded = await editorLoad(cost, 'doctor');
  loaded.plan.patient.mobile = '0500000099';
  let approveResult = null;
  globalThis.__QA3_BEFORE_SET = async ({ store, key, value }) => {
    if (store !== 'clinic-treatment-plans' || !key.includes('/versions/') || value?.updatedBy !== USERS.doctor.displayName) return;
    globalThis.__QA3_BEFORE_SET = null; // one shot
    const fresh = versionRecord(cost.planNo);
    approveResult = await adminPost('admin', cost, { action: 'approve', expectedRevision: fresh.revision });
  };
  const saved = await editorSave(cost, loaded.plan, 'doctor');
  globalThis.__QA3_BEFORE_SET = null;
  assert.ok(approveResult, 'the approval was injected between read and write');
  assert.equal(approveResult.status, 200, JSON.stringify(approveResult.data));
  assert.equal(saved.status, 200, JSON.stringify(saved.data));
  const final = versionRecord(cost.planNo);
  assert.equal(final.plan.meta.adminApprovalStatus, 'approved', 'the administration approval is not lost');
  assert.match(final.plan.meta.adminApprovedBy, /مساعدة الطبيب/, 'owner final 2026-12-12: approved by the submission; a later approve is a no-op');
  assert.equal(final.plan.patient.mobile, '0500000099', 'the editor change is kept');
  assert.equal(saved.data.revision, final.revision, 'the PUT reply reports the stored revision');
  const legacy = legacyRecordFor(cost.planNo);
  assert.equal(legacy.revision, final.revision, 'the day pointer is not left behind');
  assert.equal(legacy.plan.meta.adminApprovalStatus, 'approved');
});

test('R2: 50 concurrent approve × editor PUT runs never lose an acknowledged approval or edit', async () => {
  let approvals = 0, saves = 0;
  for (let run = 0; run < 50; run += 1) {
    await seed();
    const plan = await submitAndApprove({ mrn: PATIENTS[run % PATIENTS.length] });
    const cost = plan.costPlan;
    const loaded = await editorLoad(cost, 'doctor');
    const mobile = `05000${String(10000 + run).slice(-5)}`;
    loaded.plan.patient.mobile = mobile;
    const before = versionRecord(cost.planNo);
    const [put, approve] = await Promise.all([
      ticks(run % 5).then(() => editorSave(cost, loaded.plan, 'doctor')),
      ticks((run * 3) % 7).then(() => adminPost('admin', cost, { action: 'approve', expectedRevision: before.revision }))
    ]);
    const final = versionRecord(cost.planNo);
    assert.ok([200, 409].includes(approve.status), `run ${run}: approve ${approve.status}`);
    assert.ok([200, 409].includes(put.status), `run ${run}: put ${put.status} ${JSON.stringify(put.data)}`);
    if (approve.status === 200) { approvals += 1; assert.equal(final.plan.meta.adminApprovalStatus, 'approved', `run ${run}: approval lost`); }
    if (put.status === 200) { saves += 1; assert.equal(final.plan.patient.mobile, mobile, `run ${run}: edit lost`); }
    const legacy = legacyRecordFor(cost.planNo);
    assert.equal(legacy.revision, final.revision, `run ${run}: day pointer revision`);
    assert.equal(legacy.plan.meta.adminApprovalStatus, final.plan.meta.adminApprovalStatus, `run ${run}: day pointer approval`);
  }
  assert.ok(approvals > 0 && saves > 0, `both sides succeeded at least once (approvals ${approvals}, saves ${saves})`);
});
