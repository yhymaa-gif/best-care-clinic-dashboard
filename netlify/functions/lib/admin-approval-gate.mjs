import { getStore } from '@netlify/blobs';
// QA3 R1 (owner decision): patient consent for a costed plan generated from a Quick Plan is
// confirmed only after administration approval. Applies only to plans that carry
// meta.adminApprovalStatus (quick-plan plans since QA2); older plans keep their behaviour.
export const ADMIN_APPROVAL_REQUIRED = Object.freeze({
  code: 'ADMIN_APPROVAL_REQUIRED',
  en: 'Administration approval of this plan is required before patient consent',
  ar: 'يلزم اعتماد الإدارة لهذه الخطة قبل تأكيد موافقة المريض أو توقيعه'
});
export const consentBlockedByAdminApproval = meta => Boolean(meta
  && meta.sourceType === 'quick_plan'
  && meta.adminApprovalStatus
  && meta.adminApprovalStatus !== 'approved');
export const adminApprovalRequiredBody = (extra = {}) => ({
  error: `${ADMIN_APPROVAL_REQUIRED.en} / ${ADMIN_APPROVAL_REQUIRED.ar}`,
  errorAr: ADMIN_APPROVAL_REQUIRED.ar,
  code: ADMIN_APPROVAL_REQUIRED.code,
  ...extra
});

// QA4 Q2: state of the source Quick Plan, read from the Quick Plan itself (the tombstone is the
// authority, not the registry mirror). One read; used only on consent/approval paths.
const QUICK_PLAN_STORE = 'clinic-quick-treatment-plans';
export const quickPlanStateOf = quickPlan => !quickPlan ? 'missing' : quickPlan.deletedAt ? 'deleted' : String(quickPlan.status || 'pending_review');
export async function readSourceQuickPlanState(clinicId, quickPlanId) {
  if (!/^[a-f0-9]{64}$/.test(String(quickPlanId || ''))) return 'missing';
  const quickPlan = await getStore({ name: QUICK_PLAN_STORE, consistency: 'strong' })
    .get(`clinics/${clinicId}/plans/${quickPlanId}`, { type: 'json', consistency: 'strong' }).catch(() => null);
  return quickPlanStateOf(quickPlan);
}
// True only for costed plans generated from a Quick Plan whose Quick Plan was deleted.
export async function sourceQuickPlanDeleted(clinicId, meta) {
  if (meta?.sourceType !== 'quick_plan' || !meta?.sourceQuickPlanId) return false;
  return await readSourceQuickPlanState(clinicId, meta.sourceQuickPlanId) === 'deleted';
}
export const SOURCE_DELETED = Object.freeze({
  code: 'SOURCE_DELETED',
  en: 'The source Quick Plan was deleted; this costed plan cannot be approved or signed',
  ar: 'حُذفت الخطة السريعة المصدر؛ لا يمكن اعتماد هذه الخطة المسعّرة أو توقيعها'
});
export const sourceDeletedBody = (extra = {}) => ({
  error: `${SOURCE_DELETED.en} / ${SOURCE_DELETED.ar}`,
  errorAr: SOURCE_DELETED.ar,
  code: SOURCE_DELETED.code,
  ...extra
});
