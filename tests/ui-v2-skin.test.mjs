import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const read=name=>readFile(new URL(`../${name}`,import.meta.url),'utf8');

test('واجهة v2 تُحمَّل من ملفات محلية ومدرجة في كاش التطبيق',async()=>{
  const [dashboard,worker]=await Promise.all([read('dashboard.js'),read('service-worker.js')]);
  assert.match(dashboard,/\.\/ui-v2\.css\?v=/);
  assert.match(dashboard,/\.\/ui-v2\.js\?v=/);
  assert.match(worker,/'\.\/ui-v2\.css'/);
  assert.match(worker,/'\.\/ui-v2\.js'/);
  assert.match(worker,/const CACHE_NAME='[^']*ui-v2'/);
});

test('واجهة v2 طبقة عرض فقط: لا استدعاءات خادم ولا تخزين ولا مصادر خارجية',async()=>{
  const [script,css]=await Promise.all([read('ui-v2.js'),read('ui-v2.css')]);
  assert.doesNotMatch(script,/fetch\(|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|WebSocket/);
  assert.doesNotMatch(script,/https?:\/\//);
  assert.doesNotMatch(css,/url\((?!"data:image\/svg\+xml)/);
  assert.doesNotMatch(css,/@import/);
});

test('واجهة v2 ثنائية اللغة وتدعم الداكن والجوال وأهداف اللمس',async()=>{
  const [script,css]=await Promise.all([read('ui-v2.js'),read('ui-v2.css')]);
  for(const word of ['Waiting','Arrived','In treatment','Completed','Back to today'])assert.ok(script.includes(word),word);
  assert.match(css,/html\[lang="en"\] body\.ui-v2 #patientRows \.row-actions>\[data-plan-id\]\{--l:"Plan"\}/);
  assert.match(css,/html\[data-theme="dark"\] body\.ui-v2\{/);
  assert.match(css,/@media\(max-width:640px\)/);
  assert.match(css,/\.v2-kpi\{[^}]*min-height:44px/);
  assert.match(css,/\.row-actions>button,[^{]*\{[^}]*width:50px!important[^}]*height:60px!important/);
});

test('مؤشرات v2 لا تُحسب من قائمة مفلترة ناقصة',async()=>{
  const script=await read('ui-v2.js');
  assert.match(script,/if\(!filterValue&&!searching\)\{/);
});
