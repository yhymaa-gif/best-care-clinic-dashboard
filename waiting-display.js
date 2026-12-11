// شاشة العيادة (عرض الدور) بقالب المسودة المعتمد. لا تتصل بالخادم إطلاقًا: لوحة العيادة المفتوحة في المتصفح نفسه
// ترسل لقطة مختصرة (الاسم الأول، الوقت، الحالة) عبر BroadcastChannel. لا أرقام ملفات ولا جوالات ولا هويات.
(() => {
  'use strict';
  const ENGINE = window.BestCareEngine, TPL = window.BestCareTemplates, root = document.getElementById('wdRoot');
  if (!ENGINE || !TPL || !root) return;
  const EXPECTED_MINUTES = 30;
  const clinic = new URLSearchParams(location.search).get('clinic') || '';
  // زر العودة: يغلق التبويب إن فُتح من اللوحة، وإلا يعود للداشبورد
  const back = document.getElementById('wdBackBtn');
  if (back) {
    back.href = `./index.html?${new URLSearchParams({ view: 'admin', ...(clinic ? { clinic } : {}) }).toString()}`;
    back.addEventListener('click', event => { if (window.opener && !window.opener.closed) { event.preventDefault(); window.close(); } });
  }
  let snapshot = null, lastAt = 0;
  const style = document.createElement('style');
  style.textContent = TPL.css.split('\n').map(rule => rule.startsWith('@') ? rule : rule.split(',').map(sel => `.v2-root ${sel.trim()}`).join(',')).join('\n');
  document.head.append(style);
  const pad = v => String(v).padStart(2, '0');
  const mmss = sec => { const s = Math.max(0, Math.floor(sec)), h = Math.floor(s / 3600); return (h ? h + ':' + pad(Math.floor(s % 3600 / 60)) : pad(Math.floor(s / 60))) + ':' + pad(s % 60); };
  const DAYS_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const toggleFs = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
  function values() {
    const en = snapshot?.lang === 'en', T = (ar, e) => en ? e : ar, d = new Date(), nowMs = Date.now(), fs = Boolean(document.fullscreenElement);
    document.documentElement.lang = en ? 'en' : 'ar'; document.documentElement.dir = en ? 'ltr' : 'rtl';
    const stale = snapshot && nowMs - lastAt > 90000;
    const items = snapshot ? snapshot.items : [];
    const sinceAppointment = item => { const m = /^(\d{1,2}):(\d{2})/.exec(item.time || ''); if (!m) return 0; const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), +m[1], +m[2]).getTime(); return (nowMs - at) / 1000; };
    const waited = item => item.arrivedAt ? (nowMs - item.arrivedAt) / 1000 : 0;
    const active = items.find(item => item.status === 'active');
    const arrived = items.filter(item => ['arrived', 'early_arrival', 'asks_delay'].includes(item.status)).sort((a, b) => (a.arrivedAt || Infinity) - (b.arrivedAt || Infinity));
    const notArrived = items.filter(item => ['waiting', 'late'].includes(item.status));
    const done = items.filter(item => item.status === 'done');
    const upcoming = [...arrived, ...notArrived];
    const inRoom = active?.startedAt ? (nowMs - active.startedAt) / 1000 : 0, over = inRoom > EXPECTED_MINUTES * 60;
    const empty = { name: '—', timer: '--:--', sub: '' };
    const card = item => item ? { name: item.first, timer: item.arrivedAt ? mmss(waited(item)) : item.time || '--:--', sub: `${T('الموعد', 'Appointment')} ${item.time || '—'} · ${item.arrivedAt ? T('وقت الانتظار', 'waiting time') : T('لم يصل بعد', 'not arrived yet')}` } : empty;
    const row = item => {
      if (item.status === 'done') return { name: item.first, status: T('مكتمل', 'Completed'), tone: '#2e7dd1', bg: '#eef5fd', line: '#cfe0f5', timer: item.visitMinutes ? `${item.visitMinutes} ${T('د', 'min')}` : '—', sub: T('مدة الزيارة', 'Visit duration') };
      if (item.arrivedAt && item.status !== 'active') return { name: item.first, status: T('وصل', 'Arrived'), tone: '#1f9d63', bg: '#e9f7ef', line: '#c4e8d3', timer: mmss(waited(item)), sub: `${T('الموعد', 'Appointment')} ${item.time || '—'} · ${T('ينتظر', 'waiting')}` };
      if (item.status === 'late') return { name: item.first, status: T('متأخر', 'Late'), tone: '#d0583f', bg: '#fdeeea', line: '#f4cfc6', timer: '+' + mmss(Math.max(0, sinceAppointment(item))), sub: `${T('الموعد', 'Appointment')} ${item.time || '—'} · ${T('لم يصل', 'not arrived')}` };
      if (soonIds.has(item)) { const since = soonIds.get(item); return { name: item.first, status: since >= 0 ? T('حان موعده', 'Due now') : T(`بعد ${Math.ceil(-since / 60)} د`, `In ${Math.ceil(-since / 60)} min`), tone: '#e0a020', bg: '#fff6e3', line: '#f3dca8', timer: item.time || '--:--', sub: T('موعد قريب — استعد', 'Appointment soon — get ready') }; }
      return { name: item.first, status: T('بانتظار الوصول', 'Awaiting arrival'), tone: '#6f8a7e', bg: '#f4f7f6', line: '#dde6e2', timer: item.time || '--:--', sub: T('الموعد القادم', 'Upcoming appointment') };
    };
    // الساعة تتفاعل مع المواعيد: أحمر لموعد فات ولم يصل صاحبه، برتقالي لموعد خلال 5 دقائق (وينبض عند حلوله)، أخضر في غير ذلك
    // تنبيهات المرضى كلها على الساعة: كل متأخر، وكل موعد خلال 5 دقائق أو حلّ الآن، وتجاوز الزيارة الحالية للوقت.
    // إن تعددت تتناوب كل 4 ثوانٍ مع عدّاد (1/3)، ولونها بحسب التنبيه المعروض.
    const pendingAll = items.filter(item => ['waiting', 'late'].includes(item.status) && /^\d{1,2}:\d{2}/.test(item.time || '')).map(item => ({ item, since: sinceAppointment(item) })).sort((a, b) => b.since - a.since);
    const soonIds = new Map(pendingAll.filter(entry => entry.since > -300 && entry.since < 60).map(entry => [entry.item, entry.since]));
    const clockState = () => {
      const alerts = [];
      pendingAll.filter(entry => entry.since >= 60 || entry.item.status === 'late' && entry.since >= 0).forEach(entry => alerts.push({ cls: 'is-late', bg: '#fdeeea', fg: '#b3261e', ring: '#d0583f', text: T(`موعد ${entry.item.first} ${entry.item.time} — تأخر ${Math.floor(entry.since / 60)} د`, `${entry.item.first} ${entry.item.time} — ${Math.floor(entry.since / 60)} min late`) }));
      pendingAll.filter(entry => entry.since > -300 && entry.since < 60 && !(entry.item.status === 'late' && entry.since >= 0)).sort((a, b) => b.since - a.since).forEach(entry => alerts.push({ cls: entry.since >= 0 ? 'is-due' : 'is-soon', bg: '#fff4dc', fg: '#8a5a00', ring: '#e0a020', text: entry.since >= 0 ? T(`حان موعد ${entry.item.first}`, `${entry.item.first}'s appointment is now`) : T(`موعد ${entry.item.first} بعد ${Math.ceil(-entry.since / 60)} د`, `${entry.item.first} in ${Math.ceil(-entry.since / 60)} min`) }));
      if (active && over) alerts.push({ cls: 'is-over', bg: '#fdeeea', fg: '#b3261e', ring: '#d0583f', text: T(`زيارة ${active.first} تجاوزت الوقت المتوقع`, `${active.first}'s visit is over time`) });
      if (alerts.length) {
        const k = Math.floor(nowMs / 4000) % alerts.length, a = alerts[k];
        return { clockCls: a.cls, clockBg: a.bg, clockFg: a.fg, clockRing: a.ring, clockNote: alerts.length > 1 ? `${a.text} · (${k + 1}/${alerts.length})` : a.text };
      }
      const nextUp = pendingAll.find(entry => entry.since < 0)?.item || null;
      return { clockCls: '', clockBg: '#e3f6ec', clockFg: '#176344', clockRing: '#1f9d63', clockNote: nextUp ? T(`الموعد القادم ${nextUp.time} — ${nextUp.first}`, `Next ${nextUp.time} — ${nextUp.first}`) : T('لا مواعيد قادمة', 'No upcoming appointments') };
    };
    // الصلاة القادمة وعدّادها، وتنبيه بارز لمدة 45 ثانية عند حلول وقتها (أوقات أبها محسوبة محليًا — prayer-times.js)
    const prayerState = () => {
      const P = window.BestCarePrayer; if (!P) return { prayerText: '', prayerNow: false, prayerAlert: '', prayerCls: '', prayerBg: '#ffffff', prayerFg: '#173d30', prayerRing: '#d5e4dc' };
      const st = P.status(d, 45), soon = st.seconds <= 600;
      const hh = Math.floor(st.seconds / 3600), left = `${hh ? hh + ':' : ''}${pad(Math.floor(st.seconds % 3600 / 60))}:${pad(st.seconds % 60)}`;
      const at = st.next ? `${pad(st.next.at.getHours())}:${pad(st.next.at.getMinutes())}` : '';
      return {
        prayerText: st.next ? T(`${st.label(st.next)} ${at} · بعد ${left}`, `${st.label(st.next, true)} ${at} · in ${left}`) : '',
        prayerNow: Boolean(st.current), prayerAlert: st.current ? T(`🕌 حان الآن وقت صلاة ${st.label(st.current)}`, `🕌 It is now time for ${st.label(st.current, true)} prayer`) : '',
        prayerCls: soon ? 'is-soon' : '', prayerBg: soon ? '#fff4dc' : '#ffffff', prayerFg: soon ? '#8a5a00' : '#173d30', prayerRing: soon ? '#e0a020' : '#cfe5d9'
      };
    };
    const queue = [...upcoming.slice(2), ...done.slice(-4).reverse()].slice(0, 12).map(row);
    const clinicName = snapshot?.clinicName || T('عيادات أفضل عناية', 'Best Care Clinics');
    const selected = /^(\d{4})-(\d{2})-(\d{2})$/.exec(snapshot?.date || ''), day = selected ? new Date(+selected[1], +selected[2] - 1, +selected[3]) : d;
    const dateText = en ? `${DAYS_EN[day.getDay()]} ${day.getDate()} ${MONTHS_EN[day.getMonth()]} ${day.getFullYear()}` : `${DAYS_AR[day.getDay()]} ${day.getDate()} ${MONTHS_AR[day.getMonth()]} ${day.getFullYear()}`;
    const state = !snapshot ? T('بانتظار بيانات لوحة العيادة — افتح هذه الشاشة من لوحة العيادة على الجهاز نفسه', 'Waiting for the clinic dashboard — open this screen from the dashboard on the same device') : stale ? T('انقطع الاتصال بلوحة العيادة — تأكد أنها ما زالت مفتوحة', 'Lost contact with the clinic dashboard — make sure it is still open') : '';
    return {
      fs, clock: pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()), toggleFs,
      fsLabel: fs ? T('خروج من العرض الكامل', 'Exit full screen') : T('عرض شاشة كاملة', 'Full screen'), fsBg: fs ? '#1f9d63' : '#ffffff', fsFg: fs ? '#ffffff' : '#1f8a5c',
      clinicTitle: fs ? `${clinicName} — ${T('شاشة الدور', 'Queue screen')}` : `${T('شاشة العيادة', 'Clinic screen')} · ${clinicName}`, titleSize: fs ? '30px' : '24px',
      dateLine: state ? `${dateText} · ${state}` : dateText,
      t: { now: T('الآن عند الطبيب', 'Now with the dentist'), since: T('منذ دخوله', 'since entering'), next: T('التالي — استعد', 'Next — get ready'), after: T('من بعده', 'After that') },
      now: active ? { name: active.first, timer: active.startedAt ? mmss(inRoom) : '--:--', sub: `${T('الموعد', 'Appointment')} ${active.time || '—'}`, off: Math.round(264 * (1 - Math.min(1, inRoom / (EXPECTED_MINUTES * 60)))), ring: over ? '#c0392b' : inRoom > EXPECTED_MINUTES * 48 ? '#f2b33d' : '#3fcf8e', note: over ? T('تجاوز الوقت المتوقع', 'Over the expected time') : T(`الوقت المتوقع ${EXPECTED_MINUTES} دقيقة`, `Expected ${EXPECTED_MINUTES} minutes`), noteFg: over ? '#b3261e' : '#2d6b52' }
        : { name: T('لا يوجد مريض الآن', 'No patient right now'), timer: '--:--', sub: '', off: 264, ring: '#3fcf8e', note: '', noteFg: '#2d6b52' },
      next: card(upcoming[0]), after: card(upcoming[1]), queue,
      kpis: [{ label: T('في الانتظار', 'Waiting'), n: arrived.length, tone: '#1f9d63' }, { label: T('متأخر', 'Late'), n: items.filter(item => item.status === 'late').length, tone: '#d0583f' }, { label: T('مكتمل اليوم', 'Completed today'), n: done.length, tone: '#2e7dd1' }],
      ...clockState(),
      ...prayerState(),
      footNote: fs ? T('وضع العرض: الاسم الأول فقط، بلا أرقام ملفات أو جوالات', 'Display mode: first names only, no file numbers or phones') : T('يُعرض الاسم الأول فقط حفاظًا على الخصوصية', 'First names only, for privacy')
    };
  }
  const view = ENGINE.mount(root, TPL.display, values);
  let channel = null;
  try { channel = new BroadcastChannel('bestcare-waiting-display'); } catch { /* غير مدعوم: تبقى رسالة الانتظار */ }
  channel?.addEventListener('message', event => {
    const data = event.data;
    if (data?.type !== 'snapshot' || !Array.isArray(data.items) || (clinic && data.clinicId !== clinic)) return;
    snapshot = { lang: data.lang === 'en' ? 'en' : 'ar', date: String(data.date || '').slice(0, 10), clinicName: String(data.clinicName || '').slice(0, 80), items: data.items.slice(0, 60).map(item => ({ first: String(item.first || '').slice(0, 30), time: String(item.time || '').slice(0, 5), status: String(item.status || ''), startedAt: Number(item.startedAt || 0), arrivedAt: Number(item.arrivedAt || 0), visitMinutes: Number(item.visitMinutes || 0) })) };
    lastAt = Date.now(); view.update();
  });
  channel?.postMessage({ type: 'hello', clinicId: clinic });
  document.addEventListener('fullscreenchange', () => view.update());
  setInterval(() => view.update(), 1000);
})();
