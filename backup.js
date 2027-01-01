// النسخ الاحتياطي (طلب د. يحيى 2027-01-01): قائمة النسخ اليومية، «انسخ الآن»، وتنزيل نسخة مشفّرة.
// الإدارة فقط (يفرضه الخادم). لا استرجاع من هذه الصفحة.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  let lang = 'ar';
  try { lang = localStorage.getItem('bestcare_lang') === 'en' ? 'en' : 'ar'; } catch {}
  const T = (ar, en) => (lang === 'en' ? en : ar);
  const I18N = {
    title: ['النسخ الاحتياطي', 'Backups'],
    subtitle: ['نسخة يومية تلقائية من بيانات العيادات بعد نهاية الدوام', 'An automatic daily copy of clinic data after closing'],
    back: ['العودة للداشبورد', 'Back to dashboard'], run: ['انسخ الآن', 'Back up now'],
    note: ['ملف التنزيل مشفّر بالعبارة التي تكتبها. العبارة لا تُحفظ في أي مكان، وإذا نسيتها لا يمكن فتح الملف.', 'The downloaded file is encrypted with the passphrase you type. It is stored nowhere; if you forget it the file cannot be opened.'],
    passTitle: ['عبارة تشفير الملف', 'File passphrase'], pass1: ['العبارة', 'Passphrase'], pass2: ['أعد كتابتها', 'Type it again'],
    cancel: ['إلغاء', 'Cancel'], download: ['تنزيل', 'Download'],
  };
  const state = { snapshots: [], today: '', min: 12, key: '', busy: false, drive: null };
  const driveNote = new URLSearchParams(location.search).get('drive') || '';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const size = bytes => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round((bytes || 0) / 1024))} KB`);
  const when = iso => { try { return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ar-SA-u-ca-gregory-nu-latn', { dateStyle: 'medium', timeStyle: 'short', hour12: true, timeZone: 'Asia/Riyadh' }).format(new Date(iso)); } catch { return String(iso || ''); } };
  const fail = message => { $('errorBox').textContent = message; $('errorBox').hidden = !message; };

  function applyLang() {
    document.documentElement.lang = lang; document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
    document.querySelectorAll('[data-i18n]').forEach(node => { const pair = I18N[node.dataset.i18n]; if (pair) node.textContent = pair[lang === 'en' ? 1 : 0]; });
    $('langBtn').textContent = lang === 'en' ? 'العربية' : 'English';
    document.title = `${T('النسخ الاحتياطي', 'Backups')} | ${T('أفضل عناية', 'Best Care')}`;
    render();
  }

  function render() {
    const latest = state.snapshots[0];
    const fresh = latest && (latest.dateKey === state.today || Date.now() - Date.parse(latest.createdAt || 0) < 36 * 3600 * 1000);
    $('status').innerHTML = [
      `<div class="bk-card ${fresh ? 'ok' : 'warn'}"><span>${T('آخر نسخة', 'Latest backup')}</span><strong>${latest ? esc(when(latest.createdAt)) : T('لا توجد نسخة بعد', 'No backup yet')}</strong></div>`,
      `<div class="bk-card"><span>${T('عدد النسخ المحفوظة', 'Stored backups')}</span><strong>${state.snapshots.length}</strong></div>`,
      `<div class="bk-card"><span>${T('الموعد اليومي', 'Daily time')}</span><strong>${T('10:30 م', '10:30 PM')}</strong></div>`,
    ].join('');
    renderDrive();
    $('list').innerHTML = state.snapshots.length ? state.snapshots.map(item => `
      <article class="row"><div class="bk-row">
        <div><h2>${esc(item.dateKey)}</h2><p>${esc(when(item.createdAt))} · ${T('سجلات', 'records')}: ${Number(item.entries || 0)} · ${esc(size(item.bytes))} · ${item.trigger === 'manual' ? T('يدوية', 'manual') : T('تلقائية', 'automatic')}</p></div>
        <button class="btn" type="button" data-download="${esc(item.key)}">${T('تنزيل مشفّر', 'Encrypted download')}</button>
      </div></article>`).join('') : `<p class="empty">${T('لا توجد نسخ بعد. اضغط «انسخ الآن» لأخذ أول نسخة.', 'No backups yet. Press “Back up now” to take the first one.')}</p>`;
  }

  const DRIVE_NOTES = {
    ok: ['تم ربط Google Drive. أول رفع يكون مع النسخة القادمة.', 'Google Drive is connected. The first upload happens with the next backup.'],
    denied: ['لم يكتمل الربط. أعد المحاولة من الزر.', 'The connection was not completed. Try again from the button.'],
    failed: ['رفضت Google طلب الربط. راجع إعداد التطبيق ثم أعد المحاولة.', 'Google rejected the connection. Check the app setup and try again.'],
    'no-refresh': ['Google لم تُرجع تفويضًا دائمًا. أزل صلاحية التطبيق من حساب Google ثم اربط من جديد.', 'Google returned no lasting grant. Remove the app from your Google account and connect again.'],
    'not-configured': ['إعداد Google Drive غير مكتمل في متغيرات Netlify.', 'Google Drive is not fully configured in the Netlify variables.'],
  };
  function renderDrive() {
    const drive = state.drive; const box = $('drive'); if (!drive) { box.hidden = true; return; } box.hidden = false;
    const note = DRIVE_NOTES[driveNote] ? `<p><strong>${esc(T(...DRIVE_NOTES[driveNote]))}</strong></p>` : '';
    const title = `<h2>${T('الرفع التلقائي إلى Google Drive', 'Automatic upload to Google Drive')}</h2>`;
    if (!drive.configured) {
      box.className = 'bk-drive warn';
      box.innerHTML = `${title}<p>${T('غير مفعّل بعد. ينقص في متغيرات Netlify:', 'Not enabled yet. Missing in the Netlify variables:')} ${drive.missing.map(name => `<code>${esc(name)}</code>`).join(' · ')}</p>${note}`;
      return;
    }
    if (!drive.connected) {
      box.className = 'bk-drive warn';
      box.innerHTML = `${title}<p>${T('الإعداد مكتمل. بقي أن توافق من حساب Google مرة واحدة.', 'Setup is complete. Approve once from your Google account.')}</p>${note}<div class="bk-actions"><a class="btn primary" href="/api/backup-drive?start=1">${T('ربط Google Drive', 'Connect Google Drive')}</a></div>`;
      return;
    }
    const last = drive.last;
    const line = !last ? T('مربوط. لم يُرفع شيء بعد.', 'Connected. Nothing uploaded yet.')
      : last.ok ? `${T('آخر رفع ناجح', 'Last successful upload')}: ${esc(when(last.at))} · ${esc(last.fileName || '')}`
        : `${T('آخر رفع فشل', 'The last upload failed')}: ${esc(when(last.at))} · ${esc(last.error || '')}`;
    box.className = `bk-drive ${!last || last.ok ? 'ok' : 'warn'}`;
    box.innerHTML = `${title}<p>${line}</p><p>${T('الملفات مشفّرة، في مجلد BestCare-Backups-Auto داخل حسابك.', 'Files are encrypted, in the BestCare-Backups-Auto folder of your account.')}</p>${note}<div class="bk-actions"><button id="driveOff" class="btn" type="button">${T('فصل الربط', 'Disconnect')}</button></div>`;
  }
  async function disconnectDrive() {
    try {
      const response = await fetch('/api/backup-drive', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'disconnect' }) });
      if (!response.ok) throw new Error(T('تعذر فصل الربط.', 'Could not disconnect.'));
      await load();
    } catch (error) { fail(error.message); }
  }

  async function load() {
    try {
      const response = await fetch('/api/backup', { credentials: 'same-origin', cache: 'no-store' });
      if (response.status === 401) { location.href = './?view=admin'; return; }
      if (!response.ok) throw new Error(response.status === 403 ? T('هذه الصفحة للإدارة فقط.', 'This page is for administrators only.') : T('تعذر تحميل قائمة النسخ.', 'Could not load the backup list.'));
      const data = await response.json();
      state.snapshots = Array.isArray(data.snapshots) ? data.snapshots : []; state.today = data.today || ''; state.min = Number(data.minPassphrase) || 12; state.drive = data.drive || null;
      fail(''); render();
    } catch (error) { fail(error.message); }
  }

  async function runNow() {
    if (state.busy) return; state.busy = true; $('runBtn').disabled = true; fail('');
    const before = state.snapshots[0]?.createdAt || '';
    try {
      const response = await fetch('/api/backup', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'run' }) });
      if (response.status !== 202) throw new Error(T('تعذر بدء النسخ.', 'The backup could not start.'));
      // النسخ يعمل في الخلفية: نفحص القائمة بضع مرات فقط ثم نتوقف (لا استطلاع دائم).
      for (let attempt = 0; attempt < 6; attempt += 1) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        await load();
        if ((state.snapshots[0]?.createdAt || '') !== before) break;
      }
      if ((state.snapshots[0]?.createdAt || '') === before) fail(T('النسخ ما زال يعمل. حدّث الصفحة بعد دقيقة.', 'The backup is still running. Refresh in a minute.'));
    } catch (error) { fail(error.message); }
    state.busy = false; $('runBtn').disabled = false;
  }

  function askPass(key) {
    state.key = key; $('pass1').value = ''; $('pass2').value = ''; $('passError').hidden = true;
    $('passHint').textContent = T(`اكتب عبارة من ${state.min} حرفًا على الأقل واحفظها في مكان آمن.`, `Type a passphrase of at least ${state.min} characters and keep it somewhere safe.`);
    $('passDialog').showModal(); $('pass1').focus();
  }

  async function download(event) {
    event.preventDefault();
    const one = $('pass1').value; const two = $('pass2').value;
    const problem = one.length < state.min ? T(`العبارة أقصر من ${state.min} حرفًا.`, `The passphrase is shorter than ${state.min} characters.`) : one !== two ? T('العبارتان غير متطابقتين.', 'The two passphrases do not match.') : '';
    if (problem) { $('passError').textContent = problem; $('passError').hidden = false; return; }
    try {
      const response = await fetch('/api/backup', { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'download', key: state.key, passphrase: one }) });
      if (!response.ok) throw new Error(response.status === 413 ? T('النسخة أكبر من حد التنزيل المباشر.', 'This backup is larger than the direct download limit.') : T('تعذر تنزيل النسخة.', 'The backup could not be downloaded.'));
      const blob = await response.blob(); const link = document.createElement('a');
      link.href = URL.createObjectURL(blob); link.download = `bestcare-backup-${state.key.slice(6, 16)}.bcbk`;
      document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(link.href), 4000);
      $('pass1').value = ''; $('pass2').value = ''; $('passDialog').close();
    } catch (error) { $('passError').textContent = error.message; $('passError').hidden = false; }
  }

  $('langBtn').addEventListener('click', () => { lang = lang === 'en' ? 'ar' : 'en'; try { localStorage.setItem('bestcare_lang', lang); } catch {} applyLang(); });
  $('runBtn').addEventListener('click', runNow);
  $('list').addEventListener('click', event => { const button = event.target.closest('[data-download]'); if (button) askPass(button.dataset.download); });
  $('drive').addEventListener('click', event => { if (event.target.closest('#driveOff')) disconnectDrive(); });
  $('passForm').addEventListener('submit', download);
  $('passCancel').addEventListener('click', () => $('passDialog').close());
  applyLang(); load();
})();
