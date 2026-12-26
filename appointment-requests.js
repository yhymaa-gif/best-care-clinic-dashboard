(()=>{
  const $=id=>document.getElementById(id);
  const STATUS={new:'جديد',contacted:'تم التواصل',no_answer:'تم التواصل ولم يتم الرد',booked:'تم الحجز',closed:'مغلق'};
  const SERVICE={examination:'فحص وتشخيص',pain:'ألم أو حالة عاجلة',restorative:'حشوات وعلاج تحفظي',root_canal:'علاج عصب',prosthodontics:'تركيبات وعدسات',implants:'زراعة أسنان',cosmetic:'تجميل الأسنان والابتسامة',cleaning:'تنظيف الأسنان',consultation:'استشارة',continue_plan:'إكمال خطة علاجية سابقة',other:'خدمة أخرى'};
  const SOURCE={'dr-yahyahadi':'الموقع الشخصي',direct:'الرابط المباشر',doctor_earliest:'طلب عاجل من الطبيب ⚡'};
  const state={items:[],busy:false,timer:null,tab:'need',detailId:new URLSearchParams(location.search).get('focus')||''};
  const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const format=value=>value?new Date(value).toLocaleString('ar-SA',{timeZone:'Asia/Riyadh',dateStyle:'medium',timeStyle:'short'}):'—';
  const waPhone=value=>`966${String(value||'').replace(/\D/g,'').replace(/^0/,'')}`;
  const service=item=>item.service==='other'?(item.serviceOther||SERVICE.other):(SERVICE[item.service]||SERVICE.other);
  const PERIOD={morning:'صباحًا',evening:'مساءً',any:'أي وقت'};
  const dayText=key=>/^\d{4}-\d{2}-\d{2}$/.test(key||'')?new Date(key+'T12:00:00Z').toLocaleDateString('ar-SA-u-ca-gregory-nu-latn',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long'}):'';
  const preferred=item=>{const day=dayText(item.preferredDate),period=item.preferredPeriod&&item.preferredPeriod!=='any'?PERIOD[item.preferredPeriod]:'';return day?[day,period].filter(Boolean).join(' · '):(item.preferredPeriod?`أي يوم مناسب${period?' · '+period:''}`:'')};
  /* اختيار صباح/مساء أُلغي (2026-12-26): الطبيب متواجد 5 عصرًا–10 مساءً؛ الحقل يبقى للطلبات القديمة فقط */
  const latestHistory=item=>Array.isArray(item.history)&&item.history.length?item.history[item.history.length-1]:null;
  /* بطاقة الطلب الكاملة: تُعرض في شاشة التفاصيل فقط، والقائمة صفوف مختصرة (طلب د. يحيى 2026-12-26: بلا ازدحام) */
  function cardHtml(item){
      const history=Array.isArray(item.history)?[...item.history].reverse():[];
      const latest=latestHistory(item);
      const focus=false;
      const reference=item.phone||item.file||item.identity||'—';
      return `<article class="request-card ${item.status==='new'?'is-new':''} ${item.source==='doctor_earliest'?'is-earliest':''}" id="request-${escape(item.id)}" ${focus?'data-focus="true"':''}>
        <div class="request-main">
          <section class="patient"><h2>${item.source==='doctor_earliest'?'⚡ ':''}${escape(item.name)}</h2><div class="contact">${item.phone?`<a class="pill phone" href="https://wa.me/${waPhone(item.phone)}" target="_blank" rel="noopener">واتساب ${escape(item.phone)}</a><a class="pill phone call" href="tel:+${waPhone(item.phone)}">📞 اتصال</a>`:`<span class="pill">${escape(reference)}</span>`}${item.file?`<span class="pill">ملف ${escape(item.file)}</span>`:''}${item.identity?`<span class="pill">هوية ${escape(item.identity)}</span>`:''}<span class="pill status-${escape(item.status)}">${escape(STATUS[item.status]||STATUS.new)}</span>${item.reactivatedAt&&latest?.by==='المريض'&&['new','contacted'].includes(item.status)?`<span class="pill reactivated" title="${escape(format(item.reactivatedAt))}">🔔 نشّطه المريض${item.reactivations>1?` ×${escape(item.reactivations)}`:''}</span>`:''}${item.trackCode?`<span class="pill">متابعة ${escape(item.trackCode)}</span>`:''}</div>${item.note?`<p class="note">${escape(item.note)}</p>`:''}</section>
          <section class="request-meta"><p>الخدمة<strong>${escape(service(item))}</strong></p>${preferred(item)?`<p class="pref">اليوم المفضل (غير نهائي)<strong>📅 ${escape(preferred(item))}</strong></p>`:''}<p class="source">المصدر<strong>${escape(SOURCE[item.source]||'رابط خارجي')}</strong></p><p>تاريخ الطلب<strong>${escape(format(item.createdAt))}</strong></p>${latest?`<p>آخر إجراء<strong>${escape(STATUS[latest.status]||'تحديث')} · ${escape(latest.by||'النظام')}</strong></p>`:''}</section>
          <section class="action-box">
            <div class="quick-status" role="group" aria-label="إجراء سريع">${[['contacted','📞 تم التواصل'],['no_answer','📵 لم يتم الرد'],['booked','✓ تم الحجز'],['closed','✕ إغلاق الطلب']].map(([value,label])=>`<button type="button" class="quick ${value}" data-quick="${escape(item.id)}" data-quick-status="${value}" ${item.status===value?'aria-pressed="true"':''}>${label}</button>`).join('')}</div>
            <label>حالة الطلب<select data-status="${escape(item.id)}">${Object.entries(STATUS).map(([value,label])=>`<option value="${value}" ${item.status===value?'selected':''}>${label}</option>`).join('')}</select></label>
            <label>ملاحظة الإجراء<input data-note="${escape(item.id)}" maxlength="220" placeholder="مثال: تم الاتصال وتأكيد الوقت"></label>
            <button class="save" type="button" data-save="${escape(item.id)}">حفظ الملاحظة</button>
            ${['new','contacted','no_answer'].includes(item.status)?`<button class="add-day" type="button" data-add-day="${escape(item.id)}">➕ أضف للجدول</button>`:''}
          </section>
        </div>
        <details class="timeline"><summary>سجل المتابعة (${history.length})</summary><ol>${history.length?history.map(entry=>`<li><strong class="status-${escape(entry.status)}">${escape(STATUS[entry.status]||'تحديث')}</strong>${entry.note?` — ${escape(entry.note)}`:''}<br><time>${escape(format(entry.at))} · ${escape(entry.by||'النظام')}</time></li>`).join(''):'<li>لا يوجد سجل سابق لهذا الطلب.</li>'}</ol></details>
      </article>`;
  }
  const OPEN=['new','contacted','no_answer'];
  const reactivated=item=>Boolean(item.reactivatedAt&&latestHistory(item)?.by==='المريض'&&OPEN.includes(item.status));
  const needsAction=item=>item.status==='new'||item.status==='no_answer'||reactivated(item);
  const rank=item=>item.source==='doctor_earliest'&&needsAction(item)?0:reactivated(item)?1:item.status==='no_answer'?2:item.status==='new'?3:4;
  const ago=ms=>{const m=Math.max(0,Math.round((Date.now()-Number(ms||0))/60000));if(m<1)return'الآن';if(m<60)return`منذ ${m} د`;const h=Math.round(m/60);if(h<48)return`منذ ${h} س`;return`منذ ${Math.round(h/24)} يوم`};
  const SHORT={new:'بانتظار التواصل',contacted:'تم التواصل',no_answer:'لم يتم الرد',booked:'تم الحجز',closed:'مغلق'};
  const PATIENT_SEES={new:'استلمنا طلبك',contacted:'تواصلنا معك',no_answer:'اتصلنا ولم يتم الرد',booked:'تم حجز موعدك',closed:'أُغلق الطلب'};
  /* جديد مضى عليه 15 دقيقة بلا إجراء: يُبرز وقته بالأحمر (نفس عتبة التذكير المنبثق) */
  const late=item=>item.status==='new'&&!reactivated(item)&&Date.now()-Number(item.createdAt||0)>=15*60*1000;
  const urgentOpen=item=>item.source==='doctor_earliest'&&OPEN.includes(item.status);
  /* تبويب «عاجل من الطبيب» (طلب د. يحيى 2026-12-26): نفس أيقونة ⚡ في لوحة الإدارة */
  const TABS=[['need','يحتاج إجراء',needsAction],['urgent','⚡ عاجل من الطبيب',urgentOpen],['contacted','تم التواصل',item=>item.status==='contacted'&&!reactivated(item)],['booked','تم الحجز',item=>item.status==='booked'],['all','الكل',()=>true]];
  function rowHtml(item){
    const last=latestHistory(item),day=preferred(item);
    return `<button type="button" class="req-row st-${escape(item.status)}${reactivated(item)?' is-reactivated':''}${urgentOpen(item)?' is-earliest':''}${needsAction(item)?' needs':''}${fresh.has(item.id+':'+item.updatedAt)?' is-fresh':''}" data-detail="${escape(item.id)}"><span class="req-main"><b>${escape(item.name||'—')}</b><small>${escape(service(item))}${day?' · 📅 '+escape(day):''}</small></span><span class="req-state"><span class="pill status-${escape(item.status)}">${escape(SHORT[item.status]||SHORT.new)}</span>${urgentOpen(item)?'<span class="pill urgent">⚡ عاجل من الطبيب</span>':''}${reactivated(item)?'<span class="pill reactivated"><i aria-hidden="true">🔔</i> نشّطه المريض</span>':''}${late(item)?`<time class="late">⏳ ${escape(ago(item.createdAt))} بلا إجراء</time>`:`<time>${escape(ago(last?.at||item.updatedAt||item.createdAt))}</time>`}</span><i aria-hidden="true">‹</i></button>`;
  }
  function renderTabs(){
    $('tabs').innerHTML=TABS.map(([key,label,test])=>{const n=state.items.filter(test).length;return `<button type="button" role="tab" data-tab="${key}" aria-selected="${state.tab===key}" class="${key==='need'&&n?'hot':''}${key==='urgent'?' urgent'+(n?' on':''):''}">${label}<b>${n}</b></button>`}).join('');
  }
  /* شاشة التفاصيل الكاملة: كل ما حصل على الطلب وخيارات تحديثه */
  function renderDetail(){
    const box=$('detailBox'),item=state.items.find(entry=>entry.id===state.detailId);
    if(!item){box.hidden=true;box.innerHTML='';document.body.classList.remove('detail-open');return}
    box.innerHTML=`<header class="detail-top"><button type="button" class="btn" data-close-detail>→ رجوع للقائمة</button><div><strong>${escape(item.name||'—')}</strong><small>المريض يرى الآن في رابط الحجز: «${escape(PATIENT_SEES[item.status]||PATIENT_SEES.new)}»</small></div></header><div class="detail-body">${cardHtml(item)}</div>`;
    box.querySelector('details.timeline')?.setAttribute('open','');box.hidden=false;document.body.classList.add('detail-open');
  }
  const openDetail=id=>{state.detailId=id;renderDetail();$('detailBox').scrollTop=0;window.BestCareBookingReminder?.mark(id)};
  const closeDetail=()=>{state.detailId='';if(new URLSearchParams(location.search).get('focus'))history.replaceState(null,'',location.pathname);renderDetail()};
  /* صفوف وصلت أو تغيّرت منذ آخر تحميل تدخل بحركة لافتة مرة واحدة */
  const fresh=new Set();let known=null;
  function markFresh(){
    const now=new Set(state.items.map(item=>item.id+':'+item.updatedAt));fresh.clear();
    if(known)for(const key of now)if(!known.has(key)&&needsAction(state.items.find(item=>item.id+':'+item.updatedAt===key)))fresh.add(key);
    known=now;
  }
  const R=window.BestCareBookingReminder;
  const remind=()=>R?.check(state.items.map(item=>({id:item.id,name:item.name,status:item.status,reactivated:reactivated(item),urgent:item.source==='doctor_earliest',at:reactivated(item)?item.reactivatedAt:item.createdAt})),{skipId:state.detailId});
  if(R)R.onOpen=id=>{if(!state.items.some(item=>item.id===id))return false;openDetail(id);return true};
  function render(){
    const query=$('searchInput').value.trim().toLowerCase(),status=$('statusFilter').value,source=$('sourceFilter').value;
    const tabTest=(TABS.find(entry=>entry[0]===state.tab)||TABS[TABS.length-1])[2];
    const filtered=state.items.filter(item=>tabTest(item)&&(status==='all'||item.status===status)&&(source==='all'||item.source===source)&&(!query||[item.name,item.file,item.phone,item.identity,item.doctorName].some(value=>String(value||'').toLowerCase().includes(query))));
    filtered.sort((left,right)=>state.tab==='need'?rank(left)-rank(right)||Number(right.updatedAt||right.createdAt)-Number(left.updatedAt||left.createdAt):0);
    const total=$('totalCount');if(total)total.textContent=state.items.length;
    Object.keys(STATUS).forEach(key=>{const node=$(key+'Count');if(node)node.textContent=state.items.filter(item=>item.status===key).length});
    $('visibleCount').textContent=filtered.length;
    $('requestList').innerHTML=filtered.length?filtered.map(rowHtml).join(''):'<p class="empty">لا توجد طلبات هنا.</p>';
    renderTabs();renderDetail();remind();
  }
  async function load({silent=false}={}){
    if(state.busy)return;state.busy=true;$('refreshBtn').disabled=true;
    try{
      const response=await fetch('/api/appointment-requests?limit=200',{headers:{accept:'application/json'},cache:'no-store',credentials:'include'});
      const data=await response.json();
      if(response.status===401){location.href='./?view=admin';return}
      if(!response.ok)throw new Error(data.error||'تعذر تحميل الطلبات');
      state.items=Array.isArray(data.requests)?data.requests:[];markFresh();
      $('updatedAt').textContent=`آخر تحديث ${format(data.updatedAt||Date.now())}`;$('errorBox').hidden=true;render();if(pendingAdd){const id=pendingAdd;pendingAdd='';history.replaceState(null,'',location.pathname);addToDay(id)}
    }catch(error){$('errorBox').textContent='تعذر تحديث طلبات المواعيد الآن. تحقق من الاتصال ثم أعد المحاولة.';$('errorBox').hidden=false;if(!silent)$('requestList').innerHTML='<p class="empty">تعذر تحميل البيانات.</p>'}
    finally{state.busy=false;$('refreshBtn').disabled=false;schedule()}
  }
  async function save(id,button){
    const status=document.querySelector(`[data-status="${CSS.escape(id)}"]`).value;
    const note=document.querySelector(`[data-note="${CSS.escape(id)}"]`).value.trim();
    const label=button.textContent;button.disabled=true;button.textContent='جارٍ الحفظ…';
    try{
      const response=await fetch('/api/appointment-requests',{method:'PATCH',headers:{'content-type':'application/json'},credentials:'include',body:JSON.stringify({id,status,note})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||'تعذر الحفظ');
      const index=state.items.findIndex(item=>item.id===id);if(index>=0)state.items[index]=data.request;
      try{new BroadcastChannel('bestcare-appointment-requests').postMessage({type:'updated',id})}catch{}
      render();
    }catch{$('errorBox').textContent='تعذر حفظ الإجراء. حاول مرة أخرى.';$('errorBox').hidden=false}
    finally{button.disabled=false;button.textContent=label}
  }
  function cadence(){
    const parts=new Intl.DateTimeFormat('en',{timeZone:'Asia/Riyadh',weekday:'short',hour:'2-digit',hourCycle:'h23'}).formatToParts(new Date()),read=type=>parts.find(part=>part.type===type)?.value||'',working=read('weekday')!=='Fri'&&Number(read('hour'))>=14&&Number(read('hour'))<23;
    return working?(document.hidden?120000:30000):(document.hidden?900000:180000);
  }
  function schedule(){clearTimeout(state.timer);state.timer=setTimeout(()=>load({silent:true}),cadence())}
  /* أيام الإجازة/الإغلاق (طلب د. يحيى 2026-12-26): تُحفظ في الخادم وتنعكس فورًا على صفحة طلب الموعد */
  let pendingAdd=new URLSearchParams(location.search).get('add')||'';
  const closed={days:[],calendar:[],busy:false,capacity:{clinicId:'',perDay:0},counts:{},clinics:[]};
  function renderClosed(){
    const today=new Date(Date.now()+3*3600000).toISOString().slice(0,10),upcoming=closed.days.filter(entry=>entry.date>=today),set=new Set(closed.days.map(entry=>entry.date));
    $('closedDaysCount').textContent=upcoming.length;
    $('closedQuick').innerHTML=closed.calendar.map(day=>`<button type="button" class="cd-day ${set.has(day.date)?'is-closed':''}" data-toggle-day="${escape(day.date)}" aria-pressed="${set.has(day.date)}"><small>${escape((dayText(day.date).split(' ')[0]||'').replace('،',''))}</small><b>${escape(String(Number(day.date.slice(8))))}</b><i>${set.has(day.date)?'مغلق':day.full?'ممتلئ':'متاح'}</i>${closed.capacity.clinicId&&!set.has(day.date)?`<em>${Number(closed.counts[day.date]||0)} موعد${day.full?'':` · باقي ${Number(day.left||0)}`}</em>`:''}</button>`).join('')||'<p class="empty">تعذر تحميل أيام العمل.</p>';
    $('closedList').innerHTML=upcoming.length?upcoming.map(entry=>`<li><span>🚫 <strong>${escape(dayText(entry.date))}</strong>${entry.reason?` — ${escape(entry.reason)}`:''}</span><button type="button" class="btn" data-open-day="${escape(entry.date)}">إعادة فتح</button></li>`).join(''):'<li class="empty">لا توجد أيام مغلقة قادمة.</li>';
  }
  async function loadClosed(){
    try{const response=await fetch('/api/appointment-requests?settings=closed-days',{cache:'no-store',credentials:'include'});const data=await response.json();if(!response.ok)throw new Error(data.error||'');closed.days=Array.isArray(data.closedDays)?data.closedDays:[];closed.calendar=Array.isArray(data.calendar?.days)?data.calendar.days:[];applyCapacity(data);renderClosed()}
    catch{$('closedStatus').textContent='تعذر تحميل أيام الإغلاق.'}
  }
  async function saveClosed(next,text){
    if(closed.busy)return;closed.busy=true;$('closedStatus').textContent='جارٍ الحفظ…';
    try{const response=await fetch('/api/appointment-requests?settings=closed-days',{method:'PUT',headers:{'content-type':'application/json'},credentials:'include',body:JSON.stringify({closedDays:next})});const data=await response.json();if(!response.ok)throw new Error(data.error||'');closed.days=data.closedDays||[];closed.calendar=data.calendar?.days||closed.calendar;applyCapacity(data);$('closedStatus').textContent=text;renderClosed()}
    catch{$('closedStatus').textContent='تعذر الحفظ. حاول مرة أخرى.'}
    finally{closed.busy=false}
  }
  /* ربط صفحة الحجز بمواعيد الداشبورد: عيادة الدكتور + الحد الأقصى للمواعيد في اليوم */
  function applyCapacity(data){if(data?.capacity)closed.capacity={clinicId:String(data.capacity.clinicId||''),perDay:Number(data.capacity.perDay||0),auto:Boolean(data.capacity.auto)};if(data?.counts)closed.counts=data.counts;if(Array.isArray(data?.calendar?.days))closed.calendar=data.calendar.days;renderCapacity()}
  function renderCapacity(){
    const select=$('capClinic');select.textContent='';const none=document.createElement('option');none.value='';none.textContent='اختر عيادة الدكتور';select.append(none);
    closed.clinics.forEach(clinic=>{const option=document.createElement('option');option.value=clinic.id;option.textContent=[clinic.name,clinic.doctorName].filter(Boolean).join(' · ');select.append(option)});
    select.value=closed.capacity.clinicId;$('capPerDay').value=closed.capacity.perDay?String(closed.capacity.perDay):'';
    $('capState').textContent=closed.capacity.clinicId?`مفعّل${closed.capacity.auto?' تلقائيًا':''}: يُغلق اليوم إذا امتلأ جدوله (2 ظهرًا – 10 مساءً)${closed.capacity.perDay?` أو بلغ ${closed.capacity.perDay} موعد`:''}، ويُفتح عند الإلغاء.`:'غير مفعّل: اختر عيادة الدكتور ليُربط الحجز بجدولها.';
  }
  async function loadClinics(){try{const response=await fetch('/api/clinics',{cache:'no-store',credentials:'include'});const data=await response.json();closed.clinics=(Array.isArray(data.clinics)?data.clinics:[]).filter(clinic=>clinic&&clinic.active);renderCapacity()}catch{}}
  $('capSave').addEventListener('click',async()=>{
    const perDay=Number($('capPerDay').value||0),clinicId=$('capClinic').value;
    if(!Number.isInteger(perDay)||perDay<0||perDay>60){$('capStatus').textContent='اكتب عددًا صحيحًا من 0 إلى 60 (اتركه فارغًا ليُحسب من جدول اليوم فقط).';return}
    if(perDay>0&&!clinicId){$('capStatus').textContent='اختر عيادة الدكتور أولًا.';return}
    $('capStatus').textContent='جارٍ الحفظ…';
    try{const response=await fetch('/api/appointment-requests?settings=booking-capacity',{method:'PUT',headers:{'content-type':'application/json'},credentials:'include',body:JSON.stringify({clinicId,perDay})});const data=await response.json();if(!response.ok)throw new Error(data.error||'');applyCapacity(data);renderClosed();$('capStatus').textContent='تم الحفظ، وانعكس على صفحة طلب الموعد.'}
    catch{$('capStatus').textContent='تعذر الحفظ. حاول مرة أخرى.'}
  });
  const closeDay=(date,reason='')=>saveClosed([...closed.days.filter(entry=>entry.date!==date),{date,reason}],`أُغلق ${dayText(date)} — لن يظهر متاحًا في صفحة طلب الموعد.`);
  const openDay=date=>saveClosed(closed.days.filter(entry=>entry.date!==date),`أُعيد فتح ${dayText(date)}.`);
  $('closedQuick').addEventListener('click',event=>{const button=event.target.closest('[data-toggle-day]');if(!button)return;const date=button.dataset.toggleDay;if(closed.days.some(entry=>entry.date===date))openDay(date);else closeDay(date,$('closedReason').value.trim())});
  $('closedList').addEventListener('click',event=>{const button=event.target.closest('[data-open-day]');if(button)openDay(button.dataset.openDay)});
  $('closedAdd').addEventListener('click',()=>{const from=$('closedFrom').value,to=$('closedTo').value||from,reason=$('closedReason').value.trim();if(!from||to<from){$('closedStatus').textContent='اختر تاريخ البداية (والنهاية إن وُجدت) بشكل صحيح.';return}
    const dates=[];for(let d=new Date(from+'T00:00:00Z');d.toISOString().slice(0,10)<=to&&dates.length<60;d.setUTCDate(d.getUTCDate()+1))dates.push(d.toISOString().slice(0,10));
    const keep=closed.days.filter(entry=>!dates.includes(entry.date));saveClosed([...keep,...dates.map(date=>({date,reason}))],`أُغلق ${dates.length} يوم — لن تظهر متاحة في صفحة طلب الموعد.`);$('closedFrom').value='';$('closedTo').value=''});
  loadClosed();loadClinics();
  $('refreshBtn').addEventListener('click',()=>load());
  $('searchInput').addEventListener('input',render);$('statusFilter').addEventListener('change',render);$('sourceFilter').addEventListener('change',render);
  $('openRequestPage').addEventListener('click',()=>window.open('./appointment-request.html','_blank','noopener'));
  /* إضافة مباشرة من طلب الموعد إلى جدول اليوم (طلب د. يحيى 2026-12-26):
     تُفتح صفحة «إضافة المواعيد» وفيها بيانات الطلب جاهزة، فيختار الاستقبال الوقت فقط. الطلب يُعلَّم «تم الحجز» تلقائيًا بعد الحفظ. */
  function addToDay(id){
    const item=state.items.find(entry=>entry.id===id);if(!item)return false;
    const today=new Date(Date.now()+3*3600000).toISOString().slice(0,10),date=/^\d{4}-\d{2}-\d{2}$/.test(item.preferredDate||'')&&item.preferredDate>=today?item.preferredDate:'';
    const clinicId=closed.capacity.clinicId||'clinic-1';
    try{sessionStorage.setItem('bestcare_appointment_entry_draft_v1',JSON.stringify({date,clinicId,at:Date.now(),patient:{name:item.name||'',phone:item.phone||'',nationalId:item.identity||'',file:item.file||''},request:{id:item.id,service:service(item),preferred:preferred(item),note:item.note||''}}))}catch{return false}
    location.href=`./appointment-entry.html?clinic=${encodeURIComponent(clinicId)}${date?`&date=${encodeURIComponent(date)}`:''}`;return true;
  }
  const onAction=event=>{if(event.target.closest('[data-close-detail]')){closeDetail();return}const add=event.target.closest('[data-add-day]');if(add){addToDay(add.dataset.addDay);return}const quick=event.target.closest('[data-quick]');if(quick){const select=document.querySelector(`[data-status="${CSS.escape(quick.dataset.quick)}"]`);if(select){select.value=quick.dataset.quickStatus;save(quick.dataset.quick,quick)}return}const button=event.target.closest('[data-save]');if(button)save(button.dataset.save,button)};
  $('detailBox').addEventListener('click',onAction);
  $('requestList').addEventListener('click',event=>{const row=event.target.closest('[data-detail]');if(row)openDetail(row.dataset.detail)});
  $('tabs').addEventListener('click',event=>{const tab=event.target.closest('[data-tab]');if(!tab)return;state.tab=tab.dataset.tab;render()});
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&state.detailId)closeDetail()});
  document.addEventListener('visibilitychange',()=>{schedule();if(!document.hidden)load({silent:true})});
  load();
})();
