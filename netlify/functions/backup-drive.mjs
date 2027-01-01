// ربط Google Drive بالنسخ الاحتياطي (الإدارة فقط): بدء التفويض، استقبال الرجوع من Google، وفصل الربط.
// المدير يوافق بنفسه في صفحة Google؛ لا كلمة مرور تمر من هنا. رمز التحديث يُحفظ مشفّرًا في مخزن النسخ.
import { getStore } from '@netlify/blobs';
import { apiHeaders, requireUser, sameOriginRequest } from './lib/session.mjs';
import { BACKUP_STORE } from './lib/backup-model.mjs';
import { CREDENTIALS_KEY, STATUS_KEY, consentUrl, driveConfig, exchangeCode, makeState, sealSecret, validState } from './lib/backup-drive.mjs';

const headers = apiHeaders('GET,POST,OPTIONS');
const reply = (data, status = 200) => new Response(JSON.stringify(data), { status, headers });
const go = location => new Response(null, { status: 302, headers: { location, 'cache-control': 'no-store' } });
const backups = () => getStore({ name: BACKUP_STORE, consistency: 'strong' });

export default async request => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (!['GET', 'POST'].includes(request.method)) return reply({ error: 'Method not allowed' }, 405);
  if (request.method !== 'GET' && !sameOriginRequest(request)) return reply({ error: 'Invalid request origin' }, 403);
  const auth = await requireUser(request);
  if (!auth.ok) return reply({ error: auth.error }, auth.status);
  if (auth.user?.role !== 'admin') return reply({ error: 'Admin role required' }, 403);
  const config = driveConfig();
  const username = String(auth.user?.username || auth.user?.id || '');

  if (request.method === 'POST') {
    let body = {};
    try { body = await request.json(); } catch { return reply({ error: 'Invalid JSON' }, 400); }
    if (body.action !== 'disconnect') return reply({ error: 'Unknown action' }, 400);
    await backups().delete(CREDENTIALS_KEY); await backups().delete(STATUS_KEY);
    return reply({ connected: false });
  }

  const url = new URL(request.url);
  if (!config.configured) return go('/backup.html?drive=not-configured');
  if (url.searchParams.get('start') === '1') return go(consentUrl(config, makeState(config.sessionSecret, username)));
  const code = url.searchParams.get('code');
  if (!code || !validState(config.sessionSecret, username, url.searchParams.get('state'))) return go('/backup.html?drive=denied');
  try {
    const tokens = await exchangeCode(fetch, config, code);
    if (!tokens.refresh_token) return go('/backup.html?drive=no-refresh');
    await backups().setJSON(CREDENTIALS_KEY, { refresh: sealSecret(tokens.refresh_token, config.sessionSecret), connectedAt: new Date().toISOString(), by: username });
    return go('/backup.html?drive=ok');
  } catch (error) { console.warn('drive connect failed', error?.message); return go('/backup.html?drive=failed'); }
};
