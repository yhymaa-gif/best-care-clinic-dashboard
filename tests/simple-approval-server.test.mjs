// قرار المالك 2026-12-12 — تبسيط مسار الاعتماد: الممرضة ترسل (إرسالها = اعتماد الطبيب) ← الإدارة تعتمد وتشارك ← «مكتمل».
// تدفق كامل على الدوال الحقيقية فوق مخزن Blobs وهمي. كل البيانات مصطنعة.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  USERS, seed, call, submit, qp, adminPost, adminList, versionRecord, registry, editorLoad, editorSave, treatmentPlan, getStore, quickAction
} from './qa3-server-harness.mjs';

const arabic = /[؀-ۿ]/;
const quickPlanRecord = plan => getStore({ name: 'clinic-quick-treatment-plans' }).get(`clinics/clinic-1/plans/${plan.id}`);
const registryRecordFor = async planNo => Object.values((await registry()).records).find(record => record.planNo === planNo);
const approve = (costPlan, who = 'admin') => adminPost(who, costPlan, { action: 'approve', expectedRevision: versionRecord(costPlan.planNo).revision });

test('simple flow: nurse sends → listed for administration → admin approves → leaves the queue → Quick Plan approved → doctor reads the plan items', async () => {
  await seed();
  const sent = await submit({ who: 'nurse' });
  assert.equal(sent.status, 201, JSON.stringify(sent.data));
  const quick = sent.data.plan, cost = quick.costPlan;
  assert.equal(quick.status, 'pending_review', 'stored as submitted/editable; counts as the dentist approval');
  const listed = await adminList();
  assert.equal(listed.status, 200);
  assert.deepEqual(listed.data.pending.map(entry => entry.planNo), [cost.planNo], 'in the administration queue at once');
  assert.deepEqual(listed.data.awaitingDoctor, []);
  assert.equal(listed.data.counts.awaitingDoctor, 0);
  // الصلاحيات في الخادم: الطبيب والممرضة لا يعتمدان ولا يقرآن القائمة
  assert.equal((await approve(cost, 'doctor')).status, 403);
  assert.equal((await approve(cost, 'nurse')).status, 403);
  assert.equal((await adminList('doctor')).status, 403);
  // توقيع/تأكيد موافقة المريض قبل الاعتماد مرفوض (ADMIN_APPROVAL_REQUIRED يبقى)
  const early = await adminPost('admin', cost, { action: 'confirm_consent', expectedRevision: versionRecord(cost.planNo).revision, signerName: 'مريض تجريبي', note: 'وافق حضوريًا' });
  assert.equal(early.status, 409); assert.equal(early.data.code, 'ADMIN_APPROVAL_REQUIRED'); assert.match(early.data.errorAr, arabic);
  const approved = await approve(cost);
  assert.equal(approved.status, 200, JSON.stringify(approved.data));
  assert.equal(approved.data.quickPlanStatus, 'approved');
  assert.equal(versionRecord(cost.planNo).plan.meta.adminApprovalStatus, 'approved');
  assert.equal(versionRecord(cost.planNo).plan.meta.adminApprovedBy, USERS.admin.displayName);
  assert.equal((await registryRecordFor(cost.planNo)).adminApprovalStatus, 'approved');
  assert.equal((await adminList()).data.pending.length, 0, 'leaves the queue without patient consent');
  const quickAfter = await quickPlanRecord(quick);
  assert.equal(quickAfter.status, 'approved');
  assert.equal(quickAfter.approvedVia, 'administration');
  assert.equal(quickAfter.revision, quick.revision + 1);
  assert.ok(quickAfter.audit.some(entry => entry.action === 'approve' && entry.via === 'administration'));
  assert.doesNotMatch(quickAfter.whatsappText, /^DRAFT/, 'share text without the draft prefix, as after a clinic approval');
  assert.equal((await registryRecordFor(cost.planNo)).sourceQuickPlanStatus, 'approved', 'mirrored for the nurse banner');
  // approving again is idempotent
  const again = await approve(cost);
  assert.equal(again.status, 200); assert.equal(again.data.alreadyApproved, true);
  // «مكتمل»: حساب العيادة يقرأ الخطة المسعّرة ببنودها (نفس طلب completionContext)
  const doctorView = await editorLoad(cost, 'doctor');
  assert.equal(doctorView.plan.meta.adminApprovalStatus, 'approved');
  assert.deepEqual(doctorView.plan.phases.flatMap(phase => phase.items).flatMap(item => item.teeth), ['16']);
  // توقيع المريض اختياري بعد الاعتماد
  const loaded = await editorLoad(cost);
  Object.assign(loaded.plan.meta, { status: 'submitted', administrationPreparedAt: Date.now(), administrationPreparedBy: 'الإدارة' });
  assert.equal((await editorSave(cost, loaded.plan)).status, 200);
  const consented = await adminPost('admin', cost, { action: 'confirm_consent', expectedRevision: versionRecord(cost.planNo).revision, signerName: 'مريض تجريبي', note: 'وافق حضوريًا بعد الشرح' });
  assert.equal(consented.status, 200, JSON.stringify(consented.data));
  assert.equal((await adminList()).data.pending.length, 0);
});

test('simple flow: a legacy costed plan without adminApprovalStatus is approvable (no NOT_APPLICABLE) and listed as pending', async () => {
  await seed();
  const quick = (await submit()).data.plan, cost = quick.costPlan;
  // Strip the approval fields from the plan copy and the registry record (plan created before QA2).
  const plans = getStore({ name: 'clinic-treatment-plans' });
  for (const { key } of (await plans.list({ prefix: 'clinics/clinic-1/' })).blobs) {
    const record = await plans.get(key, { type: 'json' });
    if (record?.plan?.meta?.planNo !== cost.planNo) continue;
    for (const field of ['adminApprovalStatus', 'adminApprovalRequestedAt', 'adminApprovedAt', 'adminApprovedBy', 'adminApprovedByUserId']) delete record.plan.meta[field];
    await plans.setJSON(key, record);
  }
  const regStore = getStore({ name: 'clinic-treatment-plan-registry' });
  const current = await regStore.get('registry/global', { type: 'json' });
  for (const record of Object.values(current.records)) for (const field of ['adminApprovalStatus', 'adminApprovalRequestedAt', 'adminApprovedAt', 'adminApprovedBy']) delete record[field];
  await regStore.setJSON('registry/global', current);
  assert.equal(versionRecord(cost.planNo).plan.meta.adminApprovalStatus, undefined);
  assert.deepEqual((await adminList()).data.pending.map(entry => entry.planNo), [cost.planNo], 'legacy record treated as pending');
  // Consent stays locked until administration approves (same rule as the page).
  const consentEarly = await adminPost('admin', cost, { action: 'confirm_consent', expectedRevision: versionRecord(cost.planNo).revision, signerName: 'مريض تجريبي', note: 'وافق حضوريًا' });
  assert.equal(consentEarly.data.code, 'ADMIN_APPROVAL_REQUIRED');
  const approved = await approve(cost);
  assert.equal(approved.status, 200, JSON.stringify(approved.data));
  assert.notEqual(approved.data.code, 'NOT_APPLICABLE');
  assert.equal(versionRecord(cost.planNo).plan.meta.adminApprovalStatus, 'approved');
  assert.equal((await adminList()).data.pending.length, 0);
  assert.equal((await quickPlanRecord(quick)).status, 'approved');
});

test('simple flow: NOT_APPLICABLE only for plans that do not come from a Quick Plan; SOURCE_DELETED still protects', async () => {
  await seed();
  const scope = { patientId: 'simple-legacy', date: '2026-12-01', planNo: 'TP-SIMPLE-PAY', clinicId: 'clinic-1' };
  const draft = { meta: { planNo: scope.planNo, status: 'draft', sourceType: 'payment_order' }, patient: { fullName: 'مريض تجريبي', fileNo: '900077' }, phases: [] };
  assert.equal((await editorSave(scope, draft)).status, 200);
  const notApplicable = await adminPost('admin', scope, { action: 'approve', expectedRevision: versionRecord(scope.planNo).revision });
  assert.equal(notApplicable.status, 409); assert.equal(notApplicable.data.code, 'NOT_APPLICABLE'); assert.match(notApplicable.data.errorAr, arabic);
  const quick = (await submit({ mrn: '900002' })).data.plan;
  assert.equal((await quickAction('admin', quick, 'delete')).status, 200);
  const deleted = await approve(quick.costPlan);
  assert.equal(deleted.status, 409); assert.equal(deleted.data.code, 'SOURCE_DELETED');
  assert.equal(versionRecord(quick.costPlan.planNo).plan.meta.adminApprovalStatus, 'pending');
  assert.equal((await adminList()).data.pending.length, 0, 'deleted sources are not listed');
});

test('simple flow: after administration approval the Quick Plan is locked for edits and an optional clinic approval is no longer needed', async () => {
  await seed();
  const quick = (await submit({ mrn: '900003' })).data.plan;
  assert.equal((await approve(quick.costPlan)).status, 200);
  const latest = await quickPlanRecord(quick);
  const edit = await qp('nurse', 'PATCH', { clinicId: 'clinic-1', id: quick.id, expectedRevision: latest.revision, action: 'update', items: [{ toothNumber: '16', procedureId: 'root-canal', matchState: 'exact', originalInput: 'x' }] });
  assert.equal(edit.status, 409, 'approved plans cannot be silently edited');
  const clinicApprove = await qp('doctor', 'PATCH', { clinicId: 'clinic-1', id: quick.id, expectedRevision: latest.revision, action: 'approve' });
  assert.equal(clinicApprove.status, 409, 'already approved');
  const view = await call(treatmentPlan, 'doctor', 'GET', `/api/treatment-plan?${new URLSearchParams({ patientId: quick.costPlan.patientId, date: quick.costPlan.date, planNo: quick.costPlan.planNo, clinic: 'clinic-1' })}`);
  assert.equal(view.data.sourceQuickPlanStatus, 'approved');
});
