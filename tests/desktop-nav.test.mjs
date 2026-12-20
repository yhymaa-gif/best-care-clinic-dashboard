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
