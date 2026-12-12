// QA4 — واجهة الخطة المسعّرة (treatment-plan) وشاشة الممرضة (quick-plan). بيانات مصطنعة فقط.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const read = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
const between = (text, start, end) => { const a = text.indexOf(start), b = text.indexOf(end, a + 1); assert.ok(a >= 0 && b > a, `slice ${start}`); return text.slice(a, b); };
const [ruleJs, planJs, planHtml, quickJs, layer, logicJs, runtimeCss, buildPy] = await Promise.all([
  read('costed-approval-rule.js'), read('treatment-plan.js'), read('treatment-plan.html'), read('quick-plan.js'), read('ui-v2-quickplan.js'),
  read('ui-v2-quickplan-logic.js'), read('quick-plan-runtime.css'), read('tools/build-ui-v2-templates.py')
]);

const gateCode = between(planJs, '    let planSourceInfo=', '    async function adminApprovalAction(action){');
function gateHarness({ uiLang = 'ar', role = 'admin', meta = {} } = {}) {
  const box = { hidden: true, innerHTML: '', classes: new Set(), classList: { toggle(name, on) { on ? box.classes.add(name) : box.classes.delete(name); } } };
  const ctx = vm.createContext({
    String, Boolean, Number, Object, RegExp,
    state: { meta: { planNo: 'TP-QA4-1', sourceType: 'quick_plan', status: 'submitted', ...meta } },
    uiLang, tr: (ar, en) => (uiLang === 'en' ? en : ar),
    $: id => (id === 'adminApprovalBanner' ? box : null),
    escapeHtml: v => String(v), escapeAttr: v => String(v).replace(/"/g, '&quot;'),
    workflowRole: () => role, currentUser: { role },
    patientConsentConfirmed: m => m.status === 'approved_signed' && Number(m.patientAcceptedAt || 0) > 0
  });
  vm.runInContext(ruleJs, ctx);
  vm.runInContext(`${gateCode};this.api={planGate,rememberPlanSource,applyServerRejection,renderAdminApproval,get info(){return planSourceInfo}}`, ctx);
  return { api: ctx.api, ctx, box };
}

test('QA4-1: قفل التوقيع — خطة من خطة سريعة لا تُوقّع قبل اعتماد الإدارة أو بعد حذف المصدر، والخطط القديمة كما هي', () => {
  const legacy = gateHarness({ meta: { sourceType: '', adminApprovalStatus: undefined } }).api.planGate();
  assert.equal(legacy.signBlocked, false, 'a plan not generated from a quick plan keeps the old behaviour');
  // قرار المالك 2026-12-12: خطة قديمة من خطة سريعة بلا الحقل = بانتظار اعتماد الإدارة (نفس قاعدة الخادم)
  const legacyQuick = gateHarness({ meta: { adminApprovalStatus: undefined } }).api.planGate();
  assert.equal(legacyQuick.tracked, true); assert.equal(legacyQuick.signBlocked, true); assert.equal(legacyQuick.adminDone, false);
  const pending = gateHarness({ meta: { adminApprovalStatus: 'pending' } }).api.planGate();
  assert.equal(pending.signBlocked, true);
  assert.match(pending.reason, /بعد اعتماد الإدارة/);
  const pendingEn = gateHarness({ uiLang: 'en', meta: { adminApprovalStatus: 'pending' } }).api.planGate();
  assert.match(pendingEn.reason, /after administration approval/); assert.doesNotMatch(pendingEn.reason, /[؀-ۿ]/);
  assert.equal(gateHarness({ meta: { adminApprovalStatus: 'approved' } }).api.planGate().signBlocked, false);
  // حذف المصدر يقفل حتى الخطة المعتمدة من الإدارة
  const h = gateHarness({ meta: { adminApprovalStatus: 'approved' } });
  h.api.rememberPlanSource({ sourceDeleted: true, plan: { meta: { planNo: 'TP-QA4-1' } } });
  assert.equal(h.api.planGate().signBlocked, true); assert.equal(h.api.planGate().deleted, true);
  // حالة مصدر لخطة أخرى (رقم خطة مختلف) لا تُطبّق على هذه الخطة
  const other = gateHarness({ meta: { adminApprovalStatus: 'approved' } });
  other.api.rememberPlanSource({ sourceDeleted: true, plan: { meta: { planNo: 'TP-OTHER' } } });
  assert.equal(other.api.planGate().signBlocked, false);
  // الحالة من meta أيضًا (sourceQuickPlanStatus) ومن رموز الرفض
  // لا خطوة للطبيب: pending_review لا يغيّر شيئًا
  assert.equal(gateHarness({ meta: { adminApprovalStatus: 'pending', sourceQuickPlanStatus: 'pending_review' } }).api.planGate().awaitingDoctor, false);
  const r = gateHarness({ meta: { adminApprovalStatus: 'approved' } });
  assert.equal(r.api.applyServerRejection({ code: 'ADMIN_APPROVAL_REQUIRED', adminApprovalStatus: 'pending' }), true);
  assert.equal(r.ctx.state.meta.adminApprovalStatus, 'pending');
  assert.equal(r.api.applyServerRejection({ code: 'SOURCE_DELETED' }), true); assert.equal(r.api.planGate().deleted, true);
  assert.equal(r.api.applyServerRejection({ code: 'CONCURRENT_UPDATE' }), false);
});

test('QA4-1: زر التوقيع على الجهاز ورابط التوقيع والمشاركة للتوقيع كلها تمر بالقفل قبل أي حفظ أو طلب', () => {
  const confirm = between(planJs, 'async function confirmPatientAcceptance(){', 'async function approvePlan(){');
  const gateAt = confirm.indexOf('planGate()'), saveAt = confirm.indexOf('savePlan(true)'), sigAt = confirm.indexOf('patientSignature');
  assert.ok(gateAt > 0 && gateAt < sigAt && gateAt < saveAt, 'gate first');
  assert.match(confirm, /if\(!saved\)\{\s*state\.meta=previousMeta;persistLocalPlan\(\);render\(\);\s*if\(!lastSaveFailure\?\.toasted\)toast\(/, 'a failed signature is reported, not silently "saved locally"');
  const ensure = between(planJs, 'async function ensureConsentLink(){', 'function toCents(');
  assert.ok(ensure.indexOf('planGate()') > 0 && ensure.indexOf('planGate()') < ensure.indexOf('fetch(CONSENT_API'));
  const share = between(planJs, 'async function sendWhatsAppPlan(format=\'pdf\'){', 'function updateItemFromInput(');
  assert.ok(share.indexOf('gate.signBlocked') > 0 && share.indexOf('gate.signBlocked') < share.indexOf('prepareAdministrationPlanForSignature()'));
  assert.match(planJs, /const gate=planGate\(\);if\(gate\.signBlocked\)\{closeShareReady\(\);toast\([^\n]*\);return\}\}\n\s*const whatsappUrl=`https:\/\/wa\.me\/\$\{patientPhone\}\?text=\$\{encodeURIComponent\(consentLinkOnlyMessage\(\)\)\}`/);
  const workflow = between(planJs, 'function renderWorkflow(){', 'function renderPhotoConsentWarning(){');
  assert.match(workflow, /blocked=!\$\('patientAcceptedBtn'\)\.hidden&&gate\.signBlocked;\$\('patientAcceptedBtn'\)\.disabled=blocked/);
  assert.match(planHtml, /#patientAcceptedBtn\.is-gated:disabled\{cursor:not-allowed/);
});

test('QA4-1: رفض الخادم في الحفظ يُعرض برسالته بلغة الواجهة ولا يُكتب «محفوظ على هذا الجهاز فقط»', async () => {
  const code = between(planJs, '    const SERVER_ERROR_EN={', '    async function saveDraftPlan(){');
  const run = async (uiLang, reply) => {
    const nodes = { saveStatus: { textContent: '', classList: { add() {}, remove() {} } } }, toasts = [];
    const ctx = vm.createContext({
      String, Number, Boolean, JSON, Date, Error, encodeURIComponent, uiLang,
      tr: (ar, en) => (uiLang === 'en' ? en : ar), $: id => nodes[id], toast: (t, m) => toasts.push([t, m]),
      collectHeaderFields() {}, persistLocalPlan() {}, clearLocalPlanCache() {}, applyServerRejection: () => true, renderWorkflow() {}, renderAdminApproval() {},
      patientId: 'p-qa4', appointmentDate: '2026-12-12', clinicId: 'clinic-1', PLAN_API: '/api/treatment-plan', state: { meta: {} }, hasUnsyncedChanges: false,
      fetch: async () => reply
    });
    vm.runInContext(`${code};this.savePlan=savePlan`, ctx);
    const ok = await ctx.savePlan(true);
    return { ok, status: nodes.saveStatus.textContent, toasts };
  };
  const rejected = { ok: false, json: async () => ({ code: 'ADMIN_APPROVAL_REQUIRED', error: 'Administration approval required', errorAr: 'يلزم اعتماد الإدارة أولًا' }) };
  const ar = await run('ar', rejected);
  assert.equal(ar.ok, false); assert.doesNotMatch(ar.status, /على هذا الجهاز/); assert.match(ar.status, /رفضه الخادم/);
  assert.equal(ar.toasts.length, 1, 'shown even for a silent save'); assert.equal(ar.toasts[0][1], 'يلزم اعتماد الإدارة أولًا');
  const en = await run('en', rejected);
  assert.equal(en.toasts[0][1], 'Administration approval is required first.'); assert.match(en.status, /rejected by the server/);
  // انقطاع الشبكة فقط هو «محفوظ على هذا الجهاز فقط»
  const offline = await run('ar', null);
  assert.equal(offline.ok, false); assert.equal(offline.status, 'محفوظ على هذا الجهاز فقط');
});

test('QA4-2 (مبسّط 2026-12-12): شريط الاعتماد — «بانتظار اعتماد الإدارة» + زر واحد، ثم «✓ معتمدة» + المشاركة والتوقيع الاختياري', () => {
  let h = gateHarness({ meta: { adminApprovalStatus: 'pending', sourceQuickPlanStatus: 'pending_review' } });
  h.api.renderAdminApproval();
  assert.equal(h.box.hidden, false);
  assert.match(h.box.innerHTML, /<strong>بانتظار اعتماد الإدارة<\/strong>/);
  assert.match(h.box.innerHTML, /<button type="button" id="adminApproveBtn">اعتماد ومشاركة مع المريض<\/button>/, 'enabled with no dentist step');
  assert.doesNotMatch(h.box.innerHTML, /adminConsentBtn|الطبيب|approval-chip/);
  h = gateHarness({ uiLang: 'en', meta: { adminApprovalStatus: 'pending' } });
  h.api.renderAdminApproval();
  assert.match(h.box.innerHTML, /<strong>Awaiting administration approval<\/strong>/); assert.match(h.box.innerHTML, />Approve and share with patient</);
  assert.doesNotMatch(h.box.innerHTML, /[؀-ۿ]/);
  // غير الإدارة: العنوان فقط بلا أزرار
  h = gateHarness({ role: 'clinic', meta: { adminApprovalStatus: 'pending' } });
  h.api.renderAdminApproval(); assert.doesNotMatch(h.box.innerHTML, /<button/);
  h = gateHarness({ meta: { adminApprovalStatus: 'approved', adminApprovedBy: 'إدارة تجريبية' } });
  h.api.renderAdminApproval();
  assert.match(h.box.innerHTML, /<strong>✓ معتمدة من الإدارة — إدارة تجريبية<\/strong>/);
  assert.match(h.box.innerHTML, /id="adminShareWhatsappBtn"/); assert.match(h.box.innerHTML, /id="adminSharePdfBtn"/);
  assert.match(h.box.innerHTML, /id="adminConsentBtn" class="secondary">تأكيد موافقة حضورية \(اختياري\)/);
  assert.doesNotMatch(h.box.innerHTML, /adminApproveBtn/);
  assert.ok(h.box.classes.has('is-admin-approved'));
  h = gateHarness({ meta: { adminApprovalStatus: 'approved', status: 'approved_signed', patientAcceptedAt: 5 } });
  h.api.renderAdminApproval(); assert.equal(h.box.hidden, false, 'stays visible with sharing after consent');
  assert.doesNotMatch(h.box.innerHTML, /adminConsentBtn/); assert.match(h.box.innerHTML, /موافقة المريض مؤكدة/);
  h = gateHarness({ meta: { adminApprovalStatus: 'pending', sourceDeleted: true } });
  h.api.renderAdminApproval();
  assert.match(h.box.innerHTML, /<strong>حُذفت الخطة السريعة المصدر<\/strong>/); assert.ok(h.box.classes.has('is-deleted'));
  assert.doesNotMatch(h.box.innerHTML, /adminApproveBtn|adminConsentBtn/);
  const action = between(planJs, 'async function adminApprovalAction(action){', 'function phaseIsEmpty(');
  assert.ok(action.indexOf('gate.deleted||') > 0 && action.indexOf('gate.deleted||') < action.indexOf('fetch(ADMIN_APPROVAL_API'), 'buttons are also guarded in code');
});

test('QA4-3: الرسائل المنبثقة فوق أزرار واتساب/PDF العائمة على الجوال (طبقة أعلى وموضع أعلى)', () => {
  const floatingZ = Number(planHtml.match(/\.floating-plan-actions\{[^}]*z-index:(\d+)/)[1]);
  const toastZ = Number(planHtml.match(/\.toast-wrap\{z-index:(\d+)\}/)[1]);
  assert.ok(toastZ > floatingZ);
  assert.match(planHtml, /@media\(max-width:700px\)\{body:has\(#floatingPlanActions \.floating-plan-action:not\(\[hidden\]\):not\(:disabled\)\) \.toast-wrap\{left:12px;right:12px;bottom:calc\(max\(92px,calc\(env\(safe-area-inset-bottom\) \+ 72px\)\) \+ 216px\)\}/);
  // ارتفاع الزرين (88+88) والفاصل (20) أقل من الإزاحة المضافة
  assert.ok(88 + 20 + 88 < 216);
});

const contrast = (a, b) => {
  const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const [x, y] = [lum(a), lum(b)]; return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

test('QA4-4: شاشة الممرضة فاتحة دائمًا (data-theme وcolor-scheme) وزر واتساب بتباين ≥4.5 في الوضعين', () => {
  assert.match(layer, /doc\.body\.classList\.add\('qp-v2'\);\n[^\n]*\n?doc\.documentElement\.dataset\.theme='light';doc\.documentElement\.style\.colorScheme='light';/);
  assert.match(runtimeCss, /html:has\(> body\.quick-plan-page:not\(\.review-page\)\)\{color-scheme:light;background:#ffffff\}/);
  assert.match(runtimeCss, /html\[data-theme="dark"\] body\.qp-v2 \.qp-share-image,body\.qp-v2 \.qp-share-image\{border-color:#0b6b35!important;background-color:#0f7a3d!important;color:#ffffff!important\}/);
  assert.ok(contrast('#ffffff', '#0f7a3d') >= 4.5);
  assert.ok(contrast('#5c3804', '#fff4df') >= 4.5 && contrast('#3d5248', '#e3ebe7') >= 4.5, 'lock reason and locked send button');
  assert.doesNotMatch(runtimeCss, /background:#25d366/);
});

test('QA4-5: اسم المريض تحت رقم الملف يلتف ولا يُقص بنقاط', () => {
  const rule = runtimeCss.match(/body\.qp-v2 #qpV2 \[data-qp="mrn"\]\+span\{[^}]*\}/)[0];
  assert.match(rule, /white-space:normal/); assert.match(rule, /overflow-wrap:anywhere/); assert.doesNotMatch(rule, /ellipsis|nowrap/);
});

function logicHarness(lang, lines) {
  const ctx = vm.createContext({ window: {} });
  vm.runInContext(logicJs, ctx);
  const c = new ctx.window.BestCareQuickPlan(); c.state = { lang, mode: 'plan', lines, sel: [] };
  return c.renderVals();
}
const fill = (id, teeth) => ({ id, proc: 'حشوة تجميلية', teeth, ph: 1 });

test('QA4-6: عدد البنود بصيغة عربية صحيحة وإنجليزية item/items', () => {
  const count = (lang, n) => logicHarness(lang, n ? [fill(1100, Array.from({ length: n }, (_, i) => 11 + (i % 8)))].map((l, i) => l) : []).countText;
  const arOf = n => logicHarness('ar', Array.from({ length: n }, (_, i) => fill(1100 + i * 100, [11]))).countText;
  const enOf = n => logicHarness('en', Array.from({ length: n }, (_, i) => fill(1100 + i * 100, [11]))).countText;
  assert.equal(arOf(1), 'بند واحد'); assert.equal(arOf(2), 'بندان'); assert.equal(arOf(3), '3 بنود'); assert.equal(arOf(10), '10 بنود');
  assert.equal(arOf(11), '11 بندًا'); assert.equal(arOf(6), '6 بنود');
  assert.equal(enOf(1), '1 item'); assert.equal(enOf(2), '2 items');
  assert.equal(typeof count, 'function');
  const heads = logicHarness('ar', [fill(1100, [11]), fill(1200, [12])]).flat.filter(x => x.isHead).map(x => x.count);
  assert.equal(heads[0], 'بندان');
  assert.doesNotMatch(logicJs, /L\(' بند'/);
  assert.match(buildPy, /itemsText = \(n\) =>/, 'generated file stays reproducible from the build script');
});

test('QA4-9: «Cosmetic filling» في الطبقة والمنطق، ولا سطر عربي تحت أزرار الإحالة في الإنجليزية', () => {
  assert.match(layer, /const EN=\{'حشوة تجميلية':'Cosmetic filling',/);
  assert.doesNotMatch(layer + logicJs, /Composite filling/);
  const en = logicHarness('en', [fill(1100, [11])]);
  assert.ok(en.refs.length >= 4); for (const r of en.refs) { assert.equal(r.en, ''); assert.doesNotMatch(r.ar, /[؀-ۿ]/); }
  const ar = logicHarness('ar', []);
  assert.ok(ar.refs.every(r => /[؀-ۿ]/.test(r.ar) && r.en && !/[؀-ۿ]/.test(r.en)), 'Arabic keeps the bilingual subtitle');
  assert.match(buildPy, /en: en \? '' : d\[1\]/);
});

test('QA4-7: بعد DUPLICATE_SAME_DAY مع لافتة خطة اليوم يُقفل الإرسال لنفس الملف حتى يتغير الملف أو تبدأ خطة جديدة', () => {
  const blocked = new Function('state', `let {duplicateBlockKey,patientLookupKey,pendingPlan,submittedPlan}=state;${quickJs.match(/const duplicateBlocked=\(\)=>[^\n]*;/)[0]}return duplicateBlocked();`);
  assert.equal(blocked({ duplicateBlockKey: 'c|900001', patientLookupKey: 'c|900001', pendingPlan: { id: 'x' }, submittedPlan: null }), true);
  assert.equal(blocked({ duplicateBlockKey: 'c|900001', patientLookupKey: 'c|900002', pendingPlan: { id: 'x' }, submittedPlan: null }), false, 'another file');
  assert.equal(blocked({ duplicateBlockKey: 'c|900001', patientLookupKey: 'c|900001', pendingPlan: null, submittedPlan: null }), false, 'no banner, no lock');
  assert.match(quickJs, /DUPLICATE_SAME_DAY'\)\{if\(error\.planId\)\{pendingPlan=\{[^\n]*pendingPlanKey=patientLookupKey;duplicateBlockKey=patientLookupKey\}/);
  assert.match(quickJs, /function invalidatePatient\(\)\{[^\n]*duplicateBlockKey='';/);
  assert.match(quickJs, /\$\('newPlan'\)\.addEventListener\('click',\(\)=>\{[^\n]*duplicateBlockKey='';/);
  assert.match(quickJs, /\$\('submitPlan'\)\.disabled=submitting\|\|!ready\|\|duplicateBlocked\(\);/);
  assert.match(quickJs, /pendingPlan,duplicateBlocked:duplicateBlocked\(\),sent:/);
  // الطبقة: زر الإرسال معطّل مع سطر سبب ثنائي اللغة، و send() لا يضغط الإرسال
  const send = between(layer, 'function send(){', '\nconst textOf');
  assert.ok(send.indexOf('planState.duplicateBlocked') > 0 && send.indexOf('planState.duplicateBlocked') < send.indexOf('requestSubmit'));
  assert.match(layer, /const locked=logic\.state\.mode!=='done'&&Boolean\(planState\.duplicateBlocked&&planState\.pendingPlan\);/);
  assert.match(layer, /if\(locked\)sendButton\.disabled=true;/);
  // QA6: سطر السبب حسب حالة خطة اليوم (معتمدة: «فتح للعرض»)
  // قرار المالك 2026-12-12: السطر يذكر الحالة الجديدة («أُرسلت للتنسيق» / «اعتمدتها الإدارة»)
  assert.match(layer, /slots\.reason\.textContent=!locked\?'':pendingAdminApproved\(\)\?L\('🔒 الإرسال مقفل[^']*اعتمدتها الإدارة[^']*','🔒 Sending is locked[^']*'\):pendingApproved\(\)\?L\('🔒 الإرسال مقفل[^']*أُرسلت للتنسيق[^']*','🔒 Sending is locked[^']*'\):L\('🔒 الإرسال مقفل[^']*أُرسلت للتنسيق[^']*فتح وتعديل[^']*','🔒 Sending is locked[^']*'\);/);
});

test('QA4-8: IDEMPOTENCY_MISMATCH بعد ضياع الرد — لافتة «فتح وتعديل» إن عُرفت خطة اليوم، وإلا «قد تكون أُرسلت — افتح قائمة المراجعة»، بلا طلب جديد', () => {
  const table = between(quickJs, 'const ERROR_TEXT=', '/* الحد الأقصى لبنود الخطة');
  const make = language => new Function('language', `${table};return friendlyError;`)(language);
  assert.match(make('ar')({ code: 'SENT_EARLIER_KNOWN' }), /«فتح وتعديل»/);
  assert.match(make('en')({ code: 'SENT_EARLIER_KNOWN' }), /Open and edit/);
  assert.match(make('ar')({ code: 'IDEMPOTENCY_MISMATCH' }), /قد تكون الخطة أُرسلت[^\n]*قائمة المراجعة/);
  assert.doesNotMatch(make('en')({ code: 'IDEMPOTENCY_MISMATCH' }), /[؀-ۿ]|fresh send/);
  const submit = between(quickJs, 'async function submit(event){', "\n$('retryReceipt')");
  const handler = submit.slice(submit.indexOf('}catch(error){'));
  const branch = handler.match(/if\(error\.code==='IDEMPOTENCY_MISMATCH'\)\{[^\n]*/)[0];
  assert.match(branch, /if\(error\.planId\)\{pendingPlan=\{[^}]*href:reviewHref\(/);
  assert.match(branch, /const known=Boolean\(pendingPlan&&pendingPlanKey===patientLookupKey\);if\(known\)duplicateBlockKey=patientLookupKey;/);
  assert.match(branch, /errorFrom\(\{code:known\?'SENT_EARLIER_KNOWN':'IDEMPOTENCY_MISMATCH'\}\)/);
  assert.doesNotMatch(handler, /request\(|requestSubmit|checkPendingPlan\(/, 'no new request after the rejection');
});

test('QA4-srv: TOO_MANY_OPTIONAL_ITEMS (حد 20) يُفحص قبل الإرسال ويُعرض بلغة الواجهة، وتعارض الفهرس وحذف المصدر لا يمران بصمت', () => {
  const table = between(quickJs, 'const ERROR_TEXT=', '/* الحد الأقصى لبنود الخطة');
  const make = language => new Function('language', `const QUICK_PLAN_MAX_OPTIONAL=20;${table};return friendlyError;`)(language);
  assert.match(make('ar')({ code: 'TOO_MANY_OPTIONAL_ITEMS', limit: 20 }), /البنود المحتملة تتجاوز الحد الأقصى \(20 بندًا\)/);
  assert.match(make('en')({ code: 'TOO_MANY_OPTIONAL_ITEMS' }), /^Possible items exceed the maximum of 20/);
  assert.match(quickJs, /const QUICK_PLAN_MAX_OPTIONAL=20;/);
  const submit = between(quickJs, 'async function submit(event){', "\n$('retryReceipt')");
  assert.ok(submit.indexOf('optionalPayloadCount()>QUICK_PLAN_MAX_OPTIONAL') > 0 && submit.indexOf('optionalPayloadCount()>QUICK_PLAN_MAX_OPTIONAL') < submit.indexOf("request('/api/quick-treatment-plans'"));
  assert.match(submit, /error\.code==='TOO_MANY_OPTIONAL_ITEMS'/);
  assert.match(quickJs, /maxOptionalItems:QUICK_PLAN_MAX_OPTIONAL,/);
  const send = between(layer, 'function send(){', '\nconst textOf');
  assert.match(send, /if\(optionalCount>maxOptional\)\{notice=\(\)=>L\(`[^`]*الحد الأقصى[^`]*`,`[^`]*maximum[^`]*`\);show\(\);return\}/);
  assert.ok(send.indexOf('optionalCount>maxOptional') < send.indexOf('requestSubmit'));
  const registry = between(planJs, 'async function syncPlanRegistry(', 'function displayProcedure(');
  assert.match(registry, /if\(code==='CONCURRENT_UPDATE'\)toast\(tr\('تعارض — أعد التحميل','Conflict — reload'\)/);
  assert.match(registry, /applyServerRejection\(data\)/);
  const h = gateHarness({ meta: { adminApprovalStatus: 'approved' } });
  assert.equal(h.api.applyServerRejection({ code: 'SOME_409', quickPlanStatus: 'deleted' }), true);
  assert.equal(h.api.planGate().deleted, true);
});
