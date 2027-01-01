// النسخ الاحتياطي اليومي (طلب د. يحيى 2027-01-01).
// منطق صرف بلا اتصال: ما الذي يُنسخ، كيف تُسمّى النسخ، أيها يبقى، وكيف يُشفَّر ملف التنزيل.
// مخزن Netlify Blobs لا يحتفظ بإصدارات سابقة، فهذه النسخ هي شبكة الأمان الوحيدة.
import { createCipheriv, createDecipheriv, createHash, randomBytes, scryptSync } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';

export const BACKUP_STORE = 'clinic-backups';
export const SNAPSHOT_VERSION = 1;
export const DAILY_KEEP = 14;
export const WEEKLY_KEEP = 8;
export const MIN_PASSPHRASE = 12;

// بيانات العمل فقط. الجلسات والحضور اللحظي وعدّادات الحدّ واشتراكات التنبيه تُعاد تلقائيًا فلا تُنسخ.
export const BACKUP_STORES = Object.freeze([
  'clinic-dashboard-days',
  'clinic-dashboard-config',
  'clinic-dashboard-auth-users',
  'clinic-dashboard-alerts',
  'clinic-patient-directory',
  'clinic-quick-treatment-plans',
  'clinic-treatment-plans',
  'clinic-treatment-plan-registry',
  'clinic-treatment-plan-consents',
  'clinic-treatment-catalog',
  'clinic-lab-cases',
  'clinic-prescriptions',
  'clinic-root-canal-aftercare',
  'clinic-appointment-requests',
]);

const DATE = /^\d{4}-\d{2}-\d{2}$/;
export const validDateKey = value => DATE.test(String(value || '')) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

export function riyadhDateKey(now = new Date()) {
  return new Date(now.getTime() + 3 * 3600 * 1000).toISOString().slice(0, 10);
}

export const snapshotKey = dateKey => `daily/${dateKey}.json.gz`;
export const dateOfKey = key => (String(key || '').match(/^daily\/(\d{4}-\d{2}-\d{2})\.json\.gz$/) || [])[1] || '';

// أسبوع يبدأ السبت (أسبوع العمل في العيادة): مفتاحه تاريخ سبته.
export function weekKey(dateKey) {
  const date = new Date(`${dateKey}T00:00:00Z`);
  const sinceSaturday = (date.getUTCDay() + 1) % 7;
  date.setUTCDate(date.getUTCDate() - sinceSaturday);
  return date.toISOString().slice(0, 10);
}

// يبقى: آخر 14 نسخة يومية + أحدث نسخة من كل أسبوع لآخر 8 أسابيع. ما عداها يُحذف.
// لا يُحذف شيء إذا كان عدد النسخ الصالحة أقل من 2: لا نترك النظام بلا نسخة.
export function planRetention(keys, { dailyKeep = DAILY_KEEP, weeklyKeep = WEEKLY_KEEP } = {}) {
  const dated = [...new Set(keys)].map(key => ({ key, date: dateOfKey(key) })).filter(item => validDateKey(item.date))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  const keep = new Set(dated.slice(0, dailyKeep).map(item => item.key));
  const weeks = new Map();
  for (const item of dated) { const week = weekKey(item.date); if (!weeks.has(week)) weeks.set(week, item.key); }
  [...weeks.values()].slice(0, weeklyKeep).forEach(key => keep.add(key));
  const remove = dated.length < 2 ? [] : dated.filter(item => !keep.has(item.key)).map(item => item.key);
  return { keep: dated.filter(item => keep.has(item.key)).map(item => item.key), remove };
}

// كل قيمة تُحفظ نصًا إن كانت نصًا سليمًا، وإلا base64 (مثل ملفات PDF) حتى لا يضيع بايت واحد.
export function encodeEntry(buffer) {
  const bytes = Buffer.from(buffer);
  const text = bytes.toString('utf8');
  return Buffer.from(text, 'utf8').equals(bytes) ? { t: text } : { b: bytes.toString('base64') };
}
export const decodeEntry = entry => (typeof entry?.t === 'string' ? Buffer.from(entry.t, 'utf8') : Buffer.from(String(entry?.b || ''), 'base64'));

export function buildSnapshot({ dateKey, createdAt, stores }) {
  const counts = {};
  let entries = 0;
  for (const [name, items] of Object.entries(stores)) { counts[name] = Object.keys(items).length; entries += counts[name]; }
  return { version: SNAPSHOT_VERSION, app: 'best-care-clinic-dashboard', dateKey, createdAt, counts, entries, stores };
}

export function packSnapshot(snapshot) {
  const body = gzipSync(Buffer.from(JSON.stringify(snapshot), 'utf8'), { level: 9 });
  return { body, sha256: createHash('sha256').update(body).digest('hex'), bytes: body.length };
}

export function unpackSnapshot(body) {
  const snapshot = JSON.parse(gunzipSync(Buffer.from(body)).toString('utf8'));
  if (snapshot?.version !== SNAPSHOT_VERSION || typeof snapshot.stores !== 'object' || !snapshot.stores) throw new Error('Unsupported backup snapshot');
  return snapshot;
}

export const snapshotMetadata = (snapshot, packed, extra = {}) => ({
  dateKey: snapshot.dateKey, createdAt: snapshot.createdAt, entries: snapshot.entries, counts: snapshot.counts,
  bytes: packed.bytes, sha256: packed.sha256, complete: true, ...extra,
});

// ملف التنزيل: AES-256-GCM بمفتاح مشتق من عبارة المالك (scrypt). العبارة لا تُحفظ في أي مكان.
// الصيغة: "BCBK1" + salt(16) + iv(12) + tag(16) + ciphertext.
const MAGIC = Buffer.from('BCBK1');
export function encryptForDownload(body, passphrase) {
  const phrase = String(passphrase || '');
  if (phrase.length < MIN_PASSPHRASE) throw new Error('Passphrase too short');
  const salt = randomBytes(16); const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', scryptSync(phrase, salt, 32), iv);
  const data = Buffer.concat([cipher.update(Buffer.from(body)), cipher.final()]);
  return Buffer.concat([MAGIC, salt, iv, cipher.getAuthTag(), data]);
}
export function decryptDownload(file, passphrase) {
  const bytes = Buffer.from(file);
  if (bytes.length < 49 || !bytes.subarray(0, 5).equals(MAGIC)) throw new Error('Not a Best Care backup file');
  const salt = bytes.subarray(5, 21); const iv = bytes.subarray(21, 33); const tag = bytes.subarray(33, 49);
  const decipher = createDecipheriv('aes-256-gcm', scryptSync(String(passphrase || ''), salt, 32), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(bytes.subarray(49)), decipher.final()]);
}

// مقارنة نسخة بالبيانات الحالية قبل أي استرجاع: ماذا سيتغير؟ (قراءة فقط)
export function diffSnapshot(snapshot, current) {
  const result = {};
  for (const name of Object.keys(snapshot.stores)) {
    const saved = snapshot.stores[name] || {}; const live = current[name] || {};
    let same = 0; let changed = 0; let missingNow = 0;
    for (const [key, entry] of Object.entries(saved)) {
      if (!(key in live)) missingNow += 1;
      else if (decodeEntry(entry).equals(decodeEntry(live[key]))) same += 1; else changed += 1;
    }
    const addedSince = Object.keys(live).filter(key => !(key in saved)).length;
    result[name] = { same, changed, missingNow, addedSince };
  }
  return result;
}
