import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('lab items keep optional teeth; old items are unchanged; duplicate detection ignores teeth', async () => {
  const source = await read('netlify/functions/lab-cases.mjs');
  const start = source.indexOf('// Optional teeth for a lab item'), end = source.indexOf('const cleanPatient =');
  const cleanText = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  const cleanItems = new Function('cleanText', `${source.slice(start, end)}; return cleanItems;`)(cleanText);
  assert.deepEqual(cleanItems([{ code: 'x', name: 'تاج', quantity: 2 }]), [{ code: 'x', name: 'تاج', quantity: 2 }]);
  assert.deepEqual(cleanItems([{ code: 'x', name: 'تاج', quantity: 2, teeth: ['26', '16', '16', '77', 'lower'] }])[0].teeth, ['26', '16', 'LOWER']);
  assert.match(source, /const normalizedItems = items => cleanItems\(items\)\n  \.map\(item => `\$\{item\.code \|\| item\.name\.toLocaleLowerCase\('ar'\)\}:\$\{item\.quantity\}`\)/);
});

test('a lab order opened from the payment order carries the doctor-picked teeth and shows them', async () => {
  const [dashboard, lab] = await Promise.all([read('dashboard.js'), read('lab.js')]);
  assert.match(dashboard, /pendingLabTeeth=\[\.\.\.new Set\(\(Array\.isArray\(paymentItems\)\?paymentItems:\[\]\)\.filter\(paymentItemRequiresLab\)/);
  assert.match(dashboard, /quantity:units,\.\.\.\(pendingLabTeeth\.length\?\{teeth:\[\.\.\.pendingLabTeeth\]\}:\{\}\)/);
  assert.match(dashboard, /function resetLabCaseEditor\(\)\{\n  labUnitsManuallyChanged=false;\n  pendingLabTeeth=\[\];/);
  assert.match(lab, /entry\.teeth\.join/);
});
