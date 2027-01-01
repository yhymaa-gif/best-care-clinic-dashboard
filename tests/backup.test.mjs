// النسخ الاحتياطي اليومي (2027-01-01): منطق الاحتفاظ، سلامة النسخة والتشفير، ودورة نسخ كاملة على مخازن مصطنعة.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  BACKUP_STORE, BACKUP_STORES, buildSnapshot, decodeEntry, decryptDownload, diffSnapshot, encodeEntry, encryptForDownload,
  packSnapshot, planRetention, riyadhDateKey, snapshotKey, unpackSnapshot, weekKey,
} from '../netlify/functions/lib/backup-model.mjs';
import { collectStores, listSnapshots, runBackup, runToken, validRunToken } from '../netlify/functions/lib/backup-run.mjs';

const read = file => readFile(new URL(`../${file}`, import.meta.url), 'utf8');

// مخزن مصطنع بنفس واجهة Netlify Blobs المستخدمة.
function fakeBlobs(seed = {}) {
  const data = new Map(); const calls = { set: [], delete: [] };
  for (const [name, items] of Object.entries(seed)) data.set(name, new Map(Object.entries(items).map(([key, value]) => [key, { body: Buffer.from(value), metadata: {} }])));
  const open = name => {
    if (!data.has(name)) data.set(name, new Map());
    const map = data.get(name);
    return {
      list: async ({ prefix = '' } = {}) => ({ blobs: [...map.keys()].filter(key => key.startsWith(prefix)).map(key => ({ key })) }),
      get: async key => { const item = map.get(key); return item ? item.body.buffer.slice(item.body.byteOffset, item.body.byteOffset + item.body.byteLength) : null; },
      getMetadata: async key => (map.has(key) ? { metadata: map.get(key).metadata } : null),
      set: async (key, body, { metadata = {} } = {}) => { calls.set.push(`${name}/${key}`); map.set(key, { body: Buffer.from(body), metadata }); },
      delete: async key => { calls.delete.push(`${name}/${key}`); map.delete(key); },
    };
  };
  return { open, data, calls };
}

test('retention keeps the last 14 daily backups plus the newest of each of the last 8 weeks', () => {
  const keys = [];
  for (let day = 0; day < 90; day += 1) keys.push(snapshotKey(new Date(Date.UTC(2027, 0, 1) + day * 86400000).toISOString().slice(0, 10)));
  const { keep, remove } = planRetention(keys);
  assert.equal(keep.length + remove.length, 90);
  assert.ok(keep.includes(keys[89]) && keep.includes(keys[76]), 'the newest 14 days stay');
  assert.ok(!keep.includes(keys[0]), 'a three-month-old daily backup goes');
  const weeks = new Set(keep.map(key => weekKey(key.slice(6, 16))));
  assert.equal(weeks.size, 8, 'eight distinct weeks are covered');
  assert.ok(keep.length >= 14 && keep.length <= 14 + 8);
  assert.deepEqual(planRetention(keys).remove, remove, 'stable');
});

test('retention never deletes when there is a single backup, and ignores foreign keys', () => {
  assert.deepEqual(planRetention([snapshotKey('2027-01-01')]).remove, []);
  const { keep, remove } = planRetention(['notes.txt', 'daily/bad.json.gz', snapshotKey('2027-01-02'), snapshotKey('2027-01-01')]);
  assert.deepEqual(keep, [snapshotKey('2027-01-02'), snapshotKey('2027-01-01')]);
  assert.deepEqual(remove, []);
});

test('the clinic week starts on Saturday', () => {
  assert.equal(weekKey('2027-01-02'), '2027-01-02'); // السبت
  assert.equal(weekKey('2027-01-01'), '2026-12-26'); // الجمعة تتبع سبت الأسبوع السابق
  assert.equal(weekKey('2027-01-07'), '2027-01-02');
});

test('the date key follows Riyadh time', () => {
  assert.equal(riyadhDateKey(new Date('2027-01-01T21:30:00Z')), '2027-01-02');
  assert.equal(riyadhDateKey(new Date('2027-01-01T19:30:00Z')), '2027-01-01');
});

test('text and binary values survive a pack and unpack without losing a byte', () => {
  const binary = Buffer.from([0x25, 0x50, 0x44, 0x46, 0xff, 0x00, 0xfe, 0x80]);
  assert.ok('b' in encodeEntry(binary) && 't' in encodeEntry(Buffer.from('{"اسم":"مريض تجريبي"}')));
  const snapshot = buildSnapshot({ dateKey: '2027-01-01', createdAt: '2027-01-01T19:30:00.000Z', stores: { a: { k1: encodeEntry(Buffer.from('{"اسم":"مريض تجريبي"}')), k2: encodeEntry(binary) } } });
  const packed = packSnapshot(snapshot);
  const back = unpackSnapshot(packed.body);
  assert.equal(back.entries, 2);
  assert.ok(decodeEntry(back.stores.a.k2).equals(binary));
  assert.equal(decodeEntry(back.stores.a.k1).toString('utf8'), '{"اسم":"مريض تجريبي"}');
  assert.match(packed.sha256, /^[0-9a-f]{64}$/);
  assert.throws(() => unpackSnapshot(packSnapshot({ version: 99, stores: {} }).body), /Unsupported/);
});

test('the download file opens only with the right passphrase and detects tampering', () => {
  const body = packSnapshot(buildSnapshot({ dateKey: '2027-01-01', createdAt: 'x', stores: { a: { k: encodeEntry(Buffer.from('synthetic')) } } })).body;
  const file = encryptForDownload(body, 'synthetic-pass-phrase');
  assert.ok(!file.includes(Buffer.from('synthetic')), 'no plain text in the file');
  assert.ok(decryptDownload(file, 'synthetic-pass-phrase').equals(body));
  assert.throws(() => decryptDownload(file, 'wrong-pass-phrase-1'));
  const broken = Buffer.from(file); broken[broken.length - 1] ^= 1;
  assert.throws(() => decryptDownload(broken, 'synthetic-pass-phrase'));
  assert.throws(() => encryptForDownload(body, 'short'), /too short/);
  assert.throws(() => decryptDownload(Buffer.from('not a backup file at all, just some text here, long enough'), 'synthetic-pass-phrase'), /Not a Best Care backup/);
});

test('a full backup run copies every data store, verifies, and prunes old backups only', async () => {
  const seed = Object.fromEntries(BACKUP_STORES.map((name, index) => [name, { [`key-${index}`]: JSON.stringify({ synthetic: index }) }]));
  seed['clinic-dashboard-auth-sessions'] = { s1: 'session' };
  seed[BACKUP_STORE] = {};
  for (let day = 1; day <= 30; day += 1) seed[BACKUP_STORE][snapshotKey(`2026-12-${String(day).padStart(2, '0')}`)] = 'old';
  const fake = fakeBlobs(seed);
  const result = await runBackup({ openStore: fake.open, now: new Date('2027-01-01T19:30:00Z'), trigger: 'manual' });
  assert.equal(result.key, 'daily/2027-01-01.json.gz');
  assert.equal(result.entries, BACKUP_STORES.length);
  assert.ok(result.removed > 0);
  assert.ok(fake.calls.set.every(call => call.startsWith(`${BACKUP_STORE}/`)), 'writes go to the backup store only');
  assert.ok(fake.calls.delete.every(call => call.startsWith(`${BACKUP_STORE}/daily/`)), 'deletes touch old backups only');
  const saved = fake.data.get(BACKUP_STORE).get(result.key);
  const snapshot = unpackSnapshot(saved.body);
  assert.deepEqual(Object.keys(snapshot.stores), [...BACKUP_STORES]);
  assert.ok(!('clinic-dashboard-auth-sessions' in snapshot.stores), 'sessions are not backed up');
  assert.equal(saved.metadata.trigger, 'manual');
  assert.equal(saved.metadata.complete, true);
  const rows = await listSnapshots(fake.open(BACKUP_STORE));
  assert.equal(rows[0].dateKey, '2027-01-01');
  assert.ok(rows.length <= 14 + 8);
  // استرجاع تجريبي: النسخة تطابق البيانات الحية، وتغيير بعدها يظهر في المقارنة.
  const live = await collectStores(fake.open);
  const same = diffSnapshot(snapshot, live);
  assert.ok(Object.values(same).every(row => row.changed === 0 && row.missingNow === 0 && row.addedSince === 0));
  fake.data.get('clinic-lab-cases').clear();
  await fake.open('clinic-dashboard-days').set('new-day', '{}');
  const after = diffSnapshot(snapshot, await collectStores(fake.open));
  assert.equal(after['clinic-lab-cases'].missingNow, 1);
  assert.equal(after['clinic-dashboard-days'].addedSince, 1);
});

test('a failed verification deletes nothing', async () => {
  const fake = fakeBlobs({ [BACKUP_STORE]: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [snapshotKey(`2026-12-${String(i + 1).padStart(2, '0')}`), 'old'])) });
  const open = name => { const store = fake.open(name); return name === BACKUP_STORE ? { ...store, getMetadata: async () => ({ metadata: { sha256: 'different' } }) } : store; };
  await assert.rejects(runBackup({ openStore: open, now: new Date('2027-01-01T19:30:00Z') }), /verification failed/);
  assert.equal(fake.calls.delete.length, 0);
});

test('the run token is bound to the secret and the day', () => {
  const token = runToken('secret-for-tests', '2027-01-01');
  assert.ok(validRunToken('secret-for-tests', '2027-01-01', token));
  assert.ok(!validRunToken('secret-for-tests', '2027-01-02', token));
  assert.ok(!validRunToken('other-secret', '2027-01-01', token));
  assert.ok(!validRunToken('', '2027-01-01', token) && !validRunToken('secret-for-tests', '2027-01-01', ''));
});

test('the endpoints are admin-only, same-origin for writes, and contain no restore path', async () => {
  const [api, bg, daily, toml, sw, html, js, pdb] = await Promise.all(['netlify/functions/backup.mjs', 'netlify/functions/backup-run-background.mjs', 'netlify/functions/backup-daily.mjs', 'netlify.toml', 'service-worker.js', 'backup.html', 'backup.js', 'patients-db.html'].map(read));
  assert.match(api, /requireUser\(request\)/);
  assert.match(api, /role !== 'admin'\) return reply\(\{ error: 'Admin role required' \}, 403\)/);
  assert.match(api, /request\.method !== 'GET' && !sameOriginRequest\(request\)/);
  assert.doesNotMatch(api + bg, /restore/i);
  assert.match(bg, /validRunToken\(secret, dateKey, request\.headers\.get\('x-backup-token'\)\)/);
  assert.match(daily, /schedule: '30 19 \* \* \*'/);
  assert.match(toml, /from = "\/api\/backup"\n\s+to = "\/\.netlify\/functions\/backup"/);
  for (const file of ['backup.html', 'backup.js', 'backup.css']) assert.match(sw, new RegExp(`'\\./${file.replace('.', '\\.')}'`));
  assert.match(html, /<html lang="ar" dir="rtl"/);
  assert.match(html, /type="password" autocomplete="new-password"/);
  assert.doesNotMatch(html, /https?:\/\//, 'no external resources');
  assert.doesNotMatch(js, /localStorage\.setItem\([^)]*pass/i, 'the passphrase is never stored');
  assert.match(js, /attempt < 6/, 'bounded checks, no endless polling');
  assert.match(pdb, /href="\.\/backup\.html"/);
});
