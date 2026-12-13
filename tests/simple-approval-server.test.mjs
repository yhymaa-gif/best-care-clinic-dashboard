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

// التعديل النهائي للمالك 2026-12-12: «إرسال الممرضة الخطة يرفقها كمعتمدة للتسعير وتظهر بشاشة مكتمل» — لا صندوق ولا زر اعتماد.
test('final flow: nurse sends → costed plan approved for pricing at once → never queued → doctor reads the plan items; consent optional at once', async () => {
  await seed();
  const sent = await submit({ who: 'nurse' });
  assert.equal(sent.status, 201, JSON.stringify(sent.data));
  const quick = sent.data.plan, cost = quick.costPlan;
  assert.equal(quick.status, 'pending_review', 'the Quick Plan stays submitted/editable');
  const meta = versionRecord(cost.planNo).plan.meta;
  assert.equal(meta.adminApprovalStatus, 'approved');
  assert.equal(meta.adminApprovedVia, 'nurse_submission');
  assert.match(meta.adminApprovedBy, /مساعدة الطبيب/);
  assert.equal((await registryRecordFor(cost.planNo)).adminApprovalStatus, 'approved');
  const listed = await adminList();
  assert.equal(listed.status, 200);
  assert.deepEqual(listed.data.pending, [], 'no administration queue');
  // الصلاحيات في الخادم تبقى: الطبيب والممرضة لا يستدعيان نقطة الإدارة
  assert.equal((await approve(cost, 'doctor')).status, 403);
  assert.equal((await approve(cost, 'nurse')).status, 403);
  assert.equal((await adminList('doctor')).status, 403);
  // «مكتمل»: حساب العيادة يقرأ الخطة المسعّرة ببنودها
  const doctorView = await editorLoad(cost, 'doctor');
  assert.equal(doctorView.plan.meta.adminApprovalStatus, 'approved');
  assert.deepEqual(doctorView.plan.phases.flatMap(phase => phase.items).flatMap(item => item.teeth), ['16']);
  // توقيع المريض اختياري ومتاح فورًا (بعد تجهيز التوقيع القائم)
  const loaded = await editorLoad(cost);
  Object.assign(loaded.plan.meta, { status: 'submitted', administrationPreparedAt: Date.now(), administrationPreparedBy: 'الإدارة' });
  assert.equal((await editorSave(cost, loaded.plan)).status, 200);
  const consented = await adminPost('admin', cost, { action: 'confirm_consent', expectedRevision: versionRecord(cost.planNo).revision, signerName: 'مريض تجريبي', note: 'وافق حضوريًا بعد الشرح' });
  assert.equal(consented.status, 200, JSON.stringify(consented.data));
  assert.equal(versionRecord(cost.planNo).plan.meta.status, 'approved_signed');
});

test('final flow: a legacy costed plan without adminApprovalStatus counts as approved (not listed; consent not blocked)', async () => {
  await seed();
  const quick = (await submit()).data.plan, cost = quick.costPlan;
  const plans = getStore({ name: 'clinic-treatment-plans' });
  for (const { key } of (await plans.list({ prefix: 'clinics/clinic-1/' })).blobs) {
    const record = await plans.get(key, { type: 'json' });
    if (record?.plan?.meta?.planNo !== cost.planNo) continue;
    for (const field of ['adminApprovalStatus', 'adminApprovalRequestedAt', 'adminApprovedAt', 'adminApprovedBy', 'adminApprovedByUserId', 'adminApprovedVia']) delete record.plan.meta[field];
    await plans.setJSON(key, record);
  }
  const regStore = getStore({ name: 'clinic-treatment-plan-registry' });
  const current = await regStore.get('registry/global', { type: 'json' });
  for (const record of Object.values(current.records)) for (const field of ['adminApprovalStatus', 'adminApprovalRequestedAt', 'adminApprovedAt', 'adminApprovedBy']) delete record[field];
  await regStore.setJSON('registry/global', current);
  assert.equal(versionRecord(cost.planNo).plan.meta.adminApprovalStatus, undefined);
  assert.deepEqual((await adminList()).data.pending, [], 'legacy record is not pending');
  const consentEarly = await adminPost('admin', cost, { action: 'confirm_consent', expectedRevision: versionRecord(cost.planNo).revision, signerName: 'مريض تجريبي', note: 'وافق حضوريًا' });
  assert.notEqual(consentEarly.data.code, 'ADMIN_APPROVAL_REQUIRED');
  // نقطة الاعتماد تبقى للتوافق: تكتب الحقل الصريح على الخطة القديمة مرة واحدة
  const approved = await approve(cost);
  assert.equal(approved.status, 200, JSON.stringify(approved.data));
  assert.equal(versionRecord(cost.planNo).plan.meta.adminApprovalStatus, 'approved');
});

test('final flow: NOT_APPLICABLE only for plans that do not come from a Quick Plan; SOURCE_DELETED still protects', async () => {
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
  assert.equal((await adminList()).data.pending.length, 0, 'deleted sources are not listed');
});

test('قرار المالك 2026-12-13: الخطة المعتمدة تبقى قابلة للتعديل (مثل تعديل إجراء) وتعود «معتمدة للتسعير» بسجل تدقيق؛ المكتملة لا تُعدَّل', async () => {
  await seed();
  const quick = (await submit({ mrn: '900003' })).data.plan;
  assert.equal((await approve(quick.costPlan)).status, 200);
  const latest = await quickPlanRecord(quick);
  assert.equal(latest.status, 'approved');
  const edit = await qp('nurse', 'PATCH', { clinicId: 'clinic-1', id: quick.id, expectedRevision: latest.revision, action: 'update', items: [{ toothNumber: '16', procedureId: 'root-canal', matchState: 'exact', originalInput: 'x' }] });
  assert.equal(edit.status, 200, JSON.stringify(edit.data));
  const reopened = await quickPlanRecord(quick);
  assert.equal(reopened.status, 'pending_review');
  assert.deepEqual(reopened.items.map(item => [item.toothNumber, item.procedureId]), [['16', 'root-canal']]);
  const audit = reopened.audit.find(entry => entry.action === 'reopened_for_edit');
  assert.equal(audit?.previousStatus, 'approved');
  assert.equal(audit?.previousRevision, latest.revision);
  // اعتماد ثم إكمال من الإدارة: المكتملة مغلقة أمام التعديل
  const again = await qp('doctor', 'PATCH', { clinicId: 'clinic-1', id: quick.id, expectedRevision: reopened.revision, action: 'approve' });
  assert.equal(again.status, 200, JSON.stringify(again.data));
  const approvedAgain = await quickPlanRecord(quick);
  const complete = await qp('admin', 'PATCH', { clinicId: 'clinic-1', id: quick.id, expectedRevision: approvedAgain.revision, action: 'complete' });
  assert.equal(complete.status, 200, JSON.stringify(complete.data));
  const done = await quickPlanRecord(quick);
  const locked = await qp('nurse', 'PATCH', { clinicId: 'clinic-1', id: quick.id, expectedRevision: done.revision, action: 'update', items: [{ toothNumber: '17', procedureId: 'root-canal', matchState: 'exact', originalInput: 'x' }] });
  assert.equal(locked.status, 409);
  assert.match(locked.data.error, /لا يمكن تعديل خطة مكتملة/);
});
