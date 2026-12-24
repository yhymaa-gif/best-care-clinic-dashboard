// Per-instance read cache for Netlify Blobs scans. A strong listing returns each key's current etag,
// so a warm function instance can reuse what it already parsed and read only blobs that changed.
// Values are kept as JSON text (bounded in total size) and parsed again on use, so callers never
// share or mutate one object.
const DEFAULT_LIMIT_BYTES = 48 * 1024 * 1024;

export function createReadCache(limitBytes = DEFAULT_LIMIT_BYTES) {
  return { entries: new Map(), bytes: 0, limitBytes };
}

export async function listEntries(blobStore, prefix, maxPages = 60) {
  const entries = [];
  let cursor = '';
  for (let pageNo = 0; pageNo < maxPages; pageNo += 1) {
    const page = await blobStore.list({ prefix, ...(cursor ? { cursor } : {}) });
    const blobs = Array.isArray(page?.blobs) ? page.blobs : [];
    entries.push(...blobs.filter(blob => blob?.key).map(blob => ({ key: blob.key, etag: blob.etag || '' })));
    const next = page?.cursor || page?.nextCursor || '';
    if (!next || next === cursor || !blobs.length) break;
    cursor = next;
  }
  return entries;
}

function remember(cache, key, etag, value) {
  if (!cache || !etag || value === null || value === undefined) return;
  let text;
  try { text = JSON.stringify(value); } catch { return; }
  const previous = cache.entries.get(key);
  if (previous) { cache.bytes -= previous.text.length; cache.entries.delete(key); }
  if (text.length > cache.limitBytes / 4) return;
  cache.entries.set(key, { etag, text });
  cache.bytes += text.length;
  while (cache.bytes > cache.limitBytes && cache.entries.size) {
    const [oldestKey, oldest] = cache.entries.entries().next().value;
    cache.bytes -= oldest.text.length;
    cache.entries.delete(oldestKey);
  }
}

// Reads every entry (in order) as JSON, from the cache when its etag still matches.
export async function readEntries(blobStore, entries, cache = null, concurrency = 64) {
  const values = new Array(entries.length).fill(null);
  let next = 0;
  const worker = async () => {
    while (next < entries.length) {
      const index = next++, { key, etag } = entries[index];
      const hit = cache && etag ? cache.entries.get(key) : null;
      if (hit && hit.etag === etag) {
        cache.entries.delete(key); cache.entries.set(key, hit); // most recently used last
        values[index] = JSON.parse(hit.text);
        continue;
      }
      const value = await blobStore.get(key, { type: 'json', consistency: 'strong' }).catch(() => null);
      remember(cache, key, etag, value);
      values[index] = value;
    }
  };
  await Promise.all(Array.from({ length: Math.min(Math.max(1, concurrency), entries.length) }, worker));
  return values;
}
