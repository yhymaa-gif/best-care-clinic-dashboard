// ملاحظة المالك 2026-12-31: قائمة «يحتاج موعد» المفتوحة تسبب زحمة بصرية — تبدأ مطوية كشريط واحد وتُفتح بالضغط.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const dash = readFileSync(new URL('../dashboard.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../ui-v2.css', import.meta.url), 'utf8');
const block = dash.slice(dash.indexOf('const needAppointmentUi='), dash.indexOf('async function refreshAppointmentRequests('));

test('the card starts closed and toggles from its header, which is a real button', () => {
  assert.match(block, /const needAppointmentUi=\{tab:'all',expanded:false,open:false\};/);
  assert.match(block, /if\(event\.target\.closest\('\[data-need-toggle\]'\)\)\{needAppointmentUi\.open=!needAppointmentUi\.open;renderNeedAppointment\(\);return\}/);
  assert.match(block, /<button type="button" class="need-appt-head" data-need-toggle aria-expanded="\$\{open\}">/);
  assert.match(block, /card\.classList\.toggle\('is-closed',!open\)/);
});

test('closed: only the count and a one-line summary (urgent count, oldest age) — no rows, no patient names', () => {
  assert.match(block, /\$\{open\?`[\s\S]*\$\{rows\}[\s\S]*`:''\}`;/);
  assert.match(block, /⚡ \$\{doctor\.length\} عاجل من الطبيب/);
  assert.match(block, /أقدمها \$\{oldestAge\}/);
  assert.match(block, /escapeHtml\(summary\)/);
});

test('bilingual toggle labels, 44px touch target, calm closed style and pulse only when a doctor-urgent request exists', () => {
  assert.match(block, /'Hide ▴':'إخفاء ▴'/); assert.match(block, /'Show ▾':'عرض ▾'/);
  assert.match(css, /button\.need-appt-head\{[^}]*min-height:44px/);
  assert.match(css, /\.need-appt\.is-closed \.need-appt-count\{[^}]*animation:none/);
  assert.match(css, /\.need-appt\.is-closed\.has-urgent \.need-appt-count\{animation:needApptPulse/);
});
