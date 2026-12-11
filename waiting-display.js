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
      if (item.status === 'done') return { name: item.first, status: T('مكتمل', 'Completed'), tone: '#5aa9e6', timer: item.visitMinutes ? `${item.visitMinutes} ${T('د', 'min')}` : '—', sub: T('مدة الزيارة', 'Visit duration') };
      if (item.arrivedAt && item.status !== 'active') return { name: item.first, status: T('وصل', 'Arrived'), tone: '#3fcf8e', timer: mmss(waited(item)), sub: `${T('الموعد', 'Appointment')} ${item.time || '—'} · ${T('ينتظر', 'waiting')}` };
      if (item.status === 'late') return { name: item.first, status: T('متأخر', 'Late'), tone: '#f2b33d', timer: '+' + mmss(Math.max(0, sinceAppointment(item))), sub: `${T('الموعد', 'Appointment')} ${item.time || '—'} · ${T('لم يصل', 'not arrived')}` };
      return { name: item.first, status: T('بانتظار الوصول', 'Awaiting arrival'), tone: '#9fb3a9', timer: item.time || '--:--', sub: T('الموعد القادم', 'Upcoming appointment') };
    };
    const queue = [...upcoming.slice(2), ...done.slice(-4).reverse()].slice(0, 12).map(row);
    const clinicName = snapshot?.clinicName || T('عيادات أفضل عناية', 'Best Care Clinics');
    const selected = /^(\d{4})-(\d{2})-(\d{2})$/.exec(snapshot?.date || ''), day = selected ? new Date(+selected[1], +selected[2] - 1, +selected[3]) : d;
    const dateText = en ? `${DAYS_EN[day.getDay()]} ${day.getDate()} ${MONTHS_EN[day.getMonth()]} ${day.getFullYear()}` : `${DAYS_AR[day.getDay()]} ${day.getDate()} ${MONTHS_AR[day.getMonth()]} ${day.getFullYear()}`;
    const state = !snapshot ? T('بانتظار بيانات لوحة العيادة — افتح هذه الشاشة من لوحة العيادة على الجهاز نفسه', 'Waiting for the clinic dashboard — open this screen from the dashboard on the same device') : stale ? T('انقطع الاتصال بلوحة العيادة — تأكد أنها ما زالت مفتوحة', 'Lost contact with the clinic dashboard — make sure it is still open') : '';
    return {
      fs, clock: pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()), toggleFs,
      fsLabel: fs ? T('خروج من العرض الكامل', 'Exit full screen') : T('عرض شاشة كاملة', 'Full screen'), fsBg: fs ? '#3fcf8e' : 'transparent', fsFg: fs ? '#0f2a21' : '#3fcf8e',
      clinicTitle: fs ? `${clinicName} — ${T('شاشة الدور', 'Queue screen')}` : `${T('شاشة العيادة', 'Clinic screen')} · ${clinicName}`, titleSize: fs ? '30px' : '24px',
      dateLine: state ? `${dateText} · ${state}` : dateText,
      t: { now: T('الآن عند الطبيب', 'Now with the dentist'), since: T('منذ دخوله', 'since entering'), next: T('التالي — استعد', 'Next — get ready'), after: T('من بعده', 'After that') },
      now: active ? { name: active.first, timer: active.startedAt ? mmss(inRoom) : '--:--', sub: `${T('الموعد', 'Appointment')} ${active.time || '—'}`, off: Math.round(264 * (1 - Math.min(1, inRoom / (EXPECTED_MINUTES * 60)))), ring: over ? '#ff8a7a' : inRoom > EXPECTED_MINUTES * 48 ? '#f2b33d' : '#3fcf8e', note: over ? T('تجاوز الوقت المتوقع', 'Over the expected time') : T(`الوقت المتوقع ${EXPECTED_MINUTES} دقيقة`, `Expected ${EXPECTED_MINUTES} minutes`), noteFg: over ? '#ffd0c9' : '#c9f3de' }
        : { name: T('لا يوجد مريض الآن', 'No patient right now'), timer: '--:--', sub: '', off: 264, ring: '#3fcf8e', note: '', noteFg: '#c9f3de' },
      next: card(upcoming[0]), after: card(upcoming[1]), queue,
      kpis: [{ label: T('في الانتظار', 'Waiting'), n: arrived.length, tone: '#3fcf8e' }, { label: T('متأخر', 'Late'), n: items.filter(item => item.status === 'late').length, tone: '#f2b33d' }, { label: T('مكتمل اليوم', 'Completed today'), n: done.length, tone: '#5aa9e6' }],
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
