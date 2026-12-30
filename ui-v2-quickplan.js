/* الخطة العلاجية السريعة بواجهة المسودة المعتمدة. منطق الواجهة هو منطق المسودة نفسه (ui-v2-quickplan-logic.js)،
   والتحقق من المريض وقائمة الإجراءات والإرسال يبقى كله في quick-plan.js الحالي: هذه الطبقة تسلّمه بنود المخطط عبر
   BestCareQuickPlanBridge وتضغط زر الإرسال فقط. ما يُرسل هو ما يظهر في المخطط بندًا بندًا، وحقل النص مرآة للقراءة فقط. */
(()=>{
'use strict';
const ENGINE=window.BestCareEngine,TPL=window.BestCareTemplates,Logic=window.BestCareQuickPlan,doc=document;
const root=doc.getElementById('qpV2'),$=id=>doc.getElementById(id);
if(!ENGINE||!TPL||!Logic||!root||!$('quickPlanForm'))return;
const bridge=window.BestCareQuickPlanBridge||null;
doc.body.classList.add('qp-v2');
/* QA4: شاشة الممرضة لا تدعم الوضع الداكن: تُثبَّت فاتحة صراحةً (theme.css الداكن لا ينطبق، ومعه أزرار النموذج) */
doc.documentElement.dataset.theme='light';doc.documentElement.style.colorScheme='light';
const style=doc.createElement('style');
style.textContent=TPL.css.split('\n').map(rule=>rule.startsWith('@')?rule:rule.split(',').map(sel=>`.v2-root ${sel.trim()}`).join(',')).join('\n');
doc.head.append(style);
/* أسماء إجراءات المسودة ← رموز قائمة إجراءات العيادة. ما لا مقابل له (أو موقوف في قائمة العيادة) يمنع الإرسال برسالة تسمّيه بدل التخمين. */
const CODES={'حشوة تجميلية':'cosmetic-filling','حشوة بعد علاج العصب':'post-rct-filling','علاج عصب':'root-canal','إعادة علاج عصب':'root-canal-retreatment','تركيب تاج سيراميك':'ceramic-crown','تاج سيراميك فوق الزرعة':'implant-crown','تركيب مؤقت':'temporary','فينير سيراميك':'ceramic-veneer','إزالة تاج':'remove-crown','تركيب وتد':'place-post','إزالة وتد':'remove-post','خلع':'extraction','زراعة — الجزء الجراحي':'implant-surgery','دعامة زراعة':'implant-prosthetic-abutment','تطعيم عظمي':'bone-graft','رفع جيب أنفي':'sinus-lift','علاج لثة':'periodontal-treatment','تحويل: تنظيف GBT':'cleaning-gbt','تحويل: تقويم':'ortho-referral','طقم متحرك':'removable-denture','قالب تبييض':'whitening-trays','قالب حماية العضة':'night-guard','تصميم ابتسامة':'smile-design','تركيبة على زرعة قديمة':'prosthesis-old-implant','إزالة زرعة':'implant-removal','حل مشكلة إجراء سابق':'fix-previous-procedure'};
const EN={'حشوة تجميلية':'Cosmetic filling','حشوة بعد علاج العصب':'Post-RCT filling','علاج عصب':'Root canal','إعادة علاج عصب':'Root canal retreatment','تركيب تاج سيراميك':'Ceramic crown','تاج سيراميك فوق الزرعة':'Ceramic crown on implant','تركيب مؤقت':'Temporary crown','فينير سيراميك':'Ceramic veneer','إزالة تاج':'Crown removal','تركيب وتد':'Post placement','إزالة وتد':'Post removal','خلع':'Extraction','زراعة — الجزء الجراحي':'Implant — surgical part','دعامة زراعة':'Implant abutment','تطعيم عظمي':'Bone graft','رفع جيب أنفي':'Sinus lift','علاج لثة':'Periodontal treatment','تحويل: تنظيف GBT':'Referral: GBT cleaning','تحويل: تقويم':'Referral: orthodontics','طقم متحرك':'Removable denture','قالب تبييض':'Whitening trays','قالب حماية العضة':'Night guard','تصميم ابتسامة':'Smile design','تركيبة على زرعة قديمة':'Prosthesis on existing implant','إزالة زرعة':'Implant removal','حل مشكلة إجراء سابق':'Fix a previous procedure'};
/* بلا سن: الفك المختار يُحفظ كنطاق فك (UPPER/LOWER/FULL). قالب التبييض «فوق وتحت» وحدة واحدة (FULL)،
   أما قالب حماية العضة «الكل» فقالبان: واحد لكل فك، فيبقى الفك محفوظًا في كل بند. */
const SCOPE={u:'UPPER',l:'LOWER',b:'FULL'},PER_JAW=new Set(['قالب حماية العضة']);
const SCOPE_TEXT={UPPER:'علوي / Upper',LOWER:'سفلي / Lower',FULL:'الفكّان / Both jaws'};
const logic=new Logic();
logic.state={lang:doc.documentElement.lang==='en'?'en':'ar',mode:'plan',lines:[],sel:[]};
const en=()=>logic.state.lang==='en',L=(ar,e)=>en()?e:ar,tr=name=>en()?EN[name]||name:name;
let notice='',info='',fileInfo='',infoSticky=false,busy=false,submitSeen=false,textOpen=false,lastMirror=null,lastShownError='',planState=bridge?bridge.state():{};
function planLines(){return (logic.state.lines||[]).filter(line=>!line.opt)}
function optionalLines(){return (logic.state.lines||[]).filter(line=>line.opt)}
function lineScopes(line){
  if(line.teeth&&line.teeth.length)return line.teeth.map(String);
  if(line.jaw==='b'&&PER_JAW.has(line.proc))return['UPPER','LOWER'];
  return[SCOPE[line.jaw]||'FULL'];
}
/* وصف البند ثنائي اللغة وثابت مهما كانت لغة الواجهة (يُحفظ مع الخطة ويدخل في بصمة منع التكرار) */
const itemLabel=line=>`${line.proc} / ${EN[line.proc]||line.proc}${line.tag?` (${line.tag}${line.tagEn&&line.tagEn!==line.tag?` / ${line.tagEn}`:''})`:''}`;
const catalogIds=()=>new Set(bridge?bridge.catalog().map(item=>item.id):[]);
function chartRows(){return planLines().flatMap(line=>lineScopes(line).map(scope=>({procedureId:CODES[line.proc]||'',toothNumber:scope,label:itemLabel(line)})))}
/* البنود المحتملة تُرسل منفصلة: تصل خطة المريض موسومة «محتمل — يؤكده التنسيق». البند المحتمل غير المفعّل في قائمة العيادة يُتخطى (مع ملاحظة ظاهرة) ولا يُسقط الخطة كلها */
window.BestCareQuickPlanOptional=()=>{const ids=catalogIds();return optionalLines().flatMap(line=>{const code=CODES[line.proc];if(!code||!ids.has(code))return[];return lineScopes(line).map(scope=>({procedureId:code,toothNumber:scope,originalInput:itemLabel(line)}))})};
function mirrorText(){
  const where=line=>line.teeth&&line.teeth.length?[...line.teeth].sort((a,b)=>a-b).join('، '):line.jaw?lineScopes(line).map(scope=>SCOPE_TEXT[scope]).join(' + '):line.tag?'':'كامل الفم / Full mouth';
  const row=(line,prefix='')=>{const place=where(line);return `${prefix}${itemLabel(line)}${place?`: ${place}`:''}`};
  return [...planLines().map(line=>row(line)),...optionalLines().map(line=>row(line,'محتمل / Possible: '))].join('\n');
}
function syncEntry(force=false){
  if(logic.state.mode==='done')return;
  const text=mirrorText();if(!force&&text===lastMirror)return;lastMirror=text;
  if(bridge)bridge.sync(text);
}
if(bridge)bridge.setChartSource(chartRows);
function ensureNumbering(){
  const select=$('numberingSystem'),option=[...select.options].find(item=>/fdi/i.test(item.value)||/fdi/i.test(item.textContent));
  if(option&&select.value!==option.value){select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}))}
}
/* نفس رقم الملف وقد وُجد المريض: لا بحث ثانٍ ولا إعادة رسم (Enter ثم مغادرة الحقل كانا يبحثان مرتين ويضيع أول ضغط على سن) */
function lookup(value){
  const field=$('patientMrn'),next=String(value||'').trim();
  if(next&&next===field.value&&planState.patientFound)return;
  if(field.value!==next){field.value=next;field.dispatchEvent(new Event('input',{bubbles:true}))}
  if(next)$('lookupPatient').click();
}
function show(){view.update()}
function send(){
  notice='';if(!infoSticky)info='';
  if(busy)return;
  if(logic.state.mode==='done'){notice=L('إثبات المنجز وأمر الدفع يُسجَّلان من زر «مكتمل» في الشاشة الرئيسية؛ هذا التبويب غير مربوط بالحفظ بعد.','Completed work and the payment order are recorded from “Complete” on the main screen; this tab is not connected to saving yet.');show();return}
  const lines=planLines();
  if(!lines.length){notice=L('أضف بندًا واحدًا على الأقل قبل الإرسال','Add at least one item first');show();return}
  /* QA3: حد بنود الخطة في الخادم (60) يُتحقق منه قبل الإرسال برسالة واضحة بدل رفض 400 عام */
  const max=Number(bridge&&bridge.maxItems)||60,count=chartRows().length;
  if(count>max){notice=()=>L(`الخطة فيها ${count} بندًا والحد الأقصى ${max} — قسّمها إلى خطتين أو احذف بعض البنود قبل الإرسال`,`The plan has ${count} items; the maximum is ${max} — split it into two plans or remove some items before sending`);show();return}
  if(planState.duplicateBlocked){notice=pendingApproved()?L('الإرسال مقفل لهذا الملف: اعتُمدت له خطة اليوم — افتحها من «فتح للعرض»، أو غيّر رقم الملف','Sending is locked for this file: today’s plan was already approved — open it via “Open to view”, or change the file number'):L('الإرسال مقفل لهذا الملف: توجد له خطة اليوم — افتحها من «فتح وتعديل» وعدّلها، أو غيّر رقم الملف','Sending is locked for this file: it already has a plan today — open it via “Open and edit” and edit it, or change the file number');show();return}
  /* QA4: حد البنود المحتملة في الخادم (20، TOO_MANY_OPTIONAL_ITEMS) يُفحص قبل الإرسال برسالة ثنائية اللغة */
  const maxOptional=Number(bridge&&bridge.maxOptionalItems)||20,optionalCount=window.BestCareQuickPlanOptional().length;
  if(optionalCount>maxOptional){notice=()=>L(`البنود المحتملة ${optionalCount} والحد الأقصى ${maxOptional} — احذف بعضها قبل الإرسال`,`There are ${optionalCount} possible items; the maximum is ${maxOptional} — remove some before sending`);show();return}
  if(!$('patientMrn').value.trim()||!planState.patientFound){notice=L('اكتب رقم الملف وتحقق من المريض أولًا','Enter the file number and verify the patient first');show();return}
  const ids=catalogIds();
  if(!ids.size){notice=L('قائمة إجراءات العيادة لم تُحمَّل بعد — انتظر لحظة ثم أعد المحاولة','The clinic procedure list has not loaded yet — wait a moment and retry');show();return}
  /* التحقق من قائمة العيادة المحمَّلة فعلًا (لا من جدول الرموز وحده)، مع تسمية البند الناقص */
  const missing=[...new Set(lines.filter(line=>!CODES[line.proc]||!ids.has(CODES[line.proc])).map(line=>tr(line.proc)))];
  if(missing.length){notice=L(`غير موجود أو موقوف في قائمة إجراءات العيادة: ${missing.join('، ')} — احذفه من الخطة أو اطلب من الإدارة تفعيله`,`Not in (or inactive in) the clinic procedure list: ${missing.join(', ')} — remove it from the plan or ask administration to enable it`);show();return}
  const skipped=[...new Set(optionalLines().filter(line=>!CODES[line.proc]||!ids.has(CODES[line.proc])).map(line=>tr(line.proc)))];
  if(skipped.length){infoSticky=false;info=L(`سيُرسل دون البند المحتمل: ${skipped.join('، ')} (غير مفعّل في قائمة العيادة)`,`Sending without the possible item: ${skipped.join(', ')} (inactive in the clinic list)`)}
  ensureNumbering();syncEntry(true);
  busy=true;submitSeen=false;show();
  setTimeout(()=>{
    $('quickPlanForm').requestSubmit?$('quickPlanForm').requestSubmit():$('submitPlan').click();
    /* إن لم يبدأ الإرسال أصلًا (مثلًا رفض التحقق المحلي) يُفك القفل */
    setTimeout(()=>{if(busy&&!submitSeen&&!(bridge&&bridge.state().submitting)){busy=false;show()}},1500);
  },0);
}
const textOf=value=>typeof value==='function'?value():value||'';
/* QA6: خطة اليوم المعروضة في اللافتة معتمدة (أو مكتملة): تُفتح للعرض لا للتعديل */
const pendingApproved=()=>['approved','completed'].includes(String(planState.pendingPlan?.status||''));
/* قرار المالك 2026-12-12: إرسال الممرضة = اعتماد الطبيب؛ اللافتة تذكر الإدارة فقط */
const pendingAdminApproved=()=>pendingApproved()&&String(planState.pendingPlan?.approvedVia||'')==='administration';
function currentError(){return textOf(notice)||(planState.error||'')}
function values(){
  const vals=logic.renderVals(),state=$('patientLookupState'),stateText=(state.textContent||'').trim();
  const optional=optionalLines().length,dm=logic.state.mode==='done';
  return {...vals,
    f:{mrnLabel:L('رقم الملف *','File number *'),docLabel:L('الطبيب *','Dentist *'),numLabel:L('ترقيم الأسنان','Tooth numbering'),mrnState:stateText,mrnFg:/error|bad|fail|missing/.test(state.className)?'#b3261e':'#125c3b'},
    tLegend:dm?vals.tLegend:[L('اضغط رقم السن لحذفه من الإجراء · البرتقالي المنقّط = محتمل يؤكده التنسيق · حذف الزراعة يحذف دعامتها وتاجها وبنودها المحتملة ويُبقي الخلع','Tap a tooth number to remove it · dashed amber = possible, confirmed by coordination · removing an implant removes its abutment, crown and possible items but keeps the extraction'),optional?L('البنود المحتملة تصل خطة المريض موسومة «محتمل» ويؤكدها التنسيق قبل مشاركة الخطة','Possible items reach the patient plan marked “possible”; coordination confirms them before the plan is shared'):''].filter(Boolean).join(' · '),
    tApps:L('أطقم وقوالب وتجميل · تُسجَّل للفك: الطقم وقالب الحماية وحدة لكل فك، وقالب التبييض «فوق وتحت» وحدة واحدة للفكين','Dentures, trays & cosmetics · recorded per jaw: a denture or night guard is one unit per jaw; whitening trays “upper + lower” are one unit for both jaws'),
    sendLabel:dm?vals.sendLabel:busy?L('جارٍ الإرسال…','Sending…'):L('اعتماد وإرسال للتنسيق','Approve & send to coordination'),
    sendBg:busy?'#5f8f7a':vals.sendBg,sendBusy:busy?'true':'false',textOpen:textOpen?'true':'false',
    toggleLang:()=>{$('languageToggle').click();logic.setState({lang:en()?'ar':'en'})},
    send,openText:()=>{textOpen=!textOpen;show();if(textOpen)slots.mirror.scrollIntoView({block:'nearest'})}};
}
/* مواضع ثابتة في القالب (data-keep) لا يمسها تحديث المحرك: شريط الخطأ ونص الخطة بجانب زر الإرسال، وتنبيه الخطة المعلّقة تحت الحقول */
const slots=(()=>{
  const make=(tag,cls,attrs={})=>{const node=doc.createElement(tag);node.className=cls;Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,v));node.hidden=true;return node};
  const alert=make('div','qp-send-alert',{role:'alert'}),fileNote=make('div','qp-file-note',{role:'status',id:'qpFileNote'}),note=make('div','qp-send-note',{role:'status'}),reason=make('div','qp-send-reason',{role:'status',id:'qpSendReason'}),mirror=make('div','qp-mirror',{role:'region'}),pending=make('a','qp-pending');
  const mirrorTitle=doc.createElement('strong'),mirrorBody=doc.createElement('div');mirrorBody.className='qp-mirror-text';mirror.append(mirrorTitle,mirrorBody);
  return {alert,note,reason,mirror,mirrorTitle,mirrorBody,pending,fileNote};
})();
function placeSlots(){
  const sendSlot=root.querySelector('#qpSendSlot'),pendingSlot=root.querySelector('#qpPendingSlot');
  if(sendSlot&&slots.alert.parentElement!==sendSlot)sendSlot.append(slots.reason,slots.alert,slots.note,slots.mirror);
  if(pendingSlot&&(slots.pending.parentElement!==pendingSlot||slots.fileNote.parentElement!==pendingSlot))pendingSlot.append(slots.fileNote,slots.pending);
}
let menuWasOpen=false;
function postRender(){
  placeSlots();
  const menuOpen=Boolean(logic.state.menuOpen);
  if(menuOpen&&!menuWasOpen)requestAnimationFrame(()=>root.querySelector('#qpAllMenu')?.scrollIntoView({block:'nearest'}));
  menuWasOpen=menuOpen;
  const sendButton=root.querySelector('#qpSend');
  /* QA4: خطة اليوم موجودة لهذا الملف (لافتة «فتح وتعديل» ظاهرة): الإرسال معطّل مع سطر السبب حتى يتغير الملف أو تبدأ خطة جديدة */
  const locked=logic.state.mode!=='done'&&Boolean(planState.duplicateBlocked&&planState.pendingPlan);
  if(sendButton){sendButton.disabled=busy;sendButton.setAttribute('aria-busy',busy?'true':'false');if(locked)sendButton.disabled=true;sendButton.classList.toggle('qp-locked',locked);if(locked)sendButton.setAttribute('aria-describedby','qpSendReason');else sendButton.removeAttribute('aria-describedby')}
  // التعديل النهائي للمالك 2026-12-12: الإرسال = معتمدة للتسعير — نص واحد بسيط بلا «بانتظار»
  slots.reason.hidden=!locked;slots.reason.textContent=!locked?'':L('🔒 الإرسال مقفل: لهذا الملف خطة اليوم (✓ أُرسلت واعتُمدت للتسعير) — افتحها من اللافتة أعلاه، أو غيّر رقم الملف','🔒 Sending is locked: this file already has today’s plan (✓ sent and approved for pricing) — open it from the banner above, or change the file number');
  root.classList.toggle('qp-busy',busy);
  root.querySelectorAll('[data-qp="mrn"],[data-qp="clinic"]').forEach(node=>{node.disabled=busy});
  const error=logic.state.mode==='done'?textOf(notice):currentError(),infoText=textOf(info);
  slots.alert.hidden=!error;slots.alert.textContent=error?`⚠ ${error}`:'';
  if(error&&error!==lastShownError)requestAnimationFrame(()=>slots.alert.scrollIntoView({block:'center',behavior:'smooth'}));
  lastShownError=error;
  slots.note.hidden=!infoText;slots.note.textContent=infoText?`ℹ ${infoText}`:'';
  slots.mirror.hidden=!textOpen||logic.state.mode==='done';
  slots.mirror.setAttribute('aria-label',L('نص الخطة (للقراءة فقط)','Plan text (read-only)'));
  slots.mirrorTitle.textContent=L('نص الخطة كما سيُرسل — للقراءة فقط؛ التعديل من المخطط','Plan text exactly as it will be sent — read-only; edit on the chart');
  slots.mirrorBody.textContent=mirrorText()||L('لا بنود بعد','No items yet');
  const pending=logic.state.mode!=='done'&&planState.pendingPlan;
  slots.pending.hidden=!pending;
  slots.pending.classList.toggle('is-approved',Boolean(pending));
  if(pending){slots.pending.href=`${pending.href}&lang=${en()?'en':'ar'}`;slots.pending.textContent=pendingApproved()?L('✓ أُرسلت واعتُمدت للتسعير — خطة اليوم لهذا المريض · فتح للعرض','✓ Sent and approved for pricing — today’s plan for this patient · open to view'):L('✓ أُرسلت واعتُمدت للتسعير — خطة اليوم لهذا المريض · فتح وتعديل','✓ Sent and approved for pricing — today’s plan for this patient · open and edit')}
  /* QA6: إشعارات تبديل الملف (حفظ مسودة الملف السابق/استعادة مسودة) تظهر قرب حقل رقم الملف لا أسفل الصفحة */
  const fileText=logic.state.mode==='done'?'':textOf(fileInfo);
  slots.fileNote.hidden=!fileText;slots.fileNote.textContent=fileText?`ℹ ${fileText}`:'';
}
const engineView=ENGINE.mount(root,TPL.quickplan,values);
/* ملاحظة المالك 2026-12-31: شاشة الخطط السريعة بلا زر عودة للداشبورد. الزر خارج القالب المولَّد، ويعمل عبر back-link.js (يعيد للصفحة التي فُتحت منها). */
const backLink=doc.createElement('a');backLink.id='qpBackDashboard';backLink.href='./';backLink.setAttribute('data-back-dashboard','');
backLink.style.cssText='display:inline-flex;align-items:center;gap:8px;min-height:44px;margin:10px 12px 0;padding:0 18px;border-radius:999px;background:#173d30;color:#fff;font:700 15px/1 inherit;font-family:inherit;text-decoration:none;box-shadow:0 4px 12px rgba(23,61,48,.2)';
const backLabel=()=>{backLink.textContent=L('→ العودة للداشبورد','← Back to dashboard')};backLabel();root.insertAdjacentElement('beforebegin',backLink);
const view={update(){engineView.update();postRender();backLabel()}};
/* أثناء الإرسال يُقفل المخطط حتى لا تضيع تعديلات بصمت أثناء الطلب */
doc.addEventListener('click',event=>{if(!busy||!root.contains(event.target)||event.target.closest('#qpSendSlot a'))return;event.preventDefault();event.stopPropagation()},true);
/* مسودة الجلسة: البنود ومفتاح منع التكرار فقط (بلا أسماء)، مفتاحها العيادة|رقم الملف؛ تُستعاد لنفس الملف بعد إعادة التحميل وتُمسح بعد الإرسال الناجح.
   QA3: البنود على المخطط «ملك» ملف واحد (draftKey). تغيير رقم الملف لا ينقلها أبدًا لمريض آخر: تُحفظ مسودة باسم الملف السابق، ويُفرَّغ المخطط،
   ثم تُستعاد مسودة الملف الجديد إن وُجدت. ولكل ملف مفتاح منع تكرار خاص به، ولا يُستعاد مفتاح استُخدم في إرسال ناجح. */
const DRAFT_PREFIX='bestcare_qp_draft:',USED_KEYS='bestcare_qp_used_keys';
let draftKey='';
const draftStore=()=>{try{return window.sessionStorage}catch{return null}};
const cleanLine=line=>Object.fromEntries(Object.entries({id:line.id,proc:line.proc,teeth:line.teeth,ph:line.ph,ref:line.ref,link:line.link,opt:line.opt,jaw:line.jaw,tag:line.tag,tagEn:line.tagEn}).filter(([,value])=>value!==undefined));
const validLine=line=>line&&typeof line==='object'&&Object.prototype.hasOwnProperty.call(CODES,line.proc)&&Number.isFinite(Number(line.id))&&Array.isArray(line.teeth)&&line.teeth.every(tooth=>Number.isInteger(tooth)&&tooth>=11&&tooth<=48)&&[1,2,3,4].includes(line.ph);
function usedKeys(){const storage=draftStore();try{const list=JSON.parse(storage?.getItem(USED_KEYS)||'[]');return Array.isArray(list)?list.map(String):[]}catch{return[]}}
function markKeyUsed(key){const storage=draftStore();if(!storage||!key)return;try{storage.setItem(USED_KEYS,JSON.stringify([...usedKeys().filter(item=>item!==key),String(key)].slice(-50)))}catch{}}
function freshKey(){if(bridge&&typeof bridge.newIdempotencyKey==='function')bridge.newIdempotencyKey()}
function saveDraft(){
  const storage=draftStore();if(!storage||!draftKey||logic.state.mode==='done'||planState.sent)return;
  const lines=logic.state.lines||[];
  try{if(!lines.length)storage.removeItem(DRAFT_PREFIX+draftKey);else storage.setItem(DRAFT_PREFIX+draftKey,JSON.stringify({items:lines.map(cleanLine),idempotencyKey:bridge?bridge.getIdempotencyKey():''}))}catch{ /* التخزين ممتلئ أو ممنوع: تبقى الخطة على الشاشة */ }
}
function readDraft(key){
  const storage=draftStore();if(!storage||!key)return null;
  let draft=null;try{draft=JSON.parse(storage.getItem(DRAFT_PREFIX+key)||'null')}catch{draft=null}
  const items=Array.isArray(draft?.items)?draft.items.filter(validLine):[];
  return items.length?{items,idempotencyKey:String(draft.idempotencyKey||'')}:null;
}
function clearDraft(key){const storage=draftStore();if(storage&&key)try{storage.removeItem(DRAFT_PREFIX+key)}catch{}}
/* استعادة مسودة الملف وحده (مع مفتاحه إن لم يُستخدم في إرسال ناجح)، وإلا مفتاح جديد لهذا الملف */
let movedPlan=false,switching=false;
function restoreDraft(key){
  const draft=readDraft(key);
  if(draft&&draft.idempotencyKey&&!usedKeys().includes(draft.idempotencyKey)&&bridge)bridge.setIdempotencyKey(draft.idempotencyKey);else freshKey();
  fileInfo=movedPlan?(draft?()=>L('حُفظت خطة الملف السابق مسودةً باسمه، واستُعيدت مسودة غير مرسلة لهذا الملف','The previous file’s plan was saved as its own draft, and an unsent draft for this file was restored'):()=>L('حُفظت خطة الملف السابق مسودةً باسمه — المخطط الآن فارغ لهذا الملف','The previous file’s plan was saved as its own draft — the chart is now empty for this file')):draft?()=>L('استُعيدت مسودة غير مرسلة لهذا الملف','Restored an unsent draft for this file'):'';
  info='';infoSticky=false;
  if(draft)logic.setState({lines:draft.items,sel:[],more:[],ask:[],menuOpen:false});
}
/* المخطط ينتقل لملف آخر: لا تُنقل البنود أبدًا؛ تُحفظ مسودة باسم الملف السابق ويُفرَّغ المخطط، ثم تُستعاد مسودة الملف الجديد إن وُجدت */
function switchOwner(nextKey){
  const previousKey=draftKey,hadLines=(logic.state.lines||[]).length>0;
  /* بنود رُسمت قبل التحقق من أي ملف: تُنسب لأول ملف يُتحقق منه (لا نقل من مريض لآخر)، بمفتاح جديد */
  if(hadLines&&!previousKey){
    const replaced=readDraft(nextKey);
    draftKey=nextKey;freshKey();saveDraft();
    if(replaced)fileInfo=()=>L('حلّت الخطة المعروضة محل مسودة سابقة غير مرسلة لهذا الملف','The plan on screen replaced an earlier unsent draft for this file');
    return;
  }
  if(hadLines&&previousKey===nextKey)return;
  movedPlan=hadLines;
  /* المالك فارغ أثناء التفريغ حتى لا يمسح تفريغ المخطط مسودة أي ملف */
  if(hadLines){saveDraft();draftKey='';switching=true;try{logic.setState({lines:[],sel:[],more:[],ask:[],menuOpen:false})}finally{switching=false}}
  draftKey=nextKey;
  if(!(logic.state.lines||[]).length)restoreDraft(draftKey);
  movedPlan=false;
}
window.addEventListener('beforeunload',event=>{
  if(logic.state.mode==='done'||planState.sent||doc.body.classList.contains('qp-v2-sent'))return;
  if((logic.state.lines||[]).length){event.preventDefault();event.returnValue=''}
});
let usageSignature='';
function applyUsage(usage){
  const signature=JSON.stringify(usage||{});if(signature===usageSignature)return;usageSignature=signature;
  /* استخدام فعلي من قائمة العيادة (بالرمز) ← أسماء إجراءات المخطط؛ بلا بيانات فعلية لا تُعرض أي أعداد */
  logic.state.usage=Object.fromEntries(Object.entries(CODES).map(([name,code])=>[name,Math.max(0,Math.round(Number((usage||{})[code])||0))]));
}
doc.addEventListener('bestcare:quickplan-state',event=>{
  const previous=planState;planState=event.detail||{};
  if(planState.submitting)submitSeen=true;
  if(busy&&submitSeen&&!planState.submitting)busy=false;
  applyUsage(planState.usage);
  if(planState.sent&&!previous.sent){clearDraft(draftKey||planState.patientKey);if(bridge)markKeyUsed(bridge.getIdempotencyKey());draftKey='';info='';fileInfo='';infoSticky=false}
  /* أثناء التبديل نفسه قد يصل حدث متداخل (تفريغ المخطط يعيد التحليل)؛ لا تبديل ثانٍ داخله */
  if(switching){view.update();return}
  if(planState.patientFound&&planState.patientKey!==draftKey&&!planState.sent)switchOwner(planState.patientKey);
  else if(!planState.sent&&(logic.state.lines||[]).length)saveDraft();
  view.update();
});
/* مشاركة صورة مسودة الخطة بالواتساب: تُرسم على الجهاز (quick-plan-share-image.js) وتُشارك من قائمة المشاركة في الجوال */
function shareDoctor(){
  const raw=String((bridge?bridge.dentistName():'')||$('treatingDentist')?.value||'').trim().replace(/\s+/g,' ');
  if(!raw)return'';
  return /^(د\.|د\s|دكتور|دكتورة|dr\.?\s)/i.test(raw)?raw:`د. ${raw}`;
}
function shareData(){
  const PH={1:['initial','المعالجات الأولية · Initial treatment'],2:['implant','الجراحة والزراعة · Surgery'],3:['prosthetic','التركيبات · Prosthetics']};
  const JAW_AR={u:'الفك العلوي',l:'الفك السفلي',b:'الفكّان'},groups=new Map();
  (logic.state.lines||[]).forEach(line=>{
    const ph=PH[line.ph]||PH[1],key=`${ph[0]}|${line.proc}|${line.opt?1:0}`;
    if(!groups.has(ph[0]))groups.set(ph[0],{phase:ph[0],title:ph[1],rows:new Map()});
    const rows=groups.get(ph[0]).rows;if(!rows.has(key))rows.set(key,{proc:line.proc,opt:Boolean(line.opt),teeth:[],jaws:[],count:0});
    const row=rows.get(key);
    if(line.teeth&&line.teeth.length){line.teeth.forEach(t=>{if(!row.teeth.includes(String(t)))row.teeth.push(String(t))});row.count+=line.teeth.length}
    else{const jaw=JAW_AR[line.jaw]||'كامل الفم';if(!row.jaws.includes(jaw))row.jaws.push(jaw);row.count+=lineScopes(line).length}
  });
  const order=['initial','implant','prosthetic'];
  const out=[...groups.values()].sort((a,b)=>order.indexOf(a.phase)-order.indexOf(b.phase)).map(g=>({phase:g.phase,title:g.title,rows:[...g.rows.values()].map(r=>({
    label:`${r.proc} × ${r.count}${r.opt?' (محتمل)':''}`,
    teeth:[r.teeth.length?`الأسنان: ${r.teeth.sort((x,y)=>Number(x)-Number(y)).join('، ')}`:'',r.jaws.join('، ')].filter(Boolean).join(' · ')}))}));
  const name=String((bridge?bridge.patientName():'')||$('patientName')?.value||'').trim();
  return {patientName:name,date:new Date().toLocaleDateString('ar-SA-u-ca-gregory-nu-latn'),doctor:shareDoctor(),groups:out,draft:true};
}
async function shareImage(button){
  const data=shareData();
  if(!data.groups.length){notice=L('أضف بندًا واحدًا على الأقل قبل المشاركة','Add at least one item before sharing');show();return}
  const previous=button.textContent;button.disabled=true;button.textContent='…';
  try{const {sharePlanImage}=await import('./quick-plan-share-image.js');const result=await sharePlanImage(data);button.textContent=result==='downloaded'?L('✓ حُفظت الصورة','✓ Image saved'):result==='shared'?L('✓ تمت المشاركة','✓ Shared'):previous}
  catch{notice=L('تعذّر إنشاء الصورة','Could not create the image');show()}
  finally{button.disabled=false;setTimeout(()=>{button.textContent=shareLabel()},1600)}
}
const shareLabel=()=>L('🖼 مشاركة المسودة واتساب','🖼 Share draft (WhatsApp)');
function mountShare(){
  const slot=root.querySelector('#qpShareSlot');if(!slot||slot.firstChild)return;
  const button=doc.createElement('button');button.type='button';button.id='qpShareImage';button.className='qp-share-image';button.textContent=shareLabel();
  button.addEventListener('click',()=>shareImage(button));slot.appendChild(button);
  new MutationObserver(()=>{if(!button.disabled)button.textContent=shareLabel()}).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
}
mountShare();
function syncControls(){
  const input=root.querySelector('[data-qp="mrn"]'),select=root.querySelector('[data-qp="clinic"]'),clinic=$('clinicId');
  if(input&&doc.activeElement!==input&&input.value!==$('patientMrn').value)input.value=$('patientMrn').value;
  if(select&&clinic){
    const signature=[...clinic.options].map(option=>option.value+'|'+option.textContent).join('\n');
    if(select.dataset.signature!==signature){select.dataset.signature=signature;select.replaceChildren(...[...clinic.options].map(option=>new Option(option.textContent,option.value)))}
    if(select.value!==clinic.value)select.value=clinic.value;
  }
}
let seenLines=null,seenSel=null;
logic.onChange=()=>{
  const lines=logic.state.lines||[];
  /* رسائل التنبيه تبقى عند تبديل اللغة وحده، وتُمسح عند تغيير الخطة نفسها */
  if(lines!==seenLines||logic.state.sel!==seenSel){notice='';if(!infoSticky)info=''}
  if(lines!==seenLines&&!switching){
    /* مالك البنود: الملف المعروض عند أول بند؛ إذا فُرّغ المخطط يُحذف مسودته ويعود المالك للملف الحالي إن وُجد */
    if(!lines.length){saveDraft();draftKey=planState.patientFound&&!planState.sent?planState.patientKey:''}
    else if(!draftKey&&planState.patientFound&&!planState.sent)draftKey=planState.patientKey;
  }
  seenLines=lines;seenSel=logic.state.sel;
  view.update();syncControls();syncEntry();if(!switching)saveDraft();mountShare();
};
root.addEventListener('change',event=>{
  const target=event.target;
  if(target.matches('[data-qp="mrn"]'))lookup(target.value);
  if(target.matches('[data-qp="clinic"]')){const clinic=$('clinicId');clinic.value=target.value;clinic.dispatchEvent(new Event('change',{bubbles:true}))}
});
root.addEventListener('keydown',event=>{if(event.key==='Enter'&&event.target.matches('[data-qp="mrn"]')){event.preventDefault();lookup(event.target.value)}});
/* QA3: قائمة «كل الإجراءات» تُغلق بـEsc أو بالنقر خارجها (وليس باختيار إجراء فقط)، ويعود التركيز لزرها */
doc.addEventListener('keydown',event=>{if(event.key!=='Escape'||!logic.state.menuOpen)return;event.preventDefault();logic.setState({menuOpen:false});root.querySelector('#qpAllBtn')?.focus()});
doc.addEventListener('pointerdown',event=>{if(!logic.state.menuOpen)return;const target=event.target;if(target&&target.closest&&(target.closest('#qpAllMenu')||target.closest('#qpAllBtn')))return;logic.setState({menuOpen:false})},true);
const refresh=()=>{view.update();syncControls()};
['patientLookupState','formError','clinicId','successCard','quickPlanForm'].forEach(id=>{const node=$(id);if(node)new MutationObserver(()=>{
  if(id==='successCard'&&!node.hidden)doc.body.classList.add('qp-v2-sent');
  if(id==='quickPlanForm'&&!node.hidden&&doc.body.classList.contains('qp-v2-sent')){doc.body.classList.remove('qp-v2-sent');lastMirror=null;notice='';info='';fileInfo='';infoSticky=false;textOpen=false;logic.setState({lines:[],sel:[],sent:false})}
  refresh();
}).observe(node,{childList:true,subtree:true,characterData:true,attributes:true})});
new MutationObserver(()=>{const next=doc.documentElement.lang==='en'?'en':'ar';if(logic.state.lang!==next)logic.setState({lang:next})}).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
$('patientMrn').addEventListener('input',refresh);
setTimeout(()=>{ensureNumbering();refresh()},1200);
refresh();
})();
