(()=>{
'use strict';
/* ثيم اليوم (طلب د. يحيى 2026-12-31): لكل يوم لون هوية مميز يُطبَّق على ألوان الهوية الخضراء الداكنة فقط (الترويسة، الشرائط، الأزرار الأساسية)،
   وتبقى ألوان الحالات والتنبيهات كما هي. يُعطَّل من «الإعدادات» على هذا الجهاز. الأحد = الأخضر الأصلي بلا أي تبديل. الوضع الداكن بلا تبديل.
   محلي بالكامل: استبدال ألوان في قيم خصائص القالب عند الرسم، وفي قواعد الأنماط مرة واحدة لكل ملف. لا شبكة ولا مؤقت دوري. */
const DAY_THEME_KEY='bestcare_day_theme',BRAND=['#173d30','#176344','#174f3a','#164f3b','#2a9d8f'];
/* درجات خضراء إضافية للهوية نفسها (زر الإحصائيات داخل الترويسة، شريط قراءة الكشف): تأخذ لونًا من ألوان اليوم الخمسة بالترتيب المذكور. */
const ALIAS=[['#24503f',2],['#4b7a68',4],['#22877b',1]];
/* ألوان تُبدَّل داخل قاعدة بعينها فقط، لأن اللون نفسه يُستعمل في مكان آخر كلون حالة (مثل «معتمدة»). */
const SCOPED=[['admin-hub-head','#14583f',0],['admin-hub-head','#24835e',1]];
/* طلب المالك 2026-12-31: كل الأيام بنفسجي، والتعطيل من الإعدادات يعيد الأخضر الأصلي. بقيت الخريطة بالأيام ليسهل تخصيص يوم لاحقًا. */
const DAY_THEMES={
  0:{id:'purple',ar:'بنفسجي',en:'Purple',colors:['#4b3a86','#7a5fd0','#5f47b0','#5f47b0','#9a82e6']},
  1:{id:'purple',ar:'بنفسجي',en:'Purple',colors:['#4b3a86','#7a5fd0','#5f47b0','#5f47b0','#9a82e6']},
  2:{id:'purple',ar:'بنفسجي',en:'Purple',colors:['#4b3a86','#7a5fd0','#5f47b0','#5f47b0','#9a82e6']},
  3:{id:'purple',ar:'بنفسجي',en:'Purple',colors:['#4b3a86','#7a5fd0','#5f47b0','#5f47b0','#9a82e6']},
  4:{id:'purple',ar:'بنفسجي',en:'Purple',colors:['#4b3a86','#7a5fd0','#5f47b0','#5f47b0','#9a82e6']},
  5:{id:'purple',ar:'بنفسجي',en:'Purple',colors:['#4b3a86','#7a5fd0','#5f47b0','#5f47b0','#9a82e6']},
  6:{id:'purple',ar:'بنفسجي',en:'Purple',colors:['#4b3a86','#7a5fd0','#5f47b0','#5f47b0','#9a82e6']}
};
const rgbOf=hex=>`rgb(${parseInt(hex.slice(1,3),16)}, ${parseInt(hex.slice(3,5),16)}, ${parseInt(hex.slice(5,7),16)})`;
const ALL=BRAND.concat(ALIAS.map(pair=>pair[0])),esc=hex=>rgbOf(hex).replace(/[()]/g,'\\$&');
const HEX_RX=new RegExp(ALL.join('|'),'gi'),RGB_RX=new RegExp(ALL.map(esc).join('|'),'g'),SCOPED_RX=new RegExp(SCOPED.map(item=>esc(item[1])).join('|'),'g');
const dayTheme={map:null,rgb:null,rgbScoped:null,id:'',painted:[],sheets:new WeakSet()};
const riyadhWeekday=()=>new Date(Date.now()+3*3600000).getUTCDay();
const dayThemeEnabled=()=>{try{return localStorage.getItem(DAY_THEME_KEY)!=='off'}catch{return true}};
const darkMode=()=>document.documentElement.dataset.theme==='dark';
function paint(value){if(!dayTheme.map||value.indexOf('#')<0)return value;return value.replace(HEX_RX,match=>dayTheme.map[match.toLowerCase()]||match)}
function paintRules(rules){
  for(const rule of rules){
    if(rule.cssRules&&rule.type!==1){try{paintRules(rule.cssRules)}catch{}continue}
    if(!rule.style)continue;
    const text=rule.style.cssText,scoped=SCOPED.some(item=>String(rule.selectorText||'').includes(item[0]));RGB_RX.lastIndex=0;SCOPED_RX.lastIndex=0;
    if(!RGB_RX.test(text)&&!(scoped&&SCOPED_RX.test(text)))continue;
    let next=text.replace(RGB_RX,match=>dayTheme.rgb[match]||match);
    if(scoped)next=next.replace(SCOPED_RX,match=>dayTheme.rgbScoped[match]||match);
    dayTheme.painted.push([rule,text]);rule.style.cssText=next;
  }
}
function paintSheets(){
  if(!dayTheme.map)return;
  for(const sheet of document.styleSheets){if(dayTheme.sheets.has(sheet))continue;let rules;try{rules=sheet.cssRules}catch{continue}if(!rules||!rules.length)continue;dayTheme.sheets.add(sheet);paintRules(rules)}
}
function applyDayTheme(){
  const theme=dayThemeEnabled()&&!darkMode()?DAY_THEMES[riyadhWeekday()]:null,id=theme?theme.id:'';
  if(id!==dayTheme.id){
    dayTheme.painted.forEach(([rule,text])=>{try{rule.style.cssText=text}catch{}});dayTheme.painted=[];dayTheme.sheets=new WeakSet();
    const pairs=theme?BRAND.map((hex,index)=>[hex,theme.colors[index]]).concat(ALIAS.map(([hex,index])=>[hex,theme.colors[index]])):null;
    dayTheme.id=id;dayTheme.map=pairs?Object.fromEntries(pairs):null;dayTheme.rgb=pairs?Object.fromEntries(pairs.map(([from,to])=>[rgbOf(from),rgbOf(to)])):null;
    dayTheme.rgbScoped=theme?Object.fromEntries(SCOPED.map(item=>[rgbOf(item[1]),rgbOf(theme.colors[item[2]])])):null;
    if(id)document.documentElement.dataset.dayTheme=id;else delete document.documentElement.dataset.dayTheme;
    window.dispatchEvent(new CustomEvent('bestcare:render'));
  }
  paintSheets();dayThemeButton();
}
function dayThemeButton(){
  const anchor=document.getElementById('soundAlertsBtn');if(!anchor)return;
  let button=document.getElementById('dayThemeBtn');
  if(!button){button=document.createElement('button');button.id='dayThemeBtn';button.type='button';anchor.insertAdjacentElement('afterend',button);
    button.addEventListener('click',()=>{try{if(dayThemeEnabled())localStorage.setItem(DAY_THEME_KEY,'off');else localStorage.removeItem(DAY_THEME_KEY)}catch{}applyDayTheme()})}
  const en=document.documentElement.lang==='en',on=dayThemeEnabled(),today=DAY_THEMES[riyadhWeekday()];
  button.setAttribute('aria-pressed',String(on));
  button.textContent=on?(en?`🎨 Theme colour: ${today?today.en.toLowerCase():'green'}`:`🎨 لون الواجهة: ${today?today.ar:'أخضر'}`):(en?'🎨 Theme colour: green':'🎨 لون الواجهة: أخضر');
}
window.BestCareDayTheme=Object.freeze({apply:applyDayTheme,paint,themes:DAY_THEMES,brand:BRAND});
applyDayTheme();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',applyDayTheme);
window.addEventListener('load',()=>{applyDayTheme();setTimeout(applyDayTheme,1500);setTimeout(applyDayTheme,4000)});
new MutationObserver(applyDayTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','lang']});
window.addEventListener('bestcare:render',paintSheets);
})();
