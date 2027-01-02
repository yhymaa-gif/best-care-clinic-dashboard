// مؤقتات الإجراءات في شاشة العيادة: دقيقة و15 ثانية (طلب د. يحيى 2026-12-27؛ كانت ثلاثة مع 3 دقائق) تعمل معًا تلقائيًا وتتجدد بلا أي ضغط،
// وتُعرض مدمجة بجانب شريحة الصلاة بدل لوحة مستقلة أسفل الشاشة،
// لأن الشاشة تعمل وحدها. العدّ مضبوط على ساعة الجهاز فيتطابق على كل الشاشات. محلي بالكامل: لا خادم ولا تخزين.
(() => {
  'use strict';
  const box = document.getElementById('wdTimer');
  if (!box) return;
  const PERIODS = [60, 15];
  const en = () => document.documentElement.lang === 'en';
  const T = (ar, e) => en() ? e : ar;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  // صامتة بطلب المالك: الوميض وحده يكفي للتنبيه عند تجدد المؤقت.

  const title = el('div', 'wd-timer-title');
  const row = el('div', 'wd-timer-row');
  const dials = PERIODS.map(period => {
    const face = el('div', 'wd-timer-face'), num = el('span', 'wd-timer-num'), unit = el('span', 'wd-timer-unit'), name = el('span', 'wd-timer-name');
    face.append(num, unit); const wrap = el('div', 'wd-timer-dial'); wrap.append(face, name); row.append(wrap);
    return { period, wrap, face, num, unit, name, last: -1 };
  });
  box.append(title, row);

  function tick() {
    const now = Date.now();
    title.textContent = T('⏱ مؤقتات الإجراءات — تعمل وتتجدد تلقائيًا', '⏱ Procedure timers — run and restart automatically');
    for (const d of dials) {
      const elapsed = (now / 1000) % d.period, left = d.period - elapsed, whole = Math.ceil(left - 1e-6);
      const cycle = Math.floor(now / 1000 / d.period);
      if (d.last !== -1 && cycle !== d.last) { d.wrap.classList.remove('is-flash'); void d.wrap.offsetWidth; d.wrap.classList.add('is-flash'); }
      d.last = cycle;
      d.num.textContent = d.period > 60 ? `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}` : String(whole);
      d.unit.textContent = d.period > 60 ? T('دقيقة', 'min') : T('ثانية', 'sec');
      d.name.textContent = d.period > 60 ? T(`كل ${d.period / 60} دقائق`, `Every ${d.period / 60} min`) : d.period === 60 ? T('دقيقة', '1 min') : T(`${d.period} ثانية`, `${d.period} s`);
      d.face.style.setProperty('--p', String(left / d.period));
      d.wrap.classList.toggle('is-last', left <= Math.min(5, d.period / 3));
    }
  }
  // يُنقل إلى مكانه داخل الشاشة (قبل السطر السفلي) حين يُرسم القالب
  // مدمجة بجانب شريحة الصلاة؛ وإن لم توجد الشريحة تعود إلى مكانها القديم قبل السطر السفلي
  const place = () => {
    const prayer = document.querySelector('.wd-prayer');
    if (prayer && prayer.parentElement) {
      if (prayer.previousElementSibling !== box) { prayer.before(box); box.classList.add('is-placed', 'is-inline'); prayer.parentElement.classList.add('wd-prayer-row'); }
      return;
    }
    const slot = document.getElementById('wdTimerSlot'); if (slot && box.parentElement !== slot) { box.classList.remove('is-inline'); slot.append(box); box.classList.add('is-placed'); }
  };
  place(); new MutationObserver(place).observe(document.getElementById('wdRoot') || document.body, { childList: true, subtree: true });
  tick(); setInterval(tick, 100);
})();
