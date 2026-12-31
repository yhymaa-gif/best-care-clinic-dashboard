(()=>{
'use strict';
const $=id=>document.getElementById(id);
/* واجهة v2: قوالب المسودة المعتمدة تُحمَّل من ملفات محلية */
(()=>{const V='20261226-ui-v2-fastdon21';const l=document.createElement('link');l.rel='stylesheet';l.href=`./ui-v2.css?v=${V}`;document.head.append(l);const lp=document.createElement('link');lp.rel='stylesheet';lp.href=`./ui-v2-phone.css?v=${V}`;document.head.append(lp);['day-theme.js','ui-v2-engine.js','ui-v2-templates.js','ui-v2-quickplan-logic.js','booking-reminder.js','ui-v2.js'].forEach(name=>{const sc=document.createElement('script');sc.src=`./${name}?v=${V}`;sc.async=false;document.head.append(sc)})})();
const THEME_KEY='bestcare_dashboard_theme_v1';
const ADMIN_LAYOUT_KEY='bestcare_admin_layout_v1';
const ADMIN_SIDEBAR_COLLAPSED_KEY='bestcare_admin_sidebar_collapsed_v1';
function preferredTheme(){try{const stored=localStorage.getItem(THEME_KEY);if(['light','dark'].includes(stored))return stored}catch{}return matchMedia?.('(prefers-color-scheme: dark)')?.matches?'dark':'light'}
let currentTheme=preferredTheme();
let adminLayoutMode=(()=>{try{return localStorage.getItem(ADMIN_LAYOUT_KEY)==='modern'?'modern':'classic'}catch{return'classic'}})();
let modernSidebarCollapsed=(()=>{try{const stored=localStorage.getItem(ADMIN_SIDEBAR_COLLAPSED_KEY);return stored===null?Boolean(matchMedia?.('(max-width: 1400px)')?.matches):stored==='1'}catch{return false}})();
function applyTheme(theme,{save=false}={}){
  currentTheme=theme==='dark'?'dark':'light';document.documentElement.dataset.theme=currentTheme;document.body?.classList.toggle('dark-theme',currentTheme==='dark');
  const button=$('themeToggleBtn'),icon=$('themeToggleIcon');if(icon)icon.textContent=currentTheme==='dark'?'☀':'☾';if(button){const english=typeof lang!=='undefined'&&lang==='en',label=currentTheme==='dark'?(english?'Enable light mode':'تفعيل الوضع الفاتح'):(english?'Enable dark mode':'تفعيل الوضع الداكن');button.setAttribute('aria-label',label);button.title=label;button.setAttribute('aria-pressed',String(currentTheme==='dark'))}
  if(save)try{localStorage.setItem(THEME_KEY,currentTheme)}catch{}
}
function applyModernSidebarCollapsed(collapsed,{save=false}={}){
  modernSidebarCollapsed=Boolean(collapsed);
  document.body.classList.toggle('admin-sidebar-collapsed',modernSidebarCollapsed);
  const button=$('modernSidebarCollapseBtn');
  if(button){
    const isArabic=lang!=='en';
    button.textContent=modernSidebarCollapsed?'‹':'›';
    button.setAttribute('aria-expanded',String(!modernSidebarCollapsed));
    const label=modernSidebarCollapsed?(isArabic?'فتح القائمة':'Expand menu'):(isArabic?'طي القائمة إلى اليمين':'Collapse menu to the right');
    button.setAttribute('aria-label',label);button.title=label;
  }
  if(save)try{localStorage.setItem(ADMIN_SIDEBAR_COLLAPSED_KEY,modernSidebarCollapsed?'1':'0')}catch{}
}
function applyAdminLayout(mode,{save=false}={}){
  adminLayoutMode=mode==='modern'?'modern':'classic';
  const active=VIEW_MODE==='admin'&&adminLayoutMode==='modern';
  document.body.classList.toggle('admin-layout-modern',active);
  const sidebar=$('modernAdminSidebar'),overview=$('modernAdminOverview'),button=$('adminLayoutModeBtn');
  if(sidebar)sidebar.hidden=!active;
  if(overview)overview.hidden=!active;
  applyModernSidebarCollapsed(modernSidebarCollapsed);
  if(button){
    button.setAttribute('aria-pressed',String(active));
    button.classList.toggle('is-modern',active);
    const strong=button.querySelector('strong'),small=button.querySelector('small');
    if(strong)strong.textContent=active?(lang==='en'?'Classic interface':'الواجهة الكلاسيكية'):(lang==='en'?'Modern interface':'الواجهة الحديثة');
    if(small)small.textContent=active?(lang==='en'?'Return to the familiar layout':'العودة للتصميم المعتاد'):(lang==='en'?'Organized administration workspace':'تنظيم جانبي للعمل');
  }
  updateModernAdminSidebar();
  renderModernAdminCopy();
  if(save)try{localStorage.setItem(ADMIN_LAYOUT_KEY,adminLayoutMode)}catch{}
}
const MODERN_ADMIN_COPY={
  ar:{brand:'إدارة أفضل عناية',workspace:'مساحة العمل الحديثة',home:'نظرة عامة',groups:['الطلبات والمتابعة','المرضى والمواعيد','الإعدادات والإدارة','الوصول والتفضيلات'],overviewKicker:'مساحة العمل الحديثة',overviewTitle:'الأولوية الآن',overviewHelp:'الوصول إلى الطلبات التي تحتاج إجراءً دون مغادرة لوحة اليوم.',metrics:['مواعيد جديدة','طلبات دفع','خطط تحتاج مراجعة'],actions:{appointments:['طلبات المواعيد','طلبات الرابط العام'],payments:['إجراءات الدفع','بانتظار تدخل الإدارة'],plans:['الخطط العلاجية','اعتماد ومراجعة الخطط'],labs:['حالات المعمل','متابعة الحالات النشطة'],'patient-record':['ملف المريض','بحث وتعديل وتتبع'],patients:['مرضى اليوم','القائمة والتحديثات'],'add-patient':['إضافة مريض','موعد جديد'],'add-appointments':['إضافة المواعيد','من قاعدة المرضى'],alert:['إرسال تنبيه','عام أو لعيادة محددة'],statistics:['الإحصائيات','مؤشرات الأداء'],clinics:['العيادات والأطباء','إدارة حتى 15 عيادة'],catalog:['الخدمات والأسعار','إجراءات الدفع والخطط'],import:['استيراد قائمة','CSV أو Excel'],settings:['كل الإعدادات','أدوات النظام'],doctor:['صفحة الطبيب','فتح العيادة المحددة'],language:['تبديل اللغة','العربية أو الإنجليزية'],theme:['مظهر التطبيق','فاتح أو داكن'],notifications:['إشعارات النظام','تفعيل أو إيقاف الإشعارات'],sound:['التنبيهات الصوتية','التحكم بصوت التنبيه'],export:['تصدير القائمة','تنزيل ملف CSV'],logout:['تسجيل الخروج','إنهاء الجلسة بأمان'],classic:['الواجهة الكلاسيكية','العودة للتصميم السابق']}},
  en:{brand:'Best Care Administration',workspace:'Modern workspace',home:'Overview',groups:['Requests and follow-up','Patients and appointments','Settings and management','Access and preferences'],overviewKicker:'Modern workspace',overviewTitle:'Priority now',overviewHelp:'Reach every request that needs action without leaving today’s dashboard.',metrics:['New appointments','Payment requests','Plans to review'],actions:{appointments:['Appointment requests','Public booking requests'],payments:['Payment actions','Waiting for administration'],plans:['Treatment plans','Review and approval'],labs:['Dental lab cases','Track active cases'],'patient-record':['Patient record','Search, edit, and follow up'],patients:["Today’s patients",'List and updates'],'add-patient':['Add patient','New appointment'],'add-appointments':['Add appointments','From patient database'],alert:['Send alert','All clinics or one clinic'],statistics:['Statistics','Performance indicators'],clinics:['Clinics and doctors','Manage up to 15 clinics'],catalog:['Services and prices','Payments and plans'],import:['Import list','CSV or Excel'],settings:['All settings','System tools'],doctor:['Doctor page','Open selected clinic'],language:['Switch language','Arabic or English'],theme:['App appearance','Light or dark'],notifications:['System notifications','Enable or disable notifications'],sound:['Sound alerts','Control alert sound'],export:['Export list','Download CSV file'],logout:['Sign out','End the session securely'],classic:['Classic interface','Return to previous design']}}
};
function renderModernAdminCopy(){
  const copy=MODERN_ADMIN_COPY[lang]||MODERN_ADMIN_COPY.ar,sidebar=$('modernAdminSidebar');if(!sidebar)return;
  const brand=sidebar.querySelector('.modern-sidebar-brand');if(brand){brand.querySelector('strong').textContent=copy.brand;brand.querySelector('small').textContent=copy.workspace}
  const home=sidebar.querySelector('.modern-sidebar-home span:last-child');if(home)home.textContent=copy.home;
  sidebar.querySelectorAll('.modern-sidebar-group>summary strong').forEach((node,index)=>{if(copy.groups[index])node.textContent=copy.groups[index]});
  Object.entries(copy.actions).forEach(([action,values])=>sidebar.querySelectorAll(`[data-modern-action="${action}"]`).forEach(button=>{const strong=button.querySelector('strong'),small=button.querySelector('small');if(strong)strong.textContent=values[0];if(small)small.textContent=values[1]}));
  setText('#modernAdminOverview .modern-overview-copy small',copy.overviewKicker);setText('#modernAdminOverview .modern-overview-copy h2',copy.overviewTitle);setText('#modernAdminOverview .modern-overview-copy p',copy.overviewHelp);
  document.querySelectorAll('#modernAdminOverview .modern-overview-metrics small').forEach((node,index)=>{if(copy.metrics[index])node.textContent=copy.metrics[index]});
  applyModernSidebarCollapsed(modernSidebarCollapsed);
}
function numericNodeValue(id){const value=Number(String($(id)?.textContent||'0').replace(/[^0-9]/g,''));return Number.isFinite(value)?value:0}
function updateModernAdminSidebar(){
  const appointments=numericNodeValue('appointmentRequestCount'),payments=numericNodeValue('paymentCount'),plans=numericNodeValue('operationPlansCount'),labs=numericNodeValue('floatingLabCount'),patientsCount=numericNodeValue('statTotal'),presenceCount=numericNodeValue('presenceCount');
  const values={modernAppointmentsCount:appointments,modernPaymentsCount:payments,modernPlansCount:plans,modernLabsCount:labs,modernPatientsCount:patientsCount,modernOverviewAppointments:appointments,modernOverviewPayments:payments,modernOverviewPlans:plans,modernRequestsTotal:appointments+payments+plans+labs};
  Object.entries(values).forEach(([id,value])=>{const node=$(id);if(node){node.textContent=String(value);node.closest('button,summary')?.classList.toggle('has-work',value>0)}});
  const presence=$('modernPresenceCount');if(presence)presence.textContent=lang==='en'?`${presenceCount} devices online`:`${presenceCount} أجهزة متصلة`;
  const sync=$('modernSyncLabel');if(sync)sync.textContent=$('syncBadge')?.textContent||syncCadenceCopy();
}
function setupModernAdminMetrics(){
  const sources=['appointmentRequestCount','paymentCount','operationPlansCount','floatingLabCount','statTotal','presenceCount','syncBadge'].map($).filter(Boolean);
  if(!sources.length)return;
  const observer=new MutationObserver(updateModernAdminSidebar);
  sources.forEach(node=>observer.observe(node,{childList:true,subtree:true,characterData:true,attributes:true}));
  updateModernAdminSidebar();
}
function setupModernSidebarScroll(){
  const sidebar=$('modernAdminSidebar'),scroller=sidebar?.querySelector('.modern-sidebar-scroll');
  if(!sidebar||!scroller||sidebar.dataset.scrollReady==='1')return;
  sidebar.dataset.scrollReady='1';
  sidebar.addEventListener('wheel',event=>{
    if(event.ctrlKey||!event.deltaY||event.target.closest('.modern-sidebar-scroll'))return;
    const previous=scroller.scrollTop;
    scroller.scrollTop+=event.deltaY;
    if(scroller.scrollTop!==previous)event.preventDefault();
  },{passive:false});
}
const API='/api/state';
const PLAN_API='/api/treatment-plan';
const PLAN_REGISTRY_API='/api/treatment-plan-registry';
const PRESCRIPTIONS_API='/api/prescriptions';
const PUSH_API='/api/push';
const PRESENCE_API='/api/presence';
const ALERTS_API='/api/alerts';
const ADMIN_PATIENTS_API='/api/admin-patients';
const PATIENT_PROFILE_API='/api/patient-profile';
const PATIENTS_API='/api/patients';
const PATIENT_LOOKUP_API='/api/patient-lookup';
const ALERT_DISPLAY_MS=5*60*1000;
// Remote push wakes active pages after changes. Polling is only a safety net,
// so keep it deliberately light to avoid charging one function invocation per
// open tab every few seconds.
const POLL_MS=60*1000;
const SYNC_WORK_HIDDEN_MS=15*60*1000;
const SYNC_OFF_HOURS_MS=30*60*1000;
const SYNC_OFF_HOURS_HIDDEN_MS=60*60*1000;
// Auxiliary feeds (plans, alerts, labs) do not need to run on every patient
// revision poll. Keeping them on their own cadence reduces render/API churn
// while the patient list remains live during working hours.
const AUX_WORK_MS=5*60*1000;
const AUX_WORK_HIDDEN_MS=15*60*1000;
const AUX_OFF_HOURS_MS=15*60*1000;
const AUX_OFF_HOURS_HIDDEN_MS=30*60*1000;
const RIYADH_OFFSET_MS=3*60*60*1000;
function syncDisplayVisible(){return !document.hidden||Boolean(window.documentPictureInPicture?.window&&!window.documentPictureInPicture.window.closed)}
/* طلب المالك 2026-12-12 (ربط الاستقبال ← شاشة العيادة): شاشة العيادة على الجهاز نفسه تُخفي اللوحة (ملء الشاشة) وترسل
   hello كل 30 ث. ما دامت hello حديثة (≤ 90 ث) تُعامل اللوحة كظاهرة لسحب المرضى فقط (إيقاع 60 ث، لا أكثر من اللوحة الظاهرة)؛
   غيابها يعيد 15 د. التغذيات المساعدة (الخطط/التنبيهات/المعمل) على إيقاعها كما هي. */
const WAITING_DISPLAY_LINK_MS=90*1000;
let waitingDisplayHelloAt=0;
function waitingDisplayLinked(now=Date.now()){return now-Number(waitingDisplayHelloAt||0)<=WAITING_DISPLAY_LINK_MS}
function patientSyncVisible(now=Date.now()){return syncDisplayVisible()||waitingDisplayLinked(now)}
function syncCadence(now=Date.now()){
  const riyadh=new Date(now+RIYADH_OFFSET_MS);
  const day=riyadh.getUTCDay(),hour=riyadh.getUTCHours();
  const friday=day===5;
  const workHours=hour>=7;
  const hidden=!patientSyncVisible(now);
  return {
    friday,
    workHours,
    delay:workHours?(hidden?SYNC_WORK_HIDDEN_MS:POLL_MS):(hidden?SYNC_OFF_HOURS_HIDDEN_MS:SYNC_OFF_HOURS_MS)
  };
}
function syncCadenceCopy(cadence=syncCadence()){
  if(cadence.workHours)return lang==='en'?'Live sync active':'المزامنة المباشرة مفعلة';
  if(cadence.friday)return lang==='en'?'Reduced sync — Friday':'مزامنة مخفّضة — يوم الجمعة';
  return lang==='en'?'Reduced sync outside working hours':'مزامنة مخفّضة خارج أوقات العمل';
}
function presenceCadence(){
  const cadence=syncCadence();
  if(cadence.workHours)return document.hidden?15*60*1000:5*60*1000;
  return document.hidden?60*60*1000:30*60*1000;
}
function adminHubCadence(){
  const cadence=syncCadence();
  if(cadence.workHours)return syncDisplayVisible()?2*60*1000:10*60*1000;
  return document.hidden?60*60*1000:30*60*1000;
}
const DASHBOARD_BUILD='7.75-quiet-alerts';
const RELEASE_SUMMARY_FALLBACK={ar:'إظهار قسمي الانتظار والمنجز دائمًا، وإضافة رقم هوية المريض إلى النسخة المطبوعة من الخطة العلاجية.',en:'Waiting and completed sections now remain visible, and the patient national ID is included in the printed treatment plan.'};
let pendingReleaseSummary={...RELEASE_SUMMARY_FALLBACK};
const DEFAULT_GOOGLE_REVIEW_URL='https://bestcaredentalclinicsdash.netlify.app/review';
const CLIENT_ID=(crypto.randomUUID?.()||('client-'+Date.now()+'-'+Math.random().toString(36).slice(2)));
const DEVICE_ID=(()=>{
  const key='bestcare_device_id_v1';
  try{
    let value=localStorage.getItem(key)||'';
    if(!/^[a-zA-Z0-9_-]{12,120}$/.test(value)){
      value=(crypto.randomUUID?.()||('device-'+Date.now()+'-'+Math.random().toString(36).slice(2))).replace(/[^a-zA-Z0-9_-]/g,'');
      localStorage.setItem(key,value);
    }
    return value;
  }catch{
    return ('device-'+CLIENT_ID).replace(/[^a-zA-Z0-9_-]/g,'');
  }
})();
const STATUS={waiting:'بانتظار الموعد',arrived:'وصل المريض',early_arrival:'وصول مبكر',active:'قيد العلاج',done:'مكتمل',late:'متأخر',cancel:'ملغي',left:'المريض غادر',asks_delay:'يستفسر عن التأخير'};
const EN={waiting:'Waiting',arrived:'Patient arrived',early_arrival:'Early arrival',active:'In treatment',done:'Completed',late:'Overdue',cancel:'Cancelled',left:'Patient left',asks_delay:'Asking about delay'};
const EARLIEST_APPOINTMENT_ACTION='request_earliest_appointment';
const PLAN_STATUS_VALUES=['draft','submitted','patient_accepted','approved','approved_signed','rejected','cancelled'];
const I18N={
  ar:{documentTitle:'عيادات أفضل عناية الاستشارية للأسنان',pageTitle:'عيادات أفضل عناية الاستشارية للأسنان',pageSubtitle:'شاشة استقبال ومتابعة المرضى — مزامنة مباشرة بين الأجهزة',updateToday:'تحديث قائمة اليوم',addPatient:'إضافة مريض',screenMode:'وضع الشاشة',installApp:'تثبيت التطبيق',settings:'الإعدادات ▾',imageOcr:'📷 قراءة صورة المواعيد',importCsv:'📥 استيراد CSV',exportCsv:'📤 تصدير CSV',testSync:'🧪 اختبار المزامنة',clearToday:'🗑 مسح قائمة اليوم',alertTitle:'تنبيه تعديل',alertInactiveHint:'إرسال ملاحظة للطبيب',alertActiveHint:'تنبيه فعّال — اضغط للإدارة',defaultAlert:'يوجد تعديل جديد على قائمة المواعيد',updateAvailable:'يتوفر تحديث جديد للتطبيق.',updateNow:'تحديث الآن',totalPatients:'إجمالي المرضى',completed:'تم الإنجاز',inTreatment:'قيد العلاج',remaining:'المتبقي',cancelled:'الملغاة',completionRate:'نسبة الإنجاز',originalTime:'وقت الموعد الأصلي',originalHint:'يبقى محفوظًا حسب جدول الموعد',actualDuration:'مدة العلاج الفعلية',actualStartHint:'يبدأ عند دخول المريض',upcomingPatients:'المرضى القادمون',upcomingHint:'خريطة أحجام حسب ترتيب الموعد',addNewPatient:'إضافة مريض جديد',editPatient:'تعديل بيانات المريض',add:'إضافة',editing:'تعديل',formIntro:'أدخل بيانات الموعد ثم اضغط حفظ؛ ستتم المزامنة تلقائيًا مع الأجهزة الأخرى.',firstName:'الاسم الكامل',fileNumber:'رقم الملف',appointmentDate:'تاريخ الموعد',startTime:'وقت البداية',endTime:'وقت النهاية',procedure:'الإجراء العلاجي',status:'الحالة',namePlaceholder:'اسم المريض الكامل',filePlaceholder:'رقم الملف',procedurePlaceholder:'مثال: مراجعة، كشف جديد',resetFields:'تفريغ الحقول',cancelEdit:'إلغاء التعديل',saveAdd:'حفظ وإضافة المريض',saveChanges:'حفظ التعديل',patientUpdated:'تم حفظ التعديل',patientAdded:'تمت إضافة المريض',movingPatient:'جارٍ نقل الموعد…',dateMoveFailed:'تعذر تغيير تاريخ الموعد',sourceSaveFailed:'تعذر حفظ قائمة اليوم القديم',targetLoadFailed:'تعذر قراءة قائمة اليوم الجديد',targetSaveFailed:'تعذر حفظ المريض في اليوم الجديد',patientList:'قائمة المرضى اليومية',searchPlaceholder:'بحث بالاسم أو الجوال أو رقم الملف',allStatuses:'كل الحالات',name:'الاسم',start:'البداية',end:'النهاية',action:'إجراء',todayNotes:'ملاحظات اليوم',notesPlaceholder:'اكتب ملاحظات اليوم...',exitFullscreen:'⤢ إلغاء ملء الشاشة',bulkTitle:'تحديث قائمة اليوم',bulkHelp:'كل مريض في سطر: الاسم الكامل، رقم الملف، البداية، النهاية، الإجراء',cancel:'إلغاء',saveList:'حفظ القائمة',alertModalTitle:'🔔 إرسال تنبيه تعديل',alertModalHelp:'اكتب ملاحظة مختصرة وواضحة لتظهر فورًا على الأجهزة المتصلة.',alertMessage:'رسالة التنبيه',alertPlaceholder:'مثال: تم تعديل موعد المريض التالي، يرجى مراجعة القائمة',alertTip:'يظهر التنبيه باللون الأحمر وينتقل عبر المزامنة المباشرة. يمكنك إلغاؤه بعد اطلاع الطبيب.',close:'إغلاق',clearAlert:'إلغاء التنبيه الحالي',publishAlert:'نشر التنبيه',noAppointments:'لا توجد مواعيد لهذا اليوم',noUpcoming:'لا يوجد مرضى قادمون',edit:'تعديل',delete:'حذف',currentPatient:'المريض الحالي',nextToCall:'التالي للاستدعاء',noCurrent:'لا يوجد مريض قيد العلاج',noSchedule:'أضف قائمة المرضى لبدء المتابعة',fileLabel:'رقم الملف',nextDirect:'التالي مباشرة',patientNumber:'المريض رقم',lastCall:'آخر استدعاء',recall:'🔔 إعادة الاستدعاء',callNext:'🔔 استدعاء التالي',callPatient:'🔔 استدعاء المريض',startActual:'▶ بدء وقت الدخول الفعلي',actualRunning:'✓ الوقت الفعلي يعمل',finishPatient:'✓ إنهاء المريض',startedAt:'بدأ',developerRights:'جميع الحقوق محفوظة — فكرة وتطوير يحيى هادي',ocrTitle:'📷 تحويل صورة المواعيد إلى قائمة مرضى',ocrHelp:'تتم قراءة الصورة داخل جهازك. راجع المسودة ثم ادمج الصفوف الصحيحة مباشرة في قائمة اليوم.',ocrPrivacy:'🔒 معالجة محلية — لا تُرفع الصورة',ocrChoose:'اختيار صورة من الجهاز',ocrDrop:'أو اسحب صورة جدول المواعيد هنا',ocrDropHint:'JPG أو PNG أو WEBP — حتى 20 MB',ocrNoFile:'لم يتم اختيار صورة',ocrRotate:'↻ تدوير الصورة 90°',ocrReady:'جاهز للاستخراج',ocrInitialHint:'اختر صورة واضحة يظهر فيها الجدول كاملًا.',ocrReviewTitle:'مسودة المراجعة',ocrReviewCaption:'يمكنك تعديل أي خانة قبل الدمج',ocrConfidence:'دقة القراءة',ocrStart:'بدء الاستخراج',ocrDownload:'تنزيل CSV',ocrMerge:'دمج في قائمة اليوم'},
  en:{documentTitle:'Best Care Clinic Reception Dashboard',pageTitle:'Best Care Dental Clinics',pageSubtitle:'Patient reception and tracking — live sync across devices',updateToday:"Update today's list",addPatient:'Add patient',screenMode:'Screen mode',installApp:'Install app',settings:'Settings ▾',imageOcr:'📷 Read appointment image',importCsv:'📥 Import CSV',exportCsv:'📤 Export CSV',testSync:'🧪 Test sync',clearToday:"🗑 Clear today's list",alertTitle:'Update alert',alertInactiveHint:'Send a note to the doctor',alertActiveHint:'Alert active — tap to manage',defaultAlert:'A new update was made to the appointment list',updateAvailable:'A new app update is available.',updateNow:'Update now',totalPatients:'Total patients',completed:'Completed',inTreatment:'In treatment',remaining:'Remaining',cancelled:'Cancelled',completionRate:'Completion rate',originalTime:'Original appointment',originalHint:'Kept according to the appointment schedule',actualDuration:'Actual treatment duration',actualStartHint:'Starts when the patient enters',upcomingPatients:'Upcoming patients',upcomingHint:'Cards resize automatically as appointments approach',addNewPatient:'Add new patient',editPatient:'Edit patient',add:'Add',editing:'Editing',formIntro:'Enter the appointment details and save; changes sync automatically across devices.',firstName:'Full name',fileNumber:'File number',appointmentDate:'Appointment date',startTime:'Start time',endTime:'End time',procedure:'Procedure',status:'Status',namePlaceholder:'Full patient name',filePlaceholder:'File number',procedurePlaceholder:'Example: Review, new consultation',resetFields:'Clear fields',cancelEdit:'Cancel editing',saveAdd:'Save and add patient',saveChanges:'Save changes',patientUpdated:'Patient updated',patientAdded:'Patient added',movingPatient:'Moving appointment…',dateMoveFailed:'Could not change appointment date',sourceSaveFailed:'Could not save the original day list',targetLoadFailed:'Could not load the new day list',targetSaveFailed:'Could not save the patient on the new day',patientList:'Daily patient list',searchPlaceholder:'Search by name, mobile, or file number',allStatuses:'All statuses',name:'Name',start:'Start',end:'End',action:'Actions',todayNotes:"Today's notes",notesPlaceholder:"Write today's notes...",exitFullscreen:'⤢ Exit fullscreen',bulkTitle:"Update today's list",bulkHelp:'One patient per line: full name, file number, start, end, procedure',cancel:'Cancel',saveList:'Save list',alertModalTitle:'🔔 Send update alert',alertModalHelp:'Write a short, clear note to appear immediately on connected devices.',alertMessage:'Alert message',alertPlaceholder:'Example: The next appointment was updated; please review the list',alertTip:'The alert appears in red and syncs live. Clear it after the doctor has reviewed it.',close:'Close',clearAlert:'Clear current alert',publishAlert:'Publish alert',noAppointments:'No appointments for this day',noUpcoming:'No upcoming patients',edit:'Edit',delete:'Delete',currentPatient:'Current patient',nextToCall:'Next to call',noCurrent:'No patient currently in treatment',noSchedule:'Add patients to start tracking',fileLabel:'File number',nextDirect:'Next',patientNumber:'Patient number',lastCall:'Last call',recall:'🔔 Recall',callNext:'🔔 Call next',callPatient:'🔔 Call patient',startActual:'▶ Start actual entry time',actualRunning:'✓ Actual timer running',finishPatient:'✓ Finish patient',startedAt:'Started',developerRights:'All rights reserved — Concept and development: Yahya Hadi',ocrTitle:'📷 Convert appointment image to patient list',ocrHelp:'The image is read on this device. Review the draft, then merge valid rows into today’s list.',ocrPrivacy:'🔒 Local processing — image is not uploaded',ocrChoose:'Choose image',ocrDrop:'or drop the appointment image here',ocrDropHint:'JPG, PNG, or WEBP — up to 20 MB',ocrNoFile:'No image selected',ocrRotate:'↻ Rotate image 90°',ocrReady:'Ready to extract',ocrInitialHint:'Choose a clear image showing the full table.',ocrReviewTitle:'Review draft',ocrReviewCaption:'Edit any field before merging',ocrConfidence:'Reading confidence',ocrStart:'Start extraction',ocrDownload:'Download CSV',ocrMerge:"Merge into today's list"}
};
const IOS_INSTALL_COPY={
  ar:{menu:'📱 تثبيت التطبيق على iPhone',title:'تثبيت التطبيق على iPhone',help:'أربع خطوات بسيطة من متصفح Safari — دون متجر التطبيقات.',steps:[['افتح الرابط في Safari','إذا كنت تستخدم Chrome، انسخ الرابط وافتحه في Safari أولًا.'],['اضغط زر المشاركة','اضغط رمز المربع والسهم ↑ أسفل شاشة Safari.'],['اختر «إضافة إلى الشاشة الرئيسية»','مرّر قائمة المشاركة إلى أسفل إذا لم يظهر الخيار مباشرة.'],['اضغط «إضافة»','ستظهر أيقونة Best Care على الشاشة الرئيسية وتفتح كتطبيق مستقل.']],note:'مهم: استخدم Safari للتثبيت. بعد التثبيت افتح التطبيق من الأيقونة الجديدة، وستبقى المزامنة مرتبطة بنفس رابط العيادة.',shareTitle:'مشاركة التطبيق مع جهاز آخر',shareText:'انسخ الرابط وأرسله لمستخدم iPhone، ثم يتبع الخطوات أعلاه.',copy:'نسخ رابط التطبيق',close:'تم، فهمت الخطوات',copiedTitle:'تم نسخ الرابط',copiedText:'أرسله الآن إلى مستخدم iPhone لفتح التطبيق وتثبيته.',alreadyTitle:'التطبيق مثبت',alreadyText:'أنت تستخدم التطبيق الآن من وضع الشاشة المستقلة.'},
  en:{menu:'📱 Install on iPhone',title:'Install the app on iPhone',help:'Four simple steps in Safari — no App Store required.',steps:[['Open the link in Safari','If you are using Chrome, copy the link and open it in Safari first.'],['Tap the Share button','Tap the square-with-up-arrow icon at the bottom of Safari.'],['Choose “Add to Home Screen”','Scroll down in the Share sheet if the option is not immediately visible.'],['Tap “Add”','The Best Care icon will appear on your Home Screen and open as a standalone app.']],note:'Important: use Safari to install. Then open the new icon; live sync continues through the same clinic link.',shareTitle:'Share the app with another device',shareText:'Copy the link and send it to the iPhone user, then follow the steps above.',copy:'Copy app link',close:'Done, I understand',copiedTitle:'Link copied',copiedText:'Send it to the iPhone user to open and install the app.',alreadyTitle:'App installed',alreadyText:'You are already using the standalone app.'}
};
const els={datePicker:$('datePicker'),syncBadge:$('syncBadge'),presenceBadge:$('presenceBadge'),settingsBtn:$('settingsBtn'),settingsMenu:$('settingsMenu'),csvInput:$('csvInput'),patientRows:$('patientRows'),notes:$('notes'),search:$('searchInput'),filter:$('filterStatus'),alertRow:$('alertRow'),alertText:$('alertText'),alertRowDismissBtn:$('alertRowDismissBtn'),alertBtn:$('alertBtn'),alertBtnHint:$('alertBtnHint'),alertMessageInput:$('alertMessageInput'),clearAlertBtn:$('clearAlertBtn'),alertTargetClinic:$('alertTargetClinic'),alertClinicPicker:$('alertClinicPicker'),alertTargetSummary:$('alertTargetSummary')};
let selectedDate=''; let patients=[]; let notes=''; let updateAlert={active:false,message:'',updatedAt:0,kind:''}; let manualAlert={active:false,message:'',updatedAt:0,kind:'manual',scope:'all',targetClinicId:'',targetClinicLabel:''}; let editingId=null; let pendingCompletionId=null; let pendingReviewId=null; let pendingAftercareId=null; let aftercareLink=null; let aftercareLinkOrderAt=0; let aftercareLinkDocumentId=''; let aftercareLoadGeneration=0; let aftercareWhatsappOpened=false; let pendingAftercareCompletionAction=null; let adminQueueMinuteKey=''; const requestedLang=new URLSearchParams(location.search).get('lang');let lang=requestedLang==='en'?'en':requestedLang==='ar'?'ar':localStorage.getItem('bestcare_lang')||'ar';
let manualAlertFetchedAt=0;
// Admin pulse: one light request reports which areas changed so the separate
// periodic calls can wait. While it is healthy each area keeps only a slow
// safety refresh; if it fails, every area returns to its normal schedule.
const ADMIN_PULSE_SAFETY_MS=30*60*1000;
let adminPulse={healthy:false,started:false,timer:null,busy:false,signatures:null,failures:0,lastAt:0};
const pulseDelay=normal=>adminPulse.healthy?ADMIN_PULSE_SAFETY_MS:normal;
let audioContext=null;
let presence={online:0,administration:0,clinics:0,desktop:0,mobile:0,tablet:0,byClinic:{},updatedAt:0,timer:null,started:false,busy:false,error:''};
let adminPatientHub={records:[],updatedAt:0,date:'',loading:false,error:'',timer:null,started:false};
let appointmentRequests={items:[],timer:null,started:false,busy:false,lastNewestAt:Number(sessionStorage.getItem('bestcare_appointment_request_seen_at')||0),peekTimer:null};
let appointmentRequestChannel=null;
let doctorAlertPeekTimer=null;
let alertAutoHideTimer=null;
let dismissedAlertKeys=new Set((()=>{try{const saved=JSON.parse(sessionStorage.getItem('bestcare_dismissed_alerts')||'[]');return Array.isArray(saved)?saved:[]}catch{return[]}})());
const alertFirstSeenAt=new Map();
let lastDoctorFloatingAlertAt=Number(sessionStorage.getItem('bestcare_doctor_alert_seen_at')||0);
let treatmentPlanRegistry={records:{},aliases:{},revision:0,updatedAt:0,lastFetchedAt:0};
let treatmentPlanCenter={records:{},aliases:{},loading:false,error:'',loadedAt:0};
let operationsCenter={filter:'all',labCases:[],labLoading:false,labError:'',labLoadedAt:0,prescriptions:[],prescriptionsLoading:false,prescriptionsError:'',prescriptionsLoadedAt:0,prescriptionsTimer:null,prescriptionsStarted:false};
let patientIdentityDirectory={records:{},revision:0,updatedAt:0,loading:false,error:''};
let patientIdentityAliasIndex=new Map();
let patientIdentityRemote={query:'',matches:[],loading:false,error:'',timer:null,requestId:0};
let patientIdentityDisplayLimit=120;
let patientDirectoryReviewOnly=false;
let patientDirectoryImportDraft={fileName:'',rows:[],validRows:[],invalidRows:[]};
let patientProfileState={lookup:null,profile:null,loading:false,error:'',tab:'appointments'};
let patientScheduleDraft=null;
const patientSummaryCache=window.BestCarePatientSummary.createCache();
let patientSummaryOpen=null;
let patientSummaryRequest=Promise.resolve();
let labCasesState={cases:[],revision:0,updatedAt:0,lastFetchedAt:0,loading:false};
const REQUESTED_VIEW=new URLSearchParams(location.search).get('view');
const VIEW_MODE=REQUESTED_VIEW==='admin'?'admin':'clinic';
const ACTIVE_CLINIC_ID=/^clinic-([1-9]|1[0-5])$/.test(new URLSearchParams(location.search).get('clinic')||'')?new URLSearchParams(location.search).get('clinic'):'clinic-1';
const NEED_ROLE_CHOICE=!['admin','clinic'].includes(REQUESTED_VIEW);
const clinicNumber=id=>Math.max(1,Math.min(15,Number(String(id||'clinic-1').split('-')[1])||1));
const defaultClinic=index=>({id:`clinic-${index}`,name:`العيادة ${index}`,doctorName:'',roomNumber:String(index),active:index===1});
let clinicDirectory=Array.from({length:15},(_,index)=>defaultClinic(index+1));
let currentClinic={...clinicDirectory[clinicNumber(ACTIVE_CLINIC_ID)-1]};
const tr=key=>I18N[lang]?.[key]??I18N.ar[key]??key;
let authChallenge=''; let authLastActivity=0; let authKeepAliveAt=0; let authReady=false; let authMethod='email'; let localStateHydrated=false; let authUser=null;
let adminQuickPlans={plans:[],loading:false,refreshAgain:false,error:'',loaded:false,suspended:false,timer:null,generation:0,renderedKey:'',deleting:[],removed:[],deleteNotice:'',deleteFailed:false};
function setupEmailAuth(){const step=$('authRequestStep'),phone=$('authPhone');if(!step||!phone||$('authEmail'))return;const methods=document.createElement('div');methods.className='auth-methods';methods.innerHTML='<label><input type="radio" name="authMethod" value="email" checked> البريد الإلكتروني</label><label><input type="radio" name="authMethod" value="phone"> الجوال</label>';const emailLabel=document.createElement('label');emailLabel.id='authEmailLabel';emailLabel.innerHTML='البريد الإلكتروني<input id="authEmail" type="email" autocomplete="email" placeholder="name@example.com">';step.insertBefore(methods,phone.parentElement);step.insertBefore(emailLabel,phone.parentElement);phone.parentElement.id='authPhoneLabel';phone.parentElement.hidden=true;methods.querySelectorAll('input').forEach(input=>input.addEventListener('change',()=>{authMethod=input.value;emailLabel.hidden=authMethod!=='email';phone.parentElement.hidden=authMethod!=='phone'}));}
const localizeAuthError=message=>{const text=String(message||'');if(lang!=='en')return text;const map={'اسم المستخدم أو كلمة المرور غير صحيحة':'Incorrect username or password.','اسم المستخدم أو كلمة المرور غير صحيحة.':'Incorrect username or password.','اسم المستخدم أو كلمة المرور غير صحيحة. أعد كتابة كلمة المرور الجديدة يدويًا.':'Incorrect username or password. Enter the current password manually.','كلمة المرور الحالية غير صحيحة.':'The current password is incorrect.','يجب أن تكون كلمة المرور الجديدة 12 خانة على الأقل.':'The new password must contain at least 12 characters.','اختر كلمة مرور جديدة مختلفة.':'Choose a different new password.','محاولات كثيرة. حاول لاحقًا.':'Too many attempts. Try again later.','طلبات كثيرة لرمز التحقق. حاول لاحقًا.':'Too many verification-code requests. Try again later.','تعذر الوصول إلى خدمة الدخول. تحقق من الاتصال ثم أعد المحاولة.':'Could not reach the sign-in service. Check the connection and try again.','خدمة الدخول غير متاحة في النسخة المنشورة. يلزم إعادة نشر المشروع من GitHub مع وظائف Netlify.':'The sign-in service is unavailable in this deployment. Redeploy the project with its server functions.','تعذر الاتصال بخدمة الدخول':'Could not connect to the sign-in service','استجابة خدمة الدخول غير مكتملة. أعد تحميل التطبيق بعد اكتمال النشر.':'The sign-in response is incomplete. Reload after deployment finishes.'};return map[text]||text};
const authErrorMessage=message=>{const node=$('authError');if(node)node.textContent=localizeAuthError(message)};
async function authRequest(path,options={}){
  let response;
  try{
    response=await fetch(`/api/auth${path}`,{credentials:'include',cache:'no-store',...options});
  }catch{
    throw new Error(lang==='en'?'Could not reach the sign-in service. Check the connection and try again.':'تعذر الوصول إلى خدمة الدخول. تحقق من الاتصال ثم أعد المحاولة.');
  }
  const contentType=String(response.headers.get('content-type')||'').toLowerCase();
  let data={};
  if(contentType.includes('application/json')){
    try{data=await response.json()}catch{}
  }
  if(!response.ok&&response.status!==401){
    const unavailable=response.status>=500||!contentType.includes('application/json');
    throw new Error(data.error||(unavailable?(lang==='en'?'The sign-in service is unavailable in this deployment. Redeploy the project with its server functions.':'خدمة الدخول غير متاحة في النسخة المنشورة. يلزم إعادة نشر المشروع من GitHub مع وظائف Netlify.'):(lang==='en'?'Could not connect to the sign-in service':'تعذر الاتصال بخدمة الدخول')));
  }
  if(response.ok&&!contentType.includes('application/json'))throw new Error(lang==='en'?'The sign-in response is incomplete. Reload after deployment finishes.':'استجابة خدمة الدخول غير مكتملة. أعد تحميل التطبيق بعد اكتمال النشر.');
  return{response,data};
}
function setProtectedUiLocked(locked){
  const app=document.querySelector('.app');
  if(app){
    app.toggleAttribute('inert',locked);
    app.setAttribute('aria-hidden',locked?'true':'false');
  }
  const gate=$('authGate');
  if(gate)gate.setAttribute('aria-hidden',locked?'false':'true');
  if(locked){
    document.querySelectorAll('.modal.open').forEach(modal=>{
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden','true');
    });
    modalReturnFocus?.clear?.();
  }
}
function startSyncAfterAuth(){
  if(!localStateHydrated){
    cleanupOldLocalPatientData();
    loadLocal(selectedDate);
    localStateHydrated=true;
  }
  if(window.__syncStarted)return;
  window.__syncStarted=true;
  startAutomaticSync().catch(error=>{console.error('Automatic synchronization failed to start',error);sync.error=String(error?.message||error);setBadge('error',lang==='en'?'Auto sync failed — retrying':'تعذر بدء المزامنة — ستتم إعادة المحاولة',sync.error);scheduleAutomaticSync(syncCadence().workHours?30000:syncCadence().delay)})
}
function unlockApp(user=null){
  authUser=user||authUser;
  const assignedClinic=/^clinic-([1-9]|1[0-5])$/.test(String(authUser?.clinicId||''))?String(authUser.clinicId):'clinic-1';
  // حساب الاستقبال (وظيفة reception) يفتح شاشة الاستقبال لعيادته فقط؛ الصلاحية تُفرض في الخادم أيضًا
  const receptionDesk=authUser?.role==='clinic'&&authUser?.jobTitle==='reception'&&VIEW_MODE==='admin'&&new URLSearchParams(location.search).get('desk')==='reception'&&ACTIVE_CLINIC_ID===assignedClinic;
  if(authUser?.role==='clinic'&&!receptionDesk&&(authUser?.jobTitle==='reception'||VIEW_MODE!=='clinic'||ACTIVE_CLINIC_ID!==assignedClinic)){
    location.replace(authUser?.jobTitle==='reception'?`./index.html?view=admin&desk=reception&clinic=${encodeURIComponent(assignedClinic)}`:viewUrl('clinic',assignedClinic));
    return;
  }
  document.body.classList.toggle('role-clinic',authUser?.role==='clinic');
  document.body.classList.toggle('role-admin',authUser?.role==='admin');
  document.body.classList.remove('auth-checking','auth-locked');
  $('authGate').hidden=true;
  setProtectedUiLocked(false);
  authReady=true;
  authLastActivity=Date.now();
  authKeepAliveAt=Date.now();
  if(audioContext)playLoginSignature();
  startAuthIdleProtection();
  startPresence();
  keepPushSubscriptionAlive();
  loadClinicDirectory().catch(error=>console.warn('Clinic directory unavailable',error)).finally(()=>{
    startSyncAfterAuth();
    if(VIEW_MODE==='admin'&&authUser?.role==='admin'){startAdminPulse();startAdminQuickPlanInbox();startAdminPatientHub();startAppointmentRequests();startOperationsPrescriptionPolling();refreshOperationsLabCases().catch(()=>{});refreshPatientIdentityDirectory().catch(()=>{})}
    if(NEED_ROLE_CHOICE&&authUser?.role==='admin')requestAnimationFrame(()=>openRoleChoice());
  });
}
function lockApp(message='انتهت الجلسة بسبب الخمول. سجّل الدخول مرة أخرى.'){
  /* طلب المالك 2026-12-13: كل خروج يعيد العرض الافتراضي للجهاز (الكمبيوتر يعود لعرض الكمبيوتر) */
  try{localStorage.removeItem('bestcare_view_mode')}catch{}
  try{window.dispatchEvent(new Event('bestcare:viewmode'))}catch{}
  stopPresence(false);
  stopAdminQuickPlanInbox();
  stopAdminPatientHub();
  stopAppointmentRequests();
  stopOperationsPrescriptionPolling();
  authReady=false;
  authUser=null;
  patientSummaryOpen=null;patientSummaryCache.clear();patientSummaryRequest=Promise.resolve();
  purgeSensitiveLocalData();
  clearTimeout(sync?.autoTimer);
  clearTimeout(sync?.pushTimer);
  sync.autoStarted=false;
  window.__syncStarted=false;
  localStateHydrated=false;
  patients=[];notes='';updateAlert={active:false,message:'',updatedAt:0,kind:''};manualAlert=normalizeManualAlert(null);manualAlertFetchedAt=0;
  if(els.notes)els.notes.value='';
  treatmentPlanRegistry={records:{},aliases:{},revision:0,updatedAt:0,lastFetchedAt:0};
  patientIdentityDirectory={records:{},revision:0,updatedAt:0,loading:false,error:''};
  render();
  document.body.classList.remove('auth-checking');
  document.body.classList.add('auth-locked');
  $('authGate').hidden=false;
  setProtectedUiLocked(true);
  $('authRequestStep').hidden=false;
  $('authVerifyStep').hidden=true;
  if($('authCode'))$('authCode').value='';
  // Never keep or reuse a password filled by an old browser/PWA session.
  if($('authPassword'))$('authPassword').value='';
  document.querySelectorAll('#changePasswordModal input[type="password"]').forEach(input=>{input.value=''});
  authErrorMessage(message);
  requestAnimationFrame(()=>$('authUsername')?.focus());
}
async function initAuth(){document.body.classList.add('auth-checking');document.body.classList.remove('auth-locked');$('authGate').hidden=true;try{const {response,data}=await authRequest('?action=session');if(!data.enabled){lockApp(lang==='en'?'Protection is not enabled yet. AUTH_ENABLED must be configured before using the app.':'الحماية غير مفعّلة بعد. يجب ضبط AUTH_ENABLED في Netlify قبل استخدام التطبيق.');return}if(data.authenticated){unlockApp(data.user);return}lockApp('')}catch(error){lockApp(error.message||(lang==='en'?'Could not verify the session':'تعذر التحقق من الجلسة'))}}
async function requestAuthOtp(){prepareAudio();const username=$('authUsername').value.trim(),password=$('authPassword').value;if(!username||!password){authErrorMessage(lang==='en'?'Enter the username and password.':'أدخل اسم المستخدم وكلمة المرور.');return}authErrorMessage(lang==='en'?'Signing in…':'جارٍ تسجيل الدخول…');try{const {data}=await authRequest('?action=password-login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username,password})});if(!data.ok){if($('authPassword'))$('authPassword').value='';authErrorMessage(data.error||(lang==='en'?'Incorrect username or password. Enter the current password manually.':'اسم المستخدم أو كلمة المرور غير صحيحة. أعد كتابة كلمة المرور الجديدة يدويًا.'));return}if($('authPassword'))$('authPassword').value='';unlockApp(data.user)}catch(error){if($('authPassword'))$('authPassword').value='';authErrorMessage(error.message)}}
async function verifyAuthOtp(){const code=$('authCode').value.trim();if(!/^\d{4}$/.test(code)){authErrorMessage('أدخل رمز التحقق المكوّن من 4 أرقام.');return}authErrorMessage('جارٍ التحقق…');try{const {data}=await authRequest('?action=verify-otp',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({challengeId:authChallenge,code})});if(!data.ok){authErrorMessage(data.error||'الرمز غير صحيح أو منتهي.');return}unlockApp(data.user)}catch(error){authErrorMessage(error.message)}}
function openUsersModal(){openModal('usersModal');$('usersError').textContent='';mountUserJobTitleField();loadUsersList()}
function mountUserJobTitleField(){
  if($('newJobTitle'))return;const role=$('newRole');if(!role)return;
  const label=document.createElement('label');label.id='newJobTitleLabel';
  label.innerHTML=`${lang==='en'?'Job':'الوظيفة'}<select id="newJobTitle"><option value="doctor">${lang==='en'?'Doctor':'طبيب'}</option><option value="nurse">${lang==='en'?'Dental assistant (can approve quick plans)':'مساعدة الطبيب (تعتمد الخطط السريعة)'}</option><option value="reception">${lang==='en'?'Reception':'استقبال'}</option></select>`;
  role.closest('label')?.insertAdjacentElement('afterend',label);
  const sync=()=>{label.hidden=role.value==='admin'};role.addEventListener('change',sync);sync();
}
// Admin user list: suspend or reactivate an account. Suspending ends its open
// sessions at once; nothing the user recorded is deleted.
async function loadUsersList(){
  const card=$('usersModal')?.querySelector('.modal-card');if(!card)return;
  let box=$('usersListBox');
  if(!box){box=document.createElement('section');box.id='usersListBox';box.className='users-list-box';card.appendChild(box);box.addEventListener('click',event=>{const button=event.target.closest('[data-user-status]');if(button)setUserStatus(button.dataset.userStatus,button.dataset.disable==='1',button)})}
  box.innerHTML=`<h4>${lang==='en'?'Current users':'المستخدمون الحاليون'}</h4><p class="users-list-note">${lang==='en'?'Loading…':'جارٍ التحميل…'}</p>`;
  try{
    const {response,data}=await authRequest('?action=users-list');
    if(!response.ok)throw new Error(data.error||'');
    const users=Array.isArray(data.users)?data.users:[];
    const jobLabel=job=>(lang==='en'?{doctor:'Doctor',nurse:'Dental assistant',reception:'Reception'}:{doctor:'طبيب',nurse:'مساعدة الطبيب',reception:'استقبال'})[job]||'';
    const roleLabel=user=>user.role==='admin'?(lang==='en'?'Administration':'الإدارة'):`${jobLabel(user.jobTitle)?`${jobLabel(user.jobTitle)} · `:''}${lang==='en'?'Clinic':'العيادة'} ${escapeHtml(String(user.clinicId||'').replace('clinic-',''))}`;
    box.innerHTML=`<h4>${lang==='en'?'Current users':'المستخدمون الحاليون'} <b>${users.filter(user=>!user.disabled).length}</b></h4><p class="users-list-note">${lang==='en'?'Users sign in with a one-time code to their phone or email, so there is no personal password to reset. Suspending ends every open session of that account immediately; its records stay.':'يدخل المستخدمون برمز تحقق يصل للجوال أو البريد، فلا توجد كلمة مرور شخصية لإعادة تعيينها. الإيقاف ينهي كل جلسات الحساب فورًا، وتبقى سجلاته محفوظة.'}</p><ul class="users-list">${users.map(user=>`<li class="${user.disabled?'is-disabled':''}"><div><strong>${escapeHtml(user.displayName)}</strong><small><bdi dir="ltr">@${escapeHtml(user.username)}</bdi> · ${roleLabel(user)}${user.contact?` · <bdi dir="ltr">${escapeHtml(user.contact)}</bdi>`:''}</small></div><span class="users-status">${user.disabled?(lang==='en'?'Suspended':'موقوف'):(lang==='en'?'Active':'نشط')}</span>${user.bootstrap||user.username===authUser?.username?`<span class="users-locked">${lang==='en'?'Main account':'الحساب الرئيسي'}</span>`:`<button type="button" data-user-status="${escapeHtml(user.username)}" data-disable="${user.disabled?'0':'1'}" class="${user.disabled?'':'danger'}">${user.disabled?(lang==='en'?'▶ Reactivate':'▶ إعادة تفعيل'):(lang==='en'?'⏸ Suspend':'⏸ إيقاف')}</button>`}</li>`).join('')}</ul>`;
  }catch(error){box.innerHTML=`<h4>${lang==='en'?'Current users':'المستخدمون الحاليون'}</h4><p class="users-list-note auth-error">${escapeHtml(error.message||(lang==='en'?'Could not load users.':'تعذر تحميل المستخدمين.'))}</p>`}
}
async function setUserStatus(username,disable,button){
  if(disable&&!confirm(lang==='en'?`Suspend @${username}? Their open sessions end now.`:`إيقاف الحساب @${username}؟ ستنتهي جلساته المفتوحة الآن.`))return;
  button.disabled=true;
  try{
    const {response,data}=await authRequest('?action=user-status',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username,disabled:disable})});
    if(!response.ok)throw new Error(data.error||'');
    toast(disable?(lang==='en'?'Account suspended':'تم إيقاف الحساب'):(lang==='en'?'Account reactivated':'أُعيد تفعيل الحساب'),disable?(lang==='en'?`Sessions ended: ${data.ended||0}`:`الجلسات المنتهية: ${data.ended||0}`):`@${username}`);
    loadUsersList();
  }catch(error){button.disabled=false;toast(lang==='en'?'Could not update the account':'تعذر تحديث الحساب',String(error.message||''))}
}
function ensureChangePasswordButton(){
  if($('changePasswordBtn'))return $('changePasswordBtn');
  const button=document.createElement('button');button.id='changePasswordBtn';button.className='admin-only';button.type='button';
  $('usersBtn')?.insertAdjacentElement('afterend',button);
  return button;
}
function renderChangePasswordCopy(){
  if(!$('changePasswordModal'))return;
  setText('#changePasswordTitle',lang==='en'?'🔐 Change password':'🔐 تعديل كلمة المرور');
  setText('#changePasswordHelp',lang==='en'?'Enter the current administration password, then choose a new password containing at least 12 characters. It will apply to the next sign-in and will not close sessions already open.':'أدخل كلمة مرور الإدارة الحالية، ثم اختر كلمة جديدة مكونة من 12 خانة على الأقل. تطبق عند الدخول القادم ولا تغلق الجلسات المفتوحة.');
  setText('#currentPasswordLabel',lang==='en'?'Current password':'كلمة المرور الحالية');
  setText('#newPasswordLabel',lang==='en'?'New password':'كلمة المرور الجديدة');
  setText('#confirmPasswordLabel',lang==='en'?'Confirm new password':'تأكيد كلمة المرور');
  setText('#changePasswordCancelBtn',lang==='en'?'Cancel':'إلغاء');
  setText('#savePasswordBtn',lang==='en'?'Save password':'حفظ كلمة المرور');
}
function ensureChangePasswordModal(){
  if($('changePasswordModal'))return $('changePasswordModal');
  const modal=document.createElement('div');modal.id='changePasswordModal';modal.className='modal';modal.innerHTML=`<div class="modal-card password-change-card" role="dialog" aria-modal="true" aria-labelledby="changePasswordTitle"><h3 id="changePasswordTitle"></h3><p id="changePasswordHelp"></p><div class="grid password-change-grid"><label class="full"><span id="currentPasswordLabel"></span><input id="currentPasswordInput" type="password" autocomplete="current-password" maxlength="128"></label><label><span id="newPasswordLabel"></span><input id="newPasswordInput" type="password" autocomplete="new-password" minlength="12" maxlength="128"></label><label><span id="confirmPasswordLabel"></span><input id="confirmPasswordInput" type="password" autocomplete="new-password" minlength="12" maxlength="128"></label></div><p id="changePasswordError" class="auth-error" aria-live="polite"></p><div class="modal-actions"><button id="changePasswordCancelBtn" type="button"></button><button id="savePasswordBtn" type="button" class="primary"></button></div></div>`;
  document.body.appendChild(modal);
  $('changePasswordCancelBtn').addEventListener('click',()=>closeModal('changePasswordModal'));
  $('savePasswordBtn').addEventListener('click',saveChangedPassword);
  $('confirmPasswordInput').addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();saveChangedPassword()}});
  renderChangePasswordCopy();
  return modal;
}
function openChangePasswordModal(){
  setSettingsMenuOpen(false);
  ensureChangePasswordModal();
  ['currentPasswordInput','newPasswordInput','confirmPasswordInput'].forEach(id=>{if($(id))$(id).value=''});
  $('changePasswordError').textContent='';
  openModal('changePasswordModal');
  requestAnimationFrame(()=>$('currentPasswordInput')?.focus());
}
async function saveChangedPassword(){
  const currentPassword=$('currentPasswordInput').value;
  const newPassword=$('newPasswordInput').value;
  const confirmation=$('confirmPasswordInput').value;
  const error=$('changePasswordError'),button=$('savePasswordBtn');
  error.textContent='';
  if(!currentPassword||!newPassword||!confirmation){error.textContent=lang==='en'?'Complete all password fields.':'أكمل جميع حقول كلمة المرور.';return}
  if(newPassword.length<12){error.textContent=lang==='en'?'The new password must contain at least 12 characters.':'يجب أن تكون كلمة المرور الجديدة 12 خانة على الأقل.';return}
  if(newPassword!==confirmation){error.textContent=lang==='en'?'The new password and confirmation do not match.':'كلمة المرور الجديدة وتأكيدها غير متطابقين.';return}
  button.disabled=true;error.textContent=lang==='en'?'Saving securely…':'جارٍ الحفظ الآمن…';
  try{
    const {data}=await authRequest('?action=change-password',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({currentPassword,newPassword})});
    if(!data.ok){error.textContent=localizeAuthError(data.error||(lang==='en'?'Could not change the password.':'تعذر تعديل كلمة المرور.'));return}
    ['currentPasswordInput','newPasswordInput','confirmPasswordInput'].forEach(id=>{if($(id))$(id).value=''});
    closeModal('changePasswordModal');
    toast(lang==='en'?'Password updated':'تم تعديل كلمة المرور',lang==='en'?'Use the new password the next time you sign in.':'استخدم كلمة المرور الجديدة عند تسجيل الدخول القادم.');
  }catch(saveError){error.textContent=localizeAuthError(saveError.message)}
  finally{button.disabled=false}
}
function normalizeClinicDirectory(items){
  const source=new Map((Array.isArray(items)?items:[]).map(item=>[String(item?.id||''),item]));
  return Array.from({length:15},(_,offset)=>{
    const fallback=defaultClinic(offset+1),saved=source.get(fallback.id)||{};
    return {...fallback,name:String(saved.name||fallback.name).slice(0,80),doctorName:String(saved.doctorName||'').slice(0,80),roomNumber:String(saved.roomNumber||fallback.roomNumber).slice(0,20),active:fallback.id==='clinic-1'?true:Boolean(saved.active)};
  });
}
function clinicDisplayName(clinic,{compact=false}={}){
  const name=String(clinic?.name||`العيادة ${clinicNumber(clinic?.id)}`);
  const room=String(clinic?.roomNumber||clinicNumber(clinic?.id));
  const doctor=String(clinic?.doctorName||'').trim();
  const doctorEn=/^(?:dr\.?|doctor)\s/i.test(doctor)?doctor:`Dr. ${doctor}`;
  const doctorAr=/^(?:د\.?|الدكتور)\s*/.test(doctor)?doctor:`د. ${doctor}`;
  if(lang==='en')return `${name} · Room ${room}${doctor&&!compact?` · ${doctorEn}`:''}`;
  return `${name} · رقم ${room}${doctor&&!compact?` · ${doctorAr}`:''}`;
}
function renderClinicSwitcher(){
  const active=clinicDirectory.filter(clinic=>clinic.active);
  currentClinic={...(clinicDirectory.find(clinic=>clinic.id===ACTIVE_CLINIC_ID)||defaultClinic(clinicNumber(ACTIVE_CLINIC_ID)))};
  const selector=$('clinicSwitcher'),wrap=$('clinicSwitcherWrap');
  if(selector){
    selector.innerHTML=active.map(clinic=>`<option value="${clinic.id}">${escapeHtml(clinicDisplayName(clinic,{compact:true}))}</option>`).join('');
    if(active.some(clinic=>clinic.id===ACTIVE_CLINIC_ID))selector.value=ACTIVE_CLINIC_ID;
  }
  if(wrap)wrap.hidden=active.length<=1;
  if($('currentClinicContext'))$('currentClinicContext').textContent=clinicDisplayName(currentClinic);
  renderPresence();
}
function roleClinicOptionLabel(clinic){
  const name=String(clinic?.name||`العيادة ${clinicNumber(clinic?.id)}`).trim();
  const room=String(clinic?.roomNumber||clinicNumber(clinic?.id)).trim();
  const doctor=String(clinic?.doctorName||'').trim();
  const doctorEn=/^(?:dr\.?|doctor)\s/i.test(doctor)?doctor:`Dr. ${doctor}`;
  const doctorAr=/^(?:د\.?|الدكتور)\s*/.test(doctor)?doctor:`د. ${doctor}`;
  if(lang==='en')return doctor?`${name} — Room ${room} — ${doctorEn}`:`${name} — Room ${room} — No doctor assigned`;
  return doctor?`${name} — عيادة رقم ${room} — ${doctorAr}`:`${name} — عيادة رقم ${room} — لم يحدد طبيب`;
}
function resetClinicRolePicker(){
  $('clinicRolePicker').hidden=true;
  document.querySelector('.clinic-option')?.classList.remove('is-selected');
  $('roleClinicSelect').value='';
  $('roleClinicContinueBtn').disabled=true;
  $('roleClinicError').textContent='';
}
function syncCombinedClinicDoctorPicker(){
  const clinic=clinicDirectory.find(item=>item.active&&item.id===$('roleClinicSelect').value);
  const doctor=String(clinic?.doctorName||'').trim();
  $('roleClinicContinueBtn').disabled=!clinic||!doctor;
  $('roleClinicError').textContent=clinic&&!doctor
    ?(lang==='en'?'No doctor is assigned to this clinic. Add the doctor from Administration → Settings → Clinics.':'لا يوجد طبيب مسجل لهذه العيادة. أضف الطبيب من صفحة الإدارة ← الإعدادات ← العيادات.')
    :'';
}
function renderClinicRolePicker(){
  const active=clinicDirectory.filter(clinic=>clinic.active);
  $('roleClinicSelect').innerHTML=`<option value="">${lang==='en'?'Choose clinic and doctor':'اختر العيادة والطبيب'}</option>${active.map(clinic=>`<option value="${clinic.id}"${String(clinic.doctorName||'').trim()?'':' disabled'}>${escapeHtml(roleClinicOptionLabel(clinic))}</option>`).join('')}`;
  $('roleClinicSelect').value='';
  syncCombinedClinicDoctorPicker();
  if(active.length&&!active.some(clinic=>String(clinic.doctorName||'').trim())){
    $('roleClinicError').textContent=lang==='en'?'No active clinic has an assigned doctor. Add one from Administration → Settings → Clinics.':'لا توجد عيادة مفعلة مرتبطة بطبيب. أضف الطبيب من صفحة الإدارة ← الإعدادات ← العيادات.';
  }
}
async function openClinicRolePicker(){
  $('clinicRolePicker').hidden=false;
  document.querySelector('.clinic-option')?.classList.add('is-selected');
  $('roleClinicError').textContent=lang==='en'?'Loading clinics…':'جارٍ تحميل العيادات…';
  try{
    await loadClinicDirectory({redirect:false});
    renderClinicRolePicker();
    $('roleClinicSelect').focus();
  }catch(error){
    renderClinicRolePicker();
    $('roleClinicError').textContent=lang==='en'?'Clinics could not be loaded. Check the connection and try again.':'تعذر تحميل العيادات. تحقق من الاتصال وحاول مرة أخرى.';
  }
}
// Extra tasks on the "choose your task" screen: the nurse's quick plan and the lab.
function mountExtraRoleOptions(){
  const options=document.querySelector('#roleModal .role-options');if(!options)return;
  const items=[[`index.html?view=admin&desk=reception&clinic=${encodeURIComponent(ACTIVE_CLINIC_ID)}`,'🛎️',lang==='en'?'Reception':'الاستقبال',lang==='en'?'Check patients in, follow the queue and receive payment orders.':'تسجيل وصول المرضى ومتابعة الدور واستلام أوامر الدفع.'],['quick-plan.html','📝',lang==='en'?'Quick plans':'شاشة الخطط السريعة',lang==='en'?'Pick teeth and procedures; the plan goes to coordination.':'اختيار الأسنان والإجراءات، وتُرسل الخطة للتنسيق.']];
  options.querySelectorAll('[data-role-link]').forEach(node=>node.remove());
  setText('#rolePrivacyNote',lang==='en'?'Each task opens its own screen; all of them share the same live, synchronized data.':'كل مهمة تفتح واجهتها المستقلة، وكلها تعمل على البيانات نفسها بمزامنة مباشرة.');
  items.forEach(([href,icon,title,help])=>{const link=document.createElement('a');link.className='role-option extra-role-option';link.dataset.roleLink=href;link.href=`./${href}`;link.innerHTML=`<span class="role-icon">${icon}</span><span><strong>${escapeHtml(title)}</strong><small>${escapeHtml(help)}</small></span>`;options.appendChild(link)});
}
function openRoleChoice({clinic=false}={}){
  resetClinicRolePicker();
  mountExtraRoleOptions();
  openModal('roleModal');
  if(clinic)openClinicRolePicker();
}
async function loadClinicDirectory({redirect=true}={}){
  const response=await request('/api/clinics');
  if(response.status===401){lockApp('انتهت الجلسة. سجّل الدخول مرة أخرى.');throw new Error('Authentication required')}
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error||'تعذر تحميل إعدادات العيادات');
  clinicDirectory=normalizeClinicDirectory(data.clinics);
  if(authUser?.role==='clinic'){
    const assignedClinic=String(authUser.clinicId||'');
    clinicDirectory=clinicDirectory.map(clinic=>({
      ...clinic,
      active:clinic.id===assignedClinic,
      doctorName:clinic.id===assignedClinic
        ?String(clinic.doctorName||authUser.displayName||authUser.username||'').slice(0,80)
        :clinic.doctorName
    }));
  }
  const active=clinicDirectory.filter(clinic=>clinic.active);
  if(redirect&&!active.some(clinic=>clinic.id===ACTIVE_CLINIC_ID)){
    const params=new URLSearchParams(location.search);
    params.set('clinic',(active[0]||defaultClinic(1)).id);
    location.replace(`${location.pathname}?${params.toString()}`);
    return;
  }
  renderClinicSwitcher();
  syncAdminHubClinicOptions();
}
function renderClinicDirectoryEditor(){
  const active=clinicDirectory.filter(clinic=>clinic.active);
  $('clinicCapacity').textContent=lang==='en'?`${active.length} of 15`:`${active.length} من 15`;
  $('addClinicSlotBtn').disabled=active.length>=15;
  $('clinicDirectoryList').innerHTML=active.map(clinic=>{
    const number=clinicNumber(clinic.id),isPrimary=number===1,isCurrent=clinic.id===ACTIVE_CLINIC_ID;
    return `<div class="clinic-config-row" data-clinic-row="${clinic.id}">
      <div class="clinic-slot"><span>عيادة</span><strong>${number}</strong></div>
      <label>اسم العيادة<input data-clinic-field="name" maxlength="80" value="${escapeHtml(clinic.name)}" placeholder="مثال: عيادة التركيبات"></label>
      <label>رقم العيادة<input data-clinic-field="roomNumber" maxlength="20" value="${escapeHtml(clinic.roomNumber)}" placeholder="${number}"></label>
      <label>اسم الطبيب<input data-clinic-field="doctorName" maxlength="80" value="${escapeHtml(clinic.doctorName)}" placeholder="اسم الطبيب"></label>
      <button class="clinic-hide-btn" type="button" data-hide-clinic="${clinic.id}" ${isPrimary||isCurrent?'disabled':''}>${isPrimary?'العيادة الرئيسية':isCurrent?'مفتوحة الآن':'إخفاء'}</button>
    </div>`;
  }).join('');
}
function collectClinicDirectoryEditor(){
  document.querySelectorAll('[data-clinic-row]').forEach(row=>{
    const clinic=clinicDirectory.find(item=>item.id===row.dataset.clinicRow);
    if(!clinic)return;
    row.querySelectorAll('[data-clinic-field]').forEach(input=>clinic[input.dataset.clinicField]=input.value.trim());
  });
}
async function openClinicDirectory(){
  setSettingsMenuOpen(false);
  $('clinicsError').textContent='جارٍ تحميل العيادات…';
  openModal('clinicsModal');
  try{await loadClinicDirectory({redirect:false});$('clinicsError').textContent='';renderClinicDirectoryEditor()}catch(error){$('clinicsError').textContent=error.message}
}
function addClinicSlot(){
  collectClinicDirectoryEditor();
  const clinic=clinicDirectory.find(item=>!item.active);
  if(!clinic)return;
  clinic.active=true;
  renderClinicDirectoryEditor();
  document.querySelector(`[data-clinic-row="${clinic.id}"] [data-clinic-field="name"]`)?.select();
}
async function saveClinicDirectory(){
  collectClinicDirectoryEditor();
  const invalid=clinicDirectory.find(clinic=>clinic.active&&(!clinic.name.trim()||!clinic.roomNumber.trim()));
  if(invalid){$('clinicsError').textContent=lang==='en'?`Complete the name and room number for clinic ${clinicNumber(invalid.id)}.`:`أكمل اسم ورقم العيادة ${clinicNumber(invalid.id)}.`;return}
  $('clinicsError').textContent=lang==='en'?'Saving clinic settings…':'جارٍ حفظ إعدادات العيادات…';
  $('saveClinicsBtn').disabled=true;
  try{
    const response=await request('/api/clinics',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({clinics:clinicDirectory})});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||(lang==='en'?'Could not save clinic settings':'تعذر حفظ إعدادات العيادات'));
    clinicDirectory=normalizeClinicDirectory(data.clinics);
    renderClinicSwitcher();
    closeModal('clinicsModal');
    toast(lang==='en'?'Clinics updated':'تم تحديث العيادات',lang==='en'?'Only active clinics will appear, each with its own list and data.':'ستظهر فقط العيادات المفعلة، ولكل عيادة قائمة وبيانات مستقلة.');
  }catch(error){$('clinicsError').textContent=error.message}
  finally{$('saveClinicsBtn').disabled=false}
}
function switchClinic(clinicId){
  if(!clinicDirectory.some(clinic=>clinic.id===clinicId&&clinic.active))return;
  const params=new URLSearchParams(location.search);
  params.set('clinic',clinicId);
  params.set('view',VIEW_MODE);
  params.set('date',selectedDate||today());
  location.href=`${location.pathname}?${params.toString()}`;
}
let treatmentCatalog=[];
let treatmentCatalogLoadedAt=0;
let paymentCatalogProfile={favorites:[],usage:{}};
const DEFAULT_TREATMENT_CATALOG=[
  ['examination','الكشف'],['cosmetic-filling','حشوة تجميلية'],['post-rct-filling','حشوة تجميلية بعد علاج العصب'],
  ['root-canal','علاج عصب'],['root-canal-retreatment','إعادة علاج عصب'],
  ['remove-post','إزالة وتد'],['place-post','تركيب وتد'],['remove-crown','إزالة تاج'],
  ['recement-crown','إعادة تثبيت تاج'],['ceramic-crown','تركيب سيراميك تاج'],
  ['ceramic-veneer','تركيب سيراميك فينير'],['implant-prosthetic-abutment','دعامة زراعة للتركيب'],['implant-crown','تركيبة زراعة'],
  ['implant-surgery','زراعة — الجزء الجراحي'],['cbct-scan','أشعة مقطعية'],['extraction','خلع الأسنان'],
  ['temporary','تركيب مؤقت'],['smile-design','تصميم ابتسامة'],
  ['smile-analysis','تحليل ابتسامة'],['cleaning-standard','تنظيف أسنان عادي'],
  ['cleaning-gbt','تنظيف أسنان GBT'],['whitening-trays','قوالب تبييض'],['other','إجراء آخر']
].map(([id,name])=>({id,name,beforePrice:'',afterPrice:''}));
const PROCEDURE_EN_BY_ID=Object.freeze({
  'examination':'Examination','cosmetic-filling':'Cosmetic filling','post-rct-filling':'Post-root-canal filling','root-canal':'Root canal treatment','root-canal-retreatment':'Root canal retreatment','remove-post':'Post removal','place-post':'Post placement','remove-crown':'Crown removal','recement-crown':'Crown recementation','ceramic-crown':'Ceramic crown','ceramic-veneer':'Ceramic veneer','implant-prosthetic-abutment':'Implant prosthetic abutment','implant-crown':'Implant crown','implant-surgery':'Dental implant — surgical stage','cbct-scan':'CBCT scan','extraction':'Tooth extraction','temporary':'Temporary restoration','smile-design':'Smile design','smile-analysis':'Smile analysis','cleaning-standard':'Standard dental cleaning','cleaning-gbt':'GBT dental cleaning','whitening-trays':'Whitening trays','other':'Other procedure'
});
// أسماء إنجليزية لإجراءات الخطة السريعة غير الموجودة في قائمة الدفع الافتراضية (تظهر في «إجراء آخر» والمراجعة بالإنجليزية)
const QUICK_PLAN_EN_BY_ID=Object.freeze({'periodontal-treatment':'Periodontal treatment','bone-graft':'Bone graft','sinus-lift':'Sinus lift','ortho-referral':'Orthodontic referral','removable-denture':'Removable denture','night-guard':'Night guard','prosthesis-old-implant':'Prosthesis on an old implant','implant-removal':'Implant removal','fix-previous-procedure':'Fix a previous procedure'});
const QUICK_PLAN_EN_BY_AR=Object.freeze({'علاج لثة':'Periodontal treatment','تطعيم عظمي':'Bone graft','رفع جيب أنفي':'Sinus lift','تحويل: تقويم':'Orthodontic referral','طقم متحرك':'Removable denture','قالب حماية العضة':'Night guard','تركيبة على زرعة قديمة':'Prosthesis on an old implant','إزالة زرعة':'Implant removal','حل مشكلة إجراء سابق':'Fix a previous procedure'});
const PROCEDURE_EN_BY_AR=Object.freeze(Object.fromEntries(DEFAULT_TREATMENT_CATALOG.map(item=>[item.name,PROCEDURE_EN_BY_ID[item.id]||item.name])));
const LAB_WORK_EN=Object.freeze({'جسر':'Bridge','طقم كامل':'Complete denture','طقم جزئي':'Partial denture','تصميم ابتسامة':'Smile design','واقي ليلي':'Night guard','تركيب تاج':'Crown','فينير':'Veneer','تركيبة زراعة':'Implant restoration','قوالب تبييض':'Whitening trays','تركيبة مؤقتة':'Temporary restoration','إجراء معملي آخر':'Other laboratory procedure','تركيب سيراميك تاج':'Ceramic crown','دعامة زراعة للتركيب':'Implant prosthetic abutment'});
function procedureDisplayName(value,code=''){
  const name=String(value||'').trim();
  return lang==='en'?(PROCEDURE_EN_BY_ID[String(code||'')]||PROCEDURE_EN_BY_AR[name]||LAB_WORK_EN[name]||QUICK_PLAN_EN_BY_ID[String(code||'')]||QUICK_PLAN_EN_BY_AR[name]||name):name;
}
function localizedSystemError(error,englishFallback){const message=String(error?.message||error||'');return lang==='en'&&/[\u0600-\u06ff]/.test(message)?englishFallback:message||englishFallback}
const PAYMENT_LINKED_PLAN_DIAGNOSIS='توضح الإجراءات المدرجة في هذه الخطة الاحتياجات العلاجية اللازمة للوصول إلى نتيجة مستقرة وظيفيًا وجماليًا، وتشمل — بحسب حالة المريض — الإجراءات العلاجية والتعويضية والتحفظية اللازمة للمحافظة على صحة الأسنان والأنسجة المحيطة.';
const treatmentCatalogLocalKey=()=>`bestcare_treatment_catalog_${ACTIVE_CLINIC_ID}`;
function paymentDoctorKey(){
  const doctor=String(currentClinic?.doctorName||authUser?.displayName||authUser?.username||'').trim().toLocaleLowerCase('ar').replace(/\s+/g,' ');
  return doctor||`${ACTIVE_CLINIC_ID}-default`;
}
const paymentProfileLocalKey=()=>`bestcare_payment_profile_${ACTIVE_CLINIC_ID}_${paymentDoctorKey()}`;
function normalizePaymentProfile(value){
  const validIds=new Set((treatmentCatalog.length?treatmentCatalog:DEFAULT_TREATMENT_CATALOG).map(item=>String(item.id)));
  const favorites=[...new Set((Array.isArray(value?.favorites)?value.favorites:[]).map(String).filter(id=>validIds.has(id)))];
  const usage={};
  Object.entries(value?.usage&&typeof value.usage==='object'?value.usage:{}).forEach(([id,count])=>{
    if(validIds.has(id))usage[id]=Math.max(0,Math.min(1000000,Math.round(Number(count)||0)));
  });
  return{favorites,usage};
}
function localPaymentProfile(){
  try{return normalizePaymentProfile(JSON.parse(localStorage.getItem(paymentProfileLocalKey())||'null'))}
  catch{return normalizePaymentProfile(null)}
}
function setPaymentProfile(profile){
  paymentCatalogProfile=normalizePaymentProfile(profile);
  localStorage.setItem(paymentProfileLocalKey(),JSON.stringify(paymentCatalogProfile));
  return paymentCatalogProfile;
}
function normalizeTreatmentCatalog(items){
  const seen=new Set();
  return (Array.isArray(items)?items:[]).map((item,index)=>{
    const name=String(item?.name||'').trim().slice(0,120);
    let id=String(item?.id||`service-${index+1}`).trim().replace(/[^a-zA-Z0-9_-]/g,'-').slice(0,80)||`service-${index+1}`;
    while(seen.has(id))id=`${id}-${index+1}`;
    seen.add(id);
    const before=item?.beforePrice===''?'':Number(item?.beforePrice);
    const after=(item?.afterPrice??item?.price)===''?'':Number(item?.afterPrice??item?.price);
    const nameEn=String(item?.nameEn||'').trim().slice(0,120);
    const aliases=[...new Set((Array.isArray(item?.aliases)?item.aliases:String(item?.aliases||'').split(','))
      .map(value=>String(value||'').trim().slice(0,80)).filter(Boolean))].slice(0,30);
    const status=String(item?.status||'active').toLowerCase()==='inactive'?'inactive':'active';
    return{id,name,nameEn,aliases,status,category:String(item?.category||'').trim().slice(0,80),beforePrice:Number.isFinite(before)?before:'',afterPrice:Number.isFinite(after)?after:''};
  }).filter(item=>item.name);
}
function localTreatmentCatalog(){
  try{
    const items=JSON.parse(localStorage.getItem(treatmentCatalogLocalKey())||'null');
    return Array.isArray(items)&&items.length?normalizeTreatmentCatalog(items):DEFAULT_TREATMENT_CATALOG.map(item=>({...item}));
  }catch{return DEFAULT_TREATMENT_CATALOG.map(item=>({...item}))}
}
function setTreatmentCatalog(items){
  treatmentCatalog=normalizeTreatmentCatalog(items);
  if(!treatmentCatalog.length)treatmentCatalog=DEFAULT_TREATMENT_CATALOG.map(item=>({...item}));
  localStorage.setItem(treatmentCatalogLocalKey(),JSON.stringify(treatmentCatalog));
  treatmentCatalogLoadedAt=Date.now();
  return treatmentCatalog;
}
function paymentProcedureCatalog(){
  const source=treatmentCatalog.length?treatmentCatalog:localTreatmentCatalog();
  const profile=paymentCatalogProfile?.favorites?paymentCatalogProfile:localPaymentProfile();
  const favorites=new Set(profile.favorites||[]);
  const originalOrder=new Map(source.map((item,index)=>[item.id,index]));
  return source.filter(item=>item.id!=='other'&&String(item.name||'').trim()).sort((a,b)=>{
    const favoriteDelta=Number(favorites.has(b.id))-Number(favorites.has(a.id));
    if(favoriteDelta)return favoriteDelta;
    const usageDelta=Number(profile.usage?.[b.id]||0)-Number(profile.usage?.[a.id]||0);
    return usageDelta||Number(originalOrder.get(a.id)||0)-Number(originalOrder.get(b.id)||0);
  });
}
async function refreshTreatmentCatalog({force=false}={}){
  if(!treatmentCatalog.length)treatmentCatalog=localTreatmentCatalog();
  if(!paymentCatalogProfile.favorites.length&&!Object.keys(paymentCatalogProfile.usage||{}).length)paymentCatalogProfile=localPaymentProfile();
  if(!force&&treatmentCatalogLoadedAt&&Date.now()-treatmentCatalogLoadedAt<30000)return treatmentCatalog;
  const response=await request(`/api/treatment-catalog?clinic=${encodeURIComponent(ACTIVE_CLINIC_ID)}&doctor=${encodeURIComponent(paymentDoctorKey())}`);
  const data=await response.json();
  if(!response.ok)throw new Error(data.error||'تعذر تحميل الإجراءات');
  setTreatmentCatalog(Array.isArray(data.items)&&data.items.length?data.items:DEFAULT_TREATMENT_CATALOG);
  setPaymentProfile(data.profile);
  return treatmentCatalog;
}
const catalogEscape=value=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
function notifyQuickPlanCatalogChanged(){
  if(!('BroadcastChannel'in window))return;
  const channel=new BroadcastChannel('bestcare-quick-plans');
  channel.postMessage({type:'catalog-updated',clinicId:ACTIVE_CLINIC_ID});channel.close();
}
function renderTreatmentCatalog(){
  const list=$('treatmentCatalogList');
  list.innerHTML=treatmentCatalog.length?treatmentCatalog.map((item,index)=>`<div class="catalog-row" data-catalog-index="${index}"><input data-catalog-name maxlength="120" value="${catalogEscape(item.name)}" placeholder="${lang==='en'?'Arabic/official name':'الاسم الرسمي'}" aria-label="${lang==='en'?'Procedure name':'اسم الإجراء'}"><input data-catalog-name-en maxlength="120" value="${catalogEscape(item.nameEn||'')}" placeholder="English name" aria-label="English procedure name"><input class="catalog-aliases" data-catalog-aliases maxlength="900" value="${catalogEscape((item.aliases||[]).join(', '))}" placeholder="${lang==='en'?'Quick aliases, comma separated':'اختصارات الإدخال السريع، مفصولة بفواصل'}" aria-label="${lang==='en'?'Quick entry aliases':'اختصارات الإدخال السريع'}"><input class="catalog-price" data-catalog-before-price type="number" min="0" step="0.01" inputmode="decimal" value="${catalogEscape(item.beforePrice??'')}" placeholder="${lang==='en'?'Before discount':'قبل الخصم'}" aria-label="${lang==='en'?'Price before discount':'السعر قبل الخصم'}"><input class="catalog-price" data-catalog-after-price type="number" min="0" step="0.01" inputmode="decimal" value="${catalogEscape(item.afterPrice??item.price??'')}" placeholder="${lang==='en'?'After discount':'بعد الخصم'}" aria-label="${lang==='en'?'Price after discount':'السعر بعد الخصم'}"><button class="catalog-delete" type="button" data-catalog-delete="${index}" title="${lang==='en'?'Delete':'حذف'}">×</button></div>`).join(''):`<div class="catalog-empty">${lang==='en'?'No procedures. Add the first procedure below.':'لا توجد إجراءات. أضف أول إجراء من الزر أدناه.'}</div>`;
}
async function openTreatmentCatalog(){
  setSettingsMenuOpen(false);
  treatmentCatalog=localTreatmentCatalog();
  $('treatmentCatalogError').textContent=lang==='en'?'Synchronizing the central list…':'جارٍ مزامنة القائمة المركزية…';
  renderTreatmentCatalog();
  openModal('treatmentCatalogModal');
  try{
    await refreshTreatmentCatalog({force:true});
    $('treatmentCatalogError').textContent='';$('treatmentCatalogError').classList.remove('catalog-warning');
    renderTreatmentCatalog();
  }catch(error){
    $('treatmentCatalogError').textContent=lang==='en'?'The available procedure list is open. You may continue; central synchronization will retry when you save.':'تم فتح قائمة الإجراءات المتاحة ويمكنك المتابعة؛ ستُعاد محاولة المزامنة المركزية عند الحفظ.';$('treatmentCatalogError').classList.add('catalog-warning');
    console.warn('Treatment catalog fallback used',error);
  }
}
function collectTreatmentCatalog(){
  document.querySelectorAll('[data-catalog-index]').forEach(row=>{const item=treatmentCatalog[Number(row.dataset.catalogIndex)];if(!item)return;item.name=row.querySelector('[data-catalog-name]').value.trim();item.nameEn=row.querySelector('[data-catalog-name-en]').value.trim();item.aliases=[...new Set(row.querySelector('[data-catalog-aliases]').value.split(',').map(value=>value.trim()).filter(Boolean))];const before=row.querySelector('[data-catalog-before-price]').value,after=row.querySelector('[data-catalog-after-price]').value;item.beforePrice=before===''?'':Number(before);item.afterPrice=after===''?'':Number(after);delete item.requiresLab;delete item.price});
}
async function saveTreatmentCatalog(){
  collectTreatmentCatalog();const items=treatmentCatalog.filter(item=>item.name);$('treatmentCatalogError').classList.remove('catalog-warning');$('treatmentCatalogError').textContent=lang==='en'?'Saving…':'جارٍ الحفظ…';
  setTreatmentCatalog(items);
  try{const response=await request(`/api/treatment-catalog?clinic=${encodeURIComponent(ACTIVE_CLINIC_ID)}`,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({items})});const data=await response.json();if(!response.ok)throw new Error(data.error||(lang==='en'?'Could not save the list':'تعذر حفظ القائمة'));setTreatmentCatalog(data.items||items);notifyQuickPlanCatalogChanged();if($('paymentModal').classList.contains('open'))renderPaymentProcedureOptions(true);$('treatmentCatalogError').textContent='';closeModal('treatmentCatalogModal');toast(lang==='en'?'Procedures and services updated':'تم تحديث الإجراءات والخدمات',lang==='en'?'The central list is saved and will appear automatically in treatment plans and payment orders for this clinic.':'حُفظت القائمة مركزيًا وستظهر تلقائيًا في الخطط العلاجية وأوامر الدفع لهذه العيادة.')}catch(error){$('treatmentCatalogError').textContent=lang==='en'?'Changes were saved on this device, but central saving failed. Check the connection and retry.':'حُفظت التعديلات على هذا الجهاز، لكن تعذر حفظها مركزيًا. تحقق من الاتصال ثم أعد المحاولة.';console.error('Treatment catalog central save failed',error)}
}
async function saveUser(){const body={username:$('newUsername').value.trim(),displayName:$('newDisplayName').value.trim(),phone:$('newPhone').value.trim(),role:$('newRole').value,clinicId:$('newClinicId').value.trim()};$('usersError').textContent='جارٍ الحفظ…';try{const {data}=await authRequest('?action=users',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});if(!data.ok){$('usersError').textContent=data.error||'تعذر حفظ المستخدم';return}closeModal('usersModal');toast('تم حفظ المستخدم','سيتمكن من الدخول برمز تحقق SMS بعد ضبط مزود الرسائل.')}catch(error){$('usersError').textContent=error.message}}
async function logoutApp(){
  setSettingsMenuOpen(false);
  if(!confirm(lang==='en'?'Sign out from this device?':'تسجيل الخروج من هذا الجهاز؟'))return;
  try{await stopPresence(true);await authRequest('?action=logout',{method:'POST'})}catch(error){console.warn('Logout request failed',error)}
  finally{
    authLastActivity=0;
    lockApp(lang==='en'?'Signed out securely.':'تم تسجيل الخروج بأمان.');
    $('authUsername')?.focus();
  }
}
async function logoutAllDevices(){
  setSettingsMenuOpen(false);
  if(!confirm(lang==='en'?'Sign out this account from ALL devices? Every device will need to sign in again.':'تسجيل خروج هذا الحساب من كل الأجهزة؟ سيحتاج كل جهاز إلى تسجيل الدخول من جديد.'))return;
  let ended=0,failed=false;
  try{await stopPresence(true);const {data}=await authRequest('?action=logout-all',{method:'POST',headers:{'content-type':'application/json'},body:'{}'});ended=Number(data?.ended||0)}catch(error){failed=true;console.warn('Logout-all request failed',error)}
  if(failed){alert(lang==='en'?'Could not sign out the other devices. Check the connection and try again.':'تعذّر تسجيل الخروج من الأجهزة الأخرى. تحقق من الاتصال وحاول مرة أخرى.');return}
  authLastActivity=0;
  lockApp(lang==='en'?`Signed out from all devices (${ended}).`:`تم تسجيل الخروج من كل الأجهزة (${ended}).`);
  $('authUsername')?.focus();
}
function labelLogoutAllButton(button=$('logoutAllBtn')){if(button)button.textContent=lang==='en'?'⎋ Sign out from all devices':'⎋ تسجيل الخروج من كل الأجهزة';const modern=document.querySelector('[data-modern-action="logout-all"]');if(modern)modern.innerHTML=`<span aria-hidden="true">⎋</span><span><strong>${lang==='en'?'Sign out from all devices':'تسجيل الخروج من كل الأجهزة'}</strong><small>${lang==='en'?'Ends this account on every device':'ينهي هذا الحساب على كل الأجهزة'}</small></span>`}
function mountLogoutAllButton(){
  const anchor=$('logoutBtn');if(!anchor||$('logoutAllBtn'))return;
  const button=document.createElement('button');button.id='logoutAllBtn';button.type='button';
  labelLogoutAllButton(button);
  button.addEventListener('click',logoutAllDevices);anchor.insertAdjacentElement('afterend',button);
  const modernLogout=document.querySelector('[data-modern-action="logout"]');
  if(modernLogout&&!document.querySelector('[data-modern-action="logout-all"]')){const modern=modernLogout.cloneNode(false);modern.dataset.modernAction='logout-all';modern.removeAttribute('id');modernLogout.insertAdjacentElement('afterend',modern);labelLogoutAllButton(button)}
}
function isProtectedWorkWindow(value=Date.now()){const hour=Number(new Intl.DateTimeFormat('en',{timeZone:'Asia/Riyadh',hour:'2-digit',hourCycle:'h23'}).format(new Date(value)));return hour>=14&&hour<23}
function startAuthIdleProtection(){if(window.__authIdleStarted)return;window.__authIdleStarted=true;const touch=()=>{authLastActivity=Date.now()};['click','keydown','touchstart','pointermove'].forEach(type=>window.addEventListener(type,touch,{passive:true}));setInterval(async()=>{if(!authLastActivity)return;if(isProtectedWorkWindow()){authLastActivity=Date.now()}else if(Date.now()-authLastActivity>=72*60*60*1000){try{await authRequest('?action=logout',{method:'POST'})}finally{lockApp();return}}if(Date.now()-authKeepAliveAt>10*60*1000){authKeepAliveAt=Date.now();try{const {response}=await authRequest('?action=session');if(response.status===401)lockApp()}catch{}}},60000)}
const statusText=status=>(lang==='en'?EN[status]:STATUS[status])||status;
let sync={
  revision:0,
  updatedAt:0,
  dirty:false,
  pushing:false,
  pulling:false,
  ready:false,
  error:'',
  pushTimer:null,
  pollTimer:null,
  autoTimer:null,
  autoStarted:false,
  cycleRunning:false,
  pendingWake:false,
  conflictStreak:0,
  conflictRetryAt:0,
  pwaRegistration:null,
  pwaCheckAt:0,
  pwaChecking:false,
  auxLastRun:0,
  auxBusy:false,
  lastSync:0,
  localVersion:0,
  localUpdatedAt:0,
  deletedPatientIds:[],
  blockedCode:'',
  directoryImport:false,
  directoryCorrections:[],
  directoryCorrectionTimer:null,
  directoryCorrectionRunning:false
};
let syncChannel=null;
const localKey=d=>`bestcare_dashboard_v4_${ACTIVE_CLINIC_ID}_${d}`;
const directoryCorrectionStorageKey=`bestcare_patient_directory_corrections_v1_${ACTIVE_CLINIC_ID}`;
function cleanupOldLocalPatientData(){
  const cutoff=Date.now()-24*60*60*1000;
  const prefix='bestcare_dashboard_v4_';
  for(let index=localStorage.length-1;index>=0;index--){
    const key=localStorage.key(index);
    if(!key?.startsWith(prefix))continue;
    try{
      const record=JSON.parse(localStorage.getItem(key)||'null');
      if(!record||!record.pending||Number(record.localUpdatedAt||0)<cutoff)localStorage.removeItem(key);
    }catch{localStorage.removeItem(key)}
  }
}
function purgeSensitiveLocalData(){
  const prefixes=['bestcare_dashboard_v4_','bestcare_treatment_source_','bestcare_treatment_plan_','bestcare_patient_directory_corrections_'];
  for(let index=localStorage.length-1;index>=0;index--){
    const key=localStorage.key(index);
    if(prefixes.some(prefix=>key?.startsWith(prefix)))localStorage.removeItem(key);
  }
}
const stateUrl=(date,nonce=false)=>`${API}?date=${encodeURIComponent(date)}&clinic=${encodeURIComponent(ACTIVE_CLINIC_ID)}${nonce?`&_=${Date.now()}`:''}`;
const today=()=>{const d=new Date();const y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),day=String(d.getDate()).padStart(2,'0');return `${y}-${m}-${day}`;};
function riyadhDateKey(value=Date.now()){
  const parts=new Intl.DateTimeFormat('en',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(value));
  const read=type=>parts.find(part=>part.type===type)?.value||'';
  return `${read('year')}-${read('month')}-${read('day')}`;
}
function dailyQuickActionsVisible(date=selectedDate){
  const active=String(date||today()),current=riyadhDateKey();
  if(active<current)return false;
  if(active>current)return true;
  const hour=Number(new Intl.DateTimeFormat('en',{timeZone:'Asia/Riyadh',hour:'2-digit',hourCycle:'h23'}).format(new Date()));
  return hour<23;
}
// الاسم الأول؛ والأسماء المركبة (عبد الله، أبو بكر…) تبقى كلمتين حتى لا يتطابق المرضى على شاشة الانتظار
const firstName=v=>{const parts=String(v||'مريض').trim().split(/\s+/);return /^(عبد|عبدال|أبو|ابو|أم|ام)$/.test(parts[0]||'')&&parts[1]?`${parts[0]} ${parts[1]}`:parts[0]};
const mins=t=>{const [h,m]=String(t||'0:0').split(':').map(Number);return h*60+m};
const timeDate=t=>{const d=/^\d{4}-\d{2}-\d{2}$/.test(selectedDate)?new Date(`${selectedDate}T00:00:00`):new Date();const [h,m]=String(t||'0:0').split(':').map(Number);d.setHours(h,m,0,0);return d};
const fmtMs=ms=>{const sign=ms<0?'-':'';ms=Math.abs(ms);const h=Math.floor(ms/3600000),m=Math.floor(ms%3600000/60000),s=Math.floor(ms%60000/1000);return sign+[h,m,s].map(v=>String(v).padStart(2,'0')).join(':')};
const recentToasts=new Map();
function toast(title,msg){
  const key=`${title}\u0001${msg}`,now=Date.now();
  if(now-Number(recentToasts.get(key)||0)<4000)return;
  recentToasts.set(key,now);if(recentToasts.size>40)recentToasts.clear();
  const wrap=$('toastWrap');while(wrap&&wrap.children.length>=2)wrap.firstElementChild.remove();
  toastNow(title,msg);
}
function toastNow(title,msg){const el=document.createElement('div');el.className='toast';el.innerHTML=`<strong>${escapeHtml(title)}</strong><div>${escapeHtml(msg)}</div>`;$('toastWrap').appendChild(el);setTimeout(()=>el.remove(),4200)}
function escapeHtml(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function soundAlertsEnabled(){return localStorage.getItem('bestcare_sound_alerts')!=='disabled'}
function prepareAudio(){
  try{
    audioContext=audioContext||new (window.AudioContext||window.webkitAudioContext)();
    if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
    return audioContext;
  }catch{return null}
}
function playToneSequence(notes,{volume=.13,type='sine'}={}){
  if(!soundAlertsEnabled())return false;
  const context=prepareAudio();if(!context||context.state==='closed')return false;
  const start=context.currentTime+.025;
  notes.forEach((note,index)=>{
    const oscillator=context.createOscillator(),gain=context.createGain();
    const at=start+Number(note.at??index*.12),duration=Number(note.duration||.14);
    oscillator.type=note.type||type;
    oscillator.frequency.setValueAtTime(Number(note.frequency||440),at);
    gain.gain.setValueAtTime(.0001,at);
    gain.gain.exponentialRampToValueAtTime(Math.max(.001,Number(note.volume||volume)),at+.018);
    gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(at);oscillator.stop(at+duration+.025);
  });
  return true;
}
function playLoginSignature(){
  playToneSequence([
    {frequency:523.25,at:0,duration:.16,volume:.075},
    {frequency:659.25,at:.11,duration:.18,volume:.085},
    {frequency:783.99,at:.23,duration:.25,volume:.095},
    {frequency:1046.5,at:.38,duration:.34,volume:.075}
  ],{type:'sine'});
}
// Routine progress (waiting, treatment started, completed, plan printed) is
// visible in the rows, so it updates silently. Arrivals, cancellations, delays,
// payment and plan decisions and administration alerts keep their sound.
const QUIET_ALERT_STATUSES=new Set(['waiting','active','done']);
function remoteNotificationIsQuiet(notification){
  if(!notification)return true;
  if(notification.quiet===true)return true;
  const status=String(notification.status||'');
  if(status==='done'&&VIEW_MODE==='admin')return false;
  return QUIET_ALERT_STATUSES.has(status);
}
function playAlertSound(kind='manual'){
  if(document.hidden&&localStorage.getItem('bestcare_push_registered')==='enabled')return;
  const important=String(kind).includes('cancel')||String(kind).includes('delay')||kind==='manual';
  playToneSequence(important?[
    {frequency:740,at:0,duration:.18,volume:.13,type:'triangle'},
    {frequency:554,at:.18,duration:.2,volume:.15,type:'triangle'},
    {frequency:740,at:.42,duration:.24,volume:.13,type:'triangle'}
  ]:[
    {frequency:659.25,at:0,duration:.16,volume:.11},
    {frequency:880,at:.15,duration:.22,volume:.12}
  ],{type:'sine'});
}
function updateSoundButton(){
  const button=$('soundAlertsBtn');if(!button)return;
  const enabled=soundAlertsEnabled();
  button.classList.toggle('sound-enabled',enabled);
  button.textContent=enabled?(lang==='en'?'🔊 Sound alerts enabled':'🔊 التنبيهات الصوتية مفعلة'):(lang==='en'?'🔇 Enable sound alerts':'🔇 تفعيل التنبيهات الصوتية');
}
function toggleSoundAlerts(){
  const enable=!soundAlertsEnabled();
  localStorage.setItem('bestcare_sound_alerts',enable?'enabled':'disabled');
  updateSoundButton();
  if(enable){prepareAudio();playAlertSound('test');toast('تم تفعيل الصوت','ستعمل نغمة واضحة عند وصول تنبيه جديد.')}
  else toast('تم إيقاف الصوت','لن تصدر نغمة داخل التطبيق حتى إعادة التفعيل.');
}
const modalReturnFocus=new Map();
function modalFocusable(modal){return [...modal.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(element=>!element.hidden&&element.offsetParent!==null)}
function openModal(id){
  const modal=$(id);if(!modal)return;
  if(!authReady)return;
  modalReturnFocus.set(id,document.activeElement);
  modal.setAttribute('role','dialog');
  modal.setAttribute('aria-modal','true');
  modal.classList.add('open');
  modal.removeAttribute('aria-hidden');
  requestAnimationFrame(()=>modalFocusable(modal)[0]?.focus());
}
function closeModal(id){
  const modal=$(id);if(!modal)return;
  if(id==='changePasswordModal')modal.querySelectorAll('input[type="password"]').forEach(input=>{input.value=''});
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden','true');
  const returnTarget=modalReturnFocus.get(id);
  modalReturnFocus.delete(id);
  if(returnTarget?.isConnected)requestAnimationFrame(()=>returnTarget.focus());
  if(id==='labCaseModal'&&pendingLabCompletionFollowUp){
    const followUp=pendingLabCompletionFollowUp;pendingLabCompletionFollowUp=null;
    queueMicrotask(()=>continuePatientCompletionAction(followUp));
  }
  if(id==='rootCanalAftercareModal'&&pendingAftercareCompletionAction){const followUp=pendingAftercareCompletionAction;pendingAftercareCompletionAction=null;queueMicrotask(()=>followUp().catch(error=>console.warn('Completion follow-up could not open',error)))}
}
function setBadge(mode,text,detail=''){
  els.syncBadge.className='sync-badge '+mode;
  els.syncBadge.textContent=text;
  els.syncBadge.title=`${detail||text} | build ${DASHBOARD_BUILD}`;
  els.syncBadge.dataset.build=DASHBOARD_BUILD;
}
function setIdleSyncBadge(detail=''){
  const cadence=syncCadence();
  setBadge(cadence.workHours?'synced':'scheduled',syncCadenceCopy(cadence),detail||(lang==='en'?'Full live sync: Sat–Thu, 2:00 PM–11:00 PM (Riyadh)':'المزامنة المباشرة: السبت–الخميس، ٢:٠٠م–١١:٠٠م بتوقيت الرياض'));
}
const IS_DEPLOY_PREVIEW=/^deploy-preview-\d+--/i.test(location.hostname);
let pushSubscriptionActive=null;
function systemNotificationsEnabled(){return !IS_DEPLOY_PREVIEW&&'Notification' in window&&Notification.permission==='granted'&&localStorage.getItem('bestcare_system_notifications')==='enabled'}
function outsideHoursNotificationsEnabled(){return localStorage.getItem('bestcare_notifications_outside_hours')==='enabled'}
function automatedAlertsAllowed(){return syncCadence().workHours||outsideHoursNotificationsEnabled()}
async function currentPushSubscription(){
  if(!('serviceWorker' in navigator)||!('PushManager' in window))return null;
  try{
    const registration=await navigator.serviceWorker.ready;
    return await registration.pushManager.getSubscription();
  }catch(error){
    console.warn('Push subscription state unavailable',error);
    return null;
  }
}
async function refreshPushSubscriptionState(){
  const subscription=await currentPushSubscription();
  pushSubscriptionActive=Boolean(subscription);
  if(pushSubscriptionActive&&Notification.permission==='granted'){
    localStorage.setItem('bestcare_system_notifications','enabled');
    localStorage.setItem('bestcare_push_registered','enabled');
  }else if(!pushSubscriptionActive){
    localStorage.removeItem('bestcare_system_notifications');
    localStorage.removeItem('bestcare_push_registered');
  }
  updateNotificationsButton();
  return subscription;
}
function urlBase64ToUint8Array(value){
  const padding='='.repeat((4-value.length%4)%4),base64=(value+padding).replace(/-/g,'+').replace(/_/g,'/');
  const raw=atob(base64);return Uint8Array.from([...raw].map(char=>char.charCodeAt(0)));
}
function sameServerKey(subscription,publicKey){
  try{
    const current=subscription?.options?.applicationServerKey;if(!current||!publicKey)return true;
    const a=new Uint8Array(current),b=urlBase64ToUint8Array(publicKey);
    return a.length===b.length&&a.every((value,index)=>value===b[index]);
  }catch{return true}
}
/* الشاشة التي يسجَّل بها هذا الجهاز للتنبيهات: لكل شاشة تنبيهاتها (طلب د. يحيى 2026-12-27) */
function pushScreen(){
  if(VIEW_MODE==='admin')return new URLSearchParams(location.search).get('desk')==='reception'?'reception':'admin';
  return document.body.classList.contains('screen-mode')?'display':'doctor';
}
async function ensurePushSubscription(){
  if(IS_DEPLOY_PREVIEW||!('Notification' in window)||Notification.permission!=='granted'||!('serviceWorker' in navigator)||!('PushManager' in window))return false;
  const registration=await navigator.serviceWorker.ready;
  let subscription=await registration.pushManager.getSubscription();
  // Self-heal: an existing browser subscription means the user opted in, even if local storage was cleared.
  if(!subscription&&localStorage.getItem('bestcare_system_notifications')!=='enabled')return false;
  localStorage.setItem('bestcare_system_notifications','enabled');
  // The public key rarely changes; reuse it to avoid an extra function call.
  let publicKey=localStorage.getItem('bestcare_push_public_key')||'';
  if(!publicKey||!subscription){
    const response=await fetch(PUSH_API,{cache:'no-store'});if(!response.ok)throw new Error('Push service unavailable');
    publicKey=String((await response.json()).publicKey||'');localStorage.setItem('bestcare_push_public_key',publicKey);
  }
  // Server keys changed: the old subscription can never be delivered to, so replace it.
  if(subscription&&!sameServerKey(subscription,publicKey)){
    const oldEndpoint=subscription.endpoint;
    await subscription.unsubscribe().catch(()=>{});
    await fetch(PUSH_API,{method:'DELETE',headers:{'content-type':'application/json'},body:JSON.stringify({endpoint:oldEndpoint})}).catch(()=>{});
    subscription=null;
  }
  if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:urlBase64ToUint8Array(publicKey)});
  const saved=await fetch(PUSH_API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({subscription:subscription.toJSON(),role:VIEW_MODE,screen:pushScreen(),clientId:CLIENT_ID,clinicId:ACTIVE_CLINIC_ID,showPatientDetails:VIEW_MODE==='admin',allowOutsideWorkHours:outsideHoursNotificationsEnabled()})});
  if(!saved.ok)throw new Error('Subscription save failed');
  localStorage.setItem('bestcare_push_registered','enabled');localStorage.setItem('bestcare_push_refreshed_at',String(Date.now()));pushSubscriptionActive=true;return true;
}
// Keeps this device's subscription registered on the server: after sign-in,
// when the app returns to the foreground after a while, and when back online.
function keepPushSubscriptionAlive({force=false}={}){
  if(!authReady||IS_DEPLOY_PREVIEW||!('Notification' in window)||Notification.permission!=='granted')return;
  const last=Number(localStorage.getItem('bestcare_push_refreshed_at')||0);
  if(!force&&Date.now()-last<24*60*60*1000)return;
  ensurePushSubscription().then(()=>refreshPushSubscriptionState()).catch(error=>console.warn('Push keep-alive failed',error));
}
async function testPushNotifications(){
  const button=$('testNotificationsBtn');if(button)button.disabled=true;
  const en=lang==='en';
  try{
    if(!('Notification' in window)||!('PushManager' in window)){toast(en?'Not supported here':'غير مدعوم على هذا المتصفح',en?'On iPhone, add the app to the Home Screen first, then open it from there.':'على iPhone أضف التطبيق إلى الشاشة الرئيسية أولًا ثم افتحه منها.');return}
    if(Notification.permission!=='granted'){toast(en?'Notifications are off':'الإشعارات غير مفعلة',en?'Enable system notifications first.':'فعّل إشعارات النظام أولًا من الزر السابق.');return}
    await ensurePushSubscription();
    const subscription=await currentPushSubscription();
    if(!subscription){toast(en?'Not registered':'الجهاز غير مسجل',en?'Enable system notifications again.':'أعد تفعيل إشعارات النظام.');return}
    const response=await fetch(`${PUSH_API}?action=test`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({endpoint:subscription.endpoint})});
    const result=await response.json().catch(()=>({}));
    if(result.ok){toast(en?'Test sent ✓':'أُرسل الإشعار التجريبي ✓',en?'It should appear within seconds, even if the app is in the background.':'يفترض أن يظهر خلال ثوانٍ حتى لو كان التطبيق في الخلفية. إن لم يظهر فراجع إعدادات الإشعارات ووضع عدم الإزعاج في الجوال.');return}
    const reasons={not_configured:en?'Push keys are missing on the server (VAPID).':'مفاتيح الإشعارات غير مضبوطة على الخادم (VAPID).',not_registered:en?'This device is not registered. Enable notifications again.':'هذا الجهاز غير مسجل. أعد تفعيل الإشعارات.',expired:en?'The phone ended this subscription. It was removed; enable notifications again.':'أنهى الجوال هذا الاشتراك وحُذف. أعد تفعيل الإشعارات.',key_mismatch:en?'Subscription keys do not match the server. Disable then enable notifications.':'مفاتيح الاشتراك لا تطابق الخادم. أوقف الإشعارات ثم فعّلها من جديد.',push_service_error:en?'The push service did not accept the message. Try again shortly.':'لم تقبل خدمة الإشعارات الرسالة. أعد المحاولة بعد قليل.'};
    toast(en?'Test failed':'فشل الاختبار',`${reasons[result.reason]||(en?'Unexpected error.':'خطأ غير متوقع.')}${result.statusCode?` (${result.statusCode})`:''}`);
  }catch(error){toast(en?'Test failed':'فشل الاختبار',String(error?.message||error))}
  finally{if(button)button.disabled=false;refreshPushSubscriptionState()}
}
function mountTestNotificationsButton(){
  const anchor=$('notificationsBtn');if(!anchor||$('testNotificationsBtn'))return;
  const button=document.createElement('button');button.type='button';button.id='testNotificationsBtn';
  button.textContent=lang==='en'?'🧪 Send a test notification':'🧪 إرسال إشعار تجريبي';
  button.addEventListener('click',testPushNotifications);anchor.insertAdjacentElement('afterend',button);
}
function updateNotificationsButton(){
  const button=$('notificationsBtn');if(!button)return;
  if(IS_DEPLOY_PREVIEW){
    button.classList.remove('notification-enabled','notification-denied');
    button.textContent=lang==='en'?'🔕 Preview notifications disabled':'🔕 تنبيهات المعاينة متوقفة';
    button.title=lang==='en'?'Enable external notifications on the final site only.':'فعّل التنبيهات الخارجية من الرابط النهائي فقط.';
    return;
  }
  const enabled=systemNotificationsEnabled()&&(pushSubscriptionActive!==false);
  button.classList.toggle('notification-enabled',enabled);
  button.classList.toggle('notification-denied','Notification' in window&&Notification.permission==='denied');
  button.textContent=enabled?(lang==='en'?'🔕 Disable system notifications':'🔕 إيقاف إشعارات النظام'):('Notification' in window&&Notification.permission==='denied'?(lang==='en'?'🔕 Notifications blocked':'🔕 الإشعارات محظورة'):(lang==='en'?'🔔 Enable system notifications':'🔔 تفعيل إشعارات النظام'));
  button.title=enabled?(lang==='en'?'Alerts are delivered Sat–Thu, 2:00 PM–11:00 PM Riyadh time. Select to disable them.':'تصل التنبيهات السبت–الخميس من ٢:٠٠م إلى ١١:٠٠م بتوقيت الرياض. اضغط لإيقافها.'):(lang==='en'?'Enable Best Care alerts on this device. Delivery is Sat–Thu, 2:00 PM–11:00 PM Riyadh time.':'تفعيل تنبيهات أفضل عناية على هذا الجهاز؛ الإرسال السبت–الخميس من ٢:٠٠م إلى ١١:٠٠م.');
}
function updateOutsideHoursNotificationsButton(){
  const button=$('outsideHoursNotificationsBtn');if(!button)return;
  const enabled=outsideHoursNotificationsEnabled();
  button.classList.toggle('notification-enabled',enabled);
  button.setAttribute('aria-pressed',String(enabled));
  button.textContent=enabled?(lang==='en'?'🌙 After-hours alerts: allowed':'🌙 تنبيهات خارج وقت العمل: مسموحة'):(lang==='en'?'🌙 After-hours alerts: off':'🌙 تنبيهات خارج وقت العمل: متوقفة');
  button.title=enabled?(lang==='en'?'This device can receive alerts outside Sat–Thu, 2:00 PM–11:00 PM.':'يمكن لهذا الجهاز استقبال التنبيهات خارج فترة السبت–الخميس، ٢:٠٠م–١١:٠٠م.'):(lang==='en'?'Alerts are paused outside Sat–Thu, 2:00 PM–11:00 PM.':'تتوقف التنبيهات خارج فترة السبت–الخميس، ٢:٠٠م–١١:٠٠م.');
}
async function toggleOutsideHoursNotifications(){
  const enabled=!outsideHoursNotificationsEnabled();
  localStorage.setItem('bestcare_notifications_outside_hours',enabled?'enabled':'disabled');
  updateOutsideHoursNotificationsButton();
  if(systemNotificationsEnabled()){
    try{await ensurePushSubscription()}catch(error){console.warn('After-hours notification preference update failed',error);toast(lang==='en'?'Preference saved locally':'حُفظ الخيار على الجهاز',lang==='en'?'The server will be updated automatically when the connection returns.':'سيتم تحديث الاشتراك تلقائيًا عند عودة الاتصال.')}
  }
  toast(enabled?(lang==='en'?'After-hours alerts allowed':'تم فتح التنبيهات خارج وقت العمل'):(lang==='en'?'After-hours alerts paused':'تم إيقاف التنبيهات خارج وقت العمل'),enabled?(lang==='en'?'This applies only to this device.':'يطبق هذا الخيار على هذا الجهاز فقط.'):(lang==='en'?'Normal delivery remains Sat–Thu, 2:00 PM–11:00 PM.':'يبقى الإرسال المعتاد السبت–الخميس، ٢:٠٠م–١١:٠٠م.'));
}
async function requestSystemNotifications(){
  if(IS_DEPLOY_PREVIEW){
    toast(lang==='en'?'Preview notifications are disabled':'التنبيهات الخارجية متوقفة في المعاينة',lang==='en'?'Test the interface here; enable notifications only on the final site.':'اختبر الواجهة هنا، وفعّل إشعارات النظام من الرابط النهائي فقط لمنع تصنيفها كإزعاج.');
    return;
  }
  if(!('Notification' in window)){toast(lang==='en'?'Notifications unavailable':'الإشعارات غير متاحة',lang==='en'?'This browser does not support system notifications.':'هذا المتصفح لا يدعم إشعارات النظام.');return}
  if(Notification.permission==='denied'){
    toast(lang==='en'?'Notifications are blocked':'الإشعارات محظورة',lang==='en'?'Open site settings, allow Notifications, then reload the app.':'افتح إعدادات الموقع من رمز القفل بجانب الرابط، اختر الإشعارات: سماح، ثم أعد فتح التطبيق.');return;
  }
  const permission=await Notification.requestPermission();
  if(permission==='granted'){
    localStorage.setItem('bestcare_system_notifications','enabled');
    updateNotificationsButton();
    try{
      await ensurePushSubscription();
      if(automatedAlertsAllowed())showSystemNotification({source:'manual-test',type:'patient',title:lang==='en'?'Best Care push notifications enabled':'تم تفعيل تنبيهات أفضل عناية الخارجية',body:lang==='en'?'Updates will arrive during the selected alert hours, even when the app is closed.':'ستصل التحديثات خلال أوقات التنبيه المختارة حتى عند إغلاق التطبيق.'});
      else toast(lang==='en'?'Notifications enabled':'تم تفعيل التنبيهات',lang==='en'?'Delivery starts during working hours: Sat–Thu, 2:00 PM–11:00 PM Riyadh time.':'سيبدأ الإرسال خلال وقت العمل: السبت–الخميس، من ٢:٠٠م إلى ١١:٠٠م بتوقيت الرياض.');
    }
    catch(error){console.warn('Push subscription failed',error);toast('تعذر ربط التنبيه الخارجي','تحقق من الاتصال ثم اضغط زر التفعيل مرة أخرى.')}
  }else{
    localStorage.removeItem('bestcare_system_notifications');
    updateNotificationsButton();
    toast(lang==='en'?'Notifications not enabled':'لم يتم تفعيل الإشعارات',lang==='en'?'Allow notifications from the browser or device settings.':'اسمح بالإشعارات من إعدادات المتصفح أو الجهاز.');
  }
}
async function disableSystemNotifications(){
  const wasEnabled=localStorage.getItem('bestcare_system_notifications')==='enabled';
  localStorage.removeItem('bestcare_push_registered');
  localStorage.removeItem('bestcare_system_notifications');
  pushSubscriptionActive=false;
  updateNotificationsButton();
  try{
    const subscription=await currentPushSubscription();
    if(subscription){
      const endpoint=subscription.endpoint;
      await subscription.unsubscribe();
      await fetch(PUSH_API,{method:'DELETE',headers:{'content-type':'application/json'},body:JSON.stringify({endpoint})}).catch(()=>{});
    }
  }catch(error){console.warn('Push unsubscribe failed',error)}
  if(wasEnabled||pushSubscriptionActive===false)toast(lang==='en'?'Notifications disabled':'تم إيقاف الإشعارات',lang==='en'?'Best Care alerts have been stopped on this device.':'توقفت تنبيهات أفضل عناية على هذا الجهاز.');
}
async function toggleSystemNotifications(){
  const button=$('notificationsBtn');
  if(button)button.disabled=true;
  try{
    const subscription=await currentPushSubscription();
    pushSubscriptionActive=Boolean(subscription);
    if(subscription||localStorage.getItem('bestcare_system_notifications')==='enabled')await disableSystemNotifications();
    else await requestSystemNotifications();
  }finally{
    if(button)button.disabled=false;
    await refreshPushSubscriptionState();
  }
}
async function showSystemNotification(event){
  if(!event||!systemNotificationsEnabled())return;
  if(!automatedAlertsAllowed())return;
  if(localStorage.getItem('bestcare_push_registered')==='enabled'&&event.source!=='manual-test')return;
  if(event.type==='payment'&&VIEW_MODE!=='admin')return;
  const options={body:event.body||'',icon:'./assets/icons/icon-192.png',badge:'./assets/icons/icon-192.png',color:event.color||'#176344',tag:event.tag||`bestcare-${event.type||'update'}`,renotify:false,vibrate:[160,70,180],data:{url:viewUrl(event.type==='payment'?'admin':VIEW_MODE)}};
  try{
    if('serviceWorker' in navigator){const registration=await navigator.serviceWorker.ready;await registration.showNotification(event.title,options)}
    else new Notification(event.title,options);
  }catch(error){console.warn('System notification unavailable',error)}
}
function detectRemoteNotification(previousPatients,previousAlert,data){
  const nextPatients=Array.isArray(data?.patients)?data.patients:[];
  const previousMap=new Map(previousPatients.map(p=>[String(p.id),p]));
  for(const patient of nextPatients){
    const old=previousMap.get(String(patient.id));
    if(!old)return {type:'patient',title:lang==='en'?'New patient update':'تحديث جديد على المراجعين',body:lang==='en'?`${firstName(patient.name)} was added to the list.`:`تمت إضافة ${firstName(patient.name)} إلى القائمة.`,tag:`patient-${patient.id}`};
    if(Number(patient.paymentRequestedAt||0)>Number(old.paymentRequestedAt||0))return {type:'payment',title:lang==='en'?'New payment order':'أمر دفع جديد',body:lang==='en'?`Payment action requested for ${firstName(patient.name)}.`:`تم إرسال أمر دفع للمريض ${firstName(patient.name)}.`,tag:`payment-${patient.id}`};
    if(Number(patient.paymentAcknowledgedAt||0)>Number(old.paymentAcknowledgedAt||0))return {type:'payment',title:lang==='en'?'Payment order received':'تم استلام أمر الدفع',body:lang==='en'?`Administration received the payment order for ${firstName(patient.name)}.`:`استلمت الإدارة أمر الدفع للمريض ${firstName(patient.name)}.`,tag:`payment-${patient.id}`};
    if(Number(patient.paymentCompletedAt||0)>Number(old.paymentCompletedAt||0))return {type:'payment',title:lang==='en'?'Payment completed':'تم تنفيذ الدفع',body:lang==='en'?`Payment was completed for ${firstName(patient.name)}.`:`تم تنفيذ الدفع للمريض ${firstName(patient.name)}.`,tag:`payment-${patient.id}`};
    if(String(patient.treatmentPlanStatus||'')!==String(old.treatmentPlanStatus||''))return {type:'patient',title:lang==='en'?'Treatment plan updated':'تحديث حالة الخطة العلاجية',body:`${firstName(patient.name)} — ${planStatusText(patient.treatmentPlanStatus)}`,tag:`plan-${patient.id}`};
    if(String(patient.status||'')!==String(old.status||'')){
      const statusCopy=lang==='en'
        ?{waiting:['Appointment waiting','Waiting to enter','#2563eb'],arrived:['Patient arrived','Arrived at the clinic','#2563eb'],early_arrival:['Early arrival','Arrived early','#2563eb'],active:['Treatment started','Treatment started','#16a34a'],done:['Patient procedure complete','Procedure completed','#15803d'],late:['Patient is late','Late for the appointment','#ea580c'],asks_delay:['Delay requested','Requested an appointment delay','#ea580c'],cancel:['Patient appointment cancelled','Appointment cancelled','#dc2626'],left:['Patient left','Left the clinic','#dc2626']}
        :{waiting:['موعد بانتظار الدخول','بانتظار الدخول','#2563eb'],arrived:['وصول مريض','وصل إلى العيادة','#2563eb'],early_arrival:['وصول مبكر','وصل مبكرًا','#2563eb'],active:['بدء علاج المريض','بدأ العلاج','#16a34a'],done:['اكتمال إجراء المريض','اكتمل الإجراء','#15803d'],late:['تأخر مريض عن الموعد','متأخر عن الموعد','#ea580c'],asks_delay:['طلب تأخير الموعد','طلب تأخير الموعد','#ea580c'],cancel:['إلغاء موعد مريض','أُلغي الموعد','#dc2626'],left:['مغادرة المريض','غادر العيادة','#dc2626']};
      const copy=statusCopy[patient.status]||[lang==='en'?'Patient status updated':'تحديث حالة مريض',statusText(patient.status),'#176344'];
      const at=patient.start||(lang==='en'?'time not set':'الوقت غير محدد');
      const statusNotification={type:'patient',status:String(patient.status||''),title:copy[0],body:lang==='en'?`${patient.name} — ${at} — ${copy[1]}.`:`المريض ${patient.name} — الساعة ${at} — ${copy[1]}.`,actionLabel:copy[1],appointmentTime:patient.start||'',color:copy[2],tag:`patient-${patient.id}`};
      // Keep scanning past routine progress so a real alert in the same sync is not missed.
      if(!remoteNotificationIsQuiet(statusNotification))return statusNotification;
    }
  }
  const nextAlert=data?.updateAlert;
  if(nextAlert?.active&&Number(nextAlert.updatedAt||0)>Number(previousAlert?.updatedAt||0))return {type:String(nextAlert.kind||'').startsWith('payment')?'payment':'patient',title:lang==='en'?'Best Care update':'تنبيه جديد من أفضل عناية',body:String(nextAlert.message||tr('defaultAlert')),tag:`alert-${nextAlert.kind||'update'}`};
  return null;
}
 function mergeDeletedPatientIds(...groups){return[...new Set(groups.flat().map(value=>String(value||'').trim()).filter(Boolean))]}
 function serialize(){return {date:selectedDate,clinic:{id:currentClinic.id,name:currentClinic.name,doctorName:currentClinic.doctorName,roomNumber:currentClinic.roomNumber},patients:patients.map(p=>({...p})),deletedPatientIds:mergeDeletedPatientIds(sync.deletedPatientIds),notes,updateAlert:{...updateAlert},clientId:CLIENT_ID,clientUpdatedAt:Date.now(),expectedRevision:sync.ready?sync.revision:undefined,directoryImport:Boolean(sync.directoryImport),directoryCorrections:sync.directoryCorrections.map(correction=>({...correction,lookup:{...correction.lookup},patient:{...correction.patient}}))}}
async function flushPatientDirectoryCorrections(corrections=[]){
  const applied=[],failed=[];
  if(authUser?.role!=='admin')return{applied,failed};
  for(const correction of corrections.slice(0,25)){
    try{
      const response=await request(PATIENT_PROFILE_API,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({lookup:correction.lookup,clinic:'all',allowIncomplete:true,correctionId:correction.id,source:correction.source,patient:correction.patient})},45000);
      const data=await response.json().catch(()=>({}));
      if(!response.ok){const error=new Error(data.error||`HTTP ${response.status}`);error.status=response.status;throw error}
      applied.push(String(correction.id||''));
    }catch(error){failed.push({id:String(correction.id||''),status:Number(error?.status||0),error:String(error.message||error)})}
  }
  return{applied,failed};
}
function storedPatientDirectoryCorrections(){
  try{const value=JSON.parse(localStorage.getItem(directoryCorrectionStorageKey)||'[]');return Array.isArray(value)?value.slice(0,25):[]}catch{return[]}
}
function persistPatientDirectoryCorrections(){
  try{
    if(sync.directoryCorrections.length)localStorage.setItem(directoryCorrectionStorageKey,JSON.stringify(sync.directoryCorrections.slice(0,25)));
    else localStorage.removeItem(directoryCorrectionStorageKey);
  }catch{}
}
async function processPatientDirectoryCorrections(){
  if(sync.directoryCorrectionRunning)return false;
  if(authUser?.role==='admin'&&!sync.parkedCorrectionsRetried){
    sync.parkedCorrectionsRetried=true;
    const parked=parkedPatientDirectoryCorrections();
    if(parked.length){
      const ids=new Set(sync.directoryCorrections.map(item=>String(item.id||'')));
      sync.directoryCorrections=[...sync.directoryCorrections,...parked.filter(item=>item?.id&&item?.lookup&&!ids.has(String(item.id)))].slice(0,25);
      storeParkedPatientDirectoryCorrections([]);
      sync.parkedCorrectionsNotice=true;
    }
  }
  if(authUser?.role!=='admin'||sync.pushing||!sync.directoryCorrections.length){
    if(sync.directoryCorrections.length)schedulePatientDirectoryCorrectionRetry(sync.pushing?250:15000);
    return false;
  }
  /* حاجز نهائي: التصحيح المرفوض نهائيًا لا يُعاد في هذا التحميل مهما أعيدت إضافته
     (من حفظ محلي أو تبويب آخر أو مسح التخزين). كان يُعاد كل دقيقة ويُرفض 409/400. */
  const rejected=sync.rejectedCorrectionKeys||(sync.rejectedCorrectionKeys=new Set()),parkedNowIds=parkedCorrectionIds();
  const before=sync.directoryCorrections.length;
  sync.directoryCorrections=sync.directoryCorrections.filter(correction=>!rejected.has(correctionKey(correction))&&!parkedNowIds.has(String(correction?.id||'')));
  if(sync.directoryCorrections.length!==before)persistPatientDirectoryCorrections();
  if(!sync.directoryCorrections.length)return false;
  sync.directoryCorrectionRunning=true;
  const batch=sync.directoryCorrections.slice(0,25).map(correction=>({...correction,lookup:{...correction.lookup},patient:{...correction.patient}}));
  let retryDelay=0;
  try{
    const result=await flushPatientDirectoryCorrections(batch);
    if(result.applied.length){
      const ids=new Set(result.applied);
      // Every edit gets a new id. A completed older request can therefore
      // remove only its own snapshot and can never discard a newer edit.
      sync.directoryCorrections=sync.directoryCorrections.filter(correction=>!ids.has(String(correction.id||'')));
      persistPatientDirectoryCorrections();
      patientIdentityDirectory={records:{},revision:0,updatedAt:0,loading:false,error:''};
      if(VIEW_MODE==='admin')refreshAdminPatientHub({force:true});
    }
    const permanent=result.failed.filter(item=>PERMANENT_CORRECTION_STATUSES.has(Number(item.status)));
    if(permanent.length){
      const ids=new Set(permanent.map(item=>item.id));
      batch.filter(correction=>ids.has(String(correction.id||''))).forEach(correction=>(sync.rejectedCorrectionKeys||(sync.rejectedCorrectionKeys=new Set())).add(correctionKey(correction)));
      const parkedNow=sync.directoryCorrections.filter(correction=>ids.has(String(correction.id||''))).map(correction=>({...correction,parkedAt:Date.now(),lastStatus:permanent.find(item=>item.id===String(correction.id))?.status||0}));
      sync.directoryCorrections=sync.directoryCorrections.filter(correction=>!ids.has(String(correction.id||'')));
      persistPatientDirectoryCorrections();
      const known=new Map(parkedPatientDirectoryCorrections().map(item=>[String(item.id),item]));
      parkedNow.forEach(item=>known.set(String(item.id),item));
      storeParkedPatientDirectoryCorrections([...known.values()]);
      if(!sync.parkedCorrectionsToastShown){
        sync.parkedCorrectionsToastShown=true;
        toast(lang==='en'?'Patient record corrections need review':'تصحيحات بيانات مرضى تحتاج مراجعة',lang==='en'?`${known.size} correction(s) were rejected (conflicting file/ID or missing data). They are kept on this device; review the patient's record.`:`رُفض ${known.size} تصحيح (تعارض رقم ملف أو هوية، أو بيانات ناقصة). حُفظت على هذا الجهاز؛ راجع ملف المريض.`);
      }
    }
    const transient=result.failed.length-permanent.length;
    if(transient){sync.directoryCorrectionAttempts=Number(sync.directoryCorrectionAttempts||0)+1;retryDelay=correctionRetryDelay(sync.directoryCorrectionAttempts)}
    else sync.directoryCorrectionAttempts=0;
  }finally{
    sync.directoryCorrectionRunning=false;
    if(sync.directoryCorrections.length)schedulePatientDirectoryCorrectionRetry(retryDelay);
  }
  return true;
}
function correctionKey(correction){try{return `${String(correction?.patientId||'')}|${JSON.stringify(correction?.lookup||{})}|${JSON.stringify(correction?.patient||{})}`}catch{return String(correction?.id||'')}}
function schedulePatientDirectoryCorrectionRetry(delay=30000){
  clearTimeout(sync.directoryCorrectionTimer);
  sync.directoryCorrectionTimer=setTimeout(processPatientDirectoryCorrections,delay);
}
// Corrections the server rejects for good (conflicting file/ID, incomplete
// data, no access) are parked on this device instead of retried every minute.
// They are kept until logout (purgeSensitiveLocalData clears them with other patient data), retried once per app load, and shown once.
const PERMANENT_CORRECTION_STATUSES=new Set([400,403,404,409,422]);
function parkedCorrectionStorageKey(){return `${directoryCorrectionStorageKey}_parked`}
function parkedPatientDirectoryCorrections(){
  try{const value=JSON.parse(localStorage.getItem(parkedCorrectionStorageKey())||'[]');return Array.isArray(value)?value.slice(0,50):[]}catch{return[]}
}
function storeParkedPatientDirectoryCorrections(list){
  try{if(list.length)localStorage.setItem(parkedCorrectionStorageKey(),JSON.stringify(list.slice(0,50)));else localStorage.removeItem(parkedCorrectionStorageKey())}catch{}
}
function parkedCorrectionIds(){return new Set(parkedPatientDirectoryCorrections().map(item=>String(item?.id||'')))}
function correctionRetryDelay(attempt){return Math.min(15*60*1000,60000*2**Math.max(0,attempt-1))}
function loadLocal(date){
  try{
    const v=JSON.parse(localStorage.getItem(localKey(date))||'null');
    const freshPending=Boolean(v?.pending)&&Date.now()-Number(v?.localUpdatedAt||0)<24*60*60*1000;
    if(!freshPending)localStorage.removeItem(localKey(date));
    patients=freshPending&&Array.isArray(v?.patients)?v.patients.map(p=>({...p})):[];
    notes=freshPending?String(v?.notes||''):'';
    updateAlert=freshPending&&v?.updateAlert&&typeof v.updateAlert==='object'?{...v.updateAlert}:{active:false,message:'',updatedAt:0,kind:''};
    sync.dirty=freshPending;
    sync.localUpdatedAt=freshPending?Number(v?.localUpdatedAt||0):0;
    sync.deletedPatientIds=freshPending&&Array.isArray(v?.deletedPatientIds)?mergeDeletedPatientIds(v.deletedPatientIds):[];
    sync.blockedCode='';
    sync.directoryImport=freshPending&&Boolean(v?.directoryImport);
    const pendingCorrections=freshPending&&Array.isArray(v?.directoryCorrections)?v.directoryCorrections:[];
    const corrections=new Map([...storedPatientDirectoryCorrections(),...pendingCorrections].map(correction=>[String(correction.patientId||correction.id||''),correction]));
    const parkedIds=parkedCorrectionIds();
    sync.directoryCorrections=[...corrections.values()].filter(correction=>correction?.id&&correction?.lookup&&!parkedIds.has(String(correction.id))).slice(0,25);
    if(sync.directoryCorrections.length)schedulePatientDirectoryCorrectionRetry();
  }catch{
    patients=[];
    notes='';
    updateAlert={active:false,message:'',updatedAt:0,kind:''};
    sync.dirty=false;
    sync.localUpdatedAt=0;
    sync.deletedPatientIds=[];
    sync.blockedCode='';
    sync.directoryImport=false;
    const parkedIds=parkedCorrectionIds();
    sync.directoryCorrections=storedPatientDirectoryCorrections().filter(correction=>!parkedIds.has(String(correction?.id||'')));
    if(sync.directoryCorrections.length)schedulePatientDirectoryCorrectionRetry();
  }
  els.notes.value=notes;
  render();
}
function persistLocal(pending=sync.dirty){
  if(!pending){
    localStorage.removeItem(localKey(selectedDate));
    return;
  }
  localStorage.setItem(localKey(selectedDate),JSON.stringify({
    ...serialize(),
    pending:Boolean(pending),
    localUpdatedAt:Number(sync.localUpdatedAt||Date.now())
  }));
}
function markDirty(){
  sync.dirty=true;
  sync.localVersion+=1;
  sync.localUpdatedAt=Date.now();
  persistLocal(true);
  render();
  clearTimeout(sync.pushTimer);
  sync.pushTimer=setTimeout(async()=>{
    // QA5: بعد 409 لا إرسال فوري قبل انقضاء التأخير المتزايد (توقيت فقط؛ الدورة التلقائية ترسل عند انقضائه)
    if(!(Number(sync.conflictRetryAt||0)>Date.now()))await pushState();
    scheduleAutomaticSync(syncConflictDelay(sync.dirty&&!sync.error?250:syncCadence().delay));
  },100);
}
async function request(url,options={},timeout=12000){const c=new AbortController();const timer=setTimeout(()=>c.abort(),timeout);try{return await fetch(url,{...options,signal:c.signal,cache:'no-store',headers:{accept:'application/json',...(options.headers||{})}})}finally{clearTimeout(timer)}}
function normalizeManualAlert(value){
  const scope=value?.scope==='clinic'?'clinic':'all';
  const targetClinicId=scope==='clinic'&&/^clinic-([1-9]|1[0-5])$/.test(String(value?.targetClinicId||''))?String(value.targetClinicId):'';
  return {
    active:Boolean(value?.active),
    message:String(value?.message||'').slice(0,220),
    kind:'manual',
    scope:targetClinicId?'clinic':'all',
    targetClinicId,
    targetClinicLabel:targetClinicId?String(value?.targetClinicLabel||'').slice(0,120):'',
    updatedAt:Number(value?.updatedAt||0),
    updatedBy:String(value?.updatedBy||'').slice(0,120)
  };
}
async function refreshManualAlert(force=false){
  const now=Date.now();
  if(!authReady||(!force&&now-manualAlertFetchedAt<5000))return false;
  const previousUpdatedAt=Number(manualAlert.updatedAt||0);
  const hadFetched=manualAlertFetchedAt>0;
  manualAlertFetchedAt=now;
  try{
    const response=await request(`${ALERTS_API}?_=${now}`);
    if(response.status===401){lockApp('انتهت الجلسة. سجّل الدخول مرة أخرى.');return false}
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||'تعذر تحميل التنبيه الموجّه');
    manualAlert=normalizeManualAlert(data.alert);
    renderAlertUI();
    renderDoctorWorkspace();
    if(hadFetched&&manualAlert.active&&manualAlert.updatedAt>previousUpdatedAt){
      if(automatedAlertsAllowed()){playAlertSound(manualAlert.kind);showSystemNotification({
        source:'central-alert',
        type:'patient',
        title:manualAlert.scope==='all'?(lang==='en'?'General administration alert':'تنبيه عام من الإدارة'):(lang==='en'?'Targeted administration alert':'تنبيه موجه من الإدارة'),
        body:manualAlert.message,
        tag:`manual-alert-${manualAlert.updatedAt}`
      })}
    }
    return true;
  }catch(error){
    console.warn('Central alert refresh failed',error);
    return false;
  }
}
function populateAlertClinicOptions(){
  const active=clinicDirectory.filter(clinic=>clinic.active);
  els.alertTargetClinic.innerHTML=active.map(clinic=>`<option value="${clinic.id}">${escapeHtml(clinicDisplayName(clinic))}</option>`).join('');
  if(manualAlert.targetClinicId&&active.some(clinic=>clinic.id===manualAlert.targetClinicId))els.alertTargetClinic.value=manualAlert.targetClinicId;
  else if(active.some(clinic=>clinic.id===ACTIVE_CLINIC_ID))els.alertTargetClinic.value=ACTIVE_CLINIC_ID;
}
function updateAlertTargetUI(){
  const scope=document.querySelector('input[name="alertScope"]:checked')?.value==='clinic'?'clinic':'all';
  els.alertClinicPicker.hidden=scope!=='clinic';
  const clinic=clinicDirectory.find(item=>item.id===els.alertTargetClinic.value);
  const summary=scope==='all'
    ?(lang==='en'?'This alert will reach every active clinic.':'سيصل التنبيه إلى جميع العيادات المفعلة.')
    :(clinic?(lang==='en'?`This alert will reach ${clinicDisplayName(clinic)} only.`:`سيصل التنبيه إلى ${clinicDisplayName(clinic)} فقط.`):(lang==='en'?'Choose the target clinic.':'اختر العيادة المستلمة.'));
  els.alertTargetSummary.querySelector('span:last-child').textContent=summary;
  $('sendAlertBtn').disabled=scope==='clinic'&&!clinic;
}
function presenceCopy(){
  return lang==='en'
    ?{devices:'devices online',total:'Total devices',admin:'Administration page',clinics:'Clinic pages',desktop:'Desktop',mobile:'Mobile',tablet:'Tablet',updated:'Last updated',waiting:'Waiting for the first update…',unavailable:'Device count temporarily unavailable'}
    :{devices:'أجهزة متصلة',total:'إجمالي الأجهزة',admin:'صفحة الإدارة',clinics:'صفحات العيادات',desktop:'كمبيوتر',mobile:'جوال',tablet:'جهاز لوحي',updated:'آخر تحديث',waiting:'بانتظار أول تحديث…',unavailable:'تعذر تحديث عدد الأجهزة مؤقتًا'};
}
function renderPresence(){
  const copy=presenceCopy();
  $('presenceCount').textContent=presence.updatedAt?String(presence.online):'—';
  $('presenceLabel').textContent=copy.devices;
  els.presenceBadge.classList.toggle('online',Boolean(presence.updatedAt&&!presence.error));
  els.presenceBadge.title=presence.error?copy.unavailable:`${copy.total}: ${presence.online}`;
  $('presenceTotal').textContent=String(presence.online||0);
  $('presenceAdmin').textContent=String(presence.administration||0);
  $('presenceClinics').textContent=String(presence.clinics||0);
  $('presenceTotalLabel').textContent=copy.total;
  $('presenceAdminLabel').textContent=copy.admin;
  $('presenceClinicsLabel').textContent=copy.clinics;
  $('presenceDesktop').textContent=`🖥️ ${copy.desktop}: ${presence.desktop||0}`;
  $('presenceMobile').textContent=`📱 ${copy.mobile}: ${presence.mobile||0}`;
  $('presenceTablet').textContent=`▣ ${copy.tablet}: ${presence.tablet||0}`;
  const clinicRows=Object.entries(presence.byClinic||{})
    .filter(([,count])=>Number(count)>0)
    .sort(([left],[right])=>clinicNumber(left)-clinicNumber(right))
    .map(([clinicId,count])=>{
      const clinic=clinicDirectory.find(item=>item.id===clinicId)||defaultClinic(clinicNumber(clinicId));
      return `<div class="presence-clinic-row"><span>${escapeHtml(clinicDisplayName(clinic,{compact:true}))}</span><strong>${Number(count)}</strong></div>`;
    }).join('');
  $('presenceClinicList').innerHTML=clinicRows;
  $('presenceUpdated').textContent=presence.error
    ?copy.unavailable
    :(presence.updatedAt?`${copy.updated}: ${new Date(presence.updatedAt).toLocaleTimeString(lang==='en'?'en-US':'ar-SA',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}`:copy.waiting);
}
function schedulePresence(delay=presenceCadence()){
  clearTimeout(presence.timer);
  if(!presence.started||!authReady)return;
  presence.timer=setTimeout(()=>refreshPresence({silent:true}),delay);
}
async function refreshPresence({silent=false}={}){
  if(!authReady||presence.busy)return;
  presence.busy=true;
  try{
    const response=await request(PRESENCE_API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({deviceId:DEVICE_ID,clinicId:ACTIVE_CLINIC_ID,view:VIEW_MODE,standalone:isStandalone()})},8000);
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||`HTTP ${response.status}`);
    presence={...presence,...data,byClinic:data.byClinic||{},updatedAt:Number(data.updatedAt||Date.now()),error:'',busy:false};
    renderPresence();
  }catch(error){
    presence.error=String(error?.message||error);
    presence.busy=false;
    renderPresence();
    if(!silent)toast(lang==='en'?'Device count unavailable':'تعذر تحديث عدد الأجهزة',lang==='en'?'The app will retry automatically.':'سيعيد التطبيق المحاولة تلقائيًا.');
  }finally{
    presence.busy=false;
    schedulePresence();
  }
}
function startPresence(){
  if(presence.started)return;
  presence.started=true;
  renderPresence();
  if(!window.__presenceListeners){
    window.__presenceListeners=true;
    window.addEventListener('online',()=>schedulePresence(1000));
    window.addEventListener('focus',()=>schedulePresence(syncCadence().workHours?1000:presenceCadence()));
    document.addEventListener('visibilitychange',()=>schedulePresence(document.hidden?presenceCadence():(syncCadence().workHours?1000:presenceCadence())));
  }
  refreshPresence({silent:true});
}
async function stopPresence(remove=false){
  presence.started=false;
  clearTimeout(presence.timer);
  presence.timer=null;
  if(remove&&authReady){
    try{await request(PRESENCE_API,{method:'DELETE',headers:{'content-type':'application/json'},body:JSON.stringify({deviceId:DEVICE_ID})},4000)}catch{}
  }
  presence={online:0,administration:0,clinics:0,desktop:0,mobile:0,tablet:0,byClinic:{},updatedAt:0,timer:null,started:false,busy:false,error:''};
  renderPresence();
}
function adminPatientReasons(patient,clinicId=ACTIVE_CLINIC_ID){
  const reasons=[];
  const add=(type,label,priority=3)=>reasons.push({type,label,priority});
  const payment=paymentStage(patient);
  if(payment==='requested')add('payment',lang==='en'?'Payment order awaiting receipt':'أمر دفع بانتظار الاستلام',0);
  else if(payment==='received')add('payment',lang==='en'?'Payment order awaiting completion':'أمر دفع بانتظار التنفيذ',0);
  const planStatus=effectiveTreatmentPlanStatus(patient);
  const planCompliance=treatmentPlanComplianceState(patient,clinicId);
  const planCopy=lang==='en'
    ?{draft:'Treatment plan being prepared — open and share it',submitted:'Ready to share for patient signature',patient_accepted:'Legacy consent — signature completion required',approved:'Approved plan — signature pending',rejected:'Plan needs correction'}
    :{draft:'خطة قيد الإعداد — افتحها وشاركها',submitted:'جاهزة للمشاركة وتوقيع المريض',patient_accepted:'موافقة قديمة — يلزم استكمال التوقيع',approved:'خطة معتمدة — التوقيع معلق',rejected:'خطة تحتاج تصحيحًا'};
  if(planCompliance)add(planCompliance.type,planCompliance.label,0);
  else if(planCopy[planStatus])add('plan',planCopy[planStatus],planStatus==='rejected'?1:0);
  const status=String(patient?.status||'waiting');
  const earliestRequestId=String(patient?.earliestAppointmentRequestId||'');
  const earliestRequest=earliestRequestId?appointmentRequests.items.find(item=>String(item.id)===earliestRequestId):null;
  if(Number(patient?.earliestAppointmentRequestedAt||0)>0&&!['booked','closed'].includes(earliestRequest?.status)){
    add('earliest',lang==='en'?'Urgent: contact for the earliest appointment':'⚡ تواصل عاجل لتقديم أقرب موعد',0);
  }
  const statusCopy=lang==='en'
    ?{
      asks_delay:['urgent','Patient is asking about the delay',0],
      cancel:['warning','Appointment cancelled — follow-up required',1],
      left:['warning','Patient left the clinic',1],
      arrived:['arrival','Patient arrived',2],
      early_arrival:['arrival','Patient arrived early',2],
      late:['warning','Appointment is delayed',1]
    }
    :{
      asks_delay:['urgent','المريض يستفسر عن التأخير',0],
      cancel:['warning','موعد ملغي — يحتاج متابعة',1],
      left:['warning','المريض غادر العيادة',1],
      arrived:['arrival','وصل المريض',2],
      early_arrival:['arrival','وصول مبكر',2],
      late:['warning','الموعد متأخر',1]
    };
  if(statusCopy[status])add(...statusCopy[status]);
  if(isZeroFileNumber(patient?.file)&&['arrived','early_arrival','active'].includes(status))add('identity','يلزم تحديث رقم الملف عند وصول المريض',0);
  if(treatmentPlanNeeded(patient))add('plan_needed',lang==='en'?'Doctor flagged: patient needs a treatment plan':'حدد الطبيب: المريض يحتاج خطة علاجية',1);
  const hasOpenAction=reasons.some(reason=>reason.type==='payment'||reason.type.startsWith('plan'));
  if(paymentMissingAfterCompletion(patient)){
    add('payment_missing',lang==='en'?'Complete the patient’s remaining payment':'استكمال دفع المبلغ المتبقي على المريض',0);
  }else if(status==='done'&&!hasOpenAction&&!patient?.paymentCompletedAt&&planStatus!=='approved_signed'){
    add('done',lang==='en'?'Treatment completed — review next action':'اكتمل العلاج — راجع الإجراء التالي',2);
  }
  if(Number(patient?.adminUpdatedAt||0)>0&&status==='waiting'&&!hasOpenAction){
    add('updated',lang==='en'?'Appointment information updated':'تم تحديث بيانات الموعد',3);
  }
  return reasons;
}
function adminPatientActivityAt(patient,recordUpdatedAt=0){
  return Math.max(
    Number(patient?.paymentRequestedAt||0),
    Number(patient?.paymentAcknowledgedAt||0),
    Number(patient?.paymentCompletedAt||0),
    Number(patient?.treatmentPlanUpdatedAt||0),
    Number(patient?.treatmentPlanPrintedAt||0),
    Number(patient?.completedAt||0),
    Number(patient?.arrivedAt||0),
    Number(patient?.actualStartedAt||0),
    Number(patient?.earliestAppointmentRequestedAt||0),
    Number(patient?.adminUpdatedAt||0),
    Number(recordUpdatedAt||0)
  );
}
function adminQueueEngine(){return window.BestCareAdminQueue||null}
function adminQueueGroup(patient){return adminQueueEngine()?.group(derivedStatus(patient))||(derivedStatus(patient)==='done'?'completed':'waiting')}
function adminQueueTiming(patient,clock=null){return adminQueueEngine()?.timing(patient,{status:derivedStatus(patient),date:selectedDate,clock})||{state:'upcoming',rank:3,deltaMinutes:0,sameDay:false}}
function adminQueueTimingCopy(patient,timing=adminQueueTiming(patient)){
  const minutes=Math.max(0,Math.round(Math.abs(Number(timing.deltaMinutes||0))));
  if(timing.state==='current')return lang==='en'?'In treatment now':'قيد العلاج الآن';
  if(timing.state==='due'){
    if(!timing.sameDay)return lang==='en'?'Previous appointment':'موعد سابق';
    if(minutes<2)return lang==='en'?'Due now':'حان موعده الآن';
    return lang==='en'?`Due for ${minutes} min`:`حان موعده منذ ${minutes} د`;
  }
  if(timing.state==='ready')return lang==='en'?'Arrived and waiting':'وصل وينتظر';
  if(timing.state==='upcoming'&&timing.sameDay&&Number(timing.deltaMinutes)<0)return lang==='en'?`In ${minutes} min`:`بعد ${minutes} د`;
  if(timing.state==='completed')return lang==='en'?'Completed':'تم إنجازه';
  if(timing.state==='closed')return lang==='en'?'Closed appointment':'موعد منتهي';
  return lang==='en'?'Upcoming appointment':'موعد قادم';
}
function adminHubAllPatients(){
  return adminPatientHub.records.flatMap(record=>(Array.isArray(record?.patients)?record.patients:[]).map(patient=>({
    patient,
    clinic:record.clinic||defaultClinic(clinicNumber(record?.clinic?.id)),
    recordUpdatedAt:Number(record?.updatedAt||0),
    reasons:adminPatientReasons(patient,record.clinic?.id)
  })));
}
function adminHubVisiblePatients(queueClock=adminQueueEngine()?.riyadhClock?.()){
  const clinicFilter=$('adminHubClinicFilter')?.value||'all';
  const scope=$('adminHubScopeFilter')?.value||'attention';
  const query=String($('adminHubSearch')?.value||'').trim();
  return adminHubAllPatients()
    .filter(item=>clinicFilter==='all'||item.clinic.id===clinicFilter)
    .filter(item=>scope==='all'||(scope==='earliest'?item.reasons.some(reason=>reason.type==='earliest'):item.reasons.length))
    .filter(item=>!query||patientMatchesSearch(item.patient,query)||normalizeSearchText(`${item.clinic.name||''} ${item.clinic.doctorName||''}`).includes(normalizeSearchText(query)))
    .sort((left,right)=>{
      if(scope==='earliest'){
        const ageDiff=Number(left.patient?.earliestAppointmentRequestedAt||0)-Number(right.patient?.earliestAppointmentRequestedAt||0);
        if(ageDiff)return ageDiff;
      }
      const queueDifference=adminQueueEngine()?.compare(
        {patient:left.patient,status:derivedStatus(left.patient)},
        {patient:right.patient,status:derivedStatus(right.patient)},
        {date:selectedDate,clock:queueClock}
      )||0;
      if(queueDifference)return queueDifference;
      if(scope==='attention'){
        const leftPriority=Math.min(...left.reasons.map(reason=>reason.priority),9);
        const rightPriority=Math.min(...right.reasons.map(reason=>reason.priority),9);
        if(leftPriority!==rightPriority)return leftPriority-rightPriority;
        const activityDiff=adminPatientActivityAt(right.patient,right.recordUpdatedAt)-adminPatientActivityAt(left.patient,left.recordUpdatedAt);
        if(activityDiff)return activityDiff;
      }
      return clinicNumber(left.clinic.id)-clinicNumber(right.clinic.id)||String(left.patient.start||'').localeCompare(String(right.patient.start||''));
    });
}
function syncAdminHubClinicOptions(){
  const select=$('adminHubClinicFilter');if(!select)return;
  const previous=select.value||'all';
  const recordClinics=adminPatientHub.records.map(record=>record.clinic).filter(Boolean);
  const active=recordClinics.length?recordClinics:clinicDirectory.filter(clinic=>clinic.active);
  select.innerHTML=`<option value="all">${lang==='en'?'All clinics':'جميع العيادات'}</option>${active.map(clinic=>`<option value="${escapeHtml(clinic.id)}">${escapeHtml(clinicDisplayName(clinic))}</option>`).join('')}`;
  select.value=[...select.options].some(option=>option.value===previous)?previous:'all';
}
function adminClinicUrl(clinicId,hash='patientListTitle'){
  const params=new URLSearchParams(location.search);
  params.set('view','admin');
  params.set('clinic',clinicId);
  params.set('date',selectedDate);
  return `${location.pathname}?${params.toString()}#${hash}`;
}
function adminPlanUrl(item){
  const params=new URLSearchParams({patientId:String(item.patient.id||''),date:selectedDate,planNo:String(item.planNo||''),clinic:item.clinic.id,view:'admin',lang});
  return `./treatment-plan.html?${params.toString()}`;
}
function renderAdminPatientHub(){
  const hub=$('adminPatientHub');if(!hub)return;
  hub.hidden=VIEW_MODE!=='admin';
  if(VIEW_MODE!=='admin')return;
  const summary=hub.querySelector('.admin-hub-summary');
  if(summary&&!$('adminHubWaitingCount'))summary.insertAdjacentHTML('afterbegin','<span class="queue-waiting"><b id="adminHubWaitingCount">0</b><span id="adminHubWaitingLabel"></span></span><span class="queue-completed"><b id="adminHubCompletedCount">0</b><span id="adminHubCompletedLabel"></span></span>');
  syncAdminHubClinicOptions();
  hub.classList.toggle('admin-hub-all-clinics',($('adminHubClinicFilter')?.value||'all')==='all');
  setText('#adminHubTitle',lang==='en'?'All-clinic patient follow-up':'متابعة مرضى جميع العيادات');
  /* أيقونة «قاعدة بيانات المرضى» (طلب المالك 2026-12-19): تفتح القائمة الكاملة، والعدد من سجل الهويات المحمّل أصلًا بلا طلب إضافي */
  let dbLink=$('adminHubPatientsDb');
  if(!dbLink&&$('adminHubCount')){dbLink=document.createElement('a');dbLink.id='adminHubPatientsDb';dbLink.className='admin-hub-db';dbLink.href='./patients-db.html';dbLink.addEventListener('click',event=>event.stopPropagation());$('adminHubCount').before(dbLink)}
  if(dbLink){const incomplete=Object.values(patientIdentityDirectory.records||{}).filter(record=>(record.dataQualityFlags||record.reviewFlags||[]).length).length;
    dbLink.innerHTML=`<span aria-hidden="true">🗂️</span><span>${lang==='en'?'Patient database':'قاعدة بيانات المرضى'}</span>${incomplete?`<b>${incomplete}</b>`:''}`;
    dbLink.title=dbLink.ariaLabel=lang==='en'?`Patient database${incomplete?` · ${incomplete} incomplete`:''}`:`قاعدة بيانات المرضى${incomplete?` · ${incomplete} ناقصة`:''}`}
  setText('#adminHubHelp',lang==='en'?'Patients who need an administration action appear first. Filter by clinic or display every appointment.':'تظهر أولًا الحالات التي تحتاج تدخل الإدارة. اختر عيادة محددة أو اعرض جميع مواعيد اليوم.');
  setText('#adminHubClinicLabel',lang==='en'?'Clinic':'العيادة');
  setText('#adminHubScopeLabel',lang==='en'?'Display':'العرض');
  const scope=$('adminHubScopeFilter');
  if(scope){
    const value=scope.value||'attention';
    scope.innerHTML=`<option value="attention">${lang==='en'?'Administration actions only':'تحتاج تدخل الإدارة فقط'}</option><option value="earliest">${lang==='en'?'Earliest appointment requests':'⚡ قائمة أقرب موعد'}</option><option value="all">${lang==='en'?'All daily patients':'جميع مرضى اليوم'}</option>`;
    scope.value=value;
  }
  if($('adminHubSearch'))$('adminHubSearch').placeholder=lang==='en'?'Search name, file, phone, or clinic':'بحث بالاسم أو الملف أو الجوال أو العيادة';
  setText('#adminHubRefresh',adminPatientHub.loading?(lang==='en'?'Refreshing…':'جارٍ التحديث…'):(lang==='en'?'Refresh':'تحديث'));
  const all=adminHubAllPatients(),attention=all.filter(item=>item.reasons.length);
  const waitingCount=all.filter(item=>adminQueueGroup(item.patient)==='waiting').length;
  const completedCount=all.length-waitingCount;
  $('adminHubWaitingCount').textContent=String(waitingCount);
  $('adminHubCompletedCount').textContent=String(completedCount);
  $('adminHubPaymentCount').textContent=String(attention.filter(item=>item.reasons.some(reason=>['payment','payment_missing'].includes(reason.type))).length);
  $('adminHubPlanCount').textContent=String(attention.filter(item=>item.reasons.some(reason=>reason.type.startsWith('plan'))).length);
  $('adminHubEarliestCount').textContent=String(appointmentRequests.items.filter(item=>item.source==='doctor_earliest'&&['new','contacted','no_answer'].includes(item.status)).length);
  $('adminHubUpdateCount').textContent=String(attention.filter(item=>item.reasons.some(reason=>!['payment','payment_missing','earliest'].includes(reason.type)&&!reason.type.startsWith('plan'))).length);
  $('adminHubTotalCount').textContent=String(all.length);
  setText('#adminHubPaymentLabel',lang==='en'?'Payment':'الدفع');
  setText('#adminHubWaitingLabel',lang==='en'?'Waiting':'في الانتظار');
  setText('#adminHubCompletedLabel',lang==='en'?'Completed':'تم إنجازه');
  setText('#adminHubPlanLabel',lang==='en'?'Plans':'الخطط');
  setText('#adminHubEarliestLabel',lang==='en'?'Earliest appointment':'أقرب موعد ⚡');
  setText('#adminHubUpdateLabel',lang==='en'?'Other updates':'تحديثات أخرى');
  setText('#adminHubTotalLabel',lang==='en'?'All patients':'كل المرضى');
  const error=$('adminHubError');
  error.hidden=!adminPatientHub.error;
  error.textContent=adminPatientHub.error;
  const queueClock=adminQueueEngine()?.riyadhClock?.();
  const visible=adminHubVisiblePatients(queueClock);
  $('adminHubCount').textContent=String(visible.length);
  const list=$('adminHubList');
  const previousScrollTop=list.scrollTop;
  const existingCompleted=list.querySelector('details.admin-queue-section.completed');
  const completedWasOpen=existingCompleted?existingCompleted.open:null;
  const focusedElement=list.contains(document.activeElement)?document.activeElement:null;
  const focusedHref=focusedElement?.closest?.('a')?.getAttribute('href')||'';
  const focusedCompletedSummary=Boolean(focusedElement?.closest?.('details.admin-queue-section.completed>summary'));
  if(adminPatientHub.loading&&!adminPatientHub.records.length){
    list.innerHTML=`<div class="admin-hub-empty">${lang==='en'?'Collecting patients from active clinics…':'جارٍ تجميع مرضى العيادات المفعلة…'}</div>`;
    return;
  }
  if(!visible.length){
    list.innerHTML=`<div class="admin-hub-empty">${($('adminHubScopeFilter')?.value||'attention')==='attention'?(lang==='en'?'No patient currently requires administration action.':'لا توجد حاليًا حالات تحتاج تدخل الإدارة.'):(lang==='en'?'No patients match these filters.':'لا يوجد مرضى مطابقون للتصفية.')}</div>`;
    return;
  }
  const waiting=visible.filter(item=>adminQueueGroup(item.patient)==='waiting');
  const completed=visible.filter(item=>adminQueueGroup(item.patient)==='completed');
  const renderItems=(items,queueGroup)=>items.map((item,index)=>{
    const patient=item.patient,reasonPriority=Math.min(...item.reasons.map(reason=>reason.priority),9);
    const clinicHue=(135+clinicNumber(item.clinic.id)*37)%360;
    const doctor=String(item.clinic.doctorName||'').trim();
    const tone=reasonPriority===0?'urgent':reasonPriority===1?'warning':item.reasons.some(reason=>reason.type.startsWith('plan'))?'plan':'general';
    const badges=item.reasons.length
      ?item.reasons.map(reason=>`<span class="admin-action-tag ${escapeHtml(reason.type)}">${escapeHtml(reason.label)}</span>`).join('')
      :`<span class="admin-action-tag">${lang==='en'?'No administration action':'لا يحتاج إجراء إداري'}</span>`;
    const status=derivedStatus(patient);
    const hasPlan=item.reasons.some(reason=>reason.type.startsWith('plan'));
    const planComplianceReason=item.reasons.find(reason=>reason.type.startsWith('plan_started_'));
    const hasPayment=item.reasons.some(reason=>reason.type==='payment');
    const hasMissingPayment=item.reasons.some(reason=>reason.type==='payment_missing');
    const hasEarliest=item.reasons.some(reason=>reason.type==='earliest');
    const timing=adminQueueTiming(patient,queueClock),firstWaiting=queueGroup==='waiting'&&index===0;
    return `<article class="admin-patient-item priority-${tone} queue-state-${escapeHtml(timing.state)}${firstWaiting?' queue-first':''}">
      ${patientStatusWatermarkMarkup(status)}
      <div class="admin-patient-main">
        <strong>${escapeHtml(String(patient.name||'').trim()||'—')}</strong>
        <small>${lang==='en'?'File':'ملف'} ${escapeHtml(patient.file||'—')}${patient.phone?` · ${escapeHtml(patient.phone)}`:''}</small>${isZeroFileNumber(patient.file)?`<span class="file-zero-warning">⚠ ${lang==='en'?'Update file number on arrival':'تحديث رقم الملف عند الوصول'}</span>`:''}
      </div>
      <div class="admin-patient-clinic" style="--clinic-hue:${clinicHue}">
        <span class="admin-clinic-number"><small>${lang==='en'?'CLINIC':'عيادة'}</small><b>${escapeHtml(item.clinic.roomNumber||clinicNumber(item.clinic.id))}</b></span>
        <span class="admin-clinic-copy"><strong>🏥 ${escapeHtml(item.clinic.name||`العيادة ${clinicNumber(item.clinic.id)}`)}</strong><small>${doctor?escapeHtml(lang==='en'?(/^(?:dr\.?|doctor)\s/i.test(doctor)?doctor:`Dr. ${doctor}`):(/^(?:د\.?|الدكتور)\s*/.test(doctor)?doctor:`د. ${doctor}`)):(lang==='en'?'Doctor not specified':'لم يحدد الطبيب')}</small></span>
      </div>
      <div class="admin-patient-time"><strong>${escapeHtml(patient.start||'—')}–${escapeHtml(patient.end||'—')}</strong><small>${escapeHtml(statusText(status))}</small><span class="admin-queue-timing">${firstWaiting?'<b aria-hidden="true">↑</b>':''}${escapeHtml(adminQueueTimingCopy(patient,timing))}</span></div>
      <div class="admin-action-tags">${badges}</div>
      <div class="admin-patient-actions">
        ${hasEarliest&&patient.earliestAppointmentRequestId?`<a class="primary earliest" href="./appointment-requests.html?focus=${encodeURIComponent(patient.earliestAppointmentRequestId)}">${lang==='en'?'Follow up urgently':'متابعة عاجلة ⚡'}</a>`:''}
        ${hasPlan?`<a class="primary${planComplianceReason?' plan-required-action':''}" href="${escapeHtml(adminPlanUrl(item))}">${planComplianceReason?(planComplianceReason.type==='plan_started_unprinted'?(lang==='en'?'Print plan now':'طباعة الخطة الآن'):(lang==='en'?'Approve and print':'اعتماد وطباعة الخطة')):(lang==='en'?'Open plan':'فتح الخطة')}</a>`:''}
        ${hasPayment?`<a class="primary payment" href="${escapeHtml(adminClinicUrl(item.clinic.id,'paymentPanel'))}">${lang==='en'?'Open payment':'فتح الدفع'}</a>`:''}
        ${hasMissingPayment?`<a class="primary payment-missing-action" href="${escapeHtml(adminClinicUrl(item.clinic.id,'patientListTitle'))}">${lang==='en'?'Complete remaining payment':'استكمال دفع المتبقي'}</a>`:''}
        <a href="${escapeHtml(adminClinicUrl(item.clinic.id))}">${lang==='en'?'Open clinic list':'فتح قائمة العيادة'}</a>
      </div>
    </article>`;
  }).join('');
  const waitingMarkup=`<section class="admin-queue-section waiting" aria-labelledby="adminWaitingSectionTitle"><header><div><h3 id="adminWaitingSectionTitle">${lang==='en'?'Waiting and in progress':'في الانتظار والمتابعة'}</h3><p>${lang==='en'?'The patient due now is automatically placed first.':'يظهر من حان موعده تلقائيًا في أعلى القائمة.'}</p></div><b>${waiting.length}</b></header>${waiting.length?renderItems(waiting,'waiting'):`<div class="admin-queue-empty-state">${lang==='en'?'No patients are waiting right now.':'لا يوجد مرضى في الانتظار حاليًا.'}</div>`}</section>`;
  const completedOpen=(completedWasOpen===null?($('adminHubScopeFilter')?.value||'attention')==='attention':completedWasOpen)?' open':'';
  const completedMarkup=`<details class="admin-queue-section completed"${completedOpen}><summary><span><strong>${lang==='en'?'Completed':'تم إنجازه'}</strong><small>${lang==='en'?'Completed patients remain available for review.':'تبقى الحالات المنجزة متاحة للمراجعة.'}</small></span><b>${completed.length}</b></summary><div class="admin-queue-completed-list">${completed.length?renderItems(completed,'completed'):`<div class="admin-queue-empty-state">${lang==='en'?'No completed patients yet.':'لا يوجد مرضى منجزون حتى الآن.'}</div>`}</div></details>`;
  list.innerHTML=waitingMarkup+completedMarkup;
  list.scrollTop=previousScrollTop;
  if(focusedCompletedSummary)list.querySelector('details.admin-queue-section.completed>summary')?.focus({preventScroll:true});
  else if(focusedHref)[...list.querySelectorAll('a')].find(link=>link.getAttribute('href')===focusedHref)?.focus({preventScroll:true});
}
function scheduleAdminPatientHub(delay=adminHubCadence()){
  clearTimeout(adminPatientHub.timer);
  if(!adminPatientHub.started||VIEW_MODE!=='admin')return;
  adminPatientHub.timer=setTimeout(()=>refreshAdminPatientHub(),pulseDelay(delay));
}
async function refreshAdminPatientHub({force=false}={}){
  if(VIEW_MODE!=='admin'||authUser?.role!=='admin'||!authReady||adminPatientHub.loading)return false;
  if(!force&&adminPatientHub.date===selectedDate&&Date.now()-Number(adminPatientHub.updatedAt||0)<adminHubCadence()){
    scheduleAdminPatientHub();
    return false;
  }
  const requestedDate=selectedDate;
  adminPatientHub.loading=true;
  adminPatientHub.error='';
  renderAdminPatientHub();
  try{
    const response=await request(`${ADMIN_PATIENTS_API}?date=${encodeURIComponent(requestedDate)}&_=${Date.now()}`,{},15000);
    if(response.status===401){lockApp('انتهت الجلسة. سجّل الدخول مرة أخرى.');return false}
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||'تعذر تجميع مرضى العيادات');
    if(selectedDate!==requestedDate)return false;
    adminPatientHub.records=Array.isArray(data.records)?data.records:[];
    adminPatientHub.date=requestedDate;
    adminPatientHub.updatedAt=Date.now();
    adminPatientHub.error='';
    renderAdminPatientHub();
    return true;
  }catch(error){
    adminPatientHub.error=lang==='en'?`Could not refresh all clinics: ${String(error.message||error)}`:`تعذر تحديث جميع العيادات: ${String(error.message||error)}`;
    renderAdminPatientHub();
    return false;
  }finally{
    adminPatientHub.loading=false;
    renderAdminPatientHub();
    scheduleAdminPatientHub();
  }
}
function startAdminPatientHub(){
  if(VIEW_MODE!=='admin'||adminPatientHub.started)return;
  adminPatientHub.started=true;
  if(!window.__adminHubListeners){
    window.__adminHubListeners=true;
    window.addEventListener('online',()=>scheduleAdminPatientHub(1000));
    window.addEventListener('focus',()=>scheduleAdminPatientHub(syncCadence().workHours?1000:adminHubCadence()));
    document.addEventListener('visibilitychange',()=>scheduleAdminPatientHub(document.hidden?adminHubCadence():(syncCadence().workHours?1000:adminHubCadence())));
  }
  refreshAdminPatientHub({force:true});
}
function stopAdminPatientHub(){
  adminPatientHub.started=false;
  adminPatientHub.loading=false;
  clearTimeout(adminPatientHub.timer);
  adminPatientHub.timer=null;
}
async function reconcileRevisionConflict(date,snapshot){
  const latestResponse=await request(stateUrl(date,true));
  if(!latestResponse.ok)throw new Error(`HTTP ${latestResponse.status}`);
  const latest=await latestResponse.json();
  if(selectedDate!==date)return false;
  const deletedPatientIds=mergeDeletedPatientIds(latest.deletedPatientIds||[],snapshot.deletedPatientIds||[],sync.deletedPatientIds),deletedPatientSet=new Set(deletedPatientIds);
  const merged=new Map((Array.isArray(latest.patients)?latest.patients:[]).filter(patient=>!deletedPatientSet.has(String(patient.id))).map(patient=>[String(patient.id),{...patient}]));
  snapshot.patients.forEach(patient=>{
    const id=String(patient.id);if(deletedPatientSet.has(id))return;const remote=merged.get(id);
    merged.set(id,remote?mergePatientVersions(remote,patient):{...patient});
  });
  patients=[...merged.values()].sort((a,b)=>String(a.start||'').localeCompare(String(b.start||'')));
  sync.deletedPatientIds=deletedPatientIds;
  if(!notes&&latest.notes)notes=String(latest.notes);
  if(Number(latest.updateAlert?.updatedAt||0)>Number(updateAlert?.updatedAt||0))updateAlert={...latest.updateAlert};
  sync.revision=Number(latest.revision||0);
  sync.updatedAt=Number(latest.updatedAt||0);
  sync.ready=true;
  sync.dirty=true;
  sync.localVersion+=1;
  sync.localUpdatedAt=Date.now();
  persistLocal(true);
  render();
  // لا ادعاء للحفظ قبل قبول الخادم؛ ورسالة واحدة لكل سلسلة رفض متتالية
  if(!Number(sync.conflictStreak||0))toast(lang==='en'?'Changes merged — not saved yet':'دُمجت التعديلات — لم تُحفظ بعد',lang==='en'?'Another device updated the list. Both sets of changes were merged on this device and will be sent again automatically; they are saved once the server accepts them.':'عدّل جهاز آخر القائمة في الوقت نفسه. دُمجت التعديلات على هذا الجهاز وسيُعاد إرسالها تلقائيًا، ولا تُعد محفوظة حتى يقبلها الخادم.');
  return true;
}
async function pushState(){
  if(sync.pushing||!sync.dirty||sync.blockedCode)return false;
  if(sync.pulling){scheduleAutomaticSync(250);return false}
  sync.pushing=true;
  const sentVersion=sync.localVersion;
  const sentDate=selectedDate;
  const snapshot=serialize();
  setBadge('saving',lang==='en'?'Saving automatically…':'جارٍ الحفظ تلقائيًا…');
  try{
    const res=await request(stateUrl(sentDate),{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(snapshot)});
    if(res.status===409){
      const conflict=await res.clone().json().catch(()=>({}));
      if(conflict.code==='DUPLICATE_PATIENT'){
        sync.blockedCode='DUPLICATE_PATIENT';
        sync.error=lang==='en'?'Duplicate patient: review the file number or national ID.':'المريض مكرر: راجع رقم الملف أو الهوية في السجل المكرر.';
        setBadge('error',lang==='en'?'Duplicate appointment needs review':'يوجد موعد مكرر يحتاج مراجعة',sync.error);
        toast(lang==='en'?'Duplicate appointment blocked':'تم منع موعد مكرر',sync.error);
        persistLocal(true);
        return false;
      }
      await reconcileRevisionConflict(sentDate,snapshot);
      noteSyncConflict();
      return false;
    }
    if(!res.ok)throw new Error(`HTTP ${res.status}`);
    const data=await res.json();
    if(selectedDate!==sentDate)return false;
    sync.revision=Number(data.revision||sync.revision);
    sync.updatedAt=Number(data.updatedAt||Date.now());
    sync.deletedPatientIds=mergeDeletedPatientIds(data.deletedPatientIds||[],snapshot.deletedPatientIds||[],sync.deletedPatientIds);
    const acceptedDeletedPatientIds=new Set(sync.deletedPatientIds),beforeAcceptedPatients=JSON.stringify(patients);
    if(Array.isArray(data.patients)&&sentVersion===sync.localVersion)patients=data.patients.map(patient=>({...patient,name:String(patient.name||'').trim()}));
    else patients=patients.filter(patient=>!acceptedDeletedPatientIds.has(String(patient.id)));
    if(JSON.stringify(patients)!==beforeAcceptedPatients)render();
    sync.dirty=sentVersion!==sync.localVersion;
    sync.ready=true;
    sync.error='';
    sync.lastSync=Date.now();
    // تتبّع محلي للواجهة فقط (لا يغيّر عقد المزامنة): آخر نسخة محلية قبلها الخادم، لإظهار «بانتظار المزامنة» في «مكتمل»
    sync.acceptedVersion=Math.max(Number(sync.acceptedVersion||0),sentVersion);sync.acceptedDate=sentDate;
    resetSyncConflictBackoff();
    try{settleCompletionPending()}catch(error){console.warn('completion sync marker',error)}
    persistLocal(sync.dirty);
    announceSyncedState(sentDate,sync.revision);
    // The state endpoint already persists identity changes. Keep the explicit
    // correction queue as a durable retry, but never hold the live list lock
    // while its (potentially many) profile requests are processed.
    if(snapshot.directoryCorrections?.length)schedulePatientDirectoryCorrectionRetry(0);
    if(sync.dirty)setBadge('saving',lang==='en'?'Saving latest changes…':'جارٍ حفظ آخر التعديلات…',`revision ${sync.revision}`);
    else setIdleSyncBadge(`revision ${sync.revision}`);
    if(VIEW_MODE==='admin')refreshAdminPatientHub({force:true});
    if(sync.dirty){clearTimeout(sync.pushTimer);sync.pushTimer=setTimeout(pushState,80)}
    return true;
  }catch(e){
    sync.error=e.name==='AbortError'?'انتهت مهلة الحفظ':String(e.message||e);
    setBadge('error',lang==='en'?'Save failed — retrying':'فشل الحفظ — ستتم إعادة المحاولة',sync.error);
    persistLocal(true);
    return false;
  }finally{
    sync.pushing=false;
    if(sync.dirty&&!sync.blockedCode){
      const cadence=syncCadence();
      scheduleAutomaticSync(syncConflictDelay(sync.error?(cadence.workHours?30000:cadence.delay):2500));
    }
  }
}
/* QA3: تأخير متزايد بعد رفض 409 المتكرر (1، 2، 4، 8… حتى 30 ث)، ويُصفَّر عند قبول الخادم.
   توقيت فقط: شكل الطلب ومنطق الدمج (reconcileRevisionConflict) كما هما. */
const SYNC_CONFLICT_MAX_DELAY=30000;
function syncConflictBackoffMs(streak){return streak>0?Math.min(SYNC_CONFLICT_MAX_DELAY,1000*2**Math.min(15,streak-1)):0}
function noteSyncConflict(now=Date.now()){
  sync.conflictStreak=Number(sync.conflictStreak||0)+1;
  const wait=syncConflictBackoffMs(sync.conflictStreak);
  sync.conflictRetryAt=now+wait;
  setBadge('saving',lang==='en'?`Not saved yet — the server has a newer list; merged here, retrying in ${Math.round(wait/1000)}s`:`لم يُحفظ بعد — لدى الخادم نسخة أحدث؛ دُمجت هنا وستُعاد المحاولة خلال ${Math.round(wait/1000)} ث`);
  return wait;
}
function resetSyncConflictBackoff(){sync.conflictStreak=0;sync.conflictRetryAt=0}
function syncConflictDelay(delay,now=Date.now()){return Math.max(Number(delay)||0,Number(sync.conflictRetryAt||0)-now)}
function applyRemote(data){
  if(sync.dirty)return false;
  patients=Array.isArray(data.patients)?data.patients.map(p=>({...p,name:String(p.name||'').trim()})):[];
  notes=String(data.notes||'');
  updateAlert=data.updateAlert&&typeof data.updateAlert==='object'?{...data.updateAlert}:{active:false,message:'',updatedAt:0,kind:''};
  els.notes.value=notes;
  sync.revision=Number(data.revision||0);
  sync.updatedAt=Number(data.updatedAt||0);
  sync.deletedPatientIds=mergeDeletedPatientIds(data.deletedPatientIds||[]);
  sync.blockedCode='';
  sync.ready=true;
  sync.error='';
  sync.localUpdatedAt=Date.now();
  persistLocal(false);
  render();
  return true;
}
async function pullState(force=false){
  if(sync.pulling||sync.pushing||sync.dirty)return false;
  sync.pulling=true;
  const versionAtStart=sync.localVersion;
  const dateAtStart=selectedDate;
  if(!sync.ready)setBadge('connecting',lang==='en'?'Connecting automatically…':'جارٍ الاتصال تلقائيًا…');
  try{
    const res=await request(stateUrl(dateAtStart,true));
    if(res.status===401){lockApp('انتهت الجلسة. سجّل الدخول مرة أخرى.');return false}
    if(!res.ok)throw new Error(`HTTP ${res.status}`);
    const data=await res.json();
    if(selectedDate!==dateAtStart)return false;
    if(sync.dirty||sync.localVersion!==versionAtStart){scheduleAutomaticSync(150);return false}
    if(data.exists){
      const rev=Number(data.revision||0),updated=Number(data.updatedAt||0);
      if(force||rev>sync.revision||updated>sync.updatedAt){
        const detected=!force&&sync.ready?detectRemoteNotification(patients.map(p=>({...p})),{...updateAlert},data):null;
        const notification=detected&&!remoteNotificationIsQuiet(detected)?detected:null;
        applyRemote(data);
        if(notification&&automatedAlertsAllowed()){playAlertSound(notification.tag||notification.type);showSystemNotification(notification)}
      }
    }else if(patients.length||notes||updateAlert.active){
      sync.dirty=true;
      sync.localUpdatedAt=Date.now();
      persistLocal(true);
      scheduleAutomaticSync(100);
      return false;
    }
    sync.ready=true;
    sync.error='';
    sync.lastSync=Date.now();
    if(!sync.dirty)setIdleSyncBadge(`revision ${sync.revision}`);
    return true;
  }catch(e){
    sync.error=e.name==='AbortError'?'انتهت مهلة الاتصال':String(e.message||e);
    setBadge('error',lang==='en'?'Connection failed — retrying':'فشل الاتصال — ستتم إعادة المحاولة',sync.error);
    return false;
  }finally{
    sync.pulling=false;
    if(sync.dirty)scheduleAutomaticSync(100);
  }
}
function scheduleAutomaticSync(delay=POLL_MS){
  clearTimeout(sync.autoTimer);
  /* بعد انتهاء الجلسة لا استطلاع: كان الطلب يُعاد كل 30 ث ويُرفض 401 لساعات */
  if(!authReady)return;
  sync.autoTimer=setTimeout(runAutomaticSync,syncDelayUntilWorkStart(delay));
}
function syncDelayUntilWorkStart(delay,now=Date.now()){
  if(syncCadence(now).workHours)return delay;
  const local=new Date(now+RIYADH_OFFSET_MS);
  let start=Date.UTC(local.getUTCFullYear(),local.getUTCMonth(),local.getUTCDate(),7)-RIYADH_OFFSET_MS;
  if(start<=now)start+=86400000;
  return Math.min(delay,Math.max(100,start-now));
}

async function runAutomaticSync(){
  clearTimeout(sync.autoTimer);
  if(!authReady)return;
  if(sync.cycleRunning){sync.pendingWake=true;return}

  if(!navigator.onLine){
    sync.ready=false;
    sync.error='الجهاز غير متصل بالإنترنت';
    setBadge('error',lang==='en'?'Offline — retrying':'غير متصل — ستتم إعادة المحاولة',sync.error);
    scheduleAutomaticSync(syncCadence().workHours?60000:syncCadence().delay);
    return;
  }

  sync.cycleRunning=true;
  sync.pendingWake=false;
  try{
    if(sync.dirty){
      // بعد 409 متكرر: لا إعادة إرسال قبل انقضاء التأخير المتزايد
      if(!(Number(sync.conflictRetryAt||0)>Date.now()))await pushState();
    }else{
      await pullState(false);
    }
    // Auxiliary endpoints must not delay the next patient revision check.
    refreshAuxiliaryData().catch(error=>console.warn('Auxiliary refresh failed',error?.name||'Error'));
    checkApplicationUpdate();
  }catch(error){
    console.error('Automatic sync cycle failed',error);
  }finally{
    sync.cycleRunning=false;
    const cadence=syncCadence();
    const nextDelay=sync.pendingWake?50:(sync.error?(cadence.workHours?30000:cadence.delay):(sync.dirty?250:cadence.delay));
    if(!sync.error&&!sync.dirty&&!cadence.workHours){
      setIdleSyncBadge();
    }
    scheduleAutomaticSync(Math.max(nextDelay,Number(sync.conflictRetryAt||0)-Date.now()));
  }
}

async function checkApplicationUpdate(now=Date.now()){
  const registration=sync.pwaRegistration;
  if(!registration||sync.pwaChecking||!navigator.onLine||!syncDisplayVisible())return;
  const interval=syncCadence(now).workHours?5*60*1000:30*60*1000;
  if(now-sync.pwaCheckAt<interval)return;
  sync.pwaChecking=true;sync.pwaCheckAt=now;
  try{await registration.update()}
  catch(error){console.warn('Application update check failed',error?.name||'Error')}
  finally{sync.pwaChecking=false}
}
function auxiliaryCadence(now=Date.now()){
  if(adminPulse.healthy)return ADMIN_PULSE_SAFETY_MS;
  const cadence=syncCadence(now);
  if(cadence.workHours)return syncDisplayVisible()?AUX_WORK_MS:AUX_WORK_HIDDEN_MS;
  return document.hidden?AUX_OFF_HOURS_HIDDEN_MS:AUX_OFF_HOURS_MS;
}
async function refreshAuxiliaryData({force=false}={}){
  if(sync.auxBusy)return;
  if(!force&&sync.auxLastRun&&Date.now()-sync.auxLastRun<auxiliaryCadence())return;
  sync.auxBusy=true;
  sync.auxLastRun=Date.now();
  try{
    await Promise.allSettled([
      refreshTreatmentPlanRegistry(false),
      refreshManualAlert(false),
      refreshLabCases(false)
    ]);
  }finally{sync.auxBusy=false}
}

async function startAutomaticSync(){
  if(sync.autoStarted)return;
  sync.autoStarted=true;
  setupCrossDeviceSyncSignals();

  setBadge('connecting',lang==='en'?'Connecting automatically…':'جارٍ تفعيل المزامنة تلقائيًا…');

  const wake=(event)=>{
    clearTimeout(sync.autoTimer);
    const cadence=syncCadence();
    const elapsed=Date.now()-Number(sync.lastSync||0);
    if(sync.dirty||event?.type==='online'||cadence.workHours||!sync.lastSync||elapsed>=cadence.delay)runAutomaticSync();
    else{
      setIdleSyncBadge();
      scheduleAutomaticSync(Math.max(1000,cadence.delay-elapsed));
    }
  };

  window.addEventListener('online',wake);
  window.addEventListener('focus',wake);
  window.addEventListener('pageshow',wake);
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)wake();
  });
  window.addEventListener('offline',()=>{
    sync.ready=false;
    sync.error='الجهاز غير متصل بالإنترنت';
    setBadge('error',lang==='en'?'Offline — retrying':'غير متصل — ستتم إعادة المحاولة',sync.error);
    scheduleAutomaticSync(syncCadence().workHours?60000:syncCadence().delay);
  });

  await runAutomaticSync();
}
function mutate(fn){
  const before=new Map(patients.map(patient=>[String(patient.id),JSON.stringify(patient)]));
  fn();
  const now=Date.now();
  patients.forEach(patient=>{
    const previous=before.get(String(patient.id));
    if(previous===JSON.stringify(patient))return;
    let prior={};try{prior=previous?JSON.parse(previous):{}}catch{}
    if(patient.status!==prior.status)patient.statusUpdatedAt=now;
    patient.recordUpdatedAt=now;
  });
  sync.blockedCode='';
  sync.error='';
  markDirty();
}
function derivedStatus(p){if(['done','cancel','left','asks_delay','arrived','early_arrival','active'].includes(p.status))return p.status;const now=new Date(),en=timeDate(p.end);if(now>en&&p.status==='waiting')return'late';return p.status;}
function currentPatient(){
  const available=patients.filter(p=>!['done','cancel','left'].includes(p.status));
  return available.find(p=>p.status==='active')||available.find(p=>derivedStatus(p)==='active')||null;
}
function sortedPendingPatients(){
  return patients
    .filter(p=>!['done','cancel','left'].includes(p.status))
    .sort((a,b)=>{
      const priority=p=>p.status==='arrived'?0:p.status==='early_arrival'?1:p.status==='asks_delay'?2:derivedStatus(p)==='late'?3:4;
      return priority(a)-priority(b)||String(a.start||'').localeCompare(String(b.start||''));
    });
}
function flowLeadPatient(){return currentPatient()||sortedPendingPatients()[0]||null}
function upcomingPatients(excludedId=null){
  return sortedPendingPatients().filter(p=>excludedId===null||String(p.id)!==String(excludedId));
}
function appointmentDurationMinutes(patient){
  if(!patient?.start||!patient?.end)return 0;
  const start=timeDate(patient.start).getTime(),end=timeDate(patient.end).getTime();
  if(!Number.isFinite(start)||!Number.isFinite(end))return 0;
  const duration=Math.round((end-start)/60000);
  return duration>0?duration:0;
}
function appointmentDurationLabel(patient){
  const minutes=appointmentDurationMinutes(patient);
  if(!minutes)return'—';
  if(lang==='en'){
    const hours=Math.floor(minutes/60),rest=minutes%60;
    return hours?`${hours}h${rest?` ${rest}m`:''}`:`${minutes} min`;
  }
  const hours=Math.floor(minutes/60),rest=minutes%60;
  if(hours)return`${hours} س${rest?` و${rest} د`:''}`;
  return`${minutes} دقيقة`;
}
function appointmentExitLabel(patient){
  const hasActual=Number(patient?.actualEndedAt||0)>0;
  return lang==='en'?(hasActual?'Actual exit':'Expected exit'):(hasActual?'الخروج الفعلي':'الخروج المتوقع');
}
function appointmentExitTime(patient){
  const actual=Number(patient?.actualEndedAt||0);
  if(actual)return new Date(actual).toLocaleTimeString(lang==='en'?'en-GB':'ar-SA',{hour:'2-digit',minute:'2-digit'});
  return patient?.end||'—';
}
function appointmentTimeDetailsMarkup(patient){
  if(!patient)return'';
  return `<div class="queue-time-grid" aria-label="${escapeHtml(lang==='en'?'Appointment times':'تفاصيل وقت الموعد')}"><span><small>${escapeHtml(lang==='en'?'Entry':'الدخول')}</small><b>${escapeHtml(patient.start||'—')}</b></span><span><small>${escapeHtml(appointmentExitLabel(patient))}</small><b>${escapeHtml(appointmentExitTime(patient))}</b></span><span><small>${escapeHtml(lang==='en'?'Duration':'المدة')}</small><b>${escapeHtml(appointmentDurationLabel(patient))}</b></span></div>`;
}
function clinicToneFor(patient,activelyTreating=false){
  if(!patient)return'idle';
  const status=derivedStatus(patient);
  if(activelyTreating){
    const start=timeDate(patient.start).getTime(),end=timeDate(patient.end).getTime(),now=Date.now();
    if(Number.isFinite(end)&&now>end)return'red';
    const duration=Math.max(1,end-start),remaining=end-now;
    return remaining<=Math.min(15*60000,duration*.25)?'orange':'green';
  }
  if(['arrived','early_arrival','active'].includes(status))return'blue';
  if(status==='late')return'orange';
  return'blue';
}
function stageFor(p){if(!p)return'stage-idle';const st=timeDate(p.start).getTime(),en=timeDate(p.end).getTime(),now=Date.now();const ratio=Math.max(0,Math.min(1,(now-st)/Math.max(1,en-st)));if(ratio<.5)return'stage-green';if(ratio<.75)return'stage-yellow';if(ratio<.9)return'stage-orange';return'stage-red';}
function paymentStage(p){if(!p?.paymentRequired)return'';if(p.paymentCompletedAt)return'completed';if(p.paymentAcknowledgedAt)return'received';return'requested'}
function paymentOrderExists(p){
  return Boolean(p?.paymentRequired||Number(p?.paymentRequestedAt||0)>0||String(p?.paymentAction||'').trim()||(Array.isArray(p?.paymentItems)&&p.paymentItems.length));
}
function rootCanalAftercareRequired(items){return Array.isArray(items)&&items.some(item=>['root-canal','root-canal-retreatment'].includes(String(item?.code||'')))}
function rootCanalAftercarePending(patient){return rootCanalAftercareRequired(patient?.paymentItems)&&Number(patient?.rootCanalAftercareRequiredAt||0)>0&&(Number(patient?.rootCanalAftercareSentOrderAt||0)!==Number(patient?.paymentRequestedAt||0)||Number(patient?.rootCanalAftercareRequiredAt||0)>Number(patient?.rootCanalAftercareSentAt||0))}
/* حساب الإدارة يُصدر «الإرشادات العامة» من أي صفحة — ومنها صفحة الطبيب (بلاغ د. يحيى 2026-12-23: الأيقونة لا تعمل حين يفتح المالك صفحة الطبيب
   بحساب الإدارة؛ كان الوضع «clinic» فيُرفض بصمت). الخادم يسمح للإدارة بوضع admin-general فقط، فلا تغيير في الصلاحيات. */
function rootCanalAftercareMode(){return authUser?.role==='admin'?'admin-general':'clinic'}
function rootCanalAftercareDocumentFields(mode){const prefix=mode==='admin-general'?'rootCanalAftercareGeneralDocument':'rootCanalAftercareClinicDocument';return{id:`${prefix}Id`,orderAt:`${prefix}OrderAt`,issuedAt:`${prefix}IssuedAt`}}
function rootCanalAftercareReference(patient,mode){const fields=rootCanalAftercareDocumentFields(mode);if(mode==='clinic'&&!patient?.[fields.id])return{id:String(patient?.rootCanalAftercareDocumentId||''),orderAt:Number(patient?.rootCanalAftercareDocumentOrderAt||0),issuedAt:Number(patient?.rootCanalAftercareDocumentIssuedAt||0)};return{id:String(patient?.[fields.id]||''),orderAt:Number(patient?.[fields.orderAt]||0),issuedAt:Number(patient?.[fields.issuedAt]||0)}}
function rootCanalAftercareButtonMarkup(patient){
  if(!rootCanalAftercareRequired(patient?.paymentItems))return'';
  const pending=rootCanalAftercarePending(patient),orderAt=Number(patient?.paymentRequestedAt||0),reference=rootCanalAftercareReference(patient,rootCanalAftercareMode()),hasCurrentDocument=Boolean(reference.id&&reference.orderAt===orderAt),sentCurrent=Boolean(Number(patient?.rootCanalAftercareSentAt||0)>0&&Number(patient?.rootCanalAftercareSentOrderAt||0)===orderAt);
  if(!pending&&!hasCurrentDocument&&!sentCurrent)return'';
  const label=pending?(lang==='en'?'Share root-canal instructions':'مشاركة تعليمات العصب'):(lang==='en'?'Instructions sent':'تم إرسال التعليمات');
  return `<button type="button" class="mini aftercare-row-btn ${pending?'aftercare-pending':'aftercare-sent'}" data-aftercare-id="${escapeHtml(patient.id)}" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}"><span class="aftercare-pain-icon" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="30" cy="18" r="11"/><path d="M18 55c1-15 4-23 12-24 8 1 12 9 13 24M20 35c-7 6-8 13-5 19M38 34c7 4 9 10 9 18"/><path class="aftercare-hand" d="M17 39c6-3 10-7 13-13"/><path class="aftercare-bolt" d="M49 8 41 23h8l-5 15 15-20h-9l5-10z"/></svg></span><span>${escapeHtml(label)}</span></button>`;
}
function installRootCanalAftercareUI(){
  const icon=`<span class="aftercare-pain-icon" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="30" cy="18" r="11"/><path d="M18 55c1-15 4-23 12-24 8 1 12 9 13 24M20 35c-7 6-8 13-5 19M38 34c7 4 9 10 9 18"/><path class="aftercare-hand" d="M17 39c6-3 10-7 13-13"/><path class="aftercare-bolt" d="M49 8 41 23h8l-5 15 15-20h-9l5-10z"/></svg></span>`;
  const requirement=document.createElement('section');requirement.id='rootCanalAftercareRequirement';requirement.className='root-canal-aftercare-requirement';requirement.hidden=true;requirement.setAttribute('aria-live','polite');
  requirement.innerHTML=`${icon}<span><strong id="rootCanalAftercareRequirementTitle">يلزم إرسال تعليمات ما بعد علاج العصب</strong><small id="rootCanalAftercareRequirementHelp">سيظهر تذكير تفاعلي بجانب اسم المريض بعد حفظ أمر الدفع، ويبقى حتى مشاركة التعليمات.</small></span>`;
  $('paymentActionField').before(requirement);
  const choice=document.createElement('label');choice.id='rootCanalAftercareChoice';choice.className='completion-choice aftercare-recommendation-choice';choice.hidden=true;choice.innerHTML=`<input id="rootCanalAftercareRecommendationCheck" type="checkbox"><span><strong id="rootCanalAftercareChoiceTitle">إضافة توصية مسكنات مع التعليمات</strong><small id="rootCanalAftercareChoiceHelp">اختياري؛ بعد حفظ أمر الدفع تُفتح التعليمات لتحديد توصية الطبيب، ويمكن تخطيه.</small></span>`;$('labOrderChoice').after(choice);
  const medication=type=>`<article data-aftercare-medication="${type.toLowerCase()}"><label><input id="aftercare${type}" type="checkbox"><strong>${type==='Ibuprofen'?'إيبوبروفين':'باراسيتامول'}</strong></label>${['Dose','Frequency','Duration','Notes'].map(field=>field==='Dose'?`<select id="aftercare${type}Dose" aria-label="${type} concentration"><option value="">اختر التركيز</option>${(type==='Ibuprofen'?['400 mg','600 mg']:['500 mg']).map(dose=>`<option value="${dose}">${dose}</option>`).join('')}</select>`:`<input id="aftercare${type}${field}" maxlength="${field==='Notes'?240:field==='Frequency'?100:80}" placeholder="${{Frequency:'التكرار',Duration:'المدة',Notes:'ملاحظات الطبيب (اختياري)'}[field]}">`).join('')}</article>`;
  const modal=document.createElement('div');modal.id='rootCanalAftercareModal';modal.className='modal';
  modal.innerHTML=`<div class="modal-card root-canal-aftercare-modal-card" role="dialog" aria-modal="true" aria-labelledby="rootCanalAftercareModalTitle"><header class="aftercare-modal-head">${icon}<div><h3 id="rootCanalAftercareModalTitle">تعليمات ما بعد علاج العصب</h3><p id="rootCanalAftercarePatientText">بيانات المريض ستُملأ تلقائيًا.</p></div><button type="button" data-close="rootCanalAftercareModal" aria-label="إغلاق">×</button></header><p class="aftercare-intro-preview">عزيزنا المراجع، أُجري لك اليوم إجراء لعلاج العصب وجذور الأسنان، مما يستدعي توعيتك بأهمية اتباع التعليمات التالية.</p><p id="aftercareSourceNotice" class="aftercare-source-notice">إرشادات العناية تصدر من عيادة الطبيب المعالج.</p><label class="aftercare-phone"><span id="rootCanalAftercarePhoneLabel">رقم واتساب المريض</span><input id="rootCanalAftercarePhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="9665XXXXXXXX"></label><section class="aftercare-medication-picker" aria-labelledby="aftercareMedicationTitle"><div><h4 id="aftercareMedicationTitle">توصية المسكنات التي يحددها الطبيب</h4><p id="aftercareMedicationHelp">اختر المسكن وتركيزه والتكرار والمدة. لا يتم تحديد أي علاج تلقائيًا.</p></div>${medication('Ibuprofen')}${medication('Paracetamol')}</section><p id="aftercareAntibioticSeparate" class="aftercare-antibiotic-separate">المضاد الحيوي قرار منفصل للطبيب، ويصدر عند الحاجة عبر الوصفة العلاجية المستقلة؛ لا يُرفق تلقائيًا مع هذه التعليمات.</p><section class="aftercare-whatsapp-message" aria-labelledby="rootCanalAftercareWhatsAppTitle"><strong id="rootCanalAftercareWhatsAppTitle">مقدمة رسالة واتساب</strong><p id="rootCanalAftercareWhatsAppMessage"></p><button id="copyRootCanalAftercareMessageBtn" type="button">نسخ مقدمة واتساب</button></section><p id="rootCanalAftercareError" class="auth-error" aria-live="polite"></p><p id="rootCanalAftercareShareHelp" class="aftercare-share-help" aria-live="polite" hidden></p><div class="modal-actions"><button type="button" data-close="rootCanalAftercareModal">إغلاق</button><button id="copyRootCanalAftercareBtn" type="button">تنزيل ملف PDF</button><button id="printRootCanalAftercareBtn" type="button">فتح PDF للطباعة</button><button id="sendRootCanalAftercareBtn" type="button" class="review-send">مشاركة ملف PDF</button><button id="confirmRootCanalAftercareSentBtn" type="button" hidden>تأكيد إرسال التعليمات</button></div></div>`;
  const generalNotice=document.createElement('p');generalNotice.id='rootCanalAftercareGeneralNotice';generalNotice.className='aftercare-antibiotic-separate';generalNotice.hidden=true;modal.querySelector('.aftercare-medication-picker').before(generalNotice);
  const generalAnalgesics=document.createElement('section');generalAnalgesics.id='rootCanalAftercareGeneralAnalgesics';generalAnalgesics.className='aftercare-general-analgesics';generalAnalgesics.hidden=true;generalAnalgesics.innerHTML='<h4 id="aftercareGeneralAnalgesicsTitle">توصية اختيارية بالمسكنات</h4><p id="aftercareGeneralAnalgesicsHelp">اتركها فارغة إذا لم تُحدَّد توصية. لا تتضمن هذه الورقة التكرار أو المدة.</p><label><span id="aftercareAdminIbuprofenLabel">إيبوبروفين</span><select id="aftercareAdminIbuprofen"><option id="aftercareAdminIbuprofenNone" value="">بدون توصية</option><option value="400 mg">400 mg</option><option value="600 mg">600 mg</option></select></label><label><input id="aftercareAdminParacetamol" type="checkbox"><span id="aftercareAdminParacetamolLabel">باراسيتامول 500 mg</span></label>';generalNotice.after(generalAnalgesics);
  const issueNew=document.createElement('button');issueNew.id='issueNewRootCanalAftercareBtn';issueNew.type='button';issueNew.textContent='إصدار تعليمات جديدة';modal.querySelector('#copyRootCanalAftercareBtn').before(issueNew);
  const existingStatus=document.createElement('p');existingStatus.id='rootCanalAftercareExistingStatus';existingStatus.className='aftercare-existing-status';existingStatus.setAttribute('role','status');existingStatus.hidden=true;modal.querySelector('.aftercare-intro-preview').before(existingStatus);
  const whatsappFallback=document.createElement('a');whatsappFallback.id='rootCanalAftercareWhatsAppFallback';whatsappFallback.className='aftercare-whatsapp-fallback';whatsappFallback.hidden=true;whatsappFallback.target='_blank';whatsappFallback.rel='noopener noreferrer';whatsappFallback.textContent='فتح واتساب لإرفاق PDF';modal.querySelector('#rootCanalAftercareShareHelp').after(whatsappFallback);
  $('reviewModal').after(modal);
}
function paymentMissingAfterCompletion(p){
  return VIEW_MODE==='admin'&&dailyQuickActionsVisible()&&derivedStatus(p)==='done'&&!paymentOrderExists(p)&&!Number(p?.paymentCompletedAt||0)&&!Number(p?.paymentNotRequiredAt||0);
}
function paymentMissingBadgeMarkup(p){
  if(!paymentMissingAfterCompletion(p))return'';
  const label=lang==='en'?'Complete remaining payment':'استكمال دفع المتبقي';
  const help=lang==='en'?'Treatment completed — review and collect the remaining balance':'اكتمل العلاج — راجع المبلغ المتبقي واستكمل تحصيله';
  return `<span class="payment-missing-badge" role="status" title="${escapeHtml(help)}"><span aria-hidden="true">!</span>${escapeHtml(label)}</span>`;
}
function paymentBadgeMarkup(p){
  if(Number(p?.paymentNotRequiredAt||0)>0)return `<span class="payment-row-badge not-required">${escapeHtml(lang==='en'?'✓ No payment required':'✓ لا توجد دفعة مطلوبة')}</span>`;
  const stage=paymentStage(p);if(!stage)return'';
  const labels=lang==='en'?{requested:'Payment requested',received:'Request received',completed:'Payment completed'}:{requested:'بانتظار استلام طلب الدفع',received:'تم استلام طلب الدفع',completed:'✓ تم تنفيذ الدفع'};
  return `<span class="payment-row-badge ${stage}">${escapeHtml(labels[stage])}</span>`;
}
// The doctor's flag stays until a plan for this patient is approved and signed
// after the flag was raised. Drafts, submitted, rejected or cancelled plans keep it.
function treatmentPlanSignedAt(p){
  const record=treatmentPlanRecord(p);
  if(record)return record.status==='approved_signed'?Number(record.consentVerifiedAt||record.approvedAt||record.patientAcceptedAt||record.updatedAt||0):0;
  return effectiveTreatmentPlanStatus(p)==='approved_signed'?Number(p?.treatmentPlanUpdatedAt||0):0;
}
function treatmentPlanNeeded(p){const at=Number(p?.treatmentPlanNeededAt||0);return at>0&&treatmentPlanSignedAt(p)<at}
function planNeededBadgeMarkup(p){
  if(!treatmentPlanNeeded(p))return'';
  const label=lang==='en'?'Needs treatment plan':'يحتاج خطة علاجية';
  const help=lang==='en'?'Flagged by the doctor at completion; stays until a treatment plan is approved and signed':'حدده الطبيب عند إكمال العلاج؛ يبقى حتى تُعتمد الخطة وتُوقّع';
  return `<span class="plan-needed-badge" role="status" title="${escapeHtml(help)}"><span aria-hidden="true">📋</span>${escapeHtml(label)}</span>`;
}
function syncPlanNeededChoiceText(){
  const title=$('planNeededChoiceTitle'),help=$('planNeededChoiceHelp');if(!title||!help)return;
  title.textContent=lang==='en'?'Patient needs a treatment plan':'المريض يحتاج خطة علاجية';
  help.textContent=lang==='en'?'Adds a 📋 flag to the patient row and the administration queue until a plan is approved and signed':'يضيف أيقونة 📋 في صف المريض وقائمة الإدارة تبقى حتى تُعتمد خطته وتُوقّع';
}
function ensurePlanNeededChoice(){
  let input=$('planNeededCheck');
  if(!input){
    const anchor=document.querySelector('#paymentModal .plan-choice');if(!anchor)return null;
    const label=document.createElement('label');label.className='completion-choice plan-needed-choice';label.id='planNeededChoice';
    label.innerHTML='<input id="planNeededCheck" type="checkbox"><span class="completion-choice-icon" aria-hidden="true">📋</span><span><strong id="planNeededChoiceTitle"></strong><small id="planNeededChoiceHelp"></small></span>';
    anchor.after(label);input=$('planNeededCheck');
    $('planDraftCheck')?.addEventListener('change',syncPlanNeededChoiceState);
  }
  syncPlanNeededChoiceText();
  return input;
}
function syncPlanNeededChoiceState(){
  const input=$('planNeededCheck'),draft=$('planDraftCheck');if(!input)return;
  const blocked=Boolean(draft?.checked);
  if(blocked)input.checked=false;
  input.disabled=blocked;
  input.closest('.completion-choice')?.classList.toggle('is-disabled',blocked);
}
function resetPlanNeededChoice(p){
  const input=ensurePlanNeededChoice();if(!input)return;
  input.checked=treatmentPlanNeeded(p);
  syncPlanNeededChoiceState();
}
// Visit timer: from the patient's arrival (or treatment start) until "completed".
// Live rows tick every second locally; no network calls are added.
function visitTimerStart(p){const arrived=Number(p?.arrivedAt||0),started=Number(p?.actualStartedAt||0);return arrived>0?arrived:started>0?started:0}
function visitTimerFormat(ms,live){
  const total=Math.max(0,Math.floor(Number(ms||0)/1000)),h=Math.floor(total/3600),m=Math.floor(total%3600/60),sec=total%60,pad=v=>String(v).padStart(2,'0');
  if(live)return h?`${h}:${pad(m)}:${pad(sec)}`:`${pad(m)}:${pad(sec)}`;
  const minutes=Math.max(1,Math.round(total/60));
  if(minutes<60)return lang==='en'?`${minutes} min`:`${minutes} د`;
  return lang==='en'?`${Math.floor(minutes/60)} h ${pad(minutes%60)} min`:`${Math.floor(minutes/60)} س ${pad(minutes%60)} د`;
}
function visitTimerTone(ms){const minutes=Number(ms||0)/60000;return minutes>=60?'long':minutes>=30?'mid':'short'}
function visitTimerMarkup(p){
  const start=visitTimerStart(p),status=String(p?.status||'');
  if(!start||['cancel','left'].includes(status))return'';
  const completed=Number(p?.completedAt||0);
  if(status==='done'){
    if(!(completed>=start))return'';
    const duration=completed-start;
    return `<span class="visit-timer is-done tone-${visitTimerTone(duration)}" title="${escapeHtml(lang==='en'?'Time from arrival to completion':'المدة من الوصول حتى الاكتمال')}"><span aria-hidden="true">⏱</span>${escapeHtml(lang==='en'?'Visit':'مدة الزيارة')} <b>${escapeHtml(visitTimerFormat(duration,false))}</b></span>`;
  }
  const elapsed=Date.now()-start;
  return `<span class="visit-timer is-live tone-${visitTimerTone(elapsed)}" data-visit-timer-start="${start}" role="timer" title="${escapeHtml(lang==='en'?'Time since arrival':'الوقت منذ الوصول')}"><span class="visit-timer-dot" aria-hidden="true"></span>${escapeHtml(lang==='en'?'In clinic':'في العيادة')} <b>${escapeHtml(visitTimerFormat(elapsed,true))}</b></span>`;
}
function tickVisitTimers(){
  if(document.hidden)return;
  document.querySelectorAll('[data-visit-timer-start]').forEach(node=>{
    const elapsed=Date.now()-Number(node.dataset.visitTimerStart||0),value=node.querySelector('b');
    if(value)value.textContent=visitTimerFormat(elapsed,true);
    const tone=`tone-${visitTimerTone(elapsed)}`;
    if(!node.classList.contains(tone)){node.classList.remove('tone-short','tone-mid','tone-long');node.classList.add(tone)}
  });
}
setInterval(tickVisitTimers,1000);
function normalizedPatientPhone(patient){return String(patient?.phone||patient?.mobile||'').replace(/\D/g,'')}
function labCaseMatchesPatient(item,patient){
  if(!item||!patient)return false;
  const caseFile=normalizedPlanFile(item.patient?.file),patientFile=normalizedPlanFile(patient.file);
  const caseNational=planRegistryNationalId(item.patient?.nationalId),national=planRegistryNationalId(patient.nationalId);
  if(caseNational&&national&&caseNational!==national)return false;
  if(caseFile&&patientFile)return caseFile===patientFile;
  if(caseNational&&national)return caseNational===national;
  return Boolean(item.patient?.id&&patient.id&&String(item.patient.id)===String(patient.id));
}
function patientLabCases(patient,{activeOnly=true}={}){
  const terminal=new Set(['delivered_patient','cancelled']);
  return labCasesState.cases.filter(item=>labCaseMatchesPatient(item,patient)&&(!activeOnly||!terminal.has(item.status))).sort((a,b)=>Number(b.updatedAt||0)-Number(a.updatedAt||0));
}
function paymentItemRequiresLab(item={}){
  const value=`${item.code||''} ${item.name||item.service||''}`.toLocaleLowerCase('en');
  return /(?:crown|bridge|veneer|implant-crown|ceramic-crown|ceramic-veneer|denture|night-guard)|(?:تاج|كراون|جسر|فينير|تركيبة\s*زراعة|سيراميك|طقم|واقي\s*ليلي)/i.test(value);
}
function patientNeedsLabCase(patient){
  return Boolean(patient?.status==='done'&&patient?.paymentRequired&&(patient.paymentItems||[]).some(paymentItemRequiresLab)&&!patientLabCases(patient,{activeOnly:false}).length);
}
const LAB_STATUS_ORDER=['pending_send','sent_coordination','sent','in_production','ready_at_lab','received_clinic','delivered_coordination','delivered_patient','needs_adjustment','returned_lab','cancelled'];
function labStatusText(status){return (lang==='en'?{pending_send:'Awaiting lab handoff',sent_coordination:'Sent to coordination',sent:'Handed to lab',in_production:'In production',ready_at_lab:'Ready at lab',received_clinic:'Received by clinic',delivered_coordination:'Handed to coordination',delivered_patient:'Delivered to patient',needs_adjustment:'Needs adjustment',returned_lab:'Returned to lab',cancelled:'Cancelled'}:{pending_send:'بانتظار التسليم للمعمل',sent_coordination:'أُرسلت للتنسيق',sent:'سُلّمت للمعمل',in_production:'قيد التصنيع',ready_at_lab:'جاهزة لدى المعمل',received_clinic:'وصلت ولم تُسلّم',delivered_coordination:'تم تسليمها لموظفي التنسيق',delivered_patient:'سُلّمت للمريض',needs_adjustment:'تحتاج تعديلًا',returned_lab:'أُعيدت للمعمل',cancelled:'ملغاة'})[status]||(lang==='en'?'Lab case':'حالة معمل')}
function labElapsedDays(item){
  const start=Number(item?.sentAt||0);if(!start)return'';
  const end=['received_clinic','delivered_coordination'].includes(item?.status)&&Number(item?.receivedAt)>0?Number(item.receivedAt):Date.now();
  const elapsed=Math.max(0,end-start),days=Math.floor(elapsed/86400000),hours=Math.floor(elapsed%86400000/3600000),minutes=Math.floor(elapsed%3600000/60000);
  if(lang==='en'){
    if(days)return`${days} day${days===1?'':'s'}${hours?` ${hours}h`:''}`;
    if(hours)return`${hours} hour${hours===1?'':'s'}`;
    return`${minutes} minute${minutes===1?'':'s'}`;
  }
  if(days)return`${days} يوم${hours?` و${hours} س`:''}`;
  if(hours)return`${hours} ساعة`;
  return`${minutes} دقيقة`;
}
function labStatusOptionsMarkup(current){
  return LAB_STATUS_ORDER.map(status=>`<option value="${status}"${status===current?' selected':''}>${escapeHtml(labStatusText(status))}</option>`).join('');
}
function labQuickStatusMarkup(item,patient){
  const label=lang==='en'?'Update laboratory delivery status':'تحديث حالة تسليم المعمل';
  return `<select class="lab-status-inline-select" data-lab-status-inline-id="${escapeHtml(item.id)}" data-lab-status-inline-clinic="${escapeHtml(item.clinicId||ACTIVE_CLINIC_ID)}" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}">${labStatusOptionsMarkup(item.status)}</select>`;
}
function labCaseBadgeMarkup(patient){
  const active=patientLabCases(patient);if(!active.length)return'';
  const lead=active[0],tone=['received_clinic','delivered_coordination'].includes(lead.status)?'received':'';
  const elapsed=labElapsedDays(lead);
  const label=active.length>1?`${active.length} ${lang==='en'?'lab cases':'حالات بالمعمل'}`:`${labStatusText(lead.status)}${elapsed?` · ${elapsed}`:''}`;
  const badge=VIEW_MODE==='clinic'
    ? `<button class="lab-row-badge ${tone} clinic-compact-badge" type="button" data-lab-patient="${escapeHtml(patient.id)}" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}"><span aria-hidden="true">🦷</span></button>`
    : `<button class="lab-row-badge ${tone}" type="button" data-lab-patient="${escapeHtml(patient.id)}" title="${lang==='en'?'Open dental lab cases':'فتح حالات معمل الأسنان'}">${escapeHtml(label)}</button>`;
  // Keep the selector beside the patient identity so the delivery stage can be
  // advanced without leaving the patient list. The full history remains in lab.html.
  return `<span class="lab-inline-control">${badge}${labQuickStatusMarkup(lead,patient)}${active.length>1?`<small class="lab-inline-more">+${active.length-1}</small>`:''}</span>`;
}
async function refreshLabCases({force=false}={}){
  const cadence=syncCadence().workHours?120000:600000;
  if(labCasesState.loading||(!force&&labCasesState.lastFetchedAt&&Date.now()-labCasesState.lastFetchedAt<cadence))return labCasesState.cases;
  labCasesState.loading=true;
  try{
    const response=await request(`/api/lab-cases?clinic=${encodeURIComponent(ACTIVE_CLINIC_ID)}`);
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||'تعذر تحميل حالات المعمل');
    labCasesState.cases=Array.isArray(data.cases)?data.cases:[];labCasesState.revision=Number(data.revision||0);labCasesState.updatedAt=Number(data.updatedAt||0);labCasesState.lastFetchedAt=Date.now();
    renderFloatingLabButton();renderTable();updateAdminInterventionBadge();
    if(VIEW_MODE==='admin'&&authUser?.role==='admin'){
      operationsCenter.labCases=operationsCenter.labCases.filter(item=>item.clinicId!==ACTIVE_CLINIC_ID).concat(labCasesState.cases);
      renderOperationsCenter();updateTreatmentPlanCenterTrigger();
    }
    return labCasesState.cases;
  }catch(error){console.warn('Dental lab cases unavailable',error);return labCasesState.cases}
  finally{labCasesState.loading=false}
}
function openLabCasesPage(patient=null){
  const params=new URLSearchParams({clinic:ACTIVE_CLINIC_ID});
  if(patient)params.set('patient',String(patient.file||patient.phone||patient.name||''));
  location.href=`./lab.html?${params.toString()}`;
}
function renderFloatingLabButton(){
  const button=$('floatingLabBtn'),count=$('floatingLabCount');if(!button||!count)return;
  button.classList.remove('is-plan-launcher');
  delete button.dataset.label;
  button.querySelector('.floating-lab-symbol').innerHTML='<span class="tooth">🦷</span><span class="brush">🪥</span>';
  count.hidden=false;
  const terminal=new Set(['delivered_patient','cancelled']);
  const active=labCasesState.cases.filter(item=>item&&item.clinicId===ACTIVE_CLINIC_ID&&!terminal.has(item.status));
  const urgent=active.some(item=>['needs_adjustment','returned_lab'].includes(item.status));
  const ready=active.some(item=>['ready_at_lab','received_clinic','delivered_coordination'].includes(item.status));
  button.classList.toggle('is-urgent',urgent);
  button.classList.toggle('is-ready',!urgent&&ready);
  count.textContent=String(active.length);
  const label=active.length?(lang==='en'?`Open dental lab cases — ${active.length} active`:`فتح قائمة حالات معمل الأسنان — ${active.length} حالة نشطة`):(lang==='en'?'Open dental lab cases':'فتح قائمة حالات معمل الأسنان');
  button.setAttribute('aria-label',label);button.title=label;
}
function reviewRequestMessage(patient,url){
  const name=firstName(patient?.name);
  if(lang==='en')return `Hello ${name},\n\nIt was a pleasure serving you at Best Care Dental Clinics. Your feedback about your experience matters to us and helps us improve. We would appreciate your review on Google through the following link:\n${url}\n\nThank you for your trust. We wish you continued health and a beautiful smile.`;
  return `مرحبًا ${name}،\n\nسعدنا بخدمتك في عيادات أفضل عناية الاستشارية للأسنان. يهمنا رأيك في تجربتك، ويساعدنا تقييمك على الاستمرار في تحسين خدماتنا. يسعدنا أن تشاركنا تقييمك عبر Google من خلال الرابط التالي:\n${url}\n\nشكرًا لثقتك، ونتمنى لك دوام الصحة والابتسامة.`;
}
function normalizeWhatsappNumber(value){
  let digits=String(value||'').replace(/\D/g,'');
  if(digits.startsWith('00'))digits=digits.slice(2);
  if(digits.startsWith('05'))digits=`966${digits.slice(1)}`;
  if(digits.startsWith('5')&&digits.length===9)digits=`966${digits}`;
  return digits;
}
function patientWhatsappNumber(patient){
  return normalizeWhatsappNumber(patient?.phone??patient?.mobile??patient?.contactPhone??'');
}
function toLatinDigits(value){return String(value??'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d))}
function normalizeSearchText(value){return toLatinDigits(value).normalize('NFKD').replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g,'').replace(/\u0640/g,'').replace(/[إأآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').toLowerCase().replace(/\s+/g,' ').trim()}
function normalizeSearchPhone(value){const digits=toLatinDigits(value).replace(/\D/g,'');if(/^009665\d{8}$/.test(digits))return`0${digits.slice(5)}`;if(/^9665\d{8}$/.test(digits))return`0${digits.slice(3)}`;if(/^5\d{8}$/.test(digits))return`0${digits}`;return digits}
function patientMatchesSearch(patient,rawQuery){
  const query=normalizeSearchText(rawQuery);if(!query)return true;
  const name=normalizeSearchText(patient?.name??patient?.fullName),compact=query.replace(/[\s-]/g,''),file=normalizeSearchText(patient?.file??patient?.fileNo).replace(/[\s-]/g,''),phone=normalizeSearchPhone(patient?.phone??patient?.mobile),digits=normalizeSearchPhone(rawQuery);
  return name.includes(query)||Boolean(compact&&file.includes(compact))||Boolean(digits&&phone.includes(digits));
}
function paymentReceiptStamp(patient){return Math.max(0,...(Array.isArray(patient?.paymentReceipts)?patient.paymentReceipts:[]).map(item=>Number(item?.updatedAt||item?.recordedAt||0)))}
function patientVersionStamp(patient){return Math.max(Number(patient?.recordUpdatedAt||0),Number(patient?.adminUpdatedAt||0),Number(patient?.statusUpdatedAt||0),Number(patient?.arrivedAt||0),Number(patient?.actualStartedAt||0),Number(patient?.completedAt||0),Number(patient?.lastCalledAt||0),Number(patient?.paymentRequestedAt||0),Number(patient?.paymentAcknowledgedAt||0),Number(patient?.paymentCompletedAt||0),Number(patient?.paymentNotRequiredAt||0),paymentReceiptStamp(patient),Number(patient?.treatmentPlanUpdatedAt||0),Number(patient?.treatmentPlanPrintedAt||0),Number(patient?.reviewRequestedAt||0),Number(patient?.rootCanalAftercareRequiredAt||0),Number(patient?.rootCanalAftercareSentAt||0),Number(patient?.rootCanalAftercareDocumentIssuedAt||0),Number(patient?.rootCanalAftercareGeneralDocumentIssuedAt||0),Number(patient?.rootCanalAftercareClinicDocumentIssuedAt||0),Number(patient?.earliestAppointmentRequestedAt||0),Number(patient?.dailyNoteUpdatedAt||0))}
function copyPatientGroup(target,source,fields){fields.forEach(field=>{if(Object.prototype.hasOwnProperty.call(source||{},field))target[field]=source[field]})}
function aftercareStateStamp(value){return Math.max(Number(value?.rootCanalAftercareRequiredAt||0),Number(value?.rootCanalAftercareSentAt||0))}
function mergePatientVersions(remote={},local={}){
  const remoteStamp=patientVersionStamp(remote),localStamp=patientVersionStamp(local);
  const merged=localStamp>=remoteStamp?{...remote,...local}:{...local,...remote};
  const groups=[
    [['name','file','phone','nationalId','phoneRelationship','start','end','procedure','adminUpdatedAt'],value=>Number(value?.adminUpdatedAt||value?.recordUpdatedAt||0)],
    [['status','statusUpdatedAt','arrivedAt','actualStartedAt','actualEndedAt','completedAt','lastCalledAt','callCount','treatmentPlanNeededAt','doneItems'],value=>Math.max(Number(value?.statusUpdatedAt||0),Number(value?.arrivedAt||0),Number(value?.actualStartedAt||0),Number(value?.actualEndedAt||0),Number(value?.completedAt||0),Number(value?.lastCalledAt||0))],
    [['paymentRequired','paymentAction','paymentItems','paymentDiscount','paymentNote','paymentRequestedAt','paymentAcknowledgedAt','paymentCompletedAt','paymentNotRequiredAt','paymentReceipts'],value=>Math.max(Number(value?.paymentRequestedAt||0),Number(value?.paymentAcknowledgedAt||0),Number(value?.paymentCompletedAt||0),Number(value?.paymentNotRequiredAt||0),paymentReceiptStamp(value))],
    [['treatmentPlanStatus','treatmentPlanUpdatedAt'],value=>Number(value?.treatmentPlanUpdatedAt||0)],
    [['treatmentPlanPrintedAt'],value=>Number(value?.treatmentPlanPrintedAt||0)],
    [['reviewRequestedAt','reviewRequestCount','reviewLastEventId'],value=>Number(value?.reviewRequestedAt||0)],
    [['earliestAppointmentRequestId','earliestAppointmentRequestedAt','earliestAppointmentRequestedBy'],value=>Number(value?.earliestAppointmentRequestedAt||0)],
    [['dailyNote','dailyNoteUpdatedAt'],value=>Number(value?.dailyNoteUpdatedAt||0)]
  ];
  groups.forEach(([fields,stamp])=>copyPatientGroup(merged,stamp(local)>=stamp(remote)?local:remote,fields));
  const remotePaymentOrder=Number(remote.paymentRequestedAt||0),localPaymentOrder=Number(local.paymentRequestedAt||0);
  if(remotePaymentOrder>0&&localPaymentOrder>0&&remotePaymentOrder!==localPaymentOrder){
    copyPatientGroup(merged,localPaymentOrder>remotePaymentOrder?local:remote,['paymentRequired','paymentAction','paymentItems','paymentDiscount','paymentNote','paymentRequestedAt','paymentAcknowledgedAt','paymentCompletedAt','paymentNotRequiredAt','paymentReceipts']);
  }
  const aftercareFields=['rootCanalAftercareRequiredAt','rootCanalAftercareSentAt','rootCanalAftercareSentOrderAt','rootCanalAftercareCount','rootCanalAftercareLastEventId'];
  const aftercareOwner=localPaymentOrder!==remotePaymentOrder?(localPaymentOrder>remotePaymentOrder?local:remote):(aftercareStateStamp(local)>=aftercareStateStamp(remote)?local:remote);
  copyPatientGroup(merged,aftercareOwner,aftercareFields);
  for(const prefix of ['rootCanalAftercareDocument','rootCanalAftercareGeneralDocument','rootCanalAftercareClinicDocument']){
    const fields=[`${prefix}Id`,`${prefix}OrderAt`,`${prefix}IssuedAt`];
    const owner=localPaymentOrder!==remotePaymentOrder?(localPaymentOrder>remotePaymentOrder?local:remote):(Number(local[`${prefix}IssuedAt`]||0)>=Number(remote[`${prefix}IssuedAt`]||0)?local:remote);
    copyPatientGroup(merged,owner,fields);
  }
  const activePaymentOrder=Number(merged.paymentRequestedAt||0);
  if(rootCanalAftercareRequired(merged.paymentItems)&&activePaymentOrder>0&&Number(merged.rootCanalAftercareRequiredAt||0)===activePaymentOrder){
    if(Number(merged.rootCanalAftercareSentOrderAt||0)!==activePaymentOrder)merged.rootCanalAftercareSentAt=0;
    if(Number(merged.rootCanalAftercareDocumentOrderAt||0)!==activePaymentOrder){merged.rootCanalAftercareDocumentId='';merged.rootCanalAftercareDocumentIssuedAt=0}
    for(const prefix of ['rootCanalAftercareGeneralDocument','rootCanalAftercareClinicDocument'])if(Number(merged[`${prefix}OrderAt`]||0)!==activePaymentOrder){merged[`${prefix}Id`]='';merged[`${prefix}IssuedAt`]=0}
  }
  const addedAtValues=[Number(remote.addedAt||0),Number(local.addedAt||0)].filter(value=>value>0);
  merged.addedAt=addedAtValues.length?Math.min(...addedAtValues):0;
  merged.recordUpdatedAt=Math.max(Number(remote.recordUpdatedAt||0),Number(local.recordUpdatedAt||0));
  return merged;
}
function announceSyncedState(date,revision){
  const message={source:CLIENT_ID,clinicId:ACTIVE_CLINIC_ID,date,revision:Number(revision||0),at:Date.now()};
  try{syncChannel?.postMessage(message)}catch{}
  try{localStorage.setItem('bestcare_sync_signal_v1',JSON.stringify(message))}catch{}
}
function receiveSyncSignal(message){
  if(!message||message.source===CLIENT_ID||message.clinicId!==ACTIVE_CLINIC_ID||message.date!==selectedDate||Number(message.revision||0)<=sync.revision)return;
  if(sync.dirty||sync.pushing){sync.pendingWake=true;return}
  scheduleAutomaticSync(80);
}
function receiveServiceWorkerSyncSignal(message){
  if(message?.type!=='BESTCARE_REMOTE_SYNC')return;
  const payload=message.payload&&typeof message.payload==='object'?message.payload:{};
  const clinicMatches=!payload.clinicId||payload.clinicId===ACTIVE_CLINIC_ID;
  const dateMatches=!payload.date||payload.date===selectedDate;
  if(clinicMatches&&dateMatches){
    if(sync.dirty||sync.pushing)sync.pendingWake=true;
    else scheduleAutomaticSync(60);
  }
  if(VIEW_MODE!=='admin')return;
  clearTimeout(adminPatientHub.timer);
  adminPatientHub.timer=setTimeout(()=>refreshAdminPatientHub({force:true}),80);
  const tag=String(payload.tag||''),type=String(payload.type||'');
  if(type==='appointment_request')setTimeout(()=>refreshAppointmentRequests({notify:true}),100);
  if(type==='lab')setTimeout(()=>Promise.allSettled([refreshLabCases({force:true}),refreshOperationsLabCases()]),100);
  if(type==='prescription')setTimeout(()=>refreshOperationsPrescriptions(),100);
  if(type==='treatment_plan'||tag.includes('treatment-plan'))setTimeout(()=>refreshTreatmentPlanRegistry(true),100);
}
function setupCrossDeviceSyncSignals(){
  if(window.__bestcareSyncSignals)return;window.__bestcareSyncSignals=true;
  if('BroadcastChannel' in window){syncChannel=new BroadcastChannel('bestcare-dashboard-sync-v1');syncChannel.addEventListener('message',event=>receiveSyncSignal(event.data))}
  window.addEventListener('storage',event=>{if(event.key!=='bestcare_sync_signal_v1'||!event.newValue)return;try{receiveSyncSignal(JSON.parse(event.newValue))}catch{}});
  if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('message',event=>receiveServiceWorkerSyncSignal(event.data));
}
async function recordPatientCommunication(patient,kind,details={},eventId=''){
  const stableEventId=eventId||(crypto.randomUUID?.()||`${kind}-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  try{
    const response=await request(PATIENT_PROFILE_API,{method:'POST',keepalive:true,headers:{'content-type':'application/json'},body:JSON.stringify({eventId:stableEventId,kind,clinicId:ACTIVE_CLINIC_ID,patient:{name:patient?.name||patient?.fullName||'',file:patient?.file||patient?.fileNo||'',phone:patient?.phone||patient?.mobile||'',nationalId:patient?.nationalId||''},details})},12000);
    if(!response.ok){const data=await response.json().catch(()=>({}));throw new Error(data.error||'تعذر حفظ سجل التواصل')}
    return true;
  }catch(error){console.warn('Patient communication tracking unavailable',error);return false}
}
function openReviewComposer(id){
  const patient=patientById(id);if(!patient)return;
  pendingReviewId=patient.id;
  const storedUrl=localStorage.getItem('bestcare_google_review_url')||'';
  const url=storedUrl&&!storedUrl.includes('search.google.com/local/writereview')?storedUrl:DEFAULT_GOOGLE_REVIEW_URL;
  $('reviewPatientText').textContent=lang==='en'?`Ready WhatsApp message for ${firstName(patient.name)}`:`رسالة واتساب جاهزة للمريض ${firstName(patient.name)}`;
  $('reviewPhoneInput').value=patientWhatsappNumber(patient);
  $('reviewUrlInput').value=url;
  $('reviewMessageInput').value=reviewRequestMessage(patient,url);
  $('reviewLinkPreview').href=url;
  openModal('reviewModal');
}
function refreshReviewMessageFromUrl(){
  const patient=patientById(pendingReviewId);if(!patient)return;
  const url=$('reviewUrlInput').value.trim()||DEFAULT_GOOGLE_REVIEW_URL;
  $('reviewLinkPreview').href=url;
  $('reviewMessageInput').value=reviewRequestMessage(patient,url);
}
async function sendReviewWhatsapp(){
  const patient=patientById(pendingReviewId);if(!patient)return;
  const sendButton=$('sendReviewWhatsappBtn');
  if(sendButton?.disabled)return;
  const url=$('reviewUrlInput').value.trim();
  if(!/^https:\/\//i.test(url)){toast(lang==='en'?'Invalid review link':'رابط التقييم غير صالح',lang==='en'?'Use a secure Google review URL.':'أدخل رابط Google يبدأ بـ https://');$('reviewUrlInput').focus();return}
  const message=$('reviewMessageInput').value.trim();
  if(!message){toast(lang==='en'?'Message required':'الرسالة مطلوبة',lang==='en'?'Write the WhatsApp message first.':'اكتب رسالة واتساب أولًا.');return}
  const originalLabel=sendButton?.textContent||'';
  if(sendButton){sendButton.disabled=true;sendButton.textContent=lang==='en'?'Opening WhatsApp…':'جارٍ فتح واتساب…'}
  localStorage.setItem('bestcare_google_review_url',url);
  const phone=normalizeWhatsappNumber($('reviewPhoneInput').value)||patientWhatsappNumber(patient);
  const whatsappUrl=phone?`https://wa.me/${phone}?text=${encodeURIComponent(message)}`:`https://wa.me/?text=${encodeURIComponent(message)}`;
  try{
    window.open(whatsappUrl,'_blank','noopener');
    const requestedAt=Date.now();
    const eventId=crypto.randomUUID?.()||`review_whatsapp-${requestedAt}-${Math.random().toString(36).slice(2)}`;
    mutate(()=>{patient.reviewRequestedAt=requestedAt;patient.reviewRequestCount=Number(patient.reviewRequestCount||0)+1;patient.reviewLastEventId=eventId});
    await pushState().catch(()=>false);
    let tracked=await recordPatientCommunication(patient,'review_whatsapp',{source:'dashboard'},eventId);
    if(!tracked)tracked=await recordPatientCommunication(patient,'review_whatsapp',{source:'dashboard',retry:true},eventId);
    closeModal('reviewModal');
    renderTable();
    const requestCount=Math.max(1,Number(patient.reviewRequestCount||0));
    toast(lang==='en'?'Review request recorded':'تم تسجيل طلب التقييم',tracked?(lang==='en'?`WhatsApp opened. This patient has received ${requestCount} review request${requestCount===1?'':'s'}.`:`تم فتح واتساب. أُرسل طلب التقييم لهذا المريض ${requestCount} ${requestCount===1?'مرة':'مرات'}.`):(lang==='en'?`WhatsApp opened and the patient counter is now ${requestCount}; central statistics tracking will retry later.`:`تم فتح واتساب وأصبح عداد المريض ${requestCount}، وستعاد محاولة تحديث الإحصائية المركزية لاحقًا.`));
  }finally{
    if(sendButton){sendButton.disabled=false;sendButton.textContent=originalLabel}
  }
}
async function copyReviewMessage(){
  const message=$('reviewMessageInput').value.trim();if(!message)return;
  try{await navigator.clipboard.writeText(message);toast(lang==='en'?'Message copied':'تم نسخ الرسالة',lang==='en'?'Paste it into WhatsApp.':'يمكنك لصقها الآن في واتساب.')}catch{toast(lang==='en'?'Copy failed':'تعذر النسخ',lang==='en'?'Select and copy the message manually.':'حدد الرسالة وانسخها يدويًا.')}
}
function setRootCanalAftercareFieldsLocked(locked){
  $('rootCanalAftercareModal').querySelectorAll('[data-aftercare-medication] input').forEach(input=>{input.disabled=locked});
  $('rootCanalAftercareModal').querySelectorAll('[data-aftercare-medication] select').forEach(input=>{input.disabled=locked});
  $('aftercareAdminIbuprofen').disabled=locked;$('aftercareAdminParacetamol').disabled=locked;
}
function clearRootCanalAftercareDraft(){
  aftercareLink=null;aftercareLinkDocumentId='';aftercareWhatsappOpened=false;
  $('confirmRootCanalAftercareSentBtn').hidden=true;
  $('rootCanalAftercareShareHelp').hidden=true;$('rootCanalAftercareWhatsAppFallback').hidden=true;
  for(const type of ['Ibuprofen','Paracetamol']){
    $(`aftercare${type}`).checked=false;
    for(const field of ['Dose','Frequency','Duration','Notes'])$(`aftercare${type}${field}`).value='';
  }
  $('aftercareAdminIbuprofen').value='';$('aftercareAdminParacetamol').checked=false;
  setRootCanalAftercareFieldsLocked(false);
  $('rootCanalAftercareExistingStatus').hidden=true;
}
async function loadExistingRootCanalAftercareDocument(id,orderAt,documentId,generation,mode){
  if(!documentId||!orderAt)return;
  const response=await request(`/api/root-canal-aftercare?documentId=${encodeURIComponent(documentId)}`,{cache:'no-store'},15000);
  const data=await response.json().catch(()=>({}));
  if(!response.ok||!data.ok)throw new Error(data.error||(lang==='en'?'Could not reopen the saved instructions.':'تعذر فتح التعليمات المحفوظة.'));
  const patient=patientById(id);
  if(generation!==aftercareLoadGeneration||pendingAftercareId!==id||rootCanalAftercareMode()!==mode||Number(patient?.paymentRequestedAt||0)!==orderAt||rootCanalAftercareReference(patient,mode).id!==documentId)return;
  const url=new URL(data.url,location.origin);
  if(url.origin!==location.origin||url.pathname!=='/root-canal-aftercare.html')throw new Error(lang==='en'?'Unexpected aftercare link.':'رابط التعليمات غير متوقع.');
  clearRootCanalAftercareDraft();
  for(const item of data.document?.medications||[]){
    if(data.document?.deliveryMode==='admin-general'){
      if(item.type==='ibuprofen')$('aftercareAdminIbuprofen').value=item.dose||'';
      if(item.type==='paracetamol')$('aftercareAdminParacetamol').checked=true;
      continue;
    }
    const type={ibuprofen:'Ibuprofen',paracetamol:'Paracetamol'}[item.type];if(!type)continue;
    $(`aftercare${type}`).checked=true;
    for(const field of ['Dose','Frequency','Duration','Notes'])$(`aftercare${type}${field}`).value=item[field.toLowerCase()]||'';
  }
  aftercareLink=url.href;aftercareLinkOrderAt=orderAt;aftercareLinkDocumentId=documentId;
  setRootCanalAftercareFieldsLocked(mode!=='admin-general');
  $('rootCanalAftercareExistingStatus').hidden=false;
  $('rootCanalAftercareExistingStatus').textContent=mode==='admin-general'
    ?(lang==='en'?'Saved instructions are ready. You may change the analgesic suggestion directly; sharing will save a new version and preserve the previous one.':'التعليمات المحفوظة جاهزة. يمكنك تعديل توصية المسكنات مباشرة؛ وعند المشاركة تُحفظ نسخة جديدة مع بقاء النسخة السابقة في السجل.')
    :(lang==='en'?'Saved instructions are ready to print or share again. Select “Issue new instructions” to make changes.':'التعليمات المحفوظة جاهزة للطباعة أو إعادة المشاركة. اختر «إصدار تعليمات جديدة» لتعديلها.');
}
function openRootCanalAftercare(id){
  const patient=patientById(id);if(!patient||!rootCanalAftercareRequired(patient.paymentItems))return;
  const mode=rootCanalAftercareMode(),adminGeneral=mode==='admin-general';
  if(!adminGeneral&&!(authUser?.role==='clinic'&&VIEW_MODE==='clinic')){window.BestCareBridge?.notify?.(lang==='en'?'Root canal instructions':'تعليمات علاج العصب',lang==='en'?'Only the treating dentist or administration can issue these instructions.':'يُصدرها الطبيب المعالج أو الإدارة فقط.');return}
  pendingAftercareId=String(patient.id);aftercareLinkOrderAt=Number(patient.paymentRequestedAt||0);const loadGeneration=++aftercareLoadGeneration;clearRootCanalAftercareDraft();
  $('rootCanalAftercareModal').querySelector('.aftercare-medication-picker').hidden=adminGeneral;
  $('rootCanalAftercareGeneralAnalgesics').hidden=!adminGeneral;
  $('rootCanalAftercareGeneralNotice').hidden=!adminGeneral;
  $('rootCanalAftercareGeneralNotice').textContent=lang==='en'?'General aftercare guidance from the treating dentist’s clinic. Optional analgesic suggestions do not state frequency or duration; antibiotics require a separate clinician decision.':'إرشادات عامة من عيادة الطبيب المعالج. توصية المسكنات اختيارية ولا تذكر التكرار أو المدة؛ المضاد الحيوي قرار منفصل للطبيب.';
  $('rootCanalAftercarePatientText').textContent=(lang==='en'?`${patient.name} · MRN ${patient.file||'—'}`:`${patient.name} · ملف ${patient.file||'—'}`);
  $('rootCanalAftercarePhone').value=patientWhatsappNumber(patient);
  $('rootCanalAftercareError').textContent='';
  openModal('rootCanalAftercareModal');
  const reference=rootCanalAftercareReference(patient,mode),documentId=reference.id,orderAt=reference.orderAt;
  if(documentId&&orderAt===aftercareLinkOrderAt){
    setRootCanalAftercareFieldsLocked(true);
    $('rootCanalAftercareExistingStatus').hidden=false;
    $('rootCanalAftercareExistingStatus').textContent=lang==='en'?'Loading saved instructions…':'جارٍ فتح التعليمات المحفوظة…';
    loadExistingRootCanalAftercareDocument(String(patient.id),orderAt,documentId,loadGeneration,mode).catch(error=>{
      if(loadGeneration===aftercareLoadGeneration&&pendingAftercareId===String(patient.id)){clearRootCanalAftercareDraft();$('rootCanalAftercareError').textContent=error.message}
    });
  }
}
function selectedRootCanalAnalgesics(){
  return ['Ibuprofen','Paracetamol'].flatMap(type=>{
    if(!$(`aftercare${type}`).checked)return[];
    return [{type:type.toLowerCase(),name:type,dose:$(`aftercare${type}Dose`).value.trim(),frequency:$(`aftercare${type}Frequency`).value.trim(),duration:$(`aftercare${type}Duration`).value.trim(),notes:$(`aftercare${type}Notes`).value.trim()}];
  });
}
function selectedAdminAftercareAnalgesics(){
  const ibuprofen=$('aftercareAdminIbuprofen').value,paracetamol=$('aftercareAdminParacetamol').checked;
  return [...(ibuprofen?[{type:'ibuprofen',name:'Ibuprofen',dose:ibuprofen}]:[]),...(paracetamol?[{type:'paracetamol',name:'Paracetamol',dose:'500 mg'}]:[])];
}
function rootCanalAftercareShareMessage(){
  return lang==='en'
    ?'Dear patient, these instructions explain how to manage the discomfort commonly associated with root-canal treatment. Please read and follow them. Your safety is our priority.'
    :'عزيزنا المراجع، هذه تعليمات تخص التعامل مع الإزعاج الذي يرتبط عادةً بعلاج العصب وجذور الأسنان. يرجى الاطلاع عليها والعمل بما ورد فيها. سلامتك غايتنا.';
}
function rootCanalAftercareWhatsAppUrl(message){
  const patient=patientById(pendingAftercareId),phone=normalizeWhatsappNumber($('rootCanalAftercarePhone').value)||patientWhatsappNumber(patient);
  return phone?`https://wa.me/${phone}?text=${encodeURIComponent(message)}`:`https://wa.me/?text=${encodeURIComponent(message)}`;
}
async function copyRootCanalAftercareMessage({notify=false}={}){
  const message=rootCanalAftercareShareMessage();
  try{
    if(!navigator.clipboard?.writeText)throw new Error('clipboard-unavailable');
    await navigator.clipboard.writeText(message);
    if(notify)toast(lang==='en'?'WhatsApp introduction copied':'تم نسخ مقدمة واتساب',lang==='en'?'Paste it into the chat if WhatsApp does not include it automatically.':'الصقها في المحادثة إذا لم يُظهرها واتساب تلقائيًا.');
    return true;
  }catch{
    if(notify)toast(lang==='en'?'Copy the introduction manually':'انسخ المقدمة يدويًا',lang==='en'?'The introduction remains visible in the instructions window.':'تبقى المقدمة ظاهرة في نافذة التعليمات.');
    return false;
  }
}
function rootCanalAftercareContextCurrent(){
  const patient=patientById(pendingAftercareId);
  const reference=rootCanalAftercareReference(patient,rootCanalAftercareMode());
  return Boolean(patient&&rootCanalAftercareRequired(patient.paymentItems)&&Number(patient.paymentRequestedAt||0)>0&&Number(patient.paymentRequestedAt||0)===aftercareLinkOrderAt&&(!aftercareLinkDocumentId||(reference.id===aftercareLinkDocumentId&&reference.orderAt===aftercareLinkOrderAt)));
}
async function ensureRootCanalAftercareLink(){
  const patient=patientById(pendingAftercareId);
  if(!rootCanalAftercareContextCurrent())throw new Error(lang==='en'?'The payment order changed. Reopen the patient’s instructions.':'تغيّر أمر الدفع؛ أعد فتح تعليمات المريض.');
  if(aftercareLink)return aftercareLink;
  const deliveryMode=rootCanalAftercareMode();
  const medications=deliveryMode==='admin-general'?selectedAdminAftercareAnalgesics():selectedRootCanalAnalgesics();
  if(deliveryMode==='clinic'&&medications.some(item=>!item.dose||!item.frequency||!item.duration))throw new Error(lang==='en'?'Complete dose, frequency and duration for each selected analgesic.':'أكمل الجرعة والتكرار والمدة لكل مسكن محدد.');
  const document={deliveryMode,patient:{name:patient.name,file:patient.file},clinic:{name:currentClinic?.name,doctorName:currentClinic?.doctorName,phone:''},source:{clinicId:ACTIVE_CLINIC_ID,patientId:String(patient.id),date:selectedDate,paymentRequestedAt:Number(patient.paymentRequestedAt||0)},medications};
  const response=await request('/api/root-canal-aftercare',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({document})},20000);
  const data=await response.json().catch(()=>({}));if(!response.ok||!data.ok)throw new Error(data.error||(lang==='en'?'Could not create the aftercare link.':'تعذر إنشاء رابط التعليمات.'));
  const url=new URL(data.url,location.origin);
  if(url.origin!==location.origin||url.pathname!=='/root-canal-aftercare.html'||!/^[a-zA-Z0-9_-]{24,60}$/.test(String(data.documentId||'')))throw new Error(lang==='en'?'Unexpected aftercare link.':'رابط التعليمات غير متوقع.');
  if(!rootCanalAftercareContextCurrent())throw new Error(lang==='en'?'The payment order changed while issuing the instructions.':'تغيّر أمر الدفع أثناء إصدار التعليمات.');
  const fields=rootCanalAftercareDocumentFields(deliveryMode),current=patientById(pendingAftercareId),previous=rootCanalAftercareReference(current,deliveryMode);
  mutate(()=>{current[fields.id]=data.documentId;current[fields.orderAt]=aftercareLinkOrderAt;current[fields.issuedAt]=Number(data.issuedAt||Date.now())});
  const saved=await pushState();
  if(saved===false){mutate(()=>{const latest=patientById(pendingAftercareId);if(latest&&Number(latest.paymentRequestedAt||0)===aftercareLinkOrderAt&&String(latest[fields.id]||'')===data.documentId&&Number(latest[fields.orderAt]||0)===aftercareLinkOrderAt){latest[fields.id]=previous.id;latest[fields.orderAt]=previous.orderAt;latest[fields.issuedAt]=previous.issuedAt}});throw new Error(lang==='en'?'Could not synchronize the document reference. Retry shortly.':'تعذرت مزامنة مرجع التعليمات. أعد المحاولة بعد قليل.')}
  aftercareLink=url.href;aftercareLinkDocumentId=data.documentId;setRootCanalAftercareFieldsLocked(deliveryMode!=='admin-general');
  $('rootCanalAftercareExistingStatus').hidden=false;$('rootCanalAftercareExistingStatus').textContent=lang==='en'?'Saved instructions are ready. Use “Issue new instructions” to change them.':'حُفظت التعليمات وهي جاهزة للمشاركة. استخدم «إصدار تعليمات جديدة» لتعديلها.';
  return aftercareLink;
}
async function runRootCanalAftercareAction(action){
  const buttons=['copyRootCanalAftercareBtn','printRootCanalAftercareBtn','sendRootCanalAftercareBtn'].map($);
  if(buttons.some(button=>button.disabled))return;
  const popup=action==='print'?window.open('about:blank','_blank'):null;
  if(popup)popup.opener=null;
  buttons.forEach(button=>button.disabled=true);
  $('rootCanalAftercareError').textContent='';$('rootCanalAftercareShareHelp').hidden=true;
  const message=action==='send'?rootCanalAftercareShareMessage():'';
  let openPreparedWhatsAppMessage=false;
  try{
    const url=await ensureRootCanalAftercareLink();
    const token=new URL(url).searchParams.get('token');
    if(!/^[a-zA-Z0-9_-]{40,120}$/.test(token||''))throw new Error(lang==='en'?'Invalid document reference.':'مرجع التعليمات غير صالح.');
    const response=await fetch(`/api/root-canal-aftercare?token=${encodeURIComponent(token)}&format=pdf`,{cache:'no-store'});
    if(!response.ok||!String(response.headers.get('content-type')||'').includes('application/pdf'))throw new Error(lang==='en'?'Could not prepare the PDF file.':'تعذر تجهيز ملف PDF.');
    const blob=await response.blob(),filename=`root-canal-aftercare-${aftercareLinkDocumentId||'patient'}.pdf`,file=typeof File==='function'?new File([blob],filename,{type:'application/pdf'}):blob;
    const download=()=>{const objectUrl=URL.createObjectURL(file),anchor=document.createElement('a');anchor.href=objectUrl;anchor.download=filename;document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(objectUrl),60000)};
    if(action==='copy'){
      download();toast(lang==='en'?'PDF downloaded':'تم تنزيل ملف PDF',lang==='en'?'Attach the file to the intended patient only.':'أرفق الملف بالمريض المقصود فقط.');
    }else if(action==='print'){
      if(!popup)throw new Error(lang==='en'?'Allow pop-ups to open the printable sheet.':'اسمح بالنوافذ المنبثقة لفتح الورقة القابلة للطباعة.');
      const objectUrl=URL.createObjectURL(file);popup.location.href=objectUrl;setTimeout(()=>URL.revokeObjectURL(objectUrl),60000);
    }else{
      if(typeof File==='function'&&navigator.share&&navigator.canShare?.({files:[file]})){
        await navigator.share({files:[file],title:lang==='en'?'Root-canal aftercare instructions':'تعليمات ما بعد علاج العصب'});
        $('rootCanalAftercareShareHelp').textContent=lang==='en'?'The PDF was shared. The patient WhatsApp chat will now open with the introduction ready to send—no copying required.':'تمت مشاركة ملف PDF. ستفتح الآن محادثة المريض والمقدمة جاهزة للإرسال دون نسخ أو لصق.';
        openPreparedWhatsAppMessage=true;
      }else{
        download();$('rootCanalAftercareShareHelp').textContent=lang==='en'?'PDF downloaded. Open WhatsApp from the button below; the patient chat and introduction are ready, then attach the downloaded PDF.':'تم تنزيل ملف PDF. افتح واتساب من الزر أدناه؛ محادثة المريض والمقدمة جاهزتان، ثم أرفق ملف PDF الذي تم تنزيله.';
        const fallback=$('rootCanalAftercareWhatsAppFallback');fallback.href=rootCanalAftercareWhatsAppUrl(message);fallback.hidden=false;
      }
      $('rootCanalAftercareShareHelp').hidden=false;aftercareWhatsappOpened=true;
      $('confirmRootCanalAftercareSentBtn').hidden=false;
      if(openPreparedWhatsAppMessage)setTimeout(()=>window.location.assign(rootCanalAftercareWhatsAppUrl(message)),80);
    }
  }catch(error){if(popup&&!popup.closed)popup.close();if(error?.name!=='AbortError')$('rootCanalAftercareError').textContent=error.message||'تعذر إنشاء الملف.'}
  finally{buttons.forEach(button=>button.disabled=false)}
}
async function confirmRootCanalAftercareSent(){
  const patient=patientById(pendingAftercareId),button=$('confirmRootCanalAftercareSentBtn');
  if(!patient||!aftercareWhatsappOpened||!aftercareLink||button.disabled)return;
  if(!rootCanalAftercareContextCurrent()){$('rootCanalAftercareError').textContent=lang==='en'?'The payment order or document changed. Reopen instructions; the reminder is still active.':'تغيّر أمر الدفع أو المستند. أعد فتح التعليمات؛ التذكير لا يزال ظاهرًا.';return}
  button.disabled=true;
  const sentAt=Date.now(),eventId=crypto.randomUUID?.()||`root-canal-aftercare-${sentAt}`;
  const sentOrderAt=Number(patient.paymentRequestedAt||0),sentMode=rootCanalAftercareMode(),sentDocumentId=rootCanalAftercareReference(patient,sentMode).id;
  const previous={sentAt:Number(patient.rootCanalAftercareSentAt||0),sentOrderAt:Number(patient.rootCanalAftercareSentOrderAt||0),count:Number(patient.rootCanalAftercareCount||0),eventId:String(patient.rootCanalAftercareLastEventId||'')};
  mutate(()=>{patient.rootCanalAftercareSentAt=sentAt;patient.rootCanalAftercareSentOrderAt=sentOrderAt;patient.rootCanalAftercareCount=Math.min(9999,Number(patient.rootCanalAftercareCount||0)+1);patient.rootCanalAftercareLastEventId=eventId});
  try{
    const saved=await pushState();
    if(saved===false)throw new Error('sync-pending');
    closeModal('rootCanalAftercareModal');renderTable();
    toast(lang==='en'?'Aftercare sharing recorded':'تم تسجيل مشاركة التعليمات',lang==='en'?'The reminder is cleared for this payment order.':'توقف التذكير لأمر الدفع هذا.');
  }catch{
    mutate(()=>{const current=patientById(pendingAftercareId);if(current&&Number(current.paymentRequestedAt||0)===sentOrderAt&&rootCanalAftercareReference(current,sentMode).id===sentDocumentId&&String(current.rootCanalAftercareLastEventId||'')===eventId){current.rootCanalAftercareSentAt=previous.sentAt;current.rootCanalAftercareSentOrderAt=previous.sentOrderAt;current.rootCanalAftercareCount=previous.count;current.rootCanalAftercareLastEventId=previous.eventId}});
    $('rootCanalAftercareError').textContent=lang==='en'?'The record is awaiting synchronization. Keep this page open and retry.':'السجل بانتظار المزامنة. أبقِ الصفحة مفتوحة وأعد المحاولة.';
  }finally{button.disabled=false}
}
async function disablePreviewPushSubscription(){
  if(!IS_DEPLOY_PREVIEW||!('serviceWorker' in navigator))return;
  try{
    const registration=await navigator.serviceWorker.ready,subscription=await registration.pushManager?.getSubscription?.();
    if(subscription){
      const endpoint=subscription.endpoint;
      await subscription.unsubscribe();
      await fetch(PUSH_API,{method:'DELETE',headers:{'content-type':'application/json'},body:JSON.stringify({endpoint})}).catch(()=>{});
    }
    localStorage.removeItem('bestcare_push_registered');
    localStorage.removeItem('bestcare_system_notifications');
  }catch(error){console.warn('Preview push cleanup failed',error)}
}
function planRegistryPhone(value){
  const digits=String(value||'').replace(/\D/g,'');
  if(/^009665\d{8}$/.test(digits))return`0${digits.slice(5)}`;
  if(/^9665\d{8}$/.test(digits))return`0${digits.slice(3)}`;
  if(/^5\d{8}$/.test(digits))return`0${digits}`;
  return digits;
}
function normalizedPlanFile(value){
  const file=String(value??'').trim().toUpperCase().replace(/[\s-]+/g,'');
  return file&&!/^0+$/.test(file)?file:'';
}
function isZeroFileNumber(value){return /^0+$/.test(String(value??'').trim())}
function planRegistryNationalId(value){const digits=String(value||'').replace(/\D/g,'').slice(0,10);return digits.length===10?digits:''}
function planRegistryIdentityKeys(patient={}){
  const file=normalizedPlanFile(patient.file??patient.fileNo);
  const phone=planRegistryPhone(patient.phone??patient.mobile);
  const nationalId=planRegistryNationalId(patient.nationalId);
  return [...new Set([file?`file:${file}`:'',nationalId?`national:${nationalId}`:''].filter(Boolean))];
}
function treatmentPlanRecord(patient){
  for(const key of planRegistryIdentityKeys(patient)){
    const canonical=treatmentPlanRegistry.aliases?.[key];
    if(canonical&&treatmentPlanRegistry.records?.[canonical])return treatmentPlanRegistry.records[canonical];
  }
  return null;
}
function effectiveTreatmentPlanStatus(patient){
  const direct=String(patient?.treatmentPlanStatus||'');
  const record=treatmentPlanRecord(patient);
  if(PLAN_STATUS_VALUES.includes(record?.status))return String(record.status);
  if(treatmentPlanRegistry.lastFetchedAt&&planRegistryIdentityKeys(patient).length)return'';
  return PLAN_STATUS_VALUES.includes(direct)?direct:'';
}
function treatmentEvidenceLabCases(patient,clinicId=ACTIVE_CLINIC_ID){
  const source=operationsCenter.labLoadedAt?operationsCenter.labCases:labCasesState.cases;
  return source.filter(item=>String(item?.clinicId||ACTIVE_CLINIC_ID)===String(clinicId||ACTIVE_CLINIC_ID)&&item?.status!=='cancelled'&&labCaseMatchesPatient(item,patient));
}
function treatmentPlanComplianceState(patient,clinicId=ACTIVE_CLINIC_ID){
  if(!patient)return null;
  const status=effectiveTreatmentPlanStatus(patient);
  const appointmentStatus=derivedStatus(patient);
  const hasStarted=Number(patient.actualStartedAt||0)>0||['active','done'].includes(appointmentStatus);
  const hasPayment=paymentOrderExists(patient);
  const hasLab=treatmentEvidenceLabCases(patient,clinicId).length>0;
  if(!hasStarted&&!hasPayment&&!hasLab)return null;
  const record=treatmentPlanRecord(patient);
  const matchingRecord=!record?.clinicId||String(record.clinicId)===String(clinicId)?record:null;
  const printedAt=Math.max(Number(patient.treatmentPlanPrintedAt||0),Number(matchingRecord?.lastPrintedAt||0));
  const evidence=lang==='en'
    ?[hasStarted?'treatment started':'',hasPayment?'payment order':'',hasLab?'lab case':''].filter(Boolean).join(' · ')
    :[hasStarted?'بدأ العلاج':'',hasPayment?'أمر دفع':'',hasLab?'حالة معمل':''].filter(Boolean).join(' · ');
  if(!status||status==='cancelled')return{type:'plan_started_missing',label:lang==='en'?'Treatment started — create, approve, and print the plan':'بدأ العلاج — أنشئ واعتمد واطبع الخطة',evidence};
  if(status!=='approved_signed')return{type:'plan_started_unapproved',label:lang==='en'?'Treatment started — final approval and printing are required':'بدأ العلاج — استكمال اعتماد وطباعة الخطة إلزامي',evidence};
  if(!printedAt)return{type:'plan_started_unprinted',label:lang==='en'?'Approved plan not printed — print it now':'الخطة معتمدة ولم تُطبع — اطبعها الآن',evidence};
  return null;
}
function treatmentPlanComplianceBadgeMarkup(patient,clinicId=ACTIVE_CLINIC_ID){
  if(VIEW_MODE!=='admin')return'';
  const issue=treatmentPlanComplianceState(patient,clinicId);if(!issue)return'';
  return`<span class="plan-compliance-alert ${escapeHtml(issue.type)}" role="alert" title="${escapeHtml(issue.evidence)}"><span aria-hidden="true">⚠</span><b>${escapeHtml(issue.label)}</b><small>${escapeHtml(issue.evidence)}</small></span>`;
}
function planStatusLabels(){
  return lang==='en'
    ?{draft:'Being prepared',submitted:'Ready for patient signature',patient_accepted:'Legacy consent · signature pending',approved:'Plan approved',approved_signed:'Approved & signed',rejected:'Needs correction',cancelled:'Plan cancelled'}
    :{draft:'قيد الإعداد',submitted:'جاهزة لتوقيع المريض',patient_accepted:'موافقة قديمة · التوقيع معلق',approved:'خطة معتمدة',approved_signed:'خطة معتمدة وموقعة',rejected:'تحتاج تصحيحًا',cancelled:'خطة ملغاة'};
}
function planStatusText(status){return planStatusLabels()[status]||String(status||'')}
function photoConsentAlertState(record){
  if(!record||!['approved','approved_signed'].includes(record.status))return null;
  const recorded=record.photoConsentRecorded===true||(Number(record.consentTermsVersion||0)>=2&&Number(record.patientAcceptedAt||0)>0);
  if(!recorded)return{kind:'unrecorded',label:lang==='en'?'Photography consent is not documented':'موافقة التصوير غير موثقة'};
  if(record.photoConsent!==true)return{kind:'declined',label:lang==='en'?'Patient did not sign photography consent':'المريض لم يوقّع على موافقة التصوير'};
  return null;
}
function photoConsentAlertMarkup(record){
  const alert=photoConsentAlertState(record);if(!alert)return'';
  return`<span class="photo-consent-alert is-${alert.kind}" role="alert"><span aria-hidden="true">⚠</span>${escapeHtml(alert.label)}</span>`;
}
function treatmentPlanBadgeMarkup(patient){
  const record=treatmentPlanRecord(patient);
  const status=effectiveTreatmentPlanStatus(patient);
  if(!PLAN_STATUS_VALUES.includes(status))return'';
  const labels=planStatusLabels();
  const detail=status==='rejected'&&record?.status===status&&record?.rejectionReason?` — ${record.rejectionReason}`:status==='cancelled'&&record?.status===status&&record?.cancellationReason?` — ${record.cancellationReason}`:'';
  const title=escapeHtml(labels[status]+detail);
  if(VIEW_MODE==='clinic')return`<span class="plan-status-badge plan-status-${status} clinic-compact-badge" role="img" aria-label="${title}" title="${title}"><span aria-hidden="true">📋</span></span>`;
  return`<span class="plan-status-badge plan-status-${status}" title="${title}">${escapeHtml(labels[status])}</span>`;
}
function canChangePlanStatus(current,next){
  if(current===next)return true;
  if(VIEW_MODE==='clinic')return ['draft','rejected'].includes(current)&&next==='submitted';
  if(next==='cancelled')return current!=='cancelled';
  if(current==='cancelled')return next==='draft';
  const transitions={
    draft:['submitted'],
    submitted:['approved_signed','rejected'],
    patient_accepted:['approved_signed','rejected'],
    approved:['approved_signed','rejected'],
    approved_signed:['rejected'],
    rejected:['draft','submitted']
  };
  return Boolean(transitions[current]?.includes(next));
}
function treatmentPlanStatusControlMarkup(patient){
  const status=effectiveTreatmentPlanStatus(patient);
  if(!PLAN_STATUS_VALUES.includes(status))return'';
  const labels=planStatusLabels();
  const options=PLAN_STATUS_VALUES.map(value=>`<option value="${value}" ${value===status?'selected':''} ${canChangePlanStatus(status,value)?'':'disabled'}>${escapeHtml(labels[value])}</option>`).join('');
  const warning=planCenterIsUnapproved(status)?`<span class="unapproved-plan-warning">⚠ ${lang==='en'?'Unapproved plan':'خطة غير معتمدة'}</span>`:'';
  return`<div class="plan-status-stack"><label class="plan-status-control plan-status-control-${status}" data-label="${lang==='en'?'Plan':'خطة'}" title="${lang==='en'?'Change treatment plan status':'تعديل حالة اعتماد الخطة'}"><select class="plan-status-select" data-plan-status-id="${escapeHtml(patient.id)}" aria-label="${lang==='en'?'Treatment plan status':'حالة اعتماد الخطة'}">${options}</select></label>${warning}${photoConsentAlertMarkup(treatmentPlanRecord(patient))}</div>`;
}
async function refreshTreatmentPlanRegistry(force=false){
  if(!authReady)return false;
  if(!force&&Date.now()-Number(treatmentPlanRegistry.lastFetchedAt||0)<15000)return false;
  try{
    // QA3: مفاتيح الخطط المسعّرة المعلّقة (برقم ملف غير صفري فقط) تُضاف لنفس الطلب، فتتحدث حالة مريض ليس في قائمة اليوم
    const keys=[...new Set([...patients.flatMap(planRegistryIdentityKeys),...pendingCostedPlanRegistryKeys()])].slice(0,500);
    // QA5: رقم تسلسلي للطلب — رد طلب أقدم (بمفاتيح أقل) يصل متأخرًا لا يستبدل رد طلب أحدث
    const fetchSeq=refreshTreatmentPlanRegistry.seq=Number(refreshTreatmentPlanRegistry.seq||0)+1;
    if(!keys.length){
      treatmentPlanRegistry={records:{},aliases:{},revision:0,updatedAt:0,lastFetchedAt:Date.now(),requestedKeys:[]};
      updateTreatmentPlanCenterTrigger();renderOperationsCenter();
      return true;
    }
    const response=await request(`${PLAN_REGISTRY_API}?clinic=${encodeURIComponent(ACTIVE_CLINIC_ID)}`,{
      method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({keys})
    });
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||'تعذر تحميل سجل الخطط');
    if(fetchSeq!==refreshTreatmentPlanRegistry.seq)return false;
    const nextRegistry={
      records:data.records&&typeof data.records==='object'?{...data.records}:{},
      aliases:data.aliases&&typeof data.aliases==='object'?data.aliases:{},
      approvedAliases:data.approvedAliases&&typeof data.approvedAliases==='object'?data.approvedAliases:{},
      revision:Number(data.revision||0),updatedAt:Number(data.updatedAt||0),lastFetchedAt:Date.now(),
      requestedKeys:keys
    };
    keepCostedPlanRecords(treatmentPlanRegistry,nextRegistry);
    const changed=registryContentChanged(treatmentPlanRegistry,nextRegistry);
    treatmentPlanRegistry=nextRegistry;
    if(!changed&&!force){renderCostedApprovalBox();return true}
    updateTreatmentPlanCenterTrigger();
    render();
    return true;
  }catch(error){console.warn('Treatment plan registry unavailable',error);return false}
}
/* QA5: دمج لا استبدال لسجلات خطط الوارد المسعّرة. إذا أجاب الخادم عن مفتاح ملف الخطة بمرجع آخر (خطة أحدث لنفس المريض)
   يبقى سجل خطتها المعروف من الجلب السابق، فلا تعود «بانتظار» من نسخة الوارد القديمة. إن لم يُجب عن المفتاح (حُذفت) تسقط. */
function keepCostedPlanRecords(previous,next){
  costedInboxPlans().forEach(plan=>{
    const canonical=String(plan.costPlan?.registryCanonical||''),key=costedPlanFileKey(plan),answered=key?next.aliases?.[key]:'';
    if(canonical&&answered&&answered!==canonical&&!next.records[canonical]&&previous.records?.[canonical])next.records[canonical]=previous.records[canonical];
  });
  return next;
}
function registryContentChanged(previous,next){
  return JSON.stringify(previous.records)!==JSON.stringify(next.records)||JSON.stringify(previous.aliases)!==JSON.stringify(next.aliases);
}
function patientIdentityRecordKey(record={}){
  const file=normalizedPlanFile(record.fileNo??record.file);
  const phone=planRegistryPhone(record.mobile??record.phone);
  const nationalId=planRegistryNationalId(record.nationalId);
  return file?`file:${file}`:nationalId?`national:${nationalId}`:`record:${record.canonical||record.patientId||record.id||record.sourcePatientId||''}:${record.clinicId||''}:${record.date||record.sourceDate||''}:${String(record.fullName??record.name??'').trim().toLowerCase()}`;
}
function planCenterEntries(){
  const records=treatmentPlanCenter.loadedAt?treatmentPlanCenter.records:treatmentPlanRegistry.records;
  return Object.entries(records||{}).map(([canonical,record])=>({canonical,record})).sort((a,b)=>Number(b.record?.updatedAt||0)-Number(a.record?.updatedAt||0));
}
function planCenterIsFinal(status){return status==='approved_signed'}
function planCenterIsUnapproved(status){return ['draft','submitted','patient_accepted','rejected'].includes(status)}
function operationClinicLabel(clinicId){
  const clinic=clinicDirectory.find(item=>item.id===clinicId)||defaultClinic(clinicNumber(clinicId));
  return clinicDisplayName(clinic);
}
function operationCenterItems(){
  const appointmentItems=appointmentRequests.items
    .filter(item=>['new','contacted','no_answer'].includes(item.status))
    .map(item=>{
      const earliest=item.source==='doctor_earliest';
      return{
        id:`appointment:${item.id}`,recordId:item.id,status:item.status,type:'appointments',priority:earliest?112:(item.status==='new'?100:72),updatedAt:Number(item.updatedAt||item.createdAt||0),
        title:earliest?(lang==='en'?'⚡ Urgent earliest-appointment request':'⚡ طلب عاجل لتقديم أقرب موعد'):(item.status==='new'?(lang==='en'?'New appointment request':'طلب موعد جديد'):(lang==='en'?'Appointment request in progress':'طلب موعد قيد المتابعة')),
        patient:item.name||(lang==='en'?'Unnamed patient':'مريض بدون اسم'),identity:item.file?`${lang==='en'?'File':'ملف'} ${item.file}`:(item.phone||item.identity||''),
        detail:earliest?`${item.doctorName||operationClinicLabel(item.clinicId)}${item.phone?` · ${item.phone}`:''}`:appointmentServiceLabel(item),
        source:earliest?`${lang==='en'?'Appointment center · Doctor request':'مركز المواعيد · طلب الطبيب'} · ${operationClinicLabel(item.clinicId)}`:(lang==='en'?'Appointment center':'مركز المواعيد'),tone:earliest?'urgent':(item.status==='new'?'urgent':'pending'),href:`./appointment-requests.html?focus=${encodeURIComponent(item.id)}`
      };
    });
  const planItems=planCenterEntries()
    .filter(({record})=>planCenterIsUnapproved(record?.status))
    .map(({canonical,record})=>{
      const zeroFile=isZeroFileNumber(record.fileNo)||/^file:0+$/i.test(canonical);
      const priorities={patient_accepted:92,rejected:88,submitted:78,draft:66};
      return{
        id:`plan:${canonical}`,type:'plans',canonical,status:record.status,priority:zeroFile?96:(priorities[record.status]||64),updatedAt:Number(record.updatedAt||0),
        title:zeroFile?(lang==='en'?'Plan needs a valid file number':'خطة تحتاج تصحيح رقم الملف'):planStatusText(record.status),patient:record.fullName||(lang==='en'?'Unnamed patient':'مريض بدون اسم'),
        identity:zeroFile?(lang==='en'?'File number 0 — correction required':'رقم الملف 0 — يلزم التصحيح'):(record.fileNo?`${lang==='en'?'File':'ملف'} ${record.fileNo}`:(record.mobile||'')),
        detail:record.planNo?`${lang==='en'?'Plan number':'رقم الخطة'} ${record.planNo}`:(lang==='en'?'Treatment plan':'خطة علاجية'),source:`${lang==='en'?'Treatment plan center':'مركز الخطط'} · ${operationClinicLabel(record.clinicId)}`,
        tone:zeroFile||record.status==='rejected'?'urgent':'pending'
      };
    });
  const terminal=new Set(['delivered_patient','cancelled']);
  const labPriorities={needs_adjustment:94,returned_lab:90,received_clinic:86,delivered_coordination:84,ready_at_lab:82,in_production:58,sent:56,pending_send:54};
  const labSource=operationsCenter.labLoadedAt?operationsCenter.labCases:labCasesState.cases;
  const labItems=labSource
    .filter(item=>item&&!terminal.has(item.status))
    .map(item=>{
      const elapsed=labElapsedDays(item),params=new URLSearchParams({clinic:item.clinicId||'clinic-1',patient:String(item.patient?.file||item.patient?.phone||item.patient?.name||'')});
      return{
        id:`lab:${item.id}`,recordId:item.id,clinicId:item.clinicId||'clinic-1',status:item.status,type:'labs',priority:labPriorities[item.status]||50,updatedAt:Number(item.updatedAt||item.createdAt||0),
        title:labStatusText(item.status),patient:item.patient?.name||(lang==='en'?'Unnamed patient':'مريض بدون اسم'),identity:item.patient?.file?`${lang==='en'?'File':'ملف'} ${item.patient.file}`:(item.patient?.phone||''),
        detail:`${item.labName==='other'?(item.customLabName||(lang==='en'?'Other laboratory':'معمل آخر')):(item.labName||(lang==='en'?'Laboratory':'المعمل'))}${elapsed?` · ${lang==='en'?'Elapsed':'مضى'} ${elapsed}`:''}`,
        source:`${lang==='en'?'Lab center':'مركز المعمل'} · ${operationClinicLabel(item.clinicId)}`,tone:['needs_adjustment','returned_lab'].includes(item.status)?'urgent':['ready_at_lab','received_clinic','delivered_coordination'].includes(item.status)?'ready':'pending',href:`./lab.html?${params.toString()}`
      };
    });
  const prescriptionItems=(operationsCenter.prescriptions||[])
    .filter(item=>item?.status==='ready_for_admin')
    .map(item=>({
      id:`prescription:${item.canonical}`,type:'prescriptions',canonical:item.canonical,status:item.status,priority:84,updatedAt:Number(item.updatedAt||0),
      title:lang==='en'?'Approved prescription awaiting administration sharing':'وصفة معتمدة بانتظار مشاركة الإدارة',patient:item.patient?.name||(lang==='en'?'Unnamed patient':'مريض بدون اسم'),identity:item.patient?.file?`${lang==='en'?'File':'ملف'} ${item.patient.file}`:(item.patient?.phone||''),
      detail:lang==='en'?`${Number(item.medicineCount||0)} medicine(s) · Approved by ${item.updatedBy||'doctor'}`:`${Number(item.medicineCount||0)} علاج · معتمدة بواسطة ${item.updatedBy||'الطبيب'}`,source:`${lang==='en'?'Prescription center':'مركز الوصفات'} · ${operationClinicLabel(item.clinicId)}`,
      tone:'prescription',href:`./prescription.html?${new URLSearchParams({patientId:item.sourcePatientId||item.patient?.id||'',date:item.sourceDate||today(),clinic:item.clinicId||'clinic-1',view:'admin',lang,patientName:item.patient?.name||'',file:item.patient?.file||'',phone:item.patient?.phone||'',nationalId:item.patient?.nationalId||''}).toString()}`
    }));
  return [...appointmentItems,...planItems,...labItems,...prescriptionItems].sort((a,b)=>b.priority-a.priority||b.updatedAt-a.updatedAt);
}
function renderOperationsCenter(){
  const list=$('operationsAlertList');if(!list)return;
  const items=operationCenterItems();
  const counts={appointments:items.filter(item=>item.type==='appointments').length,plans:items.filter(item=>item.type==='plans').length,labs:items.filter(item=>item.type==='labs').length,prescriptions:items.filter(item=>item.type==='prescriptions').length};
  $('operationAllCount').textContent=String(items.length);$('operationAppointmentsCount').textContent=String(counts.appointments);$('operationPlansCount').textContent=String(counts.plans);$('operationLabsCount').textContent=String(counts.labs);$('operationPrescriptionsCount').textContent=String(counts.prescriptions);
  document.querySelectorAll('[data-operation-filter]').forEach(button=>button.classList.toggle('active',button.dataset.operationFilter===operationsCenter.filter));
  const visible=operationsCenter.filter==='all'?items:items.filter(item=>item.type===operationsCenter.filter);
  if((treatmentPlanCenter.loading||operationsCenter.labLoading||operationsCenter.prescriptionsLoading)&&!visible.length){list.innerHTML=`<div class="treatment-plan-center-empty">${lang==='en'?'Collecting operational alerts…':'جارٍ تجميع التنبيهات التشغيلية…'}</div>`;return}
  if(!visible.length){list.innerHTML=`<div class="operations-center-clear"><span>✓</span><strong>${lang==='en'?'No pending actions in this section':'لا توجد إجراءات معلقة في هذا القسم'}</strong><small>${lang==='en'?'Updates will appear here automatically.':'ستظهر التحديثات هنا تلقائيًا عند وصولها.'}</small></div>`;return}
  const icons={appointments:'📅',plans:'▤',labs:'🦷',prescriptions:'💊'};
  const labLabels=lang==='en'?{pending_send:'Awaiting handoff',sent:'Handed to lab',in_production:'In production',ready_at_lab:'Ready at lab',received_clinic:'Received by clinic',delivered_coordination:'Handed to coordination',delivered_patient:'Delivered to patient',needs_adjustment:'Needs adjustment',returned_lab:'Returned to lab',cancelled:'Cancelled'}:{pending_send:'بانتظار التسليم',sent:'سُلّمت للمعمل',in_production:'قيد التصنيع',ready_at_lab:'جاهزة بالمعمل',received_clinic:'وصلت للعيادة',delivered_coordination:'تم تسليمها للتنسيق',delivered_patient:'سُلّمت للمريض',needs_adjustment:'تحتاج تعديلًا',returned_lab:'أُعيدت للمعمل',cancelled:'ملغاة'};
  list.innerHTML=visible.slice(0,60).map(item=>{
    const control=item.type==='appointments'
      ?`<select data-operation-appointment-status="${escapeHtml(item.recordId)}" aria-label="${lang==='en'?'Update appointment request status':'تعديل حالة طلب الموعد'}">${appointmentStatusEntries().map(([value,label])=>`<option value="${value}" ${item.status===value?'selected':''}>${label}</option>`).join('')}</select>`
      :item.type==='plans'
        ?`<select data-operation-plan-status="${escapeHtml(item.canonical)}" aria-label="${lang==='en'?'Update treatment plan status':'تعديل حالة الخطة'}">${PLAN_STATUS_VALUES.map(value=>`<option value="${value}" ${item.status===value?'selected':''}>${escapeHtml(planStatusText(value))}</option>`).join('')}</select>`
        :item.type==='labs'
          ?`<select data-operation-lab-status="${escapeHtml(item.recordId)}" data-operation-lab-clinic="${escapeHtml(item.clinicId)}" aria-label="${lang==='en'?'Update laboratory case status':'تعديل حالة المعمل'}">${Object.entries(labLabels).map(([value,label])=>`<option value="${value}" ${item.status===value?'selected':''}>${label}</option>`).join('')}</select>`
          :`<span class="prescription-admin-ready">${lang==='en'?'Ready to share':'جاهزة للمشاركة'}</span>`;
    return`<article class="operation-alert-item ${item.tone}" data-operation-type="${item.type}"><span class="operation-alert-icon" aria-hidden="true">${icons[item.type]}</span><div class="operation-alert-copy"><small>${escapeHtml(item.source)}</small><strong>${escapeHtml(item.title)}</strong><b>${escapeHtml(item.patient)}${item.identity?` · ${escapeHtml(item.identity)}`:''}</b><p>${escapeHtml(item.detail||'')}</p></div><div class="operation-alert-actions">${control}${item.type==='plans'?`<button type="button" data-operation-plan="${escapeHtml(item.canonical)}">${item.status==='submitted'?(lang==='en'?'Share plan + signature':'مشاركة الخطة والتوقيع'):(lang==='en'?'Open plan':'فتح الخطة')}</button>`:`<a href="${escapeHtml(item.href)}">${item.type==='prescriptions'?(lang==='en'?'Open and share prescription':'فتح الوصفة ومشاركتها'):(lang==='en'?'Open center':'فتح المركز')}</a>`}</div></article>`;
  }).join('');
}
function updateTreatmentPlanCenterTrigger(){
  const button=$('treatmentPlanCenterBtn'),count=$('treatmentPlanCenterCount');if(!button||!count)return;
  const pending=operationCenterItems().length;
  count.textContent=String(pending);
  button.classList.toggle('has-pending',pending>0);
  button.title=lang==='en'?(pending?`${pending} actions need follow-up`:'Open operations center'):(pending?`${pending} إجراء يحتاج متابعة`:'فتح مركز العمليات');
}
function syncTreatmentPlanCenterClinics(){
  const select=$('treatmentPlanCenterClinic');if(!select)return;
  const previous=select.value||'all';
  const ids=[...new Set(planCenterEntries().map(({record})=>record.clinicId).filter(Boolean))];
  select.innerHTML=`<option value="all">${lang==='en'?'All clinics':'جميع العيادات'}</option>${ids.sort((a,b)=>clinicNumber(a)-clinicNumber(b)).map(id=>{const clinic=clinicDirectory.find(item=>item.id===id)||defaultClinic(clinicNumber(id));return`<option value="${escapeHtml(id)}">${escapeHtml(clinicDisplayName(clinic))}</option>`}).join('')}`;
  select.value=[...select.options].some(option=>option.value===previous)?previous:'all';
}
function renderTreatmentPlanCenter(){
  const list=$('treatmentPlanCenterList');if(!list)return;
  syncTreatmentPlanCenterClinics();
  const entries=planCenterEntries(),pending=entries.filter(({record})=>planCenterIsUnapproved(record?.status)),zeroFiles=entries.filter(({canonical,record})=>isZeroFileNumber(record?.fileNo)||/^file:0+$/i.test(canonical));
  $('planCenterTotal').textContent=String(entries.length);$('planCenterPending').textContent=String(pending.length);$('planCenterApproved').textContent=String(entries.filter(({record})=>planCenterIsFinal(record?.status)).length);$('planCenterZeroFiles').textContent=String(zeroFiles.length);
  updateTreatmentPlanCenterTrigger();
  const query=String($('treatmentPlanCenterSearch')?.value||'').trim().toLowerCase(),clinicFilter=$('treatmentPlanCenterClinic')?.value||'all',statusFilter=$('treatmentPlanCenterStatus')?.value||'all';
  const visible=entries.filter(({record})=>clinicFilter==='all'||record.clinicId===clinicFilter).filter(({record})=>statusFilter==='all'||statusFilter==='unapproved'&&planCenterIsUnapproved(record.status)||record.status===statusFilter).filter(({record})=>!query||`${record.fullName||''} ${record.fileNo||''} ${record.mobile||''} ${record.planNo||''}`.toLowerCase().includes(query));
  const error=$('treatmentPlanCenterError');error.hidden=!treatmentPlanCenter.error;error.textContent=treatmentPlanCenter.error;
  renderOperationsCenter();
  if(treatmentPlanCenter.loading){list.innerHTML=`<div class="treatment-plan-center-empty">${lang==='en'?'Loading treatment plan records…':'جارٍ تحميل سجل الخطط العلاجية…'}</div>`;return}
  if(!visible.length){list.innerHTML=`<div class="treatment-plan-center-empty">${entries.length?(lang==='en'?'No plans match the current filters.':'لا توجد خطط مطابقة للتصفية.'):(lang==='en'?'No treatment plans saved.':'لا توجد خطط علاجية محفوظة.')}</div>`;return}
  const labels=planStatusLabels();
  list.innerHTML=visible.map(({canonical,record})=>{
    const clinic=clinicDirectory.find(item=>item.id===record.clinicId)||defaultClinic(clinicNumber(record.clinicId));
    const zeroFile=isZeroFileNumber(record.fileNo)||/^file:0+$/i.test(canonical),canOpen=record.sourcePatientId&&/^\d{4}-\d{2}-\d{2}$/.test(record.sourceDate||'');
    const options=PLAN_STATUS_VALUES.map(status=>`<option value="${status}" ${status===record.status?'selected':''}>${escapeHtml(labels[status])}</option>`).join('');
    const shareReady=record.status==='submitted';
    return`<article class="treatment-plan-center-item status-${escapeHtml(PLAN_STATUS_VALUES.includes(record.status)?record.status:'draft')} ${planCenterIsUnapproved(record.status)?'needs-approval':'is-approved'} ${zeroFile?'has-zero-file':''}" data-plan-center-key="${escapeHtml(canonical)}"><div class="plan-center-patient"><strong>${escapeHtml(record.fullName||(lang==='en'?'Unnamed patient':'مريض بدون اسم'))}</strong><small>${record.planNo?`${lang==='en'?'Plan number':'رقم الخطة'} ${escapeHtml(record.planNo)} · `:''}${lang==='en'?'File':'ملف'} ${escapeHtml(record.fileNo|| (lang==='en'?'Not registered':'غير مسجل'))}${record.mobile?` · ${escapeHtml(record.mobile)}`:''}</small>${zeroFile?`<span class="plan-zero-file-alert">⚠ ${lang==='en'?'File number 0 is shared — correct the patient identity':'رقم الملف 0 مشترك — يجب تصحيحه من الخطة أو بيانات المريض'}</span>`:''}${photoConsentAlertMarkup(record)}</div><div class="plan-center-clinic"><b>${escapeHtml(clinicDisplayName(clinic))}</b><small>${record.updatedAt?new Date(record.updatedAt).toLocaleString(lang==='en'?'en-GB':'ar-SA-u-ca-gregory-nu-latn',{dateStyle:'medium',timeStyle:'short'}):'—'}</small></div><label class="plan-center-status"><span>${lang==='en'?'Approval status':'حالة الاعتماد'}</span><select data-plan-center-status="${escapeHtml(canonical)}">${options}</select></label><div class="plan-center-actions workflow-icon-actions">${shareReady?`<button type="button" class="plan-share-action" data-plan-center-share="${escapeHtml(canonical)}" ${canOpen?'':'disabled'}><span aria-hidden="true">↗</span>${lang==='en'?'Share plan + signature':'مشاركة الخطة والتوقيع'}</button>`:''}<button type="button" class="primary" data-plan-center-open="${escapeHtml(canonical)}" ${canOpen?'':'disabled'}><span aria-hidden="true">▤</span>${lang==='en'?'Open and edit':'فتح وتعديل'}</button><button type="button" class="danger" data-plan-center-delete="${escapeHtml(canonical)}"><span aria-hidden="true">×</span>${lang==='en'?'Delete':'حذف'}</button></div></article>`;
  }).join('');
}
async function refreshTreatmentPlanCenter(){
  if(treatmentPlanCenter.loading)return;
  treatmentPlanCenter.loading=true;treatmentPlanCenter.error='';renderTreatmentPlanCenter();
  try{const response=await request(`${PLAN_REGISTRY_API}?clinic=${encodeURIComponent(ACTIVE_CLINIC_ID)}&includeHistory=1&_=${Date.now()}`,{},15000),data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'تعذر تحميل الخطط');treatmentPlanCenter={records:data.records||{},aliases:data.aliases||{},loading:false,error:'',loadedAt:Date.now()};renderTreatmentPlanCenter()}catch(error){treatmentPlanCenter.loading=false;treatmentPlanCenter.error=String(error.message||error);renderTreatmentPlanCenter()}
}
async function refreshOperationsLabCases(){
  if(operationsCenter.labLoading)return operationsCenter.labCases;
  operationsCenter.labLoading=true;operationsCenter.labError='';renderOperationsCenter();
  try{
    const response=await request(`/api/lab-cases?scope=all&_=${Date.now()}`,{},15000),data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||'تعذر تحميل حالات المعمل');
    operationsCenter.labCases=Array.isArray(data.cases)?data.cases:[];operationsCenter.labLoadedAt=Date.now();
  }catch(error){operationsCenter.labError=String(error.message||error)}
  finally{operationsCenter.labLoading=false;renderOperationsCenter();renderAdminPatientHub();updateTreatmentPlanCenterTrigger()}
  return operationsCenter.labCases;
}
async function refreshOperationsPrescriptions(){
  if(VIEW_MODE!=='admin'||authUser?.role!=='admin'||operationsCenter.prescriptionsLoading)return operationsCenter.prescriptions;
  operationsCenter.prescriptionsLoading=true;operationsCenter.prescriptionsError='';renderOperationsCenter();
  try{
    const response=await request(`${PRESCRIPTIONS_API}?scope=all&_=${Date.now()}`,{},15000),data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||'تعذر تحميل الوصفات');
    operationsCenter.prescriptions=Array.isArray(data.records)?data.records:[];operationsCenter.prescriptionsLoadedAt=Date.now();
  }catch(error){operationsCenter.prescriptionsError=String(error.message||error)}
  finally{operationsCenter.prescriptionsLoading=false;renderOperationsCenter();updateTreatmentPlanCenterTrigger()}
  return operationsCenter.prescriptions;
}
function scheduleOperationsPrescriptionPolling(){
  clearTimeout(operationsCenter.prescriptionsTimer);if(!operationsCenter.prescriptionsStarted)return;
  const cadence=syncCadence(),delay=document.hidden?(cadence.workHours?15*60*1000:60*60*1000):(cadence.workHours?5*60*1000:30*60*1000);
  operationsCenter.prescriptionsTimer=setTimeout(async()=>{await refreshOperationsPrescriptions();scheduleOperationsPrescriptionPolling()},pulseDelay(delay));
}
function adminPulseCadence(){
  const cadence=syncCadence();
  if(cadence.workHours)return syncDisplayVisible()?2*60*1000:15*60*1000;
  return document.hidden?60*60*1000:30*60*1000;
}
function scheduleAdminPulse(delay=adminPulseCadence()){
  clearTimeout(adminPulse.timer);
  if(!adminPulse.started)return;
  adminPulse.timer=setTimeout(runAdminPulse,delay);
}
function setAdminPulseHealthy(healthy){
  if(adminPulse.healthy===healthy)return;
  adminPulse.healthy=healthy;
  // Re-arm every area with the schedule that now applies.
  scheduleAdminPatientHub();scheduleAdminQuickPlanInbox();scheduleAppointmentRequests();scheduleOperationsPrescriptionPolling();
}
async function runAdminPulse(){
  if(!adminPulse.started||adminPulse.busy||!authReady)return scheduleAdminPulse();
  if(navigator.onLine===false)return scheduleAdminPulse(60*1000);
  adminPulse.busy=true;
  try{
    const response=await request(`/api/pulse?date=${encodeURIComponent(selectedDate)}&clinic=${encodeURIComponent(ACTIVE_CLINIC_ID)}`,{},10000);
    if(response.status===401){lockApp('انتهت الجلسة. سجّل الدخول مرة أخرى.');return}
    const data=await response.json().catch(()=>({}));
    if(!response.ok||!data.signatures)throw new Error(data.error||`HTTP ${response.status}`);
    const before=adminPulse.signatures,next=data.signatures;
    adminPulse.signatures=next;adminPulse.failures=0;adminPulse.lastAt=Date.now();
    if(before&&data.date===selectedDate){
      const changed=key=>before[key]!==next[key];
      if(changed('allDays'))refreshAdminPatientHub({force:true});
      if(changed('activeDay')&&!sync.dirty&&!sync.pushing)scheduleAutomaticSync(60);
      if(changed('labs'))Promise.allSettled([refreshLabCases({force:true}),refreshOperationsLabCases()]);
      if(changed('quickPlans'))refreshAdminQuickPlanInbox();
      if(changed('appointmentRequests'))refreshAppointmentRequests({notify:true});
      if(changed('registry'))refreshTreatmentPlanRegistry(true);
      if(changed('prescriptions'))refreshOperationsPrescriptions();
      if(changed('alert'))refreshManualAlert(true);
    }
    setAdminPulseHealthy(true);
  }catch(error){
    adminPulse.failures+=1;
    if(adminPulse.failures>=2)setAdminPulseHealthy(false);
    console.warn('Admin pulse unavailable',error?.message||error);
  }finally{adminPulse.busy=false;scheduleAdminPulse()}
}
function startAdminPulse(){
  if(VIEW_MODE!=='admin'||authUser?.role!=='admin'||adminPulse.started)return;
  adminPulse.started=true;
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-adminPulse.lastAt>60*1000)scheduleAdminPulse(300)});
  scheduleAdminPulse(15000);
}
function startOperationsPrescriptionPolling(){
  if(operationsCenter.prescriptionsStarted)return;operationsCenter.prescriptionsStarted=true;
  refreshOperationsPrescriptions().finally(scheduleOperationsPrescriptionPolling);
}
function stopOperationsPrescriptionPolling(){
  operationsCenter.prescriptionsStarted=false;clearTimeout(operationsCenter.prescriptionsTimer);operationsCenter.prescriptionsTimer=null;
}
async function changeOperationLabStatus(id,clinicId,status,select){
  const item=operationsCenter.labCases.find(entry=>String(entry.id)===String(id));
  if(!item||item.status===status)return;
  const previous=item.status;select.disabled=true;
  try{
    const response=await request('/api/lab-cases',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({id,clinicId,status})}),data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||'تعذر تحديث حالة المعمل');
    const index=operationsCenter.labCases.findIndex(entry=>String(entry.id)===String(id));
    if(index>=0)operationsCenter.labCases[index]=data.case;
    if(clinicId===ACTIVE_CLINIC_ID){const localIndex=labCasesState.cases.findIndex(entry=>String(entry.id)===String(id));if(localIndex>=0)labCasesState.cases[localIndex]=data.case;renderFloatingLabButton();renderTable()}
    renderOperationsCenter();updateTreatmentPlanCenterTrigger();toast(lang==='en'?'Laboratory status updated':'تم تحديث حالة المعمل',`${item.patient?.name||(lang==='en'?'Patient':'المريض')} — ${labStatusText(status)}`);
  }catch(error){select.value=previous;toast(lang==='en'?'Could not update laboratory status':'تعذر تحديث حالة المعمل',localizedSystemError(error,'Please check the connection and try again.'))}
  finally{select.disabled=false}
}
async function updateDashboardLabStatus(id,clinicId,status,select,{silent=false}={}){
  const item=labCasesState.cases.find(entry=>String(entry.id)===String(id));
  if(!item||item.status===status)return item;
  const previous=item.status;
  if(select)select.disabled=true;
  try{
    const response=await request('/api/lab-cases',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({id,clinicId:clinicId||ACTIVE_CLINIC_ID,status})});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||'تعذر تحديث حالة المعمل');
    const updated=data.case||{...item,status};
    const index=labCasesState.cases.findIndex(entry=>String(entry.id)===String(id));
    if(index>=0)labCasesState.cases[index]=updated;
    const operationsIndex=operationsCenter.labCases.findIndex(entry=>String(entry.id)===String(id));
    if(operationsIndex>=0)operationsCenter.labCases[operationsIndex]=updated;
    renderFloatingLabButton();renderTable();renderOperationsCenter();updateTreatmentPlanCenterTrigger();
    if(!silent)toast(lang==='en'?'Laboratory status updated':'تم تحديث حالة المعمل',`${updated.patient?.name||(lang==='en'?'Patient':'المريض')} — ${labStatusText(status)}`);
    return updated;
  }catch(error){
    if(select)select.value=previous;
    if(!silent)toast(lang==='en'?'Could not update laboratory status':'تعذر تحديث حالة المعمل',localizedSystemError(error,'Please check the connection and try again.'));
    throw error;
  }finally{if(select)select.disabled=false}
}
function openTreatmentPlanCenter(){
  operationsCenter.filter='all';openModal('treatmentPlanCenterModal');renderTreatmentPlanCenter();renderOperationsCenter();
  Promise.allSettled([refreshTreatmentPlanCenter(),refreshAppointmentRequests({notify:false}),refreshOperationsLabCases(),refreshOperationsPrescriptions()]);
}
function openPlanCenterRecord(canonical,{share=false}={}){
  const record=treatmentPlanCenter.records?.[canonical];if(!record?.sourcePatientId||!record?.sourceDate)return;
  cacheTreatmentSource(record.sourcePatientId,{id:record.sourcePatientId,name:record.fullName||'',file:record.fileNo||'',phone:record.mobile||'',nationalId:record.nationalId||'',date:record.sourceDate,start:'',view:'admin',returnUrl:location.href});
  const params=new URLSearchParams({patientId:record.sourcePatientId,date:record.sourceDate,planNo:record.planNo||'',clinic:record.clinicId||'clinic-1',view:'admin',lang});if(share&&record.status==='submitted')params.set('action','share');
  location.href=`./treatment-plan.html?${params.toString()}`;
}
async function changePlanCenterStatus(canonical,nextStatus,select){
  const record=treatmentPlanCenter.records?.[canonical],previous=record?.status;if(!record||!PLAN_STATUS_VALUES.includes(nextStatus)){if(select)select.value=previous||'draft';return}
  let cancellationReason='';
  if(nextStatus==='cancelled'){
    cancellationReason=prompt(lang==='en'?`Reason for cancelling ${record.fullName||'the patient'}'s plan:`:`سبب إلغاء خطة ${record.fullName||'المريض'}:`,lang==='en'?'The plan was cancelled by administration.':`أُلغيت الخطة بقرار الإدارة.`);
    if(cancellationReason===null){if(select)select.value=previous;return}
  }else if(!confirm(lang==='en'?`Change ${record.fullName||'the patient'}'s plan status to “${planStatusText(nextStatus)}”?`:`تغيير حالة خطة ${record.fullName||'المريض'} إلى «${planStatusText(nextStatus)}»؟`)){if(select)select.value=previous;return}
  select.disabled=true;
  try{
    const params=new URLSearchParams({patientId:record.sourcePatientId,date:record.sourceDate,planNo:record.planNo||'',clinic:record.clinicId||'clinic-1'}),loaded=await request(`/api/treatment-plan?${params.toString()}`),data=await loaded.json();if(!loaded.ok||!data.exists||!data.plan)throw new Error(lang==='en'?'The complete treatment plan could not be found':'تعذر العثور على ملف الخطة الكامل');
    applyPlanStatusMetadata(data.plan,nextStatus,'',cancellationReason);
    const saved=await request(`/api/treatment-plan?${params.toString()}`,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({plan:data.plan})});if(!saved.ok)throw new Error(lang==='en'?'Could not save the plan status':'تعذر حفظ حالة الخطة');
    const registry=await request(`${PLAN_REGISTRY_API}?clinic=${encodeURIComponent(record.clinicId||'clinic-1')}`,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({canonical,patient:{fullName:record.fullName,fileNo:record.fileNo,mobile:record.mobile,nationalId:record.nationalId},status:nextStatus,planNo:record.planNo,parentPlanNo:record.parentPlanNo||'',relation:record.relation||'standalone',sourcePatientId:record.sourcePatientId,sourceDate:record.sourceDate,lastPrintedAt:data.plan.meta?.lastPrintedAt||0,cancelledAt:data.plan.meta?.cancelledAt||0,cancelledBy:data.plan.meta?.cancelledBy||'',cancellationReason:data.plan.meta?.cancellationReason||''})});if(!registry.ok)throw new Error('حُفظت الخطة وتعذر تحديث الفهرس');
    await refreshTreatmentPlanCenter();treatmentPlanRegistry.lastFetchedAt=0;await refreshTreatmentPlanRegistry(true);toast(lang==='en'?'Plan status updated':'تم تحديث حالة الخطة',`${record.fullName||(lang==='en'?'Patient':'المريض')} — ${planStatusText(nextStatus)}`)
  }catch(error){select.value=previous;toast(lang==='en'?'Could not update plan':'تعذر تحديث الخطة',String(error.message||error))}finally{select.disabled=false}
}
async function deletePlanCenterRecord(canonical){
  const record=treatmentPlanCenter.records?.[canonical];if(!record)return;
  if(!confirm(`حذف خطة ${record.fullName||'المريض'} نهائيًا؟\nلن يُحذف موعد المريض.`))return;
  try{const response=await request(`${PLAN_REGISTRY_API}?clinic=${encodeURIComponent(record.clinicId||'clinic-1')}`,{method:'DELETE',headers:{'content-type':'application/json'},body:JSON.stringify({canonical})}),data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'تعذر حذف الخطة');patients.forEach(patient=>{if(planRegistryIdentityKeys(patient).some(key=>treatmentPlanCenter.aliases?.[key]===canonical)){patient.treatmentPlanStatus='';patient.treatmentPlanUpdatedAt=Date.now()}});markDirty();await refreshTreatmentPlanCenter();treatmentPlanRegistry.lastFetchedAt=0;await refreshTreatmentPlanRegistry(true);toast('تم حذف الخطة','بقي موعد المريض وبياناته دون تغيير.')}catch(error){toast('تعذر حذف الخطة',String(error.message||error))}
}
function patientIdentityRows(){
  const merged=new Map();
  Object.values(patientIdentityDirectory.records||{}).forEach(record=>{
    const key=patientIdentityRecordKey(record);
    if(!key||key==='name:')return;
    merged.set(key,{
      fullName:String(record.fullName||''),
      fileNo:String(record.fileNo||''),
      mobile:String(record.mobile||''),
      nationalId:String(record.nationalId||''),
      clinicId:String(record.latestClinicId||record.clinicId||record.clinicIds?.[0]||'clinic-1'),
      status:String(record.treatmentPlanStatus||record.status||''),
      patientId:String(record.latestPatientId||record.sourcePatientId||''),
      date:String(record.lastAppointmentDate||record.sourceDate||''),
      start:String(record.latestStart||''),
      updatedAt:Number(record.lastSeenAt||record.updatedAt||0),
      hasPlan:Boolean(record.planCount||record.treatmentPlanStatus||record.status),
      planCount:Number(record.planCount||0),
      prescriptionCount:Number(record.prescriptionCount||0),
      labCount:Number(record.labCount||0),
      communicationCount:Number(record.communicationCount||0)
      ,adminNotes:String(record.adminNotes||''),dataQualityFlags:Array.isArray(record.dataQualityFlags)?record.dataQualityFlags:[],reviewRequired:Boolean(record.reviewRequired)
    });
  });
  adminHubAllPatients().forEach(item=>{
    const patient=item.patient||{};
    const row={
      fullName:String(patient.name||''),
      fileNo:String(patient.file||''),
      mobile:String(patient.phone||''),
      nationalId:String(patient.nationalId||''),
      clinicId:String(item.clinic?.id||'clinic-1'),
      status:effectiveTreatmentPlanStatus(patient),
      patientId:String(patient.id||''),
      date:String(adminPatientHub.date||selectedDate||''),
      start:String(patient.start||''),
      updatedAt:adminPatientActivityAt(patient,item.recordUpdatedAt),
      hasPlan:Boolean(effectiveTreatmentPlanStatus(patient))
    };
    const key=patientIdentityRecordKey(row);
    if(!key||key==='name:')return;
    const existing=merged.get(key);
    if(!existing||(!existing.patientId&&row.patientId)||row.updatedAt>existing.updatedAt)merged.set(key,{...existing,...row,status:row.status||existing?.status||'',hasPlan:Boolean(existing?.hasPlan||row.hasPlan)});
  });
  patients.forEach(patient=>{
    const row={fullName:String(patient.name||''),fileNo:String(patient.file||''),mobile:String(patient.phone||''),nationalId:String(patient.nationalId||''),clinicId:ACTIVE_CLINIC_ID,status:effectiveTreatmentPlanStatus(patient),patientId:String(patient.id||''),date:selectedDate,start:String(patient.start||''),updatedAt:Math.max(Number(patient.adminUpdatedAt||0),Number(patient.treatmentPlanUpdatedAt||0)),hasPlan:Boolean(effectiveTreatmentPlanStatus(patient))};
    const key=patientIdentityRecordKey(row);if(!key||key==='name:')return;
    const existing=merged.get(key);if(!existing||row.updatedAt>=Number(existing.updatedAt||0))merged.set(key,{...existing,...row,status:row.status||existing?.status||'',hasPlan:Boolean(existing?.hasPlan||row.hasPlan)});
  });
  patientIdentityRemote.matches.forEach(match=>{
    const patient=match?.patient||{},row={fullName:String(patient.name||''),fileNo:String(patient.file||''),mobile:String(patient.phone||''),nationalId:String(patient.nationalId||''),clinicId:String(match.clinicId||'clinic-1'),status:'',patientId:String(patient.id||''),date:String(match.sourceDate||''),updatedAt:0,hasPlan:match.source==='treatment-plan'};
    const key=patientIdentityRecordKey(row);if(!key||key==='name:')return;
    const existing=merged.get(key);if(!existing)merged.set(key,row);
  });
  return [...merged.values()].sort((left,right)=>right.updatedAt-left.updatedAt||left.fullName.localeCompare(right.fullName,'ar'));
}
function renderPatientIdentitySearch(){
  const results=$('patientIdentitySearchResults');if(!results)return;
  if(patientIdentityDirectory.loading){
    results.innerHTML=`<div class="patient-identity-loading">${lang==='en'?'Loading patient identities…':'جارٍ تحميل هويات المرضى…'}</div>`;
    return;
  }
  if(patientIdentityDirectory.error){
    results.innerHTML=`<div class="patient-identity-empty">${escapeHtml(patientIdentityDirectory.error)}</div>`;
    return;
  }
  const query=String($('patientIdentitySearchInput')?.value||'').trim();
  const queryDigits=toLatinDigits(query).replace(/\D/g,'');
  const allRows=patientIdentityRows(),reviewCount=allRows.filter(record=>record.reviewRequired||record.dataQualityFlags?.length).length;
  const reviewPanel=$('patientDirectoryReviewPanel'),reviewBadge=$('patientDirectoryReviewBadge');
  if(reviewPanel){reviewPanel.hidden=!reviewCount;$('patientDirectoryReviewText').textContent=`${reviewCount} سجلًا يحتوي بيانات ناقصة أو ملاحظة تحتاج إجراءً.`;$('patientDirectoryReviewFilter').textContent=patientDirectoryReviewOnly?'عرض جميع المرضى':'عرض المطلوب تصحيحه';reviewPanel.classList.toggle('active',patientDirectoryReviewOnly)}
  if(reviewBadge){reviewBadge.hidden=!reviewCount;reviewBadge.textContent=String(reviewCount>99?'99+':reviewCount)}
  const allMatches=allRows.filter(record=>(!patientDirectoryReviewOnly||record.reviewRequired||record.dataQualityFlags?.length)&&(!query||patientMatchesSearch(record,query)||(queryDigits&&toLatinDigits(record.nationalId||'').replace(/\D/g,'').includes(queryDigits))));
  const matches=allMatches.slice(0,patientIdentityDisplayLimit);
  if(!matches.length){
    results.innerHTML=`<div class="patient-identity-empty">${patientIdentityRemote.loading?(lang==='en'?'Searching all saved records…':'جارٍ البحث في جميع السجلات المحفوظة…'):patientIdentityRemote.error?escapeHtml(patientIdentityRemote.error):(lang==='en'?'No patient matched this search.':'لم يتم العثور على مريض مطابق للبحث.')}</div>`;
    return;
  }
  const tableHead=`<div class="patient-directory-table-head" aria-hidden="true"><span>${lang==='en'?'Full name':'الاسم الكامل'}</span><span>${lang==='en'?'File number':'رقم الملف'}</span><span>${lang==='en'?'Mobile':'الجوال'}</span><span>${lang==='en'?'National ID':'الهوية'}</span><span>${lang==='en'?'Status and notes':'الحالة والملاحظات'}</span><span>${lang==='en'?'Actions':'الإجراءات'}</span></div>`;
  results.innerHTML=(patientIdentityRemote.loading?`<div class="patient-identity-loading">${lang==='en'?'Searching saved records…':'جارٍ استكمال البحث في السجلات…'}</div>`:'')+tableHead+matches.map(record=>{
    const clinic=clinicDirectory.find(item=>item.id===record.clinicId)||defaultClinic(clinicNumber(record.clinicId));
    const status=record.status?planStatusText(record.status):(lang==='en'?'No treatment plan yet':'لا توجد خطة علاجية بعد');
    const completeName=cleanDirectoryName(record.fullName).split(/\s+/).filter(Boolean).length>=2,hasNational=Boolean(normalizeDirectoryNationalId(record.nationalId)),completeFile=Boolean(normalizeDirectoryFile(record.fileNo)||hasNational),completeMobile=/^05\d{8}$/.test(normalizeDirectoryPhone(record.mobile))||(!record.mobile&&hasNational),scheduleReady=completeName&&completeFile&&completeMobile,recordComplete=scheduleReady&&!record.reviewRequired;
    const flagLabels={full_name_required:'الاسم غير مكتمل',missing_file:'رقم الملف ناقص',missing_phone:'الجوال ناقص',shared_phone:'جوال مشترك',note_review:'ملاحظة تحتاج مراجعة'};
    const reviewLabels=(record.dataQualityFlags||[]).map(flag=>flagLabels[flag]||flag);
    return `<article class="patient-identity-result patient-directory-table-row ${recordComplete?'complete':'incomplete'}">
      <div class="patient-directory-name-cell"><strong class="patient-identity-field ${completeName?'complete':'missing'}">${escapeHtml(record.fullName||'الاسم ناقص')}</strong><small>${escapeHtml(clinicDisplayName(clinic,{compact:true}))}</small><span class="patient-identity-completeness ${recordComplete?'complete':'missing'}">${recordComplete?'✓ مكتملة':'! تحتاج استكمال'}</span></div>
      <span class="patient-directory-cell patient-identity-field ${completeFile?'complete':'missing'}" data-label="رقم الملف">${escapeHtml(record.fileNo||'ناقص')}</span>
      <span class="patient-directory-cell patient-identity-field ${completeMobile?'complete':'missing'}" data-label="الجوال">${escapeHtml(record.mobile||'ناقص')}</span>
      <span class="patient-directory-cell patient-identity-field ${record.nationalId?'complete':'optional'}" data-label="الهوية">${escapeHtml(record.nationalId||'اختياري')}</span>
      <div class="patient-identity-summary-badges"><span class="patient-identity-plan">${escapeHtml(status)}</span>${reviewLabels.map(label=>`<span class="review">! ${escapeHtml(label)}</span>`).join('')}${record.adminNotes?`<small class="patient-directory-note-preview" title="${escapeHtml(record.adminNotes)}">${escapeHtml(record.adminNotes)}</small>`:''}${record.planCount?`<span>▤ ${record.planCount}</span>`:''}${record.prescriptionCount?`<span>💊 ${record.prescriptionCount}</span>`:''}${record.labCount?`<span>🦷 ${record.labCount}</span>`:''}${record.communicationCount?`<span>↗ ${record.communicationCount}</span>`:''}</div>
      <div class="patient-directory-row-actions"><button type="button" class="${recordComplete?'':'needs-review'}" data-identity-open="${escapeHtml(record.patientId)}" data-identity-date="${escapeHtml(record.date)}" data-identity-clinic="${escapeHtml(record.clinicId)}" data-identity-name="${escapeHtml(record.fullName)}" data-identity-file="${escapeHtml(record.fileNo)}" data-identity-phone="${escapeHtml(record.mobile)}" data-identity-national="${escapeHtml(record.nationalId||'')}" ${record.fileNo||record.mobile||record.nationalId?'':'disabled'}>${recordComplete?(lang==='en'?'View details':'عرض التفاصيل'):(lang==='en'?'Review and correct':'مراجعة وتصحيح')}</button><button type="button" class="patient-schedule-row-action" data-identity-schedule data-identity-name="${escapeHtml(record.fullName)}" data-identity-file="${escapeHtml(record.fileNo)}" data-identity-phone="${escapeHtml(record.mobile)}" data-identity-national="${escapeHtml(record.nationalId||'')}" data-identity-clinic="${escapeHtml(record.clinicId)}" ${scheduleReady&&authUser?.role==='admin'?'':'disabled'} title="${scheduleReady?(lang==='en'?"Add to today's appointment list":'إضافة إلى قائمة مواعيد اليوم'):(lang==='en'?'Complete patient data first':'أكمل بيانات المريض أولًا')}">📅 ${scheduleReady?(lang==='en'?'Add to list':'إضافة للقائمة'):(lang==='en'?'Data incomplete':'البيانات ناقصة')}</button></div>
    </article>`;
  }).join('')+(allMatches.length>matches.length?`<button class="patient-directory-more" type="button" data-identity-more>${lang==='en'?`Show more (${allMatches.length-matches.length})`:`عرض المزيد (${allMatches.length-matches.length})`}</button>`:'');
}
function schedulePatientIdentityRemoteSearch(){
  clearTimeout(patientIdentityRemote.timer);
  const query=String($('patientIdentitySearchInput')?.value||'').trim(),digits=toLatinDigits(query).replace(/\D/g,'');
  patientIdentityRemote.requestId+=1;const requestId=patientIdentityRemote.requestId;
  if(normalizeSearchText(query).length<2&&digits.length<3){patientIdentityRemote={...patientIdentityRemote,query:'',matches:[],loading:false,error:'',timer:null,requestId};return}
  patientIdentityRemote={...patientIdentityRemote,query,matches:[],loading:true,error:'',timer:setTimeout(async()=>{
    try{
      const clinic=authUser?.role==='admin'?'all':ACTIVE_CLINIC_ID,response=await request(`${PATIENT_LOOKUP_API}?type=query&value=${encodeURIComponent(query)}&clinic=${encodeURIComponent(clinic)}`,{cache:'no-store'},30000),data=await response.json().catch(()=>({}));
      if(requestId!==patientIdentityRemote.requestId)return;
      if(!response.ok)throw new Error(data.error||'تعذر البحث المركزي');
      patientIdentityRemote={...patientIdentityRemote,matches:Array.isArray(data.matches)?data.matches:[],loading:false,error:'',timer:null};
    }catch(error){if(requestId===patientIdentityRemote.requestId)patientIdentityRemote={...patientIdentityRemote,matches:[],loading:false,error:String(error.message||error),timer:null}}
    renderPatientIdentitySearch();
  },400),requestId};
  renderPatientIdentitySearch();
}
function rebuildPatientIdentityAliasIndex(){
  const next=new Map(),owners=new Map();
  const add=(alias,record)=>{
    if(!alias)return;
    if(!next.has(alias)){next.set(alias,record);return}
    if(next.get(alias)!==record)next.set(alias,null);
  };
  Object.values(patientIdentityDirectory.records||{}).forEach(record=>{
    const correctionAliases=(Array.isArray(record.nameCorrections)?record.nameCorrections:[]).flatMap(correction=>[...(correction.fromAliases||[]),...(correction.toAliases||[])]).filter(alias=>/^(file|national):/.test(alias));
    const aliases=[
      ...correctionAliases,
      fileAlias(record.fileNo),
      record.nationalId?`national:${normalizeDirectoryNationalId(record.nationalId)}`:''
    ];
    // Unverified aliases cannot resolve a patient, but their competing claims
    // must still block an ambiguous identity rather than disappear silently.
    [...new Set([...aliases,...(Array.isArray(record.aliases)?record.aliases:[])])].filter(alias=>/^(file|national):/.test(alias)).forEach(alias=>{
      const claimants=owners.get(alias)||new Set();claimants.add(record);owners.set(alias,claimants);
    });
    [...new Set(aliases.filter(Boolean))].forEach(alias=>add(alias,record));
  });
  owners.forEach((claimants,alias)=>{if(claimants.size>1)next.set(alias,null)});
  patientIdentityAliasIndex=next;
}
function directoryNamesCompatible(left,right){
  const key=value=>cleanDirectoryName(value).normalize('NFC').replace(/[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g,'').toLowerCase().replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[ًٌٍَُِّْـ]/g,'');
  const a=key(left).split(/\s+/).filter(Boolean),b=key(right).split(/\s+/).filter(Boolean);
  if(!a.length||!b.length)return false;
  const shorter=a.length<=b.length?a:b,longer=a.length<=b.length?b:a;
  return shorter.every((part,index)=>part===longer[index]);
}
function directoryCorrectionAllowsName(record,incoming,aliases){
  return(Array.isArray(record?.nameCorrections)?record.nameCorrections:[]).some(correction=>
    directoryNamesCompatible(correction.from,incoming)&&directoryNamesCompatible(correction.to,record.authoritativeFullName||record.fullName)&&
    aliases.some(alias=>[...(correction.fromAliases||[]),...(correction.toAliases||[])].includes(alias)));
}
function directoryPatientFor(patient){
  if(!patient)return null;
  const aliases=[
    fileAlias(patient.file??patient.fileNo),
    normalizeDirectoryNationalId(patient.nationalId)?`national:${normalizeDirectoryNationalId(patient.nationalId)}`:''
  ].filter(Boolean);
  if(aliases.some(alias=>patientIdentityAliasIndex.has(alias)&&patientIdentityAliasIndex.get(alias)===null))return null;
  const matches=[...new Set(aliases.map(alias=>patientIdentityAliasIndex.get(alias)).filter(Boolean))];
  if(matches.length!==1)return null;
  const match=matches[0],file=fileAlias(patient.file??patient.fileNo),national=normalizeDirectoryNationalId(patient.nationalId);
  if(match.dataQualityFlags?.some(flag=>flag==='name_conflict'||flag==='identity_conflict'))return null;
  if(national&&match.nationalId&&national!==normalizeDirectoryNationalId(match.nationalId))return null;
  if(file&&fileAlias(match.fileNo)&&file!==fileAlias(match.fileNo)&&patientIdentityAliasIndex.get(file)!==match)return null;
  const suppliedName=cleanDirectoryName(patient.name||patient.fullName);
  if(suppliedName&&[match.fullName,match.authoritativeFullName].filter(Boolean).some(name=>
    !directoryNamesCompatible(name,suppliedName)&&!directoryCorrectionAllowsName(match,suppliedName,aliases)))return null;
  return match;
}
function patientWithDirectoryIdentity(patient){
  const record=directoryPatientFor(patient);
  if(!record)return patient;
  const resolvedName=cleanDirectoryName(record.authoritativeFullName||record.fullName);
  return{
    ...patient,
    name:resolvedName||patient.name||'',
    file:record.fileNo||patient.file||'',
    phone:record.mobile||patient.phone||'',
    nationalId:record.nationalId||patient.nationalId||'',
    phoneRelationship:record.phoneRelationship??patient.phoneRelationship??''
  };
}
function applyPatientDirectoryCorrectionLocally(existing,item){
  const record=directoryPatientFor(existing)||directoryPatientFor(item);if(!record)return false;
  const correctedName=cleanDirectoryName(item.name||record.fullName);
  Object.assign(record,{
    fullName:correctedName||record.fullName,
    authoritativeFullName:correctedName||record.authoritativeFullName||record.fullName,
    fileNo:normalizeDirectoryFile(item.file)||record.fileNo,
    mobile:normalizeDirectoryPhone(item.phone)||record.mobile,
    nationalId:normalizeDirectoryNationalId(item.nationalId)||record.nationalId,
    updatedAt:Date.now()
  });
  rebuildPatientIdentityAliasIndex();return true;
}
function applyAdminHubPatientCorrectionLocally(existing,item){
  const oldFile=normalizeDirectoryFile(existing?.file),oldNational=normalizeDirectoryNationalId(existing?.nationalId),patientId=String(existing?.id||item?.id||'');
  let changed=false;
  adminPatientHub.records=adminPatientHub.records.map(record=>{
    if(!Array.isArray(record?.patients))return record;
    let recordChanged=false;
    const nextPatients=record.patients.map(patient=>{
      const matchesId=patientId&&record.clinic?.id===ACTIVE_CLINIC_ID&&String(patient.id||'')===patientId;
      const matchesFile=oldFile&&normalizeDirectoryFile(patient.file)===oldFile;
      const matchesNational=oldNational&&normalizeDirectoryNationalId(patient.nationalId)===oldNational;
      if(!matchesId&&!matchesFile&&!matchesNational)return patient;
      changed=true;recordChanged=true;
      return{...patient,name:item.name||patient.name,file:item.file||patient.file,phone:item.phone??patient.phone,nationalId:item.nationalId??patient.nationalId,adminUpdatedAt:Number(item.adminUpdatedAt||Date.now())};
    });
    return recordChanged?{...record,patients:nextPatients}:record;
  });
  return changed;
}
async function refreshPatientIdentityDirectory(){
  patientIdentityDirectory.loading=true;
  patientIdentityDirectory.error='';
  renderPatientIdentitySearch();
  try{
    if(authUser?.role!=='admin')throw new Error('clinic-local');
    const response=await request(`${PATIENTS_API}?clinic=${encodeURIComponent('all')}`,{cache:'no-store'},30000);
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||'تعذر تحميل سجل المرضى');
    patientIdentityDirectory={
      records:data.records&&typeof data.records==='object'?data.records:{},
      revision:Number(data.revision||0),
      updatedAt:Number(data.updatedAt||0),
      loading:false,
      error:''
    };
    rebuildPatientIdentityAliasIndex();
    renderTable();
    if(VIEW_MODE==='admin')renderAdminPatientHub();
  }catch(error){
    patientIdentityDirectory.loading=false;
    if(String(error?.message)==='clinic-local'){patientIdentityDirectory={records:{},revision:0,updatedAt:0,loading:false,error:''};patientIdentityAliasIndex=new Map()}
    else patientIdentityDirectory.error=lang==='en'?'Could not load the patient identity index.':'تعذر تحميل سجل هويات المرضى. حاول مرة أخرى.';
  }
  renderPatientIdentitySearch();
}
async function openPatientIdentitySearch(){
  openModal('patientIdentitySearchModal');
  showPatientIdentitySearchView();
  closePatientDirectoryPanels();
  $('patientIdentitySearchInput').value='';
  patientIdentityDisplayLimit=120;
  clearTimeout(patientIdentityRemote.timer);patientIdentityRemote={query:'',matches:[],loading:false,error:'',timer:null,requestId:patientIdentityRemote.requestId+1};
  await refreshPatientIdentityDirectory();
  setTimeout(()=>$('patientIdentitySearchInput')?.focus(),50);
}
function patientProfileLookupFromButton(button){
  const file=String(button.dataset.identityFile||'').trim(),phone=String(button.dataset.identityPhone||'').trim(),national=String(button.dataset.identityNational||'').trim();
  if(file&&!/^0+$/.test(file.replace(/\D/g,'')))return{type:'file',value:file};
  if(national)return{type:'national',value:national};
  return null;
}
function patientScheduleRecord(value={}){
  return{
    fullName:cleanDirectoryName(value.fullName??value.name),
    fileNo:normalizeDirectoryFile(value.fileNo??value.file),
    mobile:normalizeDirectoryPhone(value.mobile??value.phone),
    nationalId:normalizeDirectoryNationalId(value.nationalId),
    clinicId:String(value.clinicId||ACTIVE_CLINIC_ID)
  };
}
function patientScheduleCompleteness(value={}){
  const patient=patientScheduleRecord(value);
  return{
    patient,
    completeName:patient.fullName.split(/\s+/).filter(Boolean).length>=2,
    completeFile:Boolean(patient.fileNo||patient.nationalId),
    completeMobile:/^05\d{8}$/.test(patient.mobile)||(!patient.mobile&&Boolean(patient.nationalId))
  };
}
function patientScheduleRecordFromButton(button){
  return patientScheduleRecord({fullName:button?.dataset.identityName,fileNo:button?.dataset.identityFile,mobile:button?.dataset.identityPhone,nationalId:button?.dataset.identityNational,clinicId:button?.dataset.identityClinic});
}
function applyPatientScheduleLanguage(){
  const copy=lang==='en'?{
    profileTitle:'Add patient to appointment list',profileHelp:'Today is selected by default; choose another date before adding.',profileButton:'📅 Add to list',title:'Add patient to appointment list',help:'The existing patient record will be reused without creating a duplicate.',date:'Date to add',notice:'The appointment form will be filled with the patient name, file, and mobile. Review the time and procedure, then save.',cancel:'Cancel',confirm:'Continue to appointment'
  }:{
    profileTitle:'إضافة المريض لقائمة المواعيد',profileHelp:'اليوم هو التاريخ الافتراضي، ويمكنك اختيار تاريخ آخر قبل الإضافة.',profileButton:'📅 إضافة للقائمة',title:'إضافة المريض لقائمة المواعيد',help:'سيتم استخدام بيانات ملف المريض نفسه دون إنشاء نسخة مكررة.',date:'تاريخ الإضافة',notice:'ستفتح بيانات الموعد مكتملة بالاسم والملف والجوال؛ راجع الوقت والإجراء ثم احفظ.',cancel:'إلغاء',confirm:'متابعة وإكمال الموعد'
  };
  setText('#patientProfileScheduleTitle',copy.profileTitle);setText('#patientProfileScheduleHelp',copy.profileHelp);setText('#patientProfileScheduleBtn',copy.profileButton);
  setText('#patientScheduleTitle',copy.title);setText('#patientScheduleHelp',copy.help);setText('#patientScheduleDateLabel',copy.date);setText('#patientScheduleNotice',copy.notice);setText('#patientScheduleCancel',copy.cancel);setText('#patientScheduleConfirm',copy.confirm);
}
function openPatientSchedule(value={}){
  if(authUser?.role!=='admin')return;
  const completeness=patientScheduleCompleteness(value),patient=completeness.patient;
  if(!completeness.completeName||!completeness.completeFile||!completeness.completeMobile){
    toast(lang==='en'?'Complete patient data first':'أكمل بيانات المريض أولًا',lang==='en'?'A full name, valid file number, and valid mobile are required before adding an appointment.':'يلزم الاسم الكامل ورقم ملف صحيح ورقم جوال صحيح قبل إضافة الموعد.');
    return;
  }
  patientScheduleDraft=patient;
  applyPatientScheduleLanguage();
  $('patientScheduleName').textContent=patient.fullName;
  $('patientScheduleIdentity').textContent=`${lang==='en'?'File':'ملف'} ${patient.fileNo} · ${patient.mobile}${patient.nationalId?` · ${lang==='en'?'ID':'هوية'} ${patient.nationalId}`:''}`;
  $('patientScheduleDate').value=today();
  $('patientScheduleDate').min='2020-01-01';
  openModal('patientScheduleModal');
}
async function confirmPatientSchedule(){
  if(!patientScheduleDraft||authUser?.role!=='admin')return;
  const targetDate=String($('patientScheduleDate').value||today());
  if(!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)){toast(lang==='en'?'Choose a valid date':'اختر تاريخًا صحيحًا','');return}
  const button=$('patientScheduleConfirm');button.disabled=true;button.textContent=lang==='en'?'Loading appointment…':'جارٍ فتح الموعد…';
  try{
    const draft=patientScheduleDraft;
    closeModal('patientScheduleModal');closeModal('patientIdentitySearchModal');
    sessionStorage.setItem('bestcare_appointment_entry_draft_v1',JSON.stringify({patient:{id:draft.id||'',name:draft.fullName,file:draft.fileNo,phone:draft.mobile,nationalId:draft.nationalId||''},date:targetDate,clinicId:ACTIVE_CLINIC_ID,at:Date.now()}));
    location.href=`./appointment-entry.html?date=${encodeURIComponent(targetDate)}&clinic=${encodeURIComponent(ACTIVE_CLINIC_ID)}`;
  }catch(error){toast(lang==='en'?'Could not prepare appointment':'تعذر تجهيز الموعد',String(error.message||error))}
  finally{button.disabled=false;button.textContent=lang==='en'?'Continue to appointment':'متابعة وإكمال الموعد'}
}
function showPatientIdentitySearchView(){
  $('patientIdentitySearchView').hidden=false;$('patientProfileView').hidden=true;
  patientProfileState={lookup:null,profile:null,loading:false,error:'',tab:'appointments'};
}
function closePatientDirectoryPanels(){
  $('patientDirectoryAddPanel').hidden=true;
  $('patientDirectoryImportPanel').hidden=true;
  $('patientDirectoryAddError').hidden=true;
  $('patientDirectoryImportError').hidden=true;
}
function openPatientDirectoryAddPanel(){
  $('patientDirectoryImportPanel').hidden=true;
  $('patientDirectoryAddPanel').hidden=false;
  $('patientDirectoryAddError').hidden=true;
  $('patientDirectoryAddForm').reset();
  setTimeout(()=>$('patientDirectoryName')?.focus(),30);
}
function openPatientDirectoryImportPicker(){
  const input=$('patientDirectoryFileInput');
  if(!input){toast('تعذر فتح الاستيراد','حدّث الصفحة ثم أعد المحاولة.');return}
  // Keep the native file chooser inside the original user gesture. Some mobile
  // browsers block it when modal rendering or asynchronous work runs first.
  input.click();
}
function patientProfilePaymentStage(item){
  if(Number(item?.paymentNotRequiredAt||0)>0)return'not_required';
  if(!item?.paymentRequired)return'';
  if(item.paymentCompletedAt)return'completed';
  if(item.paymentAcknowledgedAt)return'received';
  return'requested';
}
function patientProfileDate(value){
  if(!value)return'—';
  try{return new Date(`${value}T12:00:00`).toLocaleDateString(lang==='en'?'en-GB':'ar-SA-u-ca-gregory-nu-latn',{year:'numeric',month:'short',day:'numeric'})}catch{return value}
}
function patientProfileDateTime(value){
  const timestamp=Number(value||0);if(!timestamp)return'—';
  try{return new Date(timestamp).toLocaleString(lang==='en'?'en-GB':'ar-SA-u-ca-gregory-nu-latn',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}catch{return'—'}
}
function patientProfileEmpty(message){return`<div class="patient-profile-empty"><span aria-hidden="true">◎</span><p>${escapeHtml(message)}</p></div>`}
function renderPatientProfileTimeline(){
  const target=$('patientProfileTimeline'),profile=patientProfileState.profile;if(!target||!profile)return;
  const tab=patientProfileState.tab;
  document.querySelectorAll('[data-profile-tab]').forEach(button=>button.classList.toggle('active',button.dataset.profileTab===tab));
  if(tab==='appointments'){
    const items=profile.appointments||[];
    target.innerHTML=items.length?items.map(item=>`<article class="patient-profile-event appointment"><span class="patient-event-mark" aria-hidden="true">${escapeHtml(item.date?.slice(-2)||'—')}</span><div><small>${escapeHtml(operationClinicLabel(item.clinicId))} · ${escapeHtml(patientProfileDate(item.date))}</small><strong>${escapeHtml(procedureDisplayName(item.procedure)||(lang==='en'?'Clinic appointment':'موعد عيادة'))}</strong><p>${escapeHtml(item.start||'—')}–${escapeHtml(item.end||'—')} · ${escapeHtml(statusText(item.status)||item.statusLabel||'')}</p></div><a href="${escapeHtml(`${location.pathname}?${new URLSearchParams({view:'admin',clinic:item.clinicId||'clinic-1',date:item.date||selectedDate})}`)}">${lang==='en'?'Open appointment':'فتح الموعد'}</a></article>`).join(''):patientProfileEmpty(lang==='en'?'No appointments are linked to this identity.':'لا توجد مواعيد مرتبطة بهذه الهوية.');
    return;
  }
  if(tab==='plans'){
    const items=profile.plans||[];
    target.innerHTML=items.length?items.map(item=>`<article class="patient-profile-event plan"><span class="patient-event-mark" aria-hidden="true">▤</span><div><small>${escapeHtml(operationClinicLabel(item.clinicId))}</small><strong>${escapeHtml(item.planNo||(lang==='en'?'Treatment plan':'خطة علاجية'))}</strong><p>${escapeHtml(planStatusText(item.status))}</p></div>${item.sourcePatientId&&item.sourceDate?`<button type="button" data-profile-open-plan="${escapeHtml(item.canonical)}">${lang==='en'?'Open plan':'فتح الخطة'}</button>`:''}</article>`).join(''):patientProfileEmpty(lang==='en'?'No treatment plan is linked to this patient.':'لا توجد خطة علاجية مرتبطة بالمريض.');
    return;
  }
  if(tab==='prescriptions'){
    const items=profile.prescriptions||[];
    target.innerHTML=items.length?items.map(item=>{
      const patient=item.patient||profile.patient||{};
      const href=`./prescription.html?${new URLSearchParams({patientId:item.sourcePatientId||patient.id||'',date:item.sourceDate||selectedDate,clinic:item.clinicId||'clinic-1',view:'admin',lang,patientName:patient.name||'',file:patient.file||'',phone:patient.phone||'',nationalId:patient.nationalId||''}).toString()}`;
      return `<article class="patient-profile-event prescription"><span class="patient-event-mark" aria-hidden="true">💊</span><div><small>${escapeHtml(operationClinicLabel(item.clinicId||'clinic-1'))} · ${escapeHtml(patientProfileDateTime(item.updatedAt))}</small><strong>${escapeHtml(item.prescriptionNo||(lang==='en'?'Prescription':'وصفة علاجية'))}</strong><p>${escapeHtml(`${Number(item.medicineCount||0)} ${lang==='en'?'medicines':'علاج'} · ${lang==='en'?(item.status==='approved'?'Approved':'Saved'):(item.statusLabel||item.status||'محفوظة')}`)}</p></div><a href="${escapeHtml(href)}">${lang==='en'?'Open prescription':'فتح الوصفة'}</a></article>`;
    }).join(''):patientProfileEmpty(lang==='en'?'No prescriptions are linked to this patient.':'لا توجد وصفات علاجية مرتبطة بالمريض.');
    return;
  }
  if(tab==='payments'){
    const items=(profile.appointments||[]).filter(item=>item.paymentRequired||Number(item.paymentNotRequiredAt||0)>0);
    const labels=lang==='en'?{requested:'Awaiting administration receipt',received:'Awaiting payment completion',completed:'Payment completed',not_required:'Doctor confirmed no payment required'}:{requested:'بانتظار استلام الإدارة',received:'بانتظار تنفيذ الدفع',completed:'تم تنفيذ الدفع',not_required:'أكد الطبيب عدم وجود دفعة مطلوبة'};
    target.innerHTML=items.length?items.map(item=>{const stage=patientProfilePaymentStage(item),action=stage==='not_required'?(lang==='en'?'No payment required':'لا توجد دفعة مطلوبة'):item.paymentItems?.length?paymentItemsSummary(item.paymentItems,item.paymentDiscount,item.paymentNote):item.paymentAction||(lang==='en'?'Payment order':'أمر دفع');return`<article class="patient-profile-event payment ${stage}"><span class="patient-event-mark" aria-hidden="true">﷼</span><div><small>${escapeHtml(operationClinicLabel(item.clinicId))} · ${escapeHtml(patientProfileDate(item.date))}</small><strong>${escapeHtml(action)}</strong><p>${escapeHtml(labels[stage]||'')}</p></div><span class="patient-profile-status">${escapeHtml(labels[stage]||'')}</span></article>`}).join(''):patientProfileEmpty(lang==='en'?'No payment orders are recorded for this patient.':'لا توجد أوامر دفع مسجلة للمريض.');
    return;
  }
  if(tab==='communications'){
    const items=profile.communications?.events||[];
    const labels=lang==='en'?{plan_whatsapp:'Treatment plan sent via WhatsApp',review_whatsapp:'Review request sent via WhatsApp'}:{plan_whatsapp:'إرسال خطة علاجية عبر واتساب',review_whatsapp:'إرسال طلب تقييم عبر واتساب'};
    target.innerHTML=items.length?items.map(item=>`<article class="patient-profile-event communication ${escapeHtml(item.kind||'')}"><span class="patient-event-mark" aria-hidden="true">${item.kind==='review_whatsapp'?'★':'▤'}</span><div><small>${escapeHtml(operationClinicLabel(item.clinicId||'clinic-1'))} · ${escapeHtml(patientProfileDateTime(item.at))}</small><strong>${escapeHtml(labels[item.kind]||(lang==='en'?'Patient communication':'تواصل مع المريض'))}</strong><p>${item.planNo?`${escapeHtml(item.planNo)} · `:''}${escapeHtml(item.actor||(lang==='en'?'System user':'مستخدم النظام'))}</p></div><span class="patient-profile-status">${item.kind==='review_whatsapp'?(lang==='en'?'Review':'تقييم'):(lang==='en'?'Plan':'خطة')}</span></article>`).join(''):patientProfileEmpty(lang==='en'?'No WhatsApp sharing has been recorded for this patient.':'لم تسجل مشاركات واتساب لهذا المريض بعد.');
    return;
  }
  const items=profile.labs||[];
  target.innerHTML=items.length?items.map(item=>`<article class="patient-profile-event lab"><span class="patient-event-mark" aria-hidden="true">🦷</span><div><small>${escapeHtml(operationClinicLabel(item.clinicId))} · ${escapeHtml(item.labName==='other'?(item.customLabName||(lang==='en'?'Other laboratory':'معمل آخر')):(item.labName||(lang==='en'?'Laboratory':'المعمل')))}</small><strong>${escapeHtml((item.items||[]).map(entry=>`${procedureDisplayName(entry.name,entry.code)} ×${entry.quantity}`).join(lang==='en'?', ':'، ')||(lang==='en'?'Laboratory case':'حالة معمل'))}</strong><p>${escapeHtml(labStatusText(item.status))}</p></div><a href="./lab.html?${new URLSearchParams({clinic:item.clinicId||'clinic-1',patient:profile.patient.file||profile.patient.phone||profile.patient.name,lang}).toString()}">${lang==='en'?'Open case':'فتح الحالة'}</a></article>`).join(''):patientProfileEmpty(lang==='en'?'No laboratory cases are linked to this patient.':'لا توجد حالات معمل مرتبطة بالمريض.');
}
function renderPatientProfile(){
  const loading=$('patientProfileLoading'),content=$('patientProfileContent'),error=$('patientProfileError');
  loading.hidden=!patientProfileState.loading;content.hidden=patientProfileState.loading||!patientProfileState.profile;error.hidden=!patientProfileState.error;error.textContent=patientProfileState.error;
  const profile=patientProfileState.profile;if(!profile)return;
  const patient=profile.patient||{},clinicId=profile.appointments?.[0]?.clinicId||profile.plans?.[0]?.clinicId||profile.labs?.[0]?.clinicId||ACTIVE_CLINIC_ID;
  $('patientProfileName').textContent=patient.name||(lang==='en'?'Unnamed patient':'مريض بدون اسم');
  $('patientProfileIdentity').textContent=`${lang==='en'?'File':'ملف'} ${patient.file||'—'} · ${patient.phone||(lang==='en'?'No mobile':'لا يوجد جوال')}${patient.nationalId?` · ${lang==='en'?'ID':'هوية'} ${patient.nationalId}`:''}`;
  $('patientProfileClinic').textContent=operationClinicLabel(clinicId);
  $('patientProfileNameInput').value=patient.name||'';$('patientProfileFileInput').value=patient.file||'';$('patientProfilePhoneInput').value=patient.phone||'';$('patientProfileNationalInput').value=patient.nationalId||'';
  $('patientProfileNotesInput').value=profile.directory?.adminNotes||'';$('patientProfileNotesReviewed').checked=Boolean(profile.directory?.notesReviewedAt)&&!profile.directory?.reviewRequired;
  const editable=authUser?.role==='admin';
  $('patientProfileForm').classList.toggle('read-only',!editable);$('patientProfileForm').querySelectorAll('input,textarea,button').forEach(control=>control.disabled=!editable);
  $('patientProfileSave').textContent=editable?(lang==='en'?'Save and update linked records':'حفظ وتحديث السجلات المرتبطة'):(lang==='en'?'Editing is available on the administration page':'التعديل متاح لصفحة الإدارة');
  const schedule=patientScheduleCompleteness(patient),scheduleAction=document.querySelector('.patient-profile-schedule-action');
  applyPatientScheduleLanguage();
  if(scheduleAction){scheduleAction.hidden=!editable;scheduleAction.classList.toggle('is-incomplete',!schedule.completeName||!schedule.completeFile||!schedule.completeMobile)}
  $('patientProfileScheduleBtn').disabled=!editable||!schedule.completeName||!schedule.completeFile||!schedule.completeMobile;
  if(editable&&$('patientProfileScheduleBtn').disabled)$('patientProfileScheduleHelp').textContent=lang==='en'?'Complete the full name, file number, and mobile, then save the record first.':'أكمل الاسم الكامل ورقم الملف والجوال واحفظ الملف أولًا.';
  const communication=profile.communications||{};
  $('patientProfileAppointmentCount').textContent=String(profile.summary?.appointments||0);$('patientProfilePlanCount').textContent=String(profile.summary?.plans||0);$('patientProfilePrescriptionCount').textContent=String(profile.summary?.prescriptions||0);$('patientProfilePaymentCount').textContent=String((profile.appointments||[]).filter(item=>item.paymentRequired).length);$('patientProfileLabCount').textContent=String(profile.summary?.labs||0);$('patientProfileCommunicationCount').textContent=String(Number(communication.planWhatsappCount||0)+Number(communication.reviewWhatsappCount||0));
  $('patientProfilePlanWhatsappCount').textContent=String(communication.planWhatsappCount||0);$('patientProfileReviewWhatsappCount').textContent=String(communication.reviewWhatsappCount||0);
  $('patientProfileLastPlanWhatsapp').textContent=communication.lastPlanWhatsappAt?`${lang==='en'?'Last sent':'آخر إرسال'}: ${patientProfileDateTime(communication.lastPlanWhatsappAt)}`:(lang==='en'?'No plan has been sent yet':'لم ترسل خطة بعد');
  $('patientProfileLastReviewWhatsapp').textContent=communication.lastReviewWhatsappAt?`${lang==='en'?'Last sent':'آخر إرسال'}: ${patientProfileDateTime(communication.lastReviewWhatsappAt)}`:(lang==='en'?'No review request has been sent yet':'لم يرسل طلب تقييم بعد');
  renderPatientProfileTimeline();
}
async function loadPatientProfile(lookup,{tab='appointments'}={}){
  patientProfileState={lookup,profile:null,loading:true,error:'',tab};$('patientIdentitySearchView').hidden=true;$('patientProfileView').hidden=false;renderPatientProfile();
  try{
    const scope=authUser?.role==='admin'?'all':ACTIVE_CLINIC_ID;
    const response=await request(`${PATIENT_PROFILE_API}?${new URLSearchParams({type:lookup.type,value:lookup.value,clinic:scope})}`,{cache:'no-store'},30000),data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||'تعذر تحميل ملف المريض');
    patientProfileState.profile=data;patientProfileState.loading=false;renderPatientProfile();
  }catch(error){patientProfileState.loading=false;patientProfileState.error=String(error.message||error);renderPatientProfile()}
}
function openPatientIdentityResult(button){const lookup=patientProfileLookupFromButton(button);if(lookup)loadPatientProfile(lookup)}
function openPatientProfilePlan(canonical){
  const record=(patientProfileState.profile?.plans||[]).find(item=>item.canonical===canonical);if(!record?.sourcePatientId||!record?.sourceDate)return;
  try{cacheTreatmentSource(record.sourcePatientId,{id:record.sourcePatientId,name:record.fullName||patientProfileState.profile?.patient?.name||'',file:record.fileNo||patientProfileState.profile?.patient?.file||'',phone:record.mobile||patientProfileState.profile?.patient?.phone||'',nationalId:record.nationalId||patientProfileState.profile?.patient?.nationalId||'',date:record.sourceDate,start:'',view:'admin',returnUrl:location.href})}catch{}
  location.href=`./treatment-plan.html?${new URLSearchParams({patientId:record.sourcePatientId,date:record.sourceDate,planNo:record.planNo||'',clinic:record.clinicId||'clinic-1',view:'admin',lang})}`;
}
async function savePatientProfile(event){
  event.preventDefault();if(!patientProfileState.lookup||patientProfileState.loading||authUser?.role!=='admin')return;
  const patient={name:$('patientProfileNameInput').value.trim(),file:$('patientProfileFileInput').value.trim(),phone:$('patientProfilePhoneInput').value.trim(),nationalId:$('patientProfileNationalInput').value.trim(),adminNotes:$('patientProfileNotesInput').value.trim(),notesReviewed:$('patientProfileNotesReviewed').checked};
  if(!patient.name||(!normalizedPlanFile(patient.file)&&!patient.nationalId)||(!patient.phone&&!patient.nationalId)){toast(lang==='en'?'Incomplete patient details':'بيانات المريض ناقصة',lang==='en'?'Enter the name and file number with a mobile number, or the name and national ID.':'أدخل الاسم والملف مع الجوال، أو الاسم والهوية.');return}
  if(patient.nationalId&&!/^\d{10}$/.test(patient.nationalId)){toast(lang==='en'?'Invalid national ID':'رقم الهوية غير صحيح',lang==='en'?'The national ID must contain 10 digits.':'يجب أن يتكون رقم الهوية من 10 أرقام.');return}
  const button=$('patientProfileSave');button.disabled=true;button.textContent=lang==='en'?'Updating linked records…':'جارٍ تحديث السجلات…';
  try{
    const response=await request(PATIENT_PROFILE_API,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({lookup:patientProfileState.lookup,clinic:'all',patient})},45000),data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||(lang==='en'?'Could not save patient details.':'تعذر حفظ بيانات المريض'));
    patients=patients.map(item=>{
      const file=normalizeDirectoryFile(item.file),national=normalizeDirectoryNationalId(item.nationalId);
      const matches=patientProfileState.lookup.type==='file'?file===normalizeDirectoryFile(patientProfileState.lookup.value):national===normalizeDirectoryNationalId(patientProfileState.lookup.value);
      return matches?{...item,name:patient.name,file:normalizeDirectoryFile(patient.file)||item.file,phone:normalizeDirectoryPhone(patient.phone)||'',nationalId:normalizeDirectoryNationalId(patient.nationalId)||'',adminUpdatedAt:Date.now()}:item;
    });
    applyAdminHubPatientCorrectionLocally({file:patientProfileState.lookup.type==='file'?patientProfileState.lookup.value:'',nationalId:patientProfileState.lookup.type==='national'?patientProfileState.lookup.value:''},patient);
    render();
    patientSummaryCache.clear();patientSummaryOpen=null;
    const updated=data.updated||{};toast(lang==='en'?'Patient record updated':'تم تحديث ملف المريض',lang==='en'?`Appointments ${updated.appointments||0} · Plans ${updated.plans||0} · Laboratory ${updated.labs||0}`:`المواعيد ${updated.appointments||0} · الخطط ${updated.plans||0} · المعمل ${updated.labs||0}`);
    patientIdentityDirectory={records:{},revision:0,updatedAt:0,loading:false,error:''};patientIdentityAliasIndex=new Map();adminPatientHub.updatedAt=0;treatmentPlanRegistry.lastFetchedAt=0;
    const nextLookup=patient.file?{type:'file',value:patient.file}:{type:'national',value:patient.nationalId};
    await Promise.all([loadPatientProfile(nextLookup),refreshPatientIdentityDirectory(),pullState(true)]);refreshAdminPatientHub(true);refreshTreatmentPlanRegistry(true);
  }catch(error){toast(lang==='en'?'Could not update patient record':'تعذر تحديث ملف المريض',String(error.message||error));button.disabled=false;button.textContent=lang==='en'?'Save and update linked records':'حفظ وتحديث السجلات المرتبطة'}
}
function patientStatusOptionsMarkup(patient){
  const requested=Number(patient?.earliestAppointmentRequestedAt||0)>0;
  const actionLabel=lang==='en'
    ?(requested?'⚡ Earliest appointment requested':'⚡ Earliest appointment')
    :(requested?'⚡ تم طلب أقرب موعد':'⚡ أقرب موعد');
  return Object.keys(STATUS).map(key=>{
    const statusOption=`<option value="${key}" ${patient.status===key?'selected':''}>${escapeHtml(statusText(key))}</option>`;
    if(key!=='done'||VIEW_MODE!=='clinic')return statusOption;
    return `${statusOption}<option value="${EARLIEST_APPOINTMENT_ACTION}" ${patient.status==='done'&&!requested?'':'disabled'}>${escapeHtml(actionLabel)}</option>`;
  }).join('');
}
function earliestAppointmentBadgeMarkup(patient){
  if(!Number(patient?.earliestAppointmentRequestedAt||0))return'';
  const label=lang==='en'?'Administration is following up for an earlier appointment':'طلب الطبيب التواصل عاجلًا لتقديم أقرب موعد';
  if(VIEW_MODE==='clinic')return`<span class="earliest-appointment-badge clinic-compact-badge" role="img" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}"><span aria-hidden="true">⚡</span></span>`;
  return `<span class="earliest-appointment-badge" title="${escapeHtml(label)}">⚡ ${lang==='en'?'Earliest appointment requested':'أقرب موعد مطلوب'}</span>`;
}
function earliestAppointmentActionMarkup(patient,displayStatus){
  if(VIEW_MODE!=='clinic'||displayStatus!=='done')return'';
  const requested=Number(patient?.earliestAppointmentRequestedAt||0)>0;
  const label=lang==='en'
    ?(requested?'Urgent appointment requested':'Needs urgent appointment')
    :(requested?'تم طلب موعد عاجل':'يحتاج موعدًا عاجلًا');
  return clinicIconAction('⚡',label,`data-earliest-id="${escapeHtml(patient.id)}"${requested?' disabled':''}`,`clinic-row-action earliest${requested?' is-requested':''}`);
}
async function requestEarliestAppointment(patientId,select){
  const patient=patientById(patientId);
  if(!patient||patient.status!=='done'){
    toast(lang==='en'?'Complete treatment first':'أكمل علاج المريض أولًا',lang==='en'?'The earliest-appointment action becomes available after completion.':'يتفعّل خيار أقرب موعد بعد وضع الحالة «مكتمل».');
    renderTable();return false;
  }
  if(Number(patient.earliestAppointmentRequestedAt||0)>0){
    toast(lang==='en'?'Request already sent':'الطلب مسجل مسبقًا',lang==='en'?'Administration can follow it from the appointment center.':'يمكن للإدارة متابعته من مركز المواعيد.');
    renderTable();return true;
  }
  if(select)select.disabled=true;
  const identity=patientWithDirectoryIdentity(patient);
  try{
    const response=await request('/api/appointment-requests',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({
      source:'doctor_earliest',patientId:String(patient.id||''),name:String(identity.name||patient.name||''),file:String(identity.file||patient.file||''),phone:String(identity.phone||patient.phone||''),identity:String(identity.nationalId||patient.nationalId||''),clinicId:ACTIVE_CLINIC_ID,doctorName:String(currentClinic.doctorName||''),sourceDate:selectedDate,priority:'urgent',note:'يرجى التواصل مع المريض عاجلًا لتقديم أقرب موعد متاح.',idempotencyKey:`earliest:${ACTIVE_CLINIC_ID}:${selectedDate}:${patient.id}`
    })},20000);
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||'Could not create request');
    mutate(()=>{
      const current=patientById(patientId);if(!current)return;
      current.earliestAppointmentRequestId=String(data.requestId||data.request?.id||'');
      current.earliestAppointmentRequestedAt=Number(data.request?.createdAt||Date.now());
      current.earliestAppointmentRequestedBy=String(currentClinic.doctorName||authUser?.displayName||authUser?.username||'الطبيب');
      current.adminUpdatedAt=Date.now();
    });
    if(sync.dirty)await pushState();
    appointmentRequestChannel?.postMessage({type:'updated',id:data.requestId});
    toast(lang==='en'?'Urgent request sent ⚡':'تم إرسال طلب أقرب موعد ⚡',lang==='en'?'Administration was notified and the patient was added to the urgent follow-up list.':'ظهر المريض الآن في قائمة المتابعة العاجلة لدى الإدارة.');
    return true;
  }catch(error){
    console.error('Earliest appointment request failed',error);
    toast(lang==='en'?'Could not send the request':'تعذر إرسال طلب أقرب موعد',lang==='en'?'Check the connection and try again.':'تحقق من الاتصال ثم أعد المحاولة.');
    renderTable();return false;
  }finally{
    if(select?.isConnected){select.disabled=false;select.blur()}
    renderTable();
  }
}
function patientSummaryScope(){return`${ACTIVE_CLINIC_ID}|${selectedDate}`}
function fitPatientSummaryPanel(){
  const panel=$('patientSummaryPanel');if(!panel)return;
  panel.style.maxInlineSize=`${Math.max(0,(els.patientRows.closest('.table-wrap')?.clientWidth||innerWidth)-20)}px`;
}
function patientSummaryButtonMarkup(patient){
  if(VIEW_MODE!=='admin'||authUser?.role!=='admin')return'';
  const open=patientSummaryOpen?.id===String(patient.id)&&patientSummaryOpen.scope===patientSummaryScope();
  return`<button class="patient-summary-toggle" type="button" data-summary-toggle="${escapeHtml(patient.id)}" aria-expanded="${open}" aria-controls="patientSummaryPanel"><span aria-hidden="true">⌄</span>${lang==='en'?'More details':'تفاصيل أكثر'}</button>`;
}
function renderPatientSummaryPanel(){
  const panel=$('patientSummaryPanel'),state=patientSummaryOpen;if(!panel||!state||VIEW_MODE!=='admin'||authUser?.role!=='admin')return;
  fitPatientSummaryPanel();
  const patient=patientById(state.id);if(!patient)return;
  const identity=patientWithDirectoryIdentity(patient),entry=patientSummaryCache.peek(state.key);
  if(!state.lookup){
    panel.innerHTML=`<div class="patient-summary-state" role="status"><span>${lang==='en'?'Update the file number or national ID to link the patient history safely.':'أكمل رقم الملف أو الهوية لربط سجل المريض بأمان.'}</span><button type="button" data-edit-id="${escapeHtml(state.id)}">${lang==='en'?'Edit patient':'تصحيح بيانات المريض'}</button><button type="button" data-summary-toggle="${escapeHtml(state.id)}">${lang==='en'?'Close':'إغلاق'}</button></div>`;return;
  }
  const loading=Boolean(entry?.pending),failed=Boolean(entry?.error);
  panel.setAttribute('aria-busy',String(loading));
  if(entry?.data){
    // Overlay this appointment from the existing synchronized list; never write
    // the fetched history into the day state, or replace other historical visits.
    const profile={...entry.data,appointments:(entry.data.appointments||[]).map(item=>
      item.date===selectedDate&&item.clinicId===ACTIVE_CLINIC_ID&&String(item.id)===state.id?{...item,...patient,date:item.date,clinicId:item.clinicId}:item)};
    panel.innerHTML=window.BestCarePatientSummary.render(profile,{lang,patientId:state.id,patientName:identity.name,date:selectedDate,clinicId:ACTIVE_CLINIC_ID,planStatus:planStatusText,labStatus:labStatusText});
    const stale=state.revision!==sync.revision||state.directoryRevision!==patientIdentityDirectory.revision;
    const updated=new Date(entry.at).toLocaleTimeString(lang==='en'?'en-GB':'ar-SA',{hour:'2-digit',minute:'2-digit'});
    const notice=document.createElement('p');notice.className='patient-summary-muted';notice.setAttribute('role','status');
    notice.textContent=failed?(lang==='en'?'Refresh failed. Showing the last loaded summary; retry when connected.':'تعذر التحديث. يُعرض آخر ملخص محمّل؛ أعد المحاولة عند الاتصال.'):
      loading?(lang==='en'?'Refreshing summary…':'جارٍ تحديث الملخص…'):
      stale?(lang==='en'?'New list data received. Refresh to reload the full history.':'وصل تحديث للقائمة. اضغط تحديث لإعادة تحميل السجل الكامل.'):
      `${lang==='en'?'Loaded at':'تم التحميل الساعة'} ${updated}`;
    panel.prepend(notice);
    panel.querySelectorAll('[data-summary-refresh]').forEach(button=>button.disabled=loading);
    return;
  }
  panel.innerHTML=`<div class="patient-summary-state" role="${failed?'alert':'status'}"><span>${failed?(lang==='en'?'Could not load the history. This does not mean the patient has no records.':'تعذر تحميل السجل. لا يعني ذلك عدم وجود بيانات للمريض.'):(lang==='en'?'Loading the patient summary…':'جارٍ تحميل ملخص المريض…')}</span>${failed?`<button type="button" data-summary-refresh="${escapeHtml(state.id)}">${lang==='en'?'Retry':'إعادة المحاولة'}</button>`:''}<button type="button" data-summary-toggle="${escapeHtml(state.id)}">${lang==='en'?'Close':'إغلاق'}</button></div>`;
}
async function loadPatientSummary({force=false}={}){
  const state=patientSummaryOpen;if(!state?.lookup||!authReady||authUser?.role!=='admin')return;
  const user=authUser;
  const pending=patientSummaryCache.load(state.key,()=>patientSummaryRequest=patientSummaryRequest.catch(()=>{}).then(async()=>{
    if(!authReady||authUser!==user||patientSummaryOpen?.key!==state.key)throw new Error('summary-superseded');
    const response=await request(`${PATIENT_PROFILE_API}?${new URLSearchParams({...state.lookup,clinic:'all',summary:'1'})}`,{cache:'no-store'},45000);
    if(response.status===401){lockApp();throw new Error('summary-session-expired')}
    if(!response.ok)throw new Error('summary-unavailable');
    const profile=await response.json();if(!profile?.found||!profile?.patient)throw new Error('summary-unavailable');
    return profile;
  }),{force});
  renderPatientSummaryPanel();
  try{await pending;if(patientSummaryOpen===state){state.revision=sync.revision;state.directoryRevision=patientIdentityDirectory.revision;}}
  catch{/* Keep the failure visible without logging patient identifiers. */}
  if(patientSummaryOpen===state)renderPatientSummaryPanel();
}
function togglePatientSummary(id){
  if(VIEW_MODE!=='admin'||authUser?.role!=='admin')return;
  if(patientSummaryOpen?.id===String(id)){patientSummaryOpen=null;renderTable();els.patientRows.querySelector(`[data-summary-toggle="${CSS.escape(String(id))}"]`)?.focus();return;}
  const patient=patientById(id);if(!patient)return;
  const lookup=window.BestCarePatientSummary.lookup(patient);
  patientSummaryOpen={id:String(id),lookup,scope:patientSummaryScope(),key:lookup?`${lookup.type}|${lookup.value}`:'',revision:sync.revision,directoryRevision:patientIdentityDirectory.revision};
  renderTable();loadPatientSummary();
  els.patientRows.querySelector(`[data-summary-toggle="${CSS.escape(String(id))}"]`)?.focus();
}
function patientStatusWatermarkMarkup(status){
  if(VIEW_MODE!=='admin')return '';
  const labels={done:['مكتمل','Completed'],arrived:['وصل','Arrived'],early_arrival:['وصل مبكرًا','Arrived early'],late:['متأخر','Late'],cancel:['ملغي موعده','Cancelled']};
  const label=labels[status];
  return label?`<span class="patient-status-watermark watermark-${escapeHtml(status)}" lang="${lang==='en'?'en':'ar'}" dir="${lang==='en'?'ltr':'rtl'}" aria-hidden="true">${escapeHtml(label[lang==='en'?1:0])}</span>`:'';
}
function renderTable(){
  const activeStatusSelect=document.activeElement?.matches?.('.status-select,.plan-status-select,.lab-status-inline-select');
  if(activeStatusSelect)return;
  if(patientSummaryOpen&&(patientSummaryOpen.scope!==patientSummaryScope()||!patientById(patientSummaryOpen.id))){patientSummaryOpen=null;patientSummaryCache.clear();}

  const q=els.search.value.trim();
  const filter=els.filter.value;
  const queueClock=VIEW_MODE==='admin'?adminQueueEngine()?.riyadhClock?.():null;
  const visible=patients
    .filter(p=>patientMatchesSearch(p,q)&&(!filter||derivedStatus(p)===filter))
    .sort((a,b)=>{
      if(VIEW_MODE==='admin'){
        const queueDifference=adminQueueEngine()?.compare(
          {patient:a,status:derivedStatus(a)},
          {patient:b,status:derivedStatus(b)},
          {date:selectedDate,clock:queueClock}
        )||0;
        if(queueDifference)return queueDifference;
      }
      return String(a.start||'').localeCompare(String(b.start||''));
    });

  let previousAdminGroup='';
  let patientRowsMarkup=visible.length
    ? visible.map((p,i)=>{const displayStatus=derivedStatus(p),displayPatient=patientWithDirectoryIdentity(p),recentlyAdded=Number(p.addedAt||0)>0&&Date.now()-Number(p.addedAt)<2*60*60*1000,queueGroup=VIEW_MODE==='admin'?adminQueueGroup(p):'',queueTiming=VIEW_MODE==='admin'?adminQueueTiming(p,queueClock):null;let groupHeading='';if(VIEW_MODE==='admin'&&queueGroup!==previousAdminGroup){previousAdminGroup=queueGroup;groupHeading=`<tr class="admin-table-group-divider ${queueGroup}"><td colspan="8"><span><strong>${queueGroup==='completed'?(lang==='en'?'Completed':'تم إنجازه'):(lang==='en'?'Waiting and in progress':'في الانتظار والمتابعة')}</strong><small>${queueGroup==='completed'?(lang==='en'?'Completed patients':'المرضى المنجزون'):(lang==='en'?'Due appointments are shown first':'من حان موعده يظهر أولًا')}</small></span></td></tr>`;}return`${groupHeading}<tr class="row-status-${escapeHtml(displayStatus)}${['cancel','left'].includes(displayStatus)?' cancelled':''}${VIEW_MODE==='admin'&&queueTiming?` admin-queue-row queue-state-${escapeHtml(queueTiming.state)}`:''}">
        <td>${patientStatusWatermarkMarkup(displayStatus)}<span class="patient-row-index">${i+1}</span></td>
        <td><span class="patient-name-stack">${visitTimerMarkup(p)}${recentlyAdded?`<small class="patient-new-badge" title="${lang==='en'?'Added to today’s list recently':'مضاف حديثًا'}">NEW · ${lang==='en'?'ADDED':'مضاف'}</small>`:''}${VIEW_MODE==='admin'&&authUser?.role==='admin'?`<button type="button" class="patient-summary-name" data-summary-toggle="${escapeHtml(p.id)}" aria-expanded="${patientSummaryOpen?.id===String(p.id)}" aria-controls="patientSummaryPanel">${escapeHtml(String(displayPatient.name||'').trim()||'—')}</button>`:`<strong>${escapeHtml(VIEW_MODE==='admin'?(String(displayPatient.name||'').trim()||'—'):firstName(displayPatient.name))}</strong>`}${p.dailyNote?`<small class="daily-patient-note" title="${escapeHtml(p.dailyNote)}"><span aria-hidden="true">📝</span>${escapeHtml(p.dailyNote)}</small>`:''}</span>${earliestAppointmentBadgeMarkup(p)}${patientSummaryButtonMarkup(p)}${dailyQuickActionsVisible()&&VIEW_MODE==='clinic'?clinicIconAction('💊',lang==='en'?'Open prescriptions':'فتح وصفات المريض',`data-prescription-id="${escapeHtml(p.id)}"`,'clinic-row-action prescription'):''}${treatmentPlanStatusControlMarkup(p)}${treatmentPlanComplianceBadgeMarkup(p)}${paymentBadgeMarkup(p)}${rootCanalAftercareButtonMarkup(p)}${paymentMissingBadgeMarkup(p)}${planNeededBadgeMarkup(p)}${patientNeedsLabCase(p)?`<span class="lab-required-badge"><span aria-hidden="true">!</span>${lang==='en'?'Laboratory case required':'يلزم إضافة حالة معمل'}</span>`:''}${labCaseBadgeMarkup(p)}</td>
        <td>${escapeHtml(displayPatient.file)}${isZeroFileNumber(displayPatient.file)?`<span class="file-zero-warning">⚠ ${lang==='en'?'Update on arrival':'تحديثه عند الوصول'}</span>`:''}</td>
        <td>${escapeHtml(p.start)}${VIEW_MODE==='admin'?`<span class="admin-table-timing">${escapeHtml(adminQueueTimingCopy(p,queueTiming))}</span>`:''}</td>
        <td>${escapeHtml(p.end)}</td>
        <td>${escapeHtml(procedureDisplayName(p.procedure)||'—')}</td>
        <td>
          <select class="status-select status-select-${escapeHtml(displayStatus)}" data-status-id="${escapeHtml(p.id)}" aria-label="${escapeHtml(`${lang==='en'?'Patient status':'حالة المريض'}: ${VIEW_MODE==='admin'?(String(displayPatient.name||'').trim()||'—'):firstName(displayPatient.name)}`)}">
            ${patientStatusOptionsMarkup(p)}
          </select>
        </td>
        <td class="hide-screen">
          <div class="row-actions">
            ${displayStatus==='done'?`<button class="mini review-row-btn" type="button" data-review-id="${escapeHtml(p.id)}" title="${lang==='en'?'Request a Google review via WhatsApp':'طلب تقييم Google عبر واتساب'}"><span class="whatsapp-gold-mark" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.149-.67.149-.198.297-.767.967-.94 1.166-.174.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.174-.297-.018-.458.13-.606.134-.133.298-.347.446-.521.149-.173.198-.297.298-.495.099-.198.05-.372-.025-.521-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.009-.371-.011-.57-.011-.198 0-.52.074-.792.372-.273.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.095 3.2 5.076 4.487.709.306 1.262.489 1.693.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.29.173-1.414-.074-.124-.272-.198-.57-.347M12.004 21.5h-.004a9.45 9.45 0 0 1-4.817-1.318l-.345-.205-3.582.94.956-3.493-.224-.358A9.44 9.44 0 0 1 2.54 12.03C2.542 6.806 6.795 2.55 12.01 2.55a9.39 9.39 0 0 1 6.709 2.785 9.42 9.42 0 0 1 2.773 6.711c-.002 5.224-4.255 9.474-9.488 9.474m8.064-17.544A11.32 11.32 0 0 0 12.01.615C5.732.615.62 5.724.618 12.03c0 2.012.525 3.974 1.521 5.704L.522 23.64l6.043-1.585a11.4 11.4 0 0 0 5.435 1.383h.005c6.279 0 11.393-5.11 11.395-11.392a11.32 11.32 0 0 0-3.332-8.09"/></svg></span><b>${lang==='en'?'Request review':'طلب تقييم'}</b>${Number(p.reviewRequestCount||0)>0?`<span class="review-request-count" aria-label="${lang==='en'?`${Number(p.reviewRequestCount)} requests sent`:`أرسل ${Number(p.reviewRequestCount)} مرات`}">×${Number(p.reviewRequestCount)}</span>`:''}<i class="review-star star-one" aria-hidden="true">★</i><i class="review-star star-two" aria-hidden="true">✦</i><i class="review-star star-three" aria-hidden="true">★</i></button>`:''}
            ${VIEW_MODE==='clinic'?clinicIconAction('🦷',patientNeedsLabCase(p)?(lang==='en'?'Required: add crown laboratory case':'مطلوب: إضافة حالة التاج للمعمل'):(lang==='en'?'Add dental lab case':'إضافة حالة معمل للمريض'),`data-lab-entry-id="${escapeHtml(p.id)}"`,`clinic-row-action lab${patientNeedsLabCase(p)?' lab-needed':''}`): `<button class="mini lab-entry-btn${patientNeedsLabCase(p)?' lab-needed':''}" type="button" data-lab-entry-id="${escapeHtml(p.id)}" title="${patientNeedsLabCase(p)?(lang==='en'?'Required: add crown laboratory case':'مطلوب: إضافة حالة التاج للمعمل'):(lang==='en'?'Add dental lab case':'إضافة حالة معمل للمريض')}"><span class="lab-entry-icon" aria-hidden="true"><span class="lab-entry-tooth">🦷</span><span class="lab-entry-brush">🪥</span></span><span class="lab-entry-label">${lang==='en'?'Dental lab':'معمل'}</span></button>`}
            ${VIEW_MODE==='clinic'?clinicIconAction('📋',treatmentPlanButtonText(p),`data-plan-id="${escapeHtml(p.id)}"`,'clinic-row-action plan'): `<button class="mini plan-row-btn" type="button" data-plan-id="${escapeHtml(p.id)}">${escapeHtml(treatmentPlanButtonText(p))}</button>`}
             ${earliestAppointmentActionMarkup(p,displayStatus)}
             ${VIEW_MODE==='clinic'&&displayStatus==='done'?clinicIconAction('💳',lang==='en'?'Post-treatment actions':'إجراء دفع أو خطة',`data-completion-id="${escapeHtml(p.id)}"`,'clinic-row-action payment'):''}
             ${VIEW_MODE==='admin'&&paymentMissingAfterCompletion(p)?`<button class="mini payment-missing-action" type="button" data-payment-missing-id="${escapeHtml(p.id)}">${lang==='en'?'Complete remaining payment':'استكمال دفع المتبقي'}</button>`:''}
            ${VIEW_MODE==='clinic'?clinicIconAction('📝',lang==='en'?'Add today’s note':'إضافة ملاحظة اليوم',`data-daily-note-id="${escapeHtml(p.id)}"`,'clinic-row-action note'):`<button type="button" class="mini quick-plan-patient-action" data-quick-plan-id="${escapeHtml(p.id)}" title="${escapeHtml(lang==='en'?'Open Quick Plan with this patient’s details':'فتح الخطة السريعة ببيانات هذا المريض')}"><span aria-hidden="true">⚡</span>${lang==='en'?'Quick plan':'الخطة السريعة'}</button>`}
            <button type="button" class="mini" data-edit-id="${escapeHtml(p.id)}">${escapeHtml(tr('edit'))}</button>
            <button type="button" class="mini danger" data-delete-id="${escapeHtml(p.id)}">${escapeHtml(tr('delete'))}</button>
          </div>
        </td>
      </tr>${VIEW_MODE==='admin'&&patientSummaryOpen?.id===String(p.id)?`<tr class="patient-summary-row"><td colspan="8"><section class="patient-summary" id="patientSummaryPanel" aria-label="${lang==='en'?'Patient summary':'ملخص المريض'}"></section></td></tr>`:''}`}).join('')
    : `<tr><td colspan="8" class="empty">${escapeHtml(tr('noAppointments'))}</td></tr>`;
  if(VIEW_MODE==='admin'&&visible.length){
    const hasWaiting=visible.some(patient=>adminQueueGroup(patient)==='waiting');
    const hasCompleted=visible.some(patient=>adminQueueGroup(patient)==='completed');
    const emptySection=(group)=>`<tr class="admin-table-group-divider ${group}"><td colspan="8"><span><strong>${group==='completed'?(lang==='en'?'Completed':'تم إنجازه'):(lang==='en'?'Waiting and in progress':'في الانتظار والمتابعة')}</strong><small>${group==='completed'?(lang==='en'?'No completed patients yet':'لا يوجد مرضى منجزون حتى الآن'):(lang==='en'?'No patients are waiting right now':'لا يوجد مرضى في الانتظار حاليًا')}</small></span></td></tr>`;
    if(!hasWaiting)patientRowsMarkup=emptySection('waiting')+patientRowsMarkup;
    if(!hasCompleted)patientRowsMarkup+=emptySection('completed');
  }
  els.patientRows.innerHTML=patientRowsMarkup;
  els.patientRows.querySelectorAll('.patient-name-stack').forEach(stack=>{const button=stack.closest('td')?.querySelector('.aftercare-row-btn');if(button)stack.append(button)});
  renderPatientSummaryPanel();
  els.patientRows.querySelectorAll('[data-summary-toggle]').forEach(button=>{
    if(button.dataset.summaryToggle===patientSummaryOpen?.id)button.setAttribute('aria-controls','patientSummaryPanel');
    else button.removeAttribute('aria-controls');
  });
  visible.forEach(patient=>{
    if(!patient.reviewRequestedAt)return;
    const button=els.patientRows.querySelector(`[data-review-id="${CSS.escape(String(patient.id))}"]`);if(!button)return;
    button.classList.add('review-requested');
    const count=Math.max(1,Number(patient.reviewRequestCount||0));
    let countBadge=button.querySelector('.review-request-count');
    if(!countBadge){countBadge=document.createElement('span');countBadge.className='review-request-count';button.querySelector('b')?.after(countBadge)}
    countBadge.textContent=`×${count}`;
    countBadge.setAttribute('aria-label',lang==='en'?`${count} review requests sent`:`أرسل طلب التقييم ${count} ${count===1?'مرة':'مرات'}`);
    const label=button.querySelector('b');if(label)label.textContent=lang==='en'?'Review requested':'تم طلب التقييم';
    button.querySelectorAll('.review-star').forEach(star=>star.remove());
    const when=new Date(Number(patient.reviewRequestedAt)).toLocaleString(lang==='en'?'en-GB':'ar-SA',{dateStyle:'short',timeStyle:'short'});
    button.title=lang==='en'?`Sent ${count} time${count===1?'':'s'}. Last request: ${when}. Click to request again.`:`أُرسل ${count} ${count===1?'مرة':'مرات'}. آخر طلب: ${when}. اضغط لإعادة الطلب.`;
  });
  $('statusLegend').innerHTML=
    Object.keys(STATUS).map(key=>`<span class="legend-chip legend-${key}">${escapeHtml(statusText(key))}</span>`).join('');
}

function patientById(id){return patients.find(p=>String(p.id)===String(id))||null}
function updatePatientDailyNote(id){
  const patient=patientById(id);if(!patient)return;
  const note=prompt(lang==='en'?`Today’s note for ${firstName(patient.name)}:`:`ملاحظة اليوم للمريض ${firstName(patient.name)}:`,String(patient.dailyNote||''));
  if(note===null)return;
  const cleaned=String(note).trim().replace(/\s+/g,' ').slice(0,240);
  mutate(()=>{const target=patientById(id);if(target){target.dailyNote=cleaned;target.dailyNoteUpdatedAt=Date.now();target.adminUpdatedAt=Date.now()}});
  toast(lang==='en'?'Today’s note saved':'تم حفظ ملاحظة اليوم',cleaned||(lang==='en'?'The previous note was removed.':'تم حذف الملاحظة السابقة.'));
}
function cacheTreatmentSource(patientId,source){
  localStorage.setItem(`bestcare_treatment_source_${patientId}`,JSON.stringify({
    __bestcareSource:1,
    expiresAt:Date.now()+12*60*60*1000,
    source
  }));
}
function treatmentPlanButtonText(patient){
  const status=effectiveTreatmentPlanStatus(patient);
  if(lang==='en')return status?'Open plan':'Create treatment plan';
  return status?'فتح الخطة':'إنشاء خطة علاجية';
}
function openTreatmentPlan(id,{share=false,newPlan=false}={}){
  const patient=patientById(id);if(!patient)return;
  const source={id:String(patient.id),name:String(patient.name||''),file:String(patient.file||''),phone:String(patient.phone||''),nationalId:String(patient.nationalId||''),procedure:String(patient.procedure||''),paymentItems:Array.isArray(patient.paymentItems)?patient.paymentItems:[],paymentDiscount:String(patient.paymentDiscount||''),paymentRequestedAt:Number(patient.paymentRequestedAt||0),date:selectedDate,start:String(patient.start||''),view:VIEW_MODE,returnUrl:location.href};
  cacheTreatmentSource(patient.id,source);
  const params=new URLSearchParams({patientId:String(patient.id),date:selectedDate,clinic:ACTIVE_CLINIC_ID,view:VIEW_MODE,lang});
  if(share&&effectiveTreatmentPlanStatus(patient)==='submitted')params.set('action','share');
  if(newPlan){params.set('newPlan','1');params.set('draftId',String(Date.now()))}
  location.href=`./treatment-plan.html?${params.toString()}`;
}
function openPrescription(id){
  const patient=patientById(id);if(!patient)return;
  const params=new URLSearchParams({patientId:String(patient.id),date:selectedDate,clinic:ACTIVE_CLINIC_ID,view:VIEW_MODE,lang});
  location.href=`./prescription.html?${params}`;
}
function applyPlanStatusMetadata(plan,nextStatus,rejectionReason='',cancellationReason=''){
  const now=Date.now(),actor=VIEW_MODE==='clinic'?'الطبيب':'الإدارة';
  plan.meta=plan.meta&&typeof plan.meta==='object'?plan.meta:{};
  plan.meta.status=nextStatus;
  plan.meta.lastPrintedAt=0;
  if(nextStatus!=='cancelled')Object.assign(plan.meta,{cancelledAt:0,cancelledBy:'',cancellationReason:''});
  if(nextStatus==='draft'){
    Object.assign(plan.meta,{doctorApprovedAt:0,doctorApprovedBy:'',administrationPreparedAt:0,administrationPreparedBy:'',submittedAt:0,patientAcceptedAt:0,patientAcceptedBy:'',approvedAt:0,approvedBy:'',consentMethod:'',consentEvidenceId:'',consentVerifiedAt:0,consentVerifiedBy:'',consentVerificationNote:'',consentPlanRevision:0,consentVersion:0,rejectedAt:0,rejectedBy:'',rejectionReason:''});
  }else if(nextStatus==='submitted'){
    Object.assign(plan.meta,VIEW_MODE==='clinic'
      ?{doctorApprovedAt:now,doctorApprovedBy:actor,administrationPreparedAt:0,administrationPreparedBy:''}
      :{doctorApprovedAt:0,doctorApprovedBy:'',administrationPreparedAt:now,administrationPreparedBy:actor},
      {submittedAt:now,patientAcceptedAt:0,patientAcceptedBy:'',approvedAt:0,approvedBy:'',consentMethod:'',consentEvidenceId:'',consentVerifiedAt:0,consentVerifiedBy:'',consentVerificationNote:'',consentPlanRevision:0,consentVersion:0,rejectedAt:0,rejectedBy:'',rejectionReason:''});
  }else if(nextStatus==='patient_accepted'){
    Object.assign(plan.meta,{patientAcceptedAt:now,patientAcceptedBy:actor,approvedAt:0,approvedBy:'',rejectedAt:0,rejectedBy:'',rejectionReason:''});
  }else if(['approved','approved_signed'].includes(nextStatus)){
    Object.assign(plan.meta,{approvedAt:now,approvedBy:actor,rejectedAt:0,rejectedBy:'',rejectionReason:'',revision:Math.max(1,Number(plan.meta.revision||1)+1)});
  }else if(nextStatus==='rejected'){
    Object.assign(plan.meta,{rejectedAt:now,rejectedBy:actor,rejectionReason:String(rejectionReason||'تحتاج الخطة إلى تعديل.').trim().slice(0,500),patientAcceptedAt:0,patientAcceptedBy:'',approvedAt:0,approvedBy:'',consentMethod:'',consentEvidenceId:'',consentVerifiedAt:0,consentVerifiedBy:'',consentVerificationNote:'',consentPlanRevision:0,consentVersion:0});
  }else if(nextStatus==='cancelled'){
    Object.assign(plan.meta,{cancelledAt:now,cancelledBy:actor,cancellationReason:String(cancellationReason||'أُلغيت الخطة بقرار الإدارة.').trim().slice(0,500)});
  }
}
function collectAdministrationSignatureVerification(plan){
  const patientName=String(plan?.patient?.fullName||'').trim();
  const signerName=prompt(
    lang==='en'?'Enter the name of the patient or guardian whose signature administration verified:':'اكتب اسم المريض أو الوصي الذي تحققت الإدارة من توقيعه:',
    String(plan?.signatures?.signerName||patientName).trim()
  );
  if(signerName===null)return null;
  const cleanSigner=String(signerName).trim().slice(0,120);
  if(!cleanSigner){toast(lang==='en'?'Signer name required':'اسم الموقّع مطلوب',lang==='en'?'Enter the patient or guardian name.':'اكتب اسم المريض أو الوصي الموقّع.');return null}
  const verificationNote=prompt(
    lang==='en'?'Record how the signature was verified (for example: signed paper copy reviewed by administration):':'اكتب طريقة التحقق من التوقيع (مثال: تمت معاينة النسخة الورقية الموقعة لدى الإدارة):',
    lang==='en'?'Signed paper copy reviewed by administration':'تمت معاينة النسخة الورقية الموقعة لدى الإدارة'
  );
  if(verificationNote===null)return null;
  const cleanNote=String(verificationNote).trim().replace(/\s+/g,' ').slice(0,500);
  if(cleanNote.length<8){toast(lang==='en'?'Verification detail required':'تفاصيل التحقق مطلوبة',lang==='en'?'Write a clear verification method.':'اكتب طريقة واضحة للتحقق من التوقيع.');return null}
  const confirmed=confirm(lang==='en'
    ?'I confirm that administration actually reviewed the patient/guardian signature. This action is audited and does not create a signature on the patient’s behalf.'
    :'أؤكد أن الإدارة عاينت فعليًا توقيع المريض/الوصي. سيتم تسجيل العملية، ولا يعني ذلك إنشاء توقيع بالنيابة عن المريض.');
  if(!confirmed)return null;
  return{signerName:cleanSigner,note:cleanNote};
}
function applyAdministrationSignatureVerification(plan,verification){
  const now=Date.now(),actor=String(authUser?.displayName||authUser?.username||(lang==='en'?'Administration':'الإدارة')).trim().slice(0,120);
  plan.signatures=plan.signatures&&typeof plan.signatures==='object'?plan.signatures:{};
  plan.consent=plan.consent&&typeof plan.consent==='object'?plan.consent:{};
  plan.signatures.signerName=verification.signerName;
  Object.assign(plan.meta,{patientAcceptedAt:now,patientAcceptedBy:verification.signerName,consentMethod:'admin_verified',consentEvidenceId:crypto.randomUUID?.()||`admin-verified-${now}`,consentVerifiedAt:now,consentVerifiedBy:actor,consentVerificationNote:verification.note,consentPlanRevision:Number(plan.meta.revision||1),consentVersion:2});
  plan.consent.termsVersion=2;
  plan.consent.photoConsentRecorded=plan.consent.photoConsentRecorded===true;
}
async function changeTreatmentPlanStatus(id,nextStatus,select){
  const patient=patientById(id),currentStatus=patient?effectiveTreatmentPlanStatus(patient):'';
  if(!patient||!PLAN_STATUS_VALUES.includes(nextStatus)||!canChangePlanStatus(currentStatus,nextStatus)){
    if(select)select.value=currentStatus;
    toast(lang==='en'?'Invalid transition':'انتقال غير مسموح',lang==='en'?'Complete the current approval step first.':'أكمل مرحلة الاعتماد الحالية أولًا.');
    return;
  }
  if(nextStatus===currentStatus)return;

  let rejectionReason='',cancellationReason='';
  const confirmations=lang==='en'?{
    submitted:'Save the plan and prepare it for patient review and signature?',
    patient_accepted:'Confirm that the patient or guardian accepted and signed the plan?',
    approved_signed:'Confirm final approval of the signed plan?',
    approved:'Confirm plan approval?',
    draft:'Return the plan to an editable draft?'
  }:{
    submitted:'هل تريد حفظ الخطة وتجهيزها لمراجعة وتوقيع المريض؟',
    patient_accepted:'هل تؤكد أن المريض أو الوصي وافق على الخطة ووقّع عليها؟',
    approved_signed:'هل تؤكد الاعتماد النهائي للخطة الموقعة؟',
    approved:'هل تؤكد اعتماد الخطة؟',
    draft:'هل تريد إعادة الخطة إلى مسودة قابلة للتعديل؟'
  };
  if(nextStatus==='rejected'){
    rejectionReason=prompt(lang==='en'?'Enter the reason for returning the plan:':'اكتب سبب إعادة الخطة للتعديل:',lang==='en'?'The procedures or prices need review.':'تحتاج الخطة إلى مراجعة الإجراءات أو الأسعار.');
    if(rejectionReason===null){select.value=currentStatus;return}
  }else if(nextStatus==='cancelled'){
    cancellationReason=prompt(lang==='en'?'Enter the reason for cancelling the plan:':'اكتب سبب إلغاء الخطة:',lang==='en'?'The plan was cancelled by administration.':'أُلغيت الخطة بقرار الإدارة.');
    if(cancellationReason===null){select.value=currentStatus;return}
  }else if(confirmations[nextStatus]&&!confirm(confirmations[nextStatus])){
    select.value=currentStatus;
    return;
  }

  select.disabled=true;
  const record=treatmentPlanRecord(patient);
  const sourcePatientId=String(record?.sourcePatientId||patient.id);
  const sourceDate=String(record?.sourceDate||selectedDate);
  const planUrl=`/api/treatment-plan?patientId=${encodeURIComponent(sourcePatientId)}&date=${encodeURIComponent(sourceDate)}&planNo=${encodeURIComponent(record?.planNo||'')}&clinic=${encodeURIComponent(ACTIVE_CLINIC_ID)}`;
  let originalPlan=null;
  try{
    const loaded=await request(planUrl);
    const loadedData=await loaded.json();
    if(!loaded.ok||!loadedData.exists||!loadedData.plan)throw new Error(lang==='en'?'Open and save the treatment plan first.':'افتح الخطة العلاجية واحفظها أولًا.');
    originalPlan=loadedData.plan;
    const updatedPlan=JSON.parse(JSON.stringify(originalPlan));
    let administrationVerification=null;
    if(nextStatus==='approved_signed'&&!updatedPlan.signatures?.patientSignature){
      administrationVerification=collectAdministrationSignatureVerification(updatedPlan);
      if(!administrationVerification){select.value=currentStatus;return}
    }
    applyPlanStatusMetadata(updatedPlan,nextStatus,rejectionReason,cancellationReason);
    if(nextStatus==='approved_signed'){
      if(administrationVerification)applyAdministrationSignatureVerification(updatedPlan,administrationVerification);
      else if(!['patient_link','in_clinic'].includes(updatedPlan.meta?.consentMethod)){
        const now=Date.now();
        updatedPlan.signatures=updatedPlan.signatures&&typeof updatedPlan.signatures==='object'?updatedPlan.signatures:{};
        updatedPlan.signatures.signerName=String(updatedPlan.signatures.signerName||updatedPlan.patient?.fullName||'').trim();
        Object.assign(updatedPlan.meta,{patientAcceptedAt:Number(updatedPlan.meta.patientAcceptedAt||now),patientAcceptedBy:updatedPlan.signatures.signerName,consentMethod:'in_clinic',consentEvidenceId:updatedPlan.meta.consentEvidenceId||crypto.randomUUID?.()||`in-clinic-${now}`,consentPlanRevision:Number(updatedPlan.meta.revision||1),consentVersion:2});
      }
    }

    const saved=await request(planUrl,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({plan:updatedPlan})});
    if(!saved.ok)throw new Error(lang==='en'?'Could not save the treatment plan.':'تعذر حفظ الخطة العلاجية.');

    const registryResponse=await request(`${PLAN_REGISTRY_API}?clinic=${encodeURIComponent(ACTIVE_CLINIC_ID)}`,{
      method:'PUT',headers:{'content-type':'application/json'},
      body:JSON.stringify({
        patient:updatedPlan.patient,status:nextStatus,rejectionReason,cancellationReason,
        planNo:updatedPlan.meta?.planNo||'',parentPlanNo:updatedPlan.meta?.parentPlanNo||'',relation:updatedPlan.meta?.relation||'standalone',sourcePatientId,sourceDate,
        preparedByRole:updatedPlan.meta?.administrationPreparedAt?'administration':updatedPlan.meta?.doctorApprovedAt?'doctor':'',
        administrationPreparedAt:updatedPlan.meta?.administrationPreparedAt||0,
        administrationPreparedBy:updatedPlan.meta?.administrationPreparedBy||'',
        patientAcceptedAt:updatedPlan.meta?.patientAcceptedAt||0,
        patientAcceptedBy:updatedPlan.meta?.patientAcceptedBy||'',
        approvedAt:updatedPlan.meta?.approvedAt||0,
        approvedBy:updatedPlan.meta?.approvedBy||'',
        consentMethod:updatedPlan.meta?.consentMethod||'',
        consentEvidenceId:updatedPlan.meta?.consentEvidenceId||'',
        consentVerifiedAt:updatedPlan.meta?.consentVerifiedAt||0,
        consentVerifiedBy:updatedPlan.meta?.consentVerifiedBy||'',
        consentVerificationNote:updatedPlan.meta?.consentVerificationNote||'',
        photoConsent:updatedPlan.consent?.photoConsent===true,
        photoConsentRecorded:updatedPlan.consent?.photoConsentRecorded===true||(Number(updatedPlan.consent?.termsVersion||0)>=2&&Number(updatedPlan.meta?.patientAcceptedAt||0)>0),
        consentTermsVersion:Number(updatedPlan.consent?.termsVersion||0),
        lastPrintedAt:updatedPlan.meta?.lastPrintedAt||0,
        cancelledAt:updatedPlan.meta?.cancelledAt||0,
        cancelledBy:updatedPlan.meta?.cancelledBy||''
      })
    });
    if(!registryResponse.ok){
      await request(planUrl,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({plan:originalPlan})}).catch(()=>{});
      throw new Error(lang==='en'?'Could not update the plan registry.':'تعذر تحديث سجل الخطط.');
    }

    mutate(()=>{
      const target=patientById(id);
      if(target){target.treatmentPlanStatus=nextStatus;target.treatmentPlanUpdatedAt=Date.now();target.treatmentPlanPrintedAt=0}
      updateAlert={
        active:true,
        message:lang==='en'?`Treatment plan for ${firstName(patient.name)}: ${planStatusText(nextStatus)}`:`تم تحديث خطة المريض ${firstName(patient.name)} إلى: ${planStatusText(nextStatus)}`,
        updatedAt:Date.now(),
        kind:`plan-${nextStatus}`
      };
    });
    await pushState();
    treatmentPlanRegistry.lastFetchedAt=0;
    await refreshTreatmentPlanRegistry(true);
    toast(lang==='en'?'Plan status updated':'تم تحديث حالة الخطة',`${firstName(patient.name)} — ${planStatusText(nextStatus)}`);
  }catch(error){
    select.value=currentStatus;
    toast(lang==='en'?'Update failed':'تعذر تحديث حالة الخطة',String(error.message||error));
  }finally{
    select.disabled=false;
    renderTable();
  }
}
function announcePatient(p,repeated=false){
  if(!p)return;
  const message=lang==='en'?`${repeated?'Recall':'Calling'} patient ${firstName(p.name)}`:`${repeated?'إعادة استدعاء':'استدعاء'} المريض ${firstName(p.name)}`;
  toast(repeated?(lang==='en'?'Recall':'إعادة استدعاء'):(lang==='en'?'Patient called':'تم استدعاء المريض'),`${firstName(p.name)} — ${p.start}`);
  if('speechSynthesis' in window){
    try{
      window.speechSynthesis.cancel();
      const speech=new SpeechSynthesisUtterance(message);
      speech.lang=lang==='en'?'en-US':'ar-SA';speech.rate=.92;speech.pitch=1;
      window.speechSynthesis.speak(speech);
    }catch(error){console.warn('Patient announcement unavailable',error)}
  }
}
function callPatient(id){
  const p=patientById(id);if(!p)return;
  const repeated=Number(p.callCount||0)>0;
  mutate(()=>{p.lastCalledAt=Date.now();p.callCount=Number(p.callCount||0)+1});
  announcePatient(p,repeated);
}
function startActualTreatment(id){
  const p=patientById(id);if(!p)return;
  const other=currentPatient();
  if(other&&String(other.id)!==String(id)){toast(lang==='en'?'Another patient is in treatment':'يوجد مريض قيد العلاج',lang==='en'?`Finish ${firstName(other.name)} first`:`أنهِ حالة ${firstName(other.name)} أولًا`);return}
  if(p.actualStartedAt){toast(lang==='en'?'Actual timer is already running':'الوقت الفعلي يعمل',lang==='en'?`Started at ${new Date(Number(p.actualStartedAt)).toLocaleTimeString('en-GB')}`:`بدأ عند ${new Date(Number(p.actualStartedAt)).toLocaleTimeString('ar-SA')}`);return}
  mutate(()=>{p.status='active';p.actualStartedAt=Date.now();p.lastCalledAt=p.lastCalledAt||Date.now()});
  toast(lang==='en'?'Actual timer started':'بدأ الوقت الفعلي',lang==='en'?`${firstName(p.name)} — scheduled appointment time remains unchanged`:`${firstName(p.name)} — دون تغيير وقت الموعد الأصلي`);
}
// Teeth the doctor worked on, per payment procedure. Pick teeth first, then tick
// the procedure: the teeth attach to it and set its quantity. Reception still
// sees counts only; the teeth go to the linked treatment plan.
let paymentTeethSelection=[];const paymentTeethByProcedure=new Map();
/* خلل 2026-12-16: 3 حشوات منها 1 مجانية كانت تُحسب كلها مجانية لأن الدمج بالرمز جعل «مجاني» للسطر كله.
   الآن يُحفظ عدد المجاني وأسنانه لكل إجراء، ويُقسم السطر عند الجمع إلى مدفوع ومجاني. */
const paymentFreeByProcedure=new Map();
const PAYMENT_TEETH_ROWS=[['18','17','16','15','14','13','12','11'],['21','22','23','24','25','26','27','28'],['48','47','46','45','44','43','42','41'],['31','32','33','34','35','36','37','38']];
function paymentTeethLabel(teeth){return teeth.join(lang==='en'?', ':'، ')}
function renderPaymentToothBar(){
  const field=$('paymentActionField');if(!field)return;
  let bar=$('paymentToothBar');
  if(!bar){bar=document.createElement('div');bar.id='paymentToothBar';bar.className='payment-tooth-bar';const list=$('paymentProcedureList');(list?.closest('.payment-procedure-list-wrap')||list)?.insertAdjacentElement('beforebegin',bar);if(!bar.isConnected)field.prepend(bar);bar.addEventListener('click',event=>{const button=event.target.closest('[data-payment-tooth]');if(button){const tooth=button.dataset.paymentTooth;paymentTeethSelection=paymentTeethSelection.includes(tooth)?paymentTeethSelection.filter(value=>value!==tooth):[...paymentTeethSelection,tooth];renderPaymentToothBar();return}if(event.target.closest('[data-payment-teeth-clear]')){paymentTeethSelection=[];renderPaymentToothBar()}})}
  const assigned=new Map();paymentTeethByProcedure.forEach(teeth=>teeth.forEach(tooth=>assigned.set(tooth,(assigned.get(tooth)||0)+1)));
  const row=numbers=>`<div class="payment-tooth-row">${numbers.map(tooth=>`<button type="button" data-payment-tooth="${tooth}" class="${paymentTeethSelection.includes(tooth)?'is-selected':''}${assigned.has(tooth)?' is-done':''}" aria-pressed="${paymentTeethSelection.includes(tooth)}" aria-label="${lang==='en'?`Tooth ${tooth}`:`السن ${tooth}`}">${tooth}</button>`).join('')}</div>`;
  const hint=paymentTeethSelection.length?(lang==='en'?`Selected ${paymentTeethLabel(paymentTeethSelection)} — now tick the procedure below`:`محدد: ${paymentTeethLabel(paymentTeethSelection)} — الآن ضع علامة على الإجراء أدناه`):(lang==='en'?'Optional: tap the teeth you worked on, then tick the procedure. The quantity follows the teeth.':'اختياري: اضغط الأسنان التي عملت عليها، ثم ضع علامة على الإجراء. العدد يتبع الأسنان.');
  bar.innerHTML=`<div class="payment-tooth-head"><strong>${lang==='en'?'Teeth':'الأسنان'}</strong><small>${escapeHtml(hint)}</small>${paymentTeethSelection.length?`<button type="button" data-payment-teeth-clear>${lang==='en'?'Clear':'مسح'}</button>`:''}</div><div class="payment-tooth-jaws" dir="ltr"><div class="payment-tooth-jaw">${row(PAYMENT_TEETH_ROWS[0])}${row(PAYMENT_TEETH_ROWS[1])}</div><div class="payment-tooth-jaw">${row(PAYMENT_TEETH_ROWS[2])}${row(PAYMENT_TEETH_ROWS[3])}</div></div>`;
}
function renderPaymentRowTeeth(){
  document.querySelectorAll('[data-payment-row]').forEach(row=>{
    const id=String(row.dataset.paymentRow||''),teeth=paymentTeethByProcedure.get(id)||[];
    let node=row.querySelector('.payment-row-teeth');
    if(!teeth.length){node?.remove();return}
    if(!node){node=document.createElement('div');node.className='payment-row-teeth';row.appendChild(node)}
    const part=paymentFreeByProcedure.get(id),partText=part&&part.quantity?` · ${lang==='en'?`${part.quantity} free`:`منها ${part.quantity} مجاني`}${part.teeth.length?` (${escapeHtml(paymentTeethLabel(part.teeth))})`:''}`:'';
    node.innerHTML=`<span>🦷 ${escapeHtml(paymentTeethLabel(teeth))}${partText}</span><button type="button" data-payment-teeth-remove="${escapeHtml(id)}" aria-label="${lang==='en'?'Remove teeth':'إزالة الأسنان'}">×</button>`;
  });
}
function attachSelectedTeeth(procedureId){
  if(!paymentTeethSelection.length)return false;
  const teeth=[...new Set([...(paymentTeethByProcedure.get(procedureId)||[]),...paymentTeethSelection])].sort();
  paymentTeethByProcedure.set(procedureId,teeth);paymentTeethSelection=[];
  const input=document.querySelector(`[data-payment-quantity="${CSS.escape(procedureId)}"]`);if(input)input.value=String(Math.min(99,teeth.length));
  renderPaymentToothBar();renderPaymentRowTeeth();return true;
}
function resetPaymentTeeth(){paymentTeethSelection=[];paymentTeethByProcedure.clear();paymentFreeByProcedure.clear();renderPaymentToothBar()}
// Prices from the patient's approved plan. When "Completed" opens for a patient
// whose plan is approved, each procedure in the plan is priced from the plan
// (agreed price); anything not in the plan falls back to the price list.
const APPROVED_PLAN_STATUSES=['approved_signed','approved','patient_accepted'];
let paymentPlanPrices={patientId:'',planNo:'',prices:new Map(),loading:false};
function planPriceMapFromPlan(plan,{withConflicts=false}={}){
  const prices=new Map(),conflicts=new Set();
  (Array.isArray(plan?.phases)?plan.phases:[]).forEach(phase=>(Array.isArray(phase?.items)?phase.items:[]).forEach(item=>{
    const code=String(item?.code||'').trim();if(!code||code==='other')return;
    const included=item?.type==='included',after=Number(item?.unitPriceAfter),before=Number(item?.unitPriceBefore);
    let entry=null;
    if(included)entry={before:0,after:0,included:true};
    else if(item?.unitPriceAfter!==''&&item?.unitPriceAfter!==null&&item?.unitPriceAfter!==undefined&&Number.isFinite(after)&&after>=0)entry={before:Number.isFinite(before)&&item?.unitPriceBefore!==''&&item?.unitPriceBefore!==null?before:after,after,included:false};
    if(!entry)return;
    const existing=prices.get(code);
    // The same procedure at two different prices: do not guess which one applies.
    if(existing&&(existing.after!==entry.after||existing.included!==entry.included)){conflicts.add(code);return}
    if(!existing)prices.set(code,entry);
  }));
  conflicts.forEach(code=>prices.delete(code));
  return withConflicts?{prices,conflicts}:prices;
}
function approvedTreatmentPlanRecord(patient){
  for(const key of planRegistryIdentityKeys(patient)){
    const canonical=treatmentPlanRegistry.approvedAliases?.[key];
    if(canonical&&treatmentPlanRegistry.records?.[canonical])return treatmentPlanRegistry.records[canonical];
  }
  const latest=treatmentPlanRecord(patient);
  return latest&&APPROVED_PLAN_STATUSES.includes(latest.status)?latest:null;
}
async function loadPaymentPlanPrices(patient){
  paymentPlanPrices={patientId:String(patient?.id||''),planNo:'',prices:new Map(),conflicts:new Set(),loading:false,failed:false,promise:null};
  const record=approvedTreatmentPlanRecord(patient);
  if(!record||!APPROVED_PLAN_STATUSES.includes(record.status)||!record.planNo||!record.sourcePatientId||!record.sourceDate)return;
  if(String(record.clinicId||ACTIVE_CLINIC_ID)!==String(ACTIVE_CLINIC_ID)&&authUser?.role!=='admin')return;
  paymentPlanPrices.loading=true;
  const task=(async()=>{try{
    const params=new URLSearchParams({clinic:record.clinicId||ACTIVE_CLINIC_ID,patientId:record.sourcePatientId,date:record.sourceDate,planNo:record.planNo});
    const response=await request(`${PLAN_API}?${params.toString()}`,{},20000),data=await response.json().catch(()=>({}));
    if(paymentPlanPrices.patientId!==String(patient.id))return;
    if(!response.ok||!data?.plan){paymentPlanPrices.failed=true;return}
    const parsed=planPriceMapFromPlan(data.plan,{withConflicts:true});
    Object.assign(paymentPlanPrices,{planNo:String(record.planNo),prices:parsed.prices,conflicts:parsed.conflicts,failed:false});
    renderPaymentProcedureOptions(true);
  }catch(error){if(paymentPlanPrices.patientId===String(patient.id))paymentPlanPrices.failed=true;console.warn('Approved plan prices unavailable',error)}
  finally{if(paymentPlanPrices.patientId===String(patient.id))paymentPlanPrices.loading=false}})();
  paymentPlanPrices.promise=task;
  return task;
}
// Saving must not race the price lookup: wait (up to 10 s) for it to finish.
async function paymentPlanPricesReady(){
  const task=paymentPlanPrices.promise;if(!task||!paymentPlanPrices.loading)return;
  await Promise.race([task,new Promise(resolve=>setTimeout(resolve,10000))]);
  if(paymentPlanPrices.loading)paymentPlanPrices.failed=true;
}
/* «مكتمل» (قرار المالك 2026-12-15، يحل محل قرار 12 ديسمبر): بنود الخطة المرتبطة بالمريض تُعلَّم «من الخطة» وتأخذ سعرها تلقائيًا:
   سعر الخطة المسعّرة إذا كانت معتمدة للتسعير (أو موقّعة)، وإلا سعر القائمة. السعر يبقى قابلًا للتعديل في المراجعة قبل الإرسال. */
let completionPlanPricing={patientId:'',planNo:'',codes:new Set(),signed:false,priced:false,prices:new Map()};
function costedPlanSigned(meta){return meta?.status==='approved_signed'&&Boolean(meta?.consentMethod)&&Boolean(meta?.consentEvidenceId)&&Number(meta?.patientAcceptedAt||0)>0}
// الخطة المسعّرة صالحة للتسعير: موقّعة، أو معتمدة للتسعير (إرسال مساعدة الطبيب أو اعتماد الإدارة) وغير ملغاة أو مرفوضة
function costedPlanPriced(plan){
  const meta=plan?.meta||{},status=String(meta.status||'');
  if(!plan||['cancelled','rejected'].includes(status))return false;
  if(costedPlanSigned(meta))return true;
  const rule=globalThis.BestCareCostedApproval;
  return rule?Boolean(rule.adminApproved(meta)):(meta.adminApprovalStatus==='approved'||['approved','approved_signed'].includes(status));
}
function setCompletionPlanPricing(patientId,{planNo='',codes=[],plan=null}={}){
  const signed=Boolean(plan&&costedPlanSigned(plan.meta)),priced=costedPlanPriced(plan);
  completionPlanPricing={patientId:String(patientId||''),planNo:String(planNo||''),codes:new Set(codes.map(String).filter(code=>code&&code!=='other')),signed,priced,prices:priced?planPriceMapFromPlan(plan):new Map()};
  if($('paymentModal')?.classList.contains('open')&&String(pendingCompletionId)===completionPlanPricing.patientId)renderPaymentProcedureOptions(true);
}
function completionPlanEntry(code){
  const pricing=completionPlanPricing;
  if(!pricing.patientId||pricing.patientId!==String(pendingCompletionId||'')||!pricing.codes.has(String(code||'')))return null;
  return{signed:pricing.signed,priced:pricing.priced,price:pricing.priced?pricing.prices.get(String(code))||null:null};
}
function paymentPriceFor(item,free){
  if(free)return{beforePrice:0,afterPrice:0,unitPrice:0,priceSource:'free'};
  const fromPlan=completionPlanEntry(item.id);
  if(fromPlan?.price)return{beforePrice:fromPlan.price.before,afterPrice:fromPlan.price.after,unitPrice:fromPlan.price.after,priceSource:fromPlan.price.included?'plan_included':'plan',fromPlan:true};
  if(fromPlan){
    // بند من الخطة بلا سعر فيها: سعر القائمة، وإلا بلا سعر وتسعّره الإدارة
    const listAfter=item.afterPrice,listReady=listAfter!==''&&listAfter!==undefined&&listAfter!==null&&Number.isFinite(Number(listAfter));
    return listReady?{beforePrice:item.beforePrice,afterPrice:listAfter,unitPrice:Number(listAfter),priceSource:'catalog',fromPlan:true}:{beforePrice:'',afterPrice:'',unitPrice:'',priceSource:'plan_unpriced',fromPlan:true};
  }
  const plan=paymentPlanPrices.prices.get(item.id);
  if(plan)return{beforePrice:plan.before,afterPrice:plan.after,unitPrice:plan.after,priceSource:plan.included?'plan_included':'plan'};
  const after=item.afterPrice,ready=after!==''&&after!==undefined&&Number.isFinite(Number(after));
  return{beforePrice:item.beforePrice,afterPrice:after,unitPrice:ready?Number(after):'',priceSource:ready?'catalog':''};
}
function currentPaymentSelections(){
  const selections=new Map();
  document.querySelectorAll('[data-payment-row]').forEach(row=>{
    const id=String(row.dataset.paymentRow||'');
    if(!id)return;
    selections.set(id,{
      selected:Boolean(row.querySelector('[data-payment-select]')?.checked),
      quantity:Math.max(1,Math.min(99,Number(row.querySelector('[data-payment-quantity]')?.value||1))),
      free:Boolean(row.querySelector('[data-payment-free]')?.checked)
    });
  });
  return selections;
}
function renderPaymentProcedureOptions(preserve=false){
  const list=$('paymentProcedureList');if(!list)return;
  const saved=preserve?currentPaymentSelections():new Map();
  const items=paymentProcedureCatalog();
  const favorites=new Set(paymentCatalogProfile.favorites||[]);
  const doctorName=String(currentClinic?.doctorName||authUser?.displayName||authUser?.username||'').trim();
  if($('paymentCatalogDoctor'))$('paymentCatalogDoctor').textContent=doctorName
    ?(lang==='en'?`Personalized for Dr. ${doctorName}`:`مرتبة حسب مفضلة واستخدام د. ${doctorName}`)
    :(lang==='en'?'Personalized for this clinic':'مرتبة حسب مفضلة واستخدام هذه العيادة');
  list.innerHTML=items.length?items.map(item=>{
    const state=saved.get(item.id)||{selected:false,quantity:1,free:false};
    const isFavorite=favorites.has(item.id),usage=Number(paymentCatalogProfile.usage?.[item.id]||0);
    const fromPlan=completionPlanEntry(item.id),planPrice=fromPlan?null:paymentPlanPrices.prices.get(item.id);
    const badges=`${fromPlan?`<span class="lab-procedure-badge plan-price-badge">${fromPlan.price?(fromPlan.price.included?(lang==='en'?'From the plan — included, free':'من الخطة — مشمول مجانًا'):(lang==='en'?`From the plan — plan price: ${Math.round(fromPlan.price.after).toLocaleString('en-US')} SAR per unit`:`من الخطة — بسعر الخطة: ${Math.round(fromPlan.price.after).toLocaleString('ar-SA-u-nu-latn')} ريال للوحدة`)):(lang==='en'?'From the plan — price-list price':'من الخطة — بسعر القائمة')}</span>`:''}${planPrice?`<span class="lab-procedure-badge plan-price-badge">${planPrice.included?(lang==='en'?'Included in the approved plan — free':'مشمول في الخطة المعتمدة — مجاني'):(lang==='en'?`Approved-plan price: ${Math.round(planPrice.after).toLocaleString('en-US')} SAR per unit`:`بسعر الخطة المعتمدة: ${Math.round(planPrice.after).toLocaleString('ar-SA-u-nu-latn')} ريال للوحدة`)}</span>`:''}${isFavorite?`<span class="lab-procedure-badge">${lang==='en'?'★ Favorite':'★ مفضل'}</span>`:''}${usage?`<span class="lab-procedure-badge">${lang==='en'?`Used ${usage}`:`استخدم ${usage}`}</span>`:''}`;
    return `<div class="payment-procedure-row${isFavorite?' is-favorite':''}" data-payment-row="${escapeHtml(item.id)}"><button class="payment-favorite-toggle${isFavorite?' is-favorite':''}" type="button" data-payment-favorite="${escapeHtml(item.id)}" aria-pressed="${isFavorite}" title="${isFavorite?(lang==='en'?'Remove favorite':'إزالة من المفضلة'):(lang==='en'?'Add to favorites':'إضافة إلى المفضلة')}">${isFavorite?'★':'☆'}</button><label class="payment-procedure-name"><input type="checkbox" data-payment-select="${escapeHtml(item.id)}" ${state.selected?'checked':''}><span class="payment-procedure-copy"><span>${escapeHtml(procedureDisplayName(item.name,item.id))}</span>${badges?`<small class="payment-procedure-meta">${badges}</small>`:''}</span></label><div class="payment-quantity"><small>${lang==='en'?'Quantity':'العدد'}</small><span class="payment-stepper"><button type="button" data-payment-step="decrease" data-payment-code="${escapeHtml(item.id)}" aria-label="${lang==='en'?'Decrease quantity':'إنقاص العدد'}">−</button><input type="text" inputmode="numeric" readonly value="${state.quantity}" data-payment-quantity="${escapeHtml(item.id)}" aria-label="${lang==='en'?'Procedure quantity':'عدد الإجراء'}"><button type="button" data-payment-step="increase" data-payment-code="${escapeHtml(item.id)}" aria-label="${lang==='en'?'Increase quantity':'زيادة العدد'}">+</button></span></div><label class="payment-free"><input type="checkbox" data-payment-free="${escapeHtml(item.id)}" ${state.free?'checked':''}><span>${lang==='en'?'Free':'مجاني'}</span></label></div>`;
  }).join(''):`<div class="payment-empty">${lang==='en'?'No services are available. Add them from Settings.':'لا توجد خدمات متاحة. أضفها من الإعدادات ← الإجراءات والخدمات والأسعار.'}</div>`;
  renderPaymentRowTeeth();
}
async function updatePaymentPreference(body){
  const response=await request(`/api/treatment-catalog?clinic=${encodeURIComponent(ACTIVE_CLINIC_ID)}&doctor=${encodeURIComponent(paymentDoctorKey())}`,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({doctorKey:paymentDoctorKey(),...body})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(data.error||'تعذر حفظ تفضيلات الإجراءات');
  return setPaymentProfile(data.profile);
}
async function togglePaymentFavorite(procedureId){
  const previous=normalizePaymentProfile(paymentCatalogProfile);
  const favorites=new Set(previous.favorites);
  const favorite=!favorites.has(procedureId);
  if(favorite)favorites.add(procedureId);else favorites.delete(procedureId);
  setPaymentProfile({...previous,favorites:[...favorites]});
  renderPaymentProcedureOptions(true);
  try{
    await updatePaymentPreference({action:'favorite',procedureId,favorite});
    renderPaymentProcedureOptions(true);
  }catch(error){
    setPaymentProfile(previous);renderPaymentProcedureOptions(true);
    toast('تعذر حفظ المفضلة','تمت إعادة الترتيب السابق.');
  }
}
async function trackPaymentProcedureUsage(items){
  const tracked=(Array.isArray(items)?items:[]).filter(item=>item.code&&item.code!=='other');
  if(!tracked.length)return;
  try{await updatePaymentPreference({action:'usage',items:tracked})}catch(error){console.warn('Payment usage tracking failed',error)}
}
function changePaymentQuantity(input,delta){
  if(!input)return;
  input.value=String(Math.max(1,Math.min(99,Number(input.value||1)+delta)));
}
let labUnitsManuallyChanged=false;
let pendingLabPatientId=null;
let pendingLabCompletionFollowUp=null;
function labAssignmentText(){
  const doctor=String(currentClinic?.doctorName||authUser?.displayName||authUser?.username||'').trim();
  const doctorLabel=doctor?(lang==='en'?(/^(?:dr\.?|doctor)\s*/i.test(doctor)?doctor:`Dr. ${doctor}`):(/^(?:د\.?|الدكتور)\s*/i.test(doctor)?doctor:`د. ${doctor}`)):(lang==='en'?'Doctor not specified':'الطبيب غير محدد');
  return [doctorLabel,currentClinic?.name,currentClinic?.roomNumber?(lang==='en'?`Room ${currentClinic.roomNumber}`:`غرفة ${currentClinic.roomNumber}`):''].filter(Boolean).join(' · ');
}
function labWorkTypeFromPaymentItems(items=[]){
  const value=items.map(item=>`${item.code||''} ${item.name||item.service||''}`).join(' ').toLocaleLowerCase('en');
  if(/(?:denture|طقم\s*جزئي|partial)/i.test(value)&&/(?:partial|جزئي)/i.test(value))return'طقم جزئي';
  if(/(?:denture|طقم)/i.test(value))return'طقم كامل';
  if(/(?:night-guard|واقي\s*ليلي)/i.test(value))return'واقي ليلي';
  if(/(?:implant-crown|تركيبة\s*زراعة)/i.test(value))return'تركيبة زراعة';
  if(/(?:veneer|ceramic-veneer|فينير)/i.test(value))return'فينير';
  if(/(?:crown|bridge|ceramic-crown|تاج|كراون|جسر|سيراميك)/i.test(value))return'تركيب تاج';
  return'';
}
function openLabCaseEditor(patientId,{paymentItems=[]}={}){
  const patient=patientById(patientId);if(!patient)return;
  // فتح من صف المريض بعد استكمال خلفي: الأسنان ونوع العمل من أمر الدفع المحفوظ
  if(!(Array.isArray(paymentItems)&&paymentItems.length)&&storedLabPrefill(patient.id)&&Array.isArray(patient.paymentItems))paymentItems=patient.paymentItems;
  pendingLabPatientId=String(patient.id);
  resetLabCaseEditor();
  pendingLabTeeth=[...new Set((Array.isArray(paymentItems)?paymentItems:[]).filter(paymentItemRequiresLab).flatMap(item=>Array.isArray(item.teeth)?item.teeth:[]))].sort();
  renderLabTeethLine();
  const suggestedWork=labWorkTypeFromPaymentItems(paymentItems);
  if(suggestedWork){
    $('labWorkType').value=suggestedWork;
    const units=(Array.isArray(paymentItems)?paymentItems:[]).filter(paymentItemRequiresLab).reduce((sum,item)=>sum+Math.max(1,Number(item.quantity||1)),0);
    $('labUnitsInput').value=String(Math.max(1,Math.min(99,units||1)));
  }
  $('labPatientName').textContent=firstName(patient.name);
  $('labPatientIdentity').textContent=[patient.file?`${lang==='en'?'File':'ملف'} ${patient.file}`:'',patient.phone?`${lang==='en'?'Mobile':'جوال'} ${patient.phone}`:''].filter(Boolean).join(' · ')||(lang==='en'?'Patient details':'بيانات المريض');
  const assignment=$('labAssignedDoctor');
  if(assignment)assignment.textContent=labAssignmentText();
  applyLabPrefill(patient.id);
  if(!$('labNameSelect').value){let last='';try{last=localStorage.getItem(LAST_LAB_KEY)||''}catch{}if(last&&[...$('labNameSelect').options].some(option=>option.value===last&&option.value!=='other'))$('labNameSelect').value=last;else if(last&&last!=='other'){$('labNameSelect').value='other';$('labCustomNameInput').value=last.slice(0,100)}}
  renderLabWorkChips();
  openModal('labCaseModal');
}
let pendingLabTeeth=[];
// تعبئة مسبقة لنموذج المعمل من شاشة «مكتمل» (اسم المعمل، المادة، اللون، الحالة) — إعداد مؤقت لا يُحفظ
let pendingLabPrefill=null;const LAST_LAB_KEY='bestcare_last_lab_name',LAB_WORK_COUNT_KEY='bestcare_lab_work_counts';
// أنواع العمل المعملي مرتبة حسب الأكثر استخدامًا على هذا الجهاز (إعداد واجهة لا بيانات مرضى)
function labWorkUsage(){try{return JSON.parse(localStorage.getItem(LAB_WORK_COUNT_KEY)||'{}')||{}}catch{return{}}}
function labWorkTypesByUsage(){ensureLabWorkOptions();const counts=labWorkUsage(),values=[...($('labWorkType')?.options||[])].map(o=>o.value).filter(v=>v&&v!=='other');return values.map((v,i)=>({v,i,n:Number(counts[v]||0)})).sort((a,b)=>b.n-a.n||a.i-b.i).map(x=>x.v)}
function bumpLabWorkUsage(value){if(!value||value==='other')return;const counts=labWorkUsage();counts[value]=Math.min(9999,Number(counts[value]||0)+1);try{localStorage.setItem(LAB_WORK_COUNT_KEY,JSON.stringify(counts))}catch{}}
// أنواع معملية إضافية (طقوم، ابتسامة، جسر، واقي ليلي) تُضاف للقائمة قبل «إجراء آخر» + حاوية الأزرار السريعة
function ensureLabWorkOptions(){
  const select=$('labWorkType');if(!select||select.dataset.extended)return;select.dataset.extended='1';
  const other=[...select.options].find(o=>o.value==='other');
  ['جسر','طقم كامل','طقم جزئي','تصميم ابتسامة','واقي ليلي'].forEach(v=>{if(![...select.options].some(o=>o.value===v)){const o=new Option(v,v);select.insertBefore(o,other||null)}});
  if(!$('labWorkChips')){const box=document.createElement('div');box.id='labWorkChips';box.className='lab-work-chips';box.setAttribute('role','group');select.closest('.lab-payment-grid')?.insertAdjacentElement('beforebegin',box);box.addEventListener('click',event=>{const chip=event.target.closest('[data-lab-work]');if(!chip)return;select.value=chip.dataset.labWork;select.dispatchEvent(new Event('change',{bubbles:true}))})}
}
// تذكير متابعة الحالة: يختاره الطبيب هنا ويظهر للممرضة في شاشة الخطة السريعة عند حلوله
let labFollowUpDays=0;
function labFollowUpTime(){
  const custom=$('labFollowUpDate')?.value;
  if(labFollowUpDays===-1&&custom){const [y,m,d]=custom.split('-').map(Number);return new Date(y,m-1,d,9,0,0,0).getTime()}
  if(labFollowUpDays>0){const at=new Date();at.setDate(at.getDate()+labFollowUpDays);at.setHours(9,0,0,0);return at.getTime()}
  return 0;
}
function renderLabFollowUp(){
  let box=$('labFollowUpRow');
  if(!box){box=document.createElement('div');box.id='labFollowUpRow';box.className='lab-followup-row';$('labWorkType')?.closest('.lab-payment-grid')?.insertAdjacentElement('afterend',box);
    box.addEventListener('click',event=>{const chip=event.target.closest('[data-followup]');if(!chip)return;labFollowUpDays=Number(chip.dataset.followup);renderLabFollowUp();if(labFollowUpDays===-1)$('labFollowUpDate')?.focus()})}
  const en=lang==='en',opts=[[0,en?'No reminder':'بدون'],[3,en?'3 days':'3 أيام'],[7,en?'1 week':'أسبوع'],[14,en?'2 weeks':'أسبوعين'],[-1,en?'Pick a date':'تاريخ محدد']];
  const keep=$('labFollowUpDate')?.value||'';
  box.innerHTML=`<span class="lab-followup-label">⏰ ${en?'Follow-up reminder for the dental assistant':'تذكير متابعة لمساعدة الطبيب'}</span><div class="lab-work-chips">${opts.map(([d,l])=>`<button type="button" class="lab-work-chip${labFollowUpDays===d?' on':''}" data-followup="${d}" aria-pressed="${labFollowUpDays===d}">${l}</button>`).join('')}${labFollowUpDays===-1?`<input id="labFollowUpDate" type="date" min="${today()}" value="${escapeHtml(keep)}" aria-label="${en?'Follow-up date':'تاريخ المتابعة'}">`:''}</div>`;
}
/* نموذج المعمل الأبسط (طلب د. يحيى 2026-12-29): المعامل والمواد أزرار ظاهرة بدل القائمة المنسدلة؛ القائمة نفسها تبقى مصدر القيمة والتحقق */
const LAB_MATERIAL_CHIPS=[['زركون','Zirconia'],['E-max','E-max'],['PFM','PFM'],['مؤقت','Temporary']];
/* معامل أُدخلت يدويًا من قبل (من حالات المعمل المحمّلة + آخر معمل على هذا الجهاز): تظهر أزرارًا جاهزة؛ تُحفظ كـ«معمل آخر» باسمها كما كانت */
function extraLabNames(){
  const select=$('labNameSelect'),known=new Set([...(select?.options||[])].map(option=>option.value)),counts=new Map();
  const add=name=>{const clean=String(name||'').trim().slice(0,100);if(clean&&!known.has(clean))counts.set(clean,(counts.get(clean)||0)+1)};
  [...(labCasesState?.cases||[]),...((typeof operationsCenter!=='undefined'&&operationsCenter?.labCases)||[])].forEach(item=>{if(item?.labName==='other')add(item.customLabName)});
  try{add(localStorage.getItem(LAST_LAB_KEY))}catch{}
  return [...counts.entries()].sort((x,y)=>y[1]-x[1]).slice(0,6).map(entry=>entry[0]);
}
function setLabUnits(value){labUnitsManuallyChanged=true;$('labUnitsInput').value=String(Math.max(1,Math.min(99,Number(value)||1)));renderLabNameChips()}
function renderLabNameChips(){
  const select=$('labNameSelect'),material=$('labMaterialInput'),units=$('labUnitsInput');if(!select||!material||!units)return;
  const en=lang==='en',custom=$('labCustomNameInput');
  let box=$('labNameChips');
  if(!box){
    box=document.createElement('div');box.id='labNameChips';box.className='lab-work-chips lab-name-chips';box.setAttribute('role','group');
    select.closest('label').insertAdjacentElement('afterend',box);select.closest('label').classList.add('lab-select-chipped');$('labWorkType')?.closest('label')?.classList.add('lab-select-chipped');
    box.addEventListener('click',event=>{
      const chip=event.target.closest('[data-lab-name],[data-lab-extra],[data-lab-new]');if(!chip)return;
      if(chip.dataset.labName!==undefined){select.value=select.value===chip.dataset.labName?'':chip.dataset.labName;custom.value=''}
      else if(chip.dataset.labExtra!==undefined){const same=select.value==='other'&&custom.value.trim()===chip.dataset.labExtra;select.value=same?'':'other';custom.value=same?'':chip.dataset.labExtra}
      else{select.value='other';custom.value=''}
      select.dispatchEvent(new Event('change',{bubbles:true}));
      if(chip.dataset.labNew!==undefined)custom.focus();
    });
    custom.addEventListener('input',renderLabNameChips);
  }
  const extras=extraLabNames(),typed=custom.value.trim(),isOther=select.value==='other';
  box.setAttribute('aria-label',en?'Laboratory':'المعمل');
  box.innerHTML=`<span class="lab-chips-label">🏭 ${en?'Laboratory':'المعمل'}</span>`
    +[...select.options].filter(option=>option.value&&option.value!=='other').map(option=>`<button type="button" class="lab-work-chip${option.value===select.value?' on':''}" data-lab-name="${escapeHtml(option.value)}" aria-pressed="${option.value===select.value}">${escapeHtml(option.textContent)}</button>`).join('')
    +extras.map(name=>{const on=isOther&&typed===name;return `<button type="button" class="lab-work-chip${on?' on':''}" data-lab-extra="${escapeHtml(name)}" aria-pressed="${on}">${escapeHtml(name)}</button>`}).join('')
    +`<button type="button" class="lab-work-chip lab-chip-add${isOther&&!extras.includes(typed)?' on':''}" data-lab-new aria-pressed="${isOther&&!extras.includes(typed)}">＋ ${en?'New lab':'معمل جديد'}</button>`;
  // اسم المعمل الجديد يظهر فقط عند «معمل جديد» (لا عند اختيار معمل محفوظ من الأزرار)
  $('labCustomNameLabel').hidden=!(isOther&&!extras.includes(typed));
  let unitBox=$('labUnitsChips');
  if(!unitBox){
    unitBox=document.createElement('div');unitBox.id='labUnitsChips';unitBox.className='lab-work-chips lab-units-chips';unitBox.setAttribute('role','group');
    const label=units.closest('label'),stepper=label.querySelector('.lab-payment-units');
    label.insertAdjacentElement('beforebegin',unitBox);unitBox.innerHTML='<span class="lab-chips-label"></span><span class="lab-units-quick"></span>';if(stepper)unitBox.append(stepper);label.classList.add('lab-select-chipped');
    unitBox.addEventListener('click',event=>{const chip=event.target.closest('[data-lab-units]');if(chip)setLabUnits(chip.dataset.labUnits)});
    $('labUnitsMinus')?.addEventListener('click',()=>queueMicrotask(renderLabNameChips));$('labUnitsPlus')?.addEventListener('click',()=>queueMicrotask(renderLabNameChips));
  }
  unitBox.setAttribute('aria-label',en?'Units':'عدد الوحدات');
  unitBox.querySelector('.lab-chips-label').textContent=`🦷 ${en?'Units (teeth)':'عدد الوحدات (الأسنان)'}`;
  unitBox.querySelector('.lab-units-quick').innerHTML=[1,2,3,4,5,6].map(n=>`<button type="button" class="lab-work-chip lab-unit-chip${Number(units.value)===n?' on':''}" data-lab-units="${n}" aria-pressed="${Number(units.value)===n}">${n}</button>`).join('');
  let mats=$('labMaterialChips');
  if(!mats){
    mats=document.createElement('div');mats.id='labMaterialChips';mats.className='lab-work-chips lab-material-chips';mats.setAttribute('role','group');
    const matLabel=material.closest('label'),shadeLabel=$('labShadeInput')?.closest('label');
    matLabel.insertAdjacentElement('beforebegin',mats);
    // المادة الأخرى واللون اختياريان: تحت «تفاصيل اختيارية» حتى تبقى البطاقة ضغطات فقط
    const more=document.createElement('details');more.id='labMoreDetails';more.className='lab-more-details';more.innerHTML='<summary id="labMoreSummary"></summary><div class="lab-more-grid"></div>';
    mats.insertAdjacentElement('afterend',more);more.querySelector('.lab-more-grid').append(matLabel,...(shadeLabel?[shadeLabel]:[]));
    mats.addEventListener('click',event=>{const chip=event.target.closest('[data-lab-material]');if(!chip)return;material.value=material.value.trim()===chip.dataset.labMaterial?'':chip.dataset.labMaterial;renderLabNameChips()});
    material.addEventListener('input',renderLabNameChips);
  }
  mats.setAttribute('aria-label',en?'Material':'المادة');
  $('labMoreSummary').textContent=en?'Optional details: other material · shade':'تفاصيل اختيارية: مادة أخرى · درجة اللون';
  mats.innerHTML=`<span class="lab-chips-label">💎 ${en?'Material':'المادة'}</span>`+LAB_MATERIAL_CHIPS.map(([ar,english])=>`<button type="button" class="lab-work-chip${material.value.trim()===ar?' on':''}" data-lab-material="${escapeHtml(ar)}" aria-pressed="${material.value.trim()===ar}">${escapeHtml(en?english:ar)}</button>`).join('');
}
function renderLabWorkChips(){
  ensureLabWorkOptions();renderLabFollowUp();renderLabNameChips();
  const box=$('labWorkChips');if(!box)return;box.setAttribute('aria-label',lang==='en'?'Quick case type':'اختيار سريع لنوع الحالة');const current=$('labWorkType').value,label=v=>lang==='en'?(LAB_WORK_EN[v]||v):v;
  box.innerHTML=labWorkTypesByUsage().map(v=>`<button type="button" class="lab-work-chip${v===current?' on':''}" data-lab-work="${escapeHtml(v)}" aria-pressed="${v===current}">${escapeHtml(label(v))}</button>`).join('')+`<button type="button" class="lab-work-chip${current==='other'?' on':''}" data-lab-work="other" aria-pressed="${current==='other'}">${lang==='en'?'Other':'آخر'}</button>`;
}
function applyLabPrefill(patientId){
  // التعبئة المباشرة لنفس المريض أولًا، وإلا المحفوظة له بعد استكمال خلفي (تُستهلك مرة واحدة)
  const stored=takeStoredLabPrefill(patientId);
  if(stored&&!(pendingLabPrefill&&pendingLabPrefill.patientId===String(patientId)))pendingLabPrefill={...stored,patientId:String(patientId)};
  const fill=pendingLabPrefill;pendingLabPrefill=null;if(!fill||fill.patientId!==String(patientId))return;
  const select=$('labNameSelect'),known=[...select.options].some(o=>o.value===fill.name);
  if(fill.name){select.value=known?fill.name:'other';$('labCustomNameLabel').hidden=known;if(!known)$('labCustomNameInput').value=String(fill.name).slice(0,100)}
  if(fill.work){const known=[...$('labWorkType').options].some(o=>o.value===fill.work);$('labWorkType').value=known?fill.work:'other';$('labCustomWorkLabel').hidden=known;if(!known)$('labCustomWorkInput').value=String(fill.work).slice(0,120)}
  if(fill.material)$('labMaterialInput').value=String(fill.material).slice(0,80);
  if(fill.shade)$('labShadeInput').value=String(fill.shade).slice(0,50);
  $('labSentNowCheck').checked=Boolean(fill.sentNow);
  // تذكير المتابعة المختار في شاشة «مكتمل» (بدون/3 أيام/أسبوع/أسبوعين)
  const followUp=Number(fill.followUpDays||0);
  if([3,7,14].includes(followUp)){labFollowUpDays=followUp;renderLabFollowUp()}
}
/* QA3: اختيارات المعمل من «مكتمل» تبقى مرتبطة بمعرّف المريض إذا اكتمل الإرسال في الخلفية بعد فشل الحفظ،
   فتُطبّق عند فتح نموذج المعمل من صف المريض. الذاكرة + sessionStorage، بلا أسماء مرضى (معرّف داخلي واختيارات المعمل فقط). */
const LAB_PREFILL_TTL=12*60*60*1000;
const labPrefillStoreKey=()=>`bestcare_lab_prefill_${ACTIVE_CLINIC_ID}`;
let labPrefillByPatient=null;
function labPrefillStore(){
  if(!labPrefillByPatient){labPrefillByPatient=new Map();try{Object.entries(JSON.parse(sessionStorage.getItem(labPrefillStoreKey())||'{}')||{}).forEach(([id,fill])=>{if(fill&&Date.now()-Number(fill.at||0)<LAB_PREFILL_TTL)labPrefillByPatient.set(String(id),fill)})}catch{}}
  return labPrefillByPatient;
}
function persistLabPrefillStore(){try{const store=labPrefillStore();if(store.size)sessionStorage.setItem(labPrefillStoreKey(),JSON.stringify(Object.fromEntries(store)));else sessionStorage.removeItem(labPrefillStoreKey())}catch{}}
function keepLabPrefillForPatient(patientId,fill){
  if(!fill)return;
  const clean={patientId:String(patientId),name:String(fill.name||'').slice(0,100),work:String(fill.work||'').slice(0,120),material:String(fill.material||'').slice(0,80),shade:String(fill.shade||'').slice(0,50),sentNow:Boolean(fill.sentNow),followUpDays:Number(fill.followUpDays||0),at:Date.now()};
  labPrefillStore().set(String(patientId),clean);persistLabPrefillStore();
}
function storedLabPrefill(patientId){const fill=labPrefillStore().get(String(patientId));return fill&&Date.now()-Number(fill.at||0)<LAB_PREFILL_TTL?fill:null}
function takeStoredLabPrefill(patientId){const fill=storedLabPrefill(patientId);if(labPrefillStore().delete(String(patientId)))persistLabPrefillStore();return fill}
function renderLabTeethLine(){
  const strip=$('labPatientIdentity');if(!strip)return;
  let line=$('labTeethLine');
  if(!pendingLabTeeth.length){line?.remove();return}
  if(!line){line=document.createElement('small');line.id='labTeethLine';line.className='lab-teeth-line';strip.insertAdjacentElement('afterend',line)}
  line.textContent=`🦷 ${lang==='en'?'Teeth':'الأسنان'}: ${pendingLabTeeth.join(lang==='en'?', ':'، ')}`;
}
function changeLabUnits(delta){labUnitsManuallyChanged=true;$('labUnitsInput').value=String(Math.max(1,Math.min(99,Number($('labUnitsInput').value||1)+delta)))}
function resetLabCaseEditor(){
  labUnitsManuallyChanged=false;
  pendingLabTeeth=[];renderLabTeethLine();
  $('labWorkType').value='';
  $('labCustomWorkInput').value='';
  $('labCustomWorkLabel').hidden=true;
  $('labNameSelect').value='';
  $('labCustomNameInput').value='';
  $('labCustomNameLabel').hidden=true;
  $('labUnitsInput').value='1';
  $('labMaterialInput').value='';
  $('labShadeInput').value='';
  $('labSentNowCheck').checked=false;
  labFollowUpDays=0;if($('labFollowUpDate'))$('labFollowUpDate').value='';
  $('labCaseError').textContent='';
}
function collectLabCaseDraft(){
  const workType=$('labWorkType').value;
  const customWork=$('labCustomWorkInput').value.trim();
  if(!workType)return{error:lang==='en'?'Choose the laboratory case type.':'اختر نوع حالة المعمل.',focus:'labWorkType'};
  if(workType==='other'&&!customWork)return{error:lang==='en'?'Enter the required laboratory procedure.':'اكتب الإجراء المعملي المطلوب.',focus:'labCustomWorkInput'};
  const labName=$('labNameSelect').value,customLabName=$('labCustomNameInput').value.trim();
  if(!labName)return{error:lang==='en'?'Choose the dental laboratory.':'اختر اسم معمل الأسنان.',focus:'labNameSelect'};
  if(labName==='other'&&!customLabName)return{error:lang==='en'?'Enter the other laboratory name.':'اكتب اسم المعمل الآخر.',focus:'labCustomNameInput'};
  const units=Math.max(1,Math.min(99,Number($('labUnitsInput').value||1)));
  const followUpAt=labFollowUpTime();
  const procedureName=workType==='other'?customWork:workType;
  return{labName,customLabName:labName==='other'?customLabName:'',items:[{code:'direct-lab-entry',name:procedureName,quantity:units,...(pendingLabTeeth.length?{teeth:[...pendingLabTeeth]}:{})}],units,material:$('labMaterialInput').value.trim(),shade:$('labShadeInput').value.trim(),status:$('labSentNowCheck').checked?'sent':'pending_send',sentAt:$('labSentNowCheck').checked?Date.now():0,...(followUpAt?{followUpAt}:{})};
}
async function createLabCase(patient,draft){
  const resolvedPatient=patientWithDirectoryIdentity(patient);
  const response=await request(`/api/lab-cases?clinic=${encodeURIComponent(ACTIVE_CLINIC_ID)}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...draft,clinicId:ACTIVE_CLINIC_ID,clinicName:currentClinic?.name||'',roomNumber:currentClinic?.roomNumber||'',doctorName:currentClinic?.doctorName||authUser?.displayName||'',patient:{id:patient.id,name:resolvedPatient.name,file:resolvedPatient.file,phone:resolvedPatient.phone},sourceDate:selectedDate})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok){
    const error=new Error(data.duplicate?(lang==='en'?'An active laboratory case already exists for this patient and procedure.':'توجد حالة معمل نشطة مسجلة مسبقًا لنفس المريض والإجراء.'):(data.error||(lang==='en'?'Could not create the laboratory case.':'تعذر إنشاء حالة المعمل')));
    error.code=data.code||'';
    error.duplicateCase=data.case||null;
    throw error;
  }
  if(data.case)labCasesState.cases=[data.case,...labCasesState.cases.filter(item=>item.id!==data.case.id)];
  labCasesState.revision=Number(data.revision||labCasesState.revision);labCasesState.updatedAt=Number(data.updatedAt||Date.now());labCasesState.lastFetchedAt=Date.now();
  return data.case;
}
async function saveLabCase(){
  const patient=patientById(pendingLabPatientId);if(!patient)return;
  const draft=collectLabCaseDraft();
  if(draft.error){$('labCaseError').textContent=draft.error;$(draft.focus)?.focus();return}
  try{const chosen=draft.labName==='other'?draft.customLabName:draft.labName;if(chosen)localStorage.setItem(LAST_LAB_KEY,chosen)}catch{}
  bumpLabWorkUsage($('labWorkType').value);
  const button=$('saveLabCaseBtn'),original=button.textContent;
  button.disabled=true;button.textContent=lang==='en'?'Saving…':'جارٍ الحفظ…';$('labCaseError').textContent='';
  try{
    try{
      await createLabCase(patient,draft);
    }catch(error){
      if(error.code!=='DUPLICATE_LAB_CASE')throw error;
      const duplicate=error.duplicateCase;
      const existingWork=(duplicate?.items||[]).map(item=>item.name).filter(Boolean).join('، ');
      const proceed=confirm(lang==='en'?`Warning: this patient already has an active laboratory case${existingWork?` (${existingWork})`:''}.\n\nCreate an additional case anyway?`:`تنبيه: توجد حالة معمل نشطة لهذا المريض${existingWork?` (${existingWork})`:''}.\n\nهل تريد إنشاء حالة إضافية رغم ذلك؟`);
      if(!proceed)throw error;
      await createLabCase(patient,{...draft,allowDuplicate:true});
    }
    const completionFollowUp=pendingLabCompletionFollowUp;pendingLabCompletionFollowUp=null;
    closeModal('labCaseModal');
    pendingLabPatientId=null;
    renderTable();
    toast(lang==='en'?'Laboratory case added':'تمت إضافة حالة المعمل',`${firstName(patient.name)} · ${procedureDisplayName(draft.items[0].name)} · ${draft.units} ${lang==='en'?(draft.units===1?'unit':'units'):(draft.units===1?'وحدة':'وحدات')}`);
    if(completionFollowUp)await continuePatientCompletionAction(completionFollowUp);
  }catch(error){
    console.error('Direct lab case creation failed',error);
    $('labCaseError').textContent=error.message||(lang==='en'?'Could not save the laboratory case. Check the connection and try again.':'تعذر حفظ حالة المعمل. تحقق من الاتصال ثم حاول مرة أخرى.');
  }finally{button.disabled=false;button.textContent=original}
}
// Ready guidance notes for administration. A payment order can be sent with a
// note alone (e.g. "as per the quotation") without picking procedures.
const PAYMENT_NOTE_PRESETS=[
  {ar:'حسب عرض السعر',en:'As per the price quotation'},
  {ar:'حسب الخطة العلاجية',en:'As per the treatment plan'},
  {ar:'تم إرسال فاتورته سابقًا',en:'Invoice already sent before'}
];
function ensurePaymentNoteField(){
  let field=$('paymentNoteField');
  if(field)return field;
  const label=$('paymentItemsLabel');if(!label)return null;
  field=document.createElement('div');field.id='paymentNoteField';field.className='payment-note-field';
  field.innerHTML=`<div class="payment-note-head"><strong id="paymentNoteTitle"></strong><small id="paymentNoteHelp"></small></div><div class="payment-note-presets" role="group" aria-labelledby="paymentNoteTitle">${PAYMENT_NOTE_PRESETS.map((preset,index)=>`<button type="button" class="payment-note-chip" data-payment-note-preset="${index}" aria-pressed="false"></button>`).join('')}</div><input id="paymentNoteInput" class="payment-note-input" type="text" maxlength="80" autocomplete="off">`;
  label.before(field);
  field.addEventListener('click',event=>{
    const chip=event.target.closest('[data-payment-note-preset]');if(!chip)return;
    const preset=PAYMENT_NOTE_PRESETS[Number(chip.dataset.paymentNotePreset)];if(!preset)return;
    const input=$('paymentNoteInput'),text=lang==='en'?preset.en:preset.ar;
    input.value=input.value.trim()===text?'':text;
    syncPaymentNoteChips();
  });
  $('paymentNoteInput').addEventListener('input',syncPaymentNoteChips);
  syncPaymentNoteText();
  return field;
}
function syncPaymentNoteText(){
  if(!$('paymentNoteField'))return;
  const en=lang==='en';
  $('paymentNoteTitle').textContent=en?'Guidance note for administration':'ملاحظة توجيهية للإدارة';
  $('paymentNoteHelp').textContent=en?'Optional. Pick a ready note or write one. A note alone is enough to send the payment order.':'اختيارية. اختر ملاحظة جاهزة أو اكتب ملاحظتك. تكفي الملاحظة وحدها لإرسال أمر الدفع دون اختيار إجراء.';
  $('paymentNoteInput').placeholder=en?'Write a note for administration':'اكتب ملاحظة للإدارة';
  $('paymentNoteInput').setAttribute('aria-label',en?'Guidance note for administration':'ملاحظة توجيهية للإدارة');
  document.querySelectorAll('[data-payment-note-preset]').forEach(chip=>{const preset=PAYMENT_NOTE_PRESETS[Number(chip.dataset.paymentNotePreset)];chip.textContent=en?preset.en:preset.ar});
  syncPaymentNoteChips();
}
function syncPaymentNoteChips(){
  const value=String($('paymentNoteInput')?.value||'').trim();
  document.querySelectorAll('[data-payment-note-preset]').forEach(chip=>{
    const preset=PAYMENT_NOTE_PRESETS[Number(chip.dataset.paymentNotePreset)];
    const active=Boolean(preset)&&(value===preset.ar||value===preset.en);
    chip.classList.toggle('is-active',active);chip.setAttribute('aria-pressed',String(active));
  });
  syncPaymentPlanChoice();
}
function resetPaymentProcedureEditor(){
  ensurePaymentNoteField();
  resetPaymentTeeth();
  renderPaymentProcedureOptions();
  $('paymentOtherCheck').checked=false;
  $('paymentOtherInput').value='';
  $('paymentOtherQuantity').value='1';
  $('paymentOtherFree').checked=false;
  $('paymentDiscountInput').value='';
  if($('paymentNoteInput')){$('paymentNoteInput').value='';syncPaymentNoteChips()}
}
function collectPaymentItems(){
  const items=paymentProcedureCatalog().flatMap(item=>{
    if(!document.querySelector(`[data-payment-select="${item.id}"]`)?.checked)return[];
    const quantity=Math.max(1,Math.min(99,Number(document.querySelector(`[data-payment-quantity="${item.id}"]`)?.value||1)));
    const free=Boolean(document.querySelector(`[data-payment-free="${item.id}"]`)?.checked);
    const teeth=paymentTeethByProcedure.get(item.id)||[];
    const price=paymentPriceFor(item,free);
    const line=(qty,lineTeeth,linePrice,lineFree)=>({code:item.id,name:item.name,quantity:qty,free:lineFree||linePrice.priceSource==='plan_included',beforePrice:linePrice.beforePrice,afterPrice:linePrice.afterPrice,unitPrice:linePrice.unitPrice,priceSource:linePrice.priceSource,...(linePrice.fromPlan?{fromPlan:true}:{}),...(lineTeeth.length?{teeth:[...lineTeeth]}:{})});
    const part=free?null:paymentFreeByProcedure.get(item.id),freeQty=part?Math.min(quantity,Math.max(0,Number(part.quantity)||0)):0;
    if(freeQty>0&&freeQty<quantity){
      const freeTeeth=(part.teeth||[]).filter(tooth=>teeth.includes(tooth)),paidTeeth=teeth.filter(tooth=>!freeTeeth.includes(tooth));
      return [line(quantity-freeQty,paidTeeth,price,false),line(freeQty,freeTeeth,paymentPriceFor(item,true),true)];
    }
    return [line(quantity,teeth,freeQty>=quantity&&freeQty>0?paymentPriceFor(item,true):price,free||(freeQty>=quantity&&freeQty>0))];
  });
  if($('paymentOtherCheck').checked){
    const name=$('paymentOtherInput').value.trim();
    if(!name)return {error:lang==='en'?'Write the other procedure name.':'اكتب اسم الإجراء الآخر.'};
    const free=$('paymentOtherFree').checked;
    items.push({code:'other',name,quantity:Math.max(1,Math.min(99,Number($('paymentOtherQuantity').value||1))),free,beforePrice:free?0:'',afterPrice:free?0:''});
  }
  return {items,discount:$('paymentDiscountInput').value.trim(),note:String($('paymentNoteInput')?.value||'').trim().slice(0,80)};
}
async function updatePaymentCatalogFromSettings({notify=true}={}){
  const button=$('paymentCatalogRefreshBtn');
  button?.classList.add('is-loading');
  if(button)button.textContent=lang==='en'?'Updating…':'جارٍ التحديث…';
  try{
    await refreshTreatmentCatalog({force:true});
    renderPaymentProcedureOptions(true);
    if(notify)toast(lang==='en'?'Services updated':'تم تحديث الإجراءات والخدمات',lang==='en'?'The payment order now uses the latest settings.':'يستخدم أمر الدفع الآن آخر قائمة محفوظة في الإعدادات.');
  }catch(error){
    if(notify)toast(lang==='en'?'Could not update services':'تعذر تحديث قائمة الخدمات',lang==='en'?'The locally saved list is still available.':'ستبقى القائمة المحفوظة على هذا الجهاز متاحة.');
    console.warn('Payment catalog refresh failed',error);
  }finally{
    button?.classList.remove('is-loading');
    if(button)button.textContent=lang==='en'?'↻ Update list':'↻ تحديث القائمة';
  }
}
function paymentItemsSummary(items,discount='',note=''){
  const parts=(Array.isArray(items)?items:[]).map(item=>`${procedureDisplayName(item.name,item.code)} ×${item.quantity}${item.free?` (${lang==='en'?'Free':'مجاني'})`:''}`);
  if(note)parts.unshift(`${lang==='en'?'Note':'توجيه'}: ${note}`);
  if(discount)parts.push(`${lang==='en'?'Discount':'الخصم'}: ${discount}`);
  return parts.join(lang==='en'?', ':'، ');
}
function paymentPlanNumber(patient,requestedAt){
  const identity=String(patient?.file||patient?.id||'patient').replace(/[^a-zA-Z0-9]/g,'').slice(-8)||'patient';
  const date=new Date(Number(requestedAt)||Date.now()).toISOString().slice(0,10).replaceAll('-','');
  const stamp=(Number(requestedAt)||Date.now()).toString(36).toUpperCase().slice(-7);
  return `TP-PAY-${date}-${identity}-${stamp}`.slice(0,40);
}
function paymentLinkedPlanStatus({priced=false,vatConfirmed=false}={}){return VIEW_MODE==='clinic'&&priced&&vatConfirmed?'submitted':'draft'}
function paymentLinkedPlanItem(item){
  const free=Boolean(item?.free),stored=item?.unitPrice!==''&&item?.unitPrice!==undefined&&Number.isFinite(Number(item?.unitPrice)),before=free?0:(item?.beforePrice??(stored?Number(item.unitPrice):'')),after=free?0:(item?.afterPrice??(stored?Number(item.unitPrice):''));
  return{
    code:String(item?.code||'other').slice(0,50),service:String(item?.name||'').slice(0,160),variant:'',customService:item?.code==='other'?String(item?.name||'').slice(0,160):'',teeth:(Array.isArray(item?.teeth)?item.teeth:[]).filter(tooth=>/^[1-4][1-8]$/.test(String(tooth))).slice(0,32),qty:Math.max(1,Math.min(99,Number(item?.quantity||1))),
    unitPriceBefore:before,unitPriceAfter:after,beforePriceSource:before!==''?'catalog':'',afterPriceSource:after!==''?'catalog':'',priceSource:after!==''?'catalog':'',type:free?'included':'billable',includedLabel:free?(lang==='en'?'Included at no charge':'مجاني ضمن أمر الدفع'):''
  };
}
function paymentPlanPhaseKind(item){
  const code=String(item?.code||'').toLowerCase(),name=String(item?.name||'');
  if(['examination','cosmetic-filling','post-rct-filling','root-canal','root-canal-retreatment','cleaning-standard','cleaning-gbt','periodontal-treatment','smile-analysis','remove-post','place-post','remove-crown','recement-crown','smile-design'].includes(code))return'initial';
  if(/implant-surgery|extraction|bone-graft|sinus-lift|cbct-scan|implant-uncovering|healing-abutment/.test(code)||/زراع.*جراح|خلع|تطعيم عظمي|رفع الجيب|أشعة مقطعية|كشف الزراعة|دعامة الالتئام/.test(name))return'implant';
  if(/crown|veneer|post|temporary|smile-design|implant-impression|implant-temporary|implant-prosthetic-abutment/.test(code)||/تاج|تركيب|تركيبة|فينير|وتد|طبعة|مسح رقمي|تصميم ابتسامة|دعامة زراعة للتركيب/.test(name))return'prosthetic';
  return'initial';
}
function paymentLinkedPlanPhases(items){
  const phases=[
    {index:0,kind:'initial',title:lang==='en'?'Preliminary treatment':'المعالجات الأولية',deferred:false,estimatedVisits:'',estimatedDuration:'',items:[]},
    {index:1,kind:'implant',title:lang==='en'?'Surgery and implants':'الجراحة والزراعة',deferred:false,estimatedVisits:'',estimatedDuration:'',items:[]},
    {index:2,kind:'prosthetic',title:lang==='en'?'Prosthetics':'التركيبات',deferred:false,estimatedVisits:'',estimatedDuration:'',items:[]}
  ];
  (Array.isArray(items)?items:[]).forEach(item=>phases.find(phase=>phase.kind===paymentPlanPhaseKind(item)).items.push(paymentLinkedPlanItem(item)));
  phases.forEach(phase=>{if(!phase.items.length)phase.deferred=true});
  return phases;
}
function buildPaymentLinkedTreatmentPlan(patient,items,requestedAt,{vatConfirmed=false}={}){
  const identity=patientWithDirectoryIdentity(patient),doctor=String(currentClinic?.doctorName||authUser?.displayName||authUser?.username||'').trim();
  const planNo=paymentPlanNumber(identity,requestedAt),priced=(Array.isArray(items)?items:[]).every(item=>item.free||(item.beforePrice!==''&&item.beforePrice!==undefined&&item.afterPrice!==''&&item.afterPrice!==undefined)),status=paymentLinkedPlanStatus({priced,vatConfirmed}),submitted=status==='submitted';
  return{
    meta:{planNo,issuedAt:new Date(Number(requestedAt)||Date.now()).toISOString(),validityDays:15,copyType:'patient',revision:1,status,relation:'standalone',parentPlanNo:'',doctorApprovedAt:submitted?Number(requestedAt):0,doctorApprovedBy:submitted?(doctor||'الطبيب'):'',administrationPreparedAt:0,administrationPreparedBy:'',submittedAt:submitted?Number(requestedAt):0,patientAcceptedAt:0,patientAcceptedBy:'',approvedAt:0,approvedBy:'',consentMethod:'',consentEvidenceId:'',consentPlanRevision:0,consentVersion:0,lastPrintedAt:0,rejectedAt:0,rejectedBy:'',rejectionReason:'',cancelledAt:0,cancelledBy:'',cancellationReason:'',sourceType:'payment_order',sourcePaymentRequestedAt:Number(requestedAt)},
    clinic:{nameAr:String(currentClinic?.name||'عيادات أفضل عناية الاستشارية للأسنان'),nameEn:'Best Care Dental Clinics',city:'أبها',address:'',phone:''},
    patient:{fullName:String(identity.name||patient.name||''),fileNo:String(identity.file||patient.file||''),nationalId:String(identity.nationalId||patient.nationalId||''),nationality:'saudi',age:'',mobile:String(identity.phone||patient.phone||'')},
    doctor:{name:doctor,scfhsNo:'',specialty:'طب وإصلاح الأسنان',explainedBy:doctor},
    clinical:{diagnosis:PAYMENT_LINKED_PLAN_DIAGNOSIS,radiographs:'',notes:lang==='en'?'Generated from the doctor-selected payment order procedures.':'أُنشئت من الإجراءات التي حددها الطبيب في أمر الدفع.'},
    phases:paymentLinkedPlanPhases(items),
    alternatives:'',noTreatment:'',risks:'',financial:{vatMode:'borne_by_state',vatConfirmed:Boolean(vatConfirmed),paymentPlan:[]},
    consent:{photoConsent:true,photoConsentRecorded:false,photoConsentDefaultVersion:2,photoConsentAcceptedAt:0,termsVersion:0},
    signatures:{patientSignature:'',signerName:'',guardianRelation:'',doctorName:doctor,doctorSignedAt:submitted?new Date(Number(requestedAt)).toISOString():'',witnessName:'',witnessSignedAt:''}
  };
}
async function indexPaymentLinkedTreatmentPlan(plan,patient){
  const response=await request(`${PLAN_REGISTRY_API}?clinic=${encodeURIComponent(ACTIVE_CLINIC_ID)}`,{
    method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({patient:plan.patient,status:plan.meta.status,planNo:plan.meta.planNo,parentPlanNo:'',relation:'standalone',sourceType:'payment_order',sourcePaymentRequestedAt:Number(plan.meta.sourcePaymentRequestedAt||0),preparedByRole:plan.meta.doctorApprovedAt?'doctor':'',administrationPreparedAt:0,administrationPreparedBy:'',sourcePatientId:String(patient.id),sourceDate:selectedDate,patientAcceptedAt:0,approvedAt:0,photoConsent:true,photoConsentRecorded:false,consentTermsVersion:0,lastPrintedAt:0})
  });
  const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'تعذر فهرسة الخطة العلاجية');
}
async function verifyPaymentLinkedTreatmentPlan(params,planNo){
  const verifyParams=new URLSearchParams(params);verifyParams.set('planNo',String(planNo||''));
  const response=await request(`${PLAN_API}?${verifyParams.toString()}`,{},20000),data=await response.json().catch(()=>({}));
  if(!response.ok||!data.exists||String(data.plan?.meta?.planNo||'')!==String(planNo||''))throw new Error(data.error||'تعذر التحقق من حفظ الخطة المرتبطة بأمر الدفع');
  return data.plan;
}
async function indexPaymentLinkedTreatmentPlanWithRetry(plan,patient){
  let lastError;
  for(let attempt=0;attempt<3;attempt+=1){
    try{await indexPaymentLinkedTreatmentPlan(plan,patient);return true}catch(error){lastError=error}
    if(attempt<2)await new Promise(resolve=>setTimeout(resolve,350*(attempt+1)));
  }
  console.warn('Payment-linked treatment plan registry update pending',lastError);
  return false;
}
async function ensureTreatmentPlanFromPayment(patient,items,requestedAt,{vatConfirmed=false}={}){
  if(!patient||!Array.isArray(items)||!items.length)return null;
  const identity=patientWithDirectoryIdentity(patient),params=new URLSearchParams({patientId:String(patient.id),date:selectedDate,clinic:ACTIVE_CLINIC_ID});
  if(identity.file)params.set('fileNo',identity.file);if(identity.phone)params.set('mobile',identity.phone);if(identity.nationalId)params.set('nationalId',identity.nationalId);
  const existingResponse=await request(`${PLAN_API}?${params.toString()}`,{},20000),existing=await existingResponse.json().catch(()=>({}));
  if(!existingResponse.ok)throw new Error(existing.error||'تعذر التحقق من الخطط الحالية');
  if(existing.exists&&existing.plan){
    return{created:false,status:String(existing.plan.meta?.status||'draft'),planNo:String(existing.plan.meta?.planNo||''),carriedForward:Boolean(existing.carriedForward)};
  }
  const plan=buildPaymentLinkedTreatmentPlan(identity,items,requestedAt,{vatConfirmed});
  const savedResponse=await request(`${PLAN_API}?${params.toString()}`,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({plan,createIfMissing:true})},30000),saved=await savedResponse.json().catch(()=>({}));
  if(!savedResponse.ok)throw new Error(saved.error||'تعذر إنشاء الخطة من أمر الدفع');
  if(saved.existing&&saved.plan){
    return{created:false,status:String(saved.plan.meta?.status||'draft'),planNo:String(saved.plan.meta?.planNo||''),carriedForward:Boolean(saved.carriedForward)};
  }
  await verifyPaymentLinkedTreatmentPlan(params,plan.meta.planNo);
  const indexed=await indexPaymentLinkedTreatmentPlanWithRetry(plan,patient);
  return{created:true,status:plan.meta.status,planNo:plan.meta.planNo,carriedForward:false,registryPending:!indexed};
}
function syncPaymentPlanChoice(){syncPaymentPlanChoiceCore();syncPlanNeededChoiceState()}
// A procedure priced from the approved plan is already in the signed plan: only procedures outside it need an addendum.
function paymentSelectionOutsidePlan(){const selection=collectPaymentItems(),items=Array.isArray(selection.items)?selection.items:[];if(!items.length)return false;if(paymentPlanPrices.loading||paymentPlanPrices.failed||!paymentPlanPrices.planNo)return true;return items.some(item=>!paymentPlanPrices.prices.has(item.code))}
function paymentSelectionHasProcedures(){const selection=collectPaymentItems();return Array.isArray(selection.items)&&selection.items.length>0}
function syncPaymentPlanChoiceCore(){
  const input=$('planDraftCheck'),title=$('planDraftChoiceTitle'),help=$('planDraftChoiceHelp'),choice=input?.closest('.completion-choice'),vatField=$('paymentPlanVatField'),vatInput=$('paymentPlanVatConfirmedCheck');if(!input||!title||!help)return;
  const patient=patientById(pendingCompletionId),hasExistingPlan=Boolean(patient&&effectiveTreatmentPlanStatus(patient)),autoLinked=Boolean($('paymentRequiredCheck')?.checked&&patient&&!hasExistingPlan&&paymentSelectionHasProcedures());
  if(autoLinked){
    input.dataset.autoLinked='1';input.checked=true;input.disabled=true;choice?.classList.add('is-auto-linked');
    title.textContent=lang==='en'?'Treatment plan linked automatically':'خطة علاجية مرتبطة تلقائيًا';
    help.textContent=lang==='en'?'The selected procedures will become a treatment plan. With complete prices and tax confirmation, it is ready for administration sharing and patient signature.':'ستتحول إجراءات أمر الدفع إلى خطة علاجية؛ ومع اكتمال الأسعار وتأكيد المعالجة الضريبية تصبح جاهزة لمشاركة الإدارة وتوقيع المريض.';
    if(vatField)vatField.hidden=VIEW_MODE!=='clinic';
  }else{
    const wasAutomatic=input.dataset.autoLinked==='1';delete input.dataset.autoLinked;input.disabled=false;choice?.classList.remove('is-auto-linked');if(wasAutomatic)input.checked=false;
    title.textContent=hasExistingPlan?(lang==='en'?'Add an additional treatment plan':'إضافة خطة علاجية إضافية'):(lang==='en'?'Create a treatment plan draft':'إنشاء مسودة خطة علاجية');
    // A signed plan is protected: new paid procedures go to an addendum the patient signs.
    const signedPlan=hasExistingPlan&&effectiveTreatmentPlanStatus(patient)==='approved_signed',suggestAddendum=Boolean(signedPlan&&$('paymentRequiredCheck')?.checked&&paymentSelectionOutsidePlan());
    if(suggestAddendum&&input.dataset.addendumSuggested!=='1'){input.checked=true;input.dataset.addendumSuggested='1'}else if(!suggestAddendum&&input.dataset.addendumSuggested==='1'){input.checked=false;delete input.dataset.addendumSuggested}
    choice?.classList.toggle('is-suggested',suggestAddendum);
    help.textContent=suggestAddendum?(lang==='en'?'The current plan is signed and protected. These procedures go into a new addendum, with their teeth, sent to the patient to sign.':'الخطة الحالية موقّعة ومحمية؛ تُضاف هذه الإجراءات بأسنانها في ملحق جديد يُرسل للمريض للتوقيع.'):hasExistingPlan?(lang==='en'?'Creates a new addendum without changing or overwriting the existing plan.':'ينشئ خطة إلحاقية برقم جديد دون تعديل الخطة السابقة أو الكتابة عليها.'):(lang==='en'?'Open the plan form after saving so the doctor can complete and approve it.':'يفتح نموذج الخطة بعد الحفظ ليكمله الطبيب ثم يعتمده ويرسله للإدارة');
    if(vatField)vatField.hidden=true;if(vatInput)vatInput.checked=false;
  }
}
function syncCompletionLabOrderChoice(patient=patientById(pendingCompletionId)){
  const choice=$('labOrderChoice'),input=$('labOrderCheck');if(!choice||!input)return;
  const selected=collectPaymentItems(),items=Array.isArray(selected.items)?selected.items:[];
  const requiresLab=Boolean($('paymentRequiredCheck')?.checked&&items.some(paymentItemRequiresLab));
  const hasActiveCase=Boolean(patient&&patientLabCases(patient).length);
  const shouldShow=requiresLab&&!hasActiveCase;
  const wasHidden=choice.hidden;
  choice.hidden=!shouldShow;
  if(!shouldShow)input.checked=false;
  /* طلب د. يحيى 2026-12-27 (يلغي قرار 2026-12-12): عند اختيار تاج أو أي تركيبة يتفعّل أمر المعمل مباشرة،
     فيُفتح نموذجه بعد الحفظ معبّأً بنوع العمل والعدد والأسنان ويبقى اختيار المعمل فقط. يمكن إلغاء التحديد يدويًا. */
  else if(wasHidden)input.checked=true;
}
function syncRootCanalAftercareRequirement(){
  const panel=$('rootCanalAftercareRequirement');if(!panel)return;
  const selection=collectPaymentItems();
  const required=Boolean($('paymentRequiredCheck')?.checked&&rootCanalAftercareRequired(selection.items));
  panel.hidden=!required;
  const choice=$('rootCanalAftercareChoice'),input=$('rootCanalAftercareRecommendationCheck');
  // خيار «إضافة توصية مسكنات» حُذف بقرار د. يحيى (2026-12-11): لا يظهر ولا يُختار. تعليمات العصب نفسها تبقى كما هي.
  if(choice&&input){choice.hidden=true;input.checked=false}
}
function renderCompletionLabOptions(patient){
  const field=$('completionLabField'),list=$('completionLabList');
  if(!field||!list)return;
  const active=patientLabCases(patient);
  if(!active.length){field.hidden=true;list.innerHTML='';syncCompletionLabOrderChoice(patient);return}
  field.hidden=false;
  list.innerHTML=active.map(item=>{
    const laboratory=item.labName==='other'?(item.customLabName||(lang==='en'?'Other laboratory':'معمل آخر')):(item.labName||(lang==='en'?'Laboratory':'المعمل'));
    const work=(item.items||[]).map(entry=>`${procedureDisplayName(entry.name,entry.code)} ×${entry.quantity}`).join(lang==='en'?', ':'، ')||(lang==='en'?'Laboratory case':'حالة معمل');
    const elapsed=labElapsedDays(item);
    return `<div class="completion-lab-item"><div class="completion-lab-copy"><strong>${escapeHtml(laboratory)}</strong><small>${escapeHtml(work)}${elapsed?` · ${escapeHtml(elapsed)}`:''}</small></div><label><span>${lang==='en'?'Delivery stage':'مرحلة التسليم'}</span><select data-completion-lab-status="${escapeHtml(item.id)}" data-completion-lab-clinic="${escapeHtml(item.clinicId||ACTIVE_CLINIC_ID)}" aria-label="${lang==='en'?'Laboratory delivery stage':'مرحلة تسليم حالة المعمل'}">${labStatusOptionsMarkup(item.status)}</select></label></div>`;
  }).join('');
  syncCompletionLabOrderChoice(patient);
}
function collectCompletionLabUpdates(){
  return [...document.querySelectorAll('[data-completion-lab-status]')].map(select=>{
    const item=labCasesState.cases.find(entry=>String(entry.id)===String(select.dataset.completionLabStatus));
    return item&&select.value!==item.status?{id:item.id,clinicId:select.dataset.completionLabClinic||item.clinicId,status:select.value}:null;
  }).filter(Boolean);
}
async function continuePatientCompletionAction({patientId,createPrescription=false,manualPlanDraft=false,hadExistingPlan=false,paymentPlanResult=null,paymentPlanError=null,quickPlanDraft=false}={}){
  const p=patientById(patientId);if(!p)return false;
  /* مسودة الخطة من «مكتمل» تمر عبر الخطة السريعة (طلب د. يحيى 2026-12-29): تُحفظ حالة الإكمال أولًا ثم تُفتح شاشة الخطة السريعة للمريض نفسه */
  if(quickPlanDraft&&!createPrescription){
    await pushState();
    toast(lang==='en'?'Treatment completed — write the quick plan':'اكتمل العلاج — اكتب الخطة السريعة',lang==='en'?'Tap the teeth and procedures; the draft is saved to the patient plan.':'اضغط الأسنان والإجراءات؛ تُحفظ المسودة في خطة المريض.');
    openQuickPlanForPatient(p.id);
    return true;
  }
  if(createPrescription){
    await pushState();
    toast(lang==='en'?(paymentPlanResult?.created?'Plan and prescription ready':manualPlanDraft?'Draft and prescription ready':'Prescription ready'):(paymentPlanResult?.created?'تم تجهيز الخطة والوصفة':manualPlanDraft?'تم تجهيز المسودة والوصفة':'تم تجهيز الوصفة'),lang==='en'?(paymentPlanResult?.created?'The plan is in Treatment Plans. Choose the prescription treatment type now.':'Choose the treatment type, complete the fields, and approve it to notify administration.'):(paymentPlanResult?.created?'أصبحت الخطة في مركز الخطط، واختر الآن نوع علاج الوصفة.':'اختر نوع العلاج وأكمل الحقول، ثم اعتمدها ليصل التنبيه إلى الإدارة.'));
    openPrescription(p.id);
    return true;
  }
  if(manualPlanDraft){
    await pushState();
    toast(lang==='en'?(hadExistingPlan?'Additional plan opened':'Treatment plan draft created'):(hadExistingPlan?'تم فتح خطة إضافية':'تم إنشاء مسودة الخطة'),lang==='en'?(hadExistingPlan?'The additional plan will be saved without changing the previous plan.':'Complete the plan; administration can save and share it for signature without a separate doctor approval step.'):(hadExistingPlan?'ستُحفظ كخطة إلحاقية جديدة دون تعديل الخطة السابقة.':'أكمل بيانات الخطة؛ ويمكن للإدارة حفظها ومشاركتها للتوقيع مباشرة دون اعتماد طبيب منفصل.'));
    openTreatmentPlan(p.id,{newPlan:true});
    return true;
  }
  if(paymentPlanError){
    toast(lang==='en'?'Payment order saved — plan needs retry':'حُفظ أمر الدفع — تعذر تجهيز الخطة',lang==='en'?'Open the treatment plan from the patient row to complete it; the payment order was not lost.':'افتح الخطة من صف المريض لإكمالها؛ لم يُفقد أمر الدفع.');
    return true;
  }
  if(paymentPlanResult?.created){
    toast(paymentPlanResult.status==='submitted'?(lang==='en'?'Payment order and plan sent':'تم إرسال أمر الدفع والخطة'):(lang==='en'?'Payment order and plan draft saved':'حُفظ أمر الدفع ومسودة الخطة'),paymentPlanResult.status==='submitted'?(lang==='en'?'The plan is ready in Treatment Plans for sharing and patient signature.':'الخطة جاهزة في مركز الخطط للمشاركة وتوقيع المريض.'):(lang==='en'?'Administration can open the plan and share it for signature directly.':'يمكن للإدارة فتح الخطة وحفظها ومشاركتها للتوقيع مباشرة.'));
    return true;
  }
  return false;
}
/* قرار المالك 2026-12-12: «مكتمل» يفتح نافذة الخيارات مباشرة، ولا زر «اختيار المنجز» فيها.
   شاشة المنجز (رسم الأسنان) تُفتح بعد اختيار الإجراء المطلوب:
   - «يوجد أمر دفع» ← شاشة المنجز مباشرة ← زر واحد «إكمال أمر الدفع» (يملأ النافذة ثم مراجعة الإكمال والحفظ الآمن القائم).
   - «لا توجد دفعة» / «خطة إضافية» / «يحتاج خطة» ← «هل تريد تسجيل إجراء منجز؟» نعم ← شاشة المنجز ← «تسجيل المنجز وإكمال»؛
     لا ← الإكمال بالخيار نفسه + تنبيه داخل اللوحة للتنسيق والاستقبال «طلب الطبيب: …» (آلية updateAlert القائمة؛ لا رسائل خارجية). */
let pendingDoneRecord=null,completionDoctorRequest=null;
/* خط «مكتمل» السريع (طلب د. يحيى 2026-12-29): زرّان ← شاشة المنجز ← بطاقة تأكيد واحدة. النافذة القديمة بقائمتها تبقى خلف «النافذة الكاملة». */
let completionReviewCancelled=false,lastDoneScreen=null,skipCompletionReviewOnce=false,completionNoteDraft={patientId:'',text:''};
const COMPLETION_CHOICES={
  noPayment:{input:'noPaymentRequiredCheck',ar:'لا توجد دفعة مطلوبة',en:'No payment required'},
  planDraft:{input:'planDraftCheck',ar:'إضافة خطة علاجية إضافية',en:'Add an additional treatment plan'},
  planNeeded:{input:'planNeededCheck',ar:'المريض يحتاج خطة علاجية',en:'Patient needs a treatment plan'}
};
function completionChoiceLabel(key){const choice=COMPLETION_CHOICES[key];return choice?(lang==='en'?choice.en:choice.ar):''}
function hideDoneAsk(){const panel=$('doneAskPanel');if(panel){panel.hidden=true;panel.innerHTML=''}}
function openDoneScreen(mode,choice=''){
  const id=pendingCompletionId;if(!id||typeof window.BestCareDone!=='function')return false;
  lastDoneScreen={patientId:String(id),mode,choice};$('paymentModal')?.classList.add('chart-flow');
  window.BestCareDone(id,{mode,choice,choiceLabel:completionChoiceLabel(choice)});return true;
}
function askRecordDone(choice){
  const id=pendingCompletionId,input=$(COMPLETION_CHOICES[choice]?.input);if(!id||!input)return;
  let panel=$('doneAskPanel');
  if(!panel){panel=document.createElement('div');panel.id='doneAskPanel';panel.className='done-ask-panel';panel.setAttribute('role','group');$('paymentPatientText')?.insertAdjacentElement('afterend',panel)}
  const en=lang==='en';
  panel.innerHTML=`<strong id="doneAskTitle">${escapeHtml(en?'Do you want to record a completed procedure?':'هل تريد تسجيل إجراء منجز؟')}</strong><small>${escapeHtml(completionChoiceLabel(choice))}</small><div class="done-ask-actions"><button type="button" class="primary" data-done-ask="yes">${escapeHtml(en?'Yes — open the chart':'نعم — فتح شاشة المنجز')}</button><button type="button" data-done-ask="no">${escapeHtml(en?'No — complete and notify coordination':'لا — إكمال وتنبيه التنسيق')}</button></div>`;
  panel.setAttribute('aria-labelledby','doneAskTitle');panel.hidden=false;panel.dataset.choice=choice;panel.dataset.patientId=String(id);
  panel.querySelector('[data-done-ask="yes"]')?.focus();
}
async function answerRecordDone(answer){
  const panel=$('doneAskPanel');if(!panel||panel.hidden)return;
  const choice=panel.dataset.choice,id=panel.dataset.patientId;if(!choice||id!==String(pendingCompletionId))return hideDoneAsk();
  hideDoneAsk();
  if(answer==='yes'){completionDoctorRequest=null;openDoneScreen('record',choice);return}
  completionDoctorRequest={patientId:String(id),choice,label:completionChoiceLabel(choice)};pendingDoneRecord=null;
  await confirmPatientCompletion();
}
function ensureFastCompletionLayout(){
  const modal=$('paymentModal'),grid=modal?.querySelector('.completion-choice-grid');if(!grid)return;
  modal.classList.add('fast-done');
  let more=$('completionMore');
  if(!more){more=document.createElement('details');more.id='completionMore';more.className='completion-more';more.innerHTML='<summary id="completionMoreSummary"></summary><div class="completion-choice-grid completion-more-grid"></div>';grid.insertAdjacentElement('afterend',more)}
  const box=more.querySelector('.completion-more-grid'),ids=['planDraftCheck','planNeededCheck','prescriptionCheck'];
  ids.forEach(id=>{const label=$(id)?.closest('.completion-choice');if(label&&label.parentElement!==box)box.append(label)});
  const note=$('completionFlowNote');if(note&&note.parentElement!==more)more.append(note);
  $('completionMoreSummary').textContent=lang==='en'?'More: treatment plan · prescription':'المزيد: خطة علاجية · وصفة';
  more.open=ids.some(id=>$(id)?.checked);
}
function finishPatient(id){
  const p=patientById(id);if(!p)return;
  pendingCompletionId=String(id);
  $('paymentModal')?.classList.remove('chart-flow');lastDoneScreen=null;completionReviewCancelled=false;
  pendingDoneRecord=null;completionDoctorRequest=null;hideDoneAsk();
  renderCompletionSyncRetry();
  $('paymentPatientText').textContent=lang==='en'?`Complete ${firstName(p.name)} and choose the required next actions.`:`اكتمل علاج ${firstName(p.name)} — اختر ما يلزم بعد الإكمال.`;
  $('paymentRequiredCheck').checked=false;
  $('noPaymentRequiredCheck').checked=false;
  $('labOrderCheck').checked=false;
  $('rootCanalAftercareRecommendationCheck').checked=false;
  $('rootCanalAftercareRecommendationCheck').checked=false;
  $('labOrderChoice').hidden=true;
  $('planDraftCheck').checked=false;
  if($('paymentPlanVatConfirmedCheck'))$('paymentPlanVatConfirmedCheck').checked=false;
  syncPaymentPlanChoice();
  resetPlanNeededChoice(p);
  $('prescriptionCheck').checked=false;
  $('paymentActionField').hidden=true;
  resetPaymentProcedureEditor();
  syncRootCanalAftercareRequirement();
  renderCompletionLabOptions(p);
  loadPaymentPlanPrices(p);
  ensureFastCompletionLayout();
  openModal('paymentModal');
  updatePaymentCatalogFromSettings({notify:false});
  // Refresh only the lab collection used by this patient; this does not write
  // appointment state and keeps the existing synchronization cadence intact.
  refreshLabCases({force:true}).then(()=>renderCompletionLabOptions(patientById(id)||p)).catch(()=>{});
}
function openMissingPaymentOrder(id){
  const p=patientById(id);
  if(!p||!paymentMissingAfterCompletion(p))return;
  pendingCompletionId=String(id);
  pendingDoneRecord=null;completionDoctorRequest=null;hideDoneAsk();
  renderCompletionSyncRetry();
  $('paymentPatientText').textContent=lang==='en'?`Complete the remaining payment for ${firstName(p.name)}.`:`استكمل دفع المبلغ المتبقي على المريض ${firstName(p.name)}.`;
  $('paymentRequiredCheck').checked=true;
  $('noPaymentRequiredCheck').checked=false;
  $('labOrderCheck').checked=false;
  $('rootCanalAftercareRecommendationCheck').checked=false;
  $('labOrderChoice').hidden=true;
  $('planDraftCheck').checked=false;
  if($('paymentPlanVatConfirmedCheck'))$('paymentPlanVatConfirmedCheck').checked=false;
  syncPaymentPlanChoice();
  resetPlanNeededChoice(p);
  $('prescriptionCheck').checked=false;
  resetPaymentProcedureEditor();
  $('paymentActionField').hidden=false;
  syncRootCanalAftercareRequirement();
  renderCompletionLabOptions(p);
  loadPaymentPlanPrices(p);
  openModal('paymentModal');
  updatePaymentCatalogFromSettings({notify:false});
  refreshLabCases({force:true}).then(()=>renderCompletionLabOptions(patientById(id)||p)).catch(()=>{});
}
// Review screen shown after "approve completion": lists every choice so the
// doctor can catch a wrong procedure or payment option before anything is saved.
/* طلب المالك 2026-12-12 (رفع صريح للخط الأحمر 7 لهذا النطاق فقط): سعر الوحدة قابل للتعديل في مراجعة أمر الدفع قبل الإرسال للاستقبال.
   الافتراضي: سعر الخطة الموقّعة لبند «من الخطة»، وإلا فارغ. لا يغيّر الكتالوج ولا الخطة المحفوظة. */
function parseReviewPrice(value){
  const text=toLatinDigits(String(value??'')).trim().replace(/[٫,]/g,'.');
  if(!text)return{empty:true,value:null};
  if(!/^\d{1,7}(?:\.\d{1,2})?$/.test(text))return{invalid:true};
  const number=Number(text);
  return Number.isFinite(number)&&number>=0&&number<=1000000?{value:Math.round(number*100)/100}:{invalid:true};
}
function completionReviewProceduresMarkup(procedures){
  const en=lang==='en';
  // «السعر حسب الخطة الموقعة» خيار ظاهر دائمًا لأمر دفع فيه سعر (طلب د. يحيى 2026-12-22)؛ رقم الخطة يُذكر إن كانت معروفة لهذا المريض
  const signedPlan=typeof completionPlanPricing!=='undefined'&&completionPlanPricing.patientId===String(pendingCompletionId||'')&&completionPlanPricing.signed?{planNo:String(completionPlanPricing.planNo||'')}:{planNo:''};
  const priced=procedures.filter(item=>item.editable&&!item.free);
  const priceField=item=>item.editable&&!item.free?`<span class="completion-review-price">${item.fromPlan?`<span class="completion-review-fromplan">${en?'From the plan':'من الخطة'}</span>`:''}<span class="completion-review-stepper"><button type="button" class="completion-review-step" data-review-step="-50" data-review-step-for="${item.index}" aria-label="${escapeHtml(en?`Lower the price of ${item.name} by 50`:`إنقاص سعر ${item.name} بمقدار 50`)}">−</button><input type="text" inputmode="decimal" autocomplete="off" data-review-price="${item.index}" data-default="${escapeHtml(item.price)}" value="${escapeHtml(item.price)}" placeholder="${escapeHtml(item.fromPlan?(en?'No price':'بلا سعر'):(en?'Price list':'سعر القائمة'))}" aria-label="${escapeHtml(en?`Unit price for ${item.name} (SAR)`:`سعر الوحدة لـ ${item.name} (ريال)`)}"><button type="button" class="completion-review-step" data-review-step="50" data-review-step-for="${item.index}" aria-label="${escapeHtml(en?`Raise the price of ${item.name} by 50`:`زيادة سعر ${item.name} بمقدار 50`)}">+</button><span>${en?'SAR':'ريال'}</span></span><span class="completion-review-edited" data-review-edited="${item.index}" hidden>${en?'Edited price':'سعر معدّل'}</span><button type="button" class="completion-review-reset" data-review-reset="${item.index}" hidden>↺ ${en?'Original price':'السعر الأصلي'}</button></span>`:'';
  return `<ol class="completion-review-procedures">${procedures.map(item=>`<li><span class="completion-review-procedure-name">${escapeHtml(item.name)}</span><span class="completion-review-qty">${en?'Qty':'العدد'} ${item.quantity}</span>${item.free?`<span class="completion-review-free">${en?'Free':'مجاني'}</span>`:''}${priceField(item)}</li>`).join('')}</ol>${priced.length?`${`<label class="completion-review-plansigned"><input type="checkbox" data-review-plansigned><span><b>📋 ${en?'Price per the plan signed by the patient':'السعر حسب الخطة الموقعة من المريض'}${signedPlan.planNo?` (${en?'plan':'خطة'} ${escapeHtml(signedPlan.planNo)})`:''}</b><small>${priced.some(item=>item.price!=='')?(en?'Fills the plan prices and alerts reception to charge as per the signed plan.':'يملأ أسعار الخطة ويُنبَّه الاستقبال بالتحصيل حسب الخطة الموقعة.'):(en?'Alerts reception to charge as per the plan the patient signed.':'يُنبَّه الاستقبال بالتحصيل حسب الخطة التي وقّعها المريض.')}</small></span></label>`}<div class="completion-review-total" data-review-total><span>${en?'Total entered':'الإجمالي المُدخل'}</span><b data-review-total-value>—</b></div><div class="completion-review-discount"><label class="completion-review-discount-toggle"><input type="checkbox" data-review-discount-on> <span>➕ ${en?'Add an extra discount':'إضافة خصم إضافي'}</span></label><div class="completion-review-discount-fields" data-review-discount-fields hidden><span class="completion-review-discount-chips" role="group" aria-label="${en?'Quick discount':'خصم سريع'}">${[5,10,15,20].map(pct=>`<button type="button" data-review-discount-chip="${pct}">${pct}%</button>`).join('')}</span><input type="text" inputmode="decimal" autocomplete="off" size="6" data-review-discount-value placeholder="${en?'Amount':'القيمة'}" aria-label="${en?'Extra discount amount':'قيمة الخصم الإضافي'}"><select data-review-discount-type aria-label="${en?'Discount type':'نوع الخصم'}"><option value="sar">${en?'SAR':'ريال'}</option><option value="pct">%</option></select></div><div class="completion-review-net" data-review-net hidden><span>${en?'Discount':'الخصم'}</span><b data-review-discount-amount>—</b><span>${en?'Net after discount':'الصافي بعد الخصم'}</span><b data-review-net-value>—</b></div><small class="completion-review-price-error" data-review-discount-error hidden>${en?'Enter a discount above 0 (percent up to 100, amount up to the total).':'أدخل خصمًا أكبر من صفر (النسبة حتى 100، والمبلغ لا يتجاوز الإجمالي).'}</small><small class="completion-review-price-error" data-review-discount-missing hidden>${en?'Enter the price of every item before adding a discount.':'أدخل سعر كل بند قبل إضافة الخصم.'}</small></div><small class="completion-review-price-error" data-review-price-error hidden>${en?'Enter a valid price (numbers only, 0 or more, up to 2 decimals) or leave it empty.':'أدخل سعرًا صحيحًا (أرقام فقط، 0 أو أكثر، حتى منزلتين عشريتين) أو اتركه فارغًا.'}</small>`:''}`;
}
function completionReviewMarkup(rows){
  return rows.map(row=>row.procedures?.length?`<div class="completion-review-row is-primary is-procedures"><span class="completion-review-icon" aria-hidden="true">${row.icon}</span><div><strong>${escapeHtml(row.title)}</strong>${completionReviewProceduresMarkup(row.procedures)}${row.note?`<small>${escapeHtml(row.note)}</small>`:''}</div></div>`:`<div class="completion-review-row${row.tone?` is-${row.tone}`:''}"><span class="completion-review-icon" aria-hidden="true">${row.icon}</span><div><strong>${escapeHtml(row.title)}</strong>${row.items?.length?`<ul>${row.items.map(item=>`<li>${escapeHtml(item)}</li>`).join('')}</ul>`:''}${row.note?`<small>${escapeHtml(row.note)}</small>`:''}</div></div>`).join('');
}
function completionReviewRows({paymentRequired,noPaymentRequired,selection,autoPaymentPlan,manualPlanDraft,planNeeded,createPrescription,createLabOrder,openRecommendation}){
  const en=lang==='en',rows=[];
  // اسم الإجراء بلغة الواجهة (كان يُعرض بالعربية في الوضع الإنجليزي)
  const shown=item=>String((typeof procedureDisplayName==='function'?procedureDisplayName(item.name,item.code):item.name)||'');
  if(paymentRequired){
    const items=(selection.items||[]).map(item=>`${shown(item)}${Number(item.quantity)>1?` ×${item.quantity}`:''}${item.free?(en?' — free':' — مجاني'):''}`);
    const canPrice=VIEW_MODE==='clinic'||authUser?.role==='admin';
    // الافتراضي في الحقل: سعر الخطة، أو سعر القائمة لبند من الخطة (قرار المالك 2026-12-15)؛ البند خارج الخطة يبقى فارغًا = سعر القائمة
    const procedures=(selection.items||[]).map((item,index)=>({name:shown(item),quantity:Math.max(1,Number(item.quantity)||1),free:Boolean(item.free),index,editable:canPrice,fromPlan:Boolean(item.fromPlan),price:(item.priceSource==='plan'||item.priceSource==='catalog')&&item.unitPrice!==''&&item.unitPrice!==null&&item.unitPrice!==undefined&&Number.isFinite(Number(item.unitPrice))?String(Number(item.unitPrice)):''}));
    const notes=[selection.note?`${en?'Note':'توجيه'}: ${selection.note}`:'',selection.discount?`${en?'Discount':'الخصم'}: ${selection.discount}`:''].filter(Boolean).join(' · ');
    rows.push({icon:'💳',title:items.length?(en?`Payment order to administration (${items.length})`:`أمر دفع للإدارة (${items.length} إجراء)`):(en?'Payment order to administration — note only':'أمر دفع للإدارة — بالملاحظة فقط'),items,procedures,note:notes,tone:'primary'});
  }else if(noPaymentRequired){
    rows.push({icon:'✓',title:en?'No payment required':'لا توجد دفعة مطلوبة',tone:'primary'});
  }else{
    rows.push({icon:'!',title:en?'No payment option selected':'لم يُحدد خيار الدفع',tone:'warning'});
  }
  const planPrices=typeof paymentPlanPrices==='undefined'?{}:paymentPlanPrices;
  if(paymentRequired&&(selection.items||[]).length){
    const items=selection.items||[],fromPlan=items.filter(item=>['plan','plan_included'].includes(String(item.priceSource||''))).length;
    const conflicted=items.filter(item=>planPrices.conflicts?.has(item.code)).map(shown);
    if(planPrices.failed)rows.push({icon:'!',title:en?'Could not read the approved plan prices — price-list prices will be used':'تعذر قراءة أسعار الخطة المعتمدة — ستُستخدم أسعار القائمة',tone:'warning'});
    else if(conflicted.length)rows.push({icon:'!',title:en?`Different prices in the plan for: ${conflicted.join(', ')} — price-list price used; administration should check`:`سعر غير موحد في الخطة لـ: ${conflicted.join('، ')} — استُخدم سعر القائمة، وتراجعه الإدارة`,tone:'warning'});
    const shownPlanNo=planPrices.planNo||(typeof completionPlanPricing==='undefined'?'':completionPlanPricing.planNo)||'';
    if(fromPlan)rows.push({icon:'🧾',title:en?`${fromPlan} of ${items.length} procedure(s) priced from plan ${shownPlanNo}`.trim():`${fromPlan} من ${items.length} إجراء بسعر الخطة ${shownPlanNo}`.trim()});
  }
  if(autoPaymentPlan)rows.push({icon:'🗂️',title:en?'A treatment plan will be created from the payment order':'تُنشأ خطة علاجية من أمر الدفع'});
  else if(manualPlanDraft)rows.push({icon:'🗂️',title:en?'Open a treatment plan draft':'فتح مسودة خطة علاجية'});
  if(planNeeded)rows.push({icon:'📋',title:en?'Patient needs a treatment plan':'المريض يحتاج خطة علاجية'});
  if(createPrescription)rows.push({icon:'℞',title:en?'Open a prescription':'فتح وصفة طبية'});
  if(createLabOrder)rows.push({icon:'🧪',title:en?'Create a laboratory order':'إنشاء طلب معمل'});
  if(openRecommendation)rows.push({icon:'🦷',title:en?'Root canal aftercare recommendation':'توصية العناية بعد علاج العصب'});
  return rows;
}
const PLAN_SIGNED_MARK='📋 حسب الخطة الموقعة';
function splitPlanSignedNote(note){const m=String(note||'').match(/^📋 حسب الخطة الموقعة(?: رقم ([^·]+?))?\s*(?:·\s*|$)/);return m?{signed:true,planNo:(m[1]||'').trim(),rest:String(note).slice(m[0].length).trim()}:{signed:false,planNo:'',rest:String(note||'')}}
function completionReviewExtrasMarkup(extras){
  if(!extras||!(extras.note||extras.lab||extras.aftercare||extras.quickPlan))return'';
  const en=lang==='en',parts=[];
  if(extras.quickPlan)parts.push(`<label class="completion-review-toggle"><input type="checkbox" data-review-quickplan${extras.quickPlan.checked?' checked':''}><span><b>⚡ ${en?'Write the plan draft in Quick Plan':'كتابة مسودة الخطة بالخطة السريعة'}</b><small>${en?'Opens right after saving: tap teeth and procedures. Untick to leave it flagged for later.':'تُفتح مباشرة بعد الحفظ: اضغط الأسنان والإجراءات. أزل العلامة لتبقى مؤجلة.'}</small></span></label>`);
  if(extras.lab)parts.push(`<label class="completion-review-toggle"><input type="checkbox" data-review-lab${extras.lab.checked?' checked':''}><span><b>🧪 ${en?'Lab order for the crown / prosthesis':'طلب معمل للتاج / التركيبة'}</b><small>${en?'The lab form opens after saving, filled with the work, units and teeth — pick the lab and save.':'يفتح نموذج المعمل بعد الحفظ معبّأً بنوع العمل والعدد والأسنان — اختر المعمل واحفظ.'}</small></span></label>`);
  if(extras.aftercare)parts.push(extras.aftercare.canOpen?`<label class="completion-review-toggle"><input type="checkbox" data-review-aftercare${extras.aftercare.checked?' checked':''}><span><b>🦷 ${en?'Root canal aftercare instructions':'تعليمات ما بعد علاج العصب'}</b><small>${en?'Opens right after saving so you can share it with the patient.':'تُفتح مباشرة بعد الحفظ لمشاركتها مع المريض.'}</small></span></label>`:`<div class="completion-review-toggle is-info"><span aria-hidden="true">🦷</span><span><b>${en?'Root canal aftercare instructions':'تعليمات ما بعد علاج العصب'}</b><small>${en?'A reminder appears beside the patient name after saving.':'يظهر تذكيرها بجانب اسم المريض بعد الحفظ.'}</small></span></div>`);
  if(extras.note)parts.push(`<div class="completion-review-note"><b>📝 ${en?'Note for administration (optional)':'ملاحظة للإدارة (اختياري)'}</b><div class="completion-review-chips" role="group">${PAYMENT_NOTE_PRESETS.map((preset,index)=>{const text=en?preset.en:preset.ar,on=String(extras.note.value||'').trim()===text;return `<button type="button" class="lab-work-chip${on?' on':''}" data-review-note-preset="${index}" aria-pressed="${on}">${escapeHtml(text)}</button>`}).join('')}</div><input type="text" data-review-note maxlength="80" autocomplete="off" value="${escapeHtml(extras.note.value||'')}" placeholder="${escapeHtml(en?'Write a note for administration':'اكتب ملاحظة للإدارة')}" aria-label="${escapeHtml(en?'Note for administration':'ملاحظة للإدارة')}"></div>`);
  return `<div class="completion-review-extras">${parts.join('')}</div>`;
}
function showCompletionPrefillBusy(state){
  const modal=$('paymentModal');let busy=document.getElementById('completionPrefillBusy');
  if(state===false){modal?.classList.remove('is-prefilling');busy?.remove();return}
  modal?.classList.add('is-prefilling');
  if(state==='review'){busy?.remove();return}
  if(!busy){busy=document.createElement('div');busy.id='completionPrefillBusy';busy.className='completion-prefill-busy';busy.setAttribute('role','status');busy.setAttribute('aria-live','polite');document.body.append(busy)}
  busy.innerHTML=`<span class="completion-prefill-spin" aria-hidden="true"></span><span>${lang==='en'?'Preparing the confirmation…':'جارٍ تجهيز التأكيد…'}</span>`;
}
function reviewCompletionChoices(patient,rows,options={}){
  return new Promise(resolve=>{
    document.getElementById('completionReviewOverlay')?.remove();
    const en=lang==='en';
    const overlay=document.createElement('div');
    overlay.id='completionReviewOverlay';overlay.className='completion-review-overlay';
    overlay.innerHTML=`<div class="completion-review-card" role="dialog" aria-modal="true" aria-labelledby="completionReviewTitle"><h3 id="completionReviewTitle">${en?'Confirm the selected procedures':'تأكيد الإجراءات المختارة'}</h3><p>${escapeHtml(en?`Check each procedure and its quantity for ${patient?.name||'the patient'} before saving.`:`تأكد من صحة كل إجراء وعدده قبل حفظ اكتمال علاج ${patient?.name||'المريض'}.`)}</p><div class="completion-review-list">${completionReviewMarkup(rows)}</div>${completionReviewExtrasMarkup(options.extras)}<div class="completion-review-actions"><button type="button" class="primary" data-review="confirm">${options.sendLabel?(en?'Send to reception':'إرسال للاستقبال'):(en?'Correct — save':'صحيح — اعتماد وحفظ')}</button><button type="button" data-review="back">${en?'Back to edit':'رجوع للتعديل'}</button></div></div>`;
    const finish=value=>{document.removeEventListener('keydown',onKey,true);overlay.remove();resolve(value)};
    const onKey=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();finish(false)}};
    const fields=()=>[...overlay.querySelectorAll('[data-review-price]')];
    let discount=null,discountInvalid=false;
    // الإجمالي يتحدث مباشرة؛ «سعر معدّل» يظهر عند الاختلاف عن الافتراضي
    const refreshPrices=()=>{
      let total=0,invalid=false;
      let blank=0;
      fields().forEach(input=>{const parsed=parseReviewPrice(input.value),index=input.dataset.reviewPrice,quantity=Number(rows.flatMap(row=>row.procedures||[]).find(item=>String(item.index)===index&&item.editable)?.quantity||1);
        input.setAttribute('aria-invalid',parsed.invalid?'true':'false');invalid=invalid||Boolean(parsed.invalid);
        if(!parsed.invalid&&parsed.value!==null)total+=parsed.value*quantity;
        if(!parsed.invalid&&parsed.value===null)blank+=1;
        const fallback=parseReviewPrice(input.dataset.default),edited=!parsed.invalid&&(parsed.value!==fallback.value);
        const tag=overlay.querySelector(`[data-review-edited="${CSS.escape(index)}"]`);if(tag)tag.hidden=!edited||parsed.empty===true;const reset=overlay.querySelector(`[data-review-reset="${CSS.escape(index)}"]`);if(reset)reset.hidden=!edited||!(input.dataset.default||'')});
      const money=n=>`${(Math.round(n*100)/100).toLocaleString(en?'en-US':'ar-SA-u-nu-latn')} ${en?'SAR':'ريال'}`;
      const value=overlay.querySelector('[data-review-total-value]');if(value)value.textContent=money(total);
      const error=overlay.querySelector('[data-review-price-error]');if(error)error.hidden=!invalid;
      // خصم إضافي (طلب د. يحيى 2026-12-22): ريال أو نسبة، يُحسب على الإجمالي المُدخل ويُرسل للاستقبال مع ملاحظة الخصم
      const on=overlay.querySelector('[data-review-discount-on]')?.checked;
      const box=overlay.querySelector('[data-review-discount-fields]'),net=overlay.querySelector('[data-review-net]'),dErr=overlay.querySelector('[data-review-discount-error]');
      if(box)box.hidden=!on;discount=null;let dInvalid=false;
      // الخصم يُحسب على إجمالي كامل فقط: بند بلا سعر يجعل «الصافي» أقل من الحقيقي (فحص 2026-12-25، ع-1)
      const missing=overlay.querySelector('[data-review-discount-missing]');if(missing)missing.hidden=!(on&&blank>0);
      if(on&&blank===0){
        const raw=parseReviewPrice(overlay.querySelector('[data-review-discount-value]')?.value||''),type=overlay.querySelector('[data-review-discount-type]')?.value==='pct'?'pct':'sar';
        if(raw.empty||raw.invalid||raw.value===null||raw.value<=0||(type==='pct'&&raw.value>100)||(type==='sar'&&total>0&&raw.value>total))dInvalid=!raw.empty;
        else{const amount=type==='pct'?Math.round(total*raw.value)/100:raw.value;discount={type,value:raw.value,amount,total,net:Math.max(0,Math.round((total-amount)*100)/100)}}
      }
      if(net){net.hidden=!discount;if(discount){net.querySelector('[data-review-discount-amount]').textContent=(discount.type==='pct'?`${discount.value}% = `:'')+money(discount.amount);net.querySelector('[data-review-net-value]').textContent=money(discount.net)}}
      if(dErr)dErr.hidden=!dInvalid;
      discountInvalid=dInvalid||Boolean(on&&!discount);
      return !invalid;
    };
    overlay.addEventListener('input',event=>{if(event.target.matches('[data-review-price]')){const toggle=overlay.querySelector('[data-review-plansigned]');if(toggle&&toggle.checked&&event.target.value!==(event.target.dataset.default||''))toggle.checked=false}if(event.target.matches('[data-review-price],[data-review-discount-value]'))refreshPrices()});
    overlay.addEventListener('change',event=>{if(event.target.matches('[data-review-plansigned]')&&event.target.checked){fields().forEach(input=>{input.value=input.dataset.default||''});refreshPrices();return}if(event.target.matches('[data-review-discount-on],[data-review-discount-type]')){refreshPrices();if(event.target.matches('[data-review-discount-on]')&&event.target.checked)overlay.querySelector('[data-review-discount-value]')?.focus()}});
    const noteInput=()=>overlay.querySelector('[data-review-note]');
    const syncNoteChips=()=>{const value=String(noteInput()?.value||'').trim();overlay.querySelectorAll('[data-review-note-preset]').forEach(chip=>{const preset=PAYMENT_NOTE_PRESETS[Number(chip.dataset.reviewNotePreset)],on=Boolean(preset)&&value===(en?preset.en:preset.ar);chip.classList.toggle('on',on);chip.setAttribute('aria-pressed',String(on))});if(options.patientId&&noteInput())completionNoteDraft={patientId:options.patientId,text:value}};
    overlay.addEventListener('input',event=>{if(event.target.matches('[data-review-note]'))syncNoteChips()});
    overlay.addEventListener('click',event=>{
      // طلب د. يحيى 2026-12-31: إدخال السعر بالضغط — ±50 لكل بند، «السعر الأصلي»، ونِسب خصم جاهزة
      const step=event.target.closest('[data-review-step]');
      if(step){const input=overlay.querySelector(`[data-review-price="${CSS.escape(step.dataset.reviewStepFor)}"]`);if(input){const now=parseReviewPrice(input.value),base=now.invalid||now.value===null?(parseReviewPrice(input.dataset.default).value??0):now.value,next=Math.max(0,Math.round((base+Number(step.dataset.reviewStep))*100)/100);input.value=String(next);const toggle=overlay.querySelector('[data-review-plansigned]');if(toggle&&toggle.checked&&input.value!==(input.dataset.default||''))toggle.checked=false;refreshPrices()}return}
      const resetBtn=event.target.closest('[data-review-reset]');
      if(resetBtn){const input=overlay.querySelector(`[data-review-price="${CSS.escape(resetBtn.dataset.reviewReset)}"]`);if(input){input.value=input.dataset.default||'';refreshPrices()}return}
      const discountChip=event.target.closest('[data-review-discount-chip]');
      if(discountChip){const value=overlay.querySelector('[data-review-discount-value]'),type=overlay.querySelector('[data-review-discount-type]');if(value&&type){type.value='pct';value.value=discountChip.dataset.reviewDiscountChip;refreshPrices()}return}
      const presetChip=event.target.closest('[data-review-note-preset]');
      if(presetChip&&noteInput()){const preset=PAYMENT_NOTE_PRESETS[Number(presetChip.dataset.reviewNotePreset)],text=preset?(en?preset.en:preset.ar):'';noteInput().value=noteInput().value.trim()===text?'':text;syncNoteChips();return}
      const action=event.target.closest('[data-review]')?.dataset.review;
      if(action==='confirm'){
        if(!refreshPrices()){overlay.querySelector('[aria-invalid="true"]')?.focus();return}
        if(discountInvalid){const d=overlay.querySelector('[data-review-discount-error]');if(d)d.hidden=false;overlay.querySelector('[data-review-discount-value]')?.focus();return}
        const prices=new Map(fields().map(input=>[Number(input.dataset.reviewPrice),{value:parseReviewPrice(input.value).value,fallback:parseReviewPrice(input.dataset.default).value}]));
        finish({confirmed:true,prices,discount,...(noteInput()?{note:noteInput().value}:{}),...(overlay.querySelector('[data-review-lab]')?{lab:{on:overlay.querySelector('[data-review-lab]').checked}}:{}),...(overlay.querySelector('[data-review-aftercare]')?{aftercare:overlay.querySelector('[data-review-aftercare]').checked}:{}),...(overlay.querySelector('[data-review-quickplan]')?{quickPlan:overlay.querySelector('[data-review-quickplan]').checked}:{}),planSigned:Boolean(overlay.querySelector('[data-review-plansigned]')?.checked),planNo:typeof completionPlanPricing!=='undefined'&&completionPlanPricing.signed&&completionPlanPricing.patientId===String(pendingCompletionId||'')?String(completionPlanPricing.planNo||''):''});
      }
      else if(action)finish(false);
      else if(event.target===overlay)finish(false);
    });
    document.addEventListener('keydown',onKey,true);
    document.body.append(overlay);refreshPrices();
    overlay.querySelector('[data-review="confirm"]')?.focus();
  });
}
/* «مكتمل» لا يُعلن النجاح قبل وصول الحفظ للخادم (QA2-1). كل هذا تتبّع واجهة محلي فوق pushState كما هو:
   - completionPendingSync: المرضى الذين اكتملوا محليًا ولم يقبل الخادم نسختهم بعد → «⏳ بانتظار المزامنة» في الصف.
   - deferredCompletion: الطلبات الجانبية (الخطة/السجل/الكتالوج/المعمل) تنتظر نجاح حفظ الحالة ثم تُستكمل تلقائيًا أو بزر «أعد المحاولة الآن». */
const completionPendingSync=new Map();
let deferredCompletion=null;
const completionPendingStorageKey=()=>`bestcare_completion_pending_${ACTIVE_CLINIC_ID}`;
function persistCompletionPending(){try{const list=[...completionPendingSync].map(([id,entry])=>[id,entry.date]);if(list.length)localStorage.setItem(completionPendingStorageKey(),JSON.stringify(list));else localStorage.removeItem(completionPendingStorageKey())}catch{}}
function restoreCompletionPending(){try{(JSON.parse(localStorage.getItem(completionPendingStorageKey())||'[]')||[]).forEach(([id,date])=>{if(id&&!completionPendingSync.has(String(id)))completionPendingSync.set(String(id),{date:String(date||''),version:null})})}catch{}}
function completionStateSynced(version,date=selectedDate){return sync.acceptedDate===date&&Number(sync.acceptedVersion||0)>=Number(version||0)}
let completionPendingRestored=false;
function completionAwaitingSync(id){
  if(!completionPendingRestored){completionPendingRestored=true;restoreCompletionPending()}
  const entry=completionPendingSync.get(String(id));if(!entry||entry.date!==selectedDate)return false;
  // سجل مستعاد بعد إعادة تحميل الصفحة: معلّق ما دامت هناك تعديلات محلية لم تُرسل
  return entry.version===null?Boolean(sync.dirty):!completionStateSynced(entry.version,entry.date);
}
function markCompletionPending(id,version){completionPendingSync.set(String(id),{date:selectedDate,version});persistCompletionPending()}
function settleCompletionPending(){
  let changed=false;
  completionPendingSync.forEach((entry,id)=>{if(entry.date!==selectedDate||(entry.version===null?!sync.dirty:completionStateSynced(entry.version,entry.date))){completionPendingSync.delete(id);changed=true}});
  if(changed){persistCompletionPending();render()}
  if(deferredCompletion)setTimeout(resumeDeferredCompletion,0);
}
/* QA5: محاولة إرسال واحدة فقط لكل ضغطة (التأكيد أو «أعد المحاولة الآن»)، وتحترم تأخير 409 المتزايد (conflictRetryAt):
   لا PUT قبل انقضائه. ما بعد ذلك تتولاه دورة المزامنة التلقائية بالتأخير نفسه، ويُستكمل الإكمال عند قبول الخادم. */
async function saveCompletionState(version){
  const deadline=Date.now()+25000;let attempted=false;
  const wait=()=>new Promise(resolve=>setTimeout(resolve,200));
  while(Date.now()<deadline){
    if(completionStateSynced(version))return true;
    if(sync.blockedCode)return false;
    if(sync.pushing||sync.pulling){await wait();continue}
    if(attempted||!sync.dirty)return completionStateSynced(version);
    const retryAt=Number(sync.conflictRetryAt||0);
    if(retryAt>Date.now()){if(retryAt>deadline)return completionStateSynced(version);await wait();continue}
    attempted=true;
    await pushState();
  }
  return completionStateSynced(version);
}
function completionSyncRetryBox(){
  let box=$('completionSyncRetry');
  if(!box){
    box=document.createElement('div');box.id='completionSyncRetry';box.className='completion-sync-retry';box.setAttribute('role','alert');box.hidden=true;
    box.innerHTML='<p data-sync-retry-text></p><button type="button" data-sync-retry-btn></button>';
    box.querySelector('[data-sync-retry-btn]').addEventListener('click',retryDeferredCompletion);
    const anchor=$('confirmCompletionBtn');
    (anchor?.parentElement||$('paymentModal')?.querySelector('.modal-card')||$('paymentModal'))?.insertAdjacentElement(anchor?.parentElement?'beforebegin':'beforeend',box);
  }
  return box;
}
function renderCompletionSyncRetry(state=''){
  const box=completionSyncRetryBox(),pending=Boolean(deferredCompletion&&pendingCompletionId&&String(deferredCompletion.patientId)===String(pendingCompletionId));
  const appeared=pending&&box.hidden;
  box.hidden=!pending;
  // الرسالة كانت تظهر أسفل نافذة طويلة فلا يراها الطبيب (فحص 2026-12-25، م-1)
  if(appeared&&typeof box.scrollIntoView==='function')try{box.scrollIntoView({block:'center',behavior:'smooth'})}catch{}
  const confirmButton=$('confirmCompletionBtn');if(confirmButton)confirmButton.disabled=pending;
  if(!pending)return;
  const en=lang==='en',button=box.querySelector('[data-sync-retry-btn]');
  box.querySelector('[data-sync-retry-text]').textContent=state==='retrying'?(en?'Sending to administration…':'جارٍ الإرسال للإدارة…'):(en?'Not delivered to administration yet — saved on this device and will be re-sent automatically.':'لم يصل للإدارة بعد — محفوظ على هذا الجهاز وسيُعاد إرساله تلقائيًا.');
  button.textContent=state==='retrying'?(en?'Retrying…':'جارٍ المحاولة…'):(en?'↻ Retry now':'↻ أعد المحاولة الآن');
  button.disabled=state==='retrying';
}
async function retryDeferredCompletion(){
  const pending=deferredCompletion;if(!pending)return;
  renderCompletionSyncRetry('retrying');
  const saved=await saveCompletionState(pending.version);
  if(saved)await resumeDeferredCompletion();
  else{renderCompletionSyncRetry();toast(lang==='en'?'Still not delivered':'لم يصل بعد',lang==='en'?'The completion stays saved on this device and will be sent when the connection returns.':'يبقى الإكمال محفوظًا على هذا الجهاز ويُرسل عند عودة الاتصال.')}
}
async function resumeDeferredCompletion(){
  const pending=deferredCompletion;
  if(!pending||!completionStateSynced(pending.version,pending.date))return false;
  deferredCompletion=null;
  const interactive=Boolean(pendingCompletionId&&String(pendingCompletionId)===String(pending.patientId)&&$('paymentModal')?.classList.contains('open'));
  renderCompletionSyncRetry();
  try{await pending.run({interactive})}catch(error){console.warn('Deferred completion follow-up failed',error)}
  return true;
}
async function confirmPatientCompletion(){
  completionReviewCancelled=false;
  let p=patientById(pendingCompletionId);if(!p)return;
  const paymentRequired=$('paymentRequiredCheck').checked;
  if(paymentRequired)await paymentPlanPricesReady();
  const noPaymentRequired=!paymentRequired&&$('noPaymentRequiredCheck').checked;
  const createPlanDraft=$('planDraftCheck').checked;
  const planNeeded=Boolean($('planNeededCheck')?.checked)&&!createPlanDraft;
  const hadExistingPlan=Boolean(effectiveTreatmentPlanStatus(p));
  const selection=collectPaymentItems();
  const autoPaymentPlan=paymentRequired&&!hadExistingPlan&&selection.items.length>0;
  const manualPlanDraft=createPlanDraft&&!autoPaymentPlan;
  const createPrescription=$('prescriptionCheck').checked;
  let openRecommendation=Boolean(paymentRequired&&VIEW_MODE==='clinic'&&authUser?.role==='clinic'&&$('rootCanalAftercareRecommendationCheck').checked&&rootCanalAftercareRequired(selection.items));
  if(paymentRequired&&selection.error){toast(lang==='en'?'Payment action required':'بيانات الإجراء ناقصة',selection.error);$('paymentOtherInput').focus();return}
  if(paymentRequired&&!selection.items.length&&!selection.note){toast(lang==='en'?'Payment action required':'اختر إجراء الدفع أو ملاحظة',lang==='en'?'Select a procedure or a guidance note.':'اختر إجراءً أو ملاحظة توجيهية للإدارة.');$('paymentNoteInput')?.focus();return}
  if(createPrescription&&manualPlanDraft){toast(lang==='en'?'Choose one document to open first':'اختر مستندًا واحدًا لفتحه أولًا',lang==='en'?'Complete the prescription or the additional treatment plan first, then open the other from the patient row. Both cannot open on the same screen.':'اختر الوصفة أو الخطة العلاجية الإضافية أولًا، ثم افتح الأخرى من صف المريض؛ لا يمكن فتح المستندين في الشاشة نفسها.');return}
  const labPossible=Boolean(paymentRequired&&selection.items.some(paymentItemRequiresLab)&&!patientLabCases(p).length);
  let createLabOrder=Boolean(labPossible&&$('labOrderCheck').checked);
  // اختيارات المعمل من «مكتمل» تُلتقط الآن، فلا تضيع إن اكتمل الإرسال لاحقًا في الخلفية
  let labPrefillSnapshot=createLabOrder&&pendingLabPrefill&&pendingLabPrefill.patientId===String(p.id)?{...pendingLabPrefill}:null;
  const labUpdates=collectCompletionLabUpdates();
  let paymentAction=paymentRequired?paymentItemsSummary(selection.items,selection.discount,selection.note).slice(0,120):'';
  const paymentRequestedAt=paymentRequired?Date.now():0;
  const paymentPlanVatConfirmed=Boolean($('paymentPlanVatConfirmedCheck')?.checked);
  // المنجز المسجل بلا أمر دفع (من شاشة المنجز) وطلب الطبيب للتنسيق — لهذا المريض فقط
  const doneRecord=!paymentRequired&&pendingDoneRecord?.patientId===String(p.id)?pendingDoneRecord.items:[];
  const doctorRequest=!paymentRequired&&completionDoctorRequest?.patientId===String(p.id)?completionDoctorRequest:null;
  /* التوابع داخل بطاقة التأكيد (طلب د. يحيى 2026-12-29): المعمل مع التاج، وتعليمات العصب مع علاج العصب، وملاحظة الإدارة — بلا نافذة القائمة القديمة */
  const chartFlow=Boolean($('paymentModal')?.classList.contains('chart-flow'));
  const aftercareLinked=Boolean(paymentRequired&&rootCanalAftercareRequired(selection.items)),aftercareCanOpen=aftercareLinked&&VIEW_MODE==='clinic'&&authUser?.role==='clinic';
  // تعديل أمر دفع مُرسل: الملاحظة والخصم السابقان يبقيان ما لم يغيّرهما الطبيب
  const editingSent=p.status==='done'&&Number(p.paymentRequestedAt||0)>0&&paymentRequired;
  if(editingSent&&!selection.discount&&p.paymentDiscount)selection.discount=String(p.paymentDiscount);
  const previousNote=editingSent?splitPlanSignedNote(p.paymentNote).rest:'';
  const draftWanted=planNeeded||(manualPlanDraft&&!hadExistingPlan),draftFile=String(patientWithDirectoryIdentity(p).file||p.file||'').trim();
  const quickDraftPossible=draftWanted&&!createPrescription&&Boolean(draftFile)&&!isZeroFileNumber(draftFile);
  let quickPlanDraft=quickDraftPossible;
  const reviewExtras={quickPlan:quickDraftPossible?{checked:true}:null,note:paymentRequired&&chartFlow?{value:selection.note||(completionNoteDraft.patientId===String(p.id)?completionNoteDraft.text:'')||previousNote}:null,lab:labPossible?{checked:createLabOrder}:null,aftercare:aftercareLinked?{canOpen:aftercareCanOpen,checked:aftercareCanOpen}:null};
  const reviewRows=completionReviewRows({paymentRequired,noPaymentRequired,selection,autoPaymentPlan,manualPlanDraft,planNeeded,createPrescription,createLabOrder:createLabOrder&&!reviewExtras.lab,openRecommendation:openRecommendation&&!reviewExtras.aftercare});
  if(doneRecord.length)reviewRows.unshift({icon:'🦷',title:lang==='en'?'Completed procedures recorded':'إجراءات منجزة مسجلة',procedures:doneRecord.map(item=>({name:`${procedureDisplayName(item.name,item.code)}${item.teeth?.length?` (${item.teeth.join(lang==='en'?', ':'، ')})`:''}`,quantity:item.quantity,free:item.free}))});
  if(doctorRequest)reviewRows.push({icon:'🔔',title:lang==='en'?`Coordination and reception will be notified: ${doctorRequest.label}`:`سيصل تنبيه للتنسيق والاستقبال: ${doctorRequest.label}`});
  const skipReview=skipCompletionReviewOnce&&noPaymentRequired&&!doneRecord.length&&!createPlanDraft&&!planNeeded&&!createPrescription&&!labUpdates.length;
  const reviewed=skipReview?{confirmed:true}:await reviewCompletionChoices(p,reviewRows,{sendLabel:paymentRequired,extras:reviewExtras,patientId:String(p.id)});if(!reviewed){completionReviewCancelled=true;return}
  if(paymentRequired&&typeof reviewed.note==='string'){selection.note=reviewed.note.trim().slice(0,80);paymentAction=paymentItemsSummary(selection.items,selection.discount,selection.note).slice(0,120);completionNoteDraft={patientId:'',text:''}}
  if(reviewed.lab){createLabOrder=Boolean(labPossible&&reviewed.lab.on);if(!createLabOrder)labPrefillSnapshot=null}
  if(typeof reviewed.aftercare==='boolean')openRecommendation=Boolean(aftercareCanOpen&&reviewed.aftercare);
  if(typeof reviewed.quickPlan==='boolean')quickPlanDraft=Boolean(quickDraftPossible&&reviewed.quickPlan);
  // الأسعار من المراجعة: رقم صالح يُرسل مع البند؛ المختلف عن سعر الخطة يُعلَّم «سعر معدّل». فارغ لبند «من الخطة» = بلا سعر، وغيره يبقى كما كان
  if(paymentRequired&&reviewed.prices?.size)selection.items=selection.items.map((item,index)=>{
    const entry=reviewed.prices.get(index);if(!entry||item.free)return item;
    if(entry.value===null)return item.fromPlan?{...item,unitPrice:'',afterPrice:'',beforePrice:'',priceSource:'plan_unpriced'}:item;
    const edited=entry.value!==entry.fallback;
    return{...item,unitPrice:entry.value,afterPrice:entry.value,...(edited?{priceSource:'manual',priceEdited:true,beforePrice:entry.value}:{})};
  });
  /* «السعر حسب الخطة الموقعة من المريض» (طلب د. يحيى 2026-12-22): علامة في أول ملاحظة الطبيب يراها الاستقبال بارزة. حقل الملاحظة في الخادم حتى 120 حرفًا */
  if(paymentRequired&&reviewed.planSigned){const mark=`${PLAN_SIGNED_MARK}${reviewed.planNo?` رقم ${reviewed.planNo}`:''}`;selection.note=(selection.note?`${mark} · ${selection.note}`:mark).slice(0,120)}
  if(paymentRequired&&reviewed.discount){const d=reviewed.discount,fmt=n=>(Math.round(n*100)/100).toLocaleString('en-US');
    // حقل الخصم في الخادم حتى 120 حرفًا: سطر الخصم الإضافي قصير ويُقدَّم على الملاحظة السابقة عند الضيق
    const line=`خصم إضافي ${d.type==='pct'?`${fmt(d.value)}%${d.total>0?` = ${fmt(d.amount)} ريال`:''}`:`${fmt(d.amount)} ريال`}${d.total>0?` (الصافي ${fmt(d.net)})`:''}`;
    selection.discount=selection.discount?`${line} · ${selection.discount}`.slice(0,120):line}
  // A sync may have replaced the patient object while the review was open.
  p=patientById(pendingCompletionId);if(!p)return;
  const confirmButton=$('confirmCompletionBtn');
  const originalConfirmText=confirmButton.textContent;
  confirmButton.disabled=true;
  confirmButton.textContent=lang==='en'?'Saving…':'جارٍ الحفظ…';
  try{
    mutate(()=>{
    p.status='done';
    p.completedAt=Date.now();
    p.actualEndedAt=p.actualEndedAt||p.completedAt;
    p.adminUpdatedAt=Date.now();
    p.paymentRequired=paymentRequired;
    p.paymentAction=paymentRequired?paymentAction:'';
    p.paymentItems=paymentRequired?selection.items:[];
    p.paymentDiscount=paymentRequired?selection.discount:'';
    p.paymentNote=paymentRequired?selection.note:'';
    p.paymentRequestedAt=paymentRequestedAt;
    if(paymentRequired&&rootCanalAftercareRequired(selection.items)){
      p.rootCanalAftercareRequiredAt=paymentRequestedAt;
      p.rootCanalAftercareSentAt=0;
      p.rootCanalAftercareSentOrderAt=0;
      p.rootCanalAftercareDocumentId='';
      p.rootCanalAftercareDocumentOrderAt=0;
      p.rootCanalAftercareDocumentIssuedAt=0;
      for(const prefix of ['rootCanalAftercareGeneralDocument','rootCanalAftercareClinicDocument']){p[`${prefix}Id`]='';p[`${prefix}OrderAt`]=0;p[`${prefix}IssuedAt`]=0}
    }
    p.paymentAcknowledgedAt=0;
    p.paymentCompletedAt=0;
    p.paymentNotRequiredAt=noPaymentRequired?Date.now():0;
    // المسودة عبر الخطة السريعة: يبقى المريض معلَّمًا «يحتاج خطة» حتى تُحفظ خطته (لا حالة «مسودة» قبل وجود مسودة فعلية)
    p.treatmentPlanNeededAt=planNeeded||(quickPlanDraft&&manualPlanDraft)?Date.now():0;
    // المنجز المسجل دون أمر دفع: يدخل سجل الزيارة (يظهر «منجز» في الخطة وشاشة المنجز لاحقًا)
    p.doneItems=doneRecord.length?doneRecord.map(item=>({code:String(item.code||'other'),name:String(item.name||''),quantity:Math.max(1,Number(item.quantity||1)),free:Boolean(item.free),teeth:(Array.isArray(item.teeth)?item.teeth:[]).map(String).filter(tooth=>/^[1-4][1-8]$/.test(tooth))})):[];
    if(manualPlanDraft&&!hadExistingPlan&&!quickPlanDraft){
      p.treatmentPlanStatus='draft';
      p.treatmentPlanUpdatedAt=Date.now();
    }
    if(paymentRequired){
      p.paymentMissingAlertAt=0;
      updateAlert={active:true,message:lang==='en'?`New payment order for ${firstName(p.name)}`:`أمر دفع جديد للمريض ${firstName(p.name)}`,updatedAt:Date.now(),kind:'payment-request'};
    }else if(noPaymentRequired){
      p.paymentMissingAlertAt=0;
      updateAlert={active:true,message:lang==='en'?`Treatment completed for ${firstName(p.name)} — no payment required.`:`اكتمل علاج المريض ${firstName(p.name)} — أكد الطبيب عدم وجود دفعة مطلوبة.`,updatedAt:Date.now(),kind:'payment-not-required'};
    }else{
      p.paymentMissingAlertAt=Date.now();
      updateAlert={active:true,message:lang==='en'?`Treatment completed for ${firstName(p.name)} — administration must collect the remaining balance.`:`اكتمل علاج المريض ${firstName(p.name)} — يلزم الإدارة تحصيل المبلغ المتبقي عليه.`,updatedAt:Date.now(),kind:'payment-missing'};
    }
    // «لا» على «هل تريد تسجيل إجراء منجز؟»: تنبيه للتنسيق والاستقبال بطلب الطبيب (نفس قناة التنبيه داخل اللوحة)
    if(doctorRequest)updateAlert={active:true,message:lang==='en'?`Dentist request: ${doctorRequest.label} — ${firstName(p.name)}`:`طلب الطبيب: ${doctorRequest.label} — ${firstName(p.name)}`,updatedAt:Date.now(),kind:'doctor-request'};
    });
    // اكتمل محليًا: تُنسى تحديدات رسم الأسنان لهذا المريض، فما أُرسل يظهر «أُرسل اليوم» عند إعادة الفتح ولا يُرسل مرتين
    window.dispatchEvent(new CustomEvent('bestcare:completion-saved',{detail:{patientId:String(p.id)}}));
    pendingDoneRecord=null;completionDoctorRequest=null;
    // Persist the completion and the administration alert immediately, and do not
    // announce success (or start side requests) until the server accepted it.
    const completionVersion=sync.localVersion;
    markCompletionPending(p.id,completionVersion);
    const saved=await saveCompletionState(completionVersion);
    const completionPatientId=String(p.id);
    const runAfterSave=async({interactive=true}={})=>{
    const p=patientById(completionPatientId);if(!p)return;
    if(paymentRequired)await trackPaymentProcedureUsage(selection.items);
    let paymentPlanResult=null,paymentPlanError=null;
    if(paymentRequired){
      try{
        paymentPlanResult=await ensureTreatmentPlanFromPayment(p,selection.items,paymentRequestedAt,{vatConfirmed:paymentPlanVatConfirmed});
        if(paymentPlanResult?.status){
          mutate(()=>{const current=patientById(p.id);if(current){current.treatmentPlanStatus=paymentPlanResult.status;current.treatmentPlanUpdatedAt=Date.now();if(paymentPlanResult.created)current.treatmentPlanPrintedAt=0}});
          if(sync.dirty)await pushState();
          treatmentPlanRegistry.lastFetchedAt=0;
          await refreshTreatmentPlanRegistry(true);
          if(VIEW_MODE==='admin'&&treatmentPlanCenter.loadedAt)await refreshTreatmentPlanCenter();
        }
      }catch(error){
        paymentPlanError=error;
        console.warn('Payment-linked treatment plan could not be created',error);
      }
    }
    let labUpdateFailures=0;
    if(labUpdates.length){
      const results=await Promise.allSettled(labUpdates.map(update=>updateDashboardLabStatus(update.id,update.clinicId,update.status,null,{silent:true})));
      labUpdateFailures=results.filter(result=>result.status==='rejected').length;
      if(labUpdateFailures)toast(lang==='en'?'Visit completed, but some laboratory stages need retry':'اكتمل العلاج، لكن تعذر تحديث بعض حالات المعمل',lang==='en'?'Open the laboratory case and try the status update again.':'افتح حالة المعمل من القائمة وأعد المحاولة.');
      else toast(lang==='en'?'Laboratory delivery stages updated':'تم تحديث مراحل تسليم المعمل',lang==='en'?'The updates are visible to administration and the laboratory.':'ظهرت التحديثات لدى الإدارة والمعمل.');
    }
    if(!interactive){
      // اكتمل الإرسال لاحقًا في الخلفية بعد إغلاق النافذة: إشعار فقط، دون فتح نوافذ فوق عمل الطبيب
      if(createLabOrder){
        if(pendingLabPrefill?.patientId===String(p.id))pendingLabPrefill=null;
        keepLabPrefillForPatient(p.id,labPrefillSnapshot||{});
        toast(lang==='en'?'Delivered to administration — complete the lab order':'وصل للإدارة — أكمل طلب المعمل',lang==='en'?`The completion of ${firstName(p.name)} was synchronized. Open the lab order from the patient row; your lab choices are kept.`:`تمت مزامنة إكمال ${firstName(p.name)} مع الإدارة. افتح طلب المعمل من صف المريض؛ اختياراتك محفوظة.`);
        return;
      }
      toast(lang==='en'?'Delivered to administration':'وصل للإدارة',lang==='en'?`The completion of ${firstName(p.name)} was synchronized.`:`تمت مزامنة إكمال ${firstName(p.name)} مع الإدارة.`);
      return;
    }
    closeModal('paymentModal');
    pendingCompletionId=null;
    const completionFollowUp={patientId:p.id,createPrescription,manualPlanDraft,hadExistingPlan,paymentPlanResult,paymentPlanError,quickPlanDraft};
    const finishFollowUp=async()=>{
      if(createLabOrder){if(labPrefillSnapshot&&!pendingLabPrefill)pendingLabPrefill=labPrefillSnapshot;pendingLabCompletionFollowUp=completionFollowUp;toast(lang==='en'?'Payment order saved — complete the laboratory order':'حُفظ أمر الدفع — أكمل أمر المعمل',lang==='en'?'The prosthetic procedure was transferred to the laboratory form without creating a duplicate case.':'نُقلت بيانات التركيبة إلى نموذج المعمل دون إنشاء حالة مكررة.');openLabCaseEditor(p.id,{paymentItems:selection.items});return}
      if(await continuePatientCompletionAction(completionFollowUp))return;
      const upcoming=flowLeadPatient();
      toast(lang==='en'?(paymentRequired?'Payment action sent to administration':noPaymentRequired?'Treatment completed — no payment required':'Treatment completed'):(paymentRequired?'تم إرسال إجراء الدفع للإدارة':noPaymentRequired?'اكتمل العلاج — لا توجد دفعة مطلوبة':'اكتمل العلاج'),paymentRequired?(lang==='en'?selection.items.map(item=>`${procedureDisplayName(item.name,item.code)} ×${item.quantity}`).join(', '):paymentAction):(upcoming?(lang==='en'?`${firstName(upcoming.name)} is now first in the waiting list`:`أصبح ${firstName(upcoming.name)} في مقدمة الانتظار`):(lang==='en'?'No next patient':'لا يوجد مريض تالٍ')));
    };
    if(openRecommendation){pendingAftercareCompletionAction=finishFollowUp;openRootCanalAftercare(p.id);return}
    await finishFollowUp();
    };
    // تعليمات العصب لا تُفتح قبل مزامنة أمر الدفع؛ تُفتح لاحقًا من تذكير صف المريض
    if(saved===false&&openRecommendation){openRecommendation=false}
    if(!saved){
      // لم يقبل الخادم الحفظ: تبقى النافذة مفتوحة برسالة واضحة وزر إعادة، ولا رسالة نجاح ولا طلبات جانبية
      // إكمال سابق ما زال معلّقًا (مريض آخر)؟ تُستكمل طلباته أولًا في الخلفية ولا تُفقد
      const earlier=deferredCompletion&&deferredCompletion.date===selectedDate?deferredCompletion:null;
      deferredCompletion={patientId:completionPatientId,version:completionVersion,date:selectedDate,run:earlier?async options=>{try{await earlier.run({interactive:false})}catch(error){console.warn('Deferred completion follow-up failed',error)}await runAfterSave(options)}:runAfterSave};
      renderCompletionSyncRetry();
      return;
    }
    await runAfterSave({interactive:true});
  }catch(error){
    console.error('Patient completion failed',error);
    toast(lang==='en'?'Could not complete the visit':'تعذر إكمال الطلب',lang==='en'?'The patient status did not change. Check the connection and try again.':'لم تتغير حالة المريض. تحقق من الاتصال ثم حاول مرة أخرى.');
  }finally{
    confirmButton.disabled=false;
    confirmButton.textContent=originalConfirmText;
    renderCompletionSyncRetry();
  }
}
function renderCompactTimeline(cur){
  const sorted=patients.slice().sort((a,b)=>String(a.start||'').localeCompare(String(b.start||'')));
  $('timeline').innerHTML=sorted.length?sorted.map(p=>{
    const status=derivedStatus(p);
    const currentClass=cur&&String(cur.id)===String(p.id)?' is-current':'';
    const stateClass=status==='done'?' is-done':status==='cancel'?' is-cancel':'';
    const paymentLabel=paymentStage(p)==='completed'?(lang==='en'?' • Payment completed':' • تم تنفيذ الدفع'):paymentStage(p)==='received'?(lang==='en'?' • Payment request received':' • تم استلام طلب الدفع'):paymentStage(p)==='requested'?(lang==='en'?' • Payment requested':' • طلب دفع'):'';
    return `<div class="timeline-chip${currentClass}${stateClass}" title="${escapeHtml(statusText(status)+paymentLabel)}"><strong>${escapeHtml(p.start||'--:--')} · ${escapeHtml(firstName(p.name))}</strong><small>${escapeHtml(statusText(status)+paymentLabel)}</small></div>`;
  }).join(''):`<div class="queue-empty">${escapeHtml(tr('noAppointments'))}</div>`;
}
function clinicIconAction(icon,label,attributes='',className=''){
  const safeLabel=escapeHtml(label);
  return `<button type="button" class="clinic-icon-action ${className}" ${attributes} aria-label="${safeLabel}" title="${safeLabel}"><span class="clinic-action-symbol" aria-hidden="true">${icon}</span><span class="clinic-action-label">${safeLabel}</span></button>`;
}
function queueCardMarkup(p,index){
  const called=Number(p.callCount||0)>0;
  const position=index+1;
  const callLabel=called?tr('recall'):tr('callNext');
  const lastCall=called&&p.lastCalledAt?` · ${tr('lastCall')} ${new Date(Number(p.lastCalledAt)).toLocaleTimeString(lang==='en'?'en-GB':'ar-SA',{hour:'2-digit',minute:'2-digit'})}`:'';
  const visualStatus=derivedStatus(p);
  const compactActions=VIEW_MODE==='clinic';
  const callAction=compactActions
    ? clinicIconAction(called?'↻':'📣',callLabel,`data-call-id="${escapeHtml(p.id)}"`,'clinic-queue-action')
    : `<button type="button" data-call-id="${escapeHtml(p.id)}">${escapeHtml(callLabel)}</button>`;
  const actualAction=compactActions
    ? clinicIconAction('▶',tr('startActual'),`data-actual-id="${escapeHtml(p.id)}"`,'clinic-queue-action')
    : `<button type="button" data-actual-id="${escapeHtml(p.id)}">${escapeHtml(tr('startActual'))}</button>`;
  return `<article class="queue-card rank-${position} queue-${position} status-${escapeHtml(visualStatus)}${called?' called':''}${p.status==='asks_delay'?' status-asks-delay':''}${p.status==='arrived'?' status-arrived':''}${p.status==='early_arrival'?' status-early-arrival':''}" data-patient-card-id="${escapeHtml(p.id)}" style="animation-delay:${Math.min(index*45,280)}ms">
    <div class="queue-card-top"><div class="queue-position">${position===1?tr('nextDirect'):`${tr('patientNumber')} ${position+1}`}${lastCall}</div><span class="queue-orbit" aria-hidden="true">#${position+1}</span></div>
    <div class="queue-name">${escapeHtml(firstName(p.name))}${treatmentPlanBadgeMarkup(p)}${labCaseBadgeMarkup(p)}</div>
    <div class="queue-meta">${escapeHtml(tr('fileLabel'))}: ${escapeHtml(p.file||'—')} · ${escapeHtml(procedureDisplayName(p.procedure)||'—')} · ${escapeHtml(statusText(derivedStatus(p)))}</div>
    ${appointmentTimeDetailsMarkup(p)}
    <span class="queue-countdown" data-queue-countdown-id="${escapeHtml(p.id)}">${fmtMs(timeDate(p.start)-new Date())}</span>
    <span class="queue-proximity-meter" aria-hidden="true"><i></i></span>
    ${position===1?`<div class="queue-actions">${callAction}${actualAction}</div>`:''}
  </article>`;
}
function treemapMarkup(queue,index=0){
  if(index>=queue.length)return'';
  const card=queueCardMarkup(queue[index],index);
  if(index===queue.length-1)return`<div class="treemap-leaf">${card}</div>`;
  const direction=index%2===0?'horizontal':'vertical';
  return `<div class="queue-split split-${direction}"><div class="treemap-half">${card}</div><div class="treemap-rest">${treemapMarkup(queue,index+1)}</div></div>`;
}
function renderUpcoming(lead){
  // The first pending patient already has the detailed next-patient card.
  const queue=lead?upcomingPatients(lead.id).slice(1):[];
  $('followingPatients').hidden=!queue.length;
  $('followingPatientsTitle').textContent=lang==='en'?`After the next patient (${queue.length})`:`بعد المريض التالي (${queue.length})`;
  $('upcomingStack').innerHTML=queue.map((p,index)=>`<li class="clinic-following-row"><span class="clinic-following-order">#${index+3}</span><strong>${escapeHtml(firstName(p.name))}</strong><time dir="ltr">${escapeHtml(p.start||'—')}–${escapeHtml(appointmentExitTime(p))}</time><span class="clinic-following-status">${escapeHtml(statusText(derivedStatus(p)))} · ${escapeHtml(procedureDisplayName(p.procedure)||'—')} · ${escapeHtml(appointmentDurationLabel(p))}</span></li>`).join('');
}
function updateUpcomingCardVisuals(){
  const cards=[...document.querySelectorAll('[data-patient-card-id]')];
  cards.forEach((card,index)=>{
    const p=patientById(card.dataset.patientCardId);if(!p)return;
    const minutesUntil=(timeDate(p.start).getTime()-Date.now())/60000;
    const proximity=Math.max(0,Math.min(1,1-Math.max(0,minutesUntil)/180));
    card.style.setProperty('--queue-progress',`${Math.round(proximity*100)}%`);
    card.classList.remove('proximity-far','proximity-soon','proximity-near','proximity-now');
    card.classList.add(minutesUntil<=10?'proximity-now':minutesUntil<=30?'proximity-near':minutesUntil<=75?'proximity-soon':'proximity-far');
  });
}
function alertPresentationKey(alert){
  return `${String(alert?.kind||'alert')}|${Number(alert?.updatedAt||0)}|${String(alert?.message||'')}`;
}
function rememberDismissedAlert(alert){
  dismissedAlertKeys.add(alertPresentationKey(alert));
  dismissedAlertKeys=new Set([...dismissedAlertKeys].slice(-30));
  try{sessionStorage.setItem('bestcare_dismissed_alerts',JSON.stringify([...dismissedAlertKeys]))}catch{}
}
function alertWithinDisplayWindow(alert,now=Date.now()){
  const updatedAt=Number(alert?.updatedAt||0);
  const key=alertPresentationKey(alert);
  if(!alertFirstSeenAt.has(key))alertFirstSeenAt.set(key,now);
  const startedAt=updatedAt||alertFirstSeenAt.get(key)||now;
  return startedAt>now||now-startedAt<ALERT_DISPLAY_MS;
}
function alertDisplayStartedAt(alert){
  return Number(alert?.updatedAt||0)||alertFirstSeenAt.get(alertPresentationKey(alert))||Date.now();
}
function visibleAlert(){
  const now=Date.now();
  const localAlert=updateAlert?.kind==='manual'?null:updateAlert;
  const candidates=[localAlert,manualAlert]
    .filter(alert=>alert&&alert.active&&String(alert.message||'').trim()&&alertWithinDisplayWindow(alert,now)&&!dismissedAlertKeys.has(alertPresentationKey(alert)))
    .sort((left,right)=>Number(right.updatedAt||0)-Number(left.updatedAt||0));
  return candidates[0]||{active:false,message:'',updatedAt:0,kind:''};
}
function dismissCurrentAlert(){
  const current=visibleAlert();
  if(!current.active)return;
  rememberDismissedAlert(current);
  clearTimeout(alertAutoHideTimer);
  renderAlertUI();
  renderDoctorWorkspace();
}
function renderAlertUI(){
  const current=visibleAlert();
  const active=Boolean(current.active);
  clearTimeout(alertAutoHideTimer);
  if(active){
    const remaining=Math.max(50,alertDisplayStartedAt(current)+ALERT_DISPLAY_MS-Date.now());
    alertAutoHideTimer=setTimeout(()=>{renderAlertUI();renderDoctorWorkspace()},remaining+50);
  }
  const arrival=['status-arrived','status-early_arrival'].includes(current.kind);
  const delay=current.kind==='status-asks_delay';
  const paymentCompleted=current.kind==='payment-completed';
  els.alertRow.classList.toggle('show',active);
  els.alertRow.classList.toggle('kind-arrival',arrival);
  els.alertRow.classList.toggle('kind-delay',delay);
  els.alertRow.classList.toggle('kind-payment-completed',paymentCompleted);
  els.alertText.textContent=current.message||tr('defaultAlert');
  els.alertBtn.classList.toggle('is-active',active);
  els.alertBtn.classList.toggle('kind-arrival',arrival);
  els.alertBtn.classList.toggle('kind-delay',delay);
  els.alertBtn.classList.toggle('kind-payment-completed',paymentCompleted);
  els.alertBtn.setAttribute('aria-pressed',String(active));
  els.alertBtnHint.textContent=active
    ? tr('alertActiveHint')
    : tr('alertInactiveHint');
  const canClearManualAlert=Boolean(manualAlert.active&&authUser?.role==='admin');
  els.clearAlertBtn.hidden=authUser?.role!=='admin';
  els.clearAlertBtn.disabled=!canClearManualAlert;
  els.clearAlertBtn.textContent=canClearManualAlert
    ?(lang==='en'?'Cancel current alert':'إلغاء التنبيه الحالي')
    :(lang==='en'?'No active alert':'لا يوجد تنبيه فعال');
  els.alertRowDismissBtn.hidden=!active;
  els.alertRowDismissBtn.textContent=lang==='en'?'Dismiss':'إخفاء';
}
const liveMarkupCache=new WeakMap();
function setLiveMarkup(element,markup){
  if(liveMarkupCache.get(element)===markup)return;
  element.innerHTML=markup;liveMarkupCache.set(element,markup);
}
function renderLive(updateStructure=true){
  const derived=patients.map(p=>derivedStatus(p));
  $('statTotal').textContent=patients.length;
  $('statDone').textContent=derived.filter(s=>s==='done').length;
  $('statActive').textContent=derived.filter(s=>s==='active').length;
  $('statWaiting').textContent=derived.filter(s=>['waiting','arrived','early_arrival','late','asks_delay'].includes(s)).length;
  $('statCancel').textContent=derived.filter(s=>s==='cancel').length;

  const denominator=Math.max(1,patients.filter(p=>!['cancel','left'].includes(p.status)).length);
  $('statPercent').textContent=Math.round(patients.filter(p=>p.status==='done').length/denominator*100)+'%';

  const cur=currentPatient();
  const lead=cur||flowLeadPatient();
  const card=$('currentCard');
  const activelyTreating=Boolean(cur&&lead&&String(cur.id)===String(lead.id));
  const leadStatus=lead?derivedStatus(lead):'';
  const treatmentOverrun=Boolean(activelyTreating&&lead&&Date.now()>timeDate(lead.end).getTime());
  const clinicTone=clinicToneFor(lead,activelyTreating);
  card.className='card current-card '+stageFor(lead)+(lead?` status-${escapeHtml(leadStatus)}`:'')+` clinic-tone-${clinicTone}`+(treatmentOverrun?' treatment-overrun':'');
  $('currentVisualIcon').textContent=activelyTreating?'●':['arrived','early_arrival'].includes(leadStatus)?'✓':lead?'➜':'○';
  $('currentVisualIcon').classList.toggle('arrival-pulse',['arrived','early_arrival'].includes(leadStatus));
  $('currentLabel').textContent=activelyTreating?(lang==='en'?'CURRENT PATIENT — IN TREATMENT':'المريض الحالي — قيد العلاج'):['arrived','early_arrival'].includes(leadStatus)?statusText(leadStatus):tr('nextToCall');
  setLiveMarkup($('currentName'),lead?`${escapeHtml(firstName(lead.name))}<span class="current-plan-mark">${treatmentPlanBadgeMarkup(lead)}</span>${labCaseBadgeMarkup(lead)}`:escapeHtml(tr('noCurrent')));
  $('currentMeta').textContent=lead?`${tr('fileLabel')}: ${lead.file||'—'} • ${procedureDisplayName(lead.procedure)||'—'} • ${statusText(derivedStatus(lead))}`:tr('noSchedule');
  if($('currentStartTime'))$('currentStartTime').textContent=lead?.start||'—';
  if($('currentExitLabel'))$('currentExitLabel').textContent=appointmentExitLabel(lead);
  if($('currentEndTime'))$('currentEndTime').textContent=appointmentExitTime(lead);
  if($('currentDuration'))$('currentDuration').textContent=appointmentDurationLabel(lead);
  const scheduleDelta=lead?(activelyTreating?timeDate(lead.end).getTime()-Date.now():timeDate(lead.start).getTime()-Date.now()):0;
  $('currentCountdown').textContent=lead?(treatmentOverrun?`+${fmtMs(Math.abs(scheduleDelta))}`:fmtMs(scheduleDelta)):'--:--:--';
  if($('currentCountdownLabel'))$('currentCountdownLabel').textContent=treatmentOverrun?(lang==='en'?'Overtime — treatment still running':'تجاوز الموعد — العلاج مستمر'):(lang==='en'?'Time to appointment end':'الوقت حتى نهاية الموعد');
  if($('currentCountdownHint'))$('currentCountdownHint').textContent=treatmentOverrun?(lang==='en'?'Finish the current patient to move the queue':'أكمل المريض الحالي لتنتقل القائمة تلقائيًا'):(lang==='en'?'Entry and exit remain fixed to the schedule':'وقت الدخول والخروج محفوظان حسب جدول الموعد');
  $('actualTimer').textContent=lead?.actualStartedAt?fmtMs(Date.now()-Number(lead.actualStartedAt)):'--:--:--';
  $('actualTimerHint').textContent=lead?.actualStartedAt?`${tr('startedAt')} ${new Date(Number(lead.actualStartedAt)).toLocaleTimeString(lang==='en'?'en-GB':'ar-SA')}`:tr('actualStartHint');
  const notice=$('currentStatusNotice');
  notice.hidden=!lead;
  notice.className='current-status-notice '+(treatmentOverrun?'is-overrun':activelyTreating?'is-active':['arrived','early_arrival'].includes(leadStatus)?'is-arrived':'is-waiting');
  if(lead){
    const appointmentStart=timeDate(lead.start).getTime();
    const waitingBase=Number(lead.arrivedAt||appointmentStart);
    const beforeAppointment=Date.now()<appointmentStart;
    $('currentStatusTitle').textContent=treatmentOverrun?(lang==='en'?'Overtime — treatment still running':'تجاوز الوقت — العلاج مستمر'):activelyTreating?(lang==='en'?'Treatment confirmed and running':'تم تأكيد بدء العلاج'):leadStatus==='arrived'?(lang==='en'?'Patient arrived — waiting to start':'وصل المريض — بانتظار بدء العلاج'):leadStatus==='early_arrival'?(lang==='en'?'Early arrival — waiting for appointment':'وصول مبكر — بانتظار موعد العلاج'):(lang==='en'?'Waiting for treatment confirmation':'بانتظار تأكيد بدء العلاج');
    $('currentStatusText').textContent=treatmentOverrun?(lang==='en'?'The next patient stays visible until you finish this session':'المريض التالي ظاهر بوضوح حتى تنهي هذه الجلسة'):activelyTreating?(lang==='en'?'Actual treatment time is being tracked':'يتم الآن احتساب مدة العلاج الفعلية'):beforeAppointment?(lang==='en'?'Time remaining until the scheduled appointment':'الوقت المتبقي حتى الموعد المحدد'):(lang==='en'?'Waiting time until treatment starts':'مدة الانتظار حتى بدء العلاج');
    $('waitingTimer').textContent=treatmentOverrun?`+${fmtMs(Date.now()-timeDate(lead.end).getTime())}`:activelyTreating?fmtMs(Date.now()-Number(lead.actualStartedAt||Date.now())):beforeAppointment?fmtMs(appointmentStart-Date.now()):fmtMs(Date.now()-waitingBase);
  }

  const nextCallout=$('nextPatientCallout');
  const nextPatient=lead?upcomingPatients(lead.id)[0]:null;
  const upcomingPanel=document.querySelector('.upcoming-panel');
  if(upcomingPanel){
    upcomingPanel.classList.toggle('is-overrun',treatmentOverrun);
    const upcomingHead=upcomingPanel.querySelector('.upcoming-head h2');
    if(upcomingHead)upcomingHead.textContent=treatmentOverrun?(lang==='en'?'Next patient — ready to call':'المريض التالي — جاهز للاستدعاء'):(lang==='en'?'Upcoming patients':'المرضى القادمون');
  }
  if(nextCallout){
    const showNext=Boolean(nextPatient);
    const canCallNext=Boolean(nextPatient&&activelyTreating);
    nextCallout.hidden=!showNext;
    nextCallout.classList.toggle('is-overrun',treatmentOverrun);
    const nextCallButton=$('nextPatientCallBtn');
    if(nextCallButton){
      nextCallButton.disabled=!canCallNext;
      nextCallButton.dataset.nextCallId=canCallNext?String(nextPatient.id):'';
    }
    if(showNext){
      const nextDisplay=VIEW_MODE==='admin'?patientWithDirectoryIdentity(nextPatient):nextPatient;
      $('nextPatientLabel').textContent=lang==='en'?'NEXT PATIENT — IN QUEUE':'المريض التالي — في الدور';
      $('nextPatientName').textContent=VIEW_MODE==='admin'?String(nextDisplay.name||nextPatient.name||'—'):firstName(nextPatient.name);
      $('nextPatientMeta').textContent=`${tr('fileLabel')}: ${nextPatient.file||'—'} · ${statusText(derivedStatus(nextPatient))}`;
      if($('nextPatientStartLabel'))$('nextPatientStartLabel').textContent=lang==='en'?'Entry':'الدخول';
      if($('nextPatientEndLabel'))$('nextPatientEndLabel').textContent=appointmentExitLabel(nextPatient);
      if($('nextPatientDurationLabel'))$('nextPatientDurationLabel').textContent=lang==='en'?'Duration':'مدة الموعد';
      if($('nextPatientStart'))$('nextPatientStart').textContent=nextPatient.start||'—';
      if($('nextPatientEnd'))$('nextPatientEnd').textContent=appointmentExitTime(nextPatient);
      if($('nextPatientDuration'))$('nextPatientDuration').textContent=appointmentDurationLabel(nextPatient);
      $('nextPatientTime').textContent=fmtMs(timeDate(nextPatient.start)-new Date());
      if(nextCallButton)nextCallButton.textContent=canCallNext?(Number(nextPatient.callCount||0)>0?(lang==='en'?'Recall next':'إعادة استدعاء التالي'):(lang==='en'?'Call next':'استدعاء التالي')):(lang==='en'?'After current session':'بعد إنهاء الحالي');
    }else{
      if($('nextPatientName'))$('nextPatientName').textContent='—';
      if($('nextPatientMeta'))$('nextPatientMeta').textContent='—';
      if($('nextPatientStart'))$('nextPatientStart').textContent='—';
      if($('nextPatientEnd'))$('nextPatientEnd').textContent='—';
      if($('nextPatientDuration'))$('nextPatientDuration').textContent='—';
      if($('nextPatientTime'))$('nextPatientTime').textContent='—';
    }
  }

  document.querySelectorAll('[data-queue-countdown-id]').forEach(el=>{
    const p=patientById(el.dataset.queueCountdownId);
    if(p)el.textContent=fmtMs(timeDate(p.start)-new Date());
  });
  updateUpcomingCardVisuals();

  if(updateStructure){
    renderCompactTimeline(lead);
    renderUpcoming(lead);
    const callLabel=Number(lead?.callCount||0)>0?tr('recall'):tr('callPatient');
    const actualLabel=lead?.actualStartedAt?tr('actualRunning'):tr('startActual');
    const currentActions=lead
      ? VIEW_MODE==='clinic'
        ? `${clinicIconAction(Number(lead.callCount||0)>0?'↻':'📣',callLabel,`data-call-id="${escapeHtml(lead.id)}"`,'clinic-current-action')}${clinicIconAction(lead.actualStartedAt?'⏱':'▶',actualLabel,`data-actual-id="${escapeHtml(lead.id)}" ${lead.actualStartedAt?'disabled':''}`,'clinic-current-action')}${clinicIconAction('📋',treatmentPlanButtonText(lead),`data-plan-id="${escapeHtml(lead.id)}"`,'clinic-current-action')}${activelyTreating?clinicIconAction('✓',tr('finishPatient'),`data-finish-id="${escapeHtml(lead.id)}"`,'clinic-current-action finish'):''}`
        : `<button type="button" data-call-id="${escapeHtml(lead.id)}">${escapeHtml(callLabel)}</button><button type="button" data-actual-id="${escapeHtml(lead.id)}" ${lead.actualStartedAt?'disabled':''}>${escapeHtml(actualLabel)}</button><button type="button" data-plan-id="${escapeHtml(lead.id)}">${escapeHtml(treatmentPlanButtonText(lead))}</button>${activelyTreating?`<button type="button" class="finish" data-finish-id="${escapeHtml(lead.id)}">${escapeHtml(tr('finishPatient'))}</button>`:''}`
      : '';
    $('currentActions').innerHTML=currentActions;
    renderAlertUI();
  }
  syncClinicTopmostDisplay();
}

function renderDoctorWorkspace(){
  if(!$('doctorActionQueue'))return;
  const planTasks=patients
    .filter(patient=>['draft','rejected'].includes(effectiveTreatmentPlanStatus(patient)))
    .sort((a,b)=>String(a.start||'').localeCompare(String(b.start||'')));
  const postTreatmentTasks=patients
    .filter(patient=>derivedStatus(patient)==='done'&&!patient.paymentRequired&&!effectiveTreatmentPlanStatus(patient))
    .sort((a,b)=>String(a.start||'').localeCompare(String(b.start||'')));
  const paymentRequests=patients.filter(patient=>patient.paymentRequired);
  const submittedPlans=patients.filter(patient=>['submitted','patient_accepted'].includes(effectiveTreatmentPlanStatus(patient)));
  const tasks=[
    ...planTasks.map(patient=>{
      const status=effectiveTreatmentPlanStatus(patient);
      const isRevision=status==='rejected';
      const record=treatmentPlanRecord(patient);
      const detail=isRevision
        ?(record?.rejectionReason?(lang==='en'?`Return reason: ${record.rejectionReason}`:`سبب الإعادة: ${record.rejectionReason}`):(lang==='en'?'Administration returned it for correction and resubmission.':'أعادتها الإدارة لتعديل الطبيب ثم إعادة إرسالها.'))
        :(lang==='en'?'A treatment plan draft needs review before it is sent to administration.':'مسودة خطة تحتاج مراجعة قبل إرسالها للإدارة.');
      return `<article class="doctor-action-item ${isRevision?'is-revision':'is-urgent'}">
        <span class="doctor-action-mark" aria-hidden="true">${isRevision?'↺':'✓'}</span>
        <div><strong>${escapeHtml(firstName(patient.name))} — ${escapeHtml(patient.file||(lang==='en'?'No file number':'بدون رقم ملف'))}</strong><small>${escapeHtml(detail)}</small></div>
        <button type="button" data-doctor-plan-id="${escapeHtml(patient.id)}">${isRevision?(lang==='en'?'Correct and resubmit':'تعديل وإعادة الإرسال'):(lang==='en'?'Review plan':'مراجعة الخطة')}</button>
      </article>`;
    }),
    ...postTreatmentTasks.map(patient=>`<article class="doctor-action-item">
      <span class="doctor-action-mark" aria-hidden="true">＋</span>
      <div><strong>${escapeHtml(firstName(patient.name))} — ${escapeHtml(patient.file||(lang==='en'?'No file number':'بدون رقم ملف'))}</strong><small>${lang==='en'?'Treatment is complete; send a payment order or create a treatment plan.':'اكتمل العلاج؛ أرسل أمر الدفع أو أنشئ خطة علاجية.'}</small></div>
      <button type="button" data-doctor-completion-id="${escapeHtml(patient.id)}">${lang==='en'?'Post-treatment actions':'إجراءات ما بعد العلاج'}</button>
    </article>`)
  ];
  const currentAlert=visibleAlert();
  const alertActive=Boolean(currentAlert.active&&currentAlert.message);
  const alertKind=String(currentAlert.kind||'');
  const alertPresentation=alertKind.includes('arriv')||alertKind==='payment-completed'
    ?{className:alertKind.includes('arriv')?'kind-arrival':'kind-payment',tone:'success',icon:'✓',label:alertKind.includes('arriv')?(lang==='en'?'Patient arrival':'وصول مريض'):(lang==='en'?'Payment completed':'تم تنفيذ الدفع')}
    :alertKind.includes('delay')
      ?{className:'kind-delay',tone:'warning',icon:'⏱',label:lang==='en'?'Delay inquiry':'استفسار عن التأخير'}
      :alertKind.includes('payment')
        ?{className:'kind-payment',tone:'warning',icon:'﷼',label:lang==='en'?'Payment update':'تحديث دفع'}
      :alertKind.includes('cancel')||alertKind.includes('left')
          ?{className:'kind-cancel',tone:'danger',icon:'×',label:lang==='en'?'Important patient status':'تحديث مهم لحالة المريض'}
          :alertKind==='manual'
            ?{className:'kind-cancel',tone:'danger',icon:'!',label:lang==='en'?'Urgent administration alert':'تنبيه مهم من الإدارة'}
            :{className:'',tone:'info',icon:'!',label:lang==='en'?'New clinic alert':'تنبيه جديد من الإدارة'};
  const alertMarkup=alertActive?`<article class="doctor-alert-message ${alertPresentation.className}">
    <span aria-hidden="true">${alertPresentation.icon}</span>
    <div><strong>${escapeHtml(alertPresentation.label)}</strong><small>${escapeHtml(currentAlert.message)}</small></div>
  </article>`:'';
  const totalAttention=tasks.length+(alertActive?1:0);
  $('doctorActionCount').textContent=String(totalAttention);
  $('doctorApprovalCount').textContent=String(planTasks.length);
  $('doctorPaymentCount').textContent=String(paymentRequests.length);
  $('doctorSubmittedCount').textContent=String(submittedPlans.length);
  $('doctorActionQueue').innerHTML=alertMarkup+(tasks.length
    ?tasks.join('')
    :alertActive?'':`<div class="doctor-action-empty">${lang==='en'?'No approvals are waiting for the doctor now.':'لا توجد اعتمادات تنتظر الطبيب حاليًا.'}</div>`);
  const floating=$('doctorFloatingAlerts');
  const hasRejectedPlan=planTasks.some(patient=>effectiveTreatmentPlanStatus(patient)==='rejected');
  const alertTone=alertActive?alertPresentation.tone:hasRejectedPlan?'danger':tasks.length?'warning':'info';
  floating.classList.remove('tone-success','tone-danger','tone-warning','tone-info');
  floating.classList.add(`tone-${alertTone}`);
  floating.hidden=VIEW_MODE!=='clinic'||totalAttention===0;
  if(floating.hidden){
    $('doctorFloatingAlertPanel').hidden=true;
    $('doctorFloatingAlertBtn').setAttribute('aria-expanded','false');
    $('doctorFloatingAlertPeek').hidden=true;
    return;
  }
  if(!alertActive)$('doctorFloatingAlertPeek').hidden=true;
  const alertTimestamp=Number(currentAlert.updatedAt||0);
  const isScreenMode=document.body.classList.contains('screen-mode');
  if(alertActive&&(isScreenMode||alertTimestamp>lastDoctorFloatingAlertAt)){
    if(alertTimestamp>lastDoctorFloatingAlertAt){
      lastDoctorFloatingAlertAt=alertTimestamp;
      sessionStorage.setItem('bestcare_doctor_alert_seen_at',String(alertTimestamp));
    }
    $('doctorFloatingPeekIcon').textContent=alertPresentation.icon;
    $('doctorFloatingPeekLabel').textContent=alertPresentation.label;
    $('doctorFloatingPeekText').textContent=currentAlert.message;
    $('doctorFloatingAlertPeek').hidden=false;
    clearTimeout(doctorAlertPeekTimer);
    if(!isScreenMode)doctorAlertPeekTimer=setTimeout(()=>{$('doctorFloatingAlertPeek').hidden=true},12000);
  }
}
// Waiting-room display: post first names, times and status to the display page
// in the same browser. No server calls and no identifiers leave the dashboard.
let waitingDisplayChannel=null;
function waitingDisplaySnapshot(){
  const items=patients.map(p=>({p,status:derivedStatus(p)})).sort((a,b)=>String(a.p.start||'').localeCompare(String(b.p.start||'')))
    .map(({p,status})=>{const arrivedAt=visitTimerStart(p),completedAt=Number(p.completedAt||0);return {first:firstName(p.name),time:String(p.start||''),status,startedAt:status==='active'?Number(p.actualStartedAt||p.arrivedAt||0):0,arrivedAt:['done','cancel','left'].includes(status)?0:arrivedAt,visitMinutes:status==='done'&&arrivedAt&&completedAt>=arrivedAt?Math.max(1,Math.round((completedAt-arrivedAt)/60000)):0}});
  return{type:'snapshot',clinicId:ACTIVE_CLINIC_ID,clinicName:[currentClinic?.doctorName,currentClinic?.name].filter(Boolean).join(' · '),lang,date:selectedDate,items};
}
// hello من شاشة العيادة لهذه العيادة: تُسجَّل، وإن كانت اللوحة مخفية وكان الربط منقطعًا يُعاد جدولة السحب إلى 60 ث فورًا
function waitingDisplayHello(data){
  if(data?.clinicId&&String(data.clinicId)!==String(ACTIVE_CLINIC_ID))return;
  const wasLinked=waitingDisplayLinked();
  waitingDisplayHelloAt=Date.now();
  if(!wasLinked&&document.hidden&&sync.autoStarted&&!sync.cycleRunning&&syncCadence().workHours)scheduleAutomaticSync(syncCadence().delay);
  publishWaitingDisplay();
}
function publishWaitingDisplay(){
  if(!waitingDisplayChannel){try{waitingDisplayChannel=new BroadcastChannel('bestcare-waiting-display');waitingDisplayChannel.addEventListener('message',event=>{if(event.data?.type==='hello')waitingDisplayHello(event.data)})}catch{return}}
  if(document.body.classList.contains('auth-locked'))return;
  try{waitingDisplayChannel.postMessage(waitingDisplaySnapshot())}catch(error){console.warn('Waiting display update failed',error)}
}
function openWaitingDisplay(){
  setSettingsMenuOpen(false);
  const opened=window.open(`./waiting-display.html?clinic=${encodeURIComponent(ACTIVE_CLINIC_ID)}`,'bestcareWaitingDisplay');
  if(!opened)toast(lang==='en'?'Allow pop-ups':'اسمح بالنوافذ المنبثقة',lang==='en'?'The browser blocked the waiting-room window.':'منع المتصفح فتح نافذة شاشة الانتظار.');
  else toast(lang==='en'?'Clinic screen opened':'فُتحت شاشة العيادة',waitingDisplayKeepOpenText());
  setTimeout(publishWaitingDisplay,800);
}
function mountWaitingDisplayButton(){
  const anchor=$('screenBtn')||$('logoutBtn');if(!anchor||$('waitingDisplayBtn'))return;
  const button=document.createElement('button');button.id='waitingDisplayBtn';button.type='button';
  button.addEventListener('click',openWaitingDisplay);anchor.insertAdjacentElement('afterend',button);labelWaitingDisplayButton();
}
function labelWaitingDisplayButton(){const button=$('waitingDisplayBtn');if(!button)return;button.textContent=lang==='en'?'📺 Waiting-room screen':'📺 شاشة الانتظار للمرضى';button.title=waitingDisplayKeepOpenText()}
function waitingDisplayKeepOpenText(){return lang==='en'?'The clinic dashboard must stay open on the same device so the screen receives updates.':'يجب أن تبقى لوحة العيادة مفتوحة على الجهاز نفسه حتى تصل التحديثات للشاشة.'}
function render(){
  renderFloatingLabButton();
  renderTable();
  renderLive();
  renderAdminPatientHub();
  renderPaymentPanel();
  renderDoctorWorkspace();
  // صندوق «خطط مسعّرة بانتظار اعتماد الإدارة» يتبع آخر سجل محمّل (بلا طلبات إضافية)
  if(VIEW_MODE==='admin')renderCostedApprovalBox();
  updateModernAdminSidebar();
  publishWaitingDisplay();
  window.dispatchEvent(new Event('bestcare:render'));
}
/* جسر واجهة v2: لقطة قراءة من الحالة الحالية، وأفعال تمر كلها بالمسارات القائمة نفسها (mutate والنوافذ الحالية). */
function v2PatientSnapshot(p){
  const admin=VIEW_MODE==='admin',identity=patientWithDirectoryIdentity(p),status=derivedStatus(p),planStatus=effectiveTreatmentPlanStatus(p),compliance=treatmentPlanComplianceState(p);
  const items=(Array.isArray(p.paymentItems)?p.paymentItems:[]).map(item=>({name:procedureDisplayName(item.name,item.code),quantity:Math.max(1,Number(item.quantity||1)),free:Boolean(item.free),teeth:Array.isArray(item.teeth)?item.teeth.slice():[],fromPlan:item.fromPlan===true,priceEdited:item.priceEdited===true,unitPrice:admin&&item.unitPrice!==''&&item.unitPrice!==undefined&&Number.isFinite(Number(item.unitPrice))?Number(item.unitPrice):null}));
  const labCases=patientLabCases(p,{activeOnly:false}),activeLab=labCases.find(item=>!['delivered_patient','cancelled'].includes(item.status));
  const aftercareNeeded=rootCanalAftercareRequired(p.paymentItems),aftercarePending=rootCanalAftercarePending(p);
  return {
    id:String(p.id),name:admin?(String(identity.name||'').trim()||'—'):firstName(identity.name),file:String(identity.file||''),fileMissing:!identity.file||isZeroFileNumber(identity.file),
    start:String(p.start||''),end:String(p.end||''),procedure:procedureDisplayName(p.procedure)||'',status,rawStatus:String(p.status||''),
    timerStart:visitTimerStart(p),completedAt:Number(p.completedAt||0),dailyNote:String(p.dailyNote||''),
    planStatus:PLAN_STATUS_VALUES.includes(planStatus)?planStatus:'',planLabel:PLAN_STATUS_VALUES.includes(planStatus)?planStatusLabels()[planStatus]:'',planAlert:compliance?String(compliance.kind||compliance.state||'alert'):'',
    paymentStage:paymentStage(p)||'',paymentRequired:Boolean(p.paymentRequired),paymentNotRequired:Number(p.paymentNotRequiredAt||0)>0,paymentRequestedAt:Number(p.paymentRequestedAt||0),paymentNote:String(p.paymentNote||''),paymentDiscount:String(p.paymentDiscount||''),paymentItems:items,
    paymentTotal:admin?paymentPricedTotal(p.paymentItems):null,paymentPaid:admin?paymentPaidAmount(p):null,
    labNeeded:patientNeedsLabCase(p),labStatus:activeLab?labStatusText(activeLab.status):(labCases.length?labStatusText(labCases[0].status):''),labActive:Boolean(activeLab),labCount:labCases.length,
    aftercare:aftercareNeeded?(aftercarePending?'pending':'sent'):'',
    urgentRequested:Number(p.earliestAppointmentRequestedAt||0)>0,reviewRequested:Number(p.reviewRequestedAt||0)>0,
    pendingSync:completionAwaitingSync(p.id),
    // قرار المالك 2026-12-12: لا «بانتظار اعتماد الإدارة» في الصف؛ بدلها حالة واحدة «📤 بانتظار الإرسال للمريض»
    awaitingShare:patientPlanAwaitingShare(p)
  };
}
/* قرار المالك 2026-12-12 (تبسيط المسار): الممرضة ترسل (إرسالها = اعتماد الطبيب) ← الإدارة تعتمد وتشارك ← «مكتمل».
   «بانتظار» = من خطة سريعة ولم تعتمدها الإدارة، غير ملغاة/مرفوضة، ومصدرها غير محذوف. الشرط نفسه في الخادم:
   costed-approval-rule.js (BestCareCostedApproval). موافقة المريض اختيارية ولا تُبقي الخطة في الصندوق.
   القائمة والإشعار يتحدثان مع تحديث وارد الخطط السريعة القائم (لا استطلاع جديد). */
function costedPlanPendingApproval(record){
  if(!record||typeof record!=='object')return false;
  const rule=globalThis.BestCareCostedApproval;
  return Boolean(rule&&rule.awaitingAdministration(record));
}
function costedPlanRecordFor(costPlan){
  const canonical=String(costPlan?.registryCanonical||'');
  // الأحدث من سجل المركز (يُحمّل عند فتحه) أو سجل الخطط (يتحدث دوريًا) — لا يبقى «بانتظار» بعد الاعتماد بسبب نسخة قديمة
  const fromCenter=canonical?treatmentPlanCenter.records?.[canonical]:null,fromRegistry=canonical?treatmentPlanRegistry.records?.[canonical]:null;
  const known=fromCenter&&fromRegistry?(Number(fromRegistry.updatedAt||0)>=Number(fromCenter.updatedAt||0)?fromRegistry:fromCenter):(fromCenter||fromRegistry);
  return known?{...known,sourceType:known.sourceType||'quick_plan'}:{...costPlan,sourceType:'quick_plan'};
}
function costedPlanRecordKnown(costPlan){
  const canonical=String(costPlan?.registryCanonical||'');
  return Boolean(canonical&&(treatmentPlanCenter.records?.[canonical]||treatmentPlanRegistry.records?.[canonical]));
}
/* QA5: الصندوق والإشعار لا يعتمدان على نسخة الوارد وحدها:
   - خطة سريعة محذوفة تُستبعد مباشرة من الوارد، قبل وصول سجلها (pending_review لم تعد تُستبعد: لا خطوة للطبيب).
   - رقم ملف صفري/فارغ: الخادم لا يقبل طلب السجل إلا بمفاتيح file|phone|national (لا بالمرجع)، والربط بالجوال ممنوع،
     فلا يتحدث سجلها أبدًا — تبقى في وارد الخطط السريعة وتُستبعد من صندوق الاعتماد.
   - لا تُعرض خطة قبل أن يجيب الخادم عن مفتاح ملفها (لا وميض «بانتظار» عند الفتح)، ولا يصدر إشعار قبل وصول سجلها. */
function pendingCostedPlans(){
  if(!adminQuickPlanActive())return[];
  const requested=new Set(treatmentPlanRegistry.requestedKeys||[]);
  return costedInboxPlans().filter(plan=>{
    if(plan.sourceDeleted===true||plan.costPlan?.sourceDeleted===true)return false;
    const key=costedPlanFileKey(plan);if(!key)return false;
    if(!costedPlanRecordKnown(plan.costPlan)&&!requested.has(key))return false;
    return costedPlanPendingApproval(costedPlanRecordFor(plan.costPlan));
  }).map(plan=>({
    id:String(plan.id),planNo:String(plan.costPlan.planNo),patientId:String(plan.costPlan.patientId||''),date:String(plan.costPlan.date||''),clinicId:String(plan.costPlan.clinicId||ACTIVE_CLINIC_ID),canonical:String(plan.costPlan.registryCanonical||''),patientName:String(plan.patientName||''),patientMrn:String(plan.patientMrn||''),at:Number(plan.updatedAt||plan.createdAt||0),recordKnown:costedPlanRecordKnown(plan.costPlan),
    url:`./treatment-plan.html?${new URLSearchParams({patientId:String(plan.costPlan.patientId||''),date:String(plan.costPlan.date||''),planNo:String(plan.costPlan.planNo),clinic:String(plan.costPlan.clinicId||ACTIVE_CLINIC_ID),view:'admin',lang}).toString()}`
  }));
}
// مفاتيح سجل الخطط للخطط المسعّرة: نفس صيغة planRegistryIdentityKeys (file:رقم) وبرقم ملف غير صفري فقط.
// QA5: المعلّقة أولًا ثم كل خطط الوارد المسعّرة (حد 200)، فلا يسقط مفتاح خطة بعد اعتمادها فيعود سجلها «بانتظار» (تذبذب)
function pendingCostedPlanRegistryKeys(){
  return [...new Set([...pendingCostedPlans(),...costedInboxPlans()].map(costedPlanFileKey).filter(Boolean))].slice(0,200);
}
function costedPlanFileKey(plan){
  const file=normalizedPlanFile(toLatinDigits(plan?.patientMrn));
  return file&&!isZeroFileNumber(file)?`file:${file}`:'';
}
// خطط الوارد المسعّرة غير المحذوفة (فحص typeof لأن الدالة تُستدعى أيضًا قبل تهيئة الوارد)
function costedInboxPlans(){
  if(typeof adminQuickPlans==='undefined'||typeof adminQuickPlanActive!=='function'||!adminQuickPlanActive())return[];
  return adminQuickPlans.plans.filter(plan=>plan&&!plan.deletedAt&&!adminQuickPlans.removed.includes(plan.id)&&plan.costPlan?.planNo);
}
// QA5: عند ظهور مفاتيح جديدة بعد تحميل الوارد: طلب سجل واحد فقط (لا استطلاع) — لا يتكرر لنفس مجموعة المفاتيح الناقصة
function requestRegistryForNewCostedKeys(){
  if(!adminQuickPlanActive())return false;
  const requested=new Set(treatmentPlanRegistry.requestedKeys||[]);
  const missing=pendingCostedPlanRegistryKeys().filter(key=>!requested.has(key)),signature=missing.join('|');
  if(!missing.length||signature===requestRegistryForNewCostedKeys.last)return false;
  requestRegistryForNewCostedKeys.last=signature;
  void refreshTreatmentPlanRegistry(true);
  return true;
}
/* «📤 بانتظار الإرسال للمريض»: للمريض خطة مسعّرة (من سجل الخطط المحمّل نفسه — بلا طلبات جديدة) لم تُطبع PDF ولم تُشارك
   (واتساب/رابط التوقيع) ولم يوقّعها المريض. الموقّعة تُعد مُرسلة. الربط بمفاتيح السجل القائمة (رقم ملف/هوية)، لا بالاسم. */
function patientPlanAwaitingShare(patient){
  const record=treatmentPlanRecord(patient);
  if(!record||!record.planNo||['cancelled','rejected'].includes(String(record.status||'')))return false;
  if(String(record.status||'')==='approved_signed')return false;
  return !(Number(record.lastPrintedAt||0)>0||Number(record.sharedWithPatientAt||0)>0||Number(record.patientAcceptedAt||0)>0||Number(patient?.treatmentPlanPrintedAt||0)>0);
}
function costedApprovalBadgeText(){return lang==='en'?'Plan awaiting administration approval':'خطة بانتظار اعتماد الإدارة'}
// صف المريض: سجل خطته (بالمفاتيح القائمة للسجل) أو خطة سريعة له برقم ملف مطابق تمامًا وغير صفري — لا ربط بالاسم أو الجوال
function patientCostedPlanPending(patient){
  if(costedPlanPendingApproval(treatmentPlanRecord(patient)))return true;
  if(VIEW_MODE!=='admin'||!adminQuickPlans.plans.length)return false;
  const file=normalizedPlanFile(toLatinDigits(patientWithDirectoryIdentity(patient).file||''));
  if(!file||isZeroFileNumber(file))return false;
  return pendingCostedPlans().some(plan=>normalizedPlanFile(toLatinDigits(plan.patientMrn))===file);
}
const costedApprovalSeenKey=()=>`bestcare_costed_approval_seen_${ACTIVE_CLINIC_ID}`;
const COSTED_APPROVAL_BOX_RETIRED=true;
function renderCostedApprovalBox(){
  const inbox=$('adminQuickPlanInbox');if(!inbox)return;
  let box=$('adminCostedApprovalBox');
  if(!box){box=document.createElement('section');box.id='adminCostedApprovalBox';box.className='card admin-costed-approval admin-only';box.setAttribute('aria-live','polite');inbox.insertAdjacentElement('beforebegin',box)}
  // قرار المالك 2026-12-12: «بانتظار اعتماد الإدارة» أُلغي نهائيًا (الإرسال = معتمدة للتسعير) — الصندوق لا يظهر
  if(COSTED_APPROVAL_BOX_RETIRED){box.hidden=true;box.innerHTML='';return}
  const plans=pendingCostedPlans(),en=lang==='en',pendingKey=plans.map(plan=>plan.planNo).join('|');
  if(pendingKey!==renderCostedApprovalBox.key){renderCostedApprovalBox.key=pendingKey;window.dispatchEvent(new Event('bestcare:render'))}
  box.hidden=!plans.length;
  box.innerHTML=plans.length?`<div class="admin-costed-approval-head"><h2>${escapeHtml(en?'Costed plans awaiting your approval':'خطط مسعّرة بانتظار اعتماد الإدارة')} <b>${plans.length}</b></h2><p>${escapeHtml(en?'Sent by the clinic from quick plans. Approve, then share with the patient (signature optional).':'أرسلتها العيادة من الخطط السريعة. اعتمدها ثم شاركها مع المريض (التوقيع اختياري).')}</p></div><ul class="admin-costed-approval-list">${plans.map(plan=>`<li><div><strong>${escapeHtml(plan.patientName||'—')}</strong><small>${escapeHtml(en?'MRN':'ملف')} <bdi>${escapeHtml(plan.patientMrn||'—')}</bdi> · <bdi>${escapeHtml(plan.planNo)}</bdi></small><span class="costed-approval-badge">⏳ ${escapeHtml(costedApprovalBadgeText())}</span></div><div class="admin-costed-approval-actions"><button type="button" data-costed-approve="${escapeHtml(plan.planNo)}" ${costedApprovalBusy.has(plan.planNo)?'disabled aria-busy="true"':''}>${escapeHtml(costedApprovalBusy.has(plan.planNo)?(en?'Approving…':'جارٍ الاعتماد…'):(en?'Approve':'اعتماد'))}</button><a href="${escapeHtml(plan.url)}">${escapeHtml(en?'Open plan':'فتح الخطة')}</a></div></li>`).join('')}</ul>`:'';
  if(!box.dataset.approveBound){box.dataset.approveBound='1';box.addEventListener('click',event=>{const button=event.target.closest('[data-costed-approve]');if(button)approveCostedPlanFromBox(button.dataset.costedApprove)})}
  // إشعار داخل اللوحة عند ظهور خطة جديدة بانتظار الاعتماد (بعد اكتمال تحميل الوارد فقط)
  if(!adminQuickPlans.loaded||adminQuickPlans.loading)return;
  let seen=[];try{seen=JSON.parse(localStorage.getItem(costedApprovalSeenKey())||'[]')}catch{}
  const fresh=plans.filter(plan=>plan.recordKnown&&!seen.includes(plan.planNo));
  if(fresh.length){
    toast(en?'New costed plan awaiting approval':'خطة مسعّرة جديدة بانتظار الاعتماد',en?`${fresh.map(plan=>plan.patientName||plan.patientMrn||plan.planNo).join(', ')} — approve it and share it with the patient.`:`${fresh.map(plan=>plan.patientName||plan.patientMrn||plan.planNo).join('، ')} — اعتمدها وشاركها مع المريض.`);
    try{localStorage.setItem(costedApprovalSeenKey(),JSON.stringify([...new Set([...seen,...fresh.map(plan=>plan.planNo)])].slice(-300)))}catch{}
  }
}
/* اعتماد مباشر من الصندوق: عند الضغط فقط — قراءة مراجعة الخطة ثم طلب POST واحد (لا استطلاع). الخادم صاحب القرار والصلاحية (الإدارة فقط). */
const costedApprovalBusy=new Set();
async function approveCostedPlanFromBox(planNo){
  const plan=pendingCostedPlans().find(item=>item.planNo===String(planNo||''));if(!plan||costedApprovalBusy.has(plan.planNo)||authUser?.role!=='admin')return;
  const en=lang==='en';
  if(!confirm(en?`Approve the costed plan for ${plan.patientName||plan.patientMrn||plan.planNo}? Then open it to share with the patient.`:`اعتماد الخطة المسعّرة للمريض ${plan.patientName||plan.patientMrn||plan.planNo}؟ ثم افتحها لمشاركتها مع المريض.`))return;
  costedApprovalBusy.add(plan.planNo);renderCostedApprovalBox();
  try{
    const scope={clinic:plan.clinicId,patientId:plan.patientId,date:plan.date,planNo:plan.planNo};
    const loaded=await request(`${PLAN_API}?${new URLSearchParams(scope).toString()}`,{},15000),current=await loaded.json().catch(()=>({}));
    if(!loaded.ok||!current?.plan)throw new Error(en?'Could not load the plan. Open it and retry.':'تعذر تحميل الخطة. افتحها وأعد المحاولة.');
    const response=await request('/api/treatment-plan-admin-approval',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'approve',clinicId:plan.clinicId,patientId:plan.patientId,date:plan.date,planNo:plan.planNo,expectedRevision:Number(current.revision||0)})},15000);
    const data=await response.json().catch(()=>({}));
    if(!response.ok||!data.ok)throw new Error(en?String(data.error||'Approval failed').split(' / ')[0]:String(data.errorAr||String(data.error||'').split(' / ').pop()||'تعذر الاعتماد'));
    // الصندوق يتحدث فورًا من نتيجة الخادم، ثم يُعاد طلب السجل مرة واحدة
    const now=Date.now();[treatmentPlanRegistry.records,treatmentPlanCenter.records].forEach(records=>{const record=plan.canonical&&records?.[plan.canonical];if(record)records[plan.canonical]={...record,adminApprovalStatus:'approved',adminApprovedAt:now,updatedAt:now}});
    const inbox=adminQuickPlans.plans.find(item=>String(item.id)===plan.id);if(inbox&&data.quickPlanStatus)inbox.status=data.quickPlanStatus;
    toast(en?'Plan approved ✓':'اعتُمدت الخطة ✓',en?`${plan.patientName||plan.planNo} — open the plan to share it with the patient.`:`${plan.patientName||plan.planNo} — افتح الخطة لمشاركتها مع المريض.`);
    void refreshTreatmentPlanRegistry(true);
  }catch(error){toast(en?'Approval failed':'تعذر الاعتماد',String(error?.message||error))}
  finally{costedApprovalBusy.delete(plan.planNo);renderCostedApprovalBox();renderAdminQuickPlanInbox()}
}
function canHandlePayments(){return authUser?.role==='admin'||authUser?.jobTitle==='reception'}
window.BestCareBridge=Object.freeze({
  snapshot(){return {view:VIEW_MODE,lang,date:selectedDate,today:today(),clinicId:ACTIVE_CLINIC_ID,clinicName:String(currentClinic?.name||''),clinicContext:String($('currentClinicContext')?.textContent||'').trim(),role:String(authUser?.role||''),jobTitle:String(authUser?.jobTitle||''),ready:Boolean(authReady&&authUser),patients:patients.map(v2PatientSnapshot)}},
  setStatus(id,status){
    const patient=patientById(id);if(!patient||!Object.keys(STATUS).includes(status))return;
    if(status==='done'){finishPatient(id);return}
    mutate(()=>{const p=patientById(id);if(p){p.status=status;applyAutomaticStatusAlert(p,status)}});
  },
  notify(title,message){toast(String(title||''),String(message||''))},
  // تفضيل العرض (كمبيوتر/جوال) فقط، لا بيانات مرضى
  viewMode(){try{const v=localStorage.getItem('bestcare_view_mode');return v==='desktop'||v==='mobile'?v:''}catch{return''}},
  setViewMode(mode){try{if(mode==='desktop'||mode==='mobile')localStorage.setItem('bestcare_view_mode',mode)}catch{}},
  /* «عرض الكمبيوتر» على الجوال يخص الجلسة المفتوحة فقط حتى لا يعلق الجوال عليه (تفضيل عرض، ليس بيانات مرضى) */
  viewDesktopSession(){try{return sessionStorage.getItem('bestcare_view_desktop_session')==='1'}catch{return false}},
  setViewDesktopSession(on){try{if(on)sessionStorage.setItem('bestcare_view_desktop_session','1');else sessionStorage.removeItem('bestcare_view_desktop_session')}catch{}},
  // آخر مهمة مختارة في «اختر مهمتك» على هذا الجهاز (طلب المالك 2026-12-12) — مفتاح تفضيل فقط، لا بيانات مرضى
  lastTask(){try{const value=localStorage.getItem('bestcare_last_task')||'';return ['rec','adm','nurse','view'].includes(value)?value:''}catch{return''}},
  rememberTask(key){try{if(['rec','adm','nurse','view'].includes(key))localStorage.setItem('bestcare_last_task',key)}catch{}},
  openPlan(id){openTreatmentPlan(id)},
  splitPlanSignedNote(note){return splitPlanSignedNote(note)},
  /* لوحة «تنبيهات الإدارة» في الواجهة (طلب د. يحيى 2026-12-20): من بيانات الطلبات المحمّلة أصلًا — بلا استطلاع إضافي */
  adminAlerts(){
    if(VIEW_MODE!=='admin'||authUser?.role!=='admin')return null;
    const now=Date.now(),labStatuses=new Set(['needs_adjustment','returned_lab','received_clinic','delivered_coordination','ready_at_lab']);
    const items=appointmentRequests.items.filter(item=>item.status!=='closed').map(item=>({id:String(item.id||''),name:String(item.name||''),status:String(item.status||'new'),statusLabel:appointmentStatusLabel(item.status||'new'),urgentDoctor:item.source==='doctor_earliest',service:appointmentServiceLabel(item),preferredDate:/^\d{4}-\d{2}-\d{2}$/.test(item.preferredDate||'')?item.preferredDate:'',preferredPeriod:['morning','evening'].includes(item.preferredPeriod)?item.preferredPeriod:'',createdAt:Number(item.createdAt||0),overdue:now-Number(item.createdAt||0)>(item.service==='pain'?15*60*1000:30*60*1000)&&item.status!=='booked'}));
    /* «مركز الحجوزات» (طلب د. يحيى 2026-12-26): أرقام اليوم وآخر التحديثات من سجل الطلبات المحمّل أصلًا، بلا أي استدعاء إضافي. */
    const dayKey=ms=>new Date(Number(ms||0)+3*60*60*1000).toISOString().slice(0,10),today=dayKey(now),all=appointmentRequests.items;
    const lastEntry=item=>(Array.isArray(item.history)&&item.history.length?item.history[item.history.length-1]:null);
    items.forEach(entry=>{const source=all.find(item=>String(item.id)===entry.id),last=source?lastEntry(source):null;entry.reactivated=Boolean(source?.reactivatedAt&&last?.by==='المريض'&&entry.status!=='booked');entry.updatedAt=Number(source?.updatedAt||entry.createdAt)});
    const feed=all.flatMap(item=>(Array.isArray(item.history)?item.history.slice(-3):[]).map(entry=>({id:String(item.id||''),name:String(item.name||''),status:String(entry.status||'new'),by:String(entry.by||''),at:Number(entry.at||0),kind:entry.by==='المريض'?'reactivated':entry.by==='النظام'&&entry.status==='new'?'created':String(entry.status||'new')}))).filter(entry=>entry.at>0).sort((left,right)=>right.at-left.at).slice(0,5);
    const count=test=>all.filter(test).length;
    const stats={today:count(item=>dayKey(item.createdAt)===today),waiting:count(item=>item.status==='new'),noAnswer:count(item=>item.status==='no_answer'),contacted:count(item=>item.status==='contacted'),bookedToday:count(item=>item.status==='booked'&&dayKey(item.updatedAt)===today),reactivated:items.filter(entry=>entry.reactivated).length,urgent:items.filter(entry=>entry.urgentDoctor&&entry.status!=='booked').length};
    /* مرضى جدد بلا رقم ملف في قائمة اليوم المحمّلة (من قارئ الكشف): تنبيه للاستقبال لإكمال بياناتهم (طلب د. يحيى 2026-12-26) */
    const noFileCount=patients.filter(p=>p.status!=='cancelled'&&(!p.file||isZeroFileNumber(p.file))&&String(p.nationalId||'').replace(/\D/g,'').length!==10).length;
    const noFile={count:noFileCount,href:`./appointment-entry.html?date=${encodeURIComponent(selectedDate||today())}&clinic=${encodeURIComponent(ACTIVE_CLINIC_ID)}&complete=1`};
    return {items,feed,stats,noFile,labs:labCasesState.cases.filter(item=>labStatuses.has(item.status)).length,total:adminInterventionCount()};
  },
  setAppointmentRequestStatus(id,status,button){if(!['new','contacted','no_answer','booked','closed'].includes(status))return;return updateAppointmentRequestStatus(String(id),status,button||{})},
  /* ملف المريض التفصيلي من أيقونات الصف: البحث برقم ملف أو هوية غير صفريين فقط (BestCarePatientSummary.lookup)؛ لا ربط بالاسم أو الجوال */
  openProfile(id){
    const patient=patientById(id);if(!patient)return false;
    const lookup=window.BestCarePatientSummary?.lookup(patientWithDirectoryIdentity(patient));if(!lookup)return false;
    openModal('patientIdentitySearchModal');loadPatientProfile(lookup);return true;
  },
  openQuickPlan(id){openQuickPlanForPatient(id)},
  /* «تقدم الخطة العلاجية» (طلب المالك 2026-12-12): أحدث خطة سريعة لهذا الملف (?mrn= بمطابقة تامة) + زيارات المريض برقم الملف.
     طلبان متوازيان عند فتح اللوحة فقط (لا استطلاع). لا ربط بالاسم أو الجوال: رقم ملف تام غير صفري فقط. */
  async planProgressContext(id){
    const patient=patientById(id);if(!patient)return {error:true};
    const identity=patientWithDirectoryIdentity(patient),raw=String(identity.file||patient.file||'').trim();
    const base={name:String(identity.name||patient.name||''),file:isZeroFileNumber(raw)?'':raw};
    if(!raw||isZeroFileNumber(raw))return {...base,noFile:true};
    const fileKey=normalizedPlanFile(toLatinDigits(raw));
    /* ربط الخطط (2026-12-31): قراءة الخطة المسعّرة مع الطلبين نفسيهما عند فتح اللوحة فقط — طلب قراءة واحد إضافي، بلا استطلاع وبلا كتابة. */
    const costedParams=()=>{const nationalId=String(identity.nationalId||patient.nationalId||'').replace(/\D/g,''),params=new URLSearchParams({patientId:String(patient.id),date:selectedDate,clinic:ACTIVE_CLINIC_ID,fileNo:raw});if(nationalId.length===10)params.set('nationalId',nationalId);return params.toString()};
    const [plans,profile,costedRead]=await Promise.allSettled([
      request(`/api/quick-treatment-plans?${new URLSearchParams({clinic:ACTIVE_CLINIC_ID,mrn:fileKey}).toString()}`,{},12000).then(async response=>{const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error('quick');return Array.isArray(data.plans)?data.plans:[]}),
      request(`${PATIENT_PROFILE_API}?${new URLSearchParams({type:'file',value:raw,clinic:ACTIVE_CLINIC_ID}).toString()}`,{},25000).then(async response=>{const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error('history');return Array.isArray(data.appointments)?data.appointments:[]}),
      request(`/api/treatment-plan?${costedParams()}`,{},15000).then(async response=>{const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error('costed');return data})
    ]);
    if(plans.status==='rejected')return {...base,error:true};
    const plan=plans.value.filter(item=>!item.deletedAt&&item.status!=='rejected'&&normalizedPlanFile(toLatinDigits(item.patientMrn))===fileKey).sort((a,b)=>Number(b.updatedAt||b.createdAt||0)-Number(a.updatedAt||a.createdAt||0))[0]||null;
    const history={appointments:profile.status==='fulfilled'?profile.value:[],historyError:profile.status==='rejected'};
    const costedData=costedRead.status==='fulfilled'?costedRead.value:null;
    if(plan)return {...base,plan,...history,costedChecked:Boolean(costedData),costedPlan:costedData?.exists&&costedData.plan?costedData.plan:null};
    /* لا خطة سريعة: تُعرض الخطة المسعّرة المعتمدة والمنجز منها حسب أوامر الدفع (طلب د. يحيى 2026-12-27). قراءة فقط، طلب واحد عند فتح النافذة،
       بحث برقم الملف أو الهوية فقط، ولا تُنشأ خطة سريعة ولا يُكتب شيء. غير المعتمدة لا تُعرض. */
    try{
      const data=costedData||{};
      const status=String(data?.plan?.meta?.status||'');
      if(data.exists&&data.plan&&['approved','approved_signed'].includes(status))
        return {...base,plan:data.plan,costed:true,planNo:String(data.plan.meta?.planNo||''),sinceDate:/^\d{4}-\d{2}-\d{2}$/.test(String(data.date||''))?String(data.date):'',...history};
    }catch{}
    return {...base,plan:null,...history};
  },
  openQuickPlanReview(id,plan){
    const params=new URLSearchParams({clinic:ACTIVE_CLINIC_ID,lang});if(plan?.id)params.set('id',String(plan.id));
    location.href=`./quick-plan-review.html?${params.toString()}`;
  },
  openPrescription(id){openPrescription(id)},
  openLab(id){openLabCaseEditor(id)},
  quickAddPatient(){openQuickAddPatient()},
  openAftercare(id){openRootCanalAftercare(id)},
  // يعمل من الإدارة والطبيب معًا؛ الدالة نفسها تنبّه إن لم يكتمل علاج المريض أو كان الطلب مسجلًا
  requestUrgent(id,button){return requestEarliestAppointment(id,button)},
  openPayment(id){if(VIEW_MODE==='clinic')finishPatient(id);else openMissingPaymentOrder(id)},
  /* «مكتمل · تعديل» في صف المريض: يفتح شاشة المنجز وفيها ما سُجّل أو أُرسل قابلًا للتعديل والإضافة */
  editCompletion(id){
    const patient=patientById(id);if(!patient||(VIEW_MODE!=='clinic'&&authUser?.role!=='admin'))return;
    finishPatient(id);
    if(String(pendingCompletionId)!==String(id)||patient.status!=='done')return;
    const hasOrder=Number(patient.paymentRequestedAt||0)>0&&Array.isArray(patient.paymentItems)&&patient.paymentItems.length>0,hasRecord=Array.isArray(patient.doneItems)&&patient.doneItems.length>0;
    if(hasOrder){const required=$('paymentRequiredCheck');required.checked=true;required.dispatchEvent(new Event('change',{bubbles:true}));openDoneScreen('payment')}
    else if(hasRecord){$('noPaymentRequiredCheck').checked=true;openDoneScreen('record','noPayment')}
  },
  editPatient(id){openPatient(id)},
  /* «ملخص الخطة المسعّرة» للاستقبال (طلب د. يحيى 2026-12-27): قراءة فقط، طلب واحد عند فتح النافذة (لا استطلاع).
     البحث برقم ملف غير صفري أو هوية فقط — لا يُرسل الجوال ولا يُربط بالاسم. الصلاحية يفرضها الخادم (canAccessClinic). */
  async planSummaryContext(id){
    const patient=patientById(id);if(!patient)return {error:true};
    const identity=patientWithDirectoryIdentity(patient),rawFile=String(identity.file||patient.file||'').trim(),file=rawFile&&!isZeroFileNumber(rawFile)?rawFile:'';
    const nationalId=String(identity.nationalId||patient.nationalId||'').replace(/\D/g,''),base={name:String(identity.name||patient.name||''),file};
    if(!file&&nationalId.length!==10)return {...base,noIdentity:true};
    const params=new URLSearchParams({patientId:String(patient.id),date:selectedDate,clinic:ACTIVE_CLINIC_ID});
    if(file)params.set('fileNo',file);if(nationalId.length===10)params.set('nationalId',nationalId);
    try{
      const response=await request(`/api/treatment-plan?${params.toString()}`,{},15000),data=await response.json().catch(()=>({}));
      if(!response.ok)return {...base,error:true};
      return {...base,plan:data.exists&&data.plan?data.plan:null};
    }catch{return {...base,error:true}}
  },
  addPatient(){openPatient()},
  editNote(id){updatePatientDailyNote(id)},
  requestReview(id){openReviewComposer(id)},
  deletePatient(id){
    if(!patientById(id)||!confirm(lang==='en'?'Delete this patient from today’s list?':'حذف هذا المريض من قائمة اليوم؟'))return;
    sync.deletedPatientIds=mergeDeletedPatientIds(sync.deletedPatientIds,[id]);
    mutate(()=>patients=patients.filter(p=>String(p.id)!==String(id)));
  },
  acknowledgePayment(id){if(VIEW_MODE!=='admin'||!canHandlePayments())return;mutate(()=>{const p=patientById(id);if(p)p.paymentAcknowledgedAt=p.paymentAcknowledgedAt||Date.now()})},
  completePayment(id){if(VIEW_MODE!=='admin'||!canHandlePayments())return;mutate(()=>{const p=patientById(id);if(p){p.paymentAcknowledgedAt=p.paymentAcknowledgedAt||Date.now();p.paymentCompletedAt=Date.now();updateAlert={active:true,message:lang==='en'?`Payment completed for ${firstName(p.name)}`:`تم تنفيذ الدفع للمريض ${firstName(p.name)}`,updatedAt:Date.now(),kind:'payment-completed'}}})},
  setPaid(id,amount){if(VIEW_MODE==='admin'&&canHandlePayments())setPaymentPaidAmount(id,amount)},
  setDate(value){if(/^\d{4}-\d{2}-\d{2}$/.test(String(value||''))){els.datePicker.value=value;setDate(value)}},
  /* شاشة «مكتمل» بتصميم المسودة: خطة المريض الحالية + ما أُنجز سابقًا (من زيارات سابقة مسجلة برقم الملف) */
  /* «مكتمل» (إصلاح donefix): الطلبات الثلاثة بالتوازي — الخطة المسعّرة من سجل الخطط، وخطط هذا الملف فقط (?mrn=)، والزيارات السابقة.
     كل جزء يُعرض فور وصوله عبر onUpdate، فلا تنتظر الخطة الزيارات السابقة (أبطأ طلب) ولا تبقى «جارٍ تحميل» عالقة.
     الطلبات عند فتح الشاشة فقط (لا استطلاع). الربط برقم ملف تام غير صفري فقط (الخط الأحمر 6). */
  async completionContext(id,onUpdate){
    const patient=patientById(id);if(!patient)return null;
    const identity=patientWithDirectoryIdentity(patient),file=String(identity.file||'').trim(),record=treatmentPlanRecord(patient);
    // ما أُرسل اليوم لهذا المريض (من سجل اليوم نفسه): يظهر «أُرسل اليوم» ولا يُعاد تعبئته في أمر دفع جديد
    const sentAll=[...(Number(patient.paymentRequestedAt||0)>0&&Array.isArray(patient.paymentItems)?patient.paymentItems:[]),...(Array.isArray(patient.doneItems)?patient.doneItems:[])].map(entry=>({code:String(entry?.code||''),name:String(entry?.name||''),teeth:(Array.isArray(entry?.teeth)?entry.teeth:[]).map(String),quantity:Math.max(1,Number(entry?.quantity||1)),free:Boolean(entry?.free)}));
    /* تعديل المنجز بعد الإكمال (طلب د. يحيى 2026-12-29): ما أُرسل يعود قابلًا للتعديل في المخطط. ما لا يمثّله المخطط
       (إجراء مكتوب يدويًا، أو عدد أكبر من 1 بلا أرقام أسنان) يُذكر بالاسم حتى لا يسقط بصمت عند إعادة الإرسال. */
    const sentShown=entry=>entry.code&&entry.code!=='other'&&(entry.teeth.length?entry.quantity<=entry.teeth.length:entry.quantity===1);
    const sentToday=sentAll.filter(sentShown),sentExtra=sentAll.filter(entry=>!sentShown(entry)).map(entry=>`${procedureDisplayName(entry.name,entry.code)||entry.name||entry.code}${entry.quantity>1?` ×${entry.quantity}`:''}`);
    const result={patientId:String(patient.id),name:String(identity.name||patient.name||''),file:isZeroFileNumber(file)?'':file,doctor:[currentClinic?.doctorName,currentClinic?.name].filter(Boolean).join(' · '),plan:null,history:[],sentToday,sentExtra,sentPaid:Number(patient.paymentCompletedAt||0)>0,pendingSync:completionAwaitingSync(patient.id),catalogIds:paymentProcedureCatalog().map(item=>String(item.id)),catalog:paymentProcedureCatalog().map(item=>({id:item.id,name:String(item.name||'')})),errors:[],parts:{plan:'loading',history:'loading'}};
    loadPaymentPlanPrices(patient);
    setCompletionPlanPricing('');
    const same=v=>normalizedPlanFile(toLatinDigits(v)),fileKey=same(result.file);
    const emit=()=>{result.loading=Object.values(result.parts).includes('loading');try{if(typeof onUpdate==='function')onUpdate({...result,errors:[...result.errors],history:[...result.history]})}catch{}};
    let costedShown=false;
    const costedItems=plan=>(Array.isArray(plan?.phases)?plan.phases:[]).flatMap(phase=>(Array.isArray(phase?.items)?phase.items:[]).map(item=>({code:String(item?.code||''),service:String(item?.service||item?.customService||''),teeth:(Array.isArray(item?.teeth)?item.teeth:[]).map(String),kind:String(phase?.kind||''),pending:Boolean(item?.pendingConfirmation)})));
    const fetchCosted=async scope=>{
      const params=new URLSearchParams({clinic:scope.clinicId||ACTIVE_CLINIC_ID,patientId:scope.patientId,date:scope.date,planNo:scope.planNo});
      const response=await request(`${PLAN_API}?${params.toString()}`,{},15000),data=await response.json().catch(()=>({}));
      if(!response.ok||!data?.plan)throw new Error('plan');
      return data.plan;
    };
    const applyCosted=(plan,planNo,fallbackStatus='')=>{
      costedShown=true;
      result.plan={status:String(plan.meta?.status||fallbackStatus||''),planNo:String(planNo),signed:costedPlanSigned(plan.meta),items:costedItems(plan)};
      setCompletionPlanPricing(result.patientId,{planNo,codes:result.plan.items.map(item=>item.code),plan});
      emit();
    };
    const applyQuick=plan=>{
      if(costedShown||!plan)return;
      const grouped=new Map();
      (plan.items||[]).forEach(item=>{
        const code=String(item.procedureCode||item.procedureId||''),kind=String(item.category||'initial'),key=`${code}|${kind}`;if(!code)return;
        if(!grouped.has(key))grouped.set(key,{code,service:String(item.officialName||item.officialNameEn||''),teeth:[],kind});
        const tooth=String(item.toothNumber||'').trim();if(/^\d{2}$/.test(tooth)&&!grouped.get(key).teeth.includes(tooth))grouped.get(key).teeth.push(tooth);
      });
      result.plan={status:String(plan.status||''),planNo:'',source:'quick',signed:false,items:[...grouped.values()]};
      setCompletionPlanPricing(result.patientId,{codes:result.plan.items.map(item=>item.code)});
      emit();
    };
    const recordScope=record?.planNo&&record?.sourcePatientId&&record?.sourceDate?{clinicId:record.clinicId||ACTIVE_CLINIC_ID,patientId:record.sourcePatientId,date:record.sourceDate,planNo:record.planNo}:null;
    const recordTask=recordScope?fetchCosted(recordScope).then(plan=>{applyCosted(plan,recordScope.planNo,record.status);return true}):Promise.resolve(false);
    // خطط هذا الملف فقط (لا قراءة لكل خطط العيادة) — مطابقة تامة بعد التطبيع نفسه في الخادم
    const quickTask=fileKey?(async()=>{
      const response=await request(`/api/quick-treatment-plans?${new URLSearchParams({clinic:ACTIVE_CLINIC_ID,mrn:fileKey}).toString()}`,{},12000),data=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error('quick');
      const plan=(Array.isArray(data.plans)?data.plans:[]).filter(item=>!item.deletedAt&&item.status!=='rejected'&&same(item.patientMrn)===fileKey).sort((a,b)=>Number(b.updatedAt||b.createdAt||0)-Number(a.updatedAt||a.createdAt||0))[0]||null;
      applyQuick(plan);
      return plan;
    })():Promise.resolve(null);
    const planTask=(async()=>{
      const [fromRecord,fromQuick]=await Promise.allSettled([recordTask,quickTask]);
      // لا سجل في الفهرس (مثلًا لم يُحمّل بعد في عرض الطبيب): الخطة المسعّرة المرتبطة بالخطة السريعة نفسها
      const costPlan=fromQuick.status==='fulfilled'?fromQuick.value?.costPlan:null;
      if(!costedShown&&costPlan?.planNo&&costPlan?.patientId&&/^\d{4}-\d{2}-\d{2}$/.test(String(costPlan.date||''))){
        try{applyCosted(await fetchCosted({clinicId:costPlan.clinicId||ACTIVE_CLINIC_ID,patientId:costPlan.patientId,date:costPlan.date,planNo:costPlan.planNo}),costPlan.planNo)}catch{}
      }
      if(!result.plan&&(fromRecord.status==='rejected'||fromQuick.status==='rejected'))result.errors.push('plan');
      result.parts.plan='done';emit();
    })();
    const historyTask=result.file?(async()=>{
      try{
        const response=await request(`${PATIENT_PROFILE_API}?${new URLSearchParams({type:'file',value:result.file,clinic:ACTIVE_CLINIC_ID}).toString()}`,{},25000),data=await response.json().catch(()=>({}));
        if(!response.ok)throw new Error('history');
        // المنجز سابقًا = أوامر الدفع + المنجز المسجل بلا دفعة (doneItems) في زيارات المريض نفسه (برقم الملف)
        result.history=(Array.isArray(data.appointments)?data.appointments:[]).filter(item=>String(item.id)!==String(patient.id)||item.date!==selectedDate).flatMap(item=>[...(Array.isArray(item.paymentItems)?item.paymentItems:[]),...(Array.isArray(item.doneItems)?item.doneItems:[])].map(entry=>({date:String(item.date||''),code:String(entry.code||''),teeth:Array.isArray(entry.teeth)?entry.teeth.map(String):[]})));
      }catch{result.errors.push('history')}
      result.parts.history='done';emit();
    })():(result.parts.history='done',Promise.resolve());
    await Promise.all([planTask,historyTask]);
    result.loading=false;
    return result;
  },
  /* يملأ نافذة «مكتمل» الحالية بما اختاره الطبيب ويتركها مفتوحة للمراجعة والتأكيد: الحفظ والخطة والملحق والمعمل وتعليمات العصب كلها بالمسار القائم */
  /* طلب المعمل السريع من شاشة «مكتمل»: قائمة المعامل، آخر معمل مختار، وهل الإجراء معملي */
  labOptions(){const labs=[...($('labNameSelect')?.options||[])].map(o=>o.value).filter(v=>v&&v!=='other');let last='';try{last=localStorage.getItem(LAST_LAB_KEY)||''}catch{}return{labs,last,works:labWorkTypesByUsage().map(v=>({value:v,label:lang==='en'?(LAB_WORK_EN[v]||v):v})),suggest:items=>labWorkTypeFromPaymentItems(items||[])}},
  requiresLab(item){return paymentItemRequiresLab(item||{})},
  procedureName(name,code=''){return procedureDisplayName(name,code)},
  async prefillCompletion(id,items,lab=null,options={}){
    const patient=patientById(id);if(!patient||(VIEW_MODE!=='clinic'&&authUser?.role!=='admin'))return {ok:false,missing:[]};
    pendingLabPrefill=lab&&(lab.name||lab.work||lab.material||lab.shade||lab.sentNow||lab.followUpDays)?{patientId:String(id),...lab}:null;
    // نافذة الخيارات مفتوحة لهذا المريض (المسار الجديد): لا تُعاد تهيئتها فتبقى اختيارات الطبيب الأخرى (وصفة…)
    const modalOpen=$('paymentModal')?.classList.contains('open')&&String(pendingCompletionId)===String(id);
    /* زر «مكتمل» من شاشة المنجز: نافذة الأسعار القديمة كانت تظهر ثوانيَ أثناء التعبئة ثم تغطيها المراجعة (طلب د. يحيى 2026-12-22).
       تبقى مخفية مع مؤشر «جارٍ تجهيز التأكيد…» حتى تظهر المراجعة؛ وتعود ظاهرة عند «رجوع للتعديل» أو أي خطأ. */
    const quiet=Boolean(options?.complete);
    const chartFlow=modalOpen&&$('paymentModal').classList.contains('chart-flow');
    if(quiet)showCompletionPrefillBusy(true);
    try{
    // الإدارة تستكمل أمر دفع ناقص بنافذتها الخاصة؛ غير ذلك نافذة «مكتمل» المعتادة
    if(!modalOpen){if(VIEW_MODE==='admin'&&paymentMissingAfterCompletion(patient))openMissingPaymentOrder(id);else finishPatient(id)}
    pendingDoneRecord=null;completionDoctorRequest=null;hideDoneAsk();
    // إعادة الإرسال من المخطط بعد «رجوع»: تُمسح تعبئة المحاولة السابقة حتى لا يبقى إجراء أزاله الطبيب
    if(chartFlow)resetPaymentProcedureEditor();
    const required=$('paymentRequiredCheck');required.checked=true;required.dispatchEvent(new Event('change',{bubbles:true}));
    await refreshTreatmentCatalog({}).catch(()=>{});await paymentPlanPricesReady();renderPaymentProcedureOptions(true);
    const catalog=new Set(paymentProcedureCatalog().map(item=>item.id)),missing=[],merged=new Map();
    (Array.isArray(items)?items:[]).forEach(item=>{
      const code=String(item?.code||'');if(!catalog.has(code)){missing.push(String(item?.name||code));return}
      const entry=merged.get(code)||{quantity:0,teeth:new Set(),freeQuantity:0,freeTeeth:new Set()};
      const teeth=(Array.isArray(item.teeth)?item.teeth:[]).map(String).filter(tooth=>/^[1-4][1-8]$/.test(tooth));
      const count=Math.max(1,teeth.length||Number(item.quantity||1));
      teeth.forEach(tooth=>entry.teeth.add(tooth));entry.quantity+=count;
      if(item.free){entry.freeQuantity+=count;teeth.forEach(tooth=>entry.freeTeeth.add(tooth))}
      merged.set(code,entry);
    });
    paymentTeethByProcedure.clear();paymentFreeByProcedure.clear();
    merged.forEach((entry,code)=>{
      const select=document.querySelector(`[data-payment-select="${CSS.escape(code)}"]`);if(!select)return;
      select.checked=true;select.dispatchEvent(new Event('change',{bubbles:true}));
      const quantity=document.querySelector(`[data-payment-quantity="${CSS.escape(code)}"]`);if(quantity){quantity.value=String(Math.min(99,entry.quantity));quantity.dispatchEvent(new Event('input',{bubbles:true}))}
      /* كله مجاني ← خانة «مجاني» للسطر؛ بعضه مجاني ← يبقى السطر مدفوعًا ويُحفظ الجزء المجاني ليُفصل عند الجمع */
      const free=document.querySelector(`[data-payment-free="${CSS.escape(code)}"]`),allFree=entry.freeQuantity>=entry.quantity;
      if(free&&allFree){free.checked=true;free.dispatchEvent(new Event('change',{bubbles:true}))}
      else if(entry.freeQuantity>0)paymentFreeByProcedure.set(code,{quantity:entry.freeQuantity,teeth:[...entry.freeTeeth].sort()});
      if(entry.teeth.size)paymentTeethByProcedure.set(code,[...entry.teeth].sort());
    });
    // إجراءات في المخطط غير موجودة في قائمة إجراءات العيادة (مثل علاج لثة): تُنقل إلى «إجراء آخر» بأسنانها بدل إسقاطها
    if(missing.length){
      const unknown=(Array.isArray(items)?items:[]).filter(item=>!catalog.has(String(item?.code||'')));
      const toothWord=lang==='en'?'tooth':'سن',joiner=lang==='en'?' + ':' + ';
      const text=unknown.map(item=>{const teeth=(Array.isArray(item.teeth)?item.teeth:[]).map(String).filter(tooth=>/^[1-4][1-8]$/.test(tooth));return `${procedureDisplayName(item.name,item.code)}${teeth.length?` (${toothWord} ${teeth.join(lang==='en'?', ':'، ')})`:''}`}).join(joiner).slice(0,160);
      const quantity=unknown.reduce((sum,item)=>sum+Math.max(1,(Array.isArray(item.teeth)?item.teeth.length:0)||Number(item.quantity||1)),0);
      const otherCheck=$('paymentOtherCheck');
      if(otherCheck&&text){
        otherCheck.checked=true;otherCheck.dispatchEvent(new Event('change',{bubbles:true}));
        $('paymentOtherInput').value=text;$('paymentOtherInput').dispatchEvent(new Event('input',{bubbles:true}));
        if($('paymentOtherQuantity'))$('paymentOtherQuantity').value=String(Math.min(99,Math.max(1,quantity)));
        if($('paymentOtherFree'))$('paymentOtherFree').checked=unknown.every(item=>item.free);
      }
    }
    renderPaymentRowTeeth();renderPaymentToothBar();syncPaymentPlanChoice();syncCompletionLabOrderChoice();syncRootCanalAftercareRequirement();
    const selection=collectPaymentItems().items||[];
    // زر واحد في شاشة المنجز: بعد التعبئة تُفتح مراجعة الإكمال مباشرة، والحفظ الآمن القائم (لا نجاح قبل قبول الخادم)
    if(options?.complete){if(quiet)showCompletionPrefillBusy('review');await confirmPatientCompletion();
      if(completionReviewCancelled&&String(pendingCompletionId)===String(id)&&typeof window.BestCareDone==='function'){lastDoneScreen={patientId:String(id),mode:'payment',choice:''};$('paymentModal')?.classList.add('chart-flow');window.BestCareDone(id,{mode:'payment'})}}
    return {ok:true,missing:[],mappedToOther:missing};
    }finally{if(quiet)showCompletionPrefillBusy(false)}
  },
  /* المنجز بلا أمر دفع (لا توجد دفعة / خطة إضافية / يحتاج خطة): يُسجَّل مع الإكمال بالخيار نفسه */
  async recordDone(id,items){
    const patient=patientById(id);if(!patient||String(pendingCompletionId)!==String(id)||!$('paymentModal')?.classList.contains('open'))return {ok:false};
    const clean=(Array.isArray(items)?items:[]).filter(item=>item&&item.code).slice(0,10).map(item=>({code:String(item.code).slice(0,40),name:String(item.name||'').slice(0,100),quantity:Math.max(1,Math.min(99,Number(item.quantity||1))),free:Boolean(item.free),teeth:(Array.isArray(item.teeth)?item.teeth:[]).map(String).filter(tooth=>/^[1-4][1-8]$/.test(tooth))}));
    pendingDoneRecord=clean.length?{patientId:String(id),items:clean}:null;completionDoctorRequest=null;
    await confirmPatientCompletion();
    if(completionReviewCancelled&&String(pendingCompletionId)===String(id))openDoneScreen('record',lastDoneScreen?.choice||'noPayment');
    return {ok:true};
  },
  /* «لا يوجد دفع» بلا منجز: زر صريح في شاشة المنجز يكمل مباشرة (لا سؤال ولا مراجعة إضافية) مع تنبيه التنسيق القائم */
  async completeWithoutDone(id,choice){
    const patient=patientById(id);if(!patient||String(pendingCompletionId)!==String(id)||!$('paymentModal')?.classList.contains('open')||!COMPLETION_CHOICES[choice])return {ok:false};
    pendingDoneRecord=null;completionDoctorRequest={patientId:String(id),choice,label:completionChoiceLabel(choice)};
    skipCompletionReviewOnce=choice==='noPayment';
    try{await confirmPatientCompletion()}finally{skipCompletionReviewOnce=false}
    return {ok:true};
  },
  /* إغلاق شاشة المنجز بـ✕ دون إرسال: يعود الطبيب إلى الزرّين (لا تبقى «يوجد أمر دفع» محددة بلا إجراءات) */
  doneClosed(id,mode){
    if(String(pendingCompletionId)!==String(id)||!$('paymentModal')?.classList.contains('chart-flow'))return;
    const input=$(mode==='payment'?'paymentRequiredCheck':COMPLETION_CHOICES[lastDoneScreen?.choice]?.input||'');
    if(input&&input.checked){input.checked=false;input.dispatchEvent(new Event('change',{bubbles:true}))}
  },
  fullCompletionEditor(){$('paymentModal')?.classList.remove('chart-flow')},
  /* هوية المريض لشاشة المنجز فورًا (قبل تحميل الخطة) — لا تبقى الحقول فارغة */
  completionIdentity(id){
    const patient=patientById(id);if(!patient)return null;
    const identity=patientWithDirectoryIdentity(patient),file=String(identity.file||'').trim();
    return {name:String(identity.name||patient.name||''),file:isZeroFileNumber(file)?'':file,doctor:[currentClinic?.doctorName,currentClinic?.name].filter(Boolean).join(' · ')};
  },
  /* الدخول برمز التحقق (جوال أو بريد) بالمسار القائم request-otp / verify-otp */
  async requestLoginCode(username,contact){
    // رمز التحقق يُرسل بالبريد الإلكتروني فقط (بلا رسائل SMS)
    const value=String(contact||'').trim(),body={username:String(username||'').trim(),method:'email',email:value};
    if(!body.username||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))return {ok:false,error:lang==='en'?'Enter the username and the email registered on your account.':'أدخل اسم المستخدم والبريد الإلكتروني المسجّل في حسابك.'};
    try{const {data}=await authRequest('?action=request-otp',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});if(!data.ok)return {ok:false,error:localizeAuthError(data.error||'')};authChallenge=String(data.challengeId||'');return {ok:true,sent:Boolean(authChallenge)}}catch(error){return {ok:false,error:localizeAuthError(error.message||'')}}
  },
  async verifyLoginCode(code){
    const value=String(code||'').trim();
    if(!authChallenge)return {ok:false,error:lang==='en'?'If the details match an account, a code was sent. Request it again if it did not arrive.':'إن طابقت البيانات حسابًا فقد أُرسل الرمز. اطلبه مرة أخرى إن لم يصل.'};
    if(!/^\d{4}$/.test(value))return {ok:false,error:lang==='en'?'Enter the 4-digit code.':'أدخل رمز التحقق المكوّن من 4 أرقام.'};
    try{const {data}=await authRequest('?action=verify-otp',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({challengeId:authChallenge,code:value})});if(!data.ok)return {ok:false,error:localizeAuthError(data.error||'')};authChallenge='';unlockApp(data.user);return {ok:true}}catch(error){return {ok:false,error:localizeAuthError(error.message||'')}}
  },
  async listUsers(){if(authUser?.role!=='admin')return[];const {response,data}=await authRequest('?action=users-list');if(!response.ok)throw new Error(data.error||'');return Array.isArray(data.users)?data.users:[]},
  async setUserDisabled(username,disabled){if(authUser?.role!=='admin')return false;if(disabled&&!confirm(lang==='en'?`Suspend @${username}? Their open sessions end now.`:`إيقاف الحساب @${username}؟ ستنتهي جلساته المفتوحة الآن.`))return false;const {response,data}=await authRequest('?action=user-status',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username,disabled})});if(!response.ok)throw new Error(data.error||'');return true}
});
function viewUrl(mode,clinicId=ACTIVE_CLINIC_ID){
  const params=new URLSearchParams(location.search);
  params.set('view',mode);
  // الانتقال لصفحة الإدارة أو الطبيب يخرج من شاشة الاستقبال ونبض العيادات (كانت تبقى مفروضة)
  params.delete('desk');params.delete('pulse');
  params.set('date',selectedDate||today());
  if(mode==='clinic')params.set('clinic',clinicId);
  return `${location.pathname}?${params.toString()}`;
}
function applyViewMode(){
  document.body.classList.toggle('view-admin',VIEW_MODE==='admin');
  document.body.classList.toggle('view-clinic',VIEW_MODE==='clinic');
  $('clinicViewLink').classList.toggle('active',VIEW_MODE==='clinic');
  $('adminViewLink').classList.toggle('active',VIEW_MODE==='admin');
  $('clinicViewLink').href=viewUrl('clinic');
  $('adminViewLink').href=viewUrl('admin');
  applyAdminLayout(adminLayoutMode);
  renderFloatingLabButton();
}
function openQuickPlanForPatient(id){
  const patient=patientById(id);if(!patient)return;
  const identity=patientWithDirectoryIdentity(patient),mrn=String(identity.file||patient.file||'').trim();
  if(!mrn||isZeroFileNumber(mrn)){toast(lang==='en'?'Patient file number required':'يلزم رقم ملف المريض',lang==='en'?'Complete the patient file number before opening Quick Plan.':'أكمل رقم ملف المريض قبل فتح الخطة السريعة.');return}
  const params=new URLSearchParams({clinic:ACTIVE_CLINIC_ID,lang,mrn,patientId:String(patient.id||''),patientName:String(identity.name||patient.name||'')});
  location.href=`./quick-plan?${params.toString()}`;
}
function scrollAdminTarget(id,{open=false}={}){
  const target=$(id);if(!target)return;
  if(open&&target.tagName==='DETAILS')target.open=true;
  target.scrollIntoView({behavior:matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'auto':'smooth',block:'start'});
  target.classList.remove('modern-target-flash');requestAnimationFrame(()=>target.classList.add('modern-target-flash'));setTimeout(()=>target.classList.remove('modern-target-flash'),1200);
}
function handleModernAdminAction(action){
  if(action==='overview'){window.scrollTo({top:0,behavior:matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?'auto':'smooth'});return}
  if(action==='appointments'){openTreatmentPlanCenter();operationsCenter.filter='appointments';renderOperationsCenter();return}
  if(action==='payments'){scrollAdminTarget('paymentPanel');return}
  if(action==='plans'){openTreatmentPlanCenter();operationsCenter.filter='plans';renderOperationsCenter();return}
  if(action==='labs'){openTreatmentPlanCenter();operationsCenter.filter='labs';renderOperationsCenter();return}
  if(action==='patient-record'){$('patientIdentitySearchBtn')?.click();return}
  if(action==='patients'){scrollAdminTarget('adminPatientHub',{open:true});return}
  if(action==='add-patient'){$('addBtn')?.click();return}
  if(action==='add-appointments'){location.href=`./appointment-entry.html?date=${encodeURIComponent(selectedDate||today())}&clinic=${encodeURIComponent(ACTIVE_CLINIC_ID)}`;return}
  if(action==='alert'){$('alertBtn')?.click();return}
  if(action==='statistics'){window.open('./statistics.html','bestcare-statistics','noopener');return}
  if(action==='clinics'){$('clinicsBtn')?.click();return}
  if(action==='catalog'){$('treatmentCatalogBtn')?.click();return}
  if(action==='import'){$('importBtn')?.click();return}
  if(action==='presence'){$('presenceBadge')?.click();return}
  if(action==='settings'){const menu=$('settingsMenu');if(menu){menu.classList.add('open');$('settingsBtn')?.focus()}return}
  if(action==='doctor'){location.href=viewUrl('clinic');return}
  if(action==='language'){$('langBtn')?.click();return}
  if(action==='theme'){$('themeToggleBtn')?.click();return}
  if(action==='notifications'){$('notificationsBtn')?.click();return}
  if(action==='sound'){$('soundAlertsBtn')?.click();return}
  if(action==='export'){$('exportBtn')?.click();return}
  if(action==='logout'){$('logoutBtn')?.click();return}
  if(action==='logout-all'){logoutAllDevices();return}
  if(action==='classic'){applyAdminLayout('classic',{save:true});toast(lang==='en'?'Classic interface':'الواجهة الكلاسيكية',lang==='en'?'The previous administration layout is active.':'تمت العودة إلى تصميم الإدارة المعتاد.')}
}
function openAppointmentEntryPage(){location.href=`./appointment-entry.html?date=${encodeURIComponent(selectedDate||today())}&clinic=${encodeURIComponent(ACTIVE_CLINIC_ID)}`}
function ensurePaymentMissingAlert(){
  const panel=$('paymentPanel');
  if(!panel)return null;
  let alert=$('paymentMissingAlert');
  if(!alert){
    alert=document.createElement('div');
    alert.id='paymentMissingAlert';
    alert.className='payment-missing-alert';
    alert.setAttribute('role','alert');
    alert.setAttribute('aria-live','polite');
    const queue=$('paymentQueue');
    if(queue)panel.insertBefore(alert,queue);else panel.appendChild(alert);
  }
  return alert;
}
function renderPaymentMissingAlert(){
  const alert=ensurePaymentMissingAlert();
  if(!alert)return;
  const missing=VIEW_MODE==='admin'
    ?patients.filter(patient=>paymentMissingAfterCompletion(patient))
    :[];
  alert.hidden=!missing.length;
  if(!missing.length){alert.replaceChildren();return}
  const title=lang==='en'?'Remaining payment required':'يلزم تحصيل المبلغ المتبقي';
  const help=lang==='en'?'Treatment is completed, but no payment order was recorded. Review each patient before closing the visit.':'اكتمل العلاج، لكن لم يُسجّل أمر دفع. راجع كل مريض لاستكمال تحصيل المبلغ قبل إغلاق الزيارة.';
  alert.innerHTML=`<div class="payment-missing-alert-icon" aria-hidden="true">!</div><div class="payment-missing-alert-copy"><strong>${escapeHtml(title)} <b>${missing.length}</b></strong><small>${escapeHtml(help)}</small><div class="payment-missing-alert-list">${missing.map(patient=>{const display=patientWithDirectoryIdentity(patient);return `<button type="button" class="payment-missing-alert-item" data-payment-missing-id="${escapeHtml(patient.id)}"><span><b>${escapeHtml(String(display.name||patient.name||'—').trim()||'—')}</b><small>${escapeHtml(lang==='en'?'File':'ملف')} ${escapeHtml(display.file||patient.file||'—')}${display.phone?` · ${escapeHtml(display.phone)}`:''}</small></span><strong>${lang==='en'?'Complete payment':'استكمال الدفع'}</strong></button>`}).join('')}</div></div>`;
}
// Amount due for administration, from the prices stored on the order: the
// approved plan's price first, otherwise the price list. Shown in the admin view only.
function paymentAmountMarkup(items){
  if(VIEW_MODE!=='admin'||!items.length)return'';
  const priced=items.filter(item=>item.free||item.unitPrice!==''&&item.unitPrice!==undefined&&Number.isFinite(Number(item.unitPrice)));
  if(!priced.length)return'';
  const total=priced.reduce((sum,item)=>sum+(item.free?0:Number(item.unitPrice)*Math.max(1,Number(item.quantity||1))),0);
  const fromPlan=items.some(item=>String(item.priceSource||'').startsWith('plan')),fromList=items.some(item=>item.priceSource==='catalog');
  const missing=items.length-priced.length;
  const money=value=>`${Math.round(value).toLocaleString(lang==='en'?'en-US':'ar-SA-u-nu-latn')} ${lang==='en'?'SAR':'ريال'}`;
  return `<div class="payment-amount"><strong>${lang==='en'?'Amount due':'المبلغ المستحق'}: ${money(total)}</strong><small>${fromPlan&&fromList?(lang==='en'?'Approved-plan prices; items outside the plan from the price list':'بأسعار الخطة المعتمدة، وما ليس في الخطة من قائمة الأسعار'):fromPlan?(lang==='en'?'Prices from the approved treatment plan':'الأسعار من الخطة العلاجية المعتمدة'):(lang==='en'?'Prices from the price list':'الأسعار من قائمة الأسعار')}${missing?(lang==='en'?` · ${missing} item(s) without a price`:` · ${missing} بند بلا سعر`):''}</small></div>`;
}
function paymentPricedTotal(items){return (Array.isArray(items)?items:[]).reduce((sum,item)=>sum+(item.free||item.unitPrice===''||item.unitPrice===undefined||!Number.isFinite(Number(item.unitPrice))?0:Number(item.unitPrice)*Math.max(1,Number(item.quantity||1))),0)}
function paymentPaidAmount(patient){return (Array.isArray(patient?.paymentReceipts)?patient.paymentReceipts:[]).reduce((sum,item)=>sum+Math.max(0,Number(item?.amountCents||0)),0)/100}
function paymentDeskReceiptId(patient){return `desk_${patient.id}`}
function setPaymentPaidAmount(patientId,amount){
  const value=Math.max(0,Math.min(1000000,Math.round(Number(amount)||0)));
  mutate(()=>{
    const p=patientById(patientId);if(!p)return;
    const now=Date.now(),deskId=paymentDeskReceiptId(p),receipts=Array.isArray(p.paymentReceipts)?p.paymentReceipts.slice():[];
    const others=receipts.filter(item=>item?.id!==deskId),otherCents=others.reduce((sum,item)=>sum+Math.max(0,Number(item?.amountCents||0)),0);
    const deskCents=Math.max(0,value*100-otherCents),previous=receipts.find(item=>item?.id===deskId);
    p.paymentReceipts=deskCents>0?[...others,{id:deskId,amountCents:deskCents,paidAt:previous?.paidAt||now,recordedAt:previous?.recordedAt||now,updatedAt:now,recordedBy:String(authUser?.displayName||authUser?.username||'').slice(0,80),method:previous?.method||'',note:lang==='en'?'Recorded at reception':'سُجّل من الاستقبال'}]:others;
  });
}
function paymentPaidMarkup(patient,items){
  if(VIEW_MODE!=='admin')return'';
  const total=paymentPricedTotal(items),paid=paymentPaidAmount(patient);
  if(!total&&!paid)return'';
  const money=value=>`${Math.round(value).toLocaleString(lang==='en'?'en-US':'ar-SA-u-nu-latn')} ${lang==='en'?'SAR':'ريال'}`;
  const diff=paid-total,id=escapeHtml(patient.id);
  const balance=!paid?(lang==='en'?'No payment recorded yet':'لم يُسجَّل مبلغ مدفوع بعد'):diff>0?(lang==='en'?`Patient credit: ${money(diff)}`:`رصيد للمريض: ${money(diff)}`):diff<0?(lang==='en'?`Remaining on patient: ${money(-diff)}`:`متبقٍ على المريض: ${money(-diff)}`):(lang==='en'?'Paid in full':'مسدد بالكامل');
  const tone=!paid?'none':diff>0?'credit':diff<0?'due':'settled';
  const step=n=>`<button type="button" data-paid-step="${n}" data-paid-id="${id}" aria-label="${n>0?'+':'−'}${Math.abs(n)}">${n>0?'+':'−'}${Math.abs(n)}</button>`;
  return `<div class="payment-paid ${tone}"><label for="paid_${id}">${lang==='en'?'Paid by patient':'المدفوع من المريض'}</label><div class="payment-paid-controls">${step(-100)}${step(-50)}<input id="paid_${id}" type="number" inputmode="numeric" min="0" step="1" value="${Math.round(paid)}" data-paid-input="${id}">${step(50)}${step(100)}${total?`<button type="button" class="payment-paid-full" data-paid-full="${Math.round(total)}" data-paid-id="${id}">${lang==='en'?'Full amount':'كامل المبلغ'}</button>`:''}</div><small class="payment-paid-balance">${escapeHtml(balance)}</small></div>`;
}
function renderPaymentPanel(){
  if(!$('paymentQueue'))return;
  renderPaymentMissingAlert();
  const invoices=patients.filter(p=>p.paymentRequired).sort((a,b)=>Number(b.paymentRequestedAt||0)-Number(a.paymentRequestedAt||0));
  const pending=invoices.filter(p=>!p.paymentCompletedAt);
  $('paymentCount').textContent=String(pending.length);
  $('paymentQueue').innerHTML=invoices.length?invoices.map(p=>{
    const stage=paymentStage(p);
    const paymentControl=stage==='completed'?`<span class="payment-done">✓ ${lang==='en'?'Payment completed':'تم تنفيذ الدفع'}</span>`:stage==='received'?`<div class="payment-actions-inline"><span class="payment-received">✓ ${lang==='en'?'Request received':'تم استلام الطلب'}</span><button type="button" data-payment-complete-id="${escapeHtml(p.id)}"><span aria-hidden="true">💳</span>${lang==='en'?'Confirm payment completion':'تأكيد تنفيذ الدفع'}</button></div>`:`<button type="button" data-payment-ack-id="${escapeHtml(p.id)}"><span aria-hidden="true">💳</span>${lang==='en'?'Acknowledge payment request':'تأكيد استلام طلب الدفع'}</button>`;
    const planStatus=effectiveTreatmentPlanStatus(p),planControl=planStatus?`<button type="button" class="payment-linked-plan-action ${planStatus==='submitted'?'ready':''}" data-payment-plan-id="${escapeHtml(p.id)}" data-payment-plan-share="${planStatus==='submitted'?'1':'0'}"><span aria-hidden="true">${planStatus==='submitted'?'↗':'▤'}</span>${planStatus==='submitted'?(lang==='en'?'Share plan + signature':'مشاركة الخطة والتوقيع'):(lang==='en'?'Open treatment plan':'فتح الخطة العلاجية')}</button>`:'';
    const controls=`<div class="payment-workflow-actions">${paymentControl}${planControl}</div>`;
    const items=Array.isArray(p.paymentItems)?p.paymentItems:[];
    const details=items.length?`<div class="payment-items-summary">${items.map(item=>`<span class="payment-item-chip${item.free?' free':''}">${escapeHtml(procedureDisplayName(item.name,item.code))}${Array.isArray(item.teeth)&&item.teeth.length?` (${escapeHtml(item.teeth.join(lang==='en'?', ':'، '))})`:''} ×${Number(item.quantity||1)}${item.fromPlan===true?` · ${lang==='en'?'from the plan':'من الخطة'}`:''}${item.priceEdited===true?` · ${lang==='en'?'edited price':'سعر معدّل'}`:''}${item.free?` · ${lang==='en'?'Free':'مجاني'}`:(VIEW_MODE==='admin'&&item.unitPrice!==''&&item.unitPrice!==undefined&&Number.isFinite(Number(item.unitPrice))?` = ${Math.round(Number(item.unitPrice)*Math.max(1,Number(item.quantity||1))).toLocaleString('en-US')}`:'')}</span>`).join('')}</div>`+paymentAmountMarkup(items)+paymentPaidMarkup(p,items):`<p>${escapeHtml(p.paymentAction||(lang==='en'?'Payment action':'إجراء دفع'))}</p>`;
    const signedNote=splitPlanSignedNote(p.paymentNote);
    const discount=`${signedNote.signed?`<p class="payment-plan-signed-note">📋 ${lang==='en'?'Charge per the plan signed by the patient':'التحصيل حسب الخطة الموقعة من المريض'}${signedNote.planNo?` — ${lang==='en'?'plan':'خطة'} ${escapeHtml(signedNote.planNo)}`:''}</p>`:''}${signedNote.rest?`<p class="payment-guidance-note">🧭 ${lang==='en'?'Note':'توجيه'}: ${escapeHtml(signedNote.rest)}</p>`:''}${p.paymentDiscount?`<p class="payment-discount-note">🏷 ${lang==='en'?'Discount':'الخصم'}: ${escapeHtml(p.paymentDiscount)}</p>`:''}`;
    const stageLabel=(lang==='en'?{requested:'New request',received:'Received — awaiting payment',completed:'Paid'}:{requested:'طلب جديد',received:'مستلم — بانتظار الدفع',completed:'مدفوع'})[stage]||'';
    return `<article class="payment-item ${stage}"><div>${stageLabel?`<span class="payment-stage-badge">${escapeHtml(stageLabel)}</span>`:''}<strong>💳 ${escapeHtml(firstName(p.name))} — ${escapeHtml(p.file||(lang==='en'?'No file number':'بدون رقم ملف'))}</strong>${details}${discount}<small>${p.paymentRequestedAt?new Date(Number(p.paymentRequestedAt)).toLocaleString(lang==='en'?'en-GB':'ar-SA'):''}</small></div>${controls}</article>`;
  }).join(''):`<div class="payment-empty">${lang==='en'?'No pending payment actions.':'لا توجد إجراءات دفع معلقة.'}</div>`;
}
function mountAdminQuickPlanInbox(){
  const panel=$('adminQuickPlanInbox');if(!panel||panel.firstElementChild)return;
  panel.className='card admin-quick-plan-inbox admin-only';panel.setAttribute('aria-labelledby','adminQuickPlanInboxTitle');
  panel.innerHTML='<div class="admin-quick-plan-head"><div><span id="adminQuickPlanKicker"></span><h2 id="adminQuickPlanInboxTitle"></h2><p id="adminQuickPlanScope"></p></div><button id="adminQuickPlanRefresh" type="button"></button></div><div class="admin-quick-plan-summary"><span><b id="adminQuickPlanPendingCount">0</b><small id="adminQuickPlanPendingLabel"></small></span><span><b id="adminQuickPlanReviewedCount">0</b><small id="adminQuickPlanReviewedLabel"></small></span></div><p id="adminQuickPlanMessage" class="admin-quick-plan-message" role="status"></p><div id="adminQuickPlanLists" class="admin-quick-plan-lists"></div>';
}
function adminQuickPlanActive(){const urlClinic=new URLSearchParams(location.search).get('clinic')||'clinic-1';return authReady&&authUser?.role==='admin'&&VIEW_MODE==='admin'&&!document.body.classList.contains('auth-locked')&&urlClinic===ACTIVE_CLINIC_ID}
function adminQuickPlanCopy(){return lang==='en'?{kicker:'Administration inbox · separate plans',title:'Quick plans sent to administration',scope:`${currentClinic?.name||ACTIVE_CLINIC_ID} · All dates. A sent plan is approved for pricing automatically.`,refresh:'↻ Refresh',pending:'New · approved for pricing',reviewed:'Approved or completed',loading:'Loading quick plans…',empty:'No quick plans have been sent for this clinic.',pendingEmpty:'No new plans.',reviewedEmpty:'No approved or completed plans.',error:'Could not load quick plans. Refresh to retry.',open:'Open and review',note:'Copy clinical note',copied:'Clinical note copied',copyFailed:'Could not copy the clinical note',file:'MRN',approved:'Approved',completed:'Completed',unknown:'Other status'}:{kicker:'وارد الإدارة · خطط مستقلة',title:'الخطط السريعة المرسلة للإدارة',scope:`${currentClinic?.name||ACTIVE_CLINIC_ID} · كل التواريخ. الخطة المرسلة معتمدة للتسعير تلقائيًا.`,refresh:'↻ تحديث',pending:'جديدة · معتمدة للتسعير',reviewed:'معتمدة أو مكتملة',loading:'جارٍ تحميل الخطط السريعة…',empty:'لا توجد خطط سريعة مرسلة لهذه العيادة.',pendingEmpty:'لا توجد خطط جديدة.',reviewedEmpty:'لا توجد خطط معتمدة أو مكتملة.',error:'تعذر تحميل الخطط السريعة. اضغط تحديث لإعادة المحاولة.',open:'فتح ومراجعة',note:'نسخ الملاحظة السريرية',copied:'تم نسخ الملاحظة السريرية',copyFailed:'تعذر نسخ الملاحظة السريرية',file:'ملف',approved:'معتمدة',completed:'مكتملة',unknown:'حالة أخرى'}}
function adminQuickPlanRow(plan,copy){
  const params=new URLSearchParams({clinic:ACTIVE_CLINIC_ID,id:String(plan.id),lang});
  const note=String((lang==='en'?plan.patientFileSummaryEn:plan.patientFileSummaryAr)||plan.outputOverrides?.clinicalNote||plan.clinicalNote||'').trim();
  const timestamp=Number(plan.createdAt||plan.updatedAt||0),date=Number.isFinite(timestamp)&&timestamp>0?new Intl.DateTimeFormat(lang==='en'?'en-GB':'ar-SA-u-ca-gregory-nu-latn',{timeZone:'Asia/Riyadh',dateStyle:'medium',timeStyle:'short'}).format(new Date(timestamp)):'—';
  const status=plan.status==='pending_review'?copy.pending:plan.status==='approved'?copy.approved:plan.status==='completed'?copy.completed:copy.unknown;
  const deleteLabel=plan._deleting?(lang==='en'?'Deleting…':'جارٍ الحذف…'):(lang==='en'?'Delete':'حذف');
  return `<article class="admin-quick-plan-row"><div class="admin-quick-plan-identity"><strong>${escapeHtml(plan.patientName||'—')}</strong><small>${escapeHtml(copy.file)} <bdi>${escapeHtml(plan.patientMrn||'—')}</bdi> · <time>${escapeHtml(date)}</time></small></div><span class="admin-quick-plan-status ${plan.status==='pending_review'?'pending':'reviewed'}">${escapeHtml(status)}</span><div class="admin-quick-plan-actions"><a href="./quick-plan-review.html?${escapeHtml(params.toString())}">${escapeHtml(copy.open)}</a>${note?`<button type="button" data-admin-quick-note="${escapeHtml(plan.id)}">${escapeHtml(copy.note)}</button>`:''}<button type="button" class="admin-quick-plan-delete" data-admin-quick-delete="${escapeHtml(plan.id)}" aria-label="${escapeHtml(deleteLabel+' · '+(plan.patientName||plan.patientMrn||''))}" ${plan._deleting?'disabled aria-busy="true"':''}>${escapeHtml(deleteLabel)}</button></div></article>`;
}
function renderAdminQuickPlanInbox(){
  const panel=$('adminQuickPlanInbox');if(!panel)return;
  const copy=adminQuickPlanCopy();
  $('adminQuickPlanKicker').textContent=copy.kicker;$('adminQuickPlanInboxTitle').textContent=copy.title;$('adminQuickPlanScope').textContent=copy.scope;$('adminQuickPlanRefresh').textContent=copy.refresh;
  $('adminQuickPlanPendingLabel').textContent=copy.pending;$('adminQuickPlanReviewedLabel').textContent=copy.reviewed;
  const plans=adminQuickPlanActive()?adminQuickPlans.plans.filter(plan=>!plan.deletedAt&&!adminQuickPlans.removed.includes(plan.id)):[];
  const pending=plans.filter(plan=>plan?.status==='pending_review');
  const reviewed=plans.filter(plan=>plan&&plan.status!=='pending_review');
  $('adminQuickPlanPendingCount').textContent=String(pending.length);$('adminQuickPlanReviewedCount').textContent=String(reviewed.length);
  $('adminQuickPlanRefresh').disabled=adminQuickPlans.loading||adminQuickPlans.suspended;
  const message=$('adminQuickPlanMessage');message.hidden=false;message.classList.toggle('is-error',Boolean(adminQuickPlans.error||adminQuickPlans.deleteFailed));
  message.textContent=adminQuickPlans.suspended?(lang==='en'?'Quick plan access requires a valid administration session.':'يتطلب عرض الخطط السريعة جلسة إدارة مصرحًا بها.'):adminQuickPlans.error?copy.error:adminQuickPlans.loading&&!adminQuickPlans.loaded?copy.loading:!plans.length?copy.empty:'';
  if(adminQuickPlans.deleteNotice&&!adminQuickPlans.suspended)message.textContent=adminQuickPlans.deleteNotice;
  if(!message.textContent)message.hidden=true;
  const renderKey=JSON.stringify([adminQuickPlans.generation,lang,adminQuickPlans.deleting,plans.map(plan=>[plan.id,plan.updatedAt,plan.status,plan.patientName,plan.patientMrn,plan.patientFileSummaryAr,plan.patientFileSummaryEn,plan.clinicalNote,plan.outputOverrides?.clinicalNote])]);
  if(renderKey!==adminQuickPlans.renderedKey){
    const group=(items,label,empty,className)=>`<section class="admin-quick-plan-group ${className}"><h3>${escapeHtml(label)} <b>${items.length}</b></h3>${items.length?items.map(plan=>adminQuickPlanRow({...plan,_deleting:adminQuickPlans.deleting.includes(plan.id)},copy)).join(''):`<p class="admin-quick-plan-empty">${escapeHtml(empty)}</p>`}</section>`;
    $('adminQuickPlanLists').innerHTML=group(pending,copy.pending,copy.pendingEmpty,'pending')+group(reviewed,copy.reviewed,copy.reviewedEmpty,'reviewed');
    adminQuickPlans.renderedKey=renderKey;
  }
  renderCostedApprovalBox();
}
function scheduleAdminQuickPlanInbox(){clearTimeout(adminQuickPlans.timer);if(!adminQuickPlanActive()||document.hidden||navigator.onLine===false||adminQuickPlans.suspended)return;adminQuickPlans.timer=setTimeout(()=>refreshAdminQuickPlanInbox(),pulseDelay(20000))}
async function refreshAdminQuickPlanInbox(){
  if(!adminQuickPlanActive()||document.hidden||navigator.onLine===false||adminQuickPlans.suspended)return;
  if(adminQuickPlans.loading){adminQuickPlans.refreshAgain=true;return}
  const generation=adminQuickPlans.generation,clinicId=ACTIVE_CLINIC_ID;
  adminQuickPlans.loading=true;renderAdminQuickPlanInbox();
  try{
    const response=await request(`/api/quick-treatment-plans?clinic=${encodeURIComponent(clinicId)}`,{},12000);
    const data=await response.json().catch(()=>({}));
    if(!adminQuickPlanActive()||generation!==adminQuickPlans.generation||clinicId!==ACTIVE_CLINIC_ID)return;
    if(response.status===401||response.status===403){adminQuickPlans.suspended=true;adminQuickPlans.plans=[]}
    if(!response.ok)throw new Error(data.error||'Quick plans unavailable');
    adminQuickPlans.plans=(Array.isArray(data.plans)?data.plans:[]).filter(plan=>plan?.clinicId===clinicId).sort((a,b)=>Number(b.createdAt||0)-Number(a.createdAt||0));
    adminQuickPlans.error='';adminQuickPlans.loaded=true;
    requestRegistryForNewCostedKeys();
  }catch(error){if(adminQuickPlanActive()&&generation===adminQuickPlans.generation){adminQuickPlans.error=String(error?.message||error);adminQuickPlans.loaded=true}}
  finally{if(generation===adminQuickPlans.generation){adminQuickPlans.loading=false;renderAdminQuickPlanInbox();if(adminQuickPlans.refreshAgain){adminQuickPlans.refreshAgain=false;refreshAdminQuickPlanInbox()}else scheduleAdminQuickPlanInbox()}}
}
function startAdminQuickPlanInbox(){if(!adminQuickPlanActive())return;renderAdminQuickPlanInbox();refreshAdminQuickPlanInbox()}
function stopAdminQuickPlanInbox(){clearTimeout(adminQuickPlans.timer);adminQuickPlans={plans:[],loading:false,refreshAgain:false,error:'',loaded:false,suspended:false,timer:null,generation:adminQuickPlans.generation+1,renderedKey:'',deleting:[],removed:[],deleteNotice:'',deleteFailed:false};renderAdminQuickPlanInbox()}
async function deleteAdminQuickPlan(id){
  if(!adminQuickPlanActive()||adminQuickPlans.suspended||adminQuickPlans.deleting.includes(id))return;
  const plan=adminQuickPlans.plans.find(item=>item.id===id);if(!plan||adminQuickPlans.removed.includes(id))return;
  const timestamp=Number(plan.createdAt||0),date=timestamp?new Intl.DateTimeFormat(lang==='en'?'en-GB':'ar-SA-u-ca-gregory-nu-latn',{timeZone:'Asia/Riyadh',dateStyle:'medium',timeStyle:'short'}).format(new Date(timestamp)):'—';
  const identity=`${plan.patientName||'—'} · ${plan.patientMrn||'—'}\n${date} · ${String(id).slice(0,12)}`;
  const warning=lang==='en'?`Delete this quick-plan submission from the lists?\n${identity}\n\nIts audit record will be retained. The patient record, linked costed plan and signatures will NOT be deleted.`:`حذف هذه الخطة السريعة من القوائم؟\n${identity}\n\nسيُحفظ سجلها للأرشفة. لن يُحذف ملف المريض أو خطة التكلفة المرتبطة أو التوقيعات.`;
  if(!window.confirm(warning))return;
  const generation=adminQuickPlans.generation,clinicId=ACTIVE_CLINIC_ID;
  adminQuickPlans.deleting.push(id);adminQuickPlans.deleteNotice='';adminQuickPlans.deleteFailed=false;renderAdminQuickPlanInbox();
  try{
    const response=await request('/api/quick-treatment-plans',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({clinicId,id,action:'delete',expectedRevision:plan.revision})},12000);
    const data=await response.json().catch(()=>({}));
    if(generation!==adminQuickPlans.generation||clinicId!==ACTIVE_CLINIC_ID||!adminQuickPlanActive())return;
    if(response.status===401||response.status===403){adminQuickPlans.suspended=true;adminQuickPlans.plans=[]}
    if(!response.ok||!data.ok){
      if(response.status===409){refreshAdminQuickPlanInbox();throw new Error(lang==='en'?'This plan changed. Review the refreshed list before deleting.':'تم تعديل الخطة. راجع القائمة المحدثة ثم أعد الحذف.')}
      throw new Error(lang==='en'?'Deletion was not confirmed. Refresh the list and retry.':'لم يتم تأكيد الحذف. حدّث القائمة وأعد المحاولة.');
    }
    adminQuickPlans.removed.push(id);adminQuickPlans.plans=adminQuickPlans.plans.filter(item=>item.id!==id);
    adminQuickPlans.deleteNotice=lang==='en'?'Quick plan removed. The patient record and linked costed plan are unchanged.':'تم حذف الخطة السريعة من القائمة مع الاحتفاظ بملف المريض وخطة التكلفة.';
    if('BroadcastChannel' in window){const channel=new BroadcastChannel('bestcare-quick-plans');channel.postMessage({type:'deleted',clinicId,id});channel.close()}
    refreshAdminQuickPlanInbox();
  }catch(error){if(generation===adminQuickPlans.generation&&adminQuickPlanActive()){adminQuickPlans.deleteFailed=true;adminQuickPlans.deleteNotice=error?.name==='AbortError'?(lang==='en'?'Could not confirm deletion. Refresh the list before retrying.':'تعذر تأكيد الحذف. حدّث القائمة قبل إعادة المحاولة.'):String(error?.message||error)}}
  finally{if(generation===adminQuickPlans.generation){adminQuickPlans.deleting=adminQuickPlans.deleting.filter(item=>item!==id);renderAdminQuickPlanInbox()}}
}
function suggestedTimes(){
  const sorted=patients.filter(p=>p.end).slice().sort((a,b)=>a.end.localeCompare(b.end));
  if(sorted.length){
    const start=sorted[sorted.length-1].end;
    const total=Math.min(23*60+59,mins(start)+30);
    return {start,end:`${String(Math.floor(total/60)).padStart(2,'0')}:${String(total%60).padStart(2,'0')}`};
  }
  const now=new Date();
  const rounded=Math.ceil((now.getHours()*60+now.getMinutes())/15)*15;
  const safe=Math.min(23*60,rounded);
  const finish=Math.min(safe+30,23*60+59);
  return {
    start:`${String(Math.floor(safe/60)).padStart(2,'0')}:${String(safe%60).padStart(2,'0')}`,
    end:`${String(Math.floor(finish/60)).padStart(2,'0')}:${String(finish%60).padStart(2,'0')}`
  };
}
// Patient entry: tidy what was typed, and fill empty fields from the patient's
// existing record by file number or national ID (read-only lookup). Typed
// values are never overwritten, and records are never merged by name or mobile.
function tidyPatientName(value){
  let name=String(value||'').replace(/[‎‏‪-‮ـ]/g,'').replace(/[ً-ْٰ]/g,'').replace(/[،,.;:]+/g,' ').replace(/\s+/g,' ').trim();
  if(!/[؀-ۿ]/.test(name))name=name.toLowerCase().replace(/(^|[\s'-])([a-z])/g,(match,space,letter)=>space+letter.toUpperCase());
  return name.slice(0,120);
}
function setPatientFormNote(message,tone=''){
  let note=$('patientFormAutoNote');
  if(!note){note=document.createElement('p');note.id='patientFormAutoNote';note.className='patient-form-auto-note';note.setAttribute('aria-live','polite');$('savePatientBtn')?.insertAdjacentElement('beforebegin',note)}
  note.textContent=message||'';note.hidden=!message;note.dataset.tone=tone;
}
function tidyPatientFormField(id){
  const input=$(id);if(!input||!input.value.trim())return;
  const before=input.value;
  const after=id==='fName'?tidyPatientName(before):id==='fPhone'?(normalizeSearchPhone(before)||before.trim()):id==='fNationalId'?toLatinDigits(before).replace(/\D/g,''):id==='fFile'?toLatinDigits(before).replace(/\D/g,''):before;
  if(after!==before){input.value=after;updatePatientFormReadiness()}
}
let patientAutofillGeneration=0;
async function autofillPatientFromRecord(){
  if(editingId)return;
  const file=normalizeDirectoryFile($('fFile').value),national=normalizeDirectoryNationalId($('fNationalId').value);
  const lookup=/^\d{10}$/.test(national)?{type:'national',value:national}:file?{type:'file',value:file}:null;
  if(!lookup)return;
  const generation=++patientAutofillGeneration;
  try{
    const clinic=authUser?.role==='admin'?'all':ACTIVE_CLINIC_ID;
    const response=await request(`${PATIENT_LOOKUP_API}?type=${lookup.type}&value=${encodeURIComponent(lookup.value)}&clinic=${encodeURIComponent(clinic)}`,{cache:'no-store'},15000);
    const data=await response.json().catch(()=>({}));
    if(generation!==patientAutofillGeneration||editingId||!response.ok)return;
    const records=[...new Map((data.matches||[]).map(match=>[`${normalizeDirectoryFile(match.patient?.file)}|${normalizeDirectoryNationalId(match.patient?.nationalId)}`,match.patient])).values()].filter(Boolean);
    if(records.length!==1){if(records.length>1)setPatientFormNote(lang==='en'?'More than one record matches — enter the details manually.':'أكثر من سجل يطابق — أدخل البيانات يدويًا.','warn');return}
    const record=records[0],filled=[];
    const fill=(id,value,label)=>{const input=$(id);if(input&&!input.value.trim()&&value){input.value=value;filled.push(label)}};
    fill('fName',tidyPatientName(record.name),lang==='en'?'name':'الاسم');
    fill('fFile',normalizeDirectoryFile(record.file),lang==='en'?'file':'الملف');
    fill('fPhone',normalizeSearchPhone(record.phone),lang==='en'?'mobile':'الجوال');
    fill('fNationalId',normalizeDirectoryNationalId(record.nationalId),lang==='en'?'national ID':'الهوية');
    const typedName=tidyPatientName($('fName').value),recordName=tidyPatientName(record.name);
    if(recordName&&typedName&&typedName!==recordName&&!filled.length)setPatientFormNote(lang==='en'?`The record for this ${lookup.type==='file'?'file':'ID'} is under “${recordName}”. Check the name.`:`سجل ${lookup.type==='file'?'هذا الملف':'هذه الهوية'} باسم «${recordName}». تأكد من الاسم.`,'warn');
    else if(filled.length)setPatientFormNote(lang==='en'?`Filled from the patient record: ${filled.join(', ')}`:`عُبّئ من سجل المريض: ${filled.join('، ')}`,'ok');
    updatePatientFormReadiness();
  }catch(error){console.warn('Patient autofill lookup failed',error)}
}
function updatePatientFormReadiness(){
  const button=$('savePatientBtn');if(!button)return;
  if(editingId){button.classList.remove('patient-form-ready');button.textContent=tr('saveChanges');return}
  if(quickAddMode){const ok=cleanDirectoryName($('fName').value).length>=2&&Boolean($('fStart').value);button.classList.toggle('patient-form-ready',ok);button.textContent=lang==='en'?'＋ Add to today’s list':'＋ إضافة إلى قائمة اليوم';return}
  const name=cleanDirectoryName($('fName').value),file=normalizeDirectoryFile($('fFile').value),phone=normalizeDirectoryPhone($('fPhone').value);
  const national=normalizeDirectoryNationalId($('fNationalId').value);
  const ready=name.split(/\s+/).filter(Boolean).length>=2&&Boolean(file||national)&&Boolean(/^05\d{8}$/.test(phone)||(!phone&&national));
  button.classList.toggle('patient-form-ready',ready);
  button.textContent=ready?(lang==='en'?'📅 Add to appointment list':'📅 إضافة إلى قائمة المواعيد'):tr('saveAdd');
}
// إضافة سريعة من الاستقبال: الاسم ووقت الموعد فقط إلزاميان، وباقي البيانات (الملف، الجوال، الهوية) اختيارية تُكمل لاحقًا
let quickAddMode=false;
function closeQuickAdd(){if(quickAddMode&&$('cancelEditBtn'))$('cancelEditBtn').textContent=tr('cancelEdit');quickAddMode=false;document.body.classList.remove('v2-quickadd-open');const note=$('quickAddNote');if(note)note.hidden=true}
function openQuickAddPatient(){
  if(VIEW_MODE!=='admin')return;
  resetPatientForm(false);quickAddMode=true;
  const card=$('patientFormCard');card.open=true;document.body.classList.add('v2-quickadd-open');
  $('patientFormTitle').textContent=lang==='en'?'Quick add patient':'إضافة مريض سريعة';
  let note=$('quickAddNote');
  if(!note){note=document.createElement('p');note.id='quickAddNote';note.className='quick-add-note';$('patientFormTitle').insertAdjacentElement('afterend',note)}
  note.textContent=lang==='en'?'Only the name and appointment time are required. File, mobile and ID are optional and can be completed later.':'الاسم ووقت الموعد فقط إلزاميان. الملف والجوال والهوية اختيارية ويمكن إكمالها لاحقًا.';note.hidden=false;
  const close=$('cancelEditBtn');close.hidden=false;close.textContent=lang==='en'?'Close':'إغلاق';
  setTimeout(()=>$('fName').focus(),60);
}
function resetPatientForm(focusName=false){
  if(!focusName||quickAddMode)closeQuickAdd();
  editingId=null;
  patientAutofillGeneration+=1;setPatientFormNote('');
  const suggested=suggestedTimes();
  $('patientFormTitle').textContent=tr('addNewPatient');
  $('patientFormMode').textContent=tr('add');
  $('patientFormCard').classList.remove('editing');
  $('appointmentDateField').hidden=false;
  $('fDate').disabled=false;
  $('fDate').value=today();
  $('fName').value='';
  $('fFile').value='';
  $('fPhone').value='';
  $('fNationalId').value='';
  $('fPhoneRelationship').value='';
  $('fStart').value=suggested.start;
  $('fEnd').value=suggested.end;
  $('fProcedure').value='';
  $('fStatus').value='waiting';
  $('savePatientBtn').textContent=tr('saveAdd');
  $('cancelEditBtn').hidden=true;
  $('patientFormCard').open=Boolean(focusName);
  updatePatientFormReadiness();
  if(focusName){
    $('patientFormCard').scrollIntoView({behavior:'smooth',block:'center'});
    setTimeout(()=>$('fName').focus(),250);
  }
}
function openPatient(id=null){
  const p=id?patients.find(x=>String(x.id)===String(id)):null;
  if(!p){resetPatientForm(true);return}
  editingId=String(p.id);
  $('patientFormTitle').textContent=tr('editPatient');
  $('patientFormMode').textContent=tr('editing');
  $('patientFormCard').classList.add('editing');
  $('patientFormCard').open=true;
  $('appointmentDateField').hidden=false;
  $('fDate').value=selectedDate||today();
  $('fName').value=p.name||'';
  $('fFile').value=p.file||'';
  $('fPhone').value=p.phone||'';
  $('fNationalId').value=p.nationalId||'';
  $('fPhoneRelationship').value=p.phoneRelationship||'';
  $('fStart').value=p.start||'08:00';
  $('fEnd').value=p.end||'08:30';
  $('fProcedure').value=p.procedure||'';
  $('fStatus').value=p.status||'waiting';
  $('savePatientBtn').textContent=tr('saveChanges');
  $('cancelEditBtn').hidden=false;
  updatePatientFormReadiness();
  $('patientFormCard').scrollIntoView({behavior:'smooth',block:'center'});
  setTimeout(()=>$('fName').focus(),250);
}
function applyAutomaticStatusAlert(p,status){
  const name=String(p.name||'').trim();
  p.adminUpdatedAt=Date.now();
  const fileReminder=isZeroFileNumber(p.file)?' — يلزم تحديث رقم ملفه الآن':'';
  const messages={
    arrived:`وصل المريض ${name} — بانتظار تأكيد بدء العلاج${fileReminder}`,
    early_arrival:`وصل المريض ${name} مبكرًا — بانتظار موعده${fileReminder}`,
    cancel:`تم إلغاء موعد المريض ${name} — يرجى مراجعة القائمة`,
    left:`المريض ${name} غادر العيادة — يرجى مراجعة القائمة`,
    asks_delay:`المريض ${name} يستفسر عن التأخير — يرجى المتابعة`
  };
  if(['arrived','early_arrival'].includes(status))p.arrivedAt=Date.now();
  if(messages[status])updateAlert={active:true,message:messages[status],updatedAt:Date.now(),kind:`status-${status}`};
}
function patientFormSavedFeedback(wasEditing,item,message=''){
  $('patientFormCard').classList.remove('saved-flash');
  void $('patientFormCard').offsetWidth;
  $('patientFormCard').classList.add('saved-flash');
  toast(wasEditing?tr('patientUpdated'):tr('patientAdded'),message||`${firstName(item.name)} — ${item.start}`);
}
async function movePatientToDate(item,targetDate){
  const sourceDate=selectedDate;
  const saveButton=$('savePatientBtn');
  saveButton.disabled=true;
  saveButton.textContent=tr('movingPatient');
  clearTimeout(sync.autoTimer);
  clearTimeout(sync.pushTimer);
  let targetCommitted=false;

  try{
    if(sync.dirty&&!(await pushState()))throw new Error(tr('sourceSaveFailed'));

    const targetResponse=await request(stateUrl(targetDate,true));
    if(!targetResponse.ok)throw new Error(`${tr('targetLoadFailed')} (HTTP ${targetResponse.status})`);
    const targetData=await targetResponse.json();
    const targetDeletedPatientIds=mergeDeletedPatientIds(targetData.deletedPatientIds||[]);
    const movedItem=new Set(targetDeletedPatientIds).has(String(item.id))
      ?{...item,id:crypto.randomUUID?.()||`patient-${Date.now()}-${Math.random().toString(36).slice(2)}`}
      :item;
    const targetPatients=(Array.isArray(targetData.patients)?targetData.patients:[])
      .filter(patient=>String(patient.id)!==String(movedItem.id))
      .map(patient=>({...patient,name:String(patient.name||'').trim()}));
    targetPatients.push(movedItem);
    targetPatients.sort((a,b)=>a.start.localeCompare(b.start));

    let targetAlert=targetData.updateAlert&&typeof targetData.updateAlert==='object'
      ?{...targetData.updateAlert}
      :{active:false,message:'',updatedAt:0,kind:''};
    const previousAlert=updateAlert;
    updateAlert=targetAlert;
    applyAutomaticStatusAlert(movedItem,movedItem.status);
    targetAlert={...updateAlert};
    updateAlert=previousAlert;
    const targetSnapshot={
      patients:targetPatients,
      deletedPatientIds:targetDeletedPatientIds,
      notes:String(targetData.notes||''),
      updateAlert:targetAlert,
      clientId:CLIENT_ID,
      expectedRevision:Number(targetData.revision||0)
    };
    let savedTarget;
    try{
      const targetSave=await request(stateUrl(targetDate),{
        method:'PUT',
        headers:{'content-type':'application/json'},
        body:JSON.stringify(targetSnapshot)
      });
      if(!targetSave.ok)throw new Error(`${tr('targetSaveFailed')} (HTTP ${targetSave.status})`);
      savedTarget=await targetSave.json();
    }catch(saveError){
      try{
        const verification=await request(stateUrl(targetDate,true));
        if(!verification.ok)throw saveError;
        const verifiedData=await verification.json();
        const patientExists=Array.isArray(verifiedData.patients)&&verifiedData.patients.some(patient=>String(patient.id)===String(movedItem.id));
        if(!patientExists)throw saveError;
        savedTarget={revision:verifiedData.revision,updatedAt:verifiedData.updatedAt};
      }catch{
        throw saveError;
      }
    }
    targetCommitted=true;

    patients=patients.filter(patient=>String(patient.id)!==String(item.id));
    sync.deletedPatientIds=mergeDeletedPatientIds(sync.deletedPatientIds,[item.id]);
    sync.dirty=true;
    sync.localVersion+=1;
    sync.localUpdatedAt=Date.now();
    persistLocal(true);
    render();
    if(!(await pushState()))throw new Error(tr('sourceSaveFailed'));

    selectedDate=targetDate;
    els.datePicker.value=targetDate;
    patients=targetPatients;
    notes=targetSnapshot.notes;
    updateAlert=targetAlert;
    els.notes.value=notes;
    sync.revision=Number(savedTarget.revision||0);
    sync.updatedAt=Number(savedTarget.updatedAt||Date.now());
    sync.deletedPatientIds=mergeDeletedPatientIds(targetSnapshot.deletedPatientIds);
    sync.dirty=false;
    sync.pushing=false;
    sync.pulling=false;
    sync.ready=true;
    sync.error='';
    sync.localVersion=0;sync.acceptedVersion=0;
    sync.localUpdatedAt=Date.now();
    persistLocal(false);
    render();
    setIdleSyncBadge(`revision ${sync.revision}`);
    patientFormSavedFeedback(true,movedItem,`${firstName(movedItem.name)} — ${sourceDate} ← ${targetDate}`);
    resetPatientForm(false);
    scheduleAutomaticSync(syncCadence().delay);
    return true;
  }catch(error){
    const detail=targetCommitted&&sync.dirty
      ?(lang==='en'?'The target appointment is saved; removing it from the original day is still pending synchronization.':'حُفظ الموعد في اليوم الجديد، وما زال حذفه من اليوم السابق بانتظار المزامنة.')
      :String(error.message||error);
    toast(tr('dateMoveFailed'),detail);
    scheduleAutomaticSync(syncCadence().workHours?1200:syncCadence().delay);
    return false;
  }finally{
    saveButton.disabled=false;
    if(editingId)saveButton.textContent=tr('saveChanges');
  }
}
function patientDirectoryCorrectionLookup(patient={}){
  const file=toLatinDigits(patient.file||'').replace(/\s|-/g,''),phone=normalizeSearchPhone(patient.phone||''),national=toLatinDigits(patient.nationalId||'').replace(/\D/g,'');
  if(file&&!/^0+$/.test(file))return{type:'file',value:file};
  if(national.length===10)return{type:'national',value:national};
  return null;
}
function queuePatientDirectoryCorrection(existing,item){
  if(VIEW_MODE!=='admin'||authUser?.role!=='admin'||!existing)return false;
  const fields=['name','file','phone','nationalId'];
  if(!fields.some(field=>String(existing[field]||'').trim()!==String(item[field]||'').trim()))return false;
  const patientId=String(item.id||existing.id||''),pending=sync.directoryCorrections.find(correction=>correction.patientId===patientId),lookup=pending?.lookup||patientDirectoryCorrectionLookup(existing)||patientDirectoryCorrectionLookup(item);
  if(!lookup)return false;
  const correction={
    id:crypto.randomUUID?.()||`correction-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    patientId,
    queuedAt:Date.now(),
    lookup,
    source:{clinicId:ACTIVE_CLINIC_ID,date:selectedDate,patientId},
    patient:{name:item.name||existing.name||'',file:item.file||existing.file||'',phone:item.phone||existing.phone||'',nationalId:item.nationalId||existing.nationalId||''}
  };
  sync.directoryCorrections=[...sync.directoryCorrections.filter(value=>value.patientId!==patientId),correction].slice(-25);
  persistPatientDirectoryCorrections();
  return true;
}
async function savePatient(){
  if(quickAddMode&&$('fStart').value&&!$('fEnd').value){const [h,m]=$('fStart').value.split(':').map(Number),t=Math.min(23*60+59,h*60+m+30);$('fEnd').value=`${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`}
  const rawName=$('fName').value.trim();
  const normalizedName=tidyPatientName(rawName);
  const fileNumber=toLatinDigits($('fFile').value).replace(/\D/g,'').slice(0,40);
  const phoneDigits=normalizeSearchPhone($('fPhone').value);
  const nationalDigits=toLatinDigits($('fNationalId').value).replace(/\D/g,'');
  if(nationalDigits&&!/^\d{10}$/.test(nationalDigits)){toast(lang==='en'?'Invalid national ID':'رقم الهوية غير صحيح',lang==='en'?'Enter all 10 digits.':'أدخل 10 أرقام كاملة.');$('fNationalId').focus();return}
  const requireComplete=VIEW_MODE==='admin'&&!editingId&&!quickAddMode;
  const start=$('fStart').value,end=$('fEnd').value;
  if(!normalizedName||(requireComplete&&normalizedName.split(' ').filter(Boolean).length<2)){toast(lang==='en'?'Full name required':'الاسم الكامل مطلوب',lang==='en'?'Enter at least the patient’s two-part full name.':'اكتب اسم المريض كاملًا من كلمتين على الأقل.');$('fName').focus();return}
  if(requireComplete&&(!fileNumber||isZeroFileNumber(fileNumber))&&!nationalDigits){toast(lang==='en'?'File number or national ID required':'الملف أو الهوية مطلوب',lang==='en'?'Enter a file number or national ID. Mobile numbers are never used to merge patients.':'أدخل رقم ملف أو هوية لتمييز المريض، ولا يُستخدم الجوال للدمج.');$('fNationalId').focus();return}
  if((phoneDigits||requireComplete&&!nationalDigits)&&!/^05\d{8}$/.test(phoneDigits)){toast(lang==='en'?'Invalid mobile number':'رقم الجوال غير صحيح',lang==='en'?'Enter a valid mobile number, or leave it blank when a national ID is recorded.':'أدخل جوالًا صحيحًا، أو اتركه فارغًا عند تسجيل الهوية.');$('fPhone').focus();return}
  if(!start||!end||mins(end)<=mins(start)){toast(lang==='en'?'Invalid appointment time':'وقت غير صحيح',lang==='en'?'The end time must be after the start time.':'يجب أن يكون وقت النهاية بعد وقت البداية');$('fStart').focus();return}
  const existing=editingId?patientById(editingId):null;
  const item={
    ...(existing||{}),
    id:editingId||(crypto.randomUUID?.()||`patient-${Date.now()}-${Math.random().toString(36).slice(2)}`),
    name:normalizedName.slice(0,120),
    file:fileNumber,
    phone:phoneDigits,
    nationalId:nationalDigits,
    phoneRelationship:phoneDigits?$('fPhoneRelationship').value:'',
    start,
    end,
    procedure:$('fProcedure').value.trim(),
    status:$('fStatus').value,
    addedAt:Number(existing?.addedAt||(!editingId?Date.now():0)),
    adminUpdatedAt:Date.now()
  };
  const wasEditing=Boolean(editingId);
  if(wasEditing&&queuePatientDirectoryCorrection(existing,item))applyPatientDirectoryCorrectionLocally(existing,item);
  if(wasEditing)applyAdminHubPatientCorrectionLocally(existing,item);
  const targetDate=$('fDate').value||selectedDate;
  if(wasEditing&&targetDate!==selectedDate){
    await movePatientToDate(item,targetDate);
    return;
  }
  if(!wasEditing&&targetDate!==selectedDate)await setDate(targetDate);
  if(!wasEditing){
    const identityConflict=patients.some(patient=>{
      const file=normalizeDirectoryFile(patient.file),nextFile=normalizeDirectoryFile(item.file),national=normalizeDirectoryNationalId(patient.nationalId);
      return Boolean((file&&nextFile===file&&national&&item.nationalId&&national!==item.nationalId)||(national&&item.nationalId===national&&file&&nextFile&&file!==nextFile));
    });
    if(identityConflict){toast(lang==='en'?'File and national ID conflict':'تعارض الملف والهوية',lang==='en'?'Review both identifiers before adding. No patient records were merged.':'راجع رقم الملف والهوية قبل الإضافة؛ لم يتم دمج أي مريض.');return}
    const duplicate=patients.find(patient=>{
      const file=normalizeDirectoryFile(patient.file),nextFile=normalizeDirectoryFile(item.file),national=normalizeDirectoryNationalId(patient.nationalId);
      if(file&&nextFile&&file!==nextFile)return false;
      if(national&&item.nationalId&&national!==item.nationalId)return false;
      return Boolean((nextFile&&file===nextFile)||(item.nationalId&&national===item.nationalId));
    });
    if(duplicate){openPatient(duplicate.id);toast(lang==='en'?'Patient already on this date':'المريض موجود في هذا التاريخ',lang==='en'?'The existing appointment was opened to avoid a duplicate.':'تم فتح الموعد الموجود لتجنب تكرار المريض.');return}
  }
  mutate(()=>{
    const i=patients.findIndex(p=>String(p.id)===String(item.id));
    if(i>=0)patients[i]=item;else patients.push(item);
    patients.sort((a,b)=>a.start.localeCompare(b.start));
    applyAutomaticStatusAlert(item,item.status);
  });
  // An admin name correction must complete its state + directory write before
  // the form closes.  A delayed background push can be cancelled when the
  // browser/app is closed, which used to make the old name reappear next time.
  if(wasEditing&&authUser?.role==='admin'){
    clearTimeout(sync.pushTimer);
    let persisted=await pushState();
    // A concurrent device can produce one revision conflict.  pushState
    // reconciles that revision; retry once so the explicit form save still
    // completes before the user closes the app.
    if(!persisted&&sync.dirty&&navigator.onLine){
      await new Promise(resolve=>setTimeout(resolve,80));
      persisted=await pushState();
    }
    if(!persisted){
      toast(lang==='en'?'Name update is pending':'تعذر تثبيت تعديل الاسم',lang==='en'?'The change remains on this device and will be saved automatically when the connection returns.':'بقي التعديل محليًا وسيُعاد حفظه تلقائيًا عند عودة الاتصال.');
      return;
    }
  }
  void refreshTreatmentPlanRegistry(true);
  patientFormSavedFeedback(wasEditing,item);
  resetPatientForm(false);
}
function exportCsv(){const rows=[['الاسم','رقم الملف','رقم الجوال','رقم الهوية','البداية','النهاية','الإجراء','الحالة'],...patients.map(p=>[p.name,p.file,p.phone||'',p.nationalId||'',p.start,p.end,p.procedure,STATUS[p.status]])];const csv='﻿'+rows.map(r=>r.map(v=>`"${String(v??'').replaceAll('"','""')}"`).join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download=`bestcare_${selectedDate}.csv`;a.click();URL.revokeObjectURL(a.href)}
function detectCsvDelimiter(text){
  const firstLine=String(text||'').replace(/^\uFEFF/,'').split(/\r?\n/).find(line=>line.trim())||'';
  const counts={',':0,';':0,'\t':0};
  let quoted=false;
  for(let i=0;i<firstLine.length;i++){
    const char=firstLine[i];
    if(char==='"'){
      if(quoted&&firstLine[i+1]==='"'){i+=1;continue}
      quoted=!quoted;continue;
    }
    if(!quoted&&Object.prototype.hasOwnProperty.call(counts,char))counts[char]+=1;
  }
  return Object.entries(counts).sort((a,b)=>b[1]-a[1])[0][0];
}
function parseCsvRecords(text){
  const source=String(text||'').replace(/^\uFEFF/,'');
  const delimiter=detectCsvDelimiter(source);
  const records=[];
  let row=[],field='',quoted=false;
  for(let i=0;i<source.length;i++){
    const char=source[i];
    if(quoted){
      if(char==='"'&&source[i+1]==='"'){field+='"';i+=1}
      else if(char==='"')quoted=false;
      else field+=char;
      continue;
    }
    if(char==='"'){quoted=true;continue}
    if(char===delimiter){row.push(field.trim());field='';continue}
    if(char==='\r')continue;
    if(char==='\n'){
      row.push(field.trim());field='';
      if(row.some(value=>value!==''))records.push(row);
      row=[];continue;
    }
    field+=char;
  }
  row.push(field.trim());
  if(row.some(value=>value!==''))records.push(row);
  return records;
}
function normalizeCsvHeader(value){return String(value||'').replace(/^\uFEFF/,'').trim().toLowerCase().replace(/[ـًٌٍَُِّْ]/g,'').replace(/[\s._()\[\]{}\-\/\\:]+/g,'')}
function findCsvColumn(headers,aliases){
  const normalizedAliases=aliases.map(normalizeCsvHeader);
  let index=headers.findIndex(header=>normalizedAliases.includes(header));
  if(index>=0)return index;
  index=headers.findIndex(header=>normalizedAliases.some(alias=>alias.length>=4&&(header.includes(alias)||alias.includes(header))));
  return index;
}
function cleanDirectoryName(value){return String(value||'').replace(/[\u200e\u200f\u202a-\u202e]/g,'').replace(/\s+/g,' ').trim().slice(0,120)}
function normalizeDirectoryFile(value){const raw=toLatinDigits(value).trim().toUpperCase().replace(/[\s-]+/g,'').slice(0,40);return raw&&!/^0+$/.test(raw)?raw:''}
function normalizeDirectoryPhone(value){
  const digits=toLatinDigits(value).replace(/\D/g,'').slice(0,20);
  if(/^009665\d{8}$/.test(digits))return`0${digits.slice(5)}`;
  if(/^9665\d{8}$/.test(digits))return`0${digits.slice(3)}`;
  if(/^5\d{8}$/.test(digits))return`0${digits}`;
  return digits;
}
function normalizeDirectoryNationalId(value){const digits=toLatinDigits(value).replace(/\D/g,'').slice(0,10);return digits.length===10?digits:''}
function patientDirectoryAliases(row){return[fileAlias(row.fileNo),row.nationalId?`national:${row.nationalId}`:''].filter(Boolean)}
function fileAlias(value){const file=normalizeDirectoryFile(value);return file?`file:${file}`:''}
function patientDirectoryIssue(row){
  if(!cleanDirectoryName(row.fullName))return'name_required';
  if(row.rawPhone&&!/^05\d{8}$/.test(row.mobile))return'invalid_phone';
  if(row.rawNationalId&&!row.nationalId)return'invalid_national_id';
  if(!patientDirectoryAliases(row).length)return'identity_required';
  return'';
}
function patientDirectoryReviewFlags(row){
  const flags=[];
  if(cleanDirectoryName(row.fullName).split(/\s+/).filter(Boolean).length<2)flags.push('full_name_required');
  if(!normalizeDirectoryFile(row.fileNo)&&!normalizeDirectoryNationalId(row.nationalId))flags.push('missing_file');
  if(!/^05\d{8}$/.test(normalizeDirectoryPhone(row.mobile))&&(row.mobile||!normalizeDirectoryNationalId(row.nationalId)))flags.push('missing_phone');
  if(row.adminNotes&&/(⚠|يحتاج\s*مراجعة|تعارض|نفس\s*الجوال|مفقود|ناقص|بدون\s*(?:رقم|جوال|ملف)|تصحيح\s*مطلوب)/i.test(row.adminNotes))flags.push('note_review');
  return[...new Set(flags)];
}
function directoryNameScore(value){const name=cleanDirectoryName(value),parts=name.split(/\s+/).filter(Boolean);return parts.length*1000+name.length}
function mergePatientDirectoryImportRows(rows){
  const merged=[],strongIndex=new Map(),phoneIndex=new Map(),invalid=[];
  const mergeNotes=(left,right)=>[...new Set([left,right].flatMap(value=>String(value||'').split(/\s*\|\s*|\r?\n/)).map(value=>value.trim()).filter(Boolean))].join(' | ').slice(0,1600);
  const strongAliases=row=>patientDirectoryAliases(row).filter(alias=>alias.startsWith('file:')||alias.startsWith('national:'));
  const incompatible=(left,right)=>Boolean((left.fileNo&&right.fileNo&&left.fileNo!==right.fileNo)||(left.nationalId&&right.nationalId&&left.nationalId!==right.nationalId));
  const nameKey=value=>cleanDirectoryName(value).toLowerCase().replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[ًٌٍَُِّْـ]/g,'');
  const namesCompatible=(left,right)=>{const a=nameKey(left).split(/\s+/).filter(Boolean),b=nameKey(right).split(/\s+/).filter(Boolean);if(!a.length||!b.length)return false;const shorter=a.length<=b.length?a:b,longer=a.length<=b.length?b:a;return shorter.every((part,index)=>part===longer[index])};
  const grouped=new Map(),blocked=new Set(),parents=rows.map((_,index)=>index);
  const root=index=>{while(parents[index]!==index)index=parents[index]=parents[parents[index]];return index};
  rows.forEach((row,index)=>strongAliases(row).forEach(alias=>{const prior=grouped.get(alias);if(prior!==undefined)parents[root(index)]=root(prior);else grouped.set(alias,index)}));
  const components=new Map();rows.forEach((_,index)=>{const key=root(index),items=components.get(key)||[];items.push(index);components.set(key,items)});
  components.forEach(indices=>{if(indices.some((index,offset)=>indices.slice(offset+1).some(other=>!namesCompatible(rows[index].fullName,rows[other].fullName))))indices.forEach(index=>blocked.add(index))});
  const indexRow=(row,index)=>{strongAliases(row).forEach(alias=>strongIndex.set(alias,index));const phone=row.mobile?`phone:${row.mobile}`:'';if(phone&&!phoneIndex.has(phone))phoneIndex.set(phone,index)};
  rows.forEach((row,index)=>{
    if(row.issue){invalid.push(row);return}
    if(blocked.has(index)){invalid.push({...row,issue:'name_conflict'});return}
    const strong=strongAliases(row),linked=[...new Set(strong.map(alias=>strongIndex.get(alias)).filter(index=>index!==undefined))],phone=row.mobile?`phone:${row.mobile}`:'',phoneMatch=phone?phoneIndex.get(phone):undefined;
    if(linked.length>1){invalid.push({...row,issue:'identity_conflict'});return}
    let targetIndex=linked[0];
    if(targetIndex!==undefined&&incompatible(merged[targetIndex],row)){invalid.push({...row,issue:'identity_conflict'});return}
    if(targetIndex!==undefined&&!namesCompatible(merged[targetIndex].fullName,row.fullName)){invalid.push({...row,issue:'name_conflict'});return}
    if(targetIndex!==undefined){
      const target=merged[targetIndex];
      if(directoryNameScore(row.fullName)>directoryNameScore(target.fullName))target.fullName=row.fullName;
      target.fileNo=target.fileNo||row.fileNo;target.mobile=target.mobile||row.mobile;target.nationalId=target.nationalId||row.nationalId;
      target.adminNotes=mergeNotes(target.adminNotes,row.adminNotes);
      target.reviewFlags=[...new Set([...(target.reviewFlags||[]),...(row.reviewFlags||[])])];
      target.sourceRows=[...(target.sourceRows||[target.sourceRow]),row.sourceRow];
      indexRow(target,targetIndex);
      return;
    }
    const mergedIndex=merged.length,next={...row,sourceRows:[row.sourceRow]};
    if(phoneMatch!==undefined){next.reviewFlags=[...new Set([...(next.reviewFlags||[]),'shared_phone'])];merged[phoneMatch].reviewFlags=[...new Set([...(merged[phoneMatch].reviewFlags||[]),'shared_phone'])]}
    merged.push(next);indexRow(next,mergedIndex);
  });
  return{validRows:merged,invalidRows:invalid};
}
function parsePatientDirectoryCsv(text){
  const records=parseCsvRecords(text);
  if(records.length<2)return{rows:[],validRows:[],invalidRows:[],reason:'empty'};
  const headers=records[0].map(normalizeCsvHeader),columns={
    name:findCsvColumn(headers,['الاسم الكامل','اسم المريض','الاسم','المريض','full name','fullname','patient name','patientname','patient']),
    file:findCsvColumn(headers,['رقم الملف','رقم ملف','الملف','file number','filenumber','file no','fileno','file.n','filen','file']),
    phone:findCsvColumn(headers,['رقم الجوال','الجوال','رقم الهاتف','الهاتف','mobile number','mobilenumber','phone number','phonenumber','mobile','phone']),
    nationalId:findCsvColumn(headers,['رقم الهوية','الهوية الوطنية','الهوية','national id','nationalid','identity number','identitynumber','identity']),
    notes:findCsvColumn(headers,['ملاحظة','ملاحظات','ملاحظات الادارة','الملاحظات','note','notes','admin note','admin notes'])
  };
  if(columns.name<0||[columns.file,columns.phone,columns.nationalId].every(index=>index<0))return{rows:[],validRows:[],invalidRows:[],reason:'headers'};
  const rows=records.slice(1).map((cells,index)=>{
    const rawPhone=columns.phone>=0?String(cells[columns.phone]||'').trim():'',rawNationalId=columns.nationalId>=0?String(cells[columns.nationalId]||'').trim():'';
    const row={sourceRow:index+2,fullName:cleanDirectoryName(cells[columns.name]),fileNo:columns.file>=0?normalizeDirectoryFile(cells[columns.file]):'',mobile:normalizeDirectoryPhone(rawPhone),nationalId:normalizeDirectoryNationalId(rawNationalId),adminNotes:columns.notes>=0?String(cells[columns.notes]||'').trim().replace(/\s+/g,' ').slice(0,1600):'',rawPhone,rawNationalId};
    return{...row,issue:patientDirectoryIssue(row),reviewFlags:patientDirectoryReviewFlags(row)};
  }).filter(row=>row.fullName||row.fileNo||row.mobile||row.nationalId||row.rawPhone||row.rawNationalId);
  const merged=mergePatientDirectoryImportRows(rows);
  return{rows,validRows:merged.validRows,invalidRows:merged.invalidRows,reason:rows.length?'':'empty'};
}
function patientDirectoryIssueLabel(issue){return({name_required:'الاسم مفقود',full_name_required:'الاسم غير مكتمل',missing_file:'رقم الملف ناقص',missing_phone:'الجوال ناقص',shared_phone:'جوال مشترك',note_review:'ملاحظة تحتاج مراجعة',identity_required:'لا يوجد ملف أو جوال أو هوية',invalid_phone:'رقم الجوال غير صحيح',invalid_national_id:'رقم الهوية غير صحيح',identity_conflict:'تعارض بين هويتين',name_conflict:'تعارض أسماء المرضى'})[issue]||'يحتاج مراجعة'}
function renderPatientDirectoryImportPreview(){
  const draft=patientDirectoryImportDraft,summary=$('patientDirectoryImportSummary'),preview=$('patientDirectoryImportPreview'),save=$('patientDirectoryImportSave');
  $('patientDirectoryImportFileName').textContent=draft.fileName||'—';
  const reviewCount=draft.validRows.filter(row=>row.reviewFlags?.length).length;
  summary.innerHTML=`<span>إجمالي الصفوف <b>${draft.rows.length}</b></span><span class="valid">سيتم دمجه <b>${draft.validRows.length}</b></span><span class="review">مع تنبيه تصحيح <b>${reviewCount}</b></span><span class="invalid">متعذر استيراده <b>${draft.invalidRows.length}</b></span>`;
  const rows=[...draft.validRows.map(row=>({...row,valid:true})),...draft.invalidRows.map(row=>({...row,valid:false}))].slice(0,160);
  preview.innerHTML=rows.length?`<table class="patient-directory-import-table"><thead><tr><th>الصف</th><th>الاسم الكامل</th><th>رقم الملف</th><th>الجوال</th><th>الملاحظات</th><th>النتيجة</th></tr></thead><tbody>${rows.map(row=>`<tr class="${row.valid?(row.reviewFlags?.length?'review':'valid'):'invalid'}"><td>${escapeHtml((row.sourceRows||[row.sourceRow]).join('، '))}</td><td>${escapeHtml(row.fullName||'—')}</td><td>${escapeHtml(row.fileNo||'—')}</td><td>${escapeHtml(row.mobile||'—')}</td><td title="${escapeHtml(row.adminNotes||'')}">${escapeHtml(row.adminNotes||'—')}</td><td><span class="patient-directory-import-state ${row.valid?(row.reviewFlags?.length?'review':'valid'):'invalid'}">${row.valid?(row.reviewFlags?.length?row.reviewFlags.map(patientDirectoryIssueLabel).join('، '):'جاهز'):escapeHtml(patientDirectoryIssueLabel(row.issue))}</span></td></tr>`).join('')}</tbody></table>${draft.rows.length>160?`<div class="patient-identity-empty">تم عرض أول 160 صفًا فقط؛ سيتم دمج جميع الصفوف المقروءة.</div>`:''}`:'<div class="patient-identity-empty">لم يتم العثور على صفوف قابلة للقراءة.</div>';
  save.disabled=!draft.validRows.length;
  save.textContent=`اعتماد واستيراد ${draft.validRows.length} مريض`;
}
function readLocalFile(file,mode='text'){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(new Error('تعذرت قراءة الملف'));reader.onload=()=>resolve(reader.result);mode==='array'?reader.readAsArrayBuffer(file):reader.readAsText(file,'utf-8')})}
async function preparePatientDirectoryImport(file){
  if(!file)return;
  openModal('patientIdentitySearchModal');showPatientIdentitySearchView();closePatientDirectoryPanels();
  patientIdentityDisplayLimit=120;refreshPatientIdentityDirectory();
  const error=$('patientDirectoryImportError');error.hidden=true;
  try{
    const extension=String(file.name||'').split('.').pop().toLowerCase();let csv='';
    if(['xlsx','xls'].includes(extension)){
      csv=await excelToCsv(await readLocalFile(file,'array'));
    }else csv=String(await readLocalFile(file));
    const parsed=parsePatientDirectoryCsv(csv);
    if(parsed.reason==='headers')throw new Error('يلزم وجود عمود للاسم الكامل، وعمود واحد على الأقل لرقم الملف أو الجوال أو الهوية.');
    if(parsed.reason==='empty')throw new Error('الملف فارغ أو لا يحتوي على بيانات مرضى.');
    patientDirectoryImportDraft={fileName:file.name,rows:parsed.rows,validRows:parsed.validRows,invalidRows:parsed.invalidRows};
    $('patientDirectoryAddPanel').hidden=true;$('patientDirectoryImportPanel').hidden=false;renderPatientDirectoryImportPreview();
  }catch(importError){patientDirectoryImportDraft={fileName:'',rows:[],validRows:[],invalidRows:[]};error.textContent=String(importError.message||importError);error.hidden=false;$('patientDirectoryImportPanel').hidden=false;renderPatientDirectoryImportPreview()}
  finally{$('patientDirectoryFileInput').value=''}
}
async function submitPatientDirectoryRows(rows,button){
  button.disabled=true;const original=button.textContent;button.textContent='جارٍ المطابقة والتحديث…';
  try{
    const response=await request(PATIENTS_API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({clinicId:ACTIVE_CLINIC_ID,patients:rows})},60000),data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||'تعذر تحديث قاعدة المرضى');
    await refreshPatientIdentityDirectory();
    toast(lang==='en'?'Patient database updated':'تم تحديث قاعدة المرضى',lang==='en'?`New ${Number(data.created||0)} · Updated ${Number(data.updated||0)} · Names corrected ${Number(data.correctedNames||0)} · Duplicates merged ${Number(data.duplicateRecordsMerged||0)} · Fields completed ${Number(data.completedFields||0)} · Needs review ${Number(data.reviewRequired||0)}`:`جديد ${Number(data.created||0)} · تم تحديثه ${Number(data.updated||0)} · أسماء صُححت ${Number(data.correctedNames||0)} · تكرارات دُمجت ${Number(data.duplicateRecordsMerged||0)} · بيانات استُكملت ${Number(data.completedFields||0)} · يحتاج تصحيح ${Number(data.reviewRequired||0)} · جوال مشترك ${Number(data.sharedPhones||0)} · متعارض ${Number(data.conflicts||0)} · متجاوز ${Number(data.skipped||0)}`);
    return data;
  }finally{button.disabled=false;button.textContent=original}
}
async function runSmartPatientNameCorrection(){
  const button=$('patientNameSmartCorrectionBtn');if(!button||button.disabled)return;
  const title=$('patientNameSmartCorrectionTitle'),originalTitle=title?.textContent||'';button.disabled=true;button.classList.add('is-working');if(title)title.textContent=lang==='en'?'Auditing exact names by file number…':'جارٍ تدقيق الأسماء حرفيًا حسب رقم الملف…';
  try{
    const response=await request(PATIENTS_API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'reconcile_names'})},60000),data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||'تعذر تشغيل التصحيح الذكي');
    await refreshPatientIdentityDirectory();
    if(!sync.dirty)await pullState(true);
    if(VIEW_MODE==='admin')await refreshAdminPatientHub({force:true});
    renderPatientIdentitySearch();
    const details=lang==='en'?`Files reviewed ${Number(data.filesReviewed||0)} · Exact names corrected ${Number(data.correctedNames||0)} · Duplicate records merged ${Number(data.duplicateRecordsMerged||0)}`:`ملفات روجعت ${Number(data.filesReviewed||0)} · أسماء صُححت حرفيًا ${Number(data.correctedNames||0)} · سجلات مكررة دُمجت ${Number(data.duplicateRecordsMerged||0)}`;
    toast(lang==='en'?'Literal patient-name audit completed':'اكتملت المراجعة الحرفية الذكية للأسماء',details);
  }catch(error){toast(lang==='en'?'Name correction failed':'تعذر تصحيح الأسماء',String(error.message||error))}
  finally{button.disabled=false;button.classList.remove('is-working');if(title)title.textContent=originalTitle}
}
async function savePatientDirectoryImport(){
  const error=$('patientDirectoryImportError'),button=$('patientDirectoryImportSave');error.hidden=true;
  try{await submitPatientDirectoryRows(patientDirectoryImportDraft.validRows,button);patientDirectoryImportDraft={fileName:'',rows:[],validRows:[],invalidRows:[]};$('patientDirectoryImportPanel').hidden=true}
  catch(saveError){error.textContent=String(saveError.message||saveError);error.hidden=false}
}
async function savePatientDirectorySingle(event){
  event.preventDefault();const error=$('patientDirectoryAddError'),button=$('patientDirectoryAddSubmit'),row={fullName:cleanDirectoryName($('patientDirectoryName').value),fileNo:normalizeDirectoryFile($('patientDirectoryFile').value),mobile:normalizeDirectoryPhone($('patientDirectoryPhone').value),nationalId:normalizeDirectoryNationalId($('patientDirectoryNationalId').value),rawPhone:$('patientDirectoryPhone').value.trim(),rawNationalId:$('patientDirectoryNationalId').value.trim()};
  const issue=patientDirectoryIssue(row);if(issue){error.textContent=patientDirectoryIssueLabel(issue);error.hidden=false;return}
  error.hidden=true;try{await submitPatientDirectoryRows([row],button);$('patientDirectoryAddForm').reset();$('patientDirectoryAddPanel').hidden=true}catch(saveError){error.textContent=String(saveError.message||saveError);error.hidden=false}
}
function normalizeCsvTime(value){
  let raw=String(value||'').trim().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
  const suffix=(raw.match(/\b(am|pm)\b/i)||[])[1]?.toLowerCase()||(raw.match(/(ص|م)\s*$/)||[])[1]||'';
  raw=raw.replace(/\b(am|pm)\b/ig,'').replace(/(ص|م)\s*$/g,'').trim();
  const match=raw.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if(!match)return'';
  let hour=Number(match[1]);const minute=Number(match[2]);
  if(minute>59||hour>23)return'';
  if(suffix){
    if(hour<1||hour>12)return'';
    if((suffix==='pm'||suffix==='م')&&hour<12)hour+=12;
    if((suffix==='am'||suffix==='ص')&&hour===12)hour=0;
  }
  return `${String(hour).padStart(2,'0')}:${String(minute).padStart(2,'0')}`;
}
function normalizeCsvDate(value){
  const raw=String(value||'').trim().replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
  let match=raw.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/);
  if(match)return`${match[1]}-${String(match[2]).padStart(2,'0')}-${String(match[3]).padStart(2,'0')}`;
  match=raw.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/);
  if(match)return`${match[3]}-${String(match[2]).padStart(2,'0')}-${String(match[1]).padStart(2,'0')}`;
  return'';
}
function parsePatientCsv(text){
  const records=parseCsvRecords(text);
  if(records.length<2)return{rows:[],date:'',reason:'empty'};
  const headers=records[0].map(normalizeCsvHeader);
  const columns={
    name:findCsvColumn(headers,['الاسم','اسم المريض','المريض','patient','patient name','patientname']),
    file:findCsvColumn(headers,['رقم الملف','رقم ملف','الملف','file','file number','filenumber','file.n','filen','م.أساسي (File.N)']),
    phone:findCsvColumn(headers,['رقم الجوال','الجوال','رقم الهاتف','الهاتف','mobile','phone','mobile number','phone number']),
    start:findCsvColumn(headers,['البداية','وقت البداية','وقت البدء','وقت الموعد','time','start','start time','appointment time']),
    end:findCsvColumn(headers,['النهاية','وقت النهاية','وقت الانتهاء','end','end time']),
    procedure:findCsvColumn(headers,['الإجراء','الإجراء العلاجي','نوع الزيارة','نوع الموعد','procedure','visit type','appointment type']),
    date:findCsvColumn(headers,['التاريخ','تاريخ البدء','تاريخ الموعد','date','start date','appointment date'])
  };
  if(columns.name<0||columns.start<0||columns.end<0)return{rows:[],date:'',reason:'headers'};
  const dates=new Set();
  const rows=records.slice(1).map((cells,index)=>{
    const start=normalizeCsvTime(cells[columns.start]);
    const end=normalizeCsvTime(cells[columns.end]);
    const appointmentDate=columns.date>=0?normalizeCsvDate(cells[columns.date]):'';
    if(appointmentDate)dates.add(appointmentDate);
    const rawName=String(cells[columns.name]||'').trim();
    return{id:Date.now()+index,name:rawName?rawName.replace(/\s+/g,' ').trim().slice(0,120):'',file:columns.file>=0?String(cells[columns.file]||'').trim():'',phone:columns.phone>=0?String(cells[columns.phone]||'').replace(/[^\d+]/g,'').slice(0,20):'',start,end,procedure:columns.procedure>=0?String(cells[columns.procedure]||'').trim():'',status:'waiting',adminUpdatedAt:Date.now()};
  }).filter(patient=>patient.name&&patient.start&&patient.end&&mins(patient.end)>mins(patient.start));
  return{rows,date:dates.size===1?[...dates][0]:'',reason:rows.length?'':'rows'};
}
async function acceptPatientImport(parsed){
  if(!parsed.rows.length){
    const detail=lang==='en'?'Required columns: patient name, start time, and end time.':'الأعمدة المطلوبة: اسم المريض، وقت البدء، ووقت الانتهاء.';
    toast(lang==='en'?'Import failed':'تعذر الاستيراد',detail);els.csvInput.value='';return;
  }
  if(parsed.date&&parsed.date!==selectedDate){await setDate(parsed.date);els.datePicker.value=parsed.date;}
  mutate(()=>patients=parsed.rows);
  const dateMessage=parsed.date?(lang==='en'?` for ${parsed.date}`:` لتاريخ ${parsed.date}`):'';
  toast(lang==='en'?'Import complete':'تم الاستيراد',lang==='en'?`${parsed.rows.length} patients imported${dateMessage}`:`تم استيراد ${parsed.rows.length} مريض${dateMessage}`);
  els.csvInput.value='';
}
const optionalScriptLoads=new Map();
function loadOptionalScript(src,ready){
  if(ready())return Promise.resolve();
  if(optionalScriptLoads.has(src))return optionalScriptLoads.get(src);
  const pending=new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=src;script.async=true;
    script.onload=()=>ready()?resolve():reject(new Error(`تعذر تشغيل ${src}`));
    script.onerror=()=>reject(new Error(`تعذر تحميل ${src}`));
    document.head.appendChild(script);
  }).catch(error=>{optionalScriptLoads.delete(src);throw error});
  optionalScriptLoads.set(src,pending);
  return pending;
}
/* مراجعة أمنية 2026-12-26: مكتبة Excel المحلية (0.18.5) فيها ثغرات معروفة عند قراءة ملف خبيث.
   لذلك لا تُحمَّل في الصفحة إطلاقًا؛ يُقرأ الملف داخل Worker معزول يُنهى بعد كل ملف، ولا يخرج منه إلا نص CSV. */
const excelToCsv=buffer=>new Promise((resolve,reject)=>{
  let worker;
  try{worker=new Worker('./excel-worker.js?v=20261226a')}catch(error){reject(new Error(lang==='en'?'Excel reader unavailable':'قارئ Excel غير متاح'));return}
  const timer=setTimeout(()=>{worker.terminate();reject(new Error(lang==='en'?'Excel file took too long to read':'تعذر قراءة ملف Excel في الوقت المحدد'))},20000);
  const finish=(ok,value)=>{clearTimeout(timer);worker.terminate();ok?resolve(value):reject(new Error(value))};
  worker.onmessage=event=>event.data&&event.data.ok?finish(true,String(event.data.csv||'')):finish(false,String(event.data&&event.data.error||'Excel'));
  worker.onerror=()=>finish(false,lang==='en'?'Excel reader failed':'تعذر تشغيل قارئ Excel');
  worker.postMessage({buffer});
});
async function importPatientFile(file){
  const extension=String(file.name||'').split('.').pop().toLowerCase();
  const reader=new FileReader();
  reader.onerror=()=>toast(lang==='en'?'Import failed':'تعذر الاستيراد',lang==='en'?'The file could not be read.':'تعذرت قراءة الملف.');
  if(['xlsx','xls'].includes(extension)){
    reader.onload=async()=>{
      try{
        const csv=await excelToCsv(reader.result);
        acceptPatientImport(parsePatientCsv(csv));
      }catch(error){toast(lang==='en'?'Excel import failed':'تعذر استيراد Excel',String(error.message||error));els.csvInput.value=''}
    };
    reader.readAsArrayBuffer(file);
    return;
  }
  reader.onload=()=>acceptPatientImport(parsePatientCsv(String(reader.result||'')));
  reader.readAsText(file,'utf-8');
}
async function syncTest(){
  setBadge('connecting',lang==='en'?'Testing sync…':'اختبار المزامنة…');
  clearTimeout(sync.autoTimer);

  try{
    if(sync.dirty)await pushState();
    await pullState(true);

    if(sync.ready&&!sync.error){
      toast('نجح الاختبار',`المزامنة التلقائية فعالة — revision ${sync.revision}`);
    }else{
      toast('فشل الاختبار',sync.error||'خطأ غير معروف');
    }
  }finally{
    scheduleAutomaticSync(syncCadence().delay);
  }
}
async function openAlertComposer(){
  if(authUser?.role!=='admin'){toast('خاص بالإدارة','إرسال التنبيهات الموجهة متاح من صفحة الإدارة فقط.');return}
  await refreshManualAlert(true);
  populateAlertClinicOptions();
  $('alertScopeAll').checked=true;
  $('alertScopeClinic').checked=false;
  els.alertMessageInput.value=manualAlert.active?String(manualAlert.message||''):tr('defaultAlert');
  updateAlertTargetUI();
  renderAlertUI();
  openModal('alertModal');
}
async function publishAlert(){
  const message=els.alertMessageInput.value.trim();
  if(!message){toast('رسالة التنبيه مطلوبة','اكتب ملاحظة مختصرة قبل النشر');return;}
  const scope=$('alertScopeClinic').checked?'clinic':'all';
  const clinic=scope==='clinic'?clinicDirectory.find(item=>item.active&&item.id===els.alertTargetClinic.value):null;
  if(scope==='clinic'&&!clinic){toast('اختر العيادة','حدد العيادة التي سيصل إليها التنبيه.');return}
  const button=$('sendAlertBtn');button.disabled=true;
  try{
    const response=await request(ALERTS_API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({
      message,
      scope,
      targetClinicId:clinic?.id||'',
      targetClinicLabel:clinic?clinicDisplayName(clinic):''
    })});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||'تعذر نشر التنبيه');
    manualAlert=normalizeManualAlert(data.alert);
    manualAlertFetchedAt=Date.now();
    render();
    closeModal('alertModal');
    const target=scope==='all'?'جميع العيادات':clinicDisplayName(clinic);
    toast('تم نشر التنبيه',`سيظهر تلقائيًا لدى ${target}.`);
  }catch(error){toast('تعذر نشر التنبيه',String(error.message||error))}
  finally{button.disabled=false}
}
async function clearAlert(){
  if(!manualAlert.active){
    toast(lang==='en'?'No active alert':'لا يوجد تنبيه فعال',lang==='en'?'There is no published administration alert to cancel.':'لا يوجد تنبيه منشور من الإدارة لإلغائه.');
    return;
  }
  if(!confirm(lang==='en'?'Cancel the current alert on all connected screens?':'إلغاء التنبيه الحالي من جميع الشاشات المتصلة؟'))return;
  const button=els.clearAlertBtn;button.disabled=true;
  try{
    const response=await request(ALERTS_API,{method:'DELETE'});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||'تعذر إلغاء التنبيه');
    manualAlert=normalizeManualAlert(data.alert);
    manualAlertFetchedAt=Date.now();
    render();
    closeModal('alertModal');
    toast('تم إلغاء التنبيه','أزيل التنبيه الموجّه من الشاشات المتصلة.');
  }catch(error){toast('تعذر إلغاء التنبيه',String(error.message||error))}
  finally{button.disabled=false}
}
async function setDate(date){
  if(sync.dirty)await pushState();
  selectedDate=date||today();
  sync.revision=0;sync.updatedAt=0;sync.ready=false;sync.dirty=false;sync.localVersion=0;sync.acceptedVersion=0;
  adminPatientHub.date='';
  applyViewMode();
  loadLocal(selectedDate);
  await pullState(true);
  await refreshTreatmentPlanRegistry(true);
  if(VIEW_MODE==='admin')await refreshAdminPatientHub({force:true});
}
function offsetIsoDate(value,days){
  const match=String(value||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!match)return today();
  const shifted=new Date(Date.UTC(Number(match[1]),Number(match[2])-1,Number(match[3])+Number(days||0)));
  return shifted.toISOString().slice(0,10);
}
let adminDateSwipeBusy=false;
async function moveAdminDate(days){
  if(VIEW_MODE!=='admin'||adminDateSwipeBusy)return;
  adminDateSwipeBusy=true;
  const nextDate=offsetIsoDate(selectedDate,days);
  els.datePicker.value=nextDate;
  const url=new URL(location.href);url.searchParams.set('date',nextDate);history.replaceState({},'',url);
  try{
    await setDate(nextDate);
    const direction=days<0?(lang==='en'?'Previous day':'اليوم السابق'):(lang==='en'?'Next day':'اليوم التالي');
    toast(direction,nextDate);
  }catch(error){
    toast(lang==='en'?'Could not change the date':'تعذر تغيير التاريخ',localizedSystemError(error,lang==='en'?'Please try again.':'حاول مرة أخرى.'));
  }finally{adminDateSwipeBusy=false}
}
function setupAdminDateSwipe(){
  if(VIEW_MODE!=='admin'||window.__adminDateSwipeStarted)return;window.__adminDateSwipeStarted=true;
  const surface=document.querySelector('.app');if(!surface)return;
  let start=null;
  const blocked=target=>Boolean(target?.closest?.('input,textarea,select,button,a,[contenteditable="true"],.modal,.settings-menu,.table-wrap,.timeline-wrap,.horizontal-scroll'));
  surface.addEventListener('touchstart',event=>{
    if(event.touches.length!==1||blocked(event.target)||document.querySelector('.modal.open')){start=null;return}
    const touch=event.touches[0];start={x:touch.clientX,y:touch.clientY,at:Date.now()};
  },{passive:true});
  surface.addEventListener('touchend',event=>{
    if(!start||event.changedTouches.length!==1){start=null;return}
    const touch=event.changedTouches[0],dx=touch.clientX-start.x,dy=touch.clientY-start.y,elapsed=Date.now()-start.at;start=null;
    if(elapsed>1200||Math.abs(dx)<72||Math.abs(dx)<Math.abs(dy)*1.35)return;
    moveAdminDate(dx>0?-1:1);
  },{passive:true});
  surface.addEventListener('touchcancel',()=>{start=null},{passive:true});
}
function enterScreen(){
  document.body.classList.add('screen-mode');
  if(pushSubscriptionActive)ensurePushSubscription().catch(()=>{});   // شاشة العيادة لا تستقبل تنبيهات
  renderDoctorWorkspace();
  document.documentElement.requestFullscreen?.().catch(()=>{});
}
function exitScreen(){
  document.body.classList.remove('screen-mode');
  if(pushSubscriptionActive)ensurePushSubscription().catch(()=>{});
  $('doctorFloatingAlertPeek').hidden=true;
  renderDoctorWorkspace();
  if(document.fullscreenElement)document.exitFullscreen?.().catch(()=>{});
}
let deferredInstallPrompt=null;
let clinicTopmostWindow=null;
let waitingServiceWorker=null,pwaReloadRequested=false;
/* تحديث تلقائي آمن (بلاغ المالك 2027-01-01: جوال بقي يومًا كاملًا على نسخة قديمة لأن الصفحة لم تُغلق، فلم تصله إصلاحات عرض الجوال):
   إذا فُعِّلت نسخة جديدة والصفحة مفتوحة، تُعاد الصفحة تلقائيًا في لحظة آمنة — وهي مخفية أو عند العودة إليها —
   بشرط: لا حفظ معلّق، لا كتابة جارية، لا نافذة مفتوحة. مرة واحدة كل 10 دقائق على الأكثر. شريط «تحديث الآن» يبقى كما هو. */
let pwaStale=false;
const PWA_AUTO_KEY='bestcare_pwa_auto_at',PWA_AUTO_GAP_MS=10*60*1000;
function pwaSafeToReload(){
  if(sync.dirty||sync.pushing)return false;
  const active=document.activeElement;
  if(active&&(active.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)))return false;
  if(document.querySelector('dialog[open],.modal.open,#v2Done:not([hidden]),[aria-modal="true"]:not([hidden])'))return false;
  // نص كُتب في خانة ظاهرة ولم يُحفظ بعد (حتى لو انتقل التركيز عنها)
  return ![...document.querySelectorAll('textarea,input[type="text"],input[type="tel"],input[type="search"],input:not([type])')].some(field=>field.offsetParent&&field.value&&field.value!==field.defaultValue);
}
function pwaAutoReload(){
  if(!pwaStale||!navigator.onLine||!pwaSafeToReload())return false;
  try{if(Date.now()-Number(sessionStorage.getItem(PWA_AUTO_KEY)||0)<PWA_AUTO_GAP_MS)return false;sessionStorage.setItem(PWA_AUTO_KEY,String(Date.now()))}catch{return false}
  location.reload();
  return true;
}
function isStandalone(){return matchMedia('(display-mode: standalone)').matches||window.navigator.standalone===true}
function isIosDevice(){return /iPhone|iPad|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)}
function openIosInstallGuide(){openModal('iosInstallModal');$('iosInstallModal').setAttribute('aria-hidden','false')}
function applyIosInstallLanguage(){
  const copy=IOS_INSTALL_COPY[lang]||IOS_INSTALL_COPY.ar;
  setText('#iosInstallGuideBtn',copy.menu);setText('#iosInstallTitle',copy.title);setText('#iosInstallHelp',copy.help);
  copy.steps.forEach((step,index)=>{setText(`#iosStep${index+1}Title`,step[0]);setText(`#iosStep${index+1}Text`,step[1])});
  setText('#iosInstallNote',copy.note);setText('#iosShareTitle',copy.shareTitle);setText('#iosShareText',copy.shareText);setText('#copyAppLinkBtn',copy.copy);setText('#iosInstallCloseBtn',copy.close);
}
async function copyAppLink(){
  const appUrl=`${location.origin}${location.pathname}`;
  try{await navigator.clipboard.writeText(appUrl)}catch(_error){const input=document.createElement('input');input.value=appUrl;document.body.appendChild(input);input.select();document.execCommand('copy');input.remove()}
  const copy=IOS_INSTALL_COPY[lang]||IOS_INSTALL_COPY.ar;toast(copy.copiedTitle,copy.copiedText);
}
async function installApp(){
  const copy=IOS_INSTALL_COPY[lang]||IOS_INSTALL_COPY.ar;
  if(isStandalone()){toast(copy.alreadyTitle,copy.alreadyText);return}
  if(isIosDevice()){openIosInstallGuide();return}
  if(deferredInstallPrompt){
    deferredInstallPrompt.prompt();
    const choice=await deferredInstallPrompt.userChoice.catch(()=>null);
    deferredInstallPrompt=null;
    if(choice&&choice.outcome==='accepted')$('installBtn').hidden=true;
    return;
  }
  // لا توجد نافذة تثبيت أصلية (Firefox، Safari على ماك، أو التطبيق مثبّت ومفتوح في تبويب): صفحة التثبيت تعرض الخطوات المناسبة للجهاز.
  location.href='./install.html';
}
function clinicTopmostIsOpen(){return Boolean(clinicTopmostWindow&&!clinicTopmostWindow.closed)}
function updateClinicTopmostButton(){
  const button=$('clinicAlwaysOnTopBtn');if(!button)return;
  const active=clinicTopmostIsOpen();
  button.setAttribute('aria-pressed',String(active));
  setText('#clinicAlwaysOnTopLabel',active?(lang==='en'?'Always-on-top display is open':'العرض فوق التطبيقات يعمل'):(lang==='en'?'Open always-on-top display':'فتح العرض فوق التطبيقات'));
  button.title=active
    ?(lang==='en'?'Bring the floating doctor display to the front':'إظهار نافذة الطبيب العائمة')
    :(lang==='en'?'Open a live doctor display above other applications':'فتح عرض الطبيب المباشر فوق التطبيقات الأخرى');
}
// Reconcile the read-only mirror in place so timer ticks retain card nodes,
// focus and scroll positions instead of restarting entry animations.
function reconcileClinicDisplay(target,source){
  const incoming=Array.from(source.childNodes);
  incoming.forEach((next,index)=>{
    const current=target.childNodes[index];
    if(!current){target.appendChild(next.cloneNode(true));return}
    if(current.nodeType!==next.nodeType||current.nodeName!==next.nodeName){
      target.replaceChild(next.cloneNode(true),current);return;
    }
    if(next.nodeType===3){if(current.nodeValue!==next.nodeValue)current.nodeValue=next.nodeValue;return}
    if(next.nodeType!==1)return;
    for(const attr of Array.from(current.attributes))if(!next.hasAttribute(attr.name))current.removeAttribute(attr.name);
    for(const attr of Array.from(next.attributes))if(current.getAttribute(attr.name)!==attr.value)current.setAttribute(attr.name,attr.value);
    reconcileClinicDisplay(current,next);
  });
  while(target.childNodes.length>incoming.length)target.removeChild(target.lastChild);
}
function syncClinicTopmostDisplay(){
  if(!clinicTopmostIsOpen())return;
  const doc=clinicTopmostWindow.document,flowHost=doc.getElementById('clinicTopmostFlow'),alertHost=doc.getElementById('clinicTopmostAlert');
  if(!flowHost||!alertHost)return;
  doc.documentElement.lang=lang;doc.documentElement.dir=lang==='en'?'ltr':'rtl';
  const theme=document.documentElement.dataset.theme||'';
  if(theme)doc.documentElement.dataset.theme=theme;else delete doc.documentElement.dataset.theme;
  doc.body.className=`view-clinic clinic-topmost-window${lang==='en'?' lang-en':''}`;
  const clinicLabel=[currentClinic?.doctorName,currentClinic?.name].filter(Boolean).join(' · ')||(lang==='en'?'Doctor display':'شاشة الطبيب');
  const title=doc.getElementById('clinicTopmostWindowTitle');if(title)title.textContent=clinicLabel;
  const kicker=doc.getElementById('clinicTopmostWindowKicker');if(kicker)kicker.textContent=lang==='en'?'LIVE DOCTOR DISPLAY':'عرض الطبيب المباشر';
  doc.title=lang==='en'?'Best Care Live Doctor Display':'عرض الطبيب المباشر — أفضل عناية';
  const clock=doc.getElementById('clinicTopmostClock');if(clock)clock.textContent=$('clock')?.textContent||'--:--:--';
  const syncState=doc.getElementById('clinicTopmostSync');if(syncState)syncState.textContent=$('syncBadge')?.textContent||(lang==='en'?'Live sync':'مزامنة مباشرة');
  const closeButton=doc.querySelector('[data-close-topmost]');if(closeButton)closeButton.setAttribute('aria-label',lang==='en'?'Close floating display':'إغلاق العرض العائم');
  const alertContent=doc.createElement('div');
  if(els.alertRow?.classList.contains('show')){
    const alertClone=els.alertRow.cloneNode(true);alertClone.removeAttribute('id');alertClone.querySelector('button')?.remove();
    alertClone.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));alertContent.appendChild(alertClone);
  }
  reconcileClinicDisplay(alertHost,alertContent);
  const flow=$('flowStage'),flowContent=doc.createElement('div');
  if(flow){
    Array.from(flow.children).forEach(child=>flowContent.appendChild(child.cloneNode(true)));
    flowContent.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
    flowContent.querySelectorAll('button,input,select,textarea').forEach(node=>{node.disabled=true;node.tabIndex=-1});
  }
  reconcileClinicDisplay(flowHost,flowContent);
}
async function openClinicTopmostDisplay(){
  if(VIEW_MODE!=='clinic')return;
  if(clinicTopmostIsOpen()){clinicTopmostWindow.focus?.();syncClinicTopmostDisplay();return}
  if(typeof window.documentPictureInPicture?.requestWindow!=='function'){
    toast(lang==='en'?'Use PowerToys':'استخدم PowerToys',lang==='en'?'This browser does not support the floating display. Download PowerToys below, open Screen mode, then press Win + Ctrl + T.':'هذا المتصفح لا يدعم العرض العائم. نزّل PowerToys من الزر أدناه، افتح وضع الشاشة، ثم اضغط Win + Ctrl + T.');
    return;
  }
  try{
    const topmost=await window.documentPictureInPicture.requestWindow({width:980,height:720});
    clinicTopmostWindow=topmost;
    scheduleAutomaticSync(100);
    const doc=topmost.document;
    const charset=doc.createElement('meta');charset.setAttribute('charset','utf-8');doc.head.appendChild(charset);
    const viewport=doc.createElement('meta');viewport.name='viewport';viewport.content='width=device-width,initial-scale=1';doc.head.appendChild(viewport);
    const stylesheet=doc.createElement('link');stylesheet.rel='stylesheet';stylesheet.href=new URL('./dashboard.css',location.href).href;doc.head.appendChild(stylesheet);
    doc.title=lang==='en'?'Best Care Live Doctor Display':'عرض الطبيب المباشر — أفضل عناية';
    const shell=doc.createElement('main');shell.className='clinic-topmost-window-shell';shell.innerHTML='<header class="clinic-topmost-window-head"><div><small id="clinicTopmostWindowKicker"></small><strong id="clinicTopmostWindowTitle"></strong></div><div class="clinic-topmost-window-state"><b id="clinicTopmostClock">--:--:--</b><span id="clinicTopmostSync"></span><button class="clinic-topmost-window-close" type="button" data-close-topmost aria-label="إغلاق">×</button></div></header><div id="clinicTopmostAlert"></div><section id="clinicTopmostFlow" class="focus-grid" aria-live="polite"></section>';
    doc.body.appendChild(shell);
    doc.addEventListener('click',event=>{if(event.target.closest('[data-close-topmost]'))topmost.close()});
    topmost.addEventListener('pagehide',()=>{clinicTopmostWindow=null;updateClinicTopmostButton()},{once:true});
    syncClinicTopmostDisplay();updateClinicTopmostButton();
    toast(lang==='en'?'Always-on-top display opened':'تم فتح العرض فوق التطبيقات',lang==='en'?'It will continue showing live clinic updates while the dashboard remains open.':'سيستمر في عرض تحديثات العيادة مباشرة ما دامت صفحة الداشبورد مفتوحة.');
  }catch(error){
    clinicTopmostWindow=null;updateClinicTopmostButton();
    if(error?.name!=='AbortError')toast(lang==='en'?'Could not open floating display':'تعذر فتح العرض العائم',lang==='en'?'Allow pop-ups or use the PowerToys download option.':'اسمح بالنوافذ العائمة أو استخدم خيار تنزيل PowerToys.');
  }
}
async function registerPwa(){
  if(!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol))return;
  try{
    const hadController=Boolean(navigator.serviceWorker.controller);
    const registration=await navigator.serviceWorker.register('./service-worker.js',{scope:'./'});
    sync.pwaRegistration=registration;sync.pwaCheckAt=Date.now();
    // Subscription upkeep runs after sign-in (keepPushSubscriptionAlive), where the request can be authorized.
    const showUpdate=async worker=>{
      waitingServiceWorker=worker;
      try{
        const response=await fetch(`./release.json?update=${Date.now()}`,{cache:'no-store'}),release=await response.json();
        if(response.ok&&release?.summary)pendingReleaseSummary={ar:String(release.summary.ar||RELEASE_SUMMARY_FALLBACK.ar).slice(0,140),en:String(release.summary.en||RELEASE_SUMMARY_FALLBACK.en).slice(0,140)};
      }catch{/* يبقى الملخص الاحتياطي ظاهرًا */}
      renderPwaUpdateCopy();
      $('pwaUpdateBar').classList.add('show');
    };
    if(registration.waiting)showUpdate(registration.waiting);
    registration.addEventListener('updatefound',()=>{
      const worker=registration.installing;if(!worker)return;
      worker.addEventListener('statechange',()=>{
        if(worker.state==='installed'&&navigator.serviceWorker.controller)showUpdate(worker);
      });
    });
    navigator.serviceWorker.addEventListener('controllerchange',()=>{
      // يعيد التحميل مرة واحدة إذا طلب المستخدم التحديث في هذه الصفحة أو قبل إعادة تحميلها
      let pending=false;try{pending=sessionStorage.getItem('bestcare_pwa_update')==='1';sessionStorage.removeItem('bestcare_pwa_update')}catch{}
      // نسخة جديدة فُعِّلت دون طلب المستخدم: الصفحة الآن قديمة — تُعاد في أول لحظة آمنة (أول تثبيت بلا نسخة سابقة لا يُعدّ تحديثًا)
      if(!pwaReloadRequested&&!pending){if(hadController){pwaStale=true;if(document.hidden)pwaAutoReload()}return}
      pwaReloadRequested=false;
      location.reload();
    });
    // عند إخفاء الصفحة أو العودة إليها: إن كانت قديمة تُعاد، وإلا يُفحص وجود تحديث (طلب ملف ثابت واحد بالإيقاع القائم، بلا استدعاء دوال)
    document.addEventListener('visibilitychange',()=>{if(pwaAutoReload())return;if(!document.hidden)checkApplicationUpdate()});
    try{if(sessionStorage.getItem('bestcare_pwa_update')==='1'&&!registration.waiting&&!registration.installing)sessionStorage.removeItem('bestcare_pwa_update')}catch{}
  }catch(error){console.warn('PWA registration failed',error)}
}
function renderPwaUpdateCopy(){
  setText('#pwaUpdateTitle',tr('updateAvailable'));
  setText('#pwaUpdateSummary',lang==='en'?pendingReleaseSummary.en:pendingReleaseSummary.ar);
}
function setText(selector,value){const el=document.querySelector(selector);if(el)el.textContent=value}
function setLabelLead(selector,value){
  const label=document.querySelector(selector);if(!label)return;
  const text=[...label.childNodes].find(node=>node.nodeType===Node.TEXT_NODE&&node.textContent.trim());
  if(text)text.textContent=value;else label.prepend(document.createTextNode(value));
}
function setTexts(selector,values){document.querySelectorAll(selector).forEach((el,index)=>{if(values[index]!==undefined)el.textContent=values[index]})}
function setLocalizedNode(node,english,arabic){
  if(!node)return;
  if(!node.dataset.defaultLabel)node.dataset.defaultLabel=arabic??node.textContent;
  node.textContent=lang==='en'?english:node.dataset.defaultLabel;
}
function setLocalizedTexts(selector,englishValues,arabicValues){
  document.querySelectorAll(selector).forEach((node,index)=>{
    const arabic=arabicValues?.[index]??node.textContent;
    setLocalizedNode(node,englishValues?.[index]??node.textContent,arabic);
  });
}
function setLocalizedPlaceholder(input,english,arabic){
  if(!input)return;
  if(!input.dataset.defaultPlaceholder)input.dataset.defaultPlaceholder=arabic??(input.getAttribute('placeholder')||'');
  input.setAttribute('placeholder',lang==='en'?english:input.dataset.defaultPlaceholder);
}
function translateTreatmentAndLabModals(){
  setText('#treatmentCatalogTitle',lang==='en'?'Procedures, services, and prices':'الإجراءات والخدمات والأسعار');
  setText('#treatmentCatalogModal .catalog-head p',lang==='en'?'Edit the procedure name and its price before and after discount. Laboratory cases are added from the patient list.':'عدّل اسم الإجراء والسعر قبل الخصم وبعده. حالات المعمل تُضاف مباشرة من قائمة المرضى.');
  setText('#treatmentCatalogModal .catalog-note',lang==='en'?'This list is used for payment orders and treatment plans only; it never creates laboratory cases automatically.':'هذه القائمة مخصصة لأوامر الدفع والخطط العلاجية فقط، ولا تُنشئ حالات معمل تلقائيًا.');
  setTexts('#treatmentCatalogModal .catalog-columns span',[lang==='en'?'Procedure name':'اسم الإجراء',lang==='en'?'Before discount':'قبل الخصم',lang==='en'?'After discount':'بعد الخصم','']);
  setTexts('#treatmentCatalogModal .modal-actions button',[lang==='en'?'Cancel':'إلغاء',lang==='en'?'+ Add procedure':'＋ إضافة إجراء',lang==='en'?'Save and update system':'حفظ وتحديث النظام']);
  document.querySelector('#treatmentCatalogModal [data-close="treatmentCatalogModal"]')?.setAttribute('aria-label',lang==='en'?'Close':'إغلاق');
  if($('treatmentCatalogModal')?.classList.contains('open'))renderTreatmentCatalog();

  setText('#labCaseModalTitle',lang==='en'?'Add laboratory case':'إضافة حالة معمل');
  setText('#labCaseModal .lab-case-modal-head p',lang==='en'?'Quick entry independent of the payment order':'إدخال سريع مستقل عن أمر الدفع');
  document.querySelector('#labCaseModal [data-close="labCaseModal"]')?.setAttribute('aria-label',lang==='en'?'Close':'إغلاق');
  setLabelLead('#labCaseModal label.lab-case-work',lang==='en'?'Case type':'نوع الحالة');
  setLabelLead('#labCustomWorkLabel',lang==='en'?'Laboratory procedure':'الإجراء المعملي');
  setLabelLead('#labCustomNameLabel',lang==='en'?'Other laboratory name':'اسم المعمل الآخر');
  setLabelLead('#labCaseModal .lab-payment-grid>label:nth-child(3)',lang==='en'?'Laboratory name':'اسم المعمل');
  setLabelLead('#labCaseModal .lab-payment-grid>label:nth-child(5)',lang==='en'?'Units':'عدد الوحدات');
  setLabelLead('#labCaseModal .lab-payment-grid>label:nth-child(6)',lang==='en'?'Material or type':'المادة أو النوع');
  setLabelLead('#labCaseModal .lab-payment-grid>label:nth-child(7)',lang==='en'?'Shade':'درجة اللون');
  ensureLabWorkOptions();Array.from($('labWorkType')?.options||[]).forEach(option=>{const v=option.value;option.textContent=!v?(lang==='en'?'Choose case type':'اختر نوع الحالة'):v==='other'?(lang==='en'?'Other laboratory procedure':'إجراء معملي آخر'):(lang==='en'?(LAB_WORK_EN[v]||v):v)});
  if($('labNameSelect')?.options[0])$('labNameSelect').options[0].textContent=lang==='en'?'Choose laboratory':'اختر المعمل';
  const otherLab=[...($('labNameSelect')?.options||[])].find(option=>option.value==='other');if(otherLab)otherLab.textContent=lang==='en'?'Other laboratory':'معمل آخر';
  setLocalizedPlaceholder($('labCustomWorkInput'),'Enter the required procedure','اكتب الإجراء المطلوب');
  setLocalizedPlaceholder($('labCustomNameInput'),'Enter laboratory name','اكتب اسم المعمل');
  setLocalizedPlaceholder($('labMaterialInput'),'Example: Zirconia, E-max','مثال: زركون، E-max');
  setLocalizedPlaceholder($('labShadeInput'),'Optional','اختياري');
  setText('#labSentNowCheck + span',lang==='en'?'Delivered to the laboratory now — elapsed-time tracking starts automatically':'تم تسليم الحالة للمعمل الآن — يبدأ عداد المدة تلقائيًا');
  $('labUnitsMinus')?.setAttribute('aria-label',lang==='en'?'Decrease units':'إنقاص عدد الوحدات');
  $('labUnitsPlus')?.setAttribute('aria-label',lang==='en'?'Increase units':'زيادة عدد الوحدات');
  setTexts('#labCaseModal .lab-case-actions button',[lang==='en'?'Laboratory case list':'قائمة حالات المعمل',lang==='en'?'Cancel':'إلغاء',lang==='en'?'✓ Save and send to the lab':'✓ حفظ وإرسال للمعمل']);

  document.querySelector('.completion-choice-grid')?.setAttribute('aria-label',lang==='en'?'Actions after completing treatment':'إجراءات ما بعد اكتمال العلاج');
  setText('#paymentOrderingNote',lang==='en'?'★ Favorites first, followed by this doctor’s most-used procedures.':'★ المفضلة أولًا، ثم الإجراءات الأكثر استخدامًا لهذا الطبيب.');
  setText('#paymentModal .payment-other-row .payment-quantity small',lang==='en'?'Quantity':'العدد');
  setText('#paymentOtherFree + span',lang==='en'?'Free':'مجاني');
  $('paymentOtherInput')?.setAttribute('aria-label',lang==='en'?'Other procedure name':'اسم الإجراء الآخر');
  $('paymentOtherQuantity')?.setAttribute('aria-label',lang==='en'?'Other procedure quantity':'عدد الإجراء الآخر');
  setText('#paymentPlanVatField strong',lang==='en'?'Confirm plan tax treatment':'تأكيد المعالجة الضريبية للخطة');
  setText('#paymentPlanVatField small',lang==='en'?'I reviewed eligibility and tax treatment; this confirmation is required before sharing the plan for signature.':'راجعت أهلية المريض والمعالجة الضريبية؛ يلزم هذا التأكيد لتكون الخطة جاهزة للمشاركة والتوقيع.');
  setText('#paymentModal .modal-actions [data-close="paymentModal"]',lang==='en'?'Cancel':'إلغاء');
}
const STATIC_EN=Object.freeze({
  'مركز العمليات':'Operations center','كل التنبيهات':'All alerts','مركز المواعيد':'Appointment center','مركز الخطط':'Treatment plan center','مركز المعمل':'Laboratory center','مركز الوصفات':'Prescription center',
  'إدارة الخطط العلاجية':'Treatment plan management','فتح مركز الخطط المستقل':'Open treatment plan center','تعديل حالات الاعتماد، فتح الخطة للتصحيح، أو حذف السجل الخاطئ.':'Change approval status, open a plan for correction, or remove an incorrect record.',
  'اضغط تحديث لعرض الخطط العلاجية.':'Select refresh to load treatment plans.','جميع العيادات':'All clinics','جميع الحالات':'All statuses','غير المعتمدة فقط':'Unapproved only','إجمالي الخطط':'Total plans','غير مكتملة الاعتماد':'Awaiting approval','معتمدة وموقعة':'Approved and signed','تحتاج تصحيح رقم الملف':'File number needs correction',
  'قاعدة بيانات المرضى':'Patient database','استيراد قائمة مرضى كاملة':'Import full patient list','إضافة مريض إلى القاعدة':'Add patient to database','إضافة مريض جديد':'Add new patient','الاسم الكامل *':'Full name *','رقم الملف':'File number','رقم الجوال':'Mobile number','رقم الهوية':'National ID','حفظ في قاعدة المرضى':'Save to patient database','مراجعة قائمة المرضى':'Review patient list','إلغاء الاستيراد':'Cancel import',
  'فتح سجل المريض':'Open patient record','بحث وتعديل وتتبع':'Search, edit, and track','إجراءات ما بعد العلاج':'Post-treatment actions','فتح الخطة':'Open plan','فتح وتعديل':'Open and edit','حذف الخطة':'Delete plan','حالة الاعتماد':'Approval status','رقم الخطة':'Plan number','غير مسجل':'Not registered','ملف':'File','جوال':'Mobile',
  'إجراءات الدفع المطلوبة للعيادة المحددة':'Payment actions for selected clinic','متابعة الإدارة':'Administration follow-up','لا توجد إجراءات دفع معلقة.':'No pending payment actions.','إضافة مريض':'Add patient','إضافة حالة معمل جديدة':'Add new lab case','تنبيهات الإدارة':'Admin alerts','ضغط العمل':'Workload','الإعدادات':'Settings','تحديث':'Refresh','إغلاق':'Close','إلغاء':'Cancel','حفظ':'Save','حذف':'Delete','بحث':'Search','المريض':'Patient','الحالة':'Status','الإجراء':'Procedure','الملاحظات':'Notes','لا توجد بيانات':'No data available',
});
function translateStaticArabicDom(){
  document.querySelectorAll('body *').forEach(node=>{
    if(node.children.length)return;
    const current=String(node.textContent||'').trim();
    if(!node.dataset.bcOriginalText){if(!Object.prototype.hasOwnProperty.call(STATIC_EN,current))return;node.dataset.bcOriginalText=current}
    const original=node.dataset.bcOriginalText;
    if(lang==='en'&&Object.prototype.hasOwnProperty.call(STATIC_EN,original))node.textContent=STATIC_EN[original];
    else if(lang==='ar')node.textContent=original;
  });
}
function adminInterventionCount(){
  const overdue=appointmentRequests.items.filter(item=>item.status!=='closed'&&item.status!=='booked'&&Date.now()-Number(item.createdAt||0)>(item.service==='pain'?15*60*1000:30*60*1000)).length;
  const fresh=appointmentRequests.items.filter(item=>item.status==='new').length;
  const labStatuses=new Set(['needs_adjustment','returned_lab','received_clinic','delivered_coordination','ready_at_lab']);
  const labs=labCasesState.cases.filter(item=>labStatuses.has(item.status)).length;
  return overdue+fresh+labs;
}
function updateAdminInterventionBadge(){
  const count=adminInterventionCount();
  const top=$('adminNotificationsTopLink'),badge=$('adminNotificationsTopCount'),modern=$('modernAdminAlertsCount');
  if(badge)badge.textContent=String(count);if(modern)modern.textContent=String(count);if(top)top.classList.toggle('has-alert',count>0);
}
function rebuildStatusSelect(select,includeAll=false){
  if(!select)return;
  const value=select.value;
  select.innerHTML=(includeAll?`<option value="">${escapeHtml(tr('allStatuses'))}</option>`:'')+Object.keys(STATUS).map(key=>`<option value="${key}">${escapeHtml(statusText(key))}</option>`).join('');
  if([...select.options].some(option=>option.value===value))select.value=value;
}
function applyLang(){
  labelWaitingDisplayButton();
  labelLogoutAllButton();
  document.documentElement.lang=lang;
  document.documentElement.dir=lang==='en'?'ltr':'rtl';
  document.body.classList.toggle('lang-en',lang==='en');
  renderAdminQuickPlanInbox();
  const authCopy=lang==='en'?['Sign in','Best Care Dental Clinics internal communication app','Treatment-plan and internal-operations management','Username','Password','Enter username','Enter the current password manually','Sign in','Extended session for up to 14 days; automatic sign-out only after 3 days without use.']:['تسجيل الدخول','تطبيق التواصل الداخلي بعيادات أفضل عناية الاستشارية','إدارة الخطط العلاجية والعمليات الداخلية','اسم المستخدم','كلمة المرور','أدخل اسم المستخدم','اكتب كلمة المرور الحالية يدويًا','دخول','جلسة ممتدة حتى ١٤ يومًا؛ لا خروج تلقائي إلا بعد ٣ أيام دون استخدام.'];
  setText('.auth-brand h2',authCopy[0]);setText('.auth-subtitle',authCopy[1]);setText('.auth-purpose',authCopy[2]);const authLabels=document.querySelectorAll('#authRequestStep label');authLabels[0]?.childNodes[0]&&(authLabels[0].childNodes[0].nodeValue=authCopy[3]);authLabels[1]?.childNodes[0]&&(authLabels[1].childNodes[0].nodeValue=authCopy[4]);$('authUsername')?.setAttribute('placeholder',authCopy[5]);$('authPassword')?.setAttribute('placeholder',authCopy[6]);setText('#authRequestBtn',authCopy[7]);setText('.auth-session-note',authCopy[8]);
  document.querySelector('.auth-brand-mark img')?.setAttribute('alt',lang==='en'?'Best Care Dental Clinics logo':'شعار عيادات أفضل عناية');applyTheme(currentTheme);yahyaAssistantLabels();
  document.title=VIEW_MODE==='admin'
    ?(lang==='en'?'Best Care Administration & Scheduling':'إدارة وتنسيق مواعيد عيادات أفضل عناية الاستشارية للأسنان')
    :(lang==='en'?'Best Care Doctor Workspace':'صفحة الطبيب — عيادات أفضل عناية الاستشارية للأسنان');
  applyViewMode();
  setText('#clinicViewLink',lang==='en'?'🩺 Doctor page':'🩺 صفحة الطبيب');
  setText('#adminViewLink',lang==='en'?'🗓️ Administration page':'🗓️ صفحة الإدارة');
  setText('#statisticsTopLink strong',lang==='en'?'Statistics':'الإحصائيات');
  setText('#adminNotificationsTopLink strong',lang==='en'?'Admin alerts':'تنبيهات الإدارة');
  $('adminNotificationsTopLink')?.setAttribute('title',lang==='en'?'Open alerts requiring administration action':'فتح التنبيهات التي تحتاج تدخل الإدارة');
  // QA3: أزرار استيراد قائمة المرضى بلغة الواجهة (كانت «CSV أو Excel» عربية في الإنجليزية)
  setLocalizedNode(document.querySelector('#patientDirectoryImportShortcutBtn strong'),'Import patient list','استيراد قائمة مرضى');
  setLocalizedNode(document.querySelector('#patientDirectoryImportShortcutBtn small'),'CSV or Excel','CSV أو Excel');
  setLocalizedNode(document.querySelector('#patientDirectoryImportBtn small'),'CSV or Excel — full name, file, mobile, ID, notes','CSV أو Excel — الاسم الكامل، الملف، الجوال، الهوية، الملاحظات');
  setText('[data-modern-action="admin-alerts"] strong',lang==='en'?'Admin alerts':'تنبيهات الإدارة');
  setText('[data-modern-action="admin-alerts"] small',lang==='en'?'Overdue and required actions':'المتأخر والإجراءات المطلوبة');
  setText('.modern-sidebar-brand strong',lang==='en'?'Best Care administration':'إدارة أفضل عناية');
  setText('.modern-sidebar-brand small',lang==='en'?'Modern workspace':'مساحة العمل الحديثة');
  setText('.modern-overview-copy>small',lang==='en'?'Modern workspace':'مساحة العمل الحديثة');
  setText('.modern-overview-copy h2',lang==='en'?'Current priorities':'الأولوية الآن');
  setText('.modern-overview-copy p',lang==='en'?'Reach work that needs action without leaving today’s dashboard.':'الوصول إلى الطلبات التي تحتاج إجراءً دون مغادرة لوحة اليوم.');
  setText('#modernSyncLabel',lang==='en'?'Live synchronization':'المزامنة المباشرة');
  setLocalizedTexts('.modern-overview-metrics button small',['New appointments','Payment requests','Plans to review'],['مواعيد جديدة','طلبات دفع','خطط تحتاج مراجعة']);
  if(lang==='en'){
    const modernCopy={overview:['Overview',''],appointments:['Appointment requests','Public booking requests'],payments:['Payment actions','Waiting for administration'],plans:['Treatment plans','Plan approval and review'],labs:['Laboratory cases','Track active cases'],'patient-record':['Patient database','View, correct, and track'],patients:['Today’s patients','List and updates'],'add-patient':['Add patient','New appointment'],'add-appointments':['Add appointments','From patient database'],alert:['Send alert','All clinics or one clinic'],statistics:['Statistics','Performance indicators'],clinics:['Clinics and doctors','Manage up to 15 clinics'],catalog:['Services and prices','Payment and plan procedures'],import:['Import list','CSV or Excel'],settings:['All settings','System tools'],doctor:['Doctor page','Open selected clinic'],language:['Switch language','Arabic or English'],theme:['App appearance','Light or dark'],notifications:['System notifications','Enable or disable notifications'],'admin-alerts':['Admin alerts','Overdue and required actions'],sound:['Sound alerts','Alert sound control'],export:['Export list','Download CSV'],logout:['Sign out','End the session safely'],presence:['Connected devices','Live synchronization'],classic:['Classic interface','Return to the previous design']};
    Object.entries(modernCopy).forEach(([action,copy])=>{const node=document.querySelector(`[data-modern-action="${action}"]`);if(!node)return;setLocalizedNode(node.querySelector('strong'),copy[0]);if(copy[1])setLocalizedNode(node.querySelector('small'),copy[1]);});
    document.querySelectorAll('.modern-sidebar-group>summary strong').forEach((node,index)=>setLocalizedNode(node,['Requests and follow-up','Patients and appointments','Settings and administration','Access and preferences'][index]||node.textContent));
    setLocalizedNode(document.querySelector('.modern-sidebar-home>span:last-child'),'Overview');
    setLocalizedNode($('#modernPresenceCount'),`${presence.online||0} connected devices`,`${presence.online||0} أجهزة متصلة`);
    setLocalizedNode($('#treatmentPlanCenterTitle'),'Operations center','مركز العمليات');
    setLocalizedNode(document.querySelector('.treatment-plan-center-head p'),'Unified alerts for appointments, plans, laboratory cases, and approved prescriptions.','قائمة موحدة لتنبيهات المواعيد والخطط والمعمل والوصفات المعتمدة من الطبيب.');
    setLocalizedTexts('.operations-center-nav small',['All alerts','Appointment center','Treatment plan center','Laboratory center','Prescription center'],['كل التنبيهات','مركز المواعيد','مركز الخطط','مركز المعمل','مركز الوصفات']);
    setLocalizedTexts('.operations-center-links a',['📅 Appointment center page','▤ Treatment plan center page','🦷 Laboratory center page'],['📅 صفحة مركز المواعيد','▤ صفحة مركز الخطط','🦷 صفحة مركز المعمل']);
    setLocalizedNode($('#adminHubTitle'),'All-clinic patient follow-up','متابعة مرضى جميع العيادات');setLocalizedNode($('#adminHubHelp'),'Unified cases and updates requiring administration action today.','قائمة موحدة للحالات والتحديثات التي تحتاج تدخل الإدارة اليوم.');
    setLocalizedNode($('#adminHubPaymentLabel'),'Payment requests','إجراءات الدفع');setLocalizedNode($('#adminHubPlanLabel'),'Plans awaiting approval','الخطط بانتظار الاعتماد');setLocalizedNode($('#adminHubUpdateLabel'),'Patient updates','تحديثات المرضى');setLocalizedNode($('#adminHubTotalLabel'),'Total patients today','إجمالي مرضى اليوم');
    setLocalizedPlaceholder($('adminHubSearch'),'Search by name, file, or mobile','بحث بالاسم أو الملف أو الجوال');$('adminHubSearch')?.setAttribute('aria-label',lang==='en'?'Search all clinic patients':'البحث في جميع مرضى العيادات');$('adminHubClinicFilter')?.setAttribute('aria-label',lang==='en'?'Filter by clinic':'التصفية حسب العيادة');$('adminHubScopeFilter')?.setAttribute('aria-label',lang==='en'?'List type':'نوع القائمة');
    if($('adminHubClinicFilter')?.options[0])setLocalizedNode($('adminHubClinicFilter').options[0],'All clinics','جميع العيادات');if($('adminHubScopeFilter')){setLocalizedNode($('adminHubScopeFilter').options[0],'Needs administration action','تحتاج تدخل الإدارة فقط');setLocalizedNode($('adminHubScopeFilter').options[1],'All patients today','جميع مرضى اليوم')}
    setLocalizedNode(document.querySelector('.payment-kicker'),'Administration follow-up','متابعة الإدارة');setLocalizedNode(document.querySelector('#paymentPanel h2'),'Payment actions for selected clinic','إجراءات الدفع المطلوبة للعيادة المحددة');setLocalizedNode(document.querySelector('#paymentPanel p'),'Open clinic cases appear here; use the unified list above to follow other clinics.','تظهر هنا حالات العيادة المفتوحة حاليًا؛ استخدم القائمة الموحدة أعلاه لمتابعة بقية العيادات.');
    setLocalizedNode($('#treatmentPlanCenterRefresh'),'↻ Refresh','↻ تحديث');setLocalizedNode($('#treatmentPlanCenterStatus option[value="all"]'),'All statuses','كل الحالات');setLocalizedNode($('#treatmentPlanCenterStatus option[value="unapproved"]'),'Unapproved only','غير معتمدة فقط');setLocalizedPlaceholder($('treatmentPlanCenterSearch'),'Search by name, file, mobile, or plan number','بحث بالاسم أو الملف أو الجوال أو رقم الخطة');
  }else{
    document.querySelectorAll('[data-modern-action] strong,[data-modern-action] small,.modern-sidebar-group>summary strong,.modern-sidebar-home>span:last-child,.modern-overview-metrics button small,.operations-center-nav small,.operations-center-links a,#modernPresenceCount,#treatmentPlanCenterTitle,.treatment-plan-center-head p,#adminHubTitle,#adminHubHelp,#adminHubPaymentLabel,#adminHubPlanLabel,#adminHubUpdateLabel,#adminHubTotalLabel,.payment-kicker,#paymentPanel h2,#paymentPanel p,#treatmentPlanCenterRefresh,#treatmentPlanCenterStatus option,#adminHubClinicFilter option,#adminHubScopeFilter option').forEach(node=>{if(node.dataset.defaultLabel)node.textContent=node.dataset.defaultLabel});
    setLocalizedPlaceholder($('adminHubSearch'),'Search by name, file, or mobile','بحث بالاسم أو الملف أو الجوال');
    setLocalizedPlaceholder($('treatmentPlanCenterSearch'),'Search by name, file, mobile, or plan number','بحث بالاسم أو الملف أو الجوال أو رقم الخطة');
  }
  updateAdminInterventionBadge();
  setText('#appointmentRequestsPageBtn',lang==='en'?'📅 Appointment request tracking':'📅 متابعة طلبات المواعيد');
  setText('#appointmentEntryPageBtn',lang==='en'?'+ Add appointments':'+ إضافة المواعيد');
  setText('#appointmentEntryTopLink strong',lang==='en'?'Add appointments':'إضافة المواعيد');
  setText('#patientNameSmartCorrectionTitle',lang==='en'?'Smart literal name audit':'المراجعة الحرفية الذكية للأسماء');
  setText('#patientNameSmartCorrectionHelp',lang==='en'?'Uses the latest complete imported name by file number and prevents old spellings from returning':'يعتمد آخر اسم كامل مستورد حسب رقم الملف ويمنع عودة الصياغة القديمة');
  setText('#appointmentRequestLabel',lang==='en'?'Appointment requests':'طلبات المواعيد');
  setText('#roleBtn',lang==='en'?'↔ Change task':'↔ تغيير المهمة');
  setText('#roleModalTitle',lang==='en'?'Choose your task':'اختر مهمتك');
  setText('#roleModalHelp',lang==='en'?'A focused workspace will open for your role.':'ستفتح لك واجهة مستقلة بالأدوات المرتبطة بعملك.');
  setText('#adminRoleTitle',lang==='en'?'Administration and scheduling':'صفحة الإدارة وتنسيق المواعيد');
  setText('#adminRoleHelp',lang==='en'?'Add and edit patients, manage lists and alerts, and approve payments and plans.':'إضافة وتعديل المرضى، إدارة القوائم والتنبيهات، واعتماد الدفع والخطط.');
  setText('#clinicRoleTitle',lang==='en'?'Doctor and clinic page':'صفحة الطبيب والعيادة');
  setText('#clinicRoleHelp',lang==='en'?'Approve plans, submit payment requests, call patients, and track treatment.':'اعتماد الخطط، رفع طلبات الدفع، واستدعاء المرضى ومتابعة العلاج.');
  setText('#clinicPickerTitle',lang==='en'?'Choose the clinic and doctor':'اختر العيادة والطبيب');
  setText('#clinicPickerHelp',lang==='en'?'Each option combines the clinic with its assigned doctor.':'كل خيار يجمع العيادة بالطبيب المسجل لها.');
  setText('#clinicPickerClinicLabel',lang==='en'?'Clinic and doctor':'العيادة والطبيب');
  setText('#roleClinicBackBtn',lang==='en'?'Back':'رجوع');
  setText('#roleClinicContinueBtn',lang==='en'?'Open doctor page':'دخول صفحة الطبيب');
  setText('#rolePrivacyNote',lang==='en'?'Each task opens its own screen; all of them share the same live, synchronized data.':'كل مهمة تفتح واجهتها المستقلة، وكلها تعمل على البيانات نفسها بمزامنة مباشرة.');
  if(!$('clinicRolePicker').hidden)renderClinicRolePicker();
  setText('#viewIdentityKicker',lang==='en'?'You are now in':'أنت الآن في');
  setText('#viewIdentityIcon',VIEW_MODE==='admin'?'🗂️':'🩺');
  setText('#viewIdentityTitle',VIEW_MODE==='admin'?(lang==='en'?'Administration page':'صفحة الإدارة'):(lang==='en'?'Doctor page':'صفحة الطبيب'));
  setText('#viewIdentityHelp',VIEW_MODE==='admin'?(lang==='en'?'Appointments, patient lists, payments, and final plan approvals.':'المواعيد وقوائم المرضى والفواتير والاعتماد النهائي للخطط.'):(lang==='en'?'Plan approvals, payment requests, patient calls, and treatment flow.':'اعتمادات الخطط وطلبات الدفع واستدعاء المرضى ومتابعة العلاج.'));
  setText('#viewIdentityChange',lang==='en'?'Change task':'تغيير المهمة');
  setText('#clinicTopmostTitle',lang==='en'?'Keep the doctor display above other applications':'إظهار شاشة الطبيب فوق التطبيقات');
  setText('#clinicTopmostHelp',lang==='en'?'The floating display updates automatically with the clinic list.':'العرض العائم يتحدث تلقائيًا مع قائمة العيادة.');
  setText('#powerToysInstallTitle',lang==='en'?'Download PowerToys':'تنزيل PowerToys');
  setText('#powerToysInstallHelp',lang==='en'?'For the full screen: Screen mode, then Win + Ctrl + T':'للشاشة الكاملة: وضع الشاشة ثم Win + Ctrl + T');
  $('powerToysInstallLink')?.setAttribute('title',lang==='en'?'Download Microsoft PowerToys from Microsoft':'تنزيل Microsoft PowerToys من Microsoft');
  updateClinicTopmostButton();
  setText('#pageTitle',VIEW_MODE==='admin'?(lang==='en'?'Best Care Administration & Scheduling':'إدارة وتنسيق مواعيد عيادات أفضل عناية الاستشارية للأسنان'):(lang==='en'?'Best Care Doctor Workspace':'صفحة الطبيب — عيادات أفضل عناية الاستشارية للأسنان'));
  setText('#pageSubtitle',VIEW_MODE==='admin'?(lang==='en'?'Patient lists, scheduling, alerts, payments, and final plan approvals':'قوائم المرضى والمواعيد والتنبيهات وإجراءات الدفع واعتماد الخطط'):(lang==='en'?'Plan approvals, payment requests, and today’s clinical flow':'اعتمادات الخطط وطلبات الدفع ومتابعة مرضى اليوم'));
  setText('#doctorWorkspaceTitle',lang==='en'?'Doctor alerts':'تنبيهات الطبيب');
  setText('#doctorWorkspaceHelp',lang==='en'?'Alerts and pending approvals in one compact place.':'التنبيهات والاعتمادات المطلوبة في مكان واحد.');
  setText('#doctorFloatingPeekLabel',lang==='en'?'New alert':'تنبيه جديد');
  $('doctorFloatingAlertBtn').title=lang==='en'?'Doctor alerts and approvals':'تنبيهات واعتمادات الطبيب';
  $('doctorFloatingAlertClose').setAttribute('aria-label',lang==='en'?'Close':'إغلاق');
  $('doctorFloatingPeekClose').setAttribute('aria-label',lang==='en'?'Hide alert':'إخفاء التنبيه');
  setText('#presenceModalTitle',lang==='en'?'Devices online now':'الأجهزة المتصلة الآن');
  setText('#presenceModalHelp',lang==='en'?'The count updates automatically without affecting patient synchronization.':'يُحدّث العدد تلقائيًا دون التأثير على مزامنة المرضى.');
  setText('#presenceRefreshBtn',lang==='en'?'Refresh now':'تحديث الآن');
  setText('#presenceCloseBtn',lang==='en'?'Close':'إغلاق');
  renderPresence();
  setText('#doctorApprovalLabel',lang==='en'?'Need your approval':'تحتاج اعتمادك');
  setText('#doctorPaymentLabel',lang==='en'?'Payment requests sent':'طلبات دفع مرسلة');
  setText('#doctorSubmittedLabel',lang==='en'?'Plans with admin':'خطط لدى الإدارة');
  setText('#patientListTitle',VIEW_MODE==='clinic'?(lang==='en'?'Clinic patients and actions':'مرضى العيادة والإجراءات'):(lang==='en'?'Selected clinic patient list':'قائمة مرضى العيادة المحددة'));
  setText('#doctorListNote',lang==='en'?'Update patient status, then open the plan or post-treatment action directly from the row.':'حدّث حالة المريض، وافتح خطته أو إجراء ما بعد العلاج من صفه مباشرة.');
  $('datePicker').setAttribute('aria-label',lang==='en'?'Date':'التاريخ');
  $('timeline').setAttribute('aria-label',lang==='en'?'Patient timeline':'الخط الزمني للمرضى');
  setText('#patientIdentitySearchBtn strong',lang==='en'?'Patient record':'ملف المريض');
  setText('#patientIdentitySearchBtn small',lang==='en'?'Search · edit · track':'بحث · تعديل · متابعة');
  setText('#addBtn',tr('addPatient'));
  setText('#screenBtn',tr('screenMode'));
  setText('#installBtn',tr('installApp'));
  setText('#settingsBtn',tr('settings'));
  applyIosInstallLanguage();
  updateNotificationsButton();
  updateOutsideHoursNotificationsButton();
  updateSoundButton();
  setText('#importBtn',lang==='en'?'📥 Import CSV / Excel':'📥 استيراد CSV / Excel');
  setText('#exportBtn',tr('exportCsv'));
  setText('#changePasswordBtn',lang==='en'?'🔐 Change password':'🔐 تعديل كلمة المرور');
  renderChangePasswordCopy();
  setText('#syncTestBtn',tr('testSync'));
  setText('#clearBtn',tr('clearToday'));
  setText('#alertBtn strong',tr('alertTitle'));
  renderPwaUpdateCopy();
  setText('#pwaUpdateBtn',tr('updateNow'));
  setTexts('.stats .stat small',[tr('totalPatients'),tr('completed'),tr('inTreatment'),tr('remaining'),tr('cancelled'),tr('completionRate')]);
  setTexts('.timer-box small',[tr('originalTime'),tr('actualDuration')]);
  setText('.timer-box:not(.actual) .actual-hint',tr('originalHint'));
  setText('.upcoming-head h2',tr('upcomingPatients'));
  setText('.upcoming-head small',tr('upcomingHint'));
  setText('.quick-add-head p',tr('formIntro'));
  setTexts('.quick-add-grid label',[tr('firstName'),lang==='en'?'File number (or national ID)':'رقم الملف (أو الهوية)',lang==='en'?'Mobile (optional with national ID)':'الجوال (اختياري مع الهوية)',lang==='en'?'National ID — replaces file and mobile':'الهوية — بديل الملف والجوال',lang==='en'?'Relationship to phone owner':'صلة القرابة لصاحب الجوال',tr('appointmentDate'),tr('startTime'),tr('endTime'),tr('procedure'),tr('status')]);
  const relationships=lang==='en'?['Patient / unspecified','Father','Mother','Spouse','Sibling','Child','Guardian','Other relative']:['جوال المريض / غير محدد','الأب','الأم','الزوج / الزوجة','الأخ / الأخت','الابن / الابنة','ولي الأمر','قرابة أخرى'];
  Array.from($('fPhoneRelationship').options).forEach((option,index)=>{option.textContent=relationships[index]});
  setText('#fPhoneRelationship + small',lang==='en'?'A shared mobile never merges patient records.':'الجوال المشترك لا يدمج ملفات المرضى.');
  $('fName').placeholder=tr('namePlaceholder');
  $('fFile').placeholder=tr('filePlaceholder');
  $('fPhone').placeholder=lang==='en'?'05xxxxxxxx':'05xxxxxxxx';
  $('fNationalId').placeholder=lang==='en'?'10 digits':'10 أرقام';
  setText('#patientFormDirectorySearchTitle',lang==='en'?'Choose registered patient':'اختيار مريض مسجل');
  setText('#patientFormDirectorySearchHelp',lang==='en'?'Search by name or file':'بحث بالاسم أو الملف');
  setText('#newLabCaseShortcutLabel',lang==='en'?'New lab case':'حالة معمل جديدة');
  $('fProcedure').placeholder=tr('procedurePlaceholder');
  setText('#resetPatientBtn',tr('resetFields'));
  setText('#cancelEditBtn',tr('cancelEdit'));
  setText('.main-clean details:first-child > summary',VIEW_MODE==='clinic'?(lang==='en'?'Clinic patients and actions':'مرضى العيادة والإجراءات'):(lang==='en'?'Selected clinic patient list':'قائمة مرضى العيادة المحددة'));
  $('searchInput').placeholder=lang==='en'?'Search name, file, or mobile':'بحث بالاسم أو رقم الملف أو الجوال';
  setTexts('table thead th',['#',tr('name'),tr('fileNumber'),tr('start'),tr('end'),tr('procedure'),tr('status'),tr('action')]);
  setText('.notes-panel > summary',tr('todayNotes'));
  $('notes').placeholder=tr('notesPlaceholder');
  setText('#exitScreenBtn',tr('exitFullscreen'));
  setText('#patientIdentitySearchTitle',lang==='en'?'Patient record':'ملف المريض');
  setText('#patientIdentitySearchHelp',lang==='en'?'Search by name, file, mobile, or national ID, then view patient data and all related actions.':'ابحث بالاسم أو رقم الملف أو الجوال أو الهوية، ثم استعرض بيانات المريض وجميع إجراءاته.');
  setText('#patientIdentitySearchHint',lang==='en'?'Plans, payments, lab cases, and appointments stay linked to the patient identity.':'ترتبط الخطط والدفع وحالات المعمل والمواعيد بهوية المريض وتبقى متاحة عند عودته.');
  if($('patientIdentitySearchInput'))$('patientIdentitySearchInput').placeholder=lang==='en'?'Name, file, mobile, or national ID':'الاسم، رقم الملف، الجوال، أو الهوية';
  setText('#patientProfileBack',lang==='en'?'← Back to results':'← العودة للنتائج');
  setText('#patientProfileSyncState',lang==='en'?'Central patient record':'سجل المريض المركزي');
  setText('#patientProfileLoading',lang==='en'?'Loading patient record and actions…':'جارٍ تحميل ملف المريض وإجراءاته…');
  setText('.patient-profile-hero small',lang==='en'?'Patient record':'ملف المريض');
  setTexts('.patient-communication-counters article>div>small',[lang==='en'?'Plans sent via WhatsApp':'الخطط المرسلة عبر واتساب',lang==='en'?'Review requests sent':'طلبات التقييم المرسلة']);
  setLabelLead('.patient-communication-counters article:nth-child(1)>div>strong',lang==='en'?' times':' مرة');
  setLabelLead('.patient-communication-counters article:nth-child(2)>div>strong',lang==='en'?' times':' مرة');
  setLabelLead('#patientProfileForm>label:nth-child(1)',lang==='en'?'Patient name':'اسم المريض');
  setLabelLead('#patientProfileForm>label:nth-child(2)',lang==='en'?'File number (or national ID)':'رقم الملف (أو الهوية)');
  setLabelLead('#patientProfileForm>label:nth-child(3)',lang==='en'?'Mobile (optional with national ID)':'الجوال (اختياري مع الهوية)');
  setLabelLead('#patientProfileForm>label:nth-child(4)',lang==='en'?'National ID':'رقم الهوية');
  setLabelLead('#patientProfileForm>label.patient-profile-notes',lang==='en'?'Administration notes':'ملاحظات الإدارة');
  setLocalizedPlaceholder($('patientProfileNotesInput'),'Data correction or conflict notes','ملاحظات تصحيح البيانات أو التعارضات');
  setLabelLead('#patientProfileForm label.patient-profile-review-check',lang==='en'?'Notes reviewed and required action completed':'تمت مراجعة الملاحظات ومعالجة المطلوب');
  setText('#patientProfileForm .patient-profile-save small',lang==='en'?'Linked appointments, plans, prescriptions, and laboratory cases are updated together.':'يتم تحديث المواعيد والخطط والوصفات وحالات المعمل المرتبطة بالمريض.');
  document.querySelector('.patient-profile-summary')?.setAttribute('aria-label',lang==='en'?'Patient action summary':'ملخص إجراءات المريض');
  setTexts('.patient-profile-summary [data-profile-tab] span',[lang==='en'?'Appointments':'المواعيد',lang==='en'?'Plans':'الخطط',lang==='en'?'Prescriptions':'الوصفات',lang==='en'?'Payments':'الدفع',lang==='en'?'Laboratory':'المعمل',lang==='en'?'Communication':'التواصل']);
  setText('.patient-directory-import-note',lang==='en'?'The file number is the primary reference. A matching file corrects the full name and completes the same patient record without duplication. Blank values never replace valid data, and shared mobile numbers remain flagged for review.':'رقم الملف هو المرجع الأساسي: إذا كان موجودًا يُصحَّح الاسم الكامل وتُستكمل البيانات في السجل نفسه دون تكرار. لا تُستبدل قيمة صحيحة ببيان فارغ، والجوال المشترك يبقى معلّمًا للمراجعة.');
  applyPatientScheduleLanguage();
  renderPatientIdentitySearch();
  if($('patientProfileView')&&!$('patientProfileView').hidden)renderPatientProfile();
  setText('#alertModalTitle',tr('alertModalTitle'));
  setText('.alert-modal-head p',lang==='en'?'Write a short note and choose who receives it. All clinics is the default.':'اكتب ملاحظة مختصرة وحدد الجهة المستلمة؛ العام هو الخيار الافتراضي.');
  setText('#alertTargetTitle',lang==='en'?'Alert destination':'جهة التنبيه');
  setText('label[for="alertMessageInput"]',tr('alertMessage'));
  setText('#alertScopeAll + span',lang==='en'?'All clinics':'كل العيادات');
  setText('#alertScopeClinic + span',lang==='en'?'Specific clinic':'عيادة محددة');
  if(els.alertClinicPicker.childNodes[0])els.alertClinicPicker.childNodes[0].textContent=lang==='en'?'Choose clinic':'اختر العيادة';
  $('alertMessageInput').placeholder=tr('alertPlaceholder');
  setText('.alert-preview span:last-child',lang==='en'?'The alert appears immediately on the selected screens with a clear sound cue.':'يظهر التنبيه فورًا في الشاشات المحددة مع نغمة تنبيه واضحة.');
  setTexts('#alertModal .modal-actions button',[tr('close'),tr('clearAlert'),tr('publishAlert')]);
  if(!els.alertClinicPicker.hidden)populateAlertClinicOptions();
  updateAlertTargetUI();
  setText('#developerRights',tr('developerRights'));
  if($('patientFormSummary'))$('patientFormSummary').innerHTML=`<span>${lang==='en'?'➕ Add or edit a patient':'➕ إضافة أو تعديل مريض'}</span><small>${lang==='en'?'Tap to open the form':'اضغط لفتح النموذج'}</small>`;
  setText('#paymentModalTitle',lang==='en'?'Complete treatment and next actions':'اكتمال علاج المريض');
  if($('completionMoreSummary'))$('completionMoreSummary').textContent=lang==='en'?'More: treatment plan · prescription':'المزيد: خطة علاجية · وصفة';
  setText('#paymentChoiceTitle',lang==='en'?'Payment order':'يوجد أمر دفع');
  setText('#paymentChoiceHelp',lang==='en'?'Send the completed procedures to administration for collection.':'إرسال الإجراءات المنفذة إلى الإدارة للتحصيل.');
  setText('#noPaymentChoiceTitle',lang==='en'?'No payment required':'لا توجد دفعة مطلوبة');
  setText('#noPaymentChoiceHelp',lang==='en'?'Doctor confirmation that this visit needs no payment order or administration collection.':'تأكيد الطبيب أن الزيارة لا تحتاج أمر دفع أو تحصيلًا من الإدارة.');
  setText('#planDraftChoiceTitle',lang==='en'?'Treatment plan draft':'إنشاء مسودة خطة علاجية');
  setText('#planDraftChoiceHelp',lang==='en'?'Open the plan form, complete it, then approve it as the doctor.':'فتح نموذج الخطة وإكمالها ثم اعتمادها من الطبيب.');
  syncPlanNeededChoiceText();
  syncPaymentNoteText();
  setText('#prescriptionChoiceTitle',lang==='en'?'Prepare a prescription':'إعداد وصفة علاجية');
  setText('#prescriptionChoiceHelp',lang==='en'?'Choose the category, complete the clinician-authored fields, then send it to administration.':'اختر نوع العلاج، ثم يعتمد الطبيب الوصفة لتصل إلى مركز الوصفات بالإدارة.');
  setText('#labOrderChoiceTitle',lang==='en'?'🧪 Open the laboratory form after saving (optional)':'🧪 فتح نموذج المعمل بعد الحفظ (اختياري)');
  setText('#labOrderChoiceHelp',lang==='en'?'Tick to complete the prosthetic work with the laboratory; otherwise use the lab button on the patient row later.':'حدّده لإكمال التركيبة مع المعمل الآن، أو افتح المعمل لاحقًا من صف المريض.');
  setText('#completionLabTitle',lang==='en'?'Laboratory case linked to this patient':'حالة المعمل المرتبطة بالمريض');
  setText('#completionLabHelp',lang==='en'?'Update the delivery stage when completing the visit; administration and the laboratory will see it immediately.':'حدّث مرحلة التسليم عند إكمال الزيارة لتظهر مباشرة لدى الإدارة والمعمل.');
  $('completionFlowNote').innerHTML=lang==='en'?'<strong>Workflow:</strong> The doctor completes and approves the draft, then administration receives it to finish the process.':'<strong>المسار:</strong> يُكمل الطبيب المسودة ويعتمدها، ثم تستلمها الإدارة لاستكمال الإجراءات.';
  setText('#confirmCompletionBtn',lang==='en'?'Confirm completion and continue':'اعتماد إكمال العلاج والمتابعة');
  setText('#paymentItemsLabel',lang==='en'?'Payment order procedures':'إجراءات أمر الدفع');
  setText('#paymentCatalogSourceTitle',lang==='en'?'Central procedures and services list':'قائمة الإجراءات والخدمات المركزية');
  setText('#paymentCatalogSourceHelp',lang==='en'?'Managed from Settings; saved changes appear here automatically.':'تُدار من الإعدادات، ويظهر أي تعديل محفوظ هنا تلقائيًا.');
  setText('#paymentCatalogRefreshBtn',lang==='en'?'↻ Update list':'↻ تحديث القائمة');
  setText('#paymentOtherLabel',lang==='en'?'Other procedure':'إجراء آخر');
  setText('#paymentDiscountLabel',lang==='en'?'Discount (written note)':'الخصم (كتابة)');
  $('paymentOtherInput').placeholder=lang==='en'?'Write the other procedure':'اكتب الإجراء الآخر';
  $('paymentDiscountInput').placeholder=lang==='en'?'Example: 10% or SAR 100 discount':'مثال: خصم 10% أو خصم 100 ريال';
  translateTreatmentAndLabModals();
  renderPaymentProcedureOptions();
  setText('#reviewModalTitle',lang==='en'?'Request patient experience review':'طلب تقييم تجربة المريض');
  setText('#reviewPhoneLabel',lang==='en'?'Patient WhatsApp number (optional)':'رقم واتساب المريض (اختياري)');
  setText('#reviewMessageLabel',lang==='en'?'Message text':'نص الرسالة');
  setText('#reviewUrlLabel',lang==='en'?'Google review link':'رابط تقييم Google');
  setText('#reviewLinkHint',lang==='en'?'Opens the Best Care Dental Clinics profile on Google Maps.':'يفتح ملف عيادات أفضل عناية الاستشارية للأسنان على Google Maps.');
  setText('#reviewLinkPreview',lang==='en'?'Preview link':'معاينة الرابط');
  setTexts('#reviewModal .modal-actions button',[lang==='en'?'Cancel':'إلغاء',lang==='en'?'Copy message':'نسخ الرسالة',lang==='en'?'Send via WhatsApp':'إرسال عبر واتساب']);
  setText('#rootCanalAftercareModalTitle',lang==='en'?'Root-canal aftercare instructions':'تعليمات ما بعد علاج العصب');
  setText('#aftercareSourceNotice',lang==='en'?'Aftercare guidance from the treating dentist’s clinic.':'إرشادات العناية تصدر من عيادة الطبيب المعالج.');
  setText('#rootCanalAftercarePhoneLabel',lang==='en'?'Patient WhatsApp number':'رقم واتساب المريض');
  setText('#aftercareMedicationTitle',lang==='en'?'Clinician-selected analgesic recommendation':'توصية المسكنات التي يحددها الطبيب');
  setText('#aftercareMedicationHelp',lang==='en'?'Select the analgesic strength, frequency and duration. Nothing is selected automatically.':'اختر المسكن وتركيزه والتكرار والمدة. لا يتم تحديد أي علاج تلقائيًا.');
  setText('#aftercareGeneralAnalgesicsTitle',lang==='en'?'Optional pain-relief suggestion':'توصية اختيارية بالمسكنات');
  setText('#aftercareGeneralAnalgesicsHelp',lang==='en'?'Leave empty if no suggestion is selected. Frequency and duration are not included.':'اتركها فارغة إذا لم تُحدَّد توصية. لا تتضمن هذه الورقة التكرار أو المدة.');
  setText('#aftercareAdminIbuprofenLabel',lang==='en'?'Ibuprofen':'إيبوبروفين');
  setText('#aftercareAdminIbuprofenNone',lang==='en'?'No suggestion':'بدون توصية');
  setText('#aftercareAdminParacetamolLabel',lang==='en'?'Paracetamol 500 mg':'باراسيتامول 500 mg');
  setText('#rootCanalAftercareWhatsAppTitle',lang==='en'?'WhatsApp introduction':'مقدمة رسالة واتساب');
  setText('#rootCanalAftercareWhatsAppMessage',rootCanalAftercareShareMessage());
  setText('#copyRootCanalAftercareMessageBtn',lang==='en'?'Copy WhatsApp introduction':'نسخ مقدمة واتساب');
  setText('#rootCanalAftercareChoiceTitle',lang==='en'?'Add an analgesic recommendation with the instructions':'إضافة توصية مسكنات مع التعليمات');
  setText('#rootCanalAftercareChoiceHelp',lang==='en'?'Optional: after saving the payment order, choose the clinician recommendation. You can skip this.':'اختياري؛ بعد حفظ أمر الدفع تُفتح التعليمات لتحديد توصية الطبيب، ويمكن تخطيه.');
  setText('#aftercareAntibioticSeparate',lang==='en'?'Antibiotics are a separate clinician decision and, if needed, must be issued through the existing prescription workflow.':'المضاد الحيوي قرار منفصل للطبيب، ويصدر عند الحاجة عبر الوصفة العلاجية المستقلة؛ لا يُرفق تلقائيًا مع هذه التعليمات.');
  setText('#copyRootCanalAftercareBtn',lang==='en'?'Download PDF':'تنزيل ملف PDF');
  setText('#printRootCanalAftercareBtn',lang==='en'?'Open PDF to print':'فتح PDF للطباعة');
  setText('#sendRootCanalAftercareBtn',lang==='en'?'Share PDF file':'مشاركة ملف PDF');
  setText('#rootCanalAftercareWhatsAppFallback',lang==='en'?'Open WhatsApp to attach PDF':'فتح واتساب لإرفاق PDF');
  setText('#confirmRootCanalAftercareSentBtn',lang==='en'?'Confirm instructions sent':'تأكيد إرسال التعليمات');
  setText('#issueNewRootCanalAftercareBtn',lang==='en'?'Issue new instructions':'إصدار تعليمات جديدة');
  rebuildStatusSelect($('fStatus'));
  rebuildStatusSelect($('filterStatus'),true);
  $('langBtn').textContent=lang==='en'?'العربية':'English';
  if(sync.error)setBadge('error',lang==='en'?'Connection failed — retrying':'فشل الاتصال — ستتم إعادة المحاولة',sync.error);
  else if(sync.pushing||sync.dirty)setBadge('saving',lang==='en'?'Saving automatically…':'جارٍ الحفظ تلقائيًا…');
  else if(sync.ready)setIdleSyncBadge(`revision ${sync.revision}`);
  else setBadge('connecting',lang==='en'?'Connecting automatically…':'جارٍ الاتصال تلقائيًا…');
  if(editingId){
    $('patientFormTitle').textContent=tr('editPatient');
    $('patientFormMode').textContent=tr('editing');
    $('savePatientBtn').textContent=tr('saveChanges');
  }else if($('patientFormTitle')){
    $('patientFormTitle').textContent=tr('addNewPatient');
    $('patientFormMode').textContent=tr('add');
    $('savePatientBtn').textContent=tr('saveAdd');
  }
  updatePatientFormReadiness();
  renderAlertUI();
  renderClinicSwitcher();
  render();
  renderAppointmentRequests();
  translateStaticArabicDom();
  updateClock();
}
function toggleLang(){lang=lang==='ar'?'en':'ar';localStorage.setItem('bestcare_lang',lang);applyLang()}
const APPOINTMENT_SERVICE_LABELS={examination:'فحص وتشخيص',pain:'ألم أو حالة عاجلة',restorative:'حشوات وعلاج تحفظي',root_canal:'علاج عصب',prosthodontics:'تركيبات وعدسات',implants:'زراعة أسنان',cosmetic:'تجميل الأسنان والابتسامة',cleaning:'تنظيف الأسنان',consultation:'استشارة',continue_plan:'إكمال خطة علاجية سابقة',other:'خدمة أخرى'};
const APPOINTMENT_STATUS_LABELS={new:'طلب جديد',contacted:'تم التواصل',no_answer:'لم يرد',booked:'تم الحجز',closed:'مغلق'};
const APPOINTMENT_SERVICE_LABELS_EN={examination:'Examination and diagnosis',pain:'Urgent pain or case',restorative:'Restorative care',root_canal:'Root canal treatment',prosthodontics:'Crowns and veneers',implants:'Dental implants',cosmetic:'Cosmetic dentistry and smile design',cleaning:'Dental cleaning',consultation:'Consultation',continue_plan:'Continue a previous treatment plan',other:'Other service'};
const APPOINTMENT_STATUS_LABELS_EN={new:'New request',contacted:'Contacted',no_answer:'No answer',booked:'Booked',closed:'Closed'};
function appointmentServiceLabel(item){const key=item?.service||'other';return lang==='en'?(key==='other'?(item.serviceOther||APPOINTMENT_SERVICE_LABELS_EN.other):(APPOINTMENT_SERVICE_LABELS_EN[key]||APPOINTMENT_SERVICE_LABELS_EN.other)):(key==='other'?(item.serviceOther||APPOINTMENT_SERVICE_LABELS.other):(APPOINTMENT_SERVICE_LABELS[key]||APPOINTMENT_SERVICE_LABELS.other))}
function appointmentStatusLabel(status){return (lang==='en'?APPOINTMENT_STATUS_LABELS_EN:APPOINTMENT_STATUS_LABELS)[status]|| (lang==='en'?'Update':'تحديث')}
function appointmentStatusEntries(){return Object.entries(lang==='en'?APPOINTMENT_STATUS_LABELS_EN:APPOINTMENT_STATUS_LABELS)}
function appointmentRequestCadence(){
  const parts=new Intl.DateTimeFormat('en',{timeZone:'Asia/Riyadh',weekday:'short',hour:'2-digit',hourCycle:'h23'}).formatToParts(new Date());
  const read=type=>parts.find(part=>part.type===type)?.value||'';
  const hour=Number(read('hour')),working=read('weekday')!=='Fri'&&hour>=14&&hour<23;
  return working?(document.hidden?10*60*1000:3*60*1000):(document.hidden?30*60*1000:15*60*1000);
}
function appointmentRequestLink(){return `${location.origin}/book`}
function renderAppointmentRequests(){
  const center=$('appointmentRequestCenter');if(!center)return;
  center.hidden=VIEW_MODE!=='admin'||authUser?.role!=='admin';
  if(center.hidden)return;
  const openItems=appointmentRequests.items.filter(item=>item.status==='new');
  center.classList.toggle('has-new',openItems.length>0);
  center.classList.toggle('is-clear',openItems.length===0);
  $('appointmentRequestCount').textContent=String(openItems.length);
  $('appointmentRequestButton').title=lang==='en'
    ?(openItems.length?`${openItems.length} new appointment request${openItems.length===1?'':'s'}`:'Appointment requests')
    :(openItems.length?`${openItems.length} طلب موعد جديد`:'طلبات المواعيد');
  $('appointmentRequestButton').setAttribute('aria-label',lang==='en'
    ?(openItems.length?`Appointment requests: ${openItems.length} new`:'Appointment requests: no new requests')
    :(openItems.length?`طلبات المواعيد: ${openItems.length} طلب جديد`:'طلبات المواعيد: لا توجد طلبات جديدة'));
  const requestState=$('appointmentRequestState');
  if(requestState)requestState.textContent=lang==='en'
    ?(openItems.length?(openItems.length===1?'new request':'new requests'):'no new requests')
    :(openItems.length?(openItems.length===1?'طلب جديد':'طلبات جديدة'):'لا طلبات جديدة');
  $('appointmentRequestList').innerHTML=appointmentRequests.items.length?appointmentRequests.items.map(item=>{
    const service=appointmentServiceLabel(item);
    const created=item.createdAt?new Date(item.createdAt).toLocaleString(lang==='en'?'en-GB':'ar-SA',{timeZone:'Asia/Riyadh',dateStyle:'short',timeStyle:'short'}):'—';
    const source=item.source==='doctor_earliest'?(lang==='en'?'Urgent doctor request ⚡':'طلب عاجل من الطبيب ⚡'):item.source==='dr-yahyahadi'?(lang==='en'?'Personal website':'الموقع الشخصي'):(lang==='en'?'Direct link':'الرابط المباشر');
    const history=Array.isArray(item.history)?item.history:[],latest=history.at(-1);
    const lastAction=latest?`${appointmentStatusLabel(latest.status)} · ${latest.by|| (lang==='en'?'System':'النظام')}${latest.note?` · ${latest.note}`:''}`:(lang==='en'?'Awaiting first action':'بانتظار أول إجراء');
    const identityLabel=lang==='en'?'ID':'هوية',lastActionLabel=lang==='en'?'Last action':'آخر إجراء',statusAria=lang==='en'?'Appointment request status':'حالة طلب';
    const reference=item.phone||item.file||item.identity||'—';
    return `<article class="appointment-request-item ${item.status==='new'?'is-new':''} ${item.source==='doctor_earliest'?'is-earliest':''}" data-appointment-request="${escapeHtml(item.id)}"><div><strong><a href="./appointment-requests.html?focus=${encodeURIComponent(item.id)}">${escapeHtml(item.name)} · ${escapeHtml(reference)}</a></strong><small>${item.file?`${lang==='en'?'File':'ملف'} ${escapeHtml(item.file)} · `:''}${identityLabel} ${escapeHtml(item.identity||'—')} · ${escapeHtml(service)}</small><small>${escapeHtml(created)} · ${source}${item.doctorName?` · ${escapeHtml(item.doctorName)}`:''}${item.note?` · ${escapeHtml(item.note)}`:''}</small><small class="last-action">${lastActionLabel}: ${escapeHtml(lastAction)}</small></div><select data-appointment-request-status="${escapeHtml(item.id)}" aria-label="${statusAria} ${escapeHtml(item.name)}">${appointmentStatusEntries().map(([value,label])=>`<option value="${value}" ${item.status===value?'selected':''}>${label}</option>`).join('')}</select></article>`;
  }).join(''):`<p class="appointment-request-empty">${lang==='en'?'No appointment requests recorded.':'لا توجد طلبات مواعيد مسجلة.'}</p>`;
  renderOperationsCenter();updateTreatmentPlanCenterTrigger();updateAdminInterventionBadge();renderNeedAppointment();yahyaAssistantReminderBadge();
  window.dispatchEvent(new CustomEvent('bestcare:alerts'));
}
// طلب د. يحيى 2026-12-31: قائمة «يحتاج موعد» في شاشة الإدارة — تتغذى من رابط الحجز وطلبات الطبيب العاجلة (المخزن والحالات القائمة نفسها)،
// وتتناقص كلما أُضيف مريض للمواعيد. لا استطلاع جديد ولا مخزن جديد؛ الإضافة عبر مسودة «إضافة المواعيد» القائمة التي تعلّم الطلب «تم الحجز» بعد الحفظ.
/* 2026-12-31 (ملاحظة المالك: القائمة المفتوحة تسبب زحمة بصرية): البطاقة تبدأ مطوية كشريط واحد بالعدد والملخص، وتُفتح بالضغط. */
const needAppointmentUi={tab:'all',expanded:false,open:false};
function needAppointmentItems(){
  const open=(appointmentRequests.items||[]).filter(item=>['new','contacted','no_answer'].includes(item.status));
  const misses=item=>(Array.isArray(item.history)?item.history:[]).filter(entry=>entry.status==='no_answer').length;
  /* الأولوية: عاجل من الطبيب ← نشّطه المريض ← الباقي بالأقدم؛ ومن لم يرد ثلاث مرات ينزل لآخر القائمة ولا يُحذف */
  const rank=item=>misses(item)>=3?3:item.source==='doctor_earliest'?0:(Number(item.reactivatedAt||0)>0&&item.status==='new')?1:2;
  return open.map(item=>({item,misses:misses(item),rank:rank(item)})).sort((a,b)=>a.rank-b.rank||Number(a.item.createdAt||0)-Number(b.item.createdAt||0));
}
function needAppointmentAge(at){
  const en=lang==='en',minutes=Math.max(0,Math.floor((Date.now()-Number(at||0))/60000));
  if(!at)return{text:'',old:false};
  if(minutes<60)return{text:en?'just now':'الآن',old:false};
  const hours=Math.floor(minutes/60);if(hours<24)return{text:en?`${hours} h ago`:`منذ ${hours} س`,old:false};
  const days=Math.floor(hours/24);return{text:en?`${days} d ago`:(days===1?'منذ يوم':days===2?'منذ يومين':`منذ ${days} أيام`),old:days>=2};
}
function needAppointmentAdd(id){
  const item=(appointmentRequests.items||[]).find(entry=>entry.id===id);if(!item)return false;
  const preferred=String(item.preferredDate||''),date=/^\d{4}-\d{2}-\d{2}$/.test(preferred)&&preferred>=today()?preferred:'';
  const clinicId=String(item.clinicId||ACTIVE_CLINIC_ID||'clinic-1');
  try{sessionStorage.setItem('bestcare_appointment_entry_draft_v1',JSON.stringify({date,clinicId,at:Date.now(),patient:{name:item.name||'',phone:item.phone||'',nationalId:item.identity||'',file:item.file||''},request:{id:item.id,service:appointmentServiceLabel(item),preferred:preferred,note:item.note||''}}))}catch{return false}
  location.href=`./appointment-entry.html?clinic=${encodeURIComponent(clinicId)}${date?`&date=${encodeURIComponent(date)}`:''}`;return true;
}
function renderNeedAppointment(){
  if(VIEW_MODE!=='admin'||authUser?.role!=='admin')return;
  let card=$('needAppointmentCard');
  if(!card){
    const anchor=$('v2Root');if(!anchor){clearTimeout(needAppointmentUi.retry);needAppointmentUi.retry=setTimeout(renderNeedAppointment,1500);return}
    card=document.createElement('section');card.id='needAppointmentCard';card.className='need-appt hide-screen';card.hidden=true;
    anchor.insertAdjacentElement('beforebegin',card);
    card.addEventListener('click',event=>{
      if(event.target.closest('[data-need-toggle]')){needAppointmentUi.open=!needAppointmentUi.open;renderNeedAppointment();return}
      const tab=event.target.closest('[data-need-tab]');if(tab){needAppointmentUi.tab=tab.dataset.needTab;renderNeedAppointment();return}
      if(event.target.closest('[data-need-more]')){needAppointmentUi.expanded=!needAppointmentUi.expanded;renderNeedAppointment();return}
      const add=event.target.closest('[data-need-add]');if(add){needAppointmentAdd(add.dataset.needAdd);return}
      const mark=event.target.closest('[data-need-status]');if(mark&&!mark.disabled){card.querySelectorAll(`[data-need-id="${CSS.escape(mark.dataset.needId)}"]`).forEach(button=>{button.disabled=true});updateAppointmentRequestStatus(mark.dataset.needId,mark.dataset.needStatus,mark)}
    });
  }
  const en=lang==='en',all=needAppointmentItems(),doctor=all.filter(entry=>entry.item.source==='doctor_earliest'),link=all.filter(entry=>entry.item.source!=='doctor_earliest');
  card.hidden=!all.length;if(!all.length){card.innerHTML='';return}
  if(!['all','doctor','link'].includes(needAppointmentUi.tab)||(needAppointmentUi.tab==='doctor'&&!doctor.length)||(needAppointmentUi.tab==='link'&&!link.length))needAppointmentUi.tab='all';
  const shown=needAppointmentUi.tab==='doctor'?doctor:needAppointmentUi.tab==='link'?link:all,LIMIT=4,visible=needAppointmentUi.expanded?shown:shown.slice(0,LIMIT);
  const time=at=>at?new Date(at).toLocaleString(en?'en-GB':'ar-SA-u-nu-latn',{timeZone:'Asia/Riyadh',day:'numeric',month:'short',hour:'numeric',minute:'2-digit',hour12:true}):'';
  const tabButton=(key,label,count)=>`<button type="button" class="need-appt-tab${needAppointmentUi.tab===key?' is-on':''}" data-need-tab="${key}" aria-pressed="${needAppointmentUi.tab===key}">${label} ${count}</button>`;
  const rows=visible.map(({item,misses})=>{
    const urgent=item.source==='doctor_earliest',age=needAppointmentAge(item.createdAt),history=Array.isArray(item.history)?item.history:[],last=history.filter(entry=>['contacted','no_answer'].includes(entry.status)).at(-1);
    const note=item.status==='no_answer'?`☎ ${en?(misses>1?`No answer ${misses} times`:'No answer'):(misses===2?'لم يرد مرتين':misses>2?`لم يرد ${misses} مرات`:'لم يرد')}${last?.at?` · ${en?'last':'آخرها'} ${time(last.at)}`:''}`:item.status==='contacted'?`✓ ${en?'Contacted':'تم التواصل'}${last?.at?` ${time(last.at)}`:''} · ${en?'awaiting a slot':'بانتظار تحديد الموعد'}`:'';
    const meta=[appointmentServiceLabel(item),/^\d{4}-\d{2}-\d{2}$/.test(item.preferredDate||'')?`${en?'prefers':'يفضّل'} ${new Date(`${item.preferredDate}T12:00:00`).toLocaleDateString(en?'en-GB':'ar-SA-u-nu-latn-ca-gregory',{weekday:'long',day:'numeric',month:'short'})}`:''].filter(Boolean).join(' · ');
    return `<article class="need-appt-row${urgent?' is-urgent':''}" data-need-row="${escapeHtml(item.id)}"><div class="need-appt-top"><a class="need-appt-name" href="./appointment-requests.html?focus=${encodeURIComponent(item.id)}">${escapeHtml(item.name||'—')}</a><span class="need-appt-tag ${urgent?'is-doctor':'is-link'}">${urgent?(en?'⚡ Urgent from the doctor':'⚡ عاجل من الطبيب'):(en?'🔗 Booking link':'🔗 من رابط الحجز')}</span>${Number(item.reactivatedAt||0)>0&&item.status==='new'?`<span class="need-appt-tag is-react">${en?'🔔 Reactivated':'🔔 نشّط طلبه'}</span>`:''}</div><p class="need-appt-meta">${escapeHtml(meta)}${age.text?` · <span class="${age.old?'is-old':''}">${age.text}</span>`:''}</p><div class="need-appt-actions"><button type="button" class="need-appt-add" data-need-add="${escapeHtml(item.id)}">＋ ${en?'Add to appointments':'إضافة للمواعيد'}</button><button type="button" class="need-appt-ok" data-need-id="${escapeHtml(item.id)}" data-need-status="contacted"${item.status==='contacted'?' disabled':''}>✓ ${en?'Contacted':'تم التواصل'}</button><button type="button" class="need-appt-no" data-need-id="${escapeHtml(item.id)}" data-need-status="no_answer">☎ ${en?'No answer':'لم يرد'}</button></div>${note?`<p class="need-appt-note is-${item.status==='contacted'?'ok':'no'}">${escapeHtml(note)}</p>`:''}</article>`;
  }).join('');
  const open=needAppointmentUi.open,oldest=all.reduce((min,entry)=>Math.min(min,Number(entry.item.createdAt||0)||min),Date.now()),oldestAge=needAppointmentAge(oldest).text;
  const summary=[doctor.length?(en?`⚡ ${doctor.length} urgent`:`⚡ ${doctor.length} عاجل من الطبيب`):'',oldestAge?(en?`oldest ${oldestAge}`:`أقدمها ${oldestAge}`):''].filter(Boolean).join(' · ');
  card.classList.toggle('is-closed',!open);card.classList.toggle('has-urgent',doctor.length>0);
  card.innerHTML=`<button type="button" class="need-appt-head" data-need-toggle aria-expanded="${open}"><span class="need-appt-count" aria-hidden="true">${all.length}</span><span class="need-appt-title"><b>${en?'Needs an appointment':'يحتاج موعد'}</b><small>${open?(en?'Urgent and oldest first · leaves the list once booked':'العاجل والأقدم أولًا · يخرج من القائمة عند الحجز'):escapeHtml(summary)}</small></span><span class="need-appt-chev" aria-hidden="true">${open?(en?'Hide ▴':'إخفاء ▴'):(en?'Show ▾':'عرض ▾')}</span></button>${open?`${doctor.length&&link.length?`<div class="need-appt-tabs" role="group" aria-label="${en?'Source':'المصدر'}">${tabButton('all',en?'All':'الكل',all.length)}${tabButton('doctor',en?'⚡ Doctor':'⚡ عاجل من الطبيب',doctor.length)}${tabButton('link',en?'🔗 Link':'🔗 من رابط الحجز',link.length)}</div>`:''}${rows}${shown.length>LIMIT?`<button type="button" class="need-appt-more" data-need-more>${needAppointmentUi.expanded?(en?'Show less ▴':'عرض أقل ▴'):(en?`Show all ${shown.length} ▾`:`عرض الكل (${shown.length}) ▾`)}</button>`:''}`:''}`;
  card.setAttribute('aria-label',en?`Needs an appointment: ${all.length}`:`يحتاج موعد: ${all.length}`);
}
async function refreshAppointmentRequests({notify=true}={}){
  if(VIEW_MODE!=='admin'||authUser?.role!=='admin'||appointmentRequests.busy)return;
  appointmentRequests.busy=true;
  try{
    const response=await request('/api/appointment-requests?limit=100');
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||'تعذر تحميل طلبات المواعيد');
    const items=Array.isArray(data.requests)?data.requests:[];
    const newestAt=Math.max(0,...items.filter(item=>item.status==='new').map(item=>Number(item.createdAt||0)));
    const isNew=appointmentRequests.lastNewestAt>0&&newestAt>appointmentRequests.lastNewestAt;
    appointmentRequests.items=items;
    if(newestAt>appointmentRequests.lastNewestAt){
      appointmentRequests.lastNewestAt=newestAt;
      sessionStorage.setItem('bestcare_appointment_request_seen_at',String(newestAt));
    }
    renderAppointmentRequests();
    $('appointmentRequestError').hidden=true;
    if(isNew&&notify){
      if(automatedAlertsAllowed()){prepareAudio();playAlertSound('urgent')}
      $('appointmentRequestPeek').hidden=false;
      clearTimeout(appointmentRequests.peekTimer);
      appointmentRequests.peekTimer=setTimeout(()=>$('appointmentRequestPeek').hidden=true,5*60*1000);
      toast('طلب موعد جديد','وصل طلب من رابط حجز المواعيد ويحتاج تواصل الإدارة.');
    }
  }catch(error){
    $('appointmentRequestError').textContent='تعذر تحديث طلبات المواعيد الآن؛ ستتم إعادة المحاولة تلقائيًا.';
    $('appointmentRequestError').hidden=false;
  }finally{appointmentRequests.busy=false}
}
function scheduleAppointmentRequests(){
  clearTimeout(appointmentRequests.timer);
  if(!appointmentRequests.started)return;
  appointmentRequests.timer=setTimeout(async()=>{await refreshAppointmentRequests();scheduleAppointmentRequests()},pulseDelay(appointmentRequestCadence()));
}
function startAppointmentRequests(){
  if(appointmentRequests.started)return;
  appointmentRequests.started=true;
  $('appointmentRequestCenter').hidden=false;
  refreshAppointmentRequests({notify:false}).finally(scheduleAppointmentRequests);
}
function stopAppointmentRequests(){
  appointmentRequests.started=false;
  clearTimeout(appointmentRequests.timer);
  clearTimeout(appointmentRequests.peekTimer);
  appointmentRequests.timer=null;
  if($('appointmentRequestCenter'))$('appointmentRequestCenter').hidden=true;
}
async function updateAppointmentRequestStatus(id,status,select){
  select.disabled=true;
  try{
    const response=await request('/api/appointment-requests',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({id,status})});
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||'تعذر تحديث الطلب');
    const index=appointmentRequests.items.findIndex(item=>item.id===id);
    if(index>=0)appointmentRequests.items[index]=data.request;
    appointmentRequestChannel?.postMessage({type:'updated',id});
    renderAppointmentRequests();renderOperationsCenter();renderAdminPatientHub();updateTreatmentPlanCenterTrigger();
  }catch(error){toast('تعذر تحديث طلب الموعد','تحقق من الاتصال وأعد المحاولة.');renderAppointmentRequests()}
}
function updateClock(){
  const now=new Date();
  $('clock').textContent=now.toLocaleTimeString(lang==='en'?'en-GB':'ar-SA');
  $('dateText').textContent=now.toLocaleDateString(
    lang==='en'?'en-GB':'ar-SA',
    {weekday:'long',year:'numeric',month:'long',day:'numeric'}
  );
  if(VIEW_MODE==='admin'&&authReady){
    const queueClock=adminQueueEngine()?.riyadhClock?.(now.getTime());
    const minuteKey=queueClock?`${selectedDate}|${queueClock.date}|${queueClock.minutes}`:'';
    const queueControlActive=document.activeElement?.matches?.('.status-select,.plan-status-select,.lab-status-inline-select');
    if(minuteKey&&minuteKey!==adminQueueMinuteKey&&!queueControlActive){
      adminQueueMinuteKey=minuteKey;
      renderTable();
      if(adminPatientHub.records.length)renderAdminPatientHub();
    }
  }
  renderLive(false);
}
installRootCanalAftercareUI();
$('addBtn').addEventListener('click',()=>openPatient());
$('patientFormDirectorySearchBtn')?.addEventListener('click',openPatientIdentitySearch);
$('patientIdentitySearchBtn').addEventListener('click',openPatientIdentitySearch);
$('savePatientBtn').addEventListener('click',savePatient);
$('resetPatientBtn').addEventListener('click',()=>{if(quickAddMode){openQuickAddPatient();return}resetPatientForm(true)});
$('cancelEditBtn').addEventListener('click',()=>resetPatientForm(false));
$('patientFormCard').addEventListener('keydown',event=>{if(event.key==='Enter'&&event.target.tagName!=='SELECT'){event.preventDefault();savePatient()}});
[$('fName'),$('fFile'),$('fPhone'),$('fNationalId')].forEach(input=>input?.addEventListener('input',updatePatientFormReadiness));
['fName','fFile','fPhone','fNationalId'].forEach(id=>$(id)?.addEventListener('blur',()=>{tidyPatientFormField(id);if(id==='fFile'||id==='fNationalId')autofillPatientFromRecord()}));
$('patientIdentitySearchInput').addEventListener('input',()=>{patientIdentityDisplayLimit=120;renderPatientIdentitySearch();schedulePatientIdentityRemoteSearch()});
$('patientDirectoryReviewFilter')?.addEventListener('click',()=>{patientDirectoryReviewOnly=!patientDirectoryReviewOnly;patientIdentityDisplayLimit=120;renderPatientIdentitySearch()});
$('patientIdentitySearchResults').addEventListener('click',event=>{
  if(event.target.closest('[data-identity-more]')){patientIdentityDisplayLimit+=120;renderPatientIdentitySearch();return}
  const scheduleButton=event.target.closest('[data-identity-schedule]');
  if(scheduleButton){openPatientSchedule(patientScheduleRecordFromButton(scheduleButton));return}
  const button=event.target.closest('[data-identity-open]');
  if(button)openPatientIdentityResult(button);
});
$('patientProfileBack').addEventListener('click',()=>{showPatientIdentitySearchView();renderPatientIdentitySearch();setTimeout(()=>$('patientIdentitySearchInput')?.focus(),50)});
$('patientProfileScheduleBtn')?.addEventListener('click',()=>openPatientSchedule(patientProfileState.profile?.patient||{}));
$('patientScheduleConfirm')?.addEventListener('click',confirmPatientSchedule);
$('patientProfileForm').addEventListener('submit',savePatientProfile);
document.querySelector('.patient-profile-summary').addEventListener('click',event=>{const button=event.target.closest('[data-profile-tab]');if(!button)return;patientProfileState.tab=button.dataset.profileTab;renderPatientProfileTimeline()});
$('patientProfileTimeline').addEventListener('click',event=>{const button=event.target.closest('[data-profile-open-plan]');if(button)openPatientProfilePlan(button.dataset.profileOpenPlan)});
$('patientDirectoryImportShortcutBtn')?.addEventListener('click',openPatientDirectoryImportPicker);
$('patientDirectoryImportBtn')?.addEventListener('click',openPatientDirectoryImportPicker);
$('patientNameSmartCorrectionBtn')?.addEventListener('click',runSmartPatientNameCorrection);
$('patientDirectoryFileInput')?.addEventListener('change',event=>event.target.files[0]&&preparePatientDirectoryImport(event.target.files[0]));
$('patientDirectoryAddBtn').addEventListener('click',openPatientDirectoryAddPanel);
$('patientDirectoryAddCancel').addEventListener('click',()=>{$('patientDirectoryAddPanel').hidden=true});
$('patientDirectoryAddForm').addEventListener('submit',savePatientDirectorySingle);
$('patientDirectoryImportCancel').addEventListener('click',()=>{patientDirectoryImportDraft={fileName:'',rows:[],validRows:[],invalidRows:[]};$('patientDirectoryImportPanel').hidden=true});
$('patientDirectoryImportSave').addEventListener('click',savePatientDirectoryImport);
applyTheme(currentTheme);
$('themeToggleBtn').addEventListener('click',()=>applyTheme(currentTheme==='dark'?'light':'dark',{save:true}));
$('adminLayoutModeBtn')?.addEventListener('click',event=>{
  event.stopPropagation();setSettingsMenuOpen(false);
  const next=adminLayoutMode==='modern'?'classic':'modern';applyAdminLayout(next,{save:true});
  toast(next==='modern'?(lang==='en'?'Modern interface':'الواجهة الحديثة'):(lang==='en'?'Classic interface':'الواجهة الكلاسيكية'),next==='modern'?(lang==='en'?'The organized administration workspace is now active.':'تم تفعيل مساحة الإدارة المنظمة مع بقاء التصميم الكلاسيكي متاحًا.'):(lang==='en'?'The familiar administration layout is now active.':'تمت العودة إلى تصميم الإدارة المعتاد.'));
});
$('modernSidebarCollapseBtn')?.addEventListener('click',event=>{event.stopPropagation();applyModernSidebarCollapsed(!modernSidebarCollapsed,{save:true})});
[$('modernAdminSidebar'),$('modernAdminOverview')].filter(Boolean).forEach(container=>container.addEventListener('click',event=>{const button=event.target.closest('[data-modern-action]');if(!button)return;if(button.dataset.modernAction==='settings')event.stopPropagation();handleModernAdminAction(button.dataset.modernAction)}));
function setSettingsMenuOpen(open){
  const isOpen=Boolean(open);
  els.settingsMenu.classList.toggle('open',isOpen);
  els.settingsBtn.setAttribute('aria-expanded',String(isOpen));
}
els.settingsBtn.setAttribute('aria-haspopup','menu');
els.settingsBtn.setAttribute('aria-expanded','false');
$('settingsBtn').addEventListener('click',event=>{event.stopPropagation();setSettingsMenuOpen(!els.settingsMenu.classList.contains('open'))});
document.addEventListener('click',()=>setSettingsMenuOpen(false));
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&els.settingsMenu.classList.contains('open')){setSettingsMenuOpen(false);els.settingsBtn.focus()}});
$('importBtn').addEventListener('click',()=>els.csvInput.click());
els.csvInput.addEventListener('change',event=>event.target.files[0]&&importPatientFile(event.target.files[0]));
$('exportBtn').addEventListener('click',exportCsv);
$('notificationsBtn').addEventListener('click',toggleSystemNotifications);
mountTestNotificationsButton();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)keepPushSubscriptionAlive()});
window.addEventListener('online',()=>keepPushSubscriptionAlive());
$('outsideHoursNotificationsBtn').addEventListener('click',toggleOutsideHoursNotifications);
$('soundAlertsBtn').addEventListener('click',toggleSoundAlerts);
document.addEventListener('pointerdown',()=>{if(soundAlertsEnabled())prepareAudio()},{once:true,passive:true});
document.addEventListener('keydown',()=>{if(soundAlertsEnabled())prepareAudio()},{once:true});
$('treatmentCatalogBtn').addEventListener('click',openTreatmentCatalog);
$('labCasesBtn').addEventListener('click',()=>{setSettingsMenuOpen(false);openLabCasesPage()});
$('appointmentEntryPageBtn')?.addEventListener('click',()=>{setSettingsMenuOpen(false);openAppointmentEntryPage()});
$('appointmentEntryTopLink')?.addEventListener('click',event=>{event.preventDefault();openAppointmentEntryPage()});
$('appointmentRequestsPageBtn').addEventListener('click',()=>{setSettingsMenuOpen(false);location.href='./appointment-requests.html'});
$('floatingLabBtn').addEventListener('click',()=>openLabCasesPage());
$('clinicsBtn').addEventListener('click',openClinicDirectory);
$('addClinicSlotBtn').addEventListener('click',addClinicSlot);
$('saveClinicsBtn').addEventListener('click',saveClinicDirectory);
$('clinicDirectoryList').addEventListener('click',event=>{
  const button=event.target.closest('[data-hide-clinic]');if(!button)return;
  collectClinicDirectoryEditor();
  const clinic=clinicDirectory.find(item=>item.id===button.dataset.hideClinic);
  if(!clinic||clinic.id==='clinic-1'||clinic.id===ACTIVE_CLINIC_ID)return;
  if(!confirm(`إخفاء ${clinic.name}؟ ستبقى بياناتها محفوظة ويمكن إظهارها لاحقًا.`))return;
  clinic.active=false;
  renderClinicDirectoryEditor();
});
$('clinicSwitcher').addEventListener('change',event=>switchClinic(event.target.value));
$('addCatalogItemBtn').addEventListener('click',()=>{collectTreatmentCatalog();treatmentCatalog.push({id:`custom-${Date.now()}`,name:'',beforePrice:'',afterPrice:''});renderTreatmentCatalog();$('treatmentCatalogList').lastElementChild?.querySelector('[data-catalog-name]')?.focus()});
$('treatmentCatalogList').addEventListener('click',event=>{const button=event.target.closest('[data-catalog-delete]');if(!button)return;collectTreatmentCatalog();treatmentCatalog.splice(Number(button.dataset.catalogDelete),1);renderTreatmentCatalog()});
$('saveTreatmentCatalogBtn').addEventListener('click',saveTreatmentCatalog);
$('paymentCatalogRefreshBtn').addEventListener('click',()=>updatePaymentCatalogFromSettings({notify:true}));
$('syncTestBtn').addEventListener('click',syncTest);
$('logoutBtn').addEventListener('click',logoutApp);mountLogoutAllButton();mountWaitingDisplayButton();
$('clearBtn').addEventListener('click',()=>{if(confirm('مسح قائمة اليوم بالكامل؟'))mutate(()=>{sync.deletedPatientIds=mergeDeletedPatientIds(sync.deletedPatientIds,patients.map(patient=>patient.id));patients=[];notes='';updateAlert={active:false,message:'',updatedAt:0,kind:''};els.notes.value=''})});
$('alertBtn').addEventListener('click',openAlertComposer);
$('sendAlertBtn').addEventListener('click',publishAlert);
$('clearAlertBtn').addEventListener('click',clearAlert);
$('alertRowDismissBtn').addEventListener('click',dismissCurrentAlert);
$('alertMessageInput').addEventListener('keydown',event=>{if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();publishAlert()}});
document.querySelectorAll('input[name="alertScope"]').forEach(input=>input.addEventListener('change',updateAlertTargetUI));
els.alertTargetClinic.addEventListener('change',updateAlertTargetUI);
$('langBtn').addEventListener('click',toggleLang);
$('screenBtn').addEventListener('click',enterScreen);
$('exitScreenBtn').addEventListener('click',exitScreen);
$('installBtn').addEventListener('click',installApp);
$('clinicAlwaysOnTopBtn')?.addEventListener('click',openClinicTopmostDisplay);
$('iosInstallGuideBtn').addEventListener('click',()=>{setSettingsMenuOpen(false);openIosInstallGuide()});
$('copyAppLinkBtn').addEventListener('click',copyAppLink);
$('pwaUpdateBtn').addEventListener('click',()=>{
  // «تحديث الآن»: تفعيل النسخة الجديدة ثم إعادة التحميل؛ وإن تأخر التفعيل تُعاد الصفحة على أي حال بعد ثوانٍ
  const button=$('pwaUpdateBtn');button.disabled=true;button.textContent=lang==='en'?'Updating…':'جارٍ التحديث…';
  pwaReloadRequested=true;
  try{sessionStorage.setItem('bestcare_pwa_update','1')}catch{}
  const worker=waitingServiceWorker||sync.pwaRegistration?.waiting;
  if(worker)worker.postMessage({type:'SKIP_WAITING'});
  setTimeout(()=>location.reload(),worker?4000:300);
});
$('authRequestBtn')?.addEventListener('click',()=>requestAuthOtp());
$('authVerifyBtn')?.addEventListener('click',verifyAuthOtp);
$('authBackBtn')?.addEventListener('click',()=>{$('authRequestStep').hidden=false;$('authVerifyStep').hidden=true;authErrorMessage('')});
$('usersBtn').addEventListener('click',()=>{setSettingsMenuOpen(false);openUsersModal()});
ensureChangePasswordButton()?.addEventListener('click',openChangePasswordModal);
if(!$('newEmail')){const base=$('newPhone')?.parentElement;if(base){const label=document.createElement('label');label.innerHTML='البريد الإلكتروني (للدخول بالرمز)<input id="newEmail" type="email" autocomplete="email" placeholder="name@example.com">';base.parentElement.insertBefore(label,base.nextSibling)}}
saveUser=async function(){const body={username:$('newUsername').value.trim(),displayName:$('newDisplayName').value.trim(),phone:$('newPhone').value.trim(),email:($('newEmail')?.value||'').trim(),role:$('newRole').value,jobTitle:$('newJobTitle')?.value||'doctor',clinicId:$('newClinicId').value.trim()||($('newRole').value==='clinic'?ACTIVE_CLINIC_ID:'')};$('usersError').textContent='جارٍ الحفظ…';try{const {data}=await authRequest('?action=users',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});if(!data.ok){$('usersError').textContent=data.error||'تعذر حفظ المستخدم';return}closeModal('usersModal');toast('تم حفظ المستخدم','سيتمكن من الدخول بالبريد الإلكتروني أو الجوال حسب الخيار المتاح.')}catch(error){$('usersError').textContent=error.message}};
$('saveUserBtn').addEventListener('click',saveUser);
$('flowStage').addEventListener('click',event=>{
  const button=event.target.closest('button');if(!button)return;
  if(button.dataset.nextCallId)callPatient(button.dataset.nextCallId);
  if(button.dataset.callId)callPatient(button.dataset.callId);
  if(button.dataset.actualId)startActualTreatment(button.dataset.actualId);
  if(button.dataset.finishId)finishPatient(button.dataset.finishId);
});
els.search.addEventListener('input',render);
els.filter.addEventListener('change',render);
els.notes.addEventListener('input',()=>{notes=els.notes.value;markDirty()});
els.datePicker.addEventListener('change',()=>setDate(els.datePicker.value));
els.syncBadge.addEventListener('click',syncTest);
els.presenceBadge.addEventListener('click',()=>{openModal('presenceModal');refreshPresence({silent:true})});
$('presenceRefreshBtn').addEventListener('click',()=>refreshPresence());
$('adminHubClinicFilter')?.addEventListener('change',renderAdminPatientHub);
$('adminHubScopeFilter')?.addEventListener('change',renderAdminPatientHub);
$('adminHubSearch')?.addEventListener('input',renderAdminPatientHub);
$('adminHubRefresh')?.addEventListener('click',()=>refreshAdminPatientHub({force:true}));
$('treatmentPlanCenterBtn')?.addEventListener('click',openTreatmentPlanCenter);
$('treatmentPlanCenterSearch')?.addEventListener('input',renderTreatmentPlanCenter);
$('treatmentPlanCenterClinic')?.addEventListener('change',renderTreatmentPlanCenter);
$('treatmentPlanCenterStatus')?.addEventListener('change',renderTreatmentPlanCenter);
$('treatmentPlanCenterRefresh')?.addEventListener('click',()=>Promise.allSettled([refreshTreatmentPlanCenter(),refreshAppointmentRequests({notify:false}),refreshOperationsLabCases(),refreshOperationsPrescriptions()]));
$('treatmentPlanCenterList')?.addEventListener('click',event=>{
  const open=event.target.closest('[data-plan-center-open]')?.dataset.planCenterOpen;
  const share=event.target.closest('[data-plan-center-share]')?.dataset.planCenterShare;
  const remove=event.target.closest('[data-plan-center-delete]')?.dataset.planCenterDelete;
  if(open)openPlanCenterRecord(open);
  if(share)openPlanCenterRecord(share,{share:true});
  if(remove)deletePlanCenterRecord(remove);
});
$('treatmentPlanCenterList')?.addEventListener('change',event=>{
  const canonical=event.target.dataset.planCenterStatus;
  if(canonical)changePlanCenterStatus(canonical,event.target.value,event.target);
});
$('treatmentPlanCenterModal')?.addEventListener('click',event=>{
  const closeAction=event.target.closest('[data-center-close]');
  if(closeAction){event.preventDefault();event.stopPropagation();closeModal('treatmentPlanCenterModal');return}
  const filter=event.target.closest('[data-operation-filter]')?.dataset.operationFilter;
  const canonical=event.target.closest('[data-operation-plan]')?.dataset.operationPlan;
  if(filter){operationsCenter.filter=filter;renderOperationsCenter()}
  if(canonical)openPlanCenterRecord(canonical,{share:treatmentPlanCenter.records?.[canonical]?.status==='submitted'});
});
$('operationsAlertList')?.addEventListener('change',async event=>{
  const appointmentId=event.target.dataset.operationAppointmentStatus;
  const planKey=event.target.dataset.operationPlanStatus;
  const labId=event.target.dataset.operationLabStatus;
  if(appointmentId)await updateAppointmentRequestStatus(appointmentId,event.target.value,event.target);
  else if(planKey)await changePlanCenterStatus(planKey,event.target.value,event.target);
  else if(labId)await changeOperationLabStatus(labId,event.target.dataset.operationLabClinic,event.target.value,event.target);
});
els.patientRows.addEventListener('change',async event=>{
  const inlineLabId=event.target.dataset.labStatusInlineId;
  if(inlineLabId){
    await updateDashboardLabStatus(inlineLabId,event.target.dataset.labStatusInlineClinic,event.target.value,event.target);
    return;
  }
  const planId=event.target.dataset.planStatusId;
  if(planId){
    await changeTreatmentPlanStatus(planId,event.target.value,event.target);
    return;
  }
  const id=event.target.dataset.statusId;if(!id)return;
  const status=event.target.value;
  if(status===EARLIEST_APPOINTMENT_ACTION){
    const patient=patientById(id);
    event.target.value=patient?.status||'waiting';
    await requestEarliestAppointment(id,event.target);
    return;
  }
  if(status==='done'){
    const patient=patientById(id);
    event.target.value=patient?.status||'waiting';
    finishPatient(id);
    return;
  }
  mutate(()=>{const p=patientById(id);if(p){p.status=status;applyAutomaticStatusAlert(p,status)}});
});
els.patientRows.addEventListener('click',event=>{
  const summaryToggle=event.target.closest('[data-summary-toggle]');
  if(summaryToggle){togglePatientSummary(summaryToggle.dataset.summaryToggle);return;}
  if(event.target.closest('[data-summary-refresh]')){loadPatientSummary({force:true});return;}
  const summaryProfile=event.target.closest('[data-summary-profile]');
  if(summaryProfile&&patientSummaryOpen?.lookup){
    openModal('patientIdentitySearchModal');
    loadPatientProfile(patientSummaryOpen.lookup,{tab:summaryProfile.dataset.summaryTab||'appointments'});return;
  }
  const aftercare=event.target.closest('[data-aftercare-id]')?.dataset.aftercareId,labEntry=event.target.closest('[data-lab-entry-id]')?.dataset.labEntryId,labPatient=event.target.closest('[data-lab-patient]')?.dataset.labPatient,review=event.target.closest('[data-review-id]')?.dataset.reviewId,plan=event.target.closest('[data-plan-id]')?.dataset.planId,prescription=event.target.closest('[data-prescription-id]')?.dataset.prescriptionId,earliest=event.target.closest('[data-earliest-id]')?.dataset.earliestId,completion=event.target.closest('[data-completion-id]')?.dataset.completionId,paymentMissing=event.target.closest('[data-payment-missing-id]')?.dataset.paymentMissingId,quickPlan=event.target.closest('[data-quick-plan-id]')?.dataset.quickPlanId,dailyNote=event.target.closest('[data-daily-note-id]')?.dataset.dailyNoteId,edit=event.target.closest('[data-edit-id]')?.dataset.editId,del=event.target.closest('[data-delete-id]')?.dataset.deleteId;
  if(aftercare){openRootCanalAftercare(aftercare);return}
  if(labEntry)openLabCaseEditor(labEntry);
  if(labPatient)openLabCasesPage(patientById(labPatient));
  if(review)openReviewComposer(review);
  if(plan)openTreatmentPlan(plan);
  if(prescription)openPrescription(prescription);
  if(earliest&&VIEW_MODE==='clinic')requestEarliestAppointment(earliest,event.target.closest('[data-earliest-id]'));
  if(completion&&VIEW_MODE==='clinic')finishPatient(completion);
  if(paymentMissing&&VIEW_MODE==='admin')openMissingPaymentOrder(paymentMissing);
  if(quickPlan&&VIEW_MODE==='admin'){openQuickPlanForPatient(quickPlan);return}
  if(dailyNote)updatePatientDailyNote(dailyNote);
  if(edit)openPatient(edit);
  if(del&&confirm(lang==='en'?'Delete this patient from today’s list?':'حذف هذا المريض من قائمة اليوم؟')){
    sync.deletedPatientIds=mergeDeletedPatientIds(sync.deletedPatientIds,[del]);
    mutate(()=>patients=patients.filter(p=>String(p.id)!==String(del)));
  }
});
$('doctorActionQueue').addEventListener('click',event=>{
  const planId=event.target.closest('[data-doctor-plan-id]')?.dataset.doctorPlanId;
  const completionId=event.target.closest('[data-doctor-completion-id]')?.dataset.doctorCompletionId;
  if(planId)openTreatmentPlan(planId);
  if(completionId)finishPatient(completionId);
});
$('doctorFloatingAlertBtn').addEventListener('click',()=>{
  const panel=$('doctorFloatingAlertPanel');
  const open=panel.hidden;
  panel.hidden=!open;
  $('doctorFloatingAlertBtn').setAttribute('aria-expanded',String(open));
  $('doctorFloatingAlertPeek').hidden=true;
});
$('doctorFloatingAlertClose').addEventListener('click',()=>{
  $('doctorFloatingAlertPanel').hidden=true;
  $('doctorFloatingAlertBtn').setAttribute('aria-expanded','false');
  $('doctorFloatingAlertBtn').focus();
});
$('doctorFloatingPeekClose').addEventListener('click',event=>{
  event.stopPropagation();
  clearTimeout(doctorAlertPeekTimer);
  dismissCurrentAlert();
});
$('appointmentRequestButton').addEventListener('click',()=>{
  const panel=$('appointmentRequestPanel'),open=panel.hidden;
  panel.hidden=!open;
  $('appointmentRequestButton').setAttribute('aria-expanded',String(open));
  $('appointmentRequestPeek').hidden=true;
  if(open)refreshAppointmentRequests({notify:false});
});
$('appointmentRequestClose').addEventListener('click',()=>{
  $('appointmentRequestPanel').hidden=true;
  $('appointmentRequestButton').setAttribute('aria-expanded','false');
  $('appointmentRequestButton').focus();
});
$('refreshAppointmentRequests').addEventListener('click',()=>refreshAppointmentRequests({notify:false}));
$('copyAppointmentRequestLink').addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(appointmentRequestLink());toast('تم نسخ رابط طلب الموعد','يمكن إضافته الآن إلى الصفحة الشخصية أو إرساله للمريض.')}
  catch{prompt('انسخ رابط طلب الموعد:',appointmentRequestLink())}
});
$('appointmentRequestList').addEventListener('change',event=>{
  const id=event.target.dataset.appointmentRequestStatus;
  if(id)updateAppointmentRequestStatus(id,event.target.value,event.target);
});
if('BroadcastChannel' in window){
  appointmentRequestChannel=new BroadcastChannel('bestcare-appointment-requests');
  appointmentRequestChannel.addEventListener('message',event=>{
    if(event.data?.type==='updated'&&appointmentRequests.started)refreshAppointmentRequests({notify:false});
  });
}
document.addEventListener('click',event=>{
  const floating=$('doctorFloatingAlerts');
  if(!floating||floating.hidden||floating.contains(event.target))return;
  $('doctorFloatingAlertPanel').hidden=true;
  $('doctorFloatingAlertBtn').setAttribute('aria-expanded','false');
});
document.addEventListener('visibilitychange',()=>{if(appointmentRequests.started){scheduleAppointmentRequests();if(!document.hidden)refreshAppointmentRequests()}if(operationsCenter.prescriptionsStarted){scheduleOperationsPrescriptionPolling();if(!document.hidden)refreshOperationsPrescriptions()}});
document.addEventListener('keydown',event=>{
  const modal=[...document.querySelectorAll('.modal.open')].at(-1);
  if(modal){
    if(event.key==='Escape'&&modal.id!=='roleModal'){
      event.preventDefault();
      closeModal(modal.id);
      return;
    }
    if(event.key==='Tab'){
      const focusable=modalFocusable(modal);
      if(!focusable.length){event.preventDefault();return}
      const first=focusable[0],last=focusable.at(-1);
      if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}
      else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}
    }
    return;
  }
  if(event.key==='Escape'&&!$('doctorFloatingAlertPanel').hidden)$('doctorFloatingAlertClose').click();
});
document.querySelectorAll('[data-close]').forEach(button=>button.addEventListener('click',()=>closeModal(button.dataset.close)));
document.querySelectorAll('.modal').forEach(modal=>modal.addEventListener('click',event=>{if(event.target===modal&&modal.id!=='roleModal')closeModal(modal.id)}));
/* بعد اختيار الإجراء المطلوب فقط (نقرة المستخدم، لا التعبئة البرمجية): شاشة المنجز أو سؤال «هل تريد تسجيل إجراء منجز؟» */
$('paymentRequiredCheck').addEventListener('change',event=>{if(event.isTrusted&&$('paymentRequiredCheck').checked){hideDoneAsk();completionDoctorRequest=null;pendingDoneRecord=null;openDoneScreen('payment')}});
Object.entries(COMPLETION_CHOICES).forEach(([key,choice])=>{document.addEventListener('change',event=>{if(event.target?.id!==choice.input||!event.isTrusted)return;if(event.target.checked){if(key==='noPayment'&&openDoneScreen('record',key)){hideDoneAsk();completionDoctorRequest=null;pendingDoneRecord=null}else askRecordDone(key)}else if($('doneAskPanel')?.dataset.choice===key)hideDoneAsk()})});
document.addEventListener('click',event=>{const button=event.target.closest?.('[data-done-ask]');if(button)answerRecordDone(button.dataset.doneAsk)});
$('paymentRequiredCheck').addEventListener('change',()=>{if($('paymentRequiredCheck').checked)$('noPaymentRequiredCheck').checked=false;$('paymentActionField').hidden=!$('paymentRequiredCheck').checked;if($('paymentRequiredCheck').checked&&!$('paymentProcedureList').children.length)renderPaymentProcedureOptions();syncPaymentPlanChoice();syncCompletionLabOrderChoice();syncRootCanalAftercareRequirement()});
$('noPaymentRequiredCheck').addEventListener('change',()=>{if($('noPaymentRequiredCheck').checked){$('paymentRequiredCheck').checked=false;$('paymentActionField').hidden=true}syncPaymentPlanChoice();syncCompletionLabOrderChoice();syncRootCanalAftercareRequirement()});
$('paymentProcedureList').addEventListener('change',event=>{const select=event.target.closest('input[data-payment-select]');if(!select)return;const id=select.dataset.paymentSelect;if(select.checked)attachSelectedTeeth(id);else{paymentFreeByProcedure.delete(id);if(paymentTeethByProcedure.delete(id)){renderPaymentRowTeeth();renderPaymentToothBar()}}});
$('paymentProcedureList').addEventListener('input',event=>{const row=event.target.closest('[data-payment-row]');if(row&&event.target.matches('input[data-payment-free]'))row.querySelector('[data-payment-select]').checked=true;syncPaymentPlanChoice();syncCompletionLabOrderChoice();syncRootCanalAftercareRequirement()});
$('paymentProcedureList').addEventListener('click',event=>{
  const favorite=event.target.closest('[data-payment-favorite]');
  if(favorite){togglePaymentFavorite(favorite.dataset.paymentFavorite);return}
  const removeTeeth=event.target.closest('[data-payment-teeth-remove]');
  if(removeTeeth){paymentTeethByProcedure.delete(removeTeeth.dataset.paymentTeethRemove);paymentFreeByProcedure.delete(removeTeeth.dataset.paymentTeethRemove);renderPaymentRowTeeth();renderPaymentToothBar();return}
  const button=event.target.closest('[data-payment-step]');if(!button)return;
  const row=button.closest('[data-payment-row]'),input=row?.querySelector('[data-payment-quantity]');
  changePaymentQuantity(input,button.dataset.paymentStep==='increase'?1:-1);
  if(row?.querySelector('[data-payment-select]'))row.querySelector('[data-payment-select]').checked=true;
  syncCompletionLabOrderChoice();
  syncRootCanalAftercareRequirement();
});
$('paymentModal').addEventListener('click',event=>{
  const button=event.target.closest('[data-payment-other-step]');if(!button)return;
  changePaymentQuantity($('paymentOtherQuantity'),button.dataset.paymentOtherStep==='increase'?1:-1);
  $('paymentOtherCheck').checked=true;
  syncCompletionLabOrderChoice();
});
$('paymentOtherInput').addEventListener('input',()=>{if($('paymentOtherInput').value.trim())$('paymentOtherCheck').checked=true;syncPaymentPlanChoice();syncCompletionLabOrderChoice()});
$('paymentActionField').addEventListener('change',event=>{if(event.target.matches('input[type="checkbox"]'))syncPaymentPlanChoice()});
[$('paymentOtherCheck'),$('paymentOtherQuantity'),$('paymentOtherFree')].forEach(input=>input.addEventListener('change',()=>{if(input!==$('paymentOtherCheck'))$('paymentOtherCheck').checked=true;syncCompletionLabOrderChoice()}));
$('labUnitsMinus').addEventListener('click',()=>changeLabUnits(-1));
$('labUnitsPlus').addEventListener('click',()=>changeLabUnits(1));
$('labNameSelect').addEventListener('change',()=>{queueMicrotask(renderLabNameChips);$('labCustomNameLabel').hidden=$('labNameSelect').value!=='other';if(!$('labCustomNameLabel').hidden)$('labCustomNameInput').focus()});
$('labWorkType').addEventListener('change',()=>{$('labCustomWorkLabel').hidden=$('labWorkType').value!=='other';if(!$('labCustomWorkLabel').hidden)$('labCustomWorkInput').focus();renderLabWorkChips()});
ensureLabWorkOptions();
$('saveLabCaseBtn').addEventListener('click',saveLabCase);
$('openLabCasesPageBtn').addEventListener('click',()=>openLabCasesPage(patientById(pendingLabPatientId)));
$('newLabCaseShortcutBtn').addEventListener('click',()=>{const params=new URLSearchParams({clinic:ACTIVE_CLINIC_ID,create:'1',lang});location.href=`./lab.html?${params.toString()}`});
$('confirmCompletionBtn').addEventListener('click',confirmPatientCompletion);
$('paymentPanel').addEventListener('click',event=>{
  const missingId=event.target.closest('[data-payment-missing-id]')?.dataset.paymentMissingId;
  if(missingId)openMissingPaymentOrder(missingId);
});
window.addEventListener('resize',fitPatientSummaryPanel,{passive:true});
if(VIEW_MODE==='admin'&&typeof ResizeObserver!=='undefined'){
  const summaryWidthObserver=new ResizeObserver(fitPatientSummaryPanel);
  summaryWidthObserver.observe(els.patientRows.closest('.table-wrap'));
}
$('paymentQueue').addEventListener('change',event=>{const input=event.target.closest('[data-paid-input]');if(input)setPaymentPaidAmount(input.dataset.paidInput,input.value)});
$('paymentQueue').addEventListener('click',event=>{
  const paidButton=event.target.closest('[data-paid-step],[data-paid-full]');
  if(paidButton){const patient=patientById(paidButton.dataset.paidId);if(patient)setPaymentPaidAmount(patient.id,paidButton.dataset.paidFull!==undefined?Number(paidButton.dataset.paidFull):paymentPaidAmount(patient)+Number(paidButton.dataset.paidStep));return}
  const ackId=event.target.closest('[data-payment-ack-id]')?.dataset.paymentAckId;
  const completeId=event.target.closest('[data-payment-complete-id]')?.dataset.paymentCompleteId;
  const planButton=event.target.closest('[data-payment-plan-id]');
  if(planButton){openTreatmentPlan(planButton.dataset.paymentPlanId,{share:planButton.dataset.paymentPlanShare==='1'});return}
  if(ackId){
    mutate(()=>{const p=patientById(ackId);if(p)p.paymentAcknowledgedAt=Date.now()});
    toast(lang==='en'?'Payment request received':'تم استلام طلب الدفع',lang==='en'?'It is now ready for execution.':'أصبح الطلب جاهزًا للتنفيذ.');
  }
  if(completeId){
    mutate(()=>{const p=patientById(completeId);if(p){p.paymentAcknowledgedAt=p.paymentAcknowledgedAt||Date.now();p.paymentCompletedAt=Date.now();updateAlert={active:true,message:lang==='en'?`Payment completed for ${firstName(p.name)}`:`تم تنفيذ الدفع للمريض ${firstName(p.name)}`,updatedAt:Date.now(),kind:'payment-completed'}}});
    toast(lang==='en'?'Payment completed':'تم تنفيذ الدفع',lang==='en'?'The payment order is marked complete without recording an amount.':'تم إكمال أمر الدفع دون تسجيل مبلغ.');
  }
});
$('reviewUrlInput').addEventListener('change',refreshReviewMessageFromUrl);
$('reviewUrlInput').addEventListener('input',()=>{$('reviewLinkPreview').href=$('reviewUrlInput').value.trim()||DEFAULT_GOOGLE_REVIEW_URL});
$('copyReviewBtn').addEventListener('click',copyReviewMessage);
$('sendReviewWhatsappBtn').addEventListener('click',sendReviewWhatsapp);
$('rootCanalAftercareModal').addEventListener('input',event=>{if(event.target.id==='rootCanalAftercarePhone')return;aftercareLink=null;aftercareWhatsappOpened=false;$('confirmRootCanalAftercareSentBtn').hidden=true});
$('rootCanalAftercareModal').addEventListener('change',()=>{aftercareLink=null;aftercareWhatsappOpened=false;$('confirmRootCanalAftercareSentBtn').hidden=true});
$('copyRootCanalAftercareMessageBtn').addEventListener('click',()=>copyRootCanalAftercareMessage({notify:true}));
$('issueNewRootCanalAftercareBtn').addEventListener('click',()=>{aftercareLoadGeneration++;clearRootCanalAftercareDraft();$('rootCanalAftercareError').textContent='';$('rootCanalAftercareExistingStatus').hidden=false;const adminGeneral=authUser?.role==='admin'&&VIEW_MODE==='admin';$('rootCanalAftercareExistingStatus').textContent=adminGeneral?(lang==='en'?'Ready to issue new general instructions.':'جاهز لإصدار تعليمات عامة جديدة.'):(lang==='en'?'Select any clinician-recommended analgesic strength before issuing.':'حدد تركيز المسكن الذي يوصي به الطبيب عند الحاجة قبل الإصدار.');(adminGeneral?$('rootCanalAftercarePhone'):$('aftercareIbuprofen')).focus()});
$('copyRootCanalAftercareBtn').addEventListener('click',()=>runRootCanalAftercareAction('copy'));
$('printRootCanalAftercareBtn').addEventListener('click',()=>runRootCanalAftercareAction('print'));
$('sendRootCanalAftercareBtn').addEventListener('click',()=>runRootCanalAftercareAction('send'));
$('confirmRootCanalAftercareSentBtn').addEventListener('click',confirmRootCanalAftercareSent);
$('roleBtn').addEventListener('click',()=>openRoleChoice());
$('viewIdentityChange').addEventListener('click',()=>openRoleChoice());
$('clinicViewLink').addEventListener('click',event=>{
  if(VIEW_MODE==='clinic')return;
  // الإدارة تنتقل مباشرة لشاشة طبيب العيادة المعروضة (بدون نافذة اختيار المهمة)
  if(authUser?.role==='admin'){event.preventDefault();location.href=viewUrl('clinic');return}
  event.preventDefault();
  openRoleChoice({clinic:true});
});
$('roleModal').addEventListener('click',async event=>{
  const mode=event.target.closest('[data-role-view]')?.dataset.roleView;if(!mode)return;
  if(mode==='clinic'){await openClinicRolePicker();return}
  location.href=viewUrl(mode);
});
$('roleClinicSelect').addEventListener('change',syncCombinedClinicDoctorPicker);
$('roleClinicBackBtn').addEventListener('click',resetClinicRolePicker);
$('roleClinicContinueBtn').addEventListener('click',()=>{
  const clinicId=$('roleClinicSelect').value;
  const clinic=clinicDirectory.find(item=>item.active&&item.id===clinicId);
  if(!clinic||!String(clinic.doctorName||'').trim()){$('roleClinicError').textContent=lang==='en'?'Choose a clinic with an assigned doctor first.':'اختر العيادة والطبيب أولًا.';return}
  location.href=viewUrl('clinic',clinicId);
});

/* Local, lightweight help assistant. It is deliberately read-only: it explains
   the existing dashboard and opens its existing controls without touching sync
   state, patient records, or creating another data store. */
const yahyaAssistantKnowledge=[
  {keys:['اضافه مريض','اضيف مريض','مريض جديد','اسم المريض','new patient'],ar:'لإضافة مريض: افتح «إضافة مريض»، أدخل الاسم الكامل ورقم الجوال ورقم الملف، ثم راجع وقت البداية والنهاية واضغط «حفظ وإضافة المريض». الحقول الإلزامية تمنع الحفظ الناقص.',en:'To add a patient, open “Add patient”, enter the full name, mobile number, file number, start and end time, then choose “Save and add patient”. Required fields prevent incomplete saves.',action:'settingsBtn',actionAr:'فتح الإعدادات',actionEn:'Open settings'},
  {keys:['مزامنه','مزامنة','تزامن','تحديث جهاز','sync','synchronization'],ar:'المزامنة تعمل من نفس مصدر البيانات بين الأجهزة. راجع شارة المزامنة في الرأس؛ خارج ساعات العمل تكون مخفّضة، ولا تحتاج إلى تحديث الصفحة كل دقيقة. عند تعذر الاتصال، اترك الصفحة مفتوحة وسيعاد المحاولة تلقائياً.',en:'All devices use the same data source. Check the sync badge in the header; outside working hours sync is reduced. Do not refresh every minute—the app retries automatically after a connection issue.',action:'syncBadge',actionAr:'عرض حالة المزامنة',actionEn:'View sync status'},
  {keys:['خطة علاج','خطط علاجية','اعتماد خطة','مسوده','الخطة'],ar:'المسار المختصر للخطة: إعداد الإدارة وحفظها ← مشاركة نسخة المراجعة ورابط التوقيع ← موافقة المريض وتوقيعه ← خطة معتمدة وموقعة وجاهزة للطباعة. لا يلزم اعتماد طبيب منفصل داخل الداشبورد، ولا تُحذف الخطة السابقة عند إنشاء خطة لاحقة.',en:'The simplified plan flow is: administration prepares and saves → shares the review copy and signature link → patient consents and signs → approved, signed, and printable. No separate doctor-approval action is required in the dashboard, and later plans never delete earlier ones.',action:'treatmentPlanCenterBtn',actionAr:'فتح مركز الخطط',actionEn:'Open Plans Center'},
  {keys:['امر دفع','اوامر دفع','فاتورة','الدفع','payment','invoice'],ar:'بعد اكتمال الإجراء اختر «يوجد أمر دفع» وحدد الإجراءات والعدد. إذا لم تكن على المريض دفعة اختر صراحة «لا توجد دفعة مطلوبة» حتى لا يظهر تنبيه تحصيل للإدارة. وعند اختيار تركيبة يظهر خيار استكمال أمر المعمل تلقائيًا.',en:'After treatment, choose “Payment order” and select procedures and quantities. If nothing is due, explicitly choose “No payment required” so administration receives no collection alert. Prosthetic items automatically offer laboratory-order follow-up.',action:'paymentPanel',actionAr:'فتح إجراءات الدفع',actionEn:'Open payment actions'},
  {keys:['معمل','حاله معمل','مختبر','lab'],ar:'لإضافة حالة معمل اضغط «حالة جديدة» في مركز المعمل، واربطها برقم الملف أو الجوال أو الهوية عند الحاجة. اختر اسم المعمل وعدد الوحدات، ثم حرّك الحالة عبر: جاهزة للطباعة، أُرسلت للتنسيق، أُرسلت للمعمل، استلمها المعمل، تم تسليمها للمريض. العداد يحسب المدة منذ الإرسال.',en:'In the Lab Center choose “New case” and link it by file number, mobile, or ID when needed. Select the lab and units, then move it through ready to print, sent to coordination, sent to lab, received by lab, and delivered to patient. The timer starts at dispatch.',action:'floatingLabBtn',actionAr:'فتح حالات المعمل',actionEn:'Open Lab Cases'},
  {keys:['وصفه','وصفة','دواء','prescription','medicine'],ar:'الوصفة تُنشأ من إجراءات المريض بعد اكتمال العلاج. اختر الفئة (مضاد، مسكن، مضمضة)، ثم الدواء والجرعة والتكرار والمدة، واعتمدها قبل مشاركتها. يمكن فتح الوصفة لاحقاً من مركز الوصفات وطباعتها أو مشاركتها عبر واتساب.',en:'Create a prescription from the patient actions after treatment. Choose a category (antibiotic, analgesic, mouthwash), then medicine, dose, frequency, and duration. Approve before sharing; prescriptions remain available in the Prescriptions Center for printing or WhatsApp.',action:'treatmentPlanCenterBtn',actionAr:'فتح مركز العمليات',actionEn:'Open Operations Center'},
  {keys:['موعد عاجل','اقرب موعد','أقرب موعد','طلب موعد','appointment','urgent'],ar:'من شاشة الطبيب اختر «أقرب موعد ⚡» للمريض الذي يحتاج تواصلاً عاجلاً. يظهر الطلب في مركز المواعيد والإدارة مع اسم المريض وملفه وعيادته، ويمكن للتنسيق تسجيل الاتصال أو تحديد الموعد أو تصعيده للمشرف.',en:'From the doctor screen choose “Earliest appointment ⚡” for a patient needing urgent contact. The request appears in Appointment Center and Administration with patient, file, and clinic details; coordination can contact, schedule, or escalate it.',action:'appointmentRequestButton',actionAr:'فتح طلبات المواعيد',actionEn:'Open appointment requests'},
  {keys:['تقييم','جوجل','واتس','مراجعه','review','whatsapp'],ar:'بعد اكتمال الزيارة افتح «طلب تقييم تجربة المريض». يملأ النظام رقم الجوال من بيانات المريض ويجهز رسالة واتساب ورابط التقييم، ثم يسجل عدد مرات الإرسال في الإحصائيات. راجع الرقم قبل الإرسال.',en:'After a visit, open “Patient experience review”. The patient mobile is taken from the record and a WhatsApp message with the review link is prepared; send counts are recorded in Statistics. Verify the number before sending.',action:'patientIdentitySearchBtn',actionAr:'فتح ملف المريض',actionEn:'Open patient record'},
  {keys:['احصائيات','إحصائيات','احصاء','statistics','stats'],ar:'الإحصائيات تعرض المرضى، الخطط، الدفع، المعمل، الوصفات، طلبات التقييم، ومدة بقاء المريض. مدة البقاء تُحسب من وقت الوصول حتى اكتمال العلاج عندما تتوفر الطوابع الزمنية.',en:'Statistics cover patients, plans, payments, lab, prescriptions, review requests, and patient stay. Stay duration is calculated from arrival until treatment completion when timestamps are available.',action:'statisticsTopLink',actionAr:'فتح الإحصائيات',actionEn:'Open statistics'},
  {keys:['استيراد','csv','ملف مرضى','قائمه مرضى','excel'],ar:'من الإدارة افتح «استيراد CSV / Excel». يطابق النظام الهوية أو رقم الملف أولاً، ثم الجوال، ويدمج السجل دون تكرار. الاسم الكامل يبقى في الإدارة والملف المركزي، بينما شاشة العيادة تعرض الاسم المختصر فقط.',en:'From Administration open “Import CSV / Excel”. Records are matched by ID or file number first, then mobile, and merged without duplicates. Full names remain in Administration and the master list; the clinic display can show the short name.',action:'settingsBtn',actionAr:'فتح الإعدادات',actionEn:'Open settings'},
  {keys:['بحث عن مريض','ابحث عن مريض','رقم الملف','هوية المريض','ملف المريض','search patient'],ar:'استخدم «البحث عن مريض» واكتب الاسم أو الجوال أو رقم الملف أو الهوية. افتح بطاقة النتيجة لعرض المواعيد والخطط والوصفات والدفع وحالات المعمل والتقييمات، ثم عدّل البيانات من المصدر نفسه.',en:'Use Patient Search with the name, mobile, file number, or ID. Open the result to view appointments, plans, prescriptions, payments, lab cases, and reviews, then edit the source record.',action:'patientIdentitySearchBtn',actionAr:'فتح البحث عن مريض',actionEn:'Open patient search'},
  {keys:['اللغه','اللغة','انجليزي','English','ترجمه'],ar:'بدّل اللغة من زر «English / العربية». تُحدّث العناوين والحالات والأزرار واتجاه الواجهة. إذا بقي نص قديم، أغلق القائمة وأعد فتحها أو حدّث الصفحة مرة واحدة.',en:'Switch language with the “English / العربية” button. Labels, statuses, buttons, and direction update together. If a label remains old, close the menu and reload once.',action:'langBtn',actionAr:'فتح زر اللغة',actionEn:'Open language control'},
  {keys:['الوضع الداكن','داكن','فاتح','dark mode','theme'],ar:'بدّل المظهر من أيقونة نصف القمر/الشمس في طرف الشاشة. التغيير محلي لهذا الجهاز ولا يمس البيانات أو المزامنة.',en:'Toggle dark or light mode with the moon/sun button. The preference is local to this device and does not affect data or synchronization.',action:'themeToggleBtn',actionAr:'تبديل المظهر',actionEn:'Toggle theme'},
  {keys:['تسجيل الدخول','كلمة المرور','دخول','login','password'],ar:'استخدم اسم المستخدم وكلمة المرور الحالية في شاشة الدخول. إذا رفضت الخدمة الدخول، تأكد من فتح الرابط النهائي لا معاينة Deploy Preview، ثم امسح التخزين المؤقت أو افتح نافذة خاصة. لا تشارك كلمة المرور داخل الدردشة.',en:'Use the current username and password. If sign-in fails, confirm you are on the production URL rather than a Deploy Preview, then clear site data or use a private window. Never share a password in chat.'},
  {keys:['شاشة العياده','شاشة العيادة','المريض الحالي','التالي','clinic display'],ar:'في شاشة العيادة يظهر المريض الحالي باللون الأخضر، التالي بالأزرق، القريب من النهاية بالبرتقالي، والمتجاوز بالأحمر. سيبقى الحالي المتأخر واضحاً، ويظهر التالي منفصلاً مع وقت الدخول والخروج المتوقع ومدة الموعد.',en:'On the clinic display, the current patient is green, the next is blue, near-end is orange, and overdue is red. A late current patient remains visible while the next patient is shown separately with entry time, expected exit, and duration.'},
  {keys:['تنبيه','اشعار','إشعار','notifications','تنبيهات'],ar:'افتح مركز العمليات لرؤية التنبيهات. فتح التنبيه يعني مشاهدته فقط وليس حله. التنبيهات الموجهة تظهر بحسب العيادة والمسؤولية الحالية، ويمكن إغلاقها بعد تنفيذ الإجراء المرتبط.',en:'Open Operations Center to view alerts. Opening an alert only marks it seen; it does not resolve it. Routed alerts follow the active clinic and responsibility and close after the linked action is completed.',action:'treatmentPlanCenterBtn',actionAr:'فتح مركز التنبيهات',actionEn:'Open alert center'}
];
function yahyaAssistantNormalize(value){return String(value||'').toLocaleLowerCase('ar').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/[\u064B-\u065F]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
function yahyaAssistantText(entry){return lang==='en'?entry.en:entry.ar}
function yahyaAssistantLabels(){
  const en=lang==='en';
  setText('#yahyaAssistantTitle',en?'Hassina Smart Assistant':'المساعدة الذكية حسينة');
  setText('#yahyaAssistantSubtitle',en?'Ask Hassina about any dashboard step':'اسأليني عن أي خطوة في الداشبورد');
  const input=$('yahyaAssistantInput');if(input)input.placeholder=en?'Type your question…':'اكتب سؤالك هنا…';
  setText('#yahyaAssistantBtn .yahya-assistant-fab-copy strong',en?'Ask Hassina':'اسأل حسينة');setText('#yahyaAssistantBtn .yahya-assistant-fab-copy small',en?'Your smart assistant':'مساعدتك الذكية');
  const btn=$('yahyaAssistantBtn');if(btn){btn.setAttribute('aria-label',en?'Open Hassina Smart Assistant':'فتح المساعدة الذكية حسينة');btn.title=en?'Ask Hassina':'اسأل المساعدة حسينة'}
}
function yahyaAssistantAddMessage(text,role='bot'){
  const box=$('yahyaAssistantMessages');if(!box)return;
  const bubble=document.createElement('div');bubble.className=`yahya-message ${role}`;bubble.textContent=text;box.appendChild(bubble);box.scrollTop=box.scrollHeight;
}
function yahyaAssistantOpenTarget(target){const node=$(target);if(node){if(target==='paymentPanel'){node.scrollIntoView({behavior:'smooth',block:'center'});return true}node.click();return true}return false}
function yahyaAssistantPatientLabel(patient){
  const status=String(patient?.status||'waiting');
  const labels=lang==='en'?EN:STATUS;
  return labels[status]||status;
}
function yahyaAssistantPatientRecords(){
  const records=[];const seen=new Set();
  const add=(patient)=>{if(!patient)return;const identity=[patient.id,patient.file,patient.phone,patient.nationalId,patient.name].map(v=>String(v||'').trim()).join('|');if(!identity||seen.has(identity))return;seen.add(identity);records.push(patient)};
  patients.forEach(patient=>add(patientWithDirectoryIdentity(patient)));
  try{patientIdentityRows().forEach(row=>add({id:row.patientId,name:row.fullName,file:row.fileNo,phone:row.mobile,nationalId:row.nationalId,status:row.status,date:row.date,start:row.start,clinicId:row.clinicId,planCount:row.planCount,prescriptionCount:row.prescriptionCount,labCount:row.labCount,communicationCount:row.communicationCount}))}catch(error){/* directory may not be loaded in clinic view */}
  return records;
}
function yahyaAssistantFindPatient(question){
  const normalized=yahyaAssistantNormalize(question);if(!normalized)return null;
  const digits=toLatinDigits(question).replace(/\D/g,'');let best=null,bestScore=0;
  yahyaAssistantPatientRecords().forEach(patient=>{
    let score=0;const name=yahyaAssistantNormalize(patient.name);if(name&&normalized.includes(name))score+=10;
    const nameParts=name.split(' ').filter(part=>part.length>1);score+=nameParts.filter(part=>normalized.includes(part)).length*2;
    [patient.file,patient.phone,patient.mobile,patient.nationalId].forEach(value=>{const valueDigits=toLatinDigits(value||'').replace(/\D/g,'');if(valueDigits&&digits.length>=3&&digits.includes(valueDigits))score+=12});
    if(score>bestScore){best=patient;bestScore=score}
  });
  return bestScore>=4?best:null;
}
function yahyaAssistantPatientAnswer(question){
  const normalized=yahyaAssistantNormalize(question),en=lang==='en';
  const wantsCount=/(كم|عدد|اجمالي|إجمالي|how many|count|today.?s patients|patients today)/i.test(question)||normalized.includes('مرضى اليوم');
  const patient=yahyaAssistantFindPatient(question);
  if(!patient&&!wantsCount){
    const asksPatient=/(بيانات|تفاصيل|معلومات|حالة|وضع|دفع|خطة|معمل|وصفة|appointments|details|record|status|payment|plan|lab|prescription)/i.test(question)&&/(مريض|مريضه|مرضى|patient|patients|ملف|file|هوية|identity|جوال|mobile)/i.test(question);
    return asksPatient?(en?'Please provide the patient full name, file number, mobile, or national ID so I can retrieve the correct record.':'اكتب الاسم الكامل للمريض أو رقم الملف أو الجوال أو الهوية لأستخرج السجل الصحيح دون تخمين.'):null;
  }
  if(!patient&&wantsCount){
    const list=patients||[],done=list.filter(item=>item.status==='done').length,active=list.filter(item=>['active','arrived','early_arrival'].includes(item.status)).length,waiting=list.filter(item=>['waiting','late'].includes(item.status)).length,cancelled=list.filter(item=>['cancel','left'].includes(item.status)).length;
    const names=list.slice().sort((a,b)=>String(a.start||'').localeCompare(String(b.start||''))).slice(0,8).map(item=>`${item.name||'—'} (${item.start||'—'})`).join('، ');
    return en?`Today’s complete overview\n• Total: ${list.length}\n• Arrived/in treatment: ${active}\n• Waiting or late: ${waiting}\n• Completed: ${done}\n• Cancelled/left: ${cancelled}\n• First appointments: ${names||'—'}\n\nAsk with a patient name or file number for the full dossier.`:`ملخص مرضى اليوم الكامل\n• الإجمالي: ${list.length}\n• وصلوا أو قيد العلاج: ${active}\n• بانتظار الموعد أو متأخرون: ${waiting}\n• مكتملون: ${done}\n• ملغى أو غادر: ${cancelled}\n• أول المواعيد: ${names||'—'}\n\nاكتب اسم المريض أو رقم ملفه لعرض ملفه الكامل.`;
  }
  const status=yahyaAssistantPatientLabel(patient),plan=effectiveTreatmentPlanStatus(patient)||'';
  const payment=paymentStage(patient),lab=patientLabCases(patient,{activeOnly:false});
  const prescriptionItems=operationsCenter.prescriptions.filter(item=>String(item.sourcePatientId||item.patient?.id||'')===String(patient.id||'')||String(item.patient?.file||'')===String(patient.file||''));
  const prescriptionCount=Number(patient.prescriptionCount||0)||prescriptionItems.length,reviewCount=Number(patient.reviewRequestCount||0);
  const timing=patient.start&&patient.end?(en?`${patient.start}–${patient.end}`:`${patient.start}–${patient.end}`):'—';
  const clinic=clinicDirectory.find(item=>String(item.id)===String(patient.clinicId||ACTIVE_CLINIC_ID));
  const pending=[];
  if(!patient.file||isZeroFileNumber(patient.file))pending.push(en?'update file number':'تحديث رقم الملف');
  if(!patient.phone)pending.push(en?'complete mobile':'استكمال الجوال');
  if(!plan)pending.push(en?'treatment plan':'خطة علاجية');
  if(payment==='requested')pending.push(en?'payment collection':'تحصيل الدفع');
  if(lab.some(item=>!['delivered_patient','cancelled'].includes(item.status)))pending.push(en?'follow up lab case':'متابعة حالة المعمل');
  const labLines=lab.length?lab.map(item=>`${item.labName||item.lab|| (en?'Dental lab':'المعمل')} — ${labStatusText(item.status)}${item.sentAt?` (${patientProfileDateTime(item.sentAt)})`:''}`).join('؛ '):(en?'None recorded':'لا توجد مسجلة');
  const planText=plan?(en?plan:planStatusText(plan)):(en?'No plan recorded':'لا توجد خطة مسجلة');
  const paymentText=Number(patient.paymentNotRequiredAt||0)>0?(en?'Doctor confirmed no payment required':'أكد الطبيب عدم وجود دفعة مطلوبة'):payment?(en?payment:({requested:'بانتظار التحصيل',received:'تم استلام طلب الدفع',completed:'تم تنفيذ الدفع'}[payment]||payment)):(en?'No payment order':'لا يوجد أمر دفع');
  const lines=en?[`PATIENT DOSSIER`,`Name: ${patient.name||'Unnamed'}`,`File: ${patient.file||'—'} · Mobile: ${patient.phone||patient.mobile||'—'} · ID: ${patient.nationalId||'—'}`,`Clinic: ${clinic?.name||patient.clinicId||'—'} · Appointment: ${timing}`,`Current status: ${status}`,`Treatment plan: ${planText}`,`Payment: ${paymentText}`,`Dental lab: ${labLines}`,`Prescriptions: ${prescriptionCount}${prescriptionItems.length?` (${prescriptionItems.map(item=>item.prescriptionNo||item.statusLabel||'saved').join(', ')})`:''}`,`Review requests sent: ${reviewCount}`,`Next actions: ${pending.length?pending.join(', '):'No outstanding action detected'}`]:[`ملف المريض الكامل`,`الاسم: ${patient.name||'بدون اسم'}`,`الملف: ${patient.file||'—'} · الجوال: ${patient.phone||patient.mobile||'—'} · الهوية: ${patient.nationalId||'—'}`,`العيادة: ${clinic?.name||patient.clinicId||'—'} · الموعد: ${timing}`,`الحالة الحالية: ${status}`,`الخطة العلاجية: ${planText}`,`الدفع: ${paymentText}`,`المعمل: ${labLines}`,`الوصفات: ${prescriptionCount}${prescriptionItems.length?` (${prescriptionItems.map(item=>item.prescriptionNo||item.statusLabel||'محفوظة').join('، ')})`:''}`,`طلبات التقييم المرسلة: ${reviewCount}`,`الإجراءات المتبقية: ${pending.length?pending.join('، '):'لا توجد إجراءات معلقة مكتشفة'}`];
  return lines.join('\n');
}
function yahyaAssistantMatch(question){
  const normalized=yahyaAssistantNormalize(question);if(!normalized)return null;
  let best=null,bestScore=0;
  yahyaAssistantKnowledge.forEach(entry=>{let score=0;entry.keys.forEach(key=>{const token=yahyaAssistantNormalize(key);if(token&&normalized.includes(token))score+=token.includes(' ')?3:1});if(score>bestScore){best=entry;bestScore=score}});
  return best;
}
// ===== حسينة المطوّرة (طلب د. يحيى 2026-12-31) =====
// تفتح الصفحات بالطلب، تعرض قوائم عاجلة من بيانات اليوم المحمّلة، تلخّص المريض في بطاقة، وتذكّر بمن طلب موعدًا ولم يُحجز له.
// كل ذلك محلي من البيانات الظاهرة للشاشة نفسها: لا طلبات شبكة ولا مخزن ولا مبالغ. الصلاحيات كما هي (صفحات الإدارة للإدارة فقط).
const yahyaAssistantPages=[
  {id:'requests',keys:['متابعه الحجوزات','طلبات المواعيد','الحجوزات','حجوزات','bookings','appointment requests'],ar:'متابعة الحجوزات',en:'Bookings follow-up',href:()=>'./appointment-requests.html',admin:true},
  {id:'scan',keys:['قراءه الكشف','قراءه صوره الكشف','كشف المواعيد','قارئ الكشف','report reader','scan'],ar:'قراءة صورة كشف المواعيد',en:'Appointment report reader',href:()=>'./schedule-scan.html',admin:true},
  {id:'patientsdb',keys:['قاعده بيانات المرضى','قاعده المرضى','patient database'],ar:'قاعدة بيانات المرضى',en:'Patient database',href:()=>'./patients-db.html',admin:true},
  {id:'stats',keys:['الاحصائيات','احصائيات','statistics','stats'],ar:'الإحصائيات',en:'Statistics',href:()=>'./statistics.html',admin:true},
  {id:'entry',keys:['اضافه المواعيد','اضافه موعد','صفحه المواعيد','add appointments'],ar:'إضافة المواعيد',en:'Add appointments',href:()=>`./appointment-entry.html?date=${encodeURIComponent(selectedDate||today())}&clinic=${encodeURIComponent(ACTIVE_CLINIC_ID)}`,admin:true},
  {id:'plans',keys:['الخطط العلاجيه','الخطط المسعره','صفحه الخطط','treatment plans'],ar:'الخطط العلاجية',en:'Treatment plans',href:()=>'./treatment-plans.html'},
  {id:'quick',keys:['الخطط السريعه','خطه سريعه','شاشه الخطط','quick plans','quick plan'],ar:'شاشة الخطط السريعة',en:'Quick plans',href:()=>`./quick-plan.html?clinic=${encodeURIComponent(ACTIVE_CLINIC_ID)}`},
  {id:'lab',keys:['المعمل','معمل','المختبر','lab'],ar:'حالات المعمل',en:'Lab cases',run:()=>openLabCasesPage()},
  {id:'display',keys:['شاشه العياده','شاشه العرض','شاشه الانتظار','clinic display','waiting display'],ar:'شاشة العيادة',en:'Clinic display',href:()=>`./waiting-display.html?clinic=${encodeURIComponent(ACTIVE_CLINIC_ID)}`},
  {id:'notifications',keys:['سجل التنبيهات','صفحه التنبيهات','notifications log'],ar:'سجل التنبيهات',en:'Notifications log',href:()=>'./notifications.html'}
];
const YAHYA_OPEN_VERBS=['افتح','افتحي','روح','روحي','اذهب','اذهبي','ودني','وديني','انتقل','انتقلي','خذني','خذيني','اعرض','اعرضي','ورني','وريني','open','go','show','take'];
function yahyaAssistantIsAdmin(){return authUser?.role==='admin'}
function yahyaAssistantTokens(question){return yahyaAssistantNormalize(question).replace(/[؟?!.,،]/g,' ').split(/\s+/).filter(Boolean)}
function yahyaAssistantAddActions(buttons){
  const box=$('yahyaAssistantMessages');if(!box||!buttons.length)return;
  const row=document.createElement('div');row.className='yahya-message-actions';
  buttons.forEach(({label,run,tone})=>{const button=document.createElement('button');button.type='button';button.className=`yahya-message-action${tone?` is-${tone}`:''}`;button.textContent=label;button.addEventListener('click',run);row.appendChild(button)});
  box.appendChild(row);box.scrollTop=box.scrollHeight;
}
function yahyaAssistantFindPage(question){
  const normalized=` ${yahyaAssistantTokens(question).join(' ')} `;let best=null,bestLength=0;
  yahyaAssistantPages.forEach(page=>page.keys.forEach(key=>{const token=yahyaAssistantNormalize(key);if(normalized.includes(` ${token} `)&&token.length>bestLength){best=page;bestLength=token.length}}));
  return best;
}
function yahyaAssistantOpenPage(page){
  const en=lang==='en';
  if(page.admin&&!yahyaAssistantIsAdmin()){yahyaAssistantAddMessage(en?`“${page.en}” is for administration accounts only.`:`«${page.ar}» متاحة لحسابات الإدارة فقط.`);return}
  yahyaAssistantAddMessage(en?`Opening ${page.en}…`:`أفتح لك «${page.ar}»…`);
  setTimeout(()=>{if(page.run)page.run();else location.href=page.href()},450);
}
function yahyaAssistantPageAnswer(question){
  const tokens=yahyaAssistantTokens(question),page=yahyaAssistantFindPage(question);if(!page)return false;
  const verb=tokens.some(token=>YAHYA_OPEN_VERBS.includes(token)),bare=tokens.length<=3&&!tokens.some(token=>['كيف','وين','اين','ما','هل','how','where','what'].includes(token));
  if(!verb&&!bare)return false;
  yahyaAssistantOpenPage(page);return true;
}
// القوائم العاجلة: من بيانات اليوم المحمّلة فقط
const yahyaAssistantLists=[
  {id:'needappt',admin:true,words:['يحتاج موعد','يحتاجون موعد','طلب موعد','طلبوا موعد','حجز موعد','تجديد موعد','بلا موعد','needs appointment','need an appointment']},
  {id:'tasks',tokens:['تذكيرات','التذكيرات','مهامي','reminders','tasks'],words:['تاكيد المواعيد','ارسال المواعيد','مهام اليوم','daily tasks']},
  {id:'late',tokens:['المتاخر','المتاخرين','المتاخرون','متاخر','متاخرين','تاخر','تاخروا','late'],words:['اتصل بالمتاخر','من تاخر','who is late']},
  {id:'arrived',tokens:['وصل','وصلوا','واصل','واصلين','الواصلين','الواصل','arrived'],words:['في العياده الان','بالعياده الان','who is here'],ar:'الواصلون الآن',en:'Arrived now',pick:p=>['arrived','early_arrival','active','asks_delay'].includes(p.status)},
  {id:'waiting',tokens:['بقي','باقي','الباقي','الباقين','الباقون','remaining'],words:['لم يحضر','ما حضر','لم يصل','ما وصل','بانتظار الوصول','not arrived','who is left'],ar:'لم يصلوا بعد',en:'Not arrived yet',pick:p=>['waiting','late'].includes(p.status)},
  {id:'unpaid',words:['لم يدفع','ما دفع','الدفع المعلق','اوامر الدفع المعلقه','امر دفع معلق','بانتظار التحصيل','غير مدفوع','unpaid','pending payment'],ar:'أوامر دفع مفتوحة',en:'Open payment orders',pick:p=>['requested','received'].includes(paymentStage(p))},
  {id:'nofile',words:['بلا ملف','بدون ملف','بلا رقم ملف','بدون رقم ملف','no file','without a file'],ar:'بلا رقم ملف',en:'No file number',pick:p=>!String(p.file||'').trim()||isZeroFileNumber(p.file)},
  {id:'done',tokens:['المكتملين','المكتملون','مكتملين','completed'],words:['من انتهى','من خلص','who is done'],ar:'المكتملون',en:'Completed',pick:p=>p.status==='done'},
  {id:'next',words:['المريض التالي','من التالي','مين التالي','المريض القادم','من القادم','next patient','who is next'],ar:'المريض التالي',en:'Next patient'}
];
function yahyaAssistantFindList(question){
  const tokens=yahyaAssistantTokens(question),joined=` ${tokens.join(' ')} `;
  return yahyaAssistantLists.find(list=>(list.words||[]).some(word=>joined.includes(` ${yahyaAssistantNormalize(word)} `))||(list.tokens||[]).some(token=>tokens.includes(yahyaAssistantNormalize(token))))||null;
}
// طلب د. يحيى 2026-12-31: من وظائف حسينة طلب الاتصال بالمريض المتأخر — من تجاوز بداية موعده بعشر دقائق ولم يُسجَّل وصوله، ليوم العرض إذا كان اليوم فقط
const YAHYA_LATE_AFTER_MINUTES=10;
function yahyaAssistantLatePatients(){
  if(selectedDate&&selectedDate!==today())return[];
  const now=Date.now();
  return(patients||[]).filter(p=>['waiting','late'].includes(p.status)&&p.start).map(patient=>{const start=timeDate(patient.start),late=start instanceof Date&&!Number.isNaN(start.getTime())?Math.floor((now-start.getTime())/60000):-1;return{patient,late}}).filter(entry=>entry.late>=YAHYA_LATE_AFTER_MINUTES).sort((a,b)=>b.late-a.late);
}
function yahyaAssistantPhone(patient){const identity=typeof patientWithDirectoryIdentity==='function'?patientWithDirectoryIdentity(patient):patient,digits=toLatinDigits(String(identity?.phone||patient?.phone||patient?.mobile||'')).replace(/\D/g,'');return /^05\d{8}$/.test(digits)?digits:/^9665\d{8}$/.test(digits)?`0${digits.slice(3)}`:''}
function yahyaAssistantLateReminder(asked=false){
  const en=lang==='en',late=yahyaAssistantLatePatients();
  if(!late.length){if(asked)yahyaAssistantAddMessage(en?'No late patients right now ✓':'لا مرضى متأخرون الآن ✓');return false}
  yahyaAssistantAddMessage(en
    ?`Please call: ${late.length} patient${late.length===1?' is':'s are'} late and not marked as arrived.`
    :`يرجى الاتصال: ${late.length===1?'مريض واحد متأخر ولم يُسجَّل وصوله':late.length===2?'مريضان متأخران ولم يُسجَّل وصولهما':`${late.length} مرضى متأخرون ولم يُسجَّل وصولهم`}.`);
  late.slice(0,6).forEach(({patient,late:minutes})=>{
    const phone=yahyaAssistantPhone(patient);
    yahyaAssistantAddMessage(`${patient.name||'—'} · ${en?'appointment':'موعده'} ${patient.start} · ${en?`late ${minutes} min`:`متأخر ${minutes} د`}${phone?'':(en?' · no valid mobile on file':' · لا جوال صالح في ملفه')}`);
    yahyaAssistantAddActions([
      ...(phone?[{label:`📞 ${en?'Call':'اتصال'} ${phone}`,tone:'book',run:()=>{location.href=`tel:${phone}`}}]:[]),
      {label:en?'Quick summary':'ملخصه العاجل',run:()=>yahyaAssistantPatientCard(patient)}
    ]);
  });
  yahyaAssistantReminderState.lateAt=Date.now();yahyaAssistantReminderState.lateCount=late.length;
  return true;
}
function yahyaAssistantMinutes(ms){const minutes=Math.max(0,Math.round(ms/60000));return lang==='en'?`${minutes} min`:`${minutes} د`}
function yahyaAssistantListAnswer(question){
  const list=yahyaAssistantFindList(question);if(!list)return false;
  const en=lang==='en';
  if(list.id==='needappt'){yahyaAssistantNeedAppointment(true);return true}
  if(list.id==='late'){yahyaAssistantLateReminder(true);return true}
  if(list.id==='tasks'){yahyaAssistantTaskReminder(true);return true}
  const day=(patients||[]).filter(p=>!['cancel','left'].includes(p.status)).slice().sort((a,b)=>String(a.start||'').localeCompare(String(b.start||'')));
  const picked=list.id==='next'?day.filter(p=>['waiting','late'].includes(p.status)).slice(0,1):day.filter(list.pick);
  const title=en?list.en:list.ar;
  if(!picked.length){yahyaAssistantAddMessage(en?`${title}: none right now.`:`${title}: لا أحد الآن.`);return true}
  yahyaAssistantAddMessage(en?`${title}: ${picked.length}. Tap a name for the quick summary.`:`${title}: ${picked.length}. اضغط الاسم لعرض ملخصه العاجل.`);
  yahyaAssistantAddActions(picked.slice(0,12).map(patient=>{
    const waited=list.id==='arrived'&&Number(patient.arrivedAt||0)>0?` · ${yahyaAssistantMinutes(Date.now()-Number(patient.arrivedAt))}`:'';
    return{label:`${patient.name||'—'}${patient.start?` · ${patient.start}`:''}${waited}`,run:()=>yahyaAssistantPatientCard(patient)};
  }));
  if(picked.length>12)yahyaAssistantAddMessage(en?`…and ${picked.length-12} more in the list on screen.`:`…و${picked.length-12} آخرون في القائمة على الشاشة.`);
  return true;
}
// بطاقة ملخص عاجل للمريض بدل النص الطويل. لا مبالغ.
function yahyaAssistantPatientCard(patient){
  const box=$('yahyaAssistantMessages');if(!box||!patient)return;
  const en=lang==='en',identity=typeof patientWithDirectoryIdentity==='function'?patientWithDirectoryIdentity(patient):patient,record={...patient,...identity};
  const plan=effectiveTreatmentPlanStatus(record)||'',payment=paymentStage(record),lab=patientLabCases(record,{activeOnly:false}).filter(item=>!['delivered_patient','cancelled'].includes(item.status));
  const paymentText=Number(record.paymentNotRequiredAt||0)>0?(en?'No payment required':'لا دفعة مطلوبة'):({requested:en?'Awaiting collection':'بانتظار التحصيل',received:en?'Order received':'استُلم أمر الدفع',completed:en?'Paid':'تم الدفع'}[payment]||(en?'No payment order':'لا أمر دفع'));
  const pending=[];
  if(!String(record.file||'').trim()||isZeroFileNumber(record.file))pending.push(en?'file number':'رقم الملف');
  if(!record.phone&&!record.mobile)pending.push(en?'mobile':'الجوال');
  if(!plan)pending.push(en?'treatment plan':'خطة علاجية');
  if(payment==='requested')pending.push(en?'collect payment':'تحصيل الدفع');
  if(lab.length)pending.push(en?'lab follow-up':'متابعة المعمل');
  const card=document.createElement('div');card.className='yahya-card';
  const line=(icon,label,value)=>{const row=document.createElement('p');const head=document.createElement('span');head.textContent=`${icon} ${label}`;const body=document.createElement('b');body.textContent=value;row.append(head,body);return row};
  const head=document.createElement('header');const name=document.createElement('strong');name.textContent=record.name||(en?'Unnamed':'بدون اسم');const status=document.createElement('em');status.textContent=yahyaAssistantPatientLabel(record);status.dataset.status=String(record.status||'waiting');head.append(name,status);
  card.append(head,
    line('🕒',en?'Appointment':'الموعد',record.start?`${record.start}${record.end?`–${record.end}`:''}`:'—'),
    line('📁',en?'File':'الملف',`${record.file||'—'}${record.phone||record.mobile?` · ${record.phone||record.mobile}`:''}`),
    line('🦷',en?'Procedure':'الإجراء',record.procedure||'—'),
    line('📋',en?'Plan':'الخطة',plan?(en?plan:planStatusText(plan)):(en?'None':'لا توجد')),
    line('💳',en?'Payment':'الدفع',paymentText),
    line('🧪',en?'Lab':'المعمل',lab.length?(en?`${lab.length} open`:`${lab.length} مفتوحة`):(en?'None':'لا شيء')));
  if(pending.length){const todo=document.createElement('p');todo.className='yahya-card-todo';todo.textContent=`⚠ ${en?'Needs':'يحتاج'}: ${pending.join(en?', ':'، ')}`;card.appendChild(todo)}
  box.appendChild(card);box.scrollTop=box.scrollHeight;
}
// التذكير بمن طلب موعدًا ولم يُحجز له (من قائمة «يحتاج موعد» نفسها، للإدارة فقط)
const yahyaAssistantReminderState={at:0,count:-1};
function yahyaAssistantNeedAppointment(asked=false){
  const en=lang==='en';
  if(!yahyaAssistantIsAdmin()||VIEW_MODE!=='admin'){if(asked)yahyaAssistantAddMessage(en?'Appointment requests are followed from the administration screen.':'طلبات المواعيد تُتابَع من شاشة الإدارة.');return false}
  const items=needAppointmentItems();
  if(!items.length){if(asked)yahyaAssistantAddMessage(en?'Nobody is waiting for an appointment ✓':'لا أحد ينتظر موعدًا الآن ✓');return false}
  const oldest=items.reduce((min,entry)=>Math.min(min,Number(entry.item.createdAt||Date.now())),Date.now()),age=needAppointmentAge(oldest),urgent=items.filter(entry=>entry.item.source==='doctor_earliest').length;
  yahyaAssistantAddMessage(en
    ?`Reminder: ${items.length} patient${items.length===1?'':'s'} asked for an appointment and ${items.length===1?'is':'are'} not booked yet${urgent?` (${urgent} urgent from the doctor)`:''}. Oldest: ${age.text||'today'}.`
    :`تذكير: ${items.length===1?'مريض واحد طلب موعدًا ولم يُحجز له':items.length===2?'مريضان طلبا موعدًا ولم يُحجز لهما':`${items.length} مرضى طلبوا موعدًا ولم يُحجز لهم`} بعد${urgent?` (${urgent} عاجل من الطبيب)`:''}. الأقدم: ${age.text||'اليوم'}.`);
  yahyaAssistantAddActions([
    ...items.slice(0,3).map(({item})=>({label:`＋ ${item.name||'—'}`,tone:'book',run:()=>needAppointmentAdd(item.id)})),
    {label:en?'Show the full list':'عرض القائمة كاملة',run:()=>{const card=$('needAppointmentCard');if(card&&!card.hidden){$('yahyaAssistantClose')?.click();card.scrollIntoView({behavior:'smooth',block:'start'})}else location.href='./appointment-requests.html'}}
  ]);
  yahyaAssistantReminderState.at=Date.now();yahyaAssistantReminderState.count=items.length;
  return true;
}
function yahyaAssistantReminderBadge(){
  const button=$('yahyaAssistantBtn');if(!button)return;
  document.querySelectorAll('.yahya-quick-smart[data-admin-only]').forEach(chip=>{chip.hidden=!(yahyaAssistantIsAdmin()&&VIEW_MODE==='admin')});
  const count=(yahyaAssistantIsAdmin()&&VIEW_MODE==='admin'?needAppointmentItems().length:0)+(VIEW_MODE==='admin'?yahyaAssistantLatePatients().length:0)+yahyaAssistantDueTasks().length;
  let badge=button.querySelector('.yahya-assistant-badge');
  yahyaAssistantQuietLabel();
  if(!count||yahyaAssistantIsQuiet()){badge?.remove();return}
  if(!badge){badge=document.createElement('b');badge.className='yahya-assistant-badge';button.appendChild(badge)}
  badge.textContent=String(count);badge.setAttribute('aria-label',lang==='en'?`${count} reminders: late patients and appointment requests`:`${count} تذكير: متأخرون وطلبات مواعيد`);
}
// طلب د. يحيى 2026-12-31: تذكيرات يومية — تأكيد مواعيد مرضى الغد، وإرسال مواعيد الغد للطبيب.
// تظهر في شاشة الإدارة/الاستقبال عند كون الغد يوم عمل (الأحد–الأربعاء كما في عدّاد أيام العمل)، بتوقيت الرياض. «تم» تُحفظ على هذا الجهاز لليوم فقط.
const YAHYA_DAILY_TASKS=[
  {id:'confirm',fromHour:14,ar:'تواصل مع مرضى الغد وأكّد مواعيدهم',en:'Contact tomorrow’s patients and confirm their appointments'},
  {id:'send',fromHour:20,ar:'أرسل مواعيد الغد للطبيب',en:'Send tomorrow’s appointments to the doctor'}
];
const YAHYA_TASKS_KEY='bestcare_husaina_tasks_v1';
function yahyaAssistantRiyadhDay(offsetDays=0){const d=new Date(Date.now()+3*3600000+offsetDays*86400000);return{date:d.toISOString().slice(0,10),hour:d.getUTCHours(),weekday:d.getUTCDay()}}
function yahyaAssistantTasksDone(){try{const raw=JSON.parse(localStorage.getItem(YAHYA_TASKS_KEY)||'{}');return raw.date===yahyaAssistantRiyadhDay().date&&Array.isArray(raw.done)?raw.done:[]}catch{return[]}}
function yahyaAssistantMarkTask(id){try{localStorage.setItem(YAHYA_TASKS_KEY,JSON.stringify({date:yahyaAssistantRiyadhDay().date,done:[...new Set([...yahyaAssistantTasksDone(),id])]}))}catch{}yahyaAssistantReminderBadge()}
function yahyaAssistantDueTasks(){
  if(VIEW_MODE!=='admin')return[];
  const now=yahyaAssistantRiyadhDay(),tomorrow=yahyaAssistantRiyadhDay(1);
  if(![0,1,2,3].includes(tomorrow.weekday))return[];
  const done=yahyaAssistantTasksDone();
  return YAHYA_DAILY_TASKS.filter(task=>now.hour>=task.fromHour&&!done.includes(task.id));
}
function yahyaAssistantTaskReminder(asked=false){
  const en=lang==='en',due=yahyaAssistantDueTasks(),tomorrow=yahyaAssistantRiyadhDay(1);
  if(!due.length){if(asked)yahyaAssistantAddMessage(en?'No daily reminders are due right now ✓':'لا تذكيرات يومية مستحقة الآن ✓');return false}
  due.forEach(task=>{
    yahyaAssistantAddMessage(`🔔 ${en?task.en:task.ar}`);
    yahyaAssistantAddActions([
      {label:en?'Open tomorrow’s appointments':'فتح مواعيد الغد',tone:'book',run:()=>{$('yahyaAssistantClose')?.click();if(els?.datePicker)els.datePicker.value=tomorrow.date;setDate(tomorrow.date)}},
      {label:en?'✓ Done':'✓ تم',run:()=>{yahyaAssistantMarkTask(task.id);yahyaAssistantAddMessage(en?'Marked as done for today on this device.':'سُجّلت كمنجزة لليوم على هذا الجهاز.')}}
    ]);
  });
  yahyaAssistantReminderState.taskAt=Date.now();yahyaAssistantReminderState.taskCount=due.length;
  return true;
}
// طلب د. يحيى 2026-12-31: «هدوء حسينة نصف ساعة» — تُخفى الشارة وتتوقف التذكيرات التلقائية 30 دقيقة على هذا الجهاز. السؤال المباشر يبقى يعمل.
const YAHYA_QUIET_KEY='bestcare_husaina_quiet_until',YAHYA_QUIET_MS=30*60*1000;
function yahyaAssistantQuietUntil(){try{const until=Number(localStorage.getItem(YAHYA_QUIET_KEY)||0);return until>Date.now()?until:0}catch{return 0}}
function yahyaAssistantIsQuiet(){return yahyaAssistantQuietUntil()>0}
function yahyaAssistantSetQuiet(on){
  const en=lang==='en';
  try{if(on)localStorage.setItem(YAHYA_QUIET_KEY,String(Date.now()+YAHYA_QUIET_MS));else localStorage.removeItem(YAHYA_QUIET_KEY)}catch{}
  yahyaAssistantAddMessage(on?(en?'Quiet for 30 minutes: no badge and no automatic reminders on this device. You can still ask me anything.':'هدوء لمدة 30 دقيقة: لا شارة ولا تذكيرات تلقائية على هذا الجهاز. ما زلتَ تستطيع سؤالي عن أي شيء.'):(en?'Reminders are back on.':'عادت التذكيرات.'));
  yahyaAssistantQuietLabel();yahyaAssistantReminderBadge();
}
function yahyaAssistantQuietLabel(){
  const chip=document.querySelector('.yahya-quick-quiet');if(!chip)return;
  const en=lang==='en',until=yahyaAssistantQuietUntil(),left=until?Math.max(1,Math.ceil((until-Date.now())/60000)):0;
  chip.textContent=until?(en?`🔔 End quiet (${left} min left)`:`🔔 إنهاء الهدوء (باقٍ ${left} د)`):(en?'🔕 Quiet for 30 min':'🔕 هدوء نصف ساعة');
  chip.setAttribute('aria-pressed',String(Boolean(until)));
}
function initYahyaAssistantSmart(){
  const button=$('yahyaAssistantBtn'),panel=$('yahyaAssistantPanel'),quick=document.querySelector('.yahya-assistant-quick');if(!button||!panel)return;
  // تذكير عند فتح حسينة: مرة كل 30 دقيقة، أو فور زيادة العدد
  button.addEventListener('click',()=>setTimeout(()=>{if(yahyaAssistantIsQuiet()||panel.hidden)return;const due=yahyaAssistantDueTasks().length;if(due&&(Date.now()-Number(yahyaAssistantReminderState.taskAt||0)>30*60*1000||due>Number(yahyaAssistantReminderState.taskCount||0)))yahyaAssistantTaskReminder(false)},40));
  button.addEventListener('click',()=>setTimeout(()=>{if(yahyaAssistantIsQuiet()||panel.hidden||VIEW_MODE!=='admin')return;const late=yahyaAssistantLatePatients().length;if(late&&(Date.now()-Number(yahyaAssistantReminderState.lateAt||0)>10*60*1000||late>Number(yahyaAssistantReminderState.lateCount||0)))yahyaAssistantLateReminder(false)},60));
  button.addEventListener('click',()=>setTimeout(()=>{if(yahyaAssistantIsQuiet()||panel.hidden||!yahyaAssistantIsAdmin())return;const count=needAppointmentItems().length;if(count&&(Date.now()-yahyaAssistantReminderState.at>30*60*1000||count>yahyaAssistantReminderState.count))yahyaAssistantNeedAppointment(false)},80));
  if(quick){
    const chips=[['من وصل؟','Who arrived?'],['من بقي؟','Who is left?'],['تذكيراتي','My reminders'],['المتأخرون','Late patients'],['الدفع المعلق','Pending payments'],['يحتاج موعد','Needs appointment','admin']];
    chips.forEach(([ar,en,scope])=>{const chip=document.createElement('button');chip.type='button';chip.className='yahya-quick-smart';if(scope==='admin'){chip.dataset.adminOnly='1';chip.hidden=!(yahyaAssistantIsAdmin()&&VIEW_MODE==='admin')}chip.dataset.ar=ar;chip.dataset.en=en;chip.textContent=lang==='en'?en:ar;chip.addEventListener('click',()=>{const question=lang==='en'?en:ar;yahyaAssistantAddMessage(question,'user');yahyaAssistantAnswer(ar)});quick.appendChild(chip)});
    const quiet=document.createElement('button');quiet.type='button';quiet.className='yahya-quick-quiet';quiet.addEventListener('click',()=>yahyaAssistantSetQuiet(!yahyaAssistantIsQuiet()));quick.appendChild(quiet);yahyaAssistantQuietLabel();
    new MutationObserver(yahyaAssistantQuietLabel).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    new MutationObserver(()=>quick.querySelectorAll('.yahya-quick-smart').forEach(chip=>{chip.textContent=lang==='en'?chip.dataset.en:chip.dataset.ar})).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  }
  yahyaAssistantReminderBadge();
  setInterval(()=>{if(!document.hidden)yahyaAssistantReminderBadge()},60000);
}
function yahyaAssistantAnswer(question){
  if(yahyaAssistantListAnswer(question)||yahyaAssistantPageAnswer(question))return;
  const named=yahyaAssistantFindPatient(question);if(named){yahyaAssistantPatientCard(named);return}
  const patientAnswer=yahyaAssistantPatientAnswer(question);if(patientAnswer){yahyaAssistantAddMessage(patientAnswer);return}
  const entry=yahyaAssistantMatch(question),en=lang==='en';
  if(!entry){yahyaAssistantAddMessage(en?'I can help with patients, appointments, sync, plans, payments, lab, prescriptions, reviews, statistics, language, theme, and sign-in. Try one of these topics.':'أستطيع مساعدتك في المرضى والمواعيد والمزامنة والخطط والدفع والمعمل والوصفات والتقييمات والإحصائيات واللغة والمظهر وتسجيل الدخول. جرّب كتابة موضوع السؤال بوضوح.');return}
  yahyaAssistantAddMessage(yahyaAssistantText(entry));
  if(entry.action){const action=document.createElement('button');action.type='button';action.className='yahya-message-action';action.textContent=en?entry.actionEn:entry.actionAr;action.addEventListener('click',()=>{if(!yahyaAssistantOpenTarget(entry.action)){yahyaAssistantAddMessage(en?'This control is not available in the current view. Use the relevant page from the menu.':'هذا الخيار غير متاح في العرض الحالي. افتح القسم المناسب من القائمة.')}});$('yahyaAssistantMessages').appendChild(action);$('yahyaAssistantMessages').scrollTop=$('yahyaAssistantMessages').scrollHeight}
}
function initYahyaAssistant(){
  const button=$('yahyaAssistantBtn'),panel=$('yahyaAssistantPanel'),close=$('yahyaAssistantClose'),form=$('yahyaAssistantForm'),input=$('yahyaAssistantInput');if(!button||!panel||!close||!form||!input)return;
  yahyaAssistantLabels();yahyaAssistantAddMessage(lang==='en'?'Hello, I am Hassina. Ask me about any dashboard icon or procedure, and I will guide you step by step.':'مرحباً، أنا حسينة. اسأليني عن أي أيقونة أو إجراء في الداشبورد وسأرشدك خطوة بخطوة.');
  let idleTimer=0,lastActivityAt=0;
  const scheduleIdle=()=>{clearTimeout(idleTimer);if(!panel.hidden)return;idleTimer=setTimeout(()=>button.classList.add('is-idle'),5000)};
  const wakeAssistant=(force=false)=>{const now=Date.now();button.classList.remove('is-idle');if(force||now-lastActivityAt>500){lastActivityAt=now;scheduleIdle()}};
  const setOpen=open=>{panel.hidden=!open;panel.setAttribute('aria-hidden',String(!open));button.setAttribute('aria-expanded',String(open));button.classList.remove('is-idle');clearTimeout(idleTimer);if(open){yahyaAssistantLabels();setTimeout(()=>input.focus(),30)}else scheduleIdle()};
  const closeAssistant=event=>{event?.preventDefault();event?.stopPropagation();setOpen(false);button.focus()};
  button.addEventListener('click',()=>{wakeAssistant(true);setOpen(panel.hidden)});button.addEventListener('pointerenter',()=>wakeAssistant(true));close.addEventListener('click',closeAssistant);close.addEventListener('pointerup',closeAssistant);
  document.addEventListener('click',event=>{if(event.target.closest('#yahyaAssistantClose'))closeAssistant(event)});
  form.addEventListener('submit',event=>{event.preventDefault();const question=input.value.trim();if(!question)return;yahyaAssistantAddMessage(question,'user');input.value='';yahyaAssistantAnswer(question)});
  document.querySelectorAll('[data-yahya-question]').forEach(quick=>quick.addEventListener('click',()=>{const question=quick.dataset.yahyaQuestion||'';yahyaAssistantAddMessage(question,'user');yahyaAssistantAnswer(question)}));
  document.addEventListener('pointermove',()=>wakeAssistant(),{passive:true});document.addEventListener('touchstart',()=>wakeAssistant(true),{passive:true});document.addEventListener('scroll',()=>wakeAssistant(),{passive:true});
  document.addEventListener('keydown',event=>{wakeAssistant();if(event.key==='Escape'&&!panel.hidden)setOpen(false)});
  scheduleIdle();
}
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferredInstallPrompt=event;if(!isStandalone())$('installBtn').hidden=false});
window.addEventListener('appinstalled',()=>{$('installBtn').hidden=true;toast('تم التثبيت','أصبح Best Care Flow متاحًا كتطبيق على الجهاز')});
mountAdminQuickPlanInbox();
$('adminQuickPlanRefresh')?.addEventListener('click',()=>refreshAdminQuickPlanInbox());
$('adminQuickPlanLists')?.addEventListener('click',async event=>{
  const deleteButton=event.target.closest('[data-admin-quick-delete]');if(deleteButton){await deleteAdminQuickPlan(deleteButton.dataset.adminQuickDelete);return}
  const button=event.target.closest('[data-admin-quick-note]');if(!button||!adminQuickPlanActive())return;
  const plan=adminQuickPlans.plans.find(item=>String(item.id)===button.dataset.adminQuickNote);
  const note=String((lang==='en'?plan?.patientFileSummaryEn:plan?.patientFileSummaryAr)||plan?.outputOverrides?.clinicalNote||plan?.clinicalNote||'').trim();if(!note)return;
  const copy=adminQuickPlanCopy();try{await navigator.clipboard.writeText(note);toast(copy.copied,'')}catch{toast(copy.copyFailed,'')}
});
if('BroadcastChannel' in window){
  const quickPlanInboxChannel=new BroadcastChannel('bestcare-quick-plans');
  quickPlanInboxChannel.addEventListener('message',event=>{if(['submitted','deleted'].includes(event.data?.type)&&event.data.clinicId===ACTIVE_CLINIC_ID)refreshAdminQuickPlanInbox()});
}
window.addEventListener('focus',()=>{if(adminQuickPlanActive())refreshAdminQuickPlanInbox()});
window.addEventListener('online',()=>{if(adminQuickPlanActive())refreshAdminQuickPlanInbox()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(adminQuickPlans.timer);else if(adminQuickPlanActive())refreshAdminQuickPlanInbox()});
selectedDate=new URLSearchParams(location.search).get('date')||today();
els.datePicker.value=selectedDate;
applyViewMode();
setupModernAdminMetrics();
setupModernSidebarScroll();
applyLang();
setupAdminDateSwipe();
initYahyaAssistant();initYahyaAssistantSmart();
initAuth();
if(!isStandalone())$('installBtn').hidden=false; // زر التثبيت ظاهر على كل الأجهزة ما دام التطبيق غير مفتوح كتطبيق مثبّت
resetPatientForm(false);
updateClock();
setInterval(updateClock,1000);
registerPwa();
disablePreviewPushSubscription()
  .then(refreshPushSubscriptionState)
  .catch(error=>console.warn('Push state refresh failed',error));

})();
