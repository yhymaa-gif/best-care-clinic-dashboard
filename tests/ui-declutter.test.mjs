import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');

test('top of the doctor page is lighter: ring merged into the week card, summary collapsed by default', async () => {
  const tpl = await read('ui-v2-templates.js');
  const js = await read('ui-v2.js');
  const gen = await read('tools/build-ui-v2-templates.py');
  assert.match(tpl, /class=\\"v2g-hero\\" style=\\"display: grid; grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1\.15fr\)/);
  assert.match(tpl, /class=\\"v2g-ringchip\\"/);
  assert.match(tpl, /class=\\"v2g-ring\\" hidden/);
  assert.match(tpl, /onClick=\\"\{\{ toggleSum \}\}\\" aria-expanded=\\"\{\{ sumOpen \}\}\\"/);
  assert.equal((tpl.match(/<sc-if value=\\"\{\{ sumOpen \}\}\\"/g) || []).length, 2, 'period pills and KPI cards only when opened');
  assert.match(tpl, /class=\\"v2g-clinicline\\"/);
  assert.match(js, /const ui=\{sort:'need',sumOpen:false,/);
  assert.match(js, /const sumLine=sum\.kpis\.map\(k=>`\$\{k\.label\} \$\{k\.value\}`\)\.join\(' · '\)/);
  assert.match(gen, /تخفيف الازدحام أعلى صفحة الطبيب/);
});

test('appointment requests are a labelled button at the start of the page bar; view and theme share one small floating column', async () => {
  const js = await read('ui-v2.js');
  const css = await read('ui-v2.css');
  assert.match(js, /dock\.id='v2Dock'/);
  assert.match(js, /reqBtn\.classList\.add\('v2-req-top'\);switcher\.prepend\(reqBtn\)/);
  assert.match(js, /T\('طلبات مواعيد جديدة','New appointment requests'\):T\('طلبات المواعيد','Appointment requests'\)/);
  assert.match(css, /body\.ui-v2 \.view-switch>#v2ReqFloat\.v2-req-top \.v2-req-label\{display:inline!important\}/, 'label always visible');
  assert.match(css, /body\.ui-v2 #v2Dock\{position:fixed;[^}]*flex-direction:column/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{body\.ui-v2 \.view-switch>#v2ReqFloat\.v2-req-top\.has-new\{animation:none\}\}/);
  assert.match(css, /body\.ui-v2 \.view-switch\{flex-wrap:nowrap!important;overflow-x:auto/, 'page switcher is one scrollable row on phones');
});
