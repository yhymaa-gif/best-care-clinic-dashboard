/* الخطة العلاجية السريعة بواجهة المسودة المعتمدة. منطق الواجهة هو منطق المسودة نفسه (ui-v2-quickplan-logic.js)،
   والتحقق من المريض وقائمة الإجراءات والإرسال يبقى كله في quick-plan.js الحالي: هذه الطبقة تكتب في حقوله وتضغط أزراره فقط. */
(()=>{
'use strict';
const ENGINE=window.BestCareEngine,TPL=window.BestCareTemplates,Logic=window.BestCareQuickPlan,doc=document;
const root=doc.getElementById('qpV2'),$=id=>doc.getElementById(id);
if(!ENGINE||!TPL||!Logic||!root||!$('quickPlanForm'))return;
doc.body.classList.add('qp-v2');
const style=doc.createElement('style');
style.textContent=TPL.css.split('\n').map(rule=>rule.startsWith('@')?rule:rule.split(',').map(sel=>`.v2-root ${sel.trim()}`).join(',')).join('\n');
doc.head.append(style);
/* أسماء إجراءات المسودة ← رموز قائمة إجراءات العيادة. ما لا مقابل له يمنع الإرسال برسالة واضحة بدل التخمين. */
const CODES={'حشوة تجميلية':'cosmetic-filling','حشوة بعد علاج العصب':'post-rct-filling','علاج عصب':'root-canal','إعادة علاج عصب':'root-canal-retreatment','تركيب تاج سيراميك':'ceramic-crown','تاج سيراميك فوق الزرعة':'implant-crown','تركيب مؤقت':'temporary','فينير سيراميك':'ceramic-veneer','إزالة تاج':'remove-crown','تركيب وتد':'place-post','إزالة وتد':'remove-post','خلع':'extraction','زراعة — الجزء الجراحي':'implant-surgery','دعامة زراعة':'implant-prosthetic-abutment','تطعيم عظمي':'bone-graft','رفع جيب أنفي':'sinus-lift','علاج لثة':'periodontal-treatment','تحويل: تنظيف GBT':'cleaning-gbt','تحويل: تقويم':'ortho-referral','طقم متحرك':'removable-denture','قالب تبييض':'whitening-trays','قالب حماية العضة':'night-guard','تصميم ابتسامة':'smile-design'};
const JAW={u:'upper',l:'lower',b:'full'};
const logic=new Logic();
logic.state={lang:doc.documentElement.lang==='en'?'en':'ar',mode:'plan',lines:[],sel:[]};
const en=()=>logic.state.lang==='en',L=(ar,e)=>en()?e:ar;
let notice='',lastText=null;
function planLines(){return (logic.state.lines||[]).filter(line=>!line.opt)}
function optionalLines(){return (logic.state.lines||[]).filter(line=>line.opt)}
/* البنود المحتملة تُرسل منفصلة: تصل خطة المريض موسومة «محتمل — يؤكده التنسيق»، ولا تُشارك أو تُعتمد الخطة قبل تأكيدها أو حذفها */
window.BestCareQuickPlanOptional=()=>optionalLines().flatMap(line=>{const code=CODES[line.proc];if(!code)return[];return (line.teeth&&line.teeth.length?line.teeth:[JAW[line.jaw]||'full']).map(tooth=>({procedureId:code,toothNumber:String(tooth)}))});
function entryText(){
  const rows=[],missing=new Set();
  planLines().forEach(line=>{
    const code=CODES[line.proc];if(!code){missing.add(line.proc);return}
    if(line.teeth&&line.teeth.length)line.teeth.forEach(tooth=>rows.push(`${code} ${tooth}`));
    else rows.push(`${code} ${JAW[line.jaw]||'full'}`);
  });
  return {text:rows.join('\n'),missing:[...missing]};
}
function syncEntry(){
  if(logic.state.mode==='done')return;
  const {text}=entryText();if(text===lastText)return;lastText=text;
  const entry=$('quickEntry');entry.value=text;entry.dispatchEvent(new Event('input',{bubbles:true}));
}
function ensureNumbering(){
  const select=$('numberingSystem'),option=[...select.options].find(item=>/fdi/i.test(item.value)||/fdi/i.test(item.textContent));
  if(option&&select.value!==option.value){select.value=option.value;select.dispatchEvent(new Event('change',{bubbles:true}))}
}
function lookup(value){
  const field=$('patientMrn');field.value=String(value||'').trim();field.dispatchEvent(new Event('input',{bubbles:true}));
  if(field.value)$('lookupPatient').click();
}
function send(){
  notice='';
  if(logic.state.mode==='done'){notice=L('إثبات المنجز وأمر الدفع يُسجَّلان من زر «مكتمل» في الشاشة الرئيسية؛ هذا التبويب غير مربوط بالحفظ بعد.','Completed work and the payment order are recorded from “Complete” on the main screen; this tab is not connected to saving yet.');view.update();return}
  const lines=planLines();
  if(!lines.length){notice=L('أضف بندًا واحدًا على الأقل قبل الاعتماد','Add at least one item first');view.update();return}
  const {missing:planMissing}=entryText(),missing=[...new Set([...planMissing,...optionalLines().filter(line=>!CODES[line.proc]).map(line=>line.proc)])];
  if(missing.length){notice=L(`غير موجود في قائمة إجراءات العيادة: ${missing.join('، ')} — أضفه للقائمة أو احذفه من الخطة`,`Not in the clinic procedure list: ${missing.join(', ')} — add it to the list or remove it`);view.update();return}
  if(!$('patientMrn').value.trim()){notice=L('اكتب رقم الملف وتحقق من المريض أولًا','Enter the file number and verify the patient first');view.update();return}
  ensureNumbering();syncEntry();
  setTimeout(()=>{$('quickPlanForm').requestSubmit?$('quickPlanForm').requestSubmit():$('submitPlan').click();setTimeout(()=>view.update(),600)},350);
}
function values(){
  const vals=logic.renderVals(),state=$('patientLookupState'),stateText=(state.textContent||'').trim(),error=($('formError')?.textContent||'').trim();
  const optional=(logic.state.lines||[]).filter(line=>line.opt).length;
  const message=notice||error;
  return {...vals,
    f:{mrnLabel:L('رقم الملف *','File number *'),docLabel:L('الطبيب *','Dentist *'),numLabel:L('ترقيم الأسنان','Tooth numbering'),mrnState:stateText,mrnFg:/error|bad|fail|missing/.test(state.className)?'#b3261e':'#125c3b'},
    selText:message?'⚠ '+message:vals.selText,
    tLegend:logic.state.mode!=='done'&&optional?`${vals.tLegend} · ${L('البنود المحتملة تصل خطة المريض موسومة «محتمل» ويؤكدها التنسيق قبل مشاركة الخطة','Possible items reach the patient plan marked “possible”; coordination confirms them before the plan is shared')}`:vals.tLegend,
    toggleLang:()=>{$('languageToggle').click();logic.setState({lang:en()?'ar':'en'})},
    send,openText:()=>{doc.body.classList.toggle('qp-v2-legacy');$('quickEntry')?.scrollIntoView({block:'center'})}};
}
const view=ENGINE.mount(root,TPL.quickplan,values);
/* مشاركة صورة مسودة الخطة بالواتساب: تُرسم على الجهاز (quick-plan-share-image.js) وتُشارك من قائمة المشاركة في الجوال */
function shareData(){
  const PH={1:['initial','المعالجات الأولية · Initial treatment'],2:['implant','الجراحة والزراعة · Surgery'],3:['prosthetic','التركيبات · Prosthetics']};
  const JAW_AR={u:'الفك العلوي',l:'الفك السفلي',b:'كامل الفم'},groups=new Map();
  (logic.state.lines||[]).forEach(line=>{
    const ph=PH[line.ph]||PH[1],key=`${ph[0]}|${line.proc}|${line.opt?1:0}`;
    if(!groups.has(ph[0]))groups.set(ph[0],{phase:ph[0],title:ph[1],rows:new Map()});
    const rows=groups.get(ph[0]).rows;if(!rows.has(key))rows.set(key,{proc:line.proc,opt:Boolean(line.opt),teeth:[],jaws:[],count:0});
    const row=rows.get(key);
    if(line.teeth&&line.teeth.length){line.teeth.forEach(t=>{if(!row.teeth.includes(String(t)))row.teeth.push(String(t))});row.count+=line.teeth.length}
    else{const jaw=JAW_AR[line.jaw]||JAW_AR.b;if(!row.jaws.includes(jaw))row.jaws.push(jaw);row.count+=1}
  });
  const order=['initial','implant','prosthetic'];
  const out=[...groups.values()].sort((a,b)=>order.indexOf(a.phase)-order.indexOf(b.phase)).map(g=>({phase:g.phase,title:g.title,rows:[...g.rows.values()].map(r=>({
    label:`${r.proc} × ${r.count}${r.opt?' (محتمل)':''}`,
    teeth:[r.teeth.length?`الأسنان: ${r.teeth.sort((x,y)=>Number(x)-Number(y)).join('، ')}`:'',r.jaws.join('، ')].filter(Boolean).join(' · ')}))}));
  const found=($('patientLookupState')?.textContent||'').split(/[:：]/).slice(1).join(':').trim();
  const clinic=$('clinicId'),doctor=clinic?.selectedOptions?.[0]?.textContent?.split('·').map(x=>x.trim()).find(x=>/د\.|dr|يحي|[ء-ي]{3,}/i.test(x)&&!/عياد|room/i.test(x))||'';
  return {patientName:found,date:new Date().toLocaleDateString('ar-SA-u-ca-gregory-nu-latn'),doctor:doctor?(/^(د\.|dr)/i.test(doctor)?doctor:`د. ${doctor}`):'',groups:out,draft:true};
}
async function shareImage(button){
  const data=shareData();
  if(!data.groups.length){notice=L('أضف بندًا واحدًا على الأقل قبل المشاركة','Add at least one item before sharing');view.update();return}
  const previous=button.textContent;button.disabled=true;button.textContent='…';
  try{const {sharePlanImage}=await import('./quick-plan-share-image.js');const result=await sharePlanImage(data);button.textContent=result==='downloaded'?L('✓ حُفظت الصورة','✓ Image saved'):result==='shared'?L('✓ تمت المشاركة','✓ Shared'):previous}
  catch{notice=L('تعذّر إنشاء الصورة','Could not create the image');view.update()}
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
logic.onChange=()=>{notice='';view.update();syncControls();syncEntry();mountShare()};
root.addEventListener('change',event=>{
  const target=event.target;
  if(target.matches('[data-qp="mrn"]'))lookup(target.value);
  if(target.matches('[data-qp="clinic"]')){const clinic=$('clinicId');clinic.value=target.value;clinic.dispatchEvent(new Event('change',{bubbles:true}))}
});
root.addEventListener('keydown',event=>{if(event.key==='Enter'&&event.target.matches('[data-qp="mrn"]')){event.preventDefault();lookup(event.target.value)}});
const refresh=()=>{view.update();syncControls()};
['patientLookupState','formError','clinicId','successCard','quickPlanForm'].forEach(id=>{const node=$(id);if(node)new MutationObserver(()=>{
  if(id==='successCard'&&!node.hidden)doc.body.classList.add('qp-v2-sent');
  if(id==='quickPlanForm'&&!node.hidden&&doc.body.classList.contains('qp-v2-sent')){doc.body.classList.remove('qp-v2-sent');lastText=null;logic.setState({lines:[],sel:[],sent:false})}
  refresh();
}).observe(node,{childList:true,subtree:true,characterData:true,attributes:true})});
new MutationObserver(()=>{const next=doc.documentElement.lang==='en'?'en':'ar';if(logic.state.lang!==next)logic.setState({lang:next})}).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
$('patientMrn').addEventListener('input',refresh);
setTimeout(()=>{ensureNumbering();refresh()},1200);
refresh();
})();
