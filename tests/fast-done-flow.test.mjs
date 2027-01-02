// خط «مكتمل» السريع (طلب د. يحيى 2026-12-29): زرّان ← شاشة المنجز ← بطاقة تأكيد واحدة؛ المنجز يُسجَّل حتى بلا أمر دفع؛
// عدة أسنان بإجراء واحد؛ التوابع (معمل/تعليمات العصب/ملاحظة) داخل البطاقة؛ ملخص الخطة من الشارة. بيانات مصطنعة فقط.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const read = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
const [dash, ui, css, logicSrc, gen, tpl] = await Promise.all(['dashboard.js', 'ui-v2.js', 'ui-v2.css', 'ui-v2-quickplan-logic.js', 'tools/build-ui-v2-templates.py', 'ui-v2-templates.js'].map(read));

test('«لا يوجد دفع» يفتح شاشة المنجز مباشرة، والإكمال بلا منجز زر صريح لا يكتب doneItems', () => {
  assert.match(dash, /if\(key==='noPayment'&&openDoneScreen\('record',key\)\)/);
  assert.match(ui, /if\(current\.mode==='record'&&B\.completeWithoutDone\)\{const id=current\.patientId,choice=current\.choice\|\|'';close\(\);await B\.completeWithoutDone\(id,choice\);return\}/);
  assert.match(ui, /'✓ إكمال بدون تسجيل منجز','✓ Complete without recording work'/);
  const skip = dash.slice(dash.indexOf('async completeWithoutDone('), dash.indexOf('doneClosed(id,mode){'));
  assert.match(skip, /pendingDoneRecord=null;completionDoctorRequest=\{patientId:String\(id\),choice,label:completionChoiceLabel\(choice\)\};/);
  assert.match(skip, /skipCompletionReviewOnce=choice==='noPayment';\n\s+try\{await confirmPatientCompletion\(\)\}finally\{skipCompletionReviewOnce=false\}/);
  // المراجعة لا تُتخطى إلا لـ«لا دفع» بلا أي خيار آخر ولا منجز
  assert.match(dash, /const skipReview=skipCompletionReviewOnce&&noPaymentRequired&&!doneRecord\.length&&!createPlanDraft&&!planNeeded&&!createPrescription&&!labUpdates\.length;/);
});

test('مسار المخطط يخفي نافذة القائمة القديمة، و«رجوع للتعديل» يعيد شاشة المنجز', () => {
  assert.match(css, /#paymentModal\.chart-flow #paymentActionField,[^{]*\{display:none!important\}/);
  assert.match(dash, /lastDoneScreen=\{patientId:String\(id\),mode,choice\};\$\('paymentModal'\)\?\.classList\.add\('chart-flow'\);/);
  assert.match(dash, /const quiet=Boolean\(options\?\.complete\);/);
  assert.match(dash, /if\(chartFlow\)resetPaymentProcedureEditor\(\);/);
  assert.match(dash, /if\(completionReviewCancelled&&String\(pendingCompletionId\)===String\(id\)&&typeof window\.BestCareDone==='function'\)\{.*?window\.BestCareDone\(id,\{mode:'payment'\}\)\}/);
  assert.match(dash, /if\(!reviewed\)\{completionReviewCancelled=true;return\}/);
  assert.match(dash, /fullCompletionEditor\(\)\{\$\('paymentModal'\)\?\.classList\.remove\('chart-flow'\)\}/);
  // ✕ في شاشة المنجز يعيد الزرّين (حدث غير موثوق فلا تُفتح الشاشة مجددًا)
  assert.match(ui, /closeBtn\.addEventListener\('click',\(\)=>close\(true\)\);/);
  assert.match(dash, /if\(input&&input\.checked\)\{input\.checked=false;input\.dispatchEvent\(new Event\('change',\{bubbles:true\}\)\)\}/);
});

test('بطاقة التأكيد تحمل التوابع: معمل التاج، تعليمات العصب، وملاحظة الإدارة (80 حرفًا)، بلغتين', () => {
  const start = dash.indexOf('function completionReviewExtrasMarkup(extras){'), body = dash.slice(start, dash.indexOf('function showCompletionPrefillBusy('));
  const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const run = lang => vm.runInNewContext(`${body};completionReviewExtrasMarkup`, { lang, escapeHtml: esc, PAYMENT_NOTE_PRESETS: [{ ar: 'حسب عرض السعر', en: 'As per the price quotation' }], String, Boolean });
  const ar = run('ar')({ note: { value: 'حسب عرض السعر' }, lab: { checked: true }, aftercare: { canOpen: true, checked: true } });
  assert.match(ar, /data-review-lab checked/); assert.match(ar, /data-review-aftercare checked/);
  assert.match(ar, /data-review-note maxlength="80"/); assert.match(ar, /class="lab-work-chip on" data-review-note-preset="0" aria-pressed="true"/);
  const en = run('en')({ note: null, lab: { checked: false }, aftercare: { canOpen: false } });
  assert.match(en, /Lab order for the crown/); assert.doesNotMatch(en, /data-review-lab checked/); assert.match(en, /is-info/); assert.doesNotMatch(en, /[\u0600-\u06FF]/);
  assert.equal(run('ar')(null), ''); assert.equal(run('ar')({}), '');
  assert.match(dash, /selection\.note=reviewed\.note\.trim\(\)\.slice\(0,80\)/);
  assert.match(dash, /if\(reviewed\.lab\)\{createLabOrder=Boolean\(labPossible&&reviewed\.lab\.on\)/);
  assert.match(dash, /openRecommendation=Boolean\(aftercareCanOpen&&reviewed\.aftercare\)/);
  assert.match(css, /\.completion-review-toggle\{[^}]*min-height:44px/);
});

test('شاشة المنجز: عدة أسنان بإجراء واحد يُسجَّل لها كلها (جديد + مخطط)، والمنجز سابقًا لا يتغير', () => {
  const win = {}; vm.runInNewContext(logicSrc, { window: win });
  const logic = new win.BestCareQuickPlan();
  logic.state = { lang: 'ar', mode: 'done', lines: [{ id: 1, proc: 'حشوة تجميلية', teeth: [16, 17], ph: 1 }], sel: [], st: { '1:17': 'done' }, sent: false };
  const tap = n => { const vals = logic.renderVals(); [...vals.upper, ...vals.lower].find(t => t.n === n).pick(); };
  tap(16); tap(15); tap(17);
  assert.equal([...logic.state.sel].sort().join(), '15,16,17');
  const pop = [...logic.renderVals().upPop, ...logic.renderVals().loPop][0];
  assert.match(pop.text, /3 أسنان: 15، 16، 17/);
  pop.chips.find(chip => chip.label === '+ حشوة تجميلية').act();
  const { lines, st, sel } = logic.state;
  assert.equal(sel.length, 0);
  assert.equal(st['1:16'], 'today'); assert.equal(st['1:17'], 'done');
  const added = lines.find(line => line.isNew); assert.equal(added.teeth.join(), '15'); assert.equal(st[`${added.id}:15`], 'today');
  // بعد تعليم بند مخطط لسن واحد، السن التالي يبدأ تحديدًا جديدًا
  logic.state = { lang: 'ar', mode: 'done', lines: [{ id: 1, proc: 'علاج عصب', teeth: [36], ph: 1 }], sel: [], st: {}, sent: false };
  tap(36); [...logic.renderVals().upPop, ...logic.renderVals().loPop][0].chips[0].act(); tap(37);
  assert.equal(logic.state.sel.join(), '37');
  assert.match(gen, /donePopM/);
});

test('نموذج المعمل: المعامل والمواد أزرار ظاهرة، وآخر معمل مستخدم يُحدَّد تلقائيًا', () => {
  assert.match(dash, /data-lab-name="\$\{escapeHtml\(option\.value\)\}" aria-pressed=/);
  assert.match(dash, /data-lab-material="\$\{escapeHtml\(ar\)\}"/);
  assert.match(dash, /select\.dispatchEvent\(new Event\('change',\{bubbles:true\}\)\)/);
  assert.match(dash, /if\(!\$\('labNameSelect'\)\.value\)\{let last='';try\{last=localStorage\.getItem\(LAST_LAB_KEY\)/);
  assert.match(css, /\.lab-select-chipped\{position:absolute!important;/);
  // عدد الوحدات أزرار 1–6 مع ± للأكثر، ومعامل سبق إدخالها يدويًا تظهر أزرارًا وتُحفظ كـ«معمل آخر» باسمها، وزر «معمل جديد»
  assert.match(dash, /\[1,2,3,4,5,6\]\.map\(n=>`<button type="button" class="lab-work-chip lab-unit-chip/);
  assert.match(dash, /unitBox\.append\(stepper\)/);
  assert.match(dash, /if\(item\?\.labName==='other'\)add\(item\.customLabName\)/);
  assert.match(dash, /select\.value=same\?'':'other';custom\.value=same\?'':chip\.dataset\.labExtra/);
  assert.match(dash, /data-lab-new aria-pressed=/); assert.match(dash, /data-lab-work="other"/);
});

test('ملخص الخطة منبثق من أيقونة وشارة الخطة للطبيب والإدارة، والمفصلة من داخله', () => {
  assert.match(ui, /plan:\(\)=>p\.planStatus\?openPlanChoice\(p\.id\):B\.openPlan\(p\.id\)/);
  assert.match(ui, /planSum:\(\)=>\{if\(p\.planStatus\)openPlanChoice\(p\.id\);else B\.openPlan\(p\.id\)\}/);
  // خياران واضحان: «ملخص الخطة» و«الخطة المسعّرة»، بلغتين وبأهداف لمس كافية
  assert.match(ui, /data-plan-choice="summary">.*?T\('ملخص الخطة','Plan summary'\)/); assert.match(ui, /data-plan-choice="full">.*?T\('الخطة المسعّرة','Costed plan'\)/);
  assert.match(ui, /if\(choice==='summary'\)openPlanSummaryFor\(id\);else if\(choice==='full'\)B\.openPlan\(id\)/);
  assert.match(css, /\.v2-plan-choice-row button\{[^}]*min-height:112px/);
  assert.match(ui, /openFull:\(\)=>B\.openPlan\(id\)/);
  assert.ok(tpl.includes('class=\\"v2-plan-chip\\" data-tone=\\"{{p.planTone}}\\" onClick=\\"{{ p.planSum }}\\"'));
});

test('الواجهة السريعة: الخيارات الثانوية تحت «المزيد» دون تغيير index.html، ولا تخزين محلي في ui-v2.js', () => {
  assert.match(dash, /more\.open=ids\.some\(id=>\$\(id\)\?\.checked\);/);
  assert.match(dash, /'More: treatment plan · prescription':'المزيد: خطة علاجية · وصفة'/);
  assert.doesNotMatch(ui, /localStorage|sessionStorage/);
});

test('شاشة المنجز تعرض 8 إجراءات ظاهرة (الشائعة ونافذة السن)، وشاشة الخطة تبقى 4', () => {
  const win = {}; vm.runInNewContext(logicSrc, { window: win });
  const logic = new win.BestCareQuickPlan();
  logic.state = { lang: 'ar', mode: 'done', lines: [], sel: [], st: {}, sent: false };
  assert.equal(logic.renderVals().procs.length, 8);
  [...logic.renderVals().upper].find(t => t.n === 16).pick();
  assert.equal([...logic.renderVals().upPop][0].chips.length, 8);
  logic.state = { lang: 'ar', mode: 'plan', lines: [], sel: [], st: {}, sent: false };
  assert.equal(logic.renderVals().procs.length, 4);
});

test('مسودة الخطة من «مكتمل» تمر عبر الخطة السريعة: تُحفظ الحالة أولًا، ويبقى المريض «يحتاج خطة»، مع بديل عند غياب رقم الملف', () => {
  const start = dash.indexOf('async function continuePatientCompletionAction('), body = dash.slice(start, dash.indexOf('\n}\n', start));
  // الحفظ قبل الانتقال، وقبل مسار المحرر المسعّر القديم
  assert.match(body, /if\(quickPlanDraft&&!createPrescription\)\{\n\s+await pushState\(\);[\s\S]*?openQuickPlanForPatient\(p\.id\);\n\s+return true;/);
  assert.ok(body.indexOf('openQuickPlanForPatient(p.id)') < body.indexOf('openTreatmentPlan(p.id,{newPlan:true})'));
  // لا يُعرض الخيار دون رقم ملف صالح أو مع وصفة أو مع خطة قائمة (الخطة الإلحاقية تبقى في المحرر المسعّر)
  assert.match(dash, /const draftWanted=planNeeded\|\|\(manualPlanDraft&&!hadExistingPlan\),/);
  assert.match(dash, /const quickDraftPossible=draftWanted&&!createPrescription&&Boolean\(draftFile\)&&!isZeroFileNumber\(draftFile\);/);
  assert.match(dash, /p\.treatmentPlanNeededAt=planNeeded\|\|\(quickPlanDraft&&manualPlanDraft\)\?Date\.now\(\):0;/);
  assert.match(dash, /if\(manualPlanDraft&&!hadExistingPlan&&!quickPlanDraft\)\{\n\s+p\.treatmentPlanStatus='draft';/);
  assert.match(dash, /quickPlanDraft=Boolean\(quickDraftPossible&&reviewed\.quickPlan\)/);
  const mStart = dash.indexOf('function completionReviewExtrasMarkup(extras){'), mBody = dash.slice(mStart, dash.indexOf('function showCompletionPrefillBusy('));
  const run = lang => vm.runInNewContext(`${mBody};completionReviewExtrasMarkup`, { lang, escapeHtml: v => String(v), PAYMENT_NOTE_PRESETS: [], String, Boolean });
  assert.match(run('ar')({ quickPlan: { checked: true } }), /data-review-quickplan checked.*كتابة مسودة الخطة بالخطة السريعة/);
  assert.doesNotMatch(run('en')({ quickPlan: { checked: true } }), /[\u0600-\u06FF]/);
});

test('تعديل المنجز بعد الإكمال: «مكتمل» زر، وما أُرسل يعود قابلًا للتعديل فتحمل إعادة الإرسال الأمر كاملًا', () => {
  assert.ok(tpl.includes('class=\\"tb v2-done-edit\\" onClick=\\"{{ p.editDone }}\\"'));
  assert.match(ui, /editDone:\(\)=>\{if\(B\.editCompletion\)B\.editCompletion\(p\.id\);else B\.openPayment\(p\.id\)\}/);
  // المُرسل سابقًا = «اليوم» (لا «منجز» مقفل)، والمجاني يبقى مجانيًا
  assert.match(ui, /if\(sentFor\(item\.code,teeth\.length\?tooth:null\)\)\{st\[key\]='today';if\(sentHit\(item\.code,teeth\.length\?tooth:null\)\.free\)fr\[key\]=true\}/);
  assert.doesNotMatch(ui, /sentKeys\.add\(/);
  assert.match(ui, /built\.editing\?\{fr:built\.fr\}/);
  const edit = dash.slice(dash.indexOf('  editCompletion(id){'), dash.indexOf('  editPatient(id)'));
  assert.match(edit, /if\(!patient\|\|\(VIEW_MODE!=='clinic'&&authUser\?\.role!=='admin'\)\)return;/);
  assert.match(edit, /finishPatient\(id\);/); assert.match(edit, /openDoneScreen\('payment'\)/); assert.match(edit, /openDoneScreen\('record','noPayment'\)/);
  // ما لا يمثّله المخطط يُذكر بالاسم ولا يسقط بصمت، والملاحظة والخصم السابقان يبقيان
  assert.match(dash, /const sentShown=entry=>entry\.code&&entry\.code!=='other'&&\(entry\.teeth\.length\?entry\.quantity<=entry\.teeth\.length:entry\.quantity===1\);/);
  assert.match(ui, /ctx\?\.sentExtra\?\.length\?L\(` · ⚠️ لا يظهر هنا:/);
  assert.match(dash, /if\(editingSent&&!selection\.discount&&p\.paymentDiscount\)selection\.discount=String\(p\.paymentDiscount\);/);
  assert.match(dash, /const previousNote=editingSent\?splitPlanSignedNote\(p\.paymentNote\)\.rest:'';/);
});

test('الوقت يُعرض بصيغة 12 ساعة (ص/م) والبيانات تبقى 24 ساعة', async () => {
  const src = ui.slice(ui.indexOf('const h12=v=>'), ui.indexOf('\n', ui.indexOf('const h12=v=>')));
  const make = english => vm.runInNewContext(`${src};h12`, { en: () => english, String, Number });
  const ar = make(false), en = make(true);
  assert.equal(ar('16:00'), '4:00 م'); assert.equal(ar('00:15'), '12:15 ص'); assert.equal(ar('12:05'), '12:05 م'); assert.equal(ar('09:30'), '9:30 ص');
  assert.equal(en('21:15'), '9:15 PM'); assert.equal(ar(''), ''); assert.equal(ar('—'), '—');
  assert.match(ui, /time:p\.start\?h12\(p\.start\):'—'/); assert.match(ui, /return \{time:h12\(p\.start\),name:p\.name/);
  // الفرز يبقى على القيمة الأصلية
  assert.match(ui, /a\.start/);
  const screen = await read('waiting-display.js');
  assert.match(screen, /h12\(item\.time, en\) \|\| '--:--'/); assert.match(screen, /a\.time\.localeCompare\(b\.time\)/);
  assert.match(await read('waiting-display.html'), /waiting-display\.js\?v=20261229-h12/);
});

test('الجوال: شريط ظاهر «إضافة موعد» يفتح الزر العلوي نفسه، لأن الزر يقع خارج الشاشة في شريط الصفحات', async () => {
  const { readFile } = await import('node:fs/promises');
  const ui = await readFile(new URL('../ui-v2.js', import.meta.url), 'utf8'), css = await readFile(new URL('../ui-v2.css', import.meta.url), 'utf8');
  assert.match(ui, /addStrip\.id='v2AddStrip'/); assert.match(ui, /app\.insertBefore\(addStrip,scanStrip\);/);
  assert.match(ui, /addStrip\.addEventListener\('click',event=>\{const top=doc\.getElementById\('v2AddAppt'\);if\(top&&!top\.hidden\)\{event\.preventDefault\(\);top\.click\(\)\}\}\);/);
  assert.match(ui, /addStrip\.hidden=!add\|\|add\.hidden;/, 'shown only to whoever sees the top button');
  assert.match(ui, /T\('إضافة موعد','Add appointment'\)/); assert.match(ui, /T\('أضف مريضًا إلى جدول اليوم يدويًا','Add a patient to today’s list manually'\)/);
  assert.match(css, /body\.ui-v2 #v2AddStrip\{display:none\}/); assert.match(css, /@media\(max-width:760px\)\{body\.ui-v2 #v2AddStrip:not\(\[hidden\]\)\{display:flex;align-items:center;gap:12px;min-height:56px/);
  assert.match(css, /body\.ui-v2\.auth-locked #v2AddStrip\{display:none!important\}/);
});
