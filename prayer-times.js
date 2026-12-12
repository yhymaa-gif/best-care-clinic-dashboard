// أوقات الصلاة محسوبة محليًا على الجهاز (طريقة أم القرى): الفجر 18.5°، العشاء بعد المغرب بـ90 دقيقة (120 في رمضان)،
// العصر على المذهب الشافعي (ظل المثل). الموقع الافتراضي: أبها. الحساب تقريبي وقد يختلف دقيقة عن التقويم الرسمي.
(() => {
  'use strict';
  const LAT = 18.2164, LNG = 42.5053, TZ = 3;
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
  const fix = (a, b) => { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; };
  function sun(jd) {
    const D = jd - 2451545.0, g = fix(357.529 + 0.98560028 * D, 360), q = fix(280.459 + 0.98564736 * D, 360);
    const L = fix(q + 1.915 * Math.sin(rad(g)) + 0.020 * Math.sin(rad(2 * g)), 360), e = 23.439 - 0.00000036 * D;
    const RA = fix(deg(Math.atan2(Math.cos(rad(e)) * Math.sin(rad(L)), Math.cos(rad(L)))) / 15, 24);
    return { decl: deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(L)))), eqt: q / 15 - RA };
  }
  const julian = (y, m, d) => { if (m <= 2) { y -= 1; m += 12; } const A = Math.floor(y / 100), B = 2 - A + Math.floor(A / 4); return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5; };
  const isRamadan = date => { try { return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric' }).format(date) === '9'; } catch { return false; } };
  function times(date, lat = LAT, lng = LNG) {
    const jd = julian(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / 360;
    const at = t => { const s = sun(jd + t / 24); return s; };
    const noon = t => fix(12 - at(t).eqt, 24);
    const hourAngle = (angle, t) => { const { decl } = at(t); return deg(Math.acos((-Math.sin(rad(angle)) - Math.sin(rad(decl)) * Math.sin(rad(lat))) / (Math.cos(rad(decl)) * Math.cos(rad(lat))))) / 15; };
    const asrAngle = t => { const { decl } = at(t); return -deg(Math.atan(1 / (1 + Math.tan(rad(Math.abs(lat - decl)))))); };
    const dhuhr = noon(12) + TZ - lng / 15;
    const fajr = dhuhr - hourAngle(18.5, 5), sunrise = dhuhr - hourAngle(0.833, 6), maghrib = dhuhr + hourAngle(0.833, 18), asr = dhuhr + hourAngle(asrAngle(15), 15);
    const isha = maghrib + (isRamadan(date) ? 2 : 1.5);
    const toDate = h => { const total = Math.ceil(h * 60 - 1e-9); const d = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0); d.setMinutes(total); return d; };
    return { fajr: toDate(fajr), sunrise: toDate(sunrise), dhuhr: toDate(dhuhr + 1 / 60), asr: toDate(asr), maghrib: toDate(maghrib), isha: toDate(isha) };
  }
  const NAMES = { fajr: ['الفجر', 'Fajr'], dhuhr: ['الظهر', 'Dhuhr'], jumuah: ['الجمعة', 'Jumuah'], asr: ['العصر', 'Asr'], maghrib: ['المغرب', 'Maghrib'], isha: ['العشاء', 'Isha'] };
  // adjust: تعديل يدوي بالدقائق لكل صلاة (±30) لمطابقة تقويم أم القرى الرسمي
  // الصلاة القادمة، والصلاة التي حلّ وقتها منذ أقل من alertSeconds ثانية (إن وُجدت)
  function status(now = new Date(), alertSeconds = 45, adjust = {}) {
    const list = [];
    for (const offset of [-1, 0, 1]) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset), t = times(day);
      for (const key of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']) list.push({ key: key === 'dhuhr' && day.getDay() === 5 ? 'jumuah' : key, at: new Date(t[key].getTime() + (Math.max(-30, Math.min(30, Number(adjust[key]) || 0)) * 60000)) });
    }
    const ms = now.getTime();
    const next = list.find(p => p.at.getTime() > ms);
    const current = list.filter(p => p.at.getTime() <= ms && ms - p.at.getTime() < alertSeconds * 1000).pop() || null;
    const label = (p, en) => p ? NAMES[p.key][en ? 1 : 0] : '';
    return { next, current, label, seconds: next ? Math.max(0, Math.round((next.at.getTime() - ms) / 1000)) : 0 };
  }
  window.BestCarePrayer = Object.freeze({ times, status });
})();
