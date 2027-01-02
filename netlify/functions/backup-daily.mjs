// نسخة احتياطية يومية (طلب د. يحيى 2027-01-01). دالة مجدولة: 22:30 بتوقيت الرياض بعد نهاية الدوام.
// تعمل على النشر الإنتاجي فقط. استدعاء واحد يوميًا يوقظ دالة الخلفية صاحبة المهلة الطويلة.
import { riyadhDateKey } from './lib/backup-model.mjs';
import { runToken } from './lib/backup-run.mjs';

export default async () => {
  const origin = process.env.URL || process.env.APP_ORIGIN || '';
  const secret = process.env.AUTH_SESSION_SECRET || '';
  if (!origin || !secret) { console.warn('backup skipped: site URL or session secret missing'); return; }
  const dateKey = riyadhDateKey();
  try {
    const response = await fetch(`${origin}/.netlify/functions/backup-run-background`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-backup-token': runToken(secret, dateKey) },
      body: JSON.stringify({ dateKey, trigger: 'schedule' }),
    });
    console.log('backup trigger', response.status);
  } catch (error) { console.warn('backup trigger failed', error?.message); }
};

export const config = { schedule: '30 19 * * *' };
