/* واجهة v2: طبقة عرض فقط تطابق مسودة التصميم. تقرأ من الصفحة ولا تكتب أي بيانات ولا تستدعي الخادم. */
(()=>{
'use strict';
const doc=document,body=doc.body;
if(!body||doc.getElementById('v2Hero'))return;
body.classList.add('ui-v2');
const en=()=>doc.documentElement.lang==='en';
const T=(ar,e)=>en()?e:ar;
const $=id=>doc.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parseIso=v=>{const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||'');return m?new Date(+m[1],+m[2]-1,+m[3]):new Date()};
const DAYS_AR=['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const DAYS_EN=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const SHORT_EN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const MONTHS_AR=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const MONTHS_EN=['January','February','March','April','May','June','July','August','September','October','November','December'];

const hero=doc.createElement('section');
hero.id='v2Hero';hero.className='v2-hero hide-screen';
hero.innerHTML=`
<div class="v2-day">
  <div class="v2-day-top"><span id="v2Clinic" class="v2-day-clinic"></span><span class="v2-clock"><i aria-hidden="true"></i><b id="v2Clock"></b></span></div>
  <h2 id="v2DayName" class="v2-day-name"></h2>
  <div class="v2-day-bottom"><span id="v2DateText"></span><span id="v2TodayTag" class="v2-tag"></span></div>
</div>
<div class="v2-week">
  <div class="v2-week-head"><span id="v2WeekTitle"></span><button id="v2TodayBtn" type="button" class="v2-link"></button></div>
  <div id="v2WeekDays" class="v2-week-days"></div>
</div>
<div class="v2-ring">
  <span class="v2-ring-dial"><svg viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="36" class="v2-ring-track"/><circle id="v2RingArc" cx="42" cy="42" r="36" class="v2-ring-arc" stroke-dasharray="226.2" stroke-dashoffset="226.2"/></svg><b id="v2RingValue">0</b></span>
  <span class="v2-ring-copy"><strong id="v2RingTitle"></strong><small id="v2RingHint"></small></span>
</div>`;
const kpis=doc.createElement('section');
kpis.id='v2Kpis';kpis.className='v2-kpis hide-screen';
const KPI=[
  {key:'waiting',ar:'بانتظار الموعد',en:'Waiting',filter:'waiting',match:['waiting']},
  {key:'arrived',ar:'وصل المريض',en:'Arrived',filter:'arrived',match:['arrived','early_arrival','asks_delay']},
  {key:'active',ar:'قيد العلاج',en:'In treatment',filter:'active',match:['active']},
  {key:'done',ar:'مكتمل',en:'Completed',filter:'done',match:['done']},
  {key:'late',ar:'متأخر',en:'Late',filter:'late',match:['late']},
  {key:'cancel',ar:'ملغي أو غادر',en:'Cancelled / left',filter:'cancel',match:['cancel','left']}
];
kpis.innerHTML=KPI.map(k=>`<button type="button" class="v2-kpi v2-kpi-${k.key}" data-v2-filter="${k.filter}" aria-pressed="false"><span class="v2-kpi-label"><i aria-hidden="true"></i><span data-v2-kpi-label="${k.key}"></span></span><b data-v2-kpi="${k.key}">0</b><span class="v2-kpi-bar"><span data-v2-kpi-bar="${k.key}"></span></span></button>`).join('');

const header=doc.querySelector('.app > header.header');
if(!header)return;
header.before(hero);
header.after(kpis);

const picker=$('datePicker');
function setDate(value){
  if(!picker||picker.value===value)return;
  picker.value=value;
  picker.dispatchEvent(new Event('change',{bubbles:true}));
}
hero.addEventListener('click',event=>{
  const day=event.target.closest('[data-v2-date]');
  if(day){setDate(day.dataset.v2Date);return}
  if(event.target.closest('#v2TodayBtn'))setDate(iso(new Date()));
});
kpis.addEventListener('click',event=>{
  const button=event.target.closest('[data-v2-filter]');
  const select=$('filterStatus');
  if(!button||!select)return;
  const next=select.value===button.dataset.v2Filter?'':button.dataset.v2Filter;
  if(next&&![...select.options].some(option=>option.value===next))return;
  select.value=next;
  select.dispatchEvent(new Event('change',{bubbles:true}));
  select.dispatchEvent(new Event('input',{bubbles:true}));
  paintCounts();
});

function paintDate(){
  const selected=parseIso(picker?.value),todayIso=iso(new Date()),selectedIso=iso(selected);
  $('v2DayName').textContent=(en()?DAYS_EN:DAYS_AR)[selected.getDay()];
  $('v2DateText').textContent=en()?`${selected.getDate()} ${MONTHS_EN[selected.getMonth()]} ${selected.getFullYear()}`:`${selected.getDate()} ${MONTHS_AR[selected.getMonth()]} ${selected.getFullYear()}`;
  const tag=$('v2TodayTag'),isToday=selectedIso===todayIso;
  tag.textContent=isToday?T('اليوم','Today'):(selectedIso<todayIso?T('يوم سابق','Past day'):T('يوم قادم','Upcoming'));
  tag.classList.toggle('is-today',isToday);
  $('v2WeekTitle').textContent=T('هذا الأسبوع','This week');
  const todayBtn=$('v2TodayBtn');
  todayBtn.textContent=T('العودة إلى اليوم','Back to today');todayBtn.hidden=isToday;
  const start=new Date(selected);start.setDate(selected.getDate()-selected.getDay());
  let html='';
  for(let i=0;i<7;i++){
    const d=new Date(start);d.setDate(start.getDate()+i);
    const value=iso(d),cls=['v2-week-day'];
    if(value===selectedIso)cls.push('is-selected');
    if(value===todayIso)cls.push('is-today');
    html+=`<button type="button" class="${cls.join(' ')}" data-v2-date="${value}" aria-pressed="${value===selectedIso}" aria-label="${(en()?DAYS_EN:DAYS_AR)[i]} ${d.getDate()}"><span>${en()?SHORT_EN[i]:DAYS_AR[i]}</span><b>${d.getDate()}</b></button>`;
  }
  $('v2WeekDays').innerHTML=html;
  const context=$('currentClinicContext')?.textContent.trim()||'';
  $('v2Clinic').textContent=context?`${context} · ${T('مرضى اليوم','Today’s patients')}`:T('مرضى اليوم','Today’s patients');
}
function paintClock(){
  const now=new Date();let h=now.getHours();const suffix=h>=12?T('م','PM'):T('ص','AM');h=h%12||12;
  $('v2Clock').textContent=`${h}:${pad(now.getMinutes())} ${suffix}`;
}
function rowStatus(row){
  const m=/row-status-([a-z_]+)/.exec(row.className);return m?m[1]:'';
}
function paintCounts(){
  const rows=[...doc.querySelectorAll('#patientRows tr[class*="row-status-"]')];
  const filterValue=$('filterStatus')?.value||'';
  const searching=Boolean(($('searchInput')?.value||'').trim());
  /* عند تفعيل تصفية أو بحث تعرض القائمة جزءًا فقط؛ لا نعيد حساب المؤشرات من قائمة ناقصة */
  if(!filterValue&&!searching){
    const total=rows.length,counts={};
    rows.forEach(row=>{const s=rowStatus(row);counts[s]=(counts[s]||0)+1});
    KPI.forEach(k=>{
      const n=k.match.reduce((sum,s)=>sum+(counts[s]||0),0);
      kpis.querySelector(`[data-v2-kpi="${k.key}"]`).textContent=n;
      kpis.querySelector(`[data-v2-kpi-bar="${k.key}"]`).style.width=total?`${Math.round(n/total*100)}%`:'0%';
    });
    const done=counts.done||0,pct=total?Math.round(done/total*100):0;
    $('v2RingValue').textContent=total?`${pct}%`:'—';
    $('v2RingArc').style.strokeDashoffset=String(226.2*(1-pct/100));
    $('v2RingTitle').textContent=T('إنجاز اليوم','Today’s progress');
    $('v2RingHint').textContent=total?T(`${done} مكتمل من ${total} موعدًا`,`${done} of ${total} completed`):T('لا مواعيد مسجلة لهذا اليوم','No appointments for this day');
  }
  KPI.forEach(k=>{
    kpis.querySelector(`[data-v2-kpi-label="${k.key}"]`).textContent=en()?k.en:k.ar;
    kpis.querySelector(`.v2-kpi-${k.key}`).setAttribute('aria-pressed',String(filterValue===k.filter));
  });
}
let queued=false;
function schedule(){
  if(queued)return;queued=true;
  requestAnimationFrame(()=>{queued=false;paintDate();paintCounts()});
}
const rowsHost=$('patientRows');
if(rowsHost)new MutationObserver(schedule).observe(rowsHost,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
new MutationObserver(schedule).observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});
const context=$('currentClinicContext');
if(context)new MutationObserver(schedule).observe(context,{childList:true,characterData:true,subtree:true});
picker?.addEventListener('change',schedule);
$('filterStatus')?.addEventListener('change',schedule);
$('searchInput')?.addEventListener('input',schedule);
paintDate();paintCounts();paintClock();
setInterval(()=>{paintClock();if(iso(new Date())!==hero.dataset.day){hero.dataset.day=iso(new Date());paintDate()}},15000);
})();
