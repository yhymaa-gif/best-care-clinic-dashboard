import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
const read=name=>readFile(new URL(`../${name}`,import.meta.url),'utf8');

test('أيقونات المريض: الموعد العاجل يعمل من الإدارة والطبيب، وشاشة العيادة تفتح في نفس التبويب',async()=>{
  const [dashboard,ui]=await Promise.all([read('dashboard.js'),read('ui-v2.js')]);
  assert.match(dashboard,/requestUrgent\(id,button\)\{return requestEarliestAppointment\(id,button\)\}/);
  assert.match(ui,/urgent:\(event,target\)=>\{B\.requestUrgent\(p\.id,target\)\}/);
  assert.match(ui,/if\(!w\)go\(`\.\/waiting-display\.html\?clinic=\$\{clinic\}`\)/);
});

test('التنقل بين المهام للإدارة ونبض العيادات صفحة مستقلة لا تستدعي الخادم خارجها',async()=>{
  const [ui,counter,css]=await Promise.all([read('ui-v2.js'),read('admin-counter.js'),read('ui-v2.css')]);
  for(const id of ['v2NurseLink','v2DisplayLink','v2PulseLink'])assert.match(ui,new RegExp(id));
  assert.match(ui,/pulse=1/);
  assert.match(counter,/const PULSE_PAGE=new URLSearchParams\(location\.search\)\.get\('pulse'\)==='1'/);
  assert.match(counter,/return PULSE_PAGE&&body\.contains\('role-admin'\)/);
  assert.match(css,/body\.ui-v2:not\(\.v2-pulse-page\) #adminCounter\{display:none!important\}/);
});

test('اختيار يوم العرض في الاستقبال والممرضة، وزر العودة من التمريض',async()=>{
  const [ui,templates,nurse,nurseHtml]=await Promise.all([read('ui-v2.js'),read('ui-v2-templates.js'),read('nurse.js'),read('nurse.html')]);
  assert.match(templates,/id=\\"v2DeskDay\\" class=\\"v2-daynav\\" data-keep=\\"1\\"/);
  assert.match(ui,/getElementById\('v2DeskDay'\)/);
  assert.match(ui,/B\.setDate\(value\)/);
  assert.match(nurseHtml,/id="nurseBackBtn"/);assert.match(nurseHtml,/id="nurseDate" type="date"/);
  assert.match(nurse,/\/api\/state\?date=\$\{day\}/);
});

test('ملف الممرضة يُطابق الخادم: أرقام عربية ← لاتينية والأصفار البادئة لا تُحذف',async()=>{
  const nurse=await read('nurse.js');
  const start=nurse.indexOf('const normalizeFile'),end=nurse.indexOf('const zeroFile');
  const normalizeFile=new Function(`${nurse.slice(start,end)};return normalizeFile`)();
  const {normalizePatientFile}=await import('../netlify/functions/lib/patient-identity.mjs');
  for(const value of ['090003','90003','٩٠٠١٠','000','0',' 12 345 ','۱۲۳','12.0'])assert.equal(normalizeFile(value),normalizePatientFile(value),value);
});

test('قائمة المرضى: لون حسب الحالة وصف مضغوط على الجوال',async()=>{
  const [ui,templates,css]=await Promise.all([read('ui-v2.js'),read('ui-v2-templates.js'),read('ui-v2.css')]);
  assert.match(templates,/class=\\"v2-pt\\" data-st=\\"\{\{p\.st\}\}\\"/);
  assert.match(ui,/st:isCancelled\?'cancel':isDone\?'done'/);
  for(const st of ['waiting','late','live','active','done','cancel'])assert.match(css,new RegExp(`\\.v2-pt\\[data-st="${st}"\\]`));
  assert.match(css,/grid-template-areas:"n name time act" "svc svc svc svc"/);
});

test('الخادم يمنع إرسال أو اعتماد أو توقيع خطة فيها بنود محتملة، وتأكيدها يغيّر البصمة',async()=>{
  const [plan,consent]=await Promise.all([read('netlify/functions/treatment-plan.mjs'),read('netlify/functions/treatment-plan-consent.mjs')]);
  assert.match(plan,/code: 'PENDING_ITEMS'/);assert.match(consent,/code: 'PENDING_ITEMS'/);
  const {__test}=await import('../netlify/functions/lib/quick-plan-cost-bridge.mjs');
  const base={phases:[{items:[{code:'bone-graft',teeth:['46'],qty:1,pendingConfirmation:true}]}],clinical:{notes:''}};
  const confirmed=structuredClone(base);delete confirmed.phases[0].items[0].pendingConfirmation;
  assert.notEqual(__test.phaseSyncHash(base),__test.phaseSyncHash(confirmed));
  const legacy={phases:[{items:[{code:'scaling',teeth:[],qty:1}]}],clinical:{notes:''}};
  assert.equal(__test.phaseSyncHash(legacy),__test.phaseSyncHash(structuredClone(legacy)));
});

test('إضافة مستخدم باسم قائم تُرفض 409 ولا تكتب فوقه، والعيادة تُكمَّل للأدوار السريرية',async()=>{
  const [auth,dashboard]=await Promise.all([read('netlify/functions/auth.mjs'),read('dashboard.js')]);
  assert.match(auth,/اسم المستخدم مستخدم لحساب قائم/);
  assert.match(dashboard,/clinicId:\$\('newClinicId'\)\.value\.trim\(\)\|\|\(\$\('newRole'\)\.value==='clinic'\?ACTIVE_CLINIC_ID:''\)/);
});

test('الملحق يحمل فقط ما هو خارج الخطة المعتمدة، والدفع الصفري يُحترم بعد التعديل',async()=>{
  const [plan,ui]=await Promise.all([read('treatment-plan.js'),read('ui-v2.js')]);
  assert.match(plan,/if\(item\?\.priceSource==='plan'\)return true;/);
  assert.match(plan,/applyPaymentSourceToNewPlan\(previous\);/);
  assert.match(ui,/touched=ui\.paidTouched\.has\(p\.id\)/);
  assert.doesNotMatch(ui,/يُخصم من زيارته القادمة/);
});

test('أسنان الخطة تُحفظ في بند حالة المعمل، والأسماء المركبة تبقى كلمتين على شاشة الانتظار',async()=>{
  const [lab,dashboard]=await Promise.all([read('lab.js'),read('dashboard.js')]);
  assert.match(lab,/\.\.\.\(planTeeth\.length\?\{teeth:planTeeth\}:\{\}\)/);
  const line=dashboard.split('\n').find(l=>l.startsWith('const firstName='));
  const firstName=new Function(`${line};return firstName`)();
  assert.equal(firstName('عبد الله محمد'),'عبد الله');assert.equal(firstName('سارة علي'),'سارة');assert.equal(firstName(''),'مريض');
});

test('اتجاه القوالب يتبع اللغة: لا dir="rtl" ثابت إلا في صفحة الممرضة العربية',async()=>{
  const src=await read('ui-v2-templates.js');
  const T=JSON.parse(src.slice(src.indexOf('(')+1,src.lastIndexOf(')')));
  for(const key of ['main','reception','display','users','lab','entry','login'])assert.ok(T[key].startsWith('<div dir="{{dir}}"'),key);
});

test('عامل الخدمة يخزّن كل صفحة بمسارها: صفحة الممرضة وشاشة العيادة لا تحلّان محل الرئيسية',async()=>{
  const sw=await read('service-worker.js');
  const start=sw.indexOf('function shellPageFor('),end=sw.indexOf("self.addEventListener('fetch'",start);
  const pick=new Function('url',`${sw.slice(start,end)};return shellPageFor(url.pathname)`);
  const at=path=>pick(new URL(path,'https://x.test'));
  assert.equal(at('/nurse.html?clinic=clinic-1'),'./nurse.html');
  assert.equal(at('/waiting-display.html'),'./waiting-display.html');
  assert.equal(at('/quick-plan'),'./quick-plan.html');
  assert.equal(at('/treatment-plan.html'),'./treatment-plan.html');
  assert.equal(at('/'),'./index.html');
  assert.equal(at('/index.html?view=admin'),'./index.html');
});

test('شاشة العيادة فيها زر عودة للداشبورد',async()=>{
  const [html,js]=await Promise.all([read('waiting-display.html'),read('waiting-display.js')]);
  assert.match(html,/id="wdBackBtn"/);assert.match(js,/view: 'admin'/);
});

test('خيار عرض الكمبيوتر / عرض الجوال في شريط المهام',async()=>{
  const [ui,css]=await Promise.all([read('ui-v2.js'),read('ui-v2.css')]);
  assert.match(ui,/id='v2ViewModeBtn'|viewBtn\.id='v2ViewModeBtn'/);
  assert.match(ui,/'width=1100'/);assert.match(ui,/B\.setViewMode/);
  assert.match(css,/body\.ui-v2\.v2-mobile-view \.app\{max-width:430px!important/);
  assert.match(css,/body\.ui-v2\.v2-mobile-view \.v2-root \.v2g-row\{grid-template-columns:20px/);
});

test('حساب الاستقبال يفتح شاشة الاستقبال لعيادته فقط ويسجّل الدفع، والخادم يسمح بذلك لوظيفة الاستقبال وحدها',async()=>{
  const [dashboard,state]=await Promise.all([read('dashboard.js'),read('netlify/functions/state.mjs')]);
  assert.match(dashboard,/const receptionDesk=authUser\?\.role==='clinic'&&authUser\?\.jobTitle==='reception'&&VIEW_MODE==='admin'&&new URLSearchParams\(location\.search\)\.get\('desk'\)==='reception'&&ACTIVE_CLINIC_ID===assignedClinic;/);
  assert.match(dashboard,/if\(VIEW_MODE==='admin'&&authUser\?\.role==='admin'\)\{startAdminPulse\(\);/);
  assert.match(state,/const receptionDesk=auth\.user\?\.jobTitle==='reception';/);
  assert.match(state,/if\(!receptionDesk\)\{patient\.paymentAcknowledgedAt=Number\(previous\?\.paymentAcknowledgedAt\|\|0\)/);
  assert.match(state,/\['patient_accepted','approved','approved_signed','cancelled'\]\.includes\(patient\.treatmentPlanStatus\)/);
});

test('صفحة الممرضة بلغتين واتجاهها يتبع اللغة',async()=>{
  const [nurse,html,src]=await Promise.all([read('nurse.js'),read('nurse.html'),read('ui-v2-templates.js')]);
  const T=JSON.parse(src.slice(src.indexOf('(')+1,src.lastIndexOf(')')));
  assert.ok(T.nurse.startsWith('<div dir="{{dir}}"'));
  assert.doesNotMatch(T.nurse,/الممرضة — الخطط السريعة|الممرضة لا ترى المبالغ/);
  assert.match(nurse,/query\.get\('lang'\) === 'en'/);assert.match(html,/id="nurseLangBtn"/);
  const literal=nurse.split('\n').filter(line=>/[\u0621-\u064A]/.test(line)&&!/T\(|setText\(|'العربية'|\/\/|\/\*/.test(line));
  assert.deepEqual(literal,[]);
});

test('زر «تحديث الآن»: عامل الخدمة لا يمسك طلبات الخادم، والزر يعيد التحميل مضمونًا',async()=>{
  const [sw,dashboard]=await Promise.all([read('service-worker.js'),read('dashboard.js')]);
  assert.doesNotMatch(sw,/startsWith\('\/api\/'\)\)\{\s*event\.respondWith/);
  assert.match(sw,/url\.pathname\.startsWith\('\/api\/'\)\)return;/);
  assert.match(sw,/if\(event\.data\?\.type==='SKIP_WAITING'\)self\.skipWaiting\(\);/);
  const click=dashboard.slice(dashboard.indexOf("$('pwaUpdateBtn').addEventListener('click'"),dashboard.indexOf("$('authRequestBtn')"));
  assert.match(click,/postMessage\(\{type:'SKIP_WAITING'\}\)/);
  assert.match(click,/setTimeout\(\(\)=>location\.reload\(\),worker\?4000:300\)/);
  assert.match(click,/sessionStorage\.setItem\('bestcare_pwa_update','1'\)/);
  assert.match(dashboard,/pending=sessionStorage\.getItem\('bestcare_pwa_update'\)==='1'/);
});

test('مؤقتات الإجراءات في شاشة العيادة: 15 ث و60 ث و3 د تعمل وتتجدد تلقائيًا بلا ضغط، محلية بلا خادم',async()=>{
  const [html,js,sw]=await Promise.all([read('waiting-display.html'),read('waiting-display-timer.js'),read('service-worker.js')]);
  assert.match(html,/id="wdTimer"/);assert.match(html,/waiting-display-timer\.js/);
  assert.match(js,/const PERIODS = \[60, 15\];/);   // طلب المالك 2026-12-27: دقيقة و15 ثانية فقط، بجانب الصلاة
  assert.match(js,/prayer\.before\(box\); box\.classList\.add\('is-placed', 'is-inline'\)/);
  assert.match(js,/const elapsed = \(now \/ 1000\) % d\.period/);
  assert.doesNotMatch(js,/addEventListener\('click'/);
  assert.doesNotMatch(js,/fetch\(|localStorage|sessionStorage/);
  assert.match(sw,/'\.\/waiting-display-timer\.js'/);
});

test('شاشة الانتظار: خلفية بيضاء متدرجة، بطاقات ملوّنة حسب الحالة، وساعة كبيرة تتغير ألوانها مع المواعيد',async()=>{
  const [src,js]=await Promise.all([read('ui-v2-templates.js'),read('waiting-display.js')]);
  const T=JSON.parse(src.slice(src.indexOf('(')+1,src.lastIndexOf(')')));
  assert.match(T.display,/linear-gradient\(180deg, #ffffff 0%/);
  assert.match(T.display,/class="wd-clock \{\{clockCls\}\}"/);assert.match(T.display,/font-size: 80px/);
  assert.match(T.display,/background: \{\{q\.bg\}\}/);
  assert.match(js,/const clockState = \(\) =>/);
  assert.match(js,/cls: 'is-late'/);assert.match(js,/'is-due' : 'is-soon'/);
});

test('شاشة الانتظار تعرض كل تنبيهات المرضى: المتأخرون والمواعيد القريبة وتجاوز الزيارة، بالتناوب على الساعة',async()=>{
  const js=await read('waiting-display.js');
  assert.match(js,/const k = Math\.floor\(nowMs \/ 4000\) % alerts\.length/);
  assert.match(js,/\(\$\{k \+ 1\}\/\$\{alerts\.length\}\)/);
  assert.match(js,/if \(soonIds\.has\(item\)\)/);
  assert.match(js,/زيارة \$\{active\.first\} تجاوزت الوقت المتوقع/);
});

test('رابط «صفحة الإدارة» من الاستقبال أو النبض يفتح الإدارة لا الاستقبال',async()=>{
  const dashboard=await read('dashboard.js');
  const body=dashboard.slice(dashboard.indexOf('function viewUrl('),dashboard.indexOf('function applyViewMode'));
  const viewUrl=new Function('location','selectedDate','today',`${body};return viewUrl`)({pathname:'/index.html',search:'?view=admin&desk=reception&clinic=clinic-3&pulse=1'},'2026-12-09',()=>'2026-12-12');
  const url=viewUrl('admin','clinic-3');
  assert.doesNotMatch(url,/desk=|pulse=/);assert.match(url,/view=admin/);
});

test('شاشة العيادة: الصلاة القادمة بعدّاد وتنبيه عند حلولها، وزر الشاشة الكاملة بجهة العنوان',async()=>{
  const [src,js]=await Promise.all([read('ui-v2-templates.js'),read('waiting-display.js')]);
  const T=JSON.parse(src.slice(src.indexOf('(')+1,src.lastIndexOf(')')));
  assert.match(T.display,/\{\{dateLine\}\}<\/span><div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-top: 8px"><button type="button" class="tb"/);
  assert.match(T.display,/class="wd-prayer \{\{prayerCls\}\}"/);assert.match(T.display,/<sc-if value="\{\{ prayerNow \}\}"/);
  assert.match(js,/const prayerState = \(\) =>/);
  globalThis.window={};await import('../prayer-times.js');const P=globalThis.window.BestCarePrayer;
  const t=P.times(new Date(2026,11,12));const hm=d=>d.getHours()*60+d.getMinutes();
  assert.ok(hm(t.fajr)<hm(t.sunrise)&&hm(t.sunrise)<hm(t.dhuhr)&&hm(t.dhuhr)<hm(t.asr)&&hm(t.asr)<hm(t.maghrib)&&hm(t.maghrib)<hm(t.isha));
  assert.equal(hm(t.isha)-hm(t.maghrib),90);
  const at=new Date(t.asr.getTime()+10000),st=P.status(at,45);
  assert.equal(st.current.key,'asr');assert.equal(st.next.key,'maghrib');
  assert.equal(P.status(new Date(t.asr.getTime()+60000),45).current,null);
  const fri=P.status(new Date(2026,11,11,8,0),45);assert.equal(fri.next.key,'jumuah');
});

test('الإدارة: «صفحة الطبيب» تفتح شاشة طبيب العيادة الحالية مباشرة',async()=>{
  const js=await read('dashboard.js');
  assert.match(js,/if\(authUser\?\.role==='admin'\)\{event\.preventDefault\(\);location\.href=viewUrl\('clinic'\);return\}/);
});

test('جولة التحسين: رمز الدخول بالبريد فقط، شريط الانقطاع، تعديل أوقات الصلاة، شارة صلاة متحركة، ورقم النسخة',async()=>{
  const [dash,ui,wd,src,css,pt]=await Promise.all([read('dashboard.js'),read('ui-v2.js'),read('waiting-display.js'),read('ui-v2-templates.js'),read('waiting-display.css'),read('prayer-times.js')]);
  const T=JSON.parse(src.slice(src.indexOf('(')+1,src.lastIndexOf(')')));
  assert.match(dash,/body=\{username:String\(username\|\|''\)\.trim\(\),method:'email',email:value\}/);
  assert.match(ui,/modes:\[\], \/\* الدخول برمز التحقق أُلغي/);assert.doesNotMatch(ui,/رمز تحقق للجوال/);
  assert.match(T.display,/<sc-if value="\{\{ lostLink \}\}"/);assert.match(wd,/lostLink: Boolean\(stale\)/);
  assert.match(wd,/if \(\+\+beat % 30 === 0\) channel\?\.postMessage\(\{ type: 'hello'/);
  assert.match(T.display,/<button type="button" class="wd-prayer \{\{prayerCls\}\}" onClick="\{\{ adjustPrayer \}\}"/);
  assert.match(wd,/P\.status\(d, 45, prayerAdjust\)/);assert.match(wd,/prayerCls: st\.current \? 'is-now'/);
  assert.match(css,/@keyframes wdPrayerNow/);assert.match(css,/prefers-reduced-motion/);
  assert.match(ui,/el\.id='v2Version'/);
  globalThis.window={};await import('../prayer-times.js?adj');const P=globalThis.window.BestCarePrayer;
  const base=P.times(new Date(2026,11,12)).asr;
  assert.equal(P.status(new Date(base.getTime()+10000),45,{asr:2}).current,null);
  assert.equal(P.status(new Date(base.getTime()+120000+10000),45,{asr:2}).current.key,'asr');
  assert.match(pt,/Math\.max\(-30, Math\.min\(30/);
});

test('شاشة العيادة: زر «نصف الشاشة» للتفعيل والإلغاء يصغّر التخطيط ليتسع بلا تمرير',async()=>{
  const [html,js,css]=await Promise.all([read('waiting-display.html'),read('waiting-display.js'),read('waiting-display.css')]);
  assert.match(html,/id="wdHalfBtn"[^>]*aria-pressed="false"/);
  assert.match(js,/halfBtn\?\.addEventListener\('click', \(\) => \{ half = !half;/);
  assert.match(js,/Math\.min\(innerWidth \/ 1280,/);assert.match(js,/get\('layout'\) === 'half'/);
  assert.match(css,/body\.wd-half \.v2-root>div\{zoom:var\(--wd-zoom,1\)!important;width:1280px/);
});

test('شاشة العيادة: خلفية داكنة بزر تفعيل وإلغاء وألوان حالات متوهجة',async()=>{
  const [html,js,css]=await Promise.all([read('waiting-display.html'),read('waiting-display.js'),read('waiting-display.css')]);
  assert.match(html,/id="wdThemeBtn"[^>]*aria-pressed="true"/);assert.match(js,/let dark = true; try \{ dark = localStorage\.getItem\(THEME_KEY\) !== 'light'; \}/);
  assert.match(js,/const themed = \(\) => dark \? darkify\(values\(\)\) : values\(\);/);
  assert.match(js,/themeBtn\?\.addEventListener\('click', \(\) => \{ dark = !dark;/);
  assert.match(css,/body\.wd-dark \.v2-root \[style\*="background: #e3f6ec"\]/);assert.match(css,/@keyframes wdGlowG/);
});

test('مكتمل: طلب المعمل السريع يظهر للإجراءات المعملية ويعبّئ نموذج المعمل دون حفظ تلقائي',async()=>{
  const [dash,ui,src]=await Promise.all([read('dashboard.js'),read('ui-v2.js'),read('ui-v2-templates.js')]);
  const T=JSON.parse(src.slice(src.indexOf('(')+1,src.lastIndexOf(')')));
  assert.match(T.done,/<div id="v2DoneLab" data-keep="1"><\/div>/);
  assert.match(ui,/const items=current\?todayItems\(\)\.filter\(item=>B\.requiresLab&&B\.requiresLab\(item\)\):\[\];/);
  assert.match(ui,/B\.prefillCompletion\(patientId,items\.filter\(item=>item\.code\),lab,\{complete:true\}\)/);
  assert.match(dash,/applyLabPrefill\(patient\.id\);\n[^\n]*\n  renderLabWorkChips\(\);\n  openModal\('labCaseModal'\);/);
  assert.match(dash,/const fill=pendingLabPrefill;pendingLabPrefill=null;if\(!fill\|\|fill\.patientId!==String\(patientId\)\)return;/);
  assert.doesNotMatch(dash.slice(dash.indexOf('function applyLabPrefill'),dash.indexOf('function renderLabTeethLine')),/saveLabCase\(|createLabCase\(/);
});

test('مراجعة الخطة السريعة: أقسام قابلة للطي، ملاحظة طبية مختصرة تبدأ بصيغة الكشف وتحمل أرقام الأسنان، وصورة مشاركة واتساب محلية',async()=>{
  const [html,js,img,sw]=await Promise.all([read('quick-plan-review.html'),read('quick-plan-review.js'),read('quick-plan-share-image.js'),read('service-worker.js')]);
  assert.match(html,/<details class="original-entry review-fold">/);assert.match(html,/<details class="clinical-fields review-fold">/);
  assert.match(html,/id="shortNote"/);assert.match(html,/id="copyShortNote"/);assert.match(html,/id="shareImage"/);
  assert.match(js,/After clinical examination of the patient and completion of the appropriate diagnostic procedures/);
  assert.match(js,/on \$\{teeth\.length>1\?'teeth':'tooth'\} \$\{listJoin\(teeth\)\}/);
  assert.match(js,/بعد الكشف السريري على المريض وإجراء الفحوصات التشخيصية الطبية المعتبرة/);assert.match(js,/teeth\.length>1\?'للأسنان':'للسن'/);
  assert.match(img,/navigator\.canShare\?\.\(\{ files: \[file\] \}\)/);assert.doesNotMatch(img,/fetch\(|price|phone|mrn/i);
  assert.match(sw,/'\.\/quick-plan-share-image\.js'/);
});

test('الاستقبال: زر «مريض جديد» للإضافة السريعة — الاسم والوقت فقط إلزاميان',async()=>{
  const [dash,ui,css]=await Promise.all([read('dashboard.js'),read('ui-v2.js'),read('ui-v2.css')]);
  assert.match(ui,/quick\.id='v2QuickAddBtn'/);assert.match(ui,/B\.quickAddPatient&&B\.quickAddPatient\(\)/);
  assert.match(dash,/const requireComplete=VIEW_MODE==='admin'&&!editingId&&!quickAddMode;/);
  assert.match(dash,/quickAddPatient\(\)\{openQuickAddPatient\(\)\}/);
  assert.match(css,/body\.ui-v2\.desk-reception \.v2-quickadd-btn\{display:inline-flex/);
});

test('المعمل: أنواع إضافية (طقوم، ابتسامة، جسر، واقي ليلي) وأزرار سريعة مرتبة بالأكثر استخدامًا',async()=>{
  const [dash,ui]=await Promise.all([read('dashboard.js'),read('ui-v2.js')]);
  assert.match(dash,/\['جسر','طقم كامل','طقم جزئي','تصميم ابتسامة','واقي ليلي'\]/);
  assert.match(dash,/sort\(\(a,b\)=>b\.n-a\.n\|\|a\.i-b\.i\)/);assert.match(dash,/bumpLabWorkUsage\(\$\('labWorkType'\)\.value\);/);
  assert.match(dash,/\|طقم\|واقي\\s\*ليلي\)\/i\.test\(value\)/);
  assert.match(ui,/chip\('data-work',w\.value,w\.label,labUi\.work===w\.value\)/);
});

test('المعمل: الطبيب يحدد تذكير المتابعة، ويُحفظ في الخادم، ويظهر للممرضة في شاشة الخطة السريعة',async()=>{
  const [server,dash,fu,html,sw]=await Promise.all([read('netlify/functions/lab-cases.mjs'),read('dashboard.js'),read('lab-followups.js'),read('quick-plan.html'),read('service-worker.js')]);
  assert.match(server,/followUpAt: cleanTime\(value\?\.followUpAt \?\? fallback\.followUpAt\)/);
  assert.match(server,/followUpDoneAt: cleanTime\(value\?\.followUpDoneAt \?\? fallback\.followUpDoneAt\)/);
  assert.match(server,/n > 0 && n < Date\.now\(\) \+ 400 \* 86400000 \? n : 0/);
  assert.match(dash,/\.\.\.\(followUpAt\?\{followUpAt\}:\{\}\)/);assert.match(dash,/\[\[0,en\?'No reminder':'بدون'\],\[3,/);
  assert.match(fu,/!\(Number\(item\.followUpDoneAt\) >= Number\(item\.followUpAt\)\)/);
  assert.match(fu,/body: JSON\.stringify\(\{ clinicId, id: button\.dataset\.fuDone, followUpDoneAt: Date\.now\(\) \}\)/);
  assert.doesNotMatch(fu,/setInterval/);
  assert.match(html,/lab-followups\.js/);assert.match(sw,/'\.\/lab-followups\.js'/);
});

test('الخطة السريعة: زر مشاركة صورة مسودة الخطة بالواتساب بجانب الإدخال النصي',async()=>{
  const [src,js]=await Promise.all([read('ui-v2-templates.js'),read('ui-v2-quickplan.js')]);
  const T=JSON.parse(src.slice(src.indexOf('(')+1,src.lastIndexOf(')')));
  assert.match(T.quickplan,/<span id="qpShareSlot" data-keep="1"/);
  assert.match(js,/const \{sharePlanImage\}=await import\('\.\/quick-plan-share-image\.js'\)/);
  assert.match(js,/label:`\$\{r\.proc\} × \$\{r\.count\}/);assert.match(js,/draft:true\}/);
});

test('اكتمال العلاج (قرار المالك 2026-12-12): لا زر «اختيار المنجز» في نافذة الخيارات؛ شاشة المنجز بعد اختيار الإجراء',async()=>{
  const dash=await read('dashboard.js');
  assert.doesNotMatch(dash,/ensureDoneChartButton|doneChartBtn/);
  assert.match(dash,/function finishPatient\(id\)\{\n  const p=patientById\(id\);if\(!p\)return;\n  pendingCompletionId=String\(id\);\n[^\n]*\n  pendingDoneRecord=null;completionDoctorRequest=null;hideDoneAsk\(\);/);
  assert.match(dash,/window\.BestCareDone\(id,\{mode,choice,choiceLabel:completionChoiceLabel\(choice\)\}\)/);
});

test('مكتمل: «النافذة الكاملة» لا تُضيّع ما حُدد في رسم الأسنان، ويعود كما هو عند الرجوع للمخطط',async()=>{
  const ui=await read('ui-v2.js');
  assert.match(ui,/openText:\(\)=>\{if\(!current\)return;keepDone\(\);if\(doc\.getElementById\('paymentModal'\)\?\.classList\.contains\('open'\)\)\{close\(\);if\(B\.fullCompletionEditor\)B\.fullCompletionEditor\(\);return\}if\(todayItems\(\)\.length\)\{send\(\);return\}/);
  assert.match(ui,/kept&&kept\.patientId===patientId&&Date\.now\(\)-kept\.at<60\*60\*1000/);
});

test('مكتمل: لا تظهر تبويبات «الممرضة/الطبيب» في شاشة المنجز وأمر الدفع',async()=>{
  const [src,css]=await Promise.all([read('ui-v2-templates.js'),read('ui-v2.css')]);
  const T=JSON.parse(src.slice(src.indexOf('(')+1,src.lastIndexOf(')')));
  assert.match(T.done,/<div class="v2-done-modes"/);assert.doesNotMatch(T.quickplan,/v2-done-modes/);
  assert.match(css,/#v2Done \.v2-done-modes\{display:none!important\}/);
});

test('مكتمل: عند غياب الخطة المسعّرة تُعرض آخر خطة سريعة للمريض (برقم الملف) لتظهر الأسنان المخططة تلقائيًا',async()=>{
  const [dash,ui]=await Promise.all([read('dashboard.js'),read('ui-v2.js')]);
  // donefix: خطط هذا الملف فقط (?mrn=) بالتوازي مع الطلبات الأخرى، ثم الخطة المسعّرة المرتبطة إن لم يجدها السجل
  assert.match(dash,/request\(`\/api\/quick-treatment-plans\?\$\{new URLSearchParams\(\{clinic:ACTIVE_CLINIC_ID,mrn:fileKey\}\)\.toString\(\)\}`,\{\},12000\)/);
  assert.match(dash,/same\(item\.patientMrn\)===fileKey/);
  assert.match(dash,/result\.plan=\{status:String\(plan\.status\|\|''\),planNo:'',source:'quick'/);
  assert.match(ui,/ctx\.plan\.source==='quick'\?L\(/);
});

test('مكتمل: الخطة السريعة تُطابق برقم الملف مطابقة تامة (A90002 و090002 و0 لا تطابق 90002)',async()=>{
  const dash=await read('dashboard.js');
  assert.match(dash,/const same=v=>normalizedPlanFile\(toLatinDigits\(v\)\),fileKey=same\(result\.file\);/);
  const fn=new Function(`${dash.slice(dash.indexOf('function toLatinDigits'),dash.indexOf('\n',dash.indexOf('function toLatinDigits')))}\n${dash.slice(dash.indexOf('function normalizedPlanFile'),dash.indexOf('function isZeroFileNumber'))}\nreturn v=>normalizedPlanFile(toLatinDigits(v));`)();
  const match=(a,b)=>Boolean(fn(a))&&fn(a)===fn(b);
  assert.equal(match('90002','90002'),true);assert.equal(match('٩٠٠٠٢','90002'),true);
  for(const other of ['A90002','090002','0','','00'])assert.equal(match(other,'90002'),false,other);
});

test('شاشة العيادة: لا ترجمة آلية للأسماء، وتتكيف مع حجم النافذة', () => {
  const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
  for (const file of ['index.html', 'waiting-display.html', 'appointment-requests.html', 'appointment-entry.html', 'schedule-scan.html', 'patients-db.html', 'lab.html', 'notifications.html']) assert.match(read(file), /<html lang="ar" dir="rtl" translate="no">/, file);
  assert.match(read('waiting-display.html'), /<meta name="google" content="notranslate">/);
  const fit = read('waiting-display-fit.js');
  assert.match(fit, /root\.style\.zoom = String\(applied\);/); assert.match(fit, /const MIN = 0\.4;/); assert.doesNotMatch(fit, /fetch\(|localStorage/);
  assert.match(read('waiting-display.html'), /waiting-display-fit\.js\?v=20261227-fit/); assert.ok(read('service-worker.js').includes("'./waiting-display-fit.js',"));
});
