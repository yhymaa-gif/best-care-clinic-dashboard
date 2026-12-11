import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('wide-screen login uses a brand panel without changing the sign-in markup', async () => {
  const [css, html] = await Promise.all(['dashboard.css', 'index.html'].map(path => readFile(new URL(`../${path}`, import.meta.url), 'utf8')));
  assert.match(css, /@media \(min-width:900px\)\{\n  #authGate\{background:/);
  assert.match(css, /#authGate \.auth-brand\{grid-column:1;grid-row:1\/3;/);
  assert.match(html, /id="authUsername"/);
  assert.match(html, /id="authPassword"/);
});

test('the task screen also offers reception and the nurse quick plan', async () => {
  const script = await readFile(new URL('../dashboard.js', import.meta.url), 'utf8');
  assert.match(script, /function openRoleChoice\(\{clinic=false\}=\{\}\)\{\n  resetClinicRolePicker\(\);\n  mountExtraRoleOptions\(\);/);
  assert.match(script, /\['quick-plan\.html','📝'/);
  assert.match(script, /index\.html\?view=admin&desk=reception/);
  assert.doesNotMatch(script, /\['lab\.html','🧪'/);
});
