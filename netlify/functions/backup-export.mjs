// سحب النسخة الاحتياطية إلى لابتوب المالك (طلب د. يحيى 2027-01-01: اللابتوب هو الوجهة المفضلة).
// لا جلسة مستخدم هنا لأن الساحب مهمة مجدولة على اللابتوب: الحماية برمز خدمة طويل (BACKUP_EXPORT_TOKEN)
// ومقارنة ثابتة الزمن، والمخرج دائمًا ملف مشفّر بمفتاح BACKUP_ENCRYPTION_KEY. قراءة فقط، لا كتابة ولا حذف.
import { getStore } from '@netlify/blobs';
import { createHash, timingSafeEqual } from 'node:crypto';
import { BACKUP_STORE, dateOfKey, encryptForDownload, snapshotKey, validDateKey } from './lib/backup-model.mjs';

const MAX_DOWNLOAD = 4 * 1024 * 1024;
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export function authorized(secret, given) {
  if (String(secret || '').length < 32 || !given) return false;
  const a = createHash('sha256').update(String(secret)).digest(); const b = createHash('sha256').update(String(given)).digest();
  return timingSafeEqual(a, b);
}

export default async request => {
  if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405);
  const secret = process.env.BACKUP_EXPORT_TOKEN || ''; const key = process.env.BACKUP_ENCRYPTION_KEY || '';
  if (secret.length < 32 || key.length < 20) return json({ error: 'Backup export is not configured' }, 503);
  if (!authorized(secret, request.headers.get('x-backup-token'))) return json({ error: 'Forbidden' }, 403);
  const store = getStore({ name: BACKUP_STORE, consistency: 'strong' });
  const { blobs = [] } = await store.list({ prefix: 'daily/' });
  const dates = blobs.map(blob => dateOfKey(blob.key)).filter(Boolean).sort();
  const url = new URL(request.url);
  if (url.searchParams.get('list') === '1') return json({ dates });
  const wanted = url.searchParams.get('date') || 'latest';
  const date = wanted === 'latest' ? dates[dates.length - 1] : wanted;
  if (!date || !validDateKey(date) || !dates.includes(date)) return json({ error: 'Backup not found' }, 404);
  const data = await store.get(snapshotKey(date), { type: 'arrayBuffer' });
  if (!data) return json({ error: 'Backup not found' }, 404);
  if (data.byteLength > MAX_DOWNLOAD) return json({ error: 'Backup too large for direct download', bytes: data.byteLength }, 413);
  const file = encryptForDownload(Buffer.from(data), key);
  return new Response(file, { status: 200, headers: {
    'content-type': 'application/octet-stream', 'cache-control': 'no-store', 'x-backup-date': date,
    'x-backup-sha256': createHash('sha256').update(file).digest('hex'),
    'content-disposition': `attachment; filename="bestcare-backup-${date}.bcbk"`,
  } });
};
