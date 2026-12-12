// جولة QA الثانية — شاشة الممرضة (الخطة العلاجية السريعة). بيانات مصطنعة فقط.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { DEFAULT_CATALOG_ITEMS, QUICK_PLAN_REQUIRED_IDS, withRequiredCatalogItems } from '../procedure-catalog-defaults.js';
import { normalizeCatalogItems, DEFAULT_CATALOG_ITEMS as SERVER_DEFAULTS } from '../netlify/functions/treatment-catalog.mjs';
import { __test as planApi } from '../netlify/functions/quick-treatment-plans.mjs';
import { normalizeToothOrScope } from '../quick-plan-core.js';

const read = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
const byId = id => DEFAULT_CATALOG_ITEMS.find(item => item.id === id);
const templates = async () => { const src = await read('ui-v2-templates.js'); return JSON.parse(src.slice(src.indexOf('(') + 1, src.lastIndexOf(')'))); };
const layerCodes = async () => { const layer = await read('ui-v2-quickplan.js'); return JSON.parse(layer.match(/const CODES=(\{[^}]+\});/)[1].replace(/'/g, '"')); };

// شيفرة الطبقة الخالصة (النطاقات ونص المرآة) تُقيَّم معزولة ببيانات مصطنعة
async function layerHarness(catalogIds = null) {
  const layer = await read('ui-v2-quickplan.js');
  const start = layer.indexOf('const CODES='), end = layer.indexOf('function syncEntry(');
  const body = layer.slice(start, end).replace('const logic=new Logic();', 'const logic={state:{lang:"ar",lines:[]}};').replace(/logic\.state=\{[^\n]*\n/, '');
  const window = {};
  return new Function('window', 'bridge', 'doc', `let notice='',info='',busy=false,submitSeen=false,textOpen=false,lastMirror=null,lastShownError='',planState={};${body.replace(/let notice=[^\n]*\n/, '')}return{logic,lineScopes,chartRows,mirrorText,itemLabel,optional:()=>window.BestCareQuickPlanOptional()};`)(window, catalogIds ? { catalog: () => catalogIds.map(id => ({ id })) } : null, {});
}

test('1) الطقم المتحرك وقالب حماية العضة وتحويل التقويم في القائمة الافتراضية بتصنيفها الصحيح، وكل رموز شاشة الممرضة موجودة', async () => {
  assert.equal(byId('removable-denture')?.category, 'prosthetic');
  assert.equal(byId('night-guard')?.category, 'prosthetic');
  assert.equal(byId('ortho-referral')?.category, 'initial');
  const codes = await layerCodes();
  for (const code of Object.values(codes)) assert.ok(byId(code), `missing default catalog row: ${code}`);
  assert.deepEqual(SERVER_DEFAULTS.map(item => item.id), DEFAULT_CATALOG_ITEMS.map(item => item.id));
  const server = await read('netlify/functions/treatment-catalog.mjs');
  for (const code of ['removable-denture', 'night-guard', 'ortho-referral']) assert.match(server, new RegExp(`\\['${code}', `), `server legacy default list lacks ${code}`);
  const plan = planApi.validateItems([
    { procedureId: 'removable-denture', toothNumber: 'UPPER' },
    { procedureId: 'night-guard', toothNumber: 'LOWER' },
    { procedureId: 'ortho-referral', toothNumber: 'FULL' }
  ], DEFAULT_CATALOG_ITEMS, 'fdi');
  assert.equal(plan.error, undefined);
  assert.deepEqual(plan.items.map(item => [item.procedureId, item.toothNumber, item.category]), [['removable-denture', 'UPPER', 'prosthetic'], ['night-guard', 'LOWER', 'prosthetic'], ['ortho-referral', 'FULL', 'initial']]);
});

test('1) قائمة عيادة محفوظة تفتقد الرموز المطلوبة تُكمَّل عند القراءة دون تغيير بنودها أو أسعارها', () => {
  const stored = [
    { id: 'root-canal', name: 'علاج عصب', category: 'initial', beforePrice: 900, afterPrice: 700 },
    { id: 'night-guard', name: 'قالب حماية خاص', category: 'prosthetic', afterPrice: 350, status: 'inactive' }
  ];
  const items = normalizeCatalogItems(stored);
  const get = id => items.find(item => item.id === id);
  assert.equal(get('root-canal').afterPrice, 700);
  assert.equal(get('root-canal').beforePrice, 900);
  assert.equal(get('night-guard').name, 'قالب حماية خاص');
  assert.equal(get('night-guard').afterPrice, 350);
  assert.equal(get('night-guard').status, 'inactive');
  for (const id of QUICK_PLAN_REQUIRED_IDS) assert.equal(items.filter(item => item.id === id).length, 1, id);
  assert.equal(get('removable-denture').afterPrice, '');
  // القائمة المكتملة لا تتكرر بنودها
  assert.equal(withRequiredCatalogItems(items).length, items.length);
  // خطة الممرضة على قائمة محفوظة قديمة لم تعد تُرفض بـ400
  assert.equal(planApi.validateItems([{ procedureId: 'removable-denture', toothNumber: 'UPPER' }], items, 'fdi').error, undefined);
});

test('1) تصنيف البنود بلا فئة: الطقم وقالب الحماية تركيبات، وإزالة الزرعة جراحة', () => {
  const items = normalizeCatalogItems([
    { id: 'removable-denture', name: 'طقم متحرك' }, { id: 'night-guard', name: 'قالب حماية العضة' },
    { id: 'custom-1', name: 'طقم جزئي' }, { id: 'implant-removal', name: 'إزالة زرعة' }, { id: 'ortho-referral', name: 'تحويل للتقويم' }
  ]);
  const cat = id => items.find(item => item.id === id).category;
  assert.equal(cat('removable-denture'), 'prosthetic');
  assert.equal(cat('night-guard'), 'prosthetic');
  assert.equal(cat('custom-1'), 'prosthetic');
  assert.equal(cat('implant-removal'), 'implant');
  assert.equal(cat('ortho-referral'), 'initial');
});

test('2) رموز «تركيبة على زرعة قديمة» و«إزالة زرعة» و«حل مشكلة إجراء سابق» موجودة ومربوطة بأسماء الواجهة', async () => {
  const codes = await layerCodes();
  assert.equal(codes['تركيبة على زرعة قديمة'], 'prosthesis-old-implant');
  assert.equal(codes['إزالة زرعة'], 'implant-removal');
  assert.equal(codes['حل مشكلة إجراء سابق'], 'fix-previous-procedure');
  assert.equal(byId('prosthesis-old-implant').category, 'prosthetic');
  assert.equal(byId('implant-removal').category, 'implant');
  assert.equal(byId('fix-previous-procedure').category, 'initial');
  for (const id of ['prosthesis-old-implant', 'implant-removal', 'fix-previous-procedure']) assert.ok(byId(id).nameEn && byId(id).beforePrice === '' && byId(id).afterPrice === '', id);
  // «حل مشكلة إجراء سابق» بلا سن يُحفظ للفم كاملًا
  assert.equal(normalizeToothOrScope('FULL', 'fdi', 'fix-previous-procedure'), 'FULL');
  assert.equal(normalizeToothOrScope('FULL', 'fdi', 'implant-removal'), null);
});

test('3) قالب التبييض «فوق وتحت» بند واحد للفم كاملًا، وسعره الافتراضي 1000 قبل الخصم و600 بعده', async () => {
  const trays = byId('whitening-trays');
  assert.equal(trays.beforePrice, 1000);
  assert.equal(trays.afterPrice, 600);
  const h = await layerHarness();
  h.logic.state.lines = [{ id: 1, proc: 'قالب تبييض', teeth: [], ph: 1, jaw: 'b', tag: 'الفكّان', tagEn: 'Both jaws' }];
  assert.deepEqual(h.chartRows().map(row => [row.procedureId, row.toothNumber]), [['whitening-trays', 'FULL']]);
  const layer = await read('ui-v2-quickplan.js');
  assert.match(layer, /وقالب التبييض «فوق وتحت» وحدة واحدة للفكين/);
  assert.match(layer, /whitening trays “upper \+ lower” are one unit for both jaws/);
});

test('3) الطقم وقالب الحماية يحفظان الفك: «الكل» لقالب الحماية قالبان علوي وسفلي، والطقم يحتفظ بوصف الفك', async () => {
  const h = await layerHarness();
  h.logic.state.lines = [
    { id: 1, proc: 'قالب حماية العضة', teeth: [], ph: 3, jaw: 'b', tag: 'الفكّان', tagEn: 'Both jaws' },
    { id: 2, proc: 'طقم متحرك', teeth: [], ph: 3, jaw: 'l', tag: 'سفلي · 4 أسنان', tagEn: 'Lower · 4 teeth' }
  ];
  const rows = h.chartRows();
  assert.deepEqual(rows.map(row => [row.procedureId, row.toothNumber]), [['night-guard', 'UPPER'], ['night-guard', 'LOWER'], ['removable-denture', 'LOWER']]);
  assert.match(rows[2].label, /سفلي · 4 أسنان \/ Lower · 4 teeth/);
});

test('4) أخطاء الإرسال تظهر بجانب زر الإرسال (role=alert) بنص مفهوم بدل الرسائل الخام، والـJSON يُقرأ بأمان', async () => {
  const script = await read('quick-plan.js');
  const start = script.indexOf('const ERROR_TEXT='), end = script.indexOf('const errorFrom=');
  const friendly = new Function('lang', `let language=lang;${script.slice(start, end)}return friendlyError;`);
  const ar = friendly('ar'), en = friendly('en');
  assert.match(ar('Failed to fetch'), /تعذّر الاتصال بالخادم/);
  assert.match(en('Failed to fetch'), /Could not reach the server/);
  assert.match(ar("Unexpected token '<', \"<!DOCTYPE \"... is not valid JSON"), /ردّ غير متوقع/);
  assert.match(ar('Internal error'), /خطأ مؤقت في الخادم/);
  assert.match(ar('Revision conflict'), /تعارض/);
  assert.match(ar('Idempotency key already used for a different submission'), /نسخة سابقة/);
  assert.match(ar('Unknown procedure', ['طقم متحرك / Removable denture']), /قائمة إجراءات العيادة.*: طقم متحرك/);
  assert.equal(/[A-Za-z]/.test(ar('Some unexpected English failure')), false);
  assert.equal(ar('رسالة عربية'), 'رسالة عربية');
  assert.doesNotMatch(script, /await response\.json\(\)[;,]/);
  assert.doesNotMatch(script, /=await (session|response)\.json\(\)(?!\.catch)/);
  const T = await templates();
  assert.match(T.quickplan, /\{\{sendLabel\}\}<\/button><div id="qpSendSlot" data-keep="1"/);
  const layer = await read('ui-v2-quickplan.js');
  assert.match(layer, /make\('div','qp-send-alert',\{role:'alert'\}\)/);
  assert.match(layer, /slots\.alert\.scrollIntoView\(\{block:'center'/);
  assert.doesNotMatch(layer, /selText:message/);
});

test('5) الإرسال يتحقق من قائمة العيادة المحمَّلة ويسمّي الناقص، والبند المحتمل الموقوف يُتخطى بملاحظة ولا يُسقط الخطة', async () => {
  const layer = await read('ui-v2-quickplan.js');
  assert.match(layer, /const ids=catalogIds\(\);/);
  assert.match(layer, /lines\.filter\(line=>!CODES\[line\.proc\]\|\|!ids\.has\(CODES\[line\.proc\]\)\)/);
  assert.match(layer, /if\(missing\.length\)\{notice=L\(`غير موجود أو موقوف في قائمة إجراءات العيادة: \$\{missing\.join/);
  assert.match(layer, /سيُرسل دون البند المحتمل/);
  const h = await layerHarness(['implant-surgery', 'implant-prosthetic-abutment', 'implant-crown', 'sinus-lift']);
  h.logic.state.lines = [
    { id: 1000, proc: 'زراعة — الجزء الجراحي', teeth: [16], ph: 2, ref: 'imp' },
    { id: 1003, proc: 'تطعيم عظمي', teeth: [16], ph: 2, link: 1000, opt: true },
    { id: 1004, proc: 'رفع جيب أنفي', teeth: [16], ph: 2, link: 1000, opt: true }
  ];
  assert.deepEqual(h.optional().map(item => [item.procedureId, item.toothNumber]), [['sinus-lift', '16']]);
});

test('6) نص الخطة مرآة للقراءة فقط بأسماء عربية/إنجليزية وما يُرسل هو بنود المخطط نفسها', async () => {
  const h = await layerHarness();
  h.logic.state.lines = [
    { id: 1, proc: 'علاج عصب', teeth: [36, 14], ph: 1 },
    { id: 2, proc: 'تحويل: تقويم', teeth: [], ph: 4, ref: 'ortho' },
    { id: 3, proc: 'تطعيم عظمي', teeth: [46], ph: 2, opt: true }
  ];
  assert.equal(h.mirrorText(), 'علاج عصب / Root canal: 14، 36\nتحويل: تقويم / Referral: orthodontics: كامل الفم / Full mouth\nمحتمل / Possible: تطعيم عظمي / Bone graft: 46');
  assert.deepEqual(h.chartRows().map(row => [row.procedureId, row.toothNumber]), [['root-canal', '36'], ['root-canal', '14'], ['ortho-referral', 'FULL']]);
  const script = await read('quick-plan.js');
  assert.match(script, /function parse\(\)\{if\(chartSource\)\{items=chartItems\(\);render\(\);return\}/);
  assert.match(script, /\$\('quickEntry'\)\.readOnly=Boolean\(chartSource\)/);
  const css = await read('quick-plan-runtime.css');
  assert.doesNotMatch(css, /qp-v2-legacy #quickPlanForm\{display:block/);
  const layer = await read('ui-v2-quickplan.js');
  assert.doesNotMatch(layer, /qp-v2-legacy/);
  assert.match(layer, /if\(bridge\)bridge\.setChartSource\(chartRows\);/);
});

test('7) حذف الزراعة يُبقي الخلع المرتبط ويحذف دعامتها وتاجها وبنودها المحتملة فقط', async () => {
  const source = await read('ui-v2-quickplan-logic.js');
  const context = { window: {} }; vm.createContext(context); vm.runInContext(source, context);
  const plan = new context.window.BestCareQuickPlan();
  plan.state = { lang: 'ar', mode: 'plan', sel: [], lines: [
    { id: 1010, proc: 'خلع', teeth: [16], ph: 2, ref: 'ext', link: 2000 },
    { id: 2000, proc: 'زراعة — الجزء الجراحي', teeth: [16], ph: 2, ref: 'imp' },
    { id: 2001, proc: 'دعامة زراعة', teeth: [16], ph: 3, link: 2000 },
    { id: 2002, proc: 'تاج سيراميك فوق الزرعة', teeth: [16], ph: 3, link: 2000 },
    { id: 2003, proc: 'تطعيم عظمي', teeth: [16], ph: 2, link: 2000, opt: true },
    { id: 2004, proc: 'رفع جيب أنفي', teeth: [16], ph: 2, link: 2000, opt: true },
    { id: 3000, proc: 'علاج عصب', teeth: [11], ph: 1 }
  ] };
  const row = plan.renderVals().flat.find(item => item.isRow && item.proc === 'زراعة — الجزء الجراحي');
  row.chips[0].remove();
  assert.deepEqual(plan.state.lines.map(line => line.proc), ['خلع', 'علاج عصب']);
  assert.equal(plan.state.lines[0].teeth[0], 16);
  assert.equal(plan.state.lines[0].link, undefined);
  const build = await read('tools/build-ui-v2-templates.py');
  assert.match(build, /x\.link === l\.id && x\.ref === 'ext'/);
});

test('8) أثناء الإرسال: «جارٍ الإرسال…»، الزر معطّل وaria-busy، والمخطط مقفل', async () => {
  const T = await templates();
  assert.match(T.quickplan, /id="qpSend" aria-busy="\{\{sendBusy\}\}" onClick="\{\{ send \}\}"/);
  const layer = await read('ui-v2-quickplan.js');
  assert.match(layer, /busy\?L\('جارٍ الإرسال…','Sending…'\)/);
  assert.match(layer, /sendButton\.disabled=busy;sendButton\.setAttribute\('aria-busy',busy\?'true':'false'\)/);
  assert.match(layer, /doc\.addEventListener\('click',event=>\{if\(!busy\|\|!root\.contains\(event\.target\)/);
  assert.match(layer, /if\(busy&&submitSeen&&!planState\.submitting\)busy=false/);
  const css = await read('quick-plan-runtime.css');
  assert.match(css, /#qpV2\.qp-busy \[data-act\]:not\(#qpSend\)/);
});

test('9) مسودة الجلسة: مفتاحها العيادة|رقم الملف وفيها البنود ومفتاح منع التكرار فقط، وتنبيه قبل مغادرة خطة غير مرسلة', async () => {
  const layer = await read('ui-v2-quickplan.js');
  assert.match(layer, /const DRAFT_PREFIX='bestcare_qp_draft:'/);
  assert.match(layer, /JSON\.stringify\(\{items:lines\.map\(cleanLine\),idempotencyKey:/);
  assert.doesNotMatch(layer.slice(layer.indexOf('const cleanLine='), layer.indexOf('const validLine=')), /name|mrn|patient/i);
  assert.match(layer, /window\.addEventListener\('beforeunload'/);
  assert.match(layer, /if\(planState\.sent&&!previous\.sent\)\{clearDraft/);
  assert.match(layer, /if\(!\(logic\.state\.lines\|\|\[\]\)\.length\)restoreDraft\(draftKey\)/);
  assert.doesNotMatch(layer, /localStorage/);
  const script = await read('quick-plan.js');
  assert.match(script, /const currentPatientKey=\(\)=>`\$\{\$\('clinicId'\)\.value\}\|\$\{normalizeMrn\(\$\('patientMrn'\)\.value\)\}`/);
  assert.match(script, /setIdempotencyKey\(value\)\{if\(\/\^\[a-zA-Z0-9\._:-\]\{8,100\}\$\/\.test/);
});

test('10) خطة بانتظار المراجعة لنفس رقم الملف تمامًا تُعرض بتنبيه يفتحها، بقراءة واحدة عند العثور على المريض', async () => {
  const script = await read('quick-plan.js');
  const start = script.indexOf('async function checkPendingPlan('), end = script.indexOf('function resolvedItems(');
  const normalizeMrn = value => String(value ?? '').replace(/[\s-]/g, '').toUpperCase();
  let calls = 0;
  const plans = [
    { id: 'a'.repeat(64), patientMrn: '090001', status: 'pending_review', createdAt: 5 },
    { id: 'b'.repeat(64), patientMrn: '90001', status: 'approved', createdAt: 6 },
    { id: 'c'.repeat(64), patientMrn: '90001', status: 'pending_review', createdAt: 4 }
  ];
  const h = new Function('normalizeMrn', 'request', `let previewMode=false,pendingPlan=null,pendingPlanKey='',duplicateBlockKey='',patientLookupKey='clinic-1|90001';const currentPatientKey=()=>'clinic-1|90001',emitQuickPlanState=()=>{},updateReady=()=>{};${script.slice(start, end)}return{run:()=>checkPendingPlan('clinic-1','90001','clinic-1|90001'),get:()=>pendingPlan};`)(normalizeMrn, async () => { calls++; return { ok: true, json: async () => ({ plans }) }; });
  await h.run(); await h.run();
  assert.equal(calls, 1);
  assert.equal(h.get().id, 'c'.repeat(64));
  assert.equal(h.get().href, `./quick-plan-review.html?clinic=clinic-1&id=${'c'.repeat(64)}`);
  const layer = await read('ui-v2-quickplan.js');
  // قرار المالك 2026-12-12: اللافتة تذكر الإدارة فقط (إرسال الممرضة = اعتماد الطبيب)
  assert.match(layer, /✓ أُرسلت واعتُمدت للتسعير — خطة اليوم لهذا المريض · فتح وتعديل/);
  assert.match(layer, /Sent and approved for pricing — today’s plan for this patient · open and edit/);
  const T = await templates();
  assert.match(T.quickplan, /<div id="qpPendingSlot" data-keep="1"/);
});

test('11) صورة المشاركة تأخذ اسم المريض من الحقل وطبيب العيادة بلا «د. د.» ولا «د. غرفة»', async () => {
  const layer = await read('ui-v2-quickplan.js');
  const start = layer.indexOf('function shareDoctor(){'), end = layer.indexOf('function shareData(){');
  const doctor = value => new Function('bridge', '$', `${layer.slice(start, end)}return shareDoctor();`)({ dentistName: () => value }, () => null);
  assert.equal(doctor('أحمد تجريبي'), 'د. أحمد تجريبي');
  assert.equal(doctor('د. أحمد تجريبي'), 'د. أحمد تجريبي');
  assert.equal(doctor('Dr. Sample'), 'Dr. Sample');
  assert.equal(doctor(''), '');
  assert.match(layer, /const name=String\(\(bridge\?bridge\.patientName\(\):''\)\|\|\$\('patientName'\)\?\.value/);
  assert.doesNotMatch(layer, /selectedOptions\?\.\[0\]\?\.textContent\?\.split\('·'\)/);
  const script = await read('quick-plan.js');
  assert.match(script, /dentistName:\(\)=>\$\('treatingDentist'\)\.value\.trim\(\)\|\|clinicDoctorName\(\)/);
});

test('12) تبديل اللغة يُبقي حالة البحث عن المريض ويعيد صياغتها، ومتابعات المعمل تُعاد بلغة الصفحة', async () => {
  const script = await read('quick-plan.js');
  assert.match(script, /if\(node\.id==='patientLookupState'\)return;/);
  assert.match(script, /renderLookup\(\);renderError\(\);/);
  assert.match(script, /setLookup\(\(\)=>language==='ar'\?`تم العثور على \$\{foundName\|\|'المريض'\}`:`Patient found/);
  const lab = await read('lab-followups.js');
  assert.match(lab, /new MutationObserver\(\(\) => \{ if \(document\.documentElement\.lang === renderedLang\) return;[^\n]*render\(\); \}\)\n\s*\.observe\(document\.documentElement, \{ attributes: true, attributeFilter: \['lang'\] \}\)/);
});

test('13 و17) النوافذ المنبثقة لا تتجاوز الشاشة، وبطاقات الجراحة والأطقم عمودان تحت 480px', async () => {
  const css = await read('quick-plan-runtime.css');
  assert.match(css, /#qpV2 \.askp\{max-width:calc\(100vw - 24px\);[^}]*white-space:normal!important;flex-wrap:wrap\}/);
  assert.match(css, /@media\(max-width:600px\)\{body\.qp-v2 #qpV2 div\[style\*="position: absolute"\]:has\(> \.askp\)\{position:fixed!important/);
  assert.match(css, /@media\(max-width:480px\)\{body\.qp-v2 #qpV2 div\[style\*="grid-template-columns: repeat\(4, minmax\(0, 1fr\)\)"\]\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)!important\}/);
});

test('14) لا بحث مكرر لنفس رقم الملف ولا إزاحة للمخطط عند ظهور نتيجة البحث', async () => {
  const layer = await read('ui-v2-quickplan.js');
  assert.match(layer, /if\(next&&next===field\.value&&planState\.patientFound\)return;/);
  const script = await read('quick-plan.js');
  assert.match(script, /if\(mrn&&key===lookupInFlight\)return;\n  if\(mrn&&patient&&patientLookupKey===key\)return;/);
  const css = await read('quick-plan-runtime.css');
  // QA4: الارتفاع الأدنى محجوز (لا إزاحة عند ظهور النتيجة)، والاسم يلتف بدل القص بنقاط
  assert.match(css, /\[data-qp="mrn"\]\+span\{display:block;min-height:1\.6em;white-space:normal/);
});

test('15 و16) زر الإرسال «اعتماد وإرسال للتنسيق» (قرار المالك 2026-12-12: لا عودة للطبيب) واللغة الافتراضية لجهاز جديد عربية', async () => {
  const layer = await read('ui-v2-quickplan.js');
  assert.match(layer, /L\('اعتماد وإرسال للتنسيق','Approve & send to coordination'\)/);
  assert.doesNotMatch(layer, /إرسال للطبيب للمراجعة|Send for dentist review/);
  const page = await read('quick-plan.js');
  assert.doesNotMatch(page, /إلى الطبيب للمراجعة|for dentist review|يراجعه ويعتمده طبيب|A dentist must review/);
  const script = await read('quick-plan.js');
  assert.match(script, /localStorage\.getItem\('bestcare_lang'\)==='en'\?'en':'ar'/);
});
