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
const style=doc.createElement('style');
style.textContent=TPL.css.split('\n').map(rule=>rule.startsWith('@')?rule:rule.split(',').map(sel=>`.v2-root ${sel.trim()}`).join(',')).join('\n');
doc.head.append(style);
/* أسماء إجراءات المسودة ← رموز قائمة إجراءات العيادة. ما لا مقابل له (أو موقوف في قائمة العيادة) يمنع الإرسال برسالة تسمّيه بدل التخمين. */
const CODES={'حشوة تجميلية':'cosmetic-filling','حشوة بعد علاج العصب':'post-rct-filling','علاج عصب':'root-canal','إعادة علاج عصب':'root-canal-retreatment','تركيب تاج سيراميك':'ceramic-crown','تاج سيراميك فوق الزرعة':'implant-crown','تركيب مؤقت':'temporary','فينير سيراميك':'ceramic-veneer','إزالة تاج':'remove-crown','تركيب وتد':'place-post','إزالة وتد':'remove-post','خلع':'extraction','زراعة — الجزء الجراحي':'implant-surgery','دعامة زراعة':'implant-prosthetic-abutment','تطعيم عظمي':'bone-graft','رفع جيب أنفي':'sinus-lift','علاج لثة':'periodontal-treatment','تحويل: تنظيف GBT':'cleaning-gbt','تحويل: تقويم':'ortho-referral','طقم متحرك':'removable-denture','قالب تبييض':'whitening-trays','قالب حماية العضة':'night-guard','تصميم ابتسامة':'smile-design','تركيبة على زرعة قديمة':'prosthesis-old-implant','إزالة زرعة':'implant-removal','حل مشكلة إجراء سابق':'fix-previous-procedure'};
const EN={'حشوة تجميلية':'Composite filling','حشوة بعد علاج العصب':'Post-RCT filling','علاج عصب':'Root canal','إعادة علاج عصب':'Root canal retreatment','تركيب تاج سيراميك':'Ceramic crown','تاج سيراميك فوق الزرعة':'Ceramic crown on implant','تركيب مؤقت':'Temporary crown','فينير سيراميك':'Ceramic veneer','إزالة تاج':'Crown removal','تركيب وتد':'Post placement','إزالة وتد':'Post removal','خلع':'Extraction','زراعة — الجزء الجراحي':'Implant — surgical part','دعامة زراعة':'Implant abutment','تطعيم عظمي':'Bone graft','رفع جيب أنفي':'Sinus lift','علاج لثة':'Periodontal treatment','تحويل: تنظيف GBT':'Referral: GBT cleaning','تحويل: تقويم':'Referral: orthodontics','طقم متحرك':'Removable denture','قالب تبييض':'Whitening trays','قالب حماية العضة':'Night guard','تصميم ابتسامة':'Smile design','تركيبة على زرعة قديمة':'Prosthesis on existing implant','إزالة زرعة':'Implant removal','حل مشكلة إجراء سابق':'Fix a previous procedure'};
/* بلا سن: الفك المختار يُحفظ كنطاق فك (UPPER/LOWER/FULL). قالب التبييض «فوق وتحت» وحدة واحدة (FULL)،
   أما قالب حماية العضة «الكل» فقالبان: واحد لكل فك، فيبقى الفك محفوظًا في كل بند. */
const SCOPE={u:'UPPER',l:'LOWER',b:'FULL'},PER_JAW=new Set(['قالب حماية العضة']);
const SCOPE_TEXT={UPPER:'علوي / Upper',LOWER:'سفلي / Lower',FULL:'الفكّان / Both jaws'};
const logic=new Logic();
logic.state={lang:doc.documentElement.lang==='en'?'en':'ar',mode:'plan',lines:[],sel:[]};
const en=()=>logic.state.lang==='en',L=(ar,e)=>en()?e:ar,tr=name=>en()?EN[name]||name:name;
let notice='',info='',busy=false,submitSeen=false,textOpen=false,lastMirror=null,lastShownError='',planState=bridge?bridge.state():{};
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
  notice='';info='';
  if(busy)return;
  if(logic.state.mode==='done'){notice=L('إثبات المنجز وأمر الدفع يُسجَّلان من زر «مكتمل» في الشاشة الرئيسية؛ هذا التبويب غير مربوط بالحفظ بعد.','Completed work and the payment order are recorded from “Complete” on the main screen; this tab is not connected to saving yet.');show();return}
  const lines=planLines();
  if(!lines.length){notice=L('أضف بندًا واحدًا على الأقل قبل الإرسال','Add at least one item first');show();return}
  if(!$('patientMrn').value.trim()||!planState.patientFound){notice=L('اكتب رقم الملف وتحقق من المريض أولًا','Enter the file number and verify the patient first');show();return}
  const ids=catalogIds();
  if(!ids.size){notice=L('قائمة إجراءات العيادة لم تُحمَّل بعد — انتظر لحظة ثم أعد المحاولة','The clinic procedure list has not loaded yet — wait a moment and retry');show();return}
  /* التحقق من قائمة العيادة المحمَّلة فعلًا (لا من جدول الرموز وحده)، مع تسمية البند الناقص */
  const missing=[...new Set(lines.filter(line=>!CODES[line.proc]||!ids.has(CODES[line.proc])).map(line=>tr(line.proc)))];
  if(missing.length){notice=L(`غير موجود أو موقوف في قائمة إجراءات العيادة: ${missing.join('، ')} — احذفه من الخطة أو اطلب من الإدارة تفعيله`,`Not in (or inactive in) the clinic procedure list: ${missing.join(', ')} — remove it from the plan or ask administration to enable it`);show();return}
  const skipped=[...new Set(optionalLines().filter(line=>!CODES[line.proc]||!ids.has(CODES[line.proc])).map(line=>tr(line.proc)))];
  if(skipped.length)info=L(`سيُرسل دون البند المحتمل: ${skipped.join('، ')} (غير مفعّل في قائمة العيادة)`,`Sending without the possible item: ${skipped.join(', ')} (inactive in the clinic list)`);
  ensureNumbering();syncEntry(true);
  busy=true;submitSeen=false;show();
  setTimeout(()=>{
    $('quickPlanForm').requestSubmit?$('quickPlanForm').requestSubmit():$('submitPlan').click();
    /* إن لم يبدأ الإرسال أصلًا (مثلًا رفض التحقق المحلي) يُفك القفل */
    setTimeout(()=>{if(busy&&!submitSeen&&!(bridge&&bridge.state().submitting)){busy=false;show()}},1500);
  },0);
}
function currentError(){return notice||(planState.error||'')}
function values(){
  const vals=logic.renderVals(),state=$('patientLookupState'),stateText=(state.textContent||'').trim();
  const optional=optionalLines().length,dm=logic.state.mode==='done';
  return {...vals,
    f:{mrnLabel:L('رقم الملف *','File number *'),docLabel:L('الطبيب *','Dentist *'),numLabel:L('ترقيم الأسنان','Tooth numbering'),mrnState:stateText,mrnFg:/error|bad|fail|missing/.test(state.className)?'#b3261e':'#125c3b'},
    tLegend:dm?vals.tLegend:[L('اضغط رقم السن لحذفه من الإجراء · البرتقالي المنقّط = محتمل يؤكده التنسيق · حذف الزراعة يحذف دعامتها وتاجها وبنودها المحتملة ويُبقي الخلع','Tap a tooth number to remove it · dashed amber = possible, confirmed by coordination · removing an implant removes its abutment, crown and possible items but keeps the extraction'),optional?L('البنود المحتملة تصل خطة المريض موسومة «محتمل» ويؤكدها التنسيق قبل مشاركة الخطة','Possible items reach the patient plan marked “possible”; coordination confirms them before the plan is shared'):''].filter(Boolean).join(' · '),
    tApps:L('أطقم وقوالب وتجميل · تُسجَّل للفك: الطقم وقالب الحماية وحدة لكل فك، وقالب التبييض «فوق وتحت» وحدة واحدة للفكين','Dentures, trays & cosmetics · recorded per jaw: a denture or night guard is one unit per jaw; whitening trays “upper + lower” are one unit for both jaws'),
    sendLabel:dm?vals.sendLabel:busy?L('جارٍ الإرسال…','Sending…'):L('إرسال للطبيب للمراجعة','Send for dentist review'),
    sendBg:busy?'#5f8f7a':vals.sendBg,sendBusy:busy?'true':'false',textOpen:textOpen?'true':'false',
    toggleLang:()=>{$('languageToggle').click();logic.setState({lang:en()?'ar':'en'})},
    send,openText:()=>{textOpen=!textOpen;show();if(textOpen)slots.mirror.scrollIntoView({block:'nearest'})}};
}
/* مواضع ثابتة في القالب (data-keep) لا يمسها تحديث المحرك: شريط الخطأ ونص الخطة بجانب زر الإرسال، وتنبيه الخطة المعلّقة تحت الحقول */
const slots=(()=>{
  const make=(tag,cls,attrs={})=>{const node=doc.createElement(tag);node.className=cls;Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,v));node.hidden=true;return node};
  const alert=make('div','qp-send-alert',{role:'alert'}),note=make('div','qp-send-note',{role:'status'}),mirror=make('div','qp-mirror',{role:'region'}),pending=make('a','qp-pending');
  const mirrorTitle=doc.createElement('strong'),mirrorBody=doc.createElement('div');mirrorBody.className='qp-mirror-text';mirror.append(mirrorTitle,mirrorBody);
  return {alert,note,mirror,mirrorTitle,mirrorBody,pending};
})();
function placeSlots(){
  const sendSlot=root.querySelector('#qpSendSlot'),pendingSlot=root.querySelector('#qpPendingSlot');
  if(sendSlot&&slots.alert.parentElement!==sendSlot)sendSlot.append(slots.alert,slots.note,slots.mirror);
  if(pendingSlot&&slots.pending.parentElement!==pendingSlot)pendingSlot.append(slots.pending);
}
function postRender(){
  placeSlots();
  const sendButton=root.querySelector('#qpSend');
  if(sendButton){sendButton.disabled=busy;sendButton.setAttribute('aria-busy',busy?'true':'false')}
  root.classList.toggle('qp-busy',busy);
  root.querySelectorAll('[data-qp="mrn"],[data-qp="clinic"]').forEach(node=>{node.disabled=busy});
  const error=logic.state.mode==='done'?notice:currentError();
  slots.alert.hidden=!error;slots.alert.textContent=error?`⚠ ${error}`:'';
  if(error&&error!==lastShownError)requestAnimationFrame(()=>slots.alert.scrollIntoView({block:'center',behavior:'smooth'}));
  lastShownError=error;
  slots.note.hidden=!info;slots.note.textContent=info?`ℹ ${info}`:'';
  slots.mirror.hidden=!textOpen||logic.state.mode==='done';
  slots.mirror.setAttribute('aria-label',L('نص الخطة (للقراءة فقط)','Plan text (read-only)'));
  slots.mirrorTitle.textContent=L('نص الخطة كما سيُرسل — للقراءة فقط؛ التعديل من المخطط','Plan text exactly as it will be sent — read-only; edit on the chart');
  slots.mirrorBody.textContent=mirrorText()||L('لا بنود بعد','No items yet');
  const pending=logic.state.mode!=='done'&&planState.pendingPlan;
  slots.pending.hidden=!pending;
  if(pending){slots.pending.href=`${pending.href}&lang=${en()?'en':'ar'}`;slots.pending.textContent=L('⚠ توجد خطة بانتظار المراجعة لهذا الملف — فتح وتعديل','⚠ A plan for this file is pending review — open and edit')}
}
const engineView=ENGINE.mount(root,TPL.quickplan,values);
const view={update(){engineView.update();postRender()}};
/* أثناء الإرسال يُقفل المخطط حتى لا تضيع تعديلات بصمت أثناء الطلب */
doc.addEventListener('click',event=>{if(!busy||!root.contains(event.target)||event.target.closest('#qpSendSlot a'))return;event.preventDefault();event.stopPropagation()},true);
/* مسودة الجلسة: البنود ومفتاح منع التكرار فقط (بلا أسماء)، مفتاحها العيادة|رقم الملف؛ تُستعاد لنفس الملف بعد إعادة التحميل وتُمسح بعد الإرسال الناجح */
const DRAFT_PREFIX='bestcare_qp_draft:';
let draftKey='';
const draftStore=()=>{try{return window.sessionStorage}catch{return null}};
const cleanLine=line=>Object.fromEntries(Object.entries({id:line.id,proc:line.proc,teeth:line.teeth,ph:line.ph,ref:line.ref,link:line.link,opt:line.opt,jaw:line.jaw,tag:line.tag,tagEn:line.tagEn}).filter(([,value])=>value!==undefined));
const validLine=line=>line&&typeof line==='object'&&Object.prototype.hasOwnProperty.call(CODES,line.proc)&&Number.isFinite(Number(line.id))&&Array.isArray(line.teeth)&&line.teeth.every(tooth=>Number.isInteger(tooth)&&tooth>=11&&tooth<=48)&&[1,2,3,4].includes(line.ph);
function saveDraft(){
  const storage=draftStore();if(!storage||!draftKey||logic.state.mode==='done'||planState.sent)return;
  const lines=logic.state.lines||[];
  try{if(!lines.length)storage.removeItem(DRAFT_PREFIX+draftKey);else storage.setItem(DRAFT_PREFIX+draftKey,JSON.stringify({items:lines.map(cleanLine),idempotencyKey:bridge?bridge.getIdempotencyKey():''}))}catch{ /* التخزين ممتلئ أو ممنوع: تبقى الخطة على الشاشة */ }
}
function restoreDraft(key){
  const storage=draftStore();if(!storage)return;
  let draft=null;try{draft=JSON.parse(storage.getItem(DRAFT_PREFIX+key)||'null')}catch{draft=null}
  const items=Array.isArray(draft?.items)?draft.items.filter(validLine):[];
  if(!items.length)return;
  if(bridge&&draft.idempotencyKey)bridge.setIdempotencyKey(draft.idempotencyKey);
  info=L('استُعيدت مسودة غير مرسلة لهذا الملف','Restored an unsent draft for this file');
  logic.setState({lines:items,sel:[],more:[],ask:[]});
}
function clearDraft(key){const storage=draftStore();if(storage&&key)try{storage.removeItem(DRAFT_PREFIX+key)}catch{}}
window.addEventListener('beforeunload',event=>{
  if(logic.state.mode==='done'||planState.sent||doc.body.classList.contains('qp-v2-sent'))return;
  if((logic.state.lines||[]).length){event.preventDefault();event.returnValue=''}
});
doc.addEventListener('bestcare:quickplan-state',event=>{
  const previous=planState;planState=event.detail||{};
  if(planState.submitting)submitSeen=true;
  if(busy&&submitSeen&&!planState.submitting)busy=false;
  if(planState.sent&&!previous.sent){clearDraft(draftKey||planState.patientKey);draftKey=''}
  if(planState.patientFound&&planState.patientKey!==draftKey){
    draftKey=planState.patientKey;
    if(!(logic.state.lines||[]).length)restoreDraft(draftKey);else saveDraft();
  }else if(!planState.patientFound&&!planState.sent)draftKey='';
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
logic.onChange=()=>{notice='';if(!/استُعيدت|Restored/.test(info))info='';view.update();syncControls();syncEntry();saveDraft();mountShare()};
root.addEventListener('change',event=>{
  const target=event.target;
  if(target.matches('[data-qp="mrn"]'))lookup(target.value);
  if(target.matches('[data-qp="clinic"]')){const clinic=$('clinicId');clinic.value=target.value;clinic.dispatchEvent(new Event('change',{bubbles:true}))}
});
root.addEventListener('keydown',event=>{if(event.key==='Enter'&&event.target.matches('[data-qp="mrn"]')){event.preventDefault();lookup(event.target.value)}});
const refresh=()=>{view.update();syncControls()};
['patientLookupState','formError','clinicId','successCard','quickPlanForm'].forEach(id=>{const node=$(id);if(node)new MutationObserver(()=>{
  if(id==='successCard'&&!node.hidden)doc.body.classList.add('qp-v2-sent');
  if(id==='quickPlanForm'&&!node.hidden&&doc.body.classList.contains('qp-v2-sent')){doc.body.classList.remove('qp-v2-sent');lastMirror=null;notice='';info='';textOpen=false;logic.setState({lines:[],sel:[],sent:false})}
  refresh();
}).observe(node,{childList:true,subtree:true,characterData:true,attributes:true})});
new MutationObserver(()=>{const next=doc.documentElement.lang==='en'?'en':'ar';if(logic.state.lang!==next)logic.setState({lang:next})}).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
$('patientMrn').addEventListener('input',refresh);
setTimeout(()=>{ensureNumbering();refresh()},1200);
refresh();
})();
