import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

async function component() {
  const win = {};
  new Function('window', await readFile(new URL('../ui-v2-quickplan-logic.js', import.meta.url), 'utf8'))(win);
  const c = new win.BestCareQuickPlan();
  c.state = { mode: 'done', lines: [], st: {}, sel: [] };
  const vals = () => c.renderVals();
  const tooth = n => [...vals().upper, ...vals().lower].find(t => t.n === n);
  const pop = () => [...vals().upPop, ...vals().loPop][0];
  return { c, vals, tooth, pop };
}

test('done sheet: a second procedure can be added to a tooth that already has one, from the tooth popover', async () => {
  const { c, vals, tooth, pop } = await component();
  tooth(37).pick();
  vals().menu.find(m => m.name === 'إعادة علاج عصب').add();
  tooth(37).pick();
  const labels = pop().chips.map(chip => chip.label);
  assert.ok(labels.includes('● إعادة علاج عصب ✕'), 'existing new item is marked as removable');
  assert.equal(labels[1], '+ حشوة بعد علاج العصب', 'post-endo filling offered first after an endo item');
  assert.ok(labels.includes('+ تركيب وتد'));
  assert.ok(!labels.includes('+ إعادة علاج عصب'), 'does not offer a duplicate of what is already on the tooth');
  pop().chips.find(chip => chip.label === '+ حشوة بعد علاج العصب').act();
  assert.deepEqual(c.state.lines.map(l => [l.proc, l.teeth]), [['إعادة علاج عصب', [37]], ['حشوة بعد علاج العصب', [37]]]);
  assert.deepEqual(vals().todayRows.map(r => r.text), ['إعادة علاج عصب · سن 37 · جديد', 'حشوة بعد علاج العصب · سن 37 · جديد']);
});

test('done sheet: three procedures on one tooth are all kept for the payment order', async () => {
  const { c, vals, tooth, pop } = await component();
  tooth(16).pick();
  pop().chips.find(chip => chip.label === '+ علاج عصب').act();
  for (const label of ['+ تركيب وتد', '+ تركيب تاج سيراميك']) { tooth(16).pick(); pop().chips.find(chip => chip.label === label).act(); }
  assert.deepEqual(c.state.lines.map(l => l.proc), ['علاج عصب', 'تركيب وتد', 'تركيب تاج سيراميك']);
  assert.equal(vals().todayRows.length, 3);
});
