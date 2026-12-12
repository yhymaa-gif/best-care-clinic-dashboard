// QA3 — shared harness for server tests (not a test file itself).
// Runs the real Netlify handlers against an in-memory Blobs store with etag / onlyIfMatch /
// onlyIfNew semantics, plus a `globalThis.__QA3_BEFORE_SET` hook that lets a test inject
// another request between a handler's read and its write. All users, patients and prices are fictional.
import { register } from 'node:module';
import { createHash, createHmac, randomBytes } from 'node:crypto';

const MOCK = `
const STORES = globalThis.__QA3_BLOBS ||= new Map();
let counter = 0;
const tick = () => new Promise(resolve => setImmediate(resolve));
function makeStore(name) {
  const values = new Map(), etags = new Map();
  return {
    name, values, etags,
    async list({ prefix = '' } = {}) { await tick(); return { blobs: [...values.keys()].filter(key => key.startsWith(prefix)).map(key => ({ key, etag: etags.get(key) })) }; },
    async get(key) { await tick(); return values.has(key) ? structuredClone(values.get(key)) : null; },
    async getMetadata(key) { await tick(); return values.has(key) ? { etag: etags.get(key) } : null; },
    async getWithMetadata(key) { await tick(); return values.has(key) ? { data: structuredClone(values.get(key)), etag: etags.get(key) } : null; },
    async setJSON(key, value, options = {}) {
      await tick();
      const hook = globalThis.__QA3_BEFORE_SET;
      if (hook) await hook({ store: name, key, value, options });
      if (options.onlyIfNew && values.has(key)) return { modified: false };
      if (options.onlyIfMatch && etags.get(key) !== options.onlyIfMatch) return { modified: false };
      values.set(key, structuredClone(value)); etags.set(key, 'etag-' + (++counter));
      return { modified: true, etag: etags.get(key) };
    },
    async delete(key) { await tick(); values.delete(key); etags.delete(key); }
  };
}
export function getStore(options) {
  const name = typeof options === 'string' ? options : options?.name;
  if (!STORES.has(name)) STORES.set(name, makeStore(name));
  return STORES.get(name);
}
`;
register(`data:text/javascript,${encodeURIComponent(`
export async function resolve(specifier, context, next) {
  if (specifier === '@netlify/blobs') return { url: ${JSON.stringify(`data:text/javascript,${encodeURIComponent(MOCK)}`)}, shortCircuit: true };
  return next(specifier, context);
}`)}`);

process.env.AUTH_ENABLED = 'true';
process.env.AUTH_SESSION_SECRET = 'qa3-test-only-not-a-secret-0123456789abcdef';
process.env.APP_ORIGIN = 'https://qa3.local';

export const { getStore } = await import('@netlify/blobs');
export const quickPlans = (await import('../netlify/functions/quick-treatment-plans.mjs')).default;
export const quickPlansModule = await import('../netlify/functions/quick-treatment-plans.mjs');
export const treatmentPlan = (await import('../netlify/functions/treatment-plan.mjs')).default;
export const adminApproval = (await import('../netlify/functions/treatment-plan-admin-approval.mjs')).default;
export const adminApprovalModule = await import('../netlify/functions/treatment-plan-admin-approval.mjs');
export const consent = (await import('../netlify/functions/treatment-plan-consent.mjs')).default;
export const { DEFAULT_CATALOG_ITEMS } = await import('../netlify/functions/treatment-catalog.mjs');

const sha = value => createHash('sha256').update(String(value)).digest('hex');
export const USERS = {
  nurse: { username: 'qa3-nurse', displayName: 'ممرضة تجريبية', role: 'clinic', clinicId: 'clinic-1', jobTitle: 'nurse' },
  doctor: { username: 'qa3-doctor', displayName: 'د. طبيب تجريبي', role: 'clinic', clinicId: 'clinic-1' },
  admin: { username: 'qa3-admin', displayName: 'إدارة تجريبية', role: 'admin' }
};
const tokens = {};
export const PRICED = DEFAULT_CATALOG_ITEMS.map(item => ({ ...item, beforePrice: 500, afterPrice: 400 }));
export const PATIENTS = Array.from({ length: 6 }, (_, index) => `90000${index + 1}`);

export async function seed() {
  globalThis.__QA3_BLOBS.clear();
  globalThis.__QA3_BEFORE_SET = null;
  const sessions = getStore({ name: 'clinic-dashboard-auth-sessions' });
  for (const [who, user] of Object.entries(USERS)) {
    const raw = randomBytes(16).toString('hex'); tokens[who] = raw;
    await sessions.setJSON(`sessions/${sha(raw)}`, { user, tokenSignature: createHmac('sha256', process.env.AUTH_SESSION_SECRET).update(raw).digest('hex'), lastSeenAt: Date.now(), expiresAt: Date.now() + 864e5 });
    await getStore({ name: 'clinic-dashboard-auth-users' }).setJSON(`users/${user.username}`, user);
  }
  await getStore({ name: 'clinic-dashboard-config' }).setJSON('clinics', { clinics: [{ id: 'clinic-1', doctorName: USERS.doctor.displayName }] });
  const records = {}, aliases = {};
  PATIENTS.forEach((mrn, index) => {
    records[`qa3-p${index + 1}`] = { fullName: `مريض تجريبي ${index + 1}`, fileNo: mrn, mobile: `05000000${String(index + 1).padStart(2, '0')}`, latestClinicId: 'clinic-1', clinicIds: ['clinic-1'] };
    aliases[`file:${mrn}`] = `qa3-p${index + 1}`;
  });
  await getStore({ name: 'clinic-patient-directory' }).setJSON('registry/global', { records, aliases, revision: 1, updatedAt: 1 });
  await getStore({ name: 'clinic-treatment-catalog' }).setJSON('catalog/clinic-1', { items: PRICED });
}

export async function call(fn, who, method, path, body) {
  const headers = { origin: 'https://qa3.local', 'content-type': 'application/json', ...(who ? { cookie: `bc_session=${tokens[who]}` } : {}) };
  const response = await fn(new Request(`https://qa3.local${path}`, { method, headers, ...(body ? { body: JSON.stringify(body) } : {}) }));
  return { status: response.status, data: await response.json() };
}
export const qp = (who, method, body, qs = '') => call(quickPlans, who, method, `/api/quick-treatment-plans${qs}`, body);
export const item = (toothNumber, procedureId) => ({ toothNumber, procedureId, matchState: 'exact', originalInput: `${procedureId} ${toothNumber}` });
export async function submit({ mrn = PATIENTS[0], items = [item('16', 'root-canal')], optionalItems, key = randomBytes(8).toString('hex'), who = 'nurse', extra = {} } = {}) {
  return qp(who, 'POST', {
    clinicId: 'clinic-1', patientMrn: mrn, patientName: 'x', patientAge: 40, treatingDentist: USERS.doctor.displayName,
    numberingSystem: 'fdi', originalInput: items.map(entry => entry.originalInput).join('\n') || 'x', items,
    ...(optionalItems ? { optionalItems } : {}), examinationConfirmed: true, discussionConfirmed: false, idempotencyKey: `qa3-${key}`, ...extra
  });
}
export const update = (who, plan, items, extra = {}) => qp(who, 'PATCH', { clinicId: 'clinic-1', id: plan.id, expectedRevision: plan.revision, action: 'update', items, ...extra });
export const quickAction = (who, plan, action) => qp(who, 'PATCH', { clinicId: 'clinic-1', id: plan.id, expectedRevision: plan.revision, action });
export const planStore = () => getStore({ name: 'clinic-treatment-plans' });
export const registry = async () => getStore({ name: 'clinic-treatment-plan-registry' }).get('registry/global');
export function versionRecord(planNo) {
  return [...planStore().values.entries()].find(([key, value]) => key.includes('/versions/') && value.plan.meta.planNo === planNo)?.[1];
}
export const costQuery = costPlan => `?${new URLSearchParams({ patientId: costPlan.patientId, date: costPlan.date, planNo: costPlan.planNo, clinic: costPlan.clinicId })}`;
export async function editorLoad(costPlan, who = 'admin') { return (await call(treatmentPlan, who, 'GET', `/api/treatment-plan${costQuery(costPlan)}`)).data; }
export async function editorSave(costPlan, plan, who = 'admin') { return call(treatmentPlan, who, 'PUT', `/api/treatment-plan${costQuery(costPlan)}`, { plan }); }
export const scopeOf = costPlan => ({ clinicId: 'clinic-1', patientId: costPlan.patientId, date: costPlan.date, planNo: costPlan.planNo });
export const adminPost = (who, costPlan, body) => call(adminApproval, who, 'POST', '/api/treatment-plan-admin-approval', { ...scopeOf(costPlan), ...body });
export const adminList = (who = 'admin') => call(adminApproval, who, 'GET', '/api/treatment-plan-admin-approval?clinic=clinic-1');
export const allItems = plan => plan.phases.flatMap(phase => phase.items);

// Submit a Quick Plan and have the treating dentist approve it (owner flow step 2).
export async function submitAndApprove(options = {}) {
  const created = await submit(options);
  if (created.status !== 201) throw new Error(`submit failed ${created.status} ${JSON.stringify(created.data)}`);
  const approved = await quickAction('doctor', created.data.plan, 'approve');
  if (approved.status !== 200) throw new Error(`approve failed ${approved.status} ${JSON.stringify(approved.data)}`);
  return approved.data.plan;
}
