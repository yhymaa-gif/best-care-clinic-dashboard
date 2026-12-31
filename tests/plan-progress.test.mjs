// تقدم الخطة العلاجية (طلب المالك 2026-12-12): المكوّن المشترك، النص الطبي، أيقونة شاشة الطبيب، الطباعة،
// «📤 بانتظار الإرسال للمريض»، وشريط أزرار المعمل. بيانات مصطنعة فقط.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import * as core from '../quick-plan-core.js';
import * as pp from '../plan-progress-view.js';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [reviewJs, reviewHtml, reviewCss, ppCss, ui, dash, tplSrc, buildPy, sw, planJs, planHtml, planFn, registryFn, uiCss, qpLogic] = await Promise.all([
  read('quick-plan-review.js'), read('quick-plan-review.html'), read('quick-plan-review.css'), read('plan-progress-view.css'), read('ui-v2.js'), read('dashboard.js'),
  read('ui-v2-templates.js'), read('tools/build-ui-v2-templates.py'), read('service-worker.js'), read('treatment-plan.js'), read('treatment-plan.html'),
  read('netlify/functions/treatment-plan.mjs'), read('netlify/functions/treatment-plan-registry.mjs'), read('ui-v2.css'), read('ui-v2-quickplan-logic.js')
]);
const TPL = (() => { const ctx = { window: {} }; vm.runInNewContext(tplSrc, ctx); return ctx.window.BestCareTemplates; })();
const between = (text, start, end) => { const a = text.indexOf(start); assert.ok(a >= 0, start); const b = text.indexOf(end, a + start.length); assert.ok(b > a, end); return text.slice(a, b); };

const it = (toothNumber, procedureId, category, nameAr, nameEn) => ({ toothNumber, procedureId, category, officialName: nameAr, officialNameEn: nameEn });
const ITEMS = [
  it('16', 'root-canal', 'initial', 'علاج عصب', 'Root canal treatment'),
  it('16', 'ceramic-crown', 'prosthetic', 'تاج سيراميك', 'Ceramic crown'),
  it('11', 'cosmetic-filling', 'initial', 'حشوة تجميلية', 'Cosmetic filling'),
  it('21', 'cosmetic-filling', 'initial', 'حشوة تجميلية', 'Cosmetic filling'),
  it('36', 'extraction', 'implant', 'خلع', 'Extraction'),
  it('UPPER', 'cleaning-gbt', 'initial', 'تنظيف GBT', 'GBT cleaning')
];
const OPTIONAL = [it('36', 'bone-graft', 'implant', 'تطعيم عظمي', 'Bone graft')];
const VISITS = [
  { date: '2026-12-01', paymentItems: [{ code: 'root-canal', teeth: ['16'] }] },
  { date: '2026-12-05', doneItems: [{ code: 'cosmetic-filling', teeth: ['11'] }] },
  { date: '2026-11-20', paymentItems: [{ code: 'cosmetic-filling', teeth: ['21'] }] } // قبل إنشاء الخطة: لا يُحتسب
];
const model = () => pp.progressModel(ITEMS, core.quickPlanProgress(ITEMS, pp.visitsFromAppointments(VISITS), { sinceDate: '2026-11-25' }), OPTIONAL);

test('النموذج: العد والحالات لكل سن والمراحل والمحتمل', () => {
  const m = model();
  assert.equal(m.total, 6); assert.equal(m.done, 2); assert.equal(m.remaining, 4); assert.equal(m.pct, 33);
  assert.equal(m.teeth['11'].state, 'done');
  assert.equal(m.teeth['16'].state, 'partial');
  assert.equal(m.teeth['21'].state, 'remaining', 'a visit before the plan does not count');
  assert.equal(m.teeth['36'].state, 'remaining');
  assert.equal(m.teeth['36'].optional.length, 1, 'possible item kept on the tooth, outside the count');
  assert.equal(m.teeth.UPPER, undefined, 'jaw scope is not drawn on a tooth');
  assert.deepEqual(m.phases.map(phase => [phase.id, phase.done.length, phase.remaining.length]), [['initial', 2, 2], ['implant', 0, 1], ['prosthetic', 0, 1]]);
  assert.equal(pp.toothState({ total: 0, done: 0, optional: [{}] }), 'possible');
  assert.equal(pp.toothState({ total: 0, done: 0, optional: [] }), 'none');
  assert.equal(pp.riyadhDay(Date.UTC(2026, 11, 11, 22, 30)), '2026-12-12', 'Riyadh day boundary');
});

test('ألوان الحالات على رسم «مكتمل» نفسه: منجز ✓ (alldone) · بعضه · متبقٍ · محتمل · خارج الخطة', () => {
  const m = model();
  const teeth = pp.decorateTeeth([11, 16, 21, 18].map(n => ({ n, cls: 'tb due', ref: '', refBg: 'transparent' })), m);
  const byN = Object.fromEntries(teeth.map(tooth => [tooth.n, tooth]));
  assert.match(byN[11].cls, /\balldone\b/); assert.equal(byN[11].ref, '✓');
  assert.match(byN[16].cls, /pp-partial/); assert.equal(byN[16].ref, '1/2');
  assert.match(byN[21].cls, /pp-remaining/);
  assert.match(byN[18].cls, /pp-none/);
  assert.ok(teeth.every(tooth => !/\bdue\b/.test(tooth.cls)), 'no «today» pulsing in the read-only chart');
  const possible = pp.decorateTeeth([{ n: 46, cls: 'tb', ref: '' }], pp.progressModel([], null, [it('46', 'bone-graft', 'implant', 'تطعيم', 'Graft')]));
  assert.match(possible[0].cls, /pp-possible/);
  const { lines, st } = pp.chartLines(m);
  assert.equal(lines.filter(line => !line.opt).length, 5, 'one drawn line per tooth item');
  assert.equal(Object.values(st).filter(value => value === 'done').length, 2);
  assert.equal(lines.find(line => line.code === 'extraction').ref, 'ext', 'extraction drawn like «مكتمل»');
  const card = pp.toothCard(m, 16, 'ar');
  assert.match(card.text, /أُنجز 1 من 2/); assert.match(card.chips[0].label, /2026-12-01/); assert.match(card.chips[1].label, /متبقٍ/);
  assert.equal(pp.toothCard(m, 18, 'en').chips.length, 0);
});

test('الصياغة الطبية: المنجز (سن، إجراء، تاريخ) ثم المتبقي حسب المراحل — بلغتين', () => {
  const ar = pp.progressNoteLines(model(), 'ar').join('\n'), en = pp.progressNoteLines(model(), 'en').join('\n');
  assert.match(ar, /^الموقف الحالي: أُنجز 2 من 6 إجراءً \(33%\)، والمتبقي 4\./);
  assert.match(ar, /المنجز:\n- علاج عصب — السن 16 — ⁦2026-12-01⁩/);
  assert.match(ar, /المتبقي \(حسب المراحل\):\n- المعالجات الأولية: حشوة تجميلية للسن 21؛ تنظيف GBT \(الفك العلوي\)\./);
  assert.match(en, /Completed:\n- Root canal treatment — tooth #16 — 2026-12-01/);
  assert.match(en, /- PROSTHETICS: Ceramic crown on tooth #16\./);
  const all = pp.progressModel([ITEMS[0]], { items: [{ done: true, date: '2026-12-01' }] });
  assert.match(pp.progressNoteLines(all, 'ar').join('\n'), /اكتملت جميع إجراءات الخطة\./);
  assert.deepEqual(pp.progressNoteLines(pp.progressModel([], null), 'ar'), []);
});

test('ملاحظة المراجعة تحتفظ بـ«بعد الكشف السريري…» وتضيف المنجز والمتبقي والملاحظات اليدوية', () => {
  const start = reviewJs.indexOf('const PHASE_ORDER='), end = reviewJs.indexOf('function refreshShortNote');
  const names = ['active', '$', 'clinics', 'collectClinicianData', 'keptOptionalItems', 'doctorPrefix', 'TREATMENT_PHASES', 'treatmentPhase', 'procedureDisplayLabel', 'isJawScope', 'toothLabel', 'currentModel', 'progressNoteLines'];
  const note = new Function(...names, `${reviewJs.slice(start, end)};return shortMedicalNote`)(
    { id: 'p1', clinicId: 'clinic-1', patientName: 'مريض تجريبي', patientMrn: '90001', items: ITEMS },
    id => ({ reviewConfirmExamination: { checked: true }, reviewConfirmDiscussion: { checked: false } })[id], [], () => ({ clinicalNotes: 'ملاحظة يدوية' }), () => [], name => name,
    core.TREATMENT_PHASES, core.treatmentPhase, core.procedureDisplayLabel, core.isJawScope, core.toothLabel, model, pp.progressNoteLines)('ar');
  const [ar, en] = note.split('\n\n— — —\n\n');
  assert.match(ar.split('\n')[0], /^بعد الكشف السريري/);
  assert.match(ar, /المنجز:/); assert.match(ar, /المتبقي \(حسب المراحل\):/); assert.match(ar, /ملاحظات سريرية: ملاحظة يدوية/);
  assert.match(en, /Completed:/); assert.match(en.split('\n').at(-2), /^Patient: /, 'identity stays last');
});

test('القالب: رسم «progress» مستخرج آليًا من «done» (نفس الأشكال)، وأيقونة الصف حلقة تقدم، وبلا تبويبي الوضع في الخطط السريعة', () => {
  assert.ok(TPL.progress, 'progress template built');
  assert.match(TPL.progress, /class="v2-done-jaw pp-jaw"/);
  assert.match(TPL.progress, /goldG/); assert.match(TPL.progress, /class="rc"/, 'root canal lines from the same drawing');
  assert.doesNotMatch(TPL.progress, /mc\.act|white-space: nowrap/);
  assert.match(buildPy, /out\['progress'\]='<div dir="\{\{dir\}\}" class="pp-chart">'/);
  assert.match(TPL.main, /class="v2-pp-ring"[\s\S]*stroke-dasharray="\{\{p\.quick_dash\}\}"[\s\S]*\{\{p\.quick_text\}\}/);
  assert.doesNotMatch(TPL.main, /M13 3L5 14h6l-1 7 8-11h-6z/, 'lightning icon replaced');
  assert.doesNotMatch(TPL.quickplan, /modeDone|modePlan|tModeDone/, 'quick-plan screen: plan entry only');
  assert.match(TPL.done, /modeDone/, '«مكتمل» keeps its own template');
  assert.match(qpLogic, /tModePlan: L\('مساعدة الطبيب: إدخال الخطة', 'Dental assistant: enter plan'\)/, 'build output matches the published wording');
});

test('شاشة الطبيب: «تقدم الخطة العلاجية» تُجلب عند الفتح فقط (?mrn= + سجل المريض) ولا تفقد إضافة الخطة السريعة', () => {
  assert.match(ui, /quick:\(\)=>openPlanProgress\(p\.id\)/);
  const open = between(ui, 'function openPlanProgress(id){', '\n}\n');
  assert.match(open, /import\('\.\/plan-progress-view\.js\?v=20261231-link'\)/);
  assert.match(open, /addPlan:fallback/); assert.match(open, /\.catch\(fallback\)/);
  assert.doesNotMatch(open, /setInterval|setTimeout/);
  const ctx = between(dash, '  async planProgressContext(id){', '  openQuickPlanReview(');
  assert.match(ctx, /if\(!raw\|\|isZeroFileNumber\(raw\)\)return \{\.\.\.base,noFile:true\};/, 'full non-zero file number only');
  assert.match(ctx, /mrn:fileKey/); assert.match(ctx, /PATIENT_PROFILE_API/);
  assert.match(ctx, /normalizedPlanFile\(toLatinDigits\(item\.patientMrn\)\)===fileKey/);
  assert.doesNotMatch(ctx, /setInterval|setTimeout|name===|phone/);
  assert.match(ppCss, /\.pp-btn\{[^}]*min-height:48px/); assert.match(ppCss, /\.pp-close\{[^}]*width:44px;height:44px/);
  assert.match(ppCss, /html\[data-theme="dark"\] \.pp-dialog\{/);
  assert.match(ppCss, /\.pp-chart \.pp-jaw\{grid-template-columns:repeat\(8,minmax\(0,1fr\)\)!important/);
});

test('صفحة المراجعة: نصوص «معتمدة للتسعير» بدل الانتظار، البنود مطوية، والمنجز مقفل من الحذف', () => {
  for (const old of ['بانتظار مراجعة الطبيب', 'مسودة توثيق — ليست رأيًا طبيًا', 'راجع ما أرسلته مساعدة الطبيب قبل الاعتماد السريري', 'أُرسلت — بانتظار اعتماد الإدارة']) assert.doesNotMatch(reviewHtml, new RegExp(old));
  assert.match(reviewHtml, /الخطط العلاجية السريعة — التقدم والمراجعة/);
  assert.match(reviewHtml, /معتمدة للتسعير — يُتابع تقدمها من الزيارات المكتملة/);
  assert.match(reviewHtml, /id="planProgressSection"[\s\S]*class="short-note"[\s\S]*<details id="itemsFold"/, 'progress → note → folded items');
  assert.match(reviewHtml, /plan-progress-view\.css\?v=20261231-link/);
  assert.match(reviewJs, /data-review-locked/); assert.match(reviewJs, /if\(isDoneItem\(index\)\)return;active\.items\.splice\(index,1\)/);
  assert.match(reviewJs, /\$\{editable&&!done\?'':'disabled'\}/);
});

test('الطباعة/PDF: ورقة مستقلة (ترويسة، المريض، الملخص، الرسم، المراحل) على A4 — وزر الطباعة غير معطّل', () => {
  assert.match(reviewHtml, /<section id="printSheet" class="print-sheet"/);
  assert.match(reviewHtml, /<button id="printPlan" type="button" data-en="PRINT \/ PDF">/);
  assert.match(reviewJs, /\$\('printPlan'\)\.disabled=false;/);
  assert.match(reviewJs, /window\.addEventListener\('beforeprint',buildPrintSheet\);/);
  const build = between(reviewJs, 'function buildPrintSheet(){', '\n}\n');
  for (const part of ['print-head', 'print-fields', 'progressSummaryHtml', "$('shortNote')", 'print-chart', 'progressListsHtml']) assert.ok(build.includes(part), part);
  assert.match(reviewCss, /@media print\{\n  @page\{size:A4;margin:12mm\}/);
  assert.match(reviewCss, /body\.review-page>\*:not\(#printSheet\)\{display:none!important\}/);
  assert.match(reviewCss, /#printSheet\.print-sheet\{display:grid!important/);
});

test('الخطة المسعّرة: «معتمدة للتسعير» تُطبع، وغيرها مسودة للاطلاع بدل الرفض، وCtrl+P لا يقص الورقة', () => {
  assert.match(planJs, /const printApproved=\(\)=>\['approved','approved_signed'\]\.includes\(state\.meta\.status\)\|\|String\(state\.meta\.adminApprovalStatus\|\|''\)==='approved';/);
  assert.match(planJs, /if\(!printApproved\(\)&&\['draft','submitted'\]\.includes\(state\.meta\.status\)\)\{printDraft\(/);
  assert.match(planJs, /if\(missingForPrint\.length\)\{renderProgress\(\);void markSharedWithPatient\(\);printDraft\(/);
  assert.match(planJs, /window\.addEventListener\('beforeprint',\(\)=>\{if\(!document\.body\.classList\.contains\('one-page-print'\)\)/);
  assert.match(planHtml, /\.paper-wrap\{width:200mm;height:auto;overflow:visible\}body\.one-page-print \.workspace\{height:282mm\}body\.one-page-print \.paper-wrap\{height:282mm;overflow:hidden\}/);
  assert.doesNotMatch(planHtml, /\.paper-wrap\{width:200mm;height:282mm;overflow:hidden\}/);
});

test('«📤 بانتظار الإرسال للمريض»: تختفي بعد أول طباعة/مشاركة/رابط توقيع، والموقّعة مُرسلة — بلا طلبات جديدة', () => {
  const fn = between(dash, 'function patientPlanAwaitingShare(patient){', '\nfunction costedApprovalBadgeText');
  const records = {};
  const ctx = vm.createContext({ Number, String, treatmentPlanRecord: patient => records[patient.id] || null });
  vm.runInContext(fn, ctx);
  const check = (record, patient = {}) => { records.p = record; return ctx.patientPlanAwaitingShare({ id: 'p', ...patient }); };
  assert.equal(check(null), false, 'no plan, no badge');
  assert.equal(check({ planNo: 'TP-1', status: 'draft' }), true);
  assert.equal(check({ planNo: 'TP-1', status: 'draft', lastPrintedAt: 5 }), false, 'printed');
  assert.equal(check({ planNo: 'TP-1', status: 'submitted', sharedWithPatientAt: 5 }), false, 'shared');
  assert.equal(check({ planNo: 'TP-1', status: 'approved_signed' }), false, 'signed counts as sent');
  assert.equal(check({ planNo: 'TP-1', status: 'cancelled' }), false);
  assert.equal(check({ planNo: 'TP-1', status: 'draft' }, { treatmentPlanPrintedAt: 9 }), false);
  assert.doesNotMatch(fn, /request\(|fetch\(/);
  assert.match(planFn, /sharedWithPatientAt: cleanNumber\(plan\?\.meta\?\.sharedWithPatientAt, 0, Number\.MAX_SAFE_INTEGER\)/);
  assert.match(registryFn, /sharedWithPatientAt: Math\.max\(0, Number\(previous\.sharedWithPatientAt \|\| 0\), Number\(body\?\.sharedWithPatientAt \|\| 0\)\)/, 'never cleared once set');
  assert.match(planJs, /sharedWithPatientAt:state\.meta\.sharedWithPatientAt\|\|0,/, 'copied to the registry');
  const mark = between(planJs, 'function markSharedWithPatient(){', '\n    }');
  assert.match(mark, /await savePlan\(true\)/, 'existing save path (revision/expectedRevision)');
  assert.match(planJs, /recordPlanWhatsappCommunication\(\);\n      markSharedWithPatient\(\);/);
  assert.match(planJs, /startConsentPolling\(\);\n              void markSharedWithPatient\(\);/);
});

test('نافذة المعمل: «✓ حفظ وإرسال للمعمل» و«إلغاء» في شريط ثابت أسفل النافذة', () => {
  assert.match(uiCss, /#labCaseModal \.modal-card\.lab-case-modal-card>\.lab-case-actions\{position:sticky;/);
  assert.match(uiCss, /#labCaseModal \.lab-case-actions button\{min-height:44px/);
  assert.match(dash, /lang==='en'\?'✓ Save and send to the lab':'✓ حفظ وإرسال للمعمل'/);
});

test('الإصدارات: الملف المشترك في APP_SHELL ولاحقة -progress في CACHE_NAME', () => {
  assert.match(sw, /const CACHE_NAME='[^']*-progress[^']*';/);
  assert.match(sw, /'\.\/plan-progress-view\.js',\n  '\.\/plan-progress-view\.css',/);
  assert.match(reviewHtml, /quick-plan-review\.js\?v=2026121[23]-(?:progress|editappr|easyedit)/);
  assert.match(reviewJs, /from '\.\/plan-progress-view\.js\?v=20261231-link';/);
  assert.match(dash, /const V='20261(?:21[23569]|22[0236])-ui-v2-(progress|weekdays|viewfloat|reqfloat|planprice|partfree|patientsdb|desknavfix|profileibn|adminalrt|paydiscnt|plansignd|plansign2|declutter|alertsgrp|sametooth|endoadmin|bookwizrd|bookwizr2|bookwizr3|bookwizr4|otp6digit|addfromrq|schedscan|noanswer1|bookhub01|bookscrn1|bookattn1|scanclear|newpatnt1|planscntr|needcount|notifgrp1|plansumm1|bigicons1|rowicons2|iosrows1|costedpp1|fastdone1|fastdone2|fastdone3|fastdone4|fastdone5|fastdone7|fastdone8|fastdone9|fastdon10|fastdon11|fastdon12|fastdon13|fastdon14|fastdon15|fastdon16|fastdon17|fastdon18|fastdon19|fastdon20|fastdon21)'/);
});

test('الخطة المسعّرة المعتمدة تُربط بالتقدم من أوامر الدفع — للعرض فقط، وبلا أرقام أسنان تُطابَق بالإجراء والعدد', async () => {
  const { readFile } = await import('node:fs/promises');
  // بيانات مصطنعة
  const plan = { meta: { planNo: 'TP-TEST-9', status: 'approved' }, phases: [
    { kind: 'initial', items: [
      { code: 'cosmetic-filling', service: 'حشوة تجميلية', teeth: [], qty: 3, type: 'billable' },
      { code: 'root-canal', service: 'علاج عصب', teeth: ['16'], qty: 1, type: 'billable' },
      { code: 'xray', service: 'أشعة', teeth: [], qty: 1, type: 'included' },
      { code: '', service: '', teeth: [], qty: 1 } ] },
    { kind: 'prosthetic', items: [{ code: 'ceramic-crown', service: 'تركيب تاج', teeth: ['16', '26'], qty: 2, type: 'billable' }] } ] };
  const items = pp.costedPlanItems(plan);
  assert.deepEqual(items.map(item => `${item.procedureId}:${item.toothNumber}`), ['cosmetic-filling:', 'cosmetic-filling:', 'cosmetic-filling:', 'root-canal:16', 'ceramic-crown:16', 'ceramic-crown:26'], 'المشمول والفارغ خارج العد، وبلا سن يتكرر بعدده');
  const visits = [
    { date: '2026-11-01', paymentItems: [{ code: 'cosmetic-filling', teeth: [], quantity: 1 }] },          // قبل الخطة: لا يُحتسب
    { date: '2026-12-01', paymentItems: [{ code: 'cosmetic-filling', teeth: [], quantity: 2 }, { code: 'root-canal', teeth: [], quantity: 1 }] },
    { date: '2026-12-10', paymentItems: [{ code: 'ceramic-crown', teeth: ['26'], quantity: 1 }] } ];
  const model = pp.buildCostedProgress(plan, visits, '2026-11-20');
  assert.equal(model.total, 6); assert.equal(model.done, 4, 'حشوتان بالعدد + عصب بلا سن (مطابقة مرنة) + تاج على السن 26');
  assert.deepEqual(model.entries.map(entry => entry.done), [true, true, false, true, false, true]);
  assert.equal(pp.buildCostedProgress(plan, [], '2026-11-20').done, 0, 'بلا أمر دفع لا يتغير شيء');
  assert.deepEqual(pp.COSTED_APPROVED, ['approved', 'approved_signed']);
  // الخطة السريعة تبقى مطابقتها صارمة بالسن، وبلا سن تُحتسب بالعدد
  const strict = core.quickPlanProgress([{ procedureId: 'root-canal', toothNumber: '16' }], [{ date: '2026-12-01', entries: [{ code: 'root-canal', teeth: [] }] }]);
  assert.equal(strict.done, 0);
  assert.equal(core.quickPlanProgress([{ procedureId: 'cosmetic-filling', toothNumber: 'FULL' }, { procedureId: 'cosmetic-filling', toothNumber: 'FULL' }], [{ date: '2026-12-01', entries: [{ code: 'cosmetic-filling', teeth: [], quantity: 2 }] }]).done, 2);
  const [dash, ui, view] = await Promise.all(['dashboard.js', 'ui-v2.js', 'plan-progress-view.js'].map(name => readFile(new URL(`../${name}`, import.meta.url), 'utf8')));
  const bridge = dash.slice(dash.indexOf('async planProgressContext(id)'), dash.indexOf('openQuickPlanReview(id,plan)'));
  assert.match(bridge, /\['approved','approved_signed'\]\.includes\(status\)/, 'المعتمدة فقط'); assert.match(bridge, /costed:true/);
  assert.doesNotMatch(bridge, /method:'(?:POST|PUT|PATCH|DELETE)'|phone|mobile/, 'قراءة فقط وبلا جوال');
  assert.match(ui, /costed:\(\)=>B\.openPlan\(id\)/); assert.match(ui, /plan-progress-view\.js\?v=20261231-link/);
  assert.match(view, /المصدر: الخطة المسعّرة المعتمدة/); assert.doesNotMatch(view, /fetch\(|localStorage|sessionStorage/);
});
