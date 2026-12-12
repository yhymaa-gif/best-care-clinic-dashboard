import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = f => readFile(new URL(`../${f}`, import.meta.url), 'utf8');

test('QA4: raw nurse-entry lines may exceed the item limit by the optional lines', async () => {
  const src = await read('netlify/functions/quick-treatment-plans.mjs');
  assert.match(src, /countQuickEntries\(originalInput\) > MAX_QUICK_PLAN_ITEMS \+ 20\) return reply\(tooManyItems\(\), 400\)/);
  assert.doesNotMatch(src, /countQuickEntries\(originalInput\) > MAX_QUICK_PLAN_ITEMS\)/);
});

test('QA4: same-day duplicate reply carries the first plan status and the nurse sees an approved-plan message', async () => {
  const [src, client] = await Promise.all([read('netlify/functions/quick-treatment-plans.mjs'), read('quick-plan.js')]);
  assert.match(src, /code: 'DUPLICATE_SAME_DAY', existingPlanId: claim\.existingPlanId \|\| '', existingStatus: String\(claim\.plan\?\.status \|\| ''\)/);
  assert.match(client, /failure\.existingStatus=String\(data\.existingStatus\|\|''\)/);
  const start = client.indexOf('DUPLICATE_SAME_DAY:error=>');
  const line = client.slice(start, client.indexOf('\n', start)).replace(/,\s*$/, '');
  const fn = new Function(`return ({${line}}).DUPLICATE_SAME_DAY`)();
  assert.match(fn({ existingStatus: 'approved' })[0], /اعتُمدت/);
  assert.match(fn({ existingStatus: 'approved' })[1], /already approved/);
  assert.match(fn({ existingStatus: 'pending_review' })[0], /بانتظار اعتماد الإدارة/);
  assert.match(fn({})[1], /awaits administration approval/);
});
