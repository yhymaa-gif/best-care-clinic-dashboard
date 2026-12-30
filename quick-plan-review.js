import { normalizeToothOrScope, procedureDisplayLabel, generateTreatmentPlanText, generateClinicalNote, generateWhatsAppText, TREATMENT_PHASES, treatmentPhase, treatmentPhaseLabel, toothLabel, isJawScope, DRAFT_NOTICE, quickPlanProgress } from './quick-plan-core.js';
import { progressModel, progressNoteLines, progressSummaryHtml, progressListsHtml, legendHtml, mountChart } from './plan-progress-view.js?v=20261227-progress';

// ===== Language (Arabic default, RTL; follows ?lang= and the shared app toggle) =====
const urlParams=new URLSearchParams(location.search);
let language=urlParams.get('lang')==='en'?'en':urlParams.get('lang')==='ar'?'ar':localStorage.getItem('bestcare_lang')==='en'?'en':'ar';
const L=(ar,en)=>language==='en'?en:ar;
const dateLocale=()=>language==='en'?'en-GB':'ar-SA-u-ca-gregory-nu-latn';
function applyLanguage(){
  document.documentElement.lang=language;document.documentElement.dir=language==='en'?'ltr':'rtl';
  document.title=L('الخطط العلاجية السريعة — التقدم والمراجعة | أفضل عناية','Quick treatment plans — progress & review | Best Care');
  document.querySelectorAll('[data-en]').forEach(node=>{if(!node.hasAttribute('data-ar'))node.setAttribute('data-ar',node.textContent);node.textContent=language==='en'?node.dataset.en:node.dataset.ar});
  for(const attr of ['aria','title','alt']){
    const name=attr==='aria'?'aria-label':attr;
    document.querySelectorAll(`[data-en-${attr}]`).forEach(node=>{const arKey=`data-ar-${attr}`;if(!node.hasAttribute(arKey))node.setAttribute(arKey,node.getAttribute(name)||'');node.setAttribute(name,language==='en'?node.getAttribute(`data-en-${attr}`):node.getAttribute(arKey))});
  }
  const toggle=$('reviewLanguageToggle');toggle.textContent=language==='en'?'العربية':'English';toggle.lang=language==='en'?'ar':'en';toggle.setAttribute('aria-label',L('التبديل إلى الإنجليزية','Switch to Arabic'));
  updateBackLink();updateQuickPlanLink();
}

const $=id=>document.getElementById(id),esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const request=async(url,options={})=>fetch(url,{credentials:'include',cache:'no-store',...options});
let sessionUser=null,clinics=[],catalog=[],plans=[],active=null,plansLoading=false;
let saving=false,dirty=false,shortNoteTouched=false,shortNotePlanId='',baseline=null,lastConflict=null;
const quickPlanChannel='BroadcastChannel'in window?new BroadcastChannel('bestcare-quick-plans'):null;
const clinicLabel=id=>{const item=clinics.find(clinic=>clinic.id===id);return item?`${item.name}${item.roomNumber?` · ${L('غرفة','Room')} ${item.roomNumber}`:''}${item.doctorName?` · ${item.doctorName}`:''}`:id};
const procedureLabel=item=>procedureDisplayLabel(item,language);
const doctorPrefix=(name,lang)=>{const value=String(name||'').trim();if(!value)return'';return /^(د\.|dr\.?\s)/i.test(value)||/^dr\.?$/i.test(value)?value:`${lang==='ar'?'د.':'Dr.'} ${value}`};
/* طلب المالك 2026-12-13: الخطة المعتمدة تبقى قابلة للتعديل (المكتملة لا)؛ الحفظ يعيدها «معتمدة للتسعير» */
const canEditStatus=status=>status==='pending_review'||status==='approved';
const statusLabel=status=>({pending_review:L('✓ أُرسلت واعتُمدت للتسعير','✓ SENT AND APPROVED FOR PRICING'),approved:L('معتمدة','APPROVED'),completed:L('مكتملة','COMPLETED')}[status]||String(status||'').replaceAll('_',' ').toUpperCase());

// ===== Friendly bilingual errors (next to the action bar) =====
async function readJson(response){try{return await response.json()}catch{return{}}}
const CODE_EN={REVISION_CONFLICT:'Someone else saved this plan after you opened it. Reload, or apply your edits to the latest version.',DUPLICATE_SAME_DAY:'A quick plan was already sent for this patient today.',
  // QA3: رموز الخادم الجديدة (qa3-srv) — العربية من errorAr، والإنجليزية ثابتة هنا
  ADMIN_APPROVAL_REQUIRED:'Administration approval is required first.',QUICK_PLAN_NOT_APPROVED:'This quick plan has not been approved by the doctor yet.',SOURCE_DELETED:'This quick plan was deleted.',CONCURRENT_UPDATE:'The plan was updated elsewhere. Reload and try again.',TOO_MANY_ITEMS:'Too many procedures (maximum 60).',NO_ITEMS:'Add at least one procedure.',INVALID_ITEM:'One of the procedures is invalid. Review the procedures and teeth.'};
function friendlyError(status,data={}){
  if(data.code==='TOO_MANY_ITEMS'&&Number(data.limit)>0)return{ar:data.errorAr||`عدد الإجراءات كبير (الحد ${Number(data.limit)}).`,en:`Too many procedures (maximum ${Number(data.limit)}).`};
  if(data.errorAr&&CODE_EN[data.code])return{ar:data.errorAr,en:CODE_EN[data.code]};
  if(data.errorAr&&data.error)return{ar:data.errorAr,en:String(data.error).split(' / ')[0]};
  if(data.error&&/[؀-ۿ]/.test(data.error)&&data.error.includes(' / ')){const [en,...ar]=String(data.error).split(' / ');return{ar:ar.join(' / '),en}}
  if(status===401)return{ar:'انتهت الجلسة. سجّل الدخول من لوحة التحكم ثم أعد المحاولة؛ تعديلاتك ما زالت هنا.',en:'Your session expired. Sign in from the dashboard and try again; your edits are still here.'};
  if(status===403)return{ar:'ليست لديك صلاحية لهذا الإجراء في هذه العيادة.',en:'You do not have permission for this action in this clinic.'};
  if(status===404)return{ar:'لم تعد هذه الخطة متاحة.',en:'This plan is no longer available.'};
  if(status===409)return{ar:'تعارض في الحفظ: تغيّرت الخطة على جهاز آخر.',en:'Save conflict: the plan changed on another device.'};
  if(status>=500||!data.error)return{ar:'الخادم غير متاح مؤقتًا. لم يُحفظ شيء، وتعديلاتك باقية؛ أعد المحاولة بعد لحظات.',en:'The server is temporarily unavailable. Nothing was saved and your edits are kept; try again shortly.'};
  return{ar:'تعذر إكمال الطلب.',en:String(data.error)};
}
class ReviewError extends Error{constructor(status,data){const message=friendlyError(status,data);super(`${message.ar} — ${message.en}`);this.status=status;this.data=data;this.bilingual=message}}
const networkError=()=>new ReviewError(0,{errorAr:'لا يوجد اتصال بالشبكة. تعديلاتك باقية؛ أعد المحاولة عند عودة الاتصال.',error:'No network connection. Your edits are kept; try again when you are back online.'});
function renderErrorInto(node,error){
  if(!error){node.hidden=true;node.textContent='';return}
  const message=error.bilingual||(typeof error==='string'?{ar:error,en:''}:{ar:error.message||'',en:''});
  const first=language==='en'?message.en||message.ar:message.ar||message.en,second=language==='en'?message.ar:message.en;
  node.innerHTML=`<span>${esc(first)}</span>${second&&second!==first?`<span class="error-alt" dir="auto">${esc(second)}</span>`:''}`;node.hidden=false;
}
const setError=(id,message='')=>{const node=$(id);if(!message){node.hidden=true;node.textContent='';return}if(typeof message==='string'){node.hidden=false;node.textContent=message;return}renderErrorInto(node,message)};
function showActionError(error){renderErrorInto($('reviewError'),error);$('reviewError').scrollIntoView({block:'nearest',behavior:'smooth'})}
function toast(message){const node=$('reviewToast');node.textContent=message;node.hidden=false;clearTimeout(toast.timer);toast.timer=setTimeout(()=>{node.hidden=true},2600)}

function updateQuickPlanLink(){const link=document.querySelector('.quick-plan-add');if(!link)return;const params=new URLSearchParams({clinic:$('reviewClinic')?.value||active?.clinicId||'clinic-1',lang:language});if(active?.patientMrn)params.set('mrn',active.patientMrn);link.href=`./quick-plan?${params}`}
function updateBackLink(){const params=new URLSearchParams({lang:language});const clinic=$('reviewClinic')?.value||sessionUser?.clinicId;if(clinic)params.set('clinic',clinic);if(sessionUser?.role==='admin')params.set('view','admin');$('backToDashboard').href=`./?${params}`}
async function loadSession(){const response=await request('/api/auth?action=session'),data=await readJson(response);if(!response.ok)throw new ReviewError(response.status,data);sessionUser=data.user;updateBackLink()}
async function loadClinics(){const response=await request('/api/clinics'),data=await readJson(response);if(!response.ok)throw new ReviewError(response.status,data);clinics=(data.clinics||[]).filter(item=>item.active!==false);renderClinicOptions();const requested=urlParams.get('clinic');if(clinics.some(item=>item.id===requested))$('reviewClinic').value=requested;updateQuickPlanLink();updateBackLink()}
function renderClinicOptions(){const current=$('reviewClinic').value;$('reviewClinic').innerHTML=clinics.map(item=>`<option value="${esc(item.id)}">${esc(clinicLabel(item.id))}</option>`).join('');if(current)$('reviewClinic').value=current}
let catalogGeneration=0,catalogFingerprint='',catalogRefreshBusy=false,catalogCheckedAt=0;
async function loadCatalog(){
  const clinicId=$('reviewClinic').value,generation=++catalogGeneration;
  const response=await request(`/api/treatment-catalog?clinic=${encodeURIComponent(clinicId)}`),data=await readJson(response);
  if(!response.ok)throw new ReviewError(response.status,data);
  if(generation!==catalogGeneration||clinicId!==$('reviewClinic').value)return;
  const next=(data.items||[]).filter(item=>item.active!==false&&item.status!=='inactive'),fingerprint=JSON.stringify([clinicId,next]);catalogCheckedAt=Date.now();
  if(fingerprint===catalogFingerprint)return;
  catalog=next;catalogFingerprint=fingerprint;
  // Refresh option lists only, never overwrite saved snapshots or unsaved text/teeth.
  document.querySelectorAll('[data-review-procedure]').forEach(select=>{const item=active?.items?.[Number(select.closest('[data-review-index]')?.dataset.reviewIndex)];if(item)select.innerHTML=procedureOptions(item.procedureId)});
}
async function refreshReviewCatalog(force=false){
  if(!sessionUser||!$('reviewClinic').value||document.hidden||navigator.onLine===false||catalogRefreshBusy||(!force&&Date.now()-catalogCheckedAt<5000))return;
  catalogRefreshBusy=true;try{await loadCatalog()}catch{ /* Retry on the next wake; retain the editor. */ }finally{catalogRefreshBusy=false}
}
quickPlanChannel?.addEventListener('message',event=>{if(event.data?.type==='catalog-updated'&&event.data.clinicId===$('reviewClinic').value)refreshReviewCatalog(true)});
window.addEventListener('focus',()=>refreshReviewCatalog());window.addEventListener('online',()=>refreshReviewCatalog(true));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshReviewCatalog()});setInterval(()=>refreshReviewCatalog(),30000);
async function confirmMissingReviewPlan(clinicId){
  const id=active?.id;if(!id||active.clinicId!==clinicId||plans.some(plan=>plan.id===id))return;
  try{
    // Lists may be incomplete during a transient storage failure. Never discard
    // unsaved edits on absence alone; only the scoped record's 404 confirms removal.
    const response=await request(`/api/quick-treatment-plans?clinic=${encodeURIComponent(clinicId)}&id=${encodeURIComponent(id)}`);
    if(response.status!==404||active?.id!==id||active?.clinicId!==clinicId||$('reviewClinic').value!==clinicId)return;
    closePlan(true);setError('queueError','لم تعد هذه الخطة السريعة متاحة؛ الخطة المسعّرة المرتبطة وملف المريض بلا تغيير. — This quick-plan submission is no longer available. Its linked costed plan and patient record are unchanged.');
  }catch{ /* Keep the current editor and unsaved changes on network errors. */ }
}
async function loadPlans(){if(plansLoading)return;plansLoading=true;setError('queueError');if(!plans.length)$('reviewQueueList').innerHTML=`<p class="empty-preview">${L('جارٍ تحميل الخطط…','Loading submissions…')}</p>`;try{const clinicId=$('reviewClinic').value;let response;try{response=await request(`/api/quick-treatment-plans?clinic=${encodeURIComponent(clinicId)}`)}catch{throw networkError()}const data=await readJson(response);if(!response.ok)throw new ReviewError(response.status,data);if(clinicId!==$('reviewClinic').value)return;plans=(data.plans||[]).filter(plan=>!plan.deletedAt);await confirmMissingReviewPlan(clinicId);if(clinicId!==$('reviewClinic').value)return;renderQueue();const focus=urlParams.get('id');if(focus&&!active){const plan=plans.find(item=>item.id===focus);if(plan)openPlan(plan)}}finally{plansLoading=false}}
function renderQueue(){const status=$('reviewStatus').value,visible=plans.filter(plan=>status==='all'||plan.status===status);if(!visible.length){$('reviewQueueList').innerHTML=`<p class="empty-preview">${L('لا توجد خطط في هذا العرض.','No submissions in this view.')}</p>`;return}$('reviewQueueList').innerHTML=visible.map(plan=>`<button type="button" class="queue-item ${active?.id===plan.id?'active':''}" data-plan-id="${esc(plan.id)}"><strong><bdi>${esc(plan.patientName||`${L('ملف','MRN')} ${plan.patientMrn}`)}</bdi></strong><small>${L('ملف','MRN')} <bdi>${esc(plan.patientMrn)}</bdi> · <bdi>${esc(plan.treatingDentist||clinicLabel(plan.clinicId))}</bdi></small><small>${esc(statusLabel(plan.status))} · <bdi>${esc(new Date(plan.createdAt).toLocaleString(dateLocale()))}</bdi></small></button>`).join('')}
function procedureOptions(selected){const snapshot=active?.items?.find(item=>item.procedureId===selected);const historical=snapshot&&(!catalog.some(item=>item.id===selected)||!canEditStatus(active.status))?`<option value="${esc(selected)}" selected>${esc(procedureLabel(snapshot))} ${L('(محفوظ)','(saved)')}</option>`:'';return historical+`<option value="">${L('اختر الإجراء','SELECT PROCEDURE')}</option>`+TREATMENT_PHASES.map(phase=>{const options=catalog.filter(item=>treatmentPhase(item.category)===phase.id);return options.length?`<optgroup label="${esc(treatmentPhaseLabel(phase.id,language))}">${options.map(item=>`<option value="${esc(item.id)}" ${selected===item.id&&!historical?'selected':''}>${esc(procedureLabel(item))}</option>`).join('')}</optgroup>`:''}).join('')}

// Duplicate (same tooth + procedure) and missing-tooth markers for the cards.
function itemFlags(items){const counts=new Map();items.forEach(item=>{const tooth=String(item.toothNumber||'').trim();if(tooth&&item.procedureId){const key=`${item.procedureId}|${tooth}`;counts.set(key,(counts.get(key)||0)+1)}});return items.map(item=>{const tooth=String(item.toothNumber||'').trim();return{noTooth:!tooth,duplicate:Boolean(tooth&&item.procedureId&&counts.get(`${item.procedureId}|${tooth}`)>1),invalid:Boolean(tooth&&item.procedureId&&!normalizeToothOrScope(tooth,active?.numberingSystem||'fdi',item.procedureId))}})}
/* قرار المالك 2026-12-12: ما أُنجز من الخطة — مشتق للعرض فقط من زيارات المريض نفسه (أوامر الدفع + المنجز بلا دفعة)،
   برقم ملف غير صفري فقط (مطابقة الخادم التامة)، قراءة واحدة عند فتح الخطة (لا استطلاع). */
let progressState={planId:'',loading:false,result:null};
const riyadhDay=ms=>{try{const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(Number(ms)));const part=type=>parts.find(entry=>entry.type===type)?.value||'';return`${part('year')}-${part('month')}-${part('day')}`}catch{return''}};
const validProgressFile=value=>{const file=String(value||'').trim();return Boolean(file)&&!/^0+$/.test(file)};
async function loadPlanProgress(plan){
  if(!plan?.id||!validProgressFile(plan.patientMrn))return;
  const planId=String(plan.id);progressState={planId,loading:true,result:null};renderProgress();
  try{
    const response=await request(`/api/patient-profile?${new URLSearchParams({type:'file',value:String(plan.patientMrn).trim(),clinic:plan.clinicId||''})}`),data=await readJson(response);
    if(progressState.planId!==planId)return;
    if(!response.ok)throw new Error('profile');
    const visits=(Array.isArray(data.appointments)?data.appointments:[]).map(visit=>({date:String(visit.date||''),entries:[...(Array.isArray(visit.paymentItems)?visit.paymentItems:[]),...(Array.isArray(visit.doneItems)?visit.doneItems:[])]}));
    progressState={planId,loading:false,result:quickPlanProgress(active?.id===planId?active.items:plan.items,visits,{sinceDate:riyadhDay(plan.createdAt)}),visits,sinceDate:riyadhDay(plan.createdAt)};
  }catch{if(progressState.planId===planId)progressState={planId,loading:false,result:null,error:true}}
  if(active?.id===planId){renderItems();renderProgress();refreshShortNote()}
}
function currentProgress(){
  if(!active||progressState.planId!==active.id||!progressState.visits)return null;
  return quickPlanProgress(active.items,progressState.visits,{sinceDate:progressState.sinceDate});
}
function renderProgress(){
  let node=$('reviewProgress');
  if(!node){const meta=$('reviewMeta');if(!meta)return;node=document.createElement('p');node.id='reviewProgress';node.className='review-progress';node.setAttribute('role','status');meta.insertAdjacentElement('afterend',node)}
  const result=currentProgress();
  if(!active||progressState.planId!==active.id){node.hidden=true;return}
  node.hidden=false;
  node.textContent=progressState.loading?L('جارٍ تحميل ما أُنجز من الخطة…','Loading completed work…'):progressState.error?L('تعذّر تحميل ما أُنجز من الخطة','Could not load completed work'):result?L(`أُنجز ${result.done} من ${result.total}`,`${result.done} of ${result.total} done`):'';
  node.classList.toggle('is-complete',Boolean(result&&result.total&&result.done===result.total));
  renderProgressSection();
}
/* قسم «المنجز والمتبقي» أعلى الخطة: ملخص + رسم «مكتمل» نفسه + مفتاح الألوان + القوائم حسب المرحلة (مكوّن مشترك plan-progress-view.js) */
function currentModel(){if(!active)return null;return progressModel(active.items||[],currentProgress(),keptOptionalItems())}
let chart={planId:'',handle:null,mounting:null};
function renderProgressSection(){
  const body=$('planProgressBody');if(!body||!active)return;
  const message=text=>{chart={planId:'',handle:null,mounting:null};body.innerHTML=`<p class="pp-note">${esc(text)}</p>`};
  if(!validProgressFile(active.patientMrn))return message(L('يلزم رقم ملف تام غير صفري لعرض المنجز (لا ربط بالاسم أو الجوال).','A full non-zero file number is required to show completed work (no matching by name or phone).'));
  if(progressState.planId!==active.id||progressState.loading){chart={planId:'',handle:null,mounting:null};body.innerHTML=`<p class="pp-loading" role="status">${esc(L('جارٍ تحميل ما أُنجز من الخطة…','Loading completed work…'))}</p>`;return}
  if(progressState.error)return message(L('تعذّر تحميل ما أُنجز من الخطة — أعد فتح الخطة بعد لحظات.','Could not load completed work — reopen the plan shortly.'));
  const model=currentModel();
  if(chart.planId!==active.id||!body.querySelector('[data-pp-chart]')){chart={planId:active.id,handle:null,mounting:null};body.innerHTML='<div data-pp-summary></div><div class="pp-chart-host" data-pp-chart></div><div data-pp-legend></div><div data-pp-lists></div>'}
  body.querySelector('[data-pp-summary]').innerHTML=progressSummaryHtml(model,language);
  body.querySelector('[data-pp-legend]').innerHTML=legendHtml(language);
  body.querySelector('[data-pp-lists]').innerHTML=progressListsHtml(model,language);
  const host=body.querySelector('[data-pp-chart]');
  if(chart.handle){chart.handle.update(model,language);return}
  if(chart.mounting)return;
  const planId=active.id;
  chart.mounting=mountChart(host,model,language).then(handle=>{if(chart.planId!==planId||!host.isConnected)return;chart.handle=handle;handle.update(currentModel(),language)}).catch(()=>{host.hidden=true});
}
const isDoneItem=index=>Boolean(currentProgress()?.items?.[index]?.done);
function progressBadge(index){const result=currentProgress();if(!result)return'';const entry=result.items[index];return entry?.done?`<span class="flag-badge done-badge">✓ ${esc(L('منجز','Done'))} · <bdi>${esc(entry.date)}</bdi></span>`:`<span class="flag-badge remaining-badge">${esc(L('متبقٍ','Remaining'))}</span>`}
function renderItems(){const editable=canEditStatus(active?.status),items=active?.items||[],flags=itemFlags(items);$('reviewItems').innerHTML=items.map((item,index)=>{const phase=treatmentPhase(item.category),flag=flags[index],scope=isJawScope(item.toothNumber),done=isDoneItem(index);return`<article class="procedure-card match-high phase-${phase}${flag.invalid||flag.noTooth?' card-invalid':''}${done?' is-done':''}" data-review-index="${index}"><label class="field-cap tooth-cap"><span>${L('السن','Tooth')}</span><input class="tooth-input${scope?' scope-value':''}" data-review-tooth value="${esc(item.toothNumber||'')}" aria-label="${esc(L(`السن أو الفك للبند ${index+1}`,`Tooth or arch for item ${index+1}`))}" ${flag.invalid?'aria-invalid="true"':''} ${editable&&!done?'':'disabled'}></label><div class="card-copy"><span class="field-cap-text">${L('الإجراء','Procedure')}</span><select class="procedure-select" data-review-procedure aria-label="${esc(L(`الإجراء للبند ${index+1}`,`Procedure for item ${index+1}`))}" ${editable&&!done?'':'disabled'}>${procedureOptions(item.procedureId)}</select><small>${esc(item.originalInput||L('أضافه الطبيب','Added by dentist'))}</small><span class="phase-badge">${esc(treatmentPhaseLabel(phase,language))}</span>${scope?`<span class="scope-badge">${esc(toothLabel(item.toothNumber,language))}</span>`:''}${flag.noTooth?`<span class="flag-badge no-tooth">${L('بلا سن','No tooth')}</span>`:''}${flag.invalid?`<span class="flag-badge no-tooth">${L('رقم سن غير صالح','Invalid tooth')}</span>`:''}${flag.duplicate?`<span class="flag-badge duplicate">${L('مكرر','Duplicate')}</span>`:''}<span class="match-badge">✓ ${L('بند منظم','Structured item')}</span>${progressBadge(index)}</div><div class="card-actions"><button type="button" data-move-up aria-label="${esc(L('تحريك لأعلى','Move up'))}" ${editable&&index>0?'':'disabled'}>↑</button><button type="button" data-move-down aria-label="${esc(L('تحريك لأسفل','Move down'))}" ${editable&&index<items.length-1?'':'disabled'}>↓</button><select class="move-select" data-move-to aria-label="${esc(L('ترتيب البند','Item position'))}" ${editable&&items.length>1?'':'disabled'}>${items.map((_,position)=>`<option value="${position}" ${position===index?'selected':''}>${position+1}</option>`).join('')}</select>${done?`<button type="button" class="locked-item" data-review-locked aria-label="${esc(L('بند منجز — مقفل ولا يُحذف','Completed item — locked, cannot be deleted'))}" title="${esc(L('بند منجز — مقفل ولا يُحذف','Completed item — locked, cannot be deleted'))}">🔒</button>`:`<button type="button" class="item-delete" data-review-delete aria-label="${esc(L('حذف البند','Delete item'))}" ${editable?'':'disabled'}>🗑 ${L('حذف','Delete')}</button>`}</div></article>`}).join('')||`<p class="empty-preview">${L('لا توجد إجراءات.','No procedures.')}</p>`;const count=$('itemsFoldCount');if(count){const result=currentProgress();count.textContent=result?L(`(${items.length} بندًا · ${result.done} منجز)`,`(${items.length} items · ${result.done} done)`):L(`(${items.length} بندًا)`,`(${items.length} items)`)}renderOptionalItems();renderProgress()}

// Possible items (bone graft, sinus lift…): read-only here; orphans are dropped on save.
const mainTeeth=()=>new Set((active?.items||[]).map(item=>String(item.toothNumber||'').trim()).filter(Boolean));
function optionalState(){const teeth=mainTeeth();return(Array.isArray(active?.optionalItems)?active.optionalItems:[]).map(item=>({item,orphan:/^\d{1,2}$/.test(String(item.toothNumber||''))&&!teeth.has(String(item.toothNumber))}))}
const keptOptionalItems=()=>optionalState().filter(entry=>!entry.orphan).map(entry=>entry.item);
function renderOptionalItems(){const list=optionalState();$('optionalSection').hidden=!list.length;$('optionalItems').innerHTML=list.map(({item,orphan})=>`<li class="${orphan?'orphan':''}"><bdi>${esc(toothLabel(item.toothNumber,language))}</bdi> — ${esc(procedureLabel(item))}${orphan?` <small>${L('سيُحذف عند الحفظ: لا يوجد بند أساسي على السن نفسه','Will be removed on save: no main item on the same tooth')}</small>`:''}</li>`).join('')}

function collectClinicianData(){return Object.fromEntries([...document.querySelectorAll('[data-clinical]')].map(node=>[node.dataset.clinical,node.value.trim()]))}
function outputsFromActive(){const items=active?.items||[],clinicianData=collectClinicianData(),numberingSystem=active?.numberingSystem||'fdi',patient={name:active?.patientName,age:active?.patientAge,mrn:active?.patientMrn};return{treatmentPlanText:generateTreatmentPlanText(items,numberingSystem),clinicalNote:generateClinicalNote(items,clinicianData,numberingSystem,patient),whatsappText:generateWhatsAppText(items,numberingSystem,{approved:active?.status!=='pending_review'})}}
function regenerate(){if(!active)return;const output=outputsFromActive();$('generatedPlan').value=output.treatmentPlanText;$('generatedNote').value=output.clinicalNote;$('generatedWhatsApp').value=output.whatsappText}
function invalidateDiscussionConfirmation(){if(!active)return;active.documentationConfirmations={...(active.documentationConfirmations||{}),discussion:false};$('reviewConfirmDiscussion').checked=false}
function verifiedClinicDoctor(){const clinic=clinics.find(item=>item.id===active?.clinicId),normalize=value=>String(value||'').trim().replace(/\s+/g,' ').toLocaleLowerCase();return Boolean(sessionUser?.role==='clinic'&&sessionUser?.clinicId===active?.clinicId&&normalize(sessionUser?.displayName)&&normalize(sessionUser.displayName)===normalize(clinic?.doctorName))}
function renderMeta(){if(!active)return;const parts=[`${L('ملف','MRN')} <bdi>${esc(active.patientMrn)}</bdi>`];if(active.patientAge)parts.push(`${L('العمر','Age')} <bdi>${esc(active.patientAge)}</bdi>`);parts.push(`<bdi>${esc(clinicLabel(active.clinicId))}</bdi>`,`<bdi>${esc(active.numberingSystem?.toUpperCase()||L('الترقيم غير مسجل','NUMBERING NOT RECORDED'))}</bdi>`,`${L('أرسلها','Submitted by')} <bdi>${esc(active.submittedBy||'—')}</bdi>`,`<bdi>${esc(new Date(active.createdAt).toLocaleString(dateLocale()))}</bdi>`);$('reviewMeta').innerHTML=parts.join(' · ');$('reviewStatusLabel').textContent=statusLabel(active.status);$('reviewPatient').textContent=active.patientName||`${L('ملف','MRN')} ${active.patientMrn}`}
// keepNote: same plan re-opened after save/failed approve keeps the doctor's manual note edits.
function openPlan(plan,{keepNote=false}={}){const samePlan=active?.id===plan.id;active=structuredClone(plan);baseline=structuredClone(plan);dirty=false;lastConflict=null;$('conflictPanel').hidden=true;const preserve=keepNote&&samePlan&&shortNoteTouched&&shortNotePlanId===plan.id;if(!preserve){shortNoteTouched=false;shortNotePlanId=plan.id;queueMicrotask(()=>refreshShortNote(true))}updateQuickPlanLink();$('reviewEmpty').hidden=true;$('reviewEditor').hidden=false;renderMeta();if(!samePlan||progressState.planId!==plan.id)void loadPlanProgress(plan);$('originalEntry').textContent=active.originalInput||'';document.querySelectorAll('[data-clinical]').forEach(node=>{node.value=active.clinicianData?.[node.dataset.clinical]||'';node.disabled=!canEditStatus(active.status)||sessionUser?.role!=='clinic'});renderItems();$('generatedPlan').value=active.outputOverrides?.treatmentPlanText||active.treatmentPlanText||generateTreatmentPlanText(active.items,active.numberingSystem);$('generatedNote').value=active.outputOverrides?.clinicalNote||active.clinicalNote||generateClinicalNote(active.items,active.clinicianData,active.numberingSystem,{name:active.patientName,age:active.patientAge,mrn:active.patientMrn});$('generatedWhatsApp').value=active.outputOverrides?.whatsappText||active.whatsappText||generateWhatsAppText(active.items,active.numberingSystem);$('reviewConfirmExamination').checked=active.documentationConfirmations?.examination===true;$('reviewConfirmDiscussion').checked=active.documentationConfirmations?.discussion===true;updateActionState();renderQueue()}
function updateActionState(){if(!active)return;const pending=canEditStatus(active.status),awaiting=active.status==='pending_review',clinicianEditable=pending&&sessionUser?.role==='clinic',canApprove=awaiting&&(verifiedClinicDoctor()||(sessionUser?.role==='clinic'&&sessionUser?.clinicId===active?.clinicId&&sessionUser?.jobTitle==='nurse'));$('reviewConfirmExamination').disabled=!pending||saving;$('reviewConfirmDiscussion').disabled=!pending||saving;document.querySelectorAll('.generated-output textarea').forEach(node=>{node.readOnly=!clinicianEditable});$('saveReview').disabled=!pending||saving;$('regenerateNote').disabled=!clinicianEditable||saving;$('addReviewItem').disabled=!pending||saving;$('approvePlan').disabled=!canApprove||saving;$('approvePlan').title=canApprove?'':L('الاعتماد يتطلب حساب طبيب العيادة، أو حساب مساعدة طبيب مسجلة على هذه العيادة.','Approval requires the clinic doctor account, or a nurse account assigned to this clinic.');$('closeEditor').disabled=saving;if($('editPlanBtn'))$('editPlanBtn').hidden=!pending;if($('editPlanBtn2'))$('editPlanBtn2').hidden=!pending;$('sharePlan').disabled=active.status!=='approved'||saving;$('printPlan').disabled=false;$('openCostPlan').hidden=!active.costPlan?.planNo}
function closePlan(force=false){if(!force&&!confirmDiscard())return false;active=null;baseline=null;dirty=false;updateQuickPlanLink();$('reviewEditor').hidden=true;$('reviewEmpty').hidden=false;$('conflictPanel').hidden=true;setError('reviewError');renderQueue();return true}
function normalizedItems(){const invalid=[];const items=(active.items||[]).map((item,index)=>{const procedure=catalog.find(entry=>entry.id===item.procedureId),tooth=normalizeToothOrScope(item.toothNumber,active.numberingSystem,procedure?.id);if(!tooth||!procedure){invalid.push(index+1);return item}return{...item,toothNumber:tooth,procedureId:procedure.id,procedureCode:procedure.code||procedure.id,officialName:procedure.name||'',officialNameEn:procedure.nameEn||'',category:treatmentPhase(procedure.category),matchState:item.matchState||'manual'}});if(invalid.length)throw new ReviewError(400,{errorAr:`كل بند يحتاج رقم سن صالحًا (أو فكًّا للإجراءات الشاملة) وإجراءً من الكتالوج. راجع البند: ${invalid.join('، ')}.`,error:`Every item needs a valid tooth (or arch for whole-mouth procedures) and a catalog procedure. Check item: ${invalid.join(', ')}.`});return items}
function outputOverrides(){return{treatmentPlanText:$('generatedPlan').value.trim(),clinicalNote:$('generatedNote').value.trim(),whatsappText:$('generatedWhatsApp').value.trim()}}

// ===== Saving: one request at a time; conflicts open a recovery panel =====
function setSaving(value,label=''){saving=value;const save=$('saveReview'),approve=$('approvePlan');save.textContent=value&&label==='save'?L('جارٍ الحفظ…','Saving…'):L('حفظ التعديلات','SAVE CHANGES');approve.textContent=value&&label==='approve'?L('جارٍ الاعتماد…','Approving…'):L('اعتماد الخطة العلاجية','APPROVE TREATMENT PLAN');$('reviewEditor').setAttribute('aria-busy',value?'true':'false');updateActionState()}
function buildUpdateBody(){const body={clinicId:active.clinicId,id:active.id,expectedRevision:active.revision,action:'update'};body.items=normalizedItems();body.documentationConfirmations={examination:$('reviewConfirmExamination').checked,discussion:$('reviewConfirmDiscussion').checked};if(Array.isArray(active.optionalItems))body.optionalItems=keptOptionalItems().map(item=>({toothNumber:item.toothNumber,procedureId:item.procedureId,matchState:item.matchState||'manual',originalInput:item.originalInput||'optional'}));if(sessionUser?.role==='clinic'){body.clinicianData=collectClinicianData();body.outputOverrides=outputOverrides()}return body}
async function patchPlan(action){if(!active)return;setError('reviewError');const body=action==='update'?buildUpdateBody():{clinicId:active.clinicId,id:active.id,expectedRevision:active.revision,action};let response;try{response=await request('/api/quick-treatment-plans',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify(body)})}catch{throw networkError()}const data=await readJson(response);if(!response.ok)throw new ReviewError(response.status,data);active=data.plan;plans=plans.map(plan=>plan.id===active.id?active:plan);openPlan(active,{keepNote:true});return active}
function isConflict(error){return error instanceof ReviewError&&error.status===409&&(error.data?.code==='REVISION_CONFLICT'||error.data?.code==='COST_PLAN_CONFLICT'||error.data?.costPlanConflict||/Revision conflict|Concurrent update/.test(error.data?.error||''))}
function showConflict(error){lastConflict=error;const costPlan=Boolean(error.data?.costPlanConflict);const message=error.bilingual;$('conflictMessage').innerHTML=`<span>${esc(language==='en'?message.en:message.ar)}</span><span class="error-alt" dir="auto">${esc(language==='en'?message.ar:message.en)}</span>`;$('conflictCostPlan').hidden=!(costPlan&&active?.costPlan?.planNo);$('conflictCostPlan').href=costPlanUrl()||'#';$('conflictApply').hidden=costPlan;$('conflictPanel').hidden=false;$('conflictPanel').scrollIntoView({block:'nearest',behavior:'smooth'})}
async function runSave(kind){
  if(!active||saving)return;
  setSaving(true,kind);let updated=false;
  try{
    await patchPlan('update');updated=true;
    if(kind==='approve')await patchPlan('approve');
    dirty=false;toast(kind==='approve'?L('اعتُمدت ✓','Approved ✓'):L('حُفظ ✓','Saved ✓'));
    quickPlanChannel?.postMessage({type:'submitted',clinicId:active.clinicId,id:active.id,at:Date.now()});
  }catch(error){
    const failure=error instanceof ReviewError?error:new ReviewError(0,{error:error?.message||''});
    if(updated&&kind==='approve'){failure.bilingual={ar:`حُفظت تعديلاتك، لكن تعذّر الاعتماد: ${failure.bilingual.ar.replace('لم يُحفظ شيء، وتعديلاتك باقية؛ ','')}`,en:`Your edits were saved, but approval failed: ${failure.bilingual.en.replace('Nothing was saved and your edits are kept; ','')}`}}
    if(isConflict(failure))showConflict(failure);else showActionError(failure);
  }finally{setSaving(false);updateActionState()}
}
async function fetchLatest(){let response;try{response=await request(`/api/quick-treatment-plans?clinic=${encodeURIComponent(active.clinicId)}&id=${encodeURIComponent(active.id)}`)}catch{throw networkError()}const data=await readJson(response);if(!response.ok)throw new ReviewError(response.status,data);return data.plan}
const itemsText=items=>(items||[]).map(item=>`${toothLabel(item.toothNumber,language)} — ${procedureLabel(item)}`);
async function reloadLatest(){if(!active)return;try{const latest=await fetchLatest();plans=plans.map(plan=>plan.id===latest.id?latest:plan);openPlan(latest);toast(L('حُمّلت أحدث نسخة','Latest version loaded'))}catch(error){showActionError(error)}}
async function applyMineToLatest(){
  if(!active)return;
  let latest;try{latest=await fetchLatest()}catch(error){showActionError(error);return}
  if(!canEditStatus(latest.status)){await dialog({title:L('لا يمكن تطبيق التعديلات','Cannot apply edits'),body:`<p>${esc(L('اعتُمدت الخطة أو اكتملت على جهاز آخر؛ لا تعديل بعد الاعتماد. ستُحمّل النسخة الأحدث.','The plan was approved or completed on another device; no edits after approval. The latest version will be loaded.'))}</p>`,confirm:L('تحميل الأحدث','Load latest'),cancel:null});openPlan(latest);return}
  const mine={items:structuredClone(active.items),optionalItems:active.optionalItems?structuredClone(active.optionalItems):undefined,confirmations:{examination:$('reviewConfirmExamination').checked,discussion:$('reviewConfirmDiscussion').checked},clinicianData:collectClinicianData(),outputs:outputOverrides(),note:$('shortNote').value,noteTouched:shortNoteTouched};
  const theirs=itemsText(latest.items),base=itemsText(baseline?.items),mineText=itemsText(mine.items);
  const list=values=>values.length?`<ul>${values.map(value=>`<li><bdi>${esc(value)}</bdi></li>`).join('')}</ul>`:`<p>${L('لا شيء','Nothing')}</p>`;
  const changedByOthers=JSON.stringify(theirs)!==JSON.stringify(base);
  const ok=await dialog({title:L('ما الذي تغيّر؟','What changed?'),body:`<h3>${L('النسخة الأحدث (من جهاز آخر)','Latest version (another device)')} — ${L('بواسطة','by')} <bdi>${esc(latest.modifiedBy||'—')}</bdi></h3>${changedByOthers?list(theirs):`<p>${L('لم تتغير الإجراءات؛ تغيّرت بيانات أخرى (تأكيدات أو ملاحظات).','Procedures unchanged; other data changed (confirmations or notes).')}</p>`}<h3>${L('تعديلاتك التي ستُطبّق','Your edits to apply')}</h3>${list(mineText)}<p class="dialog-warning">${L('ستحل تعديلاتك محل الإجراءات في النسخة الأحدث. راجع ثم اضغط «حفظ».','Your edits will replace the procedures in the latest version. Review, then press “Save”.')}</p>`,confirm:L('تطبيق تعديلاتي','Apply my edits'),cancel:L('إلغاء','Cancel')});
  if(!ok)return;
  openPlan(latest);
  active.items=mine.items;if(mine.optionalItems)active.optionalItems=mine.optionalItems;
  $('reviewConfirmExamination').checked=mine.confirmations.examination;$('reviewConfirmDiscussion').checked=mine.confirmations.discussion&&!changedByOthers;
  document.querySelectorAll('[data-clinical]').forEach(node=>{node.value=mine.clinicianData[node.dataset.clinical]||''});
  $('generatedPlan').value=mine.outputs.treatmentPlanText;$('generatedNote').value=mine.outputs.clinicalNote;$('generatedWhatsApp').value=mine.outputs.whatsappText;
  renderItems();if(mine.noteTouched){$('shortNote').value=mine.note;shortNoteTouched=true;shortNotePlanId=active.id}else refreshShortNote(true);
  dirty=true;toast(L('طُبّقت تعديلاتك على الأحدث — راجعها ثم احفظ','Your edits were applied to the latest — review, then save'));
}

// ===== Dialogs: discard / approve confirmation (bilingual) =====
function dialog({title,body,confirm,cancel=L('إلغاء','Cancel'),danger=false}){return new Promise(resolve=>{const node=$('reviewDialog');$('reviewDialogTitle').textContent=title;$('reviewDialogBody').innerHTML=body;$('reviewDialogConfirm').textContent=confirm;$('reviewDialogConfirm').classList.toggle('danger',danger);$('reviewDialogCancel').hidden=!cancel;$('reviewDialogCancel').textContent=cancel||'';const done=()=>{node.removeEventListener('close',done);resolve(node.returnValue==='confirm')};node.returnValue='';node.addEventListener('close',done);if(typeof node.showModal==='function')node.showModal();else resolve(window.confirm(`${title}\n${node.textContent}`))})}
function confirmDiscard(){if(!dirty||!active)return true;return window.confirm(L('لديك تعديلات غير محفوظة على هذه الخطة. تجاهلها والمتابعة؟\nYou have unsaved edits on this plan. Discard them and continue?','You have unsaved edits on this plan. Discard them and continue?\nلديك تعديلات غير محفوظة على هذه الخطة. تجاهلها والمتابعة؟'))}
window.addEventListener('beforeunload',event=>{if(dirty&&active){event.preventDefault();event.returnValue=''}});
function approvalSummary(){const groups=groupedPlan(language),opt=keptOptionalItems(),exam=$('reviewConfirmExamination').checked,disc=$('reviewConfirmDiscussion').checked;const mark=value=>value?'✓':'—';return`<p>${L('المريض','Patient')}: <bdi>${esc(active.patientName||'—')}</bdi> · ${L('ملف','MRN')} <bdi>${esc(active.patientMrn)}</bdi></p><ol class="dialog-list">${groups.map(group=>`<li><bdi>${esc(group.label)}</bdi> ×${group.count}${group.where[language]?` — <bdi>${esc(group.where[language])}</bdi>`:''}</li>`).join('')}</ol>${opt.length?`<p>${L('بنود محتملة (يؤكدها التنسيق)','Possible items (coordination confirms)')}: ${opt.length}</p>`:''}<ul class="dialog-checks"><li>${mark(exam)} ${L('الفحص السريري والأشعة','Clinical examination and radiographs')}</li><li>${mark(disc)} ${L('مناقشة الخطة مع المريض','Plan discussed with the patient')}</li></ul><p class="dialog-hint">${L('التأكيدات اختيارية.','Confirmations are optional.')}</p><p class="dialog-warning"><strong>${L('يمكن تعديل الخطة بعد الاعتماد من زر التعديل.','The plan can still be edited after approval from the edit button.')}</strong></p>`}
async function approve(){if(!active||saving)return;try{normalizedItems()}catch(error){showActionError(error);return}const ok=await dialog({title:L('اعتماد الخطة العلاجية؟','Approve the treatment plan?'),body:approvalSummary(),confirm:L('اعتماد','Approve'),cancel:L('رجوع','Back')});if(ok)await runSave('approve')}

// ===== Costed plan link =====
function costPlanUrl(){const cost=active?.costPlan;if(!cost?.planNo||!cost.patientId||!cost.date)return'';return`./treatment-plan.html?${new URLSearchParams({patientId:cost.patientId,date:cost.date,planNo:cost.planNo,clinic:cost.clinicId||active.clinicId,view:sessionUser?.role==='admin'?'admin':'clinic',lang:language})}`}
function openCostPlan(){const url=costPlanUrl();if(!url)return;if(!confirmDiscard())return;const cost=active.costPlan;try{localStorage.setItem(`bestcare_treatment_source_${cost.patientId}`,JSON.stringify({__bestcareSource:1,expiresAt:Date.now()+12*60*60*1000,source:{id:cost.patientId,name:active.patientName||'',file:active.patientMrn||'',date:cost.date,view:sessionUser?.role==='admin'?'admin':'clinic',returnUrl:location.href}}))}catch{ /* storage unavailable: the editor loads the plan from the server */ }dirty=false;location.href=url}
async function copyValue(value,button){await navigator.clipboard.writeText(value);const previous=button.innerHTML;button.textContent=L('نُسخ ✓','COPIED');setTimeout(()=>{button.innerHTML=previous},1200)}
const stripDraft=value=>String(value||'').startsWith(DRAFT_NOTICE)?String(value).slice(DRAFT_NOTICE.length).replace(/^\s+/,''):String(value||'');
async function share(){if(!active||active.status!=='approved')return;const text=stripDraft(active.outputOverrides?.whatsappText||generateWhatsAppText(active.items,active?.numberingSystem||'fdi',{approved:true}));if(navigator.share)await navigator.share({title:L('الخطة العلاجية','Treatment Plan'),text});else{await navigator.clipboard.writeText(text);toast(L('نُسخ نص الخطة ✓','Plan text copied ✓'))}}

// ===== Events =====
const markDirty=()=>{if(canEditStatus(active?.status))dirty=true};
$('refreshQueue').addEventListener('click',()=>loadPlans().catch(error=>setError('queueError',error)));
let previousClinic='';$('reviewClinic').addEventListener('focus',()=>{previousClinic=$('reviewClinic').value});
$('reviewClinic').addEventListener('change',async()=>{if(!closePlan()){$('reviewClinic').value=previousClinic||active?.clinicId||$('reviewClinic').value;return}updateBackLink();try{await loadCatalog();await loadPlans()}catch(error){setError('queueError',error)}});
$('reviewStatus').addEventListener('change',renderQueue);
$('reviewQueueList').addEventListener('click',event=>{const button=event.target.closest('[data-plan-id]'),plan=button&&plans.find(item=>item.id===button.dataset.planId);if(!plan||plan.id===active?.id||saving)return;if(!confirmDiscard())return;openPlan(plan);$('reviewEditor').scrollIntoView({block:'start',behavior:'smooth'})});
$('closeEditor').addEventListener('click',()=>{if(!saving)closePlan()});
$('reviewItems').addEventListener('change',event=>{const card=event.target.closest('[data-review-index]');if(!card||!active)return;const index=Number(card.dataset.reviewIndex),item=active.items[index];if(event.target.matches('[data-move-to]')){const to=Number(event.target.value);if(to!==index){const [moved]=active.items.splice(index,1);active.items.splice(to,0,moved);markDirty();invalidateDiscussionConfirmation();renderItems();regenerate();refreshShortNote()}return}if(event.target.matches('[data-review-tooth]')){const raw=event.target.value.trim(),normalized=normalizeToothOrScope(raw,active?.numberingSystem||'fdi',item.procedureId);item.toothNumber=normalized||raw}if(event.target.matches('[data-review-procedure]')){const procedure=catalog.find(entry=>entry.id===event.target.value);item.procedureId=procedure?.id||'';item.procedureCode=procedure?.code||procedure?.id||'';item.officialName=procedure?.name||'';item.officialNameEn=procedure?.nameEn||'';item.category=treatmentPhase(procedure?.category);item.matchState='manual';const normalized=normalizeToothOrScope(item.toothNumber,active?.numberingSystem||'fdi',item.procedureId);if(normalized)item.toothNumber=normalized}markDirty();invalidateDiscussionConfirmation();renderItems();regenerate()});
/* زر «تعديل الخطة» ظاهر بجانب «إغلاق»: يفتح قسم تعديل البنود وينتقل إليه */
(()=>{const close=$('closeEditor');if(!close||$('editPlanBtn'))return;const btn=document.createElement('button');btn.id='editPlanBtn';btn.type='button';btn.className='language-button edit-plan-btn';btn.dataset.en='✏️ EDIT PLAN';btn.textContent='✏️ تعديل الخطة';
  const wrap=document.createElement('div');wrap.className='editor-head-actions';close.replaceWith(wrap);wrap.append(btn,close);
  /* نسخة ثانية في شريط الأزرار السفلي بجانب «حفظ التعديلات» */
  const save=$('saveReview');let btn2=null;if(save&&!$('editPlanBtn2')){btn2=document.createElement('button');btn2.id='editPlanBtn2';btn2.type='button';btn2.className='edit-plan-btn';btn2.dataset.en='✏️ EDIT PLAN';btn2.textContent='✏️ تعديل الخطة';save.before(btn2)}
  const openFold=()=>{const fold=$('itemsFold');if(!fold)return;fold.open=true;fold.scrollIntoView({behavior:'smooth',block:'start'});setTimeout(()=>fold.querySelector('select,input,button')?.focus({preventScroll:true}),350)};
  btn2?.addEventListener('click',openFold);
  btn.addEventListener('click',()=>{const fold=$('itemsFold');if(!fold)return;fold.open=true;fold.scrollIntoView({behavior:'smooth',block:'start'});setTimeout(()=>fold.querySelector('select,input,button')?.focus({preventScroll:true}),350)})})();
$('reviewItems').addEventListener('click',event=>{const card=event.target.closest('[data-review-index]');if(!card||!active)return;const index=Number(card.dataset.reviewIndex);if(event.target.closest('[data-review-locked]')){toast(L('بند منجز — لا يُحذف من الخطة','Completed item — cannot be removed from the plan'));return}if(event.target.closest('[data-review-delete]')){if(isDoneItem(index))return;active.items.splice(index,1)}else if(event.target.closest('[data-move-up]')&&index>0)[active.items[index-1],active.items[index]]=[active.items[index],active.items[index-1]];else if(event.target.closest('[data-move-down]')&&index<active.items.length-1)[active.items[index+1],active.items[index]]=[active.items[index],active.items[index+1]];else return;markDirty();invalidateDiscussionConfirmation();renderItems();regenerate();refreshShortNote()});
$('addReviewItem').addEventListener('click',()=>{if(!active)return;active.items.push({toothNumber:'',procedureId:'',procedureCode:'',officialName:'',officialNameEn:'',category:'initial',originalInput:L('أضافه الطبيب','Added by dentist'),matchState:'manual'});markDirty();invalidateDiscussionConfirmation();renderItems();refreshShortNote();$('reviewItems').lastElementChild?.querySelector('[data-review-tooth]')?.focus()});
$('regenerateNote').addEventListener('click',()=>{regenerate();shortNoteTouched=false;refreshShortNote(true);markDirty()});
$('saveReview').addEventListener('click',()=>runSave('save'));
$('approvePlan').addEventListener('click',approve);
$('openCostPlan').addEventListener('click',openCostPlan);
$('conflictReload').addEventListener('click',reloadLatest);$('conflictApply').addEventListener('click',applyMineToLatest);
$('conflictCostPlan').addEventListener('click',event=>{event.preventDefault();openCostPlan()});
$('sharePlan').addEventListener('click',()=>share().catch(error=>{if(error?.name!=='AbortError')showActionError(new ReviewError(0,{error:error?.message||''}))}));$('printPlan').addEventListener('click',()=>{buildPrintSheet();window.print()});
window.addEventListener('beforeprint',buildPrintSheet);
document.querySelector('.generated-output').addEventListener('click',event=>{const button=event.target.closest('[data-copy]');if(!button)return;const node=button.dataset.copy==='plan'?$('generatedPlan'):button.dataset.copy==='note'?$('generatedNote'):$('generatedWhatsApp');copyValue(node.value,button).catch(()=>node.select())});
$('reviewLanguageToggle').addEventListener('click',()=>{language=language==='en'?'ar':'en';localStorage.setItem('bestcare_lang',language);const url=new URL(location.href);url.searchParams.set('lang',language);history.replaceState(null,'',url);applyLanguage();renderClinicOptions();renderQueue();if(active){const note=$('shortNote').value;renderMeta();renderItems();updateActionState();setSaving(saving);if(shortNoteTouched)$('shortNote').value=note;else refreshShortNote()}});

quickPlanChannel?.addEventListener('message',event=>{if(['submitted','deleted'].includes(event.data?.type)&&(!event.data.clinicId||event.data.clinicId===$('reviewClinic').value))loadPlans().catch(error=>setError('queueError',error))});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)loadPlans().catch(error=>setError('queueError',error))});window.addEventListener('focus',()=>loadPlans().catch(error=>setError('queueError',error)));setInterval(()=>{if(!document.hidden&&navigator.onLine)loadPlans().catch(error=>setError('queueError',error))},15000);

applyLanguage();
(async()=>{try{await loadSession();await loadClinics();await loadCatalog();await loadPlans()}catch(error){setError('queueError',error instanceof ReviewError?error:networkError())}})();

// ===== Copy-ready medical note + WhatsApp summary image =====
const PHASE_ORDER=TREATMENT_PHASES.map(phase=>phase.id);
const listJoin=values=>values.length<=1?values.join(''):`${values.slice(0,-1).join(', ')} and ${values[values.length-1]}`;
const arJoin=values=>values.length<=1?values.join(''):`${values.slice(0,-1).join('، ')} و${values[values.length-1]}`;
const sortTeeth=teeth=>[...teeth].sort((x,y)=>(Number(x)||999)-(Number(y)||999));
// Groups items by phase+procedure. Teeth keep their multiplicity (#48 ×2), jaw scopes are
// separated from teeth and shown as words, and items without a tooth are counted («بلا سن»).
function groupedPlan(lang='en',source=active?.items||[]){
  const groups=new Map();
  source.forEach(item=>{
    const label=String(procedureDisplayLabel(item,lang)||'').trim();if(!label)return;
    const phase=treatmentPhase(item.category),key=`${phase}|${item.procedureId||label}`;
    if(!groups.has(key))groups.set(key,{phase,label,labelAr:String(procedureDisplayLabel(item,'ar')||'').trim(),labelEn:String(procedureDisplayLabel(item,'en')||'').trim(),teeth:new Map(),scopes:[],noTooth:0,count:0});
    const group=groups.get(key);group.count+=1;
    const tooth=String(item.toothNumber||'').trim();
    if(!tooth)group.noTooth+=1;else if(isJawScope(tooth)){if(!group.scopes.includes(tooth))group.scopes.push(tooth)}else group.teeth.set(tooth,(group.teeth.get(tooth)||0)+1);
  });
  return [...groups.values()].sort((a,b)=>PHASE_ORDER.indexOf(a.phase)-PHASE_ORDER.indexOf(b.phase)).map(group=>({...group,where:{en:whereText(group,'en'),ar:whereText(group,'ar')}}));
}
// LRI…PDI keeps «48 ×2» in order inside Arabic (RTL) lines.
const toothWithCount=(tooth,count,lang)=>lang==='en'?`#${tooth}${count>1?` ×${count}`:''}`:count>1?`\u2066${tooth} ×${count}\u2069`:tooth;
function whereText(group,lang){
  const teeth=sortTeeth([...group.teeth.keys()]).map(tooth=>toothWithCount(tooth,group.teeth.get(tooth),lang));
  const parts=[];
  if(teeth.length)parts.push(lang==='en'?`${teeth.length>1?'teeth':'tooth'} ${listJoin(teeth)}`:`${teeth.length>1?'الأسنان':'السن'} ${arJoin(teeth)}`);
  if(group.scopes.length)parts.push(group.scopes.map(scope=>toothLabel(scope,lang)).join(lang==='en'?', ':'، '));
  if(group.noTooth)parts.push(lang==='en'?`no tooth ×${group.noTooth}`:`بلا سن ×${group.noTooth}`);
  return parts.join(lang==='en'?'; ':'؛ ');
}
// QA3: لغة الواجهة تحدد القسم الأول (العربية أولًا في الواجهة العربية، والإنجليزية أولًا في الإنجليزية) — المحتوى كما هو
function shortMedicalNote(order=(typeof language!=='undefined'?language:'en')){
  if(!active)return'';
  const exam=$('reviewConfirmExamination')?.checked,discussed=$('reviewConfirmDiscussion')?.checked,clinic=clinics.find(item=>item.id===active.clinicId),data=collectClinicianData();
  const doctor=String(clinic?.doctorName||active.treatingDentist||'').trim(),date=new Date().toLocaleDateString('en-GB');
  const en=[],ar=[],groupsEn=groupedPlan('en'),groupsAr=groupedPlan('ar'),optional=keptOptionalItems();
  // English — starts with the examination sentence; patient identity goes last.
  en.push(`After clinical examination of the patient and completion of the appropriate diagnostic procedures${exam?', including periapical and panoramic radiographs':''}, the following treatment plan was proposed, which includes:`);
  groupsEn.forEach((group,index)=>{
    const teeth=sortTeeth([...group.teeth.keys()]).map(tooth=>toothWithCount(tooth,group.teeth.get(tooth),'en'));
    const extra=[group.scopes.map(scope=>toothLabel(scope,'en')).join(', '),group.noTooth?`no tooth ×${group.noTooth}`:''].filter(Boolean).join('; ');
    const where=`${teeth.length?` on ${teeth.length>1?'teeth':'tooth'} ${listJoin(teeth)}`:''}${extra?` (${extra})`:''}`;
    en.push(`${index+1}. ${group.label} ×${group.count}${where}.`);
  });
  if(optional.length)en.push(`Possible additional procedures, to be confirmed: ${optional.map(item=>`${procedureDisplayLabel(item,'en')} (${toothLabel(item.toothNumber,'en')})`).join('; ')}.`);
  // قرار المالك 2026-12-12: المنجز (سن، إجراء، تاريخ) ثم المتبقي حسب المراحل — من quickPlanProgress عبر plan-progress-view.js
  const progress=typeof currentModel==='function'?currentModel():null;
  if(progress&&progress.total)en.push(...progressNoteLines(progress,'en'));
  if(data.chiefComplaint)en.push(`Chief complaint: ${data.chiefComplaint}`);
  if(data.diagnosis)en.push(`Diagnosis: ${data.diagnosis}`);
  [['clinicalFindings','Clinical findings'],['radiographicFindings','Radiographic findings'],['clinicalNotes','Clinical notes'],['specialConsiderations','Special considerations']].forEach(([key,label])=>{if(data[key])en.push(`${label}: ${data[key]}`)});
  if(discussed)en.push('The proposed treatment plan and its alternatives were discussed with the patient.');
  en.push(`Patient: ${active.patientName||'—'}${active.patientMrn?` · MRN ${active.patientMrn}`:''}${active.patientAge?` · Age ${active.patientAge}`:''}`);
  en.push(`${doctor?`${doctorPrefix(doctor,'en')} — `:''}${date}`);
  // العربية — تبدأ بصيغة الكشف، وبيانات المريض في النهاية
  ar.push(`بعد الكشف السريري على المريض وإجراء الفحوصات التشخيصية الطبية المعتبرة${exam?' (بما فيها الأشعة الذروية والبانورامية)':''}، تم اقتراح الخطة العلاجية التالية والتي تشمل:`);
  groupsAr.forEach((group,index)=>{
    const teeth=sortTeeth([...group.teeth.keys()]).map(tooth=>toothWithCount(tooth,group.teeth.get(tooth),'ar'));
    const extra=[group.scopes.map(scope=>toothLabel(scope,'ar')).join('، '),group.noTooth?`بلا سن ×${group.noTooth}`:''].filter(Boolean).join('؛ ');
    const where=`${teeth.length?` ${teeth.length>1?'للأسنان':'للسن'} ${arJoin(teeth)}`:''}${extra?` (${extra})`:''}`;
    ar.push(`${index+1}. ${group.label} ×${group.count}${where}.`);
  });
  if(optional.length)ar.push(`إجراءات محتملة تُؤكَّد لاحقًا: ${optional.map(item=>`${procedureDisplayLabel(item,'ar')} (${toothLabel(item.toothNumber,'ar')})`).join('؛ ')}.`);
  if(progress&&progress.total)ar.push(...progressNoteLines(progress,'ar'));
  if(data.chiefComplaint)ar.push(`الشكوى الرئيسية: ${data.chiefComplaint}`);
  if(data.diagnosis)ar.push(`التشخيص: ${data.diagnosis}`);
  [['clinicalFindings','الموجودات السريرية'],['radiographicFindings','موجودات الأشعة'],['clinicalNotes','ملاحظات سريرية'],['specialConsiderations','اعتبارات خاصة']].forEach(([key,label])=>{if(data[key])ar.push(`${label}: ${data[key]}`)});
  if(discussed)ar.push('تمت مناقشة الخطة العلاجية المقترحة وبدائلها مع المريض.');
  ar.push(`المريض: ${active.patientName||'—'}${active.patientMrn?` · رقم الملف ${active.patientMrn}`:''}${active.patientAge?` · العمر ${active.patientAge}`:''}`);
  ar.push(`${doctor?`${doctorPrefix(doctor,'ar')} — `:''}${date}`);
  return order==='ar'?`${ar.join('\n')}\n\n— — —\n\n${en.join('\n')}`:`${en.join('\n')}\n\n— — —\n\n${ar.join('\n')}`;
}
function refreshShortNote(force=false){if(!active||(shortNoteTouched&&!force))return;$('shortNote').value=shortMedicalNote()}
$('reviewEditor').addEventListener('input',event=>{if(event.target.id==='shortNote'){shortNoteTouched=true;shortNotePlanId=active?.id||'';markDirty();return}if(event.target.closest('[data-clinical],.generated-output,[data-review-tooth]'))markDirty();refreshShortNote()});
$('reviewEditor').addEventListener('change',event=>{if(event.target.id==='shortNote')return;if(event.target.matches('#reviewConfirmExamination,#reviewConfirmDiscussion'))markDirty();refreshShortNote()});
$('copyShortNote').addEventListener('click',event=>copyValue($('shortNote').value,event.currentTarget).catch(()=>{$('shortNote').select()}));
// Image rows: Arabic label, English name on its own LTR line, and a wrapped teeth line.
function imageTeethLine(group){
  const teeth=sortTeeth([...group.teeth.keys()]).map(tooth=>toothWithCount(tooth,group.teeth.get(tooth),'ar'));
  const parts=[];
  if(teeth.length)parts.push(`${teeth.length>1?'الأسنان':'السن'}: ${teeth.join('، ')}`);
  if(group.scopes.length)parts.push(group.scopes.map(scope=>toothLabel(scope,'ar')).join('، '));
  if(group.noTooth)parts.push(`بلا سن ×${group.noTooth}`);
  return parts.join(' · ');
}
$('shareImage').addEventListener('click',async event=>{
  if(!active)return;const button=event.currentTarget,previous=button.innerHTML;button.disabled=true;button.textContent='…';
  try{
    const {sharePlanImage}=await import('./quick-plan-share-image.js');
    const clinic=clinics.find(item=>item.id===active.clinicId),groups=groupedPlan('ar');
    const imageGroups=TREATMENT_PHASES.map(phase=>({phase:phase.id,title:treatmentPhaseLabel(phase.id,'ar'),titleEn:treatmentPhaseLabel(phase.id,'en'),rows:groups.filter(group=>group.phase===phase.id).map(group=>({label:`\u2068${group.label}\u2069 × ${group.count}`,labelEn:group.labelEn&&group.labelEn!==group.label?group.labelEn:'',teeth:imageTeethLine(group)}))})).filter(group=>group.rows.length);
    const optional=keptOptionalItems();
    if(optional.length)imageGroups.push({phase:'possible',title:'بنود محتملة (يؤكدها التنسيق)',titleEn:'Possible items',rows:optional.map(item=>({label:procedureDisplayLabel(item,'ar'),labelEn:procedureDisplayLabel(item,'en'),teeth:toothLabel(item.toothNumber,'ar')}))});
    const result=await sharePlanImage({patientName:active.patientName||'',date:new Date().toLocaleDateString('ar-SA-u-ca-gregory-nu-latn'),doctor:doctorPrefix(clinic?.doctorName||'','ar'),groups:imageGroups,draft:active.status!=='approved'});
    button.textContent=result==='downloaded'?L('✓ حُفظت الصورة','✓ Image saved'):result==='shared'?L('✓ تمت المشاركة','✓ Shared'):'';
    if(result==='cancelled')button.innerHTML=previous;
  }catch(error){showActionError(new ReviewError(0,{errorAr:'تعذر إنشاء الصورة.',error:error?.message||'Could not create the image'}))}
  finally{button.disabled=false;setTimeout(()=>{button.innerHTML=previous},1600)}
});

/* ===== الطباعة / PDF (بلاغ المالك 2026-12-12: «عند طبع الخطة لا تظهر في PDF»)
   السبب: الطباعة كانت تُظهر «المستندات الكاملة» فقط، وهي داخل <details> مطوي (لا يُطبع محتواه)، وزر الطباعة معطّل لغير «المعتمدة».
   الآن ورقة طباعة مستقلة تُبنى قبل الطباعة مباشرة (زر الطباعة أو Ctrl+P): ترويسة العيادة، بيانات المريض، الملخص الطبي،
   رسم الأسنان (المنجز/المتبقي)، والبنود حسب المراحل — A4 بالاتجاه الحالي، والباقي مخفي في الطباعة فقط. */
function buildPrintSheet(){
  const sheet=$('printSheet');if(!sheet)return;
  if(!active){sheet.innerHTML='';return}
  const clinic=clinics.find(item=>item.id===active.clinicId),model=currentModel(),chartHost=document.querySelector('#planProgressBody [data-pp-chart]');
  let chartHtml='';
  if(chartHost&&!chartHost.hidden){const clone=chartHost.cloneNode(true);clone.querySelectorAll('.pp-pop').forEach(node=>node.parentElement?.remove());clone.querySelectorAll('[data-act]').forEach(node=>node.removeAttribute('data-act'));chartHtml=clone.innerHTML}
  const doctor=String(clinic?.doctorName||active.treatingDentist||'').trim();
  const fields=[[L('المريض','Patient'),active.patientName||'—'],[L('رقم الملف','File no.'),active.patientMrn||'—'],active.patientAge?[L('العمر','Age'),String(active.patientAge)]:null,[L('الطبيب','Dentist'),doctor?doctorPrefix(doctor,language):'—'],[L('التاريخ','Date'),new Date().toLocaleDateString(dateLocale())]].filter(Boolean);
  sheet.setAttribute('dir',language==='en'?'ltr':'rtl');
  sheet.innerHTML=`<header class="print-head"><img src="./best-care-logo.webp" alt=""><div><strong>${esc(L('عيادات أفضل عناية الاستشارية للأسنان','Best Care Dental Clinics'))}</strong><span>${esc(clinic?clinicLabel(clinic.id):'')}</span></div><h1>${esc(L('الخطة العلاجية','Treatment plan'))}</h1></header>
<dl class="print-fields">${fields.map(([label,value])=>`<div><dt>${esc(label)}</dt><dd><bdi>${esc(value)}</bdi></dd></div>`).join('')}</dl>
${model&&model.total?progressSummaryHtml(model,language):''}
<section class="print-block"><h2>${esc(L('ملخص الخطة العلاجية — الملاحظة الطبية','Treatment plan summary — medical note'))}</h2><pre class="print-note" dir="auto">${esc(($('shortNote')?.value||'').split('\n\n— — —\n\n')[0])}</pre></section>
${chartHtml?`<section class="print-block print-chart"><h2>${esc(L('رسم الأسنان — المنجز والمتبقي','Dental chart — done and remaining'))}</h2>${chartHtml}${legendHtml(language)}</section>`:''}
${model&&model.total?`<section class="print-block"><h2>${esc(L('البنود حسب المراحل','Items by phase'))}</h2>${progressListsHtml(model,language)}</section>`:''}`;
}
