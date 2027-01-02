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

// ——— المرحلة 2: الرفع إلى Google Drive (بخادم Google مصطنع، بلا اتصال حقيقي) ———
import {
  CREDENTIALS_KEY, STATUS_KEY, DRIVE_SCOPE, consentUrl, dateOfDriveFile, driveConfig, driveFileName, makeState, openSecret, sealSecret, uploadSnapshotToDrive, validState,
} from '../netlify/functions/lib/backup-drive.mjs';

const ENV = { GOOGLE_DRIVE_CLIENT_ID: 'client-id-for-tests', GOOGLE_DRIVE_CLIENT_SECRET: 'client-secret-for-tests', BACKUP_ENCRYPTION_KEY: 'synthetic-encryption-key-123', AUTH_SESSION_SECRET: 'session-secret-for-tests', APP_ORIGIN: 'https://example.test' };

function fakeGoogle(initial = []) {
  const files = new Map(initial.map((name, index) => [`old-${index}`, { id: `old-${index}`, name, body: Buffer.from('old') }]));
  const log = []; let folder = null; let next = 0;
  const json = (data, status = 200) => ({ ok: status < 300, status, json: async () => data });
  const fetchImpl = async (url, options = {}) => {
    const method = options.method || 'GET'; log.push(`${method} ${String(url).split('?')[0]}`);
    if (String(url).startsWith('https://oauth2.googleapis.com/token')) {
      const params = new URLSearchParams(options.body);
      return params.get('refresh_token') === 'refresh-token-for-tests' ? json({ access_token: 'access-for-tests' }) : json({ error: 'invalid_grant' }, 400);
    }
    if (options.headers?.authorization !== 'Bearer access-for-tests') return json({ error: { message: 'unauthorized' } }, 401);
    if (String(url).includes('/upload/drive/v3/files')) {
      const body = Buffer.from(options.body); const meta = JSON.parse(body.toString('utf8').split('\r\n\r\n')[1].split('\r\n--')[0]);
      const id = `new-${next += 1}`; files.set(id, { id, name: meta.name, parents: meta.parents, body }); return json({ id, name: meta.name });
    }
    if (method === 'POST') { folder = 'folder-1'; return json({ id: folder }); }
    if (method === 'DELETE') { files.delete(decodeURIComponent(String(url).split('/').pop())); return { ok: true, status: 204, json: async () => ({}) }; }
    if (String(url).includes('/files?')) return json({ files: [...files.values()].map(({ id, name }) => ({ id, name })) });
    return json(folder ? { id: folder, trashed: false } : { error: { message: 'not found' } }, folder ? 200 : 404);
  };
  return { fetchImpl, files, log, folder: () => folder };
}

test('Drive upload needs the three Netlify variables and a strong encryption key', () => {
  assert.equal(driveConfig(ENV).configured, true);
  assert.equal(driveConfig(ENV).redirectUri, 'https://example.test/api/backup-drive');
  assert.deepEqual(driveConfig({ ...ENV, BACKUP_ENCRYPTION_KEY: 'short' }).missing, ['BACKUP_ENCRYPTION_KEY']);
  assert.equal(driveConfig({ AUTH_SESSION_SECRET: 'x', APP_ORIGIN: 'https://example.test' }).configured, false);
  const url = new URL(consentUrl(driveConfig(ENV), 'state-value'));
  assert.equal(url.searchParams.get('scope'), DRIVE_SCOPE);
  assert.equal(DRIVE_SCOPE, 'https://www.googleapis.com/auth/drive.file', 'narrowest scope: only files the app creates');
  assert.equal(url.searchParams.get('access_type'), 'offline');
});

test('the consent state is bound to the admin, signed, and expires in ten minutes', () => {
  const now = Date.parse('2027-01-01T10:00:00Z');
  const state = makeState('session-secret-for-tests', 'admin1', now);
  assert.ok(validState('session-secret-for-tests', 'admin1', state, now + 60000));
  assert.ok(!validState('session-secret-for-tests', 'admin2', state, now + 60000));
  assert.ok(!validState('other-secret', 'admin1', state, now + 60000));
  assert.ok(!validState('session-secret-for-tests', 'admin1', state, now + 11 * 60000));
  assert.ok(!validState('session-secret-for-tests', 'admin1', `${state}0`, now) && !validState('session-secret-for-tests', 'admin1', '', now));
});

test('the refresh token is stored sealed, never as plain text', () => {
  const sealed = sealSecret('refresh-token-for-tests', 'session-secret-for-tests');
  assert.ok(!Buffer.from(sealed, 'base64').includes(Buffer.from('refresh-token')));
  assert.equal(openSecret(sealed, 'session-secret-for-tests'), 'refresh-token-for-tests');
  assert.throws(() => openSecret(sealed, 'another-secret'));
});

test('a backup run uploads an encrypted file to Drive, replaces the same day, and prunes old files', async () => {
  const fake = fakeBlobs({ 'clinic-dashboard-days': { d1: '{"synthetic":true}' } });
  const store = fake.open(BACKUP_STORE);
  store.setJSON = async (key, value) => store.set(key, JSON.stringify(value));
  const jsonGet = store.get; store.get = async (key, options) => { const raw = await jsonGet(key); return options?.type === 'json' ? (raw ? JSON.parse(Buffer.from(raw).toString('utf8')) : null) : raw; };
  const open = name => (name === BACKUP_STORE ? store : fake.open(name));
  await store.setJSON(CREDENTIALS_KEY, { refresh: sealSecret('refresh-token-for-tests', ENV.AUTH_SESSION_SECRET) });
  const old = Array.from({ length: 40 }, (_, i) => driveFileName(new Date(Date.UTC(2026, 10, 20) + i * 86400000).toISOString().slice(0, 10)));
  const google = fakeGoogle([...old, driveFileName('2027-01-01'), 'my-private-file.txt']);
  const result = await runBackup({ openStore: open, now: new Date('2027-01-01T19:30:00Z'), drive: { fetchImpl: google.fetchImpl, config: driveConfig(ENV) } });
  assert.equal(result.drive.ok, true);
  assert.equal(result.drive.fileName, 'bestcare-backup-2027-01-01.bcbk');
  const names = [...google.files.values()].map(file => file.name);
  assert.equal(names.filter(name => name === 'bestcare-backup-2027-01-01.bcbk').length, 1, 'the same day is replaced, not duplicated');
  assert.ok(names.includes('my-private-file.txt'), 'a file that is not a backup is never deleted');
  assert.ok(names.filter(name => dateOfDriveFile(name)).length <= 14 + 8);
  const uploaded = [...google.files.values()].find(file => file.id.startsWith('new-'));
  assert.deepEqual(uploaded.parents, ['folder-1']);
  assert.ok(!uploaded.body.includes(Buffer.from('synthetic')), 'the uploaded file is encrypted');
  const payload = uploaded.body.subarray(uploaded.body.indexOf(Buffer.from('BCBK1')), uploaded.body.lastIndexOf(Buffer.from('\r\n--')));
  assert.equal(unpackSnapshot(decryptDownload(payload, ENV.BACKUP_ENCRYPTION_KEY)).entries, 1);
  const status = await store.get(STATUS_KEY, { type: 'json' });
  assert.equal(status.ok, true);
  assert.equal((await store.get(CREDENTIALS_KEY, { type: 'json' })).folderId, 'folder-1');
});

test('a Drive failure never fails the local backup, and an unconnected Drive is skipped quietly', async () => {
  const fake = fakeBlobs({ 'clinic-dashboard-days': { d1: '{}' } });
  const store = fake.open(BACKUP_STORE);
  store.setJSON = async (key, value) => store.set(key, JSON.stringify(value));
  const jsonGet = store.get; store.get = async (key, options) => { const raw = await jsonGet(key); return options?.type === 'json' ? (raw ? JSON.parse(Buffer.from(raw).toString('utf8')) : null) : raw; };
  const open = name => (name === BACKUP_STORE ? store : fake.open(name));
  const skipped = await runBackup({ openStore: open, now: new Date('2027-01-01T19:30:00Z'), drive: { fetchImpl: fakeGoogle().fetchImpl, config: driveConfig(ENV) } });
  assert.equal(skipped.drive.skipped, 'not-connected');
  assert.equal(await store.get(STATUS_KEY, { type: 'json' }), null);
  await store.setJSON(CREDENTIALS_KEY, { refresh: sealSecret('a-revoked-token', ENV.AUTH_SESSION_SECRET) });
  const failed = await runBackup({ openStore: open, now: new Date('2027-01-02T19:30:00Z'), drive: { fetchImpl: fakeGoogle().fetchImpl, config: driveConfig(ENV) } });
  assert.equal(failed.key, 'daily/2027-01-02.json.gz');
  assert.equal(failed.drive.ok, false);
  assert.match(failed.drive.error, /invalid_grant/);
  assert.equal((await store.get(STATUS_KEY, { type: 'json' })).ok, false);
});

test('the Drive endpoint is admin-only and keeps secrets out of the page', async () => {
  const [api, js, lib, toml] = await Promise.all(['netlify/functions/backup-drive.mjs', 'backup.js', 'netlify/functions/lib/backup-drive.mjs', 'netlify.toml'].map(read));
  assert.match(api, /requireUser\(request\)/);
  assert.match(api, /role !== 'admin'\) return reply\(\{ error: 'Admin role required' \}, 403\)/);
  assert.match(api, /request\.method !== 'GET' && !sameOriginRequest\(request\)/);
  assert.match(api, /validState\(config\.sessionSecret, username, url\.searchParams\.get\('state'\)\)/);
  assert.match(api, /sealSecret\(tokens\.refresh_token, config\.sessionSecret\)/);
  assert.doesNotMatch(api, /reply\([^)]*refresh/);
  assert.doesNotMatch(lib, /console\.(log|warn)\([^)]*(token|secret)/i);
  assert.match(toml, /from = "\/api\/backup-drive"\n\s+to = "\/\.netlify\/functions\/backup-drive"/);
  assert.match(js, /href="\/api\/backup-drive\?start=1"/);
  assert.doesNotMatch(js, /client_secret|refresh_token/);
});

// ——— السحب إلى لابتوب المالك ———
import { authorized } from '../netlify/functions/backup-export.mjs';

test('the laptop export needs a long service token and always returns an encrypted file', async () => {
  const token = 'a'.repeat(40);
  assert.ok(authorized(token, token));
  assert.ok(!authorized(token, `${token}b`) && !authorized(token, '') && !authorized('short-token', 'short-token'));
  const [api, script, toml] = await Promise.all(['netlify/functions/backup-export.mjs', 'tools/bestcare-backup-pull.ps1', 'netlify.toml'].map(read));
  assert.match(api, /secret\.length < 32 \|\| key\.length < 20\) return json\(\{ error: 'Backup export is not configured' \}, 503\)/);
  assert.doesNotMatch(api, /access-control-allow-origin/i, 'no cross-origin access from browsers');
  assert.match(toml, /from = "\/api\/backup-export"\n\s+to = "\/\.netlify\/functions\/backup-export"/);
  assert.match(toml, /from = "\/tools\/\*"/, 'the tools folder stays unpublished');
  assert.doesNotMatch(script, /x-backup-token'\s*=\s*'[A-Za-z0-9]/, 'the script holds no token');
  assert.match(script, /Get-FileHash -Path \$temp -Algorithm SHA256/);
  assert.doesNotMatch(script, /Remove-Item (?!\$temp)/, 'old backups are moved, never deleted');
});
