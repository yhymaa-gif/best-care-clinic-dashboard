// صفحة الممرضة — الخطط السريعة، بقالب المسودة المعتمد.
// قراءة فقط: العيادات المسموحة للحساب، قائمة مرضى اليوم، والخطط السريعة للعيادة المختارة. لا تكتب شيئًا ولا تعرض مبالغ.
// ربط الخطة بالمريض برقم الملف فقط. التحديث عند اختيار الطبيب، وعند العودة للصفحة، وبزر الطبيب نفسه؛ بلا استطلاع دوري.
(() => {
  'use strict';
  const ENGINE = window.BestCareEngine, TPL = window.BestCareTemplates, root = document.getElementById('nurseRoot');
  if (!ENGINE || !TPL || !root) return;
  const style = document.createElement('style');
  style.textContent = TPL.css.split('\n').map(rule => rule.startsWith('@') ? rule : rule.split(',').map(sel => `.v2-root ${sel.trim()}`).join(',')).join('\n');
  document.head.append(style);
  const get = async url => { const response = await fetch(url, { credentials: 'include', cache: 'no-store' }); const data = await response.json().catch(() => ({})); if (!response.ok) throw Object.assign(new Error(data.error || 'request failed'), { status: response.status }); return data; };
  const pad = v => String(v).padStart(2, '0'), now = new Date(), today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  // مطابق لـ normalizePatientFile في الخادم: أرقام عربية ← لاتينية، بلا حذف للأصفار البادئة، والصفري فارغ
  const normalizeFile = value => {
    const latin = String(value ?? '').trim().slice(0, 40).replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
    const compact = latin.toUpperCase().replace(/[\s,،٬-]+/g, ''), normalized = /^\d+\.0+$/.test(compact) ? compact.replace(/\.0+$/, '') : compact;
    return normalized && !/^0+$/.test(normalized) ? normalized : '';
  };
  const zeroFile = value => !normalizeFile(value);
  const query = new URLSearchParams(location.search);
  let day = /^\d{4}-\d{2}-\d{2}$/.test(query.get('date') || '') ? query.get('date') : today;
  const requested = query.get('clinic') || '';
  const ui = { clinics: [], clinic: '', patients: [], plans: [], loading: true, error: '', loadedAt: 0 };
  let generation = 0, view = null;
  const refresh = () => view && view.update();
  async function loadClinic(id) {
    const run = ++generation; ui.clinic = id; ui.loading = true; ui.error = ''; refresh();
    try {
      const [state, plans] = await Promise.all([get(`/api/state?date=${day}&clinic=${encodeURIComponent(id)}`), get(`/api/quick-treatment-plans?clinic=${encodeURIComponent(id)}`)]);
      if (run !== generation) return;
      ui.patients = Array.isArray(state.patients) ? state.patients : []; ui.plans = (Array.isArray(plans.plans) ? plans.plans : []).filter(plan => plan && !plan.deletedAt); ui.loadedAt = Date.now();
    } catch (error) { if (run !== generation) return; ui.patients = []; ui.plans = []; ui.error = error.status === 401 ? 'سجّلي الدخول من الشاشة الرئيسية أولًا' : 'تعذر تحميل القائمة — اضغطي اسم الطبيب للمحاولة مرة أخرى'; }
    ui.loading = false; refresh();
  }
  async function start() {
    try {
      const data = await get('/api/clinics');
      ui.clinics = (Array.isArray(data.clinics) ? data.clinics : []).filter(clinic => clinic && clinic.active !== false);
      const first = ui.clinics.find(clinic => clinic.id === requested) || ui.clinics[0];
      if (first) await loadClinic(first.id); else { ui.loading = false; ui.error = 'لا توجد عيادة مسموحة لهذا الحساب'; refresh(); }
    } catch (error) { ui.loading = false; ui.error = error.status === 401 ? 'سجّلي الدخول من الشاشة الرئيسية أولًا' : 'تعذر تحميل العيادات'; refresh(); }
  }
  const ST = { none: ['بلا خطة', '#6b4fb3', '#f0ecfa', '#4a3590', 'ابدئي الخطة السريعة'], sent: ['معتمدة · عند التنسيق', '#2e7dd1', '#e6f0fb', '#1d4f91', 'عرض الخطة'], approved: ['اكتمل اعتماد المريض', '#176344', '#e8f6ee', '#125c3b', 'عرض الخطة'], nofile: ['يلزم رقم ملف', '#9fb3a9', '#f1f5f3', '#55695f', 'أكملي رقم الملف من الاستقبال'] };
  const VISIT = { waiting: 'لم يصل بعد', late: 'لم يصل بعد', arrived: 'وصل', early_arrival: 'وصل', asks_delay: 'وصل', active: 'عند الطبيب', done: 'مكتمل', cancel: 'ملغى', left: 'غادر' };
  function values() {
    const latest = new Map();
    ui.plans.forEach(plan => { const key = normalizeFile(plan.patientMrn); if (!key) return; const current = latest.get(key); if (!current || Number(plan.createdAt || 0) > Number(current.createdAt || 0)) latest.set(key, plan); });
    const mine = ui.patients.filter(p => !['cancel', 'left'].includes(p.status)).sort((a, b) => String(a.start || '').localeCompare(String(b.start || '')));
    const rows = mine.map(p => {
      const noFile = zeroFile(p.file), plan = noFile ? null : latest.get(normalizeFile(p.file));
      const key = noFile ? 'nofile' : !plan ? 'none' : ['approved', 'completed'].includes(plan.status) ? 'approved' : 'sent', d = ST[key], todo = key === 'none';
      const params = new URLSearchParams({ clinic: ui.clinic, lang: 'ar', mrn: String(p.file || ''), patientName: String(p.name || '') });
      return { time: String(p.start || '—'), name: String(p.name || '—'), meta: `${noFile ? 'بلا رقم ملف' : 'ملف ' + p.file} · ${VISIT[p.status] || ''}`, status: d[0], stripe: d[1], badgeBg: d[2], badgeFg: d[3], btn: d[4], btnCls: todo ? 'tb pulse-p' : 'tb', done: key === 'sent' || key === 'approved',
        btnBg: todo ? d[1] : '#ffffff', btnFg: todo ? '#ffffff' : key === 'nofile' ? '#7d8f86' : '#173d30', btnBd: todo ? d[1] : '#d5dfda',
        act: () => { if (todo) location.href = `./quick-plan.html?${params.toString()}`; else if (plan) location.href = `./quick-plan-review.html?${new URLSearchParams({ clinic: ui.clinic, id: String(plan.id), lang: 'ar' }).toString()}`; } };
    });
    const pending = rows.filter(row => row.btnCls.includes('pulse-p')).length, done = rows.filter(row => row.done).length;
    const doctors = ui.clinics.map(clinic => { const on = clinic.id === ui.clinic, count = on ? pending : '';
      return { name: [clinic.doctorName, clinic.name].filter(Boolean).join(' · ') || clinic.id, on, pending: count, bd: on ? '#173d30' : '#d5dfda', bg: on ? '#173d30' : '#ffffff', fg: on ? '#ffffff' : '#173d30', cntBg: on ? (pending ? '#d98a00' : '#9fd1b8') : 'transparent', cntFg: '#ffffff', pick: () => loadClinic(clinic.id) }; });
    return { doctors, rows, progressText: `أُنجز ${done} من ${rows.length} خطط`, progressPct: (rows.length ? Math.round(done / rows.length * 100) : 0) + '%',
      stateLine: ui.error ? ` · ⚠ ${ui.error}` : ui.loading ? ' · جارٍ التحميل…' : !rows.length ? ' · لا مرضى في قائمة اليوم لهذه العيادة' : '' };
  }
  view = ENGINE.mount(root, TPL.nurse, values);
  /* يوم العرض والعودة للداشبورد */
  const dateInput = document.getElementById('nurseDate'), back = document.getElementById('nurseBackBtn');
  const shift = (iso, delta) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + delta); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const setDay = next => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(next || '')) return;
    day = next; if (dateInput) dateInput.value = day;
    const url = new URL(location.href); if (day === today) url.searchParams.delete('date'); else url.searchParams.set('date', day); history.replaceState(null, '', url);
    if (ui.clinic) loadClinic(ui.clinic);
  };
  if (dateInput) { dateInput.value = day; dateInput.addEventListener('change', () => setDay(dateInput.value)); }
  document.getElementById('nurseDayPrev')?.addEventListener('click', () => setDay(shift(day, -1)));
  document.getElementById('nurseDayNext')?.addEventListener('click', () => setDay(shift(day, 1)));
  document.getElementById('nurseToday')?.addEventListener('click', () => setDay(today));
  const syncBack = () => { if (back) back.href = `./index.html?${new URLSearchParams({ view: 'admin', clinic: ui.clinic || requested || 'clinic-1' }).toString()}`; };
  syncBack(); back?.addEventListener('click', syncBack);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ui.clinic && Date.now() - ui.loadedAt > 60000) loadClinic(ui.clinic); });
  start();
})();
