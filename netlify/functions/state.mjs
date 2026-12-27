import { getStore } from "@netlify/blobs";
import { sendPushNotifications } from './lib/push.mjs';
import { correctDirectoryPatient, enrichPatientFromDirectory, getPatientDirectory, upsertPatientDirectory, validateDirectoryCorrection } from './lib/patient-directory.mjs';
import { cleanDeletedPatientIds, newlyIntroducedDuplicateIdentity, patientIdentityKeys } from './lib/patient-identity.mjs';
import { apiHeaders, canAccessClinic, requireUser, sameOriginRequest } from './lib/session.mjs';
const headers=apiHeaders('GET,PUT,POST,OPTIONS');
const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
const validDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(v||"");
const validClinic=v=>/^clinic-([1-9]|1[0-5])$/.test(v||'');
const cleanAlert=v=>({active:Boolean(v?.active),message:String(v?.message||"").slice(0,200),updatedAt:Number(v?.updatedAt||0),kind:String(v?.kind||"").slice(0,30)});
const allowedStatuses=new Set(['waiting','arrived','early_arrival','active','done','late','cancel','left','asks_delay']);
// Routine progress (waiting → active → done) still syncs and notifies, but
// without sound or vibration: the row already shows it. Cancellations,
// arrivals and delays keep a normal alert.
const QUIET_PATIENT_STATUSES=new Set(['waiting','active','done']);
const patientStatusPush={
 waiting:{title:'موعد بانتظار الدخول',actionLabel:'بانتظار الدخول',color:'#2563eb'},
 arrived:{title:'وصول مريض',actionLabel:'وصل إلى العيادة',color:'#2563eb'},
 early_arrival:{title:'وصول مبكر',actionLabel:'وصل مبكرًا',color:'#2563eb'},
 active:{title:'بدء علاج المريض',actionLabel:'بدأ العلاج',color:'#16a34a'},
 done:{title:'اكتمال إجراء المريض',actionLabel:'اكتمل الإجراء',color:'#15803d'},
 late:{title:'تأخر مريض عن الموعد',actionLabel:'متأخر عن الموعد',color:'#ea580c'},
 asks_delay:{title:'طلب تأخير الموعد',actionLabel:'طلب تأخير الموعد',color:'#ea580c'},
 cancel:{title:'إلغاء موعد مريض',actionLabel:'أُلغي الموعد',color:'#dc2626'},
 left:{title:'مغادرة المريض',actionLabel:'غادر العيادة',color:'#dc2626'}
};
// Optional teeth per payment item (FDI, universal 01-32, or a whole arch). Older
// records without teeth stay exactly as they are.
const cleanPaymentTeeth=value=>{const teeth=[...new Set((Array.isArray(value)?value:[]).map(tooth=>String(tooth||'').trim().toUpperCase()).filter(tooth=>/^(?:[1-4][1-8]|0[1-9]|[12]\d|3[0-2]|UPPER|LOWER|FULL)$/.test(tooth)))].slice(0,32);return teeth.length?{teeth}:{}};
// Optional unit price on a payment item and where it came from (approved plan or
// price list). Old items without a price stay unchanged.
const cleanPaymentPrice=item=>{const value=Number(item?.unitPrice);if(item?.unitPrice===''||item?.unitPrice===null||item?.unitPrice===undefined||!Number.isFinite(value)||value<0||value>1000000)return{};const source=['plan','plan_included','catalog','free','manual'].includes(item?.priceSource)?item.priceSource:'catalog';return{unitPrice:Math.round(value*100)/100,priceSource:source,...(item?.priceEdited===true?{priceEdited:true}:{})}};
// donefix (owner 2026-12-12): an item chosen from the patient's plan keeps that marker for reception/administration.
const cleanPaymentPlanMark=item=>item?.fromPlan===true?{fromPlan:true}:{};
const cleanPaymentItems=items=>(Array.isArray(items)?items:[]).slice(0,10).map(item=>({code:String(item?.code||'other').slice(0,40),name:String(item?.name||'').slice(0,100),quantity:Math.max(1,Math.min(99,Number(item?.quantity||1))),free:Boolean(item?.free),...cleanPaymentTeeth(item?.teeth),...cleanPaymentPrice(item),...cleanPaymentPlanMark(item)})).filter(item=>item.name);
const cleanPaymentReceipts=items=>(Array.isArray(items)?items:[]).slice(0,50).filter(item=>Number(item?.amountCents)>0).map(item=>({
 id:String(item?.id||'').replace(/[^a-zA-Z0-9:_-]/g,'').slice(0,100),
 amountCents:Math.max(1,Math.min(100000000,Math.round(Number(item?.amountCents||0)))),
 paidAt:Math.max(0,Number(item?.paidAt||0)),
 recordedAt:Math.max(0,Number(item?.recordedAt||0)),
 updatedAt:Math.max(0,Number(item?.updatedAt||0)),
 recordedBy:String(item?.recordedBy||'').replace(/\s+/g,' ').trim().slice(0,120),
 method:['card','cash','transfer','insurance','other'].includes(item?.method)?item.method:'card',
 note:String(item?.note||'').replace(/\s+/g,' ').trim().slice(0,240)
})).filter(item=>item.id&&item.amountCents>0&&item.paidAt>0);
const cleanPatient=p=>({
 id:String(p?.id||'').slice(0,80),
 name:String(p?.name||'').slice(0,80),
 file:String(p?.file||'').slice(0,40),
 phone:String(p?.phone||'').replace(/[^\d+]/g,'').slice(0,20),
 nationalId:String(p?.nationalId||'').replace(/\D/g,'').slice(0,10),
 phoneRelationship:['father','mother','spouse','sibling','child','guardian','other'].includes(p?.phoneRelationship)?p.phoneRelationship:'',
 start:String(p?.start||'').slice(0,8),
 end:String(p?.end||'').slice(0,8),
 procedure:String(p?.procedure||'').slice(0,180),
 status:allowedStatuses.has(p?.status)?p.status:'waiting',
 statusUpdatedAt:Number(p?.statusUpdatedAt||0),
 recordUpdatedAt:Number(p?.recordUpdatedAt||p?.adminUpdatedAt||0),
  arrivedAt:Number(p?.arrivedAt||0),
  actualStartedAt:Number(p?.actualStartedAt||0),
  completedAt:Number(p?.completedAt||0),
  actualEndedAt:Number(p?.actualEndedAt||0),
  lastCalledAt:Number(p?.lastCalledAt||0),
 callCount:Math.max(0,Math.min(99,Number(p?.callCount||0))),
 paymentRequired:Boolean(p?.paymentRequired),
 paymentAction:String(p?.paymentAction||'').slice(0,120),
 paymentItems:cleanPaymentItems(p?.paymentItems),
 // المنجز المسجل مع الإكمال دون أمر دفع (قرار المالك 2026-12-12) — نفس شكل بنود الدفع
 doneItems:cleanPaymentItems(p?.doneItems),
 paymentDiscount:String(p?.paymentDiscount||'').slice(0,120),
 paymentNote:String(p?.paymentNote||'').slice(0,120),
 paymentRequestedAt:Number(p?.paymentRequestedAt||0),
 paymentAcknowledgedAt:Number(p?.paymentAcknowledgedAt||0),
 paymentCompletedAt:Number(p?.paymentCompletedAt||0),
 paymentNotRequiredAt:Number(p?.paymentNotRequiredAt||0),
 paymentReceipts:cleanPaymentReceipts(p?.paymentReceipts),
 treatmentPlanStatus:['draft','submitted','patient_accepted','approved','approved_signed','rejected','cancelled'].includes(p?.treatmentPlanStatus)?p.treatmentPlanStatus:'',
 treatmentPlanUpdatedAt:Number(p?.treatmentPlanUpdatedAt||0),
 treatmentPlanPrintedAt:Number(p?.treatmentPlanPrintedAt||0),
 treatmentPlanNeededAt:Math.max(0,Number(p?.treatmentPlanNeededAt||0)),
 reviewRequestedAt:Number(p?.reviewRequestedAt||0),
 reviewRequestCount:Math.max(0,Math.min(9999,Number(p?.reviewRequestCount||0))),
 reviewLastEventId:String(p?.reviewLastEventId||'').slice(0,120),
 rootCanalAftercareRequiredAt:Math.max(0,Number(p?.rootCanalAftercareRequiredAt||0)),
 rootCanalAftercareSentAt:Math.max(0,Number(p?.rootCanalAftercareSentAt||0)),
 rootCanalAftercareSentOrderAt:Math.max(0,Number(p?.rootCanalAftercareSentOrderAt||0)),
 rootCanalAftercareCount:Math.max(0,Math.min(9999,Number(p?.rootCanalAftercareCount||0))),
 rootCanalAftercareLastEventId:String(p?.rootCanalAftercareLastEventId||'').slice(0,120),
 rootCanalAftercareDocumentId:String(p?.rootCanalAftercareDocumentId||'').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,60),
 rootCanalAftercareDocumentOrderAt:Math.max(0,Number(p?.rootCanalAftercareDocumentOrderAt||0)),
 rootCanalAftercareDocumentIssuedAt:Math.max(0,Number(p?.rootCanalAftercareDocumentIssuedAt||0)),
 rootCanalAftercareGeneralDocumentId:String(p?.rootCanalAftercareGeneralDocumentId||'').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,60),
 rootCanalAftercareGeneralDocumentOrderAt:Math.max(0,Number(p?.rootCanalAftercareGeneralDocumentOrderAt||0)),
 rootCanalAftercareGeneralDocumentIssuedAt:Math.max(0,Number(p?.rootCanalAftercareGeneralDocumentIssuedAt||0)),
 rootCanalAftercareClinicDocumentId:String(p?.rootCanalAftercareClinicDocumentId||'').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,60),
 rootCanalAftercareClinicDocumentOrderAt:Math.max(0,Number(p?.rootCanalAftercareClinicDocumentOrderAt||0)),
 rootCanalAftercareClinicDocumentIssuedAt:Math.max(0,Number(p?.rootCanalAftercareClinicDocumentIssuedAt||0)),
 earliestAppointmentRequestId:String(p?.earliestAppointmentRequestId||'').slice(0,80),
 earliestAppointmentRequestedAt:Number(p?.earliestAppointmentRequestedAt||0),
 earliestAppointmentRequestedBy:String(p?.earliestAppointmentRequestedBy||'').slice(0,120),
 dailyNote:String(p?.dailyNote||'').replace(/\s+/g,' ').trim().slice(0,240),
 dailyNoteUpdatedAt:Number(p?.dailyNoteUpdatedAt||0),
 addedAt:Number(p?.addedAt||0),
 adminUpdatedAt:Number(p?.adminUpdatedAt||0)
});
const pushEvents=(before=[],after=[],previousAlert={},nextAlert={},clinic={})=>{
 const oldMap=new Map(before.map(patient=>[String(patient.id),patient])),events=[],added=[];
 const doctorName=String(clinic.doctorName||'').trim(),doctorLabel=/^(?:د\.?|الدكتور)\s*/.test(doctorName)?doctorName:`د. ${doctorName}`;
 const decorate=(event,patient)=>({...event,patientName:String(patient?.name||'').slice(0,80),patientFile:String(patient?.file||'').slice(0,40),clinicId:clinic.id,clinicLabel:`${clinic.name||'العيادة'} · رقم ${clinic.roomNumber||''}${doctorName?` · ${doctorLabel}`:''}`});
 for(const patient of after){
  const old=oldMap.get(String(patient.id));
  if(!old){added.push(patient);continue}
  if(Number(patient.paymentRequestedAt||0)>Number(old.paymentRequestedAt||0))events.push(decorate({type:'payment',immediate:true,title:'أمر دفع جديد',body:'يوجد أمر دفع جديد بانتظار الإدارة.',tag:`payment-request-${patient.id}`},patient));
  else if(Number(patient.paymentAcknowledgedAt||0)>Number(old.paymentAcknowledgedAt||0))events.push(decorate({type:'payment',title:'تم استلام أمر الدفع',body:'أكدت الإدارة استلام طلب الدفع.',tag:`payment-ack-${patient.id}`},patient));
  else if(Number(patient.paymentCompletedAt||0)>Number(old.paymentCompletedAt||0))events.push(decorate({type:'payment',title:'تم تنفيذ الدفع',body:'اكتمل تنفيذ أحد أوامر الدفع.',tag:`payment-done-${patient.id}`},patient));
  else if(Math.max(0,...(patient.paymentReceipts||[]).map(item=>Number(item.updatedAt||item.recordedAt||0)))>Math.max(0,...(old.paymentReceipts||[]).map(item=>Number(item.updatedAt||item.recordedAt||0))))events.push(decorate({type:'payment',title:'تم تحديث دفعة',body:'حدّثت الإدارة سجل تحصيل أحد أوامر الدفع.',tag:`payment-receipt-${patient.id}`},patient));
  else if(String(patient.treatmentPlanStatus||'')!==String(old.treatmentPlanStatus||'')){
   const planStatus=patient.treatmentPlanStatus;
   const statusCopy={
     submitted:{title:'خطة جاهزة للمشاركة والتوقيع',body:'شارك الخطة من الإدارة عبر واتساب ثم أرسل رابط المراجعة والتوقيع الخاص بالمريض.'},
    patient_accepted:{title:'موافقة قديمة تحتاج استكمال التوقيع',body:'افتح الخطة القديمة ووثّق توقيع المريض لاستكمال الاعتماد النهائي.'},
    approved:{title:'تم اعتماد الخطة العلاجية',body:'اعتمدت الإدارة الإجراءات والأسعار النهائية.'},
    approved_signed:{title:'خطة معتمدة وموقعة',body:'وقّع المريض عبر الرابط واكتمل الاعتماد النهائي تلقائيًا، والخطة جاهزة للطباعة.'},
    rejected:{title:'الخطة العلاجية تحتاج تعديل',body:'أعادت الإدارة الخطة إلى العيادة للمراجعة والتعديل.'},
    cancelled:{title:'تم إلغاء الخطة العلاجية',body:'ألغت الإدارة الخطة، وبقيت محفوظة في السجل للرجوع إليها.'}
   }[planStatus]||{title:'تم تحديث الخطة العلاجية',body:'توجد حالة جديدة للخطة العلاجية.'};
   events.push(decorate({type:'patient',category:'plan',planStatus:String(planStatus||''),title:statusCopy.title,body:statusCopy.body,tag:`treatment-plan-${patient.id}`},patient));
  }
  else if(Number(patient.treatmentPlanPrintedAt||0)>Number(old.treatmentPlanPrintedAt||0))events.push(decorate({type:'patient',quiet:true,title:'تمت طباعة الخطة العلاجية',body:'اكتمل اعتماد الخطة وتسجيل طباعتها لدى الإدارة.',tag:`treatment-plan-printed-${patient.id}`},patient));
   else if(String(patient.status||'')!==String(old.status||'')){
    const status=patientStatusPush[patient.status]||{title:'تحديث حالة مريض',actionLabel:'تم تحديث حالة المريض',color:'#176344'};
    events.push(decorate({type:'patient',title:status.title,body:`موعد الساعة ${patient.start||'غير محددة'} — ${status.actionLabel}.`,actionLabel:status.actionLabel,category:patient.status==='cancel'?'cancel':'status',statusKey:String(patient.status||''),quiet:QUIET_PATIENT_STATUSES.has(String(patient.status||'')),appointmentTime:String(patient.start||''),color:status.color,tag:`patient-${patient.id}`},patient));
   }
 }
 /* الإضافة (طلب د. يحيى 2026-12-27): مريض واحد = سطر واحد؛ عدة مرضى في حفظ واحد = رسالة واحدة بجدول مختصر (الوقت والاسم) بدل تنبيه لكل مريض. */
 if(added.length===1)events.unshift(decorate({type:'patient',category:'add',title:'إضافة مريض إلى الجدول',body:`موعد الساعة ${added[0].start||'غير محددة'} — أُضيف إلى قائمة اليوم.`,actionLabel:'أُضيف إلى قائمة اليوم',appointmentTime:String(added[0].start||''),color:'#15803d',tag:`patient-${added[0].id}`},added[0]));
 else if(added.length>1){
  const sorted=[...added].sort((a,b)=>String(a.start||'').localeCompare(String(b.start||'')));
  events.unshift({...decorate({type:'patient',category:'add',title:`إضافة ${added.length} مرضى إلى الجدول`,body:`أُضيف ${added.length} مرضى إلى قائمة اليوم.`,color:'#15803d',tag:`patients-added-${clinic.id}-${Date.now()}`},{}),lines:sorted.slice(0,30).map(patient=>({time:String(patient.start||'').slice(0,5),name:String(patient.name||'').slice(0,80)})),count:added.length});
 }
 if(!events.length&&nextAlert?.active&&Number(nextAlert.updatedAt||0)>Number(previousAlert?.updatedAt||0))events.push(decorate({type:String(nextAlert.kind||'').startsWith('payment')?'payment':'patient',title:'تنبيه جديد من أفضل عناية',body:'يوجد تحديث جديد داخل لوحة المتابعة.',tag:`alert-${nextAlert.kind||'update'}`},after.find(patient=>String(nextAlert.message||'').includes(String(patient.name||'')))||{}));
 return events.slice(0,4);
};
/* أيام الشهر التي فيها مواعيد: قراءة فقط، لشريط الأسبوع (عدد المرضى غير الملغين لكل يوم). */
export async function monthDays(user,clinicId,month){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(month||'')))return reply({error:'Invalid month'},400);
 if(!validClinic(clinicId))return reply({error:'Invalid clinic'},400);
 if(!canAccessClinic(user,clinicId))return reply({error:'Clinic access denied'},403);
 const store=getStore({name:'clinic-dashboard-days',consistency:'strong'}),prefix=clinicId==='clinic-1'?`days/${month}-`:`clinics/${clinicId}/days/${month}-`;
 const keys=[];let cursor;
 for(let page=0;page<5;page++){const result=await store.list({prefix,...(cursor?{cursor}:{})});const blobs=Array.isArray(result?.blobs)?result.blobs:[];keys.push(...blobs.map(b=>b.key).filter(Boolean));const next=result?.cursor||'';if(!next||next===cursor||!blobs.length)break;cursor=next}
 const days={};
 await Promise.all(keys.slice(0,31).map(async key=>{const day=key.slice(-10);if(!validDate(day))return;const state=await store.get(key,{type:'json',consistency:'strong'}).catch(()=>null);const count=(Array.isArray(state?.patients)?state.patients:[]).filter(p=>p&&p.status!=='cancel').length;if(count)days[day]=count}));
 return reply({month,clinicId,days});
}
export default async (request, context = {})=>{
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(request.method!=='GET'&&!sameOriginRequest(request))return reply({error:'Invalid request origin'},403);
 const auth=await requireUser(request);
 if(!auth.ok)return reply({error:auth.error},auth.status);
 const url=new URL(request.url),date=url.searchParams.get('date'),clinicId=url.searchParams.get('clinic')||'clinic-1';
 const month=url.searchParams.get('month');
 if(request.method==='GET'&&month!==null&&!date)return monthDays(auth.user,clinicId,month);
 if(!validDate(date))return reply({error:'Invalid date'},400);
 if(!validClinic(clinicId))return reply({error:'Invalid clinic'},400);
 if(!canAccessClinic(auth.user,clinicId))return reply({error:'Clinic access denied'},403);
 const store=getStore({name:'clinic-dashboard-days',consistency:'strong'}),key=clinicId==='clinic-1'?`days/${date}`:`clinics/${clinicId}/days/${date}`;
  if(request.method==='GET'){const state=await store.get(key,{type:'json',consistency:'strong'});if(!state)return reply({exists:false,date,patients:[],deletedPatientIds:[],notes:'',updateAlert:cleanAlert(null),revision:0,updatedAt:0});if(auth.user?.role!=='admin')return reply({exists:true,...state,deletedPatientIds:cleanDeletedPatientIds(state.deletedPatientIds),updateAlert:cleanAlert(state.updateAlert)});const patientDirectory=await getPatientDirectory();const patients=Array.isArray(state.patients)?state.patients.map(patient=>enrichPatientFromDirectory(patientDirectory,patient)):[];return reply({exists:true,...state,patients,deletedPatientIds:cleanDeletedPatientIds(state.deletedPatientIds),updateAlert:cleanAlert(state.updateAlert)})}
  if(request.method==='PUT'||request.method==='POST'){let body;try{body=await request.json()}catch{return reply({error:'Invalid JSON'},400)}if(!Array.isArray(body.patients)||body.patients.length>300)return reply({error:'Invalid patients'},400);const clinic={id:clinicId,name:String(body.clinic?.name||'').slice(0,80),doctorName:String(body.clinic?.doctorName||'').slice(0,80),roomNumber:String(body.clinic?.roomNumber||'').slice(0,20)};const snapshot=await store.getWithMetadata(key,{type:'json',consistency:'strong'});const existing=snapshot?.data||null;const expected=body.expectedRevision;const currentRevision=Number(existing?.revision||0);if(!Number.isInteger(expected)||expected<0||expected!==currentRevision)return reply({error:'Revision conflict',revision:currentRevision,updatedAt:Number(existing?.updatedAt||0)},409);const existingPatients=new Map((existing?.patients||[]).map(patient=>[String(patient.id),patient]));const deletedPatientIds=cleanDeletedPatientIds([...(existing?.deletedPatientIds||[]),...(body.deletedPatientIds||[])]),deletedPatientSet=new Set(deletedPatientIds);const cleanedPatients=body.patients.map(cleanPatient).filter(patient=>!deletedPatientSet.has(String(patient.id))).map(patient=>{if(auth.user?.role==='admin')return patient;const previous=existingPatients.get(String(patient.id));const receptionDesk=auth.user?.jobTitle==='reception';/* الاستقبال يسجّل استلام أمر الدفع والمدفوع لعيادته فقط (canAccessClinic أعلاه) */if(!receptionDesk){patient.paymentAcknowledgedAt=Number(previous?.paymentAcknowledgedAt||0);patient.paymentCompletedAt=Number(previous?.paymentCompletedAt||0);patient.paymentReceipts=cleanPaymentReceipts(previous?.paymentReceipts);}if(['patient_accepted','approved','approved_signed','cancelled'].includes(patient.treatmentPlanStatus))patient.treatmentPlanStatus=String(previous?.treatmentPlanStatus||'');return patient});const duplicateIdentity=newlyIntroducedDuplicateIdentity(existing?.patients||[],cleanedPatients);if(duplicateIdentity)return reply({error:'Patient already has an appointment on this date',code:'DUPLICATE_PATIENT'},409);const state={date,clinic,patients:cleanedPatients,deletedPatientIds,notes:String(body.notes||'').slice(0,5000),updateAlert:cleanAlert(body.updateAlert),clientId:String(body.clientId||'').slice(0,100),revision:currentRevision+1,updatedAt:Date.now(),updatedBy:String(auth.user?.displayName||auth.user?.username||'').slice(0,120)};const correctionPreflight=auth.user?.role==='admin'?state.patients.filter(patient=>{const previous=existingPatients.get(String(patient.id));return previous&&['name','file','phone','nationalId','phoneRelationship'].some(field=>String(previous[field]||'').trim()!==String(patient[field]||'').trim())}).map(patient=>({patient,previous:existingPatients.get(String(patient.id))})):[];
    if(correctionPreflight.length){const directory=await getPatientDirectory(),pendingAliases=new Map();for(const {patient,previous} of correctionPreflight){const lookup=patientIdentityKeys({file:previous.file||patient.file,phone:previous.phone||patient.phone,nationalId:previous.nationalId||patient.nationalId});if(!lookup.length)continue;const proposed={name:patient.name,file:patient.file,phone:patient.phone,nationalId:patient.nationalId};const validation=validateDirectoryCorrection(directory,lookup,proposed);if(!validation.valid)return reply({error:'The identity is linked to conflicting directory records'},409);for(const alias of patientIdentityKeys(proposed).filter(alias=>!alias.startsWith('phone:'))){if(pendingAliases.has(alias)&&pendingAliases.get(alias)!==validation.canonical)return reply({error:'The identity is linked to conflicting directory records'},409);pendingAliases.set(alias,validation.canonical)}}}
    const saved=await store.setJSON(key,state,snapshot?.etag?{onlyIfMatch:snapshot.etag}:{onlyIfNew:true});
    if(!saved.modified){const latest=await store.get(key,{type:'json',consistency:'strong'});return reply({error:'Revision conflict',revision:Number(latest?.revision||0),updatedAt:Number(latest?.updatedAt||0)},409)}
    // Apply identity corrections as part of the same server request.  The
    // directory intentionally locks corrected identities against ordinary
    // imports, so a daily state save must explicitly promote an admin edit.
    const identityCorrections=auth.user?.role==='admin'
      ? state.patients.flatMap(patient=>{
        const previous=existingPatients.get(String(patient.id));
        if(!previous||!['name','file','phone','nationalId','phoneRelationship'].some(field=>String(previous[field]||'').trim()!==String(patient[field]||'').trim()))return[];
        const lookupAliases=patientIdentityKeys({file:previous.file||patient.file,phone:previous.phone||patient.phone,nationalId:previous.nationalId||patient.nationalId});
        if(!lookupAliases.length)return[];
        const correctionId=`state:${clinicId}:${date}:${patient.id}:${patient.adminUpdatedAt||state.updatedAt}`;
        return [correctDirectoryPatient(lookupAliases,{name:patient.name,file:patient.file,phone:patient.phone,nationalId:patient.nationalId,phoneRelationship:patient.phoneRelationship},{actor:state.updatedBy,correctionId})];
      })
      : [];
    const events=pushEvents(existing?.patients||[],state.patients,existing?.updateAlert||{},state.updateAlert,clinic);
    const directoryResults=await Promise.allSettled([
      upsertPatientDirectory(state.patients,{clinicId,date,updatedAt:state.updatedAt,actor:state.updatedBy,authoritativeImport:auth.user?.role==='admin'&&Boolean(body.directoryImport)}),
      ...identityCorrections
    ]);
    // The day state and patient directory are durable before responding. Push
    // delivery is secondary and can involve many endpoints, so do not make the
    // user's save acknowledgement wait for it. Netlify keeps this promise alive
    // after the response via context.waitUntil (deployments after 2025-03-20).
    const notificationWork=Promise.allSettled(events.map(event=>sendPushNotifications(
      {...event,date:state.date,revision:state.revision,updatedAt:state.updatedAt},
      {excludeClientId:state.clientId}
    )));
    if(typeof context?.waitUntil==='function')context.waitUntil(notificationWork);
    else await notificationWork;
    const directoryUpdated=directoryResults[0]?.status==='fulfilled'&&Boolean(directoryResults[0]?.value?.changed)||identityCorrections.some((_,index)=>directoryResults[index+1]?.status==='fulfilled');
    return reply({ok:true,revision:state.revision,updatedAt:state.updatedAt,patients:state.patients,deletedPatientIds:state.deletedPatientIds,pushEvents:events.length,directoryUpdated})}
 return reply({error:'Method not allowed'},405);
};

export const __test={cleanPatient,cleanPaymentReceipts,pushEvents,patientStatusPush,QUIET_PATIENT_STATUSES};
