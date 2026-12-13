import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('waiting-room display: one fallback GET of today only when no dashboard feeds it, and keeps only first names, times and status', async () => {
  const [page, script, dashboard, worker] = await Promise.all([read('waiting-display.html'), read('waiting-display.js'), read('dashboard.js'), read('service-worker.js')]);
  // طلب المالك 2026-12-13: الشاشة لا تتجمد. قراءة احتياطية واحدة (GET لليوم) كل 60 ث فقط إذا لم تصلها لقطة من لوحة اليوم خلال 75 ث
  assert.equal((script.match(/fetch\(/g) || []).length, 1);
  assert.doesNotMatch(script, /XMLHttpRequest|method:\s*'(POST|PUT|PATCH|DELETE)'/);
  assert.match(script, /fetch\(`\/api\/state\?date=\$\{day\}&clinic=/);
  assert.match(script, /if \(fetching \|\| fetchBlocked \|\| Date\.now\(\) - channelAt < 75000\) return;/);
  assert.match(script, /setInterval\(pullToday, 60000\)/);
  assert.match(script, /if \(res\.status === 401 \|\| res\.status === 403\) \{ fetchBlocked = true; return; \}/);
  assert.match(script, /if \(String\(data\.date \|\| ''\)\.slice\(0, 10\) !== riyadhToday\(\)\) return;/);
  const reducer = script.slice(script.indexOf('function displayItemsFromState'), script.indexOf("  channel?.addEventListener('message'"));
  assert.match(reducer, /first: String\(firstName\(p\.name\)\)\.slice\(0, 30\)/);
  assert.doesNotMatch(reducer, /\.file|\.phone|nationalId|procedure|mrn/i);
  assert.match(script, /new BroadcastChannel\('bestcare-waiting-display'\)/);
  assert.match(page, /<script src="\.\/waiting-display\.js/);
  assert.doesNotMatch(page, /<script>[^<]/);
  const snapshot = dashboard.slice(dashboard.indexOf('function waitingDisplaySnapshot'), dashboard.indexOf('function publishWaitingDisplay'));
  assert.match(snapshot, /first:firstName\(p\.name\)/);
  assert.doesNotMatch(snapshot, /\.file|\.phone|nationalId|procedure/);
  assert.match(dashboard, /updateModernAdminSidebar\(\);\n  publishWaitingDisplay\(\);\n  window\.dispatchEvent\(new Event\('bestcare:render'\)\);\n\}/);
  assert.match(dashboard, /شاشة الانتظار للمرضى/);
  assert.match(dashboard, /Waiting-room screen/);
  for (const file of ['waiting-display.html', 'waiting-display.css', 'waiting-display.js']) assert.match(worker, new RegExp(`'\\./${file.replace('.', '\\.')}'`));
});
