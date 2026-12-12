// طلب المالك 2026-12-12: شريط الأسبوع يلوّن الأيام التي فيها مواعيد، وزر لفتح أي تاريخ،
// وإيقاف الاستطلاع بعد انتهاء الجلسة، وعدم إعادة تصحيح مرفوض كل دقيقة، ولوحة أدوات منظمة.
// كل البيانات هنا مصطنعة.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {register} from 'node:module';

const read=name=>readFile(new URL(`../${name}`,import.meta.url),'utf8');

const MOCK=`
const STORES=globalThis.__WEEK_BLOBS||=new Map();
export function getStore(o){const name=typeof o==='string'?o:o.name;if(!STORES.has(name)){const values=new Map();STORES.set(name,{values,
 async list({prefix=''}={}){return{blobs:[...values.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key}))}},
 async get(k){return values.has(k)?structuredClone(values.get(k)):null},
 async setJSON(k,v){values.set(k,structuredClone(v));return{modified:true}}})}return STORES.get(name)}`;
register(`data:text/javascript,${encodeURIComponent(`export async function resolve(s,c,n){if(s==='@netlify/blobs')return{url:${JSON.stringify('data:text/javascript,'+encodeURIComponent(MOCK))},shortCircuit:true};return n(s,c)}`)}`);

test('أيام الشهر: عدد المرضى غير الملغين لكل يوم، وتحقق الشهر والعيادة والصلاحية',async()=>{
  const {getStore}=await import('@netlify/blobs');
  const days=getStore({name:'clinic-dashboard-days'});
  await days.setJSON('clinics/clinic-3/days/2026-12-13',{patients:[{status:'waiting'},{status:'cancel'},{status:'done'}]});
  await days.setJSON('clinics/clinic-3/days/2026-12-14',{patients:[{status:'cancel'}]});
  await days.setJSON('clinics/clinic-3/days/2026-11-30',{patients:[{status:'waiting'}]});
  await days.setJSON('days/2026-12-13',{patients:[{status:'waiting'}]});
  const {monthDays}=await import('../netlify/functions/state.mjs');
  const admin={role:'admin'},other={role:'clinic',clinicId:'clinic-2'};
  const body=async r=>({status:r.status,data:await r.json()});
  const ok=await body(await monthDays(admin,'clinic-3','2026-12'));
  assert.equal(ok.status,200);
  assert.deepEqual(ok.data.days,{'2026-12-13':2});
  assert.deepEqual((await body(await monthDays(admin,'clinic-1','2026-12'))).data.days,{'2026-12-13':1});
  assert.equal((await monthDays(admin,'clinic-3','2026-13')).status,400);
  assert.equal((await monthDays(admin,'clinic-3','2026-12-01')).status,400);
  assert.equal((await monthDays(admin,'clinic-99','2026-12')).status,400);
  assert.equal((await monthDays(other,'clinic-3','2026-12')).status,403);
});

test('شريط الأسبوع يعتمد الأيام التي فيها مواعيد وفيه زر فتح أي تاريخ بلغتين',async()=>{
  const ui=await read('ui-v2.js'),tpl=await read('ui-v2-templates.js');
  assert.match(ui,/const isWorkDay=dt=>countOn\(dt\)>0;/);
  assert.match(ui,/n=countOn\(dt\),w=n>0/);
  assert.doesNotMatch(ui,/w=i<=3/);
  assert.match(ui,/pickDate:\(\)=>pickDateDialog\(snapshot\.date\)/);
  assert.match(ui,/pickDate:T\('فتح تاريخ آخر','Open another date'\)/);
  assert.match(ui,/B\.setDate\(input\.value\)/);
  assert.match(tpl,/v2-pickdate[^>]*onClick=\\"\{\{ pickDate \}\}\\"/);
  assert.match(tpl,/min-height: 44px; padding: 0 12px; border-radius: 999px; border: 1px solid #d5dfda; background: #ffffff; color: #173d30; font-size: 13px; font-weight: 700\\">/);
});

const source=await read('dashboard.js');
const slice=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end));

test('انتهاء الجلسة يوقف الاستطلاع: لا جدولة ولا دورة بعد قفل التطبيق',async()=>{
  assert.match(source,/if\(res\.status===401\)\{lockApp\('انتهت الجلسة\. سجّل الدخول مرة أخرى\.'\);return false\}\n    if\(!res\.ok\)throw new Error\(`HTTP \$\{res\.status\}`\);\n    const data=await res\.json\(\);\n    if\(selectedDate!==dateAtStart\)return false;/);
  const timers=[];
  const c=vm.createContext({authReady:false,sync:{},POLL_MS:60000,runAutomaticSync(){},clearTimeout(){},setTimeout(fn,ms){timers.push(ms);return 1},syncCadence:()=>({workHours:true}),Date,RIYADH_OFFSET_MS:0,navigator:{onLine:true}});
  vm.runInContext(slice('function scheduleAutomaticSync','function syncDelayUntilWorkStart'),c);
  c.scheduleAutomaticSync(30000);
  assert.deepEqual(timers,[]);
  c.authReady=true;c.syncDelayUntilWorkStart=d=>d;c.scheduleAutomaticSync(30000);
  assert.deepEqual(timers,[30000]);
  let pulls=0;
  const r=vm.createContext({authReady:false,sync:{},clearTimeout(){},navigator:{onLine:true},async pullState(){pulls++}});
  vm.runInContext(slice('async function runAutomaticSync','async function checkApplicationUpdate'),r);
  await r.runAutomaticSync();
  assert.equal(pulls,0);
});

test('تصحيح بيانات مريض مرفوض نهائيًا لا يُعاد حتى لو أعيدت إضافته بمعرّف جديد',async()=>{
  const sent=[];
  const c=vm.createContext({
    authUser:{role:'admin'},sync:{directoryCorrections:[],parkedCorrectionsRetried:true},localStorage:{getItem(){return null},setItem(){},removeItem(){}},
    directoryCorrectionStorageKey:'k',lang:'ar',toast(){},VIEW_MODE:'clinic',JSON,Set,Map,Number,String,Date,Array,
    PATIENT_PROFILE_API:'/api/patient-profile',setTimeout(){return 0},clearTimeout(){},
    async request(url,options){sent.push(JSON.parse(options.body).correctionId);return{ok:false,status:409,json:async()=>({error:'conflict'})}}
  });
  vm.runInContext(slice('async function flushPatientDirectoryCorrections','function loadLocal'),c);
  const correction=id=>({id,patientId:'p-test',lookup:{type:'file',value:'90001'},patient:{name:'مريض تجريبي',file:'90001'}});
  c.sync.directoryCorrections=[correction('c1')];
  await c.processPatientDirectoryCorrections();
  assert.deepEqual(sent,['c1']);
  assert.equal(c.sync.directoryCorrections.length,0);
  c.sync.directoryCorrections=[correction('c2')];
  await c.processPatientDirectoryCorrections();
  assert.deepEqual(sent,['c1']);
  assert.equal(c.sync.directoryCorrections.length,0);
  c.sync.directoryCorrections=[{...correction('c3'),patient:{name:'مريض تجريبي',file:'90002'}}];
  await c.processPatientDirectoryCorrections();
  assert.deepEqual(sent,['c1','c3']);
});

test('لوحة الأدوات شبكة منظمة بلا تكرار للساعة والتاريخ وبوضع داكن مقروء',async()=>{
  const css=await read('ui-v2.css');
  assert.match(css,/body\.ui-v2\.v2-tools-open \.app>header\.header\{display:grid!important;grid-template-columns:repeat\(auto-fill,minmax\(168px,1fr\)\)/);
  assert.match(css,/:is\(\.brand,#currentClinicContext,#clock,#dateText\)\{display:none!important\}/);
  assert.match(css,/content:"الأدوات"/);
  assert.match(css,/html\[lang="en"\] body\.ui-v2\.v2-tools-open \.app>header\.header::before\{content:"Tools"\}/);
  assert.match(css,/@media\(max-width:640px\)\{\n  body\.ui-v2\.v2-tools-open \.app>header\.header\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css,/html\[data-theme="dark"\] body\.ui-v2\.v2-tools-open/);
});

test('لا «بانتظار اعتماد الإدارة» في وارد الخطط السريعة ولا صورة المسودة ولا رسالة التكرار',async()=>{
  const [dash,img,qp]=await Promise.all([read('dashboard.js'),read('quick-plan-share-image.js'),read('quick-plan.js')]);
  const copy=dash.slice(dash.indexOf('function adminQuickPlanCopy'),dash.indexOf('function adminQuickPlanRow'));
  assert.doesNotMatch(copy,/بانتظار اعتماد الإدارة|Awaiting administration approval/);
  assert.match(copy,/pending:'جديدة · معتمدة للتسعير'/);assert.match(copy,/pending:'New · approved for pricing'/);
  assert.doesNotMatch(img,/بانتظار اعتماد الإدارة/);
  assert.doesNotMatch(qp,/بانتظار اعتماد الإدارة|awaits administration approval/);
});
