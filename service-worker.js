const CACHE_NAME='bestcare-dashboard-v1-20261013-appointment-duplicate-delete-safety-root-canal-aftercare-pdf-whatsapp-message-20261017-introduction-prescription-whatsapp-pdf-20261020-20261121-admin-ui-v4-perf1-ui1-pulse-trends-types-alltime-insights-visual-20261204-plan-needed-flag-pulse-until-signed-20261208-session14d-20261209-completion-review-guidance-notes-procedures-20261210-visit-timer-quiet-alerts-jaw-scope-logout-all-menu-tooth-marks-payment-teeth-stage-colors-entry-autofix-waiting-display-lab-teeth-users-nurse-addendum-login-plan-prices-reliable-ui-v2-draft-exact-otp-progress-lab-qa1-swpages-desk-nurse-en-update-timer-auto-light-clock80-alerts-adminlink-prayer-doctor-r3-dark-lab-qpreview-quickadd-labworks-followup-qpshare-donechart-keep-nomodes-qpteeth-exactfile-qa2-all-qa3-qa4-qa5-qa6-arrival-silent-rctgroup-simple-approval-back-shellfix-donefix-backall-lab-progress-weekdays-tools-sessionstop-viewfloat-reqfloat-editapproved-easyedit-screenfallback-planprice-partfree-patientsdb-desknav-profile-adminalerts-paydiscount-plansigned2-declutter-alertsgrp-sametooth-endoadmin-bookwizard9-capacity2-sec1-addreq-from2pm-scan1-track1-dates-react-noans-hub-screen-attn-scan-newpt-plans-need-notif-color-table-aud-plansum-route-digest-icons-line-ios-costedpp-onecard-fastdone-proc8-qdraft-rxtap-rx5-baai-vis-dg-ad-df-rel2-q-gl-dt2-nc-pu-lk-inst-vm-vp-rl-au-fp-ph-vs-bk-dr-lp';
const APP_SHELL=[
  './',
  './index.html',
  './dashboard.css',
  './ui-v2.css',
  './ui-v2-phone.css',
  './phone-view.js',
  './ui-v2.js',
  './day-theme.js',
  './ui-v2-engine.js',
  './ui-v2-templates.js',
  './ui-v2-quickplan-logic.js',
  './ui-v2-quickplan.js',
  './nurse.html',
  './nurse.css',
  './nurse.js',
  './lab-v2.js',
  './assets/v2/logo-gold.png',
  './assets/v2/logo-white.png',
  './dashboard.js',
  './admin-counter.js',
  './admin-patient-queue.js',
  './patient-summary.js',
  './patient-summary.css',
  './theme.css',
  './theme-boot.js',
  './splash.js',
  './treatment-plan.html',
  './treatment-plan-i18n.js',
  './treatment-plan.js',
  './costed-approval-rule.js',
  './plan-consent.html',
  './plan-consent.css',
  './plan-consent.js',
  './treatment-plans.html',
  './back-link.js',
  './treatment-plans.js',
  './quick-plan.html',
  './quick-plan.css',
  './quick-plan-runtime.css',
  './quick-plan.js',
  './quick-plan-core.js',
  './quick-plan-visuals.js',
  './waiting-display.html',
  './waiting-display.css',
  './waiting-display.js',
  './prayer-times.js',
  './waiting-display-timer.js',
  './waiting-display-fit.js',
  './procedure-catalog-defaults.js',
  './quick-plan-review.html',
  './quick-plan-review.css',
  './quick-plan-review.js',
  './plan-progress-view.js',
  './plan-progress-view.css',
  './plan-summary-view.js',
  './plan-summary-view.css',
  './quick-plan-share-image.js',
  './lab-followups.js',
  './quick-plan-center.js',
  './statistics.html',
  './statistics.js',
  './trends.js',
  './appointment-request.html',
  './appointment-request.js',
  './appointment-request.css','./booking-assistant.js','./excel-worker.js',
  './appointment-requests.html',
  './appointment-requests.js',
  './booking-reminder.js',
  './notification-groups.js',
  './assets/icons/notify-cancel.png',
  './assets/icons/notify-add.png',
  './assets/icons/notify-booking.png',
  './assets/icons/notify-lab.png',
  './assets/icons/notify-payment.png',
  './assets/icons/notify-plan.png',
  './assets/icons/notify-status.png',
  './assets/icons/notify-update.png',
  './assets/icons/notify-arrive.png',
  './assets/icons/notify-digest.png',
  './notifications.html',
  './notifications.js',
  './patients-db.html',
  './backup.html',
  './backup.js',
  './backup.css',
  './patients-db.js',
  './patients-db.css',
  './appointment-entry.html',
  './appointment-entry.css',
  './appointment-entry.js',
  './appointment-entry-core.js',
  './schedule-scan.html',
  './schedule-scan.css',
  './schedule-scan.js',
  './schedule-scan-core.js',
  './admin-notifications.html',
  './admin-notifications.js',
  './offline.html',
  './offline.js',
  './install.html',
  './install.js',
  './lab.html',
  './lab.js',
  './prescription.html',
  './prescription.css',
  './prescription-overrides.css',
  './prescription.js',
  './root-canal-aftercare.html',
  './root-canal-aftercare.css',
  './root-canal-aftercare-print.css',
  './root-canal-aftercare.js',
  './manifest.webmanifest',
  './release.json',
  './best-care-logo.png',
  './best-care-logo.webp',
  './assets/best-care-logo-header.png',
  './assets/treatment-plan-department-stamp.svg',
  './assets/treatment-plan-hero-v1.webp',
  './assets/fonts/IBMPlexSansArabic-Regular.woff2',
  './assets/fonts/IBMPlexSansArabic-Bold.woff2',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png'
];

self.addEventListener('install',event=>{
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_SHELL)));
});

self.addEventListener('activate',event=>{
  event.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.filter(key=>key!==CACHE_NAME).map(key=>caches.delete(key))))
      .then(()=>self.clients.claim())
  );
});

self.addEventListener('message',event=>{
  if(event.data?.type==='SKIP_WAITING')self.skipWaiting();
});

// The page shell (HTML + JS + CSS) is network-first. To avoid revalidating the
// same files on every navigation, a shell fetched from the network less than
// SHELL_FRESH_MS ago is served from this worker's cache. The window is per
// worker instance and a new deploy installs a new worker with a fresh cache,
// so HTML and scripts always come from the same snapshot.
const SHELL_FRESH_MS=5*60*1000;
let shellFetchedAt=0;
const shellFresh=()=>Date.now()-shellFetchedAt<SHELL_FRESH_MS;
// استجابة وصلت بعد تحويل (redirect) يرفضها المتصفح عند التنقل من الذاكرة، فتُنسخ نظيفة قبل التخزين والعرض
const cleanResponse=async response=>response&&response.redirected?new Response(await response.blob(),{status:response.status,statusText:response.statusText,headers:response.headers}):response;
const fromCacheOrNetwork=async(request,cacheKey=request)=>{
  if(shellFresh()){const cached=await caches.match(cacheKey);if(cached)return cleanResponse(cached)}
  const response=await cleanResponse(await fetch(request));
  if(response.ok){shellFetchedAt=Date.now();const copy=response.clone();caches.open(CACHE_NAME).then(cache=>cache.put(cacheKey,copy))}
  return response;
};

function shellPageFor(pathname){
  const page=String(pathname||'').split('/').pop()||'';
  if(!page||page==='index.html'||page==='index')return './index.html';
  if(page==='book')return './appointment-request.html';
  if(/^[a-z0-9-]+\.html$/i.test(page))return `./${page}`;
  if(/^[a-z0-9-]+$/i.test(page))return `./${page}.html`;
  return './index.html';
}

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);

  // Patient data must always come from Netlify; never serve it from a cache.
  // The worker does not proxy these requests at all: a long request held by the old
  // worker kept the new one stuck in "waiting", so «تحديث الآن» did nothing.
  if(url.pathname.startsWith('/.netlify/functions/')||url.pathname.startsWith('/api/'))return;
  // ملفات قارئ كشف المواعيد كبيرة (≈22MB): تُترك لذاكرة المتصفح العادية ولا تُنسخ إلى مخزن التطبيق.
  if(url.pathname.startsWith('/assets/ocr/'))return;

  if(request.mode==='navigate'){
    // كل صفحة تُخزَّن وتُخدم بمسارها هي. سابقًا كانت أي صفحة غير مدرجة (nurse.html، waiting-display.html…)
    // تُخزَّن تحت ./index.html فتظهر مكان الشاشة الرئيسية أو تعيد المستخدم لـ«اختر مهمتك».
    // إصلاح 2026-12-12: Netlify يحوّل ‎/x.html إلى ‎/x (عناوين بلا امتداد)، فكانت ‎/treatment-plans تُخزَّن تحت ./index.html
    // ثم يفتح «العودة للداشبورد» مركز الخطط بدل اللوحة. كل مسار بلا امتداد يُخزَّن الآن تحت صفحته .html.
    const shellPage=shellPageFor(url.pathname);
    event.respondWith(
      fromCacheOrNetwork(request,shellPage)
        .catch(()=>caches.match(shellPage).then(response=>response||caches.match('./offline.html')))
    );
    return;
  }

  // Core UI files are network-first so a freshly deployed HTML page never runs
  // against an older cached JavaScript/CSS bundle. The cache remains an offline
  // fallback, while patient and API data are still never cached above.
  if(url.origin===self.location.origin&&(
    request.destination==='script'||request.destination==='style'||
    /\.(?:js|css)$/i.test(url.pathname)
  )){
    event.respondWith(fromCacheOrNetwork(request).catch(()=>caches.match(request)));
    return;
  }

  if(url.origin===self.location.origin){
    event.respondWith(
      caches.match(request).then(cached=>cached||fetch(request).then(response=>{
        if(response.ok)caches.open(CACHE_NAME).then(cache=>cache.put(request,response.clone()));
        return response;
      }))
    );
  }
});

try{importScripts('./notification-groups.js?v=20261230n8')}catch{}
self.addEventListener('push',event=>{
  let payload={};
  try{payload=event.data?.json?.()||{}}catch{payload={title:'تنبيه من أفضل عناية',body:event.data?.text?.()||''}}
  /* التنبيهات المصنّفة تُجمع في بطاقة واحدة لكل فئة وعيادة خلال 5 دقائق (notification-groups.js). ما لا يحمل فئة (كالاختبار) يبقى كما كان. */
  const G=self.BestCareNotifyGroups;
  const legacy=()=>self.registration.showNotification(payload.title||'تنبيه من أفضل عناية',{
    body:payload.body||'يوجد تحديث جديد داخل لوحة المتابعة.',
    icon:'./assets/icons/icon-192.png',
    badge:'./assets/icons/icon-192.png',
    color:payload.color||'#176344',
    tag:payload.tag||`bestcare-${payload.type||'update'}`,
    timestamp:Number(payload.updatedAt||Date.now()),
    ...(payload.quiet===true?{renotify:false,silent:true}:{renotify:true,vibrate:[160,70,180]}),
    data:{url:payload.url||'./'}
  });
  const grouped=async()=>{
    const now=Date.now(),open=await self.registration.getNotifications();
    const previous=open.map(item=>item.data).filter(data=>data&&data.group===payload.group).sort((a,b)=>Number(b.startedAt||0)-Number(a.startedAt||0))[0]||null;
    const card=G.build(payload,previous,now);
    await G.record(payload,card.fresh,now).catch(()=>{});
    const image=await G.tableImage(card);   // جدول ملوّن يُرسم محليًا؛ فارغ إن لم يدعمه الجهاز
    return self.registration.showNotification(card.title,{
      body:card.body,
      icon:`./assets/icons/notify-${card.data.category}.png`,
      ...(image?{image}:{}),
      badge:'./assets/icons/icon-192.png',
      color:card.color,
      tag:card.tag,
      timestamp:now,
      ...(card.quiet?{renotify:false,silent:true}:{renotify:true,vibrate:[160,70,180]}),
      data:card.data
    });
  };
  /* التنبيهات الفورية (وصول، إلغاء، أمر دفع): بطاقة واحدة متجددة بدل بطاقة لكل حدث (اعتماد د. يحيى 2026-12-28) */
  const rolling=async()=>{
    const now=Date.now(),open=await self.registration.getNotifications();
    const previous=open.map(item=>item.data).filter(data=>data&&data.group===G.LIVE_GROUP).sort((a,b)=>Number(b.startedAt||0)-Number(a.startedAt||0))[0]||null;
    const card=G.live(payload,previous,now);
    await G.record(payload,card.fresh,now).catch(()=>{});
    const image=await G.liveImage(card);
    return self.registration.showNotification(card.title,{body:card.body,icon:`./assets/icons/notify-${card.icon}.png`,...(image?{image}:{}),badge:'./assets/icons/icon-192.png',color:card.color,tag:card.tag,timestamp:now,
      ...(card.quiet?{renotify:false,silent:true}:{renotify:true,vibrate:[160,70,180]}),data:card.data});
  };
  /* ملخص الساعة: تنبيه واحد بجدول الأقسام بدل تنبيه لكل حدث غير عاجل */
  const hourly=async()=>{
    const now=Date.now(),card=G.digest(payload,now);
    await G.recordDigest(card,now).catch(()=>{});
    const image=await G.digestImage(card);
    return self.registration.showNotification(card.title,{body:card.body,icon:'./assets/icons/notify-digest.png',...(image?{image}:{}),badge:'./assets/icons/icon-192.png',color:card.color,tag:card.tag,timestamp:now,renotify:true,vibrate:[160,70,180],data:card.data});
  };
  const notify=G&&payload.category==='digest'&&G.digest?hourly().catch(legacy):G&&payload.group&&payload.category?(G.live?rolling().catch(()=>grouped()):grouped()).catch(legacy):legacy();
  const wakeOpenPages=self.clients.matchAll({type:'window',includeUncontrolled:true}).then(openClients=>{
    const message={type:'BESTCARE_REMOTE_SYNC',payload:{...payload,receivedAt:Date.now()}};
    openClients.forEach(client=>client.postMessage(message));
  });
  event.waitUntil(Promise.allSettled([notify,wakeOpenPages]));
});

// Browsers may rotate a push subscription at any time; without this the
// server keeps the dead endpoint and the device silently stops receiving alerts.
self.addEventListener('pushsubscriptionchange',event=>{
  event.waitUntil((async()=>{
    const oldEndpoint=event.oldSubscription?.endpoint||'';
    let subscription=event.newSubscription||null;
    if(!subscription){
      const response=await fetch('/api/push',{cache:'no-store'});
      if(!response.ok)return;
      const {publicKey}=await response.json();
      const padding='='.repeat((4-publicKey.length%4)%4),raw=atob((publicKey+padding).replace(/-/g,'+').replace(/_/g,'/'));
      subscription=await self.registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from([...raw].map(char=>char.charCodeAt(0)))});
    }
    await fetch('/api/push',{method:'POST',credentials:'include',headers:{'content-type':'application/json'},body:JSON.stringify({subscription:subscription.toJSON(),oldEndpoint,source:'service-worker'})});
  })().catch(error=>console.warn('Push subscription renewal failed',error)));
});

self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const target=new URL(event.notification.data?.url||'./',self.location.origin).href;
  event.waitUntil(
    self.clients.matchAll({type:'window',includeUncontrolled:true}).then(clients=>{
      const existing=clients.find(client=>client.url.startsWith(self.location.origin));
      if(existing){existing.navigate(target);return existing.focus()}
      return self.clients.openWindow(target);
    })
  );
});
