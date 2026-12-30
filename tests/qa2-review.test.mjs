// QA2 — review page, share image, share text, plans center and costed-plan display.
// Fictional data only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import * as core from '../quick-plan-core.js';
import { __test as quickPlansTest } from '../netlify/functions/quick-treatment-plans.mjs';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const [reviewJs, reviewHtml, reviewCss, centerJs, centerHtml, planJs, planHtml] = await Promise.all([
  read('quick-plan-review.js'), read('quick-plan-review.html'), read('quick-plan-review.css'),
  read('treatment-plans.js'), read('treatment-plans.html'), read('treatment-plan.js'), read('treatment-plan.html')
]);

const ITEMS = [
  { toothNumber: '48', procedureId: 'extraction', officialName: 'خلع الأسنان', officialNameEn: 'Tooth extraction', category: 'implant' },
  { toothNumber: '48', procedureId: 'extraction', officialName: 'خلع الأسنان', officialNameEn: 'Tooth extraction', category: 'implant' },
  { toothNumber: 'UPPER', procedureId: 'cleaning-gbt', officialName: 'تنظيف أسنان GBT', officialNameEn: 'GBT dental cleaning', category: 'initial' },
  { toothNumber: '', procedureId: 'root-canal', officialName: 'علاج عصب', officialNameEn: 'Root canal treatment', category: 'initial' },
  { toothNumber: '16', procedureId: 'root-canal', officialName: 'علاج عصب', officialNameEn: 'Root canal treatment', category: 'initial' }
];

function noteFactory({ items = ITEMS, optional = [], exam = true, discussed = false } = {}) {
  const start = reviewJs.indexOf('const PHASE_ORDER='), end = reviewJs.indexOf('function refreshShortNote');
  assert.ok(start > 0 && end > start);
  const names = ['active', '$', 'clinics', 'collectClinicianData', 'keptOptionalItems', 'doctorPrefix', 'TREATMENT_PHASES', 'treatmentPhase', 'procedureDisplayLabel', 'isJawScope', 'toothLabel'];
  const active = { id: 'p1', clinicId: 'clinic-1', patientName: 'مريض تجريبي', patientMrn: '90001', patientAge: 35, items };
  const $ = id => ({ reviewConfirmExamination: { checked: exam }, reviewConfirmDiscussion: { checked: discussed } })[id];
  const doctorPrefix = (name, lang) => /^(د\.|dr)/i.test(name) ? name : `${lang === 'ar' ? 'د.' : 'Dr.'} ${name}`;
  return new Function(...names, `${reviewJs.slice(start, end)};return {shortMedicalNote,groupedPlan}`)(
    active, $, [{ id: 'clinic-1', doctorName: 'د. تجريبي' }], () => ({}), () => optional, doctorPrefix,
    core.TREATMENT_PHASES, core.treatmentPhase, core.procedureDisplayLabel, core.isJawScope, core.toothLabel);
}

test('#5 #6 #2 #4: the medical note starts with the examination sentence, ends with identity, counts duplicates, words scopes', () => {
  const { shortMedicalNote } = noteFactory({ optional: [{ toothNumber: '46', procedureId: 'bone-graft', officialName: 'تطعيم عظمي', officialNameEn: 'Bone graft' }] });
  const note = shortMedicalNote();
  const [en, ar] = note.split('\n\n— — —\n\n').map(part => part.split('\n'));
  assert.match(en[0], /^After clinical examination/);
  assert.match(ar[0], /^بعد الكشف السريري/);
  assert.match(en.at(-2), /^Patient: مريض تجريبي · MRN 90001/);
  assert.match(ar.at(-2), /^المريض: /);
  assert.match(note, /#48 ×2/);
  assert.match(note, /Upper arch/);
  assert.match(note, /الفك العلوي/);
  assert.doesNotMatch(note, /UPPER|LOWER|FULL/);
  assert.match(note, /no tooth ×1/);
  assert.match(note, /بلا سن ×1/);
  assert.match(note, /Possible additional procedures, to be confirmed: Bone graft \(Tooth #46\)/);
  assert.match(note, /إجراءات محتملة تُؤكَّد لاحقًا: تطعيم عظمي \(السن 46\)/);
});

test('#1 share image: long teeth lines wrap, height follows content, one tooth says «السن»', async () => {
  const { __test } = await import('../quick-plan-share-image.js');
  const ctx = { font: '', measureText: text => ({ width: String(text).length * 14 }) };
  const teeth = `الأسنان: ${Array.from({ length: 28 }, (_, index) => 11 + index).join('، ')}`;
  const base = { patientName: 'مريض', date: '2026/12/12', doctor: 'د. تجريبي', draft: false };
  const short = __test.layoutBody(ctx, { ...base, groups: [{ phase: 'initial', title: 'ت', rows: [{ label: 'حشوة', teeth: 'السن 16' }] }] }, false);
  const long = __test.layoutBody(ctx, { ...base, groups: [{ phase: 'initial', title: 'ت', rows: [{ label: 'حشوة', labelEn: 'Cosmetic filling', teeth }] }] }, false);
  assert.ok(__test.wrap(ctx, teeth, 856).length > 1, 'the teeth line wraps');
  assert.ok(long > short + 80, 'height grows with wrapped teeth and the English line');
  assert.ok(short < 900, 'no fixed empty bottom area');
  assert.match(reviewJs, /teeth\.length>1\?'الأسنان':'السن'/);
  assert.match(reviewJs, /labelEn:group\.labelEn&&group\.labelEn!==group\.label\?group\.labelEn:''/, '#3 English name on its own line');
  assert.match(reviewJs, /\\u2068\$\{group\.label\}\\u2069 × \$\{group\.count\}/, '#3 Arabic label isolated');
});

test('#16 approved share text: no draft prefix, readable names, scope words; drafts unchanged', () => {
  const approved = core.generateWhatsAppText(ITEMS.filter(item => item.toothNumber), 'fdi', { approved: true });
  assert.doesNotMatch(approved, new RegExp(core.DRAFT_NOTICE));
  assert.match(approved, /#48 – Tooth extraction/);
  assert.match(approved, /Upper arch – GBT dental cleaning/);
  assert.doesNotMatch(approved, /– extraction|cleaning-gbt/);
  assert.match(core.generateWhatsAppText(ITEMS, 'fdi'), new RegExp(core.DRAFT_NOTICE));
  const server = quickPlansTest.generated({ status: 'approved', numberingSystem: 'fdi', items: ITEMS.filter(item => item.toothNumber), clinicianData: {}, outputOverrides: { whatsappText: `${core.DRAFT_NOTICE}\n\nCustom` } });
  assert.equal(server.whatsappText, 'Custom');
  const pending = quickPlansTest.generated({ status: 'pending_review', numberingSystem: 'fdi', items: ITEMS.filter(item => item.toothNumber), clinicianData: {} });
  assert.match(pending.whatsappText, new RegExp(core.DRAFT_NOTICE));
});

test('#7-#13 review page: save lock, conflict panel, dirty guard, approve dialog, toast without jump, note kept, bilingual errors', () => {
  assert.match(reviewJs, /async function runSave\(kind\)\{\n  if\(!active\|\|saving\)return;/);
  assert.match(reviewJs, /\$\('closeEditor'\)\.disabled=saving/);
  assert.match(reviewJs, /request\(`\/api\/quick-treatment-plans\?clinic=\$\{encodeURIComponent\(active\.clinicId\)\}&id=\$\{encodeURIComponent\(active\.id\)\}`\)/, 'reload uses GET ?id=');
  assert.match(reviewJs, /function applyMineToLatest\(\)/);
  assert.match(reviewJs, /window\.addEventListener\('beforeunload'/);
  assert.match(reviewJs, /يمكن تعديل الخطة بعد الاعتماد من زر التعديل\.','The plan can still be edited after approval from the edit button\./);
  assert.match(reviewJs, /التأكيدات اختيارية\./, 'owner decision: confirmations optional');
  assert.doesNotMatch(reviewJs, /scrollTo\(\{top:0/);
  assert.match(reviewJs, /toast\(kind==='approve'\?L\('اعتُمدت ✓','Approved ✓'\):L\('حُفظ ✓','Saved ✓'\)\)/);
  assert.match(reviewJs, /openPlan\(active,\{keepNote:true\}\)/);
  assert.match(reviewJs, /async function readJson\(response\)\{try\{return await response\.json\(\)\}catch\{return\{\}\}\}/, '502 HTML does not crash JSON parsing');
  assert.match(reviewJs, /\$\('reviewError'\)\.scrollIntoView/);
  assert.match(reviewHtml, /id="conflictPanel"/);
  assert.match(reviewHtml, /id="reviewDialog"/);
  assert.match(reviewHtml, /id="openCostPlan"/);
  assert.match(reviewHtml, /id="backToDashboard"/);
  assert.match(reviewHtml, /<div id="reviewError"[^>]*><\/div><footer class="editor-actions">/, 'errors sit next to the action bar');
});

test('#14 #15 review page is bilingual (Arabic default, RTL, ?lang=), 44px targets, compact reorder on mobile, normalized teeth', () => {
  assert.match(reviewHtml, /<html lang="ar" dir="rtl">/);
  assert.match(reviewJs, /urlParams\.get\('lang'\)==='en'\?'en'/);
  assert.match(reviewJs, /localStorage\.getItem\('bestcare_lang'\)/);
  for (const marker of ['حفظ التعديلات', 'اعتماد الخطة العلاجية', 'بنود محتملة', 'العودة للوحة']) assert.match(reviewHtml, new RegExp(marker));
  assert.match(reviewCss, /\.review-editor \.card-actions button\{width:44px!important;height:44px!important/);
  assert.match(reviewCss, /\.generated-output article>div button\{min-height:44px/);
  assert.match(reviewCss, /\.review-editor \.card-actions \.move-select\{display:inline-block\}/);
  assert.match(reviewJs, /data-move-to/);
  assert.match(reviewJs, /normalized=normalizeToothOrScope\(raw,active\?\.numberingSystem\|\|'fdi',item\.procedureId\);item\.toothNumber=normalized\|\|raw/);
  assert.match(reviewJs, /<bdi>/);
});

test('#17 #18 plans center: back link targeted by id, review link kept; no «د. د.»', () => {
  assert.match(centerHtml, /<a id="backToAdmin" class="btn" href="\.\/\?view=admin">/);
  assert.match(centerHtml, /<a class="btn" href="\.\/quick-plan-review\.html">مراجعة الخطط السريعة<\/a>/);
  assert.match(centerJs, /link\.href=backTarget\(\)/);
  assert.doesNotMatch(centerJs, /document\.querySelector\('\.topbar a\.btn'\)\.href/);
  const source = centerJs.match(/const doctorName=name=>\{[^\n]*\};/)[0];
  for (const language of ['ar', 'en']) {
    const doctorName = new Function('tr', `${source};return doctorName`)(value => language === 'en' && value === 'د.' ? 'Dr.' : value);
    assert.equal(doctorName('د. تجريبي'), 'د. تجريبي');
    assert.equal(doctorName('Dr. Test'), 'Dr. Test');
    assert.equal(doctorName('تجريبي'), language === 'en' ? 'Dr. تجريبي' : 'د. تجريبي');
  }
});

test('#19 #20 costed plan shows teeth/jaw scope read-only, mobile paper fits, banner for administration approval', () => {
  const source = planJs.match(/const JAW_SCOPE_TEXT=[\s\S]*?\n    \}\n/)[0];
  const itemTeethText = new Function('uiLang', `${source};return itemTeethText`)('ar');
  assert.equal(itemTeethText({ teeth: ['22', '23'] }), 'الأسنان 22، 23');
  assert.equal(itemTeethText({ teeth: ['34'] }), 'السن 34');
  assert.equal(itemTeethText({ teeth: [], scopes: ['UPPER', 'LOWER'] }), 'الفك العلوي، الفك السفلي');
  assert.equal(new Function('uiLang', `${source};return itemTeethText`)('en')({ teeth: ['34'], scopes: ['FULL'] }), 'Tooth #34 · Full mouth');
  assert.match(planJs, /<div class="item-teeth" dir="auto">/);
  assert.match(planHtml, /@media screen and \(max-width:820px\)\{\n      \.paper-wrap\{min-width:0;max-width:100%\}\n      \.paper\{width:100%!important/);
  assert.match(planHtml, /\.floating-plan-action\{width:56px!important/);
  assert.match(planHtml, /id="adminApprovalBanner"/);
  // التعديل النهائي للمالك 2026-12-12: لا زر اعتماد — «✓ معتمدة للتسعير» + مشاركة فقط
  assert.match(planJs, /tr\('✓ معتمدة للتسعير — أرسلتها مساعدة الطبيب','✓ Approved for pricing — sent by the dental assistant'\)/, 'owner final 2026-12-12: approved by the submission');
  assert.doesNotMatch(planJs, /id="adminApproveBtn">/, 'no approval button any more');
  assert.match(planJs, /const admin=workflowRole\(\)==='admin'&&currentUser\?\.role==='admin'/);
  assert.match(planJs, /fetch\(ADMIN_APPROVAL_API,\{method:'POST'/);
});
