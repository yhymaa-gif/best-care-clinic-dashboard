import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('state keeps optional teeth on payment items and leaves old items unchanged', async () => {
  const source = await read('netlify/functions/state.mjs');
  const start = source.indexOf('const cleanPaymentTeeth='), end = source.indexOf('const cleanPaymentReceipts=');
  const cleanPaymentItems = new Function(`${source.slice(start, end)}; return cleanPaymentItems;`)();
  assert.deepEqual(cleanPaymentItems([{ code: 'ceramic-crown', name: 'تاج', quantity: 2, free: false }]), [{ code: 'ceramic-crown', name: 'تاج', quantity: 2, free: false }]);
  assert.deepEqual(cleanPaymentItems([{ code: 'ceramic-crown', name: 'تاج', quantity: 2, teeth: ['16', '26', '16', '99', '<x>', 'full'] }])[0].teeth, ['16', '26', 'FULL']);
  assert.equal('teeth' in cleanPaymentItems([{ code: 'x', name: 'y', teeth: ['bad'] }])[0], false);
});

test('payment editor attaches picked teeth, sets quantity from teeth, and sends FDI teeth to the linked plan', async () => {
  const script = await read('dashboard.js');
  assert.match(script, /const teeth=paymentTeethByProcedure\.get\(item\.id\)\|\|\[\];/);
  assert.match(script, /\.\.\.\(lineTeeth\.length\?\{teeth:\[\.\.\.lineTeeth\]\}:\{\}\)/);
  assert.match(script, /return \[line\(quantity,teeth,/);
  assert.match(script, /if\(input\)input\.value=String\(Math\.min\(99,teeth\.length\)\)/);
  assert.match(script, /teeth:\(Array\.isArray\(item\?\.teeth\)\?item\.teeth:\[\]\)\.filter\(tooth=>\/\^\[1-4\]\[1-8\]\$\/\.test/);
  assert.match(script, /function resetPaymentProcedureEditor\(\)\{\n  ensurePaymentNoteField\(\);\n  resetPaymentTeeth\(\);/);
  assert.match(script, /if\(select\.checked\)attachSelectedTeeth\(id\);else\{paymentFreeByProcedure\.delete\(id\);if\(paymentTeethByProcedure\.delete\(id\)\)/);
  assert.match(script, /الأسنان/);
  assert.match(script, /'Teeth'/);
});
