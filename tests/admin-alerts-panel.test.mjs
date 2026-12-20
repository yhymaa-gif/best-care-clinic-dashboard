import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = name => readFile(new URL(`../${name}`, import.meta.url), 'utf8');

test('admin alerts are shown at the top of the page (not only inside Tools), with booking actions', async () => {
  const js = await read('ui-v2.js');
  assert.match(js, /alertsBox\.id='v2AdminAlerts'/);
  assert.match(js, /app\.insertBefore\(alertsBox,root\)/, 'placed above the patient list, under the page switcher');
  assert.match(js, /window\.addEventListener\('bestcare:alerts',renderAlerts\)/, 'driven by the existing requests load, no new polling');
  assert.match(js, /data-al-st="contacted"/);
  assert.match(js, /data-al-st="booked"/);
  assert.match(js, /data-al-st="closed"/, 'booked requests can still be closed (interactive)');
  assert.doesNotMatch(js, /fetch\(['"`]\/api\/appointment-requests/, 'ui-v2 does not fetch requests itself');
});

test('booked requests are faded but stay interactive, and no longer count as overdue alerts', async () => {
  const css = await read('ui-v2.css');
  const dash = await read('dashboard.js');
  const page = await read('admin-notifications.js');
  const pageHtml = await read('admin-notifications.html');
  assert.match(css, /#v2AdminAlerts \.v2-al-item\.st-booked\{opacity:\.55;filter:saturate\(\.4\)\}/);
  assert.match(css, /\.st-booked:hover,body\.ui-v2 #v2AdminAlerts \.v2-al-item\.st-booked:focus-within\{opacity:1;filter:none\}/);
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)/);
  assert.match(dash, /item\.status!=='closed'&&item\.status!=='booked'&&Date\.now\(\)/, 'badge count ignores booked requests');
  assert.match(dash, /adminAlerts\(\)\{\n\s+if\(VIEW_MODE!=='admin'\|\|authUser\?\.role!=='admin'\)return null;/, 'admin only');
  assert.match(dash, /setAppointmentRequestStatus\(id,status,button\)\{if\(!\['new','contacted','booked','closed'\]\.includes\(status\)\)return;/);
  assert.match(page, /const isOverdue=item=>item\.status!=='closed'&&item\.status!=='booked'&&/);
  assert.match(page, /is-booked/);
  assert.match(pageHtml, /\.alert-card\.is-booked\{opacity:\.6/);
});
