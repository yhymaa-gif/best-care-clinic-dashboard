import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const read=name=>readFile(new URL(`../${name}`,import.meta.url),'utf8');

test('واجهة v2 تُحمَّل من ملفات محلية بالترتيب ومدرجة في كاش التطبيق',async()=>{
  const [dashboard,worker]=await Promise.all([read('dashboard.js'),read('service-worker.js')]);
  /* 2026-12-31: day-theme.js يسبق المحرك (ثيم اليوم، طلب المالك) والترتيب الباقي كما هو */
  assert.match(dashboard,/\['day-theme\.js','ui-v2-engine\.js','ui-v2-templates\.js','ui-v2-quickplan-logic\.js','booking-reminder\.js','ui-v2\.js'\]/);
  assert.match(dashboard,/sc\.async=false/);
  for(const file of ['ui-v2.css','ui-v2.js','ui-v2-engine.js','ui-v2-templates.js'])assert.ok(worker.includes(`'./${file}'`),file);
  assert.match(worker,/const CACHE_NAME='[^']*draft-exact[^']*'/);
});

test('محرك القوالب لا ينفّذ شيفرة من القالب ولا يتصل بالخادم',async()=>{
  const engine=await read('ui-v2-engine.js');
  assert.doesNotMatch(engine,/eval\(|new Function|fetch\(|XMLHttpRequest|localStorage|sessionStorage|innerHTML\s*=\s*[^h]/);
  assert.match(engine,/template\.innerHTML=html/);
  assert.match(engine,/if\(name\.startsWith\('on'\)\)\{/);
});

test('قوالب v2 مولّدة من المسودة وبلا مصادر خارجية أو معالجات داخل الوسوم الناتجة',async()=>{
  const templates=await read('ui-v2-templates.js');
  assert.match(templates,/window\.BestCareTemplates=Object\.freeze\(/);
  assert.doesNotMatch(templates,/https?:\/\/(?!www\.w3\.org)/);
  assert.doesNotMatch(templates,/<script|javascript:/i);
  for(const marker of ['{{p.plan_aria}}','{{p.urgent_aria}}','{{r.stageLabel}}','{{t.paidBy}}','v2g-row','v2g-desk'])assert.ok(templates.includes(marker),marker);
});

test('واجهة v2 تكتب عبر الجسر فقط، وطلبها الوحيد للخادم هو ملخص الإحصاءات للإدارة',async()=>{
  const script=await read('ui-v2.js');
  assert.doesNotMatch(script,/XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|WebSocket/);
  const calls=script.match(/fetch\(/g)||[];
  assert.equal(calls.length,2);
  assert.match(script,/fetch\(`\/api\/statistics\?from=/);
  /* القراءة الثانية الوحيدة: أيام الشهر التي فيها مواعيد (GET، مرة لكل شهر كل 10 دقائق) */
  assert.match(script,/fetch\(`\/api\/state\?clinic=\$\{encodeURIComponent\(clinicId\)\}&month=\$\{month\}`/);
  assert.match(script,/Date\.now\(\)-entry\.at>600000/);
  assert.match(script,/if\(snapshot\.role!=='admin'\|\|!snapshot\.ready\)return;/);
  assert.match(script,/Date\.now\(\)-state\.at<600000/);
  assert.doesNotMatch(script,/method:\s*'(POST|PUT|PATCH|DELETE)'/);
});

test('جسر v2 يمر بمسارات الحفظ القائمة ويحصر الدفع والمبالغ في عرض الإدارة',async()=>{
  const dashboard=await read('dashboard.js');
  assert.match(dashboard,/window\.BestCareBridge=Object\.freeze\(\{/);
  assert.match(dashboard,/setStatus\(id,status\)\{[^}]*if\(status==='done'\)\{finishPatient\(id\);return\}\s*mutate\(/);
  assert.match(dashboard,/acknowledgePayment\(id\)\{if\(VIEW_MODE!=='admin'\|\|!canHandlePayments\(\)\)return;/);
  assert.match(dashboard,/completePayment\(id\)\{if\(VIEW_MODE!=='admin'\|\|!canHandlePayments\(\)\)return;/);
  assert.match(dashboard,/setPaid\(id,amount\)\{if\(VIEW_MODE==='admin'&&canHandlePayments\(\)\)setPaymentPaidAmount\(id,amount\)\}/);
  assert.match(dashboard,/function canHandlePayments\(\)\{return authUser\?\.role==='admin'\|\|authUser\?\.jobTitle==='reception'\}/);
  assert.match(dashboard,/unitPrice:admin&&item\.unitPrice!==''/);
  assert.match(dashboard,/paymentTotal:admin\?paymentPricedTotal\(p\.paymentItems\):null/);
});

test('شاشة اختيار المهمة تعرض الاستقبال بدل المعمل',async()=>{
  const dashboard=await read('dashboard.js');
  const start=dashboard.indexOf('function mountExtraRoleOptions');
  const block=dashboard.slice(start,dashboard.indexOf('function openRoleChoice',start));
  assert.match(block,/desk=reception/);
  assert.doesNotMatch(block,/lab\.html/);
});

test('واجهة v2 ثنائية اللغة ومتجاوبة',async()=>{
  const [script,css]=await Promise.all([read('ui-v2.js'),read('ui-v2.css')]);
  for(const word of ['Reception','Confirm receipt','Paid by patient','Since arrival','Urgent'])assert.ok(script.includes(word),word);
  assert.match(css,/@media\(max-width:640px\)/);
  assert.match(css,/\.v2g-desk\{grid-template-columns:minmax\(0,1fr\)!important\}/);
});

test('الخطة السريعة بواجهة المسودة ترسل عبر النموذج الحالي فقط ولا تخمّن إجراءً بلا مقابل',async()=>{
  const [page,layer,logic,worker]=await Promise.all([read('quick-plan.html'),read('ui-v2-quickplan.js'),read('ui-v2-quickplan-logic.js'),read('service-worker.js')]);
  assert.match(page,/<main id="qpV2" class="v2-root"/);
  assert.match(page,/<script type="module" src="\.\/quick-plan\.js/);
  for(const file of ['ui-v2-engine.js','ui-v2-templates.js','ui-v2-quickplan-logic.js','ui-v2-quickplan.js'])assert.ok(page.includes(`./${file}?v=`),file);
  assert.doesNotMatch(layer,/fetch\(|XMLHttpRequest|\/api\/|localStorage/);
  assert.match(layer,/requestSubmit\(\)/);
  assert.match(layer,/if\(missing\.length\)\{notice=/);
  assert.match(layer,/filter\(line=>!line\.opt\)/);
  assert.match(layer,/'زراعة — الجزء الجراحي':'implant-surgery'/);
  assert.doesNotMatch(layer,/confirmExamination|confirmDiscussion/);
  assert.match(logic,/lines = s\.lines \|\| \[\]/);
  assert.doesNotMatch(logic,/'1:36': 'done'/);
  assert.match(logic,/window\.BestCareQuickPlan=Component;/);
  for(const file of ['ui-v2-quickplan-logic.js','ui-v2-quickplan.js'])assert.ok(worker.includes(`'./${file}'`),file);
});

test('صفحة الممرضة قراءة فقط وتربط الخطة برقم الملف وحده',async()=>{
  const [page,script,worker]=await Promise.all([read('nurse.html'),read('nurse.js'),read('service-worker.js')]);
  assert.match(page,/<main id="nurseRoot" class="v2-root"/);
  assert.doesNotMatch(page,/<script>[^<]/);
  assert.doesNotMatch(script,/method:\s*'(POST|PUT|PATCH|DELETE)'/);
  assert.doesNotMatch(script,/setInterval|paymentItems|unitPrice|amountCents/);
  // طلب المالك 2026-12-12: لغة الجهاز بالمفتاح القائم bestcare_lang فقط (لا تخزين آخر)
  assert.deepEqual([...script.matchAll(/localStorage\.(getItem|setItem)\('([^']+)'/g)].map(m=>m[2]),['bestcare_lang','bestcare_lang']);
  assert.match(script,/latest\.get\(normalizeFile\(p\.file\)\)/);
  assert.match(script,/const noFile = zeroFile\(p\.file\), plan = noFile \? null :/);
  for(const file of ['nurse.html','nurse.css','nurse.js','lab-v2.js'])assert.ok(worker.includes(`'./${file}'`),file);
});

test('المعمل بواجهة المسودة يغيّر المرحلة عبر مسار lab.js الحالي فقط',async()=>{
  const [page,layer,lab]=await Promise.all([read('lab.html'),read('lab-v2.js'),read('lab.js')]);
  assert.match(page,/<main id="labV2" class="v2-root"/);
  assert.doesNotMatch(layer,/fetch\(|XMLHttpRequest|\/api\//);
  assert.match(lab,/window\.BestCareLabBridge=Object\.freeze\(\{/);
  assert.match(lab,/setStatus\(id,status\)\{if\(!statusOrder\.includes\(status\)\|\|!cases\.some\(row=>row\.id===id\)\)return Promise\.resolve\(\);return changeStatus\(/);
  assert.match(layer,/const NEXT = \['sent', 'in_production', 'ready_at_lab', 'received_clinic', 'delivered_patient', '', 'returned_lab'\]/);
});

test('المستخدمون بواجهة المسودة: القائمة والإيقاف للإدارة فقط عبر الجسر، وبلا زر إعادة تعيين وهمي',async()=>{
  const [dashboard,script,templates]=await Promise.all([read('dashboard.js'),read('ui-v2.js'),read('ui-v2-templates.js')]);
  assert.match(dashboard,/async listUsers\(\)\{if\(authUser\?\.role!=='admin'\)return\[\];/);
  assert.match(dashboard,/async setUserDisabled\(username,disabled\)\{if\(authUser\?\.role!=='admin'\)return false;/);
  assert.match(script,/saveNew:\(\)=>doc\.getElementById\('saveUserBtn'\)\?\.click\(\)/);
  assert.doesNotMatch(templates,/u\.reset/);
});

test('شاشة الدخول بواجهة المسودة تستخدم حقول الدخول الحقيقية والرمز مربوط بمسار التحقق في الخادم',async()=>{
  const [script,engine]=await Promise.all([read('ui-v2.js'),read('ui-v2-engine.js')]);
  assert.match(script,/u\.appendChild\(user\)/);
  assert.match(script,/submit:\(\)=>\{if\(mode==='otp'\)\{otpSubmit\(\);return\}go\.click\(\)\}/);
  assert.doesNotMatch(script,/\.value\s*=\s*['"`][^'"`]+['"`];?\s*\/\/\s*password/i);
  assert.match(engine,/if\(!old\.hasAttribute\('data-keep'\)\)morph\(/);
});

test('مكتمل بتصميم المسودة: يملأ نافذة مكتمل الحالية ولا يحفظ بنفسه، والملحق فقط لما خارج الخطة الموقعة',async()=>{
  const [dashboard,script]=await Promise.all([read('dashboard.js'),read('ui-v2.js')]);
  assert.match(dashboard,/async prefillCompletion\(id,items,lab=null,options=\{\}\)\{\n    const patient=patientById\(id\);if\(!patient\|\|\(VIEW_MODE!=='clinic'&&authUser\?\.role!=='admin'\)\)return/);
  assert.match(dashboard,/function paymentSelectionOutsidePlan\(\)\{[^\n]*return items\.some\(item=>!paymentPlanPrices\.prices\.has\(item\.code\)\)\}/);
  assert.doesNotMatch(script.slice(script.indexOf('const DoneLogic')),/confirmPatientCompletion|mutate\(|fetch\(/);
  // قرار المالك 2026-12-12: «مكتمل» يفتح نافذة الخيارات مباشرة (لا شاشة المنجز أولًا)
  assert.match(script,/act:\(\)=>B\.setStatus\(p\.id,waitingRow\?'arrived':'done'\),/);
  assert.doesNotMatch(script,/if\(!waitingRow&&snapshot\.view==='clinic'&&window\.BestCareDone\)/);
});

test('البنود المحتملة: تُحفظ منفصلة في الخطة السريعة، وتصل الخطة موسومة، وتمنع المشاركة والاعتماد قبل تأكيدها',async()=>{
  const [server,bridge,plan,editor]=await Promise.all([read('netlify/functions/quick-treatment-plans.mjs'),read('netlify/functions/lib/quick-plan-cost-bridge.mjs'),read('netlify/functions/treatment-plan.mjs'),read('treatment-plan.js')]);
  assert.match(server,/optionalSource = Array\.isArray\(body\.optionalItems\) \? body\.optionalItems : \[\]/);
  assert.match(server,/body\.optionalItems\.length > MAX_QUICK_PLAN_OPTIONAL_ITEMS\) return reply\(tooManyOptionalItems\(\), 400\)/);
  assert.match(bridge,/\.\.\.\(source\.optional \? \{ pendingConfirmation: true \} : \{\}\)/);
  assert.match(plan,/\.\.\.\(item\?\.pendingConfirmation === true \? \{ pendingConfirmation: true \} : \{\}\)/);
  assert.match(editor,/if\(state\.phases\.some\(phase=>phase\.items\.some\(item=>item\.pendingConfirmation\)\)\)missing\.push\(/);
});

test('مسودة الخطة المسعّرة تضع البند المحتمل في سطر مستقل موسوم دون دمجه مع المؤكد',async()=>{
  const {buildQuickPlanCostDraft}=await import('../netlify/functions/lib/quick-plan-cost-bridge.mjs');
  const catalog=[{id:'implant-surgery',name:'زراعة',category:'implant',afterPrice:3000},{id:'bone-graft',name:'تطعيم عظمي',category:'implant',afterPrice:1500}];
  const draft=buildQuickPlanCostDraft({quickPlan:{id:'abcdef1234',createdAt:Date.UTC(2026,11,10),patientMrn:'90001',numberingSystem:'fdi',items:[{toothNumber:'46',procedureId:'implant-surgery'}],optionalItems:[{toothNumber:'46',procedureId:'bone-graft'}]},catalog});
  const items=draft.plan.phases.flatMap(phase=>phase.items);
  assert.equal(items.find(item=>item.code==='implant-surgery').pendingConfirmation,undefined);
  assert.equal(items.find(item=>item.code==='bone-graft').pendingConfirmation,true);
  const none=buildQuickPlanCostDraft({quickPlan:{id:'abcdef1234',createdAt:Date.UTC(2026,11,10),patientMrn:'90001',numberingSystem:'fdi',items:[{toothNumber:'46',procedureId:'implant-surgery'}]},catalog});
  assert.ok(none.plan.phases.flatMap(phase=>phase.items).every(item=>!('pendingConfirmation' in item)));
});

test('شاشة مكتمل الجديدة لا تختار توصية المسكنات تلقائيًا',async()=>{
  const dashboard=await read('dashboard.js');
  const block=dashboard.slice(dashboard.indexOf('async prefillCompletion'),dashboard.indexOf('async listUsers'));
  assert.doesNotMatch(block,/rootCanalAftercareRecommendationCheck/);
});

test('خيار «إضافة توصية مسكنات» محذوف من نافذة مكتمل',async()=>{
  const dashboard=await read('dashboard.js');
  assert.match(dashboard,/if\(choice&&input\)\{choice\.hidden=true;input\.checked=false\}/);
});

test('الدخول برمز التحقق يستخدم مسارات الخادم القائمة ولا يحفظ الرمز',async()=>{
  const [dashboard,ui]=await Promise.all([read('dashboard.js'),read('ui-v2.js')]);
  assert.match(dashboard,/requestLoginCode/);assert.match(dashboard,/action=request-otp/);
  assert.match(dashboard,/verifyLoginCode/);assert.match(dashboard,/action=verify-otp/);
  assert.match(ui,/v2LoginContact/);assert.match(ui,/v2LoginCode/);
  assert.doesNotMatch(ui,/localStorage\.setItem\([^)]*[Cc]ode/);
});

test('الخطة تعرض المنجز والمتبقي للقراءة فقط برقم ملف غير صفري ولا تُطبع',async()=>{
  const [plan,html]=await Promise.all([read('treatment-plan.js'),read('treatment-plan.html')]);
  assert.match(plan,/function loadPlanProgress\(\)/);
  assert.match(plan,/\/\^0\+\$\/\.test\(file\)/);
  assert.match(plan,/type:'file',value:file/);
  assert.match(plan,/item\.status==='done'/);
  assert.doesNotMatch(plan.slice(plan.indexOf('function loadPlanProgress'),plan.indexOf('function renderPlanProgress')),/method:'(POST|PUT|PATCH)'/);
  assert.match(html,/@media print\{\.plan-progress-box,\.plan-progress-chip\{display:none!important\}\}/);
});

test('اعتماد الخطة يعرض روابط حالة معمل مُعبّأة دون إنشاء حالة تلقائيًا',async()=>{
  const [plan,lab]=await Promise.all([read('treatment-plan.js'),read('lab.js')]);
  assert.match(plan,/function renderLabFollowUp\(\)/);
  assert.match(plan,/'ceramic-crown':'تركيب تاج'/);
  assert.match(plan,/create:'1',file:/);
  assert.doesNotMatch(plan.slice(plan.indexOf('function renderLabFollowUp'),plan.indexOf('function renderPlanProgress')),/fetch\(/);
  assert.match(lab,/function prefillNewCaseFromPlan\(\)/);
  assert.match(lab,/\^\[1-4\]\[1-8\]\$/);
});

test('أيقونات صف المريض: سطر واحد، مربعات أكبر، لون مميز لكل أيقونة، وحساسية لمس أعلى', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(new URL('../ui-v2.css', import.meta.url), 'utf8'), ui = await readFile(new URL('../ui-v2.js', import.meta.url), 'utf8');
  assert.match(css, /body\.ui-v2 \.v2-root button,body\.ui-v2 \.v2-root a,body\.ui-v2 \.v2-root \[role="button"\]\{touch-action:manipulation;/);
  assert.match(css, /\.v2g-row>:nth-child\(5\)>button::after\{content:"";position:absolute;inset:-6px -3px;/);
  assert.match(css, /\.v2g-row>:nth-child\(5\)\{display:flex!important;flex-wrap:nowrap!important;/, 'سطر واحد بلا انكسار');
  assert.match(css, /flex:1 1 0!important;width:auto!important;min-width:0!important;max-width:72px!important;height:auto!important;min-height:0!important;aspect-ratio:1\/1;/, 'مربعات');
  assert.doesNotMatch(css, /grid-template-columns:repeat\(4,minmax\(0,1fr\)\);gap:9px/, 'شبكة 4×2 أُلغيت');
  assert.match(ui, /const idle=\{plan:\[[^\]]+\],quick:\[[^\]]+\],rx:\[[^\]]+\],lab:\[[^\]]+\],endo:\[[^\]]+\],urgent:\[[^\]]+\]\};/);
  assert.match(ui, /l=v===0&&idle\[k\]\?idle\[k\]:look\[v\];/, 'ألوان الحالات كما هي');
});

test('صف المريض بأسلوب iOS: اسم مختصر، وقت بارز، شارة خطة واحدة، طيّ المكتمل، ترتيب بالحاجة، وبطاقة الآن/التالي', async () => {
  const { readFile } = await import('node:fs/promises');
  const [ui, css, tpl, gen] = await Promise.all(['ui-v2.js', 'ui-v2.css', 'ui-v2-templates.js', 'tools/build-ui-v2-templates.py'].map(name => readFile(new URL(`../${name}`, import.meta.url), 'utf8')));
  // منطق الاسم المختصر (بيانات مصطنعة)
  const body = ui.slice(ui.indexOf('const NAME_JOIN='), ui.indexOf('function mainValues(){'));
  const short = new Function(`${body};return shortPatientName;`)();
  assert.equal(short('مريض تجريبي الأوسط الأخير'), 'مريض الأخير');
  assert.equal(short('سارة محمد آل سعيد'), 'سارة آل سعيد', 'المركّب العائلي يبقى كاملًا');
  assert.equal(short('عبد الله محمد صالح أبو علي'), 'عبد الله أبو علي');
  assert.equal(short('نورة أحمد'), 'نورة أحمد'); assert.equal(short('  خالد  '), 'خالد'); assert.equal(short(''), '');
  assert.match(tpl, /class=\\"v2-time\\"><b>\{\{p\.time\}\}<\/b><small>\{\{p\.n\}\}<\/small>/);
  assert.match(tpl, /aria-label=\\"\{\{p\.name\}\}\\" title=\\"\{\{p\.name\}\}\\" aria-expanded=\\"\{\{ p\.open \}\}\\">\{\{p\.shortName\}\}<\/button>/, 'الاسم الكامل يبقى لقارئ الشاشة والعنوان');
  assert.doesNotMatch(tpl, /v2-approval-badge/, 'شارة خطة واحدة');
  assert.match(tpl, /data-open=\\"\{\{p\.open\}\}\\" data-fold=\\"\{\{p\.fold\}\}\\"/); assert.match(tpl, /class=\\"v2-nownext\\"/); assert.match(tpl, /class=\\"v2-sortbar\\"/);
  assert.match(gen, /v2-nownext/); assert.match(gen, /v2-plan-chip/);
  assert.match(ui, /fold:\(isDone\|\|isCancelled\)&&!open&&!pending,/, 'لا يُطوى صف فيه إجراء معلّق');
  assert.match(ui, /const pending=|pending=Object\.values\(st\)\.some\(v=>v>=2\)\|\|payWarn\|\|Boolean\(p\.awaitingShare\)/);
  assert.match(ui, /const needRank=p=>p\.status==='active'\?0:LIVE\.includes\(p\.status\)\?1:p\.status==='late'\?2:WAITING\.includes\(p\.status\)\?3:p\.status==='done'\?4:5;/);
  assert.match(ui, /show:snapshot\.view==='clinic'&&Boolean\(current\|\|upcoming\)/, 'الآن/التالي لشاشة الطبيب فقط');
  assert.doesNotMatch(ui.slice(ui.indexOf('function mainValues(){'), ui.indexOf('function mainValues(){') + 12000), /localStorage|sessionStorage/);
  assert.match(css, /body\.ui-v2\.view-clinic \.v2-root \.v2-pt:not\(\[data-open="true"\]\) \.v2g-row>:nth-child\(5\)>button\.v2-profile-ib,/);
  assert.match(css, /\.v2-pt\[data-fold="true"\] \.v2g-row>:nth-child\(5\)/); assert.match(css, /\.v2-sortbar button\{min-height:44px/); assert.match(css, /min-height:52px!important;min-width:108px/);
});
