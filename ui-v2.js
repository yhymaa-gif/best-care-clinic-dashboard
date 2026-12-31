/* واجهة v2: تعرض قوالب المسودة المعتمدة كما هي وتغذّيها ببيانات التطبيق الحالية.
   القراءة من BestCareBridge.snapshot()، وكل فعل يمر بدوال الجسر أي بمسارات الحفظ والمزامنة القائمة. */
(()=>{
'use strict';
const B=window.BestCareBridge,ENGINE=window.BestCareEngine,TPL=window.BestCareTemplates;
const doc=document,body=doc.body,app=doc.querySelector('.app');
if(!B||!ENGINE||!TPL)return;
const scopedCss=()=>TPL.css.split('\n').map(rule=>rule.startsWith('@')?rule:rule.split(',').map(sel=>`.v2-root ${sel.trim()}`).join(',')).join('\n');
const style=doc.createElement('style');
style.textContent=scopedCss();
doc.head.append(style);
/* شاشة الدخول بقالب المسودة: حقول الدخول الحقيقية نفسها تُنقل إلى القالب، والدخول يتم بالزر الحالي ومنطقه */
(()=>{
  const gate=doc.getElementById('authGate'),user=doc.getElementById('authUsername'),pass=doc.getElementById('authPassword'),go=doc.getElementById('authRequestBtn'),error=doc.getElementById('authError');
  if(!gate||!user||!pass||!go||!TPL.login)return;
  const host=doc.createElement('div');host.id='v2Login';host.className='v2-root';gate.insertBefore(host,gate.firstChild);body.classList.add('v2-login');
  let mode='pw',otpStage='contact',otpNote='',otpBusy=false;
  const contact=doc.createElement('input');contact.id='v2LoginContact';contact.type='email';contact.autocomplete='email';contact.inputMode='email';contact.dir='ltr';contact.maxLength=80;
  const code=doc.createElement('input');code.id='v2LoginCode';code.type='text';code.inputMode='numeric';code.autocomplete='one-time-code';code.dir='ltr';code.maxLength=4;
  const AR_ERRORS={'Invalid or expired code':'الرمز غير صحيح أو منتهي.','SMS provider is not configured':'خدمة الرسائل النصية غير مهيأة في الخادم — استخدم البريد أو كلمة المرور.','Email provider is not configured':'خدمة البريد غير مهيأة في الخادم — استخدم الجوال أو كلمة المرور.','Account unavailable':'الحساب غير متاح أو موقوف.'};
  const arError=text=>doc.documentElement.lang==='en'?text:(AR_ERRORS[text]||text);
  const otpSubmit=async()=>{
    if(otpBusy)return;otpBusy=true;loginView.update();
    const e=doc.documentElement.lang==='en';
    if(otpStage==='contact'){const r=await B.requestLoginCode(user.value,contact.value);otpBusy=false;if(r.ok){otpStage='code';otpNote=e?'If the details match an account, a 4-digit code was emailed (check spam). Not received? Tap «Email code» to request again.':'إن طابقت البيانات حسابًا فقد أُرسل رمز من 4 أرقام إلى بريدك (راجع الرسائل غير المرغوبة). لم يصل؟ اضغط «رمز تحقق بالبريد» لطلبه مجددًا.';code.value=''}else otpNote='⚠ '+arError(r.error)}
    else{const r=await B.verifyLoginCode(code.value);otpBusy=false;if(!r.ok)otpNote='⚠ '+arError(r.error)}
    loginView.update();place();if(otpStage==='code')code.focus();
  };
  const DAYS=[['الأحد','Sunday'],['الإثنين','Monday'],['الثلاثاء','Tuesday'],['الأربعاء','Wednesday'],['الخميس','Thursday'],['الجمعة','Friday'],['السبت','Saturday']],MONTHS=[['يناير','January'],['فبراير','February'],['مارس','March'],['أبريل','April'],['مايو','May'],['يونيو','June'],['يوليو','July'],['أغسطس','August'],['سبتمبر','September'],['أكتوبر','October'],['نوفمبر','November'],['ديسمبر','December']];
  const loginValues=()=>{
    const e=doc.documentElement.lang==='en',L=(a,b)=>e?b:a,otp=mode==='otp',d=new Date(),k=e?1:0;
    const tab=(key,label)=>{const on=(key==='otp')===otp;return {label,on,bg:on?'#ffffff':'transparent',fg:on?'#173d30':'#55695f',sh:on?'0 2px 8px rgba(23,61,48,.14)':'none',pick:()=>{mode=key;otpStage='contact';otpNote='';loginView.update();place()}}};
    return {dir:e?'ltr':'rtl',langBtn:e?'العربية':'English',toggleLang:()=>doc.getElementById('langBtn')?.click(),
      brand:L('عيادات أفضل عناية الاستشارية للأسنان','Best Care Dental Clinics'),tagline:L('لوحة تشغيل العيادات — الدور، الخطط، والمتابعة في مكان واحد.','Clinic operations — queue, plans and follow-up in one place.'),
      today:`${DAYS[d.getDay()][k]} ${d.getDate()} ${MONTHS[d.getMonth()][k]} ${d.getFullYear()} · ${L('أبها','Abha')}`,secure:L('اتصال آمن · الجلسة تنتهي تلقائيًا عند عدم الاستخدام','Secure connection · the session ends when idle'),
      welcome:L('تسجيل الدخول','Sign in'),modes:[], /* الدخول برمز التحقق أُلغي من صفحة الدخول (لا يعمل حاليًا) — الدخول بكلمة المرور فقط */
      userLabel:L('اسم المستخدم','Username'),passLabel:otp?(otpStage==='code'?L('رمز التحقق','Verification code'):L('البريد الإلكتروني المسجّل','Registered email')):L('كلمة المرور','Password'),
      cta:otpBusy?L('جارٍ…','Working…'):otp?(otpStage==='code'?L('تحقق ودخول','Verify and sign in'):L('إرسال الرمز','Send code')):L('دخول','Sign in'),
      error:otp?otpNote:(error?.textContent||''),
      submit:()=>{if(mode==='otp'){otpSubmit();return}go.click()},
      foot:L('بعد الدخول تظهر لك المهام المسموحة لحسابك. نسيت كلمة المرور؟ اطلب إعادة تعيينها من الإدارة.','After signing in you see the tasks your account allows. Forgot your password? Ask administration to reset it.')};
  };
  const loginView=ENGINE.mount(host,TPL.login,loginValues);
  // طلب د. يحيى 2026-12-31: عبارة «فكرة وتطوير يحيى هادي» في شاشة الدخول (تُضاف بعد كل إعادة رسم، بلا تعديل القالب المولَّد)
  const loginCredit=()=>{const en=doc.documentElement.lang==='en',anchor=[...host.querySelectorAll('span')].find(s=>!s.children.length&&/· (أبها|Abha)$/.test(s.textContent));if(!anchor)return;let credit=anchor.parentElement.querySelector('.v2-login-credit');if(!credit){credit=doc.createElement('span');credit.className='v2-login-credit';credit.style.cssText='font-weight:700;font-size:14px;color:#e9d48a;letter-spacing:.2px';anchor.parentElement.insertBefore(credit,anchor)}credit.textContent=en?'Concept and development: Yahya Hadi':'فكرة وتطوير يحيى هادي'};
  {const update=loginView.update.bind(loginView);loginView.update=()=>{update();loginCredit()};loginCredit()}
  const place=()=>{
    const u=host.querySelector('[data-keep="username"]'),p=host.querySelector('[data-keep="password"]');
    const field=mode==='otp'?(otpStage==='code'?code:contact):pass;
    if(u&&user.parentElement!==u)u.appendChild(user);
    if(p&&field.parentElement!==p){[pass,contact,code].forEach(node=>{if(node!==field&&node.parentElement===p)(node===pass?doc.getElementById('authRequestStep'):doc.createDocumentFragment()).appendChild(node)});p.appendChild(field)}
    const e=doc.documentElement.lang==='en';user.placeholder=e?'Enter your username':'اكتب اسم المستخدم';pass.placeholder='••••••••';contact.placeholder='05XXXXXXXX / name@example.com';code.placeholder='••••';
  };
  place();
  pass.addEventListener('keydown',event=>{if(event.key==='Enter'&&mode==='pw')go.click()});
  [contact,code].forEach(node=>node.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();otpSubmit()}}));
  if(error)new MutationObserver(()=>loginView.update()).observe(error,{childList:true,characterData:true,subtree:true});
  new MutationObserver(()=>{loginView.update();place()}).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
})();
if(!app||doc.getElementById('v2Root'))return;
const query=new URLSearchParams(location.search);
const DESK=query.get('view')==='admin'&&query.get('desk')==='reception';
/* نبض العيادات صفحة مستقلة: ?view=admin&pulse=1 */
const PULSE=query.get('view')==='admin'&&query.get('pulse')==='1'&&!DESK;
if(PULSE)body.classList.add('v2-pulse-page');
body.classList.add('ui-v2');if(DESK)body.classList.add('desk-reception');
/* الواجهة الإدارية «الحديثة» القديمة تخفي شريط المهام (صفحة الطبيب/الإدارة…) وقائمتها الجانبية مخفية في v2،
   فمن اختارها سابقًا على الكمبيوتر يفقد التنقل تمامًا. v2 تعتمد شريط المهام دائمًا. */
const dropModern=()=>{if(body.classList.contains('admin-layout-modern'))body.classList.remove('admin-layout-modern')};
dropModern();new MutationObserver(dropModern).observe(body,{attributes:true,attributeFilter:['class']});

const root=doc.createElement('section');root.id='v2Root';root.className='v2-root hide-screen';
app.insertBefore(root,app.firstChild);

const en=()=>B.snapshot().lang==='en';
const T=(ar,e)=>en()?e:ar;
/* طلب المالك 2026-12-12: «تقدم الخطة العلاجية» بدل أيقونة الخطة السريعة. البيانات تُجلب عند فتح اللوحة فقط (لا استطلاع)،
   وآخر نتيجة تُحفظ في الذاكرة لرسم الحلقة «3/8» في الصف حتى إعادة تحميل الصفحة. لا خطة ← زر «إضافة خطة سريعة» كما كان. */
const progressCache=new Map();
function quickProgressText(id,long=false){const v=progressCache.get(id);if(v&&v.total)return long?T(`أُنجز ${v.done} من ${v.total} — اضغط للتفاصيل`,`${v.done} of ${v.total} done — tap for details`):`${v.done}/${v.total}`;if(progressCache.has(id)&&!v)return long?T('لا خطة بعد — إضافة خطة سريعة','No plan yet — add a quick plan'):T('＋ خطة','＋ Plan');return long?T('عرض المنجز والمتبقي','Show done and remaining'):T('التقدم','Progress')}
function quickProgressRing(id){const v=progressCache.get(id),C=2*Math.PI*9,frac=v&&v.total?v.done/v.total:0;return{quick_dash:`${(C*frac).toFixed(1)} ${C.toFixed(1)}`,quick_tick:v&&v.total&&v.done>=v.total?'1':'0',quick_text:quickProgressText(id)}}
function openPlanProgress(id){
  const lang=en()?'en':'ar';
  const fallback=()=>B.openQuickPlan(id);
  if(!B.planProgressContext){fallback();return}
  import('./plan-progress-view.js?v=20261231-link').then(m=>m.openProgressPanel({lang,load:()=>B.planProgressContext(id),
    onProgress:value=>{progressCache.set(id,value);refresh()},
    actions:{addPlan:fallback,costed:()=>B.openPlan(id),review:plan=>B.openQuickPlanReview&&B.openQuickPlanReview(id,plan),record:B.snapshot().view==='clinic'?()=>B.openPayment(id):null}})).catch(fallback);
}
const pad=v=>String(v).padStart(2,'0');
/* صيغة 12 ساعة للعرض فقط (طلب د. يحيى 2026-12-29): البيانات والفرز والإدخال تبقى 24 ساعة */
const h12=v=>{const m=/^(\d{1,2}):(\d{2})/.exec(String(v||''));if(!m)return String(v||'');const h=Number(m[1]);return `${h%12||12}:${m[2]} ${en()?(h<12?'AM':'PM'):(h<12?'ص':'م')}`};
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parseIso=v=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||'');return m?new Date(+m[1],+m[2]-1,+m[3]):new Date()};
const DAYS_AR=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'],DAYS_EN=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],SHORT_EN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const MONTHS_AR=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'],MONTHS_EN=['January','February','March','April','May','June','July','August','September','October','November','December'];
const dayName=i=>(en()?DAYS_EN:DAYS_AR)[i],monthName=i=>(en()?MONTHS_EN:MONTHS_AR)[i];
const fmt=ms=>{const t=Math.max(0,Math.floor(ms/1000)),h=Math.floor(t/3600);return (h?h+':'+pad(Math.floor(t%3600/60)):pad(Math.floor(t/60)))+':'+pad(t%60)};
const mins=ms=>Math.max(1,Math.round(ms/60000));
const tone=ms=>ms>=3600000?'#b3261e':ms>=1800000?'#b26a00':'#176344';
const isWork=d=>d.getDay()<=3; /* أيام الحضور المعتمدة في المسودة: الأحد إلى الأربعاء */
const WAITING=['waiting','late'],LIVE=['arrived','early_arrival','active','asks_delay'],CANCELLED=['cancel','left'];
const ui={sort:'need',sumOpen:false,statsOpen:false,filter:'all',period:'week',open:new Set(),stats:{},statsState:{},deskFilter:'all',previous:new Map(),paidTouched:new Set()};
let view=null;
const refresh=()=>{if(view)view.update()};

/* ملخص الأسبوع/الشهر من /api/statistics (للإدارة فقط). طلب واحد لكل فترة ويُعاد بعد عشر دقائق عند الحاجة. */
function periodRange(period){
  const now=new Date(),to=iso(now);
  const from=period==='week'?iso(new Date(now.getFullYear(),now.getMonth(),now.getDate()-now.getDay())):iso(new Date(now.getFullYear(),now.getMonth(),1));
  return {from,to};
}
function loadStats(period,snapshot){
  const key=`${period}:${snapshot.clinicId}`,state=ui.statsState[key];
  if(snapshot.role!=='admin'||!snapshot.ready)return;
  if(state&&(state.loading||Date.now()-state.at<600000))return;
  ui.statsState[key]={loading:true,at:Date.now()};
  const {from,to}=periodRange(period);
  fetch(`/api/statistics?from=${from}&to=${to}&clinic=${encodeURIComponent(snapshot.clinicId)}&compare=1`,{credentials:'include',cache:'no-store'})
    .then(response=>response.ok?response.json():null)
    .then(data=>{ui.statsState[key]={loading:false,at:Date.now()};if(data&&data.summary){ui.stats[key]=data;refresh()}})
    .catch(()=>{ui.statsState[key]={loading:false,at:Date.now()}});
}
function summaryValues(snapshot,list){
  const period=ui.period,data=ui.stats[`${period}:${snapshot.clinicId}`];
  const kdef=[['done',T('مرضى مكتملون','Completed patients'),'#176344','#e8f6ee','#125c3b'],['att',T('نسبة الحضور','Attendance rate'),'#2e7dd1','#eaf4fb','#1d4f91'],['avg',T('متوسط مدة الزيارة','Average visit'),'#d98a00','#fff4df','#7a4b06'],['can',T('مواعيد ملغاة','Cancelled'),'#b3261e','#fde9e6','#8f2418']];
  let sample,title,hint,axis;
  const min=T(' د',' min');
  if(data){
    const s=data.summary,prev=data.previous?.summary,daily=Array.isArray(data.daily)?data.daily:[];
    const groups=period==='week'?daily.map(d=>[d]):daily.reduce((acc,d,i)=>{const w=Math.floor(i/7);(acc[w]=acc[w]||[]).push(d);return acc},[]);
    const sum=(g,k)=>g.reduce((a,d)=>a+Number(d[k]||0),0);
    const bars=fn=>{const v=groups.slice(-4).map(fn);while(v.length<4)v.unshift(0);return v};
    const signed=(n,suffix='')=>`${n>0?'+':n<0?'−':''}${Math.abs(n)}${suffix}`;
    const prior=period==='week'?T('عن الأسبوع الماضي','vs last week'):T('عن الفترة السابقة','vs previous period');
    sample={
      done:[String(s.completed),prev?(prev.completed?signed(Math.round((s.completed-prev.completed)/prev.completed*100),'% ')+prior:signed(s.completed-prev.completed,' ')+prior):'—',bars(g=>sum(g,'completed'))],
      att:[`${s.completionRate}%`,prev?signed(s.completionRate-prev.completionRate,T(' نقاط',' pts')):'—',bars(g=>{const a=sum(g,'appointments')-sum(g,'cancelled');return a>0?Math.round(sum(g,'completed')/a*100):0})],
      avg:[s.stayMeasured?`${s.averageStayMinutes}${min}`:'—',prev&&prev.stayMeasured&&s.stayMeasured?signed(s.averageStayMinutes-prev.averageStayMinutes,min):'—',bars(g=>{const m=sum(g,'stayMeasured');return m?Math.round(sum(g,'stayTotalMinutes')/m):0})],
      can:[String(s.cancelled),prev?signed(s.cancelled-prev.cancelled):'—',bars(g=>sum(g,'cancelled'))]
    };
    title=period==='week'?T('ملخص هذا الأسبوع','This week'):T('ملخص هذا الشهر','This month');
    hint=T(`محسوب من بيانات العيادة الفعلية · ${data.from} ← ${data.to}`,`From clinic data · ${data.from} → ${data.to}`);
    axis=period==='week'?T('آخر الأيام حتى اليوم','Latest days to today'):T('أسابيع الشهر حتى اليوم','Weeks of the month to date');
  }else{
    const done=list.filter(p=>p.status==='done'),cancelled=list.filter(p=>CANCELLED.includes(p.status)),active=list.length-cancelled.length;
    const stays=done.filter(p=>p.timerStart&&p.completedAt>=p.timerStart).map(p=>p.completedAt-p.timerStart);
    sample={done:[String(done.length),T('اليوم','Today'),[0,0,0,done.length]],att:[active?`${Math.round(done.length/active*100)}%`:'—',T('اليوم','Today'),[0,0,0,active?Math.round(done.length/active*100):0]],avg:[stays.length?`${mins(stays.reduce((a,b)=>a+b,0)/stays.length)}${min}`:'—',T('اليوم','Today'),[0,0,0,stays.length?mins(stays.reduce((a,b)=>a+b,0)/stays.length):0]],can:[String(cancelled.length),T('اليوم','Today'),[0,0,0,cancelled.length]]};
    title=T('ملخص اليوم','Today’s summary');
    hint=snapshot.role==='admin'?T('جارٍ تحميل ملخص الفترة من بيانات العيادة…','Loading the period summary…'):T('أرقام اليوم المعروض فقط','Selected day only');
    axis=T('اليوم','Today');
  }
  const kpis=kdef.map(([key,label,color,tint,ink])=>{const d=sample[key],max=Math.max(1,...d[2]),o={};
    d[2].forEach((v,i)=>{o['b'+(i+1)]=Math.round(v/max*100);o['o'+(i+1)]=i===d[2].length-1?1:0.55});
    return {label,color,tint,ink,value:d[0],delta:d[1],axis,...o}});
  const periods=[['week',T('الأسبوع','Week')],['month',T('الشهر','Month')]].map(([key,label])=>({label,on:ui.period===key,bg:ui.period===key?'#173d30':'transparent',fg:ui.period===key?'#ffffff':'#173d30',pick:()=>{ui.period=key;loadStats(key,B.snapshot());refresh()}}));
  return {kpis,periods,sumTitle:title,sumHint:hint};
}

/* أيام فيها مواعيد (طلب المالك 2026-12-12): قراءة واحدة لكل شهر عند الحاجة، تُحفظ 10 دقائق، دون استطلاع جديد */
const monthDays={};
function daysFor(clinicId,month){
  const key=`${clinicId}:${month}`,entry=monthDays[key];
  if(!entry||(!entry.loading&&Date.now()-entry.at>600000)){
    monthDays[key]={...(entry||{days:null}),loading:true,at:Date.now()};
    fetch(`/api/state?clinic=${encodeURIComponent(clinicId)}&month=${month}`,{credentials:'include',cache:'no-store'})
      .then(r=>r.ok?r.json():null).then(data=>{monthDays[key]={loading:false,at:Date.now(),days:data&&data.days&&typeof data.days==='object'?data.days:(monthDays[key].days||{})};refresh()})
      .catch(()=>{monthDays[key]={...monthDays[key],loading:false,at:Date.now(),days:monthDays[key].days||{}}});
  }
  return monthDays[key].days;
}
function pickDateDialog(current){
  const input=doc.createElement('input');input.type='date';input.className='v2-pickdate-input';input.value=current;input.setAttribute('aria-hidden','true');input.tabIndex=-1;
  input.style.cssText='position:fixed;inset-inline-start:50%;top:40%;width:1px;height:1px;opacity:0;border:0;padding:0';
  doc.body.append(input);
  const done=()=>setTimeout(()=>input.remove(),0);
  input.addEventListener('change',()=>{if(/^\d{4}-\d{2}-\d{2}$/.test(input.value))B.setDate(input.value);done()},{once:true});
  input.addEventListener('blur',done,{once:true});
  try{if(typeof input.showPicker==='function')input.showPicker();else{input.focus();input.click()}}catch{input.focus();input.click()}
}
/* اسم مختصر للعرض (اعتماد د. يحيى 2026-12-27): الأول والأخير، مع الحفاظ على المركّبات (عبد الله، آل هادي، أبو…). الاسم الكامل يبقى في العنوان وعند فتح الصف. */
const NAME_JOIN=new Set(['ال','آل','أبو','ابو','أبا','بن','ابن','بنت','عبد','أم','ام']);
function shortPatientName(full){
  const parts=String(full||'').trim().split(/\s+/).filter(Boolean);if(parts.length<=2)return parts.join(' ');
  const first=NAME_JOIN.has(parts[0])&&parts.length>3?parts.slice(0,2):parts.slice(0,1);
  let from=parts.length-1;while(from>first.length&&NAME_JOIN.has(parts[from-1]))from--;
  return [...first,...parts.slice(from)].join(' ');
}
function mainValues(){
  const snapshot=B.snapshot(),now=new Date(),nowMs=Date.now();
  loadStats(ui.period,snapshot);
  const byTime=snapshot.patients.slice().sort((a,b)=>String(a.start).localeCompare(String(b.start)));
  const timeIndex=new Map(byTime.map((p,i)=>[p.id,i+1]));
  /* ترتيب «حسب الحاجة»: عند الطبيب ← في العيادة ← متأخر ← منتظر ← مكتمل ← ملغي؛ وداخل كل فئة بالوقت. «حسب الوقت» كما كان. */
  const needRank=p=>p.status==='active'?0:LIVE.includes(p.status)?1:p.status==='late'?2:WAITING.includes(p.status)?3:p.status==='done'?4:5;
  const list=ui.sort==='time'?byTime:byTime.slice().sort((a,b)=>needRank(a)-needRank(b));
  const elapsed=p=>LIVE.includes(p.status)?(p.timerStart?Math.max(0,nowMs-p.timerStart):0):p.status==='done'&&p.timerStart&&p.completedAt>=p.timerStart?p.completedAt-p.timerStart:0;
  const inClinic=list.filter(p=>LIVE.includes(p.status)),waiting=list.filter(p=>WAITING.includes(p.status)),done=list.filter(p=>p.status==='done');
  const longest=inClinic.reduce((a,p)=>Math.max(a,elapsed(p)),0);
  const measured=done.map(elapsed).filter(Boolean),avg=measured.length?measured.reduce((a,b)=>a+b,0)/measured.length:0;
  const look=[['#f4f7f5','#e0e8e3','#5d7268'],['#176344','#176344','#ffffff'],['#fff4df','#f0c48c','#7a4b06'],['#fde9e6','#e2867a','#b3261e']];
  const names={plan:T('الخطة العلاجية','Treatment plan'),quick:T('تقدم الخطة العلاجية','Treatment plan progress'),rx:T('الوصفة','Prescription'),lab:T('المعمل','Laboratory'),endo:T('تعليمات العصب','Root-canal instructions'),urgent:T('طلب موعد عاجل','Urgent appointment')};
  /* رأس اليوم والأسبوع وحلقة أيام الحضور: كما في المسودة */
  const selected=parseIso(snapshot.date),isToday=snapshot.date===iso(now);
  const y=now.getFullYear(),mo=now.getMonth(),today=now.getDate(),last=new Date(y,mo+1,0).getDate();
  const clinicId=snapshot.clinicId||query.get('clinic')||'clinic-1',ym=d=>iso(d).slice(0,7);
  const liveCount=(snapshot.patients||[]).filter(p=>!CANCELLED.includes(p.status)).length;
  /* عدد مرضى اليوم: اليوم المعروض من البيانات الحية، وبقية الأيام من قراءة الشهر */
  const countOn=dt=>{const v=iso(dt);if(v===snapshot.date)return liveCount;const days=daysFor(clinicId,ym(dt));return days?Number(days[v]||0):0};
  const isWorkDay=dt=>countOn(dt)>0;
  /* طلب المالك 2026-12-13: عداد الحلقة = أيام العمل المتبقية في الشهر (أيام حضوره الأحد–الأربعاء، واليوم منها إن كان يوم عمل)؛
     أما «الموعد القادم» وألوان الشريط فمن الأيام التي فيها مواعيد */
  let workLeft=0,next=null;const perDay=[0,0,0,0,0,0,0];
  for(let d=today;d<=last;d++){const dt=new Date(y,mo,d);if(isWork(dt)){workLeft++;perDay[dt.getDay()]++}}
  for(let d=today+1;d<=last&&!next;d++){const dt=new Date(y,mo,d);if(isWorkDay(dt))next=dt}
  /* الشهر التالي يُقرأ فقط إذا لم يبقَ موعد في الشهر الحالي بعد تحميله */
  if(!next&&daysFor(clinicId,ym(now))){for(let d=1;d<=31&&!next;d++){const dt=new Date(y,mo+1,d);if(isWorkDay(dt))next=dt}}
  const totalWork=Array.from({length:last},(_,i)=>new Date(y,mo,i+1)).filter(isWork).length,frac=totalWork?workLeft/totalWork:0,C=2*Math.PI*36;
  const sunday=new Date(selected.getFullYear(),selected.getMonth(),selected.getDate()-selected.getDay());
  const week=DAYS_AR.map((_,i)=>{const dt=new Date(sunday.getFullYear(),sunday.getMonth(),sunday.getDate()+i),n=countOn(dt),w=n>0,value=iso(dt),t=value===iso(now),sel=value===snapshot.date&&!t;
    return {label:en()?SHORT_EN[i]:DAYS_AR[i],num:dt.getDate(),bg:sel?'#173d30':w?'#e8f6ee':'#f4f7f5',fg:sel?'#ffffff':w?'#125c3b':'#5d7268',bd:t?'#173d30':sel?'#173d30':(w?'#e8f6ee':'#f4f7f5'),aria:`${dayName(i)} ${dt.getDate()} · ${n?T(`${n} مواعيد`,`${n} appointments`):T('لا مواعيد','No appointments')}`,pick:()=>B.setDate(value)}});
  const workSelected=isWorkDay(selected);
  const head={dayName:dayName(selected.getDay()),dateText:`${selected.getDate()} ${monthName(selected.getMonth())} ${selected.getFullYear()}`,
    todayTag:isToday?(workSelected?T('يوم فيه مواعيد','Clinic day'):T('لا مواعيد اليوم','No appointments today')):(snapshot.date<iso(now)?T('يوم سابق','Past day'):T('يوم قادم','Upcoming day')),todayBg:isToday&&workSelected?'#7be0ae':'#ffffff',todayFg:'#173d30',
    pickDate:()=>pickDateDialog(snapshot.date),nextText:next?`${T('الموعد القادم','Next clinic day')}: ${dayName(next.getDay())} ${next.getDate()} ${monthName(next.getMonth())}`:'',week,
    ringValue:String(workLeft),ringTitle:T('أيام العمل المتبقية هذا الشهر','Working days left this month'),
    ringHint:perDay.map((n,i)=>n?`${en()?SHORT_EN[i]:DAYS_AR[i]} ${n}`:'').filter(Boolean).join(' · ')||T('لا أيام عمل متبقية','No working days left'),
    ringColor:workLeft?'#176344':'#9aa9a2',ringDash:(C*frac).toFixed(1)+' '+C.toFixed(1),
    clinicLine:`${snapshot.clinicContext||snapshot.clinicName} · ${T('مرضى اليوم','today’s patients')}`};
  const total=list.length||1,filter=ui.filter;
  const tile=(key,label,value,pct,hint,dot,live)=>({label,value,pct:Math.max(0,Math.min(100,Math.round(pct))),hint,dot,anim:live?'livedot 1.6s ease-in-out infinite':'none',border:filter===key?'#176344':'#ffffff',pick:()=>{ui.filter=filter===key?'all':key;refresh()}});
  const tiles=[
    tile('arrived',T('في العيادة الآن','In clinic now'),String(inClinic.length),inClinic.length/total*100,inClinic.length?`${T('أطول مدة','Longest')} ${fmt(longest)}`:T('لا أحد حاليًا','Nobody right now'),tone(longest),inClinic.length>0),
    tile('waiting',T('بالانتظار','Waiting'),String(waiting.length),waiting.length/total*100,T('لم يصلوا بعد','Not arrived yet'),'#2e7dd1',false),
    tile('done',T('مكتمل','Completed'),done.length+' / '+list.length,done.length/total*100,T('تقدّم اليوم','Today’s progress'),'#176344',false),
    tile('all',T('متوسط مدة الزيارة','Average visit'),avg?mins(avg)+T(' د',' min'):'—',avg/3600000*100,T('للزيارات المكتملة','Completed visits'),'#176344',false)
  ];
  const matches=p=>filter==='all'||(filter==='arrived'?LIVE.includes(p.status):filter==='waiting'?WAITING.includes(p.status):p.status===filter);
  const items=list.filter(matches).map((p,i)=>{
    const live=LIVE.includes(p.status),isDone=p.status==='done',waitingRow=WAITING.includes(p.status),isCancelled=CANCELLED.includes(p.status),el=elapsed(p),open=ui.open.has(p.id);
    const approved=['approved','approved_signed','patient_accepted','completed'].some(v=>p.planStatus===v||p.planStatus.startsWith('approved'));
    const st={
      plan:!p.planStatus?(p.planAlert?3:0):approved?1:p.planAlert?3:2,
      quick:progressCache.has(p.id)&&progressCache.get(p.id)&&progressCache.get(p.id).total&&progressCache.get(p.id).done>=progressCache.get(p.id).total?1:0,rx:0,
      lab:p.labNeeded?3:p.labActive?2:p.labCount?1:0,
      endo:p.aftercare==='pending'?3:p.aftercare==='sent'?1:0,
      urgent:p.urgentRequested?2:0
    };
    const labels={plan:[T('لا توجد خطة','No plan'),p.planLabel,p.planLabel,p.planLabel||T('أنشئ واعتمد الخطة','Create and approve the plan')],quick:[quickProgressText(p.id,true),T('اكتملت الخطة','Plan complete')],rx:[T('فتح الوصفات','Open prescriptions')],lab:[T('لا يوجد طلب','No request'),p.labStatus,p.labStatus,T('يلزم إضافة حالة معمل','Lab case required')],endo:[T('غير مطلوبة','Not required'),T('تمت المشاركة','Shared'),'',T('شاركها مع المريض الآن','Share with the patient now')],urgent:[T('لم يُطلب','Not requested'),'',T('أُرسل الطلب للإدارة','Sent to administration')]};
    const actions={plan:()=>p.planStatus?openPlanChoice(p.id):B.openPlan(p.id),quick:()=>openPlanProgress(p.id),rx:()=>B.openPrescription(p.id),lab:()=>B.openLab(p.id),endo:()=>{if(p.aftercare)B.openAftercare(p.id);else B.notify(T('تعليمات العصب','Root canal instructions'),T('غير مطلوبة لهذا المريض الآن.','Not required for this patient now.'))},urgent:(event,target)=>{B.requestUrgent(p.id,target)}};
    const svc={};
    /* لون مميز لكل أيقونة في حالتها العادية (طلب د. يحيى 2026-12-27)؛ ألوان الحالات تبقى من look */
    const idle={plan:['#e6f4f1','#9fd3ca','#1f7a6d'],quick:['#eceefb','#b9c0ee','#3f4bb5'],rx:['#fdeef4','#f1b9cf','#b0306a'],lab:['#f3ecfb','#cdb5ee','#6d3bb8'],endo:['#e8f5fb','#a9d7ec','#1c6f96'],urgent:['#eef1f6','#c3ccdb','#3b4a66']};
    Object.keys(names).forEach(k=>{const v=st[k],l=v===0&&idle[k]?idle[k]:look[v];
      svc[k+'_bg']=l[0];svc[k+'_bd']=l[1];svc[k+'_fg']=l[2];svc[k+'_cls']=v===3?'ib ur':'ib';
      svc[k+'_done']=v===1;svc[k+'_dot']=v>=2;svc[k+'_dotc']=v===3?'#b3261e':'#d98a00';svc[k+'_dotcls']=v===3?'pd':'';
      svc[k+'_aria']=names[k]+': '+(labels[k][v]||labels[k][0]);svc[k+'_next']=actions[k]});
    /* «ملف المريض التفصيلي» (طلب د. يحيى 2026-12-20): يفتح ملف المريض القائم برقم الملف أو الهوية فقط — لا بالاسم أو الجوال */
    svc.profile_aria=T('ملف المريض التفصيلي','Detailed patient file');
    svc.profile_next=()=>{if(!B.openProfile||!B.openProfile(p.id))B.notify(T('ملف المريض','Patient file'),T('أكمل رقم الملف أو الهوية لفتح الملف التفصيلي.','Add a file number or national ID to open the detailed file.'))};
    Object.assign(svc,quickProgressRing(p.id));
    const planSummary=p.planStatus?`${T('الخطة','Plan')}: ${p.planLabel}`:'';
    const paySent=p.paymentRequired;
    const payDone=p.paymentStage==='completed'||p.paymentNotRequired,payWarn=!payDone&&(live||isDone);
    const payLabel=p.pendingSync?T('⏳ بانتظار المزامنة','⏳ Pending sync'):p.paymentStage==='completed'?T('تم تنفيذ الدفع','Payment completed'):p.paymentStage==='received'?T('استلمت الإدارة أمر الدفع','Payment order received'):p.paymentStage==='requested'?T('أُرسل أمر الدفع للإدارة','Payment order sent'):p.paymentNotRequired?T('لا توجد دفعة مطلوبة','No payment required'):live||isDone?T('لم يُحدد الدفع بعد','Payment not set yet'):T('لا يوجد أمر دفع','No payment order');
    const shortName=shortPatientName(p.name),pending=Object.values(st).some(v=>v>=2)||payWarn||Boolean(p.awaitingShare);
    /* شارة خطة واحدة: «بانتظار الإرسال» تتقدم، ثم حالة الخطة بلونها */
    const planChip=p.awaitingShare?T('📤 الخطة: بانتظار الإرسال للمريض','📤 Plan: awaiting sending to the patient'):planSummary,planTone=p.awaitingShare?'wait':approved?'ok':p.planAlert?'bad':'info';
    return {...svc,n:timeIndex.get(p.id)||i+1,name:p.name,shortName,showFull:open&&shortName!==String(p.name||'').trim(),time:p.start?h12(p.start):'—',planChip,planTone,fold:(isDone||isCancelled)&&!open&&!pending,
      approvalBadge:p.awaitingShare?T('📤 بانتظار الإرسال للمريض','📤 Awaiting sending to the patient'):'',meta:p.procedure||'',hasPlan:Boolean(planSummary),planSummary,planSum:()=>{if(p.planStatus)openPlanChoice(p.id);else B.openPlan(p.id)},planSumAria:T('الخطة: ملخص أو مسعّرة','Plan: summary or costed'),
      planText:names.plan+': '+(p.planLabel||T('لا توجد خطة','No plan')),planOn:true,labText:p.labNeeded?T('يلزم إضافة حالة معمل','Lab case required'):p.labStatus?`${T('المعمل','Lab')}: ${p.labStatus}`:T('لا يوجد طلب معمل','No lab request'),
      st:isCancelled?'cancel':isDone?'done':p.status==='active'?'active':live?'live':p.status==='late'?'late':'waiting',
      live,isDone,isCancelled,hasAction:live||waitingRow,canCancel:waitingRow,actClass:waitingRow?'ib pulse-g':'ib',
      cancel:()=>B.setStatus(p.id,'cancel'),undo:()=>B.setStatus(p.id,'waiting'),editDone:()=>{if(B.editCompletion)B.editCompletion(p.id);else B.openPayment(p.id)},
      pct:waitingRow||isCancelled?0:isDone?100:Math.max(3,Math.min(100,el/3600000*100)),
      lineColor:isDone?'#9fd1b8':tone(el),lineFg:isCancelled?'#b3261e':isDone?'#125c3b':waitingRow?'#55695f':tone(el),
      lineStart:isCancelled?(p.status==='left'?T('غادر المريض','Patient left'):T('ملغي الموعد','Cancelled')):waitingRow?(p.status==='late'?T('متأخر — لم يصل بعد','Late — not arrived'):T('لم يصل بعد','Not arrived yet')):isDone?T('مدة الزيارة','Visit duration'):T('منذ الوصول','Since arrival'),
      lineValue:waitingRow||isCancelled?'—':isDone?(el?mins(el)+T(' د',' min'):'—'):fmt(el),lineEmpty:waitingRow||isCancelled||(isDone&&!el),
      actionLabel:waitingRow?T('وصل','Arrived'):T('مكتمل','Complete'),btnBg:live?'#176344':'#ffffff',btnFg:live?'#ffffff':'#176344',
      // قرار المالك 2026-12-12: «مكتمل» يفتح نافذة الخيارات مباشرة؛ شاشة المنجز بعد اختيار الإجراء
      act:()=>B.setStatus(p.id,waitingRow?'arrived':'done'),
      open,chev:open?180:0,toggleOpen:()=>{if(open)ui.open.delete(p.id);else ui.open.add(p.id);refresh()},
      payLabel,payBg:payDone?'#e8f6ee':payWarn?'#fff4df':'#f1f5f3',payFg:payDone?'#125c3b':payWarn?'#7a4b06':'#40544a',
      showPay:isDone&&snapshot.view==='clinic',payCls:paySent?'ib':'ib pulse-a',payBtn:p.pendingSync?T('⏳ بانتظار المزامنة — لم يصل للإدارة بعد','⏳ Pending sync — not delivered yet'):paySent?T('أُرسل أمر الدفع للإدارة','Payment order sent'):T('أمر الدفع — اضغط للإرسال','Payment order — tap to send'),
      payBd:paySent?'#9fd1b8':'#d98a00',payBtnBg:paySent?'#e8f6ee':'#fff4df',payBtnFg:paySent?'#125c3b':'#7a4b06',paySend:()=>B.openPayment(p.id),
      openName:()=>{if(open)ui.open.delete(p.id);else ui.open.add(p.id);refresh()},edit:()=>B.editPatient(p.id),remove:()=>B.deletePatient(p.id),review:()=>B.requestReview(p.id)};
  });
  const t={workLeft:T('أيام عمل متبقية','working days left'),stats:T('الإحصائيات','Statistics'),week:T('الأسبوع · الأخضر فيه مواعيد','Week · green days have appointments'),pickDate:T('فتح تاريخ آخر','Open another date'),pickDateShort:T('تاريخ','Date'),today:T('مؤشرات اليوم','Today’s indicators'),plan:T('الخطة','Plan'),quick:T('سريعة','Quick'),rx:T('الوصفة','Rx'),lab:T('المعمل','Lab'),endo:T('العصب','Endo'),urgent:T('موعد عاجل','Urgent'),profile:T('ملف المريض','Patient file'),details:T('تفاصيل','Details'),edit:T('تعديل','Edit'),remove:T('حذف','Delete'),review:T('طلب تقييم','Request review'),cancel:T('إلغاء','Cancel'),editDone:T('تعديل المنجز: إضافة إجراء أو تعديله','Edit completed work: add or change a procedure'),editDoneShort:T('تعديل','Edit'),undoCancel:T('تراجع عن الإلغاء','Undo cancel'),done:T('مكتمل','Completed')};
  /* «ملخص الفترة» مطوي افتراضيًا: سطر واحد بالأرقام، والتفاصيل عند الضغط (لا تخزين محلي في v2) */
  const sum=summaryValues(snapshot,list);
  const sumLine=sum.kpis.map(k=>`${k.label} ${k.value}`).join(' · ');
  return {...head,...sum,sumOpen:ui.sumOpen,sumLine:ui.sumOpen?sum.sumHint:sumLine,sumToggleLabel:ui.sumOpen?T('إخفاء ▴','Hide ▴'):T('التفاصيل ▾','Details ▾'),
    toggleSum:()=>{ui.sumOpen=!ui.sumOpen;refresh()},
    ringChipBg:head.ringColor==='#176344'?'#e7f4ef':'#f1f5f3',ringChipFg:head.ringColor==='#176344'?'#125c3b':'#5f7068',
    /* بطاقة «الآن / التالي» لشاشة الطبيب، وأزرار الترتيب */
    nn:(()=>{const current=inClinic.find(p=>p.status==='active')||inClinic.slice().sort((a,b)=>elapsed(b)-elapsed(a))[0]||null,upcoming=byTime.find(p=>WAITING.includes(p.status))||null;
      return {show:snapshot.view==='clinic'&&Boolean(current||upcoming),nowLabel:current&&current.status==='active'?T('عند الطبيب الآن','With the doctor now'):T('في العيادة الآن','In the clinic now'),nowName:current?shortPatientName(current.name):T('لا أحد','Nobody'),nowMeta:current?`${T('منذ الوصول','Since arrival')} ${fmt(elapsed(current))}`:'—',
        nextLabel:T('التالي','Next'),nextName:upcoming?shortPatientName(upcoming.name):T('لا أحد بالانتظار','Nobody waiting'),nextMeta:upcoming?[h12(upcoming.start),upcoming.procedure].filter(Boolean).join(' · '):'—'}})(),
    sort:{aria:T('ترتيب القائمة','List order'),needLabel:T('حسب الحاجة','By need'),timeLabel:T('حسب الوقت','By time'),needOn:ui.sort!=='time',timeOn:ui.sort==='time',byNeed:()=>{ui.sort='need';refresh()},byTime:()=>{ui.sort='time';refresh()}},
    t,statsOpen:ui.statsOpen,statsChev:ui.statsOpen?180:0,statsBadge:`${inClinic.length} ${T('في العيادة','in clinic')}`,toggleStats:()=>{ui.statsOpen=!ui.statsOpen;refresh()},items,tiles,
    clock:(now.getHours()%12||12)+':'+pad(now.getMinutes())+':'+pad(now.getSeconds())+' '+(en()?(now.getHours()<12?'AM':'PM'):(now.getHours()<12?'ص':'م')),speedLabel:T('عرض بالوقت الحقيقي','Real time'),toggleSpeed:()=>{},toggleRing:()=>{}};
}

/* «ملخص الخطة المسعّرة» للاستقبال (طلب د. يحيى 2026-12-27): نافذة عرض فقط تُحمَّل عند الطلب */
function openPlanSummaryFor(id){
  const lang=en()?'en':'ar';
  const failed=()=>B.notify(T('ملخص الخطة','Plan summary'),T('تعذر فتح الملخص. حاول مرة أخرى.','Could not open the summary. Try again.'));
  if(!B.planSummaryContext){failed();return}
  import('./plan-summary-view.js?v=20261227-plansum').then(m=>m.openPlanSummary({lang,load:()=>B.planSummaryContext(id),openFull:()=>B.openPlan(id)})).catch(failed);
}
/* الضغط على الخطة في صفحة الطبيب والإدارة (طلب د. يحيى 2026-12-29): خياران واضحان — «ملخص الخطة» نافذة منبثقة، و«الخطة المسعّرة» الصفحة المفصلة كما هي */
function openPlanChoice(id){
  doc.getElementById('v2PlanChoice')?.remove();
  const overlay=doc.createElement('div');overlay.id='v2PlanChoice';overlay.className='v2-plan-choice';overlay.dir=en()?'ltr':'rtl';
  overlay.innerHTML=`<div class="v2-plan-choice-card" role="dialog" aria-modal="true" aria-labelledby="v2PlanChoiceTitle"><strong id="v2PlanChoiceTitle">${T('الخطة العلاجية','Treatment plan')}</strong><div class="v2-plan-choice-row"><button type="button" data-plan-choice="summary"><span aria-hidden="true">🧾</span><b>${T('ملخص الخطة','Plan summary')}</b><small>${T('عرض سريع: الإجراءات والإجمالي','Quick view: procedures and total')}</small></button><button type="button" data-plan-choice="full"><span aria-hidden="true">📋</span><b>${T('الخطة المسعّرة','Costed plan')}</b><small>${T('الخطة المفصلة كاملة','The full detailed plan')}</small></button></div><button type="button" class="v2-plan-choice-cancel" data-plan-choice="cancel">${T('إلغاء','Cancel')}</button></div>`;
  const previous=doc.activeElement,close=()=>{doc.removeEventListener('keydown',onKey,true);overlay.remove();if(previous&&typeof previous.focus==='function')previous.focus()};
  const onKey=event=>{if(event.key==='Escape'){event.stopPropagation();close()}};
  overlay.addEventListener('click',event=>{const choice=event.target.closest('[data-plan-choice]')?.dataset.planChoice;if(!choice&&event.target!==overlay)return;close();if(choice==='summary')openPlanSummaryFor(id);else if(choice==='full')B.openPlan(id)});
  doc.addEventListener('keydown',onKey,true);body.appendChild(overlay);overlay.querySelector('[data-plan-choice="summary"]').focus();
}
function deskValues(){
  const snapshot=B.snapshot(),nowMs=Date.now(),selected=parseIso(snapshot.date);
  const money=v=>Math.round(v).toLocaleString('en-US')+T(' ر.س',' SAR');
  const ST={wait:[T('بانتظار الوصول','Awaiting arrival'),'#7d8f86','#ffffff','#55695f','◷','#d5dfda'],late:[T('متأخر','Late'),'#d98a00','#fff6e2','#7a4b06','!','#f0c48c'],arrived:[T('وصل — في الانتظار','Arrived — waiting'),'#1f9d63','#eafaf1','#125c3b','✓','#9fd1b8'],in:[T('عند الطبيب','With the dentist'),'#2e7dd1','#eaf3fd','#1d4f91','●','#9fc3de'],done:[T('مكتمل','Completed'),'#173d30','#dfe9e4','#173d30','✓✓','#9fb3a9'],noshow:[T('غادر','Left'),'#8a5a00','#f6efe2','#7a4b06','↩','#d9c7a3'],cancel:[T('ملغى','Cancelled'),'#b3261e','#fdecea','#8f2418','✕','#e0b4ae']};
  const key=status=>status==='waiting'?'wait':status==='late'?'late':['arrived','early_arrival','asks_delay'].includes(status)?'arrived':status==='active'?'in':status==='done'?'done':status==='left'?'noshow':'cancel';
  const pts=snapshot.patients.slice().sort((a,b)=>String(a.start).localeCompare(String(b.start))).map(p=>({...p,st:key(p.status)}));
  const setSt=(p,status)=>{ui.previous.set(p.id,p.rawStatus||'waiting');B.setStatus(p.id,status)};
  const rows=pts.map(p=>{const d=ST[p.st],prev=ui.previous.get(p.id);
    return {time:h12(p.start),name:p.name,meta:[snapshot.clinicName,p.fileMissing?T('بلا رقم ملف','No file number'):`${T('ملف','File')} ${p.file}`,p.procedure,p.labActive?`🦷 ${T('المعمل','Lab')}: ${p.labStatus}`:''].filter(Boolean).join(' · '),st:p.st,
      status:d[0],stripe:d[1],rowBg:d[2],badgeFg:d[3],icon:d[4],rowBd:d[5],rowCls:p.st==='in'?'row-doc':'row-in',strike:p.st==='cancel'?'line-through':'none',nameFg:p.st==='cancel'||p.st==='noshow'?'#7d8f86':'#173d30',
      canArrive:p.st==='wait'||p.st==='late',canCancel:p.st==='wait'||p.st==='late'||p.st==='arrived',canUndo:p.st==='arrived'||p.st==='noshow'||p.st==='cancel',editing:false,editBg:'#ffffff',editFg:'#173d30',
      arrive:()=>setSt(p,'arrived'),late:()=>setSt(p,'late'),noShow:()=>setSt(p,'left'),cancel:()=>setSt(p,'cancel'),
      undo:()=>{const back=prev&&prev!==p.rawStatus&&prev!=='done'?prev:'waiting';ui.previous.delete(p.id);B.setStatus(p.id,back)},toggleEdit:()=>B.editPatient(p.id),planSum:()=>openPlanSummaryFor(p.id),planSumBg:p.planStatus?'#e2f5ea':'#ffffff',planSumBd:p.planStatus?'#176344':'#9fb3a9'}});
  const count=(...k)=>pts.filter(p=>k.includes(p.st)).length;
  const orders=snapshot.patients.filter(p=>p.paymentRequired&&p.paymentStage).sort((a,b)=>b.paymentRequestedAt-a.paymentRequestedAt);
  const pays=orders.map(p=>{const stage=p.paymentStage==='completed'?2:p.paymentStage==='received'?1:0,t=Math.max(0,Math.floor((nowMs-p.paymentRequestedAt)/1000)),late=stage<2&&t>=600;
    const sum=Number(p.paymentTotal||0),paidAmt=Number(p.paymentPaid||0),touched=ui.paidTouched.has(p.id),shown=stage>=1&&!paidAmt&&!touched&&stage<2?sum:paidAmt,bal=paidAmt-sum;
    /* بعد أي ضغطة ± يُحترم المبلغ كما هو ولو صفرًا؛ قبلها يُقترح كامل المبلغ */
    const setPaid=value=>{ui.paidTouched.add(p.id);B.setPaid(p.id,Math.max(0,value))};
    const signedNote=B.splitPlanSignedNote?B.splitPlanSignedNote(p.paymentNote):{signed:false,planNo:'',rest:p.paymentNote||''};
    return {payOpen:stage===1,paidText:money(shown),payFull:()=>setPaid(sum),minus100:()=>setPaid(shown-100),minus50:()=>setPaid(shown-50),plus50:()=>setPaid(shown+50),plus100:()=>setPaid(shown+100),
      hasBal:stage>=1&&(paidAmt>0||touched)&&bal!==0,balText:bal>0?`${T('رصيد للمريض','Patient credit')}: +${money(bal)} — ${T('يُسجَّل في أمر الدفع','recorded on this payment order')}`:`${T('متبقٍ على المريض','Remaining on patient')}: ${money(-bal)} — ${T('يُسجَّل في أمر الدفع','recorded on this payment order')}`,balBg:bal>0?'#e8f6ee':'#fdecea',balFg:bal>0?'#125c3b':'#8f2418',
      name:[p.name,p.fileMissing?'':`${T('ملف','File')} ${p.file}`].filter(Boolean).join(' · '),
      // donefix: الاستقبال يرى «من الخطة» و«سعر معدّل» على البند (طلب المالك 2026-12-12)
      lines:p.paymentItems.map(item=>({n:item.quantity,name:[item.name,item.teeth?.length?`(${item.teeth.join(T('، ',', '))})`:'',item.fromPlan?T('· من الخطة','· from the plan'):'',item.priceEdited?T('· سعر معدّل','· edited price'):''].filter(Boolean).join(' '),amount:item.free?T('مجاني','Free'):item.unitPrice!==null?money(item.quantity*item.unitPrice):'—',fg:item.free?'#7a4b06':'#173d30'})),
      planSigned:signedNote.signed,planSignedText:T('التحصيل حسب الخطة الموقعة من المريض','Charge per the plan signed by the patient')+(signedNote.planNo?` — ${T('خطة','plan')} ${signedNote.planNo}`:''),
      note:[signedNote.rest?`${T('من الطبيب','From the dentist')}: ${signedNote.rest}`:'',p.paymentDiscount?`${T('الخصم','Discount')}: ${p.paymentDiscount}`:''].filter(Boolean).join(' · '),
      total:money(sum),age:stage===2?T('اكتمل','Done'):`${T('منذ','')} ${pad(Math.floor(t/60))}:${pad(t%60)}`.trim(),ageFg:stage===2?'#125c3b':late?'#b3261e':'#7a4b06',
      stripe:['#d98a00','#2e7dd1','#176344'][stage],cardBg:['#fff8ea','#eef5fd','#eaf7ef'][stage],cardCls:stage===0?'pulse-a':'row-in',stageLabel:[T('● جديد — بانتظار الاستلام','● New — awaiting receipt'),T('◐ مستلم — بانتظار الدفع','◐ Received — awaiting payment'),T('✓ مدفوع','✓ Paid')][stage],hasAction:stage<2,paid:stage===2,
      btn:stage===0?T('تأكيد الاستلام','Confirm receipt'):`${T('تسجيل دفع','Record payment')} ${money(shown)}`,btnCls:stage===0?'tb pulse-a':'tb',btnBg:stage===0?'#fff4df':'#176344',btnFg:stage===0?'#7a4b06':'#ffffff',btnBd:stage===0?'#d98a00':'#176344',
      act:()=>{if(stage===0){B.acknowledgePayment(p.id);return}if(!paidAmt&&sum&&!touched)B.setPaid(p.id,sum);B.completePayment(p.id)},stage,paidAmt}});
  const FL=[['all',T('الكل','All'),'#173d30',null],['wait',T('لم يصل','Not arrived'),'#5f7068',['wait','late']],['arrived',T('وصل','Arrived'),'#157a4b',['arrived']],['in',T('عند الطبيب','With dentist'),'#1f6fbf',['in']],['done',T('مكتمل','Completed'),'#173d30',['done']],['cancel',T('ملغى / غادر','Cancelled / left'),'#b3261e',['cancel','noshow']]];
  const flt=ui.deskFilter,filters=FL.map(([k,label,tn,set])=>({label,tone:tn,n:set?pts.filter(p=>set.includes(p.st)).length:pts.length,on:flt===k,bg:flt===k?tn:'#ffffff',fg:flt===k?'#ffffff':tn,pick:()=>{ui.deskFilter=k;refresh()}}));
  const fset=FL.find(f=>f[0]===flt)[3],fresh=pays.filter(r=>r.stage===0);
  const kpis=[{n:count('wait','late'),label:T('بانتظار الوصول','Awaiting arrival'),bg:'#eef2f0',fg:'#55695f'},{n:count('arrived'),label:T('في الانتظار','Waiting'),bg:'#e8f6ee',fg:'#125c3b'},{n:count('in'),label:T('عند الطبيب','With dentist'),bg:'#e6f0fb',fg:'#1d4f91'},{n:pays.filter(r=>r.stage<2).length,label:T('أوامر دفع مفتوحة','Open payment orders'),bg:'#fff4df',fg:'#7a4b06'}];
  const t={title:T('الاستقبال','Reception'),queue:T('مرضى اليوم — الدور والحالة','Today’s patients — queue and status'),orders:T('أوامر الدفع','Payment orders'),arrive:T('✓ وصل','✓ Arrived'),late:T('متأخر','Late'),left:T('↩ غادر','↩ Left'),cancel:T('✕ إلغاء الموعد','✕ Cancel appointment'),undo:T('تراجع','Undo'),edit:T('✎ تحديث البيانات','✎ Update details'),planSum:T('📋 ملخص الخطة','📋 Plan summary'),planSumAria:T('ملخص الخطة المسعّرة','Costed plan summary'),paidBy:T('المدفوع من المريض','Paid by patient'),full:T('كامل المبلغ','Full amount'),paid:T('✓ مدفوع','✓ Paid')};
  return {t,filters,hasNew:fresh.length>0,newText:fresh.length===1?T('وصل طلب دفع جديد — أكّد استلامه','New payment order — confirm receipt'):T(`وصلت ${fresh.length} طلبات دفع جديدة`,`${fresh.length} new payment orders`),rows:rows.filter(r=>!fset||fset.includes(r.st)),pays,kpis,
    dateLine:`${dayName(selected.getDay())} ${selected.getDate()} ${monthName(selected.getMonth())} ${selected.getFullYear()} · ${snapshot.clinicContext||snapshot.clinicName}`,
    collected:`${T('حُصّل اليوم','Collected today')} ${money(pays.filter(r=>r.stage===2).reduce((a,r)=>a+r.paidAmt,0))}`};
}

view=ENGINE.mount(root,DESK?TPL.reception:TPL.main,DESK?deskValues:mainValues);
/* يوم العرض في الاستقبال: السابق/التالي/اليوم واختيار تاريخ، عبر setDate القائم */
if(DESK){
  /* زر واضح لإضافة مريض جديد بسرعة من الاستقبال (الاسم والوقت فقط إلزاميان) */
  const quick=doc.createElement('button');quick.type='button';quick.id='v2QuickAddBtn';quick.className='v2-quickadd-btn';
  const quickLabel=()=>{quick.innerHTML=`<span aria-hidden="true">＋</span><span>${T('مريض جديد','New patient')}</span><small>${T('الاسم والوقت فقط','Name and time only')}</small>`};
  quickLabel();new MutationObserver(quickLabel).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
  quick.addEventListener('click',()=>B.quickAddPatient&&B.quickAddPatient());
  root.insertAdjacentElement('beforebegin',quick);
  const slot=doc.getElementById('v2DeskDay');
  if(slot){
    const pad=v=>String(v).padStart(2,'0'),iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
    const shift=(value,delta)=>{const d=new Date(`${value}T12:00:00`);d.setDate(d.getDate()+delta);return iso(d)};
    const mk=(tag,cls,text)=>{const el=doc.createElement(tag);el.className=cls;if(text)el.textContent=text;return el};
    const prev=mk('button','v2-daybtn','‹'),next=mk('button','v2-daybtn','›'),now=mk('button','v2-daybtn v2-daytoday',''),input=mk('input','v2-dayinput','');
    prev.type=next.type=now.type='button';input.type='date';
    slot.append(prev,input,next,now);
    /* طلب د. يحيى 2026-12-31: سطر أيام الأسبوع في شاشة الاستقبال (الأخضر فيه مواعيد)، من قراءة الشهر القائمة نفسها — بلا استطلاع جديد */
    const strip=mk('div','v2-deskweek','');strip.setAttribute('role','group');slot.append(strip);
    const paintWeek=()=>{const s=B.snapshot(),sel=new Date(`${s.date}T12:00:00`),sunday=new Date(sel);sunday.setDate(sel.getDate()-sel.getDay());
      const clinic=s.clinicId||query.get('clinic')||'clinic-1',live=(s.patients||[]).filter(p=>!CANCELLED.includes(p.status)).length;
      strip.setAttribute('aria-label',T('أيام الأسبوع · الأخضر فيه مواعيد','Week days · green days have appointments'));strip.textContent='';
      for(let i=0;i<7;i++){const d=new Date(sunday);d.setDate(sunday.getDate()+i);const value=iso(d),days=daysFor(clinic,value.slice(0,7)),count=value===s.date?live:days?Number(days[value]||0):0;
        const day=mk('button',`v2-deskweek-day${value===s.date?' is-selected':''}${value===s.today?' is-today':''}${count?' has-appts':''}`,'');day.type='button';
        const name=mk('small','',en()?SHORT_EN[i]:DAYS_AR[i]),num=mk('b','',String(d.getDate()));day.append(name,num);
        day.setAttribute('aria-label',`${en()?SHORT_EN[i]:DAYS_AR[i]} ${d.getDate()} · ${count?T(`${count} مواعيد`,`${count} appointments`):T('لا مواعيد','No appointments')}`);if(value===s.date)day.setAttribute('aria-current','date');
        day.addEventListener('click',()=>go(value));strip.appendChild(day)}};
    const go=value=>{if(/^\d{4}-\d{2}-\d{2}$/.test(value||''))B.setDate(value)};
    prev.addEventListener('click',()=>go(shift(B.snapshot().date,-1)));
    next.addEventListener('click',()=>go(shift(B.snapshot().date,1)));
    now.addEventListener('click',()=>go(B.snapshot().today));
    input.addEventListener('change',()=>go(input.value));
    const sync=()=>{const s=B.snapshot();if(doc.activeElement!==input)input.value=s.date;now.textContent=T('اليوم','Today');now.disabled=s.date===s.today;
      prev.setAttribute('aria-label',T('اليوم السابق','Previous day'));next.setAttribute('aria-label',T('اليوم التالي','Next day'));input.setAttribute('aria-label',T('يوم العرض','Display day'))};
    new MutationObserver(()=>paintWeek()).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
    sync();paintWeek();window.addEventListener('bestcare:render',()=>{sync();paintWeek()});
  }
}
let queued=false;
const schedule=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;refresh()})};
window.addEventListener('bestcare:render',schedule);
new MutationObserver(schedule).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
setInterval(()=>{if(!doc.hidden)refresh()},1000);

/* تبويب الاستقبال وزر الأدوات في شريط تبديل الصفحات */
const switcher=doc.querySelector('.view-switch');
if(switcher){
  const link=doc.createElement('a');link.id='v2DeskLink';
  const next=new URLSearchParams(location.search);next.set('view','admin');next.set('desk','reception');link.href=`?${next.toString()}`;
  const tools=doc.createElement('button');tools.type='button';tools.id='v2ToolsBtn';tools.setAttribute('aria-expanded','false');
  switcher.insertBefore(link,doc.getElementById('roleBtn'));switcher.appendChild(tools);
  // الأدوات تظهر مباشرة تحت شريط المهام لا في أسفل الصفحة (كانت تفتح بعيدًا فيبدو الزر معطلًا)
  tools.addEventListener('click',()=>{const open=body.classList.toggle('v2-tools-open');tools.setAttribute('aria-expanded',String(open));
    const header=app.querySelector(':scope>header.header');if(open&&header){if(switcher.nextElementSibling!==header)switcher.after(header);requestAnimationFrame(()=>header.scrollIntoView({behavior:'smooth',block:'start'}))}});
  const admin=doc.getElementById('adminViewLink');
  const label=()=>{link.textContent=T('🛎️ الاستقبال','🛎️ Reception');tools.textContent=T('☰ الأدوات','☰ Tools');link.classList.toggle('active',DESK);if(DESK&&admin)admin.classList.remove('active')};
  label();new MutationObserver(label).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
  if(admin)new MutationObserver(()=>{if(DESK&&admin.classList.contains('active'))admin.classList.remove('active')}).observe(admin,{attributes:true,attributeFilter:['class']});
  /* التنقل بين المهام للإدارة: التمريض، شاشة العيادة، نبض العيادات (صفحة مستقلة) */
  const extra=[
    {id:'v2NurseLink',ar:'📝 شاشة الخطط السريعة',en:'📝 Quick plans',href:c=>`./nurse.html?clinic=${c}${en()?'&lang=en':''}`},
    {id:'v2DisplayLink',ar:'📺 شاشة العيادة',en:'📺 Clinic screen',href:c=>`./waiting-display.html?clinic=${c}`,target:'bestcareWaitingDisplay',noteAr:'يجب أن تبقى لوحة العيادة مفتوحة على الجهاز نفسه',noteEn:'Keep the clinic dashboard open on the same device'},
    {id:'v2PulseLink',ar:'📈 نبض العيادات',en:'📈 Clinics pulse',href:c=>`./index.html?view=admin&pulse=1&clinic=${c}`}
  ].map(item=>{const a=doc.createElement('a');a.id=item.id;a.className='v2-task-link';a.hidden=true;if(item.target)a.target=item.target;switcher.insertBefore(a,tools);return{...item,a}});
  const tasks=()=>{
    const s=B.snapshot(),isAdmin=s.role==='admin',clinic=encodeURIComponent(s.clinicId||query.get('clinic')||'clinic-1');
    extra.forEach(item=>{item.a.hidden=!isAdmin;item.a.textContent=T(item.ar,item.en);if(item.noteAr)item.a.title=T(item.noteAr,item.noteEn);item.a.href=item.href(clinic);item.a.classList.toggle('active',item.id==='v2PulseLink'&&PULSE)});
    if(PULSE&&admin)admin.classList.remove('active');
  };
  /* عرض الكمبيوتر / عرض الجوال: تفضيل عرض محفوظ على الجهاز (ليس بيانات مرضى) */
  const viewBtn=doc.createElement('button');viewBtn.type='button';viewBtn.id='v2ViewModeBtn';switcher.insertBefore(viewBtn,tools);
  const meta=doc.querySelector('meta[name="viewport"]'),narrow=()=>Math.min(screen.width||innerWidth,innerWidth)<700;
  /* الجوال لا يعلق على عرض الكمبيوتر (بلاغ د. يحيى 2026-12-31): اختيار «عرض الكمبيوتر» على شاشة ضيقة يخص الجلسة المفتوحة فقط،
     فكل فتح جديد للتطبيق يبدأ بعرض الجوال. الكمبيوتر لا يتأثر. */
  /* بلاغ د. يحيى 2027-01-01: الجوال ما زال يعرض واجهة الكمبيوتر بعد كل الإصلاحات. إذا كان المتصفح نفسه يفرض «موقع سطح المكتب»
     فهو يتجاهل وسم viewport ويرسم الصفحة بعرض ~980، فلا يفيد تغيير الوسم. العلامة: شاشة ضيقة (screen.width) ونافذة عريضة (innerWidth).
     الحل: تُعامَل قواعد الاستجابة (‎@media بالعرض) كأن عرض النافذة هو عرض الشاشة الحقيقي، ثم تُكبَّر الصفحة لتملأ الشاشة،
     فتظهر واجهة الجوال نفسها بلا نسخة ثانية من التنسيقات. اختيار «كمبيوتر» يعيد كل شيء كما كان. */
  const forcedWide=()=>{const sw=Number(screen.width)||0;return sw>0&&sw<700&&innerWidth>=700};
  const mediaOriginal=new WeakMap();let forcedWidth=0;
  const widthVerdict=(text,width)=>{
    const options=String(text||'').toLowerCase().split(',').map(part=>part.trim().replace(/^(?:only\s+)?(?:screen|all)\s+and\s+/,''));
    let any=false;
    for(const option of options){
      let ok=true;
      for(const part of option.split(/\s+and\s+/)){
        const m=/^\(\s*(max|min)-width\s*:\s*([\d.]+)px\s*\)$/.exec(part);
        if(!m)return null; // شرط غير العرض (طباعة، وضع داكن، حركة…): يُترك كما هو
        if(m[1]==='max'?width>Number(m[2]):width<Number(m[2]))ok=false;
      }
      any=any||ok;
    }
    return any;
  };
  const retargetMedia=width=>{
    const walk=rules=>{for(const rule of rules||[]){
      if(rule.media&&rule.cssRules&&typeof rule.media.mediaText==='string'){
        if(!mediaOriginal.has(rule))mediaOriginal.set(rule,rule.media.mediaText);
        const original=mediaOriginal.get(rule),verdict=width?widthVerdict(original,width):null;
        const next=verdict===null?original:(verdict?'all':'not all');
        if(rule.media.mediaText!==next)try{rule.media.mediaText=next}catch{}
      }
      if(rule.cssRules)walk(rule.cssRules);
    }};
    for(const sheet of doc.styleSheets){let rules=null;try{rules=sheet.cssRules}catch{}walk(rules)}
  };
  const applyForcedPhone=on=>{
    const width=on?Math.round(Number(screen.width)):0;
    body.classList.toggle('v2-forced-phone',Boolean(on));
    doc.documentElement.style.zoom=on?String(Math.round(innerWidth/width*100)/100):'';
    if(width||forcedWidth)retargetMedia(width);
    forcedWidth=width;
  };
  const deskSession=()=>Boolean(B.viewDesktopSession?.());
  const markDeskSession=on=>{B.setViewDesktopSession?.(Boolean(on))};
  const readMode=()=>{const mode=B.viewMode?B.viewMode():'';return mode==='desktop'&&narrow()&&!deskSession()?'':mode};
  const applyMode=mode=>{
    const desktop=mode==='desktop'||(!mode&&!narrow());
    if(meta)meta.setAttribute('content',mode==='desktop'&&narrow()?'width=1100':'width=device-width, initial-scale=1');
    body.classList.toggle('v2-mobile-view',mode==='mobile'&&!narrow());
    applyForcedPhone(mode!=='desktop'&&forcedWide());
    const vmLabel=desktop?T('عرض الجوال','Phone view'):T('عرض الكمبيوتر','Desktop view');
    viewBtn.innerHTML=`<span aria-hidden="true">${desktop?'📱':'🖥️'}</span><span class="v2-vm-label">${vmLabel}</span>`;viewBtn.setAttribute('aria-label',vmLabel);viewBtn.title=vmLabel;
    viewBtn.setAttribute('aria-pressed',String(Boolean(mode)));
    /* على الجوال في عرض الكمبيوتر تصغر الصفحة كلها، فيُكبَّر العمود العائم ليبقى الرجوع لعرض الجوال سهل الضغط */
    body.classList.toggle('v2-desk-on-phone',mode==='desktop'&&narrow());
    [[phonePick,!desktop,T('جوال','Phone'),T('عرض الجوال','Phone view')],[deskPick,desktop,T('كمبيوتر','Computer'),T('عرض الكمبيوتر','Desktop view')]].forEach(([btn,on,label,title])=>{btn.setAttribute('aria-pressed',String(on));btn.title=title;btn.setAttribute('aria-label',title);btn.lastElementChild.textContent=label});
  };
  /* أيقونتان عائمتان صريحتان: «جوال» و«كمبيوتر» (طلب د. يحيى 2026-12-31) بدل زر واحد متبدّل لا يُعرف ما يفعل. المفعّلة منهما ملوّنة.
     الزر القديم يبقى في الصفحة مخفيًا للتوافق. */
  const setMode=next=>{markDeskSession(next==='desktop'&&narrow());B.setViewMode?.(next);applyMode(next);
    /* بلاغ د. يحيى 2026-12-31: على جواله تتبدّل الأيقونة ولا تتبدّل الواجهة. بعض متصفحات الجوال لا تعيد رسم الصفحة عند تغيير عرضها وهي مفتوحة،
       فعلى الشاشة الضيقة تُعاد تحميل الصفحة ليُطبَّق العرض من أول الرسم. الكمبيوتر يبدّل فورًا كما كان. */
    if(narrow())setTimeout(()=>location.reload(),60)};
  const viewPick=(id,mode,icon)=>{const btn=doc.createElement('button');btn.type='button';btn.id=id;btn.className='v2-view-pick';btn.dataset.viewPick=mode;btn.innerHTML=`<span class="v2-view-pick-icon" aria-hidden="true">${icon}</span><span class="v2-view-pick-label"></span>`;btn.addEventListener('click',()=>setMode(mode));return btn};
  const phonePick=viewPick('v2ViewPhoneBtn','mobile','📱'),deskPick=viewPick('v2ViewDesktopBtn','desktop','🖥️');
  viewBtn.addEventListener('click',()=>{const current=readMode(),desktop=current==='desktop'||(!current&&!narrow()),next=desktop?'mobile':'desktop';markDeskSession(next==='desktop'&&narrow());B.setViewMode?.(next);applyMode(next)});
  /* زر التبديل عائم دائمًا (طلب المالك 2026-12-13) حتى لا يضيع في عرض الجوال على الكمبيوتر */
  /* زرا تبديل العرض والوضع الداكن في عمود عائم صغير واحد فوق زر المساعد (طلب د. يحيى 2026-12-22)؛
     «طلبات المواعيد» انتقلت إلى شريط الصفحات بنص واضح */
  const dock=doc.createElement('div');dock.id='v2Dock';dock.className='v2-dock';dock.setAttribute('role','toolbar');dock.setAttribute('aria-label',T('اختصارات','Shortcuts'));
  viewBtn.classList.add('v2-viewmode-float');dock.append(viewBtn);doc.body.append(dock);body.classList.add('has-v2-dock');
  viewBtn.hidden=true;dock.append(phonePick,deskPick);
  /* واجهة الجوال (طلب د. يحيى 2027-01-01): العمود العائم كان يغطي أزرار المرضى. على الجوال يُطوى إلى زر واحد صغير ويُفتح بالضغط،
     ثم يُطوى تلقائيًا بعد 6 ثوانٍ أو عند التمرير. الزر مخفي على الكمبيوتر (CSS) والعمود هناك كما هو. */
  const dockToggle=doc.createElement('button');dockToggle.type='button';dockToggle.id='v2DockToggle';dockToggle.setAttribute('aria-expanded','false');
  let dockTimer=0;
  const dockLabel=()=>{const open=!dock.classList.contains('v2-dock-min'),label=open?T('طيّ الاختصارات','Hide shortcuts'):T('تبديل العرض والوضع الداكن','View switch and dark mode');dockToggle.textContent=open?'×':'⋯';dockToggle.setAttribute('aria-expanded',String(open));dockToggle.setAttribute('aria-label',label);dockToggle.title=label};
  const dockFold=fold=>{clearTimeout(dockTimer);dock.classList.toggle('v2-dock-min',fold);dockLabel();if(!fold)dockTimer=setTimeout(()=>dockFold(true),6000)};
  dockToggle.addEventListener('click',()=>dockFold(!dock.classList.contains('v2-dock-min')));
  window.addEventListener('scroll',()=>{if(!dock.classList.contains('v2-dock-min'))dockFold(true)},{passive:true});
  dock.prepend(dockToggle);dockFold(true);
  new MutationObserver(dockLabel).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
  const adoptTheme=()=>{const themeBtn=doc.querySelector('.theme-toggle');if(themeBtn&&themeBtn.parentElement!==dock){dock.append(themeBtn);return true}return Boolean(themeBtn)};
  if(!adoptTheme()){const watchTheme=new MutationObserver(()=>{if(adoptTheme())watchTheme.disconnect()});watchTheme.observe(doc.body,{childList:true});setTimeout(()=>watchTheme.disconnect(),15000)}
  new MutationObserver(()=>dock.setAttribute('aria-label',T('اختصارات','Shortcuts'))).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
  applyMode(readMode());new MutationObserver(()=>applyMode(readMode())).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
  window.addEventListener('bestcare:viewmode',()=>applyMode(readMode()));
  /* تدوير الجوال أو تغيّر عرض النافذة يعيد حساب العرض المفروض */
  let viewResize=0;window.addEventListener('resize',()=>{clearTimeout(viewResize);viewResize=setTimeout(()=>applyMode(readMode()),150)});
  /* ملفات التنسيق التي تُحمَّل لاحقًا (لوحات تُفتح عند الطلب) تُعامَل بالقاعدة نفسها */
  const lateSheets=()=>{if(forcedWidth)retargetMedia(forcedWidth)};
  window.addEventListener('load',()=>{lateSheets();setTimeout(lateSheets,1500);setTimeout(lateSheets,4000)});
  new MutationObserver(records=>{if(forcedWidth&&records.some(record=>[...record.addedNodes].some(node=>node.nodeName==='LINK'||node.nodeName==='STYLE')))setTimeout(lateSheets,300)}).observe(doc.head,{childList:true});
  /* أيقونة طلبات المواعيد عائمة فوق زر العرض (طلب المالك 2026-12-13): تظهر لمن يرى مركز الطلبات فقط، والعدد من العداد القائم بلا طلبات إضافية */
  const reqCenter=doc.getElementById('appointmentRequestCenter'),reqCount=doc.getElementById('appointmentRequestCount');
  if(reqCenter&&reqCount){
    const reqBtn=doc.createElement('a');reqBtn.id='v2ReqFloat';reqBtn.className='v2-req-float';reqBtn.href='./appointment-requests.html';
    reqBtn.innerHTML='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5"/></svg><span class="v2-req-label"></span><b class="v2-req-count"></b>';
    const syncReq=()=>{const n=Number(reqCount.textContent)||0;reqBtn.hidden=reqCenter.hidden;reqBtn.classList.toggle('has-new',n>0);
      reqBtn.querySelector('.v2-req-label').textContent=n?T('طلبات مواعيد جديدة','New appointment requests'):T('طلبات المواعيد','Appointment requests');
      const c=reqBtn.querySelector('.v2-req-count');c.textContent=String(n);c.hidden=!n;
      const label=n?T(`طلبات المواعيد: ${n} طلب جديد`,`Appointment requests: ${n} new`):T('طلبات المواعيد: لا توجد طلبات جديدة','Appointment requests: no new requests');reqBtn.setAttribute('aria-label',label);reqBtn.title=label};
    /* «طلبات المواعيد» زر بنص وعدد في أول شريط الصفحات (طلب د. يحيى 2026-12-22): ظاهر دائمًا ولا يغطي البطاقات */
    /* أيقونة «إضافة موعد» ظاهرة في صفحة الإدارة بجانب طلبات المواعيد (طلب د. يحيى 2026-12-26) */
    const addBtn=doc.createElement('a');addBtn.id='v2AddAppt';addBtn.className='v2-add-top';addBtn.href='./appointment-entry.html';
    addBtn.innerHTML='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg><span></span>';
    addBtn.addEventListener('click',event=>{const top=doc.getElementById('appointmentEntryTopLink');if(top){event.preventDefault();top.click()}});
    const syncAdd=()=>{addBtn.hidden=reqCenter.hidden;addBtn.querySelector('span').textContent=T('إضافة موعد','Add appointment');addBtn.title=T('إضافة موعد إلى الجدول','Add an appointment to the list')};
    /* «من كشف المواعيد»: قراءة صورة الكشف وإضافة مواعيده دفعة واحدة (طلب د. يحيى 2026-12-26) */
    const scanBtn=doc.createElement('a');scanBtn.id='v2ScanAppt';scanBtn.className='v2-add-top v2-scan-top';scanBtn.href='./schedule-scan.html';
    scanBtn.innerHTML='<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.4-2h5.2L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"/><circle cx="12" cy="13" r="3.4"/></svg><span></span>';
    const syncScan=()=>{scanBtn.hidden=reqCenter.hidden;scanBtn.querySelector('span').textContent=T('قراءة صورة الكشف','Read report image');scanBtn.title=T('إضافة مواعيد اليوم من صورة كشف المواعيد','Add the day’s appointments from a report image')};
    reqBtn.classList.add('v2-req-top');switcher.prepend(reqBtn);reqBtn.after(scanBtn);scanBtn.after(addBtn);
    /* سجل التنبيهات المجمّعة على هذا الجهاز */
    const logBtn=doc.createElement('a');logBtn.id='v2NotifyLog';logBtn.className='v2-log-top';logBtn.href='./notifications.html';addBtn.after(logBtn);
    const syncLog=()=>{logBtn.textContent=T('🔔 سجل التنبيهات','🔔 Notifications log');logBtn.hidden=scanBtn.hidden};
    new MutationObserver(syncLog).observe(scanBtn,{attributes:true,attributeFilter:['hidden']});new MutationObserver(syncLog).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});syncLog();syncReq();syncAdd();syncScan();
    const syncTop=()=>{syncAdd();syncScan()};new MutationObserver(syncTop).observe(reqCenter,{attributes:true,attributeFilter:['hidden','class']});new MutationObserver(syncTop).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
    new MutationObserver(syncReq).observe(reqCenter,{attributes:true,attributeFilter:['hidden','class']});
    new MutationObserver(syncReq).observe(reqCount,{childList:true,characterData:true,subtree:true});
    new MutationObserver(syncReq).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
  }
  // شريط المهام أعلى الصفحة لا بعد قائمة المرضى
  if(switcher.parentElement===app&&root.parentElement===app)app.insertBefore(switcher,root);
  /* «تنبيهات الإدارة» ظاهرة أعلى الصفحة بدل إخفائها في الأدوات (طلب د. يحيى 2026-12-20):
     حجوزات تحتاج إجراء أولًا، و«تم الحجز» تبقى مخففة وقابلة للضغط حتى تُغلق. البيانات من الطلبات المحمّلة أصلًا. */
  /* «الخطط السريعة المرسلة للإدارة» كانت تملأ الشاشة بكل الصفوف: تُطوى إلى عدّاد لافت، وضغطة تفتح القائمة (طلب د. يحيى 2026-12-26) */
  {const inbox=doc.getElementById('adminQuickPlanInbox');
    if(inbox){
      let open=false;   // تبدأ مطوية في كل فتح للصفحة؛ بلا تخزين في المتصفح
      const toggle=doc.createElement('button');toggle.type='button';toggle.id='v2PlansToggle';toggle.className='v2-plans-toggle';
      const sync=()=>{
        const head=inbox.querySelector('.admin-quick-plan-head');if(head&&toggle.parentElement!==inbox)inbox.append(toggle);
        const pending=Number(doc.getElementById('adminQuickPlanPendingCount')?.textContent||0);
        inbox.classList.toggle('v2-plans-collapsed',!open);inbox.classList.toggle('v2-plans-hot',pending>0);
        toggle.setAttribute('aria-expanded',String(open));
        const label=open?T('إخفاء القائمة ▴','Hide list ▴'):pending?T(`عرض ${pending} خطة ▾`,`Show ${pending} plans ▾`):T('عرض الخطط ▾','Show plans ▾');
        if(toggle.textContent!==label)toggle.textContent=label;
      };
      toggle.addEventListener('click',()=>{open=!open;sync();if(open)inbox.scrollIntoView({block:'start',behavior:'smooth'})});
      new MutationObserver(sync).observe(inbox,{childList:true,subtree:true,characterData:true});
      new MutationObserver(sync).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});sync();
    }}
  const alertsBox=doc.createElement('section');alertsBox.id='v2AdminAlerts';alertsBox.className='v2-admin-alerts hide-screen';alertsBox.hidden=true;
  app.insertBefore(alertsBox,root);
  /* على الجوال الشريط العلوي يُمرَّر أفقيًا فيختفي زر القارئ: شريط واضح بعرض الشاشة تحت تنبيه الحجوزات (طلب د. يحيى 2026-12-26) */
  const scanStrip=doc.createElement('a');scanStrip.id='v2ScanStrip';scanStrip.className='v2-scan-strip hide-screen';scanStrip.href='./schedule-scan.html';scanStrip.hidden=true;
  scanStrip.innerHTML='<span class="v2-scan-ic" aria-hidden="true">📷</span><span class="v2-scan-tx"><strong></strong><small></small></span><i aria-hidden="true">←</i>';
  app.insertBefore(scanStrip,root);
  /* «إضافة موعد» على الجوال (2026-12-30): الزر في شريط الصفحات يقع خارج الشاشة حتى يُمرَّر الشريط، فيُعرض هنا شريطًا ظاهرًا يفتح الزر نفسه */
  const addStrip=doc.createElement('a');addStrip.id='v2AddStrip';addStrip.className='v2-add-strip hide-screen';addStrip.href='./appointment-entry.html';addStrip.hidden=true;
  addStrip.innerHTML='<span class="v2-scan-ic" aria-hidden="true">＋</span><span class="v2-scan-tx"><strong></strong><small></small></span><i aria-hidden="true">←</i>';
  app.insertBefore(addStrip,scanStrip);
  addStrip.addEventListener('click',event=>{const top=doc.getElementById('v2AddAppt');if(top&&!top.hidden){event.preventDefault();top.click()}});
  const syncStrip=()=>{const add=doc.getElementById('v2AddAppt');addStrip.hidden=!add||add.hidden;addStrip.querySelector('strong').textContent=T('إضافة موعد','Add appointment');addStrip.querySelector('small').textContent=T('أضف مريضًا إلى جدول اليوم يدويًا','Add a patient to today’s list manually');const top=doc.getElementById('v2ScanAppt');scanStrip.hidden=!top||top.hidden;scanStrip.querySelector('strong').textContent=T('قراءة صورة كشف المواعيد','Read appointment report image');scanStrip.querySelector('small').textContent=T('صوّر الكشف وأضف مواعيد اليوم دفعة واحدة','Snap the report and add the day’s appointments at once')};
  {const top=doc.getElementById('v2ScanAppt');if(top)new MutationObserver(syncStrip).observe(top,{attributes:true,attributeFilter:['hidden']});new MutationObserver(syncStrip).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});syncStrip()}
  const bookedSeen=new Set();let firstAlerts=true;
  const ago=ms=>{const m=Math.max(0,Math.round((Date.now()-ms)/60000));if(m<1)return T('الآن','just now');if(m<60)return T(`منذ ${m} د`,`${m} min ago`);const h=Math.round(m/60);if(h<48)return T(`منذ ${h} س`,`${h} h ago`);return T(`منذ ${Math.round(h/24)} يوم`,`${Math.round(h/24)} d ago`)};
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  /* «متابعة الحجوزات» صارت شاشة منفصلة (طلب د. يحيى 2026-12-26): في صفحة الإدارة يبقى تنبيه ثابت أعلى الشاشة فقط،
     والضغط عليه أو على أي تنبيه يفتح الشاشة الكاملة بتفاصيل الطلب وخيارات التحديث. البيانات من الطلبات المحمّلة أصلًا. */
  const renderAlerts=()=>{
    const data=B.adminAlerts?B.adminAlerts():null;
    if(!data||PULSE){alertsBox.hidden=true;alertsBox.innerHTML='';alertsBox.dataset.last='';return}
    const stats=data.stats||{},feed=data.feed||[],byNew=(x,y)=>(y.updatedAt||y.createdAt)-(x.updatedAt||x.createdAt);
    const open=data.items.filter(i=>i.status!=='booked');
    /* ما يحتاج تدخلًا الآن، بالأولوية: عاجل من الطبيب ← نشّطه المريض ← لم يرد ← جديد */
    const rank=i=>!(i.status==='new'||i.status==='no_answer'||i.reactivated)?4:i.urgentDoctor?0:i.reactivated?1:i.status==='no_answer'?2:3;
    /* «تحتاج إجراء» = نفس تعريف تبويب شاشة الحجوزات: عاجل، مُنشَّط، لم يرد، جديد. «تم التواصل» لا يُحسب (كان يُحسب فيظهر 15 والتبويب 0). */
    const need=open.filter(i=>rank(i)<4).length;
    const hot=open.filter(i=>rank(i)<4).sort((x,y)=>rank(x)-rank(y)||byNew(x,y)).slice(0,2);
    const why=i=>i.urgentDoctor?T('⚡ عاجل من الطبيب','⚡ Urgent from doctor'):i.reactivated?T('🔔 نشّط طلبه','🔔 Reactivated'):i.status==='no_answer'?T('📵 لم يرد — عاود الاتصال','📵 No answer — call again'):T('⏳ بانتظار التواصل','⏳ Awaiting contact');
    const chip=(cls,label,n)=>n?`<span class="v2-al-chip ${cls}">${esc(label)} <b>${n}</b></span>`:'';
    const row=i=>`<a class="v2-al-row${i.reactivated?' is-reactivated':''}${i.urgentDoctor?' is-doctor':''} st-${esc(i.status)}" href="./appointment-requests.html?focus=${encodeURIComponent(i.id)}"><b>${esc(i.name||'—')}</b><span>${esc(why(i))}</span><time>${esc(ago(i.updatedAt||i.createdAt))}</time><i aria-hidden="true">←</i></a>`;
    const html=`<a class="v2-al-bar" href="./appointment-requests.html"><span class="v2-al-count" aria-hidden="true">${need||'✓'}</span><span class="v2-al-text"><strong><i class="v2-al-bell" aria-hidden="true">🔔</i>${esc(T('متابعة الحجوزات','Bookings follow-up'))}</strong><small><i class="v2-al-live" aria-hidden="true"></i>${esc(need?T(`${need} تحتاج إجراء`,`${need} need action`):T('لا حجوزات تحتاج إجراء','No bookings need action'))}${feed.length?' · '+esc(T('آخر تحديث ','Last update ')+ago(feed[0].at)):''}</small><span class="v2-al-chips">${chip('c-urgent',T('⚡ عاجل من الطبيب','⚡ Urgent from doctor'),stats.urgent)}${chip('c-wait',T('⏳ بانتظار التواصل','⏳ Awaiting contact'),stats.waiting)}${chip('c-noans',T('📵 لم يرد','📵 No answer'),stats.noAnswer)}${chip('c-react',T('🔔 نشّطها المريض','🔔 Reactivated'),stats.reactivated)}</span></span><span class="v2-al-open">${esc(T('فتح الشاشة','Open screen'))}</span></a>`
      +(hot.length?`<div class="v2-al-rows">${hot.map(row).join('')}</div>`:'')
      +(data.noFile?.count?`<a class="v2-al-newpt" href="${esc(data.noFile.href)}"><b>${data.noFile.count}</b><span>${esc(T('🆕 مريض جديد بلا رقم ملف في قائمة هذا اليوم','🆕 new patients without a file number in this day’s list'))}</span><em>${esc(T('أكمل البيانات','Complete details'))}</em></a>`:'');
    if(html!==alertsBox.dataset.last){alertsBox.innerHTML=html;alertsBox.dataset.last=html}
    alertsBox.classList.toggle('has-need',need>0);alertsBox.hidden=false;
    /* حركة لافتة عند زيادة ما يحتاج إجراء (طلب د. يحيى 2026-12-26)، ثم التذكير المنبثق من القائمة المحمّلة أصلًا */
    const before=Number(alertsBox.dataset.need||-1);alertsBox.dataset.need=String(need);
    if(before>=0&&need>before){alertsBox.classList.remove('v2-al-bump');void alertsBox.offsetWidth;alertsBox.classList.add('v2-al-bump')}
    window.BestCareBookingReminder?.check(open.map(i=>({id:i.id,name:i.name,status:i.status,reactivated:i.reactivated,urgent:i.urgentDoctor,at:i.reactivated?i.updatedAt:i.createdAt})));
  };
  alertsBox.addEventListener('click',event=>{const b=event.target.closest('button[data-al-id]');if(!b)return;
    alertsBox.querySelectorAll('button[data-al-id]').forEach(x=>{if(x.dataset.alId===b.dataset.alId)x.disabled=true});
    B.setAppointmentRequestStatus?.(b.dataset.alId,b.dataset.alSt,b)});
  window.addEventListener('bestcare:alerts',renderAlerts);window.addEventListener('bestcare:render',renderAlerts);
  new MutationObserver(renderAlerts).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
  setInterval(()=>{if(!doc.hidden&&!alertsBox.hidden)renderAlerts()},60000);renderAlerts();
  tasks();window.addEventListener('bestcare:render',tasks);new MutationObserver(tasks).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
}

/* شاشة «اختر مهمتك»: أربع مهام واللغة، بقالب المسودة وأسمائها كما هي */
const roleOptions=doc.querySelector('#roleModal .role-options');
if(roleOptions&&TPL.entry){
  const host=doc.createElement('div');host.id='v2Entry';host.className='v2-root';
  roleOptions.before(host);body.classList.add('v2-entry');
  const go=href=>{location.href=href};
  /* طلب المالك 2026-12-12: الجهاز يتذكر آخر مهمة مختارة (مفتاح محلي، بلا بيانات مرضى)، واللغة بمفتاحها القائم bestcare_lang */
  const lastTask=()=>B.lastTask?B.lastTask():'';
  const rememberTask=key=>{if(B.rememberTask)B.rememberTask(key)};
  const entryValues=()=>{
    const s=B.snapshot(),e=s.lang==='en',clinic=encodeURIComponent(s.clinicId);
    const remembered=lastTask();
    const cur=remembered&&(remembered!=='rec'||s.role==='admin'||s.jobTitle==='reception')?remembered:DESK?'rec':'adm';
    const L=e?{title:'Best Care Clinics',hint:'Choose your task',foot:'You only see the tasks your account is allowed to open',langBtn:'العربية',
      rec:['Reception','Confirm arrival, mark late, confirm payment orders and payment'],adm:['Coordination & Doctor','Main screen: scheduling, plans, procedures and follow-up'],
      nurse:['Quick plans','Dental assistant: patient list, choose the doctor, enter quick plans'],view:['Clinic Screen','Queue display: now, next and after, with live timing — keep the clinic dashboard open on the same device']}
      :{title:'عيادات أفضل عناية',hint:'اختر مهمتك',foot:'تظهر لك فقط المهام المسموحة لحسابك',langBtn:'English',
      rec:['الاستقبال','تأكيد الوصول، تسجيل التأخر، تأكيد أوامر الدفع ودفع المريض'],adm:['التنسيق والطبيب','الشاشة الرئيسية: الجدولة والخطط والإجراءات والمتابعة'],
      nurse:['شاشة الخطط السريعة','مساعدة الطبيب: قائمة المرضى، اختيار الطبيب، إدخال الخطط السريعة'],view:['شاشة العيادة','عرض الدور: الآن والتالي ومن بعده، بتوقيت حي — يجب أن تبقى لوحة العيادة مفتوحة على الجهاز نفسه']};
    const picks={
      rec:()=>go(`./index.html?view=admin&desk=reception&clinic=${clinic}`),
      adm:()=>{const button=roleOptions.querySelector(`[data-role-view="${s.role==='admin'?'admin':'clinic'}"]`);if(button)button.click();else go(`./index.html?view=${s.role==='admin'?'admin':'clinic'}&clinic=${clinic}`)},
      nurse:()=>go(`./nurse.html?clinic=${clinic}${e?'&lang=en':''}`),
      // تبويب مستقل لأن بياناتها تأتي من اللوحة المفتوحة؛ وإن حُجب التبويب تُفتح في الصفحة نفسها
      view:()=>{const w=window.open(`./waiting-display.html?clinic=${clinic}`,'bestcareWaitingDisplay');if(!w)go(`./waiting-display.html?clinic=${clinic}`)}
    };
    const role=(key,tn)=>({title:L[key][0],desc:L[key][1],tone:tn,on:cur===key,isRec:key==='rec',isAdm:key==='adm',isNurse:key==='nurse',isView:key==='view',bd:cur===key?tn:'#e3ebe7',bg:cur===key?'#f4faf7':'#ffffff',pick:()=>{rememberTask(key);picks[key]()}});
    const roles=[role('adm','#176344'),role('nurse','#6b4fb3'),role('view','#2e7dd1')];
    if(s.role==='admin'||s.jobTitle==='reception')roles.unshift(role('rec','#b26a00'));
    // آخر مهمة مختارة على هذا الجهاز تظهر أولًا ومميزة (يمكن اختيار غيرها)
    const lastIndex=roles.findIndex(item=>item.on);if(remembered&&lastIndex>0)roles.unshift(roles.splice(lastIndex,1)[0]);
    return {dir:e?'ltr':'rtl',title:L.title,hint:L.hint,foot:L.foot,langBtn:L.langBtn,toggleLang:()=>doc.getElementById('langBtn')?.click(),roles};
  };
  const entryView=ENGINE.mount(host,TPL.entry,entryValues);
  window.addEventListener('bestcare:render',()=>entryView.update());
  new MutationObserver(()=>entryView.update()).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
  const modal=doc.getElementById('roleModal');
  if(modal)new MutationObserver(()=>entryView.update()).observe(modal,{attributes:true,attributeFilter:['class']});
}

/* «المستخدمون والصلاحيات» بقالب المسودة: القائمة والإيقاف من الخادم عبر الجسر، والإضافة بحقول النموذج الحالي نفسها */
const usersModal=doc.getElementById('usersModal'),usersCard=usersModal?.querySelector('.modal-card');
if(usersCard&&TPL.users){
  const host=doc.createElement('div');host.id='v2Users';host.className='v2-root';usersCard.insertBefore(host,usersCard.firstChild);body.classList.add('v2-users');
  const us={list:[],flt:'all',adding:false,nr:'doc',error:'',loading:false,notes:new Map()};
  const R=()=>({adm:[T('إدارة','Administration'),'#173d30'],doc:[T('طبيب وتنسيق','Doctor & coordination'),'#176344'],rec:[T('استقبال','Reception'),'#b26a00'],nur:[T('مساعدة الطبيب','Dental assistant'),'#6b4fb3']});
  const roleKey=user=>user.role==='admin'?'adm':user.jobTitle==='nurse'?'nur':user.jobTitle==='reception'?'rec':'doc';
  let usersView=null;
  const load=async()=>{us.loading=true;us.error='';usersView.update();try{us.list=await B.listUsers()}catch(error){us.error=T('تعذر تحميل المستخدمين','Could not load users')}us.loading=false;usersView.update()};
  const applyRole=key=>{us.nr=key;const role=doc.getElementById('newRole'),job=doc.getElementById('newJobTitle');if(role){role.value=key==='adm'?'admin':'clinic';role.dispatchEvent(new Event('change',{bubbles:true}))}if(job&&key!=='adm')job.value=key==='nur'?'nurse':key==='rec'?'reception':'doctor';usersView.update()};
  const usersValues=()=>{
    const r=R(),users=us.list,match=(user,k)=>k==='all'||(k==='off'?user.disabled:roleKey(user)===k&&!user.disabled);
    const FL=[['all',T('الكل','All'),'#173d30'],['adm',T('إدارة','Administration'),r.adm[1]],['doc',T('أطباء','Doctors'),r.doc[1]],['rec',T('استقبال','Reception'),r.rec[1]],['nur',T('مساعدة الطبيب','Dental assistant'),r.nur[1]],['off',T('موقوفون','Suspended'),'#b3261e']];
    const filters=FL.map(([k,label,tn])=>({label,tone:tn,n:users.filter(user=>match(user,k)).length,on:us.flt===k,bg:us.flt===k?tn:'#ffffff',fg:us.flt===k?'#ffffff':tn,pick:()=>{us.flt=k;usersView.update()}}));
    const rows=users.filter(user=>match(user,us.flt)).map(user=>{const on=!user.disabled,k=roleKey(user),locked=Boolean(user.bootstrap||user.self);
      return {name:user.displayName,meta:`@${user.username}${user.clinicId?` · ${T('عيادة','Clinic')} ${String(user.clinicId).replace('clinic-','')}`:''}${user.contact?` · ${user.contact}`:''}`,role:r[k][0],tone:on?r[k][1]:'#9fb3a9',bd:on?'#e3ebe7':'#e0b4ae',bg:on?'#ffffff':'#fbf3f2',nameFg:on?'#173d30':'#7d8f86',
        status:on?T('نشط','Active'):T('موقوف','Suspended'),stBg:on?'#e8f6ee':'#fdecea',stFg:on?'#125c3b':'#8f2418',note:us.notes.get(user.username)||'',
        toggle:async()=>{if(locked)return;try{const done=await B.setUserDisabled(user.username,on);if(done){us.notes.set(user.username,on?T('أُوقف · سجلاته محفوظة','Suspended · records kept'):T('✓ أُعيد تفعيله','✓ Reactivated'));await load()}}catch(error){us.notes.set(user.username,T('تعذر تحديث الحساب','Could not update the account'));usersView.update()}},
        tgLabel:locked?T('حساب أساسي — لا يُوقف من هنا','Primary account — cannot be suspended here'):on?T('⏸ إيقاف الحساب','⏸ Suspend account'):T('▶ إعادة تفعيل','▶ Reactivate'),tgBd:locked?'#d5dfda':on?'#b3261e':'#176344',tgBg:locked?'#f1f5f3':on?'#fdecea':'#e8f6ee',tgFg:locked?'#55695f':on?'#8f2418':'#125c3b'}});
    return {rows,filters,adding:us.adding,toggleAdd:()=>{us.adding=!us.adding;usersView.update();placeForm()},addLabel:us.adding?T('إغلاق','Close'):T('+ إضافة مستخدم','+ Add user'),addBg:us.adding?'#ffffff':'#176344',addFg:us.adding?'#176344':'#ffffff',
      roleOpts:Object.keys(r).map(k=>({label:r[k][0],tone:r[k][1],on:us.nr===k,bg:us.nr===k?r[k][1]:'#ffffff',fg:us.nr===k?'#ffffff':r[k][1],pick:()=>applyRole(k)})),
      saveNew:()=>doc.getElementById('saveUserBtn')?.click(),
      t:{title:T('المستخدمون والصلاحيات','Users and permissions'),role:T('الدور:','Role:'),save:T('حفظ المستخدم','Save user')},
      headLine:`${T('للإدارة فقط','Administration only')} · ${us.error||(us.loading?T('جارٍ التحميل…','Loading…'):`${users.filter(user=>!user.disabled).length} ${T('نشط','active')} · ${users.filter(user=>user.disabled).length} ${T('موقوف','suspended')}`)}`,
      foot:T('يدخل المستخدمون برمز تحقق يصل للجوال أو البريد، فلا توجد كلمة مرور شخصية تُعرض أو يُعاد تعيينها. «إيقاف» يمنع الدخول فورًا وينهي الجلسات المفتوحة ويُبقي كل ما سجّله المستخدم باسمه، ولا يوجد حذف نهائي.','Users sign in with a one-time code sent to their phone or email, so there is no personal password to show or reset. Suspending blocks sign-in at once, ends open sessions and keeps everything the user recorded; nothing is permanently deleted.')};
  };
  usersView=ENGINE.mount(host,TPL.users,usersValues);
  const grid=usersCard.querySelector('.grid'),errorNode=doc.getElementById('usersError');
  const placeForm=()=>{const slot=host.querySelector('[data-keep="form"]');if(slot&&grid&&grid.parentElement!==slot){slot.appendChild(grid);if(errorNode)slot.appendChild(errorNode)}if(us.adding)applyRole(us.nr)};
  new MutationObserver(()=>{if(usersModal.classList.contains('open')||usersModal.classList.contains('show')||getComputedStyle(usersModal).display!=='none'){if(!us.loading&&Date.now()-(us.at||0)>1500){us.at=Date.now();us.adding=false;load()}}}).observe(usersModal,{attributes:true,attributeFilter:['class','style','hidden']});
  new MutationObserver(()=>usersView.update()).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
}

/* «مكتمل — إثبات المنجز وأمر الدفع» بتصميم المسودة (وضع الطبيب في الخطة السريعة).
   يعرض خطة المريض الحالية؛ المنجز سابقًا (من زيارات مسجلة برقم الملف) أخضر، والطبيب يحدد ما أُنجز اليوم أو يضيف الجديد.
   عند الاعتماد تُملأ نافذة «مكتمل» الحالية بالإجراءات وأسنانها، ويراجعها الطبيب ويؤكد: الحفظ والأسعار والملحق والمعمل بالمسار القائم. */
const DoneLogic=window.BestCareQuickPlan;
if(DoneLogic&&TPL.done){
  const CODES={'حشوة تجميلية':'cosmetic-filling','حشوة بعد علاج العصب':'post-rct-filling','علاج عصب':'root-canal','إعادة علاج عصب':'root-canal-retreatment','تركيب تاج سيراميك':'ceramic-crown','تاج سيراميك فوق الزرعة':'implant-crown','تركيب مؤقت':'temporary','فينير سيراميك':'ceramic-veneer','إزالة تاج':'remove-crown','تركيب وتد':'place-post','إزالة وتد':'remove-post','خلع':'extraction','زراعة — الجزء الجراحي':'implant-surgery','دعامة زراعة':'implant-prosthetic-abutment','تطعيم عظمي':'bone-graft','رفع جيب أنفي':'sinus-lift','علاج لثة':'periodontal-treatment','تحويل: تنظيف GBT':'cleaning-gbt','تحويل: تقويم':'ortho-referral','طقم متحرك':'removable-denture','قالب تبييض':'whitening-trays','قالب حماية العضة':'night-guard','تصميم ابتسامة':'smile-design','تركيبة على زرعة قديمة':'prosthesis-old-implant','إزالة زرعة':'implant-removal','حل مشكلة إجراء سابق':'fix-previous-procedure'};
  const NAMES=Object.fromEntries(Object.entries(CODES).map(([name,code])=>[code,name]));
  const PHASE={initial:1,implant:2,prosthetic:3};
  const host=doc.createElement('div');host.id='v2Done';host.className='v2-root';host.hidden=true;host.setAttribute('role','dialog');host.setAttribute('aria-modal','true');
  host.innerHTML='<button type="button" class="v2-done-close" data-done-close>✕</button><div class="v2-done-body"></div>';
  body.appendChild(host);
  const bodyNode=host.querySelector('.v2-done-body'),closeBtn=host.querySelector('[data-done-close]');
  const logic=new DoneLogic();
  let current=null,notice='',busy=false;
  const L=(a,b)=>en()?b:a;
  // الإغلاق بـ✕ يحفظ التحديد الحالي (لا يعود تحديد قديم)، والإرسال الناجح يمسحه (bestcare:completion-saved)
  const close=byUser=>{const was=current;keepDone();host.hidden=true;body.classList.remove('v2-done-open');current=null;loadSeq+=1;if(byUser===true&&was&&B.doneClosed)B.doneClosed(was.patientId,was.mode||'payment')};
  closeBtn.addEventListener('click',()=>close(true));
  doc.addEventListener('keydown',event=>{if(event.key==='Escape'&&!host.hidden)close(true)});
  const toothNumbers=teeth=>teeth.map(Number).filter(n=>n>=11&&n<=48);
  function linesFrom(ctx){
    const lines=[],st={},fr={};let id=1;
    const done=(code,tooth)=>ctx.history.some(entry=>entry.code===code&&(tooth===null?true:entry.teeth.includes(String(tooth))));
    const sentKeys=new Set(),sent=Array.isArray(ctx.sentToday)?ctx.sentToday:[];
    const sentHit=(code,tooth)=>sent.find(entry=>entry.code===code&&(tooth===null?true:entry.teeth.includes(String(tooth)))),sentFor=(code,tooth)=>Boolean(sentHit(code,tooth));
    // ما سُجّل أو أُرسل في هذه الزيارة يعود «اليوم» قابلًا للتعديل: إعادة الإرسال تحمل الأمر كاملًا لا الجديد وحده
    (ctx.plan?.items||[]).forEach(item=>{
      if(!item.code&&!item.service)return;
      const proc=NAMES[item.code]||item.service||item.code,teeth=toothNumbers(item.teeth),line={id:id++,proc,code:item.code,teeth,ph:PHASE[item.kind]||1};
      if(item.code==='implant-surgery')line.ref='imp';if(item.code==='extraction')line.ref='ext';
      if(item.pending)line.opt=true;
      if(!teeth.length)Object.assign(line,{jaw:'b',tag:L('كل الفم','Full mouth'),tagEn:'Full mouth'});
      lines.push(line);
      (teeth.length?teeth:[0]).forEach(tooth=>{const key=`${line.id}:${tooth}`;if(sentFor(item.code,teeth.length?tooth:null)){st[key]='today';if(sentHit(item.code,teeth.length?tooth:null).free)fr[key]=true}else if(done(item.code,teeth.length?tooth:null))st[key]='done'});
    });
    // ما أُرسل اليوم وليس في الخطة (أُضيف جديدًا من المخطط): يظهر منجزًا «أُرسل اليوم» ولا يُرسل مرة أخرى
    sent.forEach(entry=>{
      const teeth=toothNumbers(entry.teeth),covered=tooth=>lines.some(line=>line.code===entry.code&&(tooth===0?!line.teeth.length:line.teeth.includes(tooth)));
      const rest=teeth.length?teeth.filter(tooth=>!covered(tooth)):(covered(0)?[]:[0]);if(!rest.length)return;
      const line={id:id++,proc:NAMES[entry.code]||entry.name||entry.code,code:entry.code,teeth:rest.filter(Boolean),ph:1};
      if(!line.teeth.length)Object.assign(line,{jaw:'b',tag:L('كل الفم','Full mouth'),tagEn:'Full mouth'});
      lines.push(line);(line.teeth.length?line.teeth:[0]).forEach(tooth=>{st[`${line.id}:${tooth}`]='today';if(entry.free)fr[`${line.id}:${tooth}`]=true});
    });
    return {lines,st,sentKeys,fr,editing:sent.length>0};
  }
  function todayItems(){
    const s=logic.state,st=s.st||{},out=[];
    (s.lines||[]).forEach(line=>{
      if(line.opt)return;
      const fr=s.fr||{},all=(line.teeth&&line.teeth.length?line.teeth:[0]).filter(tooth=>st[`${line.id}:${tooth}`]==='today');
      [false,true].forEach(free=>{const teeth=all.filter(tooth=>Boolean(fr[`${line.id}:${tooth}`])===free);if(teeth.length)out.push({code:line.code||CODES[line.proc]||'unlisted',name:line.proc,teeth:teeth.filter(Boolean).map(String),quantity:teeth.length,free})});
    });
    return out;
  }
  /* زر واحد: «إكمال أمر الدفع» (تعبئة النافذة ثم مراجعة الإكمال والحفظ الآمن القائم) أو «تسجيل المنجز وإكمال» (بالخيار المختار، بلا أمر دفع).
     الشاشة تُغلق قبل المراجعة حتى تظهر نافذة المراجعة فوقها؛ الإلغاء يُبقي التحديد (keepDone) لإعادة الفتح. */
  async function send(){
    if(busy||!current)return;
    const items=todayItems();
    if(!items.length){
      if(current.mode==='record'&&B.completeWithoutDone){const id=current.patientId,choice=current.choice||'';close();await B.completeWithoutDone(id,choice);return}
      notice=L('حدد المنجز اليوم أولًا: اضغط السن ثم الإجراء','Mark today’s work first: tap the tooth, then the procedure');view.update();return}
    keepDone();
    const patientId=current.patientId,mode=current.mode||'payment';
    busy=true;notice=L('جارٍ تجهيز التأكيد…','Preparing the confirmation…');view.update();
    if(mode==='record'){busy=false;close();await B.recordDone(patientId,items.filter(item=>item.code));return}
    const labItems=items.filter(item=>B.requiresLab&&B.requiresLab(item));
    const lab=LAB_IN_DONE&&labItems.length?{work:labUi.work,name:labUi.name==='other'?labUi.custom.trim():labUi.name,material:labUi.material.trim(),shade:labUi.shade.trim(),sentNow:labUi.sentNow,followUpDays:labUi.followUpDays}:null;
    busy=false;close();
    // ما ليس له رمز في قائمة العيادة يُرسل باسمه فيُنقل إلى «إجراء آخر» في النافذة بدل إسقاطه (ويظهر في المراجعة)
    const result=await B.prefillCompletion(patientId,items.filter(item=>item.code),lab,{complete:true});
    const mapped=[...new Set([...(result.mappedToOther||[]),...(result.missing||[])])].map(name=>B.procedureName?B.procedureName(name):name);
    if(mapped.length&&B.notify)B.notify(L('أُضيفت كـ«إجراء آخر»','Added as “Other procedure”'),L(`غير موجودة في قائمة إجراءات العيادة: ${mapped.join('، ')} — راجع الاسم والعدد.`,`Not in the clinic procedure list: ${mapped.join(', ')} — check the name and quantity.`));
  }
  /* «أُنجز X من Y» لبنود الخطة الأساسية (المحتمل خارج العد) */
  function progressOf(){const s=logic.state,st=s.st||{},keys=(s.lines||[]).filter(line=>!line.opt).flatMap(line=>(line.teeth.length?line.teeth:[0]).map(tooth=>`${line.id}:${tooth}`));return{done:keys.filter(key=>st[key]==='done').length,total:keys.length}}
  /* ترتيب صفوف الخطة كما يبنيها منطق المسودة (مرحلة ← أول ظهور للإجراء ← المحتمل آخرًا) لوسم «أُرسل اليوم» على أسنانها */
  function rowProcs(lines){
    const out=[];[1,2,3,4].forEach(n=>{const groups=[];lines.filter(line=>line.ph===n).forEach(line=>{const key=line.proc+(line.opt?'?':'');let g=groups.find(x=>x.key===key);if(!g){g={key,opt:!!line.opt,lines:[]};groups.push(g)}g.lines.push(line)});groups.sort((x,y)=>x.opt-y.opt).forEach(g=>out.push(g))});
    return out;
  }
  function polish(vals){
    const s=logic.state,lines=s.lines||[],st=s.st||{},sentKeys=current?.sentKeys||new Set();
    // مراحل بلا بنود («2 · الجراحة — أُنجز 0 من 0») لا تُعرض
    const flat=(vals.flat||[]).filter((item,i,list)=>!item.isHead||(list[i+1]&&list[i+1].isRow));
    // «أُرسل اليوم» على أسنان ما أُرسل في زيارة اليوم نفسها
    if(sentKeys.size){const groups=rowProcs(lines);let r=0;flat.forEach(item=>{if(!item.isRow)return;const g=groups[r++];if(!g||g.opt)return;
      const keys=g.lines.flatMap(line=>(line.teeth.length?line.teeth:[0]).map(tooth=>`${line.id}:${tooth}`));
      item.chips=(item.chips||[]).map((chip,k)=>sentKeys.has(keys[k])&&st[keys[k]]==='done'?{...chip,label:chip.label+L(' · أُرسل اليوم',' · sent today'),aria:`${chip.aria} ${L('أُرسل اليوم','sent today')}`}:chip)})}
    // سن أُنجزت كل بنوده المخططة: إطار أخضر
    const allDone=n=>{const keys=lines.filter(line=>!line.opt&&line.teeth.includes(n)).map(line=>`${line.id}:${n}`);return keys.length&&keys.every(key=>st[key]==='done')};
    const mark=list=>(list||[]).map(t=>allDone(t.n)?{...t,cls:`${t.cls} alldone`}:t);
    return {...vals,flat,upper:mark(vals.upper),lower:mark(vals.lower)};
  }
  // QA3: الواجهة الإنجليزية — لا سطر عربي تحت أزرار الإحالة، واسم الحشوة كما في الكتالوج الإنجليزي («Cosmetic filling»)
  function localizeEn(vals){
    if(!en())return vals;
    return catalogNamesEn({...vals,refs:(vals.refs||[]).map(r=>({...r,en:''}))});
  }
  function catalogNamesEn(value){
    if(typeof value==='string')return value.replace(/Composite filling/g,'Cosmetic filling');
    if(Array.isArray(value))return value.map(catalogNamesEn);
    if(value&&Object.prototype.toString.call(value)==='[object Object]'){const next={};for(const key of Object.keys(value))next[key]=catalogNamesEn(value[key]);return next}
    return value;
  }
  function values(){
    const vals=localizeEn(polish(logic.renderVals())),ctx=current;
    const state=ctx?(ctx.loading&&!ctx.plan?L(' · جارٍ تحميل الخطة…',' · loading the plan…'):ctx.errors?.length?L(' · تعذّر تحميل جزء من الخطة أو الزيارات السابقة — ما يظهر قد يكون ناقصًا',' · part of the plan or previous visits could not be loaded'):!ctx.plan?L(' · لا خطة محفوظة لهذا المريض — ما تختاره يصبح خطة مرتبطة بأمر الدفع',' · no saved plan — what you pick becomes a payment-linked plan'):ctx.plan.source==='quick'?L(' · الأسنان المميزة من الخطة السريعة: اضغط السن ثم الإجراء لتسجيله منجزًا',' · Highlighted teeth come from the quick plan: tap the tooth, then the procedure to mark it done'):L(' · الأسنان المميزة لها خطة: اضغط السن ثم الإجراء لتسجيله منجزًا',' · Highlighted teeth have planned work: tap the tooth, then the procedure to mark it done')):'';
    return {...vals,
      idFields:[{label:L('المريض','Patient'),value:ctx&&ctx.name?`${ctx.name}${ctx.file?` · ${L('ملف','File')} ${ctx.file}`:''}`:'—'},{label:L('الطبيب','Dentist'),value:ctx?.doctor||'—'},{label:L('ترقيم الأسنان','Tooth numbering'),value:'FDI (11–48)'}],
      selText:notice?'⚠ '+notice:vals.selText,
      tHint:vals.tHint+state+(ctx&&ctx.plan&&progressOf().total?L(` · أُنجز ${progressOf().done} من ${progressOf().total}`,` · ${progressOf().done} of ${progressOf().total} done`):'')+(ctx?.mode==='record'&&ctx.choiceLabel?L(` · بلا أمر دفع: ${ctx.choiceLabel}`,` · no payment order: ${ctx.choiceLabel}`):'')+L(' · لعدة أسنان: حدد الأسنان ثم اضغط إجراءً واحدًا',' · several teeth: select them, then tap one procedure')+(ctx?.sentToday?.length?L(' · تعديل: ما سُجّل سابقًا معلَّم «اليوم» — أضف أو أزل ثم أعد الإرسال'+(ctx.sentPaid?' (سبق تنفيذ الدفع: يصل الإدارة أمر محدَّث)':''),' · Editing: earlier work is marked “today” — add or remove, then send again'+(ctx.sentPaid?' (payment was already completed: administration gets an updated order)':'')):'')+(ctx?.sentExtra?.length?L(` · ⚠️ لا يظهر هنا: ${ctx.sentExtra.join('، ')} — أعد إضافته من «النافذة الكاملة» إن لزم`,` · ⚠️ Not shown here: ${ctx.sentExtra.join(', ')} — re-add it from the full window if needed`):'')+(ctx?.sentKeys?.size?L(' · ما أُرسل اليوم يظهر منجزًا «أُرسل اليوم» ولا يُرسل مرة ثانية',' · items already sent today show as “sent today” and are not sent again'):'')+(ctx?.pendingSync?L(' · ⏳ إكمال اليوم بانتظار المزامنة — لم يصل للإدارة بعد',' · ⏳ today’s completion is pending sync — not delivered yet'):''),
      popDir:en()?'ltr':'rtl',closeAria:L('إغلاق','Close'),
      modePlan:()=>{if(current){const id=current.patientId;close();B.openQuickPlan(id)}},modeDone:()=>{},
      toggleLang:()=>doc.getElementById('langBtn')?.click(),
      tText:L('النافذة الكاملة بدون مخطط','Full window without the chart'),openText:()=>{if(!current)return;keepDone();if(doc.getElementById('paymentModal')?.classList.contains('open')){close();if(B.fullCompletionEditor)B.fullCompletionEditor();return}if(todayItems().length){send();return}const id=current.patientId;close();B.openPayment(id)},
      send,sendLabel:busy?L('جارٍ التجهيز…','Preparing…'):!todayItems().length?(ctx?.mode==='record'&&B.completeWithoutDone?L('✓ إكمال بدون تسجيل منجز','✓ Complete without recording work'):vals.sendLabel):ctx?.mode==='record'?L('✓ تسجيل المنجز وإكمال','✓ Record work and complete'):L('✓ إكمال أمر الدفع','✓ Complete the payment order')};
  }
  const view=ENGINE.mount(bodyNode,TPL.done,values);
  /* طلب المعمل السريع: يظهر تلقائيًا عند تحديد تاج أو أي إجراء معملي، ويعبّئ نموذج المعمل بعد تأكيد الدفع */
const LAB_IN_DONE=false;
  const labUi={name:'',custom:'',work:'',material:'',shade:'',sentNow:false,followUpDays:0};
  const FOLLOW=[[0,'بدون','None'],[3,'3 أيام','3 days'],[7,'أسبوع','1 week'],[14,'أسبوعين','2 weeks']];
  const MATERIALS=['زركون','E-max','PFM','مؤقت'];
  const MATERIAL_EN={'زركون':'Zirconia','مؤقت':'Temporary'};
  const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const chip=(attr,value,label,on)=>`<button type="button" class="v2-chip${on?' on':''}" ${attr}="${esc(value)}" aria-pressed="${on}">${esc(label)}</button>`;
  function renderLab(){
    const slot=bodyNode.querySelector('#v2DoneLab');if(!slot)return;
    // طلب المالك 2026-12-12: لا لوحة معمل داخل شاشة أمر الدفع — المعمل خيار اختياري في مراجعة الإكمال
    if(!LAB_IN_DONE){slot.innerHTML='';slot.hidden=true;return}
    const items=current?todayItems().filter(item=>B.requiresLab&&B.requiresLab(item)):[];
    if(!items.length){slot.innerHTML='';slot.hidden=true;return}
    slot.hidden=false;
    const opts=B.labOptions?B.labOptions():{},labs=opts.labs||[],works=opts.works||[];
    if(!labUi.work&&opts.suggest)labUi.work=opts.suggest(items)||'';
    const units=items.reduce((n,item)=>n+Math.max(1,Number(item.quantity||1)),0),teeth=[...new Set(items.flatMap(item=>item.teeth||[]))];
    slot.innerHTML=`<div class="v2-donelab" role="group" aria-label="${esc(L('طلب المعمل','Lab order'))}">
<div class="v2-donelab-head">🧪 ${esc(L('طلب المعمل','Lab order'))} · ${esc(items.map(item=>B.procedureName?B.procedureName(item.name,item.code):item.name).join(L('، ',', ')))} · ${units} ${esc(L('وحدة','unit(s)'))}${teeth.length?` · ${esc(L('الأسنان','Teeth'))} ${esc(teeth.join(', '))}`:''}</div>
<div class="v2-donelab-row"><span>${esc(L('نوع العمل','Work'))}</span><div class="v2-chips">${works.map(w=>chip('data-work',w.value,w.label,labUi.work===w.value)).join('')}</div></div>
<div class="v2-donelab-row"><span>${esc(L('المعمل','Lab'))}</span><div class="v2-chips">${labs.map(name=>chip('data-lab',name,name,labUi.name===name)).join('')}${chip('data-lab','other',L('معمل آخر','Other lab'),labUi.name==='other')}${labUi.name==='other'?`<input data-lab-custom maxlength="100" value="${esc(labUi.custom)}" placeholder="${esc(L('اسم المعمل','Lab name'))}">`:''}</div></div>
<div class="v2-donelab-row"><span>${esc(L('المادة','Material'))}</span><div class="v2-chips">${MATERIALS.map(m=>chip('data-mat',m,L(m,MATERIAL_EN[m]||m),labUi.material===m)).join('')}<input data-lab-shade maxlength="50" value="${esc(labUi.shade)}" placeholder="${esc(L('اللون (اختياري)','Shade (optional)'))}"></div></div>
<div class="v2-donelab-row"><span>${esc(L('الحالة','Status'))}</span><div class="v2-chips">${chip('data-sent','0',L('⏳ بانتظار التسليم','⏳ Awaiting handoff'),!labUi.sentNow)}${chip('data-sent','1',L('📦 سُلّم للمعمل الآن','📦 Handed to lab now'),labUi.sentNow)}</div></div>
<div class="v2-donelab-row"><span>${esc(L('⏰ تذكير متابعة','⏰ Follow-up'))}</span><div class="v2-chips">${FOLLOW.map(([d,ar,e])=>chip('data-follow',String(d),L(ar,e),labUi.followUpDays===d)).join('')}</div></div>
<small class="v2-donelab-note">${esc(L('بعد تأكيد أمر الدفع يُفتح نموذج المعمل معبّأً بهذه البيانات — راجعه واضغط حفظ.','After confirming the payment order, the lab form opens pre-filled — review it and press save.'))}</small></div>`;
  }
  bodyNode.addEventListener('click',event=>{
    const t=event.target.closest('[data-lab],[data-mat],[data-sent],[data-work],[data-follow]');if(!t||!bodyNode.querySelector('#v2DoneLab')?.contains(t))return;
    if(t.dataset.lab!==undefined)labUi.name=labUi.name===t.dataset.lab?'':t.dataset.lab;
    if(t.dataset.work!==undefined)labUi.work=t.dataset.work;
    if(t.dataset.mat!==undefined)labUi.material=labUi.material===t.dataset.mat?'':t.dataset.mat;
    if(t.dataset.sent!==undefined)labUi.sentNow=t.dataset.sent==='1';
    if(t.dataset.follow!==undefined)labUi.followUpDays=Number(t.dataset.follow)||0;
    renderLab();if(labUi.name==='other')bodyNode.querySelector('[data-lab-custom]')?.focus();
  });
  bodyNode.addEventListener('input',event=>{if(event.target.matches('[data-lab-custom]'))labUi.custom=event.target.value;if(event.target.matches('[data-lab-shade]'))labUi.shade=event.target.value});
  logic.onChange=()=>{notice='';if(current)current.touched=true;view.update();renderLab();renderStatus()};
  new MutationObserver(()=>{logic.state.lang=en()?'en':'ar';closeBtn.setAttribute('aria-label',L('إغلاق','Close'));view.update();renderLab()}).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
  closeBtn.setAttribute('aria-label',L('إغلاق','Close'));
  /* حفظ ما حُدد في رسم الأسنان عند الانتقال للنافذة الكاملة، ليعود كما هو عند الرجوع للمخطط لنفس المريض */
  let kept=null;
  function keepDone(){if(current&&!current.loading)kept={patientId:current.patientId,lines:logic.state.lines,st:{...(logic.state.st||{})},fr:{...(logic.state.fr||{})},at:Date.now()}}
  window.addEventListener('bestcare:completion-saved',event=>{const id=String(event.detail?.patientId||'');if(kept&&(!id||kept.patientId===id))kept=null});
  window.BestCareDone=async(patientId,options={})=>{
    const mode=options?.mode==='record'?'record':'payment',choiceLabel=String(options?.choiceLabel||''),choice=String(options?.choice||'');
    // الهوية تُملأ فورًا من بيانات اليوم (لا حقول فارغة أثناء التحميل)
    const identity=(B.completionIdentity&&B.completionIdentity(patientId))||{};
    current={patientId:String(patientId),loading:true,name:String(identity.name||''),file:String(identity.file||''),doctor:String(identity.doctor||''),plan:null,history:[],errors:[],mode,choice,choiceLabel};notice='';
    logic.state={lang:en()?'en':'ar',mode:'done',lines:[],sel:[],st:{},sent:false};
    Object.assign(labUi,{name:(B.labOptions?B.labOptions().last:'')||'',custom:'',work:'',material:'',shade:'',sentNow:false,followUpDays:0});
    if(labUi.name&&B.labOptions&&!B.labOptions().labs.includes(labUi.name)){labUi.custom=labUi.name;labUi.name='other'}
    host.hidden=false;body.classList.add('v2-done-open');view.update();renderStatus();host.scrollTop=0;
    await loadContext(String(patientId),mode,choiceLabel,choice);
  };
  /* donefix: كل جزء (الخطة ثم الزيارات السابقة) يُرسم فور وصوله؛ تحديد الطبيب أثناء التحميل لا يُمسح (يُدمج فوق الحالة الجديدة).
     بعد انتهاء الطلبات: إما المحتوى، أو «تعذّر تحميل…» مع زر «إعادة المحاولة» — لا «جارٍ تحميل» عالقة. */
  let loadSeq=0;
  async function loadContext(patientId,mode,choiceLabel,choice){
    const seq=++loadSeq;let restored=false;
    const apply=ctx=>{
      if(seq!==loadSeq||!current||current.patientId!==patientId||!ctx)return;
      const built=linesFrom(ctx),touched=current.touched?{...(logic.state.st||{})}:null;
      const keepFr=current.touched?logic.state.fr:undefined;
      current={...ctx,name:ctx.name||current.name,file:ctx.file||current.file,doctor:ctx.doctor||current.doctor,sentKeys:built.sentKeys,mode,choice,choiceLabel,touched:current.touched};
      const linesSame=JSON.stringify((logic.state.lines||[]).map(line=>[line.code,line.teeth]))===JSON.stringify(built.lines.map(line=>[line.code,line.teeth]));
      // ما حدده الطبيب «اليوم» يبقى إن لم تتغير بنود الخطة؛ «منجز» من الزيارات السابقة يُضاف فوقه
      const st=touched&&linesSame?{...built.st,...Object.fromEntries(Object.entries(touched).filter(([,value])=>value==='today'))}:built.st;
      logic.state={...logic.state,lines:touched&&!linesSame&&!built.lines.length?logic.state.lines:built.lines,st,...(keepFr?{fr:keepFr}:built.editing?{fr:built.fr}:{})};
      // التحديد المحفوظ لا يُستعاد فوق ما أُرسل اليوم (لا تعبئة مكررة)، ويُتجاهل إن أُرسل شيء بعد حفظه
      if((!restored||!current.touched)&&!ctx.loading&&kept&&kept.patientId===patientId&&Date.now()-kept.at<60*60*1000&&kept.lines?.length&&!built.editing){restored=true;logic.state={...logic.state,lines:kept.lines,st:{...built.st,...kept.st},fr:kept.fr}}
      view.update();renderStatus();
      // لوحة المعمل تُبنى من الاختيار المستعاد أيضًا (لا تختفي عند الرجوع للمخطط)
      renderLab();
    };
    let ctx=null;
    try{ctx=await B.completionContext(patientId,apply)}catch{ctx={...current,loading:false,errors:['plan']}}
    if(seq!==loadSeq||!current||current.patientId!==patientId)return;
    if(!ctx){close();return}
    apply({...ctx,loading:false});
  }
  /* سطر حالة فوق الشاشة (خارج القالب): التحميل، أو الخطأ مع «إعادة المحاولة»، أو مفتاح «من الخطة» بلغتين */
  const statusBar=doc.createElement('div');statusBar.className='v2-done-status';statusBar.setAttribute('role','status');statusBar.setAttribute('aria-live','polite');
  host.insertBefore(statusBar,bodyNode);
  function renderStatus(){
    const ctx=current;if(!ctx){statusBar.hidden=true;statusBar.innerHTML='';return}
    const planTeeth=(logic.state.lines||[]).filter(line=>!line.opt&&line.teeth.length).map(line=>`${line.proc} ${line.teeth.join(L('، ',', '))}`);
    let html='';
    if(ctx.plan&&planTeeth.length)html+=`<span class="v2-done-fromplan">🦷 ${esc(L('من الخطة','From the plan'))}: ${esc(planTeeth.join(' · '))}</span>`;
    if(ctx.loading)html+=`<span class="v2-done-loading">${esc(ctx.plan?L('جارٍ تحميل الزيارات السابقة…','Loading previous visits…'):L('جارٍ تحميل الخطة…','Loading the plan…'))}</span>`;
    else if(ctx.errors?.length)html+=`<span class="v2-done-error">⚠ ${esc(ctx.errors.includes('plan')?L('تعذّر تحميل الخطة','Could not load the plan'):L('تعذّر تحميل الزيارات السابقة','Could not load previous visits'))}</span><button type="button" class="v2-done-retry" data-done-retry>${esc(L('↻ إعادة المحاولة','↻ Retry'))}</button>`;
    statusBar.innerHTML=html;statusBar.hidden=!html;
  }
  statusBar.addEventListener('click',event=>{if(event.target.closest('[data-done-retry]')&&current){const {patientId,mode,choiceLabel,choice}=current;current={...current,loading:true,errors:[]};view.update();renderStatus();loadContext(patientId,mode,choiceLabel,choice)}});
}
})();

/* رقم النسخة أسفل الصفحة: يكشف الأجهزة العالقة على نسخة قديمة (يكفي مقارنته بين جهازين) */
(()=>{try{const v=(/[?&]v=([^&]+)/.exec(document.querySelector('script[src*="dashboard.js"]')?.getAttribute('src')||'')||[])[1];if(!v||document.getElementById('v2Version'))return;
const el=document.createElement('div');el.id='v2Version';el.className='v2-version';el.textContent='v'+v;el.setAttribute('aria-hidden','true');document.body.appendChild(el)}catch{}})();

/* QA5: الأزرار العائمة (المساعد وزر الوضع الداكن) لا تغطي أزرار الصفحة أو النوافذ.
   - نافذة حوار مفتوحة (.modal.open) ← صنف bc-dialog-open على body فيُخفى المساعد (احتياط للمتصفحات بلا :has).
   - على الجوال: إذا وقع تحت الزر العائم زر/رابط قابل للنقر (مثل «تأكيد الاستلام») يُزاح الزر العائم مؤقتًا (v2-fab-dodge) حتى يتحرك المحتوى.
   فحص محلي للتخطيط فقط عند التمرير/تغيير الحجم/إعادة الرسم — لا طلبات شبكة. */
(()=>{
  const doc=document,body=doc.body;if(!body)return;
  const FLOATING=['#yahyaAssistantBtn','#themeToggleBtn'];
  const INTERACTIVE='button,a[href],select,input:not([type=hidden]),summary,[role=button]';
  function syncDialog(){body.classList.toggle('bc-dialog-open',Boolean(doc.querySelector('.modal.open')))}
  function covered(el){
    const r=el.getBoundingClientRect();if(!r.width||!r.height)return false;
    const points=[[r.left+r.width/2,r.top+r.height/2],[r.left+4,r.top+4],[r.right-4,r.top+4],[r.left+4,r.bottom-4],[r.right-4,r.bottom-4]];
    return points.some(([x,y])=>doc.elementsFromPoint(x,y).some(node=>{
      if(el.contains(node)||node.closest('.yahya-assistant-root,.theme-toggle,.doctor-floating-alerts'))return false;
      const target=node.closest(INTERACTIVE);return Boolean(target&&!target.disabled&&target!==el);
    }));
  }
  let frame=0;
  function check(){
    frame=0;syncDialog();
    const mobile=window.matchMedia('(max-width:680px)').matches;
    FLOATING.forEach(sel=>{const el=doc.querySelector(sel);if(!el)return;
      const open=el.getAttribute('aria-expanded')==='true';
      el.classList.toggle('v2-fab-dodge',mobile&&!open&&covered(el));
    });
  }
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(check)};
  window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
  window.addEventListener('bestcare:render',schedule);
  doc.addEventListener('click',()=>setTimeout(schedule,0),true);
  const dialogObserver=new MutationObserver(syncDialog);doc.querySelectorAll('.modal').forEach(modal=>dialogObserver.observe(modal,{attributes:true,attributeFilter:['class']}));
  schedule();
})();
