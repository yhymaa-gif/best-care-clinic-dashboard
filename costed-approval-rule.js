/* قاعدة واحدة لاعتماد الإدارة للخطة المسعّرة المولّدة من خطة سريعة (قرار المالك 2026-12-12: تبسيط المسار).
   One rule shared by the server (imported by netlify/functions/lib/admin-approval-gate.mjs) and the browser
   (treatment-plan.js, dashboard.js load this file as a classic script). No imports/exports: it attaches
   window/globalThis.BestCareCostedApproval so both sides evaluate exactly the same conditions.
   المسار (التعديل النهائي): مساعدة الطبيب ترسل ← تُعتمد للتسعير فورًا ← تظهر في «مكتمل» وأوامر الدفع. المشاركة مع المريض وتوقيعه اختياريان. */
(function (root) {
  'use strict';
  const QUICK_PLAN_ID = /^[a-f0-9]{64}$/;
  const source = value => (value && typeof value === 'object' ? (value.plan?.meta || value.meta || value) : {});
  // خطة مسعّرة مصدرها خطة سريعة: النوع المعلن أو معرّف الخطة السريعة (الخطط القديمة قد تحمل أحدهما فقط)
  const fromQuickPlan = value => {
    const meta = source(value);
    return meta.sourceType === 'quick_plan' || QUICK_PLAN_ID.test(String(meta.sourceQuickPlanId || ''));
  };
  // معتمدة من الإدارة: الحقل صريح. خطة قديمة بلا الحقل ووصلت أصلًا «معتمدة/موقّعة» بالمسار القديم تُعد معتمدة؛
  // أي خطة أخرى من خطة سريعة بلا الحقل تُعامل كـ pending.
  // تعديل المالك النهائي 2026-12-12: إرسال مساعدة الطبيب للخطة السريعة = اعتمادها للتسعير. كل خطة مسعّرة مصدرها خطة سريعة
  // (ومنها القديمة المعلّقة «pending») تُعد معتمدة؛ لا صندوق انتظار ولا زر اعتماد. غير ذلك: الحقل الصريح أو الحالة القديمة.
  const adminApproved = value => {
    const meta = source(value);
    if (fromQuickPlan(value)) return true;
    if (meta.adminApprovalStatus) return meta.adminApprovalStatus === 'approved';
    return ['approved', 'approved_signed'].includes(String(meta.status || ''));
  };
  const sourceDeleted = value => {
    const meta = source(value);
    return meta.sourceDeleted === true || String(meta.sourceQuickPlanStatus || meta.quickPlanStatus || '') === 'deleted';
  };
  const closed = value => ['cancelled', 'rejected'].includes(String(source(value).status || ''));
  // بانتظار اعتماد الإدارة = من خطة سريعة، لم تعتمدها الإدارة، غير ملغاة/مرفوضة، ومصدرها غير محذوف.
  const awaitingAdministration = value => fromQuickPlan(value) && !adminApproved(value) && !closed(value) && !sourceDeleted(value);
  // يمكن للإدارة اعتمادها (لا NOT_APPLICABLE) = أي خطة من خطة سريعة.
  const approvable = value => fromQuickPlan(value);
  // توقيع المريض/تأكيد موافقته مقفل قبل اعتماد الإدارة (ADMIN_APPROVAL_REQUIRED) — اختياري بعده.
  const consentBlocked = value => fromQuickPlan(value) && !adminApproved(value);
  const api = Object.freeze({ fromQuickPlan, adminApproved, sourceDeleted, awaitingAdministration, approvable, consentBlocked });
  root.BestCareCostedApproval = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
