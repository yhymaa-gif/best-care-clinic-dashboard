// Per-instance etag read cache used by the patient file (profile) scans. Fictional data only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createReadCache, listEntries, readEntries } from '../netlify/functions/lib/blob-read-cache.mjs';

function countingStore() {
  const values = new Map(), etags = new Map();
  let version = 0;
  const api = {
    reads: 0,
    put(key, value) { values.set(key, value); etags.set(key, `e${++version}`); },
    remove(key) { values.delete(key); etags.delete(key); },
    async list({ prefix }) { return { blobs: [...values.keys()].filter(key => key.startsWith(prefix)).map(key => ({ key, etag: etags.get(key) })) }; },
    async get(key) { api.reads += 1; return values.has(key) ? structuredClone(values.get(key)) : null; }
  };
  return api;
}

test('a repeated scan reads only blobs whose etag changed, and returns fresh copies', async () => {
  const store = countingStore(), cache = createReadCache();
  for (let n = 0; n < 50; n += 1) store.put(`days/2026-12-${String(n).padStart(2, '0')}`, { patients: [{ name: `مريض ${n}` }] });
  const first = await readEntries(store, await listEntries(store, 'days/'), cache);
  assert.equal(first.length, 50); assert.equal(store.reads, 50);
  const again = await readEntries(store, await listEntries(store, 'days/'), cache);
  assert.equal(store.reads, 50, 'nothing changed: nothing read');
  again[0].patients.push({ name: 'تعديل محلي' });
  const third = await readEntries(store, await listEntries(store, 'days/'), cache);
  assert.equal(third[0].patients.length, 1, 'a caller changing its copy does not change the cache');
  store.put('days/2026-12-07', { patients: [] });
  const fourth = await readEntries(store, await listEntries(store, 'days/'), cache);
  assert.equal(store.reads, 51, 'only the changed day is read');
  assert.deepEqual(fourth[7], { patients: [] });
});

test('without an etag or a cache every blob is read; the cache stays within its size limit', async () => {
  const store = countingStore();
  store.put('a', { text: 'x'.repeat(100) });
  await readEntries(store, [{ key: 'a', etag: '' }], createReadCache());
  await readEntries(store, [{ key: 'a', etag: '' }], createReadCache());
  assert.equal(store.reads, 2);
  const small = createReadCache(1000);
  for (let n = 0; n < 20; n += 1) store.put(`k${n}`, { text: 'y'.repeat(100) });
  await readEntries(store, await listEntries(store, 'k'), small);
  assert.ok(small.bytes <= 1000, `cache holds ${small.bytes} bytes`);
  assert.ok(small.entries.size < 20);
});
