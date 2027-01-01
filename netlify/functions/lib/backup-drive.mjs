// رفع النسخة اليومية إلى Google Drive (المرحلة 2، طلب د. يحيى 2027-01-01).
// حسابات الخدمة لا تملك مساحة في Drive الشخصي، لذلك الربط بتفويض OAuth من حساب المالك نفسه
// بصلاحية drive.file فقط: التطبيق لا يرى ولا يمس إلا الملفات التي أنشأها هو.
// الملف المرفوع مشفّر دائمًا بمفتاح BACKUP_ENCRYPTION_KEY من متغيرات Netlify. رمز التحديث يُحفظ مشفّرًا.
import { createCipheriv, createDecipheriv, createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { encryptForDownload, planRetention, snapshotKey } from './backup-model.mjs';

export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
export const DRIVE_FOLDER_NAME = 'BestCare-Backups-Auto';
export const CREDENTIALS_KEY = 'drive/credentials';
export const STATUS_KEY = 'drive/status';
export const MIN_ENCRYPTION_KEY = 20;
const STATE_TTL_MS = 10 * 60 * 1000;

export function driveConfig(env = process.env) {
  const clientId = String(env.GOOGLE_DRIVE_CLIENT_ID || ''); const clientSecret = String(env.GOOGLE_DRIVE_CLIENT_SECRET || '');
  const encryptionKey = String(env.BACKUP_ENCRYPTION_KEY || ''); const sessionSecret = String(env.AUTH_SESSION_SECRET || '');
  const origin = String(env.APP_ORIGIN || env.URL || '');
  return {
    clientId, clientSecret, encryptionKey, sessionSecret, redirectUri: origin ? `${origin}/api/backup-drive` : '',
    configured: Boolean(clientId && clientSecret && sessionSecret && origin && encryptionKey.length >= MIN_ENCRYPTION_KEY),
    missing: [!clientId && 'GOOGLE_DRIVE_CLIENT_ID', !clientSecret && 'GOOGLE_DRIVE_CLIENT_SECRET', encryptionKey.length < MIN_ENCRYPTION_KEY && 'BACKUP_ENCRYPTION_KEY'].filter(Boolean),
  };
}

// حالة التفويض: مرتبطة بالمستخدم والوقت وموقّعة، فلا يُقبل رجوع من Google لم يبدأه هذا المدير خلال 10 دقائق.
export function makeState(secret, username, now = Date.now()) {
  const nonce = randomBytes(8).toString('hex');
  return `${now}.${nonce}.${createHmac('sha256', secret).update(`drive-state:${now}:${nonce}:${username}`).digest('hex')}`;
}
export function validState(secret, username, state, now = Date.now()) {
  const [at, nonce, mac] = String(state || '').split('.');
  if (!secret || !/^\d+$/.test(at || '') || !nonce || !mac) return false;
  if (now - Number(at) > STATE_TTL_MS || Number(at) > now + 60000) return false;
  const expected = Buffer.from(createHmac('sha256', secret).update(`drive-state:${at}:${nonce}:${username}`).digest('hex')); const given = Buffer.from(mac);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function consentUrl(config, state) {
  const query = new URLSearchParams({ client_id: config.clientId, redirect_uri: config.redirectUri, response_type: 'code', scope: DRIVE_SCOPE, access_type: 'offline', prompt: 'consent', state });
  return `https://accounts.google.com/o/oauth2/v2/auth?${query}`;
}

// رمز التحديث لا يُحفظ نصًا: AES-256-GCM بمفتاح مشتق من سر الجلسات (موجود في متغيرات Netlify فقط).
export function sealSecret(value, sessionSecret) {
  const salt = randomBytes(16); const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', scryptSync(`drive-token:${sessionSecret}`, salt, 32), iv);
  const data = Buffer.concat([cipher.update(String(value), 'utf8'), cipher.final()]);
  return Buffer.concat([salt, iv, cipher.getAuthTag(), data]).toString('base64');
}
export function openSecret(sealed, sessionSecret) {
  const bytes = Buffer.from(String(sealed || ''), 'base64');
  const decipher = createDecipheriv('aes-256-gcm', scryptSync(`drive-token:${sessionSecret}`, bytes.subarray(0, 16), 32), bytes.subarray(16, 28));
  decipher.setAuthTag(bytes.subarray(28, 44));
  return Buffer.concat([decipher.update(bytes.subarray(44)), decipher.final()]).toString('utf8');
}

async function tokenRequest(fetchImpl, params) {
  const response = await fetchImpl('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(params).toString() });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Google token error: ${data.error || response.status}`);
  return data;
}
export const exchangeCode = (fetchImpl, config, code) => tokenRequest(fetchImpl, { code, client_id: config.clientId, client_secret: config.clientSecret, redirect_uri: config.redirectUri, grant_type: 'authorization_code' });
export const refreshAccess = (fetchImpl, config, refreshToken) => tokenRequest(fetchImpl, { refresh_token: refreshToken, client_id: config.clientId, client_secret: config.clientSecret, grant_type: 'refresh_token' });

async function driveJson(fetchImpl, accessToken, url, options = {}) {
  const response = await fetchImpl(url, { ...options, headers: { authorization: `Bearer ${accessToken}`, ...(options.headers || {}) } });
  if (response.status === 204) return {};
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Google Drive error: ${data?.error?.message || response.status}`);
  return data;
}

export async function ensureFolder(fetchImpl, accessToken, knownId) {
  if (knownId) {
    const found = await driveJson(fetchImpl, accessToken, `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(knownId)}?fields=id,trashed`).catch(() => null);
    if (found?.id && !found.trashed) return found.id;
  }
  const created = await driveJson(fetchImpl, accessToken, 'https://www.googleapis.com/drive/v3/files?fields=id', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: DRIVE_FOLDER_NAME, mimeType: 'application/vnd.google-apps.folder' }),
  });
  return created.id;
}

export const driveFileName = dateKey => `bestcare-backup-${dateKey}.bcbk`;
export const dateOfDriveFile = name => (String(name || '').match(/^bestcare-backup-(\d{4}-\d{2}-\d{2})\.bcbk$/) || [])[1] || '';

export async function uploadFile(fetchImpl, accessToken, folderId, name, bytes) {
  const boundary = `bcbk${randomBytes(12).toString('hex')}`;
  const head = `--${boundary}\r\ncontent-type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name, parents: [folderId] })}\r\n--${boundary}\r\ncontent-type: application/octet-stream\r\n\r\n`;
  const body = Buffer.concat([Buffer.from(head, 'utf8'), Buffer.from(bytes), Buffer.from(`\r\n--${boundary}--`, 'utf8')]);
  return driveJson(fetchImpl, accessToken, 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,size', { method: 'POST', headers: { 'content-type': `multipart/related; boundary=${boundary}` }, body });
}

export async function listFolder(fetchImpl, accessToken, folderId) {
  const query = new URLSearchParams({ q: `'${folderId}' in parents and trashed = false`, fields: 'files(id,name)', pageSize: '200' });
  return (await driveJson(fetchImpl, accessToken, `https://www.googleapis.com/drive/v3/files?${query}`)).files || [];
}

// يرفع نسخة اليوم مشفّرة، ثم يطبّق نفس قاعدة الاحتفاظ على ملفات المجلد (ملفات هذا التطبيق فقط).
export async function uploadSnapshotToDrive({ fetchImpl = fetch, config, backupStore, dateKey, body, now = new Date() }) {
  const saved = await backupStore.get(CREDENTIALS_KEY, { type: 'json' }).catch(() => null);
  if (!config.configured) return { ok: false, skipped: 'not-configured' };
  if (!saved?.refresh) return { ok: false, skipped: 'not-connected' };
  const { access_token: accessToken } = await refreshAccess(fetchImpl, config, openSecret(saved.refresh, config.sessionSecret));
  const folderId = await ensureFolder(fetchImpl, accessToken, saved.folderId);
  if (folderId !== saved.folderId) await backupStore.setJSON(CREDENTIALS_KEY, { ...saved, folderId });
  const name = driveFileName(dateKey);
  const existing = await listFolder(fetchImpl, accessToken, folderId);
  const uploaded = await uploadFile(fetchImpl, accessToken, folderId, name, encryptForDownload(body, config.encryptionKey));
  // نسخة اليوم السابقة بنفس الاسم تُزال بعد نجاح الرفع الجديد فقط.
  const stale = existing.filter(file => file.name === name && file.id !== uploaded.id);
  const byKey = new Map(existing.filter(file => dateOfDriveFile(file.name) && file.name !== name).map(file => [snapshotKey(dateOfDriveFile(file.name)), file]));
  const { remove } = planRetention([...byKey.keys(), snapshotKey(dateKey)]);
  const toDelete = [...stale, ...remove.map(key => byKey.get(key)).filter(Boolean)];
  for (const file of toDelete) await driveJson(fetchImpl, accessToken, `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(file.id)}`, { method: 'DELETE' });
  return { ok: true, fileName: name, fileId: uploaded.id, removed: toDelete.length, at: now.toISOString() };
}
