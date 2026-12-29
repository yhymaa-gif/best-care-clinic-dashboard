// QA3 — الداشبورد وشاشة «مكتمل» وصفحة المراجعة والخطة المسعّرة. بيانات مصطنعة فقط.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const read = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
const between = (text, start, end) => { const a = text.indexOf(start), b = text.indexOf(end, a + 1); assert.ok(a >= 0 && b > a, `slice ${start}`); return text.slice(a, b); };
const [dash, ui, uiCss, reviewJs, reviewCss, planJs, planHtml, centerJs, shareJs, templatesSrc, buildPy, indexHtml] = await Promise.all([
  read('dashboard.js'), read('ui-v2.js'), read('ui-v2.css'), read('quick-plan-review.js'), read('quick-plan-review.css'),
  read('treatment-plan.js'), read('treatment-plan.html'), read('treatment-plans.js'), read('quick-plan-share-image.js'),
  read('ui-v2-templates.js'), read('tools/build-ui-v2-templates.py'), read('index.html')
]);
const T = JSON.parse(templatesSrc.slice(templatesSrc.indexOf('(') + 1, templatesSrc.lastIndexOf(')')));

test('QA3-1: لوحة المعمل تُبنى بعد استعادة الاختيار المحفوظ في «مكتمل»', () => {
  const open = between(ui, '  async function loadContext(patientId,mode,choiceLabel,choice){', '\n  /* سطر حالة فوق الشاشة');
  const restore = open.indexOf('lines:kept.lines'), lab = open.indexOf('renderLab();', restore);
  assert.ok(restore > 0 && lab > restore, 'renderLab() runs after the kept selection is restored');
});

test('QA3-2: صندوق الخطط المسعّرة يتحدث مع render() وتحديث السجل دون طلبات جديدة', () => {
  const render = between(dash, 'function render(){', 'function v2PatientSnapshot(');
  assert.match(render, /if\(VIEW_MODE==='admin'\)renderCostedApprovalBox\(\);/);
  const refresh = between(dash, 'async function refreshTreatmentPlanRegistry(force=false){', 'function registryContentChanged(');
  assert.match(refresh, /if\(!changed&&!force\)\{renderCostedApprovalBox\(\);return true\}/);
  assert.equal((refresh.match(/request\(/g) || []).length, 1, 'still a single registry request');
  // السجل الأحدث (المركز أو السجل الدوري) يحسم الحالة
  const code = between(dash, 'function costedPlanRecordFor(costPlan){', 'function pendingCostedPlans(');
  const ctx = vm.createContext({ Number, String, treatmentPlanCenter: { records: { c1: { status: 'draft', updatedAt: 1 } } }, treatmentPlanRegistry: { records: { c1: { status: 'approved_signed', updatedAt: 5 } } } });
  vm.runInContext(code, ctx);
  assert.equal(ctx.costedPlanRecordFor({ registryCanonical: 'c1' }).status, 'approved_signed');
  ctx.treatmentPlanCenter.records.c1.updatedAt = 9;
  assert.equal(ctx.costedPlanRecordFor({ registryCanonical: 'c1' }).status, 'draft');
});

test('QA3-3: مفاتيح الخطط المسعّرة المعلّقة تُضاف لطلب السجل نفسه برقم ملف غير صفري فقط', () => {
  const refresh = between(dash, 'async function refreshTreatmentPlanRegistry(force=false){', 'function registryContentChanged(');
  assert.match(refresh, /const keys=\[\.\.\.new Set\(\[\.\.\.patients\.flatMap\(planRegistryIdentityKeys\),\.\.\.pendingCostedPlanRegistryKeys\(\)\]\)\]\.slice\(0,500\);/);
  const helpers = between(dash, 'function toLatinDigits(value){', '\n') + '\n' + between(dash, 'function normalizedPlanFile(value){', 'function planRegistryIdentityKeys(') + between(dash, 'function pendingCostedPlanRegistryKeys(){', 'function costedApprovalBadgeText(');
  const ctx = vm.createContext({ String, Set, pendingCostedPlans: () => [{ patientMrn: '٩٠٠٠١' }, { patientMrn: '0000' }, { patientMrn: '' }, { patientMrn: 'ab-12' }, { patientMrn: '90001' }] });
  vm.runInContext(helpers, ctx);
  assert.deepEqual([...ctx.pendingCostedPlanRegistryKeys()], ['file:90001', 'file:AB12'], 'same file: format as planRegistryIdentityKeys; zero/empty excluded');
});

test('QA3-4: اختيارات المعمل تبقى لمعرّف المريض بعد الاستكمال الخلفي وتُطبّق عند فتح النموذج من الصف', () => {
  const code = between(dash, 'function applyLabPrefill(patientId){', 'function renderLabTeethLine(');
  const store = new Map();
  const el = () => ({ value: '', hidden: false, checked: false, options: [] });
  const nodes = { labNameSelect: { ...el(), options: [{ value: 'معمل-أ' }] }, labWorkType: { ...el(), options: [{ value: 'تركيب تاج' }] }, labCustomNameLabel: el(), labCustomNameInput: el(), labCustomWorkLabel: el(), labCustomWorkInput: el(), labMaterialInput: el(), labShadeInput: el(), labSentNowCheck: el() };
  const ctx = vm.createContext({ $: id => nodes[id], String, Number, Boolean, Date, JSON, Map, Object, ACTIVE_CLINIC_ID: 'clinic-t', pendingLabPrefill: null, labFollowUpDays: 0, renderLabFollowUp() {},
    sessionStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) } });
  vm.runInContext(code, ctx);
  ctx.keepLabPrefillForPatient('p-fake', { name: 'معمل-أ', work: 'تركيب تاج', material: 'زركون', shade: 'A2', sentNow: true, followUpDays: 7, patientName: 'لا يُحفظ' });
  const saved = store.get('bestcare_lab_prefill_clinic-t');
  assert.ok(saved && !saved.includes('لا يُحفظ'), 'no patient names in sessionStorage');
  ctx.applyLabPrefill('p-other');
  assert.equal(nodes.labMaterialInput.value, '', 'another patient does not receive the choices');
  ctx.applyLabPrefill('p-fake');
  assert.equal(nodes.labNameSelect.value, 'معمل-أ'); assert.equal(nodes.labMaterialInput.value, 'زركون'); assert.equal(nodes.labShadeInput.value, 'A2');
  assert.equal(nodes.labSentNowCheck.checked, true); assert.equal(ctx.labFollowUpDays, 7);
  assert.equal(store.has('bestcare_lab_prefill_clinic-t'), false, 'consumed once');
  const confirm = between(dash, 'async function confirmPatientCompletion(){', 'function renderCompactTimeline(');
  assert.match(confirm, /keepLabPrefillForPatient\(p\.id,labPrefillSnapshot\|\|\{\}\);/);
  assert.match(confirm, /'وصل للإدارة — أكمل طلب المعمل'/);
  assert.match(confirm, /'Delivered to administration — complete the lab order'/);
  assert.doesNotMatch(confirm, /if\(createLabOrder\)pendingLabPrefill=null;/);
});

test('QA3-5: تباين الوضع الداكن في «مكتمل» والمراجعة والخطة المسعّرة', () => {
  assert.match(uiCss, /html\[data-theme="dark"\] body\.ui-v2 #v2Done \.v2-done-body :is\(h1,h2,h3,h4,strong\)\{color:#173d30\}/);
  assert.match(reviewCss, /\.review-page\{--muted:#55695f\}/);
  assert.match(reviewCss, /html\[data-theme="dark"\] body\.review-page :is\(\.review-queue,\.review-editor,\.review-empty\)\{background:#fff/);
  assert.match(reviewCss, /html\[data-theme="dark"\] body\.review-page \.optional-items li\.orphan\{color:#9b2336\}/);
  assert.match(reviewCss, /documentation-confirmations label/);
  assert.match(reviewCss, /outputs-fold\)>summary/);
  assert.match(planHtml, /html\[data-theme="dark"\] \.metric,html\[data-theme="dark"\] \.status-pill\{background:#17241f/);
  assert.match(planHtml, /html\[data-theme="dark"\] :is\(\.paper,\.panel-card\)\{--ink:#264653/);
});

function noteFactory(order) {
  const start = reviewJs.indexOf('const PHASE_ORDER='), end = reviewJs.indexOf('function refreshShortNote');
  const names = ['active', '$', 'clinics', 'collectClinicianData', 'keptOptionalItems', 'doctorPrefix', 'TREATMENT_PHASES', 'treatmentPhase', 'procedureDisplayLabel', 'isJawScope', 'toothLabel'];
  return import('../quick-plan-core.js').then(core => new Function(...names, `${reviewJs.slice(start, end)};return shortMedicalNote`)(
    { id: 'p1', clinicId: 'clinic-1', patientName: 'مريض تجريبي', patientMrn: '90001', items: [{ toothNumber: '16', procedureId: 'root-canal', officialName: 'علاج عصب', officialNameEn: 'Root canal treatment', category: 'initial' }] },
    id => ({ reviewConfirmExamination: { checked: true }, reviewConfirmDiscussion: { checked: false } })[id], [], () => ({}), () => [], name => name,
    core.TREATMENT_PHASES, core.treatmentPhase, core.procedureDisplayLabel, core.isJawScope, core.toothLabel)(order));
}
test('QA3-6: الملاحظة الطبية — القسم بلغة الواجهة أولًا دون تغيير المحتوى', async () => {
  const ar = await noteFactory('ar'), en = await noteFactory('en');
  assert.match(ar.split('\n')[0], /^بعد الكشف السريري/);
  assert.match(en.split('\n')[0], /^After clinical examination/);
  const [arFirst, enSecond] = ar.split('\n\n— — —\n\n'), [enFirst, arSecond] = en.split('\n\n— — —\n\n');
  assert.equal(arFirst, arSecond); assert.equal(enSecond, enFirst);
  assert.match(reviewJs, /function shortMedicalNote\(order=\(typeof language!=='undefined'\?language:'en'\)\)/);
  assert.match(reviewJs, /if\(shortNoteTouched\)\$\('shortNote'\)\.value=note;else refreshShortNote\(\)/);
});

test('QA3-7: المراحل الفارغة تُخفى في العرض والطباعة فقط', () => {
  const code = between(planJs, 'function phaseIsEmpty(phase){', '\n');
  const ctx = vm.createContext({ String }); vm.runInContext(code, ctx);
  assert.equal(ctx.phaseIsEmpty({ items: [{ code: '', service: '' }] }), true);
  assert.equal(ctx.phaseIsEmpty({ items: [{ code: '', service: '' }], deferred: true }), false, 'deferred stage stays visible');
  assert.equal(ctx.phaseIsEmpty({ items: [{ code: 'ceramic-crown', service: 'تاج' }] }), false);
  assert.match(planJs, /\$\{empty\?' phase-empty':''\}/);
  assert.match(planHtml, /body\.preview-mode \.phase-block\.phase-empty,body\.workflow-locked \.phase-block\.phase-empty,body\.draft-pdf \.phase-block\.phase-empty\{display:none!important\}/);
  assert.match(planHtml, /@media print\{\.phase-block\.phase-empty\{display:none!important\}/);
  assert.doesNotMatch(between(planJs, 'function renderPhases(){', 'function escapeHtml('), /state\.phases\s*=|phases\.splice|\.items\s*=/, 'display only, saved data untouched');
});

test('QA3-8: شعار صورة المشاركة بنسبته الأصلية', async () => {
  const { __test } = await import('../quick-plan-share-image.js');
  const box = __test.fitContain(306, 450, 10, 20, 100, 100);
  assert.ok(Math.abs(box.w / box.h - 306 / 450) < 1e-9); assert.equal(box.h, 100); assert.ok(Math.abs(box.x - (10 + (100 - box.w) / 2)) < 1e-9);
  assert.match(shareJs, /ctx\.drawImage\(logo, box\.x, box\.y, box\.w, box\.h\)/);
});

test('QA3-9: <bdi> لاسم المريض في الوارد، ورابط العودة حسب الدور دون طلب إضافي', () => {
  assert.match(reviewJs, /<strong><bdi>\$\{esc\(plan\.patientName\|\|/);
  const code = between(centerJs, 'var viewerRole=', 'function updateBackLink(');
  const ctx = vm.createContext({ language: 'ar' }); vm.runInContext(code, ctx);
  assert.equal(ctx.roleFromPlanResponse(403), 'clinic'); assert.equal(ctx.roleFromPlanResponse(200), 'admin'); assert.equal(ctx.roleFromPlanResponse(500, 'clinic'), 'clinic');
  assert.equal(ctx.backHref('clinic', 'en'), './?view=clinic&lang=en'); assert.equal(ctx.backHref('admin', 'ar'), './?view=admin&lang=ar');
  assert.match(centerJs, /viewerRole=roleFromPlanResponse\(planResponse\.status,viewerRole\);updateBackLink\(\)/);
});

test('QA3-10: لا نص عربي في الإنجليزية — الإحالة والاستيراد واسم الحشوة كما في الكتالوج', () => {
  const code = between(ui, '  function localizeEn(vals){', '  function values(){');
  const ctx = vm.createContext({ en: () => true, Object, Array }); vm.runInContext(code, ctx);
  const out = ctx.localizeEn({ refs: [{ ar: 'Extraction', en: 'خلع', act() {} }], flat: [{ label: 'Composite filling · today' }], selText: 'Composite filling' });
  assert.equal(out.refs[0].en, ''); assert.equal(typeof out.refs[0].act, 'function');
  assert.equal(out.flat[0].label, 'Cosmetic filling · today'); assert.equal(out.selText, 'Cosmetic filling');
  ctx.en = () => false; assert.equal(ctx.localizeEn({ refs: [{ en: 'Extraction' }] }).refs[0].en, 'Extraction');
  assert.match(dash, /'cosmetic-filling':'Cosmetic filling'/);
  assert.match(dash, /setLocalizedNode\(document\.querySelector\('#patientDirectoryImportShortcutBtn small'\),'CSV or Excel','CSV أو Excel'\);/);
  assert.match(dash, /setLocalizedNode\(document\.querySelector\('#patientDirectoryImportBtn small'\),'CSV or Excel — /);
});

test('QA3-11: تأخير متزايد بعد 409 المتكرر (1،2،4،8… حتى 30 ث) ولا ادعاء للحفظ قبل القبول', async () => {
  const helperStart = dash.indexOf('function mergeDeletedPatientIds'), helperEnd = dash.indexOf('function serialize', helperStart);
  const pushStart = dash.indexOf('async function pushState'), pushEnd = dash.indexOf('function applyRemote', pushStart);
  let now = 0, puts = 0, status = 409;
  const sync = { pushing: false, dirty: true, blockedCode: '', pulling: false, localVersion: 1, deletedPatientIds: [], directoryCorrections: [], revision: 1, updatedAt: 0, ready: true, error: '', lastSync: 0, conflictStreak: 0, conflictRetryAt: 0 };
  const scheduled = [];
  const context = vm.createContext({
    sync, patients: [], selectedDate: '2026-12-12', lang: 'ar', CLIENT_ID: 't', VIEW_MODE: 'clinic', Math, Number, JSON, Set, Array, String,
    Date: { now: () => now }, serialize: () => ({ patients: [], deletedPatientIds: [], directoryCorrections: [] }),
    stateUrl: () => '/api/state', setBadge() {}, setIdleSyncBadge() {}, toast() {}, render() {}, persistLocal() {}, announceSyncedState() {}, settleCompletionPending() {},
    reconcileRevisionConflict: async () => { sync.dirty = true; return true; }, schedulePatientDirectoryCorrectionRetry() {}, refreshAdminPatientHub() {}, clearTimeout() {}, setTimeout() { return 1; },
    syncCadence: () => ({ workHours: true, delay: 60000 }), scheduleAutomaticSync: delay => scheduled.push(delay),
    request: async () => { puts += 1; return status === 409 ? { status: 409, ok: false, clone: () => ({ json: async () => ({ code: 'REVISION_CONFLICT' }) }) } : { status: 200, ok: true, json: async () => ({ revision: 9, updatedAt: 9, patients: [], deletedPatientIds: [] }) }; }
  });
  vm.runInContext(dash.slice(helperStart, helperEnd), context);
  vm.runInContext(dash.slice(pushStart, pushEnd), context);
  const waits = [];
  for (let i = 0; i < 7; i += 1) { await context.pushState(); waits.push(sync.conflictRetryAt - now); assert.equal(scheduled.at(-1), Math.max(2500, sync.conflictRetryAt - now), 'next automatic retry waits for the backoff'); }
  assert.deepEqual(waits, [1000, 2000, 4000, 8000, 16000, 30000, 30000]);
  // محاكاة 15 ثانية من الدورة التلقائية (كل 250 مللي ث، ولا إرسال قبل انقضاء التأخير)
  sync.conflictStreak = 0; sync.conflictRetryAt = 0; puts = 0;
  for (now = 0; now <= 15000; now += 250) if (!(Number(sync.conflictRetryAt || 0) > now)) await context.pushState();
  assert.ok(puts <= 5, `PUTs in 15 s with persistent 409: ${puts}`);
  status = 200; now = 100000; await context.pushState();
  assert.equal(sync.conflictStreak, 0); assert.equal(sync.conflictRetryAt, 0, 'reset once the server accepts');
  const auto = between(dash, 'async function runAutomaticSync(){', 'async function checkApplicationUpdate(');
  assert.match(auto, /if\(!\(Number\(sync\.conflictRetryAt\|\|0\)>Date\.now\(\)\)\)await pushState\(\);/);
  assert.match(auto, /scheduleAutomaticSync\(Math\.max\(nextDelay,Number\(sync\.conflictRetryAt\|\|0\)-Date\.now\(\)\)\);/);
  const reconcile = between(dash, 'async function reconcileRevisionConflict(', 'async function pushState(');
  assert.doesNotMatch(reconcile, /حُفظت القائمتان/);
  assert.match(reconcile, /'دُمجت التعديلات — لم تُحفظ بعد'/);
  assert.match(reconcile, /'Changes merged — not saved yet'/);
  assert.match(between(dash, 'async function pushState(){', 'function applyRemote('), /await reconcileRevisionConflict\(sentDate,snapshot\);\n      noteSyncConflict\(\);/, 'request shape and merge unchanged');
});

test('QA3-12: رسمة الأسنان في «مكتمل» صفان لكل فك على الجوال بنفس الترتيب', () => {
  assert.equal((T.done.match(/class="v2-done-jaw"/g) || []).length, 2);
  assert.match(buildPy, /class="v2-done-jaw" style=/);
  assert.match(uiCss, /@media\(max-width:600px\)\{\n  body\.ui-v2 #v2Done \.v2-done-jaw\{grid-template-columns:repeat\(8,minmax\(0,1fr\)\)!important/);
  assert.match(uiCss, /\.v2-done-jaw>button\{min-width:44px/);
});

test('QA3-13: زر اسم المريض بمنطقة نقر 44px', () => {
  assert.match(T.main, /<button type="button" class="v2-pt-name" onClick="\{\{ p\.openName \}\}"/);
  assert.match(uiCss, /\.v2-pt-name\{display:inline-flex;align-items:center;min-height:44px;margin-block:-10px/);
});

test('QA3 (عقد qa3-srv، مبسّط 2026-12-12): لا «بانتظار» لخطة مصدرها محذوف؛ pending_review قابلة للاعتماد، ورسائل الرموز بلغة الواجهة', async () => {
  const code = between(dash, 'function costedPlanPendingApproval(record){', 'function costedPlanRecordFor(');
  const ctx = vm.createContext({ String, Number, Boolean, Object, RegExp }); vm.runInContext(await readFile(new URL('../costed-approval-rule.js', import.meta.url), 'utf8'), ctx); vm.runInContext(code, ctx);
  const base = { sourceType: 'quick_plan', status: 'draft' };
  // التعديل النهائي للمالك 2026-12-12: إرسال مساعدة الطبيب = اعتماد للتسعير؛ لا «بانتظار» في أي حالة
  assert.equal(ctx.costedPlanPendingApproval(base), false);
  assert.equal(ctx.costedPlanPendingApproval({ ...base, sourceDeleted: true }), false);
  assert.equal(ctx.costedPlanPendingApproval({ ...base, sourceQuickPlanStatus: 'pending_review' }), false);
  assert.equal(ctx.costedPlanPendingApproval({ ...base, sourceQuickPlanStatus: 'deleted' }), false);
  assert.equal(ctx.costedPlanPendingApproval({ ...base, sourceQuickPlanStatus: 'approved' }), false);
  assert.match(reviewJs, /DUPLICATE_SAME_DAY:'A quick plan was already sent for this patient today\.'/);
  for (const code of ['ADMIN_APPROVAL_REQUIRED', 'QUICK_PLAN_NOT_APPROVED', 'SOURCE_DELETED', 'CONCURRENT_UPDATE', 'TOO_MANY_ITEMS', 'NO_ITEMS', 'INVALID_ITEM']) {
    assert.match(reviewJs, new RegExp(`${code}:'`)); assert.match(planJs, new RegExp(`${code}:'`));
  }
  const fn = between(planJs, 'const SERVER_ERROR_EN={', 'async function savePlan(');
  const make = uiLang => vm.runInContext(`${fn};serverErrorText`, vm.createContext({ uiLang, String, Number }));
  const data = { code: 'ADMIN_APPROVAL_REQUIRED', error: 'Administration approval required', errorAr: 'يلزم اعتماد الإدارة أولًا' };
  assert.equal(make('ar')(data, 'x', 'y'), 'يلزم اعتماد الإدارة أولًا');
  assert.equal(make('en')(data, 'x', 'y'), 'Administration approval is required first.');
  assert.equal(make('en')({ code: 'TOO_MANY_ITEMS', limit: 60 }, 'x', 'y'), 'Too many procedures (maximum 60).');
  assert.equal(make('en')({}, 'x', 'Fallback'), 'Fallback');
});

test('QA3: index.html ضمن ميزانية الحجم (لا markup جديد)', () => {
  assert.ok(Buffer.byteLength(indexHtml) < 80 * 1024);
});
