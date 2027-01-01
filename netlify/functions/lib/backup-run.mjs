// تنفيذ النسخة: قراءة كل المخازن (قراءة فقط) وكتابة ملف واحد مضغوط في مخزن النسخ، ثم تطبيق الاحتفاظ.
// لا يكتب في أي مخزن بيانات، ولا يحذف إلا نسخًا احتياطية قديمة بعد نجاح نسخة جديدة.
import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  BACKUP_STORE, BACKUP_STORES, buildSnapshot, encodeEntry, packSnapshot, planRetention, riyadhDateKey,
  snapshotKey, snapshotMetadata, dateOfKey,
} from './backup-model.mjs';
import { STATUS_KEY, driveConfig, uploadSnapshotToDrive } from './backup-drive.mjs';

const CONCURRENCY = 16;

async function pooled(items, worker, size = CONCURRENCY) {
  let index = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (index < items.length) { const current = items[index++]; await worker(current); }
  }));
}

export async function readStore(store) {
  const { blobs = [] } = await store.list();
  const items = {};
  await pooled(blobs.map(blob => blob.key), async key => {
    const value = await store.get(key, { type: 'arrayBuffer' });
    if (value !== null && value !== undefined) items[key] = encodeEntry(Buffer.from(value));
  });
  return Object.fromEntries(Object.keys(items).sort().map(key => [key, items[key]]));
}

export async function collectStores(openStore, names = BACKUP_STORES) {
  const stores = {};
  for (const name of names) stores[name] = await readStore(openStore(name));
  return stores;
}

export async function listSnapshots(backupStore) {
  const { blobs = [] } = await backupStore.list({ prefix: 'daily/' });
  const keys = blobs.map(blob => blob.key).filter(key => dateOfKey(key)).sort().reverse();
  const rows = [];
  await pooled(keys, async key => {
    const meta = await backupStore.getMetadata(key).catch(() => null);
    rows.push({ key, dateKey: dateOfKey(key), ...(meta?.metadata || {}) });
  }, 8);
  return rows.sort((a, b) => (a.dateKey < b.dateKey ? 1 : -1));
}

export async function runBackup({ openStore, now = new Date(), trigger = 'schedule', drive = null }) {
  const started = Date.now();
  const dateKey = riyadhDateKey(now);
  const stores = await collectStores(openStore);
  const snapshot = buildSnapshot({ dateKey, createdAt: now.toISOString(), stores });
  const packed = packSnapshot(snapshot);
  const backupStore = openStore(BACKUP_STORE);
  const key = snapshotKey(dateKey);
  const metadata = snapshotMetadata(snapshot, packed, { trigger });
  await backupStore.set(key, packed.body, { metadata });
  // تحقق من أن المكتوب هو ما قصدناه قبل حذف أي نسخة قديمة.
  const written = await backupStore.getMetadata(key).catch(() => null);
  if (written?.metadata?.sha256 !== packed.sha256) throw new Error('Backup verification failed');
  const { blobs = [] } = await backupStore.list({ prefix: 'daily/' });
  const { remove } = planRetention(blobs.map(blob => blob.key));
  for (const old of remove) await backupStore.delete(old);
  // الرفع إلى Google Drive بعد اكتمال النسخة المحلية: فشله لا يُفشل النسخة، ويُسجَّل في حالة ظاهرة للإدارة.
  let driveResult = { ok: false, skipped: 'disabled' };
  if (drive) {
    try { driveResult = await uploadSnapshotToDrive({ fetchImpl: drive.fetchImpl, config: drive.config || driveConfig(), backupStore, dateKey, body: packed.body, now }); }
    catch (error) { driveResult = { ok: false, error: String(error?.message || error).slice(0, 200) }; }
    if (!driveResult.skipped) await backupStore.setJSON(STATUS_KEY, { ...driveResult, dateKey, at: now.toISOString() }).catch(() => {});
  }
  return { key, dateKey, entries: snapshot.entries, bytes: packed.bytes, removed: remove.length, drive: driveResult, ms: Date.now() - started };
}

// الدالة المجدولة تستدعي دالة الخلفية (مهلتها أطول). الرمز مشتق من سر الجلسات فلا يلزم سر جديد.
export function runToken(secret, dateKey) {
  return createHmac('sha256', String(secret || '')).update(`backup-run:${dateKey}`).digest('hex');
}
export function validRunToken(secret, dateKey, token) {
  if (!secret || !token) return false;
  const expected = Buffer.from(runToken(secret, dateKey)); const given = Buffer.from(String(token));
  return expected.length === given.length && timingSafeEqual(expected, given);
}
