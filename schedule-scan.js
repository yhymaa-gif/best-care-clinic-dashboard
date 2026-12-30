import {addMinutes,buildAppointment,minutes,validatePatient} from './appointment-entry-core.js?v=20261226-nofile';
import {VALID,VARIANTS,bestArabicLine,buildDirectoryIndex,choose,findLayout,inkBox,normalizeFile,otsu,planAdditions,plausibleName,resolveIdentity,rowTimes,settled,timeChecks} from './schedule-scan-core.js?v=20261230-scan3';

const $=id=>document.getElementById(id);
const API={auth:'/api/auth?action=session',clinics:'/api/clinics',patients:'/api/patients',state:'/api/state'};
const OCR='./assets/ocr';
const SIGNAL_KEY='bestcare_sync_signal_v1';
const CLIENT_ID=globalThis.crypto?.randomUUID?.()||`schedule-scan-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const params=new URLSearchParams(location.search);
const lang=localStorage.getItem('bestcare_lang')==='en'?'en':'ar';
const L=(ar,en)=>lang==='en'?en:ar;
const copy={
  aiOn:L('✨ قراءة بالذكاء: مفعّلة','✨ AI reading: on'),aiOff:L('✨ قراءة بالذكاء: متوقفة','✨ AI reading: off'),aiNote:(used,limit)=>L(`قراءات اليوم بالذكاء: ${used} من ${limit}`,`AI readings today: ${used} of ${limit}`),
  pickHelpAi:L('صورة واضحة ومستقيمة للجدول كاملًا. الصورة تُرسل إلى خدمة Claude لقراءتها ولا تُحفظ. أوقف «قراءة بالذكاء» لتُقرأ داخل هذا الجهاز فقط.','A clear, straight photo of the whole table. The image is sent to the Claude service to be read and is not stored. Turn AI reading off to read it on this device only.'),
  aiSending:L('إرسال الصورة للقراءة بالذكاء…','Sending the image for AI reading…'),aiSource:count=>L(`✨ قُرئ بالذكاء · ${count} صفًا`,`✨ Read by AI · ${count} rows`),localSource:L('قراءة محلية داخل الجهاز','Read locally on this device'),
  aiFallback:reason=>L(`الذكاء غير متاح الآن (${reason})، استُخدمت القراءة المحلية.`,`AI is unavailable right now (${reason}); local reading was used.`),aiReasons:{off:L('غير مفعّل','not enabled'),limit:L('بلغ حد اليوم','daily limit reached'),upstream:L('الخدمة رفضت الطلب أو نفد الرصيد','the service refused the request or the credit ran out'),empty:L('لم يجد صفوفًا','no rows found'),error:L('تعذّر الاتصال','connection failed')},
  aiDoubt:L('قراءة الأرقام غير مؤكدة: طابقها مع الكشف الأصلي','The numbers are uncertain: compare them with the original report'),aiCheck:L('راجع قراءة الذكاء','Check the AI reading'),aiUnsure:fields=>L(`الذكاء غير متأكد من: ${fields}`,`AI is unsure about: ${fields}`),aiTruncated:L('الكشف طويل وقد تكون صفوف في آخره ناقصة. راجع العدد.','The report is long and rows at the end may be missing. Check the count.'),
  kicker:L('مساحة الإدارة','Administration workspace'),title:L('إضافة من كشف المواعيد','Add from appointment report'),subtitle:L('صوّر الكشف، راجع، ثم أضف المواعيد دفعة واحدة','Photograph the report, review, then add all appointments at once'),
  entry:L('إضافة يدوية','Manual entry'),admin:L('العودة للداشبورد','Back to dashboard'),step1:L('الخطوة 1','Step 1'),context:L('التاريخ والعيادة','Date and clinic'),today:L('اليوم','Today'),tomorrow:L('غدًا','Tomorrow'),date:L('تاريخ الكشف','Report date'),clinic:L('العيادة والطبيب','Clinic and doctor'),
  step2:L('الخطوة 2','Step 2'),pickTitle:L('صورة الكشف','Report image'),pickHelp:L('صورة واضحة ومستقيمة للجدول كاملًا. الصورة تُقرأ داخل هذا الجهاز ولا تُرفع لأي خادم.','A clear, straight photo of the whole table. The image is read on this device and never uploaded.'),pickLabel:L('اختر صورة أو التقطها','Choose or take a photo'),pickHint:L('يمكن أيضًا لصق الصورة أو سحبها هنا','You can also paste or drop the image here'),
  step3:L('الخطوة 3','Step 3'),reviewTitle:L('راجع ثم أضف','Review, then add'),rescan:L('صورة أخرى','Another image'),
  loading:L('جارٍ التحميل…','Loading…'),ready:L('جاهز','Ready'),directory:n=>L(`قاعدة المرضى: ${n} سجلًا`,`Patient database: ${n} records`),session:L('انتهت الجلسة. سجّل الدخول كإدارة.','Session expired. Sign in as admin.'),loadFailed:L('تعذر التحميل. أعد المحاولة.','Loading failed. Try again.'),
  engine:L('تجهيز القارئ…','Preparing the reader…'),finding:L('تحديد الجدول والصفوف…','Locating the table and rows…'),reading:(a,b)=>L(`قراءة الصفوف ${a} من ${b}…`,`Reading rows ${a} of ${b}…`),
  noTable:L('لم أتعرف على جدول المواعيد في الصورة. التقط صورة أوضح وأقرب للجدول، مستقيمة قدر الإمكان.','The appointment table was not recognised. Take a clearer, closer and straighter photo.'),notImage:L('الملف ليس صورة مقروءة.','The file is not a readable image.'),engineFailed:L('تعذر تشغيل القارئ على هذا المتصفح.','The reader could not start in this browser.'),
  matched:L('مطابق لقاعدة المرضى','Matches the patient database'),isNew:L('غير موجود في القاعدة: أكمل البيانات','Not in the database: complete the details'),suggest:L('الجوال يطابق مريضًا مسجلًا: أكّد','Mobile matches a registered patient: confirm'),differs:L('الجوال يختلف عن القاعدة: اختر','Mobile differs from the database: choose'),exists:L('موجود في قائمة اليوم','Already in the day list'),checkTimes:L('راجع الوقت','Check the time'),incomplete:L('بيانات ناقصة','Incomplete details'),confirmed:L('تم التأكيد','Confirmed'),
  name:L('الاسم الكامل','Full name'),file:L('رقم الملف','File no.'),phone:L('الجوال','Mobile'),id:L('الهوية','National ID'),start:L('البداية','Start'),end:L('النهاية','End'),procedure:L('الإجراء','Procedure'),procedureDefault:L('موعد مريض','Patient appointment'),
  edit:L('تعديل','Edit'),confirm:L('تأكيد الصف','Confirm row'),skip:L('استبعاد','Exclude'),include:L('إضافة','Include'),samePatient:L('نعم، نفس المريض','Yes, same patient'),useDirectory:L('اعتمد جوال القاعدة','Use database mobile'),useReport:L('اعتمد جوال الكشف','Use report mobile'),nameGuess:L('الاسم مقروء آليًا من الصورة: راجعه','Name read from the image: check it'),doubt:L('قراءة الأرقام غير مؤكدة: طابقها مع الصورة أعلاه','Digits are uncertain: compare with the image above'),
  errName:L('الاسم يجب أن يكون من كلمتين على الأقل','Name needs at least two words'),errFile:L('أدخل رقم الملف أو الهوية','Enter a file number or national ID'),errPhone:L('الجوال بصيغة 05XXXXXXXX','Mobile must be 05XXXXXXXX'),errTime:L('الوقت غير صحيح أو النهاية قبل البداية','Invalid time, or end before start'),
  summary:(total,ok,review,exists,seconds,fresh)=>L(`${total} صفًا في ${seconds} ث: ${ok} جاهز${fresh?` (منها ${fresh} مريض جديد)`:''}، ${review} يحتاج مراجعة، ${exists} موجود مسبقًا.`,`${total} rows in ${seconds}s: ${ok} ready${fresh?` (${fresh} new patients)`:''}, ${review} need review, ${exists} already listed.`),
  saveNote:L('تُضاف الصفوف المؤكدة فقط إلى قائمة اليوم، ولا يُستبدل أو يُحذف أي موعد موجود.','Only confirmed rows are added to the day list. Nothing existing is replaced or removed.'),save:n=>L(`أضف ${n} موعدًا إلى القائمة`,`Add ${n} appointments to the list`),saving:L('جارٍ الحفظ…','Saving…'),nothing:L('لا توجد صفوف مؤكدة للإضافة','No confirmed rows to add'),
  saveFailed:L('تعذر الحفظ. لم يُضف شيء.','Saving failed. Nothing was added.'),conflict:L('تغيرت القائمة من جهاز آخر عدة مرات. أعد المحاولة.','The list changed repeatedly on another device. Try again.'),duplicate:L('أحد المرضى مسجل مسبقًا في هذا اليوم. حدّث وأعد المحاولة.','A patient is already listed that day. Refresh and retry.'),
  doneTitle:n=>L(`أُضيف ${n} موعدًا`,`${n} appointments added`),doneText:(date,skipped)=>L(`إلى قائمة ${date}.${skipped?` ${skipped} صفًا لم يُضف (موجود أو غير مؤكد).`:''}`,`to the list of ${date}.${skipped?` ${skipped} rows were not added (already listed or unconfirmed).`:''}`),doneDash:L('فتح الداشبورد','Open dashboard'),doneAgain:L('كشف آخر','Another report'),
  newPatient:L('مريض جديد · يُكمل الاستقبال رقم الملف لاحقًا','New patient · reception completes the file number later'),notSame:L('لا، مريض جديد','No, a new patient'),newNote:L('سيُضاف باسمه وجواله، ويظهر للاستقبال ضمن «بلا رقم ملف» لإكمال بياناته.','Added with name and mobile; reception sees it under “No file number” to complete.'),
  timeIssue:{order:L('الوقت خارج تسلسل الكشف: طابقه مع الصورة','Time is out of the report order: compare with the image'),overlap:L('الوقت يتداخل مع الصف السابق: طابقه مع الصورة','Time overlaps the previous row: compare with the image'),long:L('مدة الموعد أطول من 3 ساعات: طابقها مع الصورة','Appointment is longer than 3 hours: compare with the image')},
  dateFound:d=>L(`التاريخ المقروء من الكشف: ${d} — اضغط لاعتماده`,`Date read from the report: ${d} — tap to use`)
};

let dayPatients=[];
/* قراءة بالذكاء (2026-12-30): تُفعَّل فقط إذا أعلن الخادم أن المفتاح مضبوط. الاختيار يُحفظ في هذا الجهاز. */
const AI_API='/api/schedule-vision',AI_KEY='bestcare_scan_ai';
let ai={enabled:false,on:false,used:0,limit:0},lastSource='';
let clinics=[],directory=buildDirectoryIndex([]),rows=[],pool=null,poolPromise=null,nameWorker=null,busy=false;
const ensurePool=()=>{poolPromise=poolPromise||createPool().then(value=>{pool=value;return value}).catch(error=>{poolPromise=null;throw error});return poolPromise};
const escapeHtml=value=>String(value??'').replace(/[&<>'"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));
const riyadhDate=(offset=0)=>{const parts=new Intl.DateTimeFormat('en',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(Date.now()+offset*86400000)),read=type=>parts.find(item=>item.type===type)?.value||'';return`${read('year')}-${read('month')}-${read('day')}`};
const validDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(String(value||''));
const activeClinic=()=>clinics.find(item=>item.id===$('entryClinic').value)||clinics[0]||{id:'clinic-1',name:'العيادة 1',doctorName:'',roomNumber:'1'};
async function request(url,options={},timeout=20000){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeout);
  try{const response=await fetch(url,{...options,signal:controller.signal,cache:'no-store',headers:{accept:'application/json',...(options.headers||{})}});const data=await response.json().catch(()=>({}));return{response,data}}finally{clearTimeout(timer)}
}
const setSync=(state,message)=>{const node=$('syncState');node.className=`entry-sync ${state||''}`.trim();node.querySelector('span').textContent=message};
const showError=(id,message='')=>{const node=$(id);node.textContent=message;node.hidden=!message};
const progress=(fraction,stage)=>{$('scanProgress').hidden=false;$('scanBar').style.width=`${Math.round(Math.max(0,Math.min(1,fraction))*100)}%`;$('scanStage').textContent=stage};

/* ---------- المحرك: مجموعة عمال Tesseract محلية (WebAssembly من نفس الموقع) ---------- */
const workerOptions={workerPath:`${OCR}/worker.min.js`,corePath:OCR,langPath:OCR,workerBlobURL:false,gzip:true};
async function createPool(){
  const size=Math.max(1,Math.min(3,(navigator.hardwareConcurrency||2)-1));
  const members=await Promise.all(Array.from({length:size},async()=>({worker:await globalThis.Tesseract.createWorker('eng',1,workerOptions),busy:false,key:''})));
  const queue=[];
  const dispatch=()=>{
    for(const member of members){
      if(member.busy||!queue.length)continue;
      const job=queue.shift();member.busy=true;
      (async()=>{
        const key=`${job.psm}|${job.whitelist}`;
        if(member.key!==key){await member.worker.setParameters({tessedit_pageseg_mode:String(job.psm),tessedit_char_whitelist:job.whitelist});member.key=key}
        return member.worker.recognize(job.image,{},job.tsv?{text:false,tsv:true}:{text:true});
      })().then(result=>job.resolve(result.data),job.reject).finally(()=>{member.busy=false;dispatch()});
    }
  };
  return{size,run:job=>new Promise((resolve,reject)=>{queue.push({...job,resolve,reject});dispatch()}),terminate:()=>Promise.all(members.map(member=>member.worker.terminate()))};
}
const parseTsv=(tsv,scale)=>String(tsv||'').split('\n').slice(1).map(line=>line.split('\t')).filter(part=>part.length>=12&&part[0]==='5'&&part[11].trim()).map(part=>({x:Number(part[6])/scale,y:Number(part[7])/scale,w:Number(part[8])/scale,h:Number(part[9])/scale,t:part[11].trim()}));

/* ---------- الصورة ---------- */
const makeCanvas=(width,height)=>{const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(width));canvas.height=Math.max(1,Math.round(height));return canvas};
const scaled=(source,factor)=>{const canvas=makeCanvas(source.width*factor,source.height*factor),context=canvas.getContext('2d');context.imageSmoothingEnabled=true;context.imageSmoothingQuality='high';context.drawImage(source,0,0,canvas.width,canvas.height);return canvas};
const grayOf=(canvas,x=0,y=0,width=canvas.width,height=canvas.height)=>{
  const data=canvas.getContext('2d',{willReadFrequently:true}).getImageData(x,y,width,height).data,gray=new Uint8Array(width*height);
  for(let i=0,j=0;i<gray.length;i+=1,j+=4)gray[i]=(data[j]*299+data[j+1]*587+data[j+2]*114)/1000;
  return gray;
};
async function loadSource(file){
  let bitmap;try{bitmap=await createImageBitmap(file,{imageOrientation:'from-image'})}catch{throw new Error(copy.notImage)}
  const factor=Math.min(1,3600/Math.max(bitmap.width,bitmap.height)),canvas=makeCanvas(bitmap.width*factor,bitmap.height*factor),context=canvas.getContext('2d',{willReadFrequently:true});
  context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.imageSmoothingQuality='high';context.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();
  return canvas;
}
// تمديد التباين (قص 1% من الطرفين) ثم اختياريًا تحويل لأبيض وأسود بعتبة Otsu، مع إطار أبيض حول النص.
function variantCanvas(source,region,target,mode){
  const scale=target/Math.max(8,region.h*0.6),width=Math.max(8,Math.round(region.w*scale)),height=Math.max(8,Math.round(region.h*scale)),border=16;
  const canvas=makeCanvas(width+border*2,height+border*2),context=canvas.getContext('2d',{willReadFrequently:true});
  context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.imageSmoothingEnabled=true;context.imageSmoothingQuality='high';
  context.drawImage(source,region.x,region.y,region.w,region.h,border,border,width,height);
  const image=context.getImageData(border,border,width,height),data=image.data,gray=new Uint8Array(width*height),hist=new Uint32Array(256);
  for(let i=0,j=0;i<gray.length;i+=1,j+=4){gray[i]=(data[j]*299+data[j+1]*587+data[j+2]*114)/1000;hist[gray[i]]+=1}
  const cut=gray.length*0.01;let low=0,high=255,sum=0;
  while(low<255&&(sum+=hist[low])<=cut)low+=1;sum=0;while(high>0&&(sum+=hist[high])<=cut)high-=1;
  const span=Math.max(1,high-low);for(let i=0;i<gray.length;i+=1)gray[i]=Math.max(0,Math.min(255,Math.round((gray[i]-low)*255/span)));
  if(mode==='bin'){const threshold=otsu(gray,width,0,0,width,height);for(let i=0;i<gray.length;i+=1)gray[i]=gray[i]>threshold?255:0}
  for(let i=0,j=0;i<gray.length;i+=1,j+=4){data[j]=data[j+1]=data[j+2]=gray[i];data[j+3]=255}
  context.putImageData(image,border,border);return canvas;
}
// منطقة الحبر داخل خانة، بإحداثيات الصورة الأصلية.
function cellRegion(source,factor,box){
  const x0=Math.max(0,Math.floor(box[0]*factor)),y0=Math.max(0,Math.floor(box[1]*factor)),x1=Math.min(source.width,Math.ceil(box[2]*factor)),y1=Math.min(source.height,Math.ceil(box[3]*factor));
  if(x1-x0<4||y1-y0<4)return null;
  const ink=inkBox(grayOf(source,x0,y0,x1-x0,y1-y0),x1-x0,y1-y0);if(!ink)return null;
  return{x:x0+ink.x0,y:y0+ink.y0,w:ink.x1-ink.x0,h:ink.y1-ink.y0};
}
async function readCell(source,region,whitelist,variantIndex){
  if(!region)return'';
  const [target,mode,alt]=VARIANTS[variantIndex],single=region.w<region.h*1.15,psm=single?(alt?8:10):(alt?8:7);
  const data=await pool.run({image:variantCanvas(source,region,target,mode),psm,whitelist});
  return String(data.text||'').replace(/\s+/g,'');
}
const vote=(map,text)=>{if(text)map.set(text,(map.get(text)||0)+1)};

async function readRow(source,factor,row){
  const regions={start:cellRegion(source,factor,row.boxes.start),end:cellRegion(source,factor,row.boxes.end),file:cellRegion(source,factor,row.boxes.file),phone:cellRegion(source,factor,row.boxes.phone)};
  const votes={start:new Map(),end:new Map(),file:new Map(),phone:new Map()},whitelist={start:'0123456789:',end:'0123456789:',file:'0123456789',phone:'0123456789'};
  const round=async(kinds,variantIndex)=>Promise.all(kinds.map(async kind=>vote(votes[kind],await readCell(source,regions[kind],whitelist[kind],variantIndex))));
  await round(['start','end','file','phone'],0);
  let identity=resolveIdentity(votes.file,votes.phone,directory,row.tokens.phone);
  const timeDone=kind=>settled(votes[kind],'time',row.tokens[kind]);
  for(let index=1;index<6;index+=1){
    const kinds=['start','end'].filter(kind=>!timeDone(kind));
    if(identity.status!=='matched'){if(!settled(votes.file,'file'))kinds.push('file');if(!settled(votes.phone,'phone',row.tokens.phone))kinds.push('phone')}
    if(!kinds.length)break;
    await round(kinds,index);
    if(identity.status!=='matched')identity=resolveIdentity(votes.file,votes.phone,directory,row.tokens.phone);
  }
  const start=choose(votes.start,'time',row.tokens.start),end=choose(votes.end,'time',row.tokens.end);
  if(!start.value&&!end.value&&!identity.phoneRead.value)return null;   // صف عناوين أو صف فارغ
  return{start,end,identity};
}
async function readName(source,factor,box){
  const region=cellRegion(source,factor,box);if(!region)return'';
  if(!nameWorker){nameWorker=await globalThis.Tesseract.createWorker('ara',1,workerOptions);await nameWorker.setParameters({tessedit_pageseg_mode:'6'})}
  const result=await nameWorker.recognize(variantCanvas(source,region,56,'gray'),{},{text:true});
  return bestArabicLine(result.data.text);
}
const rowCrop=(source,factor,row)=>{
  const x0=Math.max(0,Math.floor((row.boxes.phone[0]-6)*factor)),x1=Math.min(source.width,Math.ceil((row.boxes.start[2]+6)*factor)),y0=Math.max(0,Math.floor((row.y0-1)*factor)),y1=Math.min(source.height,Math.ceil((row.y1+1)*factor));
  const scale=Math.min(1,900/Math.max(1,x1-x0)),canvas=makeCanvas((x1-x0)*scale,(y1-y0)*scale),context=canvas.getContext('2d');
  context.imageSmoothingQuality='high';context.drawImage(source,x0,y0,x1-x0,y1-y0,0,0,canvas.width,canvas.height);return canvas.toDataURL('image/jpeg',0.8);
};
const findDate=words=>{
  const found=new Set();
  for(const word of words){
    let match=/^(\d{1,2})[\/-](\d{1,2})[\/-](20\d{2})$/.exec(word.t);if(match)found.add(`${match[3]}-${match[2].padStart(2,'0')}-${match[1].padStart(2,'0')}`);
    match=/^(20\d{2})[\/-](\d{1,2})[\/-](\d{1,2})$/.exec(word.t);if(match)found.add(`${match[1]}-${match[2].padStart(2,'0')}-${match[3].padStart(2,'0')}`);
  }
  const valid=[...found].filter(value=>!Number.isNaN(Date.parse(value)));return valid.length===1?valid[0]:'';
};

async function scan(file){
  if(busy)return;busy=true;const started=performance.now();
  showError('scanError');$('reviewSection').hidden=true;$('doneSection').hidden=true;rows=[];
  try{
    progress(0.03,copy.engine);
    const source=await loadSource(file);
    if(!globalThis.Tesseract)throw new Error(copy.engineFailed);
    try{await ensurePool()}catch{throw new Error(copy.engineFailed)}
    progress(0.15,copy.finding);
    // صورة العمل: طول الضلع الأكبر 2000 على الأكثر. إن كانت أرقام الوقت صغيرة تُكبَّر مرة واحدة.
    let factor=Math.max(1,Math.max(source.width,source.height)/2000),work=factor===1?source:scaled(source,1/factor),gray=grayOf(work);
    const pass=async(target,scale,psm)=>parseTsv((await pool.run({image:scale===1?target:scaled(target,scale),psm,whitelist:'',tsv:true})).tsv,scale);
    let words=(await Promise.all([pass(work,1,6),pass(work,2,6)])).flat();
    const probe=words.filter(word=>/^\d{2}:\d{2}$/.test(word.t)).map(word=>word.h).sort((a,b)=>a-b),probeHeight=probe.length?probe[Math.floor(probe.length/2)]:0;
    if(probeHeight&&probeHeight<11&&factor<=1){work=scaled(source,2);factor=0.5;gray=grayOf(work);words=(await Promise.all([pass(work,1,6),pass(work,2,6)])).flat()}
    let layout=findLayout(gray,work.width,work.height,words);
    if(!layout.rows.length){words=words.concat((await Promise.all([pass(work,1,11),pass(work,3,6),pass(work,2,11)])).flat());layout=findLayout(gray,work.width,work.height,words)}
    if(!layout.rows.length)throw new Error(copy.noTable);
    let finished=0;progress(0.4,copy.reading(0,layout.rows.length));
    const read=await Promise.all(layout.rows.map(async row=>{const result=await readRow(source,factor,row);finished+=1;progress(0.4+0.5*finished/layout.rows.length,copy.reading(finished,layout.rows.length));return result?{...result,layout:row}:null}));
    const kept=read.filter(Boolean);
    if(!kept.length)throw new Error(copy.noTable);
    const built=[];
    for(const item of kept){
      const {identity}=item,record=identity.record,known=identity.status==='matched'||identity.status==='phone-differs';
      const clock=rowTimes(item.start.value,item.end.value,item.layout.meridiem);
      const row={key:built.length,crop:rowCrop(source,factor,item.layout),status:identity.status,record,start:clock.start,end:clock.end,name:known?record.name:'',file:identity.file||'',phone:identity.phone||'',nationalId:known?record.nationalId:'',procedure:'',nameGuess:false,confirmed:false,excluded:false,reportPhone:identity.phoneRead.value||'',doubt:!known&&(identity.phoneRead.count<2||identity.phoneRead.agreement<0.75||(identity.file&&(identity.fileRead.count<2||identity.fileRead.agreement<0.75)))};
      if(!known&&(identity.status==='new'||identity.status==='suggest')){progress(0.92,copy.reading(layout.rows.length,layout.rows.length));row.name=await readName(source,factor,item.layout.boxes.name).catch(()=>'');row.nameGuess=Boolean(row.name);if(identity.status==='suggest'){row.readName=row.name;row.name='';row.nameGuess=false}}
      built.push(row);
    }
    rows=built;lastSource='local';
    dayPatients=(await fetchDay().catch(()=>({patients:[]}))).patients;
    rows=planAdditions(rows,dayPatients);
    const suggestion=findDate(words);
    renderReview(Math.round((performance.now()-started)/100)/10,suggestion&&suggestion!==$('entryDate').value?suggestion:'');
    $('scanProgress').hidden=true;
  }catch(error){$('scanProgress').hidden=true;showError('scanError',String(error?.message||copy.loadFailed))}
  finally{busy=false;$('scanFile').value=''}
}

/* ---------- القراءة بالذكاء ---------- */
function updateAiUi(){
  const row=$('aiRow');if(!row)return;row.hidden=!ai.enabled;
  $('aiToggle').textContent=ai.on?copy.aiOn:copy.aiOff;$('aiToggle').setAttribute('aria-pressed',String(ai.on));$('aiToggle').classList.toggle('on',ai.on);
  $('aiNote').textContent=copy.aiNote(ai.used,ai.limit);$('pickHelp').textContent=ai.enabled&&ai.on?copy.pickHelpAi:copy.pickHelp;
}
async function loadAi(){
  try{const {response,data}=await request(AI_API,{},15000);if(!response.ok||!data.enabled)return;ai={enabled:true,on:localStorage.getItem(AI_KEY)!=='off',used:Number(data.usedToday||0),limit:Number(data.dailyLimit||0)}}catch{}
  updateAiUi();
}
/* صف من قراءة الذكاء: الربط بالسجل بنفس قاعدة القارئ المحلي (ملف وجوال)، ولا ربط بالاسم. كل خانة شكّ فيها الذكاء تتطلب تأكيدًا يدويًا. */
function aiRow(item,key){
  const identity=resolveIdentity(new Map(item.file?[[item.file,3]]:[]),new Map(VALID.phone(item.phone)?[[item.phone,3]]:[]),directory,[]),record=identity.record,known=identity.status==='matched'||identity.status==='phone-differs',suggest=identity.status==='suggest';
  const unsure=(item.unsure||[]).filter(name=>!(known&&['name','file','nationalId'].includes(name))&&!(identity.status==='matched'&&name==='phone'));
  return{key,crop:'',status:identity.status,record,start:item.start||'',end:item.end||'',name:known?record.name:suggest?'':item.name||'',readName:suggest?item.name||'':undefined,file:identity.file||'',phone:identity.phone||item.phone||'',nationalId:known?record.nationalId:item.nationalId||'',procedure:item.notes||'',nameGuess:!known&&!suggest&&Boolean(item.name),confirmed:false,excluded:false,reportPhone:item.phone||'',doubt:!known&&unsure.some(name=>name==='file'||name==='phone'||name==='name'),ai:true,aiUnsure:unsure};
}
async function scanAi(file){
  if(busy)return;busy=true;const started=performance.now();let reason='';
  showError('scanError');$('reviewSection').hidden=true;$('doneSection').hidden=true;rows=[];
  try{
    progress(0.1,copy.engine);
    const source=await loadSource(file),factor=Math.min(1,2200/Math.max(source.width,source.height)),image=(factor===1?source:scaled(source,factor)).toDataURL('image/jpeg',0.85);
    progress(0.35,copy.aiSending);
    const {response,data}=await request(AI_API,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({image})},40000);
    if(Number.isFinite(Number(data.usedToday))){ai.used=Number(data.usedToday);ai.limit=Number(data.dailyLimit||ai.limit)}
    if(response.status===401)throw new Error(copy.session);
    if(!response.ok||!data.ok)reason=copy.aiReasons[data.reason]||copy.aiReasons.error;
    else if(!Array.isArray(data.rows)||!data.rows.length)reason=copy.aiReasons.empty;
    else{
      progress(0.85,copy.finding);
      rows=data.rows.map((item,index)=>aiRow(item,index));lastSource='ai';
      dayPatients=(await fetchDay().catch(()=>({patients:[]}))).patients;rows=planAdditions(rows,dayPatients);
      renderReview(Math.round((performance.now()-started)/100)/10,data.date&&data.date!==$('entryDate').value?data.date:'');
      if(data.truncated)showError('scanError',copy.aiTruncated);
      $('scanProgress').hidden=true;
    }
  }catch(error){if(String(error?.message)===copy.session||String(error?.message)===copy.notImage){$('scanProgress').hidden=true;showError('scanError',String(error.message));busy=false;$('scanFile').value='';updateAiUi();return}reason=copy.aiReasons.error}
  busy=false;updateAiUi();
  if(reason){await scan(file);showError('scanError',[copy.aiFallback(reason),$('scanError').hidden?'':$('scanError').textContent].filter(Boolean).join(' '))}
  else $('scanFile').value='';
}

/* ---------- المراجعة ---------- */
const timesOk=row=>{const a=minutes(row.start),b=minutes(row.end);return Number.isFinite(a)&&Number.isFinite(b)&&b>a};
/* مريض جديد: بلا ملف ولا هوية، وغير مرتبط بسجل في القاعدة. يُقبل باسمه وجواله. */
const isNewPatient=row=>!row.file&&!row.nationalId&&(row.status==='new'||row.asNew);
const problems=row=>{const checked=validatePatient(row,{allowNoFile:isNewPatient(row)}),list=[];if(checked.errors.includes('name'))list.push(copy.errName);if(checked.errors.includes('file'))list.push(copy.errFile);if(checked.errors.includes('phone'))list.push(copy.errPhone);if(!timesOk(row))list.push(copy.errTime);return list};
/* جاهز تلقائيًا: مطابق للقاعدة، أو مريض جديد قُرئ اسمه وجواله بثقة. أي شك في الوقت أو الأرقام يتطلب تأكيدًا. */
const autoNew=row=>row.status==='new'&&isNewPatient(row)&&!row.doubt&&plausibleName(row.name);
const aiPending=row=>Boolean(row.aiUnsure?.length)&&!row.confirmed;
const ready=row=>!row.exists&&!row.excluded&&!problems(row).length&&(row.confirmed||(!aiPending(row)&&!row.timeIssue&&(row.status==='matched'||autoNew(row))));
const statusOf=row=>row.exists?['exists',copy.exists]:row.excluded?['excluded',copy.skip]:aiPending(row)&&!(row.status==='suggest'&&!row.asNew)&&row.status!=='phone-differs'?['review',copy.aiCheck]:row.confirmed?['ok',isNewPatient(row)?copy.newPatient:copy.confirmed]:row.timeIssue&&row.timeIssue!=='invalid'?['review',copy.checkTimes]:row.status==='matched'?(timesOk(row)&&!problems(row).length?['ok',copy.matched]:['review',timesOk(row)?copy.incomplete:copy.checkTimes]):row.status==='suggest'&&!row.asNew?['review',copy.suggest]:row.status==='phone-differs'?['review',copy.differs]:ready(row)?['ok new',copy.newPatient]:['review',copy.isNew];
const applyTimeChecks=()=>{const issues=timeChecks(rows);rows=rows.map((row,index)=>({...row,timeIssue:row.confirmed?'':issues[index]}))};
function rowHtml(row){
  const [tone,label]=statusOf(row),open=!row.exists&&(row.editing||(tone==='review'&&!row.excluded)),asking=open&&!row.editing&&row.status==='suggest'&&!row.asNew&&!row.confirmed&&Boolean(row.record),issue=open&&!asking?problems(row):[];
  const field=(name,labelText,value,attrs='')=>`<label><span>${escapeHtml(labelText)}</span><input data-field="${name}" value="${escapeHtml(value)}" ${attrs}></label>`;
  const summary=`<div class="scan-row-line"><b dir="ltr">${escapeHtml(row.start||'--:--')} – ${escapeHtml(row.end||'--:--')}</b><strong>${escapeHtml(row.name||'—')}</strong><small>${escapeHtml(copy.file)} ${escapeHtml(row.file||'—')} · <span dir="ltr">${escapeHtml(row.phone||'—')}</span>${row.nationalId?` · ${escapeHtml(copy.id)} ${escapeHtml(row.nationalId)}`:''}</small></div>`;
  let hint='';
  if(open&&!row.confirmed&&row.status==='suggest'&&row.record)hint=`<div class="scan-hint"><span>${escapeHtml(row.record.name)} · ${row.record.file?`${escapeHtml(copy.file)} ${escapeHtml(row.record.file)}`:`${escapeHtml(copy.id)} ${escapeHtml(row.record.nationalId||'—')}`}</span><button type="button" data-act="same">${escapeHtml(copy.samePatient)}</button><button type="button" data-act="not-same" class="quiet">${escapeHtml(copy.notSame)}</button></div>`;
  if(open&&!row.confirmed&&row.status==='phone-differs'&&row.record)hint=`<div class="scan-hint"><span dir="ltr">${escapeHtml(row.record.phone||'—')} ≠ ${escapeHtml(row.reportPhone||'—')}</span><button type="button" data-act="use-directory">${escapeHtml(copy.useDirectory)}</button><button type="button" data-act="use-report" class="quiet">${escapeHtml(copy.useReport)}</button></div>`;
  if(open&&row.timeIssue&&copy.timeIssue[row.timeIssue]&&!row.confirmed)hint+=`<div class="scan-hint soft"><span>${escapeHtml(copy.timeIssue[row.timeIssue])}</span></div>`;
  if(open&&!asking&&isNewPatient(row)&&!row.confirmed)hint+=`<div class="scan-hint soft"><span>${escapeHtml(copy.newNote)}</span></div>`;
  if(open&&aiPending(row))hint+=`<div class="scan-hint soft"><span>${escapeHtml(copy.aiUnsure(row.aiUnsure.map(name=>({start:copy.start,end:copy.end,name:copy.name,file:copy.file,phone:copy.phone,nationalId:copy.id,notes:copy.procedure})[name]||name).join(L('، ',', '))))}</span></div>`;
  if(open&&row.doubt&&!row.confirmed)hint+=`<div class="scan-hint soft"><span>${escapeHtml(row.ai?copy.aiDoubt:copy.doubt)}</span></div>`;
  if(open&&row.nameGuess&&!row.confirmed)hint+=`<div class="scan-hint soft"><span>${escapeHtml(copy.nameGuess)}</span></div>`;
  const form=open&&!asking?`<div class="scan-fields">${field('start',copy.start,row.start,'type="time" dir="ltr"')}${field('end',copy.end,row.end,'type="time" dir="ltr"')}${field('name',copy.name,row.name,'maxlength="120" class="wide"')}${field('file',copy.file,row.file,'inputmode="numeric" maxlength="12" dir="ltr"')}${field('phone',copy.phone,row.phone,'inputmode="tel" maxlength="14" dir="ltr"')}${field('nationalId',copy.id,row.nationalId,'inputmode="numeric" maxlength="10" dir="ltr"')}${field('procedure',copy.procedure,row.procedure,`maxlength="120" class="wide" placeholder="${escapeHtml(copy.procedureDefault)}"`)}</div>${issue.length?`<p class="scan-issues">${issue.map(escapeHtml).join(' · ')}</p>`:''}`:'';
  const actions=row.exists?'':`<div class="scan-actions">${asking?'':open?`<button type="button" data-act="confirm" class="primary-action">${escapeHtml(copy.confirm)}</button>`:`<button type="button" data-act="edit" class="scan-quiet">${escapeHtml(copy.edit)}</button>`}<button type="button" data-act="toggle" class="scan-quiet">${escapeHtml(row.excluded?copy.include:copy.skip)}</button></div>`;
  return`<article class="scan-row ${tone}${open?' open':''}" data-key="${row.key}">${row.crop?`<img src="${row.crop}" alt="" loading="lazy">`:''}<div class="scan-row-body"><span class="scan-chip">${escapeHtml(label)}</span>${summary}${open?'':actions}</div>${hint}${form}${open?actions:''}</article>`;
}
function renderReview(seconds,dateSuggestion){
  if(seconds!==undefined)$('reviewSection').dataset.seconds=String(seconds);
  applyTimeChecks();
  const total=rows.length,exists=rows.filter(row=>row.exists).length,ok=rows.filter(ready).length,fresh=rows.filter(row=>ready(row)&&isNewPatient(row)).length,review=total-exists-ok-rows.filter(row=>row.excluded&&!row.exists).length;
  $('reviewSummary').textContent=copy.summary(total,ok,review,exists,$('reviewSection').dataset.seconds||'0',fresh);
  if(dateSuggestion!==undefined)$('reviewSection').dataset.suggestedDate=dateSuggestion;
  const suggestion=$('reviewSection').dataset.suggestedDate;
  $('reviewList').innerHTML=(suggestion?`<button type="button" class="scan-date" data-date="${escapeHtml(suggestion)}">${escapeHtml(copy.dateFound(suggestion))}</button>`:'')+rows.map(rowHtml).join('');
  const badge=$('scanSource');if(badge){badge.hidden=!lastSource;badge.textContent=lastSource==='ai'?copy.aiSource(total):lastSource==='local'?copy.localSource:'';badge.className=`scan-source ${lastSource}`}
  $('saveBtn').textContent=ok?copy.save(ok):copy.nothing;$('saveBtn').disabled=!ok;$('saveNote').textContent=copy.saveNote;$('reviewSection').hidden=false;
}
function readFields(article,row){
  article.querySelectorAll('[data-field]').forEach(input=>{row[input.dataset.field]=input.value.trim()});
  row.file=normalizeFile(row.file);row.nationalId=row.nationalId.replace(/\D/g,'').slice(0,10);
}
function onReviewClick(event){
  const dateButton=event.target.closest('button[data-date]');
  if(dateButton){$('entryDate').value=dateButton.dataset.date;updateDateButtons();refreshExisting().then(()=>renderReview(undefined,''));return}
  const button=event.target.closest('[data-act]');if(!button)return;
  const article=button.closest('[data-key]'),row=rows.find(item=>String(item.key)===article.dataset.key);if(!row)return;
  const act=button.dataset.act;if(article.querySelector('[data-field]'))readFields(article,row);
  if(act==='edit'){row.editing=true;row.confirmed=false}
  if(act==='confirm')row.timeIssue=''; 
  if(act==='toggle'){row.excluded=!row.excluded;row.editing=false}
  if(act==='same'&&row.record){row.name=row.record.name;row.file=row.record.file;row.phone=row.record.phone;row.nationalId=row.record.nationalId;row.nameGuess=false}
  if(act==='not-same'){row.asNew=true;row.record=null;row.file='';row.nationalId='';row.name=row.readName||'';row.nameGuess=Boolean(row.name);row.editing=true}
  if(act==='use-directory'&&row.record){row.phone=row.record.phone}
  if(act==='use-report'){row.phone=row.reportPhone}
  if(act==='confirm'||act==='same'||act==='use-directory'||act==='use-report'){if(!problems(row).length){row.confirmed=true;row.editing=false}else row.editing=true}
  rows=planAdditions(rows.map(item=>({...item,exists:false})),dayPatients);   // بعد اكتمال الهوية قد يتبين أن المريض موجود في اليوم
  renderReview();
}
// كتابة رقم ملف موجود في القاعدة تملأ بقية البيانات مباشرة (الربط برقم الملف فقط).
function onReviewChange(event){
  const input=event.target.closest('[data-field="file"]');if(!input)return;
  const article=input.closest('[data-key]'),row=rows.find(item=>String(item.key)===article.dataset.key),matches=directory.byFile.get(normalizeFile(input.value))||[];
  if(!row||matches.length!==1)return;
  readFields(article,row);row.record=matches[0];row.name=matches[0].name;row.nationalId=matches[0].nationalId;if(!VALID.phone(row.phone))row.phone=matches[0].phone;row.nameGuess=false;row.editing=true;renderReview();
}

/* ---------- الحفظ: نفس عقد المزامنة المستخدم في صفحة الإضافة اليدوية ---------- */
async function fetchDay(){
  const query=new URLSearchParams({date:$('entryDate').value,clinic:$('entryClinic').value}),{response,data}=await request(`${API.state}?${query}`);
  if(response.status===401)throw new Error(copy.session);if(!response.ok)throw new Error(data.error||copy.loadFailed);
  return{patients:Array.isArray(data.patients)?data.patients:[],deletedPatientIds:Array.isArray(data.deletedPatientIds)?data.deletedPatientIds:[],notes:String(data.notes||''),updateAlert:data.updateAlert||{active:false,message:'',createdAt:0},revision:Number(data.revision||0)};
}
async function refreshExisting(){try{dayPatients=(await fetchDay()).patients;rows=planAdditions(rows.map(row=>({...row,exists:false})),dayPatients)}catch{}}
async function save(){
  showError('saveError');const button=$('saveBtn');button.disabled=true;button.textContent=copy.saving;
  try{
    let added=0;
    for(let attempt=0;attempt<3;attempt+=1){
      const latest=await fetchDay(),planned=planAdditions(rows.map(row=>({...row,exists:false})),latest.patients),chosen=planned.filter(ready);
      if(!chosen.length){rows=planned;renderReview();throw new Error(copy.nothing)}
      const now=Date.now(),appointments=chosen.map((row,index)=>buildAppointment({patient:{name:row.name,file:row.file,phone:row.phone,nationalId:row.nationalId},start:row.start,duration:minutes(row.end)-minutes(row.start),procedure:row.procedure||copy.procedureDefault,now:now+index,allowNoFile:isNewPatient(row)}));
      const clinic=activeClinic(),query=new URLSearchParams({date:$('entryDate').value,clinic:clinic.id});
      const payload={date:$('entryDate').value,clinic:{id:clinic.id,name:clinic.name||'',doctorName:clinic.doctorName||'',roomNumber:clinic.roomNumber||''},patients:[...latest.patients,...appointments].sort((a,b)=>String(a.start||'').localeCompare(String(b.start||''))),deletedPatientIds:latest.deletedPatientIds,notes:latest.notes,updateAlert:latest.updateAlert,clientId:CLIENT_ID,expectedRevision:latest.revision};
      const {response,data}=await request(`${API.state}?${query}`,{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify(payload)},30000);
      if(response.status===409){if(data.code==='DUPLICATE_PATIENT')throw new Error(copy.duplicate);if(attempt<2)continue;throw new Error(copy.conflict)}
      if(response.status===401)throw new Error(copy.session);if(!response.ok)throw new Error(data.error||copy.saveFailed);
      added=appointments.length;
      const message={source:CLIENT_ID,clinicId:clinic.id,date:$('entryDate').value,revision:Number(data.revision||latest.revision+1),at:Date.now()};
      try{if('BroadcastChannel'in window){const channel=new BroadcastChannel('bestcare-dashboard-sync-v1');channel.postMessage(message);channel.close()}}catch{}try{localStorage.setItem(SIGNAL_KEY,JSON.stringify(message))}catch{}
      break;
    }
    const skipped=rows.length-added;rows=[];
    $('reviewSection').hidden=true;$('doneTitle').textContent=copy.doneTitle(added);$('doneText').textContent=copy.doneText($('entryDate').value,skipped);$('doneDash').href=`./?view=admin&date=${encodeURIComponent($('entryDate').value)}`;$('doneSection').hidden=false;$('doneSection').scrollIntoView({behavior:'smooth',block:'center'});
  }catch(error){showError('saveError',String(error?.name==='AbortError'?copy.saveFailed:error?.message||copy.saveFailed));renderReview()}
}

/* ---------- التهيئة ---------- */
function updateDateButtons(){$('todayBtn').classList.toggle('active',$('entryDate').value===riyadhDate());$('tomorrowBtn').classList.toggle('active',$('entryDate').value===riyadhDate(1))}
function applyLanguage(){
  document.documentElement.lang=lang;document.documentElement.dir=lang==='en'?'ltr':'rtl';document.title=`${copy.title} | ${L('أفضل عناية','Best Care')}`;
  const set=(id,text)=>{$(id).textContent=text};
  set('pageKicker',copy.kicker);set('pageTitle',copy.title);set('pageSubtitle',copy.subtitle);set('entryLink',copy.entry);set('adminLink',copy.admin);set('contextKicker',copy.step1);set('contextTitle',copy.context);set('todayBtn',copy.today);set('tomorrowBtn',copy.tomorrow);set('dateLabel',copy.date);set('clinicLabel',copy.clinic);
  set('pickKicker',copy.step2);set('pickTitle',copy.pickTitle);set('pickHelp',copy.pickHelp);set('pickLabel',copy.pickLabel);set('pickHint',copy.pickHint);set('reviewKicker',copy.step3);set('reviewTitle',copy.reviewTitle);set('rescanBtn',copy.rescan);set('doneDash',copy.doneDash);set('doneAgain',copy.doneAgain);
}
async function ensureSession(){
  const {response,data}=await request(API.auth);
  if(!response.ok||!data.authenticated||data.user?.role!=='admin'){location.replace('./?view=admin');throw new Error(copy.session)}
}
async function loadClinics(){
  const {response,data}=await request(API.clinics);if(!response.ok)throw new Error(data.error||copy.loadFailed);
  clinics=(Array.isArray(data.clinics)?data.clinics:[]).filter(item=>item?.active);if(!clinics.length)clinics=[{id:'clinic-1',name:'العيادة 1',doctorName:'',roomNumber:'1',active:true}];
  $('entryClinic').innerHTML=clinics.map(item=>`<option value="${escapeHtml(item.id)}">${escapeHtml(`${item.name||`${L('العيادة','Clinic')} ${item.roomNumber||''}`}${item.doctorName?` · ${L('د.','Dr.')} ${item.doctorName}`:''}`)}</option>`).join('');
  const requested=params.get('clinic');$('entryClinic').value=clinics.some(item=>item.id===requested)?requested:clinics[0].id;
}
async function loadDirectory(){
  const {response,data}=await request(`${API.patients}?clinic=all`,{},45000);if(!response.ok)throw new Error(data.error||copy.loadFailed);
  directory=buildDirectoryIndex(data.records||{});return Object.keys(data.records||{}).length;
}
function bind(){
  const pick=file=>{if(file&&/^image\//.test(file.type||'image/'))(ai.enabled&&ai.on?scanAi:scan)(file)};
  $('aiToggle')?.addEventListener('click',()=>{ai.on=!ai.on;try{localStorage.setItem(AI_KEY,ai.on?'on':'off')}catch{}updateAiUi()});
  $('scanFile').addEventListener('change',event=>pick(event.target.files?.[0]));
  document.addEventListener('paste',event=>{const item=[...(event.clipboardData?.items||[])].find(entry=>entry.type.startsWith('image/'));if(item)pick(item.getAsFile())});
  const drop=$('pickButton');['dragenter','dragover'].forEach(type=>drop.addEventListener(type,event=>{event.preventDefault();drop.classList.add('over')}));['dragleave','drop'].forEach(type=>drop.addEventListener(type,event=>{event.preventDefault();drop.classList.remove('over')}));
  drop.addEventListener('drop',event=>pick(event.dataTransfer?.files?.[0]));
  $('todayBtn').addEventListener('click',()=>{$('entryDate').value=riyadhDate();dateChanged()});$('tomorrowBtn').addEventListener('click',()=>{$('entryDate').value=riyadhDate(1);dateChanged()});
  $('entryDate').addEventListener('change',()=>{if(!validDate($('entryDate').value))$('entryDate').value=riyadhDate();dateChanged()});$('entryClinic').addEventListener('change',dateChanged);
  $('reviewList').addEventListener('click',onReviewClick);$('reviewList').addEventListener('change',onReviewChange);$('saveBtn').addEventListener('click',save);
  const again=()=>{$('reviewSection').hidden=true;$('doneSection').hidden=true;rows=[];$('scanFile').click()};$('rescanBtn').addEventListener('click',again);$('doneAgain').addEventListener('click',again);
  window.addEventListener('pagehide',()=>{pool?.terminate();nameWorker?.terminate()});
}
async function dateChanged(){updateDateButtons();if(rows.length){await refreshExisting();renderReview(undefined,'')}}
async function init(){
  applyLanguage();$('entryDate').value=validDate(params.get('date'))?params.get('date'):riyadhDate();updateDateButtons();
  try{await ensureSession();await loadClinics();bind();const count=await loadDirectory();setSync('ready',copy.directory(count));ensurePool().catch(()=>{});loadAi()}
  catch(error){setSync('error',String(error?.message||copy.loadFailed))}
}
init();
