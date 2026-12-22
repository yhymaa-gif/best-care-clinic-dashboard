import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');

test('price review offers "price as per plan" and an extra discount before sending to reception', async () => {
  const js = await read('dashboard.js');
  assert.match(js, /data-review-planprice>📋 \$\{en\?'Price as per plan':'السعر حسب الخطة'\}/);
  assert.match(js, /priced\.some\(item=>item\.price!==''\)\?/, 'plan button only when the plan gave prices');
  assert.match(js, /if\(event\.target\.closest\('\[data-review-planprice\]'\)\)\{fields\(\)\.forEach\(input=>\{input\.value=input\.dataset\.default\|\|''\}\);refreshPrices\(\);return\}/);
  assert.match(js, /data-review-discount-on/);
  assert.match(js, /<option value="sar">.*<option value="pct">%<\/option>/);
  assert.match(js, /\(type==='pct'&&raw\.value>100\)\|\|\(type==='sar'&&total>0&&raw\.value>total\)/, 'percent ≤ 100 and amount ≤ total');
  assert.match(js, /finish\(\{confirmed:true,prices,discount,planSigned:/);
  assert.match(js, /selection\.discount=selection\.discount\?`\$\{line\} · \$\{selection\.discount\}`\.slice\(0,120\):line/, 'fits the 120-char server field');
});

test('extra discount line format', () => {
  const fmt = n => (Math.round(n * 100) / 100).toLocaleString('en-US');
  const line = d => `خصم إضافي ${d.type==='pct'?`${fmt(d.value)}%${d.total>0?` = ${fmt(d.amount)} ريال`:''}`:`${fmt(d.amount)} ريال`}${d.total>0?` (الصافي ${fmt(d.net)})`:''}`;
  assert.equal(line({ type: 'pct', value: 10, amount: 150, total: 1500, net: 1350 }), 'خصم إضافي 10% = 150 ريال (الصافي 1,350)');
  assert.equal(line({ type: 'sar', value: 200, amount: 200, total: 0, net: 0 }), 'خصم إضافي 200 ريال');
});

test('the old payment window no longer flashes while "Done" prepares the confirmation', async () => {
  const js = await read('dashboard.js');
  const css = await read('ui-v2.css');
  assert.match(js, /const quiet=Boolean\(options\?\.complete\)&&!modalOpen;\n\s+if\(quiet\)showCompletionPrefillBusy\(true\);/);
  assert.match(js, /\}finally\{if\(quiet\)showCompletionPrefillBusy\(false\)\}/, 'always shown again afterwards (back to edit / errors)');
  assert.match(css, /#paymentModal\.is-prefilling\{visibility:hidden!important;opacity:0!important\}/);
});

test('"price per the plan signed by the patient" is an option that alerts reception', async () => {
  const js = await read('dashboard.js');
  const v2 = await read('ui-v2.js');
  const tpl = await read('ui-v2-templates.js');
  const gen = await read('tools/build-ui-v2-templates.py');
  assert.match(js, /signedPlan\.signed\?`<label class="completion-review-plansigned"><input type="checkbox" data-review-plansigned>/, 'option shown only for a signed, priced plan');
  assert.match(js, /completionPlanPricing\.patientId===String\(pendingCompletionId\|\|''\)\?\{signed:Boolean\(completionPlanPricing\.signed&&completionPlanPricing\.priced\)/);
  assert.match(js, /if\(event\.target\.matches\('\[data-review-plansigned\]'\)&&event\.target\.checked\)\{fields\(\)\.forEach\(input=>\{input\.value=input\.dataset\.default\|\|''\}\)/, 'checking fills the plan prices');
  assert.match(js, /if\(toggle&&toggle\.checked&&event\.target\.value!==\(event\.target\.dataset\.default\|\|''\)\)toggle\.checked=false/, 'editing a price away from the plan clears the option');
  assert.match(js, /if\(paymentRequired&&reviewed\.planSigned\)\{const mark=`\$\{PLAN_SIGNED_MARK\}/);
  assert.match(js, /selection\.note=\(selection\.note\?`\$\{mark\} · \$\{selection\.note\}`:mark\)\.slice\(0,120\)/);
  assert.match(js, /payment-plan-signed-note/, 'classic admin card shows the alert');
  assert.match(v2, /planSigned:signedNote\.signed/);
  assert.match(tpl, /<sc-if value=\\"\{\{ r\.planSigned \}\}\\"/);
  assert.match(gen, /v2-plan-signed/);
});

test('signed-plan marker parsing', async () => {
  const js = await read('dashboard.js');
  const src = js.match(/function splitPlanSignedNote\(note\)\{[^\n]+\}/)[0];
  const split = new Function(`${src};return splitPlanSignedNote`)();
  assert.deepEqual(split('📋 حسب الخطة الموقعة رقم 12 · تابع التاج'), { signed: true, planNo: '12', rest: 'تابع التاج' });
  assert.deepEqual(split('📋 حسب الخطة الموقعة'), { signed: true, planNo: '', rest: '' });
  assert.deepEqual(split('ملاحظة عادية'), { signed: false, planNo: '', rest: 'ملاحظة عادية' });
});
