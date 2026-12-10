import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('payment queue labels and colours each stage (new / received / paid) in light and dark', async () => {
  const [script, css] = await Promise.all(['dashboard.js', 'dashboard.css'].map(path => readFile(new URL(`../${path}`, import.meta.url), 'utf8')));
  assert.match(script, /requested:'طلب جديد',received:'مستلم — بانتظار الدفع',completed:'مدفوع'/);
  assert.match(script, /requested:'New request',received:'Received — awaiting payment',completed:'Paid'/);
  for (const stage of ['requested', 'received', 'completed']) {
    assert.match(css, new RegExp(`\\.payment-item\\.${stage}\\{border-color:`));
    assert.match(css, new RegExp(`html\\[data-theme="dark"\\] \\.payment-item\\.${stage}\\{`));
  }
});
