import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';
import { apiHeaders, canAccessClinic, requireUser, sameOriginRequest } from './lib/session.mjs';
import { patientIdentityKeys } from './lib/patient-identity.mjs';
import { lazyStore } from './lib/lazy-store.mjs';
import { writePlanPointer } from './lib/plan-pointer.mjs';
import { consentBlockedByAdminApproval, adminApprovalRequiredBody, sourceQuickPlanDeleted, sourceDeletedBody, readSourceQuickPlanState } from './lib/admin-approval-gate.mjs';

const headers = apiHeaders('GET,PUT,OPTIONS');
const reply = (data, status = 200) => new Response(JSON.stringify(data), { status, headers });
const store = lazyStore({ name: 'clinic-treatment-plans', consistency: 'strong' });
const registryStore = lazyStore({ name: 'clinic-treatment-plan-registry', consistency: 'strong' });
const hash = value => createHash('sha256').update(String(value)).digest('hex');
const cleanText = (value, max = 500) => String(value ?? '').trim().slice(0, max);
const cleanNumber = (value, min = 0, max = 10_000_000) => {
  if (value === '' || value === null || value === undefined) return '';
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : '';
};
const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '');
const validClinic = value => /^clinic-([1-9]|1[0-5])$/.test(value || '');
const validPatientId = value => /^[a-zA-Z0-9._:-]{1,80}$/.test(value || '');
const legacyPlanKey = (clinicId, date, patientId) => `clinics/${clinicId}/days/${date}/patients/${hash(patientId)}`;
const permanentPlanKey = (clinicId, identity) => `clinics/${clinicId}/patients/${hash(identity)}`;
const versionedPlanKey = (clinicId, date, patientId, planNo) => `clinics/${clinicId}/versions/${hash(`${date}|${patientId}|${planNo}`)}`;

const cleanTooth = (value, numberingSystem) => {
  const raw = String(value ?? '').replace(/^#/, '').trim();
  if (numberingSystem === 'universal') {
    const number = Number(raw);
    return Number.isInteger(number) && number >= 1 && number <= 32 ? String(number).padStart(2, '0') : '';
  }
  return /^[1-4][1-8]$/.test(raw) ? raw : '';
};
const cleanScopes = value => [...new Set((Array.isArray(value) ? value : []).map(entry => String(entry || '').toUpperCase()).filter(entry => ['UPPER', 'LOWER', 'FULL'].includes(entry)))];
const cleanHash = value => /^[a-f0-9]{64}$/.test(String(value || '')) ? String(value) : '';
const cleanItem = (item, numberingSystem) => ({
  code: cleanText(item?.code, 50),
  service: cleanText(item?.service, 160),
  priceSource: item?.priceSource === 'manual' ? 'manual' : item?.priceSource === 'catalog' ? 'catalog' : '',
  beforePriceSource: item?.beforePriceSource === 'manual' ? 'manual' : item?.beforePriceSource === 'catalog' ? 'catalog' : '',
  afterPriceSource: item?.afterPriceSource === 'manual' ? 'manual' : item?.afterPriceSource === 'catalog' ? 'catalog' : '',
  variant: ['with-prep', 'without-prep'].includes(item?.variant) ? item.variant : '',
  customService: cleanText(item?.customService, 160),
  teeth: (Array.isArray(item?.teeth) ? item.teeth : []).map(value => cleanTooth(value, numberingSystem)).filter(Boolean).slice(0, 32),
  qty: Math.max(1, Math.min(99, Number(item?.qty || 1))),
  unitPriceBefore: cleanNumber(item?.unitPriceBefore),
  unitPriceAfter: cleanNumber(item?.unitPriceAfter),
  type: item?.type === 'included' ? 'included' : 'billable',
  includedWith: cleanText(item?.includedWith, 50),
  includedLabel: cleanText(item?.includedLabel, 120),
  ...(item?.pendingConfirmation === true ? { pendingConfirmation: true } : {}),
  // نطاق الفك من الخطة السريعة (علوي/سفلي/كامل) — للعرض فقط، ويدخل بصمة المزامنة (QA2 #19)
  ...(cleanScopes(item?.scopes).length ? { scopes: cleanScopes(item.scopes) } : {})
});
const cleanPhase = (phase, index, numberingSystem) => ({
  index,
  kind: ['initial', 'implant', 'prosthetic'].includes(phase?.kind) ? phase.kind : '',
  title: cleanText(phase?.title, 100) || `المرحلة ${index + 1}`,
  deferred: Boolean(phase?.deferred),
  estimatedVisits: cleanText(phase?.estimatedVisits, 30),
  estimatedDuration: cleanText(phase?.estimatedDuration, 80),
  items: (Array.isArray(phase?.items) ? phase.items : []).slice(0, 30).map(item => cleanItem(item, numberingSystem))
});
export const adminApprovalFields = meta => ({
  adminApprovalStatus: meta?.adminApprovalStatus === 'approved' ? 'approved' : 'pending',
  adminApprovalRequestedAt: cleanNumber(meta?.adminApprovalRequestedAt, 0, Number.MAX_SAFE_INTEGER) || 0,
  adminApprovedAt: cleanNumber(meta?.adminApprovedAt, 0, Number.MAX_SAFE_INTEGER) || 0,
  adminApprovedBy: cleanText(meta?.adminApprovedBy, 120),
  adminApprovedByUserId: cleanText(meta?.adminApprovedByUserId, 100)
});
const cleanSignature = value => {
  const signature = String(value || '');
  return signature.startsWith('data:image/png;base64,') ? signature.slice(0, 350_000) : '';
};
export const cleanPlan = plan => {
  const numberingSystem = plan?.meta?.toothNumberingSystem === 'universal' ? 'universal' : 'fdi';
  return ({
  meta: {
    planNo: cleanText(plan?.meta?.planNo, 40),
    issuedAt: cleanText(plan?.meta?.issuedAt, 40),
    validityDays: Math.max(1, Math.min(90, Number(plan?.meta?.validityDays || 15))),
    copyType: plan?.meta?.copyType === 'file' ? 'file' : 'patient',
    revision: Math.max(1, Number(plan?.meta?.revision || 1)),
    status: ['draft', 'submitted', 'patient_accepted', 'approved', 'approved_signed', 'rejected', 'cancelled'].includes(plan?.meta?.status) ? plan.meta.status : 'draft',
    parentPlanNo: cleanText(plan?.meta?.parentPlanNo, 40),
    relation: plan?.meta?.relation === 'addendum' ? 'addendum' : 'standalone',
    doctorApprovedAt: cleanNumber(plan?.meta?.doctorApprovedAt, 0, Number.MAX_SAFE_INTEGER),
    doctorApprovedBy: cleanText(plan?.meta?.doctorApprovedBy, 120),
    administrationPreparedAt: cleanNumber(plan?.meta?.administrationPreparedAt, 0, Number.MAX_SAFE_INTEGER),
    administrationPreparedBy: cleanText(plan?.meta?.administrationPreparedBy, 120),
    submittedAt: cleanNumber(plan?.meta?.submittedAt, 0, Number.MAX_SAFE_INTEGER),
    patientAcceptedAt: cleanNumber(plan?.meta?.patientAcceptedAt, 0, Number.MAX_SAFE_INTEGER),
    patientAcceptedBy: cleanText(plan?.meta?.patientAcceptedBy, 120),
    approvedAt: cleanNumber(plan?.meta?.approvedAt, 0, Number.MAX_SAFE_INTEGER),
    approvedBy: cleanText(plan?.meta?.approvedBy, 120),
    consentMethod: ['patient_link', 'in_clinic', 'admin_verified'].includes(plan?.meta?.consentMethod) ? plan.meta.consentMethod : '',
    consentEvidenceId: cleanText(plan?.meta?.consentEvidenceId, 80),
    consentVerifiedAt: cleanNumber(plan?.meta?.consentVerifiedAt, 0, Number.MAX_SAFE_INTEGER),
    consentVerifiedBy: cleanText(plan?.meta?.consentVerifiedBy, 120),
    consentVerificationNote: cleanText(plan?.meta?.consentVerificationNote, 500),
    consentPlanRevision: cleanNumber(plan?.meta?.consentPlanRevision, 0, 100_000),
    consentVersion: cleanNumber(plan?.meta?.consentVersion, 0, 100),
    lastPrintedAt: cleanNumber(plan?.meta?.lastPrintedAt, 0, Number.MAX_SAFE_INTEGER),
    // قرار المالك 2026-12-12: أول طباعة PDF/مشاركة واتساب/رابط توقيع — يُخفي «📤 بانتظار الإرسال للمريض» في صف المريض
    sharedWithPatientAt: cleanNumber(plan?.meta?.sharedWithPatientAt, 0, Number.MAX_SAFE_INTEGER),
    rejectedAt: cleanNumber(plan?.meta?.rejectedAt, 0, Number.MAX_SAFE_INTEGER),
    rejectedBy: cleanText(plan?.meta?.rejectedBy, 120),
    rejectionReason: cleanText(plan?.meta?.rejectionReason, 500),
    cancelledAt: cleanNumber(plan?.meta?.cancelledAt, 0, Number.MAX_SAFE_INTEGER),
    cancelledBy: cleanText(plan?.meta?.cancelledBy, 120),
    cancellationReason: cleanText(plan?.meta?.cancellationReason, 500),
    sourceType: ['payment_order', 'quick_plan'].includes(plan?.meta?.sourceType) ? plan.meta.sourceType : '',
    sourcePaymentRequestedAt: cleanNumber(plan?.meta?.sourcePaymentRequestedAt, 0, Number.MAX_SAFE_INTEGER),
    sourceQuickPlanId: cleanText(plan?.meta?.sourceQuickPlanId, 64),
    // Sync bookkeeping must survive editor saves, otherwise the bridge loses track (QA2 #22).
    ...(plan?.meta?.sourceType === 'quick_plan' ? {
      sourceQuickPlanRevision: Math.max(0, Math.min(1_000_000, Math.round(Number(plan?.meta?.sourceQuickPlanRevision || 0)))),
      sourceQuickPlanSyncHash: cleanHash(plan?.meta?.sourceQuickPlanSyncHash),
      sourceQuickPlanStructureHash: cleanHash(plan?.meta?.sourceQuickPlanStructureHash),
      sourceQuickPlanPreviousPlanHash: cleanHash(plan?.meta?.sourceQuickPlanPreviousPlanHash)
    } : {}),
    toothNumberingSystem: numberingSystem
  },
  clinic: {
    nameAr: cleanText(plan?.clinic?.nameAr, 100),
    nameEn: cleanText(plan?.clinic?.nameEn, 100),
    city: cleanText(plan?.clinic?.city, 80),
    address: cleanText(plan?.clinic?.address, 180),
    phone: cleanText(plan?.clinic?.phone, 30)
  },
  patient: {
    fullName: cleanText(plan?.patient?.fullName, 120),
    fileNo: cleanText(plan?.patient?.fileNo, 40),
    nationalId: cleanText(plan?.patient?.nationalId, 10),
    nationality: ['saudi', 'non-saudi'].includes(plan?.patient?.nationality) ? plan.patient.nationality : 'unknown',
    age: cleanNumber(plan?.patient?.age, 0, 120),
    mobile: cleanText(plan?.patient?.mobile, 20)
  },
  doctor: {
    name: cleanText(plan?.doctor?.name, 120),
    scfhsNo: cleanText(plan?.doctor?.scfhsNo, 60),
    specialty: cleanText(plan?.doctor?.specialty, 120),
    explainedBy: cleanText(plan?.doctor?.explainedBy, 120)
  },
  clinical: {
    diagnosis: cleanText(plan?.clinical?.diagnosis, 3000),
    radiographs: Array.isArray(plan?.clinical?.radiographs)
      ? plan.clinical.radiographs.map(value => cleanText(value, 120)).slice(0, 30)
      : cleanText(plan?.clinical?.radiographs, 1500),
    notes: cleanText(plan?.clinical?.notes, 2000)
  },
  phases: (Array.isArray(plan?.phases) ? plan.phases : []).slice(0, 12).map((phase, index) => cleanPhase(phase, index, numberingSystem)),
  alternatives: Array.isArray(plan?.alternatives)
    ? plan.alternatives.slice(0, 20).map(value => ({ option: cleanText(value?.option, 180), note: cleanText(value?.note, 300) }))
    : cleanText(plan?.alternatives, 2500),
  noTreatment: cleanText(plan?.noTreatment, 1800),
  risks: Array.isArray(plan?.risks) ? plan.risks.slice(0, 30).map(value => cleanText(value, 180)) : cleanText(plan?.risks, 2500),
  financial: {
    vatMode: ['unconfirmed', 'borne_by_state', 'standard_15', 'exempt'].includes(plan?.financial?.vatMode) ? plan.financial.vatMode : 'unconfirmed',
    vatConfirmed: Boolean(plan?.financial?.vatConfirmed),
    paymentPlan: (Array.isArray(plan?.financial?.paymentPlan) ? plan.financial.paymentPlan : []).slice(0, 20).map(value => ({
      label: cleanText(value?.label, 160),
      amount: cleanNumber(value?.amount)
    }))
  },
  consent: {
    photoConsent: Boolean(plan?.consent?.photoConsent),
    photoConsentRecorded: plan?.consent?.photoConsentRecorded === true || (Number(plan?.consent?.termsVersion || 0) >= 2 && Number(plan?.meta?.patientAcceptedAt || 0) > 0),
    photoConsentDefaultVersion: Math.max(0, Math.min(2, Number(plan?.consent?.photoConsentDefaultVersion || 0))),
    photoConsentAcceptedAt: cleanNumber(plan?.consent?.photoConsentAcceptedAt, 0, Number.MAX_SAFE_INTEGER),
    termsVersion: cleanNumber(plan?.consent?.termsVersion, 0, 100)
  },
  signatures: {
    patientSignature: cleanSignature(plan?.signatures?.patientSignature),
    signerName: cleanText(plan?.signatures?.signerName, 120),
    guardianRelation: cleanText(plan?.signatures?.guardianRelation, 80),
    doctorName: cleanText(plan?.signatures?.doctorName, 120),
    doctorSignedAt: cleanText(plan?.signatures?.doctorSignedAt, 80),
    witnessName: cleanText(plan?.signatures?.witnessName, 120),
    witnessSignedAt: cleanText(plan?.signatures?.witnessSignedAt, 80)
  }
  });
};


// QA6 P2: حالة الخطة السريعة المصدر تُرجَع مع GET (حقول مضافة فقط، للعرض وقفل الأزرار في الواجهة).
// المرجع هو الخطة السريعة نفسها (قراءة واحدة لخطط quick_plan فقط)، ثم مرآة الفهرس إن تعذرت.
// The source Quick Plan state is returned with GET (added fields only); never stored with the plan.
export async function sourceQuickPlanFields(record, requestClinicId, readState = readSourceQuickPlanState) {
  const meta = record?.plan?.meta || {};
  if (meta.sourceType !== 'quick_plan' || !meta.sourceQuickPlanId) return {};
  const owningClinic = validClinic(record?.clinicId) ? record.clinicId : requestClinicId;
  let status = await readState(owningClinic, meta.sourceQuickPlanId).catch(() => 'missing');
  if (status === 'missing' && meta.planNo) {
    const registry = await registryStore.get('registry/global', { type: 'json', consistency: 'strong' }).catch(() => null);
    const mirrored = Object.values(registry?.records || {}).find(entry => entry?.planNo === meta.planNo && entry?.clinicId === owningClinic);
    status = mirrored?.sourceDeleted === true ? 'deleted' : cleanText(mirrored?.sourceQuickPlanStatus, 30) || 'missing';
  }
  if (status === 'missing') return {};
  return { sourceQuickPlanStatus: cleanText(status, 30), sourceDeleted: status === 'deleted' };
}

const RETRY = Symbol('retry');
const PUT_ATTEMPTS = 4;
// One read-check-write attempt of PUT. Returns a Response, or RETRY when the numbered copy changed
// between this attempt's read and its write (QA3 R2, docs/CHECKPOINT-qa2-sync.md).
async function saveTreatmentPlan({ body, auth, clinicId, date, patientId, key }) {
  const existing = await store.get(key, { type: 'json', consistency: 'strong' });
  const plan = cleanPlan(body.plan);
  if (auth.user?.role !== 'admin' && Number(plan.meta.administrationPreparedAt || 0) > 0) {
    return reply({ error: 'Administration preparation metadata requires administration access' }, 403);
  }
  if (body.createIfMissing === true) {
    const identityKeys = patientIdentityKeys(plan.patient);
    const identityRecords = existing
      ? []
      : await Promise.all(identityKeys.map(identity => store.get(permanentPlanKey(clinicId, identity), { type: 'json', consistency: 'strong' })));
    const existingPlan = existing || identityRecords
      .filter(Boolean)
      .sort((left, right) => Number(right.updatedAt || 0) - Number(left.updatedAt || 0))[0] || null;
    if (existingPlan?.plan) {
      return reply({
        ok: true,
        created: false,
        existing: true,
        plan: existingPlan.plan,
        revision: Number(existingPlan.revision || 0),
        updatedAt: Number(existingPlan.updatedAt || 0),
        carriedForward: !existing
      });
    }
  }
  const versionKey = plan.meta.planNo ? versionedPlanKey(clinicId, date, patientId, plan.meta.planNo) : '';
  const versionSnapshot = versionKey ? await store.getWithMetadata(versionKey, { type: 'json', consistency: 'strong' }) : null;
  const existingVersioned = versionSnapshot?.data || null;
  const existingForPlan = existingVersioned || (existing?.plan?.meta?.planNo === plan.meta.planNo ? existing : null);
  const storedMeta = existingForPlan?.plan?.meta || {};
  // A costed-plan editor opened before a newer Quick Plan synchronization must not overwrite it (QA2 race).
  if (storedMeta.sourceType === 'quick_plan' && Number(storedMeta.sourceQuickPlanRevision || 0) > Number(plan.meta.sourceQuickPlanRevision || 0)) {
    return reply({ error: 'This costed plan was updated from its Quick Plan after you opened it; reload before saving / حُدّثت هذه الخطة من الخطة السريعة بعد فتحها؛ أعد تحميل الصفحة قبل الحفظ حتى لا تضيع التحديثات.', code: 'QUICK_PLAN_UPDATED', sourceQuickPlanRevision: Number(storedMeta.sourceQuickPlanRevision || 0) }, 409);
  }
  // Administration approval is server-owned: copied from storage, never accepted from the client.
  // A content change by a non-admin re-opens it (S9 in docs/CHECKPOINT-qa2-sync.md).
  if (storedMeta.adminApprovalStatus) {
    const approval = adminApprovalFields(storedMeta);
    const contentChanged = JSON.stringify(plan.phases) !== JSON.stringify(cleanPlan(existingForPlan.plan).phases);
    if (approval.adminApprovalStatus === 'approved' && contentChanged && auth.user?.role !== 'admin') {
      Object.assign(approval, { adminApprovalStatus: 'pending', adminApprovedAt: 0, adminApprovedBy: '', adminApprovedByUserId: '', adminApprovalRequestedAt: Date.now() });
    }
    Object.assign(plan.meta, approval);
  }
  const previousStatus = String(existingForPlan?.plan?.meta?.status || '');
  const existingSignature = String(existingForPlan?.plan?.signatures?.patientSignature || '');
  const existingConsentEvidence = cleanText(existingForPlan?.plan?.meta?.consentEvidenceId, 80);
  const existingConsentMethod = cleanText(existingForPlan?.plan?.meta?.consentMethod, 40);
  const existingHasVerifiedConsent = Boolean(existingSignature)
    || (existingConsentMethod === 'admin_verified'
      && Boolean(existingConsentEvidence)
      && Number(existingForPlan?.plan?.meta?.consentVerifiedAt || 0) > 0);
  const preservesSignedConsent = plan.meta.status === 'approved_signed'
    && plan.signatures.patientSignature === existingSignature
    && Boolean(existingConsentEvidence)
    && plan.meta.consentEvidenceId === existingConsentEvidence
    && plan.meta.consentMethod === existingConsentMethod
    && Number(plan.meta.patientAcceptedAt || 0) === Number(existingForPlan?.plan?.meta?.patientAcceptedAt || 0);
  if (previousStatus === 'approved_signed' && existingHasVerifiedConsent && !preservesSignedConsent) {
    return reply({ error: 'الخطة الموقعة محمية ولا يمكن مسح توقيع المريض أو استبدال موافقته. أنشئ خطة أو ملحقًا جديدًا للتعديل.' }, 409);
  }
  // البنود المحتملة (من الخطة السريعة) يؤكدها التنسيق أو يحذفها قبل الإرسال أو الاعتماد — يُفرض هنا لا في الواجهة فقط
  const hasPendingItems = (plan.phases || []).some(phase => (phase?.items || []).some(item => item?.pendingConfirmation === true));
  if (hasPendingItems && ['submitted', 'approved', 'approved_signed'].includes(plan.meta.status) && plan.meta.status !== previousStatus) {
    return reply({ error: 'في الخطة بنود محتملة لم تُؤكَّد. أكّدها أو احذفها قبل الإرسال أو الاعتماد.', code: 'PENDING_ITEMS' }, 409);
  }
  if (plan.meta.status === 'patient_accepted' && previousStatus !== 'patient_accepted') {
    return reply({ error: 'Patient consent must be completed through the plan signature flow' }, 409);
  }
  // QA3 R1: a quick-plan costed plan is signed/approved only after administration approval (server-owned field).
  if (['approved', 'approved_signed'].includes(plan.meta.status) && plan.meta.status !== previousStatus
    && consentBlockedByAdminApproval({ ...storedMeta, adminApprovalStatus: plan.meta.adminApprovalStatus })) {
    return reply(adminApprovalRequiredBody({ adminApprovalStatus: plan.meta.adminApprovalStatus }), 409);
  }
  // QA4 Q2: a costed plan whose source Quick Plan was deleted is never signed/approved (one read, transition only).
  if (['approved', 'approved_signed'].includes(plan.meta.status) && plan.meta.status !== previousStatus
    && await sourceQuickPlanDeleted(clinicId, { ...storedMeta, sourceType: storedMeta.sourceType || plan.meta.sourceType, sourceQuickPlanId: storedMeta.sourceQuickPlanId || plan.meta.sourceQuickPlanId })) {
    return reply(sourceDeletedBody({ quickPlanStatus: 'deleted' }), 409);
  }
  if (['approved', 'approved_signed'].includes(plan.meta.status) && plan.meta.status !== previousStatus) {
    const hasDigitalSignatureEvidence = Boolean(plan.signatures?.patientSignature)
      && Boolean(plan.meta.consentEvidenceId)
      && ['patient_link', 'in_clinic'].includes(plan.meta.consentMethod);
    const hasAdministrationVerification = auth.user?.role === 'admin'
      && plan.meta.consentMethod === 'admin_verified'
      && Boolean(plan.meta.consentEvidenceId)
      && Number(plan.meta.consentVerifiedAt || 0) > 0
      && Boolean(plan.meta.consentVerifiedBy)
      && Boolean(plan.meta.consentVerificationNote)
      && Number(plan.meta.patientAcceptedAt || 0) > 0
      && Boolean(plan.meta.patientAcceptedBy)
      && Boolean(plan.signatures?.signerName);
    if (!hasDigitalSignatureEvidence && !hasAdministrationVerification) return reply({ error: 'Verified patient signature evidence is required' }, 409);
  }
  if (auth.user?.role !== 'admin' && !['draft', 'submitted', 'rejected'].includes(plan.meta.status)) {
    return reply({ error: 'Administration approval is required for this plan status' }, 403);
  }
  if (auth.user?.role !== 'admin' && ['approved', 'approved_signed', 'cancelled'].includes(existingForPlan?.plan?.meta?.status)) {
    return reply({ error: 'An approved plan can only be changed by administration' }, 403);
  }
  // Revision stays monotonic across the day pointer and the numbered copy (QA3 R2b).
  const revision = Math.max(Number(existing?.revision || 0), Number(existingVersioned?.revision || 0)) + 1;
  const record = { patientId, clinicId, date, plan, revision, updatedAt: Date.now(), updatedBy: String(auth.user?.displayName || auth.user?.username || '').slice(0, 120) };
  if (versionKey) {
    const write = await store.setJSON(versionKey, record, versionSnapshot?.etag ? { onlyIfMatch: versionSnapshot.etag } : { onlyIfNew: true });
    if (!write?.modified) return RETRY;
  }
  const preservation = existing?.plan?.meta?.planNo && existing.plan.meta.planNo !== plan.meta.planNo
    ? store.setJSON(versionedPlanKey(clinicId, date, patientId, existing.plan.meta.planNo), existing)
    : Promise.resolve();
  await writePlanPointer(store, key, record, { replaceOtherPlan: true });
  await preservation;
  const keys = patientIdentityKeys(plan.patient);
  await Promise.all(keys.map(identity => writePlanPointer(store, permanentPlanKey(clinicId, identity), record, { replaceOtherPlan: true })));
  return reply({ ok: true, revision: record.revision, updatedAt: record.updatedAt });
}

export default async request => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'GET' && !sameOriginRequest(request)) return reply({ error: 'Invalid request origin' }, 403);
  const auth = await requireUser(request);
  if (!auth.ok) return reply({ error: auth.error }, auth.status);

  const url = new URL(request.url);
  const patientId = url.searchParams.get('patientId') || '';
  const date = url.searchParams.get('date') || '';
  const clinicId = url.searchParams.get('clinic') || 'clinic-1';
  const requestedPlanNo = cleanText(url.searchParams.get('planNo'), 40);
  if (!validPatientId(patientId) || !validDate(date) || !validClinic(clinicId)) return reply({ error: 'Invalid treatment plan key' }, 400);
  if (!canAccessClinic(auth.user, clinicId)) return reply({ error: 'Clinic access denied' }, 403);

  const key = legacyPlanKey(clinicId, date, patientId);
  if (request.method === 'GET') {
    let record = requestedPlanNo
      ? await store.get(versionedPlanKey(clinicId, date, patientId, requestedPlanNo), { type: 'json', consistency: 'strong' })
      : await store.get(key, { type: 'json', consistency: 'strong' });
    if (requestedPlanNo && !record) {
      const legacy = await store.get(key, { type: 'json', consistency: 'strong' });
      if (legacy?.plan?.meta?.planNo === requestedPlanNo || !legacy?.plan?.meta?.planNo) record = legacy;
    }
    let carriedForward = false;
    const lookupPatient = {
      fileNo: url.searchParams.get('fileNo') || '',
      mobile: url.searchParams.get('mobile') || '',
      nationalId: url.searchParams.get('nationalId') || ''
    };
    const keys = patientIdentityKeys(lookupPatient);
    if (!record && !requestedPlanNo && keys.length) {
      const matches = await Promise.all(keys.map(identity => store.get(permanentPlanKey(clinicId, identity), { type: 'json', consistency: 'strong' })));
      record = matches.filter(Boolean).sort((left, right) => Number(right.updatedAt || 0) - Number(left.updatedAt || 0))[0] || null;
      carriedForward = Boolean(record);
    }
    if (!record && !requestedPlanNo && keys.length) {
      const registry = await registryStore.get('registry/global', { type: 'json', consistency: 'strong' }) || {};
      const planReference = keys
        .map(identity => registry.records?.[registry.aliases?.[identity]])
        .filter(Boolean)
        .sort((left, right) => Number(right.updatedAt || 0) - Number(left.updatedAt || 0))[0];
      if (planReference
        && validClinic(planReference.clinicId)
        && validPatientId(planReference.sourcePatientId)
        && validDate(planReference.sourceDate)
        && canAccessClinic(auth.user, planReference.clinicId)) {
        record = await store.get(
          legacyPlanKey(planReference.clinicId, planReference.sourceDate, planReference.sourcePatientId),
          { type: 'json', consistency: 'strong' }
        );
        carriedForward = Boolean(record);
      }
    }
    return record
      ? reply({ exists: true, ...record, carriedForward, appointment: { patientId, date, clinicId }, ...await sourceQuickPlanFields(record, clinicId) })
      : reply({ exists: false, plan: null, updatedAt: 0, carriedForward: false });
  }
  if (request.method === 'PUT') {
    let body;
    try { body = await request.json(); } catch { return reply({ error: 'Invalid JSON' }, 400); }
    if (!body?.plan || typeof body.plan !== 'object') return reply({ error: 'Invalid plan' }, 400);
    // QA3 R2: the numbered copy is written with onlyIfMatch on the etag that was read; a lost race
    // re-reads the latest copy and re-applies every guard and the server-owned approval fields.
    for (let attempt = 0; attempt < PUT_ATTEMPTS; attempt += 1) {
      const outcome = await saveTreatmentPlan({ body, auth, clinicId, date, patientId, key });
      if (outcome !== RETRY) return outcome;
    }
    return reply({ error: 'Another change was saved at the same moment; reload the plan / حُفظ تعديل آخر في اللحظة نفسها؛ أعد تحميل الخطة.', errorAr: 'حُفظ تعديل آخر في اللحظة نفسها؛ أعد تحميل الخطة.', code: 'CONCURRENT_UPDATE' }, 409);
  }
  return reply({ error: 'Method not allowed' }, 405);
};
