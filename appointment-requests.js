(()=>{
  const $=id=>document.getElementById(id);
  const STATUS={new:'جديد',contacted:'تم التواصل',no_answer:'تم التواصل ولم يتم الرد',booked:'تم الحجز',closed:'مغلق'};
  const SERVICE={examination:'فحص وتشخيص',pain:'ألم أو حالة عاجلة',restorative:'حشوات وعلاج تحفظي',root_canal:'علاج عصب',prosthodontics:'تركيبات وعدسات',implants:'زراعة أسنان',cosmetic:'تجميل الأسنان والابتسامة',cleaning:'تنظيف الأسنان',consultation:'استشارة',continue_plan:'إكمال خطة علاجية سابقة',other:'خدمة أخرى'};
  const SOURCE={'dr-yahyahadi':'الموقع الشخصي',direct:'الرابط المباشر',doctor_earliest:'طلب عاجل من الطبيب ⚡'};
  const state={items:[],busy:false,timer:null};
  const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const format=value=>value?new Date(value).toLocaleString('ar-SA',{timeZone:'Asia/Riyadh',dateStyle:'medium',timeStyle:'short'}):'—';
  const waPhone=value=>`966${String(value||'').replace(/\D/g,'').replace(/^0/,'')}`;
  const service=item=>item.service==='other'?(item.serviceOther||SERVICE.other):(SERVICE[item.service]||SERVICE.other);
  const PERIOD={morning:'صباحًا',evening:'مساءً',any:'أي وقت'};
  const dayText=key=>/^\d{4}-\d{2}-\d{2}$/.test(key||'')?new Date(key+'T12:00:00Z').toLocaleDateString('ar-SA-u-ca-gregory-nu-latn',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long'}):'';
  const preferred=item=>{const day=dayText(item.preferredDate),period=item.preferredPeriod&&item.preferredPeriod!=='any'?PERIOD[item.preferredPeriod]:'';return day?[day,period].filter(Boolean).join(' · '):(item.preferredPeriod?`أي يوم مناسب${period?' · '+period:''}`:'')};
  /* اختيار صباح/مساء أُلغي (2026-12-26): الطبيب متواجد 5 عصرًا–10 مساءً؛ الحقل يبقى للطلبات القديمة فقط */
  const latestHistory=item=>Array.isArray(item.history)&&item.history.length?item.history[item.history.length-1]:null;
  function render(){
    const query=$('searchInput').value.trim().toLowerCase(),status=$('statusFilter').value,source=$('sourceFilter').value;
    const filtered=state.items.filter(item=>(status==='all'||item.status===status)&&(source==='all'||item.source===source)&&(!query||[item.name,item.file,item.phone,item.identity,item.doctorName].some(value=>String(value||'').toLowerCase().includes(query))));
    $('totalCount').textContent=state.items.length;
    Object.keys(STATUS).forEach(key=>{const node=$(key+'Count');if(node)node.textContent=state.items.filter(item=>item.status===key).length});
    $('visibleCount').textContent=filtered.length;
    $('requestList').innerHTML=filtered.length?filtered.map(item=>{
      const history=Array.isArray(item.history)?[...item.history].reverse():[];
      const latest=latestHistory(item);
      const focus=new URLSearchParams(location.search).get('focus')===item.id;
      const reference=item.phone||item.file||item.identity||'—';
      return `<article class="request-card ${item.status==='new'?'is-new':''} ${item.source==='doctor_earliest'?'is-earliest':''}" id="request-${escape(item.id)}" ${focus?'data-focus="true"':''}>
        <div class="request-main">
          <section class="patient"><h2>${item.source==='doctor_earliest'?'⚡ ':''}${escape(item.name)}</h2><div class="contact">${item.phone?`<a class="pill phone" href="https://wa.me/${waPhone(item.phone)}" target="_blank" rel="noopener">واتساب ${escape(item.phone)}</a>`:`<span class="pill">${escape(reference)}</span>`}${item.file?`<span class="pill">ملف ${escape(item.file)}</span>`:''}${item.identity?`<span class="pill">هوية ${escape(item.identity)}</span>`:''}<span class="pill status-${escape(item.status)}">${escape(STATUS[item.status]||STATUS.new)}</span>${item.reactivatedAt&&latest?.by==='المريض'&&['new','contacted'].includes(item.status)?`<span class="pill reactivated" title="${escape(format(item.reactivatedAt))}">🔔 نشّطه المريض${item.reactivations>1?` ×${escape(item.reactivations)}`:''}</span>`:''}${item.trackCode?`<span class="pill">متابعة ${escape(item.trackCode)}</span>`:''}</div>${item.note?`<p class="note">${escape(item.note)}</p>`:''}</section>
          <section class="request-meta"><p>الخدمة<strong>${escape(service(item))}</strong></p>${preferred(item)?`<p class="pref">اليوم المفضل (غير نهائي)<strong>📅 ${escape(preferred(item))}</strong></p>`:''}<p class="source">المصدر<strong>${escape(SOURCE[item.source]||'رابط خارجي')}</strong></p><p>تاريخ الطلب<strong>${escape(format(item.createdAt))}</strong></p>${latest?`<p>آخر إجراء<strong>${escape(STATUS[latest.status]||'تحديث')} · ${escape(latest.by||'النظام')}</strong></p>`:''}</section>
          <section class="action-box">
            <div class="quick-status" role="group" aria-label="إجراء سريع">${[['contacted','📞 تم التواصل'],['no_answer','📵 لم يتم الرد'],['booked','✓ تم الحجز']].map(([value,label])=>`<button type="button" class="quick ${value}" data-quick="${escape(item.id)}" data-quick-status="${value}" ${item.status===value?'aria-pressed="true"':''}>${label}</button>`).join('')}</div>
            <label>حالة الطلب<select data-status="${escape(item.id)}">${Object.entries(STATUS).map(([value,label])=>`<option value="${value}" ${item.status===value?'selected':''}>${label}</option>`).join('')}</select></label>
            <label>ملاحظة الإجراء<input data-note="${escape(item.id)}" maxlength="220" placeholder="مثال: تم الاتصال وتأكيد الوقت"></label>
            <button class="save" type="button" data-save="${escape(item.id)}">حفظ الإجراء</button>
            ${['new','contacted','no_answer'].includes(item.status)?`<button class="add-day" type="button" data-add-day="${escape(item.id)}">➕ أضف للجدول</button>`:''}
          </section>
        </div>
        <details class="timeline"><summary>سجل المتابعة (${history.length})</summary><ol>${history.length?history.map(entry=>`<li><strong class="status-${escape(entry.status)}">${escape(STATUS[entry.status]||'تحديث')}</strong>${entry.note?` — ${escape(entry.note)}`:''}<br><time>${escape(format(entry.at))} · ${escape(entry.by||'النظام')}</time></li>`).join(''):'<li>لا يوجد سجل سابق لهذا الطلب.</li>'}</ol></details>
      </article>`;
    }).join(''):'<p class="empty">لا توجد طلبات تطابق البحث الحالي.</p>';
    const focused=document.querySelector('[data-focus="true"]');
    if(focused){focused.scrollIntoView({block:'center'});focused.querySelector('details').open=true}
  }
  async function load({silent=false}={}){
    if(state.busy)return;state.busy=true;$('refreshBtn').disabled=true;
    try{
      const response=await fetch('/api/appointment-requests?limit=200',{headers:{accept:'application/json'},cache:'no-store',credentials:'include'});
      const data=await response.json();
      if(response.status===401){location.href='./?view=admin';return}
      if(!response.ok)throw new Error(data.error||'تعذر تحميل الطلبات');
      state.items=Array.isArray(data.requests)?data.requests:[];
      $('updatedAt').textContent=`آخر تحديث ${format(data.updatedAt||Date.now())}`;$('errorBox').hidden=true;render();if(pendingAdd){const id=pendingAdd;pendingAdd='';history.replaceState(null,'',location.pathname);addToDay(id)}
    }catch(error){$('errorBox').textContent='تعذر تحديث طلبات المواعيد الآن. تحقق من الاتصال ثم أعد المحاولة.';$('errorBox').hidden=false;if(!silent)$('requestList').innerHTML='<p class="empty">تعذر تحميل البيانات.</p>'}
    finally{state.busy=false;$('refreshBtn').disabled=false;schedule()}
  }
  async function save(id,button){
    const status=document.querySelector(`[data-status="${CSS.escape(id)}"]`).value;
    const note=document.querySelector(`[data-note="${CSS.escape(id)}"]`).value.trim();
    button.disabled=true;button.textContent='جارٍ الحفظ…';
    try{
      const response=await fetch('/api/appointment-requests',{method:'PATCH',headers:{'content-type':'application/json'},credentials:'include',body:JSON.stringify({id,status,note})});
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||'تعذر الحفظ');
      const index=state.items.findIndex(item=>item.id===id);if(index>=0)state.items[index]=data.request;
      try{new BroadcastChannel('bestcare-appointment-requests').postMessage({type:'updated',id})}catch{}
      render();
    }catch{$('errorBox').textContent='تعذر حفظ الإجراء. حاول مرة أخرى.';$('errorBox').hidden=false}
    finally{button.disabled=false;button.textContent='حفظ الإجراء'}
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
  $('requestList').addEventListener('click',event=>{const add=event.target.closest('[data-add-day]');if(add){addToDay(add.dataset.addDay);return}const quick=event.target.closest('[data-quick]');if(quick){const select=document.querySelector(`[data-status="${CSS.escape(quick.dataset.quick)}"]`);if(select){select.value=quick.dataset.quickStatus;save(quick.dataset.quick,quick)}return}const button=event.target.closest('[data-save]');if(button)save(button.dataset.save,button)});
  document.addEventListener('visibilitychange',()=>{schedule();if(!document.hidden)load({silent:true})});
  load();
})();
