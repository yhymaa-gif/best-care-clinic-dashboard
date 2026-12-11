// مؤقت الإجراءات في شاشة العيادة: 15 ثانية / 60 ثانية / 3 دقائق، يتجدد تلقائيًا عند انتهائه.
// محلي بالكامل: لا يتصل بالخادم ولا يحفظ شيئًا.
(() => {
  'use strict';
  const box = document.getElementById('wdTimer');
  if (!box) return;
  const PRESETS = [15, 60, 180];
  const en = () => document.documentElement.lang === 'en';
  const T = (ar, e) => en() ? e : ar;
  const st = { total: 15, endAt: 0, left: 15, running: false, repeat: true, cycles: 0, open: window.innerWidth >= 700, flashUntil: 0 };
  let audio = null;
  const beep = () => {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = 'sine'; o.frequency.value = 880; g.gain.setValueAtTime(0.0001, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.35, audio.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.35);
      o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.4);
    } catch {}
  };
  const label = sec => sec <= 60 ? T(`${sec} ث`, `${sec} s`) : sec % 60 ? T(`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} د`, `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} min`) : T(`${sec / 60} د`, `${sec / 60} min`);
  const digits = sec => sec > 60 ? `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}` : String(sec);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

  const toggle = el('button', 'wd-timer-toggle'); toggle.type = 'button';
  const panel = el('div', 'wd-timer-panel');
  const presets = el('div', 'wd-timer-presets');
  const presetBtns = PRESETS.map(sec => { const b = el('button', 'wd-timer-preset'); b.type = 'button'; b.dataset.sec = String(sec); presets.append(b); return b; });
  const face = el('div', 'wd-timer-face'); const num = el('span', 'wd-timer-num'); const unit = el('span', 'wd-timer-unit'); face.append(num, unit);
  const controls = el('div', 'wd-timer-controls');
  const startBtn = el('button', 'wd-timer-btn wd-timer-main'); startBtn.type = 'button';
  const resetBtn = el('button', 'wd-timer-btn'); resetBtn.type = 'button';
  const repeatBtn = el('button', 'wd-timer-btn wd-timer-repeat'); repeatBtn.type = 'button';
  controls.append(startBtn, resetBtn, repeatBtn);
  const meta = el('div', 'wd-timer-meta');
  panel.append(presets, face, controls, meta);
  box.append(toggle, panel);

  const remaining = () => st.running ? Math.max(0, (st.endAt - Date.now()) / 1000) : st.left;
  function start() { st.endAt = Date.now() + st.left * 1000; st.running = true; if (audio?.state === 'suspended') audio.resume(); }
  function pause() { st.left = remaining(); st.running = false; }
  function reset(sec = st.total) { st.total = sec; st.left = sec; st.running = false; st.cycles = 0; }

  function render() {
    const left = remaining(), whole = Math.ceil(left - 1e-6), frac = st.total ? left / st.total : 0;
    box.classList.toggle('is-open', st.open); box.classList.toggle('is-running', st.running);
    box.classList.toggle('is-flash', Date.now() < st.flashUntil); box.classList.toggle('is-last', st.running && left <= 5);
    toggle.textContent = st.open ? T('⏱ إخفاء المؤقت', '⏱ Hide timer') : `⏱ ${T('مؤقت', 'Timer')}${st.running ? ` · ${digits(whole)}` : ''}`;
    toggle.setAttribute('aria-expanded', String(st.open));
    presetBtns.forEach(b => { const sec = +b.dataset.sec; b.textContent = label(sec); b.classList.toggle('active', sec === st.total); b.setAttribute('aria-pressed', String(sec === st.total)); });
    num.textContent = digits(whole); unit.textContent = st.total > 60 ? T('دقيقة', 'min') : T('ثانية', 'sec');
    face.style.setProperty('--p', String(Math.max(0, Math.min(1, frac))));
    startBtn.textContent = st.running ? T('إيقاف مؤقت', 'Pause') : left < st.total && left > 0 ? T('▶ متابعة', '▶ Resume') : T('▶ ابدأ', '▶ Start');
    resetBtn.textContent = T('↺ إعادة', '↺ Reset');
    repeatBtn.textContent = st.repeat ? T('🔁 يتجدد تلقائيًا', '🔁 Auto-repeat on') : T('⏹ مرة واحدة', '⏹ Run once');
    repeatBtn.setAttribute('aria-pressed', String(st.repeat));
    meta.textContent = st.cycles ? T(`اكتملت ${st.cycles} ${st.cycles === 1 ? 'دورة' : 'دورات'}`, `${st.cycles} cycle${st.cycles === 1 ? '' : 's'} completed`) : T('يتجدد العد عند انتهائه مع تنبيه صوتي', 'Restarts when it ends, with a beep');
  }
  function tick() {
    if (st.running && remaining() <= 0) {
      st.cycles += 1; st.flashUntil = Date.now() + 900; beep();
      if (st.repeat) { st.left = st.total; st.endAt += st.total * 1000; if (st.endAt <= Date.now()) st.endAt = Date.now() + st.total * 1000; }
      else { st.running = false; st.left = 0; }
    }
    render();
  }
  toggle.addEventListener('click', () => { st.open = !st.open; render(); });
  presetBtns.forEach(b => b.addEventListener('click', () => { const was = st.running; reset(+b.dataset.sec); if (was) start(); render(); }));
  startBtn.addEventListener('click', () => { if (st.running) pause(); else { if (st.left <= 0) st.left = st.total; start(); } render(); });
  resetBtn.addEventListener('click', () => { reset(); render(); });
  repeatBtn.addEventListener('click', () => { st.repeat = !st.repeat; render(); });
  document.addEventListener('keydown', event => { if (event.code === 'Space' && st.open && !event.target.closest('input,textarea')) { event.preventDefault(); startBtn.click(); } });
  // يُنقل المؤقت إلى مكانه داخل الشاشة (قبل السطر السفلي) حين يُرسم القالب
  const place = () => { const slot = document.getElementById('wdTimerSlot'); if (slot && box.parentElement !== slot) { slot.append(box); box.classList.add('is-placed'); } };
  place(); new MutationObserver(place).observe(document.getElementById('wdRoot') || document.body, { childList: true, subtree: true });
  render(); setInterval(tick, 100);
})();
