// تذكيرات متابعة حالات المعمل للممرضة في شاشة الخطة السريعة.
// الطبيب يحدد موعد التذكير عند إضافة حالة المعمل؛ تظهر هنا الحالات التي حلّ موعدها (أو تأخرت) ولم تُنهَ متابعتها.
// تُحمَّل عند فتح الصفحة وعند العودة إليها فقط (بلا استطلاع دوري) حفاظًا على حصة الاستدعاءات.
(() => {
  'use strict';
  const params = new URLSearchParams(location.search);
  const en = () => (document.documentElement.lang || params.get('lang') || 'ar') === 'en';
  const T = (ar, e) => en() ? e : ar;
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DONE = new Set(['delivered_patient', 'cancelled']);
  let clinicId = params.get('clinic') || '', busy = false, cases = [];
  const style = document.createElement('style');
  style.textContent = `.lab-fu{position:relative;z-index:40;width:min(860px,calc(100% - 20px));margin:10px auto 0;padding:12px 14px;border-radius:18px;background:#fff7e8;border:1px solid #f0d49a;box-shadow:0 8px 22px rgba(122,75,0,.12);font-family:inherit}
.lab-fu summary{display:flex;align-items:center;gap:8px;min-height:44px;font-weight:800;color:#7a4b00;cursor:pointer;list-style:none}
.lab-fu summary::-webkit-details-marker{display:none}
.lab-fu .n{display:inline-grid;place-items:center;min-width:26px;height:26px;padding:0 6px;border-radius:999px;background:#e76f51;color:#fff;font-size:13px}
.lab-fu ul{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:8px}
.lab-fu li{display:flex;align-items:center;gap:10px;justify-content:space-between;flex-wrap:wrap;padding:10px 12px;border-radius:14px;background:#fff;border:1px solid #f3dca8}
.lab-fu li.late{border-color:#e76f51}
.lab-fu li b{font-size:15px;color:#264653}.lab-fu li small{display:block;color:#6b5a3a;font-size:12px;margin-top:2px}
.lab-fu li .due{font-weight:800;color:#b3261e}
.lab-fu button{min-height:44px;padding:0 14px;border-radius:12px;border:1px solid #2A9D8F;background:#2A9D8F;color:#fff;font:700 14px inherit;font-family:inherit;cursor:pointer}
.lab-fu button:disabled{opacity:.6}`;
  document.head.append(style);
  const box = document.createElement('details'); box.className = 'lab-fu'; box.id = 'labFollowUps'; box.hidden = true; box.open = true;
  const mount = () => { if (!box.isConnected) document.body.insertAdjacentElement('afterbegin', box); };
  const dayStart = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  function due() {
    const end = dayStart(Date.now()) + 86400000;
    return cases.filter(item => Number(item.followUpAt) > 0 && Number(item.followUpAt) < end && !(Number(item.followUpDoneAt) >= Number(item.followUpAt)) && !DONE.has(item.status))
      .sort((a, b) => a.followUpAt - b.followUpAt);
  }
  function render() {
    const list = due(); mount();
    box.hidden = !list.length; if (!list.length) { box.innerHTML = ''; return; }
    const today = dayStart(Date.now());
    box.innerHTML = `<summary>🔔 ${esc(T('متابعات المعمل المستحقة', 'Lab follow-ups due'))} <span class="n">${list.length}</span></summary><ul>${list.map(item => {
      const lateDays = Math.round((today - dayStart(item.followUpAt)) / 86400000), work = (item.items || []).map(i => i.name).filter(Boolean).join('، ') || T('حالة معمل', 'Lab case');
      const lab = item.labName === 'other' ? item.customLabName : item.labName, name = item.patient?.name || item.patient?.fullName || '—', file = item.patient?.file || item.patient?.fileNo || '';
      const when = lateDays > 0 ? T(`متأخرة ${lateDays} يوم`, `${lateDays} day(s) overdue`) : T('اليوم', 'Today');
      return `<li class="${lateDays > 0 ? 'late' : ''}"><div><b>${esc(name)}</b>${file ? ` <small style="display:inline">· ${esc(T('ملف', 'File'))} ${esc(file)}</small>` : ''}<small>${esc(work)} · ${esc(lab || '')} · <span class="due">${esc(when)}</span></small></div><button type="button" data-fu-done="${esc(item.id)}">✓ ${esc(T('تمت المتابعة', 'Followed up'))}</button></li>`;
    }).join('')}</ul>`;
  }
  async function resolveClinic() {
    if (clinicId) return clinicId;
    try { const r = await fetch('/api/auth?action=session', { credentials: 'include', cache: 'no-store' }), d = await r.json(); clinicId = d?.user?.clinicId || ''; } catch { clinicId = ''; }
    return clinicId;
  }
  async function load() {
    if (busy || document.hidden || navigator.onLine === false) return; busy = true;
    try {
      const id = await resolveClinic(); if (!id) return;
      const r = await fetch(`/api/lab-cases?clinic=${encodeURIComponent(id)}`, { credentials: 'include', cache: 'no-store' });
      if (!r.ok) return; const d = await r.json(); cases = Array.isArray(d.cases) ? d.cases : []; render();
    } catch { /* تبقى آخر قائمة معروضة */ } finally { busy = false; }
  }
  box.addEventListener('click', async event => {
    const button = event.target.closest('[data-fu-done]'); if (!button) return;
    button.disabled = true;
    try {
      const r = await fetch(`/api/lab-cases?clinic=${encodeURIComponent(clinicId)}`, { method: 'PATCH', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ clinicId, id: button.dataset.fuDone, followUpDoneAt: Date.now() }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'failed');
      cases = cases.map(item => item.id === d.case?.id ? d.case : item); render();
    } catch { button.disabled = false; button.textContent = T('تعذّر الحفظ — أعد المحاولة', 'Could not save — retry'); }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
  // تبديل اللغة من الصفحة يغيّر <html lang>: تُعاد صياغة القائمة باللغة الجديدة دون طلب جديد للخادم
  let renderedLang = document.documentElement.lang;
  new MutationObserver(() => { if (document.documentElement.lang === renderedLang) return; renderedLang = document.documentElement.lang; if (cases.length) render(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', load); else load();
})();
