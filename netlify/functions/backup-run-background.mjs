// دالة خلفية (مهلة طويلة): تقرأ كل المخازن وتكتب النسخة. لا تُقبل إلا برمز مشتق من سر الجلسات لليوم الحالي.
import { getStore } from '@netlify/blobs';
import { riyadhDateKey } from './lib/backup-model.mjs';
import { runBackup, validRunToken } from './lib/backup-run.mjs';

export default async request => {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  const secret = process.env.AUTH_SESSION_SECRET || '';
  const dateKey = riyadhDateKey();
  if (!validRunToken(secret, dateKey, request.headers.get('x-backup-token'))) return new Response(null, { status: 403 });
  let trigger = 'schedule';
  try { trigger = (await request.json())?.trigger === 'manual' ? 'manual' : 'schedule'; } catch { /* جسم فارغ */ }
  try {
    const result = await runBackup({ openStore: name => getStore({ name, consistency: 'strong' }), trigger, drive: { fetchImpl: fetch } });
    console.log('backup done', JSON.stringify(result));
  } catch (error) { console.error('backup failed', error?.message); }
  return new Response(null, { status: 202 });
};
