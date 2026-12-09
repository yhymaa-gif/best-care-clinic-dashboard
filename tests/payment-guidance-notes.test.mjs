import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = file => readFile(new URL(file, root), 'utf8');

test('payment order offers ready guidance notes and accepts a note alone', async () => {
  const [script, css, html] = await Promise.all([read('dashboard.js'), read('dashboard.css'), read('index.html')]);
  for (const text of ['حسب عرض السعر', 'حسب الخطة العلاجية', 'تم إرسال فاتورته سابقًا', 'As per the price quotation']) assert.ok(script.includes(`'${text}'`), text);
  assert.match(script, /function ensurePaymentNoteField\(\)/);
  assert.match(script, /note:String\(\$\('paymentNoteInput'\)\?\.value\|\|''\)\.trim\(\)\.slice\(0,80\)/);
  assert.match(script, /if\(paymentRequired&&!selection\.items\.length&&!selection\.note\)/, 'a note alone is enough');
  assert.match(script, /p\.paymentNote=paymentRequired\?selection\.note:'';/);
  assert.match(script, /'paymentDiscount','paymentNote','paymentRequestedAt'/, 'merge carries the note');
  assert.match(script, /payment-guidance-note/, 'administration sees the note');
  assert.match(css, /\.payment-note-chip\{[^}]*min-height:44px/);
  assert.match(css, /html\[data-theme="dark"\] \.payment-note-chip/);
  assert.doesNotMatch(html, /paymentNoteField/, 'built by script to respect the index.html budget');
});

test('treatment plan is auto-linked only when procedures are selected, otherwise it is a free choice', async () => {
  const script = await read('dashboard.js');
  assert.match(script, /autoLinked=Boolean\(\$\('paymentRequiredCheck'\)\?\.checked&&patient&&!hasExistingPlan&&paymentSelectionHasProcedures\(\)\)/);
  assert.match(script, /const autoPaymentPlan=paymentRequired&&!hadExistingPlan&&selection\.items\.length>0;/);
});

test('summary and server keep the note', async () => {
  const script = await read('dashboard.js');
  const start = script.indexOf('function paymentItemsSummary(');
  const end = script.indexOf('function paymentPlanNumber(');
  const context = vm.createContext({ lang: 'ar', procedureDisplayName: name => name });
  vm.runInContext(script.slice(start, end), context);
  assert.equal(context.paymentItemsSummary([], '', 'حسب عرض السعر'), 'توجيه: حسب عرض السعر');
  assert.equal(context.paymentItemsSummary([{ name: 'إجراء', quantity: 1 }], 'خصم 5%', 'حسب الخطة العلاجية'), 'توجيه: حسب الخطة العلاجية، إجراء ×1، الخصم: خصم 5%');
  const { __test } = await import(new URL('netlify/functions/state.mjs', root));
  assert.equal(__test.cleanPatient({ id: 'p1', paymentNote: 'حسب عرض السعر' }).paymentNote, 'حسب عرض السعر');
  assert.equal(__test.cleanPatient({ id: 'p1' }).paymentNote, '');
});
