// قرار المالك 2026-12-12: «مكتمل» ← نافذة الخيارات مباشرة؛ شاشة المنجز بعد اختيار الإجراء؛ «هل تريد تسجيل إجراء منجز؟»؛
// تنبيه التنسيق والاستقبال؛ المنجز بلا دفعة (doneItems)؛ تقدم الخطة «أُنجز X من Y». بيانات مصطنعة فقط.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const read = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
const between = (text, start, end) => { const a = text.indexOf(start), b = text.indexOf(end, a + 1); assert.ok(a >= 0 && b > a, `slice ${start}`); return text.slice(a, b); };
const [dash, ui, review, core, state, profile, uiCss, indexHtml] = await Promise.all([
  read('dashboard.js'), read('ui-v2.js'), read('quick-plan-review.js'), read('quick-plan-core.js'),
  read('netlify/functions/state.mjs'), read('netlify/functions/patient-profile.mjs'), read('ui-v2.css'), read('index.html')
]);

test('«مكتمل» يفتح نافذة الخيارات مباشرة، ولا زر «اختيار المنجز» فيها', () => {
  assert.match(ui, /act:\(\)=>B\.setStatus\(p\.id,waitingRow\?'arrived':'done'\),/);
  assert.match(ui, /paySend:\(\)=>B\.openPayment\(p\.id\),/);
  assert.doesNotMatch(dash, /ensureDoneChartButton|doneChartBtn/);
});

test('«يوجد أمر دفع» (نقرة المستخدم فقط) يفتح شاشة المنجز؛ الخيارات الثلاثة تسأل «هل تريد تسجيل إجراء منجز؟»', () => {
  assert.match(dash, /\$\('paymentRequiredCheck'\)\.addEventListener\('change',event=>\{if\(event\.isTrusted&&\$\('paymentRequiredCheck'\)\.checked\)\{[^}]*openDoneScreen\('payment'\)\}\}\);/);
  assert.match(dash, /if\(event\.target\?\.id!==choice\.input\|\|!event\.isTrusted\)return;if\(event\.target\.checked\)\{if\(key==='noPayment'&&openDoneScreen\('record',key\)\)\{hideDoneAsk\(\);completionDoctorRequest=null;pendingDoneRecord=null\}else askRecordDone\(key\)\}/);
  for (const id of ['noPaymentRequiredCheck', 'planDraftCheck', 'planNeededCheck']) assert.match(dash, new RegExp(`input:'${id}'`));
  // الحوار ثنائي اللغة وأهداف لمس 44px
  const ask = between(dash, 'function askRecordDone(choice){', 'async function answerRecordDone(');
  assert.match(ask, /'Do you want to record a completed procedure\?':'هل تريد تسجيل إجراء منجز؟'/);
  assert.match(ask, /data-done-ask="yes"/); assert.match(ask, /data-done-ask="no"/);
  assert.match(uiCss, /\.done-ask-actions button\{[^}]*min-height:44px/);
  assert.match(uiCss, /html\[data-theme="dark"\] \.done-ask-panel\{/);
});

test('«نعم» يفتح شاشة المنجز بوضع التسجيل؛ «لا» يكمل بالخيار نفسه مع طلب الطبيب', async () => {
  const code = between(dash, 'let pendingDoneRecord=null,completionDoctorRequest=null;', 'function finishPatient(id){');
  const panel = { hidden: false, innerHTML: '', dataset: { choice: 'planNeeded', patientId: 'p1' } };
  const calls = [];
  const ctx = vm.createContext({
    lang: 'ar', pendingCompletionId: 'p1', String, Number, Boolean,
    $: id => (id === 'doneAskPanel' ? panel : null), escapeHtml: v => String(v),
    window: { BestCareDone: (id, options) => calls.push(['done', id, options]) },
    confirmPatientCompletion: async () => calls.push(['confirm'])
  });
  vm.runInContext(`${code};this.api={answerRecordDone,get request(){return completionDoctorRequest}}`, ctx);
  await ctx.api.answerRecordDone('yes');
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0])), ['done', 'p1', { mode: 'record', choice: 'planNeeded', choiceLabel: 'المريض يحتاج خطة علاجية' }]);
  assert.equal(ctx.api.request, null);
  Object.assign(panel, { hidden: false, dataset: { choice: 'noPayment', patientId: 'p1' } });
  await ctx.api.answerRecordDone('no');
  assert.deepEqual(calls.at(-1), ['confirm']);
  assert.equal(ctx.api.request.label, 'لا توجد دفعة مطلوبة');
  // سؤال لمريض آخر (تغيّرت النافذة) لا يُنفّذ
  Object.assign(panel, { hidden: false, dataset: { choice: 'noPayment', patientId: 'p2' } });
  const before = calls.length; await ctx.api.answerRecordDone('no'); assert.equal(calls.length, before);
});

test('الإكمال: المنجز المسجل بلا دفعة يُحفظ في doneItems، وطلب الطبيب تنبيه داخل اللوحة للتنسيق والاستقبال (لا رسائل خارجية)', () => {
  const confirm = between(dash, 'async function confirmPatientCompletion(){', 'const runAfterSave=');
  assert.match(confirm, /const doneRecord=!paymentRequired&&pendingDoneRecord\?\.patientId===String\(p\.id\)\?pendingDoneRecord\.items:\[\];/);
  assert.match(confirm, /p\.doneItems=doneRecord\.length\?/);
  assert.match(confirm, /`طلب الطبيب: \$\{doctorRequest\.label\} — \$\{firstName\(p\.name\)\}`,updatedAt:Date\.now\(\),kind:'doctor-request'\}/);
  assert.match(confirm, /`Dentist request: \$\{doctorRequest\.label\} — \$\{firstName\(p\.name\)\}`/);
  // لا نجاح قبل قبول الخادم: الحفظ الآمن القائم ما زال بعد mutate
  assert.ok(confirm.indexOf('p.doneItems=') < confirm.indexOf('await saveCompletionState('));
  const flow = between(dash, 'let pendingDoneRecord=null,completionDoctorRequest=null;', 'function finishPatient(id){');
  assert.doesNotMatch(flow, /wa\.me|sms|mailto|push|fetch\(|request\(/i);
  // المزامنة: doneItems ضمن مجموعة الحالة؛ والخادم يحفظه ويعيده في ملف المريض
  assert.match(dash, /'callCount','treatmentPlanNeededAt','doneItems'\]/);
  assert.match(state, /doneItems:cleanPaymentItems\(p\?\.doneItems\),/);
  assert.match(profile, /doneItems: profileItems\(item\.doneItems\),/);
});

test('شاشة المنجز: زر واحد «إكمال أمر الدفع» أو «تسجيل المنجز وإكمال»، والهوية تُملأ فورًا ولا يبقى التحميل عالقًا', () => {
  assert.match(ui, /ctx\?\.mode==='record'\?L\('✓ تسجيل المنجز وإكمال','✓ Record work and complete'\):L\('✓ إكمال أمر الدفع','✓ Complete the payment order'\)/);
  assert.match(ui, /if\(mode==='record'\)\{busy=false;close\(\);await B\.recordDone\(patientId,items\.filter\(item=>item\.code\)\);return\}/);
  assert.match(ui, /const identity=\(B\.completionIdentity&&B\.completionIdentity\(patientId\)\)\|\|\{\};/);
  assert.match(ui, /let ctx=null;\n    try\{ctx=await B\.completionContext\(patientId,apply\)\}catch\{ctx=\{\.\.\.current,loading:false,errors:\['plan'\]\}\}/);
  assert.match(dash, /if\(options\?\.complete\)\{if\(quiet\)showCompletionPrefillBusy\('review'\);await confirmPatientCompletion\(\);/);
  // النافذة مفتوحة لهذا المريض: التعبئة لا تعيد تهيئتها
  assert.match(dash, /if\(!modalOpen\)\{if\(VIEW_MODE==='admin'&&paymentMissingAfterCompletion\(patient\)\)openMissingPaymentOrder\(id\);else finishPatient\(id\)\}/);
  // المنجز سابقًا = أوامر الدفع + doneItems
  assert.match(dash, /\.\.\.\(Array\.isArray\(item\.doneItems\)\?item\.doneItems:\[\]\)\]\.map\(entry=>\(\{date:String\(item\.date\|\|''\)/);
  assert.match(ui, /L\(` · أُنجز \$\{progressOf\(\)\.done\} من \$\{progressOf\(\)\.total\}`/);
});

test('تقدم الخطة السريعة: مشتق للعرض من الزيارات منذ يوم الخطة، سن + إجراء، وكل تسجيل لبند واحد', async () => {
  const { quickPlanProgress } = await import('../quick-plan-core.js');
  const items = [{ toothNumber: '16', procedureId: 'root-canal' }, { toothNumber: '26', procedureId: 'root-canal' }, { toothNumber: 'UPPER', procedureId: 'scaling' }, { toothNumber: '36', procedureId: 'extraction' }];
  const visits = [
    { date: '2026-12-01', entries: [{ code: 'extraction', teeth: ['36'] }] }, // قبل الخطة: لا يُحتسب
    { date: '2026-12-13', entries: [{ code: 'root-canal', teeth: ['16'] }, { code: 'scaling', teeth: [] }] },
    { date: '2026-12-14', entries: [{ code: 'cosmetic-filling', teeth: ['26'] }] }
  ];
  const out = quickPlanProgress(items, visits, { sinceDate: '2026-12-12' });
  assert.deepEqual(out.items.map(item => item.done), [true, false, true, false]);
  assert.equal(out.items[0].date, '2026-12-13');
  assert.equal(out.done, 2); assert.equal(out.total, 4);
  // تسجيل واحد لا يُحتسب لبندين
  assert.equal(quickPlanProgress([{ toothNumber: 'FULL', procedureId: 'scaling' }, { toothNumber: 'UPPER', procedureId: 'scaling' }], [{ date: '2026-12-13', entries: [{ code: 'scaling' }] }]).done, 1);
  assert.equal(quickPlanProgress([], []).total, 0);
});

test('مراجعة الخطة السريعة: «أُنجز X من Y» و«✓ منجز · التاريخ»/«متبقٍ»، قراءة واحدة عند الفتح وبرقم ملف غير صفري فقط', () => {
  assert.match(review, /quickPlanProgress \} from '\.\/quick-plan-core\.js'/);
  const load = between(review, 'async function loadPlanProgress(plan){', 'function currentProgress(){');
  assert.match(load, /if\(!plan\?\.id\|\|!validProgressFile\(plan\.patientMrn\)\)return;/);
  assert.equal((load.match(/request\(/g) || []).length, 1);
  assert.doesNotMatch(load, /setInterval|setTimeout|method:/);
  assert.match(review, /const validProgressFile=value=>\{const file=String\(value\|\|''\)\.trim\(\);return Boolean\(file\)&&!\/\^0\+\$\/\.test\(file\)\};/);
  assert.match(review, /L\(`أُنجز \$\{result\.done\} من \$\{result\.total\}`,`\$\{result\.done\} of \$\{result\.total\} done`\)/);
  assert.match(review, /✓ \$\{esc\(L\('منجز','Done'\)\)\} · <bdi>\$\{esc\(entry\.date\)\}<\/bdi>/);
  assert.match(review, /if\(!samePlan\|\|progressState\.planId!==plan\.id\)void loadPlanProgress\(plan\);/);
  assert.match(core, /export function quickPlanProgress\(items, visits, \{ sinceDate = '', looseTeeth = false \} = \{\}\)/);
});

test('index.html ضمن ميزانية الحجم بعد إضافة قاعدة الاعتماد المشتركة', () => {
  assert.ok(Buffer.byteLength(indexHtml, 'utf8') < 80_000);
  assert.match(indexHtml, /<script src="\.\/costed-approval-rule\.js\?v=20261212df"><\/script>\n<script src="\.\/dashboard\.js\?v=(?:20261212(?:lb|pp|wk)|20261213(?:vm|rq)|20261215pr|20261216pf|20261219db|20261220dn|20261222pd|20261222ps|20261222p2|20261223ea|20261226s6|20261226sc|20261226na|20261226bh|20261226(?:bs|ba|sn|np|pc|nc|ng|au|pq|dg|bi|ri|io|cp|fd|fe|ff|fg|fh|fj|fk|fl|fn|fo|fp|fr|fs|ft|fu|fv|fw|fx|fy|fz))"><\/script>/);
});
