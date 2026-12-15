import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const functions = ['treatment-plan-registry', 'treatment-plan-consent', 'treatment-plan'];

test('treatment-plan functions never keep a Blobs store (and its token) from module load', async () => {
  for (const name of functions) {
    const source = await readFile(new URL(`../netlify/functions/${name}.mjs`, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /^const \w+ = getStore\(/m, `${name} creates a store at module load`);
    assert.match(source, /import \{ lazyStore \} from '\.\/lib\/lazy-store\.mjs';/);
  }
});

test('no Netlify function keeps a Blobs store from module load', async () => {
  const { readdir } = await import('node:fs/promises');
  const dirs = ['../netlify/functions/', '../netlify/functions/lib/'];
  for (const dir of dirs) {
    for (const file of (await readdir(new URL(dir, import.meta.url))).filter(name => name.endsWith('.mjs'))) {
      const source = await readFile(new URL(`${dir}${file}`, import.meta.url), 'utf8');
      assert.doesNotMatch(source, /^const\s+\w+\s*=\s*getStore\s*\(/m, `${file} creates a store at module load`);
    }
  }
});

test('lazy store resolves a fresh store on every use', async () => {
  const source = await readFile(new URL('../netlify/functions/lib/lazy-store.mjs', import.meta.url), 'utf8');
  const calls = [];
  const getStore = options => ({ token: calls.push(options), get(key) { return `${this.token}:${key}`; } });
  const { lazyStore } = await import(`data:text/javascript,${encodeURIComponent(source.replace(/^import .*$/m, '').replace('export const', 'const') + '\nexport const make = getStore => { globalThis.__getStore = getStore; return lazyStore; };').replace(/getStore\(options\)/, 'globalThis.__getStore(options)')}`).then(module => ({ lazyStore: module.make(getStore) }));
  const store = lazyStore({ name: 'x' });
  assert.equal(calls.length, 0);
  assert.equal(store.get('a'), '1:a');
  assert.equal(store.get('b'), '2:b');
});
