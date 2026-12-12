import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';
import { apiHeaders, canAccessClinic, requireUser, sameOriginRequest } from './lib/session.mjs';
import { isPlaceholderFileAlias, normalizePatientNationalId, normalizePatientPhone, patientIdentityKeys } from './lib/patient-identity.mjs';
import { hydrateTreatmentPlanRegistry } from './lib/treatment-plan-history.mjs';
import { lazyStore } from './lib/lazy-store.mjs';

const APPROVED_STATUSES = new Set(['approved_signed', 'approved', 'patient_accepted']);

const headers = apiHeaders('GET,POST,PUT,DELETE,OPTIONS');
const reply = (data, status = 200) => new Response(JSON.stringify(data), { status, headers });
const store = lazyStore({ name: 'clinic-treatment-plan-registry', consistency: 'strong' });
const planStore = lazyStore({ name: 'clinic-treatment-plans', consistency: 'strong' });
const hash = value => createHash('sha256').update(String(value)).digest('hex');
const validClinic = value => /^clinic-([1-9]|1[0-5])$/.test(value || '');
const cleanText = (value, max = 120) => String(value ?? '').trim().slice(0, max);
const validDate = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '');
const validPatientId = value => /^[a-zA-Z0-9._:-]{1,80}$/.test(value || '');
const legacyPlanKey = (clinicId, date, patientId) => `clinics/${clinicId}/days/${date}/patients/${hash(patientId)}`;
const permanentPlanKey = (clinicId, identity) => `clinics/${clinicId}/patients/${hash(identity)}`;
const versionedPlanKey = (clinicId, date, patientId, planNo) => `clinics/${clinicId}/versions/${hash(`${date}|${patientId}|${planNo}`)}`;
// QA4 Q1: administration approval and the mirrored source Quick Plan state belong to the server
// (approval endpoint + Quick Plan mirror). PUT never takes them from the client and always keeps
// the values of the latest stored record.
export const SERVER_OWNED_REGISTRY_FIELDS = Object.freeze(['adminApprovalStatus', 'adminApprovedAt', 'adminApprovedBy', 'adminApprovalRequestedAt', 'sourceQuickPlanStatus', 'sourceDeleted', 'sourceDeletedAt']);
const PUT_ATTEMPTS = 5;
const serverOwnedOf = record => Object.fromEntries(SERVER_OWNED_REGISTRY_FIELDS.filter(field => Object.hasOwn(record || {}, field)).map(field => [field, record[field]]));
const withoutServerOwned = record => Object.fromEntries(Object.entries(record).filter(([field]) => !SERVER_OWNED_REGISTRY_FIELDS.includes(field)));
const withoutPlaceholderAliases = aliases => Object.fromEntries(Object.entries(aliases || {}).filter(([alias]) => !isPlaceholderFileAlias(alias)));

export default async request => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'GET' && !sameOriginRequest(request)) return reply({ error: 'Invalid request origin' }, 403);
  const auth = await requireUser(request);
  if (!auth.ok) return reply({ error: auth.error }, auth.status);
  const user = auth.user;
  const url = new URL(request.url);
  const clinicId = url.searchParams.get('clinic') || 'clinic-1';
  if (!validClinic(clinicId)) return reply({ error: 'Invalid clinic' }, 400);
  if (!canAccessClinic(user, clinicId)) return reply({ error: 'Clinic access denied' }, 403);
  const key = 'registry/global';

  if (request.method === 'GET') {
    if (user.role !== 'admin') return reply({ error: 'Admin access required' }, 403);
    let data = await store.get(key, { type: 'json', consistency: 'strong' }) || {};
    if (url.searchParams.get('includeHistory') === '1') {
      data = await hydrateTreatmentPlanRegistry({ registryStore: store, planStore, current: data, clinicId });
    }
    return reply({
      clinicId,
      records: data?.records || {},
      aliases: withoutPlaceholderAliases(data?.aliases),
      revision: Number(data?.revision || 0),
      updatedAt: Number(data?.updatedAt || 0)
    });
  }

  if (request.method === 'POST') {
    let body;
    try { body = await request.json(); } catch { return reply({ error: 'Invalid JSON' }, 400); }
    const requestedKeys = [...new Set((Array.isArray(body?.keys) ? body.keys : [])
      .map(value => cleanText(value, 180))
      .filter(value => /^(file|phone|national):/.test(value) && !isPlaceholderFileAlias(value))
      .slice(0, 500))];
    if (!requestedKeys.length) return reply({ clinicId, records: {}, aliases: {}, revision: 0, updatedAt: 0 });
    const data = await store.get(key, { type: 'json', consistency: 'strong' }) || {};
    const records = {};
    const aliases = {};
    requestedKeys.forEach(alias => {
      const canonical = data.aliases?.[alias];
      if (!canonical || !data.records?.[canonical]) return;
      aliases[alias] = canonical;
      records[canonical] = data.records[canonical];
    });
    // The alias points to the most recently saved plan, which may be a newer
    // draft or addendum. Pricing needs the latest APPROVED plan, so return it too.
    const approvedAliases = {};
    const requested = new Set(requestedKeys);
    Object.entries(data.records || {})
      .filter(([, record]) => record?.clinicId === clinicId && APPROVED_STATUSES.has(record?.status) && record?.planNo)
      .sort(([, left], [, right]) => Number(right.approvedAt || right.consentVerifiedAt || right.updatedAt || 0) - Number(left.approvedAt || left.consentVerifiedAt || left.updatedAt || 0))
      .forEach(([canonical, record]) => patientIdentityKeys(record).forEach(alias => {
        if (!requested.has(alias) || approvedAliases[alias]) return;
        approvedAliases[alias] = canonical;
        records[canonical] = record;
      }));
    return reply({
      clinicId,
      records,
      aliases,
      approvedAliases,
      revision: Number(data.revision || 0),
      updatedAt: Number(data.updatedAt || 0)
    });
  }

  if (request.method === 'PUT') {
    let body;
    try { body = await request.json(); } catch { return reply({ error: 'Invalid JSON' }, 400); }
    const status = ['draft', 'submitted', 'patient_accepted', 'approved', 'approved_signed', 'rejected', 'cancelled'].includes(body?.status) ? body.status : '';
    if (!status) return reply({ error: 'Invalid status' }, 400);
    if (['patient_accepted', 'approved', 'approved_signed', 'rejected', 'cancelled'].includes(status) && user.role !== 'admin') return reply({ error: 'Admin access required' }, 403);
    if (user.role !== 'admin' && (body?.preparedByRole === 'administration' || Number(body?.administrationPreparedAt || 0) > 0)) return reply({ error: 'Administration preparation metadata requires administration access' }, 403);
    const keys = patientIdentityKeys(body?.patient);
    if (!keys.length) return reply({ error: 'Patient identity required' }, 400);

    // QA4 Q1: read with etag, write with onlyIfMatch; a lost race re-reads and rebuilds from the latest copy.
    for (let attempt = 0; attempt < PUT_ATTEMPTS; attempt += 1) {
      const snapshot = await store.getWithMetadata(key, { type: 'json', consistency: 'strong' });
      const outcome = buildRegistryPut({ body, user, clinicId, status, keys, current: snapshot?.data || {} });
      const write = await store.setJSON(key, outcome.result, snapshot?.etag ? { onlyIfMatch: snapshot.etag } : { onlyIfNew: true });
      if (write?.modified) return reply({ ok: true, record: outcome.record, revision: outcome.result.revision, updatedAt: outcome.result.updatedAt });
    }
    return reply({ error: 'Another change to the treatment-plan index was saved at the same moment; retry / حُفظ تعديل آخر على فهرس الخطط في اللحظة نفسها؛ أعد المحاولة.', errorAr: 'حُفظ تعديل آخر على فهرس الخطط في اللحظة نفسها؛ أعد المحاولة.', code: 'CONCURRENT_UPDATE' }, 409);
  }

  if (request.method === 'DELETE') {
    if (user.role !== 'admin') return reply({ error: 'Admin access required' }, 403);
    let body;
    try { body = await request.json(); } catch { return reply({ error: 'Invalid JSON' }, 400); }
    const canonical = cleanText(body?.canonical, 180);
    if (!canonical) return reply({ error: 'Treatment plan reference required' }, 400);
    const current = await store.get(key, { type: 'json', consistency: 'strong' }) || {};
    const record = current.records?.[canonical];
    if (!record) return reply({ error: 'Treatment plan not found' }, 404);
    if (!validClinic(record.clinicId) || !canAccessClinic(user, record.clinicId)) return reply({ error: 'Clinic access denied' }, 403);
    const records = { ...(current.records || {}) };
    const aliases = withoutPlaceholderAliases(current.aliases);
    const linkedAliases = Object.entries(aliases).filter(([, target]) => target === canonical).map(([alias]) => alias);
    delete records[canonical];
    const replacement = Object.entries(records)
      .filter(([, candidate]) => candidate?.clinicId === record.clinicId
        && patientIdentityKeys(candidate).some(alias => linkedAliases.includes(alias)))
      .sort(([, left], [, right]) => Number(right?.updatedAt || 0) - Number(left?.updatedAt || 0))[0]?.[0] || '';
    linkedAliases.forEach(alias => {
      if (replacement) aliases[alias] = replacement;
      else delete aliases[alias];
    });
    const deletions = [];
    if (validDate(record.sourceDate) && validPatientId(record.sourcePatientId)) {
      const legacyKey = legacyPlanKey(record.clinicId, record.sourceDate, record.sourcePatientId);
      const legacy = await planStore.get(legacyKey, { type: 'json', consistency: 'strong' }).catch(() => null);
      if (!record.planNo || legacy?.plan?.meta?.planNo === record.planNo) deletions.push(planStore.delete(legacyKey));
      if (record.planNo) deletions.push(planStore.delete(versionedPlanKey(record.clinicId, record.sourceDate, record.sourcePatientId, record.planNo)));
    }
    // Permanent identity blobs represent the latest plan for a patient. Delete one
    // only when it is still the exact plan being removed; never remove a newer
    // addendum while deleting an older historical record.
    const identityAliases = patientIdentityKeys(record);
    const permanentEntries = await Promise.all(identityAliases.map(async alias => ({
      alias,
      value: await planStore.get(permanentPlanKey(record.clinicId, alias), { type: 'json', consistency: 'strong' }).catch(() => null)
    })));
    permanentEntries.filter(({ value }) => value?.plan?.meta?.planNo === record.planNo
      && (!record.sourcePatientId || value.patientId === record.sourcePatientId)
      && (!record.sourceDate || value.date === record.sourceDate))
      .forEach(({ alias }) => deletions.push(planStore.delete(permanentPlanKey(record.clinicId, alias))));
    await Promise.allSettled(deletions);
    const result = { ...current, records, aliases, revision: Number(current.revision || 0) + 1, updatedAt: Date.now() };
    await store.setJSON(key, result);
    return reply({ ok: true, deleted: canonical, revision: result.revision, updatedAt: result.updatedAt });
  }

  return reply({ error: 'Method not allowed' }, 405);
};

// One attempt of PUT: builds the next registry from `current` (QA4 Q1).
function buildRegistryPut({ body, user, clinicId, status, keys, current }) {
  const records = current.records && typeof current.records === 'object' ? { ...current.records } : {};
  const aliases = withoutPlaceholderAliases(current.aliases && typeof current.aliases === 'object' ? current.aliases : {});
  const sourcePatientId = cleanText(body?.sourcePatientId, 100);
  const sourceDate = cleanText(body?.sourceDate, 10);
  const planNo = cleanText(body?.planNo, 40);
  const requestedCanonical = cleanText(body?.canonical, 180);
  const requestedRecord = requestedCanonical && records[requestedCanonical]?.clinicId === clinicId ? records[requestedCanonical] : null;
  const sameSourceRecord = candidate => candidate?.clinicId === clinicId
    && candidate?.sourcePatientId === sourcePatientId
    && candidate?.sourceDate === sourceDate;
  let canonical = requestedRecord ? requestedCanonical : '';
  if (!canonical && planNo) {
    canonical = Object.entries(records).find(([, candidate]) => candidate?.clinicId === clinicId
      && candidate?.planNo === planNo
      && (!sourcePatientId || !sourceDate || sameSourceRecord(candidate)))?.[0] || '';
  }
  if (!canonical && sourcePatientId && validDate(sourceDate)) {
    canonical = Object.entries(records).find(([, candidate]) => sameSourceRecord(candidate)
      && (!candidate?.planNo || !planNo || candidate.planNo === planNo))?.[0] || '';
  }
  if (!canonical) {
    const seed = `${clinicId}|${planNo}|${sourcePatientId}|${sourceDate}`;
    canonical = `plan:${hash(seed)}`;
    let suffix = 0;
    while (records[canonical]) {
      suffix += 1;
      canonical = `plan:${hash(`${seed}|${suffix}`)}`;
    }
  }
  const previous = records[canonical] || {};
  const now = Date.now();
  const record = {
    ...withoutServerOwned(previous),
    canonical,
    clinicId,
    fullName: cleanText(body.patient?.fullName ?? body.patient?.name, 120) || previous.fullName || '',
    fileNo: cleanText(body.patient?.fileNo ?? body.patient?.file, 40) || previous.fileNo || '',
    mobile: normalizePatientPhone(body.patient?.mobile ?? body.patient?.phone) || previous.mobile || '',
    nationalId: normalizePatientNationalId(body.patient?.nationalId) || previous.nationalId || '',
    status,
    rejectionReason: status === 'rejected' ? cleanText(body?.rejectionReason, 500) : '',
    cancellationReason: status === 'cancelled' ? cleanText(body?.cancellationReason, 500) : '',
    cancelledAt: status === 'cancelled' ? Number(body?.cancelledAt || previous.cancelledAt || now) : 0,
    cancelledBy: status === 'cancelled' ? cleanText(body?.cancelledBy || previous.cancelledBy || user.displayName || user.username, 120) : '',
    planNo: planNo || previous.planNo || '',
    parentPlanNo: cleanText(body?.parentPlanNo, 40) || previous.parentPlanNo || '',
    relation: body?.relation === 'addendum' || previous.relation === 'addendum' ? 'addendum' : 'standalone',
    sourceType: ['payment_order', 'quick_plan'].includes(body?.sourceType) ? body.sourceType : previous.sourceType || '',
    sourcePaymentRequestedAt: Math.max(0, Number(body?.sourcePaymentRequestedAt ?? previous.sourcePaymentRequestedAt ?? 0)),
    sourceQuickPlanId: cleanText(body?.sourceQuickPlanId, 64) || previous.sourceQuickPlanId || '',
    preparedByRole: ['administration', 'doctor'].includes(body?.preparedByRole) ? body.preparedByRole : previous.preparedByRole || '',
    administrationPreparedAt: Math.max(0, Number(body?.administrationPreparedAt ?? previous.administrationPreparedAt ?? 0)),
    administrationPreparedBy: cleanText(body?.administrationPreparedBy, 120) || previous.administrationPreparedBy || '',
    sourcePatientId: sourcePatientId || previous.sourcePatientId || '',
    sourceDate: sourceDate || previous.sourceDate || '',
    patientAcceptedAt: Number(body?.patientAcceptedAt ?? previous.patientAcceptedAt ?? 0),
    patientAcceptedBy: cleanText(body?.patientAcceptedBy, 120) || previous.patientAcceptedBy || '',
    approvedAt: Number(body?.approvedAt ?? previous.approvedAt ?? 0),
    approvedBy: cleanText(body?.approvedBy, 120) || previous.approvedBy || '',
    consentMethod: status === 'approved_signed' && ['patient_link', 'in_clinic', 'admin_verified'].includes(body?.consentMethod) ? body.consentMethod : '',
    consentEvidenceId: status === 'approved_signed' ? cleanText(body?.consentEvidenceId, 80) || previous.consentEvidenceId || '' : '',
    consentVerifiedAt: status === 'approved_signed' ? Math.max(0, Number(body?.consentVerifiedAt ?? previous.consentVerifiedAt ?? 0)) : 0,
    consentVerifiedBy: status === 'approved_signed' ? cleanText(body?.consentVerifiedBy, 120) || previous.consentVerifiedBy || '' : '',
    consentVerificationNote: status === 'approved_signed' ? cleanText(body?.consentVerificationNote, 500) || previous.consentVerificationNote || '' : '',
    photoConsent: typeof body?.photoConsent === 'boolean' ? body.photoConsent : previous.photoConsent === true,
    photoConsentRecorded: body?.photoConsentRecorded === true || previous.photoConsentRecorded === true,
    consentTermsVersion: Math.max(0, Number(body?.consentTermsVersion ?? previous.consentTermsVersion ?? 0)),
    lastPrintedAt: Math.max(0, Number(body?.lastPrintedAt ?? previous.lastPrintedAt ?? 0)),
    // لا يعود للصفر بعد تسجيله (أول إرسال للمريض)
    sharedWithPatientAt: Math.max(0, Number(previous.sharedWithPatientAt || 0), Number(body?.sharedWithPatientAt || 0)),
    createdAt: Number(previous.createdAt || now),
    updatedAt: now,
    updatedBy: cleanText(user.displayName || user.username, 120),
    // Server-owned (QA4 Q1): only ever the latest stored values, never the request body.
    ...serverOwnedOf(previous)
  };
  records[canonical] = record;
  keys.forEach(alias => { aliases[alias] = canonical; });
  const limitedKeys = Object.keys(records).sort((a, b) => Number(records[b]?.updatedAt || 0) - Number(records[a]?.updatedAt || 0)).slice(0, 10000);
  const limitedRecords = Object.fromEntries(limitedKeys.map(recordKey => [recordKey, records[recordKey]]));
  const allowed = new Set(limitedKeys);
  const limitedAliases = Object.fromEntries(Object.entries(aliases).filter(([, recordKey]) => allowed.has(recordKey)));
  const result = {
    ...current,
    records: limitedRecords,
    aliases: limitedAliases,
    revision: Number(current.revision || 0) + 1,
    updatedAt: now
  };
  return { record, result };
}
