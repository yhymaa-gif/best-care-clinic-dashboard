import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';
import { apiHeaders, canAccessClinic, requireUser, sameOriginRequest } from './lib/session.mjs';
import { getPatientDirectory } from './lib/patient-directory.mjs';
import { normalizePatientFile } from './lib/patient-identity.mjs';
import { ensureQuickPlanCostDraft, synchronizeQuickPlanCostDraft, riyadhDate, mirrorQuickPlanState, versionedPlanKey } from './lib/quick-plan-cost-bridge.mjs';
import { normalizeToothOrScope, countQuickEntries, generateTreatmentPlanText, generateClinicalNote, generatePatientFileSummary, generateWhatsAppText, DRAFT_NOTICE } from '../../quick-plan-core.js';
import { DEFAULT_CATALOG_ITEMS, normalizeCatalogItems } from './treatment-catalog.mjs';

const headers = apiHeaders('GET,POST,PATCH,OPTIONS');
const reply = (data, status = 200) => new Response(JSON.stringify(data), { status, headers });
const store = () => getStore({ name: 'clinic-quick-treatment-plans', consistency: 'strong' });
const catalogStore = () => getStore({ name: 'clinic-treatment-catalog', consistency: 'strong' });
const validClinic = value => /^clinic-([1-9]|1[0-5])$/.test(value || '');
const clean = (value, max = 120) => String(value ?? '').trim().slice(0, max);
const sha = value => createHash('sha256').update(String(value)).digest('hex');
const planKey = (clinicId, id) => `clinics/${clinicId}/plans/${id}`;
// One pending submission per patient/clinic/day (QA2 #24). Kept outside the plans/ prefix so lists and pulse ignore it.
const patientDayKey = (clinicId, patientMrn, date) => `clinics/${clinicId}/patient-day/${sha(patientMrn)}/${date}`;
const MESSAGES = Object.freeze({
  revisionConflict: ['Revision conflict', 'تعارض في النسخة: عدّل شخص آخر هذه الخطة بعد فتحها. أعد التحميل أو طبّق تعديلاتك على الأحدث.'],
  concurrent: ['Concurrent update conflict', 'تعارض متزامن: حُفظت نسخة أخرى في اللحظة نفسها. أعد التحميل أو طبّق تعديلاتك على الأحدث.'],
  deletedKey: ['Submission was deleted; idempotency key cannot be reused', 'حُذف هذا الإرسال؛ لا يمكن إعادة استخدام مفتاح الإرسال نفسه. ابدأ خطة جديدة.'],
  differentKey: ['Idempotency key already used for a different submission', 'مفتاح الإرسال مستخدم لإرسال مختلف. حدّث الصفحة وأعد الإرسال.'],
  concurrentSubmit: ['Concurrent submission conflict', 'تعارض في إرسالين متزامنين. حدّث الصفحة وتحقق من قائمة المراجعة.'],
  duplicateDay: ['A Quick Plan was already submitted for this patient today; open the first plan instead of creating a second costed plan', 'أُرسلت خطة سريعة لهذا المريض اليوم؛ افتح الخطة الأولى من الرابط بدل إنشاء خطة مسعّرة ثانية.']
});
const bilingual = ([en, ar]) => `${en} / ${ar}`;
const fields = ['chiefComplaint', 'diagnosis', 'clinicalFindings', 'radiographicFindings', 'clinicalNotes', 'specialConsiderations'];
const actorName = user => clean(user?.displayName || user?.username, 100);
const actorId = user => clean(user?.username, 100);
const normalizedName = value => clean(value, 120).replace(/\s+/g, ' ').toLocaleLowerCase();
const isVerifiedTreatingDentist = (user, storedAccount, clinicConfig, clinicId) => {
  const clinic = (Array.isArray(clinicConfig?.clinics) ? clinicConfig.clinics : []).find(item => item?.id === clinicId);
  return Boolean(user?.role === 'clinic' && user?.clinicId === clinicId
    && storedAccount?.role === 'clinic' && storedAccount?.clinicId === clinicId
    && storedAccount?.username === user.username
    && normalizedName(storedAccount?.displayName) === normalizedName(user.displayName)
    && normalizedName(clinic?.doctorName)
    && normalizedName(storedAccount?.displayName) === normalizedName(clinic.doctorName));
};
// A nurse account assigned to the same clinic may also approve (owner decision,
// 2026-12-10). The approver's name and user id are recorded on the plan.
const isVerifiedClinicNurse = (user, storedAccount, clinicId) => Boolean(user?.role === 'clinic' && user?.clinicId === clinicId
  && storedAccount?.role === 'clinic' && storedAccount?.clinicId === clinicId
  && storedAccount?.username === user.username && storedAccount?.jobTitle === 'nurse' && !storedAccount?.disabled);
async function verifyTreatingDentist(user, clinicId) {
  if (user?.role !== 'clinic' || user?.clinicId !== clinicId || !user?.username) return false;
  const [account, config] = await Promise.all([
    getStore({ name: 'clinic-dashboard-auth-users', consistency: 'strong' }).get(`users/${user.username}`, { type: 'json', consistency: 'strong' }),
    getStore({ name: 'clinic-dashboard-config', consistency: 'strong' }).get('clinics', { type: 'json', consistency: 'strong' })
  ]);
  return isVerifiedTreatingDentist(user, account, config, clinicId) || isVerifiedClinicNurse(user, account, clinicId);
}

async function loadCatalog(clinicId) {
  const record = await catalogStore().get(`catalog/${clinicId}`, { type: 'json', consistency: 'strong' });
  return Array.isArray(record?.items) && record.items.length ? normalizeCatalogItems(record.items) : DEFAULT_CATALOG_ITEMS;
}

// Maximum procedures in one Quick Plan (QA3 R7). Exported so clients and tests share the same limit;
// every TOO_MANY_ITEMS reply also carries it in `limit`.
export const MAX_QUICK_PLAN_ITEMS = 60;
const ITEM_MESSAGES = Object.freeze({
  none: ['At least one procedure is required', 'أضف إجراءً واحدًا على الأقل إلى الخطة.'],
  tooMany: [`Too many procedures: a Quick Plan holds at most ${MAX_QUICK_PLAN_ITEMS}`, `عدد الإجراءات أكبر من الحد: الخطة السريعة تتسع لـ ${MAX_QUICK_PLAN_ITEMS} إجراءً كحد أقصى. قسّمها أو احذف المكرر.`],
  invalid: ['Invalid tooth or procedure; resolve all entries before submission', 'سن أو إجراء غير صالح؛ عالج كل البنود قبل الإرسال.']
});
// QA4 Q4: possible (optional) items — one limit and one refusal for POST and PATCH (no silent truncation).
export const MAX_QUICK_PLAN_OPTIONAL_ITEMS = 20;
const OPTIONAL_LIMIT_MESSAGE = [`Too many possible items: a Quick Plan holds at most ${MAX_QUICK_PLAN_OPTIONAL_ITEMS}`, `عدد البنود المحتملة أكبر من الحد: الخطة السريعة تتسع لـ ${MAX_QUICK_PLAN_OPTIONAL_ITEMS} بندًا محتملًا كحد أقصى.`];
const tooManyOptionalItems = () => ({ error: bilingual(OPTIONAL_LIMIT_MESSAGE), errorAr: OPTIONAL_LIMIT_MESSAGE[1], code: 'TOO_MANY_OPTIONAL_ITEMS', limit: MAX_QUICK_PLAN_OPTIONAL_ITEMS });
const tooManyItems = () => ({ error: bilingual(ITEM_MESSAGES.tooMany), errorAr: ITEM_MESSAGES.tooMany[1], code: 'TOO_MANY_ITEMS', limit: MAX_QUICK_PLAN_ITEMS });
// Legacy English text stays first in `error` (existing callers match on it); code/errorAr are additive.
const itemErrorBody = result => Object.fromEntries(Object.entries({ error: result.error, errorAr: result.errorAr, code: result.code, limit: result.limit }).filter(([, value]) => value !== undefined));

function validateItems(source, catalog, numberingSystem) {
  if (!Array.isArray(source) || !source.length) return { error: ITEM_MESSAGES.none[0], errorAr: ITEM_MESSAGES.none[1], code: 'NO_ITEMS' };
  if (source.length > MAX_QUICK_PLAN_ITEMS) return tooManyItems();
  const byId = new Map((catalog || []).filter(item => item?.status !== 'inactive' && item?.active !== false).map(item => [item.id, item]));
  const items = [];
  for (const input of source) {
    const item = byId.get(clean(input?.procedureId, 50));
    const toothNumber = normalizeToothOrScope(input?.toothNumber, numberingSystem, item?.id);
    if (!toothNumber || !item) return { error: ITEM_MESSAGES.invalid[0], errorAr: ITEM_MESSAGES.invalid[1], code: 'INVALID_ITEM' };
    items.push({
      toothNumber,
      procedureId: item.id,
      procedureCode: clean(item.code || item.id, 50),
      officialName: clean(item.name, 120),
      officialNameEn: clean(item.nameEn, 120),
      category: clean(item.category, 40),
      originalInput: clean(input?.originalInput, 200),
      matchState: ['exact', 'possible', 'manual'].includes(input?.matchState) ? input.matchState : 'manual'
    });
  }
  return { items };
}

// QA3 R8: possible items that exist only for an implant on the same tooth (catalog ids; the
// client offers them only after 'implant-surgery', see quick-plan-visuals.js). The server drops
// them when no surgical implant remains on that tooth, even if the client did not send optionalItems.
const IMPLANT_DEPENDENT_OPTIONALS = new Set(['bone-graft', 'sinus-lift']);
export function pruneOrphanOptionalItems(items, optionalItems) {
  const implantTeeth = new Set((items || []).filter(entry => entry?.procedureId === 'implant-surgery').map(entry => String(entry.toothNumber)));
  return (optionalItems || []).filter(entry => !IMPLANT_DEPENDENT_OPTIONALS.has(entry?.procedureId)
    || !/^\d{1,2}$/.test(String(entry?.toothNumber || '')) || implantTeeth.has(String(entry.toothNumber)));
}

async function resolvePatient(patientMrn, clinicId) {
  const directory = await getPatientDirectory();
  const canonical = directory.aliases?.[`file:${patientMrn}`];
  const patient = canonical ? directory.records?.[canonical] : null;
  const scoped = patient && (patient.latestClinicId === clinicId || patient.clinicIds?.includes(clinicId));
  return scoped ? { canonical, patient } : null;
}

async function linkCostedTreatmentPlan({ blobStore, key, quickPlan, catalog, patientRecord, user, ensureCostDraft = ensureQuickPlanCostDraft }) {
  // A retry may have read this submission before an admin hid it.
  const before = await blobStore.get(key, { type: 'json', consistency: 'strong' });
  if (!before || before.deletedAt) return null;
  const costPlan = await ensureCostDraft({ quickPlan: before, catalog, patientRecord, actor: actorName(user) });
  const snapshot = await blobStore.getWithMetadata(key, { type: 'json', consistency: 'strong' });
  const current = snapshot?.data;
  if (!current || !snapshot.etag) throw new Error('Quick-plan revision token unavailable');
  if (current.deletedAt) return null;
  if (current.costPlan?.planNo === costPlan.planNo && current.costPlan?.registryCanonical) return current;
  const now = Date.now();
  const linked = {
    ...current, costPlan, revision: Number(current.revision || 0) + 1, updatedAt: now,
    audit: [...(current.audit || []), { action: 'cost_plan_linked', at: now, by: actorName(user), userId: actorId(user), planNo: costPlan.planNo }]
  };
  const write = await blobStore.setJSON(key, linked, { onlyIfMatch: snapshot.etag });
  if (!write.modified) throw new Error('Concurrent quick-plan linkage conflict');
  return linked;
}

const clinicianData = body => Object.fromEntries(fields.map(key => [key, clean(body?.[key], 1000)]));
const outputLimits = { treatmentPlanText: 10000, clinicalNote: 10000, whatsappText: 4000 };
const cleanOutputOverrides = value => Object.fromEntries(Object.entries(outputLimits)
  .filter(([key]) => Object.hasOwn(value || {}, key))
  .map(([key, max]) => [key, clean(value[key], max).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')]));
const withDraftNotice = value => value.startsWith(DRAFT_NOTICE) ? value : `${DRAFT_NOTICE}\n\n${value}`;
const withoutDraftNotice = value => String(value || '').startsWith(DRAFT_NOTICE) ? String(value).slice(DRAFT_NOTICE.length).replace(/^\s+/, '') : String(value || '');
// After approval the share text carries no draft prefix and uses readable procedure names (QA2 #16).
const isApprovedPlan = plan => ['approved', 'completed'].includes(plan?.status);
const sourceDataChanged = (existing, nextItems, nextClinicianData) => JSON.stringify({
  items: (existing?.items || []).map(item => [item.toothNumber, item.procedureId]),
  clinicianData: existing?.clinicianData || {}
}) !== JSON.stringify({
  items: (nextItems || []).map(item => [item.toothNumber, item.procedureId]),
  clinicianData: nextClinicianData || {}
});
const generated = plan => ({
  treatmentPlanText: withDraftNotice(plan.outputOverrides?.treatmentPlanText || generateTreatmentPlanText(plan.items, plan.numberingSystem)),
  clinicalNote: withDraftNotice(plan.outputOverrides?.clinicalNote || generateClinicalNote(plan.items, plan.clinicianData, plan.numberingSystem, { name: plan.patientName, age: plan.patientAge, mrn: plan.patientMrn })),
  whatsappText: isApprovedPlan(plan)
    ? withoutDraftNotice(plan.outputOverrides?.whatsappText || generateWhatsAppText(plan.items, plan.numberingSystem, { approved: true }))
    : withDraftNotice(plan.outputOverrides?.whatsappText || generateWhatsAppText(plan.items, plan.numberingSystem)),
  patientFileSummaryAr: generatePatientFileSummary(plan.items, plan.numberingSystem, {
    name: plan.patientName, age: plan.patientAge, mrn: plan.patientMrn,
    examinationConfirmed: plan.documentationConfirmations?.examination === true,
    discussionConfirmed: plan.documentationConfirmations?.discussion === true
  }, 'ar'),
  patientFileSummaryEn: generatePatientFileSummary(plan.items, plan.numberingSystem, {
    name: plan.patientName, age: plan.patientAge, mrn: plan.patientMrn,
    examinationConfirmed: plan.documentationConfirmations?.examination === true,
    discussionConfirmed: plan.documentationConfirmations?.discussion === true
  }, 'en')
});

// A costed plan cancelled by administration frees the day for a new submission (QA3 R5).
async function linkedCostPlanCancelled(quickPlan) {
  const costPlan = quickPlan?.costPlan;
  if (!costPlan?.planNo || !costPlan?.clinicId || !costPlan?.date || !costPlan?.patientId) return false;
  const record = await getStore({ name: 'clinic-treatment-plans', consistency: 'strong' })
    .get(versionedPlanKey(costPlan.clinicId, costPlan.date, costPlan.patientId, costPlan.planNo), { type: 'json', consistency: 'strong' }).catch(() => null);
  return record?.plan?.meta?.status === 'cancelled';
}

// One submission per patient/clinic/day whatever its status (owner decision, QA3 R5): only a
// deleted Quick Plan or a cancelled costed plan frees the day. No override flag exists.
async function claimPatientDay({ blobStore, clinicId, patientMrn, id, now }) {
  const key = patientDayKey(clinicId, patientMrn, riyadhDate(now));
  const mine = { planId: id, claimedAt: now };
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const write = await blobStore.setJSON(key, mine, { onlyIfNew: true });
    if (write.modified) return { ok: true };
    const snapshot = await blobStore.getWithMetadata(key, { type: 'json', consistency: 'strong' });
    const holder = snapshot?.data;
    if (!holder) continue;
    if (holder.planId === id) return { ok: true };
    const other = await blobStore.get(planKey(clinicId, holder.planId), { type: 'json', consistency: 'strong' });
    // A claim whose plan was never written (crashed request) expires after one minute.
    const inFlight = !other && now - Number(holder.claimedAt || 0) < 60_000;
    const blocking = inFlight || Boolean(other && !other.deletedAt && !await linkedCostPlanCancelled(other));
    if (blocking) return { ok: false, existingPlanId: holder.planId, plan: other };
    const takeOver = await blobStore.setJSON(key, mine, { onlyIfMatch: snapshot.etag });
    if (takeOver.modified) return { ok: true };
  }
  return { ok: false, existingPlanId: '' };
}

// A warm instance remembers each plan with the etag it was read at. The strong listing gives every
// key's current etag, so a repeated list (the plan screens refresh it often) reads only plans that
// changed instead of every plan of the clinic.
const LIST_CACHE_LIMIT = 4000;
const listCache = new Map();
async function listPlans(clinicId, blobStore = store(), cache = null) {
  const entries = [];
  let cursor;
  for (let pageNo = 0; pageNo < 20; pageNo++) {
    const page = await blobStore.list({ prefix: `clinics/${clinicId}/plans/`, ...(cursor ? { cursor } : {}) });
    const blobs = Array.isArray(page?.blobs) ? page.blobs : [];
    entries.push(...blobs.filter(entry => entry?.key));
    const next = page?.cursor || page?.nextCursor || '';
    if (!next || next === cursor || !blobs.length) break;
    cursor = next;
  }
  const records = await Promise.all(entries.slice(0, 1000).map(async ({ key, etag }) => {
    const cached = cache && etag ? cache.get(key) : null;
    if (cached && cached.etag === etag) return structuredClone(cached.record);
    const record = await blobStore.get(key, { type: 'json', consistency: 'strong' }).catch(() => null);
    if (cache && etag && record) cache.set(key, { etag, record: structuredClone(record) });
    return record;
  }));
  if (cache) {
    const live = new Set(entries.map(entry => entry.key)), prefix = `clinics/${clinicId}/plans/`;
    for (const key of cache.keys()) if (key.startsWith(prefix) && !live.has(key)) cache.delete(key);
    while (cache.size > LIST_CACHE_LIMIT) cache.delete(cache.keys().next().value);
  }
  return records.filter(record => record && !record.deletedAt).sort((a, b) => b.updatedAt - a.updatedAt);
}

// Light per-MRN index kept in the same store (no new Blobs store): clinics/{c}/by-mrn/{sha(normalizedMrn)} → { ids, complete }.
// Written on creation (onlyIfNew / onlyIfMatch); a missing or incomplete index (plans created before it existed)
// falls back to ONE full scan, after which the index is marked complete so later lookups read only this patient's plans.
const mrnIndexKey = (clinicId, mrn) => `clinics/${clinicId}/by-mrn/${sha(mrn)}`;
const MAX_INDEXED_PLANS = 200;
async function addPlanToMrnIndex(blobStore, clinicId, mrn, id) {
  if (!mrn || !id) return false;
  const key = mrnIndexKey(clinicId, mrn);
  for (let attempt = 0; attempt < 10; attempt += 1) {
    if (attempt) await new Promise(resolve => setTimeout(resolve, Math.floor(Math.random() * 15 * attempt)));
    const snapshot = await blobStore.getWithMetadata(key, { type: 'json', consistency: 'strong' });
    const current = snapshot?.data;
    if (!current) {
      const created = await blobStore.setJSON(key, { mrn, ids: [id], complete: false, updatedAt: Date.now() }, { onlyIfNew: true });
      if (created?.modified) return true;
      continue;
    }
    if (Array.isArray(current.ids) && current.ids.includes(id)) return true;
    if (!snapshot.etag) return false;
    const next = { ...current, ids: [...new Set([...(Array.isArray(current.ids) ? current.ids : []), id])].slice(-MAX_INDEXED_PLANS), updatedAt: Date.now() };
    const write = await blobStore.setJSON(key, next, { onlyIfMatch: snapshot.etag });
    if (write?.modified) return true;
  }
  // Still contended: mark the index incomplete (unconditional) so the next lookup rescans — an id can never stay hidden.
  const latest = await blobStore.get(key, { type: 'json', consistency: 'strong' }).catch(() => null);
  await blobStore.setJSON(key, { mrn, ids: [...new Set([...(Array.isArray(latest?.ids) ? latest.ids : []), id])].slice(-MAX_INDEXED_PLANS), complete: false, updatedAt: Date.now() });
  return false;
}
// Plans of ONE patient (exact, non-zero normalized MRN — red line 6), newest first, deleted plans excluded.
export async function plansForMrn(clinicId, mrn, blobStore = store()) {
  if (!mrn) return [];
  const key = mrnIndexKey(clinicId, mrn);
  const snapshot = await blobStore.getWithMetadata(key, { type: 'json', consistency: 'strong' }).catch(() => null);
  const index = snapshot?.data;
  let ids = Array.isArray(index?.ids) ? index.ids.filter(id => /^[a-f0-9]{64}$/.test(String(id))) : [];
  if (!index?.complete) {
    const scanned = (await listPlans(clinicId, blobStore)).filter(plan => normalizePatientFile(plan.patientMrn) === mrn).map(plan => String(plan.id));
    ids = [...new Set([...ids, ...scanned])].slice(-MAX_INDEXED_PLANS);
    const value = { mrn, ids, complete: true, updatedAt: Date.now() };
    // A concurrent creation changes the etag: the write then loses and the next lookup scans again (never drops an id).
    await (index && snapshot?.etag ? blobStore.setJSON(key, value, { onlyIfMatch: snapshot.etag }) : index ? null : blobStore.setJSON(key, value, { onlyIfNew: true })).catch(() => null);
  }
  const records = await Promise.all(ids.map(id => blobStore.get(planKey(clinicId, id), { type: 'json', consistency: 'strong' }).catch(() => null)));
  return records.filter(plan => plan && !plan.deletedAt && normalizePatientFile(plan.patientMrn) === mrn)
    .sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
}

const canDeletePlan = (user, clinicId) => user?.role === 'admin' && canAccessClinic(user, clinicId);
const tombstonePlan = (existing, user, now) => ({
  ...existing,
  deletedAt: now,
  deletedBy: actorName(user),
  deletedByUserId: actorId(user),
  updatedAt: now,
  modifiedBy: actorName(user),
  revision: existing.revision + 1,
  audit: [...(existing.audit || []), {
    action: 'delete', at: now, by: actorName(user), userId: actorId(user), revision: existing.revision + 1
  }]
});
async function deletePlan({ blobStore, key, snapshot, user, clinicId, expectedRevision }) {
  if (!canDeletePlan(user, clinicId)) return reply({ error: 'Admin access required to delete' }, 403);
  const existing = snapshot?.data;
  if (!existing || existing.deletedAt) return reply({ error: 'Plan not found' }, 404);
  if (!snapshot.etag) return reply({ error: 'Revision token unavailable' }, 503);
  if (Number(expectedRevision) !== existing.revision) return reply({ error: 'Revision conflict', revision: existing.revision }, 409);
  const plan = tombstonePlan(existing, user, Date.now());
  const write = await blobStore.setJSON(key, plan, { onlyIfMatch: snapshot.etag });
  if (!write.modified) return reply({ error: 'Concurrent update conflict' }, 409);
  // QA3 R4: the linked costed plan leaves the administration queue (marked, never deleted or cancelled).
  await mirrorQuickPlanState(plan).catch(() => null);
  return reply({ ok: true, plan });
}

// Owner decision 2026-12-12: the nurse's submission counts as the dentist's approval and administration
// approval of the linked costed plan is the only gate. When administration approves, the source Quick
// Plan (still `pending_review` = submitted, editable) becomes `approved` with the same write rules as
// PATCH approve (etag + onlyIfMatch, revision +1, audit). Best effort: returns the plan state.
export async function approveQuickPlanByAdministration({ clinicId, id, user }, blobStore = store()) {
  if (!validClinic(clinicId) || !/^[a-f0-9]{64}$/.test(String(id || ''))) return { status: 'missing' };
  const key = planKey(clinicId, id);
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const snapshot = await blobStore.getWithMetadata(key, { type: 'json', consistency: 'strong' });
    const existing = snapshot?.data;
    if (!existing) return { status: 'missing' };
    if (existing.deletedAt) return { status: 'deleted' };
    if (existing.status !== 'pending_review') return { status: String(existing.status || ''), plan: existing };
    if (!snapshot.etag) return { status: 'pending_review' };
    const now = Date.now(), revision = Number(existing.revision || 0) + 1;
    const plan = {
      ...existing, status: 'approved', approvedBy: actorName(user), approvedByUserId: actorId(user), approvedAt: now, approvedVia: 'administration',
      revision, updatedAt: now, modifiedBy: actorName(user),
      audit: [...(existing.audit || []), { action: 'approve', via: 'administration', at: now, by: actorName(user), userId: actorId(user), revision }]
    };
    Object.assign(plan, generated(plan));
    const write = await blobStore.setJSON(key, plan, { onlyIfMatch: snapshot.etag });
    if (write?.modified) {
      await mirrorQuickPlanState(plan).catch(() => null);
      return { status: 'approved', plan, changed: true };
    }
  }
  return { status: 'pending_review', conflict: true };
}

export default async request => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (!['GET', 'POST', 'PATCH'].includes(request.method)) return reply({ error: 'Method not allowed' }, 405);
  if (request.method !== 'GET' && !sameOriginRequest(request)) return reply({ error: 'Invalid request origin' }, 403);
  const auth = await requireUser(request);
  if (!auth.ok) return reply({ error: auth.error }, auth.status);
  const user = auth.user;
  const url = new URL(request.url);
  let body = {};
  if (request.method !== 'GET') {
    try { body = await request.json(); } catch { return reply({ error: 'Invalid JSON' }, 400); }
  }
  const clinicId = clean(request.method === 'GET' ? url.searchParams.get('clinic') : body.clinicId, 30);
  if (!validClinic(clinicId)) return reply({ error: 'Invalid clinic' }, 400);
  if (!canAccessClinic(user, clinicId)) return reply({ error: 'Clinic access denied' }, 403);
  const blobStore = store();

  if (request.method === 'GET') {
    const id = clean(url.searchParams.get('id'), 64);
    if (id) {
      if (!/^[a-f0-9]{64}$/.test(id)) return reply({ error: 'Invalid plan ID' }, 400);
      const plan = await blobStore.get(planKey(clinicId, id), { type: 'json', consistency: 'strong' });
      return plan && !plan.deletedAt ? reply({ ok: true, plan }) : reply({ error: 'Plan not found' }, 404);
    }
    // ?mrn= returns this patient's plans only (exact normalized MRN; empty/zero → none) without reading every plan.
    if (url.searchParams.has('mrn')) {
      const mrn = normalizePatientFile(url.searchParams.get('mrn'));
      return reply({ ok: true, plans: mrn ? await plansForMrn(clinicId, mrn, blobStore) : [] });
    }
    return reply({ ok: true, plans: await listPlans(clinicId, blobStore, listCache) });
  }

  if (request.method === 'POST') {
    const patientMrn = normalizePatientFile(body.patientMrn);
    const idempotencyKey = clean(body.idempotencyKey, 100);
    const numberingSystem = ['universal', 'fdi'].includes(body.numberingSystem) ? body.numberingSystem : '';
    if (!patientMrn || !/^[a-zA-Z0-9._:-]{8,100}$/.test(idempotencyKey) || !numberingSystem) return reply({ error: 'MRN, idempotency key and numbering system required' }, 400);
    const patientRef = await resolvePatient(patientMrn, clinicId);
    if (!patientRef) return reply({ error: 'Patient MRN not found in clinic directory' }, 404);
    const catalog = await loadCatalog(clinicId);
    if (!catalog) return reply({ error: 'Procedure catalog unavailable' }, 503);
    const validated = validateItems(body.items, catalog, numberingSystem);
    if (validated.error) return reply(itemErrorBody(validated), 400);
    // Possible items (bone graft, sinus lift…) go to coordination for confirmation; they are not part of the confirmed plan.
    if (Array.isArray(body.optionalItems) && body.optionalItems.length > MAX_QUICK_PLAN_OPTIONAL_ITEMS) return reply(tooManyOptionalItems(), 400);
    const optionalSource = Array.isArray(body.optionalItems) ? body.optionalItems : [];
    const optional = optionalSource.length ? validateItems(optionalSource, catalog, numberingSystem) : { items: [] };
    if (optional.error) return reply(itemErrorBody(optional), 400);
    optional.items = pruneOrphanOptionalItems(validated.items, optional.items);
    if (String(body.originalInput ?? '').length > 6000) return reply({ error: 'Original entry is too long' }, 400);
    const originalInput = clean(body.originalInput, 6000);
    if (!originalInput) return reply({ error: 'Original dental assistant entry required / إدخال مساعدة الطبيب الأصلي مطلوب' }, 400);
    // QA4: the limit is on validated items; raw lines may also carry the (max 20) optional lines
    if (countQuickEntries(originalInput) > MAX_QUICK_PLAN_ITEMS + 20) return reply(tooManyItems(), 400);
    const fingerprint = sha(JSON.stringify([
      clinicId, patientMrn, numberingSystem, originalInput, validated.items,
      ...(optional.items.length ? [optional.items] : []),
      body.examinationConfirmed === true, body.discussionConfirmed === true
    ]));
    const id = sha(`${clinicId}|${actorId(user)}|${idempotencyKey}`);
    const key = planKey(clinicId, id);
    const current = await blobStore.get(key, { type: 'json', consistency: 'strong' });
    if (current) {
      if (current.deletedAt) return reply({ error: bilingual(MESSAGES.deletedKey), errorAr: MESSAGES.deletedKey[1], code: 'IDEMPOTENCY_DELETED' }, 409);
      if (current.submissionFingerprint !== fingerprint) return reply({ error: bilingual(MESSAGES.differentKey), errorAr: MESSAGES.differentKey[1], code: 'IDEMPOTENCY_MISMATCH' }, 409);
      try {
        const linked = await linkCostedTreatmentPlan({ blobStore, key, quickPlan: current, catalog, patientRecord: patientRef.patient, user });
        if (!linked) return reply({ error: bilingual(MESSAGES.deletedKey), errorAr: MESSAGES.deletedKey[1], code: 'IDEMPOTENCY_DELETED' }, 409);
        return reply({ ok: true, plan: linked, costPlan: linked.costPlan, duplicate: true });
      } catch (error) {
        return reply({ error: 'Quick plan saved; costed treatment plan linkage is pending. Retry submission.', retryable: true, planId: current.id, detail: clean(error?.message, 200) }, 503);
      }
    }
    const now = Date.now();
    const claim = await claimPatientDay({ blobStore, clinicId, patientMrn, id, now });
    if (!claim.ok) {
      const reviewUrl = `/quick-plan-review.html?${new URLSearchParams({ clinic: clinicId, id: claim.existingPlanId || '' })}`;
      return reply({ error: `${bilingual(MESSAGES.duplicateDay)} — ${reviewUrl}`, errorAr: MESSAGES.duplicateDay[1], code: 'DUPLICATE_SAME_DAY', existingPlanId: claim.existingPlanId || '', existingStatus: String(claim.plan?.status || ''), reviewUrl, costPlan: claim.plan?.costPlan || null }, 409);
    }
    const plan = {
      id, clinicId, patientMrn, patientId: patientRef.canonical,
      patientName: clean(patientRef.patient.authoritativeFullName || patientRef.patient.fullName || body.patientName, 120),
      patientAge: Math.max(0, Math.min(120, Math.round(Number(body.patientAge) || 0))),
      treatingDentist: clean(body.treatingDentist, 120),
      numberingSystem, originalInput, originalParsedItems: structuredClone(validated.items),
      items: validated.items, ...(optional.items.length ? { optionalItems: optional.items } : {}), clinicianData: {}, status: 'pending_review',
      documentationConfirmations: {
        examination: body.examinationConfirmed === true,
        discussion: body.discussionConfirmed === true
      },
      submittedBy: actorName(user), submittedByUserId: actorId(user), createdAt: now, updatedAt: now,
      modifiedBy: actorName(user), approvedBy: '', approvedAt: 0, revision: 1,
      submissionFingerprint: fingerprint,
      audit: [{
        action: 'submitted', at: now, by: actorName(user), userId: actorId(user),
        documentationConfirmations: {
          examination: body.examinationConfirmed === true,
          discussion: body.discussionConfirmed === true
        }
      }]
    };
    Object.assign(plan, generated(plan));
    const write = await blobStore.setJSON(key, plan, { onlyIfNew: true });
    if (write.modified) {
      // Best effort: a failed index write only means the next ?mrn= lookup falls back to a scan.
      await addPlanToMrnIndex(blobStore, clinicId, patientMrn, id).catch(() => false);
      try {
        const linked = await linkCostedTreatmentPlan({ blobStore, key, quickPlan: plan, catalog, patientRecord: patientRef.patient, user });
        if (!linked) return reply({ error: bilingual(MESSAGES.deletedKey), errorAr: MESSAGES.deletedKey[1], code: 'IDEMPOTENCY_DELETED' }, 409);
        return reply({ ok: true, plan: linked, costPlan: linked.costPlan }, 201);
      } catch (error) {
        return reply({ error: 'Quick plan saved; costed treatment plan linkage is pending. Retry submission.', retryable: true, planId: plan.id, detail: clean(error?.message, 200) }, 503);
      }
    }
    const winner = await blobStore.get(key, { type: 'json', consistency: 'strong' });
    if (winner?.deletedAt) return reply({ error: bilingual(MESSAGES.deletedKey), errorAr: MESSAGES.deletedKey[1], code: 'IDEMPOTENCY_DELETED' }, 409);
    if (winner?.submissionFingerprint !== fingerprint) return reply({ error: bilingual(MESSAGES.concurrentSubmit), errorAr: MESSAGES.concurrentSubmit[1], code: 'IDEMPOTENCY_CONFLICT' }, 409);
    try {
      const linked = await linkCostedTreatmentPlan({ blobStore, key, quickPlan: winner, catalog, patientRecord: patientRef.patient, user });
      if (!linked) return reply({ error: bilingual(MESSAGES.deletedKey), errorAr: MESSAGES.deletedKey[1], code: 'IDEMPOTENCY_DELETED' }, 409);
      return reply({ ok: true, plan: linked, costPlan: linked.costPlan, duplicate: true });
    } catch (error) {
      return reply({ error: 'Quick plan saved; costed treatment plan linkage is pending. Retry submission.', retryable: true, planId: winner.id, detail: clean(error?.message, 200) }, 503);
    }
  }

  const id = clean(body.id, 64);
  if (!/^[a-f0-9]{64}$/.test(id)) return reply({ error: 'Invalid plan ID' }, 400);
  const key = planKey(clinicId, id);
  const snapshot = await blobStore.getWithMetadata(key, { type: 'json', consistency: 'strong' });
  const existing = snapshot?.data;
  if (!existing || existing.deletedAt) return reply({ error: 'Plan not found' }, 404);
  const action = body.action;
  if (!['update', 'approve', 'complete', 'delete'].includes(action)) return reply({ error: 'Invalid action' }, 400);
  if (action === 'delete') return deletePlan({ blobStore, key, snapshot, user, clinicId, expectedRevision: body.expectedRevision });
  if (!snapshot.etag) return reply({ error: 'Revision token unavailable' }, 503);
  if (Number(body.expectedRevision) !== existing.revision) return reply({ error: MESSAGES.revisionConflict[0], errorAr: MESSAGES.revisionConflict[1], code: 'REVISION_CONFLICT', revision: existing.revision, latestRevision: existing.revision }, 409);
  if (action === 'approve' && !await verifyTreatingDentist(user, clinicId)) return reply({ error: 'Verified treating dentist or clinic dental assistant account required for approval / يلزم حساب طبيب العيادة أو مساعدة الطبيب المسجلة على العيادة' }, 403);
  if (action === 'complete' && user.role !== 'admin') return reply({ error: 'Admin access required to complete' }, 403);
  // طلب المالك 2026-12-13: الخطة المعتمدة قابلة للتعديل (مثل تعديل إجراء)؛ التعديل يعيدها «مرسلة ومعتمدة للتسعير» مع سجل تدقيق.
  // المكتملة أو الملغاة لا تُعدَّل.
  if (action === 'update' && !['pending_review', 'approved'].includes(existing.status)) return reply({ error: 'Completed plans cannot be edited / لا يمكن تعديل خطة مكتملة' }, 409);
  if (action === 'update' && body.clinicianData && user.role !== 'clinic') return reply({ error: 'Clinical note fields require a clinic clinician account' }, 403);
  if (action === 'update' && body.outputOverrides && user.role !== 'clinic') return reply({ error: 'Output editing requires a clinic clinician account' }, 403);
  if (action === 'approve' && existing.status !== 'pending_review') return reply({ error: 'Plan is not pending review' }, 409);
  if (action === 'complete' && existing.status !== 'approved') return reply({ error: 'Plan is not approved' }, 409);
  const now = Date.now();
  let linkedContentChanged = false;
  const plan = { ...existing, revision: existing.revision + 1, updatedAt: now, modifiedBy: actorName(user), audit: [...(existing.audit || [])] };
  if (action === 'update') {
    if (existing.status === 'approved') {
      plan.status = 'pending_review';
      plan.audit.push({ action: 'reopened_for_edit', at: now, by: actorName(user), userId: actorId(user), previousStatus: 'approved', previousRevision: existing.revision });
    }
    const catalog = await loadCatalog(clinicId);
    if (!catalog) return reply({ error: 'Procedure catalog unavailable' }, 503);
    const validated = validateItems(body.items, catalog, existing.numberingSystem);
    if (validated.error) return reply(itemErrorBody(validated), 400);
    const before = existing.items.map(item => ({ toothNumber: item.toothNumber, procedureId: item.procedureId }));
    const after = validated.items.map(item => ({ toothNumber: item.toothNumber, procedureId: item.procedureId }));
    // optionalItems (possible items) are accepted on update (QA2 #23). Omitted → unchanged (legacy callers).
    let nextOptional = Array.isArray(existing.optionalItems) ? existing.optionalItems : [];
    if (Object.hasOwn(body, 'optionalItems')) {
      if (!Array.isArray(body.optionalItems)) return reply({ error: 'Invalid optional items / البنود المحتملة غير صالحة' }, 400);
      if (body.optionalItems.length > MAX_QUICK_PLAN_OPTIONAL_ITEMS) return reply(tooManyOptionalItems(), 400);
      const optional = body.optionalItems.length ? validateItems(body.optionalItems, catalog, existing.numberingSystem) : { items: [] };
      if (optional.error) return reply(itemErrorBody(optional), 400);
      nextOptional = optional.items;
    }
    nextOptional = pruneOrphanOptionalItems(validated.items, nextOptional);
    const optionalKey = list => JSON.stringify((list || []).map(item => [item.toothNumber, item.procedureId]));
    const optionalChanged = optionalKey(existing.optionalItems) !== optionalKey(nextOptional);
    const nextClinicianData = body.clinicianData ? clinicianData(body.clinicianData) : (existing.clinicianData || {});
    const sourcesChanged = sourceDataChanged(existing, validated.items, nextClinicianData);
    const requestedConfirmations = body.documentationConfirmations && typeof body.documentationConfirmations === 'object' ? body.documentationConfirmations : {};
    const nextConfirmations = {
      examination: Object.hasOwn(requestedConfirmations, 'examination') ? requestedConfirmations.examination === true : existing.documentationConfirmations?.examination === true,
      discussion: Object.hasOwn(requestedConfirmations, 'discussion') ? requestedConfirmations.discussion === true : existing.documentationConfirmations?.discussion === true
    };
    if (sourcesChanged && !Object.hasOwn(requestedConfirmations, 'discussion')) nextConfirmations.discussion = false;
    if (sourcesChanged && existing.documentationConfirmations?.discussion === true && nextConfirmations.discussion === false) {
      plan.audit.push({ action: 'discussion_confirmation_invalidated_after_plan_change', at: now, by: actorName(user), userId: actorId(user), previousRevision: existing.revision });
    }
    if (JSON.stringify(nextConfirmations) !== JSON.stringify(existing.documentationConfirmations || {})) {
      plan.audit.push({ action: 'documentation_confirmations_updated', at: now, by: actorName(user), userId: actorId(user), confirmations: nextConfirmations });
    }
    linkedContentChanged = sourcesChanged || optionalChanged || JSON.stringify(nextConfirmations) !== JSON.stringify(existing.documentationConfirmations || {});
    if (optionalChanged) {
      plan.audit.push({ action: 'optional_items_updated', at: now, by: actorName(user), userId: actorId(user), before: (existing.optionalItems || []).map(item => ({ toothNumber: item.toothNumber, procedureId: item.procedureId })), after: nextOptional.map(item => ({ toothNumber: item.toothNumber, procedureId: item.procedureId })) });
      if (nextOptional.length) plan.optionalItems = nextOptional; else delete plan.optionalItems;
    }
    if (JSON.stringify(before) !== JSON.stringify(after)) plan.audit.push({ action: 'items_corrected', at: now, by: actorName(user), userId: actorId(user), before, after });
    plan.items = validated.items;
    plan.clinicianData = nextClinicianData;
    plan.documentationConfirmations = nextConfirmations;
    if (sourcesChanged) {
      delete plan.outputOverrides;
      plan.audit.push({ action: 'outputs_regenerated_after_source_change', at: now, by: actorName(user), userId: actorId(user) });
    } else if (body.outputOverrides && typeof body.outputOverrides === 'object') {
      plan.outputOverrides = { ...(existing.outputOverrides || {}), ...cleanOutputOverrides(body.outputOverrides) };
      plan.audit.push({ action: 'output_edited', at: now, by: actorName(user), userId: actorId(user), fields: Object.keys(body.outputOverrides).filter(key => key in outputLimits) });
    }
  } else if (action === 'approve') {
    plan.status = 'approved';
    plan.approvedBy = actorName(user);
    plan.approvedByUserId = actorId(user);
    plan.approvedAt = now;
  } else plan.status = 'completed';
  plan.audit.push({ action, at: now, by: actorName(user), userId: actorId(user), revision: plan.revision });
  Object.assign(plan, generated(plan));
  const write = await blobStore.setJSON(key, plan, { onlyIfMatch: snapshot.etag });
  if (!write.modified) return reply({ error: MESSAGES.concurrent[0], errorAr: MESSAGES.concurrent[1], code: 'REVISION_CONFLICT' }, 409);
  // QA3 R3: the administration queue learns that the dentist approved (or completed) the Quick Plan.
  if (action === 'approve' || action === 'complete') await mirrorQuickPlanState(plan).catch(() => null);
  if (action === 'update' && linkedContentChanged) {
    try {
      const patientRef = await resolvePatient(existing.patientMrn, clinicId);
      if (!patientRef) throw new Error('Patient record unavailable for linked plan synchronization');
      const catalog = await loadCatalog(clinicId);
      await synchronizeQuickPlanCostDraft({ quickPlan: plan, previousQuickPlan: existing, catalog, patientRecord: patientRef.patient, user, actor: actorName(user) });
    } catch (error) {
      const latest = await blobStore.getWithMetadata(key, { type: 'json', consistency: 'strong' }).catch(() => null);
      if (latest?.etag && latest.data?.revision === plan.revision) await blobStore.setJSON(key, existing, { onlyIfMatch: latest.etag }).catch(() => null);
      return reply({ error: clean(error?.message || 'Linked costed plan synchronization failed / تعذرت مزامنة الخطة المسعّرة المرتبطة', 400), costPlanConflict: true, code: 'COST_PLAN_CONFLICT' }, 409);
    }
  }
  return reply({ ok: true, plan });
};

export const __test = { mrnIndexKey, addPlanToMrnIndex, plansForMrn, MAX_QUICK_PLAN_ITEMS, pruneOrphanOptionalItems, claimPatientDay, patientDayKey, MESSAGES, validateItems, clinicianData, generated, cleanOutputOverrides, sourceDataChanged, isVerifiedTreatingDentist, isVerifiedClinicNurse, canDeletePlan, tombstonePlan, deletePlan, listPlans, linkCostedTreatmentPlan };
