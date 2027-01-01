// واجهة النسخ الاحتياطي للإدارة فقط: قائمة النسخ، «انسخ الآن»، وتنزيل نسخة مشفّرة بعبارة المالك.
// لا يوجد استرجاع هنا عمدًا: الاسترجاع كتابة على بيانات حقيقية ويحتاج خطة منفصلة.
import { getStore } from '@netlify/blobs';
import { apiHeaders, requireUser, sameOriginRequest } from './lib/session.mjs';
import { BACKUP_STORE, MIN_PASSPHRASE, dateOfKey, encryptForDownload, riyadhDateKey } from './lib/backup-model.mjs';
import { listSnapshots, runToken } from './lib/backup-run.mjs';
import { CREDENTIALS_KEY, STATUS_KEY, driveConfig } from './lib/backup-drive.mjs';

const headers = apiHeaders('GET,POST,OPTIONS');
const reply = (data, status = 200) => new Response(JSON.stringify(data), { status, headers });
const MAX_DOWNLOAD = 4 * 1024 * 1024;
const backups = () => getStore({ name: BACKUP_STORE, consistency: 'strong' });

export default async request => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (!['GET', 'POST'].includes(request.method)) return reply({ error: 'Method not allowed' }, 405);
  if (request.method !== 'GET' && !sameOriginRequest(request)) return reply({ error: 'Invalid request origin' }, 403);
  const auth = await requireUser(request);
  if (!auth.ok) return reply({ error: auth.error }, auth.status);
  if (auth.user?.role !== 'admin') return reply({ error: 'Admin role required' }, 403);

  if (request.method === 'GET') {
    const snapshots = await listSnapshots(backups());
    const config = driveConfig();
    const [credentials, last] = await Promise.all([backups().get(CREDENTIALS_KEY, { type: 'json' }).catch(() => null), backups().get(STATUS_KEY, { type: 'json' }).catch(() => null)]);
    const drive = { configured: config.configured, missing: config.missing, connected: Boolean(credentials?.refresh), connectedAt: credentials?.connectedAt || '', last: last || null };
    return reply({ snapshots, today: riyadhDateKey(), schedule: '22:30 Asia/Riyadh', minPassphrase: MIN_PASSPHRASE, drive });
  }

  let body = {};
  try { body = await request.json(); } catch { return reply({ error: 'Invalid JSON' }, 400); }

  if (body.action === 'run') {
    const origin = process.env.URL || new URL(request.url).origin;
    const secret = process.env.AUTH_SESSION_SECRET || '';
    if (!secret) return reply({ error: 'Backup is not configured' }, 503);
    const dateKey = riyadhDateKey();
    const response = await fetch(`${origin}/.netlify/functions/backup-run-background`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-backup-token': runToken(secret, dateKey) },
      body: JSON.stringify({ dateKey, trigger: 'manual' }),
    }).catch(() => null);
    if (!response || response.status !== 202) return reply({ error: 'Backup could not start' }, 502);
    return reply({ started: true, dateKey }, 202);
  }

  if (body.action === 'download') {
    const key = String(body.key || '');
    if (!dateOfKey(key)) return reply({ error: 'Unknown backup' }, 400);
    if (String(body.passphrase || '').length < MIN_PASSPHRASE) return reply({ error: 'Passphrase too short', minPassphrase: MIN_PASSPHRASE }, 400);
    const data = await backups().get(key, { type: 'arrayBuffer' });
    if (!data) return reply({ error: 'Backup not found' }, 404);
    if (data.byteLength > MAX_DOWNLOAD) return reply({ error: 'Backup too large for direct download', bytes: data.byteLength }, 413);
    const file = encryptForDownload(Buffer.from(data), body.passphrase);
    return new Response(file, { status: 200, headers: {
      ...headers, 'content-type': 'application/octet-stream',
      'content-disposition': `attachment; filename="bestcare-backup-${dateOfKey(key)}.bcbk"`,
    } });
  }

  return reply({ error: 'Unknown action' }, 400);
};
