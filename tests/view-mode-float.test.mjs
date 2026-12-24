// طلب المالك 2026-12-13: زر عرض الكمبيوتر/الجوال عائم دائمًا، وكل خروج يعيد العرض الافتراضي.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=n=>readFile(new URL(`../${n}`,import.meta.url),'utf8');
test('زر التبديل عائم ومخفي عند القفل والطباعة',async()=>{
  const [ui,css]=await Promise.all([read('ui-v2.js'),read('ui-v2.css')]);
  assert.match(ui,/viewBtn\.classList\.add\('v2-viewmode-float'\);dock\.append\(viewBtn\);doc\.body\.append\(dock\);/);
  assert.match(ui,/window\.addEventListener\('bestcare:viewmode',\(\)=>applyMode\(readMode\(\)\)\);/);
  assert.match(css,/body\.ui-v2 #v2ViewModeBtn\.v2-viewmode-float\{position:fixed!important;left:16px;bottom:calc\(150px \+ env\(safe-area-inset-bottom,0px\)\);z-index:60;min-height:44px/);
  assert.match(css,/body\.ui-v2\.auth-locked #v2ViewModeBtn\.v2-viewmode-float\{display:none!important\}/);
  assert.match(css,/html\[data-theme="dark"\] body\.ui-v2 #v2ViewModeBtn\.v2-viewmode-float/);
});
test('الخروج أو انتهاء الجلسة يمسح تفضيل العرض ويعيد تطبيقه',async()=>{
  const dash=await read('dashboard.js');
  const lock=dash.slice(dash.indexOf("function lockApp("),dash.indexOf("stopPresence(false);",dash.indexOf("function lockApp(")));
  assert.match(lock,/localStorage\.removeItem\('bestcare_view_mode'\)/);
  assert.match(lock,/dispatchEvent\(new Event\('bestcare:viewmode'\)\)/);
});
test('أيقونة طلبات المواعيد عائمة لمن يرى مركز الطلبات فقط، بعدد من العداد القائم وبلا طلبات إضافية',async()=>{
  const [ui,css]=await Promise.all([read('ui-v2.js'),read('ui-v2.css')]);
  const block=ui.slice(ui.indexOf("const reqCenter=doc.getElementById('appointmentRequestCenter')"),ui.indexOf("observe(doc.documentElement,{attributes:true,attributeFilter:['lang']});\n  }"));
  assert.match(block,/reqBtn\.hidden=reqCenter\.hidden/);
  assert.match(block,/reqBtn\.href='\.\/appointment-requests\.html'/);
  assert.match(block,/T\('طلبات المواعيد','Appointment requests'\)/);
  assert.doesNotMatch(block,/fetch\(/);
  assert.match(css,/body\.ui-v2 #v2ReqFloat\{bottom:calc\(184px \+ env\(safe-area-inset-bottom,0px\)\);min-width:44px/);
  assert.match(css,/body\.ui-v2\.auth-locked #v2ReqFloat\{display:none!important\}/);
  assert.match(ui,/viewBtn\.setAttribute\('aria-label',vmLabel\)/);
});
test('عداد الحلقة = أيام العمل (الأحد–الأربعاء) المتبقية في الشهر شاملة اليوم',async()=>{
  const ui=await read('ui-v2.js');
  assert.match(ui,/for\(let d=today;d<=last;d\+\+\)\{const dt=new Date\(y,mo,d\);if\(isWork\(dt\)\)\{workLeft\+\+;perDay\[dt\.getDay\(\)\]\+\+\}\}/);
  assert.match(ui,/ringTitle:T\('أيام العمل المتبقية هذا الشهر','Working days left this month'\)/);
  const isWork=d=>d.getDay()<=3;let left=0;for(let d=13;d<=31;d++)if(isWork(new Date(2026,11,d)))left++;
  assert.equal(left,12);
});
