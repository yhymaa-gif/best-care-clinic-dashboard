import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('v2 keeps the role/page switcher visible even when the old modern admin layout was saved', async () => {
  const js = await readFile(new URL('../ui-v2.js', import.meta.url), 'utf8');
  const css = await readFile(new URL('../ui-v2.css', import.meta.url), 'utf8');
  assert.match(js, /classList\.remove\('admin-layout-modern'\)/, 'ui-v2 drops the legacy modern layout class');
  assert.match(js, /new MutationObserver\(dropModern\)\.observe\(body,\{attributes:true,attributeFilter:\['class'\]\}\)/, 'and keeps it dropped if re-applied');
  assert.match(css, /body\.ui-v2\.admin-layout-modern>\.app>\.view-switch\{display:flex!important\}/, 'CSS fallback keeps the switcher visible');
});

test('patient row shows a "detailed patient file" icon that opens the profile by file/ID only', async () => {
  const tpl = await readFile(new URL('../ui-v2-templates.js', import.meta.url), 'utf8');
  const js = await readFile(new URL('../ui-v2.js', import.meta.url), 'utf8');
  const dash = await readFile(new URL('../dashboard.js', import.meta.url), 'utf8');
  const gen = await readFile(new URL('../tools/build-ui-v2-templates.py', import.meta.url), 'utf8');
  assert.match(tpl, /class=\\"ib v2-profile-ib\\" onClick=\\"\{\{ p\.profile_next \}\}\\"/);
  assert.match(tpl, /\{\{t\.profile\}\}/);
  assert.ok(tpl.indexOf('v2-profile-ib') > tpl.indexOf('{{t.urgent}}'), 'placed after the urgent icon');
  assert.match(gen, /v2-profile-ib/, 'generator owns the change');
  assert.match(js, /profile:T\('ملف المريض','Patient file'\)/);
  assert.match(js, /svc\.profile_next=\(\)=>\{if\(!B\.openProfile\|\|!B\.openProfile\(p\.id\)\)B\.notify/);
  assert.match(dash, /openProfile\(id\)\{\n\s+const patient=patientById\(id\);if\(!patient\)return false;\n\s+const lookup=window\.BestCarePatientSummary\?\.lookup\(patientWithDirectoryIdentity\(patient\)\);if\(!lookup\)return false;/);
});

test('patient record loading text hides once the record has loaded', async () => {
  const css = await readFile(new URL('../ui-v2.css', import.meta.url), 'utf8');
  assert.match(css, /\.patient-identity-loading\[hidden\]\{display:none!important\}/);
});
