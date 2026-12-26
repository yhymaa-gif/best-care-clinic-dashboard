/* طلب موعد بالأزرار: الخدمة ← اليوم المفضل (غير نهائي) ← البيانات ← المراجعة والإرسال (طلب د. يحيى 2026-12-26).
   الأيام من الخادم: أيام العمل القادمة، والمغلق منها (إجازات تضبطها الإدارة) معطّل. الطلب يصل إلى صفحة طلبات المواعيد وتنبيهات الإدارة. */
(()=>{
  const isMobile=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  document.documentElement.classList.toggle('mobile-device',isMobile);
  const $=id=>document.getElementById(id),startedAt=Date.now(),source=new URLSearchParams(location.search).get('source')||(/^\/book\/?$/.test(location.pathname)?'dr-yahyahadi':'direct');
  let lang='ar';try{lang=localStorage.getItem('bestcare_lang')==='en'?'en':'ar'}catch{}
  const T=(ar,en)=>lang==='en'?en:ar;
  /* أيقونات مرسومة (SVG) بدل الإيموجي: شكل واحد على آيفون وأندرويد */
  const TOOTH='M12 5.5C10.5 4 8.5 3.5 7 4 4.5 4.8 4 7.5 4.6 10c.6 2.5.9 4 1.2 6.5.2 2 .7 4 1.8 4 1.2 0 1.4-2 1.8-3.7.4-1.8 1.2-2.8 2.6-2.8s2.2 1 2.6 2.8c.4 1.7.6 3.7 1.8 3.7 1.1 0 1.6-2 1.8-4 .3-2.5.6-4 1.2-6.5.6-2.5.1-5.2-2.4-6-1.5-.5-3.5 0-5 1.5z';
  const ICONS={
    examination:[['circle',{cx:10.5,cy:10.5,r:6.5}],['path',{d:'M15.4 15.4l5.1 5.1'}],['path',{d:'M7.6 10.4a3 3 0 0 1 2.9-2.9'}]],
    pain:[['path',{d:'M13.2 2.5 5 13.5h6l-1.2 8L18 10.5h-6l1.2-8z'}]],
    restorative:[['path',{d:TOOTH}],['circle',{cx:12,cy:9.6,r:1.7,fill:'currentColor',stroke:'none'}]],
    root_canal:[['path',{d:TOOTH}],['path',{d:'M9.9 8.6c-.2 3-.9 5.2-1.6 8.2'}],['path',{d:'M14.1 8.6c.2 3 .9 5.2 1.6 8.2'}]],
    prosthodontics:[['path',{d:'M3.8 8.2l3.7 4.1L12 5l4.5 7.3 3.7-4.1-1.6 9.3H5.4L3.8 8.2z'}],['path',{d:'M6 20.5h12'}]],
    cosmetic:[['path',{d:'M11 3.5l1.8 5.2L18 10.5l-5.2 1.8L11 17.5l-1.8-5.2L4 10.5l5.2-1.8L11 3.5z'}],['path',{d:'M18.2 15.2l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8.8-2.1z'}]],
    consultation:[['path',{d:'M4.5 6.5A2.5 2.5 0 0 1 7 4h10a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 17 16h-6l-4.5 3.7V16A2.5 2.5 0 0 1 4.5 13.5v-7z'}],['circle',{cx:8.7,cy:10,r:.95,fill:'currentColor',stroke:'none'}],['circle',{cx:12,cy:10,r:.95,fill:'currentColor',stroke:'none'}],['circle',{cx:15.3,cy:10,r:.95,fill:'currentColor',stroke:'none'}]],
    continue_plan:[['rect',{x:5.5,y:4.6,width:13,height:16,rx:2.5}],['path',{d:'M9 4.6v-.9c0-.4.3-.7.7-.7h4.6c.4 0 .7.3.7.7v.9'}],['path',{d:'M8.8 13.2l2.3 2.3 4.1-4.4'}]],
    other:[['circle',{cx:12,cy:12,r:8.5}],['path',{d:'M12 8v8M8 12h8'}]]
  };
  const SVGNS='http://www.w3.org/2000/svg';
  const iconNode=value=>{const wrap=el('span','ic ic-'+value),svg=document.createElementNS(SVGNS,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');(ICONS[value]||ICONS.other).forEach(([tag,attrs])=>{const n=document.createElementNS(SVGNS,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v)));svg.append(n)});wrap.append(svg);return wrap};
  const SERVICES=[
    ['examination','فحص وتشخيص','Check-up'],['pain','ألم أو حالة عاجلة','Pain / urgent'],['restorative','حشوات','Fillings'],
    ['root_canal','علاج عصب','Root canal'],['prosthodontics','تركيبات وعدسات','Crowns & veneers'],['cosmetic','تجميل الابتسامة','Smile makeover'],
    ['consultation','استشارة','Consultation'],['continue_plan','إكمال خطتي العلاجية السابقة','Continue my previous treatment plan'],['other','خدمة أخرى','Other']];
  const WEEKDAYS=[['الأحد','Sun'],['الإثنين','Mon'],['الثلاثاء','Tue'],['الأربعاء','Wed'],['الخميس','Thu'],['الجمعة','Fri'],['السبت','Sat']];
  const MONTHS=[['يناير','Jan'],['فبراير','Feb'],['مارس','Mar'],['أبريل','Apr'],['مايو','May'],['يونيو','Jun'],['يوليو','Jul'],['أغسطس','Aug'],['سبتمبر','Sep'],['أكتوبر','Oct'],['نوفمبر','Nov'],['ديسمبر','Dec']];
  const state={step:0,service:'',date:'',anyDay:false,days:[],sending:false};
  const form=$('requestForm'),message=$('message');
  const cleanPhone=value=>{let p=String(value||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g,'');if(p.startsWith('966'))p='0'+p.slice(3);if(p.startsWith('5')&&p.length===9)p='0'+p;return p.slice(0,10)};
  const digits=value=>String(value||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g,'').slice(0,10);
  const dayLabel=key=>{const d=new Date(key+'T00:00:00Z');return `${WEEKDAYS[d.getUTCDay()][lang==='en'?1:0]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()][lang==='en'?1:0]}`};
  const serviceLabel=()=>{const s=SERVICES.find(x=>x[0]===state.service);if(!s)return'—';return state.service==='other'&&$('serviceOther').value.trim()?$('serviceOther').value.trim():T(s[1],s[2])};
  /* متابعة الطلب: الجهاز يحتفظ برمز سري ورقم المتابعة فقط (بلا اسم ولا جوال)، فيرى المريض حالة طلبه عند فتح الرابط مجددًا. */
  const TRACK_KEY='bestcare_booking_track_v1';let track=null,wizardOpen=true,trackQuery=null,trackNote='';const OPEN=['new','contacted','no_answer'];
  const readTrack=()=>{try{const v=JSON.parse(localStorage.getItem(TRACK_KEY)||'null');return v&&/^\d{8}$/.test(v.code||'')?v:null}catch{return null}};
  const saveTrack=value=>{try{localStorage.setItem(TRACK_KEY,JSON.stringify({id:value.id,token:value.token,code:value.code,at:Date.now()}))}catch{}};
  const clearTrack=()=>{try{localStorage.removeItem(TRACK_KEY)}catch{}};
  const spaced=code=>String(code||'').replace(/^(\d{4})(\d{4})$/,'$1 $2');
  async function fetchStatus(payload){
    try{const response=await fetch('/api/appointment-requests',{method:'POST',cache:'no-store',headers:{'content-type':'application/json'},body:JSON.stringify({action:'status',...payload})});if(response.status===429)return{limited:true};const data=await response.json();return response.ok?data:null}catch{return null}
  }
  const el=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=text;return node};
  /* احتياط إن تعذر جلب التقويم: أيام العمل (الأحد–الأربعاء) من الغد؛ الخادم يتحقق عند الإرسال في كل الأحوال */
  const fallbackDays=()=>{const out=[],base=new Date(Date.now()+3*3600000);for(let i=1;i<=28&&out.length<12;i++){const d=new Date(Date.UTC(base.getUTCFullYear(),base.getUTCMonth(),base.getUTCDate()+i));if(d.getUTCDay()<=3)out.push({date:d.toISOString().slice(0,10),weekday:d.getUTCDay(),closed:false})}return out};

  const stamp=ms=>{try{return new Intl.DateTimeFormat(lang==='en'?'en-GB':'ar-SA-u-ca-gregory-nu-latn',{timeZone:'Asia/Riyadh',weekday:'long',day:'numeric',month:'long'}).format(new Date(ms))}catch{return''}};
  const shortDay=ms=>{try{return new Intl.DateTimeFormat(lang==='en'?'en-GB':'ar-SA-u-ca-gregory-nu-latn',{timeZone:'Asia/Riyadh',day:'numeric',month:'short'}).format(new Date(ms))}catch{return''}};
  const clock=ms=>{try{return new Intl.DateTimeFormat(lang==='en'?'en-GB':'ar-SA-u-ca-gregory-nu-latn',{timeZone:'Asia/Riyadh',hour:'numeric',minute:'2-digit',hour12:true}).format(new Date(ms))}catch{return''}};
  const when=ms=>ms?T(`يوم ${stamp(ms)} الساعة ${clock(ms)}`,`on ${stamp(ms)} at ${clock(ms)}`):'';
  function renderTrack(){
    const card=$('trackCard'),open=track&&OPEN.includes(track.status);
    card.textContent='';card.hidden=!track;$('trackOpen').hidden=Boolean(track)||state.step===4;
    $('wizard').hidden=Boolean(track)&&!wizardOpen&&state.step!==4;
    if(!track)return;
    const stage={new:0,contacted:1,no_answer:1,booked:2,closed:-1}[track.status]??0,missed=track.status==='no_answer';
    card.className=`track ${track.status}`;
    const head=el('div','track-head');head.append(el('small','',T('طلبك السابق','Your previous request')),el('b','',T('رقم المتابعة ','Follow-up no. ')));head.lastChild.append(el('span','',spaced(track.code)));head.lastChild.lastChild.dir='ltr';card.append(head);
    if(stage>=0){
      const steps=el('ol','track-steps');const times=track.times||{};[[T('استلمنا طلبك','Received'),times.new],[missed?T('اتصلنا ولم يتم الرد','We called, no answer'):T('تواصلنا معك','We contacted you'),missed?times.no_answer:times.contacted],[T('تم حجز موعدك','Appointment booked'),times.booked]].forEach(([label,at],index)=>{const li=el('li',index<stage?'done':index===stage?'now':'');li.append(el('i','',missed&&index===1?'!':index<=stage?'✓':String(index+1)),el('span','',label));if(at&&index<=stage)li.append(el('time','',shortDay(at)));steps.append(li)});card.append(steps);
    }
    const times2=track.times||{};
    const text={new:T(`استلمنا طلبك ${when(times2.new)}. سنتصل بك على جوالك لتحديد الموعد، ولا حاجة لإرسال طلب جديد.`,`We received your request ${when(times2.new)}. We will call your mobile to set the appointment. No need to send a new request.`),contacted:T(`تواصل معك فريق الاستقبال ${when(times2.contacted)}. إن لم يصلك اتصالنا فاتصل بالعيادة.`,`Reception contacted you ${when(times2.contacted)}. If you missed our call, please call the clinic.`),no_answer:T(`اتصلنا بك ${when(times2.no_answer)} ولم يتم الرد. اتصل بالعيادة، أو اضغط «تنشيط الطلب» لنعاود الاتصال بك.`,`We called you ${when(times2.no_answer)} but could not reach you. Call the clinic, or tap “Reactivate request” and we will call again.`),booked:T(`تم حجز موعدك ${when(times2.booked)}. تفاصيل يوم الموعد ووقته كما أبلغك بها الاستقبال.`,`Your appointment was booked ${when(times2.booked)}. The appointment day and time are as reception told you.`),closed:T(`أُغلق هذا الطلب ${when(times2.closed)}. يمكنك إرسال طلب جديد أو الاتصال بالعيادة.`,`This request was closed ${when(times2.closed)}. You can send a new request or call the clinic.`)}[track.status].replace(/\s+\./g,'.');
    card.append(el('p','track-text',text));
    if(track.preferredDate&&open)card.append(el('p','track-meta',T('اليوم الذي فضّلته: ','Your preferred day: ')+dayLabel(track.preferredDate)));
    const actions=el('div','track-actions'),button=(act,label,cls)=>{const b=el('button',cls,label);b.type='button';b.dataset.track=act;actions.append(b)};
    const call=el('a','primary',T('اتصل بالعيادة','Call the clinic'));call.href='tel:+966557352255';if(track.status!=='booked')actions.append(call);
    if(track.status!=='booked')button('reactivate',T('تنشيط الطلب','Reactivate request'),'ghost reactivate');
    button('refresh',T('تحديث الحالة','Refresh status'),'ghost');
    if(!wizardOpen)button('new',open?T('طلب جديد لشخص آخر','New request for someone else'):T('إرسال طلب جديد','Send a new request'),'ghost');
    card.append(actions);
    if(trackNote)card.append(el('p','track-note',trackNote));
    else if(track.reactivatedAt)card.append(el('p','track-meta',T(`نشّطت طلبك ${when(track.reactivatedAt)}.`,`You reactivated your request ${when(track.reactivatedAt)}.`)));
    if(!open){const forget=el('button','linkbtn track-forget',T('إخفاء هذا الطلب من جهازي','Hide this request on my device'));forget.type='button';forget.dataset.track='forget';card.append(forget)}
  }
  /* «تنشيط الطلب»: المريض يذكّر الاستقبال بطلبه، والطلب المغلق يعود مفتوحًا. */
  async function reactivate(button){
    const saved=readTrack(),query=saved?.token?{id:saved.id,token:saved.token}:trackQuery;if(!query)return;
    button.disabled=true;
    let data=null,limited=false;
    try{const response=await fetch('/api/appointment-requests',{method:'POST',cache:'no-store',headers:{'content-type':'application/json'},body:JSON.stringify({action:'reactivate',...query})});limited=response.status===429;data=response.ok?await response.json():null}catch{}
    if(data?.found){track=data;wizardOpen=!OPEN.includes(data.status);
      trackNote=data.reactivated?T('تم تنشيط طلبك وإبلاغ الاستقبال. سنتصل بك في أقرب وقت.','Your request was reactivated and reception was notified. We will call you as soon as possible.')+(data.left===1?T(' بقي لك تنشيط واحد اليوم.',' You have one reactivation left today.'):data.left===0?T(' هذا آخر تنشيط متاح اليوم.',' That was your last reactivation for today.'):''):data.reason==='limit'?T('نشّطت طلبك مرتين اليوم، وهو الحد اليومي. وصل تنبيهك للاستقبال، ويمكنك التنشيط غدًا أو الاتصال بالعيادة.','You reactivated your request twice today, which is the daily limit. Reception was notified; you can reactivate tomorrow or call the clinic.'):data.reason==='recent'?T('نشّطت طلبك قبل قليل، وقد وصل تنبيهك للاستقبال. يمكنك التنشيط مرة أخرى بعد ساعة، أو اتصل بالعيادة.','You reactivated your request recently and reception was notified. You can reactivate again in an hour, or call the clinic.'):T('موعدك محجوز، فلا حاجة للتنشيط.','Your appointment is booked, so there is nothing to reactivate.')}
    else trackNote=limited?T('محاولات كثيرة. حاول لاحقًا.','Too many attempts. Try again later.'):T('تعذر التنشيط الآن. حاول بعد قليل أو اتصل بالعيادة.','Could not reactivate now. Try again shortly or call the clinic.');
    renderTrack();
  }
  async function loadTrack(manual){
    const saved=readTrack();
    const query=saved?.token?{id:saved.id,token:saved.token}:trackQuery,data=query?await fetchStatus(query):null;
    if(data?.found){track=data;if(!manual)wizardOpen=!OPEN.includes(data.status)}
    else if(data&&data.found===false&&saved?.token){clearTrack();track=null;wizardOpen=true}
    renderTrack();
  }
  function showError(text){message.textContent=text;message.className='message show error';message.scrollIntoView({behavior:'smooth',block:'center'})}
  function clearError(){message.className='message';message.textContent=''}

  function renderServices(){
    const box=$('serviceTiles');box.textContent='';
    SERVICES.forEach(([value,ar,en])=>{
      const b=el('button','tile'+(value==='pain'?' urgent':''));b.type='button';b.setAttribute('role','radio');b.setAttribute('aria-checked',String(state.service===value));b.dataset.service=value;
      b.style.setProperty('--i',String(box.children.length));b.append(iconNode(value),el('span','lbl',T(ar,en)));box.append(b);
    });
    $('serviceOtherField').hidden=state.service!=='other';
  }
  function renderDays(){
    const box=$('dayGrid');box.textContent='';
    state.days.forEach(day=>{
      const d=new Date(day.date+'T00:00:00Z'),b=el('button','day');b.style.setProperty('--i',String(box.children.length));b.type='button';b.setAttribute('role','radio');b.dataset.date=day.date;
      b.setAttribute('aria-checked',String(!state.anyDay&&state.date===day.date));b.disabled=Boolean(day.closed||day.full);if(day.full)b.classList.add('is-full');else if(day.left>0&&day.left<=3)b.classList.add('is-few');
      b.setAttribute('aria-label',dayLabel(day.date)+(day.closed?' — '+T('مغلق','closed'):day.full?' — '+T('ممتلئ','fully booked'):''));
      b.append(el('small','',WEEKDAYS[d.getUTCDay()][lang==='en'?1:0]),el('b','',String(d.getUTCDate())),el('i','',day.closed?T('مغلق','Closed'):day.full?T('ممتلئ','Full'):day.left>0&&day.left<=3?T('باقي '+day.left,day.left+' left'):MONTHS[d.getUTCMonth()][lang==='en'?1:0]));box.append(b);
    });
    const any=el('button','day any');any.type='button';any.setAttribute('role','radio');any.dataset.any='1';any.setAttribute('aria-checked',String(state.anyDay));
    any.append(el('span','','📅'),el('span','',T('أي يوم مناسب — اختاروا لي أقرب موعد','Any day — pick the earliest for me')));box.append(any);
    const closed=state.days.some(day=>day.closed),full=state.days.some(day=>day.full);$('closedHint').hidden=!closed&&!full;
    $('closedHint').textContent=full?T('الأيام المظللة مغلقة أو ممتلئة. إذا أُلغي موعد يعود اليوم متاحًا تلقائيًا.','Shaded days are closed or fully booked. If an appointment is cancelled the day opens again automatically.'):T('الأيام المظللة مغلقة (إجازة) ولا يمكن اختيارها.','Shaded days are closed (holiday) and cannot be chosen.');
  }
  function renderReview(){
    const box=$('review');box.textContent='';
    const rows=[[T('الطبيب','Dentist'),T('د. يحيى هادي','Dr. Yahya Hadi')],[T('الخدمة','Service'),serviceLabel()],[T('اليوم المفضل','Preferred day'),state.anyDay||!state.date?T('أي يوم مناسب','Any day'):dayLabel(state.date)],[T('وقت العيادة','Clinic hours'),T('5 عصرًا – 10 مساءً','5 pm – 10 pm')],[T('الاسم','Name'),$('name').value.trim()],[T('الجوال','Mobile'),cleanPhone($('phone').value)]];
    if(digits($('identity').value))rows.push([T('الهوية','ID'),digits($('identity').value)]);
    if($('note').value.trim())rows.push([T('ملاحظة','Note'),$('note').value.trim()]);
    rows.forEach(([k,v])=>{const row=el('div');row.append(el('dt','',k),el('dd','',v));box.append(row)});
  }
  function texts(){
    document.documentElement.lang=lang;document.documentElement.dir=lang==='en'?'ltr':'rtl';
    $('langBtn').textContent=lang==='en'?'العربية':'English';$('langBtn').setAttribute('aria-label',lang==='en'?'العربية':'English');
    $('heroTitle').textContent=T('حجز موعد مع د. يحيى هادي','Book with Dr. Yahya Hadi');$('heroSub').textContent=T('استشاري إصلاح وتجميل الأسنان · عيادات أفضل عناية','Consultant in restorative & cosmetic dentistry · Best Care Clinics');
    $('doctorLine').textContent=T('👨‍⚕️ هذا الحجز خاص بعيادة الدكتور يحيى هادي فقط.','👨‍⚕️ This booking is for Dr. Yahya Hadi’s clinic only.');document.title=T('حجز موعد مع د. يحيى هادي | عيادات أفضل عناية','Book with Dr. Yahya Hadi | Best Care Clinics');
    $('t0').textContent=T('ما الخدمة التي تحتاجها؟','What do you need?');$('h0').textContent=T('اضغط على الخدمة الأقرب لحالتك.','Tap the service closest to your case.');
    $('lOther').textContent=T('حدد الخدمة','Describe the service');$('serviceOther').placeholder=T('اكتب الخدمة المطلوبة','Type the service you need');
    $('t1').textContent=T('ما اليوم الذي تفضّله؟','Which day do you prefer?');
    const notFinal=T('⚠️ اختيارك مبدئي وغير نهائي: سيتواصل معك الاستقبال لتأكيد اليوم والوقت.','⚠️ Your choice is a preference, not a confirmed booking: reception will contact you to confirm the day and time.');
    $('notFinal').textContent=notFinal;$('notFinal2').textContent=notFinal;
    const hours=T('🕔 الدكتور متواجد من الساعة 5 عصرًا حتى 10 مساءً.','🕔 The doctor is available from 5 pm to 10 pm.');$('hoursNote').textContent=hours;$('hoursNote2').textContent=hours;
    $('t2').textContent=T('بياناتك للتواصل','Your contact details');$('h2').textContent=T('نحتاج الاسم والجوال فقط لنتواصل معك.','We only need your name and mobile to contact you.');
    $('lName').textContent=T('الاسم الكامل','Full name');$('name').placeholder=T('اكتب الاسم الكامل','Type your full name');
    $('lPhone').textContent=T('رقم الجوال','Mobile number');
    $('idToggle').textContent=$('identityField').hidden?T('+ إضافة رقم الهوية أو الإقامة (اختياري)','+ Add ID / Iqama number (optional)'):T('− إخفاء رقم الهوية','− Hide ID number');
    $('lIdentity').textContent=state.service==='continue_plan'?T('رقم الهوية أو الإقامة (اختياري — يساعدنا على إيجاد خطتك السابقة)','ID / Iqama number (optional — helps us find your previous plan)'):T('رقم الهوية أو الإقامة (اختياري)','ID / Iqama number (optional)');$('identity').placeholder=T('10 أرقام','10 digits');
    $('lNote').textContent=T('ملاحظة مختصرة (اختياري)','Short note (optional)');$('note').placeholder=T('صف المشكلة أو أنسب وقت للاتصال','Describe the problem or the best time to call');
    $('t3').textContent=T('راجع طلبك ثم أرسله','Review and send');
    $('consentText').textContent=T('أوافق على استخدام هذه البيانات للتواصل بخصوص طلب الموعد. هذه الصفحة لا تُستخدم للحالات الطبية الطارئة؛ عند الطوارئ اتصل بالجهة الطبية المختصة.','I agree to the use of these details to contact me about this request. This page is not for medical emergencies; in an emergency contact the appropriate medical service.');
    $('t4').textContent=T('تم استلام طلبك','Your request was received');
    $('doneText').textContent=T('سيتواصل معك فريق عيادة د. يحيى هادي على جوالك لتحديد الموعد.','Dr. Yahya Hadi’s clinic team will contact you on your mobile to set the appointment.');
    $('notFinal3').textContent=T('الموعد غير مؤكد حتى يتصل بك الاستقبال ويؤكده.','The appointment is not confirmed until reception contacts you.');
    $('againBtn').textContent=T('إرسال طلب آخر','Send another request');
    $('codeLabel').textContent=T('رقم المتابعة','Follow-up number');$('codeHint').textContent=T('احتفظ به. افتح هذا الرابط من جوالك في أي وقت لترى حالة طلبك.','Keep it. Open this link from your phone any time to see your request status.');
    $('trackOpen').textContent=T('لديك طلب سابق؟ تابع حالته','Already sent a request? Check its status');$('lTrackPhone').textContent=T('رقم الجوال','Mobile number');$('lTrackCode').textContent=T('رقم المتابعة (8 أرقام)','Follow-up number (8 digits)');$('trackSubmit').textContent=T('عرض حالة الطلب','Show request status');
    $('locationLink').textContent=T('📍 موقع العيادة','📍 Clinic location');$('siteLink').textContent=T('🌐 موقع الدكتور','🌐 Doctor’s website');
    const facts=$('facts');facts.textContent='';[[T('الأحد – الأربعاء','Sun – Wed'),'📅'],[T('5 عصرًا – 10 مساءً','5 – 10 pm'),'🕔']].forEach(([text,icon])=>{const c=el('span','fact');c.append(el('i','',icon),el('b','',text));facts.append(c)});
    const where=el('a','fact');where.href='/location';where.target='_blank';where.rel='noopener';where.className='fact fact-map';where.append(el('i','','📍'),el('b','',T('موقع العيادة','Clinic map')));facts.append(where);
    $('footText').textContent=T('تُستخدم بياناتك لتنسيق الموعد فقط، ويتم التعامل معها ضمن نطاق العمل الإداري للعيادة.','Your details are used only to arrange the appointment, within the clinic’s administrative work.');
    renderServices();renderDays();if(state.step===3)renderReview();paint();renderTrack();
  }
  function paint(){
    form.querySelectorAll('.step').forEach(section=>{section.hidden=Number(section.dataset.step)!==state.step});
    const done=state.step===4,shown=Math.min(state.step,3)+1;
    $('progressBar').style.width=`${done?100:shown*25}%`;$('progress').setAttribute('aria-valuenow',String(shown));
    $('stepLine').textContent=done?'':T(`الخطوة ${shown} من 4`,`Step ${shown} of 4`);
    $('nav').hidden=done;$('backBtn').hidden=state.step===0;$('backBtn').textContent=T('رجوع','Back');
    $('nextBtn').textContent=state.sending?T('جارٍ الإرسال…','Sending…'):state.step===3?T('إرسال الطلب','Send request'):T('التالي','Next');
    $('nextBtn').disabled=state.sending||(state.step===0&&!state.service)||(state.step===1&&!state.date&&!state.anyDay);
  }
  function go(step){clearError();state.step=step;if(step===3)renderReview();paint();const head=form.querySelector(`.step[data-step="${step}"] h2`);if(head){head.setAttribute('tabindex','-1');head.focus({preventScroll:true})}window.scrollTo({top:0,behavior:'smooth'})}
  function phoneCheck(show){
    const input=$('phone'),value=cleanPhone(input.value),ok=/^05\d{8}$/.test(value),note=$('phoneState');
    input.classList.toggle('ok',ok);input.classList.toggle('bad',!ok&&show&&value.length>0);
    note.className=ok?'ok':(show&&value.length?'bad':'');note.textContent=ok?T('✓ رقم صحيح','✓ Valid number'):(show&&value.length?T('الصيغة: 05xxxxxxxx (10 أرقام)','Format: 05xxxxxxxx (10 digits)'):'');
    return ok;
  }
  function validate(step){
    if(step===0){if(!state.service)return T('اختر الخدمة أولًا.','Choose a service first.');if(state.service==='other'&&$('serviceOther').value.trim().length<2)return T('اكتب الخدمة المطلوبة.','Type the service you need.')}
    if(step===1&&!state.date&&!state.anyDay)return T('اختر يومًا أو «أي يوم مناسب».','Choose a day or “Any day”.');
    if(step===2){if($('name').value.trim().length<2)return T('اكتب الاسم الكامل.','Type your full name.');if(!phoneCheck(true))return T('تحقق من رقم الجوال بصيغة 05xxxxxxxx.','Check the mobile number: 05xxxxxxxx.');const id=digits($('identity').value);if(id&&!/^[12]\d{9}$/.test(id))return T('رقم الهوية 10 أرقام يبدأ بـ 1 أو 2، أو اتركه فارغًا.','ID must be 10 digits starting with 1 or 2, or leave it empty.')}
    if(step===3&&!$('consent').checked)return T('فعّل الموافقة للإرسال.','Tick the consent box to send.');
    return '';
  }
  async function send(){
    state.sending=true;paint();
    try{
      const response=await fetch('/api/appointment-requests',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:$('name').value,phone:cleanPhone($('phone').value),identity:digits($('identity').value),service:state.service,serviceOther:$('serviceOther').value,note:$('note').value,preferredDate:state.anyDay?'':state.date,website:$('website').value,source,startedAt})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok){
        const error=String(data.error||'');
        if(/closed|working day/i.test(error)){state.date='';await loadCalendar();go(1);showError(T('اليوم المختار لم يعد متاحًا. اختر يومًا آخر.','The chosen day is no longer available. Choose another day.'));return}
        throw new Error(error.includes('mobile')?T('تحقق من رقم الجوال بصيغة 05xxxxxxxx.','Check the mobile number: 05xxxxxxxx.'):error.includes('identity')?T('تحقق من رقم الهوية أو الإقامة (10 أرقام).','Check the ID / Iqama number (10 digits).'):response.status===429?T('أُرسلت طلبات كثيرة من هذا الجهاز. حاول لاحقًا.','Too many requests from this device. Try again later.'):T('تعذر إرسال الطلب الآن. حاول مرة أخرى بعد قليل.','Could not send the request now. Please try again shortly.'));
      }
      if(data.trackCode){const saved=readTrack();saveTrack({id:data.requestId||saved?.id||'',token:data.trackToken||(saved?.code===data.trackCode?saved.token:''),code:data.trackCode});$('codeValue').textContent=spaced(data.trackCode);$('codeBox').hidden=false}
      $('trackCard').hidden=true;$('trackOpen').hidden=true;$('trackForm').hidden=true;
      go(4);
    }catch(error){showError(error.message||T('تعذر إرسال الطلب الآن. حاول مرة أخرى بعد قليل.','Could not send the request now. Please try again shortly.'))}
    finally{state.sending=false;paint()}
  }
  async function loadCalendar(){
    try{const response=await fetch('/api/appointment-requests?public=calendar',{cache:'no-store'});const data=await response.json();if(!response.ok||!Array.isArray(data.days)||!data.days.length)throw new Error('calendar');state.days=data.days.map(day=>({date:String(day.date),weekday:Number(day.weekday),closed:Boolean(day.closed),full:Boolean(day.full),left:Number.isFinite(Number(day.left))?Number(day.left):-1}))}
    catch{state.days=fallbackDays()}
    if(state.date&&!state.days.some(day=>day.date===state.date&&!day.closed&&!day.full))state.date='';
    renderDays();paint();
  }

  $('serviceTiles').addEventListener('click',event=>{const b=event.target.closest('[data-service]');if(!b)return;state.service=b.dataset.service;if(state.service==='continue_plan')$('identityField').hidden=false;texts();paint();clearError();if(state.service==='other')$('serviceOther').focus();else setTimeout(()=>{if(state.step===0)go(1)},180)});
  $('dayGrid').addEventListener('click',event=>{const b=event.target.closest('button');if(!b||b.disabled)return;if(b.dataset.any){state.anyDay=true;state.date=''}else{state.anyDay=false;state.date=b.dataset.date}renderDays();paint();clearError()});
  $('phone').addEventListener('input',()=>phoneCheck(false));$('phone').addEventListener('blur',()=>phoneCheck(true));
  $('idToggle').addEventListener('click',()=>{const field=$('identityField');field.hidden=!field.hidden;if(field.hidden)$('identity').value='';else $('identity').focus();texts()});
  $('backBtn').addEventListener('click',()=>{if(state.step>0&&state.step<4)go(state.step-1)});
  $('nextBtn').addEventListener('click',()=>{const error=validate(state.step);if(error){showError(error);return}if(state.step===3){send();return}go(state.step+1)});
  form.addEventListener('submit',event=>{event.preventDefault();$('nextBtn').click()});
  $('againBtn').addEventListener('click',()=>{try{sessionStorage.setItem('bestcare_booking_new','1')}catch{}location.reload()});
  $('trackOpen').addEventListener('click',()=>{const f=$('trackForm');f.hidden=!f.hidden;if(!f.hidden)$('trackPhone').focus()});
  $('trackForm').addEventListener('submit',async event=>{
    event.preventDefault();const note=$('trackMessage'),phone=cleanPhone($('trackPhone').value),code=digits($('trackCode').value).slice(0,8);
    note.className='message';note.textContent='';
    if(!/^05\d{8}$/.test(phone)||code.length!==8){note.textContent=T('أدخل الجوال بصيغة 05xxxxxxxx ورقم المتابعة المكوّن من 8 أرقام.','Enter the mobile as 05xxxxxxxx and the 8-digit follow-up number.');note.className='message show error';return}
    $('trackSubmit').disabled=true;const data=await fetchStatus({phone,code});$('trackSubmit').disabled=false;
    if(data?.found){track=data;trackQuery={phone,code};wizardOpen=!OPEN.includes(data.status);$('trackForm').hidden=true;renderTrack();$('trackCard').scrollIntoView({behavior:'smooth',block:'start'})}
    else{note.textContent=data?.limited?T('محاولات كثيرة. حاول لاحقًا.','Too many attempts. Try again later.'):data?T('لم نجد طلبًا بهذه البيانات. تأكد من الجوال ورقم المتابعة.','No request matches these details. Check the mobile and the follow-up number.'):T('تعذر الاتصال الآن. حاول بعد قليل.','Could not connect now. Try again shortly.');note.className='message show error'}
  });
  $('trackCard').addEventListener('click',event=>{
    const act=event.target.closest('[data-track]')?.dataset.track;if(!act)return;
    if(act==='new'){wizardOpen=true;renderTrack();$('wizard').scrollIntoView({behavior:'smooth',block:'start'})}
    if(act==='refresh'){trackNote='';loadTrack(true)}
    if(act==='reactivate')reactivate(event.target.closest('button'));
    if(act==='forget'){clearTrack();track=null;wizardOpen=true;renderTrack()}
  });
  $('langBtn').addEventListener('click',()=>{lang=lang==='en'?'ar':'en';try{localStorage.setItem('bestcare_lang',lang)}catch{}texts()});
  let fresh=false;try{fresh=sessionStorage.getItem('bestcare_booking_new')==='1';sessionStorage.removeItem('bestcare_booking_new')}catch{}
  state.days=fallbackDays();texts();if(readTrack()?.token&&!fresh){wizardOpen=false;$('wizard').hidden=true}loadTrack(false).then(()=>{if(fresh){wizardOpen=true;renderTrack()}});loadCalendar().then(()=>setTimeout(()=>document.body.classList.add('settled'),900));
})();
