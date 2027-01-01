// قاعدة بيانات المرضى (طلب المالك 2026-12-19): قائمة كاملة لكل المرضى في جميع العيادات للإدارة،
// مع إبراز البيانات الناقصة وإكمالها أو تصحيحها سجلًا سجلًا. القراءة من GET /api/patients?clinic=all،
// والحفظ PATCH /api/patients (الإدارة فقط). لا ربط مريض بآخر بالاسم أو الجوال؛ رقم ملف أو هوية لمريض آخر يُرفض في الخادم.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const PAGE = 100;
  let lang = 'ar';
  try { lang = localStorage.getItem('bestcare_lang') === 'en' ? 'en' : 'ar'; } catch {}
  const T = (ar, en) => (lang === 'en' ? en : ar);
  const state = { records: [], clinics: [], filter: 'missing', search: '', clinic: 'all', sort: 'missing', shown: PAGE, loading: false, updatedAt: 0, editing: null };

  const I18N = {
    title: ['قاعدة بيانات المرضى', 'Patient database'],
    subtitle: ['كل المرضى في جميع العيادات، مع إكمال البيانات الناقصة وتصحيحها', 'Every patient across all clinics; complete and correct missing data'],
    back: ['العودة للداشبورد', 'Back to dashboard'], refresh: ['تحديث', 'Refresh'], backup: ['النسخ الاحتياطي', 'Backups'],
    fullName: ['الاسم الكامل', 'Full name'], fileNo: ['رقم الملف', 'File number'], nationalId: ['رقم الهوية / الإقامة', 'National ID / Iqama'],
    mobile: ['الجوال', 'Mobile'], relation: ['صاحب الجوال', 'Phone owner'], notes: ['ملاحظات الإدارة', 'Admin notes'],
    notesReviewed: ['راجعتُ الملاحظات (يزيل تنبيه «ملاحظة تحتاج مراجعة»)', 'Notes reviewed (clears the “note needs review” flag)'],
    cancel: ['إلغاء', 'Cancel'], save: ['حفظ التصحيح', 'Save correction']
  };
  const RELATIONS = [['', 'المريض نفسه', 'Patient'], ['father', 'الأب', 'Father'], ['mother', 'الأم', 'Mother'], ['spouse', 'الزوج/الزوجة', 'Spouse'], ['sibling', 'أخ/أخت', 'Sibling'], ['child', 'ابن/ابنة', 'Child'], ['guardian', 'ولي الأمر', 'Guardian'], ['other', 'آخر', 'Other']];
  const FLAGS = {
    name: ['اسم غير كامل', 'Incomplete name'],
    file: ['بلا رقم ملف', 'No file number'],
    national: ['بلا هوية', 'No ID'],
    phone: ['بلا جوال صالح', 'No valid mobile'],
    shared: ['جوال مشترك', 'Shared mobile'],
    note: ['ملاحظة تحتاج مراجعة', 'Note needs review']
  };
  // «ناقصة» = ما يمنع التعرّف أو التواصل (الاسم، الملف، الجوال، الجوال المشترك، الملاحظة). غياب الهوية وحده له تصفية مستقلة.
  const blocking = record => record.flags.some(flag => flag !== 'national');
  const FILTERS = [['missing', 'ناقصة', 'Incomplete'], ['all', 'الكل', 'All'], ['file', FLAGS.file[0], FLAGS.file[1]], ['national', FLAGS.national[0], FLAGS.national[1]], ['phone', FLAGS.phone[0], FLAGS.phone[1]], ['name', FLAGS.name[0], FLAGS.name[1]], ['shared', FLAGS.shared[0], FLAGS.shared[1]], ['note', FLAGS.note[0], FLAGS.note[1]], ['complete', 'مكتملة', 'Complete']];

  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const digits = value => String(value ?? '').replace(/\D/g, '');
  const phoneOf = value => { const d = digits(value); if (/^009665\d{8}$/.test(d)) return `0${d.slice(5)}`; if (/^9665\d{8}$/.test(d)) return `0${d.slice(3)}`; if (/^5\d{8}$/.test(d)) return `0${d}`; return d; };
  const validPhone = value => /^05\d{8}$/.test(phoneOf(value));
  const validNational = value => /^[12]\d{9}$/.test(digits(value));
  const fileOf = value => { const d = String(value ?? '').trim(); return /^0+$/.test(d) ? '' : d; };
  const fmtDate = ms => { const n = Number(ms || 0); if (!n) return '—'; try { return new Date(n).toLocaleDateString(lang === 'en' ? 'en-GB' : 'ar-SA-u-nu-latn', { year: 'numeric', month: '2-digit', day: '2-digit' }); } catch { return '—'; } };

  // نفس منطق flags الخادم (reviewFlagsFor) مع تفصيل «بلا هوية» و«جوال مشترك» محسوبًا من القائمة كاملة
  function flagsFor(record, phoneCounts) {
    const flags = [];
    const name = String(record.fullName || '').trim();
    if (name.split(/\s+/).filter(Boolean).length < 2) flags.push('name');
    if (!fileOf(record.fileNo)) flags.push('file');
    if (!validNational(record.nationalId)) flags.push('national');
    if (!validPhone(record.mobile)) flags.push('phone');
    const phone = phoneOf(record.mobile);
    if (validPhone(phone) && (phoneCounts.get(phone) || 0) > 1 && !record.phoneRelationship) flags.push('shared');
    const serverFlags = [...(record.dataQualityFlags || []), ...(record.reviewFlags || [])];
    if (serverFlags.includes('note_review')) flags.push('note');
    return flags;
  }

  async function api(url, options = {}) {
    const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store', ...options, headers: { 'content-type': 'application/json', ...(options.headers || {}) } });
    if (response.status === 401) { location.href = './?view=admin'; throw new Error('auth'); }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(data.error || `HTTP ${response.status}`), { status: response.status });
    return data;
  }

  async function load() {
    if (state.loading) return;
    state.loading = true; $('errorBox').hidden = true; render();
    try {
      const [patients, clinics] = await Promise.all([api(`/api/patients?clinic=all&_=${Date.now()}`), api('/api/clinics').catch(() => ({ clinics: [] }))]);
      state.clinics = Array.isArray(clinics.clinics) ? clinics.clinics : [];
      const list = Object.values(patients.records || {});
      const phoneCounts = new Map();
      list.forEach(record => { const phone = phoneOf(record.mobile); if (validPhone(phone)) phoneCounts.set(phone, (phoneCounts.get(phone) || 0) + 1); });
      state.records = list.map(record => ({ ...record, flags: flagsFor(record, phoneCounts) }));
      if (!state.updatedAt && state.filter === 'missing' && !state.records.some(blocking)) state.filter = 'all';
      state.updatedAt = Date.now();
    } catch (error) {
      if (error.message !== 'auth') { $('errorBox').textContent = error.status === 403 ? T('هذه الصفحة للإدارة فقط.', 'Administration only.') : T('تعذر تحميل قاعدة البيانات. حاول مرة أخرى.', 'Could not load the database. Try again.'); $('errorBox').hidden = false; }
    } finally { state.loading = false; render(); }
  }

  const clinicName = id => { const clinic = state.clinics.find(item => item.id === id); return clinic ? String(clinic.name || clinic.label || id) : String(id || ''); };
  function visible() {
    const q = state.search.trim().toLowerCase(), qd = digits(q);
    let list = state.records.filter(record => {
      if (state.filter === 'missing' && !blocking(record)) return false;
      if (state.filter === 'complete' && blocking(record)) return false;
      if (!['all', 'missing', 'complete'].includes(state.filter) && !record.flags.includes(state.filter)) return false;
      if (state.clinic !== 'all' && !(record.clinicIds || []).includes(state.clinic) && record.latestClinicId !== state.clinic) return false;
      if (!q) return true;
      const hay = `${record.fullName || ''}`.toLowerCase();
      return hay.includes(q) || (qd.length >= 3 && [record.fileNo, record.nationalId, record.mobile].some(value => digits(value).includes(qd)));
    });
    const by = {
      missing: (a, b) => b.flags.length - a.flags.length || Number(b.lastSeenAt || 0) - Number(a.lastSeenAt || 0),
      recent: (a, b) => Number(b.lastSeenAt || b.updatedAt || 0) - Number(a.lastSeenAt || a.updatedAt || 0),
      name: (a, b) => String(a.fullName || '').localeCompare(String(b.fullName || ''), 'ar')
    };
    return list.sort(by[state.sort] || by.missing);
  }

  function renderStatic() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
    document.title = `${T('قاعدة بيانات المرضى', 'Patient database')} | ${T('أفضل عناية', 'Best Care')}`;
    document.querySelectorAll('[data-i18n]').forEach(node => { const pair = I18N[node.dataset.i18n]; if (pair) node.textContent = T(pair[0], pair[1]); });
    $('langBtn').textContent = lang === 'en' ? 'العربية' : 'English';
    $('searchInput').placeholder = T('بحث بالاسم أو رقم الملف أو الهوية أو الجوال', 'Search name, file, ID or mobile');
    $('searchInput').setAttribute('aria-label', $('searchInput').placeholder);
    const clinic = $('clinicFilter'), sort = $('sortSelect');
    clinic.innerHTML = `<option value="all">${esc(T('كل العيادات', 'All clinics'))}</option>${state.clinics.map(item => `<option value="${esc(item.id)}">${esc(item.name || item.id)}</option>`).join('')}`; clinic.value = state.clinic;
    sort.innerHTML = [['missing', 'الأكثر نقصًا أولًا', 'Most incomplete first'], ['recent', 'الأحدث زيارة', 'Most recent visit'], ['name', 'الاسم', 'Name']].map(([v, ar, en]) => `<option value="${v}">${esc(T(ar, en))}</option>`).join(''); sort.value = state.sort;
    const rel = document.querySelector('#editForm [name=phoneRelationship]'); const current = rel.value;
    rel.innerHTML = RELATIONS.map(([v, ar, en]) => `<option value="${v}">${esc(T(ar, en))}</option>`).join(''); rel.value = current;
  }

  function render() {
    const total = state.records.length, incomplete = state.records.filter(blocking).length;
    const count = key => state.records.filter(record => record.flags.includes(key)).length;
    const counts = { all: total, missing: incomplete, complete: total - incomplete, file: count('file'), national: count('national'), phone: count('phone'), name: count('name'), shared: count('shared'), note: count('note') };
    $('summary').innerHTML = FILTERS.map(([key, ar, en]) => `<button type="button" class="stat stat-${key}${state.filter === key ? ' active' : ''}" data-filter="${key}" aria-pressed="${state.filter === key}"><span>${esc(T(ar, en))}</span><strong>${counts[key] ?? 0}</strong></button>`).join('');
    const list = visible(), slice = list.slice(0, state.shown);
    $('visibleLine').innerHTML = state.loading ? esc(T('جارٍ التحميل…', 'Loading…')) : `<strong>${list.length}</strong> ${esc(T('مريض ظاهر', 'patients shown'))} · ${esc(T('من', 'of'))} ${total}`;
    $('updatedAt').textContent = state.updatedAt ? `${T('آخر تحديث', 'Updated')} ${new Date(state.updatedAt).toLocaleTimeString(lang === 'en' ? 'en-GB' : 'ar-SA-u-nu-latn', { hour: '2-digit', minute: '2-digit' })}` : '';
    if (!state.loading && !list.length) { $('list').innerHTML = `<p class="empty">${esc(state.records.length ? T('لا مرضى بهذا التصفية.', 'No patients match.') : T('لا توجد سجلات بعد.', 'No records yet.'))}</p>`; }
    else $('list').innerHTML = slice.map(record => {
      const missing = key => record.flags.includes(key);
      const cell = (label, value, key) => `<div class="cell${key && missing(key) ? ' is-missing' : ''}"><span>${esc(label)}</span><b>${value ? esc(value) : `<em>${esc(T('ناقص', 'Missing'))}</em>`}</b></div>`;
      const clinics = [...new Set([record.latestClinicId, ...(record.clinicIds || [])].filter(Boolean))].map(clinicName).join('، ');
      return `<article class="row${blocking(record) ? ' has-missing' : ''}" data-canonical="${esc(record.canonical)}">
        <div class="row-head"><h2>${record.fullName ? esc(record.fullName) : `<em>${esc(T('بلا اسم', 'No name'))}</em>`}</h2>
          <div class="flags">${record.flags.map(flag => `<span class="flag flag-${flag}">${esc(T(FLAGS[flag][0], FLAGS[flag][1]))}</span>`).join('') || `<span class="flag flag-ok">${esc(T('مكتمل', 'Complete'))}</span>`}</div>
          <button type="button" class="btn edit" data-edit="${esc(record.canonical)}" aria-label="${esc(T(`تصحيح بيانات ${record.fullName || ''}`, `Correct ${record.fullName || ''}`))}">✏️ ${esc(record.flags.length ? T('إكمال وتصحيح', 'Complete & correct') : T('تصحيح', 'Correct'))}</button></div>
        <div class="cells">${cell(T('رقم الملف', 'File'), fileOf(record.fileNo), 'file')}${cell(T('الهوية', 'ID'), record.nationalId, 'national')}${cell(T('الجوال', 'Mobile'), record.mobile, 'phone')}${cell(T('العيادات', 'Clinics'), clinics)}${cell(T('آخر زيارة', 'Last seen'), fmtDate(record.lastSeenAt))}${cell(T('الخطط', 'Plans'), String(record.planCount || 0))}</div>
      </article>`;
    }).join('');
    $('moreBtn').hidden = list.length <= state.shown;
    $('moreBtn').textContent = T(`عرض المزيد (${list.length - state.shown} متبقٍ)`, `Show more (${list.length - state.shown} left)`);
    $('refreshBtn').disabled = state.loading;
  }

  function openEdit(canonical) {
    const record = state.records.find(item => item.canonical === canonical); if (!record) return;
    state.editing = record;
    const form = $('editForm');
    form.fullName.value = record.fullName || ''; form.fileNo.value = fileOf(record.fileNo); form.nationalId.value = record.nationalId || '';
    form.mobile.value = record.mobile || ''; form.phoneRelationship.value = record.phoneRelationship || ''; form.adminNotes.value = record.adminNotes || ''; form.notesReviewed.checked = false;
    $('editTitle').textContent = T('إكمال وتصحيح بيانات المريض', 'Complete & correct patient data');
    $('editHint').textContent = record.flags.length ? `${T('الناقص', 'Missing')}: ${record.flags.map(flag => T(FLAGS[flag][0], FLAGS[flag][1])).join('، ')}` : T('البيانات مكتملة؛ عدّل ما يلزم فقط.', 'Data is complete; change only what is needed.');
    $('editError').hidden = true; $('saveEdit').disabled = false;
    form.querySelectorAll('input,textarea').forEach(input => input.classList.toggle('need', (input.name === 'fileNo' && record.flags.includes('file')) || (input.name === 'nationalId' && record.flags.includes('national')) || (input.name === 'mobile' && record.flags.includes('phone')) || (input.name === 'fullName' && record.flags.includes('name'))));
    $('editDialog').showModal();
    (form.querySelector('.need') || form.fullName).focus();
  }

  async function saveEdit(event) {
    event.preventDefault();
    const form = $('editForm'), record = state.editing; if (!record) return;
    const value = { fullName: form.fullName.value.trim(), fileNo: form.fileNo.value.trim(), nationalId: digits(form.nationalId.value), mobile: form.mobile.value.trim(), phoneRelationship: form.phoneRelationship.value, adminNotes: form.adminNotes.value.trim(), notesReviewed: form.notesReviewed.checked };
    const fail = message => { $('editError').textContent = message; $('editError').hidden = false; };
    if (value.fullName.split(/\s+/).filter(Boolean).length < 2) return fail(T('اكتب الاسم الكامل (اسمان على الأقل).', 'Enter the full name (at least two words).'));
    if (value.mobile && !validPhone(value.mobile)) return fail(T('الجوال يجب أن يكون 05XXXXXXXX.', 'Mobile must be 05XXXXXXXX.'));
    if (value.nationalId && !validNational(value.nationalId)) return fail(T('الهوية 10 أرقام تبدأ بـ 1 أو 2.', 'ID must be 10 digits starting with 1 or 2.'));
    if (value.mobile) value.mobile = phoneOf(value.mobile);
    $('saveEdit').disabled = true;
    try {
      const data = await api('/api/patients', { method: 'PATCH', body: JSON.stringify({ canonical: record.canonical, patient: value, correctionId: `pdb-${record.canonical.slice(0, 12)}-${Date.now()}` }) });
      const saved = { ...record, ...data.record };
      const phoneCounts = new Map();
      state.records = state.records.map(item => (item.canonical === record.canonical ? saved : item));
      state.records.forEach(item => { const phone = phoneOf(item.mobile); if (validPhone(phone)) phoneCounts.set(phone, (phoneCounts.get(phone) || 0) + 1); });
      state.records = state.records.map(item => ({ ...item, flags: flagsFor(item, phoneCounts) }));
      $('editDialog').close(); state.editing = null; render();
      const row = document.querySelector(`[data-canonical="${CSS.escape(record.canonical)}"]`);
      row?.classList.add('saved'); setTimeout(() => row?.classList.remove('saved'), 1600);
    } catch (error) { $('saveEdit').disabled = false; fail(error.message || T('تعذر الحفظ.', 'Could not save.')); }
  }

  $('summary').addEventListener('click', event => { const button = event.target.closest('[data-filter]'); if (!button) return; state.filter = button.dataset.filter; state.shown = PAGE; render(); });
  $('list').addEventListener('click', event => { const button = event.target.closest('[data-edit]'); if (button) openEdit(button.dataset.edit); });
  let searchTimer = 0;
  $('searchInput').addEventListener('input', event => { clearTimeout(searchTimer); searchTimer = setTimeout(() => { state.search = event.target.value; state.shown = PAGE; render(); }, 150); });
  $('clinicFilter').addEventListener('change', event => { state.clinic = event.target.value; state.shown = PAGE; render(); });
  $('sortSelect').addEventListener('change', event => { state.sort = event.target.value; render(); });
  $('moreBtn').addEventListener('click', () => { state.shown += PAGE; render(); });
  $('refreshBtn').addEventListener('click', load);
  $('langBtn').addEventListener('click', () => { lang = lang === 'en' ? 'ar' : 'en'; try { localStorage.setItem('bestcare_lang', lang); } catch {} renderStatic(); render(); });
  $('editForm').addEventListener('submit', saveEdit);
  $('cancelEdit').addEventListener('click', () => { $('editDialog').close(); state.editing = null; });

  renderStatic(); render();
  load().then(renderStatic);
})();
