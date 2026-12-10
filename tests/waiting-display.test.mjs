import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('waiting-room display makes no server calls and receives only first names, times and status', async () => {
  const [page, script, dashboard, worker] = await Promise.all([read('waiting-display.html'), read('waiting-display.js'), read('dashboard.js'), read('service-worker.js')]);
  assert.doesNotMatch(script, /fetch\(|XMLHttpRequest|\/api\//);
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
