// ملخص التنبيهات غير العاجلة رأس كل ساعة (طلب د. يحيى 2026-12-27).
// دالة مجدولة: لا تُستدعى برابط، وتعمل على النشر الإنتاجي فقط. استدعاء واحد كل ساعة (24 يوميًا).
import { sendDigest } from './lib/push.mjs';

export default async () => {
  try { const result = await sendDigest(); console.log('push digest', JSON.stringify(result)); }
  catch (error) { console.warn('push digest failed', error?.message); }
};

export const config = { schedule: '0 * * * *' };
