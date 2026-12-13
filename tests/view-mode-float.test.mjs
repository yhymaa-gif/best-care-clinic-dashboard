// طلب المالك 2026-12-13: زر عرض الكمبيوتر/الجوال عائم دائمًا، وكل خروج يعيد العرض الافتراضي.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=n=>readFile(new URL(`../${n}`,import.meta.url),'utf8');
test('زر التبديل عائم ومخفي عند القفل والطباعة',async()=>{
  const [ui,css]=await Promise.all([read('ui-v2.js'),read('ui-v2.css')]);
  assert.match(ui,/viewBtn\.classList\.add\('v2-viewmode-float'\);doc\.body\.append\(viewBtn\);/);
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
