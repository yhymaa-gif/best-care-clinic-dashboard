(()=>{
'use strict';
/* ثيم اليوم (طلب د. يحيى 2026-12-31): لكل يوم لون هوية مميز يُطبَّق على ألوان الهوية الخضراء الداكنة فقط (الترويسة، الشرائط، الأزرار الأساسية)،
   وتبقى ألوان الحالات والتنبيهات كما هي. يُعطَّل من «الإعدادات» على هذا الجهاز. الأحد = الأخضر الأصلي بلا أي تبديل. الوضع الداكن بلا تبديل.
   محلي بالكامل: استبدال ألوان في قيم خصائص القالب عند الرسم، وفي قواعد الأنماط مرة واحدة لكل ملف. لا شبكة ولا مؤقت دوري. */
const DAY_THEME_KEY='bestcare_day_theme',BRAND=['#173d30','#176344','#174f3a','#164f3b','#2a9d8f'];
const DAY_THEMES={
  1:{id:'purple',ar:'بنفسجي',en:'Purple',colors:['#4b3a86','#7a5fd0','#5f47b0','#5f47b0','#9a82e6']},
  2:{id:'blue',ar:'أزرق',en:'Blue',colors:['#1f3f73','#2f6fd1','#2757a8','#2757a8','#5c9be8']},
  3:{id:'teal',ar:'تركوازي',en:'Teal',colors:['#0f4a52','#12808c','#116673','#116673','#35aab3']},
  4:{id:'slate',ar:'رمادي أزرق',en:'Slate',colors:['#33414f','#4f6b85','#40566b','#40566b','#7d99b3']},
  5:{id:'slate',ar:'رمادي أزرق',en:'Slate',colors:['#33414f','#4f6b85','#40566b','#40566b','#7d99b3']},
  6:{id:'slate',ar:'رمادي أزرق',en:'Slate',colors:['#33414f','#4f6b85','#40566b','#40566b','#7d99b3']}
};
const rgbOf=hex=>`rgb(${parseInt(hex.slice(1,3),16)}, ${parseInt(hex.slice(3,5),16)}, ${parseInt(hex.slice(5,7),16)})`;
const HEX_RX=new RegExp(BRAND.join('|'),'gi'),RGB_RX=new RegExp(BRAND.map(hex=>rgbOf(hex).replace(/[()]/g,'\\$&')).join('|'),'g');
const dayTheme={map:null,rgb:null,id:'',painted:[],sheets:new WeakSet()};
const riyadhWeekday=()=>new Date(Date.now()+3*3600000).getUTCDay();
const dayThemeEnabled=()=>{try{return localStorage.getItem(DAY_THEME_KEY)!=='off'}catch{return true}};
const darkMode=()=>document.documentElement.dataset.theme==='dark';
function paint(value){if(!dayTheme.map||value.indexOf('#')<0)return value;return value.replace(HEX_RX,match=>dayTheme.map[match.toLowerCase()]||match)}
function paintRules(rules){
  for(const rule of rules){
    if(rule.cssRules&&rule.type!==1){try{paintRules(rule.cssRules)}catch{}continue}
    if(!rule.style)continue;
    const text=rule.style.cssText;RGB_RX.lastIndex=0;
    if(!RGB_RX.test(text))continue;
    dayTheme.painted.push([rule,text]);rule.style.cssText=text.replace(RGB_RX,match=>dayTheme.rgb[match]||match);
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
    dayTheme.id=id;dayTheme.map=theme?Object.fromEntries(BRAND.map((hex,index)=>[hex,theme.colors[index]])):null;dayTheme.rgb=theme?Object.fromEntries(BRAND.map((hex,index)=>[rgbOf(hex),rgbOf(theme.colors[index])])):null;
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
  button.textContent=on?(en?`🎨 Day colour: on${today?` (${today.en} today)`:' (green today)'}`:`🎨 لون اليوم: مفعّل${today?` (اليوم ${today.ar})`:' (اليوم أخضر)'}`):(en?'🎨 Day colour: off (always green)':'🎨 لون اليوم: متوقف (أخضر دائمًا)');
}
window.BestCareDayTheme=Object.freeze({apply:applyDayTheme,paint,themes:DAY_THEMES,brand:BRAND});
applyDayTheme();
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',applyDayTheme);
window.addEventListener('load',()=>{applyDayTheme();setTimeout(applyDayTheme,1500);setTimeout(applyDayTheme,4000)});
new MutationObserver(applyDayTheme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','lang']});
window.addEventListener('bestcare:render',paintSheets);
})();
