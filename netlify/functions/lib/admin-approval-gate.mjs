import { getStore } from '@netlify/blobs';
// The single approval rule shared with the browser (costed-approval-rule.js attaches
// globalThis.BestCareCostedApproval). Owner decision 2026-12-12: nurse submission counts as the
// dentist's approval; administration approval is the only gate. Legacy quick-plan plans without
// adminApprovalStatus are treated as pending (unless already approved/signed by the old flow).
import '../../../costed-approval-rule.js';
export const costedApprovalRule = globalThis.BestCareCostedApproval;
// QA3 R1 (owner decision): patient consent for a costed plan generated from a Quick Plan is
// confirmed only after administration approval (optional after it).
export const ADMIN_APPROVAL_REQUIRED = Object.freeze({
  code: 'ADMIN_APPROVAL_REQUIRED',
  en: 'Administration approval of this plan is required before patient consent',
  ar: 'يلزم اعتماد الإدارة لهذه الخطة قبل تأكيد موافقة المريض أو توقيعه'
});
export const consentBlockedByAdminApproval = meta => Boolean(meta && costedApprovalRule.consentBlocked(meta));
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
  if (!costedApprovalRule.fromQuickPlan(meta || {}) || !meta?.sourceQuickPlanId) return false;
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
