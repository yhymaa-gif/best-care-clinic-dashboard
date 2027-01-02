// فحص 2026-12-25 (ع-1، م-1، ن-2): الخصم الإضافي على إجمالي كامل فقط، رسالة فشل الحفظ ظاهرة، ونص الاعتماد صحيح.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const dash = readFileSync(new URL('../dashboard.js', import.meta.url), 'utf8');
const review = readFileSync(new URL('../quick-plan-review.js', import.meta.url), 'utf8');

test('review pre-fills the price-list price for an item outside the plan so the total is complete', () => {
  assert.match(dash, /price:\(item\.priceSource==='plan'\|\|item\.priceSource==='catalog'\)&&item\.unitPrice!==''/);
  assert.doesNotMatch(dash, /item\.fromPlan&&item\.priceSource==='catalog'\)\)&&item\.unitPrice/);
});

test('an extra discount is refused while any priced item has an empty price', () => {
  assert.match(dash, /if\(!parsed\.invalid&&parsed\.value===null\)blank\+=1;/);
  assert.match(dash, /if\(on&&blank===0\)\{/);
  assert.match(dash, /missing\.hidden=!\(on&&blank>0\)/);
  assert.match(dash, /data-review-discount-missing hidden>\$\{en\?'Enter the price of every item before adding a discount\.':'أدخل سعر كل بند قبل إضافة الخصم\.'\}/);
  // الإرسال يبقى ممنوعًا ما دام الخصم مفعّلًا بلا قيمة محسوبة
  assert.match(dash, /discountInvalid=dInvalid\|\|Boolean\(on&&!discount\)/);
});

test('discount arithmetic: percent and amount are taken from the full total', () => {
  const calc = (total, type, value) => { const amount = type === 'pct' ? Math.round(total * value) / 100 : value; return { amount, net: Math.max(0, Math.round((total - amount) * 100) / 100) }; };
  assert.deepEqual(calc(1200, 'pct', 10), { amount: 120, net: 1080 });
  assert.deepEqual(calc(1200, 'sar', 200), { amount: 200, net: 1000 });
  assert.match(dash, /const amount=type==='pct'\?Math\.round\(total\*raw\.value\)\/100:raw\.value/);
});

test('the not-delivered box scrolls into view when it first appears', () => {
  assert.match(dash, /const appeared=pending&&box\.hidden;\n  box\.hidden=!pending;/);
  assert.match(dash, /if\(appeared&&typeof box\.scrollIntoView==='function'\)try\{box\.scrollIntoView\(\{block:'center',behavior:'smooth'\}\)\}catch\{\}/);
});

test('approval dialog no longer claims the plan cannot be edited after approval', () => {
  assert.doesNotMatch(review, /No edits after approval\./);
  assert.match(review, /The plan can still be edited after approval from the edit button\./);
});

// طلب المالك 2026-12-31: إدخال السعر بالضغط بدل الكتابة
test('price entry by tapping: ±50 steppers, original-price reset and quick discount percentages', async () => {
  const css = readFileSync(new URL('../ui-v2.css', import.meta.url), 'utf8');
  assert.match(dash, /data-review-step="-50" data-review-step-for="\$\{item\.index\}"/);
  assert.match(dash, /data-review-step="50" data-review-step-for="\$\{item\.index\}"/);
  assert.match(dash, /data-review-reset="\$\{item\.index\}" hidden>↺ \$\{en\?'Original price':'السعر الأصلي'\}/);
  assert.match(dash, /\[5,10,15,20\]\.map\(pct=>`<button type="button" data-review-discount-chip="\$\{pct\}">/);
  assert.match(dash, /next=Math\.max\(0,Math\.round\(\(base\+Number\(step\.dataset\.reviewStep\)\)\*100\)\/100\)/, 'never below zero');
  assert.match(dash, /type\.value='pct';value\.value=discountChip\.dataset\.reviewDiscountChip;refreshPrices\(\)/);
  assert.match(css, /\.completion-review-step\{min-width:44px;min-height:44px;/, '44px touch target');
  assert.match(css, /\.completion-review-discount-chips button\{min-width:0;min-height:44px;/);
  assert.match(css, /\.completion-review-stepper\{display:inline-flex;align-items:center;gap:6px;flex-wrap:nowrap;direction:ltr\}/, 'minus, price and plus stay on one line');
});
