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
