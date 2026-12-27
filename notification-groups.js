/* تنظيم التنبيهات وتجميعها (طلب د. يحيى 2026-12-27).
   - كل تنبيه له فئة بلون ورمز: 🔴 إلغاء، 🟢 إضافة، 🟠 حجوزات، 🟣 معمل، 🟡 دفع، 🔵 خطط، ⚪ حالة المرضى.
   - ما يصل من الفئة نفسها والعيادة نفسها خلال 5 دقائق يُجمع في بطاقة واحدة تُحدَّث، بدل بطاقة لكل حدث.
   - البطاقة المجمّعة تُحدَّث بصمت، إلا الإلغاء وطلبات الحجز فتنبّه في كل مرة.
   - السطر المكرر حرفيًا داخل النافذة لا يُضاف مرتين.
   يُحمَّل في Service Worker (importScripts) وفي صفحة سجل التنبيهات، ولا يتصل بالخادم. */
(()=>{
  const WINDOW_MS=5*60*1000,MAX_LINES=7,LOG_MAX=200,LOG_AGE_MS=24*60*60*1000;
  /* لكل قسم تصميمه (طلب د. يحيى 2026-12-27): اسم القسم يتصدر العنوان والجدول، مع لونه وأيقونته. */
  const CATEGORIES={
    cancel:{mark:'🔴',color:'#dc2626',section:['الاستقبال · إلغاء','Reception · Cancelled'],label:['الإلغاءات','Cancellations'],many:n=>[`${n} إلغاءات مواعيد`,`${n} cancelled appointments`],alert:true},
    add:{mark:'🟢',color:'#15803d',section:['الجدول','Schedule'],label:['الإضافات إلى الجدول','Added to schedule'],many:n=>[`إضافة ${n} مرضى`,`${n} patients added`]},
    booking:{mark:'🟠',color:'#e76f51',section:['الحجوزات','Bookings'],label:['طلبات المواعيد','Booking requests'],many:n=>[`${n} تحديثات لطلبات المواعيد`,`${n} booking request updates`],alert:true},
    lab:{mark:'🟣',color:'#7c3aed',section:['المعمل','Lab'],label:['المعمل','Lab'],many:n=>[`${n} تحديثات`,`${n} updates`]},
    payment:{mark:'🟡',color:'#b7791f',section:['الإدارة · الدفع','Admin · Payments'],label:['الدفع','Payments'],many:n=>[`${n} تحديثات`,`${n} updates`]},
    plan:{mark:'🔵',color:'#2563eb',section:['الخطط العلاجية','Treatment plans'],label:['الخطط العلاجية','Treatment plans'],many:n=>[`${n} تحديثات`,`${n} updates`]},
    status:{mark:'⚪',color:'#176344',section:['العيادة · حالة المرضى','Clinic · Patient status'],label:['حالة المرضى','Patient status'],many:n=>[`${n} تحديثات`,`${n} updates`]},
    update:{mark:'🟢',color:'#176344',section:['أفضل عناية','Best Care'],label:['تحديثات أخرى','Other updates'],many:n=>[`${n} تحديثات`,`${n} updates`]}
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
    /* تجميع أدق (طلب د. يحيى 2026-12-27): تحديث جديد لنفس المريض (نفس الوقت والاسم) داخل النافذة يستبدل سطره
       بدل إضافة سطر ثانٍ — «وصل» ثم «عند الطبيب» يبقيان صفًا واحدًا بآخر حالة. */
    const subject=line=>{const bits=String(line).split(' · ');return bits.length>=3&&/^\d{1,2}:\d{2}$/.test(bits[0])?bits.slice(0,-1).join(' · '):''};
    const old=within?(previous.items||[]).map(item=>({...item})):[],seen=new Set(old.map(item=>item.line)),fresh=[];
    for(const line of incoming){
      if(seen.has(line))continue;seen.add(line);
      const who=subject(line),same=who?old.find(item=>subject(item.line)===who):null;
      if(same){same.line=line;same.at=now}else old.push({line,at:now,isNew:true});
      fresh.push({line,at:now});
    }
    const hadOld=within&&(previous.items||[]).length>0,items=old.map(({isNew,...item})=>item),merged=hadOld;
    const startedAt=within?Number(previous.startedAt):now,clinic=shortClinic(payload.clinicLabel);
    const single=!merged&&items.length<=1;
    const title=single?`${meta.mark} ${meta.section[0]} · ${clean(payload.title)||meta.label[0]}`:`${meta.mark} ${meta.section[0]} · ${meta.many(items.length)[0]}${clinic?` — ${clinic}`:''}`;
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
  /* أقصى تلوين متاح في إشعار الجوال (طلب د. يحيى 2026-12-27): جدول ملوّن يُرسم على الجهاز كصورة ويُرفق بالإشعار.
     يظهر عند توسيع الإشعار في Android/Chrome. iOS لا يعرض صورًا في إشعارات الويب، فيبقى النص والرمز اللوني.
     لا يُرسل شيء للخادم: الرسم محلي على OffscreenCanvas. */
  const W=800,H=400,MAX_ROWS=6;
  let fontReady=null;
  const loadFont=()=>fontReady||(fontReady=(async()=>{try{if(typeof FontFace==='undefined'||!self.fonts)return'sans-serif';const face=new FontFace('BCNotify',"url(./assets/fonts/IBMPlexSansArabic-Bold.woff2)");await face.load();self.fonts.add(face);return'BCNotify, sans-serif'}catch{return'sans-serif'}})());
  const tint=(hex,amount)=>{const n=parseInt(hex.slice(1),16),mix=v=>Math.round(v+(255-v)*amount);return`rgb(${mix(n>>16&255)},${mix(n>>8&255)},${mix(n&255)})`};
  const cells=line=>{const bits=String(line||'').split(' · ').map(text=>text.trim()).filter(Boolean),time=/^\d{1,2}:\d{2}$/.test(bits[0]||'')?bits.shift():'';const action=bits.length>1?bits.pop():'';return{time,name:bits.join(' · '),action}};
  async function tableImage(card){
    try{
      if(typeof OffscreenCanvas==='undefined')return'';
      const meta=CATEGORIES[card.data.category]||CATEGORIES.update,color=meta.color,items=card.data.items||[];if(!items.length)return'';
      const family=await loadFont(),canvas=new OffscreenCanvas(W,H),ctx=canvas.getContext('2d');if(!ctx)return'';
      /* الجدول يملأ الصورة دائمًا (لا مساحة فارغة): صف واحد أو اثنان يُعرضان بخط كبير على سطرين (الاسم ثم التحديث)،
         والأعمدة تتبع المحتوى الفعلي — لا عمود «المريض» بلا اسم (طلب د. يحيى 2026-12-27: تنبيه غامض). */
      const shown=items.slice(-MAX_ROWS),hidden=items.length-shown.length,head=78,cols=44,foot=hidden>0?34:0,rowH=Math.floor((H-head-cols-foot)/shown.length),big=rowH>=120;
      const single=card.data.category==='add'?'name':'action';
      const parts=shown.map(item=>{const part=cells(item.line);if(part.name&&!part.action&&single==='action')return{time:part.time,name:'',action:part.name};return part.time||part.name||part.action?part:{time:'',name:'',action:String(item.line||'')}});
      const hasName=parts.some(part=>part.name),hasAction=parts.some(part=>part.action),hasTime=parts.some(part=>part.time);
      ctx.direction='rtl';ctx.textBaseline='middle';
      ctx.fillStyle=tint(color,.9);ctx.fillRect(0,0,W,H);
      ctx.fillStyle=color;ctx.fillRect(0,0,W,head);
      ctx.fillStyle='rgba(255,255,255,.88)';ctx.textAlign='right';ctx.font=`700 19px ${family}`;ctx.fillText(meta.section[0],W-28,21,W-170);
      ctx.fillStyle='#ffffff';ctx.font=`700 31px ${family}`;
      const title=items.length>1?meta.many(items.length)[0]:meta.label[0];ctx.fillText(title,W-28,53,W-170);
      ctx.textAlign='center';ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(64,head/2,26,0,Math.PI*2);ctx.fill();ctx.fillStyle=color;ctx.font=`700 28px ${family}`;ctx.fillText(String(items.length),64,head/2+1);
      const fs=big?Math.round(Math.min(46,rowH*.3)):26,sub=big?Math.round(fs*.74):22;
      ctx.font=`700 ${fs}px ${family}`;
      const xTime=W-28,xName=hasTime?xTime-Math.ceil(ctx.measureText('00:00').width)-34:xTime,xAct=250,wide=xName-24;
      /* رؤوس الأعمدة */
      ctx.fillStyle=tint(color,.72);ctx.fillRect(0,head,W,cols);ctx.fillStyle='#1f2937';ctx.font=`700 21px ${family}`;ctx.textAlign='right';
      if(hasTime)ctx.fillText('الموعد',xTime,head+cols/2);
      if(big||!hasName||!hasAction)ctx.fillText(hasName&&hasAction?'المريض · التحديث':hasName?'المريض':'التحديث',xName,head+cols/2);
      else{ctx.fillText('المريض',xName,head+cols/2);ctx.fillText('التحديث',xAct,head+cols/2)}
      shown.forEach((item,index)=>{
        const y=head+cols+index*rowH,part=parts[index],mid=y+rowH/2;
        ctx.fillStyle=index%2?tint(color,.84):tint(color,.94);ctx.fillRect(0,y,W,rowH);
        ctx.fillStyle=tint(color,.55);ctx.fillRect(0,y,W,1);
        ctx.fillStyle=color;ctx.fillRect(W-10,y,10,rowH);
        ctx.textAlign='right';ctx.fillStyle='#111827';ctx.font=`700 ${fs}px ${family}`;
        if(hasTime){ctx.save();ctx.direction='ltr';ctx.fillText(part.time||'—',xTime,mid);ctx.restore()}
        if(part.name&&part.action&&big){
          ctx.fillText(part.name,xName,y+rowH*.36,wide);
          ctx.fillStyle=color;ctx.font=`700 ${sub}px ${family}`;ctx.fillText(part.action,xName,y+rowH*.68,wide);
        }else if(part.name&&part.action){
          ctx.font=`700 25px ${family}`;ctx.fillText(part.name,xName,mid,xName-xAct-24);
          ctx.fillStyle=color;ctx.font=`700 22px ${family}`;ctx.fillText(part.action,xAct,mid,xAct-20);
        }else{
          if(!part.name)ctx.fillStyle=color;
          ctx.fillText(part.name||part.action,xName,mid,wide);
        }
      });
      if(hidden>0){ctx.fillStyle=color;ctx.textAlign='center';ctx.font=`700 20px ${family}`;ctx.fillText(`+${hidden} سابقة — افتح السجل`,W/2,H-foot/2)}
      const blob=await canvas.convertToBlob({type:'image/png'}),bytes=new Uint8Array(await blob.arrayBuffer());
      let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192));
      return`data:image/png;base64,${btoa(binary)}`;
    }catch{return''}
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
  globalThis.BestCareNotifyGroups={WINDOW_MS,MAX_LINES,CATEGORIES,ORDER,build,categoryOf,record,readLog,clearLog,tableImage};
})();
