import { getStore } from '@netlify/blobs';

// A store created at module load keeps the Blobs token of the first request.
// A warm function instance then fails later requests with
// "BlobsInternalError: Failed to decode token: Token expired" (HTTP 502).
// This handle resolves a fresh store on every use, so each request uses its own token.
export const lazyStore = options => new Proxy({}, {
  get(_target, key) {
    const store = getStore(options);
    const value = store[key];
    return typeof value === 'function' ? value.bind(store) : value;
  }
});
