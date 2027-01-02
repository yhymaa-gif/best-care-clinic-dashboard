'use strict';
// صفحة التثبيت المباشرة (‎/install): زر واحد يعمل على كل الأجهزة.
// - Chrome / Edge / Samsung (أندرويد وويندوز وماك): نافذة التثبيت الأصلية عبر beforeinstallprompt.
// - iPhone / iPad: خطوات «إضافة إلى الشاشة الرئيسية» لأن iOS لا يتيح زر تثبيت برمجيًا.
// - غير ذلك: خطوات يدوية حسب المتصفح.
// المنطق في دوال نقية (detectPlatform / pickInstallMode) ليُختبر دون متصفح.

const INSTALL_COPY={
  ar:{
    title:'تثبيت تطبيق Best Care',
    lead:'ثبّت الداشبورد كتطبيق على هذا الجهاز: أيقونة مستقلة، ملء الشاشة، وتحديث تلقائي.',
    install:'⬇ تثبيت التطبيق',
    lang:'English',
    copy:'🔗 نسخ رابط التثبيت',
    open:'↩ فتح الداشبورد',
    foot:'فكرة وتطوير يحيى هادي',
    diag:'معلومات الجهاز للدعم',
    checking:'جارٍ فحص المتصفح…',
    ready:'جاهز: اضغط «تثبيت التطبيق» ثم وافق على نافذة المتصفح.',
    installed:'✓ التطبيق مثبّت على هذا الجهاز. افتحه من أيقونته.',
    installedNow:'✓ تم التثبيت. ستجد أيقونة Best Care على جهازك.',
    dismissed:'أُغلقت نافذة التثبيت. اضغط الزر مرة أخرى متى شئت.',
    copied:'✓ نُسخ رابط التثبيت. أرسله لأي جهاز تريد تثبيت التطبيق عليه.',
    copyFailed:'تعذر النسخ تلقائيًا. الرابط: ',
    ios:'على iPhone / iPad يتم التثبيت من زر المشاركة:',
    iosSteps:['افتح هذا الرابط في Safari.','اضغط زر المشاركة (المربع والسهم للأعلى).','اختر «إضافة إلى الشاشة الرئيسية».','اضغط «إضافة».'],
    android:'لم يعرض المتصفح نافذة التثبيت تلقائيًا. ثبّته يدويًا:',
    androidSteps:['افتح هذا الرابط في Chrome.','اضغط قائمة ⋮ أعلى الشاشة.','اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».','إن كان التطبيق مثبّتًا من قبل فافتحه من أيقونته.'],
    desktop:'لم يعرض المتصفح نافذة التثبيت تلقائيًا. ثبّته يدويًا:',
    desktopSteps:['استخدم Chrome أو Edge.','اضغط أيقونة التثبيت في شريط العنوان، أو القائمة ⋮ ثم «تثبيت Best Care».','إن كان التطبيق مثبّتًا من قبل فافتحه من سطح المكتب أو قائمة ابدأ.'],
    mac:'على Safari في ماك:',
    macSteps:['من القائمة «ملف» اختر «إضافة إلى Dock».','أو افتح الرابط في Chrome / Edge واضغط «تثبيت التطبيق».'],
    unsupported:'هذا المتصفح لا يدعم تثبيت التطبيقات.',
    unsupportedSteps:['انسخ رابط التثبيت بالزر أدناه.','افتحه في Chrome أو Edge (أو Safari على iPhone).','اضغط «تثبيت التطبيق».']
  },
  en:{
    title:'Install the Best Care app',
    lead:'Install the dashboard as an app on this device: its own icon, full screen, automatic updates.',
    install:'⬇ Install app',
    lang:'العربية',
    copy:'🔗 Copy install link',
    open:'↩ Open dashboard',
    foot:'Concept and development: Yahya Hadi',
    diag:'Device info for support',
    checking:'Checking the browser…',
    ready:'Ready: tap “Install app”, then accept the browser prompt.',
    installed:'✓ The app is installed on this device. Open it from its icon.',
    installedNow:'✓ Installed. Look for the Best Care icon on your device.',
    dismissed:'The install prompt was closed. Tap the button again any time.',
    copied:'✓ Install link copied. Send it to any device that needs the app.',
    copyFailed:'Could not copy automatically. Link: ',
    ios:'On iPhone / iPad, install from the Share button:',
    iosSteps:['Open this link in Safari.','Tap the Share button (square with an up arrow).','Choose “Add to Home Screen”.','Tap “Add”.'],
    android:'The browser did not offer the install prompt. Install manually:',
    androidSteps:['Open this link in Chrome.','Tap the ⋮ menu at the top.','Choose “Install app” or “Add to Home screen”.','If the app is already installed, open it from its icon.'],
    desktop:'The browser did not offer the install prompt. Install manually:',
    desktopSteps:['Use Chrome or Edge.','Click the install icon in the address bar, or ⋮ then “Install Best Care”.','If the app is already installed, open it from the desktop or Start menu.'],
    mac:'In Safari on Mac:',
    macSteps:['From the File menu choose “Add to Dock”.','Or open the link in Chrome / Edge and click “Install app”.'],
    unsupported:'This browser cannot install apps.',
    unsupportedSteps:['Copy the install link with the button below.','Open it in Chrome or Edge (or Safari on iPhone).','Tap “Install app”.']
  }
};

function detectPlatform(env){
  const ua=String(env&&env.userAgent||'');
  const platform=String(env&&env.platform||'');
  const touchPoints=Number(env&&env.maxTouchPoints||0);
  const ios=/iPhone|iPad|iPod/i.test(ua)||(platform==='MacIntel'&&touchPoints>1);
  const android=!ios&&/Android/i.test(ua);
  const firefox=/Firefox|FxiOS/i.test(ua);
  const chromium=!firefox&&/Chrome|Chromium|CriOS|Edg|SamsungBrowser|OPR/i.test(ua);
  const macSafari=!ios&&!chromium&&!firefox&&/Macintosh/i.test(ua)&&/Safari/i.test(ua);
  return {ios,android,firefox,chromium,macSafari,desktop:!ios&&!android};
}

// يحدد ما تعرضه الصفحة: installed / prompt / ios / android / mac / desktop / unsupported
function pickInstallMode(platform,state){
  if(state&&state.standalone)return 'installed';
  if(platform.ios)return 'ios';
  if(state&&state.hasPrompt)return 'prompt';
  if(platform.android)return platform.firefox?'unsupported':'android';
  if(platform.macSafari)return 'mac';
  if(platform.firefox)return 'unsupported';
  return 'desktop';
}

// معلومات عرض الجهاز فقط (لا بيانات مرضى ولا حساب): تشرح لماذا يظهر الموقع بعرض الكمبيوتر على جوال.
function deviceInfoLines(env){
  const ua=String(env&&env.userAgent||'');
  const screenWidth=Number(env&&env.screenWidth||0),innerWidth=Number(env&&env.innerWidth||0);
  const mobileUa=/Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const touch=Number(env&&env.maxTouchPoints||0)>0;
  // جهاز لمس شاشته ضيقة لكن المتصفح يرسم الصفحة عريضة أو يعرّف نفسه ككمبيوتر = وضع «موقع سطح المكتب» مفعّل في المتصفح
  const desktopSite=touch&&screenWidth>0&&screenWidth<700&&(!mobileUa||innerWidth>=900);
  return [
    `mobile-ua: ${mobileUa?'yes':'no'}`,
    `touch: ${touch?'yes':'no'}`,
    `screen: ${screenWidth}x${Number(env&&env.screenHeight||0)}`,
    `window: ${innerWidth}`,
    `dpr: ${Number(env&&env.devicePixelRatio||0)}`,
    `zoom: ${Number(env&&env.visualScale||0)}`,
    `saved-view: ${String(env&&env.savedView||'-')}`,
    `standalone: ${env&&env.standalone?'yes':'no'}`,
    `desktop-site-mode: ${desktopSite?'YES':'no'}`
  ];
}

function installLinkFor(loc){
  const origin=String(loc&&loc.origin||'');
  const path=String(loc&&loc.pathname||'/install');
  const dir=path.slice(0,path.lastIndexOf('/')+1)||'/';
  return `${origin}${dir}install`;
}

if(typeof module!=='undefined'&&module.exports)module.exports={INSTALL_COPY,detectPlatform,pickInstallMode,installLinkFor,deviceInfoLines};
if(typeof globalThis!=='undefined')globalThis.BestCareInstall={INSTALL_COPY,detectPlatform,pickInstallMode,installLinkFor,deviceInfoLines};

if(typeof document!=='undefined'&&document.getElementById('installNowBtn')){
  const $=id=>document.getElementById(id);
  let lang='ar';
  try{lang=localStorage.getItem('bestcare_lang')==='en'?'en':'ar'}catch{}
  let deferredPrompt=null;
  let mode='checking';
  let notice='';
  const platform=detectPlatform(navigator);
  const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: window-controls-overlay)').matches||navigator.standalone===true;

  function render(){
    const copy=INSTALL_COPY[lang];
    document.documentElement.lang=lang;document.documentElement.dir=lang==='ar'?'rtl':'ltr';
    $('installTitle').textContent=copy.title;$('installLead').textContent=copy.lead;
    $('installNowBtn').textContent=copy.install;$('installLangBtn').textContent=copy.lang;
    $('installDiagTitle').textContent=copy.diag;
    let savedView='-';try{savedView=localStorage.getItem('bestcare_view_mode')||'-'}catch{}
    $('installDiagText').textContent=deviceInfoLines({userAgent:navigator.userAgent,maxTouchPoints:navigator.maxTouchPoints,screenWidth:screen.width,screenHeight:screen.height,innerWidth:window.innerWidth,devicePixelRatio:Math.round(window.devicePixelRatio*100)/100,visualScale:window.visualViewport?Math.round(window.visualViewport.scale*100)/100:0,savedView,standalone:isStandalone()}).join('\n');
    $('installCopyBtn').textContent=copy.copy;$('installOpenLink').textContent=copy.open;$('installFoot').textContent=copy.foot;
    const state=$('installState');const steps=$('installSteps');
    const stepList={ios:copy.iosSteps,android:copy.androidSteps,desktop:copy.desktopSteps,mac:copy.macSteps,unsupported:copy.unsupportedSteps}[mode];
    const text={checking:copy.checking,prompt:copy.ready,installed:copy.installed,ios:copy.ios,android:copy.android,desktop:copy.desktop,mac:copy.mac,unsupported:copy.unsupported}[mode];
    state.textContent=notice?copy[notice]+(notice==='copyFailed'?installLinkFor(location):''):text;
    state.classList.toggle('ok',mode==='installed'||mode==='prompt');
    steps.replaceChildren();
    if(stepList){stepList.forEach(step=>{const li=document.createElement('li');li.textContent=step;steps.appendChild(li)})}
    steps.hidden=!stepList;
    // الزر يبقى ظاهرًا دائمًا؛ يُعطَّل فقط عند عدم وجود ما ينفّذه (مثبّت مسبقًا أو أثناء الفحص).
    $('installNowBtn').disabled=mode==='installed'||mode==='checking';
  }
  function settle(){mode=pickInstallMode(platform,{standalone:isStandalone(),hasPrompt:Boolean(deferredPrompt)});render()}

  $('installNowBtn').addEventListener('click',async()=>{
    notice='';
    if(deferredPrompt){
      const promptEvent=deferredPrompt;deferredPrompt=null;
      promptEvent.prompt();
      const choice=await promptEvent.userChoice.catch(()=>null);
      if(choice&&choice.outcome==='accepted'){mode='installed';notice='installedNow';render();return}
      notice='dismissed';settle();return;
    }
    // لا توجد نافذة أصلية: أظهر الخطوات اليدوية وانقل المستخدم إليها.
    settle();$('installSteps').scrollIntoView({behavior:'smooth',block:'center'});
  });
  $('installLangBtn').addEventListener('click',()=>{lang=lang==='ar'?'en':'ar';try{localStorage.setItem('bestcare_lang',lang)}catch{}render()});
  $('installCopyBtn').addEventListener('click',async()=>{
    const link=installLinkFor(location);
    try{await navigator.clipboard.writeText(link);notice='copied'}catch{notice='copyFailed'}
    render();
  });
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferredPrompt=event;notice='';settle()});
  window.addEventListener('appinstalled',()=>{deferredPrompt=null;mode='installed';notice='installedNow';render()});

  render();
  if('serviceWorker' in navigator){navigator.serviceWorker.register('./service-worker.js',{scope:'./'}).catch(()=>{})}
  // Chrome يطلق beforeinstallprompt بعد تحميل الصفحة بقليل؛ ننتظر قبل عرض الخطوات اليدوية.
  if(isStandalone()||platform.ios)settle();else setTimeout(()=>{if(mode==='checking')settle()},2500);
}
