/* تذكير منبثق للإدارة (طلب د. يحيى 2026-12-26): أي حجز لم يُتعامل معه، وأي تنشيط من المريض.
   - لا استطلاع جديد: الصفحة تمرّر القائمة التي حمّلتها أصلًا عند كل تحديث.
   - التذكير يبدأ 2 ظهرًا مع بداية الدوام كل يوم (توقيت الرياض)، ولا شيء قبلها (طلب د. يحيى 2026-12-27).
   - «عاجل من الطبيب» لا يُذكَّر به في يوم إرساله: يبدأ تذكيره من اليوم التالي 2 ظهرًا ثم كل 30 دقيقة.
   - التنشيط يظهر فورًا داخل الدوام؛ الطلب الجديد العادي بعد 15 دقيقة بلا إجراء.
   - يتكرر كل 30 دقيقة ما دام الطلب بلا إجراء، و«ذكّرني لاحقًا» يؤجله 30 دقيقة.
   - الحالة في هذا الجهاز فقط (localStorage)، وبلا بيانات مرضى: معرّف الطلب ووقت آخر تنبيه. */
(()=>{
  const KEY='bestcare_booking_reminder_v1',WAIT_MS=15*60*1000,REPEAT_MS=30*60*1000,MAX_ROWS=3,RIYADH_MS=3*60*60*1000,START_HOUR=14;
  const riyadhDay=ms=>Math.floor((Number(ms)+RIYADH_MS)/86400000),riyadhHour=ms=>new Date(Number(ms)+RIYADH_MS).getUTCHours();
  /* منطق خالص: أي الطلبات يستحق تنبيهًا الآن؟ item={id,name,status,reactivated,urgent,at} */
  function due(items,now,seen,skipId){
    const out=[];
    if(riyadhHour(now)<START_HOUR)return out;   // قبل بداية الدوام: لا تذكير
    for(const item of Array.isArray(items)?items:[]){
      if(!item||!item.id||item.id===skipId)continue;
      const kind=item.reactivated?'reactivated':item.status!=='new'?'':item.urgent?'urgent':'waiting';
      if(!kind)continue;
      const at=Number(item.at||0);
      if(kind==='waiting'&&now-at<WAIT_MS)continue;
      if(kind==='urgent'&&riyadhDay(now)<=riyadhDay(at))continue;   // عاجل الطبيب: من اليوم التالي
      const key=`${kind}:${at}`,last=seen&&seen[item.id];
      if(last&&last.key===key&&now-Number(last.at||0)<REPEAT_MS)continue;
      out.push({id:String(item.id),name:String(item.name||''),kind,at,key});
    }
    const order={urgent:0,reactivated:1,waiting:2};
    return out.sort((a,b)=>order[a.kind]-order[b.kind]||a.at-b.at);
  }
  /* يحذف من الذاكرة ما لم يعد في القائمة، ويسجّل ما عُرض الآن */
  function remember(seen,items,shown,now){
    const alive=new Set((items||[]).map(item=>String(item.id))),next={};
    for(const id of Object.keys(seen||{}))if(alive.has(id))next[id]=seen[id];
    for(const entry of shown||[])next[entry.id]={key:entry.key,at:now};
    return next;
  }
  const api={due,remember,WAIT_MS,REPEAT_MS,START_HOUR};
  globalThis.BestCareBookingReminder=api;
  if(typeof document==='undefined')return;

  let memory={},current=[],lastItems=[];
  const read=()=>{try{const value=JSON.parse(localStorage.getItem(KEY)||'{}');return value&&typeof value==='object'?value:{}}catch{return memory}};
  const write=value=>{memory=value;try{localStorage.setItem(KEY,JSON.stringify(value))}catch{}};
  const en=()=>document.documentElement.lang==='en';
  const T=(ar,english)=>en()?english:ar;
  const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const ago=ms=>{const m=Math.max(0,Math.round((Date.now()-Number(ms||0))/60000));if(m<1)return T('الآن','now');if(m<60)return T(`منذ ${m} د`,`${m} min ago`);const h=Math.round(m/60);return h<48?T(`منذ ${h} س`,`${h} h ago`):T(`منذ ${Math.round(h/24)} يوم`,`${Math.round(h/24)} d ago`)};
  const WHY={urgent:['⚡ عاجل من الطبيب','⚡ Urgent from doctor'],reactivated:['🔔 نشّط المريض طلبه','🔔 Patient reactivated'],waiting:['⏳ لم يُتعامل معه','⏳ Not handled yet']};
  const CSS=`.bk-rem{position:fixed;inset-inline:0;top:max(10px,env(safe-area-inset-top));z-index:2147483000;display:flex;justify-content:center;padding:0 10px;pointer-events:none}
.bk-rem[hidden]{display:none}
.bk-rem-card{pointer-events:auto;width:min(440px,100%);background:#fff;color:#173d30;border:2px solid #e76f51;border-radius:20px;box-shadow:0 18px 46px rgba(38,70,83,.28);overflow:hidden;font-family:inherit;animation:bkRemIn .55s cubic-bezier(.2,.9,.25,1.25) both}
.bk-rem-head{display:flex;align-items:center;gap:10px;padding:12px 14px;background:linear-gradient(120deg,#c2472a,#e76f51);color:#fff}
.bk-rem-bell{flex:none;width:40px;height:40px;border-radius:13px;display:grid;place-items:center;background:#fff;font-size:20px;transform-origin:50% 10%;animation:bkRemRing 1.6s ease-in-out infinite}
.bk-rem-head strong{display:block;font-size:16px;font-weight:900;line-height:1.3}.bk-rem-head small{display:block;font-size:12.5px;opacity:.95}
.bk-rem-list{display:grid}
.bk-rem-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;align-items:center;min-height:56px;padding:8px 14px;border-top:1px solid #f1dcd4;color:inherit;text-decoration:none}
.bk-rem-row:first-child{border-top:0}.bk-rem-row:hover,.bk-rem-row:focus-visible{background:#fff4ef;outline:none}
.bk-rem-row b{font-size:15px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bk-rem-row span{grid-column:1;font-size:12.5px;font-weight:800;color:#a4411f}.bk-rem-row.k-waiting span{color:#7a4b06}
.bk-rem-row em{grid-column:2;grid-row:1/3;font-style:normal;min-height:36px;display:inline-flex;align-items:center;padding:0 14px;border-radius:999px;background:#176344;color:#fff;font-size:13px;font-weight:800;white-space:nowrap}
.bk-rem-more{padding:6px 14px;font-size:12.5px;color:#5d7268;border-top:1px solid #f1dcd4}
.bk-rem-foot{display:flex;gap:8px;padding:10px 14px;border-top:1px solid #f1dcd4;background:#fffaf7}
.bk-rem-foot a,.bk-rem-foot button{flex:1;min-height:44px;display:inline-flex;align-items:center;justify-content:center;border-radius:13px;border:1.5px solid #d5dfda;background:#fff;color:#173d30;font:800 13.5px/1.2 inherit;font-family:inherit;text-decoration:none;cursor:pointer}
.bk-rem-foot a{background:#176344;border-color:#176344;color:#fff}
@keyframes bkRemIn{from{opacity:0;transform:translateY(-40px) scale(.94)}to{opacity:1;transform:none}}
@keyframes bkRemRing{0%,55%,100%{transform:rotate(0)}8%{transform:rotate(-16deg)}16%{transform:rotate(14deg)}24%{transform:rotate(-10deg)}32%{transform:rotate(8deg)}40%{transform:rotate(-4deg)}}
html[data-theme="dark"] .bk-rem-card{background:#18251f;color:#e6f0eb;border-color:#e76f51}
html[data-theme="dark"] .bk-rem-row,html[data-theme="dark"] .bk-rem-more,html[data-theme="dark"] .bk-rem-foot{border-color:#3a2a24}
html[data-theme="dark"] .bk-rem-row:hover,html[data-theme="dark"] .bk-rem-row:focus-visible{background:#2b1f1a}
html[data-theme="dark"] .bk-rem-row span{color:#ffab91}html[data-theme="dark"] .bk-rem-row.k-waiting span{color:#f2cf8f}
html[data-theme="dark"] .bk-rem-more{color:#a9bdb4}html[data-theme="dark"] .bk-rem-foot{background:#141f1a}
html[data-theme="dark"] .bk-rem-foot button{background:#1d2b26;border-color:#30423a;color:#e6f0eb}
@media(prefers-reduced-motion:reduce){.bk-rem-card,.bk-rem-bell{animation:none}}`;
  let box=null;
  function ensure(){
    if(box)return box;
    const style=document.createElement('style');style.textContent=CSS;document.head.append(style);
    box=document.createElement('div');box.className='bk-rem';box.id='bookingReminder';box.hidden=true;box.setAttribute('role','alertdialog');box.setAttribute('aria-live','assertive');
    box.addEventListener('click',event=>{
      if(event.target.closest('[data-rem-later]')){hide();return}
      const link=event.target.closest('a[data-rem-id]');
      if(link){hide();if(typeof api.onOpen==='function'&&api.onOpen(link.dataset.remId)===true)event.preventDefault()}
      else if(event.target.closest('a[data-rem-all]'))hide();
    });
    document.addEventListener('keydown',event=>{if(event.key==='Escape'&&box&&!box.hidden)hide()});
    document.body.append(box);return box;
  }
  /* الإخفاء = «ذكّرني لاحقًا»: يُسجَّل وقت العرض فيعود بعد 30 دقيقة إن بقي الطلب بلا إجراء */
  function hide(){if(!box||box.hidden)return;write(remember(read(),lastItems,current,Date.now()));current=[];box.hidden=true;box.innerHTML=''}
  function show(list){
    const node=ensure(),rows=list.slice(0,MAX_ROWS),rest=list.length-rows.length,base='./appointment-requests.html';
    node.setAttribute('aria-label',T('تذكير بالحجوزات','Bookings reminder'));
    node.innerHTML=`<div class="bk-rem-card"><div class="bk-rem-head"><span class="bk-rem-bell" aria-hidden="true">🔔</span><div><strong>${esc(list.length===1?T('حجز ينتظر إجراءك','A booking needs your action'):T(`${list.length} حجوزات تنتظر إجراءك`,`${list.length} bookings need your action`))}</strong><small>${esc(T('اضغط الطلب لفتحه وتحديث حالته','Tap a request to open and update it'))}</small></div></div><div class="bk-rem-list">${rows.map(entry=>`<a class="bk-rem-row k-${entry.kind}" data-rem-id="${esc(entry.id)}" href="${base}?focus=${encodeURIComponent(entry.id)}"><b>${esc(entry.name||'—')}</b><span>${esc(T(...WHY[entry.kind]))} · ${esc(ago(entry.at))}</span><em>${esc(T('فتح','Open'))}</em></a>`).join('')}</div>${rest>0?`<div class="bk-rem-more">${esc(T(`و${rest} أخرى في شاشة الحجوزات`,`and ${rest} more in the bookings screen`))}</div>`:''}<div class="bk-rem-foot"><a data-rem-all href="${base}">${esc(T('شاشة الحجوزات','Bookings screen'))}</a><button type="button" data-rem-later>${esc(T('ذكّرني بعد 30 دقيقة','Remind me in 30 min'))}</button></div></div>`;
    node.hidden=false;
  }
  /* تنبيه النظام عندما تكون الصفحة في الخلفية والإذن ممنوح مسبقًا: عدد فقط، بلا أسماء */
  function background(count){
    try{
      if(!document.hidden||!('Notification'in window)||Notification.permission!=='granted'||!navigator.serviceWorker)return;
      navigator.serviceWorker.ready.then(registration=>registration.showNotification(T('تذكير بالحجوزات','Bookings reminder'),{body:count===1?T('حجز ينتظر إجراءك.','A booking needs your action.'):T(`${count} حجوزات تنتظر إجراءك.`,`${count} bookings need your action.`),tag:'bestcare-booking-reminder',renotify:true,data:{url:'/appointment-requests.html'}})).catch(()=>{});
    }catch{}
  }
  /* تستدعيها الصفحة بعد كل تحميل للقائمة */
  api.check=(items,options={})=>{
    lastItems=Array.isArray(items)?items:[];
    const now=Date.now(),seen=read(),list=due(lastItems,now,seen,options.skipId||'');
    if(box&&!box.hidden){
      /* منبثق معروض: حدّثه بما بقي بلا إجراء + الجديد */
      const still=new Set(due(lastItems,now,{},options.skipId||'').map(entry=>entry.id));
      const merged=[...current.filter(entry=>still.has(entry.id)&&!list.some(other=>other.id===entry.id)),...list];
      if(!merged.length){current=[];box.hidden=true;box.innerHTML='';write(remember(seen,lastItems,[],now));return[]}
      const grew=merged.length>current.length;current=merged;show(current);if(grew)background(current.length);return current;
    }
    if(!list.length){write(remember(seen,lastItems,[],now));return[]}
    current=list;show(list);background(list.length);return list;
  };
  /* فُتح الطلب من القائمة: يُعدّ مُشاهَدًا فلا يعود المنبثق عنه قبل 30 دقيقة */
  api.mark=id=>{const entry=due(lastItems,Date.now(),{},'').find(item=>item.id===id);if(!entry)return;write(remember(read(),lastItems,[entry],Date.now()));if(box&&!box.hidden){current=current.filter(item=>item.id!==id);if(current.length)show(current);else{box.hidden=true;box.innerHTML=''}}};
  api.hide=hide;
})();
