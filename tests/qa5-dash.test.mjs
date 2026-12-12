// QA5 — صندوق الخطط المسعّرة، إعادة محاولة «مكتمل»، والأزرار العائمة. بيانات مصطنعة فقط.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const read = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
const between = (text, start, end) => { const a = text.indexOf(start), b = text.indexOf(end, a + 1); assert.ok(a >= 0 && b > a, `slice ${start}`); return text.slice(a, b); };
const [dash, ui, uiCss, ruleJs] = await Promise.all([read('dashboard.js'), read('ui-v2.js'), read('ui-v2.css'), read('costed-approval-rule.js')]);

const helpers = between(dash, 'function toLatinDigits(value){', '\n') + '\n'
  + between(dash, 'function normalizedPlanFile(value){', 'function planRegistryIdentityKeys(')
  + between(dash, 'async function refreshTreatmentPlanRegistry(force=false){', 'function patientIdentityRecordKey(')
  + between(dash, 'function costedPlanPendingApproval(record){', 'function costedApprovalBadgeText(');

const R = (canonical, planNo, fileNo, extra = {}) => ({ canonical, planNo, fileNo, clinicId: 'clinic-t', sourceType: 'quick_plan', status: 'draft', adminApprovalStatus: 'pending', updatedAt: 1, ...extra });
const QP = (id, mrn, canonical, planNo, extra = {}) => ({ id, clinicId: 'clinic-t', patientMrn: mrn, patientName: `مريض ${id}`, status: 'submitted', createdAt: 1, updatedAt: 1, costPlan: { planNo, patientId: `p-${id}`, date: '2026-12-12', clinicId: 'clinic-t', status: 'draft', registryCanonical: canonical }, ...extra });

// سجل خادم مصطنع بنفس قاعدة treatment-plan-registry.mjs: مفاتيح file|phone|national فقط، والاسم المستعار يشير لأحدث خطة
function sandbox({ registry, plans, patients = [] }) {
  const server = { registry, aliases: {}, requests: [] };
  const aliasOf = () => { const out = {}; Object.values(server.registry).forEach(r => { out[`file:${r.fileNo}`] = r.canonical }); return { ...out, ...server.aliases }; };
  const ctx = vm.createContext({
    String, Number, Boolean, Object, JSON, Set, Array, Date, Promise, Error, RegExp, console, URLSearchParams, lang: 'ar',
    authReady: true, patients, ACTIVE_CLINIC_ID: 'clinic-t', PLAN_REGISTRY_API: '/api/treatment-plan-registry',
    treatmentPlanRegistry: { records: {}, aliases: {}, revision: 0, updatedAt: 0, lastFetchedAt: 0 },
    treatmentPlanCenter: { records: {} },
    adminQuickPlans: { plans, removed: [], loaded: true, loading: false },
    adminQuickPlanActive: () => true,
    planRegistryIdentityKeys: p => p.file ? [`file:${p.file}`] : [],
    updateTreatmentPlanCenterTrigger() {}, renderOperationsCenter() {}, render() {}, renderCostedApprovalBox() {},
    request: async (url, options) => {
      const keys = JSON.parse(options.body).keys;
      assert.ok(keys.every(key => /^(file|phone|national):/.test(key)), 'only server-accepted key formats');
      server.requests.push(keys);
      const aliases = aliasOf(), records = {}, answered = {};
      keys.forEach(key => { const canonical = aliases[key]; if (canonical && server.registry[canonical]) { answered[key] = canonical; records[canonical] = structuredClone(server.registry[canonical]) } });
      return { ok: true, json: async () => ({ records, aliases: answered, approvedAliases: {}, revision: server.requests.length, updatedAt: 1 }) };
    }
  });
  vm.runInContext(ruleJs, ctx);
  vm.runInContext(helpers, ctx);
  return { ctx, server };
}
const shown = ctx => ctx.pendingCostedPlans().map(plan => plan.planNo);

test('QA5-1: لا تذبذب لخطة مريض خارج قائمة اليوم بعد اعتمادها (3 تحديثات للسجل)', async () => {
  const { ctx, server } = sandbox({
    registry: { c2: R('c2', 'TP-2', '700001') },
    plans: [QP('q2', '700001', 'c2', 'TP-2')]
  });
  await ctx.refreshTreatmentPlanRegistry(true);
  assert.deepEqual(shown(ctx), ['TP-2'], 'pending before approval');
  server.registry.c2 = R('c2', 'TP-2', '700001', { adminApprovalStatus: 'approved', patientConsentConfirmedAt: 5, updatedAt: 9 });
  const timeline = [];
  for (let i = 0; i < 3; i++) {
    await ctx.refreshTreatmentPlanRegistry(true);
    timeline.push(shown(ctx).length);
    assert.ok(server.requests.at(-1).includes('file:700001'), `refresh ${i + 1} still requests the approved plan key`);
  }
  assert.deepEqual(timeline, [0, 0, 0], 'stays hidden on every refresh after approval');
});

test('QA5-1b: دمج لا استبدال — إذا أشار مفتاح الملف لخطة أحدث يبقى سجل الخطة المعتمدة', async () => {
  const { ctx, server } = sandbox({
    registry: { c2: R('c2', 'TP-2', '700001', { adminApprovalStatus: 'approved', patientConsentConfirmedAt: 5 }) },
    plans: [QP('q2', '700001', 'c2', 'TP-2')]
  });
  await ctx.refreshTreatmentPlanRegistry(true);
  assert.deepEqual(shown(ctx), []);
  // خطة أحدث لنفس الملف: الخادم يجيب عن file:700001 بالمرجع c9 ولا يعيد c2
  server.registry = { c9: R('c9', 'TP-9', '700001', { status: 'draft', adminApprovalStatus: 'approved', patientConsentConfirmedAt: 5 }) };
  await ctx.refreshTreatmentPlanRegistry(true);
  assert.ok(ctx.treatmentPlanRegistry.records.c2, 'previous record kept');
  assert.deepEqual(shown(ctx), [], 'TP-2 does not fall back to the stale inbox copy');
  // لم يُجب الخادم عن المفتاح إطلاقًا (حُذفت): لا يُحتفظ بالسجل القديم
  server.registry = {};
  await ctx.refreshTreatmentPlanRegistry(true);
  assert.equal(ctx.treatmentPlanRegistry.records.c2, undefined);
});

test('QA5-2 (مبسّط 2026-12-12): عند الفتح لا تظهر خطة مصدرها محذوف، وpending_review تظهر (لا خطوة للطبيب)، وطلب سجل واحد عند ظهور مفاتيح جديدة', async () => {
  const { ctx, server } = sandbox({
    registry: { c1: R('c1', 'TP-1', '900001'), c3: R('c3', 'TP-3', '700003', { sourceDeleted: true }), c4: R('c4', 'TP-4', '700004', { sourceQuickPlanStatus: 'pending_review' }) },
    plans: [QP('q1', '900001', 'c1', 'TP-1'), QP('q3', '700003', 'c3', 'TP-3'), QP('q4', '700004', 'c4', 'TP-4', { status: 'pending_review' })],
    patients: [{ file: '900001' }]
  });
  // أول طلب للسجل قبل تحميل الوارد (مفاتيح مرضى اليوم فقط)
  ctx.adminQuickPlans.plans = [];
  await ctx.refreshTreatmentPlanRegistry(true);
  ctx.adminQuickPlans.plans = [QP('q1', '900001', 'c1', 'TP-1'), QP('q3', '700003', 'c3', 'TP-3'), QP('q4', '700004', 'c4', 'TP-4', { status: 'pending_review' })];
  // وصل الوارد: q3 وq4 لا تظهران قبل أن يجيب الخادم عن مفتاحيهما
  assert.deepEqual(shown(ctx), ['TP-1']);
  const before = server.requests.length;
  assert.equal(ctx.requestRegistryForNewCostedKeys(), true, 'one request for the new keys');
  assert.equal(ctx.requestRegistryForNewCostedKeys(), false, 'not repeated for the same missing keys (no polling)');
  await new Promise(resolve => setTimeout(resolve, 0));
  assert.equal(server.requests.length, before + 1);
  assert.deepEqual(shown(ctx), ['TP-1', 'TP-4'], 'sourceDeleted excluded once its record arrives; pending_review is approvable');
  assert.equal(ctx.requestRegistryForNewCostedKeys(), false, 'no request when nothing is missing');
  // الإشعار فقط لخطة وصل سجلها
  assert.deepEqual(ctx.pendingCostedPlans().map(plan => plan.recordKnown), [true, true]);
  const box = between(dash, 'function renderCostedApprovalBox(){', 'function canHandlePayments(');
  assert.match(box, /const fresh=plans\.filter\(plan=>plan\.recordKnown&&!seen\.includes\(plan\.planNo\)\);/);
  // الاستدعاء فقط بعد نجاح تحميل الوارد، وبلا مؤقتات (ليس استطلاعًا)
  const inbox = between(dash, 'async function refreshAdminQuickPlanInbox(', 'function stopAdminQuickPlanInbox(');
  assert.match(inbox, /adminQuickPlans\.error='';adminQuickPlans\.loaded=true;\n\s*requestRegistryForNewCostedKeys\(\);/);
  const trigger = between(dash, 'function requestRegistryForNewCostedKeys(){', 'function costedApprovalBadgeText(');
  assert.doesNotMatch(trigger, /setTimeout|setInterval/);
  assert.equal((dash.match(/requestRegistryForNewCostedKeys\(\)/g) || []).length, 2, 'defined once, called once');
});

test('QA5-2b: رد طلب سجل أقدم يصل متأخرًا لا يستبدل الأحدث', async () => {
  const { ctx } = sandbox({ registry: { c1: R('c1', 'TP-1', '900001') }, plans: [QP('q1', '900001', 'c1', 'TP-1')] });
  let release;const gate = new Promise(resolve => { release = resolve });
  const realRequest = ctx.request;
  ctx.request = async (...args) => { const response = await realRequest(...args); await gate; return response };
  const older = ctx.refreshTreatmentPlanRegistry(true);
  ctx.request = realRequest;
  await ctx.refreshTreatmentPlanRegistry(true);
  const latest = ctx.treatmentPlanRegistry;
  release();
  assert.equal(await older, false);
  assert.equal(ctx.treatmentPlanRegistry, latest);
});

test('QA5-3: خطة برقم ملف صفري تبقى في الوارد وتُستبعد من الصندوق (الخادم لا يقبل المرجع مفتاحًا)', async () => {
  const server = await read('netlify/functions/treatment-plan-registry.mjs');
  assert.match(server, /\.filter\(value => \/\^\(file\|phone\|national\):\/\.test\(value\)/, 'POST accepts only file|phone|national keys');
  const { ctx } = sandbox({ registry: { c5: R('c5', 'TP-5', '0') }, plans: [QP('q5', '0', 'c5', 'TP-5'), QP('q6', '', 'c6', 'TP-6')] });
  await ctx.refreshTreatmentPlanRegistry(true);
  assert.deepEqual(shown(ctx), []);
  assert.deepEqual([...ctx.pendingCostedPlanRegistryKeys()], []);
  assert.equal(ctx.costedInboxPlans().length, 2, 'still listed in the quick plan inbox source');
  const inboxRender = between(dash, 'function renderAdminQuickPlanInbox(', 'function scheduleAdminQuickPlanInbox(');
  assert.doesNotMatch(inboxRender, /pendingCostedPlans\(/, 'inbox list is independent of the approval box');
});

function completionSandbox(pushImpl) {
  const ctx = vm.createContext({ Date, Number, Promise, setTimeout, selectedDate: '2026-12-12', sync: { dirty: true, pushing: false, pulling: false, blockedCode: '', conflictRetryAt: 0, acceptedDate: '', acceptedVersion: 0 }, puts: [] });
  vm.runInContext(between(dash, 'function completionStateSynced(version,date=selectedDate){', '\n') + '\n' + between(dash, 'async function saveCompletionState(version){', 'function completionSyncRetryBox('), ctx);
  ctx.pushState = async () => { ctx.puts.push(Date.now()); return pushImpl(ctx) };
  return ctx;
}
const conflict = ctx => { ctx.sync.conflictRetryAt = Date.now() + 600; return false };

test('QA5-4: «مكتمل» — محاولة PUT واحدة لكل ضغطة، وتحترم conflictRetryAt', async () => {
  const ctx = completionSandbox(conflict);
  // التأكيد: 409 ← محاولة واحدة فقط (كانت 4 خلال 0.1ث)
  assert.equal(await ctx.saveCompletionState(5), false);
  assert.equal(ctx.puts.length, 1);
  // «أعد المحاولة الآن» أثناء التأخير: لا PUT قبل انقضائه، ثم محاولة واحدة
  const clickedAt = Date.now();
  assert.equal(await ctx.saveCompletionState(5), false);
  assert.equal(ctx.puts.length, 2);
  assert.ok(ctx.puts[1] - clickedAt >= 450, 'waited for the conflict backoff before sending');
  // تأخير أبعد من مهلة الانتظار: لا إرسال إطلاقًا، والدورة التلقائية تتولاه
  ctx.sync.conflictRetryAt = Date.now() + 30000;
  assert.equal(await ctx.saveCompletionState(5), false);
  assert.equal(ctx.puts.length, 2);
});

test('QA5-4b: قبول الخادم في المحاولة الوحيدة أو في دورة تلقائية جارية = محفوظ', async () => {
  const ok = completionSandbox(ctx => { ctx.sync.acceptedDate = '2026-12-12'; ctx.sync.acceptedVersion = 5; ctx.sync.dirty = false; return true });
  assert.equal(await ok.saveCompletionState(5), true);
  assert.equal(ok.puts.length, 1);
  const busy = completionSandbox(() => assert.fail('no second PUT while one is in flight'));
  busy.sync.pushing = true;
  setTimeout(() => { busy.sync.pushing = false; busy.sync.acceptedDate = '2026-12-12'; busy.sync.acceptedVersion = 6; busy.sync.dirty = false }, 250);
  assert.equal(await busy.saveCompletionState(5), true);
  assert.equal(busy.puts.length, 0);
});

test('QA5-5: زر اسم المريض — منطقة نقر 44px عرضًا وارتفاعًا', () => {
  assert.match(uiCss, /body\.ui-v2 \.v2-root \.v2-pt-name\{display:inline-flex;align-items:center;min-height:44px/);
  assert.match(uiCss, /body\.ui-v2 \.v2-root \.v2-pt-name\{min-width:44px\}/);
});

test('QA5-6: الأزرار العائمة لا تغطي أزرار النوافذ والصفوف', () => {
  assert.match(uiCss, /body:has\(\.modal\.open\) :is\(\.yahya-assistant-root,#yahyaAssistantBtn,\.floating-lab-btn,\.theme-toggle\),body\.bc-dialog-open :is\(\.yahya-assistant-root,#yahyaAssistantBtn,\.floating-lab-btn,\.theme-toggle\)\{display:none!important\}/);
  assert.match(uiCss, /\.yahya-assistant-fab\.v2-fab-dodge,body \.theme-toggle\.v2-fab-dodge\{opacity:0!important;visibility:hidden!important;pointer-events:none!important/);
  const dodge = ui.slice(ui.indexOf('/* QA5: الأزرار العائمة'));
  assert.ok(dodge.length > 100);
  assert.match(dodge, /body\.classList\.toggle\('bc-dialog-open'/);
  assert.match(dodge, /el\.classList\.toggle\('v2-fab-dodge',mobile&&!open&&covered\(el\)\)/);
  assert.doesNotMatch(dodge, /fetch\(|request\(|setInterval/, 'layout check only — no network, no polling');
});

test('QA5-4c: مؤقت الحفظ بعد التعديل لا يرسل PUT فوريًا أثناء تأخير 409', () => {
  const mark = between(dash, 'function markDirty(){', 'async function request(');
  assert.match(mark, /if\(!\(Number\(sync\.conflictRetryAt\|\|0\)>Date\.now\(\)\)\)await pushState\(\);\n\s*scheduleAutomaticSync\(syncConflictDelay\(/);
});
