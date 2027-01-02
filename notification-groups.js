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
  /* بطاقة واحدة متجددة للتنبيهات الفورية (اعتماد د. يحيى 2026-12-28): الوصول والإلغاء وأمر الدفع تدخل كلها في تنبيه واحد
     يتحدّث بدل أن يتراكم. الأيقونة تحمل كلمة آخر حدث (وصول/إلغاء/دفع)، والعنوان يبدأ بالمهم: «وصول · فهد · 18:15».
     البطاقة تبقى مجمِّعة 3 ساعات من أول حدث فيها؛ بعدها أو بعد مسحها تبدأ بطاقة جديدة. */
  const LIVE_GROUP='bc-live',LIVE_AGE_MS=3*60*60*1000,LIVE_KEEP=12,LIVE_ROWS=5;
  const WORDS={status:{word:'وصول',color:'#15803d',icon:'arrive'},cancel:{word:'إلغاء',color:'#dc2626',icon:'cancel'},payment:{word:'أمر دفع',color:'#b7791f',icon:'payment'},add:{word:'إضافة',color:'#15803d',icon:'add'},booking:{word:'حجز',color:'#e76f51',icon:'booking'},lab:{word:'معمل',color:'#7c3aed',icon:'lab'},plan:{word:'خطة',color:'#2563eb',icon:'plan'},update:{word:'تحديث',color:'#176344',icon:'update'}};
  function live(payload,previous,now){
    const category=categoryOf(payload),clinic=shortClinic(payload.clinicLabel).split(' · ')[0];
    const kept=previous&&previous.group===LIVE_GROUP&&now-Number(previous.startedAt||0)<LIVE_AGE_MS?(previous.items||[]).map(item=>({...item})):[];
    const seen=new Set(kept.map(item=>`${item.category}|${item.line}`)),fresh=[];
    for(const line of linesOf(payload)){
      if(seen.has(`${category}|${line}`))continue;seen.add(`${category}|${line}`);
      let part=cells(line);if(part.name&&!part.action&&category!=='add')part={time:part.time,name:'',action:part.name};
      const item={category,line,time:part.time,name:part.name,action:part.action,clinic,at:now};
      const same=item.name?kept.findIndex(old=>old.category===category&&old.name===item.name&&old.time===item.time):-1;
      if(same>=0)kept.splice(same,1);
      kept.push(item);fresh.push(item);
    }
    const items=kept.slice(-LIVE_KEEP),latest=fresh[fresh.length-1]||items[items.length-1]||{category,name:'',time:'',action:clean(payload.title)},meta=WORDS[latest.category]||WORDS.update;
    const label=item=>[(WORDS[item.category]||WORDS.update).word,item.name||item.action,item.time].filter(Boolean).join(' ');
    const others=items.filter(item=>item!==latest).slice(-3).reverse();
    const title=[meta.word,latest.name||latest.action,latest.time].filter(Boolean).join(' · ');
    const body=others.length?`+ ${others.map(label).join(' · ')}`:[latest.name?latest.action:'',clinic].filter(Boolean).join(' — ')||clean(payload.body);
    const startedAt=kept.length>fresh.length&&previous?Number(previous.startedAt)||now:now;
    return{title,body,color:meta.color,icon:meta.icon,tag:LIVE_GROUP,quiet:payload.quiet===true||!fresh.length,fresh:fresh.map(item=>item.line),count:items.length,
      data:{group:LIVE_GROUP,category:latest.category,startedAt,items,tag:LIVE_GROUP,clinicLabel:clean(payload.clinicLabel),url:items.length>1?'./notifications.html':(payload.url||'./')}};
  }
  /* جدول البطاقة المتجددة: الأحدث أولًا، كل صف بلون نوعه وكلمته */
  async function liveImage(card){
    try{
      const all=Array.isArray(card?.data?.items)?card.data.items:[];
      if(typeof OffscreenCanvas==='undefined'||!all.length)return'';
      const family=await loadFont(),canvas=new OffscreenCanvas(W,H),ctx=canvas.getContext('2d');if(!ctx)return'';
      const shown=all.slice(-LIVE_ROWS).reverse(),hidden=all.length-shown.length,head=70,foot=hidden>0?32:0,rowH=Math.floor((H-head-foot)/shown.length),fs=Math.round(Math.min(40,Math.max(22,rowH*.34)));
      ctx.direction='rtl';ctx.textBaseline='middle';
      ctx.fillStyle='#f4f7f6';ctx.fillRect(0,0,W,H);ctx.fillStyle=card.color;ctx.fillRect(0,0,W,head);
      ctx.fillStyle='#ffffff';ctx.textAlign='right';ctx.font=`700 29px ${family}`;ctx.fillText(['آخر التحديثات',shown[0].clinic].filter(Boolean).join(' · '),W-28,head/2+1,W-150);
      ctx.textAlign='center';ctx.beginPath();ctx.arc(60,head/2,24,0,Math.PI*2);ctx.fill();ctx.fillStyle=card.color;ctx.font=`700 26px ${family}`;ctx.fillText(String(all.length),60,head/2+1);
      shown.forEach((item,index)=>{
        const meta=WORDS[item.category]||WORDS.update,y=head+index*rowH,mid=y+rowH/2;
        ctx.fillStyle=tint(meta.color,index%2?.86:.93);ctx.fillRect(0,y,W,rowH);ctx.fillStyle=meta.color;ctx.fillRect(W-12,y,12,rowH);
        ctx.font=`700 ${fs}px ${family}`;ctx.textAlign='right';ctx.fillStyle='#111827';
        let x=W-30;
        if(item.time){ctx.save();ctx.direction='ltr';ctx.fillText(item.time,x,mid);ctx.restore();x-=Math.ceil(ctx.measureText('00:00').width)+26}
        const chipFont=Math.round(fs*.7);ctx.font=`700 ${chipFont}px ${family}`;const chipW=Math.ceil(ctx.measureText(meta.word).width)+34,chipH=Math.round(chipFont*1.9);
        ctx.fillStyle=meta.color;if(ctx.roundRect){ctx.beginPath();ctx.roundRect(24,mid-chipH/2,chipW,chipH,chipH/2);ctx.fill()}else ctx.fillRect(24,mid-chipH/2,chipW,chipH);
        ctx.fillStyle='#ffffff';ctx.textAlign='center';ctx.fillText(meta.word,24+chipW/2,mid+1);
        ctx.textAlign='right';ctx.fillStyle='#111827';ctx.font=`700 ${fs}px ${family}`;ctx.fillText(item.name||item.action||'',x,mid,x-chipW-48);
      });
      if(hidden>0){ctx.fillStyle=card.color;ctx.textAlign='center';ctx.font=`700 19px ${family}`;ctx.fillText(`+${hidden} أقدم — في سجل التنبيهات`,W/2,H-foot/2)}
      const blob=await canvas.convertToBlob({type:'image/png'}),bytes=new Uint8Array(await blob.arrayBuffer());
      let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192));
      return`data:image/png;base64,${btoa(binary)}`;
    }catch{return''}
  }
  /* ملخص الساعة (طلب د. يحيى 2026-12-27): غير العاجل يصل دفعة واحدة كجدول مرتب بالأقسام بدل تنبيه لكل حدث. */
  const DIGEST_ORDER=['booking','payment','lab','plan','add','status','update'],DIGEST_COLOR='#264653',DIGEST_ROWS=7;
  function digest(payload,now){
    const known=category=>DIGEST_ORDER.includes(category)&&CATEGORIES[category];
    const entries=(Array.isArray(payload?.entries)?payload.entries:[]).filter(entry=>Array.isArray(entry)&&known(entry[0])).map(entry=>({category:entry[0],line:clean(entry[1])})).filter(entry=>entry.line);
    const counts={};for(const section of Array.isArray(payload?.sections)?payload.sections:[])if(known(section?.category))counts[section.category]=Math.max(1,Number(section.count)||1);
    for(const entry of entries)counts[entry.category]=Math.max(counts[entry.category]||0,entries.filter(item=>item.category===entry.category).length);
    const sections=DIGEST_ORDER.filter(category=>counts[category]).map(category=>({category,count:counts[category]}));
    const total=sections.reduce((sum,section)=>sum+section.count,0);
    const ordered=DIGEST_ORDER.flatMap(category=>entries.filter(entry=>entry.category===category));
    /* السطر الأول يكفي وحده والتنبيه مطوي: «دفع 3 · معمل 1 · خطط 1»، ثم آخر سطر من كل قسم عند الفتح */
    const SHORT={booking:'حجوزات',payment:'دفع',lab:'معمل',plan:'خطط',add:'إضافة',status:'حالات',update:'أخرى'};
    /* سطر ذكي من الخادم إن وُجد (2026-12-30): يظهر أولًا ويبقى سطر الأعداد تحته */
    const summary=clean(payload?.summary).slice(0,220);
    const body=[summary?`✨ ${summary}`:'',sections.map(section=>`${SHORT[section.category]} ${section.count}`).join(' · '),...sections.map(section=>{const last=ordered.filter(entry=>entry.category===section.category).slice(-1)[0];return last?`${CATEGORIES[section.category].mark} ${last.line}`:''})].filter(Boolean).join('\n');
    const tag=clean(payload?.tag)||`bc-digest-${Math.floor(now/3600000)}`;
    return{title:`ملخص الساعة · ${total} ${total>10?'تحديثًا':total>2?'تحديثات':total===2?'تحديثان':'تحديث'}`,body,color:DIGEST_COLOR,quiet:false,tag,total,sections,entries:ordered,
      data:{group:'bc-digest',category:'digest',startedAt:now,tag,items:ordered.map(entry=>({line:entry.line,at:now,category:entry.category})),url:'./notifications.html'}};
  }
  async function digestImage(card){
    try{
      if(typeof OffscreenCanvas==='undefined'||!card?.sections?.length)return'';
      const family=await loadFont(),canvas=new OffscreenCanvas(W,H),ctx=canvas.getContext('2d');if(!ctx)return'';
      /* صف لكل قسم بلونه: اسم القسم وعدده، وبجانبه آخر تحديث فيه. الأقسام الزائدة عن المساحة تُذكر في التذييل. */
      const shown=card.sections.slice(0,DIGEST_ROWS),hidden=card.sections.length-shown.length,head=70,foot=34,rowH=Math.floor((H-head-foot)/shown.length),fs=Math.round(Math.min(30,Math.max(20,rowH*.42)));
      ctx.direction='rtl';ctx.textBaseline='middle';
      ctx.fillStyle='#f4f7f6';ctx.fillRect(0,0,W,H);ctx.fillStyle=DIGEST_COLOR;ctx.fillRect(0,0,W,head);
      ctx.fillStyle='#ffffff';ctx.textAlign='right';ctx.font=`700 30px ${family}`;ctx.fillText('ملخص الساعة',W-28,head/2+1);
      ctx.textAlign='left';ctx.font=`700 22px ${family}`;ctx.fillText(`${card.total} تحديث`,28,head/2+1);
      shown.forEach((section,index)=>{
        const meta=CATEGORIES[section.category],y=head+index*rowH,mid=y+rowH/2,last=[...card.entries].reverse().find(entry=>entry.category===section.category);
        ctx.fillStyle=tint(meta.color,index%2?.86:.93);ctx.fillRect(0,y,W,rowH);ctx.fillStyle=meta.color;ctx.fillRect(W-12,y,12,rowH);
        const r=Math.min(24,rowH*.36);ctx.beginPath();ctx.arc(W-50,mid,r,0,Math.PI*2);ctx.fill();
        ctx.fillStyle='#ffffff';ctx.textAlign='center';ctx.font=`700 ${Math.round(r*.95)}px ${family}`;ctx.fillText(String(section.count),W-50,mid+1);
        ctx.textAlign='right';ctx.fillStyle=meta.color;ctx.font=`700 ${fs}px ${family}`;ctx.fillText(meta.label[0],W-90,mid,190);
        if(last){ctx.fillStyle='#111827';ctx.font=`700 ${Math.round(fs*.78)}px ${family}`;ctx.fillText(last.line,W-300,mid,W-324)}
      });
      ctx.fillStyle=DIGEST_COLOR;ctx.textAlign='center';ctx.font=`700 19px ${family}`;ctx.fillText(hidden>0?`+${hidden} أقسام أخرى — التفاصيل في سجل التنبيهات`:'اضغط لفتح سجل التنبيهات والتفاصيل كاملة',W/2,H-foot/2);
      const blob=await canvas.convertToBlob({type:'image/png'}),bytes=new Uint8Array(await blob.arrayBuffer());
      let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192));
      return`data:image/png;base64,${btoa(binary)}`;
    }catch{return''}
  }
  /* يسجّل سطور الملخص في سجل الجهاز، كل سطر تحت قسمه */
  async function recordDigest(card,now){for(const section of card.sections){const lines=card.entries.filter(entry=>entry.category===section.category).map(entry=>entry.line);if(lines.length)await record({category:section.category,title:'ملخص الساعة'},lines,now)}}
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
  globalThis.BestCareNotifyGroups={WINDOW_MS,MAX_LINES,CATEGORIES,ORDER,DIGEST_ORDER,LIVE_GROUP,WORDS,build,live,liveImage,digest,digestImage,recordDigest,categoryOf,record,readLog,clearLog,tableImage};
})();
