import { sharePlanImage } from './quick-plan-share-image.js';
import { normalizeToothNumber, normalizeToothOrScope, procedureDisplayLabel, generateTreatmentPlanText, generateClinicalNote, generateWhatsAppText, TREATMENT_PHASES, treatmentPhase, treatmentPhaseLabel } from './quick-plan-core.js';

const $=id=>document.getElementById(id),esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const request=async(url,options={})=>fetch(url,{credentials:'include',cache:'no-store',...options});
let sessionUser=null,clinics=[],catalog=[],plans=[],active=null,plansLoading=false;
const quickPlanChannel='BroadcastChannel'in window?new BroadcastChannel('bestcare-quick-plans'):null;
const clinicLabel=id=>{const item=clinics.find(clinic=>clinic.id===id);return item?`${item.name}${item.roomNumber?` · Room ${item.roomNumber}`:''}${item.doctorName?` · ${item.doctorName}`:''}`:id};
const procedureLabel=item=>procedureDisplayLabel(item,'en');
const setError=(id,message='')=>{const node=$(id);node.hidden=!message;node.textContent=message};
function updateQuickPlanLink(){const link=document.querySelector('.quick-plan-add');if(!link)return;const params=new URLSearchParams({clinic:$('reviewClinic')?.value||active?.clinicId||'clinic-1',lang:'en'});if(active?.patientMrn)params.set('mrn',active.patientMrn);link.href=`./quick-plan?${params}`}
async function loadSession(){const response=await request('/api/auth?action=session'),data=await response.json();if(!response.ok)throw new Error(data.error||'Sign-in required');sessionUser=data.user}
async function loadClinics(){const response=await request('/api/clinics'),data=await response.json();if(!response.ok)throw new Error(data.error||'Could not load clinics');clinics=(data.clinics||[]).filter(item=>item.active!==false);$('reviewClinic').innerHTML=clinics.map(item=>`<option value="${esc(item.id)}">${esc(clinicLabel(item.id))}</option>`).join('');const requested=new URLSearchParams(location.search).get('clinic');if(clinics.some(item=>item.id===requested))$('reviewClinic').value=requested;updateQuickPlanLink()}
let catalogGeneration=0,catalogFingerprint='',catalogRefreshBusy=false,catalogCheckedAt=0;
async function loadCatalog(){
  const clinicId=$('reviewClinic').value,generation=++catalogGeneration;
  const response=await request(`/api/treatment-catalog?clinic=${encodeURIComponent(clinicId)}`),data=await response.json();
  if(!response.ok)throw new Error(data.error||'Could not load procedures');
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
    closePlan();setError('queueError','This quick-plan submission is no longer available. Its linked costed plan and patient record are unchanged.');
  }catch{ /* Keep the current editor and unsaved changes on network errors. */ }
}
async function loadPlans(){if(plansLoading)return;plansLoading=true;setError('queueError');if(!plans.length)$('reviewQueueList').innerHTML='<p class="empty-preview">Loading submissions…</p>';try{const clinicId=$('reviewClinic').value,response=await request(`/api/quick-treatment-plans?clinic=${encodeURIComponent(clinicId)}`),data=await response.json();if(!response.ok)throw new Error(data.error||'Could not load submissions');if(clinicId!==$('reviewClinic').value)return;plans=(data.plans||[]).filter(plan=>!plan.deletedAt);await confirmMissingReviewPlan(clinicId);if(clinicId!==$('reviewClinic').value)return;renderQueue();const focus=new URLSearchParams(location.search).get('id');if(focus&&!active){const plan=plans.find(item=>item.id===focus);if(plan)openPlan(plan)}}finally{plansLoading=false}}
function renderQueue(){const status=$('reviewStatus').value,visible=plans.filter(plan=>status==='all'||plan.status===status);if(!visible.length){$('reviewQueueList').innerHTML='<p class="empty-preview">No submissions in this view.</p>';return}$('reviewQueueList').innerHTML=visible.map(plan=>`<button type="button" class="queue-item ${active?.id===plan.id?'active':''}" data-plan-id="${esc(plan.id)}"><strong>${esc(plan.patientName||`MRN ${plan.patientMrn}`)}</strong><small>MRN ${esc(plan.patientMrn)} · ${esc(plan.treatingDentist||clinicLabel(plan.clinicId))}</small><small>${esc(String(plan.status||'').replaceAll('_',' ').toUpperCase())} · ${new Date(plan.createdAt).toLocaleString('en-GB')}</small></button>`).join('')}
function procedureOptions(selected){const snapshot=active?.items?.find(item=>item.procedureId===selected);const historical=snapshot&&(!catalog.some(item=>item.id===selected)||active.status!=='pending_review')?`<option value="${esc(selected)}" selected>${esc(procedureLabel(snapshot))} (saved)</option>`:'';return historical+'<option value="">SELECT PROCEDURE</option>'+TREATMENT_PHASES.map(phase=>{const options=catalog.filter(item=>treatmentPhase(item.category)===phase.id);return options.length?`<optgroup label="${esc(treatmentPhaseLabel(phase.id,'en'))}">${options.map(item=>`<option value="${esc(item.id)}" ${selected===item.id&&!historical?'selected':''}>${esc(procedureLabel(item))}</option>`).join('')}</optgroup>`:''}).join('')}
function renderItems(){const editable=active?.status==='pending_review';$('reviewItems').innerHTML=(active?.items||[]).map((item,index)=>{const phase=treatmentPhase(item.category);return`<article class="procedure-card match-high phase-${phase}" data-review-index="${index}"><input class="tooth-input" data-review-tooth value="${esc(item.toothNumber||'')}" ${editable?'':'disabled'}><div class="card-copy"><select class="procedure-select" data-review-procedure ${editable?'':'disabled'}>${procedureOptions(item.procedureId)}</select><small>${esc(item.originalInput||'Added by dentist')}</small><span class="phase-badge">${esc(treatmentPhaseLabel(phase,'en'))}</span><span class="match-badge">✓ Structured item</span></div><div class="card-actions"><button type="button" data-move-up ${editable&&index>0?'':'disabled'}>↑</button><button type="button" data-move-down ${editable&&index<active.items.length-1?'':'disabled'}>↓</button><button type="button" data-review-delete ${editable?'':'disabled'}>×</button></div></article>`}).join('')||'<p class="empty-preview">No procedures.</p>'}
function collectClinicianData(){return Object.fromEntries([...document.querySelectorAll('[data-clinical]')].map(node=>[node.dataset.clinical,node.value.trim()]))}
function outputsFromActive(){const items=active?.items||[],clinicianData=collectClinicianData(),numberingSystem=active?.numberingSystem||'fdi',patient={name:active?.patientName,age:active?.patientAge,mrn:active?.patientMrn};return{treatmentPlanText:generateTreatmentPlanText(items,numberingSystem),clinicalNote:generateClinicalNote(items,clinicianData,numberingSystem,patient),whatsappText:generateWhatsAppText(items,numberingSystem)}}
function regenerate(){if(!active)return;const output=outputsFromActive();$('generatedPlan').value=output.treatmentPlanText;$('generatedNote').value=output.clinicalNote;$('generatedWhatsApp').value=output.whatsappText}
function invalidateDiscussionConfirmation(){if(!active)return;active.documentationConfirmations={...(active.documentationConfirmations||{}),discussion:false};$('reviewConfirmDiscussion').checked=false}
function verifiedClinicDoctor(){const clinic=clinics.find(item=>item.id===active?.clinicId),normalize=value=>String(value||'').trim().replace(/\s+/g,' ').toLocaleLowerCase();return Boolean(sessionUser?.role==='clinic'&&sessionUser?.clinicId===active?.clinicId&&normalize(sessionUser?.displayName)&&normalize(sessionUser.displayName)===normalize(clinic?.doctorName))}
function openPlan(plan){active=structuredClone(plan);shortNoteTouched=false;queueMicrotask(()=>refreshShortNote(true));updateQuickPlanLink();$('reviewEmpty').hidden=true;$('reviewEditor').hidden=false;$('reviewStatusLabel').textContent=String(active.status||'').replaceAll('_',' ').toUpperCase();$('reviewPatient').textContent=active.patientName||`MRN ${active.patientMrn}`;$('reviewMeta').textContent=`MRN ${active.patientMrn}${active.patientAge?` · Age ${active.patientAge}`:''} · ${clinicLabel(active.clinicId)} · ${active.numberingSystem?.toUpperCase()||'NUMBERING NOT RECORDED'} · Submitted by ${active.submittedBy||'—'} · ${new Date(active.createdAt).toLocaleString('en-GB')}`;$('originalEntry').textContent=active.originalInput||'';document.querySelectorAll('[data-clinical]').forEach(node=>{node.value=active.clinicianData?.[node.dataset.clinical]||'';node.disabled=active.status!=='pending_review'||sessionUser?.role!=='clinic'});renderItems();$('generatedPlan').value=active.outputOverrides?.treatmentPlanText||active.treatmentPlanText||generateTreatmentPlanText(active.items,active.numberingSystem);$('generatedNote').value=active.outputOverrides?.clinicalNote||active.clinicalNote||generateClinicalNote(active.items,active.clinicianData,active.numberingSystem,{name:active.patientName,age:active.patientAge,mrn:active.patientMrn});$('generatedWhatsApp').value=active.outputOverrides?.whatsappText||active.whatsappText||generateWhatsAppText(active.items,active.numberingSystem);const pending=active.status==='pending_review',clinicianEditable=pending&&sessionUser?.role==='clinic',canApprove=pending&&(verifiedClinicDoctor()||(sessionUser?.role==='clinic'&&sessionUser?.clinicId===active?.clinicId&&sessionUser?.jobTitle==='nurse'));$('reviewConfirmExamination').checked=active.documentationConfirmations?.examination===true;$('reviewConfirmDiscussion').checked=active.documentationConfirmations?.discussion===true;$('reviewConfirmExamination').disabled=!pending;$('reviewConfirmDiscussion').disabled=!pending;document.querySelectorAll('.generated-output textarea').forEach(node=>{node.readOnly=!clinicianEditable});$('saveReview').disabled=!pending;$('regenerateNote').disabled=!clinicianEditable;$('addReviewItem').disabled=!pending;$('approvePlan').disabled=!canApprove;$('approvePlan').title=canApprove?'':'Approval requires the clinic doctor account, or a nurse account assigned to this clinic.';$('sharePlan').disabled=active.status!=='approved';$('printPlan').disabled=active.status!=='approved';renderQueue();window.scrollTo({top:0,behavior:'smooth'})}
function closePlan(){active=null;updateQuickPlanLink();$('reviewEditor').hidden=true;$('reviewEmpty').hidden=false;renderQueue()}
function normalizedItems(){return(active.items||[]).map(item=>{const procedure=catalog.find(entry=>entry.id===item.procedureId),tooth=normalizeToothOrScope(item.toothNumber,active.numberingSystem,procedure?.id);if(!tooth||!procedure)throw new Error('Every item requires a valid tooth and official procedure.');return{...item,toothNumber:tooth,procedureId:procedure.id,procedureCode:procedure.code||procedure.id,officialName:procedure.name||'',officialNameEn:procedure.nameEn||'',category:treatmentPhase(procedure.category),matchState:item.matchState||'manual'}})}
function outputOverrides(){return{treatmentPlanText:$('generatedPlan').value.trim(),clinicalNote:$('generatedNote').value.trim(),whatsappText:$('generatedWhatsApp').value.trim()}}
async function patchPlan(action){if(!active)return;setError('reviewError');const body={clinicId:active.clinicId,id:active.id,expectedRevision:active.revision,action};if(action==='update'){body.items=normalizedItems();body.documentationConfirmations={examination:$('reviewConfirmExamination').checked,discussion:$('reviewConfirmDiscussion').checked};if(sessionUser?.role==='clinic'){body.clinicianData=collectClinicianData();body.outputOverrides=outputOverrides()}}const response=await request('/api/quick-treatment-plans',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),data=await response.json();if(!response.ok)throw new Error(data.error||'Could not update plan');active=data.plan;plans=plans.map(plan=>plan.id===active.id?active:plan);openPlan(active);return active}
async function copyValue(value,button){await navigator.clipboard.writeText(value);const previous=button.textContent;button.textContent='COPIED';setTimeout(()=>{button.textContent=previous},1200)}
async function share(){if(!active||active.status!=='approved')return;const text=active.outputOverrides?.whatsappText||active.whatsappText||generateWhatsAppText(active.items,active.numberingSystem);if(navigator.share)await navigator.share({title:'Treatment Plan',text});else await navigator.clipboard.writeText(text)}

$('refreshQueue').addEventListener('click',()=>loadPlans().catch(error=>setError('queueError',error.message)));$('reviewClinic').addEventListener('change',async()=>{closePlan();try{await loadCatalog();await loadPlans()}catch(error){setError('queueError',error.message)}});$('reviewStatus').addEventListener('change',renderQueue);$('reviewQueueList').addEventListener('click',event=>{const button=event.target.closest('[data-plan-id]'),plan=button&&plans.find(item=>item.id===button.dataset.planId);if(plan)openPlan(plan)});$('closeEditor').addEventListener('click',closePlan);
$('reviewItems').addEventListener('change',event=>{const card=event.target.closest('[data-review-index]');if(!card||!active)return;const item=active.items[Number(card.dataset.reviewIndex)];if(event.target.matches('[data-review-tooth]'))item.toothNumber=event.target.value.trim();if(event.target.matches('[data-review-procedure]')){const procedure=catalog.find(entry=>entry.id===event.target.value);item.procedureId=procedure?.id||'';item.procedureCode=procedure?.code||procedure?.id||'';item.officialName=procedure?.name||'';item.officialNameEn=procedure?.nameEn||'';item.category=treatmentPhase(procedure?.category);item.matchState='manual'}invalidateDiscussionConfirmation();renderItems();regenerate()});
$('reviewItems').addEventListener('click',event=>{const card=event.target.closest('[data-review-index]');if(!card||!active)return;const index=Number(card.dataset.reviewIndex);if(event.target.closest('[data-review-delete]'))active.items.splice(index,1);else if(event.target.closest('[data-move-up]')&&index>0)[active.items[index-1],active.items[index]]=[active.items[index],active.items[index-1]];else if(event.target.closest('[data-move-down]')&&index<active.items.length-1)[active.items[index+1],active.items[index]]=[active.items[index],active.items[index+1]];else return;invalidateDiscussionConfirmation();renderItems();regenerate()});
$('addReviewItem').addEventListener('click',()=>{if(!active)return;active.items.push({toothNumber:'',procedureId:'',procedureCode:'',officialName:'',officialNameEn:'',category:'initial',originalInput:'Added by dentist',matchState:'manual'});invalidateDiscussionConfirmation();renderItems()});$('regenerateNote').addEventListener('click',regenerate);$('saveReview').addEventListener('click',()=>patchPlan('update').catch(error=>setError('reviewError',error.message)));$('approvePlan').addEventListener('click',async()=>{try{await patchPlan('update');await patchPlan('approve')}catch(error){setError('reviewError',error.message)}});$('sharePlan').addEventListener('click',()=>share().catch(error=>setError('reviewError',error.message)));$('printPlan').addEventListener('click',()=>window.print());document.querySelector('.generated-output').addEventListener('click',event=>{const button=event.target.closest('[data-copy]');if(!button)return;const node=button.dataset.copy==='plan'?$('generatedPlan'):button.dataset.copy==='note'?$('generatedNote'):$('generatedWhatsApp');copyValue(node.value,button).catch(error=>setError('reviewError',error.message))});

quickPlanChannel?.addEventListener('message',event=>{if(['submitted','deleted'].includes(event.data?.type)&&(!event.data.clinicId||event.data.clinicId===$('reviewClinic').value))loadPlans().catch(error=>setError('queueError',error.message))});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)loadPlans().catch(error=>setError('queueError',error.message))});window.addEventListener('focus',()=>loadPlans().catch(error=>setError('queueError',error.message)));setInterval(()=>{if(!document.hidden&&navigator.onLine)loadPlans().catch(error=>setError('queueError',error.message))},15000);

(async()=>{try{await loadSession();await loadClinics();await loadCatalog();await loadPlans()}catch(error){setError('queueError',error.message)}})();

// ===== ملاحظة طبية مختصرة جاهزة للنسخ + صورة ملخص الخطة للمشاركة =====
let shortNoteTouched=false;
const PHASE_ORDER=TREATMENT_PHASES.map(phase=>phase.id);
const listJoin=values=>values.length<=1?values.join(''):`${values.slice(0,-1).join(', ')} and ${values[values.length-1]}`;
const toothText=value=>{const v=String(value||'').trim();if(!v)return'';return /^\d{2}$/.test(v)?`#${v}`:v.toLowerCase()};
function groupedPlan(language='en'){
  const groups=new Map();
  (active?.items||[]).forEach(item=>{
    const label=String(language==='ar'?procedureDisplayLabel(item,'ar'):procedureLabel(item)||'').trim();if(!label)return;
    const phase=treatmentPhase(item.category),key=`${phase}|${label}`;
    if(!groups.has(key))groups.set(key,{phase,label,labelEn:String(procedureLabel(item)||'').trim(),teeth:[],count:0});
    groups.get(key).count+=1;
    const tooth=String(item.toothNumber||'').trim();if(tooth&&!groups.get(key).teeth.includes(tooth))groups.get(key).teeth.push(tooth);
  });
  return [...groups.values()].sort((a,b)=>PHASE_ORDER.indexOf(a.phase)-PHASE_ORDER.indexOf(b.phase));
}
function shortMedicalNote(){
  if(!active)return'';
  const exam=$('reviewConfirmExamination')?.checked,discussed=$('reviewConfirmDiscussion')?.checked,clinic=clinics.find(item=>item.id===active.clinicId),data=collectClinicianData();
  const doctor=String(clinic?.doctorName||active.treatingDentist||'').trim(),date=new Date().toLocaleDateString('en-GB');
  const sortTeeth=teeth=>[...teeth].sort((x,y)=>(Number(x)||999)-(Number(y)||999));
  const en=[],ar=[],groupsEn=groupedPlan('en'),groupsAr=groupedPlan('ar');
  // English
  en.push(`Patient: ${active.patientName||'—'}${active.patientMrn?` · MRN ${active.patientMrn}`:''}${active.patientAge?` · Age ${active.patientAge}`:''}`);
  en.push(`After clinical examination of the patient and completion of the appropriate diagnostic procedures${exam?', including periapical and panoramic radiographs':''}, the following treatment plan was proposed, which includes:`);
  groupsEn.forEach((group,index)=>{
    const teeth=sortTeeth(group.teeth).map(toothText).filter(Boolean),numbers=teeth.filter(t=>t.startsWith('#'));
    const where=!teeth.length?'':numbers.length===teeth.length?` on ${teeth.length>1?'teeth':'tooth'} ${listJoin(teeth)}`:` (${listJoin(teeth)})`;
    en.push(`${index+1}. ${group.label} ×${group.count}${where}.`);
  });
  if(data.chiefComplaint)en.push(`Chief complaint: ${data.chiefComplaint}`);
  if(data.diagnosis)en.push(`Diagnosis: ${data.diagnosis}`);
  if(discussed)en.push('The proposed treatment plan and its alternatives were discussed with the patient.');
  en.push(`${doctor?(/^(dr\.?|د\.)/i.test(doctor)?doctor:`Dr. ${doctor}`)+' — ':''}${date}`);
  // العربية
  const arJoin=values=>values.length<=1?values.join(''):`${values.slice(0,-1).join('، ')} و${values[values.length-1]}`;
  ar.push(`المريض: ${active.patientName||'—'}${active.patientMrn?` · رقم الملف ${active.patientMrn}`:''}${active.patientAge?` · العمر ${active.patientAge}`:''}`);
  ar.push(`بعد الكشف السريري على المريض وإجراء الفحوصات التشخيصية الطبية المعتبرة${exam?' (بما فيها الأشعة الذروية والبانورامية)':''}، تم اقتراح الخطة العلاجية التالية والتي تشمل:`);
  groupsAr.forEach((group,index)=>{
    const teeth=sortTeeth(group.teeth),numeric=teeth.every(t=>/^\d{2}$/.test(t));
    const where=!teeth.length?'':numeric?` ${teeth.length>1?'للأسنان':'للسن'} ${arJoin(teeth)}`:` (${arJoin(teeth)})`;
    ar.push(`${index+1}. ${group.label} ×${group.count}${where}.`);
  });
  if(data.chiefComplaint)ar.push(`الشكوى الرئيسية: ${data.chiefComplaint}`);
  if(data.diagnosis)ar.push(`التشخيص: ${data.diagnosis}`);
  if(discussed)ar.push('تمت مناقشة الخطة العلاجية المقترحة وبدائلها مع المريض.');
  ar.push(`${doctor?(/^(د\.|dr)/i.test(doctor)?doctor:`د. ${doctor}`)+' — ':''}${date}`);
  return `${en.join('\n')}\n\n— — —\n\n${ar.join('\n')}`;
}
function refreshShortNote(force=false){if(!active||(shortNoteTouched&&!force))return;$('shortNote').value=shortMedicalNote()}
$('reviewEditor').addEventListener('input',event=>{if(event.target.id==='shortNote'){shortNoteTouched=true;return}refreshShortNote()});
$('reviewEditor').addEventListener('change',event=>{if(event.target.id!=='shortNote')refreshShortNote()});
$('reviewItems').addEventListener('click',()=>setTimeout(()=>refreshShortNote(),0));
$('addReviewItem').addEventListener('click',()=>setTimeout(()=>refreshShortNote(),0));
$('copyShortNote').addEventListener('click',event=>copyValue($('shortNote').value,event.currentTarget).catch(()=>{$('shortNote').select()}));
$('shareImage').addEventListener('click',async event=>{
  if(!active)return;const button=event.currentTarget,previous=button.textContent;button.disabled=true;button.textContent='…';
  try{
    const clinic=clinics.find(item=>item.id===active.clinicId);
    const groups=TREATMENT_PHASES.map(phase=>({phase:phase.id,title:`${treatmentPhaseLabel(phase.id,'ar')} · ${treatmentPhaseLabel(phase.id,'en')}`,rows:groupedPlan('ar').filter(group=>group.phase===phase.id).map(group=>{const enLabel=group.labelEn;return{label:`${group.label} × ${group.count}${enLabel&&enLabel!==group.label?` (${enLabel})`:''}`,teeth:group.teeth.length?`الأسنان: ${[...group.teeth].sort((x,y)=>(Number(x)||999)-(Number(y)||999)).join('، ')}`:''}})})).filter(group=>group.rows.length);
    const result=await sharePlanImage({patientName:active.patientName||'',date:new Date().toLocaleDateString('ar-SA-u-ca-gregory-nu-latn'),doctor:clinic?.doctorName?(/^(د\.|dr)/i.test(clinic.doctorName.trim())?clinic.doctorName:`د. ${clinic.doctorName}`):'',groups,draft:active.status!=='approved'});
    button.textContent=result==='downloaded'?'✓ Image saved':result==='shared'?'✓ Shared':previous;
  }catch(error){setError('reviewError',error.message||'Could not create the image')}
  finally{button.disabled=false;setTimeout(()=>{button.textContent=previous},1600)}
});
