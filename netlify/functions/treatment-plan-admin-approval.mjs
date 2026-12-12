// Administration approval for costed plans generated automatically from a Quick Plan
// (owner decision, QA2). The costed plan is still created automatically; it carries
// meta.adminApprovalStatus = 'pending' until an administrator approves it here.
// Patient consent REUSES the existing consent model (patientAcceptedAt / consentMethod /
// consentEvidenceId): the patient-link signature (treatment-plan-consent), the in-clinic
// signature (treatment-plan editor), or here `confirm_consent`, which is the existing
// `admin_verified` path that PUT /api/treatment-plan already accepts.
// Plan: docs/CHECKPOINT-qa2-sync.md (S9).
import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';
import { apiHeaders, canAccessClinic, requireUser, sameOriginRequest } from './lib/session.mjs';
import { patientIdentityKeys } from './lib/patient-identity.mjs';
import { writePlanPointer } from './lib/plan-pointer.mjs';
import { adminApprovalRequiredBody } from './lib/admin-approval-gate.mjs';
import { versionedPlanKey, legacyPlanKey, permanentPlanKey, updateRegistryAdminApproval } from './lib/quick-plan-cost-bridge.mjs';

const headers = apiHeaders('GET,POST,OPTIONS');
const reply = (data, status = 200) => new Response(JSON.stringify(data), { status, headers });
const planStore = () => getStore({ name: 'clinic-treatment-plans', consistency: 'strong' });
const registryStore = () => getStore({ name: 'clinic-treatment-plan-registry', consistency: 'strong' });
const consentStore = () => getStore({ name: 'clinic-treatment-plan-consents', consistency: 'strong' });
const quickPlanStore = () => getStore({ name: 'clinic-quick-treatment-plans', consistency: 'strong' });
const QUICK_APPROVED = new Set(['approved', 'completed']);
const hash = value => createHash('sha256').update(String(value)).digest('hex');
const cleanText = (value, max = 120) => String(value ?? '').trim().replace(/\s+/g, ' ').slice(0, max);
const validClinic = value => /^clinic-([1-9]|1[0-5])$/.test(value || '');
const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '');
const validPatientId = value => /^[a-zA-Z0-9._:-]{1,80}$/.test(value || '');
const CONSENT_METHODS = new Set(['patient_link', 'in_clinic', 'admin_verified']);
const fail = (status, code, en, ar, extra = {}) => reply({ error: `${en} / ${ar}`, errorAr: ar, code, ...extra }, status);

// Patient consent is confirmed only through the existing signature/verification evidence.
export const patientConsentConfirmedAt = value => {
  const source = value?.plan?.meta || value?.meta || value || {};
  return source.status === 'approved_signed' && CONSENT_METHODS.has(source.consentMethod) && Boolean(source.consentEvidenceId) && Number(source.patientAcceptedAt || 0) > 0
    ? Number(source.patientAcceptedAt) : 0;
};
export const needsAdministration = record => Boolean(record && record.sourceType === 'quick_plan' && ['pending', 'approved'].includes(record.adminApprovalStatus)
  && record.status !== 'cancelled' && record.sourceDeleted !== true
  && (record.adminApprovalStatus !== 'approved' || !patientConsentConfirmedAt(record)));
// QA3 R3: state of the source Quick Plan — from the mirrored registry field when it is final,
// otherwise (legacy record, or still pending_review in the mirror) from the Quick Plan itself.
export const quickPlanStateOf = quickPlan => !quickPlan ? 'missing' : quickPlan.deletedAt ? 'deleted' : String(quickPlan.status || 'pending_review');
async function readQuickPlanState(clinicId, quickPlanId) {
  if (!/^[a-f0-9]{64}$/.test(String(quickPlanId || ''))) return 'missing';
  const quickPlan = await quickPlanStore().get(`clinics/${clinicId}/plans/${quickPlanId}`, { type: 'json', consistency: 'strong' }).catch(() => null);
  return quickPlanStateOf(quickPlan);
}
async function resolveQuickPlanStates(records, clinicId) {
  return Promise.all(records.map(async ([canonical, record]) => {
    const mirrored = String(record.sourceQuickPlanStatus || '');
    const state = QUICK_APPROVED.has(mirrored) || mirrored === 'deleted' ? mirrored : await readQuickPlanState(clinicId, record.sourceQuickPlanId);
    return [canonical, { ...record, quickPlanStatus: state }];
  }));
}
const hasPendingItems = plan => (plan?.phases || []).some(phase => (phase?.items || []).some(item => item?.pendingConfirmation === true));

export function pendingList(registry, clinicId, entries = null) {
  return (entries || Object.entries(registry?.records || {})
    .filter(([, record]) => record?.clinicId === clinicId && needsAdministration(record)))
    .map(([canonical, record]) => ({
      canonical,
      planNo: cleanText(record.planNo, 40),
      fullName: cleanText(record.fullName, 120),
      fileNo: cleanText(record.fileNo, 40),
      clinicId,
      patientId: cleanText(record.sourcePatientId, 80),
      date: cleanText(record.sourceDate, 10),
      status: cleanText(record.status, 30),
      sourceQuickPlanId: cleanText(record.sourceQuickPlanId, 64),
      adminApprovalStatus: record.adminApprovalStatus,
      adminApprovalRequestedAt: Number(record.adminApprovalRequestedAt || record.createdAt || 0),
      adminApprovedAt: Number(record.adminApprovedAt || 0),
      adminApprovedBy: cleanText(record.adminApprovedBy, 120),
      patientConsentConfirmedAt: patientConsentConfirmedAt(record),
      consentMethod: CONSENT_METHODS.has(record.consentMethod) ? record.consentMethod : '',
      quickPlanStatus: cleanText(record.quickPlanStatus || record.sourceQuickPlanStatus, 30),
      openUrl: `/treatment-plan.html?${new URLSearchParams({ patientId: record.sourcePatientId || '', date: record.sourceDate || '', planNo: record.planNo || '', clinic: clinicId, view: 'admin' })}`
    }))
    .sort((left, right) => left.adminApprovalRequestedAt - right.adminApprovalRequestedAt);
}

async function writeCopies(store, scope, record) {
  // Same rule as the consent flow: only pointers that still hold this exact plan number are updated,
  // and never with an older revision than they already hold (QA3 R2).
  const options = { replaceOtherPlan: false, createIfMissing: false };
  await writePlanPointer(store, legacyPlanKey(scope.clinicId, scope.date, scope.patientId), record, options);
  await Promise.all(patientIdentityKeys(record.plan.patient).map(identity => writePlanPointer(store, permanentPlanKey(scope.clinicId, identity), record, options)));
}

export default async request => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (!['GET', 'POST'].includes(request.method)) return reply({ error: 'Method not allowed' }, 405);
  if (request.method !== 'GET' && !sameOriginRequest(request)) return reply({ error: 'Invalid request origin' }, 403);
  const auth = await requireUser(request);
  if (!auth.ok) return reply({ error: auth.error }, auth.status);
  const user = auth.user;
  if (user?.role !== 'admin') return fail(403, 'ADMIN_REQUIRED', 'Administration access required', 'هذا الإجراء للإدارة فقط');
  const url = new URL(request.url);

  if (request.method === 'GET') {
    const clinicId = cleanText(url.searchParams.get('clinic'), 20);
    if (!validClinic(clinicId)) return reply({ error: 'Invalid clinic' }, 400);
    if (!canAccessClinic(user, clinicId)) return reply({ error: 'Clinic access denied' }, 403);
    const registry = await registryStore().get('registry/global', { type: 'json', consistency: 'strong' }) || {};
    const candidates = Object.entries(registry?.records || {}).filter(([, record]) => record?.clinicId === clinicId && needsAdministration(record));
    // Only records still waiting for administration approval need the source Quick Plan state.
    const resolved = await resolveQuickPlanStates(candidates.filter(([, record]) => record.adminApprovalStatus === 'pending').slice(0, 100), clinicId);
    const states = new Map(resolved);
    const entries = candidates.map(([canonical, record]) => [canonical, states.get(canonical) || record])
      .filter(([, record]) => record.quickPlanStatus !== 'deleted');
    const isAwaitingDoctor = record => record.adminApprovalStatus === 'pending' && !QUICK_APPROVED.has(record.quickPlanStatus);
    const pending = pendingList(registry, clinicId, entries.filter(([, record]) => !isAwaitingDoctor(record)));
    const awaitingDoctor = pendingList(registry, clinicId, entries.filter(([, record]) => isAwaitingDoctor(record)))
      .map(item => ({ ...item, approvalState: 'awaiting_doctor', canApprove: false }));
    return reply({
      ok: true, clinicId, pending, awaitingDoctor,
      counts: {
        total: pending.length,
        awaitingAdministration: pending.filter(item => item.adminApprovalStatus === 'pending').length,
        awaitingPatientConsent: pending.filter(item => !item.patientConsentConfirmedAt).length,
        awaitingDoctor: awaitingDoctor.length
      },
      registryRevision: Number(registry.revision || 0)
    });
  }

  let body;
  try { body = await request.json(); } catch { return reply({ error: 'Invalid JSON' }, 400); }
  const scope = { clinicId: cleanText(body?.clinicId, 20), patientId: cleanText(body?.patientId, 80), date: cleanText(body?.date, 10), planNo: cleanText(body?.planNo, 40) };
  if (!validClinic(scope.clinicId) || !validPatientId(scope.patientId) || !validDate(scope.date) || !scope.planNo) return reply({ error: 'Invalid treatment plan key' }, 400);
  if (!canAccessClinic(user, scope.clinicId)) return reply({ error: 'Clinic access denied' }, 403);
  const action = body?.action;
  if (!['approve', 'confirm_consent'].includes(action)) return reply({ error: 'Invalid action' }, 400);
  const store = planStore();
  const key = versionedPlanKey(scope.clinicId, scope.date, scope.patientId, scope.planNo);
  const snapshot = await store.getWithMetadata(key, { type: 'json', consistency: 'strong' });
  const record = snapshot?.data;
  if (!record?.plan || record.plan.meta?.planNo !== scope.planNo) return fail(404, 'NOT_FOUND', 'Treatment plan not found', 'تعذر العثور على الخطة');
  if (!snapshot.etag) return reply({ error: 'Revision token unavailable' }, 503);
  const meta = record.plan.meta || {};
  if (!meta.adminApprovalStatus) return fail(409, 'NOT_APPLICABLE', 'This plan does not require administration approval', 'هذه الخطة لا تتطلب اعتماد الإدارة');
  if (Number(body?.expectedRevision) !== Number(record.revision || 0)) {
    return fail(409, 'REVISION_CONFLICT', 'Revision conflict; reload the plan', 'تعارض في النسخة؛ أعد تحميل الخطة', { revision: Number(record.revision || 0), latestRevision: Number(record.revision || 0) });
  }
  if (meta.status === 'cancelled') return fail(409, 'CANCELLED', 'The plan is cancelled', 'الخطة ملغاة');
  if (hasPendingItems(record.plan)) return fail(409, 'PENDING_ITEMS', 'Confirm or remove the possible items first', 'أكّد البنود المحتملة أو احذفها أولًا');
  const now = Date.now(), actor = cleanText(user.displayName || user.username, 120), actorId = cleanText(user.username, 100);
  const plan = structuredClone(record.plan);
  let registryFields;
  if (action === 'approve') {
    if (meta.adminApprovalStatus === 'approved') return reply({ ok: true, alreadyApproved: true, plan: record.plan, revision: Number(record.revision || 0) });
    // Owner flow (QA3 R3/R4): the dentist approves the Quick Plan first; a deleted source is never approved.
    const quickPlanStatus = await readQuickPlanState(scope.clinicId, meta.sourceQuickPlanId);
    if (quickPlanStatus === 'deleted') return fail(409, 'SOURCE_DELETED', 'The source Quick Plan was deleted; this costed plan cannot be approved', 'حُذفت الخطة السريعة المصدر؛ لا يمكن اعتماد هذه الخطة المسعّرة', { quickPlanStatus });
    if (!QUICK_APPROVED.has(quickPlanStatus)) return fail(409, 'QUICK_PLAN_NOT_APPROVED', 'The treating dentist has not approved the Quick Plan yet', 'لم يعتمد الطبيب الخطة السريعة بعد؛ تُعتمد الخطة المسعّرة بعد اعتماده', { quickPlanStatus });
    Object.assign(plan.meta, { adminApprovalStatus: 'approved', adminApprovedAt: now, adminApprovedBy: actor, adminApprovedByUserId: actorId });
    registryFields = { adminApprovalStatus: 'approved', adminApprovedAt: now, adminApprovedBy: actor };
  } else {
    if (patientConsentConfirmedAt(meta)) return reply({ ok: true, alreadyConfirmed: true, plan: record.plan, revision: Number(record.revision || 0) });
    // Owner decision (QA3 R1): no patient-consent confirmation before administration approval.
    if (meta.adminApprovalStatus !== 'approved') return reply(adminApprovalRequiredBody({ adminApprovalStatus: meta.adminApprovalStatus }), 409);
    // Same precondition as the in-clinic signature flow: the plan must be prepared for signature.
    if (meta.status !== 'submitted') return fail(409, 'NOT_READY_FOR_CONSENT', 'Save and prepare the plan for signature first, or send the patient signature link', 'احفظ الخطة وجهّزها للتوقيع أولًا، أو أرسل رابط توقيع المريض');
    const signerName = cleanText(body?.signerName, 120), note = cleanText(body?.note, 500);
    if (signerName.length < 3) return fail(400, 'SIGNER_REQUIRED', 'Enter the full name of the patient or guardian', 'اكتب الاسم الكامل للمريض أو الوصي');
    if (note.length < 5) return fail(400, 'NOTE_REQUIRED', 'Describe how the consent was confirmed', 'اكتب كيف تم التأكد من موافقة المريض');
    const evidenceId = `admin-verified-${hash(`${key}|${now}|${actorId}`).slice(0, 32)}`;
    Object.assign(plan.meta, {
      status: 'approved_signed', patientAcceptedAt: now, patientAcceptedBy: signerName, approvedAt: now, approvedBy: actor,
      consentMethod: 'admin_verified', consentEvidenceId: evidenceId, consentVerifiedAt: now, consentVerifiedBy: actor,
      consentVerificationNote: note, consentPlanRevision: Math.max(1, Number(plan.meta.revision || 1)), consentVersion: 2,
      rejectedAt: 0, rejectedBy: '', rejectionReason: ''
    });
    plan.signatures = { ...(plan.signatures || {}), signerName };
    await consentStore().setJSON(`evidence/${evidenceId}`, {
      id: evidenceId, ...scope, planRevision: plan.meta.consentPlanRevision, method: 'admin_verified',
      signerName, verifiedBy: actor, verifiedByUserId: actorId, note, acceptedAt: now
    });
    registryFields = {
      status: 'approved_signed', patientAcceptedAt: now, patientAcceptedBy: signerName, approvedAt: now, approvedBy: actor,
      consentMethod: 'admin_verified', consentEvidenceId: evidenceId, consentVerifiedAt: now, consentVerifiedBy: actor, consentVerificationNote: note
    };
  }
  const nextRecord = { ...record, plan, revision: Number(record.revision || 0) + 1, updatedAt: now, updatedBy: actor };
  const write = await store.setJSON(key, nextRecord, { onlyIfMatch: snapshot.etag });
  if (!write.modified) return fail(409, 'REVISION_CONFLICT', 'Concurrent update; reload the plan', 'حُفظت نسخة أخرى في اللحظة نفسها؛ أعد تحميل الخطة');
  await writeCopies(store, scope, nextRecord);
  await updateRegistryAdminApproval(scope, registryFields, registryStore());
  return reply({ ok: true, action, plan, revision: nextRecord.revision, patientConsentConfirmedAt: patientConsentConfirmedAt(plan.meta) });
};

export const __test = { pendingList, needsAdministration, patientConsentConfirmedAt, quickPlanStateOf };
