(() => {
    'use strict';
    const $=id=>document.getElementById(id);
    const params=new URLSearchParams(location.search);
    const patientId=params.get('patientId')||'';
    const appointmentDate=params.get('date')||'';
    const clinicId=/^clinic-(?:[1-9]|1[0-5])$/.test(params.get('clinic')||'')?params.get('clinic'):'clinic-1';
    const requestedPlanNo=(params.get('planNo')||'').trim().slice(0,40);
    const requestedNewPlan=params.get('newPlan')==='1';
    const requestedDraftId=(params.get('draftId')||'').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,50);
    const requestedAction=params.get('action')==='share'?'share':'';
    const viewMode=params.get('view')==='clinic'?'clinic':'admin';
    const requestedLang=params.get('lang');
    const dashboardLang=requestedLang==='en'?'en':requestedLang==='ar'?'ar':localStorage.getItem('bestcare_lang')==='en'?'en':'ar';
    let uiLang=['ar','en'].includes(params.get('planLang'))?params.get('planLang'):dashboardLang;
    const i18n=window.BestCareTreatmentPlanI18n;
    const tr=(ar,en)=>uiLang==='en'?en:ar;
    const applyUiLanguage=(root=document.body)=>{i18n?.apply(root,uiLang);const select=$('documentLanguageSelect');if(select)select.value=uiLang;const signatureCanvas=$('patientSignature');if(signatureCanvas)signatureCanvas.textContent=tr('لوحة توقيع المريض','Patient signature pad')};
    const SOURCE_KEY=`bestcare_treatment_source_${patientId}`;
    const LOCAL_KEY=`bestcare_treatment_plan_${clinicId}_${appointmentDate||'undated'}_${patientId||'blank'}_${requestedPlanNo||(requestedNewPlan?`new-${requestedDraftId||'draft'}`:'latest')}`;
    const LOCAL_DRAFT_TTL_MS=12*60*60*1000;
    const PLAN_API='/api/treatment-plan';
    const CONSENT_API='/api/treatment-plan-consent';
    const PATIENT_PROFILE_API='/api/patient-profile';
    const moneyFormatter=new Intl.NumberFormat('ar-SA-u-nu-latn',{minimumFractionDigits:2,maximumFractionDigits:2});
    const formatDate=value=>new Intl.DateTimeFormat(uiLang==='en'?'en-GB':'ar-SA-u-ca-gregory-nu-latn',{day:'2-digit',month:'2-digit',year:'numeric'}).format(value);
    const formatDateTime=value=>new Intl.DateTimeFormat(uiLang==='en'?'en-GB':'ar-SA-u-ca-gregory-nu-latn',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(value);
    const formatPlanIssueDate=value=>uiLang==='en'?formatDate(value):`${formatDate(value)} · ${new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura',{day:'numeric',month:'long',year:'numeric'}).format(value)}`;
    let activeItem={phase:0,item:0};
    let signatureFixed=false,signatureRenderSequence=0,renderedSignatureValue='';
    let saveTimer=0;
    let source={};
    let currentUser={role:viewMode};
    let hasUnsyncedChanges=false;

    const nowLocal=()=>{
      const d=new Date(),offset=d.getTimezoneOffset()*60000;
      return new Date(d-offset).toISOString().slice(0,16);
    };
    const signatureDateText=value=>{
      const date=new Date(Number(value||0));
      if(!Number(value)||Number.isNaN(date.getTime()))return'____ / ____ / ______';
      return`${String(date.getDate()).padStart(2,'0')} / ${String(date.getMonth()+1).padStart(2,'0')} / ${date.getFullYear()}`;
    };
    const nextPlanNo=()=>{
      const year=new Date().getFullYear(),key=`bestcare_plan_sequence_${year}`;
      const next=Math.max(1,Number(localStorage.getItem(key)||0)+1);
      localStorage.setItem(key,String(next));
      return `TP-${year}-${String(next).padStart(6,'0')}`;
    };
    const TREATMENT_PHASES=[
      {kind:'initial',title:'المعالجات الأولية',titleEn:'Preliminary treatment',hint:'تهيئة الحالة ومعالجة الأسنان والأنسجة قبل الزراعة',hintEn:'Prepare the teeth and tissues before implant treatment'},
      {kind:'implant',title:'الجراحة والزراعة',titleEn:'Surgery and implants',hint:'الإجراءات الجراحية ومراحل وضع وتجهيز الزراعة',hintEn:'Surgical procedures and implant placement stages'},
      {kind:'prosthetic',title:'التركيبات',titleEn:'Prosthetics',hint:'المراحل التعويضية والتركيبات المؤقتة والنهائية',hintEn:'Prosthetic stages and temporary and final restorations'}
    ];
    const DEFAULT_PROCEDURES=[
      ['examination','الكشف','initial'],['cosmetic-filling','حشوة تجميلية','initial'],['post-rct-filling','حشوة تجميلية بعد علاج العصب','initial'],
      ['root-canal','علاج عصب','initial'],['root-canal-retreatment','إعادة علاج عصب','initial'],
      ['cleaning-standard','تنظيف أسنان عادي','initial'],['cleaning-gbt','تنظيف أسنان GBT','initial'],
      ['periodontal-treatment','معالجة اللثة وتهيئة الأنسجة','initial'],['smile-analysis','تحليل ابتسامة','initial'],
      ['extraction','خلع الأسنان','implant'],['bone-graft','تطعيم عظمي','implant'],
      ['sinus-lift','رفع الجيب الأنفي','implant'],['cbct-scan','أشعة مقطعية','implant'],['implant-surgery','زراعة — الجزء الجراحي','implant'],
      ['implant-uncovering','كشف الزراعة','implant'],['healing-abutment','تركيب دعامة الالتئام','implant'],
      ['remove-post','إزالة وتد','initial'],['place-post','تركيب وتد','initial'],
      ['remove-crown','إزالة تاج','initial'],['recement-crown','إعادة تثبيت تاج','initial'],
      ['ceramic-crown','تركيب سيراميك تاج','prosthetic'],['ceramic-veneer','تركيب سيراميك فينير','prosthetic'],
      ['implant-impression','طبعة أو مسح رقمي للزراعة','prosthetic'],['implant-temporary','تركيبة مؤقتة على الزراعة','prosthetic'],
      ['implant-prosthetic-abutment','دعامة زراعة للتركيب','prosthetic'],['implant-crown','تركيبة زراعة نهائية','prosthetic'],['temporary','تركيب مؤقت','prosthetic'],
      ['smile-design','تصميم ابتسامة','initial'],['other','إجراء آخر','all']
    ].map(([id,name,category])=>({id,name,category,beforePrice:'',afterPrice:''}));
    const PROCEDURE_EN_BY_ID=Object.freeze({
      examination:'Examination','cosmetic-filling':'Cosmetic filling','post-rct-filling':'Post-root-canal filling','root-canal':'Root canal treatment','root-canal-retreatment':'Root canal retreatment','cleaning-standard':'Standard dental cleaning','cleaning-gbt':'GBT dental cleaning','periodontal-treatment':'Periodontal treatment and tissue preparation','smile-analysis':'Smile analysis','remove-post':'Post removal','place-post':'Post placement','remove-crown':'Crown removal','recement-crown':'Crown recementation','smile-design':'Smile design',extraction:'Tooth extraction','bone-graft':'Bone graft','sinus-lift':'Sinus lift','cbct-scan':'CBCT scan','implant-surgery':'Dental implant — surgical stage','implant-uncovering':'Implant uncovering','healing-abutment':'Healing abutment placement','ceramic-crown':'Ceramic crown','ceramic-veneer':'Ceramic veneer','implant-impression':'Implant impression or digital scan','implant-temporary':'Temporary implant restoration','implant-prosthetic-abutment':'Implant prosthetic abutment','implant-crown':'Final implant restoration',temporary:'Temporary restoration',other:'Other procedure'
    });
    const procedureDisplayName=value=>uiLang==='en'?(PROCEDURE_EN_BY_ID[String(value?.id||value?.code||'')]||String(value?.name||value?.service||'')):String(value?.name||value?.service||'');
    let procedureCatalog=DEFAULT_PROCEDURES.map(item=>({...item}));
    const phaseDisplayTitle=(phase,index=0)=>{const definition=TREATMENT_PHASES.find(item=>item.kind===phase?.kind),raw=String(phase?.title||'').trim();if(definition&&(!raw||raw===definition.title||raw===definition.titleEn))return tr(definition.title,definition.titleEn);return raw||tr(`المرحلة ${index+1}`,`Stage ${index+1}`)};
    const phaseDisplayHint=phase=>{const definition=TREATMENT_PHASES.find(item=>item.kind===phase?.kind);return definition?tr(definition.hint,definition.hintEn):''};
    let procedureCatalogFetchedAt=0,procedureCatalogLoading=false;
    const PROCEDURE_CATALOG_REFRESH_MS=5*60*1000;
    const DEFAULT_DIAGNOSIS='توضح الإجراءات المدرجة في هذه الخطة الاحتياجات العلاجية اللازمة للوصول إلى نتيجة مستقرة وظيفيًا وجماليًا، وتشمل — بحسب حالة المريض — الإجراءات العلاجية والتعويضية والتحفظية اللازمة للمحافظة على صحة الأسنان والأنسجة المحيطة.';
    const blankItem=()=>({code:'',service:'',variant:'',customService:'',teeth:[],qty:1,unitPriceBefore:'',unitPriceAfter:'',priceSource:'',beforePriceSource:'',afterPriceSource:'',type:'billable',includedLabel:''});
    const inferProcedureCategory=value=>{
      const code=String(value?.id||value?.code||'').toLowerCase(),name=String(value?.name||value?.service||'');
      if(['examination','cosmetic-filling','post-rct-filling','root-canal','root-canal-retreatment','cleaning-standard','cleaning-gbt','periodontal-treatment','smile-analysis','remove-post','place-post','remove-crown','recement-crown','smile-design'].includes(code))return'initial';
      if(/implant-surgery|extraction|bone-graft|sinus-lift|cbct-scan|implant-uncovering|healing-abutment/.test(code)||/زراع.*جراح|خلع|تطعيم عظمي|رفع الجيب|أشعة مقطعية|كشف الزراعة|دعامة الالتئام/.test(name))return'implant';
      if(/crown|veneer|post|temporary|smile-design|implant-impression|implant-temporary|implant-prosthetic-abutment/.test(code)||/تاج|تركيب|تركيبة|فينير|وتد|طبعة|مسح رقمي|تصميم ابتسامة|دعامة زراعة للتركيب/.test(name))return'prosthetic';
      return'initial';
    };
    const normalizeNationalId=value=>String(value||'').replace(/[٠-٩]/g,digit=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit))).replace(/\D/g,'').slice(0,10);
    const blankPhase=(index,kind='')=>{
      const definition=TREATMENT_PHASES.find(item=>item.kind===kind);
      return{index,kind:definition?.kind||'',title:definition?.title||`المرحلة ${['الأولى','الثانية','الثالثة','الرابعة','الخامسة'][index]||index+1}`,deferred:false,estimatedVisits:'',estimatedDuration:'',items:[blankItem()]};
    };
    const defaultTreatmentPhases=()=>TREATMENT_PHASES.map((phase,index)=>blankPhase(index,phase.kind));
    const defaultState=planNo=>({
      meta:{planNo:planNo||nextPlanNo(),issuedAt:new Date().toISOString(),validityDays:15,copyType:'patient',revision:1,status:'draft',relation:'standalone',parentPlanNo:'',doctorApprovedAt:0,doctorApprovedBy:'',administrationPreparedAt:0,administrationPreparedBy:'',submittedAt:0,patientAcceptedAt:0,patientAcceptedBy:'',approvedAt:0,approvedBy:'',consentMethod:'',consentEvidenceId:'',consentVerifiedAt:0,consentVerifiedBy:'',consentVerificationNote:'',consentPlanRevision:0,consentVersion:0,lastPrintedAt:0,rejectedAt:0,rejectedBy:'',rejectionReason:'',cancelledAt:0,cancelledBy:'',cancellationReason:'',toothNumberingSystem:'fdi'},
      clinic:{nameAr:'عيادات أفضل عناية الاستشارية للأسنان',nameEn:'Best Care Dental Clinics',city:'أبها',address:'',phone:''},
      patient:{fullName:source.name||'',fileNo:source.file||'',nationalId:source.nationalId||'',nationality:'saudi',age:'',mobile:source.phone||''},
      doctor:{name:'',scfhsNo:'',specialty:'طب وإصلاح الأسنان',explainedBy:''},
      clinical:{diagnosis:DEFAULT_DIAGNOSIS,radiographs:'',notes:''},
      phases:defaultTreatmentPhases(),
      alternatives:'',noTreatment:'',risks:'',
      financial:{vatMode:'borne_by_state',vatConfirmed:false,paymentPlan:[]},
      consent:{photoConsent:true,photoConsentRecorded:false,photoConsentDefaultVersion:2,photoConsentAcceptedAt:0,termsVersion:0},
      signatures:{patientSignature:'',signerName:'',doctorName:'',doctorSignedAt:'',witnessName:'',witnessSignedAt:''}
    });
    let state;
    let cachedSharePdf=null,cachedShareImage=null,cachedShareSignature='',html2CanvasLoader=null;
    let preparedShareFile=null,preparedShareFormat='pdf',preparedPreviewUrl='',preparedShareIsFinal=false,preparedConsentUrl='',preparedConsentId='',preparedShareCommunicationRecorded=false,consentLinkPromise=null,consentPollTimer=null;
    const collapsedPhases=new Set();

    function toast(title,message=''){
      const el=document.createElement('div');el.className='toast';
      const strong=document.createElement('strong');strong.textContent=i18n?.exact(title,uiLang)||title;el.appendChild(strong);
      if(message){const div=document.createElement('div');div.textContent=i18n?.exact(message,uiLang)||message;el.appendChild(div)}
      $('toastWrap').appendChild(el);setTimeout(()=>el.remove(),4200);
    }
    function isFinalPlanStatus(status=state?.meta?.status){
      return ['approved','approved_signed'].includes(status);
    }
    function resetShareButtonLabels(){
      const finalPlan=isFinalPlanStatus();
      const awaitingSignature=state?.meta?.status==='submitted';
      const adminDirect=workflowRole()==='admin'&&['draft','rejected'].includes(state?.meta?.status);
      const label=finalPlan?tr('مشاركة الخطة النهائية PDF عبر واتساب','Share final plan PDF via WhatsApp'):awaitingSignature?tr('مشاركة الخطة ثم رابط التوقيع','Share plan then signature link'):adminDirect?tr('حفظ ومشاركة الخطة للتوقيع','Save and share plan for signature'):tr('مشاركة مسودة PDF عبر واتساب','Share draft PDF via WhatsApp');
      $('whatsappPlanBtn').innerHTML=`<span class="whatsapp-draft-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 11.6a8 8 0 0 1-11.8 7L4 20l1.4-4.1A8 8 0 1 1 20 11.6Z"/><path d="M9 8.5c.4 2.6 2 4.2 4.6 4.8l1.2-1.1 2 .7c.1 1.2-.5 2-1.8 2.1-4.4-.2-7.6-3.4-8-7.8.2-1.2 1-1.7 2.1-1.5l.8 1.8Z"/></svg></span><span>${label}</span>`;
      $('whatsappPlanBtn').setAttribute('aria-label',label);
      $('floatingWhatsappLabel').textContent=finalPlan?tr('واتساب الخطة النهائية','Final plan WhatsApp'):awaitingSignature?tr('الخطة ثم التوقيع','Plan then signature'):adminDirect?tr('حفظ ثم توقيع','Save then sign'):tr('واتساب المسودة','Draft WhatsApp');
      $('floatingWhatsappBtn').setAttribute('aria-label',label);
      $('floatingWhatsappBtn').removeAttribute('title');
      const group=document.querySelector('.share-draft-buttons');
      if(group)group.setAttribute('aria-label',label);
    }
    function safeText(value,max=500){return String(value??'').slice(0,max)}
    function nameScore(value){const text=String(value||'').trim();return text?text.split(/\s+/).filter(Boolean).length*100+text.length:0}
    function preferCompleteName(current,candidate){return nameScore(candidate)>nameScore(current)?String(candidate||'').trim():String(current||'').trim()}
    function normalizeWhatsAppPhone(value){
      let digits=String(value||'').replace(/\D/g,'');
      if(digits.startsWith('00'))digits=digits.slice(2);
      if(digits.startsWith('9660'))digits=`966${digits.slice(4)}`;
      else if(/^05\d{8}$/.test(digits))digits=`966${digits.slice(1)}`;
      else if(/^5\d{8}$/.test(digits))digits=`966${digits}`;
      return /^9665\d{8}$/.test(digits)?digits:'';
    }
    function whatsappPlanMessage(finalPlan=isFinalPlanStatus(),includeConsentLink=true){
      const patientName=(state.patient.fullName||'').trim();
      const greeting=patientName?tr(`مرحبًا ${patientName}،`,`Hello ${patientName},`):tr('مرحبًا،','Hello,');
      const planDescription=finalPlan
        ?tr('مرفق لكم الخطة العلاجية المعتمدة والموقعة.','Your approved and signed treatment plan is attached.')
        :state.meta.status==='submitted'
          ?includeConsentLink?tr('مرفق لكم الخطة العلاجية المعدّة وفق توجيهات الفريق المعالج. يرجى مراجعتها ثم فتح رابط التوقيع أدناه لتوثيق موافقتكم.','Your treatment plan, prepared according to the care team’s instructions, is attached. Please review it, then open the signature link below to document your consent.'):tr('مرفق لكم ملف الخطة العلاجية المعدّة وفق توجيهات الفريق المعالج. سيصلكم رابط المراجعة والتوقيع في رسالة واتساب مستقلة.','Your treatment plan file, prepared according to the care team’s instructions, is attached. The review and signature link will arrive in a separate WhatsApp message.')
          :tr('مرفق لكم الخطة العلاجية المقترحة (مسودة للاطلاع).','Your proposed treatment plan is attached as a review draft.');
      const consentLine=includeConsentLink&&!finalPlan&&preparedConsentUrl?`\n\n${tr('رابط مراجعة الخطة والتوقيع:','Treatment plan review and signature link:')}\n${preparedConsentUrl}`:'';
      return `${greeting}\n\n${planDescription}${consentLine}\n\n${tr('مع تمنياتنا لكم بدوام الصحة والعافية،\nعيادات أفضل عناية الاستشارية للأسنان','Wishing you continued health and wellness,\nBest Care Dental Clinics')}`;
    }
    function consentLinkOnlyMessage(){
      const patientName=(state.patient.fullName||'').trim();
      const greeting=patientName?tr(`مرحبًا ${patientName}،`,`Hello ${patientName},`):tr('مرحبًا،','Hello,');
      return `${greeting}\n\n${tr('لإكمال اعتماد خطتكم العلاجية، يرجى فتح الرابط الآمن أدناه لمراجعة الخطة وتوقيعها:','To complete approval of your treatment plan, open the secure link below to review and sign it:')}\n${preparedConsentUrl}\n\n${tr('الرابط خاص بكم ويبقى صالحًا حتى توقيع الخطة أو تحديثها.','This link is private and remains valid until the plan is signed or updated.')}\n\n${tr('مع تمنياتنا لكم بدوام الصحة والعافية،\nعيادات أفضل عناية الاستشارية للأسنان','Wishing you continued health and wellness,\nBest Care Dental Clinics')}`;
    }
    function recordPlanWhatsappCommunication(){
      const eventId=crypto.randomUUID?.()||`plan-whatsapp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      fetch(PATIENT_PROFILE_API,{method:'POST',keepalive:true,headers:{'content-type':'application/json','accept':'application/json'},body:JSON.stringify({eventId,kind:'plan_whatsapp',clinicId,patient:{name:state.patient.fullName,file:state.patient.fileNo,phone:state.patient.mobile,nationalId:state.patient.nationalId},details:{planNo:state.meta.planNo,planStatus:state.meta.status,copyType:preparedShareIsFinal?'final':'doctor_approved',consentId:preparedConsentId||''}})})
        .then(async response=>{if(!response.ok){const data=await response.json().catch(()=>({}));throw new Error(data.error||'تعذر حفظ سجل إرسال الخطة')}})
        .catch(error=>console.warn('Treatment plan communication tracking unavailable',error));
    }
    function recordPreparedShareOnce(){
      if(preparedShareCommunicationRecorded)return;
      preparedShareCommunicationRecorded=true;
      recordPlanWhatsappCommunication();
      markSharedWithPatient();
    }
    /* قرار المالك 2026-12-12: أول طباعة PDF أو مشاركة (واتساب/رابط التوقيع) تُسجَّل مرة واحدة في الخطة (مسار الحفظ القائم نفسه
       بالمراجعة revision/expectedRevision) وتُنسخ لسجل الخطط فيقرأها صف المريض بلا طلبات جديدة ← تختفي «📤 بانتظار الإرسال للمريض». */
    let sharedMarkPromise=null;
    function markSharedWithPatient(){
      if(!state?.meta||Number(state.meta.sharedWithPatientAt||0)>0||sharedMarkPromise)return sharedMarkPromise||Promise.resolve(true);
      state.meta.sharedWithPatientAt=Date.now();
      sharedMarkPromise=(async()=>{try{const saved=await savePlan(true);if(!saved){state.meta.sharedWithPatientAt=0;return false}await syncPlanRegistry(state.meta.status);return true}catch{state.meta.sharedWithPatientAt=0;return false}finally{sharedMarkPromise=null}})();
      return sharedMarkPromise;
    }
    async function refreshAfterRemoteConsent(){
      const remote=await loadRemote();
      if(!remote?.plan||remote.plan.meta?.status!=='approved_signed')return false;
      state=normalizeState(remote.plan);
      hydrateFields();render();
      preparedConsentUrl='';preparedConsentId='';
      clearInterval(consentPollTimer);consentPollTimer=null;
      toast('تم توقيع الخطة','اكتملت موافقة المريض وأصبحت الخطة معتمدة وموقعة وجاهزة للطباعة.');
      return true;
    }
    const CONSENT_POLL_INTERVAL_MS=12000,CONSENT_POLL_WINDOW_MS=15*60*1000;
    let consentPollDeadline=0;
    function stopConsentPolling(){clearInterval(consentPollTimer);consentPollTimer=null}
    function consentPollingWanted(){return Boolean(preparedConsentUrl)&&state.meta.status==='submitted'}
    async function pollConsentStatus(){
      // لا استطلاع في تبويب مخفي، ولا بعد انتهاء نافذة الاستطلاع؛ يُستأنف عند عودة المستخدم للتبويب.
      if(!consentPollingWanted()||document.hidden||Date.now()>consentPollDeadline){stopConsentPolling();return}
      try{
        const token=new URL(preparedConsentUrl).searchParams.get('token')||'';
        if(!token)return;
        const response=await fetch(`${CONSENT_API}?token=${encodeURIComponent(token)}`,{cache:'no-store'});
        const data=await response.json().catch(()=>({}));
        if(response.ok&&data.status==='signed')await refreshAfterRemoteConsent();
      }catch{/* سيعاد الفحص تلقائيًا */}
    }
    function startConsentPolling(){
      stopConsentPolling();
      if(!consentPollingWanted()||document.hidden)return;
      consentPollDeadline=Date.now()+CONSENT_POLL_WINDOW_MS;
      consentPollTimer=setInterval(pollConsentStatus,CONSENT_POLL_INTERVAL_MS);
    }
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){stopConsentPolling();return}
      if(!consentPollingWanted())return;
      startConsentPolling();
      void pollConsentStatus();
    });
    const consentRetryWait=duration=>new Promise(resolve=>setTimeout(resolve,duration));
    async function readConsentApiResponse(response){
      const raw=await response.text().catch(()=>'');
      try{return{data:raw?JSON.parse(raw):{},raw}}catch{return{data:{},raw}}
    }
    function consentLinkRequestError(response,data){
      if(data?.code||data?.errorAr)return new Error(serverErrorText(data,'تعذر إنشاء رابط توقيع المريض.','Could not create the patient signature link.'));
      const message=String(data?.error||'').trim();
      if(message)return new Error(message);
      if(response.status===401)return new Error('انتهت جلسة الدخول. ارجع للداشبورد وسجّل الدخول ثم أعد فتح الخطة.');
      if(response.status===403)return new Error('إنشاء رابط توقيع المريض متاح من واجهة الإدارة فقط.');
      if(response.status===404)return new Error('لم تُعثر خدمة التوقيع على النسخة المحفوظة من هذه الخطة. احفظ الخطة ثم أعد المحاولة.');
      if(response.status===409)return new Error('تغيّرت حالة الخطة. حدّث الصفحة ثم أنشئ رابط التوقيع من النسخة الأحدث.');
      if(response.status>=500)return new Error('خدمة رابط التوقيع غير متاحة مؤقتًا. لم يتم إرسال رابط؛ أعد المحاولة بعد لحظات.');
      return new Error('تعذر إنشاء رابط توقيع المريض. حدّث الصفحة ثم أعد المحاولة.');
    }
    async function ensureConsentLink(){
      if(state.meta.status!=='submitted')return'';
      if(workflowRole()!=='admin')throw new Error('يجب فتح الخطة من واجهة الإدارة لمشاركتها وإنشاء رابط توقيع المريض.');
      {const gate=planGate();if(gate.signBlocked){const error=new Error(gate.reason);error.retryable=false;throw error}}
      if(preparedConsentUrl)return preparedConsentUrl;
      if(consentLinkPromise)return consentLinkPromise;
      consentLinkPromise=(async()=>{
        let lastError=new Error('تعذر إنشاء رابط توقيع المريض.');
        for(let attempt=0;attempt<3;attempt+=1){
          const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
          try{
            const response=await fetch(CONSENT_API,{
              method:'POST',credentials:'include',cache:'no-store',signal:controller.signal,
              headers:{'content-type':'application/json',accept:'application/json'},
              body:JSON.stringify({action:'create',clinicId,date:appointmentDate,patientId,planNo:state.meta.planNo})
            });
            const {data}=await readConsentApiResponse(response);
            if(response.ok&&data.url){
              const consentUrl=new URL(String(data.url),location.href);consentUrl.searchParams.set('planLang',uiLang);preparedConsentUrl=consentUrl.toString();preparedConsentId=String(data.consentId||'');
              startConsentPolling();
              void markSharedWithPatient();
              return preparedConsentUrl;
            }
            lastError=consentLinkRequestError(response,data);
            if(applyServerRejection(data))render();
            if(response.status<500&&response.status!==408&&response.status!==429){lastError.retryable=false;throw lastError}
          }catch(error){
            if(error?.retryable===false)throw error;
            if(error?.name==='AbortError')lastError=new Error('استغرقت خدمة رابط التوقيع وقتًا طويلًا. تحقق من الاتصال ثم أعد المحاولة.');
            else if(error instanceof TypeError)lastError=new Error('تعذر الاتصال بخدمة رابط التوقيع. تحقق من الإنترنت ثم أعد المحاولة.');
            else if(error instanceof Error)lastError=error;
          }finally{clearTimeout(timer)}
          if(attempt<2)await consentRetryWait(600*(attempt+1));
        }
        throw lastError;
      })();
      try{return await consentLinkPromise}finally{consentLinkPromise=null}
    }
    function toCents(value){if(value===''||value===null||value===undefined)return null;const n=Number(value);return Number.isFinite(n)?Math.round(n*100):null}
    function formatMoney(cents){return cents===null||cents===undefined?'—':`${moneyFormatter.format(cents/100)} ${uiLang==='en'?'SAR':'ر.س'}`}
    function sourceFromLocal(){
      try{
        const saved=JSON.parse(localStorage.getItem(SOURCE_KEY)||'{}')||{};
        if(saved.__bestcareSource===1){
          if(Date.now()>Number(saved.expiresAt||0)){localStorage.removeItem(SOURCE_KEY);return{}}
          return saved.source&&typeof saved.source==='object'?saved.source:{};
        }
        return saved;
      }catch{return{}}
    }
    function persistLocalPlan(){
      localStorage.setItem(LOCAL_KEY,JSON.stringify({
        __bestcareDraft:1,
        expiresAt:Date.now()+LOCAL_DRAFT_TTL_MS,
        state
      }));
    }
    function clearLocalPlanCache(){
      localStorage.removeItem(LOCAL_KEY);
      localStorage.removeItem(SOURCE_KEY);
    }
    function normalizeState(input){
      const next=input&&typeof input==='object'?input:{},fallback=defaultState(next.meta?.planNo||'');
      const normalized={
        ...fallback,...next,
        meta:{...fallback.meta,...(next.meta||{})},
        clinic:{...fallback.clinic,...(next.clinic||{})},
        patient:{...fallback.patient,...(next.patient||{})},
        doctor:{...fallback.doctor,...(next.doctor||{})},
        clinical:{...fallback.clinical,...(next.clinical||{})},
        financial:{...fallback.financial,...(next.financial||{})},
        consent:{...fallback.consent,...(next.consent||{})},
        signatures:{...fallback.signatures,...(next.signatures||{})},
        phases:(Array.isArray(next.phases)&&next.phases.length?next.phases:defaultTreatmentPhases()).map((phase,index)=>({
          ...blankPhase(index),...phase,index,
          items:(Array.isArray(phase.items)&&phase.items.length?phase.items:[blankItem()]).map(item=>({...blankItem(),...item,teeth:Array.isArray(item.teeth)?item.teeth.map(String):[]}))
        }))
      };
      const consentLocked=Boolean(Number(normalized.meta.patientAcceptedAt||0))||['patient_accepted','approved','approved_signed','cancelled'].includes(normalized.meta.status);
      if(!consentLocked&&Number(next.consent?.photoConsentDefaultVersion||0)<2){
        normalized.consent.photoConsent=true;
        normalized.consent.photoConsentDefaultVersion=2;
      }
      normalized.consent.photoConsentRecorded=next.consent?.photoConsentRecorded===true||(Number(next.consent?.termsVersion||0)>=2&&Number(normalized.meta.patientAcceptedAt||0)>0);
      return normalized;
    }
    function applyPaymentSourceToNewPlan(previous=null){
      // الملحق يحمل فقط ما هو خارج الخطة المعتمدة السابقة؛ ما سُعّر من الخطة أو وُجد فيها بنفس السن لا يُعاد توقيعه
      const covered=item=>{
        if(!previous)return false;
        if(item?.priceSource==='plan')return true;
        const teeth=(Array.isArray(item?.teeth)?item.teeth:[]).map(String);
        return previous.phases.some(phase=>phase.items.some(old=>old.code&&old.code===item?.code&&(!teeth.length||!old.teeth.length||teeth.some(tooth=>old.teeth.includes(tooth)))));
      };
      const items=Array.isArray(source?.paymentItems)?source.paymentItems.filter(item=>String(item?.name||'').trim()&&!covered(item)):[];if(!items.length)return;
      state.phases=defaultTreatmentPhases();
      state.phases.forEach(phase=>{phase.items=[]});
      items.forEach(item=>{
        const catalog=procedureCatalog.find(option=>option.id===item.code)||procedureCatalog.find(option=>option.name===item.name),free=Boolean(item.free);
        const stored=item.unitPrice!==''&&item.unitPrice!==undefined&&item.unitPrice!==null&&Number.isFinite(Number(item.unitPrice)),before=free?0:(item.beforePrice??(stored?Number(item.unitPrice):catalog?.beforePrice??'')),after=free?0:(item.afterPrice??(stored?Number(item.unitPrice):catalog?.afterPrice??''));
        const planItem={...blankItem(),code:String(item.code||'other'),service:String(item.name||''),customService:item.code==='other'?String(item.name||''):'',teeth:(Array.isArray(item.teeth)?item.teeth:[]).map(String).filter(tooth=>/^[1-4][1-8]$/.test(tooth)).slice(0,32),qty:Math.max(1,Math.min(99,Number(item.quantity||1))),unitPriceBefore:before,unitPriceAfter:after,beforePriceSource:before!==''?'catalog':'',afterPriceSource:after!==''?'catalog':'',priceSource:after!==''?'catalog':'',type:free?'included':'billable',includedLabel:free?'مجاني ضمن أمر الدفع':''};
        const category=catalog?.category&&catalog.category!=='all'?catalog.category:inferProcedureCategory({...item,id:item.code,name:item.name});
        (state.phases.find(phase=>phase.kind===category)||state.phases[0]).items.push(planItem);
      });
      state.phases.forEach(phase=>{if(!phase.items.length)phase.items=[blankItem()]});
      state.clinical.notes='أُنشئت من الإجراءات المحددة في أمر الدفع.';
      // Price completeness does not prove the patient's tax treatment. Keep this
      // unchecked until an authorised user explicitly confirms it.
      state.financial.vatConfirmed=false;
    }
    function startRequestedNewPlan(previousPlan){
      const previous=previousPlan&&typeof previousPlan==='object'?normalizeState(previousPlan):null;
      const previousPlanNo=String(previous?.meta?.planNo||'');
      state=normalizeState(null);
      if(previous){
        state.clinic={...state.clinic,...previous.clinic};
        state.patient={...state.patient,...previous.patient};
        state.doctor={...state.doctor,...previous.doctor};
      }
      state.patient.fullName=preferCompleteName(state.patient.fullName,source.name);
      if(source.file)state.patient.fileNo=source.file;
      if(source.phone)state.patient.mobile=source.phone;
      if(source.nationalId)state.patient.nationalId=source.nationalId;
      state.meta.relation=previousPlanNo?'addendum':'standalone';
      state.meta.parentPlanNo=previousPlanNo;
      state.meta.issuedAt=source.date&&source.start?new Date(`${source.date}T${source.start}:00+03:00`).toISOString():new Date().toISOString();
      if(Array.isArray(source.paymentItems)&&source.paymentItems.length){
        state.meta.sourceType='payment_order';
        state.meta.sourcePaymentRequestedAt=Number(source.paymentRequestedAt||0);
      }
      applyPaymentSourceToNewPlan(previous);
    }
    async function verifyAuth(){
      const setLocked=locked=>{
        const app=document.querySelector('main.app');
        const actions=$('floatingPlanActions');
        [app,actions].forEach(element=>{
          if(!element)return;
          element.toggleAttribute('inert',locked);
          element.setAttribute('aria-hidden',locked?'true':'false');
        });
        $('authGate')?.setAttribute('aria-hidden',locked?'false':'true');
      };
      try{
        const response=await fetch('/api/auth?action=session',{credentials:'include',cache:'no-store'});
        if(!response.ok)throw new Error();
        const data=await response.json();
        if(!data.authenticated)throw new Error();
        currentUser=data.user||{role:viewMode};
        const assignedClinic=/^clinic-(?:[1-9]|1[0-5])$/.test(String(currentUser?.clinicId||''))?String(currentUser.clinicId):'clinic-1';
        if(currentUser?.role==='clinic'&&(viewMode!=='clinic'||clinicId!==assignedClinic)){
          const next=new URL(location.href);
          next.searchParams.set('view','clinic');
          next.searchParams.set('clinic',assignedClinic);
          location.replace(next.href);
          return false;
        }
        document.body.classList.remove('auth-checking','auth-locked');
        setLocked(false);
        return true;
      }catch{
        document.body.classList.remove('auth-checking');
        document.body.classList.add('auth-locked');
        setLocked(true);
        return false;
      }
    }
    async function loadRemote(){
      if(!patientId||!appointmentDate)return null;
      try{
        const identityParams=new URLSearchParams({
          patientId,
          date:appointmentDate,
          clinic:clinicId
        });
        if(requestedPlanNo)identityParams.set('planNo',requestedPlanNo);
        if(source?.file)identityParams.set('fileNo',source.file);
        if(source?.phone)identityParams.set('mobile',source.phone);
        if(source?.nationalId)identityParams.set('nationalId',source.nationalId);
        const url=`${PLAN_API}?${identityParams.toString()}`;
        const response=await fetch(url,{credentials:'include',cache:'no-store'});
        if(!response.ok)return null;
        const data=await response.json();
        if(data.exists&&!data.carriedForward)rememberPlanSource(data);
        return data.exists?{plan:data.plan,carriedForward:Boolean(data.carriedForward),revision:Number(data.revision||0)}:null;
      }catch{return null}
    }
    async function loadProcedureCatalog(rerender=false,force=false){
      if(procedureCatalogLoading)return false;
      if(!force&&procedureCatalogFetchedAt&&Date.now()-procedureCatalogFetchedAt<PROCEDURE_CATALOG_REFRESH_MS)return false;
      procedureCatalogLoading=true;
      try{
        const response=await fetch(`/api/treatment-catalog?clinic=${encodeURIComponent(clinicId)}`,{credentials:'include',cache:'no-store'});
        if(!response.ok)return false;
        const data=await response.json(),remoteItems=Array.isArray(data.items)&&data.items.length?data.items:[];
        const remoteIds=new Set(remoteItems.map(item=>String(item?.id||'')));
        const items=remoteItems.length?[...remoteItems,...DEFAULT_PROCEDURES.filter(item=>!remoteIds.has(item.id))]:DEFAULT_PROCEDURES;
        procedureCatalogFetchedAt=Date.now();
        const changed=JSON.stringify(items)!==JSON.stringify(procedureCatalog);
        procedureCatalog=items.map(item=>({
          id:safeText(item.id,50),name:safeText(item.name,120),
          category:['initial','implant','prosthetic','all'].includes(item.category)?item.category:inferProcedureCategory(item),
          beforePrice:item.beforePrice===''?'':Number(item.beforePrice),
          afterPrice:(item.afterPrice??item.price)===''?'':Number(item.afterPrice??item.price)
        })).filter(item=>item.id&&item.name);
        let planChanged=false;
        if(state){
          state.phases.forEach(phase=>phase.items.forEach(item=>{
            let entry=procedureCatalog.find(option=>option.id===item.code);
            if(!entry&&item.service)entry=procedureCatalog.find(option=>option.name===item.service);
            if(!entry)return;
            if(item.code!==entry.id){item.code=entry.id;planChanged=true}
            if(item.service!==entry.name){item.service=entry.name;planChanged=true}
            if(!['approved','approved_signed'].includes(state.meta.status)){
              const beforeManual=item.beforePriceSource==='manual';
              const afterManual=item.afterPriceSource==='manual'||item.priceSource==='manual';
              if(!beforeManual&&entry.beforePrice!==''){
                if(item.unitPriceBefore!==entry.beforePrice){item.unitPriceBefore=entry.beforePrice;planChanged=true}
                if(item.beforePriceSource!=='catalog'){item.beforePriceSource='catalog';planChanged=true}
              }else if(!beforeManual&&item.unitPriceBefore!==''){item.beforePriceSource='manual';planChanged=true}
              if(!afterManual&&entry.afterPrice!==''){
                if(item.unitPriceAfter!==entry.afterPrice){item.unitPriceAfter=entry.afterPrice;planChanged=true}
                if(item.afterPriceSource!=='catalog'){item.afterPriceSource='catalog';planChanged=true}
              }else if(!afterManual&&item.unitPriceAfter!==''){item.afterPriceSource='manual';planChanged=true}
            }
          }));
        }
        if(changed&&rerender&&state){render();if(planChanged){hasUnsyncedChanges=true;persistLocalPlan();await savePlan(true)}}
        return changed;
      }catch{return false}
      finally{procedureCatalogLoading=false}
    }
    function loadLocalPlan(){
      try{
        const saved=JSON.parse(localStorage.getItem(LOCAL_KEY)||'null');
        if(!saved)return null;
        if(saved.__bestcareDraft===1){
          if(Date.now()>Number(saved.expiresAt||0)){localStorage.removeItem(LOCAL_KEY);return null}
          return saved.state&&typeof saved.state==='object'?saved.state:null;
        }
        localStorage.setItem(LOCAL_KEY,JSON.stringify({__bestcareDraft:1,expiresAt:Date.now()+LOCAL_DRAFT_TTL_MS,state:saved}));
        return saved;
      }catch{
        localStorage.removeItem(LOCAL_KEY);
        return null;
      }
    }
    function collectHeaderFields(){
      state.patient.fullName=$('patientName').value.trim();
      state.patient.fileNo=$('patientFile').value.trim();
      state.patient.nationalId=normalizeNationalId($('patientNationalId').value);
      $('patientNationalId').value=state.patient.nationalId;
      state.patient.mobile=$('patientMobile').value.replace(/[^\d+]/g,'').slice(0,16);
      state.meta.issuedAt=$('visitDate').value?new Date($('visitDate').value).toISOString():state.meta.issuedAt;
      state.clinical.diagnosis=DEFAULT_DIAGNOSIS;
      state.clinical.radiographs=$('radiographs').value.trim();
      state.financial.vatMode=$('vatMode').value;
      state.financial.vatConfirmed=$('vatConfirmed').checked;
      state.consent.photoConsent=$('photoConsent').checked;
      state.consent.photoConsentDefaultVersion=2;
      state.signatures.signerName=$('signerName').value.trim()||state.patient.fullName;
      if(!$('signerName').value.trim())$('signerName').value=state.signatures.signerName;
    }
    function hydrateFields(){
      $('patientName').value=state.patient.fullName||'';
      $('patientFile').value=state.patient.fileNo||'';
      $('patientNationalId').value=normalizeNationalId(state.patient.nationalId);
      $('patientMobile').value=state.patient.mobile||'';
      $('visitDate').value=state.meta.issuedAt?new Date(new Date(state.meta.issuedAt)-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16):nowLocal();
      state.clinical.diagnosis=DEFAULT_DIAGNOSIS;
      $('radiographs').value=Array.isArray(state.clinical.radiographs)?state.clinical.radiographs.join('، '):(state.clinical.radiographs||'');
      $('vatMode').value=state.financial.vatMode==='auto'?'borne_by_state':(state.financial.vatMode||'unconfirmed');
      $('vatConfirmed').checked=Boolean(state.financial.vatConfirmed);
      $('vatControl').classList.toggle('confirmed',$('vatConfirmed').checked);
      $('photoConsent').checked=Boolean(state.consent.photoConsent);
      state.signatures.signerName=(state.signatures.signerName||'').trim()||state.patient.fullName||'';
      $('signerName').value=state.signatures.signerName;
      renderStoredPatientSignature();
    }
    function renderStoredPatientSignature(){
      const canvas=$('patientSignature'),wrap=$('signatureCanvasWrap'),toggle=$('digitalSignToggle'),line=$('paperSignatureLine'),notice=$('storedSignatureNotice');
      if(!canvas||!wrap||!toggle||!line)return;
      const signature=String(state?.signatures?.patientSignature||'');
      const hasStoredSignature=signature.startsWith('data:image/png;base64,');
      const verifiedPatientLink=hasStoredSignature&&state?.meta?.status==='approved_signed'&&state?.meta?.consentMethod==='patient_link'&&Boolean(state?.meta?.consentEvidenceId);
      const verifiedByAdministration=state?.meta?.status==='approved_signed'&&state?.meta?.consentMethod==='admin_verified'&&Boolean(state?.meta?.consentEvidenceId)&&Number(state?.meta?.consentVerifiedAt||0)>0;
      if(hasStoredSignature){toggle.checked=true;wrap.classList.add('active','has-stored-signature');line.style.display='none'}
      else{wrap.classList.remove('has-stored-signature');if(!toggle.checked||verifiedByAdministration)wrap.classList.remove('active');line.style.display=toggle.checked&&!verifiedByAdministration?'none':'block'}
      toggle.disabled=verifiedPatientLink||verifiedByAdministration;
      $('clearSignatureBtn').disabled=verifiedPatientLink||verifiedByAdministration;
      $('fixSignatureBtn').disabled=verifiedPatientLink||verifiedByAdministration;
      $('signerName').readOnly=verifiedPatientLink||verifiedByAdministration;
      if(notice){notice.hidden=!hasStoredSignature&&!verifiedByAdministration;notice.textContent=verifiedPatientLink?'✓ توقيع المريض محفوظ وموثق من رابط التوقيع':verifiedByAdministration?`✓ أكدت الإدارة معاينة توقيع ${state.signatures.signerName||state.patient.fullName||'المريض'} — ${state.meta.consentVerificationNote||'تم التحقق من التوقيع الخارجي'}`:'✓ يوجد توقيع محفوظ داخل الخطة'}
      canvas.setAttribute('aria-label',verifiedPatientLink?tr('توقيع المريض المحفوظ والموثق','Saved and verified patient signature'):verifiedByAdministration?tr('توقيع خارجي عاينته الإدارة','Externally signed copy verified by administration'):tr('لوحة توقيع المريض','Patient signature pad'));
      if(!hasStoredSignature){
        if(renderedSignatureValue){canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);renderedSignatureValue=''}
        signatureFixed=false;
        return;
      }
      if(renderedSignatureValue===signature)return;
      const sequence=++signatureRenderSequence,image=new Image();
      image.onload=()=>{
        if(sequence!==signatureRenderSequence||String(state?.signatures?.patientSignature||'')!==signature)return;
        const context=canvas.getContext('2d');context.clearRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);
        renderedSignatureValue=signature;signatureFixed=true;
      };
      image.onerror=()=>{if(sequence===signatureRenderSequence){renderedSignatureValue='';signatureFixed=false;toast('تعذر عرض التوقيع المحفوظ','أعد تحميل الخطة؛ لن يتم مسح التوقيع من السجل.')}};
      image.src=signature;
    }
    function planDates(){
      const issued=new Date(state.meta.issuedAt||Date.now());
      const valid=new Date(issued);valid.setDate(valid.getDate()+Number(state.meta.validityDays||15));
      return{issued,valid};
    }
    function renderDocMeta(){
      const {issued,valid}=planDates();
      const finalStatus=['approved','approved_signed'].includes(state.meta.status);
      const patientAcceptedDate=Number(state.meta.patientAcceptedAt||0);
      const clinicApprovalDate=Number(state.meta.approvedAt||0)||(finalStatus?Number(state.meta.lastPrintedAt||0)||Date.now():0);
      $('planNoText').textContent=state.meta.planNo;
      $('revisionText').textContent=String(state.meta.revision||1);
      $('issuedDateText').textContent=formatPlanIssueDate(issued);
      $('printedAtText').textContent=state.meta.lastPrintedAt?formatDateTime(new Date(Number(state.meta.lastPrintedAt))):'—';
      $('validityText').textContent=tr(`هذا العرض ساري حتى ${formatDate(valid)} — ${state.meta.validityDays||15} يومًا من تاريخ الإصدار.`,`This estimate is valid until ${formatDate(valid)} — ${state.meta.validityDays||15} days from the issue date.`);
      $('heroValidity').textContent=tr(`${state.meta.validityDays||15} يومًا`,`${state.meta.validityDays||15} days`);
      const expired=valid.getTime()<Date.now();
      $('validityText').textContent=expired?tr(`انتهت صلاحية هذا العرض بتاريخ ${formatDate(valid)} — يلزم إعادة التسعير.`,`This estimate expired on ${formatDate(valid)} — repricing is required.`):$('validityText').textContent;
      $('heroPatient').textContent=state.patient.fullName||tr('مريض جديد','New patient');
      $('patientSignatureDate').textContent=signatureDateText(patientAcceptedDate);
      $('clinicApprovalDate').textContent=signatureDateText(clinicApprovalDate);
      renderDocCode();
    }
    function renderDocCode(){
      const target=$('docCode');if(!target)return;
      const text=`${state.meta.planNo}|${state.patient.fileNo||''}|${state.meta.issuedAt}`;
      let hash=2166136261;for(const ch of text){hash^=ch.charCodeAt(0);hash=Math.imul(hash,16777619)}
      const bits=[];for(let i=0;i<49;i++){hash=Math.imul(hash^i,2246822519);bits.push((hash>>>i%24)&1)}
      const finder=(r,c)=>((r<2&&c<2)||(r<2&&c>4)||(r>4&&c<2));
      target.innerHTML=bits.map((bit,i)=>`<i class="${bit||finder(Math.floor(i/7),i%7)?'on':''}"></i>`).join('');
    }
    function itemTotals(item){
      const before=item.type==='included'?0:toCents(item.unitPriceBefore),after=item.type==='included'?0:toCents(item.unitPriceAfter),qty=Math.max(1,Number(item.qty||1));
      return{known:before!==null||after!==null,before:before===null?null:before*qty,after:after===null?null:after*qty};
    }
    function totals(){
      let before=0,after=0,hasBefore=false,hasAfter=false;
      state.phases.forEach(phase=>phase.items.forEach(item=>{const t=itemTotals(item);if(t.before!==null){before+=t.before;hasBefore=true}if(t.after!==null){after+=t.after;hasAfter=true}}));
      const known=hasBefore||hasAfter;
      const mode=state.financial.vatMode==='auto'?'borne_by_state':(state.financial.vatMode||'unconfirmed');
      const vat=known&&mode==='standard_15'?Math.round(after*.15):known?0:null;
      return{known,before:hasBefore?before:null,after:hasAfter?after:null,saving:hasBefore&&hasAfter?before-after:null,vat,net:hasAfter&&vat!==null?after+vat:null,mode};
    }
    function renderFinancials(){
      const total=totals();
      $('grandBefore').textContent=formatMoney(total.before);
      $('discountSaving').textContent=formatMoney(total.saving);
      $('grandAfter').textContent=formatMoney(total.after);
      $('vatAmount').textContent=formatMoney(total.vat);
      $('netPayable').textContent=formatMoney(total.net);
      $('vatLabel').textContent=total.mode==='standard_15'?tr('ضريبة القيمة المضافة 15%','VAT 15%'):total.mode==='exempt'?tr('ضريبة القيمة المضافة: معفى','VAT: exempt'):total.mode==='borne_by_state'?tr('ضريبة القيمة المضافة: تتحمّلها الدولة عن المواطن','VAT: covered by the state for eligible citizens'):tr('معالجة الضريبة: لم يتم تحديدها بعد','VAT treatment: not yet confirmed');
    }
    function phaseTotals(phase){
      let before=0,after=0,hasBefore=false,hasAfter=false;
      phase.items.forEach(item=>{const t=itemTotals(item);if(t.before!==null){before+=t.before;hasBefore=true}if(t.after!==null){after+=t.after;hasAfter=true}});
      return{before:hasBefore?before:null,after:hasAfter?after:null};
    }
    /* المنجز والمتبقي: يُحسب من زيارات «مكتمل» المسجلة برقم الملف بعد تاريخ الخطة (قراءة فقط، لا يغيّر الخطة الموقعة) */
    let planProgress={key:'',loading:false,loaded:false,error:false,visits:[]};
    function planProgressDate(){const value=Date.parse(state?.meta?.issuedAt||'');return Number.isFinite(value)?new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Riyadh'}).format(new Date(value)):''}
    async function loadPlanProgress(){
      const file=String(state?.patient?.fileNo||'').trim();if(!file||/^0+$/.test(file)||!['submitted','patient_accepted','approved','approved_signed'].includes(state?.meta?.status))return;
      const key=`${clinicId}|${file}|${state.meta.planNo}`;if(planProgress.key===key&&(planProgress.loading||planProgress.loaded))return;
      planProgress={key,loading:true,loaded:false,error:false,visits:[]};
      try{
        const response=await fetch(`${PATIENT_PROFILE_API}?${new URLSearchParams({type:'file',value:file,clinic:clinicId}).toString()}`,{credentials:'include',cache:'no-store'});
        const data=await response.json().catch(()=>null);if(!response.ok||!data||!Array.isArray(data.appointments))throw new Error('profile');
        const since=planProgressDate();
        planProgress.visits=(Array.isArray(data.appointments)?data.appointments:[]).filter(item=>item.status==='done'&&(!since||String(item.date||'')>=since)).map(item=>({date:String(item.date||''),items:(Array.isArray(item.paymentItems)?item.paymentItems:[]).map(entry=>({code:String(entry.code||''),quantity:Number(entry.quantity||1),teeth:Array.isArray(entry.teeth)?entry.teeth.map(String):[]}))}));
        planProgress.loaded=true;
      }catch{planProgress.error=true}
      planProgress.loading=false;if(planProgress.key===key){renderPhases();renderPlanProgress()}
    }
    function itemProgress(item){
      if(!planProgress.loaded||!item?.code||item.code==='other')return null;
      const teeth=(Array.isArray(item.teeth)?item.teeth:[]).map(String);
      if(teeth.length){const done=teeth.filter(tooth=>planProgress.visits.some(visit=>visit.items.some(entry=>entry.code===item.code&&entry.teeth.includes(tooth))));return{done:done.length,total:teeth.length,doneTeeth:done}}
      // بنود بلا أسنان وبنفس الرمز في أكثر من مرحلة: تُوزَّع الزيارات عليها بالترتيب ولا تُحسب الزيارة لكل بند
      let pool=planProgress.visits.reduce((sum,visit)=>sum+visit.items.filter(entry=>entry.code===item.code).reduce((a,entry)=>a+Math.max(1,entry.quantity),0),0);
      for(const other of state.phases.flatMap(phase=>phase.items).filter(entry=>entry.code===item.code&&!(entry.teeth||[]).length)){
        const total=Math.max(1,Number(other.qty||1)),done=Math.min(total,pool);pool-=done;
        if(other===item)return{done,total,doneTeeth:[]};
      }
      return{done:0,total:Math.max(1,Number(item.qty||1)),doneTeeth:[]};
    }
    function progressChip(item){
      const progress=itemProgress(item);if(!progress)return'';
      const complete=progress.done>=progress.total,label=complete?tr('✓ منجز','✓ Done'):progress.done?tr(`أُنجز ${progress.done} من ${progress.total}`,`${progress.done} of ${progress.total} done`):tr('متبقٍ','Remaining');
      return`<br><span class="plan-progress-chip ${complete?'is-done':progress.done?'is-partial':'is-left'}" title="${escapeAttr(progress.doneTeeth.length?tr(`المنجز: ${progress.doneTeeth.join('، ')}`,`Done: ${progress.doneTeeth.join(', ')}`):'')}">${label}</span>`;
    }
    /* بعد اعتماد الخطة: التركيبات المعملية في الخطة تظهر مع زر يفتح حالة معمل مُعبّأة (المعمل يختاره الموظف) */
    const LAB_WORK={'ceramic-crown':'تركيب تاج','implant-crown':'تركيبة زراعة','ceramic-veneer':'فينير','temporary':'تركيبة مؤقتة','implant-temporary':'تركيبة مؤقتة','whitening-trays':'قوالب تبييض','removable-denture':'other','night-guard':'other'};
    function renderLabFollowUp(){
      let box=$('planLabFollowUp');
      const ready=['approved','approved_signed'].includes(state?.meta?.status)&&workflowRole()==='admin';
      const items=ready?state.phases.flatMap(phase=>phase.items).filter(item=>LAB_WORK[item.code]&&!item.pendingConfirmation):[];
      if(!items.length){if(box)box.hidden=true;return}
      if(!box){box=document.createElement('section');box.id='planLabFollowUp';box.className='plan-progress-box no-print';($('paper')||$('phasesContainer')).before(box)}
      box.hidden=false;
      const link=item=>{const teeth=(item.teeth||[]).map(String);const q=new URLSearchParams({clinic:clinicId,create:'1',file:String(state.patient.fileNo||''),work:LAB_WORK[item.code],units:String(Math.max(1,teeth.length||Number(item.qty||1))),teeth:teeth.join(','),plan:String(state.meta.planNo||'')});return`./lab.html?${q.toString()}`};
      box.innerHTML=`<div><strong>${tr('تركيبات تحتاج حالة معمل','Prosthetics that need a lab case')}</strong><small>${tr('اختر المعمل واحفظ الحالة من صفحة المعمل؛ النظام يمنع تكرار حالة نشطة لنفس الإجراء.','Choose the lab and save the case on the lab page; an active duplicate is blocked.')}</small></div><span></span>${items.map(item=>`<a class="row-action" style="grid-column:1/-1;justify-self:start" href="${escapeAttr(link(item))}" target="_blank" rel="noopener">${escapeHtml(item.service||item.code)}${(item.teeth||[]).length?` · ${tr('سن','Tooth')} ${escapeHtml(item.teeth.join('، '))}`:''} — ${tr('فتح حالة معمل','Open lab case')}</a>`).join('')}`;
    }
    function renderPlanProgress(){
      let box=$('planProgressBox');
      if(!box){box=document.createElement('section');box.id='planProgressBox';box.className='plan-progress-box no-print';($('paper')||$('phasesContainer')).before(box)}
      if(!planProgress.key){box.hidden=true;return}
      box.hidden=false;
      if(planProgress.loading){box.innerHTML=`<strong>${tr('المنجز والمتبقي','Done and remaining')}</strong><small>${tr('جارٍ حساب المنجز من الزيارات المكتملة…','Counting completed visits…')}</small>`;return}
      if(planProgress.error){box.innerHTML=`<strong>${tr('المنجز والمتبقي','Done and remaining')}</strong><small>${tr('تعذر تحميل الزيارات المكتملة — تُعرض الخطة دون حالة الإنجاز.','Could not load completed visits — the plan is shown without progress.')}</small>`;return}
      const items=state.phases.flatMap(phase=>phase.items).filter(item=>item.code&&item.code!=='other');
      const totals=items.map(itemProgress).filter(Boolean).reduce((sum,p)=>({done:sum.done+p.done,total:sum.total+p.total}),{done:0,total:0});
      const pct=totals.total?Math.round(totals.done/totals.total*100):0;
      box.innerHTML=`<div><strong>${tr('المنجز والمتبقي','Done and remaining')}</strong><small>${tr(`من زيارات «مكتمل» منذ ${planProgressDate()||'تاريخ الخطة'}`,`From completed visits since ${planProgressDate()||'the plan date'}`)}</small></div><b>${tr(`أُنجز ${totals.done} من ${totals.total}`,`${totals.done} of ${totals.total} done`)}</b><span class="plan-progress-bar"><span style="width:${pct}%"></span></span>`;
    }
    // الأسنان ونطاق الفك تحت كل إجراء — للعرض فقط (QA2 #19)
    const JAW_SCOPE_TEXT={UPPER:['الفك العلوي','Upper arch'],LOWER:['الفك السفلي','Lower arch'],FULL:['كامل الفم','Full mouth']};
    function itemTeethText(item){
      const teeth=(Array.isArray(item?.teeth)?item.teeth:[]).map(String).filter(Boolean);
      const scopes=(Array.isArray(item?.scopes)?item.scopes:[]).filter(scope=>JAW_SCOPE_TEXT[scope]).map(scope=>JAW_SCOPE_TEXT[scope][uiLang==='en'?1:0]);
      const parts=[];
      if(teeth.length)parts.push(uiLang==='en'?`${teeth.length>1?'Teeth':'Tooth'} ${teeth.map(tooth=>`#${tooth}`).join(', ')}`:`${teeth.length>1?'الأسنان':'السن'} ${teeth.join('، ')}`);
      if(scopes.length)parts.push(scopes.join(uiLang==='en'?', ':'، '));
      return parts.join(' · ');
    }
    // اعتماد الإدارة وتأكيد موافقة المريض للخطة المولّدة من الخطة السريعة (QA2، قرار المالك)
    const ADMIN_APPROVAL_API='/api/treatment-plan-admin-approval';
    function patientConsentConfirmed(meta=state?.meta||{}){return meta.status==='approved_signed'&&['patient_link','in_clinic','admin_verified'].includes(meta.consentMethod)&&Boolean(meta.consentEvidenceId)&&Number(meta.patientAcceptedAt||0)>0}
    /* QA4: حالة الخطة السريعة المصدر كما يرويها الخادم (رد الخطة أو meta أو رمز رفض). لا تُحفظ مع الخطة؛ للعرض وقفل التوقيع فقط */
    let planSourceInfo={planNo:'',sourceDeleted:false,sourceQuickPlanStatus:''};
    function rememberPlanSource(data){
      if(!data||typeof data!=='object')return;
      const meta=data.plan?.meta||{},status=String(data.sourceQuickPlanStatus||meta.sourceQuickPlanStatus||'').slice(0,30);
      planSourceInfo={planNo:String(meta.planNo||''),sourceDeleted:data.sourceDeleted===true||meta.sourceDeleted===true||status==='deleted',sourceQuickPlanStatus:status};
    }
    /* قرار المالك 2026-12-12 (تبسيط المسار): الممرضة ترسل ← الإدارة تعتمد وتشارك ← «مكتمل». لا خطوة للطبيب.
       الشرط نفسه في الخادم والواجهة: costed-approval-rule.js (BestCareCostedApproval). خطة قديمة من خطة سريعة بلا الحقل = بانتظار.
       توقيع المريض ورابط التوقيع اختياريان ويُفعَّلان بعد اعتماد الإدارة فقط، ولا يُفعَّلان بعد حذف المصدر. */
    const approvalRule=()=>globalThis.BestCareCostedApproval;
    function planGate(meta=state?.meta||{}){
      const own=!planSourceInfo.planNo||planSourceInfo.planNo===String(meta.planNo||'');
      const quickStatus=String(meta.sourceQuickPlanStatus||(own?planSourceInfo.sourceQuickPlanStatus:'')||'');
      const deleted=meta.sourceDeleted===true||quickStatus==='deleted'||(own&&planSourceInfo.sourceDeleted===true);
      const rule=approvalRule(),tracked=Boolean(rule&&rule.fromQuickPlan(meta));
      const adminDone=tracked&&rule.adminApproved(meta),approval=tracked?(adminDone?'approved':'pending'):'';
      const signBlocked=deleted||(tracked&&!adminDone);
      const reason=deleted?['حُذفت الخطة السريعة المصدر — لا يمكن اعتماد هذه الخطة أو توقيعها أو إرسال رابط توقيع لها.','The source quick plan was deleted — this plan can no longer be approved, signed or sent for signature.']
        :signBlocked?['توقيع المريض ورابط التوقيع يُفعَّلان بعد اعتماد الإدارة.','Patient signature and the signature link unlock after administration approval.']:null;
      return{tracked,approval,adminDone,deleted,awaitingDoctor:false,signBlocked,reason:reason?tr(reason[0],reason[1]):''};
    }
    function renderAdminApproval(){
      const box=$('adminApprovalBanner');if(!box)return;
      const meta=state?.meta||{},gate=planGate(meta);
      const adminDone=gate.adminDone,consentDone=patientConsentConfirmed(meta);
      box.classList.toggle('is-deleted',gate.deleted);box.classList.toggle('is-admin-approved',adminDone&&!gate.deleted);
      if(!gate.tracked||meta.status==='cancelled'){box.hidden=true;box.innerHTML='';return}
      const admin=workflowRole()==='admin'&&currentUser?.role==='admin';
      // التعديل النهائي للمالك 2026-12-12: إرسال مساعدة الطبيب = معتمدة للتسعير؛ لا زر اعتماد ولا «تأكيد موافقة حضورية» في المسار الأساسي — مشاركة فقط
      const title=gate.deleted?tr('حُذفت الخطة السريعة المصدر','The source quick plan was deleted'):adminDone?tr('✓ معتمدة للتسعير — أرسلتها مساعدة الطبيب','✓ Approved for pricing — sent by the dental assistant'):tr('خطة من خطة سريعة','Plan from a quick plan');
      const hint=gate.deleted?gate.reason:consentDone?tr('موافقة المريض مؤكدة.','Patient consent confirmed.'):tr('شارك الخطة مع المريض. توقيعه اختياري.','Share the plan with the patient. Their signature is optional.');
      let actions='';
      if(admin&&!gate.deleted&&adminDone){
        actions=`<div class="approval-actions"><button type="button" id="adminShareWhatsappBtn">${tr('مشاركة مع المريض (واتساب PDF)','Share with patient (WhatsApp PDF)')}</button><button type="button" id="adminSharePdfBtn" class="secondary">${tr('طباعة / حفظ PDF','Print / save PDF')}</button></div>`;
      }
      box.innerHTML=`<strong>${escapeHtml(title)}</strong><small id="adminApprovalReason" class="approval-reason">${escapeHtml(hint)}</small>${actions}`;
      box.hidden=false;
    }
    /* رمز رفض الخادم يحدّث حالة القفل محليًا فورًا (الخادم يبقى صاحب القرار) */
    function applyServerRejection(data){
      const code=String(data?.code||'');
      if(code==='SOURCE_DELETED'||String(data?.quickPlanStatus||'')==='deleted')planSourceInfo={...planSourceInfo,planNo:String(state?.meta?.planNo||''),sourceDeleted:true};
      else if(code==='ADMIN_APPROVAL_REQUIRED'&&state?.meta){const status=String(data?.adminApprovalStatus||'pending');state.meta.adminApprovalStatus=status==='approved'?'pending':status}
      else return false;
      return true;
    }
    async function adminApprovalAction(action){
      const body={action,clinicId,patientId,date:appointmentDate,planNo:state.meta.planNo},gate=planGate();
      if(gate.deleted||(action==='confirm_consent'&&!gate.adminDone)){toast(tr('تعذر تنفيذ الإجراء','Action failed'),gate.reason||tr('يُفعَّل بعد اعتماد الإدارة','Available after administration approval'));return}
      if(action==='approve'&&!confirm(tr('اعتماد هذه الخطة ومشاركتها مع المريض؟ أي تعديل لاحق على الإجراءات من غير الإدارة يعيدها للاعتماد.','Approve this plan and share it with the patient? Later procedure edits by non-administration re-open approval.')))return;
      if(action==='confirm_consent'){
        const signerName=prompt(tr('اسم المريض أو الوصي الذي وافق:','Name of the consenting patient or guardian:'),state.signatures?.signerName||state.patient?.fullName||'');if(signerName===null)return;
        const note=prompt(tr('كيف تأكدت الإدارة من موافقة المريض؟ (مثال: حضوريًا بعد شرح الخطة)','How did administration confirm the consent? (e.g. in person after explaining the plan)'),'');if(note===null)return;
        Object.assign(body,{signerName,note});
      }
      const button=$(action==='approve'?'adminApproveBtn':'adminConsentBtn');if(button){button.disabled=true;button.setAttribute('aria-busy','true')}
      try{
        if(hasUnsyncedChanges){const saved=await savePlan(true);if(!saved)return}
        const remote=await loadRemote();body.expectedRevision=Number(remote?.revision||0);
        const response=await fetch(ADMIN_APPROVAL_API,{method:'POST',credentials:'include',headers:{'content-type':'application/json'},body:JSON.stringify(body)}),data=await response.json().catch(()=>({}));
        if(!response.ok){if(applyServerRejection(data))render();throw new Error(serverErrorText(data,'تعذر تنفيذ الإجراء','Action failed'))}
        state=normalizeState(data.plan);hydrateFields();render();
        // بعد الاعتماد مباشرة: خيارات المشاركة القائمة (PDF واتساب ورابط التوقيع الاختياري)؛ إن نقصت بيانات المشاركة تُذكر بوضوح
        const shareMissing=action==='approve'?approvalMissing():[];
        toast(action==='approve'?tr('اعتمدت الإدارة الخطة ✓','Approved by administration ✓'):tr('تم تأكيد موافقة المريض ✓','Patient consent confirmed ✓'),action==='approve'?(shareMissing.length?tr(`قبل المشاركة مع المريض أكمل: ${shareMissing.join('، ')}`,`Before sharing with the patient, complete: ${shareMissing.join(', ')}`):tr('جارٍ تجهيز خيارات المشاركة مع المريض…','Preparing the sharing options for the patient…')):'');
        if(action==='approve'&&shareMissing.length)renderProgress();
        if(action==='approve'&&!shareMissing.length)void sendWhatsAppPlan('pdf');
      }catch(error){toast(tr('تعذر تنفيذ الإجراء','Action failed'),error.message)}
      finally{const again=$(action==='approve'?'adminApproveBtn':'adminConsentBtn');if(again){again.disabled=false;again.removeAttribute('aria-busy')}}
    }
    // QA3: مرحلة بلا أي إجراء مختار (سطر «اختر الإجراء» فقط) تُخفى في المعاينة والطباعة والعرض المقفل — العرض فقط، البيانات المحفوظة كما هي
    function phaseIsEmpty(phase){return !phase?.deferred&&!(phase?.items||[]).some(item=>String(item?.service||'').trim()||String(item?.code||'').trim()||String(item?.customService||'').trim())}
    function renderPhases(){
      let shownIndex=0;
      $('phasesContainer').innerHTML=state.phases.map((phase,pIndex)=>{
        const total=phaseTotals(phase),empty=phaseIsEmpty(phase),shownNumber=empty?'':String(++shownIndex);
        const rows=phase.items.map((item,iIndex)=>{
          const total=itemTotals(item),active=activeItem.phase===pIndex&&activeItem.item===iIndex;
          const phaseCatalog=phase.kind?procedureCatalog.filter(option=>option.category===phase.kind||option.category==='all'||option.id===item.code):procedureCatalog;
          const procedureOptions=`<option value="">${uiLang==='en'?'Select procedure':'اختر الإجراء'}</option>`+phaseCatalog.map(option=>`<option value="${escapeAttr(option.id)}" ${(item.code===option.id||(!item.code&&item.service===option.name))?'selected':''}>${escapeHtml(procedureDisplayName(option))}</option>`).join('');
          const variant=item.code==='ceramic-veneer'?`<select class="line-input variant-select" data-field="variant"><option value="">${tr('اختر النوع','Select type')}</option><option value="with-prep" ${item.variant==='with-prep'?'selected':''}>${tr('بتحضير','With preparation')}</option><option value="without-prep" ${item.variant==='without-prep'?'selected':''}>${tr('بدون تحضير','Without preparation')}</option></select>`:'';
          const custom=item.code==='other'?`<input class="line-input custom-procedure" data-field="customService" value="${escapeAttr(item.customService||'')}" placeholder="${tr('اكتب الإجراء','Enter procedure')}">`:'';
          const teethLine=itemTeethText(item);
          return`<tr data-item-row="${pIndex}:${iIndex}" style="${active?'box-shadow:inset -3px 0 0 var(--teal)':''}">
            <td><select class="line-input procedure-select" data-field="procedureCode" aria-label="${tr(`اختيار الإجراء في المرحلة ${pIndex+1}`,`Select procedure in stage ${pIndex+1}`)}">${procedureOptions}</select>${variant}${custom}${teethLine?`<div class="item-teeth" dir="auto">${escapeHtml(teethLine)}</div>`:''}</td>
            <td class="num"><div class="qty-stepper" aria-label="${tr('عدد الإجراءات','Procedure quantity')}"><button type="button" data-qty-action="decrease" aria-label="${tr('إنقاص العدد','Decrease quantity')}">−</button><output>${Number(item.qty||1)}</output><button type="button" data-qty-action="increase" aria-label="${tr('زيادة العدد','Increase quantity')}">+</button></div></td>
            <td class="money"><input class="line-input money" data-field="unitPriceBefore" inputmode="decimal" aria-label="${tr(`السعر قبل الخصم للإجراء ${iIndex+1}`,`Before-discount price for procedure ${iIndex+1}`)}" value="${escapeAttr(item.unitPriceBefore)}" placeholder="${item.type==='included'?tr('مجاني','Included'):'—'}" ${item.type==='included'?'disabled':''}></td>
            <td class="money"><input class="line-input money" data-field="unitPriceAfter" inputmode="decimal" aria-label="${tr(`السعر بعد الخصم للإجراء ${iIndex+1}`,`After-discount price for procedure ${iIndex+1}`)}" value="${escapeAttr(item.unitPriceAfter)}" placeholder="${item.type==='included'?tr('مجاني','Included'):'—'}" ${item.type==='included'?'disabled':''}></td>
            <td class="money"><span>${formatMoney(total.after)}</span>${total.before!==null&&total.after!==null&&total.before!==total.after?`<br><small style="text-decoration:line-through;color:var(--ink-2)">${formatMoney(total.before)}</small>`:''}${progressChip(item)}${item.pendingConfirmation?`<br><span class="included-chip pending-chip">${tr('محتمل — يؤكده التنسيق','Possible — coordination confirms')}</span>`:''}${item.type==='included'?`<br><span class="included-chip">${tr('مجاني','Included')}${item.includedLabel?` — ${escapeHtml(item.includedLabel)}`:''}</span>`:''}</td>
            <td class="edit-only">${item.pendingConfirmation?`<button type="button" class="row-action pending-confirm" data-confirm-pending="${pIndex}:${iIndex}" title="${tr('تأكيد البند المحتمل وإدخاله في الخطة','Confirm the possible item into the plan')}">${tr('✓ تأكيد','✓ Confirm')}</button>`:''}<button type="button" class="row-action" data-toggle-included="${pIndex}:${iIndex}" title="${tr('تبديل مجاني','Toggle included')}">${item.type==='included'?tr('مدفوع','Paid'):tr('مجاني','Included')}</button><button type="button" class="row-action" data-delete-item="${pIndex}:${iIndex}" title="${tr('حذف','Delete')}">×</button></td>
          </tr>`}).join('');
        const collapsed=collapsedPhases.has(pIndex);
        const definition=TREATMENT_PHASES.find(item=>item.kind===phase.kind),displayTitle=phaseDisplayTitle(phase,pIndex),displayHint=phaseDisplayHint(phase);
        return`<div class="phase-block${collapsed?' collapsed':''}${phase.deferred?' phase-deferred':''}${empty?' phase-empty':''}" data-phase="${pIndex}">
          <div class="phase-head"><div class="phase-name"><span class="phase-index"><span class="phase-index-edit">${pIndex+1}</span><span class="phase-index-shown">${shownNumber}</span></span><span class="phase-title-stack"><input data-phase-title="${pIndex}" aria-label="${tr(`اسم المرحلة العلاجية ${pIndex+1}`,`Treatment stage ${pIndex+1} name`)}" value="${escapeAttr(displayTitle)}">${definition?`<small>${escapeHtml(displayHint)}</small>`:''}</span></div><div class="phase-actions edit-only">${phase.kind?`<label class="phase-order-control">${tr('الترتيب','Order')} <select data-phase-order="${pIndex}" aria-label="${tr(`ترتيب قسم ${displayTitle}`,`${displayTitle} order`)}">${state.phases.map((_,orderIndex)=>`<option value="${orderIndex+1}" ${orderIndex===pIndex?'selected':''}>${orderIndex+1}</option>`).join('')}</select></label><button type="button" class="phase-defer-btn${phase.deferred?' active':''}" data-toggle-deferred="${pIndex}">${phase.deferred?tr('إضافة الآن','Add now'):tr('إضافة لاحقًا','Add later')}</button>`:''}<button type="button" class="phase-collapse" data-toggle-phase="${pIndex}" aria-expanded="${collapsed?'false':'true'}" aria-label="${collapsed?tr('فتح المرحلة','Expand stage'):tr('طي المرحلة','Collapse stage')}">⌄</button><button type="button" data-delete-phase="${pIndex}" ${state.phases.length===1?'disabled':''}>${tr('حذف المرحلة','Delete stage')}</button></div></div>
          <div class="phase-content">
            ${phase.deferred?`<div class="phase-deferred-note">${tr('هذه المرحلة محددة للاستكمال لاحقًا، ويمكن فتحها وإضافة الإجراءات في أي وقت.','This stage is marked for later completion and can be reopened to add procedures at any time.')}</div>`:''}
            <table><thead><tr><th style="width:25%">${tr('الإجراء','Procedure')}</th><th class="num" style="width:14%">${tr('العدد','Quantity')}</th><th class="money" style="width:16%">${tr('قبل الخصم','Before discount')}</th><th class="money" style="width:16%">${tr('بعد الخصم','After discount')}</th><th class="money" style="width:17%">${tr('الإجمالي','Total')}</th><th class="edit-only" style="width:12%">${tr('إجراء','Action')}</th></tr></thead><tbody>${rows}</tbody></table>
            <button type="button" class="add-item edit-only" data-add-item="${pIndex}">${tr('＋ إضافة إجراء','＋ Add procedure')}</button>
            <div class="phase-total"><span>${tr('قبل الخصم:','Before discount:')} <b>${formatMoney(total.before)}</b></span><span>${tr('بعد الخصم:','After discount:')} <b>${formatMoney(total.after)}</b></span></div>
          </div>
        </div>`}).join('');
      $('heroPhaseCount').textContent=String(state.phases.length);
    }
    function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))}
    function escapeAttr(value){return escapeHtml(value)}
    function missingFields(){
      const missing=[];
      if(!(state.patient.fullName||'').trim())missing.push(tr('اسم المريض','Patient name'));
      if(!(state.patient.fileNo||'').trim())missing.push(tr('رقم الملف','File number'));
      if(!normalizeWhatsAppPhone(state.patient.mobile))missing.push(tr('رقم الجوال','Mobile number'));
      if(!state.phases.some(phase=>phase.items.some(item=>(item.service||'').trim()&&(item.code!=='other'||(item.customService||'').trim()))))missing.push(tr('إجراء علاجي واحد','At least one treatment procedure'));
      if(state.phases.some(phase=>phase.items.some(item=>item.code==='ceramic-veneer'&&!item.variant)))missing.push(tr('نوع الفينير','Veneer type'));
      if(state.phases.some(phase=>phase.items.some(item=>item.pendingConfirmation)))missing.push(tr('تأكيد البنود المحتملة أو حذفها (التنسيق)','Confirm or remove the possible items (coordination)'));
      return missing;
    }
    function approvalMissing(){
      const missing=missingFields();
      const paidItems=state.phases.flatMap(phase=>phase.items).filter(item=>item.service&&item.type!=='included');
      if(paidItems.some(item=>toCents(item.unitPriceBefore)===null))missing.push(tr('سعر ما قبل الخصم لكل إجراء مدفوع','Before-discount price for every paid procedure'));
      if(paidItems.some(item=>toCents(item.unitPriceAfter)===null))missing.push(tr('سعر ما بعد الخصم لكل إجراء مدفوع','After-discount price for every paid procedure'));
      if(paidItems.some(item=>Number(item.unitPriceBefore)<0||Number(item.unitPriceAfter)<0))missing.push(tr('الأسعار يجب أن تكون صفرًا أو أكثر','Prices must be zero or greater'));
      if(paidItems.some(item=>toCents(item.unitPriceBefore)!==null&&toCents(item.unitPriceAfter)!==null&&toCents(item.unitPriceAfter)>toCents(item.unitPriceBefore)))missing.push(tr('سعر ما بعد الخصم يجب ألا يتجاوز سعر ما قبل الخصم','The after-discount price cannot exceed the before-discount price'));
      if(!state.financial.vatConfirmed)missing.push(tr('تأكيد أهلية المريض ووضع الضريبة','Confirm patient eligibility and VAT treatment'));
      return [...new Set(missing)];
    }
    function workflowRole(){return viewMode==='clinic'?'clinic':'admin'}
    function renderWorkflow(){
      const status=['draft','submitted','patient_accepted','approved','approved_signed','rejected','cancelled'].includes(state.meta.status)?state.meta.status:'draft';
      const labels={draft:workflowRole()==='admin'?tr('قيد إعداد الإدارة — جاهزة للحفظ والمشاركة','Administration draft — ready to save and share'):tr('مسودة قيد الإعداد','Draft in preparation'),submitted:tr('جاهزة للمشاركة وتوقيع المريض','Ready to share and obtain patient signature'),patient_accepted:tr('موافقة قديمة — يلزم استكمال التوقيع','Legacy consent — signature completion required'),approved:tr('معتمدة نهائيًا','Final approval completed'),approved_signed:tr('خطة معتمدة وموقعة','Approved and signed plan'),rejected:workflowRole()==='admin'?tr('تحتاج تصحيحًا — يمكن للإدارة تعديلها ومشاركتها','Correction required — administration may edit and share'):tr('أعيدت للتصحيح','Returned for correction'),cancelled:tr('الخطة ملغاة — محفوظة في السجل','Plan cancelled — retained in history')};
      $('workflowStatus').textContent=labels[status];$('workflowStatus').className=`workflow-pill ${status}`;
      const progressStatus=status==='approved'?'approved_signed':status;
      const order=['draft','submitted','patient_accepted','approved_signed'],position=order.indexOf(progressStatus);
      document.querySelectorAll('[data-workflow-step]').forEach((step,index)=>{
        step.classList.toggle('done',position>index);
        step.classList.toggle('active',position===index);
        step.classList.toggle('rejected',status==='rejected'&&index===0);
      });
      const needsDoctorApproval=status==='draft';
      const doctorHandoffVisible=workflowRole()==='clinic'&&needsDoctorApproval;
      $('doctorHandoffCard').hidden=!doctorHandoffVisible;
      $('sendAdminBtn').disabled=!doctorHandoffVisible||!$('doctorApprovalCheck').checked;
      $('doctorApproveShortcutBtn').hidden=workflowRole()!=='clinic'||!needsDoctorApproval;
      $('doctorApproveShortcutBtn').classList.remove('admin-guide');
      $('doctorApproveShortcutLabel').textContent=tr('إرسال المسودة للإدارة','Send draft to administration');
      $('patientAcceptedBtn').hidden=workflowRole()!=='admin'||status!=='submitted';
      {const gate=planGate(),blocked=!$('patientAcceptedBtn').hidden&&gate.signBlocked;$('patientAcceptedBtn').disabled=blocked;$('patientAcceptedBtn').classList.toggle('is-gated',blocked);if(blocked){$('patientAcceptedBtn').title=gate.reason;$('patientAcceptedBtn').setAttribute('aria-describedby','adminApprovalReason')}else{$('patientAcceptedBtn').removeAttribute('title');$('patientAcceptedBtn').removeAttribute('aria-describedby')}}
      $('approvePlanBtn').hidden=workflowRole()!=='admin'||status!=='patient_accepted';
      $('rejectPlanBtn').hidden=workflowRole()!=='admin'||!['submitted','patient_accepted'].includes(status);
      const shareGroup=document.querySelector('.share-draft-buttons');
      shareGroup.hidden=workflowRole()!=='admin'||!['draft','submitted','patient_accepted','approved','approved_signed','rejected'].includes(status)||!state.phases.some(phase=>phase.items.some(item=>item.service));
      $('floatingWhatsappBtn').hidden=workflowRole()==='clinic'&&status==='submitted';
      resetShareButtonLabels();
      const locked=status==='cancelled'||workflowRole()==='clinic'&&['submitted','patient_accepted','approved','approved_signed'].includes(status);
      document.body.classList.toggle('workflow-locked',locked);
      $('paper').classList.toggle('approved',['approved','approved_signed'].includes(status));
      const isReturnedRevision=workflowRole()==='clinic'&&status==='rejected';
      $('saveBtn').textContent=isReturnedRevision?tr('حفظ التعديلات وإرسالها للإدارة','Save changes and send to administration'):tr('حفظ الخطة','Save plan');
      $('saveBtn').title=isReturnedRevision?tr('تُحفظ تعديلات الطبيب وتُعاد الخطة معتمدة إلى الإدارة مباشرة','Save the clinician changes and return the plan directly to administration'):tr('حفظ الخطة','Save plan');
      $('saveBtn').classList.toggle('revision-submit',isReturnedRevision);
      $('saveBtn').disabled=locked;$('addPhaseBtn').disabled=locked;
      $('printBtn').title=['approved','approved_signed'].includes(status)?tr('طباعة النسخة النهائية المعتمدة','Print final approved copy'):tr('الطباعة النهائية متاحة بعد توقيع المريض؛ ويمكن مشاركة نسخة المراجعة الآن','Final printing is available after patient signature; a review copy can be shared now');
      $('floatingPdfBtn').setAttribute('aria-label',$('printBtn').title||tr('طباعة الخطة أو حفظها PDF','Print plan or save as PDF'));
      $('floatingPdfBtn').removeAttribute('title');
      renderPhotoConsentWarning();
    }
    function renderPhotoConsentWarning(){
      const warning=$('photoConsentWarning');if(!warning)return;
      const finalStatus=['approved','approved_signed'].includes(state.meta.status);
      const recorded=state.consent?.photoConsentRecorded===true||(Number(state.consent?.termsVersion||0)>=2&&Number(state.meta.patientAcceptedAt||0)>0);
      const declined=recorded&&state.consent?.photoConsent!==true;
      const unrecorded=finalStatus&&!recorded;
      warning.hidden=!declined&&!unrecorded;
      warning.classList.toggle('is-unrecorded',unrecorded);
      if(declined){
        $('photoConsentWarningTitle').textContent=tr('لم يوقّع المريض على موافقة التصوير','The patient did not sign the photography consent');
        $('photoConsentWarningDetail').textContent=tr('لا تلتقط أو تستخدم أو تشارك صور الحالة دون موافقة تصوير مستقلة وموثقة.','Do not capture, use, or share clinical images without separate documented photography consent.');
      }else if(unrecorded){
        $('photoConsentWarningTitle').textContent=tr('موافقة التصوير غير موثقة','Photography consent is not documented');
        $('photoConsentWarningDetail').textContent=tr('هذه خطة قديمة؛ تحقّق من وجود موافقة مستقلة قبل التقاط أو استخدام صور الحالة.','This is an older plan; verify separate consent before capturing or using clinical images.');
      }
    }
    function renderProgress(){
      collectHeaderFields();
      const missing=missingFields(),total=4,done=Math.max(0,total-missing.length),pct=Math.round(done/total*100);
      $('progressBar').style.width=`${pct}%`;
      $('progressText').textContent=missing.length?tr(`تبقى ${missing.length} حقول إلزامية قبل الطباعة.`,`${missing.length} required field${missing.length===1?' remains':'s remain'} before printing.`):tr('الخطة جاهزة للمراجعة والطباعة.','The plan is ready for review and printing.');
      $('heroMissing').textContent=missing.length?String(missing.length):tr('مكتمل','Complete');
      $('missingBanner').classList.toggle('show',missing.length>0);
      $('missingBanner').textContent=missing.length?tr(`الحقول المطلوبة: ${missing.join('، ')}`,`Required fields: ${missing.join(', ')}`):'';
      $('printBtn').title=missing.length?tr(`أكمل: ${missing.join('، ')}`,`Complete: ${missing.join(', ')}`):tr('جاهز للطباعة','Ready to print');
      return missing;
    }
    function render(){
      renderDocMeta();renderPhases();renderFinancials();renderProgress();renderWorkflow();renderAdminApproval();applyUiLanguage();renderPlanProgress();loadPlanProgress();renderLabFollowUp();
    }
    function focusRequestedAction(){
      if(requestedAction!=='share'||workflowRole()!=='admin'||state.meta.status!=='submitted')return;
      const button=$('floatingWhatsappBtn');button?.classList.add('requested-share-action');
      setTimeout(()=>{button?.focus();toast('الخطة جاهزة للمشاركة والتوقيع','اضغط زر واتساب الأخضر لتجهيز نسخة الخطة ورابط توقيع المريض.');},80);
    }
    function markDirty(){
      if(state.meta.status==='cancelled')return;
      collectHeaderFields();
      state.meta.lastPrintedAt=0;
      preparedConsentUrl='';preparedConsentId='';clearInterval(consentPollTimer);consentPollTimer=null;
      cachedSharePdf=null;cachedShareImage=null;cachedShareSignature='';
      resetShareButtonLabels();
      if(workflowRole()==='clinic'){
        if(state.meta.status!=='rejected'){
          state.meta.status='draft';
          $('doctorApprovalCheck').checked=false;
          $('doctorHandoffCard').classList.remove('confirmed');
        }
      }
      else if(['patient_accepted','approved','approved_signed','rejected'].includes(state.meta.status)){
        state.meta.status='submitted';state.meta.patientAcceptedAt=0;state.meta.patientAcceptedBy='';state.meta.approvedAt=0;state.meta.approvedBy='';state.meta.consentMethod='';state.meta.consentEvidenceId='';state.meta.consentVerifiedAt=0;state.meta.consentVerifiedBy='';state.meta.consentVerificationNote='';state.meta.consentPlanRevision=0;state.meta.consentVersion=0;
      }
      $('paper').classList.remove('approved');
      $('saveStatus').classList.remove('saved');$('saveStatus').textContent=tr('تعديلات غير محفوظة','Unsaved changes');
      hasUnsyncedChanges=true;
      persistLocalPlan();
      clearTimeout(saveTimer);saveTimer=setTimeout(()=>savePlan(true),900);
      renderDocMeta();renderFinancials();renderProgress();renderWorkflow();
    }
    /* QA3: رموز أخطاء الخادم بلغة الواجهة — errorAr في العربية، ونص إنجليزي ثابت لكل رمز معروف */
    const SERVER_ERROR_EN={
      ADMIN_APPROVAL_REQUIRED:'Administration approval is required first.',
      QUICK_PLAN_NOT_APPROVED:'The source quick plan has not been approved yet.',
      PENDING_ITEMS:'Confirm or remove the possible items first.',
      NOT_APPLICABLE:'This plan does not need administration approval.',
      NOT_READY_FOR_CONSENT:'Save and prepare the plan for signature first, or send the patient signature link.',
      SOURCE_DELETED:'The source quick plan was deleted; this plan can no longer be approved.',
      CONCURRENT_UPDATE:'The plan was updated elsewhere. Reload the page and try again.',
      TOO_MANY_ITEMS:'Too many procedures (maximum 60).',
      NO_ITEMS:'Add at least one procedure.',
      INVALID_ITEM:'One of the procedures is invalid. Review the procedures and teeth.',
      REVISION_CONFLICT:'Someone else saved this plan after you opened it. Reload and try again.'
    };
    function serverErrorText(data,fallbackAr,fallbackEn){
      const code=String(data?.code||'');
      if(uiLang!=='en')return String(data?.errorAr||(data?.error&&/[؀-ۿ]/.test(data.error)?String(data.error).split(' / ').pop():'')||fallbackAr);
      if(SERVER_ERROR_EN[code])return code==='TOO_MANY_ITEMS'&&Number(data?.limit)>0?`Too many procedures (maximum ${Number(data.limit)}).`:SERVER_ERROR_EN[code];
      return String(data?.error||fallbackEn).split(' / ')[0];
    }
    let lastSaveFailure=null,lastRejectionToast={message:'',at:0};
    async function savePlan(silent=false){
      collectHeaderFields();
      hasUnsyncedChanges=true;
      persistLocalPlan();
      if(patientId&&appointmentDate){
        try{
          const url=`${PLAN_API}?patientId=${encodeURIComponent(patientId)}&date=${encodeURIComponent(appointmentDate)}&clinic=${encodeURIComponent(clinicId)}`;
          const response=await fetch(url,{method:'PUT',credentials:'include',headers:{'content-type':'application/json'},body:JSON.stringify({plan:state})});
          if(!response.ok){const data=await response.json().catch(()=>({})),rejection=new Error(serverErrorText(data,'رفض الخادم حفظ الخطة','The server rejected the plan save'));rejection.serverRejected=true;rejection.code=String(data?.code||'');if(applyServerRejection(data)){renderWorkflow();renderAdminApproval()}throw rejection}
        }catch(error){
          $('saveStatus').classList.remove('saved');lastSaveFailure={rejected:Boolean(error?.serverRejected),message:String(error?.message||''),at:Date.now()};
          /* QA4: رفض الخادم ليس «حفظًا محليًا»: تُعرض رسالته بلغة الواجهة دائمًا (مرة واحدة لكل رسالة خلال 30 ث في الحفظ التلقائي) */
          if(error?.serverRejected){
            $('saveStatus').textContent=tr('لم يُحفظ — رفضه الخادم','Not saved — rejected by the server');
            const repeat=silent&&lastRejectionToast.message===error.message&&Date.now()-lastRejectionToast.at<30000;
            if(!repeat){toast(tr('لم يقبل الخادم الحفظ','The server did not accept the save'),error.message);lastRejectionToast={message:error.message,at:Date.now()}}
            lastSaveFailure.toasted=true;
          }else{$('saveStatus').textContent=tr('محفوظ على هذا الجهاز فقط','Saved on this device only');if(!silent){toast(tr('تعذر الحفظ المركزي','Central save failed'),error.message);lastSaveFailure.toasted=true}}
          return false;
        }
      }
      lastSaveFailure=null;
      hasUnsyncedChanges=false;
      clearLocalPlanCache();
      $('saveStatus').classList.add('saved');$('saveStatus').textContent=tr('محفوظ ومؤرشف','Saved and archived');
      if(!silent)toast('تم حفظ الخطة','يمكنك الرجوع إليها من صف المريض نفسه.');
      return true;
    }
    async function saveDraftPlan(){
      if(workflowRole()==='clinic'&&state.meta.status==='rejected'){
        await resubmitRevisedPlan();
        return;
      }
      const saved=await savePlan(false);
      if(saved&&workflowRole()==='clinic'&&state.meta.status==='draft'){
        await syncPlanStatusToDashboard('draft');
        toast('حُفظت كمسودة','ظهرت علامة «مسودة خطة» أمام اسم المريض. أرسلها للإدارة عندما تكتمل.');
      }
    }
    async function syncPlanStatusToDashboard(status){
      if(!patientId||!appointmentDate)return false;
      try{
        const url=`/api/state?date=${encodeURIComponent(appointmentDate)}&clinic=${encodeURIComponent(clinicId)}`;
        const response=await fetch(url,{credentials:'include',cache:'no-store'});if(!response.ok)throw new Error();
        const day=await response.json();if(!day.exists)return false;
        let found=false;
        const patients=(day.patients||[]).map(patient=>String(patient.id)===String(patientId)?(found=true,{...patient,treatmentPlanStatus:status,treatmentPlanUpdatedAt:Date.now(),treatmentPlanPrintedAt:Number(state.meta.lastPrintedAt||0)}):patient);
        if(!found)return false;
        const saved=await fetch(url,{method:'PUT',credentials:'include',headers:{'content-type':'application/json'},body:JSON.stringify({clinic:day.clinic||{},patients,notes:day.notes||'',updateAlert:day.updateAlert||{},clientId:`treatment-plan-${Date.now()}`})});
        return saved.ok;
      }catch{return false}
    }
    async function syncPlanRegistry(status,rejectionReason=''){
      try{
        const response=await fetch(`/api/treatment-plan-registry?clinic=${encodeURIComponent(clinicId)}`,{
          method:'PUT',credentials:'include',headers:{'content-type':'application/json'},
          body:JSON.stringify({
            patient:state.patient,status,rejectionReason,
             planNo:state.meta.planNo,parentPlanNo:state.meta.parentPlanNo||'',relation:state.meta.relation||'standalone',sourceType:state.meta.sourceType||'',sourceQuickPlanId:state.meta.sourceQuickPlanId||'',sourcePatientId:patientId,sourceDate:appointmentDate,
             preparedByRole:Number(state.meta.administrationPreparedAt||0)>0&&!Number(state.meta.doctorApprovedAt||0)?'administration':Number(state.meta.doctorApprovedAt||0)>0?'doctor':'',
             administrationPreparedAt:state.meta.administrationPreparedAt||0,
             administrationPreparedBy:state.meta.administrationPreparedBy||'',
             patientAcceptedAt:state.meta.patientAcceptedAt||0,
            patientAcceptedBy:state.meta.patientAcceptedBy||'',
            approvedAt:state.meta.approvedAt||0,
            approvedBy:state.meta.approvedBy||'',
            consentMethod:state.meta.consentMethod||'',
            consentEvidenceId:state.meta.consentEvidenceId||'',
            consentVerifiedAt:state.meta.consentVerifiedAt||0,
            consentVerifiedBy:state.meta.consentVerifiedBy||'',
            consentVerificationNote:state.meta.consentVerificationNote||'',
            photoConsent:state.consent?.photoConsent===true,
            photoConsentRecorded:state.consent?.photoConsentRecorded===true||(Number(state.consent?.termsVersion||0)>=2&&Number(state.meta.patientAcceptedAt||0)>0),
            consentTermsVersion:Number(state.consent?.termsVersion||0),
            lastPrintedAt:state.meta.lastPrintedAt||0,
            sharedWithPatientAt:state.meta.sharedWithPatientAt||0,
            cancelledAt:state.meta.cancelledAt||0,
            cancelledBy:state.meta.cancelledBy||'',
            cancellationReason:state.meta.cancellationReason||''
          })
        });
        /* QA4: تعارض الفهرس (CONCURRENT_UPDATE) أو حذف المصدر يُعرضان بلغة الواجهة بدل الفشل الصامت */
        if(!response.ok){const data=await response.json().catch(()=>({})),code=String(data?.code||'');if(applyServerRejection(data))render();if(code==='CONCURRENT_UPDATE')toast(tr('تعارض — أعد التحميل','Conflict — reload'),serverErrorText(data,'حُدّث سجل الخطط من جهاز آخر في اللحظة نفسها؛ أعد تحميل الصفحة.','The plan list was updated elsewhere at the same moment. Reload the page.'));else if(code==='SOURCE_DELETED')toast(tr('حُذفت الخطة السريعة المصدر','The source quick plan was deleted'),serverErrorText(data,'',''))}
        return response.ok;
      }catch{return false}
    }
    async function resubmitRevisedPlan(){
      if(workflowRole()!=='clinic'||state.meta.status!=='rejected')return false;
      collectHeaderFields();
      const missing=missingFields();
      if(missing.length){
        toast('تعذر إعادة الإرسال',`أكمل: ${missing.join('، ')}`);
        renderProgress();
        return false;
      }
      const previousMeta={...state.meta};
      const approvalTime=Date.now();
      state.meta.status='submitted';
      state.meta.doctorApprovedAt=approvalTime;
      state.meta.doctorApprovedBy=currentUser?.displayName||currentUser?.username||'الطبيب';
      state.meta.administrationPreparedAt=0;
      state.meta.administrationPreparedBy='';
      state.meta.submittedAt=approvalTime;
      state.meta.patientAcceptedAt=0;
      state.meta.patientAcceptedBy='';
      state.meta.approvedAt=0;
      state.meta.approvedBy='';
      state.meta.consentMethod='';
      state.meta.consentEvidenceId='';
      state.meta.consentVerifiedAt=0;
      state.meta.consentVerifiedBy='';
      state.meta.consentVerificationNote='';
      state.meta.consentPlanRevision=0;
      state.meta.consentVersion=0;
      state.meta.rejectedAt=0;
      state.meta.rejectedBy='';
      state.meta.rejectionReason='';
      state.meta.revision=Math.max(1,Number(state.meta.revision||1)+1);
      const saved=await savePlan(true);
      if(!saved){
        state.meta=previousMeta;
        render();
        return false;
      }
      await Promise.all([syncPlanStatusToDashboard('submitted'),syncPlanRegistry('submitted')]);
      render();
      toast('تم اعتماد التعديل وإعادته للإدارة','حُفظت تعديلات الطبيب وأُرسلت الخطة إلى الإدارة مباشرة دون طلب تأكيد اعتماد جديد.');
      return true;
    }
    async function submitToAdmin(){
      if(workflowRole()!=='clinic'||state.meta.status!=='draft')return;
      if(!$('doctorApprovalCheck').checked){
        toast('يلزم اعتماد الطبيب','فعّل مربع التأكيد بأنك راجعت المسودة واعتمدتها قبل إرسالها إلى الإدارة.');
        $('doctorHandoffCard').scrollIntoView({behavior:'smooth',block:'center'});
        return;
      }
      collectHeaderFields();const missing=missingFields();
      if(missing.length){toast('تعذر الإرسال',`أكمل: ${missing.join('، ')}`);renderProgress();return}
      const approvalTime=Date.now();
      state.meta.status='submitted';state.meta.doctorApprovedAt=approvalTime;state.meta.doctorApprovedBy=currentUser?.displayName||currentUser?.username||'الطبيب';state.meta.administrationPreparedAt=0;state.meta.administrationPreparedBy='';state.meta.submittedAt=approvalTime;state.meta.patientAcceptedAt=0;state.meta.patientAcceptedBy='';state.meta.approvedAt=0;state.meta.approvedBy='';state.meta.consentMethod='';state.meta.consentEvidenceId='';state.meta.consentVerifiedAt=0;state.meta.consentVerifiedBy='';state.meta.consentVerificationNote='';state.meta.consentPlanRevision=0;state.meta.consentVersion=0;state.meta.rejectedAt=0;state.meta.rejectedBy='';state.meta.rejectionReason='';
      const saved=await savePlan(true);if(!saved){state.meta.status='draft';render();return}
      await Promise.all([syncPlanStatusToDashboard('submitted'),syncPlanRegistry('submitted')]);render();toast('تم اعتماد المسودة وإرسالها','اعتمد الطبيب المسودة، وأصبحت الآن لدى الإدارة لاستكمال الإجراءات.');
    }
    async function prepareAdministrationPlanForSignature(){
      if(workflowRole()!=='admin'||!['draft','rejected'].includes(state.meta.status))return state.meta.status==='submitted';
      collectHeaderFields();
      const missing=approvalMissing();
      if(missing.length){toast('تعذر تجهيز الخطة للتوقيع',`أكمل: ${missing.join('، ')}`);renderProgress();return false}
      const previousMeta={...state.meta},now=Date.now(),wasRejected=state.meta.status==='rejected';
      state.meta.status='submitted';
      state.meta.doctorApprovedAt=0;
      state.meta.doctorApprovedBy='';
      state.meta.administrationPreparedAt=now;
      state.meta.administrationPreparedBy=currentUser?.displayName||currentUser?.username||'الإدارة';
      state.meta.submittedAt=now;
      state.meta.patientAcceptedAt=0;
      state.meta.patientAcceptedBy='';
      state.meta.approvedAt=0;
      state.meta.approvedBy='';
      state.meta.consentMethod='';
      state.meta.consentEvidenceId='';
      state.meta.consentVerifiedAt=0;
      state.meta.consentVerifiedBy='';
      state.meta.consentVerificationNote='';
      state.meta.consentPlanRevision=0;
      state.meta.consentVersion=0;
      state.meta.rejectedAt=0;
      state.meta.rejectedBy='';
      state.meta.rejectionReason='';
      if(wasRejected)state.meta.revision=Math.max(1,Number(state.meta.revision||1)+1);
      const saved=await savePlan(true);
      if(!saved){state.meta=previousMeta;render();return false}
      await Promise.all([syncPlanStatusToDashboard('submitted'),syncPlanRegistry('submitted')]);
      render();
      toast('تم حفظ الخطة وتجهيزها للتوقيع','لا يلزم اعتماد منفصل من الطبيب؛ يتم الآن تجهيز نسخة المراجعة ورابط توقيع المريض.');
      return true;
    }
    async function confirmPatientAcceptance(){
      if(workflowRole()!=='admin'||state.meta.status!=='submitted')return;
      const gate=planGate();if(gate.signBlocked){toast(tr('توقيع المريض غير متاح بعد','Patient signature is not available yet'),gate.reason);renderAdminApproval();return}
      collectHeaderFields();const missing=approvalMissing();
      if(!(state.signatures.signerName||'').trim())missing.push('اسم المريض أو الوصي الموقّع');
      if(missing.length){toast('تعذر تأكيد موافقة المريض',`أكمل: ${[...new Set(missing)].join('، ')}`);renderProgress();return}
      if(!state.signatures.patientSignature){
        $('digitalSignToggle').checked=true;$('signatureCanvasWrap').classList.add('active');
        $('signatureSection').scrollIntoView({behavior:'smooth',block:'center'});
        toast('يلزم توقيع المريض','اجعل المريض يوقّع داخل اللوحة ثم اضغط «تثبيت» قبل الاعتماد.');
        return;
      }
      if(!confirm('هل تؤكد أن المريض/الوصي اطّلع على الخطة ووقّع عليها مباشرة على هذا الجهاز؟'))return;
      const previousMeta={...state.meta},now=Date.now();
      state.meta.status='approved_signed';state.meta.patientAcceptedAt=now;state.meta.patientAcceptedBy=state.signatures.signerName;state.meta.approvedAt=now;state.meta.approvedBy=currentUser?.displayName||currentUser?.username||'الإدارة';state.meta.consentMethod='in_clinic';state.meta.consentEvidenceId=crypto.randomUUID?.()||`in-clinic-${now}`;state.meta.consentPlanRevision=Number(state.meta.revision||1);state.meta.consentVersion=2;
      state.consent.photoConsentRecorded=true;state.consent.photoConsentAcceptedAt=state.consent.photoConsent?now:0;state.consent.termsVersion=2;
      const saved=await savePlan(true);
      if(!saved){
        state.meta=previousMeta;persistLocalPlan();render();
        if(!lastSaveFailure?.toasted)toast(tr('لم يُعتمد التوقيع','The signature was not recorded'),lastSaveFailure?.message||tr('تعذر الاتصال بالخادم؛ لم تُعتمد الخطة. أعد المحاولة.','Could not reach the server; the plan was not approved. Try again.'));
        return;
      }
      await Promise.all([syncPlanStatusToDashboard('approved_signed'),syncPlanRegistry('approved_signed')]);
      render();toast('تم اعتماد الخطة الموقعة','حُفظ توقيع المريض المباشر وأصبحت الخطة جاهزة للطباعة.');
    }
    async function approvePlan(){
      if(workflowRole()!=='admin'||state.meta.status!=='patient_accepted')return;
      collectHeaderFields();const missing=approvalMissing();
      if(missing.length){toast('لا يمكن الاعتماد',`أكمل: ${missing.join('، ')}`);renderProgress();return}
      if(!state.signatures.patientSignature){$('digitalSignToggle').checked=true;$('signatureCanvasWrap').classList.add('active');$('signatureSection').scrollIntoView({behavior:'smooth',block:'center'});toast('يلزم إثبات التوقيع','وقّع المريض داخل اللوحة ثم ثبّت التوقيع لاستكمال هذه الخطة القديمة.');return}
      const now=Date.now();state.meta.status='approved_signed';state.meta.approvedAt=now;state.meta.approvedBy=currentUser?.displayName||currentUser?.username||'الإدارة';state.meta.consentMethod=state.meta.consentMethod||'in_clinic';state.meta.consentEvidenceId=state.meta.consentEvidenceId||crypto.randomUUID?.()||`legacy-signature-${now}`;state.meta.consentPlanRevision=Number(state.meta.revision||1);state.meta.consentVersion=2;state.meta.revision=Math.max(1,Number(state.meta.revision||1)+1);
      state.consent.photoConsentRecorded=true;state.consent.photoConsentAcceptedAt=state.consent.photoConsent?now:0;state.consent.termsVersion=2;
      const saved=await savePlan(true);if(!saved){state.meta.status='patient_accepted';render();return}
      await Promise.all([syncPlanStatusToDashboard('approved_signed'),syncPlanRegistry('approved_signed')]);$('paper').classList.add('approved');render();renderLabFollowUp();toast('تم اعتماد الخطة الموقعة','ستظهر علامة «خطة معتمدة وموقعة» بجانب المريض في جميع مواعيده القادمة.');
    }
    async function rejectPlan(){
      if(workflowRole()!=='admin'||!['submitted','patient_accepted'].includes(state.meta.status))return;
      const previousStatus=state.meta.status;
      const reason=prompt('اكتب سبب عدم اعتماد الخطة أو التعديل المطلوب:','تحتاج الخطة إلى مراجعة الإجراءات أو الأسعار.');
      if(reason===null)return;
      state.meta.status='rejected';state.meta.rejectedAt=Date.now();state.meta.rejectedBy=currentUser?.displayName||currentUser?.username||'الإدارة';state.meta.rejectionReason=String(reason||'تحتاج الخطة إلى تعديل.').trim().slice(0,500);state.meta.patientAcceptedAt=0;state.meta.patientAcceptedBy='';state.meta.approvedAt=0;state.meta.approvedBy='';state.meta.consentMethod='';state.meta.consentEvidenceId='';state.meta.consentVerifiedAt=0;state.meta.consentVerifiedBy='';state.meta.consentVerificationNote='';state.meta.consentPlanRevision=0;state.meta.consentVersion=0;
      const saved=await savePlan(true);if(!saved){state.meta.status=previousStatus;render();return}
      await Promise.all([syncPlanStatusToDashboard('rejected'),syncPlanRegistry('rejected',state.meta.rejectionReason)]);
      render();toast('أُعيدت الخطة إلى العيادة','ستظهر علامة «خطة غير معتمدة» بجانب المريض حتى يتم تعديلها وإرسالها مجددًا.');
    }
    function displayProcedure(item){
      const base=item.code==='other'?(item.customService||item.service||(uiLang==='en'?'Other procedure':'إجراء آخر')):(procedureDisplayName(item)||(uiLang==='en'?'Procedure':'إجراء'));
      if(item.code==='ceramic-veneer')return`${base} — ${item.variant==='without-prep'?tr('بدون تحضير','Without preparation'):tr('بتحضير','With preparation')}`;
      return base;
    }
    function shareSheetParts(){
      collectHeaderFields();
      const finalPlan=isFinalPlanStatus();
      const awaitingPatientSignature=state.meta.status==='submitted';
      const preparedByDoctor=awaitingPatientSignature&&Number(state.meta.doctorApprovedAt||0)>0;
      const preparedByAdministration=awaitingPatientSignature&&Number(state.meta.administrationPreparedAt||0)>0&&!preparedByDoctor;
      const phases=state.phases.map((phase,index)=>({
        title:phaseDisplayTitle(phase,index),
        deferred:Boolean(phase.deferred),
        items:phase.items.filter(item=>item.service).map(item=>({
          name:displayProcedure(item),qty:Math.max(1,Number(item.qty||1)),
          before:item.type==='included'?tr('مجاني','Included'):formatMoney(itemTotals(item).before),
          after:item.type==='included'?tr('مجاني','Included'):formatMoney(itemTotals(item).after)
        }))
      })).filter(phase=>phase.items.length||phase.deferred);
      const total=totals(),dates=planDates();
      const photoDecision=finalPlan
        ?state.consent?.photoConsent===true?tr('وافق المريض على التصوير والاستخدام المحدد أدناه.','The patient consented to photography and the use described below.'):tr('لم يوافق المريض على التصوير؛ لا يجوز التقاط الصور أو استخدامها أو مشاركتها.','The patient did not consent to photography; images must not be captured, used, or shared.')
        :tr('يختار المريض القبول أو الرفض داخل نموذج التوقيع؛ هذه الموافقة مستقلة وليست شرطًا للعلاج.','The patient accepts or declines in the signature form; this consent is independent and is not a condition of treatment.');
      const phaseHtml=phases.map((phase,index)=>`<section class="sp-phase"><h3><b>${index+1}</b>${escapeHtml(phase.title)}</h3>${phase.deferred&&!phase.items.length?`<p class="sp-phase-deferred">${tr('سيتم استكمال تفاصيل هذه المرحلة وإضافتها لاحقًا.','The details of this stage will be completed and added later.')}</p>`:`<table><thead><tr><th>${tr('الإجراء','Procedure')}</th><th>${tr('العدد','Quantity')}</th><th>${tr('قبل الخصم','Before discount')}</th><th>${tr('بعد الخصم','After discount')}</th></tr></thead><tbody>${phase.items.map(item=>`<tr><td>${escapeHtml(item.name)}</td><td>${item.qty}</td><td>${escapeHtml(item.before)}</td><td>${escapeHtml(item.after)}</td></tr>`).join('')}</tbody></table>`}</section>`).join('');
      const generatedAt=formatDateTime(new Date());
      const body=`<div class="share-plan ${finalPlan?'sp-final-plan':'sp-draft-plan'}" dir="${uiLang==='en'?'ltr':'rtl'}">
        <div class="sp-watermark" aria-hidden="true"></div>
        <div class="sp-copy-label">${finalPlan?tr('نسخة نهائية للاطلاع','Final copy for review'):awaitingPatientSignature?preparedByDoctor?tr('معتمدة من الطبيب — بانتظار توقيع المريض','Clinician-approved — awaiting patient signature'):preparedByAdministration?tr('أعدتها الإدارة — بانتظار توقيع المريض','Prepared by administration — awaiting patient signature'):tr('جاهزة للمراجعة — بانتظار توقيع المريض','Ready for review — awaiting patient signature'):tr('مسودة غير نهائية للاطلاع','Non-final draft for review')}</div>
        <div class="sp-document-body"><header><div><h1>${tr('عيادات أفضل عناية الاستشارية للأسنان','Best Care Dental Clinics')}</h1><p>${finalPlan?tr('الخطة العلاجية النهائية المعتمدة','Final approved treatment plan'):awaitingPatientSignature?tr('خطة علاجية جاهزة لمراجعة وتوقيع المريض','Treatment plan ready for patient review and signature'):tr('خطة علاجية وعرض تكلفة تقديري','Treatment plan and cost estimate')}</p></div><div class="sp-meta">${tr('رقم الخطة:','Plan number:')} ${escapeHtml(state.meta.planNo)}<br/>${tr('تاريخ الإصدار:','Issue date:')} ${formatDate(dates.issued)}${finalPlan?`<br/>${tr('تاريخ الطباعة:','Printed at:')} ${escapeHtml(generatedAt)}`:''}</div><img class="sp-logo-img" src="./best-care-logo.png" width="613" height="900" alt="${tr('شعار أفضل عناية','Best Care logo')}"></header>
        <div class="sp-patient"><span style="overflow-wrap:anywhere"><b>${tr('المريض','Patient')}</b>${escapeHtml(state.patient.fullName||'—')}</span><span><b>${tr('رقم الملف','File number')}</b>${escapeHtml(state.patient.fileNo||'—')}</span><span><b>${tr('رقم الهوية','National ID')}</b>${escapeHtml(normalizeNationalId(state.patient.nationalId)||'—')}</span><span><b>${tr('الجوال','Mobile')}</b>${escapeHtml(state.patient.mobile||'—')}</span></div>
        <section class="sp-clinical"><h2>${tr('التشخيص والفحوصات','Diagnosis and examinations')}</h2><p>${escapeHtml(tr(DEFAULT_DIAGNOSIS,'The procedures listed in this plan describe the care required to achieve a stable functional and aesthetic result, including restorative, prosthetic, and conservative treatment needed for the patient’s condition.'))}</p><p><b>${tr('الإجراءات التشخيصية:','Diagnostic procedures:')}</b> ${tr('تم استكمال الإجراءات التشخيصية اللازمة للحالة ومراجعة النتائج، وقد تم أخذ كل ما يلزم منها وشرح التشخيص والخطة العلاجية المقترحة للمريض بصورة واضحة.','The required diagnostic procedures and findings were reviewed, and the diagnosis and proposed treatment plan were explained clearly to the patient.')}</p>${state.clinical.radiographs?`<p><b>${tr('الفحوصات والصور:','Examinations and imaging:')}</b> ${escapeHtml(state.clinical.radiographs)}</p>`:''}</section>
        <main>${phaseHtml}</main>
        <section class="sp-finance"><span><b>${tr('قبل الخصم','Before discount')}</b>${formatMoney(total.before)}</span><span><b>${tr('قيمة الخصم','Discount')}</b>${formatMoney(total.saving)}</span><span><b>${tr('بعد الخصم','After discount')}</b>${formatMoney(total.after)}</span><span class="net"><b>${tr('الصافي المستحق','Net amount due')}</b>${formatMoney(total.net)}</span></section>
        <section class="sp-terms"><b>${finalPlan?tr('نسخة نهائية معتمدة:','Approved final copy:'):awaitingPatientSignature?tr('نسخة مراجعة وتوقيع:','Review and signature copy:'):tr('تنبيه مهم:','Important notice:')}</b> ${finalPlan?tr('هذه الخطة العلاجية معتمدة نهائيًا وفق الإجراءات والأسعار الموضحة.','This treatment plan is finally approved according to the procedures and prices shown.'):awaitingPatientSignature?tr('أُعدّت هذه الخطة وفق المعلومات والتوجيهات العلاجية المسجلة، وتصبح نهائية بعد مراجعة المريض وموافقته وتوقيعه من الرابط الخاص. تجهيز الإدارة للوثيقة لا يُعد قرارًا سريريًا مستقلًا.','This plan was prepared from the recorded clinical information and instructions. It becomes final after the patient reviews, consents, and signs using the private link. Administrative preparation is not an independent clinical decision.'):tr('هذه مسودة للاطلاع وليست فاتورة أو اعتمادًا نهائيًا.','This is a review draft, not an invoice or final approval.')}</section>
        <section class="sp-full-consent">
          <div><h2>${tr('الشروط المالية والتنفيذية','Financial and implementation terms')}</h2><ol>
            <li>${tr(`العرض ساري ${Number(state.meta.validityDays||15)} يومًا من تاريخ الإصدار، وتخضع الأسعار للتحديث بعد انتهاء الصلاحية.`,`This estimate is valid for ${Number(state.meta.validityDays||15)} days from the issue date, and prices may be updated after expiry.`)}</li>
            <li>${tr('يلتزم المريض بسداد تكلفة كل إجراء يوافق عليه ويتم تنفيذه فعليًا وفق السعر الموضح.','The patient agrees to pay for each approved procedure that is actually performed at the stated price.')}</li>
            <li>${tr('يتم سداد كامل المبلغ المستحق والمتفق عليه قبل التركيب النهائي.','The full agreed amount due must be paid before final prosthesis delivery.')}</li>
            <li>${tr('قد تختلف أوقات البدء والانتهاء بحسب المستجدات السريرية واستجابة الحالة.','Start and completion times may change according to clinical findings and patient response.')}</li>
            <li>${tr('أي إجراء غير مدرج يحتاج شرحًا وموافقة وخطة تكلفة مستقلة قبل تنفيذه.','Any unlisted procedure requires explanation, consent, and a separate cost plan before treatment.')}</li>
            <li>${tr('الملخص المالي عرض تقديري وليس فاتورة ضريبية.','The financial summary is an estimate, not a tax invoice.')}</li>
          </ol></div>
          <div><h2>${tr('بنود الموافقة المستنيرة','Informed consent terms')}</h2><ol>
            <li>${tr('شرح الطبيب طبيعة الإجراءات المقترحة وأهدافها بلغة واضحة.','The clinician explained the nature and objectives of the proposed procedures clearly.')}</li>
            <li>${tr('أُتيحت فرصة كافية لطرح الأسئلة وتلقي إجابات مفهومة.','There was sufficient opportunity to ask questions and receive understandable answers.')}</li>
            <li>${tr('تم توضيح الفوائد المتوقعة والمخاطر والمضاعفات المحتملة.','Expected benefits, risks, and possible complications were explained.')}</li>
            <li>${tr('نوقشت البدائل العلاجية المتاحة، بما فيها عدم العلاج وعواقبه.','Available alternatives, including no treatment and its consequences, were discussed.')}</li>
            <li>${tr('الاستجابة للعلاج تختلف ولا يمكن ضمان نتيجة نهائية.','Treatment response varies and a final result cannot be guaranteed.')}</li>
            <li>${tr('يلزم الالتزام بالتعليمات والمراجعات الدورية ونظافة الفم.','Instructions, periodic reviews, and oral hygiene must be followed.')}</li>
            <li>${tr('الإجراء خارج الخطة يتطلب شرحًا وموافقة وتسعيرًا جديدًا.','A procedure outside the plan requires explanation, consent, and new pricing.')}</li>
            <li>${tr('يحق للمريض طلب التوضيح أو رفض إجراء قبل تنفيذه بعد شرح الآثار.','The patient may request clarification or refuse a procedure before it is performed after the consequences are explained.')}</li>
          </ol></div>
          <div class="sp-photo-consent"><h2>${tr('موافقة التصوير الاختيارية','Optional photography consent')}</h2><p>${tr('التصوير واستخدام الصور الطبية يكون لغرض التوثيق ومراجعة وضبط جودة النتيجة العلاجية، ولأغراض علمية وتعليمية بعد إخفاء الهوية.','Clinical photography may be used for documentation, review, treatment-quality assurance, and de-identified scientific and educational purposes.')} <b>${photoDecision}</b></p></div>
        </section>
        <section class="sp-consent"><b>${finalPlan?tr('إقرار موثق:','Documented declaration:'):tr('الإقرار قبل التوقيع:','Declaration before signing:')}</b> ${tr('الاطلاع على الخطة والأسعار والبنود أعلاه والموافقة على تنفيذها وسداد الإجراءات المنفذة يتم توثيقه بتوقيع المريض أو الوصي على النسخة المحددة.','Review of the plan, prices, and terms above, consent to treatment, and payment for performed procedures are documented by the patient or guardian signing the specified copy.')}${awaitingPatientSignature&&preparedConsentUrl?`<div class="sp-consent-link"><b>${tr('رابط المراجعة والتوقيع:','Review and signature link:')}</b> ${escapeHtml(preparedConsentUrl)}</div>`:''}</section></div>
        <footer><span>${tr('بيانات صحية شخصية — تعامل بسرية','Personal health information — handle confidentially')}</span><span>${tr('عيادات أفضل عناية الاستشارية للأسنان · أبها','Best Care Dental Clinics · Abha')}</span></footer>
      </div>`;
      const css=`*{box-sizing:border-box}.share-plan{position:relative;isolation:isolate;display:flex;flex-direction:column;width:1120px;min-height:1640px;padding:42px 48px 38px;background:#fff;color:#203a31;font-family:"Best Care Arabic","IBM Plex Sans Arabic",Tahoma,Arial,sans-serif;font-kerning:normal;font-feature-settings:"kern" 1,"liga" 1,"calt" 1;overflow:hidden}.share-plan>*:not(.sp-watermark){position:relative;z-index:1}.sp-document-body{display:grid;flex:1;grid-template-rows:repeat(8,auto);align-content:space-between;row-gap:14px}.sp-watermark{position:absolute;inset:120px 76px 74px;z-index:0;background:url("./best-care-logo.png") center 50%/72% auto no-repeat;opacity:.032;filter:grayscale(1) contrast(1.08);pointer-events:none}.sp-copy-label{align-self:flex-start;min-width:230px;margin:0 0 16px;padding:10px 24px;border:2px solid #c96d75;border-radius:999px;background:#fff4f5;color:#9f2f39;text-align:center;font-size:18px;font-weight:800;line-height:1.45}.sp-final-plan .sp-copy-label{border-color:#6f9fc1;background:#edf6fc;color:#245d88}.share-plan header{display:grid;grid-template-columns:1fr 190px 92px;gap:16px;align-items:center;border-bottom:6px solid #287b5a;padding-bottom:12px}.sp-logo-img{display:block;width:88px;height:88px;object-fit:contain}.share-plan h1{margin:0;color:#1f6547;font-size:31px;font-weight:700}.share-plan header p{margin:5px 0 0;color:#6a7e75;font-size:17px}.sp-final-plan header p{color:#245d88;font-weight:700}.sp-meta{text-align:left;direction:rtl;font-size:14px;line-height:1.8;color:#596f66}.sp-patient{display:grid;grid-template-columns:2fr .85fr 1.1fr 1.2fr;gap:10px}.sp-patient span,.sp-finance span{padding:13px 14px;border:1px solid #cfe0d8;border-radius:12px;background:rgba(247,251,249,.92);font-size:16px}.sp-patient b,.sp-finance b{display:block;margin-bottom:5px;color:#527064;font-size:12px}.sp-clinical,.sp-terms,.sp-consent{padding:13px 15px;border:1px solid #d4e3dc;border-radius:12px;background:rgba(251,253,252,.92)}.sp-clinical h2{margin:0 0 7px;color:#21684a;font-size:18px;font-weight:700}.sp-clinical p,.sp-terms,.sp-consent{margin:4px 0;font-size:13px;line-height:1.65}.sp-full-consent{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:12px;border:1px solid #d8c178;border-radius:12px;background:rgba(255,250,235,.96)}.sp-full-consent>div{padding:10px 12px;border:1px solid #eadba8;border-radius:9px;background:rgba(255,255,255,.8)}.sp-full-consent h2{margin:0 0 6px;color:#6f5313;font-size:15px}.sp-full-consent ol{margin:0;padding-inline-start:22px;font-size:11.5px;line-height:1.55}.sp-full-consent li+li{margin-top:2px}.sp-full-consent .sp-photo-consent{grid-column:1/-1;background:#f0f7ff;border-color:#b8d3ea}.sp-photo-consent h2{color:#235f88}.sp-photo-consent p{margin:0;font-size:12px;line-height:1.6}.sp-consent-link{margin-top:8px;padding:8px 10px;border-radius:8px;background:#eaf6f0;color:#185e42;direction:ltr;text-align:left;overflow-wrap:anywhere;font-size:11px}.sp-consent-link b{display:block;direction:rtl;text-align:right}.sp-phase{border:1px solid #bfd7cc;border-radius:12px;overflow:hidden;background:rgba(255,255,255,.9)}.sp-phase+.sp-phase{margin-top:12px}.sp-phase h3{display:flex;align-items:center;gap:9px;margin:0;padding:10px 12px;background:rgba(234,245,240,.94);color:#235f48;font-size:16px;font-weight:700}.sp-phase h3 b{display:grid;place-items:center;width:25px;height:25px;border-radius:50%;background:#2b8060;color:#fff}.sp-phase table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:13px}.sp-phase th,.sp-phase td{padding:8px 9px;border-bottom:1px solid #e1ebe6;text-align:right}.sp-phase th{background:rgba(247,250,248,.94);color:#47665a}.sp-phase th:first-child{width:48%}.sp-finance{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.sp-finance .net{background:rgba(223,242,232,.94);border-color:#78b697;color:#164f38}.sp-terms{border-color:#edcf83;background:rgba(255,249,231,.94);color:#634b13}.sp-final-plan .sp-terms{border-color:#8eb7d6;background:rgba(238,246,252,.94);color:#204d6d}.sp-consent{background:rgba(244,248,246,.94)}.share-plan footer{display:flex;justify-content:space-between;margin-top:16px;padding-top:11px;border-top:2px solid #d4e3dc;color:#697d75;font-size:11px}`;
      return{body,css,rowCount:phases.reduce((sum,phase)=>sum+phase.items.length,0),phaseCount:phases.length};
    }
    function pdfFromJpeg(jpegBytes,width,height){
      const encoder=new TextEncoder(),parts=[],offsets=[0];let length=0;
      const add=value=>{const bytes=typeof value==='string'?encoder.encode(value):value;parts.push(bytes);length+=bytes.length};
      add(new Uint8Array([37,80,68,70,45,49,46,52,10,37,226,227,207,211,10]));
      const object=(number,content)=>{offsets[number]=length;add(`${number} 0 obj\n${content}\nendobj\n`)};
      object(1,'<< /Type /Catalog /Pages 2 0 R >>');
      object(2,'<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
      object(3,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
      offsets[4]=length;add(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`);add(jpegBytes);add('\nendstream\nendobj\n');
      const commands='q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n';
      object(5,`<< /Length ${encoder.encode(commands).length} >>\nstream\n${commands}endstream`);
      const xref=length;add('xref\n0 6\n0000000000 65535 f \n');for(let number=1;number<=5;number++)add(`${String(offsets[number]).padStart(10,'0')} 00000 n \n`);
      add(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
      const output=new Uint8Array(length);let cursor=0;parts.forEach(part=>{output.set(part,cursor);cursor+=part.length});return output;
    }
    function loadHtml2Canvas(){
      if(typeof globalThis.html2canvas==='function')return Promise.resolve(globalThis.html2canvas);
      if(html2CanvasLoader)return html2CanvasLoader;
      html2CanvasLoader=new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.src='./assets/vendor/html2canvas.min.js';
        script.async=true;
        script.onload=()=>typeof globalThis.html2canvas==='function'?resolve(globalThis.html2canvas):reject(new Error('تعذر تشغيل أداة PDF'));
        script.onerror=()=>reject(new Error('تعذر تحميل أداة PDF'));
        document.head.appendChild(script);
      }).catch(error=>{html2CanvasLoader=null;throw error});
      return html2CanvasLoader;
    }
    function safeShareFileToken(value,fallback){
      const token=String(value||'')
        .normalize('NFKD')
        .replace(/[^\x20-\x7E]/g,'')
        .replace(/[^A-Za-z0-9._-]+/g,'-')
        .replace(/^[._-]+|[._-]+$/g,'')
        .slice(0,48);
      return token||fallback;
    }
    function shareFileBaseName(){
      const plan=safeShareFileToken(state.meta.planNo,'Plan');
      const file=safeShareFileToken(state.patient.fileNo,'Patient');
      return `BestCare-TreatmentPlan-${isFinalPlanStatus()?'Final':'Draft'}-${plan}-${file}`;
    }
    async function renderShareAssets(){
      const {body,css,rowCount,phaseCount}=shareSheetParts();
      const renderCanvas=await loadHtml2Canvas();
      const sheet=document.createElement('div');
      sheet.style.cssText='position:fixed;right:-20000px;top:0;width:1240px;height:1754px;padding:50px 60px;background:#eef6f2;overflow:hidden;z-index:-1;pointer-events:none';
      sheet.innerHTML=`<style>${css}</style><div class="share-scale" style="width:1120px;transform-origin:top center">${body}</div>`;
      applyUiLanguage(sheet);
      document.body.appendChild(sheet);
      try{
        await Promise.all([...sheet.querySelectorAll('img')].map(image=>{
          if(image.complete&&image.naturalWidth)return image.decode?.().catch(()=>{})||Promise.resolve();
          return new Promise(resolve=>{
            const finish=()=>resolve();
            image.addEventListener('load',finish,{once:true});
            image.addEventListener('error',finish,{once:true});
            setTimeout(finish,4000);
          });
        }));
        const naturalHeight=Math.max(1,sheet.querySelector('.share-plan').scrollHeight);
        const scale=Math.min(1,1640/naturalHeight);
        sheet.querySelector('.share-scale').style.transform=`scale(${scale})`;
        await document.fonts?.ready;
        const canvas=await renderCanvas(sheet,{backgroundColor:'#eef6f2',scale:1.25,useCORS:true,logging:false,width:1240,height:1754,imageTimeout:12000});
        const jpeg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.97));if(!jpeg)throw new Error('تعذر إنشاء صورة الخطة');
        const pdf=pdfFromJpeg(new Uint8Array(await jpeg.arrayBuffer()),canvas.width,canvas.height);
        const base=shareFileBaseName();
        return{
          pdf:new File([pdf],`${base}.pdf`,{type:'application/pdf'}),
          image:new File([jpeg],`${base}.jpg`,{type:'image/jpeg'})
        };
      }finally{sheet.remove()}
    }
    function downloadShareFile(file,format){
      const url=URL.createObjectURL(file),link=document.createElement('a');link.href=url;link.download=file.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
      toast(`تم تنزيل ${format==='pdf'?'ملف PDF':'صورة الخطة'}`,`أرفق ${format==='pdf'?'الملف':'الصورة'} في WhatsApp Web؛ المتصفح على الكمبيوتر لا يسمح بالإرفاق التلقائي.`);
    }
    function closeShareReady(){
      $('shareReadyModal').hidden=true;
      if(preparedPreviewUrl){URL.revokeObjectURL(preparedPreviewUrl);preparedPreviewUrl=''}
      $('shareImagePreview').removeAttribute('src');
    }
    function openShareReady(file,format){
      preparedShareFile=file;preparedShareFormat=format;preparedShareIsFinal=isFinalPlanStatus();preparedShareCommunicationRecorded=false;
      if(preparedPreviewUrl){URL.revokeObjectURL(preparedPreviewUrl);preparedPreviewUrl=''}
      const isImage=format==='image';
      $('shareReadyIcon').textContent=isImage?'🖼️':'📄';
      const awaitingSignature=state.meta.status==='submitted'&&Boolean(preparedConsentUrl);
      $('shareReadyTitle').textContent=preparedShareIsFinal?(isImage?tr('نسخة نهائية جاهزة','Final copy ready'):tr('نسخة نهائية PDF جاهزة','Final PDF ready')):awaitingSignature?tr('الخطة ورابط التوقيع جاهزان كخطوتين','Plan and signature link are ready in two steps'):(isImage?tr('مسودة جاهزة','Draft ready'):tr('مسودة PDF جاهزة','Draft PDF ready'));
      $('shareReadyText').textContent=awaitingSignature?tr('١) شارك ملف الخطة. ٢) أرسل رابط التوقيع برسالة واتساب مستقلة حتى لا يحذفه التطبيق عند إرفاق الملف.','1) Share the plan file. 2) Send the signature link in a separate WhatsApp message so it is not removed when the file is attached.'):isImage?tr('راجع نسخة الاطلاع ثم افتح مشاركة الجهاز واختر واتساب والمريض.','Review the copy, then open device sharing and choose WhatsApp and the patient.'):tr('هذه نسخة للاطلاع؛ افتح مشاركة الجهاز ثم اختر واتساب والمريض.','This is a review copy; open device sharing, then choose WhatsApp and the patient.');
      $('sharePreparedBtn').textContent=awaitingSignature?(isImage?tr('١ — مشاركة صورة الخطة','1 — Share plan image'):tr('١ — مشاركة ملف الخطة PDF','1 — Share plan PDF')):(isImage?tr('فتح واتساب ومشاركة الصورة','Open WhatsApp and share image'):tr('فتح واتساب ومشاركة PDF','Open WhatsApp and share PDF'));
      $('sharePlanMessageWhatsappBtn').hidden=true;
      $('shareConsentWhatsappBtn').hidden=!awaitingSignature;
      $('shareImagePreview').hidden=!isImage;$('sharePdfPreview').hidden=isImage;
      $('shareConsentLinkBox').hidden=!awaitingSignature;$('shareConsentLinkText').textContent=awaitingSignature?preparedConsentUrl:'';
      if(isImage){preparedPreviewUrl=URL.createObjectURL(file);$('shareImagePreview').src=preparedPreviewUrl}
      $('shareReadyModal').hidden=false;
      applyUiLanguage($('shareReadyModal'));
      $('sharePreparedBtn').focus();
    }
    function sharePlanMessageOnWhatsApp(){
      collectHeaderFields();
      const patientPhone=normalizeWhatsAppPhone(state.patient.mobile);
      if(!patientPhone){toast(tr('رقم جوال المريض غير مكتمل','Patient mobile number is incomplete'),tr('أدخل رقمًا سعوديًا صحيحًا ثم أعد المشاركة.','Enter a valid Saudi mobile number and try again.'));return}
      const text=whatsappPlanMessage(preparedShareIsFinal,true),whatsappUrl=`https://wa.me/${patientPhone}?text=${encodeURIComponent(text)}`;
      const whatsappLink=document.createElement('a');whatsappLink.href=whatsappUrl;whatsappLink.target='_blank';whatsappLink.rel='noopener noreferrer';document.body.appendChild(whatsappLink);whatsappLink.click();whatsappLink.remove();
      recordPreparedShareOnce();document.documentElement.dataset.pdfShareState=`opened-plan-message:${patientPhone}`;
      $('shareReadyText').textContent=tr('فُتحت محادثة المريض والنص المقترح جاهز للإرسال دون نسخ.','The patient chat opened with the suggested text ready to send—no copying required.');
    }
    function shareConsentLinkOnWhatsApp(){
      collectHeaderFields();
      if(!preparedConsentUrl||state.meta.status!=='submitted'){
        toast('رابط التوقيع غير جاهز','أغلق النافذة ثم أعد تجهيز الخطة ورابط التوقيع.');
        return;
      }
      const patientPhone=normalizeWhatsAppPhone(state.patient.mobile);
      if(!patientPhone){
        closeShareReady();
        $('patientMobile').scrollIntoView({behavior:'smooth',block:'center'});
        $('patientMobile').focus();
        toast('رقم جوال المريض غير مكتمل','أدخل رقمًا سعوديًا صحيحًا مثل 05xxxxxxxx ثم أعد المشاركة.');
        return;
      }
      {const gate=planGate();if(gate.signBlocked){closeShareReady();toast(tr('رابط التوقيع غير متاح بعد','The signature link is not available yet'),gate.reason);return}}
      const whatsappUrl=`https://wa.me/${patientPhone}?text=${encodeURIComponent(consentLinkOnlyMessage())}`;
      const whatsappLink=document.createElement('a');
      whatsappLink.href=whatsappUrl;whatsappLink.target='_blank';whatsappLink.rel='noopener noreferrer';
      document.body.appendChild(whatsappLink);whatsappLink.click();whatsappLink.remove();
      recordPreparedShareOnce();
      document.documentElement.dataset.pdfShareState=`opened-consent-link:${patientPhone}`;
      $('shareReadyText').textContent=tr('تم فتح رسالة رابط التوقيع وحدها في واتساب. تأكد من إرسالها للمريض بعد ملف الخطة.','The signature-link message was opened separately in WhatsApp. Send it to the patient after the plan file.');
      toast('تم فتح رابط التوقيع منفصلًا','أرسل الرسالة الجاهزة للمريض؛ لا يوجد ملف مرفق بهذه الخطوة.');
    }
    async function sharePreparedPlan(){
      if(!preparedShareFile)return;
      collectHeaderFields();
      const title=preparedShareIsFinal?'نسخة نهائية':state.meta.status==='submitted'?'خطة جاهزة لتوقيع المريض':'مسودة';
      const awaitingSignature=state.meta.status==='submitted'&&Boolean(preparedConsentUrl);
      const text=whatsappPlanMessage(preparedShareIsFinal,!awaitingSignature);
      const patientPhone=normalizeWhatsAppPhone(state.patient.mobile);
      if(!patientPhone){
        closeShareReady();
        $('patientMobile').scrollIntoView({behavior:'smooth',block:'center'});
        $('patientMobile').focus();
        toast('رقم جوال المريض غير مكتمل','أدخل رقمًا سعوديًا صحيحًا مثل 05xxxxxxxx ثم أعد المشاركة.');
        return;
      }
      try{
        if(navigator.canShare?.({files:[preparedShareFile]})){
          document.documentElement.dataset.pdfShareState=`sharing-${preparedShareFormat}:${preparedShareFile.size}`;
          await navigator.share({title,text,files:[preparedShareFile]});
          recordPreparedShareOnce();
          document.documentElement.dataset.pdfShareState='shared';
          if(awaitingSignature){
            $('shareReadyText').textContent=tr('تمت مشاركة ملف الخطة. اضغط الآن «إرسال رابط التوقيع منفصلًا» لإرساله برسالة مستقلة.','The plan file was shared. Now select “Send signature link separately” to send it in its own message.');
            $('shareConsentWhatsappBtn').focus();
            toast('تمت مشاركة ملف الخطة','عد إلى هذه النافذة ثم أرسل رابط التوقيع بالزر الثاني.');
          }else{
            $('shareReadyText').textContent=tr('تمت مشاركة ملف الخطة. اضغط الآن «إرسال النص المقترح عبر واتساب» لفتح محادثة المريض والنص جاهز دون نسخ.','The plan file was shared. Now select “Send suggested text via WhatsApp” to open the patient chat with the message ready—no copying required.');
            $('sharePlanMessageWhatsappBtn').hidden=false;$('sharePlanMessageWhatsappBtn').focus();
            toast(tr('تمت مشاركة ملف الخطة','Plan file shared'),tr('أرسل الآن النص المقترح من الزر الظاهر دون نسخ.','Now send the suggested text from the visible button without copying.'));
          }
        }else{
          document.documentElement.dataset.pdfShareState=`downloaded:${preparedShareFile.size}`;
          downloadShareFile(preparedShareFile,preparedShareFormat);
          const whatsappUrl=`https://wa.me/${patientPhone}?text=${encodeURIComponent(text)}`;
          const whatsappLink=document.createElement('a');
          whatsappLink.href=whatsappUrl;whatsappLink.target='_blank';whatsappLink.rel='noopener noreferrer';
          document.body.appendChild(whatsappLink);whatsappLink.click();whatsappLink.remove();
          recordPreparedShareOnce();
          document.documentElement.dataset.pdfShareState=`opened-whatsapp:${patientPhone}`;
          if(awaitingSignature){
            $('shareReadyText').textContent=tr('تم تنزيل ملف الخطة وفتح محادثة المريض. بعد إرفاق الملف وإرساله، عد واضغط زر رابط التوقيع المنفصل.','The plan file was downloaded and the patient chat opened. After attaching and sending the file, return and select the separate signature-link button.');
            toast('تم فتح محادثة المريض','أرفق ملف الخطة الذي تم تنزيله، ثم أرسل رابط التوقيع بالزر الثاني.');
          }else{
            closeShareReady();
            toast('تم فتح محادثة المريض','تم تنزيل ملف الخطة وفتح واتساب على رقم المريض؛ أرفق الملف الذي تم تنزيله.');
          }
        }
      }catch(error){
        document.documentElement.dataset.pdfShareState=error?.name==='AbortError'?'share-cancelled':`error:${error?.message||error?.name||'unknown'}`;
        if(error?.name!=='AbortError')toast(`تعذرت مشاركة ${preparedShareIsFinal?'الخطة النهائية':'المسودة'}`,error?.message||'حاول مرة أخرى.');
      }
    }
    async function sendWhatsAppPlan(format='pdf'){
      collectHeaderFields();
      const items=state.phases.flatMap(phase=>phase.items).filter(item=>item.service);
      if(!items.length){toast('لا توجد إجراءات','أضف إجراءً واحدًا على الأقل قبل المشاركة.');return}
      const label=format==='image'?'الصورة':'ملف PDF';
      {const gate=planGate();if(workflowRole()==='admin'&&gate.signBlocked&&['draft','rejected','submitted'].includes(state.meta.status)){toast(tr('المشاركة للتوقيع غير متاحة بعد','Sharing for signature is not available yet'),gate.reason);renderAdminApproval();return}}
      if(workflowRole()==='admin'&&['draft','rejected'].includes(state.meta.status)){
        if(!(await prepareAdministrationPlanForSignature()))return;
      }
      const finalPlan=isFinalPlanStatus();
      if(state.meta.status==='submitted'){
        if(workflowRole()!=='admin'){toast('بانتظار مشاركة الإدارة','الخطة جاهزة لدى الإدارة لإنشاء رابط توقيع المريض ومشاركتها.');return}
        const missing=approvalMissing();
        if(missing.length){toast('تعذر إرسال الخطة للتوقيع',`أكمل: ${missing.join('، ')}`);renderProgress();return}
        if(!(await savePlan(true)))return;
        try{await ensureConsentLink()}catch(error){toast('تعذر إنشاء رابط التوقيع',error.message||'حاول مرة أخرى.');return}
      }
      const signature=JSON.stringify({patient:state.patient,clinical:state.clinical,phases:state.phases,financial:state.financial,consentUrl:preparedConsentUrl,meta:{planNo:state.meta.planNo,issuedAt:state.meta.issuedAt,validityDays:state.meta.validityDays,status:state.meta.status}});
      const cachedFile=format==='image'?cachedShareImage:cachedSharePdf;
      if(cachedFile&&cachedShareSignature===signature){
        openShareReady(cachedFile,format);
        return;
      }
      document.documentElement.dataset.pdfShareState='preparing';
      toast(`جارٍ تجهيز ${label}`,finalPlan?'سيتم إنشاء النسخة النهائية بصيغة A4 من صفحة واحدة.':state.meta.status==='submitted'?'سيتم تجهيز ملف الخطة ورابط التوقيع كخطوتين منفصلتين على واتساب.':'سيتم إنشاء مسودة واضحة بصيغة A4 من صفحة واحدة للاطلاع.');
      try{
        const assets=await renderShareAssets();
        cachedSharePdf=assets.pdf;cachedShareImage=assets.image;cachedShareSignature=signature;
        const file=format==='image'?cachedShareImage:cachedSharePdf;
        document.documentElement.dataset.pdfShareState=`generated:${file.size}`;
        document.documentElement.dataset.pdfShareState=`ready-to-share:${file.size}`;
        openShareReady(file,format);
      }catch(error){
        document.documentElement.dataset.pdfShareState=`error:${error?.message||error?.name||'unknown'}`;
        if(error?.name!=='AbortError')toast(`تعذرت مشاركة ${label}`,error?.message||'حاول مرة أخرى.');
      }
    }
    function updateItemFromInput(input,rerender=false){
      const row=input.closest('[data-item-row]');if(!row)return;
      const [pIndex,iIndex]=row.dataset.itemRow.split(':').map(Number),item=state.phases[pIndex]?.items[iIndex];if(!item)return;
      activeItem={phase:pIndex,item:iIndex};
      const field=input.dataset.field;
      if(field==='qty')item.qty=Math.max(1,Math.min(99,Number(input.value||1)));
      else if(field==='procedureCode'){
        const entry=procedureCatalog.find(option=>option.id===input.value);
        item.code=entry?.id||'';item.service=entry?.name||'';
        item.unitPriceBefore=entry?.beforePrice??'';item.unitPriceAfter=entry?.afterPrice??'';
        item.beforePriceSource=entry&&entry.beforePrice!==''?'catalog':'';
        item.afterPriceSource=entry&&entry.afterPrice!==''?'catalog':'';
        item.priceSource=item.afterPriceSource;
      }else{
        item[field]=input.value;
        if(field==='unitPriceBefore')item.beforePriceSource='manual';
        if(field==='unitPriceAfter'){item.afterPriceSource='manual';item.priceSource='manual'}
      }
      if(field==='procedureCode'){
        if(item.code!=='ceramic-veneer')item.variant='';
        if(item.code!=='other')item.customService='';
      }
      markDirty();
      if(rerender)renderPhases();
      renderFinancials();
    }
    function addPhase(){
      state.phases.forEach((phase,index)=>collapsedPhases.add(index));
      state.phases.push(blankPhase(state.phases.length));
      const nextIndex=state.phases.length-1;collapsedPhases.delete(nextIndex);activeItem={phase:nextIndex,item:0};markDirty();render();
    }
    function addItem(pIndex){state.phases[pIndex].items.push(blankItem());activeItem={phase:pIndex,item:state.phases[pIndex].items.length-1};markDirty();render()}
    function deleteItem(pIndex,iIndex){const phase=state.phases[pIndex];if(phase.items.length===1){phase.items[0]=blankItem()}else phase.items.splice(iIndex,1);activeItem={phase:pIndex,item:0};markDirty();render()}
    function deletePhase(pIndex){if(state.phases.length===1)return;state.phases.splice(pIndex,1);state.phases.forEach((phase,index)=>phase.index=index);collapsedPhases.clear();activeItem={phase:0,item:0};markDirty();render()}
    function togglePhaseDeferred(pIndex){
      const phase=state.phases[pIndex];if(!phase)return;
      phase.deferred=!phase.deferred;
      if(phase.deferred)collapsedPhases.add(pIndex);else collapsedPhases.delete(pIndex);
      markDirty();render();
      toast(phase.deferred?tr('ستُضاف المرحلة لاحقًا','Stage will be added later'):tr('المرحلة جاهزة للإدخال','Stage is ready for entry'),phase.deferred?tr('يمكن حفظ ومشاركة الخطة الآن، وسيظهر للمريض أن تفاصيل هذه المرحلة ستُستكمل لاحقًا.','The plan can be saved and shared now; the patient will see that this stage will be completed later.'):tr('أضف إجراءات هذه المرحلة ثم احفظ الخطة.','Add the procedures for this stage, then save the plan.'));
    }
    function movePhaseToOrder(fromIndex,order){
      const toIndex=Math.max(0,Math.min(state.phases.length-1,Number(order)-1));if(fromIndex===toIndex)return;
      const [phase]=state.phases.splice(fromIndex,1);state.phases.splice(toIndex,0,phase);
      state.phases.forEach((item,index)=>{item.index=index});collapsedPhases.clear();activeItem={phase:toIndex,item:0};markDirty();render();
    }
    function toggleIncluded(pIndex,iIndex){const item=state.phases[pIndex].items[iIndex];item.type=item.type==='included'?'billable':'included';if(item.type==='included'){item.unitPriceBefore='';item.unitPriceAfter='';item.beforePriceSource='';item.afterPriceSource='';item.priceSource='';item.includedLabel=tr('بدون تكلفة','No charge')}markDirty();render()}
    function togglePreview(){
      collectHeaderFields();document.body.classList.toggle('preview-mode');
      const preview=document.body.classList.contains('preview-mode');
      $('previewBtn').textContent=preview?tr('عودة للتحرير','Return to editing'):tr('معاينة الطباعة','Print preview');
      render();
    }
    function toggleCompactEntry(){
      const compact=document.body.classList.toggle('compact-entry');
      localStorage.setItem('bestcare_treatment_compact',compact?'1':'0');
      $('compactEntryBtn').textContent=compact?tr('إظهار الوثيقة كاملة','Show full document'):tr('إدخال سريع','Quick entry');
      applyUiLanguage();
    }
    function validateBeforePrint(){
      collectHeaderFields();const missing=missingFields();renderProgress();
      if(missing.length){toast(tr('الخطة غير مكتملة','Plan incomplete'),tr(`تبقى: ${missing.join('، ')}`,`Remaining: ${missing.join(', ')}`));$('missingBanner').scrollIntoView({behavior:'smooth',block:'center'});return false}
      return true;
    }
    function fitPlanToA4(){
      if(!document.body.classList.contains('one-page-print'))return 1;
      const paper=$('paper'),wrap=paper?.parentElement;if(!paper||!wrap)return 1;
      const available=Math.max(1,wrap.clientHeight||paper.offsetWidth*(282/200));
      const fitLimit=Math.max(1,available-24);
      const applyScale=value=>{
        document.body.style.setProperty('--print-fit-scale',value.toFixed(4));
        document.body.style.setProperty('--print-layout-width',`${(200/value).toFixed(3)}mm`);
        void paper.offsetHeight;
        return paper.getBoundingClientRect().height;
      };
      let low=.1,high=1,best=.1,height=applyScale(1);
      if(height<=fitLimit)best=1;
      else{
        for(let index=0;index<12;index+=1){
          const candidate=(low+high)/2,candidateHeight=applyScale(candidate);
          if(candidateHeight<=fitLimit){best=candidate;low=candidate}else high=candidate;
        }
        height=applyScale(best);
      }
      document.documentElement.dataset.printFitScale=best.toFixed(4);
      document.documentElement.dataset.printNaturalHeight=String(Math.round(height/Math.max(best,.001)));
      document.documentElement.dataset.printAvailableHeight=String(Math.round(available));
      document.documentElement.dataset.printRenderedHeight=String(Math.round(height));
      return best;
    }
    /* بلاغ المالك 2026-12-12 «عند طبع الخطة لا تظهر في PDF»: الخطة المولّدة من الخطة السريعة «معتمدة للتسعير» (adminApprovalStatus=approved)
       وحالتها draft، فكان زر الطباعة يرفض برسالة ولا يخرج PDF، وCtrl+P يقص الورقة عند 282مم. الآن: المعتمدة للتسعير تُطبع كالمعتمدة،
       وغير المكتملة/غير المعتمدة تُطبع «مسودة للاطلاع» (علامة مائية، بلا إقرار وتوقيع) بدل الرفض، وCtrl+P يمر بالتهيئة نفسها. */
    const printApproved=()=>['approved','approved_signed'].includes(state.meta.status)||String(state.meta.adminApprovalStatus||'')==='approved';
    function printDraft(reason=''){
      window.__draftPreviewWasOpen=document.body.classList.contains('preview-mode');
      collectHeaderFields();document.body.classList.add('preview-mode','one-page-print','draft-pdf');renderDocMeta();renderPhases();
      if(reason)toast(tr('طباعة مسودة للاطلاع','Printing a review draft'),reason);
      (document.fonts?.ready||Promise.resolve()).then(()=>setTimeout(()=>window.print(),80));
    }
    async function printPlan(){
      if(!printApproved()&&['draft','submitted'].includes(state.meta.status)){printDraft(tr('النسخة النهائية تُطبع بعد الاعتماد؛ هذه مسودة للاطلاع.','The final copy prints after approval; this is a review draft.'));return}
      if(!printApproved()){
        const guidance={
          draft:workflowRole()==='clinic'?'احفظ المسودة، أو افتحها من الإدارة لإكمالها ومشاركتها.':'اضغط زر واتساب لحفظ الخطة وتجهيز رابط توقيع المريض مباشرة.',
          submitted:workflowRole()==='admin'?'اضغط «مشاركة الخطة ثم رابط التوقيع» لإرسال نسخة المراجعة للمريض.':'الخطة لدى الإدارة بانتظار مشاركتها وتوقيع المريض.',
          patient_accepted:workflowRole()==='admin'?'استكمل توقيع المريض للخطة القديمة ثم اعتمدها.':'تم تسجيل موافقة قديمة وتحتاج استكمال التوقيع.',
          rejected:'الخطة تحتاج تعديلًا ثم إعادة إرسالها للإدارة.',
          cancelled:'هذه الخطة ملغاة ومحفوظة في السجل. يمكن للإدارة إعادتها إلى مسودة من مركز الخطط.'
        };
        toast('النسخة غير معتمدة',guidance[state.meta.status]||'يجب اعتماد الخطة من الإدارة قبل الطباعة.');
        $('workflowTrack').scrollIntoView({behavior:'smooth',block:'start'});
        return;
      }
      collectHeaderFields();const missingForPrint=missingFields();
      if(missingForPrint.length){renderProgress();void markSharedWithPatient();printDraft(tr(`تبقى: ${missingForPrint.join('، ')} — طُبعت مسودة للاطلاع.`,`Remaining: ${missingForPrint.join(', ')} — printed as a review draft.`));return}
      state.meta.lastPrintedAt=Date.now();if(!Number(state.meta.sharedWithPatientAt||0))state.meta.sharedWithPatientAt=state.meta.lastPrintedAt;
      $('printedAtText').textContent=formatDateTime(new Date(state.meta.lastPrintedAt));
      renderDocMeta();
      collectHeaderFields();document.body.classList.add('preview-mode','one-page-print');
      const itemCount=state.phases.reduce((sum,phase)=>sum+phase.items.filter(item=>item.service).length,0);
      document.body.classList.toggle('print-dense',itemCount>8);
      document.body.classList.toggle('print-ultra',itemCount>15);
      $('paper').classList.add('approved');
      const saved=await savePlan(true);
      if(!saved){state.meta.lastPrintedAt=0;renderDocMeta();return}
      await Promise.all([syncPlanStatusToDashboard(state.meta.status),syncPlanRegistry(state.meta.status)]);
      await document.fonts?.ready;
      setTimeout(()=>window.print(),80);
    }
    function setupSignature(){
      const canvas=$('patientSignature'),ctx=canvas.getContext('2d');ctx.strokeStyle='#1a2e35';ctx.lineWidth=3;ctx.lineCap='round';ctx.lineJoin='round';
      let drawing=false,last=null;
      const point=event=>{const rect=canvas.getBoundingClientRect();return{x:(event.clientX-rect.left)*canvas.width/rect.width,y:(event.clientY-rect.top)*canvas.height/rect.height}};
      canvas.addEventListener('pointerdown',event=>{drawing=true;last=point(event);canvas.setPointerCapture(event.pointerId)});
      canvas.addEventListener('pointermove',event=>{if(!drawing)return;const next=point(event);ctx.beginPath();ctx.moveTo(last.x,last.y);ctx.quadraticCurveTo(last.x,last.y,(last.x+next.x)/2,(last.y+next.y)/2);ctx.stroke();last=next});
      const stop=()=>drawing=false;canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop);
      $('clearSignatureBtn').addEventListener('click',()=>{ctx.clearRect(0,0,canvas.width,canvas.height);renderedSignatureValue='';signatureFixed=false;state.signatures.patientSignature='';renderStoredPatientSignature();markDirty()});
      $('fixSignatureBtn').addEventListener('click',()=>{state.signatures.patientSignature=canvas.toDataURL('image/png');renderedSignatureValue=state.signatures.patientSignature;signatureFixed=true;renderStoredPatientSignature();markDirty();toast(tr('تم تثبيت التوقيع','Signature confirmed'))});
    }
    function bindEvents(){
      $('returnToLoginBtn').addEventListener('click',()=>location.href='./?view=admin');
      $('documentLanguageSelect').addEventListener('change',event=>{
        uiLang=event.target.value==='en'?'en':'ar';
        cachedSharePdf=null;cachedShareImage=null;cachedShareSignature='';preparedShareFile=null;preparedConsentUrl='';preparedConsentId='';
        const url=new URL(location.href);url.searchParams.set('planLang',uiLang);history.replaceState(null,'',url);
        render();
        toast(tr('تم تغيير لغة الخطة','Plan language changed'),tr('ستستخدم المعاينة والطباعة والمشاركة اللغة المختارة.','Preview, printing, and sharing will use the selected language.'));
      });
      document.querySelectorAll('[data-scroll]').forEach(button=>button.addEventListener('click',()=>$(button.dataset.scroll)?.scrollIntoView({behavior:'smooth',block:'start'})));
      $('backBtn').addEventListener('click',()=>location.href=source.returnUrl||`./?view=admin${appointmentDate?`&date=${encodeURIComponent(appointmentDate)}`:''}`);
      $('quickPlanTopBtn').addEventListener('click',()=>{const params=new URLSearchParams({clinic:clinicId,lang:uiLang});const mrn=String(state?.patient?.fileNo||'').trim();if(mrn)params.set('mrn',mrn);location.href=`./quick-plan?${params.toString()}`});
      $('addPhaseBtn').addEventListener('click',addPhase);$('saveBtn').addEventListener('click',saveDraftPlan);$('previewBtn').addEventListener('click',togglePreview);
      $('compactEntryBtn').addEventListener('click',toggleCompactEntry);
      $('sidePreviewBtn').addEventListener('click',togglePreview);
      $('doctorApproveShortcutBtn').addEventListener('click',()=>{
        if(workflowRole()==='clinic'){
          $('doctorHandoffCard').scrollIntoView({behavior:'smooth',block:'center'});
          setTimeout(()=>$('doctorApprovalCheck').focus(),350);
          return;
        }
        const clinicPlanUrl=new URL(location.href);
        clinicPlanUrl.searchParams.set('view','clinic');
        location.href=clinicPlanUrl.toString();
      });
      $('sendAdminBtn').addEventListener('click',submitToAdmin);$('patientAcceptedBtn').addEventListener('click',confirmPatientAcceptance);$('approvePlanBtn').addEventListener('click',approvePlan);$('rejectPlanBtn').addEventListener('click',rejectPlan);$('whatsappPlanBtn').addEventListener('click',()=>sendWhatsAppPlan('pdf'));
      $('floatingWhatsappBtn').addEventListener('click',event=>{event.preventDefault();event.stopPropagation();$('whatsappPlanBtn').click()});
      $('floatingPdfBtn').addEventListener('click',event=>{event.preventDefault();event.stopPropagation();$('printBtn').click()});
      $('doctorApprovalCheck').addEventListener('change',()=>{
        const confirmed=$('doctorApprovalCheck').checked;
        $('doctorHandoffCard').classList.toggle('confirmed',confirmed);
        $('sendAdminBtn').disabled=!confirmed;
      });
      $('closeShareReadyBtn').addEventListener('click',closeShareReady);$('shareReadyModal').addEventListener('click',event=>{if(event.target===$('shareReadyModal'))closeShareReady()});$('sharePreparedBtn').addEventListener('click',sharePreparedPlan);$('sharePlanMessageWhatsappBtn').addEventListener('click',sharePlanMessageOnWhatsApp);$('shareConsentWhatsappBtn').addEventListener('click',shareConsentLinkOnWhatsApp);$('downloadPreparedBtn').addEventListener('click',()=>preparedShareFile&&downloadShareFile(preparedShareFile,preparedShareFormat));$('copyConsentLinkBtn').addEventListener('click',async()=>{if(!preparedConsentUrl)return;try{await navigator.clipboard.writeText(preparedConsentUrl);toast(tr('تم نسخ رابط التوقيع','Signature link copied'),tr('يمكن إرساله للمريض من نفس محادثة واتساب.','You can send it to the patient in the same WhatsApp conversation.'))}catch{toast(tr('تعذر النسخ التلقائي','Automatic copy failed'),tr('حدد الرابط الظاهر وانسخه يدويًا.','Select the visible link and copy it manually.'))}});
      $('printBtn').addEventListener('click',printPlan);
      $('vatMode').addEventListener('change',()=>{$('vatConfirmed').checked=false;$('vatControl').classList.remove('confirmed');state.financial.vatConfirmed=false;markDirty();toast(tr('يلزم تأكيد الضريبة','Tax confirmation required'),tr('غيّرت وضع الضريبة؛ راجع أهلية المريض ثم فعّل مربع التأكيد.','The tax mode changed; review eligibility, then confirm it.'))});
      $('vatConfirmed').addEventListener('change',()=>{$('vatControl').classList.toggle('confirmed',$('vatConfirmed').checked);state.financial.vatConfirmed=$('vatConfirmed').checked;markDirty()});
      $('patientName').addEventListener('input',()=>{
        const previousName=(state.patient.fullName||'').trim();
        const signerValue=$('signerName').value.trim();
        if(!signerValue||signerValue===previousName)$('signerName').value=$('patientName').value.trim();
      });
      document.addEventListener('input',event=>{if(event.target.matches('.edit-field')&&!event.target.closest('#phasesContainer'))markDirty();if(event.target.matches('[data-field]'))updateItemFromInput(event.target,false)});
      document.addEventListener('change',event=>{if(event.target.matches('.edit-field')&&!event.target.closest('#phasesContainer'))markDirty();if(event.target.matches('[data-field]'))updateItemFromInput(event.target,true)});
      $('phasesContainer').addEventListener('focusin',event=>{const row=event.target.closest('[data-item-row]');if(row){const [phase,item]=row.dataset.itemRow.split(':').map(Number);activeItem={phase,item};document.querySelectorAll('[data-item-row]').forEach(itemRow=>itemRow.style.boxShadow=itemRow===row?'inset -3px 0 0 var(--teal)':'')}});
      $('adminApprovalBanner')?.addEventListener('click',event=>{const id=event.target.closest('button')?.id;if(id==='adminApproveBtn')adminApprovalAction('approve');else if(id==='adminConsentBtn')adminApprovalAction('confirm_consent');else if(id==='adminShareWhatsappBtn')sendWhatsAppPlan('pdf');else if(id==='adminSharePdfBtn')$('printBtn')?.click()});
      $('phasesContainer').addEventListener('click',event=>{
        const add=event.target.closest('[data-add-item]'),delItem=event.target.closest('[data-delete-item]'),delPhase=event.target.closest('[data-delete-phase]'),included=event.target.closest('[data-toggle-included]'),togglePhase=event.target.closest('[data-toggle-phase]'),toggleDeferred=event.target.closest('[data-toggle-deferred]'),qtyButton=event.target.closest('[data-qty-action]');
        if(toggleDeferred){togglePhaseDeferred(Number(toggleDeferred.dataset.toggleDeferred));return}
        if(qtyButton){
          const row=qtyButton.closest('[data-item-row]');
          if(row){const [p,i]=row.dataset.itemRow.split(':').map(Number),item=state.phases[p]?.items[i];if(item){const delta=qtyButton.dataset.qtyAction==='increase'?1:-1;item.qty=Math.max(1,Math.min(99,Number(item.qty||1)+delta));activeItem={phase:p,item:i};markDirty();render()}}
          return;
        }
        if(add)addItem(Number(add.dataset.addItem));
        if(delItem){const [p,i]=delItem.dataset.deleteItem.split(':').map(Number);deleteItem(p,i)}
        if(delPhase)deletePhase(Number(delPhase.dataset.deletePhase));
        if(included){const [p,i]=included.dataset.toggleIncluded.split(':').map(Number);toggleIncluded(p,i)}
        const pendingConfirm=event.target.closest('[data-confirm-pending]');if(pendingConfirm){const [p,i]=pendingConfirm.dataset.confirmPending.split(':').map(Number);const item=state.phases[p]?.items[i];if(item){delete item.pendingConfirmation;markDirty();renderPhases();renderProgress()}}
        if(togglePhase){const index=Number(togglePhase.dataset.togglePhase);if(collapsedPhases.has(index))collapsedPhases.delete(index);else collapsedPhases.add(index);renderPhases()}
      });
      $('phasesContainer').addEventListener('change',event=>{if(event.target.matches('[data-phase-order]')){movePhaseToOrder(Number(event.target.dataset.phaseOrder),Number(event.target.value));return}});
      $('phasesContainer').addEventListener('input',event=>{if(event.target.dataset.phaseTitle!==undefined){state.phases[Number(event.target.dataset.phaseTitle)].title=event.target.value;markDirty()}});
      $('digitalSignToggle').addEventListener('change',()=>{$('signatureCanvasWrap').classList.toggle('active',$('digitalSignToggle').checked);$('paperSignatureLine').style.display=$('digitalSignToggle').checked?'none':'block'});
      $('importJsonBtn').addEventListener('click',()=>{try{state=normalizeState(JSON.parse($('jsonInput').value));hydrateFields();render();markDirty();toast('تم تحليل البيانات')}catch{toast('تعذر تحليل JSON','تأكد من صحة التنسيق.')}});
      // Ctrl+P / طباعة المتصفح: نفس تهيئة زر الطباعة (صفحة A4 واحدة بالمقاس المناسب) بدل قص الورقة
      window.addEventListener('beforeprint',()=>{if(!document.body.classList.contains('one-page-print')){window.__draftPreviewWasOpen=document.body.classList.contains('preview-mode');window.__browserPrint=true;collectHeaderFields();document.body.classList.add('preview-mode','one-page-print');if(!printApproved()||missingFields().length)document.body.classList.add('draft-pdf');renderDocMeta();renderPhases()}fitPlanToA4()});
      const printMedia=window.matchMedia?.('print');
      printMedia?.addEventListener?.('change',event=>{if(event.matches)fitPlanToA4()});
      window.addEventListener('afterprint',()=>{
        document.body.classList.remove('one-page-print','print-dense','print-ultra');
        if(window.__browserPrint&&!document.body.classList.contains('draft-pdf')&&!window.__draftPreviewWasOpen)document.body.classList.remove('preview-mode');
        window.__browserPrint=false;
        document.body.style.removeProperty('--print-fit-scale');
        document.body.style.removeProperty('--print-layout-width');
        if(document.body.classList.contains('draft-pdf')){
          document.body.classList.remove('draft-pdf');
          if(!window.__draftPreviewWasOpen)document.body.classList.remove('preview-mode');
          window.__draftPreviewWasOpen=false;
          renderDocMeta();renderPhases();
        }
      });
      window.addEventListener('beforeunload',()=>{if(!state||!hasUnsyncedChanges)return;collectHeaderFields();persistLocalPlan()});
    }
    async function init(){
      applyUiLanguage();
      if(!(await verifyAuth()))return;
      source=sourceFromLocal();
      const local=loadLocalPlan();
      const [remoteResult]=await Promise.all([loadRemote(),loadProcedureCatalog(false)]);
      const remote=remoteResult?.plan||null;
      state=normalizeState(requestedNewPlan?(local||remote||null):(remote||local||null));
      state.patient.fullName=preferCompleteName(state.patient.fullName,source.name);
      if(requestedNewPlan&&!local){
        startRequestedNewPlan(remote);
      }else if(!remote&&!local){
        state.patient.fileNo=source.file||'';
        state.patient.mobile=source.phone||'';
        state.meta.issuedAt=source.date&&source.start?new Date(`${source.date}T${source.start}:00+03:00`).toISOString():new Date().toISOString();
        applyPaymentSourceToNewPlan();
      }else if(remoteResult?.carriedForward&&!local){
        const previousPlanNo=state.meta.planNo||'';
        state.meta={...state.meta,planNo:nextPlanNo(),issuedAt:new Date().toISOString(),status:'draft',revision:1,relation:'addendum',parentPlanNo:previousPlanNo,doctorApprovedAt:0,doctorApprovedBy:'',administrationPreparedAt:0,administrationPreparedBy:'',submittedAt:0,patientAcceptedAt:0,patientAcceptedBy:'',approvedAt:0,approvedBy:'',consentMethod:'',consentEvidenceId:'',consentVerifiedAt:0,consentVerifiedBy:'',consentVerificationNote:'',consentPlanRevision:0,consentVersion:0,lastPrintedAt:0,sharedWithPatientAt:0,rejectedAt:0,rejectedBy:'',rejectionReason:'',cancelledAt:0,cancelledBy:'',cancellationReason:''};
        state.consent={photoConsent:true,photoConsentRecorded:false,photoConsentDefaultVersion:2,photoConsentAcceptedAt:0,termsVersion:0};
        state.signatures={patientSignature:'',signerName:'',guardianRelation:'',doctorName:'',doctorSignedAt:'',witnessName:'',witnessSignedAt:''};
        if(source.file)state.patient.fileNo=source.file;
        if(source.phone)state.patient.mobile=source.phone;
      }
      const compact=localStorage.getItem('bestcare_treatment_compact')!=='0';document.body.classList.toggle('compact-entry',compact);$('compactEntryBtn').textContent=compact?tr('إظهار الوثيقة كاملة','Show full document'):tr('إدخال سريع','Quick entry');
      hydrateFields();setupSignature();bindEvents();render();
      focusRequestedAction();
      $('saveStatus').textContent=requestedNewPlan?(local?tr('مسودة خطة إضافية محفوظة على الجهاز','Additional plan draft saved on this device'):(remote?tr('خطة إلحاقية جديدة — الخطة السابقة محفوظة','New addendum — previous plan retained'):tr('مسودة جديدة','New draft'))):remoteResult?.carriedForward?tr('أُنشئ ملحق جديد مبني على خطة سابقة','New addendum created from a previous plan'):remote?tr('محفوظ ومؤرشف','Saved and archived'):local?tr('مسودة محفوظة على الجهاز','Draft saved on this device'):tr('مسودة جديدة','New draft');
      $('saveStatus').classList.toggle('saved',Boolean(remote&&!remoteResult?.carriedForward&&!requestedNewPlan));
      applyUiLanguage();
      if(['submitted','patient_accepted'].includes(state.meta.status)||(currentUser?.role==='admin'&&['approved','approved_signed','rejected','cancelled'].includes(state.meta.status)))syncPlanRegistry(state.meta.status,state.meta.rejectionReason||'');
      setInterval(()=>{if(!document.hidden)loadProcedureCatalog(true)},PROCEDURE_CATALOG_REFRESH_MS);
      window.addEventListener('focus',()=>loadProcedureCatalog(true));
    }
    init();
  })();
