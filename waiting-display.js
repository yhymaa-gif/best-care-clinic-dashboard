// شاشة العيادة (عرض الدور) بقالب المسودة المعتمد. المصدر الأساسي: لوحة العيادة المفتوحة في المتصفح نفسه
// ترسل لقطة مختصرة (الاسم الأول، الوقت، الحالة) عبر BroadcastChannel. احتياطًا تقرأ الشاشة اليوم بنفسها (GET) وتُبقي الحقول نفسها فقط.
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
  let snapshot = null, lastAt = 0, channelAt = Date.now() - 15000; // مهلة أولى 60 ث للوحة قبل القراءة الاحتياطية
  const riyadhToday = () => new Date(Date.now() + 3 * 3600000).toISOString().slice(0, 10);
  const firstName = value => { const parts = String(value || 'مريض').trim().split(/\s+/); return /^(عبد|عبدال|أبو|ابو|أم|ام)$/.test(parts[0] || '') && parts[1] ? `${parts[0]} ${parts[1]}` : parts[0]; };
  // نفس تحويل اللوحة (waitingDisplaySnapshot): الاسم الأول والوقت والحالة والتوقيتات فقط
  function displayItemsFromState(state, day) {
    const list = Array.isArray(state?.patients) ? state.patients : [], now = Date.now();
    const endOf = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return Date.parse(`${day}T${String(h || 0).padStart(2, '0')}:${String(m || 0).padStart(2, '0')}:00+03:00`); };
    return list.filter(Boolean).map(p => {
      let status = String(p.status || '');
      if (status === 'waiting' && now > endOf(p.end)) status = 'late';
      const arrivedRaw = Number(p.arrivedAt || 0) || Number(p.actualStartedAt || 0), completedAt = Number(p.completedAt || 0);
      return { first: String(firstName(p.name)).slice(0, 30), time: String(p.start || '').slice(0, 5), status, startedAt: status === 'active' ? Number(p.actualStartedAt || p.arrivedAt || 0) : 0, arrivedAt: ['done', 'cancel', 'left'].includes(status) ? 0 : arrivedRaw, visitMinutes: status === 'done' && arrivedRaw && completedAt >= arrivedRaw ? Math.max(1, Math.round((completedAt - arrivedRaw) / 60000)) : 0 };
    }).sort((a, b) => a.time.localeCompare(b.time)).slice(0, 60);
  }
  const style = document.createElement('style');
  style.textContent = TPL.css.split('\n').map(rule => rule.startsWith('@') ? rule : rule.split(',').map(sel => `.v2-root ${sel.trim()}`).join(',')).join('\n');
  document.head.append(style);
  // صيغة 12 ساعة للعرض فقط؛ الفرز والمقارنة تبقى على 24 ساعة
  const h12 = (v, en) => { const m = /^(\d{1,2}):(\d{2})/.exec(String(v || '')); if (!m) return String(v || ''); const h = Number(m[1]); return `${h % 12 || 12}:${m[2]} ${en ? (h < 12 ? 'AM' : 'PM') : (h < 12 ? 'ص' : 'م')}`; };
  const pad = v => String(v).padStart(2, '0');
  const mmss = sec => { const s = Math.max(0, Math.floor(sec)), h = Math.floor(s / 3600); return (h ? h + ':' + pad(Math.floor(s % 3600 / 60)) : pad(Math.floor(s / 60))) + ':' + pad(s % 60); };
  const DAYS_AR = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], DAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const toggleFs = () => { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); };
  // تعديل أوقات الصلاة بالدقائق على هذا الجهاز فقط (إعداد عرض، ليس بيانات مرضى)
  const PRAYER_KEY = 'bestcare_prayer_adjust', PRAYER_ORDER = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  let prayerAdjust = {};
  try { prayerAdjust = JSON.parse(localStorage.getItem(PRAYER_KEY) || '{}') || {}; } catch { prayerAdjust = {}; }
  const adjustPrayer = () => {
    const en = snapshot?.lang === 'en', current = PRAYER_ORDER.map(k => Number(prayerAdjust[k]) || 0).join(',');
    const answer = window.prompt(en ? 'Adjust prayer times in minutes (Fajr,Dhuhr,Asr,Maghrib,Isha), e.g. 0,1,0,-1,0' : 'تعديل أوقات الصلاة بالدقائق (الفجر،الظهر،العصر،المغرب،العشاء) مثال: 0,1,0,-1,0', current);
    if (answer === null) return;
    const parts = answer.replace(/،/g, ',').split(',').map(v => Math.max(-30, Math.min(30, Math.round(Number(v.trim()) || 0))));
    prayerAdjust = Object.fromEntries(PRAYER_ORDER.map((k, i) => [k, parts[i] || 0]));
    try { localStorage.setItem(PRAYER_KEY, JSON.stringify(prayerAdjust)); } catch { /* يبقى التعديل لهذه الجلسة */ }
    view.update();
  };
  // نغمة تنبيه هادئة عند دخول وقت الصلاة: تعمل بعد أول لمسة على الشاشة (سياسة المتصفح تمنع الصوت التلقائي)
  let audio = null, chimedFor = '';
  document.addEventListener('pointerdown', () => { try { audio = audio || new AudioContext(); audio.resume?.(); } catch { audio = null; } }, { passive: true });
  const chime = () => {
    if (!audio || audio.state !== 'running') return;
    [660, 880, 990].forEach((f, i) => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.45; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.42); });
  };
  // تنبيه وصول المريض: عند ضغط الاستقبال «وصل» يظهر شريط بارز 30 ثانية مع نغمة واحدة هادئة (إن سمح المتصفح بالصوت).
  // المرضى الواصلون قبل فتح الشاشة لا يُنبَّه لهم. محلي بالكامل: لا خادم ولا تخزين.
  const ARRIVAL_SHOW_MS = 30000;
  let arrivalSeen = null, arrivalAlert = null;
  const arrivalKey = item => `${item.first}|${item.time}|${item.arrivedAt}`;
  function noteArrivals(items) {
    const keys = items.filter(item => item.arrivedAt > 0).map(arrivalKey);
    if (!arrivalSeen) { arrivalSeen = new Set(keys); return; }
    const fresh = items.filter(item => item.arrivedAt > 0 && !arrivalSeen.has(arrivalKey(item)) && ['arrived', 'early_arrival', 'asks_delay'].includes(item.status));
    keys.forEach(key => arrivalSeen.add(key));
    if (!fresh.length) return;
    arrivalAlert = { names: fresh.map(item => item.first).filter(Boolean), until: Date.now() + ARRIVAL_SHOW_MS };
    chime();
  }
  // رقم النسخة يظهر صغيرًا أسفل الشاشة لمعرفة هل الجهاز على آخر تحديث
  const VERSION = (/[?&]v=([^&]+)/.exec(document.querySelector('script[src*="waiting-display.js"]')?.getAttribute('src') || '') || [])[1] || '';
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
    const card = item => item ? { name: item.first, timer: item.arrivedAt ? mmss(waited(item)) : h12(item.time, en) || '--:--', sub: `${T('الموعد', 'Appointment')} ${h12(item.time, en) || '—'} · ${item.arrivedAt ? T('وقت الانتظار', 'waiting time') : T('لم يصل بعد', 'not arrived yet')}` } : empty;
    const row = item => {
      if (item.status === 'done') return { name: item.first, status: T('مكتمل', 'Completed'), tone: '#2e7dd1', bg: '#eef5fd', line: '#cfe0f5', timer: item.visitMinutes ? `${item.visitMinutes} ${T('د', 'min')}` : '—', sub: T('مدة الزيارة', 'Visit duration') };
      if (item.arrivedAt && item.status !== 'active') return { name: item.first, status: T('وصل', 'Arrived'), tone: '#1f9d63', bg: '#e9f7ef', line: '#c4e8d3', timer: mmss(waited(item)), sub: `${T('الموعد', 'Appointment')} ${h12(item.time, en) || '—'} · ${T('ينتظر', 'waiting')}` };
      if (item.status === 'late') return { name: item.first, status: T('متأخر', 'Late'), tone: '#d0583f', bg: '#fdeeea', line: '#f4cfc6', timer: '+' + mmss(Math.max(0, sinceAppointment(item))), sub: `${T('الموعد', 'Appointment')} ${h12(item.time, en) || '—'} · ${T('لم يصل', 'not arrived')}` };
      if (soonIds.has(item)) { const since = soonIds.get(item); return { name: item.first, status: since >= 0 ? T('حان موعده', 'Due now') : T(`بعد ${Math.ceil(-since / 60)} د`, `In ${Math.ceil(-since / 60)} min`), tone: '#e0a020', bg: '#fff6e3', line: '#f3dca8', timer: h12(item.time, en) || '--:--', sub: T('موعد قريب — استعد', 'Appointment soon — get ready') }; }
      return { name: item.first, status: T('بانتظار الوصول', 'Awaiting arrival'), tone: '#6f8a7e', bg: '#f4f7f6', line: '#dde6e2', timer: h12(item.time, en) || '--:--', sub: T('الموعد القادم', 'Upcoming appointment') };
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
      const st = P.status(d, 45, prayerAdjust), soon = st.seconds <= 600;
      const tag = st.current ? `${st.current.key}-${st.current.at.getTime()}` : ''; if (tag && tag !== chimedFor) { chimedFor = tag; chime(); }
      const hh = Math.floor(st.seconds / 3600), left = `${hh ? hh + ':' : ''}${pad(Math.floor(st.seconds % 3600 / 60))}:${pad(st.seconds % 60)}`;
      const at = st.next ? `${pad(st.next.at.getHours())}:${pad(st.next.at.getMinutes())}` : '';
      return {
        prayerText: st.current ? T(`حان وقت صلاة ${st.label(st.current)}`, `Time for ${st.label(st.current, true)} prayer`) : st.next ? T(`${st.label(st.next)} ${at} · بعد ${left}`, `${st.label(st.next, true)} ${at} · in ${left}`) : '',
        prayerNow: Boolean(st.current), prayerAlert: st.current ? T(`🕌 حان الآن وقت صلاة ${st.label(st.current)}`, `🕌 It is now time for ${st.label(st.current, true)} prayer`) : '',
        adjustPrayer, prayerTip: T('اضغط لتعديل الأوقات بالدقائق لمطابقة التقويم الرسمي', 'Tap to adjust times in minutes to match the official calendar'), prayerCls: st.current ? 'is-now' : soon ? 'is-soon' : '', prayerBg: st.current ? '#176344' : soon ? '#fff4dc' : '#ffffff', prayerFg: st.current ? '#ffffff' : soon ? '#8a5a00' : '#173d30', prayerRing: st.current ? '#3fcf8e' : soon ? '#e0a020' : '#cfe5d9'
      };
    };
    // طلب المالك 2026-12-12: لا مريض عند الطبيب وفي الانتظار مريض وصل ← ينتقل لبطاقة «الآن» كـ«تفضّل بالدخول» ويتقدّم الدور
    const ready = !active && arrived.length ? arrived[0] : null, shift = ready ? 1 : 0;
    const queue = [...upcoming.slice(2 + shift), ...done.slice(-4).reverse()].slice(0, 12).map(row);
    const clinicName = snapshot?.clinicName || T('عيادات أفضل عناية', 'Best Care Clinics');
    const selected = /^(\d{4})-(\d{2})-(\d{2})$/.exec(snapshot?.date || ''), day = selected ? new Date(+selected[1], +selected[2] - 1, +selected[3]) : d;
    const dateText = en ? `${DAYS_EN[day.getDay()]} ${day.getDate()} ${MONTHS_EN[day.getMonth()]} ${day.getFullYear()}` : `${DAYS_AR[day.getDay()]} ${day.getDate()} ${MONTHS_AR[day.getMonth()]} ${day.getFullYear()}`;
    const state = !snapshot ? T('بانتظار بيانات لوحة العيادة — افتح هذه الشاشة من لوحة العيادة على الجهاز نفسه', 'Waiting for the clinic dashboard — open this screen from the dashboard on the same device') : stale ? T('انقطع الاتصال بلوحة العيادة — تأكد أنها ما زالت مفتوحة', 'Lost contact with the clinic dashboard — make sure it is still open') : '';
    return {
      fs, clock: (d.getHours() % 12 || 12) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()) + ' ' + (en ? (d.getHours() < 12 ? 'AM' : 'PM') : (d.getHours() < 12 ? 'ص' : 'م')), toggleFs,
      fsLabel: fs ? T('خروج من العرض الكامل', 'Exit full screen') : T('عرض شاشة كاملة', 'Full screen'), fsBg: fs ? '#1f9d63' : '#ffffff', fsFg: fs ? '#ffffff' : '#1f8a5c',
      clinicTitle: fs ? `${clinicName} — ${T('شاشة الدور', 'Queue screen')}` : `${T('شاشة العيادة', 'Clinic screen')} · ${clinicName}`, titleSize: fs ? '30px' : '24px',
      dateLine: state ? `${dateText} · ${state}` : dateText,
      t: { now: ready ? T('تفضّل بالدخول الآن', 'Please come in now') : T('الآن عند الطبيب', 'Now with the dentist'), since: ready ? T('مدة الانتظار', 'waiting') : T('منذ دخوله', 'since entering'), next: T('التالي — استعد', 'Next — get ready'), after: T('من بعده', 'After that') },
      now: active ? { name: active.first, timer: active.startedAt ? mmss(inRoom) : '--:--', sub: `${T('الموعد', 'Appointment')} ${active.time || '—'}`, off: Math.round(264 * (1 - Math.min(1, inRoom / (EXPECTED_MINUTES * 60)))), ring: over ? '#c0392b' : inRoom > EXPECTED_MINUTES * 48 ? '#f2b33d' : '#3fcf8e', note: over ? T('تجاوز الوقت المتوقع', 'Over the expected time') : T(`الوقت المتوقع ${EXPECTED_MINUTES} دقيقة`, `Expected ${EXPECTED_MINUTES} minutes`), noteFg: over ? '#b3261e' : '#2d6b52' }
        : ready ? { name: ready.first, timer: mmss(waited(ready)), sub: `${T('الموعد', 'Appointment')} ${ready.time || '—'} · ${T('وصل', 'Arrived')}`, off: 264, ring: '#e0a020', note: T('وصل — بانتظار بدء العلاج', 'Arrived — waiting to start'), noteFg: '#8a5a00' }
        : { name: T('لا يوجد مريض الآن', 'No patient right now'), timer: '--:--', sub: '', off: 264, ring: '#3fcf8e', note: '', noteFg: '#2d6b52' },
      next: card(upcoming[shift]), after: card(upcoming[shift + 1]), queue,
      kpis: [{ label: T('في الانتظار', 'Waiting'), n: arrived.length, tone: '#1f9d63' }, { label: T('متأخر', 'Late'), n: items.filter(item => item.status === 'late').length, tone: '#d0583f' }, { label: T('مكتمل اليوم', 'Completed today'), n: done.length, tone: '#2e7dd1' }],
      ...clockState(),
      ...prayerState(),
      ...(() => { const live = arrivalAlert && nowMs < arrivalAlert.until; if (!live) arrivalAlert = null; const names = live ? arrivalAlert.names.join(en ? ', ' : '، ') : ''; return { arrivalNow: Boolean(live), arrivalAlert: live ? T(`🔔 وصل المريض: ${names}`, `🔔 Patient arrived: ${names}`) : '' }; })(),
      lostLink: Boolean(stale), lostText: stale ? T(`⚠ انقطع الربط بلوحة العيادة منذ ${Math.floor((nowMs - lastAt) / 60000)} د — البيانات المعروضة قديمة. افتح لوحة العيادة على هذا الجهاز`, `⚠ Lost contact with the clinic dashboard ${Math.floor((nowMs - lastAt) / 60000)} min ago — data shown is outdated. Open the dashboard on this device`) : '',
      footNote: (VERSION ? `v${VERSION} · ` : '') + (fs ? T('وضع العرض: الاسم الأول فقط، بلا أرقام ملفات أو جوالات', 'Display mode: first names only, no file numbers or phones') : T('يُعرض الاسم الأول فقط حفاظًا على الخصوصية', 'First names only, for privacy'))
    };
  }
  // الوضع الداكن لشاشة العرض: خلفية سوداء وألوان حالات مضيئة متوهجة (إعداد عرض محفوظ على الجهاز)
  const THEME_KEY = 'bestcare_display_theme', themeBtn = document.getElementById('wdThemeBtn');
  // الخلفية الداكنة هي الافتراضية؛ تُلغى بزر «خلفية فاتحة» ويُحفظ الاختيار على الجهاز
  let dark = true; try { dark = localStorage.getItem(THEME_KEY) !== 'light'; } catch { dark = true; }
  const qsTheme = new URLSearchParams(location.search).get('theme'); if (qsTheme === 'dark') dark = true; else if (qsTheme === 'light') dark = false;
  const DARK = {
    bg: { '#e3f6ec': '#0b2a1c', '#fff4dc': '#2a1e05', '#fff6e3': '#2a1e05', '#ffffff': '#111915', '#e9f7ef': '#0b2418', '#eef5fd': '#0b1828', '#fdeeea': '#2d0e0a', '#f4f7f6': '#151b18' },
    fg: { '#173d30': '#e6f5ee', '#176344': '#5ef0a8', '#2d6b52': '#8fd9b5', '#8a5a00': '#ffc94d', '#b3261e': '#ff7a6b', '#1f8a5c': '#5ef0a8' },
    line: { '#c4e8d3': '#1d5a3c', '#cfe0f5': '#1d3f66', '#cfe5d9': '#2a4a3b', '#d5e4dc': '#2a3a33', '#dde6e2': '#2a3330', '#f4cfc6': '#6a2a20', '#f3dca8': '#6a5014' },
    ring: { '#1f9d63': '#2ee68c', '#2e7dd1': '#4aa3ff', '#d0583f': '#ff6a4d', '#e0a020': '#ffc23d', '#6f8a7e': '#9fb8ad', '#c0392b': '#ff4d3d', '#f2b33d': '#ffc94d' }
  };
  const kind = key => /bg$/i.test(key) ? 'bg' : /fg$/i.test(key) ? 'fg' : /^line$/i.test(key) ? 'line' : /(ring|tone)$/i.test(key) ? 'ring' : '';
  const darkify = (value, key = '') => {
    if (Array.isArray(value)) return value.map(v => darkify(v, key));
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, typeof v === 'function' ? v : darkify(v, k)]));
    if (typeof value !== 'string' || !value.startsWith('#')) return value;
    const map = DARK[kind(key)]; return (map && map[value.toLowerCase()]) || value;
  };
  const themed = () => dark ? darkify(values()) : values();
  const view = ENGINE.mount(root, TPL.display, themed);
  const applyTheme = () => {
    document.body.classList.toggle('wd-dark', dark);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#050806' : '#ffffff');
    if (themeBtn) { const en = snapshot?.lang === 'en'; themeBtn.setAttribute('aria-pressed', String(dark)); themeBtn.textContent = dark ? (en ? '☀ Light background' : '☀ خلفية فاتحة') : (en ? '🌙 Dark background' : '🌙 خلفية داكنة'); }
    view.update();
  };
  themeBtn?.addEventListener('click', () => { dark = !dark; try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light'); } catch { /* للجلسة فقط */ } applyTheme(); });
  applyTheme();
  // نصف الشاشة: التخطيط يُبنى على عرض مرجعي 1280 ثم يُصغَّر ليتسع كاملًا في النافذة الحالية (إعداد عرض محفوظ على الجهاز)
  const LAYOUT_KEY = 'bestcare_display_layout', halfBtn = document.getElementById('wdHalfBtn');
  let half = false; try { half = localStorage.getItem(LAYOUT_KEY) === 'half'; } catch { half = false; }
  if (new URLSearchParams(location.search).get('layout') === 'half') half = true;
  const fitHalf = () => {
    document.body.classList.toggle('wd-half', half);
    if (halfBtn) { const en = snapshot?.lang === 'en'; halfBtn.setAttribute('aria-pressed', String(half)); halfBtn.textContent = half ? (en ? '▣ Full screen layout' : '▣ ملء الشاشة') : (en ? '◧ Half screen' : '◧ نصف الشاشة'); }
    const frame = root.firstElementChild; if (!frame) return;
    if (!half) { document.body.style.removeProperty('--wd-zoom'); return; }
    document.body.style.setProperty('--wd-zoom', '1');
    const zoom = Math.min(innerWidth / 1280, (innerHeight - 64) / Math.max(1, frame.getBoundingClientRect().height, root.scrollHeight), 1.6);
    document.body.style.setProperty('--wd-zoom', String(Math.max(0.3, Math.round(zoom * 1000) / 1000)));
    // تصحيح ثانٍ بالقياس الفعلي بعد التصغير (الخطوط والعناصر الثابتة قد تغيّر الارتفاع)
    const used = document.documentElement.scrollHeight, room = innerHeight - 56;
    if (used > innerHeight) document.body.style.setProperty('--wd-zoom', String(Math.max(0.3, Math.round(zoom * room / used * 1000) / 1000)));
  };
  document.fonts?.ready?.then(() => fitHalf());
  halfBtn?.addEventListener('click', () => { half = !half; try { localStorage.setItem(LAYOUT_KEY, half ? 'half' : 'full'); } catch { /* للجلسة فقط */ } fitHalf(); });
  addEventListener('resize', fitHalf);
  requestAnimationFrame(fitHalf);
  let channel = null;
  try { channel = new BroadcastChannel('bestcare-waiting-display'); } catch { /* غير مدعوم: تبقى رسالة الانتظار */ }
  channel?.addEventListener('message', event => {
    const data = event.data;
    if (data?.type !== 'snapshot' || !Array.isArray(data.items) || (clinic && data.clinicId !== clinic)) return;
    // شاشة العيادة تعرض اليوم فقط: لوحة تتصفح تاريخًا آخر لا تغيّرها (كانت تتجمد أو تعرض يومًا آخر)
    if (String(data.date || '').slice(0, 10) !== riyadhToday()) return;
    channelAt = Date.now();
    snapshot = { lang: data.lang === 'en' ? 'en' : 'ar', date: String(data.date || '').slice(0, 10), clinicName: String(data.clinicName || '').slice(0, 80), items: data.items.slice(0, 60).map(item => ({ first: String(item.first || '').slice(0, 30), time: String(item.time || '').slice(0, 5), status: String(item.status || ''), startedAt: Number(item.startedAt || 0), arrivedAt: Number(item.arrivedAt || 0), visitMinutes: Number(item.visitMinutes || 0) })) };
    noteArrivals(snapshot.items);
    lastAt = Date.now(); view.update();
  });
  channel?.postMessage({ type: 'hello', clinicId: clinic });
  // احتياط (طلب المالك 2026-12-13 «شاشة العيادة لا تتحدث»): إذا لم تصل لقطة من لوحة مفتوحة على اليوم نفسه خلال 75 ث
  // (اللوحة مغلقة، أو على عيادة/تاريخ آخر، أو الشاشة على جهاز آخر) تقرأ الشاشة اليوم بنفسها كل 60 ث بجلسة المتصفح نفسها،
  // وتحوّله إلى الاسم الأول والوقت والحالة فقط. تتوقف القراءة تلقائيًا ما دامت اللوحة ترسل.
  let fetching = false, fetchBlocked = false;
  const pullToday = async () => {
    if (fetching || fetchBlocked || Date.now() - channelAt < 75000) return;
    fetching = true;
    try {
      const day = riyadhToday();
      const res = await fetch(`/api/state?date=${day}&clinic=${encodeURIComponent(clinic || 'clinic-1')}&_=${Date.now()}`, { credentials: 'same-origin', cache: 'no-store' });
      if (res.status === 401 || res.status === 403) { fetchBlocked = true; return; }
      if (!res.ok) return;
      const state = await res.json();
      if (Date.now() - channelAt < 75000) return;
      const items = displayItemsFromState(state, day);
      snapshot = { lang: snapshot?.lang || (document.documentElement.lang === 'en' ? 'en' : 'ar'), date: day, clinicName: snapshot?.clinicName || String([state?.clinic?.doctorName, state?.clinic?.name].filter(Boolean).join(' · ')).slice(0, 80), items };
      noteArrivals(snapshot.items);
      lastAt = Date.now(); view.update();
    } catch { /* انقطاع مؤقت: المحاولة التالية بعد دقيقة */ } finally { fetching = false; }
  };
  setInterval(pullToday, 60000);
  channel?.addEventListener('message', event => { if (event.data?.type === 'snapshot') fetchBlocked = false; });
  document.addEventListener('fullscreenchange', () => view.update());
  // نبضة محلية كل 30 ثانية (داخل المتصفح فقط، بلا أي اتصال بالخادم) لتتأكد الشاشة أن لوحة العيادة ما زالت مفتوحة
  let beat = 0;
  setInterval(() => { view.update(); if (++beat % 30 === 0) channel?.postMessage({ type: 'hello', clinicId: clinic }); if (half && beat % 5 === 0) fitHalf(); }, 1000);
})();
