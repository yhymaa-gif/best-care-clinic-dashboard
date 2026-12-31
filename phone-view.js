/* واجهة الجوال في كل الصفحات (طلب د. يحيى 2027-01-01).
   بعض متصفحات الجوال تفرض «موقع سطح المكتب»: تتجاهل وسم viewport وترسم الصفحة بعرض ~980 فتظهر صفحة كمبيوتر مصغّرة.
   العلامة: شاشة ضيقة (screen.width) ونافذة عريضة (innerWidth). عندها تُعامَل قواعد ‎@media بالعرض كأن عرض النافذة هو عرض الشاشة
   الحقيقي وتُكبَّر الصفحة لتملأ الشاشة، فتظهر واجهة الجوال نفسها. الجوال العادي والكمبيوتر والتابلت لا يتغير فيها شيء.
   اختيار «كمبيوتر» من الشاشة الرئيسية (في الجلسة المفتوحة) يُحترم هنا أيضًا. لا شبكة ولا بيانات: تنسيق محلي فقط.
   الشاشة الرئيسية index.html لها المنطق نفسه داخل ui-v2.js. */
(()=>{
  'use strict';
  const doc=document,original=new WeakMap();let applied=0,timer=0;
  const forcedWide=()=>{const sw=Number(screen.width)||0;return sw>0&&sw<700&&innerWidth>=700};
  const wantsDesktop=()=>{try{return localStorage.getItem('bestcare_view_mode')==='desktop'&&sessionStorage.getItem('bestcare_view_desktop_session')==='1'}catch{return false}};
  const widthVerdict=(text,width)=>{
    const options=String(text||'').toLowerCase().split(',').map(part=>part.trim().replace(/^(?:only\s+)?(?:screen|all)\s+and\s+/,''));
    let any=false;
    for(const option of options){
      let ok=true;
      for(const part of option.split(/\s+and\s+/)){
        const m=/^\(\s*(max|min)-width\s*:\s*([\d.]+)px\s*\)$/.exec(part);
        if(!m)return null;
        if(m[1]==='max'?width>Number(m[2]):width<Number(m[2]))ok=false;
      }
      any=any||ok;
    }
    return any;
  };
  const retarget=width=>{
    const walk=rules=>{for(const rule of rules||[]){
      if(rule.media&&rule.cssRules&&typeof rule.media.mediaText==='string'){
        if(!original.has(rule))original.set(rule,rule.media.mediaText);
        const source=original.get(rule),verdict=width?widthVerdict(source,width):null,next=verdict===null?source:(verdict?'all':'not all');
        if(rule.media.mediaText!==next)try{rule.media.mediaText=next}catch{}
      }
      if(rule.cssRules)walk(rule.cssRules);
    }};
    for(const sheet of doc.styleSheets){let rules=null;try{rules=sheet.cssRules}catch{}walk(rules)}
  };
  const apply=()=>{
    const on=forcedWide()&&!wantsDesktop(),width=on?Math.round(Number(screen.width)):0;
    doc.documentElement.classList.toggle('bc-forced-phone',on);
    doc.documentElement.style.zoom=on?String(Math.round(innerWidth/width*100)/100):'';
    if(width||applied)retarget(width);
    applied=width;
  };
  const later=()=>{clearTimeout(timer);timer=setTimeout(apply,150)};
  apply();
  doc.addEventListener('DOMContentLoaded',apply);
  window.addEventListener('load',()=>{apply();setTimeout(apply,1500);setTimeout(apply,4000)});
  window.addEventListener('resize',later);
  new MutationObserver(records=>{if(applied&&records.some(record=>[...record.addedNodes].some(node=>node.nodeName==='LINK'||node.nodeName==='STYLE')))setTimeout(apply,300)}).observe(doc.documentElement,{childList:true,subtree:true});
  window.BestCarePhoneView=Object.freeze({forcedWide,widthVerdict,apply});
})();
