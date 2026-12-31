/* واجهة الجوال في كل الصفحات (طلب د. يحيى 2027-01-01).
   بعض متصفحات الجوال تفرض «موقع سطح المكتب»: تتجاهل وسم viewport وترسم الصفحة بعرض ~980 فتظهر صفحة كمبيوتر مصغّرة.
   العلامة: شاشة ضيقة (screen.width) ونافذة عريضة (innerWidth). عندها تُعامَل قواعد ‎@media بالعرض كأن عرض النافذة هو عرض الشاشة
   الحقيقي وتُكبَّر الصفحة لتملأ الشاشة، فتظهر واجهة الجوال نفسها. الجوال العادي والكمبيوتر والتابلت لا يتغير فيها شيء.
   اختيار «كمبيوتر» من الشاشة الرئيسية (في الجلسة المفتوحة) يُحترم هنا أيضًا. لا شبكة ولا بيانات: تنسيق محلي فقط.
   الشاشة الرئيسية index.html لها المنطق نفسه داخل ui-v2.js.
   زر التبديل (طلب د. يحيى 2027-01-01): على شاشات الجوال فقط يظهر في صفحات الموظفين زر صغير باهت «جوال / كمبيوتر» يوافق زر الشاشة الرئيسية:
   «كمبيوتر» يعرض الصفحة بعرض الكمبيوتر كما كانت، و«جوال» يعيد واجهة الجوال. الكمبيوتر لا يرى هذا الزر إطلاقًا. صفحات المريض بلا زر. */
(()=>{
  'use strict';
  const doc=document,original=new WeakMap();let applied=0,timer=0;
  const forcedWide=()=>{const sw=Number(screen.width)||0;return sw>0&&sw<700&&innerWidth>=700};
  const phoneScreen=()=>{const sw=Number(screen.width)||0;return sw>0&&sw<700};
  const page=(location.pathname.split('/').pop()||'').replace(/\.html$/,''),patientPage=['appointment-request','book','plan-consent','root-canal-aftercare'].includes(page);
  const wantsDesktop=()=>{if(patientPage)return false;try{return localStorage.getItem('bestcare_view_mode')==='desktop'&&sessionStorage.getItem('bestcare_view_desktop_session')==='1'}catch{return false}};
  const meta=doc.querySelector('meta[name="viewport"]'),metaOriginal=meta?meta.getAttribute('content'):'';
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
    const desktop=phoneScreen()&&wantsDesktop();
    /* «كمبيوتر» على الجوال: الصفحة بعرض الكمبيوتر كما في الشاشة الرئيسية (1100)؛ غير ذلك يعود الوسم الأصلي */
    if(meta){const next=desktop?'width=1100':metaOriginal;if(meta.getAttribute('content')!==next)meta.setAttribute('content',next)}
    const on=forcedWide()&&!desktop,width=on?Math.round(Number(screen.width)):0;
    doc.documentElement.classList.toggle('bc-forced-phone',on);
    doc.documentElement.style.zoom=on?String(Math.round(innerWidth/width*100)/100):'';
    if(width||applied)retarget(width);
    applied=width;
  };
  const later=()=>{clearTimeout(timer);timer=setTimeout(apply,150)};
  const choose=mode=>{try{localStorage.setItem('bestcare_view_mode',mode);if(mode==='desktop')sessionStorage.setItem('bestcare_view_desktop_session','1');else sessionStorage.removeItem('bestcare_view_desktop_session')}catch{}location.reload()};
  const mountSwitch=()=>{
    if(patientPage||!phoneScreen()||!doc.body||doc.getElementById('bcViewSwitch'))return;
    const en=()=>doc.documentElement.lang==='en',desktop=wantsDesktop();
    const box=doc.createElement('div');box.id='bcViewSwitch';box.setAttribute('role','toolbar');
    Object.assign(box.style,{position:'fixed',left:'12px',bottom:'88px',zIndex:'2147483000',display:'flex',flexDirection:'column',alignItems:'center',gap:'6px',padding:'3px',borderRadius:'22px',background:'rgba(255,255,255,.94)',border:'1px solid #d5dfda',boxShadow:'0 8px 22px rgba(23,61,48,.16)',opacity:'.38',transition:'opacity .25s ease',fontFamily:'inherit'});
    const button=(label,icon,active)=>{const b=doc.createElement('button');b.type='button';
      Object.assign(b.style,{width:'52px',minHeight:'52px',padding:'4px 2px',display:'none',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:'3px',borderRadius:'16px',border:'1px solid '+(active?'#4b3a86':'#e3ebe7'),background:active?'#4b3a86':'#f6f9f7',color:active?'#fff':'#173d30',font:'700 10px/1.1 inherit',cursor:'pointer'});
      const i=doc.createElement('span');i.textContent=icon;i.style.fontSize='20px';i.setAttribute('aria-hidden','true');const t=doc.createElement('span');t.textContent=label;b.append(i,t);b.setAttribute('aria-pressed',String(active));b.setAttribute('aria-label',label);return b};
    const phoneBtn=button(en()?'Phone':'جوال','📱',!desktop),deskBtn=button(en()?'Computer':'كمبيوتر','🖥️',desktop);
    const handle=doc.createElement('button');handle.type='button';handle.textContent='⋯';handle.setAttribute('aria-expanded','false');handle.setAttribute('aria-label',en()?'View switch':'تبديل العرض');
    Object.assign(handle.style,{width:'44px',height:'44px',borderRadius:'999px',border:'0',background:'transparent',color:'#173d30',fontSize:'19px',lineHeight:'1',cursor:'pointer'});
    let foldTimer=0;
    const fold=closed=>{clearTimeout(foldTimer);phoneBtn.style.display=deskBtn.style.display=closed?'none':'inline-flex';box.style.opacity=closed?'.38':'1';handle.textContent=closed?'⋯':'×';handle.setAttribute('aria-expanded',String(!closed));if(!closed)foldTimer=setTimeout(()=>fold(true),6000)};
    handle.addEventListener('click',()=>fold(phoneBtn.style.display!=='none'));
    phoneBtn.addEventListener('click',()=>choose('mobile'));deskBtn.addEventListener('click',()=>choose('desktop'));
    window.addEventListener('scroll',()=>{if(phoneBtn.style.display!=='none')fold(true)},{passive:true});
    /* في عرض الكمبيوتر على الجوال تصغر الصفحة كلها، فيُكبَّر الزر ليبقى الرجوع سهلًا */
    if(desktop){box.style.transform='scale(2)';box.style.transformOrigin='left bottom';box.style.opacity='.75'}
    box.append(handle,phoneBtn,deskBtn);doc.body.append(box);
    window.addEventListener('beforeprint',()=>{box.style.display='none'});window.addEventListener('afterprint',()=>{box.style.display='flex'});
  };
  apply();
  doc.addEventListener('DOMContentLoaded',()=>{apply();mountSwitch()});if(doc.readyState!=='loading')mountSwitch();
  window.addEventListener('load',()=>{apply();setTimeout(apply,1500);setTimeout(apply,4000)});
  window.addEventListener('resize',later);
  new MutationObserver(records=>{if(applied&&records.some(record=>[...record.addedNodes].some(node=>node.nodeName==='LINK'||node.nodeName==='STYLE')))setTimeout(apply,300)}).observe(doc.documentElement,{childList:true,subtree:true});
  window.BestCarePhoneView=Object.freeze({forcedWide,widthVerdict,apply});
})();
