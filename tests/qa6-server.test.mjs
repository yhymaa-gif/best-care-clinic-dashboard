// QA6 P2: GET /api/treatment-plan returns the source Quick Plan state (added fields only) so the
// costed-plan page opens with the right gate ("awaiting the dentist") before any save. Fictional data.
import test from 'node:test';
import assert from 'node:assert/strict';
import { seed, submit, quickAction, editorLoad, getStore, treatmentPlan, call, costQuery } from './qa3-server-harness.mjs';

const { sourceQuickPlanFields } = await import('../netlify/functions/treatment-plan.mjs');

test('QA6 P2: GET returns sourceQuickPlanStatus/sourceDeleted, following the Quick Plan through approve and delete', async () => {
  await seed();
  const plan = (await submit()).data.plan;
  const cost = plan.costPlan;
  const early = await editorLoad(cost, 'admin');
  assert.equal(early.exists, true);
  assert.equal(early.sourceQuickPlanStatus, 'pending_review', 'before the dentist approves');
  assert.equal(early.sourceDeleted, false);
  assert.equal(early.plan.meta.sourceQuickPlanStatus, undefined, 'never stored in the plan itself');
  // existing reply fields unchanged
  for (const field of ['exists', 'plan', 'revision', 'updatedAt', 'carriedForward', 'appointment']) assert.ok(field in early, field);

  const approved = await quickAction('doctor', plan, 'approve');
  assert.equal(approved.status, 200);
  const after = await editorLoad(cost, 'nurse');
  assert.equal(after.sourceQuickPlanStatus, 'approved');
  assert.equal(after.sourceDeleted, false);

  const deleted = await quickAction('admin', approved.data.plan, 'delete');
  assert.equal(deleted.status, 200, JSON.stringify(deleted.data));
  const gone = await editorLoad(cost, 'admin');
  assert.equal(gone.sourceQuickPlanStatus, 'deleted');
  assert.equal(gone.sourceDeleted, true);
});

test('QA6 P2: the Quick Plan itself is the authority; the registry mirror is used only when it cannot be read', async () => {
  await seed();
  const plan = (await submit()).data.plan;
  const cost = plan.costPlan;
  // stale mirror says approved, Quick Plan still pending -> pending wins
  const reg = getStore({ name: 'clinic-treatment-plan-registry' });
  const data = await reg.get('registry/global');
  for (const record of Object.values(data.records)) if (record.planNo === cost.planNo) record.sourceQuickPlanStatus = 'approved';
  await reg.setJSON('registry/global', data);
  assert.equal((await editorLoad(cost)).sourceQuickPlanStatus, 'pending_review');
  // Quick Plan unreadable -> registry mirror
  const record = { clinicId: 'clinic-1', plan: { meta: { sourceType: 'quick_plan', sourceQuickPlanId: 'a'.repeat(64), planNo: cost.planNo } } };
  assert.deepEqual(await sourceQuickPlanFields(record, 'clinic-1', async () => 'missing'), { sourceQuickPlanStatus: 'approved', sourceDeleted: false });
  // nothing known anywhere -> no fields
  const unknown = { clinicId: 'clinic-1', plan: { meta: { sourceType: 'quick_plan', sourceQuickPlanId: 'b'.repeat(64), planNo: 'TP-NONE' } } };
  assert.deepEqual(await sourceQuickPlanFields(unknown, 'clinic-1', async () => 'missing'), {});
  // plans not generated from a Quick Plan: no fields and no extra read
  let reads = 0;
  assert.deepEqual(await sourceQuickPlanFields({ plan: { meta: { sourceType: '' } } }, 'clinic-1', async () => { reads += 1; return 'approved'; }), {});
  assert.equal(reads, 0);
});

test('QA6 P2: an unauthenticated GET gets no source fields', async () => {
  await seed();
  const cost = (await submit()).data.plan.costPlan;
  const denied = await call(treatmentPlan, null, 'GET', `/api/treatment-plan${costQuery(cost)}`);
  assert.equal(denied.status, 401);
  assert.equal(denied.data.sourceQuickPlanStatus, undefined);
});
