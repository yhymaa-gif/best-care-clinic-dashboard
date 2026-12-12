// جولة QA الثالثة — شاشة الممرضة (الخطة العلاجية السريعة). بيانات مصطنعة فقط.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { DEFAULT_CATALOG_ITEMS } from '../procedure-catalog-defaults.js';
import { __test as planApi } from '../netlify/functions/quick-treatment-plans.mjs';

const read = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
const templates = async () => { const src = await read('ui-v2-templates.js'); return JSON.parse(src.slice(src.indexOf('(') + 1, src.lastIndexOf(')'))); };
const between = (src, start, end) => { const a = src.indexOf(start), b = src.indexOf(end, a); assert.ok(a >= 0 && b > a, `${start} … ${end}`); return src.slice(a, b); };

function memoryStorage() {
  const map = new Map();
  return { getItem: k => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k), keys: () => [...map.keys()] };
}

// شيفرة مسودات الطبقة (ui-v2-quickplan.js) تُقيَّم معزولة: منطق المالك والمفتاح نفسه الذي يعمل في الصفحة
async function draftHarness() {
  const layer = await read('ui-v2-quickplan.js');
  const codes = layer.match(/const CODES=(\{[^}]+\});/)[1];
  const body = between(layer, "const DRAFT_PREFIX=", "window.addEventListener('beforeunload'");
  const storage = memoryStorage();
  let counter = 0;
  const bridge = { key: 'key-initial-0', getIdempotencyKey() { return this.key; }, setIdempotencyKey(v) { this.key = v; }, newIdempotencyKey() { this.key = `key-fresh-${++counter}`; return this.key; } };
  const logic = { state: { lang: 'ar', lines: [] }, setState(patch) { this.state = { ...this.state, ...patch }; } };
  const api = new Function('window', 'bridge', 'logic', `const CODES=${codes};let info='',fileInfo='',infoSticky=false,planState={};const L=(ar,en)=>ar;${body};return{switchOwner,saveDraft,readDraft,markKeyUsed,usedKeys,get draftKey(){return draftKey},set draftKey(v){draftKey=v},get info(){return typeof fileInfo==='function'?fileInfo():fileInfo},get sendInfo(){return typeof info==='function'?info():info}};`)({ sessionStorage: storage }, bridge, logic);
  return { api, bridge, logic, storage };
}
const filling = (id, teeth) => ({ id, proc: 'حشوة تجميلية', teeth, ph: 1 });

test('1) تغيير رقم الملف مع بنود على المخطط لا ينقل الخطة: تُحفظ مسودة للملف السابق ويُفرَّغ المخطط', async () => {
  const { api, bridge, logic, storage } = await draftHarness();
  api.switchOwner('clinic-1|900001');
  logic.state.lines = [filling(1100, [11])];
  api.saveDraft();
  const keyA = bridge.key;
  api.switchOwner('clinic-1|900002');
  assert.deepEqual(logic.state.lines, [], 'chart must be cleared for the new patient');
  assert.equal(api.draftKey, 'clinic-1|900002');
  const saved = JSON.parse(storage.getItem('bestcare_qp_draft:clinic-1|900001'));
  assert.deepEqual(saved.items.map(line => line.teeth), [[11]]);
  assert.equal(saved.idempotencyKey, keyA);
  assert.equal(storage.getItem('bestcare_qp_draft:clinic-1|900002'), null, 'nothing is written under the new patient');
  assert.match(api.info, /حُفظت خطة الملف السابق/);
});

test('1) العودة للملف الأول تستعيد مسودته وحدها، ومسودة الملف الثاني تبقى باسمه', async () => {
  const { api, bridge, logic } = await draftHarness();
  api.switchOwner('clinic-1|900001');
  logic.state.lines = [filling(1100, [11])]; api.saveDraft();
  const keyA = bridge.key;
  api.switchOwner('clinic-1|900002');
  logic.state.lines = [{ id: 1200, proc: 'علاج عصب', teeth: [36], ph: 1 }]; api.saveDraft();
  const keyB = bridge.key;
  assert.notEqual(keyA, keyB, 'each patient gets its own idempotency key');
  api.switchOwner('clinic-1|900001');
  assert.deepEqual(logic.state.lines.map(line => line.teeth), [[11]]);
  assert.equal(bridge.key, keyA, 'the draft key returns with its own patient');
  assert.match(api.info, /استُعيدت مسودة/);
  api.switchOwner('clinic-1|900002');
  assert.deepEqual(logic.state.lines.map(line => [line.proc, line.teeth]), [['علاج عصب', [36]]]);
  assert.equal(bridge.key, keyB);
});

test('2) مفتاح استُخدم في إرسال ناجح لا يُستعاد مع مسودة قديمة؛ يُولَّد مفتاح جديد', async () => {
  const { api, bridge, logic } = await draftHarness();
  api.switchOwner('clinic-1|900001');
  logic.state.lines = [filling(1100, [11])]; api.saveDraft();
  const used = bridge.key;
  api.markKeyUsed(used);
  logic.state.lines = []; api.draftKey = '';
  api.switchOwner('clinic-1|900001');
  assert.deepEqual(logic.state.lines.map(line => line.teeth), [[11]]);
  assert.notEqual(bridge.key, used);
  assert.ok(api.usedKeys().includes(used));
});

test('2) ملف جديد بلا مسودة يأخذ مفتاحًا جديدًا حتى لو كان المخطط فارغًا', async () => {
  const { api, bridge } = await draftHarness();
  api.switchOwner('clinic-1|900001'); const first = bridge.key;
  api.switchOwner('clinic-1|900002');
  assert.notEqual(bridge.key, first);
});

test('1) بنود رُسمت قبل التحقق من أي ملف تُنسب لأول ملف يُتحقق منه بمفتاح جديد', async () => {
  const { api, bridge, logic, storage } = await draftHarness();
  logic.state.lines = [filling(1100, [21])];
  const before = bridge.key;
  api.switchOwner('clinic-1|900003');
  assert.deepEqual(logic.state.lines.map(line => line.teeth), [[21]]);
  assert.notEqual(bridge.key, before);
  assert.ok(storage.getItem('bestcare_qp_draft:clinic-1|900003'));
});

// friendlyError ورموز الخادم تُقيَّم معزولة من quick-plan.js بلغة محددة
async function errorHarness(language) {
  const src = await read('quick-plan.js');
  const table = between(src, 'const ERROR_TEXT=[', '\nfunction renderError(');
  return new Function('language', 'location', `${table};return{friendlyError,errorFrom,planIdFromReply,reviewHref,QUICK_PLAN_MAX_ITEMS};`)(language, { origin: 'https://example.test' });
}

test('4) رفض DUPLICATE_SAME_DAY يُعرض برسالة قصيرة بلغة الواجهة لا بالنص الخام', async () => {
  const failure = Object.assign(new Error('A pending Quick Plan already exists … / توجد خطة … — /quick-plan-review.html?clinic=c&id=x'), { code: 'DUPLICATE_SAME_DAY' });
  const ar = (await errorHarness('ar')).errorFrom(failure)();
  const en = (await errorHarness('en')).errorFrom(failure)();
  // قرار المالك 2026-12-12: الإرسال = معتمدة للتسعير، فلا «بانتظار اعتماد الإدارة»
  assert.match(ar, /^أُرسلت خطة لهذا المريض اليوم وهي معتمدة للتسعير/);
  assert.match(en, /^A plan for this patient was already sent today and is approved for pricing/);
  assert.doesNotMatch(ar, /بانتظار اعتماد الإدارة/);
  for (const text of [ar, en]) { assert.doesNotMatch(text, /quick-plan-review\.html|A pending Quick Plan/); assert.ok(text.length < 200); }
  assert.doesNotMatch(en, /[؀-ۿ]/);
});

test('4) TOO_MANY_ITEMS وIDEMPOTENCY_MISMATCH برسائل ثنائية اللغة في friendlyError، والحد من الرد', async () => {
  const ar = await errorHarness('ar'), en = await errorHarness('en');
  assert.match(ar.friendlyError({ code: 'TOO_MANY_ITEMS', limit: 60 }), /الحد الأقصى \(60 بندًا\)/);
  assert.match(en.friendlyError({ code: 'TOO_MANY_ITEMS', limit: 45 }), /maximum of 45 items/);
  // QA4: MISMATCH يعني أن محاولة سابقة أنشأت خطة (ضاع ردها) — لا «جُهّز إرسال جديد»
  assert.match(ar.friendlyError({ code: 'IDEMPOTENCY_MISMATCH', message: 'Idempotency key already used' }), /قد تكون الخطة أُرسلت/);
  assert.match(en.friendlyError({ code: 'IDEMPOTENCY_MISMATCH' }), /may already have been sent/);
  // خطأ بلا رمز يبقى على الترجمة النصية القديمة
  assert.match(en.friendlyError({ message: 'Failed to fetch' }), /Could not reach the server/);
  assert.equal(ar.QUICK_PLAN_MAX_ITEMS, 60);
});

test('4) رابط الخطة الموجودة يُبنى محليًا من المعرّف؛ رابط من أصل آخر أو مسار آخر يُرفض', async () => {
  const { planIdFromReply, reviewHref } = await errorHarness('ar');
  const id = 'c'.repeat(64);
  assert.equal(planIdFromReply({ existingPlanId: id }), id);
  assert.equal(planIdFromReply({ reviewUrl: `/quick-plan-review.html?clinic=clinic-1&id=${id}` }), id);
  assert.equal(planIdFromReply({ reviewUrl: `https://evil.test/quick-plan-review.html?id=${id}` }), '');
  assert.equal(planIdFromReply({ reviewUrl: `/other.html?id=${id}` }), '');
  assert.equal(planIdFromReply({ existingPlanId: 'x"><script>' }), '');
  assert.equal(reviewHref('clinic-1', id), `./quick-plan-review.html?clinic=clinic-1&id=${id}`);
});

test('2/4) معالجة رفض الإرسال: مفتاح جديد عند IDEMPOTENCY_MISMATCH، ولافتة الخطة الموجودة عند DUPLICATE_SAME_DAY، بلا إعادة إرسال تلقائية', async () => {
  const src = await read('quick-plan.js');
  const submit = between(src, 'async function submit(event){', "\n$('retryReceipt')");
  assert.match(submit, /failure\.code=String\(data\.code\|\|''\)/);
  const handler = submit.slice(submit.indexOf('}catch(error){'));
  assert.match(handler, /IDEMPOTENCY_\(MISMATCH\|DELETED\)[^\n]*idempotencyKey=newIdempotencyKey\(\)/);
  assert.match(handler, /DUPLICATE_SAME_DAY'\)\{if\(error\.planId\)\{pendingPlan=\{id:error\.planId[^\n]*href:reviewHref\(/);
  assert.doesNotMatch(handler, /requestSubmit|submit\(|request\('\/api\/quick-treatment-plans'/, 'no automatic retry after a rejection');
  // «ابدأ خطة جديدة» يولّد مفتاحًا جديدًا
  assert.match(src, /\$\('newPlan'\)\.addEventListener\('click',\(\)=>\{[^\n]*idempotencyKey=newIdempotencyKey\(\)/);
  // الجسر يتيح للطبقة مفتاحًا جديدًا لكل ملف
  assert.match(src, /newIdempotencyKey\(\)\{idempotencyKey=newIdempotencyKey\(\);return idempotencyKey\}/);
});

test('5) حد 60 بندًا في الواجهة يطابق حد الخادم، ويُفحص قبل الإرسال برسالة ثنائية اللغة', async () => {
  const items = n => Array.from({ length: n }, (_, i) => ({ procedureId: 'cosmetic-filling', toothNumber: String([11, 12, 13, 14, 15, 16, 17, 18, 21, 22][i % 10]) }));
  assert.equal(planApi.validateItems(items(60), DEFAULT_CATALOG_ITEMS, 'fdi').error, undefined);
  assert.ok(planApi.validateItems(items(61), DEFAULT_CATALOG_ITEMS, 'fdi').error);
  const layer = await read('ui-v2-quickplan.js');
  const send = between(layer, 'function send(){', '\nfunction currentError');
  assert.match(send, /const max=Number\(bridge&&bridge\.maxItems\)\|\|60,count=chartRows\(\)\.length;\s*if\(count>max\)\{notice=\(\)=>L\(`[^`]*الحد الأقصى[^`]*`,`[^`]*maximum[^`]*`\);show\(\);return\}/);
  assert.ok(send.indexOf('count>max') < send.indexOf('requestSubmit'));
  const core = await read('quick-plan.js');
  assert.match(core, /maxItems:QUICK_PLAN_MAX_ITEMS/);
  assert.match(core, /if\(items\.length>QUICK_PLAN_MAX_ITEMS\)\{setError/);
});

// منطق المسودة المولَّد يُقيَّم في vm ببيانات مصطنعة
async function logicComponent(state) {
  const src = await read('ui-v2-quickplan-logic.js');
  const window = {};
  vm.runInNewContext(src, { window });
  const component = new window.BestCareQuickPlan();
  component.state = { lang: 'ar', mode: 'plan', lines: [], sel: [], ...state };
  // مصفوفات من سياق vm آخر: تُنسخ لمقارنة deepEqual
  const vals = component.renderVals();
  return { ...vals, procs: JSON.parse(JSON.stringify(vals.procs)), menu: JSON.parse(JSON.stringify(vals.menu)), upper: JSON.parse(JSON.stringify(vals.upper.map(t => ({ n: t.n })))), lower: JSON.parse(JSON.stringify(vals.lower.map(t => ({ n: t.n })))) };
}

test('6) لا أعداد استخدام وهمية: بلا بيانات فعلية لا يظهر عدد والعنوان «إجراءات شائعة»', async () => {
  const src = await read('ui-v2-quickplan-logic.js');
  assert.doesNotMatch(src, /158|'تركيب تاج سيراميك', 140/);
  for (const lang of ['ar', 'en']) {
    const vals = await logicComponent({ lang });
    assert.equal(vals.tFreq, lang === 'ar' ? 'إجراءات شائعة' : 'Common procedures');
    for (const entry of vals.menu) assert.ok(entry.uses === '' || /حالة خاصة|Special case/.test(entry.uses), entry.uses);
  }
});

test('6) بيانات الاستخدام الفعلية ترتّب الإجراءات وتعرض العدد الحقيقي', async () => {
  const vals = await logicComponent({ usage: { 'علاج عصب': 12, 'حشوة تجميلية': 2 } });
  assert.match(vals.tFreq, /الأكثر استخدامًا فعليًا/);
  assert.deepEqual(vals.procs.slice(0, 2).map(entry => [entry.name, entry.uses]), [['علاج عصب', '12 مرة'], ['حشوة تجميلية', 'مرتان']]);
  const en = await logicComponent({ lang: 'en', usage: { 'علاج عصب': 3 } });
  assert.equal(en.procs[0].uses, '3×');
  // الحالات الخاصة تبقى آخر القائمة
  assert.equal(vals.menu.at(-1).uses, 'حالة خاصة');
  // الطبقة تحوّل الاستخدام المخزّن بالرمز إلى أسماء المخطط
  const layer = await read('ui-v2-quickplan.js');
  assert.match(layer, /logic\.state\.usage=Object\.fromEntries\(Object\.entries\(CODES\)\.map\(\(\[name,code\]\)=>\[name,/);
  assert.match(await read('quick-plan.js'), /usage:\(\)=>\(\{\.\.\.\(catalogProfile\.usage\|\|\{\}\)\}\)/);
});

test('7) قائمة «كل الإجراءات»: تحت زرها، وتُغلق بـEsc والنقر خارجها', async () => {
  const { quickplan } = await templates();
  assert.match(quickplan, /id="qpAllBtn" aria-haspopup="true" aria-controls="qpAllMenu" onClick="\{\{ toggleMenu \}\}" aria-expanded="\{\{ menuOpen \}\}"/);
  assert.match(quickplan, /<div id="qpAllMenu" class="qp-menu" style="position: absolute;/);
  const css = await read('quick-plan-runtime.css');
  assert.match(css, /#qpV2 \.qp-menu\{top:calc\(100% \+ 6px\)!important;bottom:auto!important\}/);
  const layer = await read('ui-v2-quickplan.js');
  assert.match(layer, /event\.key!=='Escape'\|\|!logic\.state\.menuOpen\)return;event\.preventDefault\(\);logic\.setState\(\{menuOpen:false\}\);root\.querySelector\('#qpAllBtn'\)\?\.focus\(\)/);
  assert.match(layer, /addEventListener\('pointerdown',event=>\{if\(!logic\.state\.menuOpen\)return;[^\n]*closest\('#qpAllMenu'\)\|\|target\.closest\('#qpAllBtn'\)\)\)return;logic\.setState\(\{menuOpen:false\}\)\},true\)/);
});

test('3) صف البند بعمود واحد تحت 600px حتى لا تُقص الشرائح وأزرار الحذف', async () => {
  const { quickplan, done } = await templates();
  assert.match(quickplan, /<div class="qp-line-row" style="display: grid; grid-template-columns: 260px minmax\(0, 1fr\);/);
  assert.doesNotMatch(done, /qp-line-row|qp-jaw|qpAllMenu/, 'the Complete screen template is untouched');
  const css = await read('quick-plan-runtime.css');
  const mobile = between(css, '@media(max-width:600px){\nbody.qp-v2 #qpV2 .qp-menu', '\n}\n');
  assert.match(mobile, /\.qp-line-row\{grid-template-columns:minmax\(0,1fr\)!important/);
  assert.match(mobile, /\.qp-line-row button\{max-width:100%;white-space:normal/);
});

test('8) رسمة الأسنان على الجوال: كل فك في صفين من 8 بنفس الترتيب، وزر «لا» بعرض 44px على الأقل', async () => {
  const { quickplan } = await templates();
  assert.equal(quickplan.split('<div dir="ltr" class="qp-jaw" style="display: grid; grid-template-columns: 1.3fr').length - 1, 2, 'both jaws keep the desktop single row inline');
  assert.match(quickplan, /class="tb qp-no" onClick="\{\{ q\.no \}\}" style="min-height: 44px; min-width: 44px;/);
  const css = await read('quick-plan-runtime.css');
  const mobile = between(css, '@media(max-width:600px){\nbody.qp-v2 #qpV2 .qp-menu', '\n}\n');
  assert.match(mobile, /\.qp-jaw\{grid-template-columns:repeat\(8,minmax\(0,1fr\)\)!important/);
  assert.match(mobile, /\.qp-jaw>button:nth-child\(n\+9\)::before\{content:""/);
  // الترتيب السريري لم يتغير: 18→11 ثم 21→28، و48→41 ثم 31→38 (الصف الثاني يبدأ بالسن التاسع)
  const vals = await logicComponent({});
  assert.deepEqual(vals.upper.map(tooth => tooth.n), [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28]);
  assert.deepEqual(vals.lower.map(tooth => tooth.n), [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38]);
});
