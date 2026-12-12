/* زر «العودة للداشبورد» الموحّد للصفحات المستقلة (طلب المالك 2026-12-12).
   يعيد إلى صفحة الداشبورد التي فُتحت منها الصفحة (نفس الموقع، بعيادتها وعرضها) وإلا إلى رابط الزر نفسه.
   الانتقال برمجي حتى يعمل داخل نافذة التطبيق المثبّت. لا طلبات شبكة ولا تخزين. */
(()=>{
  'use strict';
  const SELECTOR='a[href^="./?view="]:not([href*="#"]),a[href="./"],a[data-back-dashboard]';
  function dashboardReferrer(){try{if(!document.referrer)return'';const ref=new URL(document.referrer);if(ref.origin!==location.origin)return'';const page=ref.pathname.split('/').pop();return page===''||page==='index.html'?ref.href:''}catch{return''}}
  function target(link){return dashboardReferrer()||link.getAttribute('href')||'./'}
  function refresh(){document.querySelectorAll(SELECTOR).forEach(link=>{const t=target(link);if(link.getAttribute('href')!==t)link.setAttribute('href',t)})}
  document.addEventListener('click',event=>{
    const link=event.target.closest&&event.target.closest(SELECTOR);
    if(!link||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    event.preventDefault();location.assign(target(link));
  });
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',refresh);else refresh();
  window.BestCareBackToDashboard=Object.freeze({target,refresh});
})();
