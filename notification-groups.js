/* تنظيم التنبيهات وتجميعها (طلب د. يحيى 2026-12-27).
   - كل تنبيه له فئة بلون ورمز: 🔴 إلغاء، 🟢 إضافة، 🟠 حجوزات، 🟣 معمل، 🟡 دفع، 🔵 خطط، ⚪ حالة المرضى.
   - ما يصل من الفئة نفسها والعيادة نفسها خلال 5 دقائق يُجمع في بطاقة واحدة تُحدَّث، بدل بطاقة لكل حدث.
   - البطاقة المجمّعة تُحدَّث بصمت، إلا الإلغاء وطلبات الحجز فتنبّه في كل مرة.
   - السطر المكرر حرفيًا داخل النافذة لا يُضاف مرتين.
   يُحمَّل في Service Worker (importScripts) وفي صفحة سجل التنبيهات، ولا يتصل بالخادم. */
(()=>{
  const WINDOW_MS=5*60*1000,MAX_LINES=7,LOG_MAX=200,LOG_AGE_MS=24*60*60*1000;
  const CATEGORIES={
    cancel:{mark:'🔴',color:'#dc2626',label:['الإلغاءات','Cancellations'],many:n=>[`${n} إلغاءات مواعيد`,`${n} cancelled appointments`],alert:true},
    add:{mark:'🟢',color:'#15803d',label:['الإضافات إلى الجدول','Added to schedule'],many:n=>[`إضافة ${n} مرضى إلى الجدول`,`${n} patients added to the schedule`]},
    booking:{mark:'🟠',color:'#e76f51',label:['طلبات المواعيد','Booking requests'],many:n=>[`${n} تحديثات لطلبات المواعيد`,`${n} booking request updates`],alert:true},
    lab:{mark:'🟣',color:'#7c3aed',label:['المعمل','Lab'],many:n=>[`${n} تحديثات للمعمل`,`${n} lab updates`]},
    payment:{mark:'🟡',color:'#b7791f',label:['الدفع','Payments'],many:n=>[`${n} تحديثات للدفع`,`${n} payment updates`]},
    plan:{mark:'🔵',color:'#2563eb',label:['الخطط العلاجية','Treatment plans'],many:n=>[`${n} تحديثات للخطط العلاجية`,`${n} treatment plan updates`]},
    status:{mark:'⚪',color:'#176344',label:['حالة المرضى','Patient status'],many:n=>[`${n} تحديثات لحالة المرضى`,`${n} patient status updates`]},
    update:{mark:'🟢',color:'#176344',label:['تحديثات أخرى','Other updates'],many:n=>[`${n} تحديثات`,`${n} updates`]}
  };
  const ORDER=['cancel','booking','add','lab','payment','plan','status','update'];
  const categoryOf=payload=>CATEGORIES[payload?.category]?payload.category:'update';
  const clean=value=>String(value??'').replace(/\s+/g,' ').trim().slice(0,160);
  const linesOf=payload=>{const list=(Array.isArray(payload?.lines)?payload.lines:[]).map(clean).filter(Boolean);return list.length?list:[clean(payload?.body||payload?.title)].filter(Boolean)};
  const shortClinic=label=>clean(label).split(' · د.')[0].split(' · الدكتور')[0];
  /* منطق خالص: يبني البطاقة من التنبيه الجديد والبطاقة السابقة لنفس المجموعة (إن وُجدت داخل النافذة). */
  function build(payload,previous,now){
    const category=categoryOf(payload),meta=CATEGORIES[category],group=clean(payload.group)||`bc-${category}`;
    const incoming=linesOf(payload),within=Boolean(previous&&previous.group===group&&now-Number(previous.startedAt||0)<WINDOW_MS);
    const old=within?(previous.items||[]):[],seen=new Set(old.map(item=>item.line));
    const fresh=incoming.filter(line=>!seen.has(line)&&seen.add(line)).map(line=>({line,at:now}));
    const items=[...old,...fresh],merged=within&&old.length>0;
    const startedAt=within?Number(previous.startedAt):now,clinic=shortClinic(payload.clinicLabel);
    const single=!merged&&items.length<=1;
    const title=single?`${meta.mark} ${clean(payload.title)||meta.label[0]}`:`${meta.mark} ${meta.many(items.length)[0]}${clinic?` — ${clinic}`:''}`;
    const shown=items.slice(-MAX_LINES),hidden=items.length-shown.length;
    const body=single?(clean(payload.body)||items[0]?.line||''):`${hidden>0?`+${hidden} سابقة\n`:''}${shown.map(item=>item.line).join('\n')}`;
    const quiet=payload.quiet===true||(merged&&(!meta.alert||!fresh.length));
    return{
      title,
      tag:within&&previous.tag?previous.tag:`${group}-${startedAt}`,
      body,color:meta.color,quiet,
      data:{group,category,startedAt,items,tag:within&&previous.tag?previous.tag:`${group}-${startedAt}`,clinicLabel:clean(payload.clinicLabel),url:single?(payload.url||'./'):'./notifications.html'},
      fresh:fresh.map(item=>item.line),merged
    };
  }
  /* سجل محلي على الجهاز (IndexedDB): آخر 24 ساعة، بحد أقصى 200 سطر. يُعرض في صفحة سجل التنبيهات كجداول ملوّنة. */
  const open=()=>new Promise((resolve,reject)=>{const request=indexedDB.open('bestcare-notify-log',1);request.onupgradeneeded=()=>request.result.createObjectStore('entries',{keyPath:'id',autoIncrement:true});request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)});
  const all=db=>new Promise((resolve,reject)=>{const request=db.transaction('entries').objectStore('entries').getAll();request.onsuccess=()=>resolve(request.result||[]);request.onerror=()=>reject(request.error)});
  async function record(payload,lines,now){
    if(typeof indexedDB==='undefined'||!lines.length)return;
    const db=await open(),category=categoryOf(payload);
    await new Promise((resolve,reject)=>{const tx=db.transaction('entries','readwrite'),store=tx.objectStore('entries');for(const line of lines)store.add({at:now,category,line,clinicLabel:clean(payload.clinicLabel),title:clean(payload.title)});tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});
    const entries=await all(db),stale=entries.filter((entry,index)=>now-entry.at>LOG_AGE_MS||index<entries.length-LOG_MAX);
    if(stale.length)await new Promise(resolve=>{const tx=db.transaction('entries','readwrite');for(const entry of stale)tx.objectStore('entries').delete(entry.id);tx.oncomplete=resolve;tx.onerror=resolve});
    db.close();
  }
  async function readLog(now=Date.now()){if(typeof indexedDB==='undefined')return[];const db=await open(),entries=await all(db);db.close();return entries.filter(entry=>now-entry.at<=LOG_AGE_MS).sort((a,b)=>b.at-a.at)}
  async function clearLog(){if(typeof indexedDB==='undefined')return;const db=await open();await new Promise(resolve=>{const tx=db.transaction('entries','readwrite');tx.objectStore('entries').clear();tx.oncomplete=resolve;tx.onerror=resolve});db.close()}
  globalThis.BestCareNotifyGroups={WINDOW_MS,MAX_LINES,CATEGORIES,ORDER,build,categoryOf,record,readLog,clearLog};
})();
