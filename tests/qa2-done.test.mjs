import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const read=name=>readFile(new URL(`../${name}`,import.meta.url),'utf8');
const between=(text,start,end)=>{const a=text.indexOf(start),b=text.indexOf(end,a+1);assert.ok(a>=0&&b>a,`slice ${start}`);return text.slice(a,b)};
const templates=async()=>{const src=await read('ui-v2-templates.js');return JSON.parse(src.slice(src.indexOf('(')+1,src.lastIndexOf(')')))};

// بيئة صغيرة لتشغيل دوال تتبّع مزامنة «مكتمل» كما هي من dashboard.js — بيانات مصطنعة فقط
function completionSyncSandbox(dash,{pushResults=[]}={}){
  const code=between(dash,'const completionPendingSync=new Map();','async function confirmPatientCompletion(');
  const store=new Map(),calls={render:0,toast:[]};
  const context=vm.createContext({
    sync:{dirty:true,pushing:false,pulling:false,blockedCode:'',error:'',localVersion:5,acceptedVersion:0,acceptedDate:''},
    selectedDate:'2026-12-12',ACTIVE_CLINIC_ID:'clinic-t',lang:'ar',pendingCompletionId:null,
    localStorage:{getItem:k=>store.has(k)?store.get(k):null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)},
    setTimeout:(fn)=>{fn();return 0},Date,JSON,Map,Number,String,Boolean,Promise,console,
    render:()=>{calls.render+=1},toast:(a,b)=>calls.toast.push([a,b]),$:()=>null,document:{createElement:()=>({})},
    pushState:async()=>{const next=pushResults.shift();if(next==='ok'){context.sync.acceptedVersion=context.sync.localVersion;context.sync.acceptedDate=context.selectedDate;context.sync.dirty=false;context.sync.error='';return true}context.sync.error='HTTP 500';return false}
  });
  vm.runInContext(code.replace(/^const /gm,'var ').replace(/^let /gm,'var '),context);
  // واجهة النافذة غير مطلوبة في هذا الاختبار
  context.renderCompletionSyncRetry=()=>{};
  return {context,calls,store};
}

test('QA2-1: «مكتمل» لا يعلن النجاح ولا يرسل الطلبات الجانبية قبل قبول الخادم للحفظ',async()=>{
  const dash=await read('dashboard.js');
  const body=between(dash,'async function confirmPatientCompletion(','function renderCompactTimeline(');
  const saveAt=body.indexOf('const saved=await saveCompletionState(completionVersion);');
  assert.ok(saveAt>0,'waits for the state save');
  const run=between(body,'const runAfterSave=async','if(!saved){');
  for(const side of ['trackPaymentProcedureUsage(','ensureTreatmentPlanFromPayment(','refreshTreatmentPlanRegistry(','updateDashboardLabStatus(',"'تم إرسال إجراء الدفع للإدارة'","'حُفظ أمر الدفع — أكمل أمر المعمل'"])assert.ok(run.includes(side),`${side} only after save`);
  // لا طلبات جانبية ولا رسائل نجاح قبل انتظار الحفظ
  const beforeSave=body.slice(body.indexOf('mutate(()=>{'),saveAt);
  assert.doesNotMatch(beforeSave,/trackPaymentProcedureUsage\(|ensureTreatmentPlanFromPayment\(|toast\(/);
  assert.match(body,/if\(!saved\)\{[\s\S]*?deferredCompletion=\{patientId:completionPatientId,version:completionVersion,date:selectedDate,run:earlier\?[\s\S]*?:runAfterSave\};\s*renderCompletionSyncRetry\(\);\s*return;\s*\}/);
  assert.match(dash,/'لم يصل للإدارة بعد — محفوظ على هذا الجهاز وسيُعاد إرساله تلقائيًا\.'/);
  assert.match(dash,/'Not delivered to administration yet — saved on this device and will be re-sent automatically\.'/);
  assert.match(dash,/'↻ أعد المحاولة الآن'/);assert.match(dash,/'↻ Retry now'/);
  // عقد المزامنة كما هو: التتبع يُسجَّل فقط في مسار النجاح بعد حساب dirty
  const push=between(dash,'async function pushState(){','function applyRemote(');
  assert.ok(push.indexOf('sync.acceptedVersion=Math.max(')>push.indexOf('sync.dirty=sentVersion!==sync.localVersion;'));
  assert.ok(push.indexOf('sync.acceptedVersion=Math.max(')<push.indexOf('}catch(e){'));
  assert.doesNotMatch(push,/expectedRevision/);
});

test('QA2-1: تتبع «بانتظار المزامنة» والإعادة اليدوية تعمل بسلوك صحيح',async()=>{
  const dash=await read('dashboard.js');
  const {context,calls}=completionSyncSandbox(dash,{pushResults:['fail','ok']});
  context.markCompletionPending('p-fake',5);
  assert.equal(context.completionAwaitingSync('p-fake'),true);
  assert.equal(await context.saveCompletionState(5),false,'failed PUT is not reported as saved');
  assert.equal(context.completionAwaitingSync('p-fake'),true,'row stays pending after failure');
  let ran=0;context.deferredCompletion={patientId:'p-fake',version:5,date:'2026-12-12',run:async()=>{ran+=1}};
  assert.equal(await context.resumeDeferredCompletion(),false,'side requests wait for the save');
  assert.equal(ran,0);
  assert.equal(await context.saveCompletionState(5),true);
  context.settleCompletionPending();
  assert.equal(context.completionAwaitingSync('p-fake'),false,'pending marker cleared once accepted');
  assert.equal(ran,1,'deferred follow-up runs once after the save succeeds');
  assert.ok(calls.render>0);
  await context.resumeDeferredCompletion();assert.equal(ran,1,'never runs twice');
});

test('QA2-1: صف المريض يعرض «⏳ بانتظار المزامنة» من لقطة الجسر',async()=>{
  const [dash,ui]=await Promise.all([read('dashboard.js'),read('ui-v2.js')]);
  assert.match(dash,/pendingSync:completionAwaitingSync\(p\.id\)/);
  assert.match(ui,/const payLabel=p\.pendingSync\?T\('⏳ بانتظار المزامنة','⏳ Pending sync'\)/);
  assert.match(ui,/payBtn:p\.pendingSync\?T\('⏳ بانتظار المزامنة — لم يصل للإدارة بعد','⏳ Pending sync — not delivered yet'\)/);
});

test('QA2-2: ما أُرسل اليوم يعود «اليوم» قابلًا للتعديل (قرار د. يحيى 2026-12-29) فتحمل إعادة الإرسال الأمر كاملًا',async()=>{
  const [dash,ui]=await Promise.all([read('dashboard.js'),read('ui-v2.js')]);
  assert.match(dash,/const sentAll=\[\.\.\.\(Number\(patient\.paymentRequestedAt\|\|0\)>0&&Array\.isArray\(patient\.paymentItems\)\?patient\.paymentItems:\[\]\),\.\.\.\(Array\.isArray\(patient\.doneItems\)\?patient\.doneItems:\[\]\)\]/);
  const code=between(ui,'  function linesFrom(ctx){','  function todayItems(){');
  const ctx=vm.createContext({NAMES:{'root-canal':'علاج عصب','cosmetic-filling':'حشوة تجميلية'},PHASE:{initial:1,implant:2,prosthetic:3},L:(a)=>a,toothNumbers:t=>t.map(Number).filter(n=>n>=11&&n<=48)});
  vm.runInContext(code,ctx);
  const built=ctx.linesFrom({history:[],plan:{items:[{code:'root-canal',teeth:['36','46'],kind:'initial'}]},sentToday:[{code:'root-canal',teeth:['36']},{code:'cosmetic-filling',teeth:['15'],free:true}]});
  const rct=built.lines.find(line=>line.code==='root-canal'),fill=built.lines.find(line=>line.code==='cosmetic-filling');
  assert.equal(built.st[`${rct.id}:36`],'today');assert.equal(built.st[`${rct.id}:46`],undefined,'46 still remaining');
  assert.ok(fill,'sent item outside the plan is shown');assert.equal(built.st[`${fill.id}:15`],'today');
  assert.equal(built.fr[`${fill.id}:15`],true,'free stays free');assert.equal(built.fr[`${rct.id}:36`],undefined);
  assert.equal(built.sentKeys.size,0);assert.equal(built.editing,true);
  assert.equal(ctx.linesFrom({history:[],plan:null,sentToday:[]}).editing,false);
  // التحديد المحفوظ لا يُستعاد فوق ما أُرسل اليوم
  assert.match(ui,/kept\.lines\?\.length&&!built\.editing\)/);
});

test('QA2-3: الإغلاق بـ✕ يحفظ التحديد الحالي، والإرسال الناجح يمسحه',async()=>{
  const [dash,ui]=await Promise.all([read('dashboard.js'),read('ui-v2.js')]);
  assert.match(ui,/const close=byUser=>\{const was=current;keepDone\(\);host\.hidden=true;/);
  assert.match(ui,/window\.addEventListener\('bestcare:completion-saved',event=>\{const id=String\(event\.detail\?\.patientId\|\|''\);if\(kept&&\(!id\|\|kept\.patientId===id\)\)kept=null\}\)/);
  assert.match(dash,/window\.dispatchEvent\(new CustomEvent\('bestcare:completion-saved',\{detail:\{patientId:String\(p\.id\)\}\}\)\)/);
});

test('QA2-4/5/6/9: تخطيط شاشة «مكتمل» على الجوال، زر ✕، المساعد، ومناطق اللمس',async()=>{
  const [css,T,build]=await Promise.all([read('ui-v2.css'),templates(),read('tools/build-ui-v2-templates.py')]);
  assert.match(T.done,/<div class="v2-done-row" style="display: grid; grid-template-columns: 260px minmax\(0, 1fr\);/);
  assert.match(css,/@media\(max-width:640px\)\{body\.ui-v2 #v2Done \.v2-done-body div\[style\*=\"repeat\(4, minmax\(0, 1fr\)\)\"\]\{[^}]*\}body\.ui-v2 #v2Done \.v2-done-row\{grid-template-columns:minmax\(0,1fr\)!important/);
  assert.match(css,/#v2Done \.v2-done-body div\[style\*="repeat\(4, minmax\(0, 1fr\)\)"\]\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)!important\}/);
  assert.match(css,/body\.ui-v2 #v2Done \.v2-done-close\{float:none;display:block;margin:0 0 8px;margin-inline-start:auto\}/);
  assert.match(css,/body\.v2-done-open \.yahya-assistant-root,body\.v2-done-open #yahyaAssistantBtn\{display:none!important\}/);
  assert.match(css,/#v2Done \[dir=ltr\]>button\.tb::after\{content:"";position:absolute;inset:-6px -1px;min-height:44px\}/);
  assert.match(T.done,/aria-label="\{\{closeAria\}\}" style="width: 44px; height: 44px;/);
  assert.doesNotMatch(T.done,/height: 32px; border-radius: 10px; border: 1px solid #d5dfda/);
  assert.match(build,/QA2 \(2026-12-12\)/);
});

test('QA2-7: لا عربية ثابتة في الوضع الإنجليزي (نافذة السن، رأس المعمل، المراجعة)',async()=>{
  const [dash,ui,T]=await Promise.all([read('dashboard.js'),read('ui-v2.js'),templates()]);
  assert.doesNotMatch(T.done,/إغلاق|<div dir="rtl" style="position: absolute/);
  assert.equal((T.done.match(/<div dir="\{\{popDir\}\}" style="position: absolute/g)||[]).length,2);
  assert.match(ui,/popDir:en\(\)\?'ltr':'rtl',closeAria:L\('إغلاق','Close'\)/);
  assert.match(ui,/items\.map\(item=>B\.procedureName\?B\.procedureName\(item\.name,item\.code\):item\.name\)/);
  const code=between(dash,'function completionReviewRows(','function reviewCompletionChoices(');
  const ctx=vm.createContext({lang:'en',VIEW_MODE:'clinic',authUser:null,procedureDisplayName:(name,code)=>({'root-canal':'Root canal treatment'}[code]||name)});
  vm.runInContext(code,ctx);
  const rows=ctx.completionReviewRows({paymentRequired:true,selection:{items:[{code:'root-canal',name:'علاج عصب',quantity:2}]}});
  assert.deepEqual([...rows[0].items],['Root canal treatment ×2']);
  assert.equal(rows[0].procedures[0].name,'Root canal treatment');
  assert.match(dash,/'periodontal-treatment':'Periodontal treatment'/);
});

test('QA2-8: تذكير المتابعة في طلب المعمل السريع ويُعبّأ في نموذج المعمل',async()=>{
  const [dash,ui]=await Promise.all([read('dashboard.js'),read('ui-v2.js')]);
  assert.match(ui,/const FOLLOW=\[\[0,'بدون','None'\],\[3,'3 أيام','3 days'\],\[7,'أسبوع','1 week'\],\[14,'أسبوعين','2 weeks'\]\];/);
  assert.match(ui,/chip\('data-follow',String\(d\),L\(ar,e\),labUi\.followUpDays===d\)/);
  assert.match(ui,/sentNow:labUi\.sentNow,followUpDays:labUi\.followUpDays\}/);
  const code=between(dash,'function applyLabPrefill(patientId){','function renderLabTeethLine(');
  const el=()=>({value:'',hidden:false,checked:false,options:[]});
  const nodes={labNameSelect:{...el(),options:[{value:'دانتي'}]},labWorkType:{...el(),options:[{value:'تركيب تاج'}]},labCustomNameLabel:el(),labCustomNameInput:el(),labCustomWorkLabel:el(),labCustomWorkInput:el(),labMaterialInput:el(),labShadeInput:el(),labSentNowCheck:el()};
  let rendered=0;
  const ctx=vm.createContext({$:id=>nodes[id],String,Number,pendingLabPrefill:{patientId:'p-fake',name:'دانتي',work:'تركيب تاج',followUpDays:7},labFollowUpDays:0,renderLabFollowUp:()=>{rendered+=1}});
  vm.runInContext(code.replace('function applyLabPrefill','globalThis.applyLabPrefill=function'),ctx);
  ctx.applyLabPrefill('p-fake');
  assert.equal(ctx.labFollowUpDays,7);assert.equal(rendered,1);assert.equal(nodes.labNameSelect.value,'دانتي');
});

test('QA2-10: إجراء المخطط غير الموجود في قائمة الدفع يُنقل إلى «إجراء آخر» بدل إسقاطه',async()=>{
  const [dash,ui]=await Promise.all([read('dashboard.js'),read('ui-v2.js')]);
  const prefill=between(dash,'  async prefillCompletion(id,items,lab=null,options={}){','  /* المنجز بلا أمر دفع');
  assert.match(prefill,/otherCheck\.checked=true;otherCheck\.dispatchEvent/);
  assert.match(prefill,/\$\('paymentOtherInput'\)\.value=text;/);
  assert.match(prefill,/return \{ok:true,missing:\[\],mappedToOther:missing\};/);
  assert.match(ui,/code:line\.code\|\|CODES\[line\.proc\]\|\|'unlisted'/);
  assert.doesNotMatch(ui,/ولم تُضف لأمر الدفع/);
  assert.match(ui,/B\.notify\(L\('أُضيفت كـ«إجراء آخر»','Added as “Other procedure”'\)/);
});

test('QA2-11: لا تظهر مرحلة فارغة، والسن المنجزة كاملة بإطار أخضر',async()=>{
  const [ui,css]=await Promise.all([read('ui-v2.js'),read('ui-v2.css')]);
  assert.match(ui,/const flat=\(vals\.flat\|\|\[\]\)\.filter\(\(item,i,list\)=>!item\.isHead\|\|\(list\[i\+1\]&&list\[i\+1\]\.isRow\)\);/);
  assert.match(ui,/allDone\(t\.n\)\?\{\.\.\.t,cls:`\$\{t\.cls\} alldone`\}:t/);
  assert.match(css,/button\.tb\.alldone\{outline:2\.5px solid #1f9d63/);
  const code=between(ui,'  function polish(vals){','  function values(){');
  const ctx=vm.createContext({current:{sentKeys:new Set()},L:a=>a,rowProcs:()=>[],logic:{state:{lines:[{id:1,proc:'علاج عصب',teeth:[36],ph:1}],st:{'1:36':'done'}}}});
  vm.runInContext(code,ctx);
  const out=ctx.polish({flat:[{isHead:true,title:'1'},{isRow:true,chips:[]},{isHead:true,title:'2'},{isHead:true,title:'3'}],upper:[],lower:[{n:36,cls:'tb'},{n:37,cls:'tb'}]});
  assert.deepEqual(out.flat.map(item=>item.title||'row'),['1','row']);
  assert.equal(out.lower[0].cls,'tb alldone');assert.equal(out.lower[1].cls,'tb');
});

test('QA2-12 (قرار المالك 2026-12-12): لا زر «اختيار المنجز» في نافذة الإدارة؛ استكمال الدفع بالمسار القائم',async()=>{
  const dash=await read('dashboard.js');
  assert.doesNotMatch(between(dash,'function openMissingPaymentOrder(id){','function completionReviewProceduresMarkup('),/ensureDoneChartButton|BestCareDone/);
  assert.match(dash,/if\(!modalOpen\)\{if\(VIEW_MODE==='admin'&&paymentMissingAfterCompletion\(patient\)\)openMissingPaymentOrder\(id\);else finishPatient\(id\)\}/);
});

test('QA2 ميزة (مبسّطة 2026-12-12): الخطة المسعّرة من خطة سريعة تنتظر اعتماد الإدارة فقط — نفس قاعدة الخادم',async()=>{
  const [dash,ui,css,T,rule]=await Promise.all([read('dashboard.js'),read('ui-v2.js'),read('ui-v2.css'),templates(),read('costed-approval-rule.js')]);
  const code=between(dash,'function costedPlanPendingApproval(record){','function costedPlanRecordFor(');
  const ctx=vm.createContext({String,Number,Boolean,Object,RegExp});vm.runInContext(rule,ctx);vm.runInContext(code,ctx);
  const pending=ctx.costedPlanPendingApproval;
  // التعديل النهائي للمالك 2026-12-12: إرسال مساعدة الطبيب = اعتماد للتسعير؛ لا خطة من خطة سريعة «بانتظار» (ومنها القديمة المعلّقة)
  assert.equal(pending({sourceType:'quick_plan',status:'draft'}),false,'legacy without the field = approved by the submission');
  assert.equal(pending({sourceType:'quick_plan',status:'approved_signed'}),false);
  assert.equal(pending({sourceType:'quick_plan',status:'cancelled'}),false);
  assert.equal(pending({sourceType:'payment_order',status:'draft'}),false,'only plans created from quick plans');
  assert.equal(pending(null),false);
  assert.equal(pending({sourceType:'quick_plan',status:'draft',adminApprovalStatus:'approved'}),false);
  assert.equal(pending({sourceType:'quick_plan',status:'draft',adminApprovalStatus:'pending'}),false,'a legacy pending plan counts as approved');
  assert.equal(pending({sourceType:'quick_plan',status:'draft',adminApprovalStatus:'pending',sourceQuickPlanStatus:'pending_review'}),false);
  assert.equal(pending({sourceType:'quick_plan',status:'draft',adminApprovalStatus:'pending',sourceDeleted:true}),false);
  const signed={sourceType:'quick_plan',status:'approved_signed',consentMethod:'admin_verified',consentEvidenceId:'ev-1',patientAcceptedAt:5};
  assert.equal(pending({...signed,adminApprovalStatus:'pending'}),false);
  // خطة ليست من خطة سريعة لا تتغير قاعدتها
  assert.equal(ctx.BestCareCostedApproval.adminApproved({sourceType:'payment_order',status:'draft',adminApprovalStatus:'pending'}),false);
  assert.equal(ctx.BestCareCostedApproval.consentBlocked({sourceType:'quick_plan',status:'draft',adminApprovalStatus:'pending'}),false,'consent is not blocked by a missing administration step');
  // الخادم يستخدم الملف نفسه: needsAdministration تطابق الواجهة على المصفوفة كلها
  const server=await import('../netlify/functions/treatment-plan-admin-approval.mjs');
  for(const r of [{sourceType:'quick_plan',status:'draft'},{...signed,adminApprovalStatus:'approved'},{...signed,adminApprovalStatus:'pending'},{sourceType:'quick_plan',status:'submitted',adminApprovalStatus:'approved'},{sourceType:'quick_plan',status:'draft',adminApprovalStatus:'pending',sourceQuickPlanStatus:'pending_review'},{sourceType:'quick_plan',status:'cancelled',adminApprovalStatus:'pending'},{sourceType:'payment_order',status:'draft'},{sourceType:'quick_plan',status:'draft',sourceDeleted:true}]){
    assert.equal(pending(r),server.__test.needsAdministration(r),`client and server agree: ${JSON.stringify(r)}`);
  }
  // صندوق الإدارة والإشعار يركبان تحديث الوارد القائم — لا استطلاع؛ الاعتماد المباشر طلب عند الضغط فقط
  const block=between(dash,'/* قرار المالك 2026-12-12 (تبسيط المسار)','/* اعتماد مباشر من الصندوق');
  assert.doesNotMatch(block,/setInterval|request\(|fetch\(/);
  const approveFn=between(dash,'/* اعتماد مباشر من الصندوق','function canHandlePayments(){');
  assert.doesNotMatch(approveFn,/setInterval|setTimeout/);
  assert.equal((approveFn.match(/method:'POST'/g)||[]).length,1,'one POST on click');
  assert.match(approveFn,/authUser\?\.role!=='admin'/);
  assert.match(between(dash,'function renderAdminQuickPlanInbox(){','function scheduleAdminQuickPlanInbox(){'),/renderCostedApprovalBox\(\);/);
  assert.match(block,/if\(!adminQuickPlans\.loaded\|\|adminQuickPlans\.loading\)return;/);
  assert.match(block,/box\.className='card admin-costed-approval admin-only'/);
  assert.match(block,/data-costed-approve=/);
  assert.match(block,/'Plan awaiting administration approval':'خطة بانتظار اعتماد الإدارة'/);
  // ربط الصف برقم ملف مطابق تمامًا وغير صفري فقط
  assert.match(block,/if\(!file\|\|isZeroFileNumber\(file\)\)return false;/);
  assert.match(block,/normalizedPlanFile\(toLatinDigits\(plan\.patientMrn\)\)===file/);
  // قرار المالك 2026-12-12: «بانتظار اعتماد الإدارة» أُلغي من الصف والصندوق؛ الشارة الوحيدة «📤 بانتظار الإرسال للمريض»
  assert.match(dash,/awaitingShare:patientPlanAwaitingShare\(p\)/);
  assert.doesNotMatch(dash,/costedPending:/);
  assert.match(dash,/const COSTED_APPROVAL_BOX_RETIRED=true;/);
  assert.match(ui,/approvalBadge:p\.awaitingShare\?T\('📤 بانتظار الإرسال للمريض','📤 Awaiting sending to the patient'\):''/);
  assert.doesNotMatch(ui,/خطة بانتظار اعتماد الإدارة/);
  assert.match(T.main,/<sc-if value="\{\{ p\.planChip \}\}" hint-placeholder-val="\{\{ false \}\}"><button type="button" class="v2-plan-chip" data-tone="\{\{p\.planTone\}\}" onClick="\{\{ p\.planSum \}\}" title="\{\{p\.planSumAria\}\}">\{\{p\.planChip\}\}<\/button><\/sc-if>/);
  assert.match(css,/\.admin-costed-approval-list a\{[^}]*min-height:44px/);
  assert.match(css,/html\[data-theme="dark"\] \.admin-costed-approval\{/);
});
