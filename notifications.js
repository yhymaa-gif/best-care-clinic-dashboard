/* سجل التنبيهات على هذا الجهاز (طلب د. يحيى 2026-12-27): آخر 24 ساعة، مجمّعة بالفئة وبجداول ملوّنة، والإلغاءات أولًا بجدول أحمر.
   يقرأ من IndexedDB المحلي فقط، ويتحقق من الجلسة قبل العرض. لا يرسل ولا يغيّر شيئًا في الخادم. */
(async()=>{
  const $=id=>document.getElementById(id),G=window.BestCareNotifyGroups;
  let lang='ar';try{lang=localStorage.getItem('bestcare_lang')==='en'?'en':'ar'}catch{}
  document.documentElement.lang=lang;document.documentElement.dir=lang==='en'?'ltr':'rtl';
  const T=(ar,en)=>lang==='en'?en:ar,esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  document.title=T('سجل التنبيهات | أفضل عناية','Notifications log | Best Care');
  $('title').innerHTML=`${esc(T('سجل التنبيهات','Notifications log'))}<small>${esc(T('آخر 24 ساعة على هذا الجهاز','Last 24 hours on this device'))}</small>`;
  $('back').textContent=T('العودة للداشبورد','Back to dashboard');$('clear').textContent=T('مسح السجل','Clear log');$('loading').textContent=T('جارٍ التحميل…','Loading…');
  $('note').textContent=T('السجل محفوظ في هذا الجهاز فقط، ويُحذف تلقائيًا بعد 24 ساعة. أسماء المرضى تظهر فقط إذا كان خيار «إظهار بيانات المريض في التنبيهات» مفعّلًا لهذا الجهاز.','The log is stored on this device only and is removed after 24 hours. Patient names appear only if “show patient details in notifications” is enabled for this device.');
  try{const response=await fetch('/api/auth?action=session',{credentials:'include',cache:'no-store'});if(!response.ok){location.replace('./');return}}catch{$('list').innerHTML=`<p class="empty">${esc(T('تعذر التحقق من تسجيل الدخول. تأكد من الاتصال ثم أعد المحاولة.','Could not verify sign-in. Check the connection and retry.'))}</p>`;return}
  const when=at=>new Intl.DateTimeFormat(lang==='en'?'en-GB':'ar-SA-u-nu-latn-ca-gregory',{hour:'numeric',minute:'2-digit',day:'numeric',month:'short',timeZone:'Asia/Riyadh'}).format(new Date(at));
  /* السطر: «الوقت · الاسم · الإجراء» (الاسم قد يغيب حسب خصوصية الجهاز) */
  const parts=line=>{const bits=String(line||'').split(' · ').map(text=>text.trim()).filter(Boolean),time=/^\d{1,2}:\d{2}$/.test(bits[0]||'')?bits.shift():'';const action=bits.length>1?bits.pop():'';return{time,name:bits.join(' · '),action:action||(!time&&bits.length?'':'')}};
  async function render(){
    const entries=await G.readLog().catch(()=>[]);
    if(!entries.length){$('chips').innerHTML='';$('list').innerHTML=`<p class="empty">${esc(T('لا تنبيهات في آخر 24 ساعة.','No notifications in the last 24 hours.'))}</p>`;return}
    const by=new Map();for(const entry of entries){const key=G.CATEGORIES[entry.category]?entry.category:'update';if(!by.has(key))by.set(key,[]);by.get(key).push(entry)}
    const order=G.ORDER.filter(key=>by.has(key));
    $('chips').innerHTML=order.map(key=>{const meta=G.CATEGORIES[key];return`<span class="chip" style="--c:${meta.color}">${meta.mark} ${esc(T(...meta.label))}<b>${by.get(key).length}</b></span>`}).join('');
    $('list').innerHTML=order.map(key=>{
      const meta=G.CATEGORIES[key],rows=by.get(key);
      return`<section class="${key}" style="--c:${meta.color}"><h2>${meta.mark} ${esc(T(...meta.label))}<b>${rows.length}</b></h2><div class="wrap"><table><thead><tr><th>${esc(T('الموعد','Appt.'))}</th><th>${esc(T('المريض / التفاصيل','Patient / details'))}</th><th>${esc(T('العيادة','Clinic'))}</th><th>${esc(T('وقت التنبيه','Alerted'))}</th></tr></thead><tbody>${rows.map(entry=>{const p=parts(entry.line),detail=[p.name,p.action].filter(Boolean).join(' — ')||entry.title;return`<tr><td class="t">${esc(p.time||'—')}</td><td class="n">${esc(detail)}</td><td>${esc(String(entry.clinicLabel||'').split(' · د.')[0]||'—')}</td><td class="w">${esc(when(entry.at))}</td></tr>`}).join('')}</tbody></table></div></section>`;
    }).join('');
  }
  $('clear').addEventListener('click',async()=>{await G.clearLog();render()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});
  render();
})();
