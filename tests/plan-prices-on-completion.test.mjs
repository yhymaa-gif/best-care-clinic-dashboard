import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const dashboard = await read('dashboard.js');
const slice = (from, to) => dashboard.slice(dashboard.indexOf(from), dashboard.indexOf(to));

test('سعر الإجراء يُؤخذ من الخطة المعتمدة، والمشمول مجاني، وغير الموجود في الخطة من قائمة الأسعار', () => {
  const planPriceMapFromPlan = new Function(`${slice('function planPriceMapFromPlan', 'async function loadPaymentPlanPrices')}; return planPriceMapFromPlan;`)();
  const prices = planPriceMapFromPlan({ phases: [
    { items: [{ code: 'ceramic-crown', unitPriceBefore: 1500, unitPriceAfter: 1100, type: 'billable' }, { code: 'ceramic-crown', unitPriceAfter: 999 }] },
    { items: [{ code: 'post-rct-filling', type: 'included', unitPriceAfter: 300 }, { code: 'other', unitPriceAfter: 50 }, { code: 'root-canal', unitPriceAfter: '' }] }
  ] });
  assert.deepEqual(prices.get('ceramic-crown'), { before: 1500, after: 1100, included: false });
  assert.deepEqual(prices.get('post-rct-filling'), { before: 0, after: 0, included: true });
  assert.equal(prices.has('other'), false);
  assert.equal(prices.has('root-canal'), false);

  const source = slice('function paymentPriceFor', 'function currentPaymentSelections');
  const paymentPriceFor = new Function('paymentPlanPrices', `${source}; return paymentPriceFor;`)({ prices });
  assert.deepEqual(paymentPriceFor({ id: 'ceramic-crown', beforePrice: 1500, afterPrice: 1300 }, false), { beforePrice: 1500, afterPrice: 1100, unitPrice: 1100, priceSource: 'plan' });
  assert.equal(paymentPriceFor({ id: 'post-rct-filling', afterPrice: 300 }, false).priceSource, 'plan_included');
  assert.deepEqual(paymentPriceFor({ id: 'cosmetic-filling', beforePrice: 400, afterPrice: 300 }, false), { beforePrice: 400, afterPrice: 300, unitPrice: 300, priceSource: 'catalog' });
  assert.equal(paymentPriceFor({ id: 'ceramic-crown', afterPrice: 1300 }, true).unitPrice, 0);
});

test('الخادم يحفظ سعر البند ومصدره، والطبيب يرى سعر الخطة المعتمدة للعرض فقط، والإدارة ترى المستحق', async () => {
  const state = await read('netlify/functions/state.mjs');
  const start = state.indexOf('const cleanPaymentTeeth='), end = state.indexOf('const cleanPaymentReceipts=');
  const clean = new Function(`${state.slice(start, end)}; return cleanPaymentItems;`)();
  assert.deepEqual(clean([{ code: 'c', name: 'تاج', quantity: 2, unitPrice: 1100, priceSource: 'plan' }])[0], { code: 'c', name: 'تاج', quantity: 2, free: false, unitPrice: 1100, priceSource: 'plan' });
  assert.equal('unitPrice' in clean([{ code: 'c', name: 'تاج', unitPrice: '' }])[0], false);
  assert.equal('unitPrice' in clean([{ code: 'c', name: 'تاج', unitPrice: -5 }])[0], false);
  assert.match(dashboard, /function paymentAmountMarkup\(items\)\{\n  if\(VIEW_MODE!=='admin'\|\|!items\.length\)return'';/);
  assert.match(dashboard, /بسعر الخطة المعتمدة: \$\{Math\.round\(planPrice\.after\)\.toLocaleString\('ar-SA-u-nu-latn'\)\} ريال للوحدة/);
  const rows = slice('function renderPaymentProcedureOptions', 'async function updatePaymentPreference');
  assert.doesNotMatch(rows, /data-payment-price|type="number"[^>]*price/);
  assert.match(dashboard, /loadPaymentPlanPrices\(p\);\n  openModal\('paymentModal'\);/);
});
