// قارئ «كشف المواعيد»: منطق خالص بلا واجهة وبلا شبكة، حتى يُختبر في Node.
// الفكرة: الأوقات تحدد عمودي البداية والنهاية، خطوط الجدول تحدد الصفوف والخانات،
// وكل خانة رقمية تُقرأ منفردة ثم تُطابق مع قاعدة المرضى (رقم الملف + الجوال) قبل اعتمادها.

export const median=values=>{const sorted=[...values].sort((a,b)=>a-b),n=sorted.length;return n?(n%2?sorted[(n-1)/2]:(sorted[n/2-1]+sorted[n/2])/2):0};
export const cluster=(values,gap)=>{
  const sorted=[...values].sort((a,b)=>a-b);if(!sorted.length)return[];
  const groups=[[sorted[0]]];
  for(const value of sorted.slice(1)){const last=groups[groups.length-1];if(value-last[last.length-1]<gap)last.push(value);else groups.push([value])}
  return groups;
};

// عتبة Otsu على مستطيل من صورة رمادية (Uint8Array بعرض width).
export const otsu=(gray,width,x0,y0,x1,y1)=>{
  const hist=new Float64Array(256);let total=0;
  for(let y=y0;y<y1;y+=1){const row=y*width;for(let x=x0;x<x1;x+=1){hist[gray[row+x]]+=1;total+=1}}
  if(!total)return 128;
  let sumAll=0;for(let i=0;i<256;i+=1)sumAll+=i*hist[i];
  let sumB=0,wB=0,best=0,threshold=128;
  for(let i=0;i<256;i+=1){
    wB+=hist[i];if(!wB)continue;const wF=total-wB;if(!wF)break;
    sumB+=i*hist[i];const mB=sumB/wB,mF=(sumAll-sumB)/wF,variance=wB*wF*(mB-mF)**2;
    if(variance>best){best=variance;threshold=i}
  }
  return threshold;
};

// مواضع خطوط الشبكة داخل مستطيل: نسبة البكسلات الداكنة (مع تسامح ±tol) لكل صف أو عمود، ثم مراكز القمم.
// axis=0 خطوط أفقية (الناتج إحداثيات y)، axis=1 خطوط رأسية (الناتج إحداثيات x). الإحداثيات مطلقة.
export const linePositions=(gray,width,box,threshold,axis,tol,minFraction)=>{
  const [x0,y0,x1,y1]=box,w=x1-x0,h=y1-y0;if(w<=0||h<=0)return[];
  const dark=(x,y)=>gray[y*width+x]<=threshold;   // عتبة Otsu تضم قيمتها إلى الفئة الداكنة (مهم للصور الرقمية النقية)
  const length=axis===0?h:w,across=axis===0?w:h,profile=new Float64Array(length);
  for(let i=0;i<length;i+=1){
    let count=0;
    for(let j=0;j<across;j+=1){
      let hit=false;
      for(let k=-tol;k<=tol&&!hit;k+=1){
        const p=i+k;if(p<0||p>=length)continue;
        hit=axis===0?dark(x0+j,y0+p):dark(x0+p,y0+j);
      }
      if(hit)count+=1;
    }
    profile[i]=count/across;
  }
  const out=[];let start=-1,previous=-1;
  for(let i=0;i<length;i+=1){
    if(profile[i]<minFraction)continue;
    if(start<0){start=previous=i;continue}
    if(i-previous>1){out.push((start+previous)/2);start=i}
    previous=i;
  }
  if(start>=0)out.push((start+previous)/2);
  return out.map(value=>value+(axis===0?y0:x0));
};

const TIME_TOKEN=/^\d{2}:\d{2}$/;
export const VALID={
  time:text=>/^(0\d|1[0-2]):[0-5]\d$/.test(text),
  phone:text=>/^05\d{8}$/.test(text),
  file:text=>/^(0|[1-9]\d{0,5})$/.test(text)
};

// أفضل قراءة تجتاز قاعدة الصحة. القراءات غير الصالحة لا تُعتمد أبدًا.
export const choose=(votes,kind,extra=[])=>{
  const tally=new Map();
  const add=(text,weight)=>{const key=kind==='time'?String(text).slice(0,5):String(text);tally.set(key,(tally.get(key)||0)+weight)};
  for(const [text,count] of votes instanceof Map?votes:Object.entries(votes||{}))add(text,count);
  for(const text of extra)add(text,3);
  let total=0,best='',bestCount=0;
  for(const [text,count] of tally){total+=count;if(VALID[kind](text)&&(count>bestCount||(count===bestCount&&text>best))){best=text;bestCount=count}}
  return{value:best,agreement:total?bestCount/total:0,count:bestCount};
};

// الكشف بنظام 12 ساعة. إن قُرئت AM/PM من الكشف تُعتمد كما هي؛ وإلا يُفترض دوام الجدول (2 ظهرًا – 10 مساءً):
// 01–10 مساءً، 11 صباحًا، 12 ظهرًا. الدقائق لا تتغير أبدًا.
export const to24=(time,meridiem='')=>{
  const match=/^(\d{2}):(\d{2})$/.exec(String(time||''));if(!match)return'';
  const hour=Number(match[1]);if(hour<1||hour>12)return'';
  const converted=meridiem==='PM'?(hour===12?12:hour+12):meridiem==='AM'?(hour===12?0:hour):(hour<=10?hour+12:hour);
  return`${String(converted).padStart(2,'0')}:${match[2]}`;
};

// وقتا الصف معًا: إن اختلفت قراءة AM/PM بين البداية والنهاية (خطأ قراءة محتمل) يُفضَّل التحويل الافتراضي متى أعطى ترتيبًا صحيحًا.
export const rowTimes=(start,end,meridiem={})=>{
  const asRead={start:to24(start,meridiem.start),end:to24(end,meridiem.end)};
  if((meridiem.start||'')===(meridiem.end||''))return asRead;
  const fallback={start:to24(start),end:to24(end)},order=pair=>{const a=/^(\d{2}):(\d{2})$/.exec(pair.start),b=/^(\d{2}):(\d{2})$/.exec(pair.end);if(!a||!b)return false;const gap=(Number(b[1])*60+Number(b[2]))-(Number(a[1])*60+Number(a[2]));return gap>0&&gap<=360};
  return order(fallback)?fallback:asRead;
};

// يحدد الصفوف والخانات. words: كلمات القراءة الكاملة بإحداثيات الصورة الرمادية.
export const findLayout=(gray,width,height,words)=>{
  const times=words.filter(word=>TIME_TOKEN.test(word.t));
  if(times.length<4)return{rows:[],reason:'few-times'};
  const tw=median(times.map(word=>word.w)),th=median(times.map(word=>word.h));
  const groups=cluster(times.map(word=>word.x),tw*0.6).sort((a,b)=>b.length-a.length).slice(0,2);
  if(groups.length<2)return{rows:[],reason:'one-column'};
  const [endX,startX]=groups.map(median).sort((a,b)=>a-b),pitch=startX-endX;
  const inColumn=times.filter(word=>Math.min(Math.abs(word.x-endX),Math.abs(word.x-startX))<tw*0.7);
  const yTop=Math.min(...inColumn.map(word=>word.y)),yBottom=Math.max(...inColumn.map(word=>word.y+word.h));
  const clampX=value=>Math.max(0,Math.min(width,Math.round(value))),clampY=value=>Math.max(0,Math.min(height,Math.round(value)));
  // 1) الخطوط الأفقية داخل شريط ضيق (عمود وقت النهاية) حتى لا يؤثر ميل الصورة.
  const sx0=clampX(endX-tw*0.1),sx1=clampX(endX+tw*1.6);
  const stripThreshold=otsu(gray,width,sx0,clampY(yTop-th*3),sx1,clampY(yBottom+th*3));
  const centers=cluster(inColumn.map(word=>word.y+word.h/2),th*1.1).map(median);
  const low=th*1.5,high=th*9;let best=null;
  for(const [tol,fraction] of [[2,0.93],[3,0.9],[1,0.95],[3,0.85],[2,0.8]]){
    const lines=linePositions(gray,width,[sx0,0,sx1,height],stripThreshold,0,tol,fraction);
    const intervals=lines.slice(0,-1).map((line,index)=>[line,lines[index+1]]);
    const hit=intervals.map((interval,index)=>centers.some(c=>interval[0]<=c&&c<=interval[1])&&low<=interval[1]-interval[0]&&interval[1]-interval[0]<=high*1.5?index:-1).filter(index=>index>=0);
    if(!hit.length)continue;
    let first=Math.min(...hit),last=Math.max(...hit);
    const fits=index=>{const size=intervals[index][1]-intervals[index][0];return low<=size&&size<=high};
    while(last+1<intervals.length&&fits(last+1))last+=1;   // صفوف في الأسفل لم تُلتقط أوقاتها
    while(first-1>=0&&fits(first-1))first-=1;              // قد يدخل صف العناوين ويُستبعد لاحقًا لعدم صلاحية قيمه
    const candidate=intervals.slice(first,last+1);
    const single=candidate.filter(([a,b])=>centers.filter(c=>a<=c&&c<=b).length<=1).length;
    const score=[hit.length,single,-Math.abs(candidate.length-centers.length)];
    if(!best||score[0]>best.score[0]||(score[0]===best.score[0]&&(score[1]>best.score[1]||(score[1]===best.score[1]&&score[2]>best.score[2]))))best={score,candidate};
  }
  let bands=[];
  for(const [a,b] of best?best.candidate:[]){
    const inside=centers.filter(c=>a<=c&&c<=b).sort((x,y)=>x-y);
    if(inside.length<=1){bands.push([a,b]);continue}
    const cuts=[a,...inside.slice(0,-1).map((c,index)=>(c+inside[index+1])/2),b];
    for(let i=0;i<cuts.length-1;i+=1)bands.push([cuts[i],cuts[i+1]]);
  }
  for(const c of centers)if(!bands.some(([a,b])=>a<=c&&c<=b))bands.push([c-th*1.1,c+th*1.1]);
  bands.sort((a,b)=>a[0]-b[0]);
  const rows=[];
  for(const [r0,r1] of bands){
    // 2) الخطوط الرأسية داخل شريط الصف نفسه: حدود الخانات الدقيقة.
    const bx0=clampX(endX-pitch*5.6),bx1=clampX(startX+pitch*1.4),by0=clampY(r0+2),by1=clampY(r1-1);
    if(bx1<=bx0||by1<=by0)continue;
    const verticals=linePositions(gray,width,[bx0,by0,bx1,by1],otsu(gray,width,bx0,by0,bx1,by1),1,1,0.9);
    const rowTimes=inColumn.filter(word=>{const mid=word.y+word.h/2;return r0-2<=mid&&mid<=r1+2});
    const startXs=rowTimes.filter(word=>Math.abs(word.x-startX)<tw*0.7).map(word=>word.x);
    const sx=(startXs.length?median(startXs):startX)+tw*0.5;
    const cells=verticals.slice(0,-1).map((line,index)=>[line,verticals[index+1]]).filter(([a,b])=>b-a>tw*0.6);
    const k=cells.findIndex(([a,b])=>a<=sx&&sx<=b),y0=r0+2,y1=r1-2,pad=2;
    let boxes;const grid=k>=4;
    if(grid){
      const box=cell=>[cell[0]+pad,y0,cell[1]-pad,y1];
      boxes={start:box(cells[k]),end:box(cells[k-1]),file:box(cells[k-2]),name:box(cells[k-3]),phone:box(cells[k-4])};
    }else{
      const endXs=rowTimes.filter(word=>Math.abs(word.x-endX)<tw*0.7).map(word=>word.x),ex=endXs.length?median(endXs):endX,s0=sx-tw*0.5;
      boxes={start:[s0-tw*0.2,y0,s0+tw*1.2,y1],end:[ex-tw*0.2,y0,ex+tw*1.2,y1],file:[ex-pitch*0.98,y0,ex-pitch*0.14,y1],name:[ex-pitch*3.0,y0,ex-pitch*1.0,y1],phone:[ex-pitch*4.25,y0,ex-pitch*3.02,y1]};
    }
    const mid=word=>word.y+word.h/2;
    const tokens={
      start:rowTimes.filter(word=>Math.abs(word.x-startX)<tw*0.7).map(word=>word.t),
      end:rowTimes.filter(word=>Math.abs(word.x-endX)<tw*0.7).map(word=>word.t),
      phone:words.filter(word=>r0<=mid(word)&&mid(word)<=r1&&boxes.phone[0]-tw*0.3<=word.x&&word.x<=boxes.phone[2]).map(word=>String(word.t).replace(/\D/g,'')).filter(VALID.phone)
    };
    // AM/PM المطبوعة بجانب الوقت (كلمة مستقلة أو ملتصقة بالوقت).
    const meridiemOf=box=>{
      const hits=words.filter(word=>r0<=mid(word)&&mid(word)<=r1&&box[0]-tw*0.3<=word.x&&word.x<=box[2]+tw*0.3).map(word=>(/([AP])M\W*$/i.exec(String(word.t))||[])[1]).filter(Boolean).map(letter=>`${letter.toUpperCase()}M`);
      const pm=hits.filter(value=>value==='PM').length,am=hits.length-pm;return pm>am?'PM':am>pm?'AM':'';
    };
    rows.push({y0:r0,y1:r1,grid,boxes,tokens,meridiem:{start:meridiemOf(boxes.start),end:meridiemOf(boxes.end)}});
  }
  return{rows,tw,th,endX,startX,pitch};
};

// حدود الحبر داخل خانة (بإحداثيات الخانة نفسها)، مع تجاهل حوافها التي قد تحمل بقايا خطوط الشبكة.
export const inkBox=(gray,width,height)=>{
  const threshold=otsu(gray,width,0,0,width,height),margin=Math.max(1,Math.floor(Math.min(width,height)*0.06));
  let x0=width,y0=height,x1=-1,y1=-1;
  for(let y=margin;y<height-margin;y+=1){const row=y*width;for(let x=margin;x<width-margin;x+=1){if(gray[row+x]<=threshold){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}}
  if(x1<0)return null;
  const pad=Math.max(3,Math.floor((y1-y0)*0.35));
  return{x0:Math.max(0,x0-pad),y0:Math.max(0,y0-pad),x1:Math.min(width,x1+pad+1),y1:Math.min(height,y1+pad+1),inkHeight:y1-y0+1,inkWidth:x1-x0+1};
};

// ترتيب صيغ القراءة: الأولى هي الأسرع والأدق غالبًا، والبقية للتصويت عند الشك.
export const VARIANTS=[[60,'gray',0],[44,'bin',0],[80,'gray',1],[60,'bin',1],[44,'gray',0],[80,'bin',0],[60,'gray',1],[44,'bin',1]];

const digits=value=>String(value??'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g,'');
export const normalizeFile=value=>{const text=digits(value).replace(/^0+/,'');return text};
export const normalizePhone=value=>{const text=digits(value);if(/^009665\d{8}$/.test(text))return`0${text.slice(5)}`;if(/^9665\d{8}$/.test(text))return`0${text.slice(3)}`;if(/^5\d{8}$/.test(text))return`0${text}`;return text};

// فهرس قاعدة المرضى: بالملف (المفتاح الوحيد للمطابقة التلقائية) وبالجوال (اقتراح فقط يحتاج تأكيد الموظف).
export const buildDirectoryIndex=records=>{
  const byFile=new Map(),byPhone=new Map();
  for(const record of Array.isArray(records)?records:Object.values(records||{})){
    const patient={name:String(record.fullName||record.name||'').replace(/\s+/g,' ').trim(),file:normalizeFile(record.fileNo??record.file),phone:normalizePhone(record.mobile??record.phone),nationalId:/^\d{10}$/.test(digits(record.nationalId))?digits(record.nationalId):''};
    if(!patient.name)continue;
    if(patient.file){const list=byFile.get(patient.file)||[];list.push(patient);byFile.set(patient.file,list)}
    if(VALID.phone(patient.phone)){const list=byPhone.get(patient.phone)||[];list.push(patient);byPhone.set(patient.phone,list)}
  }
  return{byFile,byPhone};
};

export const digitDistance=(a,b)=>{if(a.length!==b.length)return 99;let d=0;for(let i=0;i<a.length;i+=1)if(a[i]!==b[i])d+=1;return d};
const editWithin1=(a,b)=>{
  if(a===b)return true;if(Math.abs(a.length-b.length)>1)return false;
  if(a.length===b.length)return digitDistance(a,b)<=1;
  const [short,long]=a.length<b.length?[a,b]:[b,a];
  for(let i=0;i<long.length;i+=1)if(long.slice(0,i)+long.slice(i+1)===short)return true;
  return false;
};

// يقرر حالة الصف من أصوات القراءة وقاعدة المرضى.
// النتيجة: matched (ملف + جوال متفقان مع القاعدة)، phone-differs (الملف موجود لكن الجوال مختلف)،
// suggest (الجوال يطابق سجلًا واحدًا والملف غير مؤكد: اقتراح يحتاج تأكيدًا)، new (غير موجود في القاعدة).
export const resolveIdentity=(fileVotes,phoneVotes,index,phoneExtra=[])=>{
  const file=choose(fileVotes,'file'),phone=choose(phoneVotes,'phone',phoneExtra);
  const fileCandidates=[...(fileVotes instanceof Map?fileVotes.keys():Object.keys(fileVotes||{}))].filter(VALID.file).map(normalizeFile).filter(Boolean);
  const phoneCandidates=[...new Set([...(phoneVotes instanceof Map?phoneVotes.keys():Object.keys(phoneVotes||{})),...phoneExtra])].filter(VALID.phone);
  // 1) أي قراءة للملف تقابل سجلًا واحدًا جواله يوافق أي قراءة للجوال (فرق خانتين على الأكثر): مؤكد بحقلين مستقلين.
  for(const candidate of [normalizeFile(file.value),...fileCandidates]){
    const records=candidate?index.byFile.get(candidate)||[]:[];if(records.length!==1)continue;
    const record=records[0];
    if(phoneCandidates.some(p=>digitDistance(p,record.phone)<=2))return{status:'matched',record,file:record.file,phone:record.phone,fileRead:file,phoneRead:phone};
  }
  // 2) الجوال يطابق سجلًا واحدًا، والملف المقروء قريب من ملفه بخانة واحدة: تصحيح مؤكد لخطأ قراءة.
  for(const candidate of [phone.value,...phoneCandidates]){
    const records=VALID.phone(candidate)?index.byPhone.get(candidate)||[]:[];if(records.length!==1||!records[0].file)continue;
    if(fileCandidates.some(f=>editWithin1(f,records[0].file)))return{status:'matched',record:records[0],file:records[0].file,phone:records[0].phone,fileRead:file,phoneRead:phone};
  }
  const fileKey=normalizeFile(file.value),byFile=fileKey?index.byFile.get(fileKey)||[]:[];
  if(byFile.length===1)return{status:'phone-differs',record:byFile[0],file:byFile[0].file,phone:phone.value,fileRead:file,phoneRead:phone};
  const byPhone=VALID.phone(phone.value)?index.byPhone.get(phone.value)||[]:[];
  if(byPhone.length===1)return{status:'suggest',record:byPhone[0],file:fileKey,phone:phone.value,fileRead:file,phoneRead:phone};
  return{status:'new',record:null,file:fileKey,phone:phone.value,fileRead:file,phoneRead:phone};
};

// يكفي للتوقف عن قراءة الخانة: قيمتان صالحتان متفقتان، أو قراءة واحدة تؤكدها كلمات القراءة الكاملة.
export const settled=(votes,kind,extra=[])=>{const pick=choose(votes,kind,extra);return Boolean(pick.value)&&pick.count>=2&&pick.agreement>=0.6};

// أنظف سطر عربي من قراءة خانة الاسم (اقتراح فقط، يراجعه الموظف دائمًا).
export const bestArabicLine=text=>String(text||'').split(/\n|\|/).map(line=>line.replace(/[^\u0621-\u064A\s]/g,' ').replace(/\s+/g,' ').trim()).filter(line=>line.split(' ').filter(word=>word.length>1).length>=2).sort((a,b)=>b.length-a.length)[0]||'';

// صفوف جاهزة للحفظ: تُستبعد الموجودة في قائمة اليوم (بالملف أو الهوية فقط) والمكررة داخل الكشف.
export const planAdditions=(rows,dayPatients)=>{
  // أي سجل للمريض في قائمة اليوم يمنع الإضافة، حتى الملغي: الخادم نفسه يرفض تكرار المريض في اليوم الواحد.
  const active=Array.isArray(dayPatients)?dayPatients:[];
  const seenFile=new Set(active.map(item=>normalizeFile(item.file)).filter(Boolean)),seenId=new Set(active.map(item=>digits(item.nationalId)).filter(v=>v.length===10)),seenNew=new Set(active.filter(item=>!normalizeFile(item.file)&&digits(item.nationalId).length!==10&&item.phone&&item.name).map(item=>`${normalizePhone(item.phone)}|${String(item.name).replace(/\s+/g,' ').trim()}`));
  return rows.map(row=>{
    const file=normalizeFile(row.file),nationalId=digits(row.nationalId).length===10?digits(row.nationalId):'';
    /* مريض جديد بلا ملف ولا هوية: يُعدّ موجودًا إن طابق جواله واسمه معًا سجلًا بلا ملف في اليوم (يمنع تكراره عند قراءة الكشف مرتين) */
    const newKey=!file&&!nationalId&&row.phone&&row.name?`${normalizePhone(row.phone)}|${String(row.name).replace(/\s+/g,' ').trim()}`:'';
    const exists=(file&&seenFile.has(file))||(nationalId&&seenId.has(nationalId))||(newKey&&seenNew.has(newKey));
    if(!exists){if(file)seenFile.add(file);if(nationalId)seenId.add(nationalId);if(newKey)seenNew.add(newKey)}
    return{...row,exists:Boolean(exists)};
  });
};

/* مريض جديد بلا رقم ملف (طلب د. يحيى 2026-12-26): يُضاف مباشرة إن كان اسمه المقروء معقولًا، ويُكمل الاستقبال رقم الملف لاحقًا. */
export const plausibleName=name=>{const words=String(name||'').trim().split(/\s+/).filter(Boolean);return words.length>=2&&words.length<=6&&words.every(word=>/^[\u0621-\u064A]{2,}$/.test(word))};
/* مطابقة الوقت: يُعلَّم الصف الذي ينتهي قبل بدايته، أو يتداخل مع الصف السابق، أو مدته أطول من 3 ساعات، أو يخرج عن تسلسل الكشف. */
export const timeChecks=rows=>{
  const toMin=value=>{const m=/^(\d{2}):(\d{2})$/.exec(String(value||''));return m?Number(m[1])*60+Number(m[2]):NaN};
  let previousEnd=NaN,previousStart=NaN;
  return rows.map(row=>{
    const start=toMin(row.start),end=toMin(row.end);let issue='';
    if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start)issue='invalid';
    else if(end-start>180)issue='long';
    else if(Number.isFinite(previousStart)&&start<previousStart)issue='order';
    else if(Number.isFinite(previousEnd)&&start<previousEnd)issue='overlap';
    if(!issue||issue==='long'||issue==='overlap'){previousEnd=end;previousStart=start}
    return issue;
  });
};
