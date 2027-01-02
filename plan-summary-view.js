/* ملخص الخطة المسعّرة للاستقبال (طلب د. يحيى 2026-12-27): عرض مباشر ومبسط — للقراءة فقط.
   - لا يكتب شيئًا ولا يُدخل مبالغ: يعرض الإجراءات والأسنان والأسعار والإجمالي وحالة الاعتماد والتوقيع كما هي في الخطة المحفوظة.
   - البيانات يمرّرها المستدعي (جسر الداشبورد)؛ هذا الملف لا يستدعي الخادم ولا يخزّن شيئًا على الجهاز. */
export const SUMMARY_ASSET_VERSION = '20261227-plansum';
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const cents = value => { if (value === '' || value === null || value === undefined) return null; const n = Number(value); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : null; };
const STATUS = {
  draft: ['قيد الإعداد', 'Being prepared', 'wait'], submitted: ['جاهزة لتوقيع المريض', 'Ready for patient signature', 'wait'],
  patient_accepted: ['موافقة قديمة · التوقيع معلق', 'Legacy consent · signature pending', 'wait'], approved: ['خطة معتمدة', 'Plan approved', 'ok'],
  approved_signed: ['خطة معتمدة وموقعة', 'Approved & signed', 'ok'], rejected: ['تحتاج تصحيحًا', 'Needs correction', 'bad'], cancelled: ['خطة ملغاة', 'Plan cancelled', 'bad']
};
export const money = (value, lang = 'ar') => value === null || value === undefined ? '—' : `${(value / 100).toLocaleString('en-US', { maximumFractionDigits: 2 })} ${lang === 'en' ? 'SAR' : 'ر.س'}`;

/* نموذج العرض: نفس قواعد صفحة الخطة — البند «مشمول» بصفر، السعر × العدد، والخصم = قبل − بعد عند توفر الاثنين. */
export function summaryModel(plan, lang = 'ar') {
  const en = lang === 'en', meta = plan?.meta || {}, status = String(meta.status || 'draft');
  let before = 0, after = 0, hasBefore = false, hasAfter = false, unpriced = 0, count = 0;
  const phases = (Array.isArray(plan?.phases) ? plan.phases : []).map((phase, index) => {
    const items = (Array.isArray(phase?.items) ? phase.items : []).filter(item => String(item?.code || item?.service || item?.customService || '').trim()).map(item => {
      const included = item.type === 'included', qty = Math.max(1, Number(item.qty || 1));
      const unitBefore = included ? 0 : cents(item.unitPriceBefore), unitAfter = included ? 0 : cents(item.unitPriceAfter);
      const lineBefore = unitBefore === null ? null : unitBefore * qty, lineAfter = unitAfter === null ? null : unitAfter * qty;
      if (lineBefore !== null) { before += lineBefore; hasBefore = true; }
      if (lineAfter !== null) { after += lineAfter; hasAfter = true; } else unpriced += 1;
      count += 1;
      const name = [String(item.customService || item.service || '').trim(), String(item.variant || '').trim()].filter(Boolean).join(' — ') || (en ? 'Procedure' : 'إجراء');
      return { name, teeth: (Array.isArray(item.teeth) ? item.teeth : []).map(String).filter(Boolean), qty, included, before: lineBefore, after: lineAfter, discounted: lineBefore !== null && lineAfter !== null && lineAfter < lineBefore };
    });
    return { title: String((en ? phase?.titleEn : '') || phase?.title || `${en ? 'Phase' : 'المرحلة'} ${index + 1}`), items };
  }).filter(phase => phase.items.length);
  const vatMode = plan?.financial?.vatMode === 'auto' ? 'borne_by_state' : String(plan?.financial?.vatMode || 'unconfirmed');
  const vat = hasAfter && vatMode === 'standard_15' ? Math.round(after * .15) : 0;
  const label = STATUS[status] || STATUS.draft;
  const signed = status === 'approved_signed' && Boolean(meta.consentMethod) && Boolean(meta.consentEvidenceId) && Number(meta.patientAcceptedAt || 0) > 0;
  const adminApproved = meta.adminApprovalStatus === 'approved' || ['approved', 'approved_signed'].includes(status);
  return {
    planNo: String(meta.planNo || ''), status, statusText: label[en ? 1 : 0], tone: label[2], signed, adminApproved,
    final: !['cancelled', 'rejected'].includes(status) && (signed || adminApproved),
    patientName: String(plan?.patient?.fullName || ''), fileNo: String(plan?.patient?.fileNo || ''),
    phases, count, unpriced, priced: hasAfter,
    totals: { before: hasBefore ? before : null, after: hasAfter ? after : null, saving: hasBefore && hasAfter && before > after ? before - after : null, vat, net: hasAfter ? after + vat : null }
  };
}

export function summaryHtml(model, lang = 'ar') {
  const en = lang === 'en', t = (ar, english) => en ? english : ar;
  const chip = (text, tone) => `<span class="ps-chip" data-tone="${tone}">${esc(text)}</span>`;
  const chips = [chip(model.statusText, model.tone),
    model.signed ? chip(t('✓ موقعة من المريض', '✓ Signed by patient'), 'ok') : model.status === 'cancelled' ? '' : chip(t('لم يوقع المريض بعد', 'Not signed yet'), 'wait'),
    model.unpriced ? chip(t(`${model.unpriced} بند بلا سعر`, `${model.unpriced} unpriced item(s)`), 'bad') : ''].join('');
  const warn = model.status === 'cancelled' ? t('هذه الخطة ملغاة — لا يُحصَّل بناءً عليها.', 'This plan is cancelled — do not charge from it.')
    : !model.final ? t('الخطة غير معتمدة بعد — الأسعار غير نهائية.', 'The plan is not approved yet — prices are not final.') : '';
  const phases = model.phases.map(phase => `<section class="ps-phase"><h3>${esc(phase.title)}</h3><ul>${phase.items.map(item => `<li>
      <div class="ps-item"><b>${esc(item.name)}</b>${item.teeth.length ? `<span class="ps-teeth">${t('الأسنان', 'Teeth')}: <bdi>${esc(item.teeth.join(en ? ', ' : '، '))}</bdi></span>` : ''}${item.qty > 1 ? `<span class="ps-qty">× ${item.qty}</span>` : ''}</div>
      <div class="ps-price">${item.included ? `<b class="ps-free">${t('مشمول', 'Included')}</b>` : `${item.discounted ? `<s>${esc(money(item.before, lang))}</s>` : ''}<b>${esc(money(item.after, lang))}</b>`}</div></li>`).join('')}</ul></section>`).join('');
  const totals = model.priced ? `<section class="ps-totals">
      ${model.totals.saving ? `<div><span>${t('قبل الخصم', 'Before discount')}</span><b>${esc(money(model.totals.before, lang))}</b></div><div class="ps-save"><span>${t('الخصم', 'Discount')}</span><b>− ${esc(money(model.totals.saving, lang))}</b></div>` : ''}
      ${model.totals.vat ? `<div><span>${t('ضريبة القيمة المضافة 15%', 'VAT 15%')}</span><b>${esc(money(model.totals.vat, lang))}</b></div>` : ''}
      <div class="ps-net"><span>${t('الإجمالي المطلوب', 'Total due')}</span><b>${esc(money(model.totals.net, lang))}</b></div></section>`
    : `<p class="ps-empty">${t('الخطة لم تُسعَّر بعد.', 'This plan has no prices yet.')}</p>`;
  return `<div class="ps-chips">${chips}</div>${warn ? `<p class="ps-warn" role="alert">${esc(warn)}</p>` : ''}
    ${model.phases.length ? phases : `<p class="ps-empty">${t('لا توجد إجراءات في الخطة.', 'The plan has no procedures.')}</p>`}${model.phases.length ? totals : ''}`;
}

/* نافذة الملخص: تُنشأ عند الطلب وتُزال عند الإغلاق. load() يعيد {name,file,plan} أو {noIdentity}|{missing}|{error}. */
export function openPlanSummary({ lang = 'ar', load, openFull = null } = {}) {
  const en = lang === 'en', t = (ar, english) => en ? english : ar;
  if (!document.getElementById('psStyles')) { const link = document.createElement('link'); link.id = 'psStyles'; link.rel = 'stylesheet'; link.href = `./plan-summary-view.css?v=${SUMMARY_ASSET_VERSION}`; document.head.append(link); }
  document.getElementById('psOverlay')?.remove();
  const overlay = document.createElement('div'); overlay.id = 'psOverlay'; overlay.className = 'ps-overlay'; overlay.dir = en ? 'ltr' : 'rtl';
  overlay.innerHTML = `<div class="ps-card" role="dialog" aria-modal="true" aria-labelledby="psTitle">
    <header><div><h2 id="psTitle">${t('ملخص الخطة المسعّرة', 'Costed plan summary')}</h2><p id="psWho" class="ps-who"></p></div><button type="button" class="ps-close" id="psClose" aria-label="${t('إغلاق', 'Close')}">✕</button></header>
    <div class="ps-body" id="psBody"><p class="ps-empty">${t('جارٍ تحميل الخطة…', 'Loading the plan…')}</p></div>
    <footer><span class="ps-note">${t('للعرض فقط — التعديل من صفحة الخطة.', 'View only — edit from the plan page.')}</span><button type="button" class="ps-full" id="psFull" hidden>${t('فتح الخطة كاملة', 'Open the full plan')}</button></footer></div>`;
  const previous = document.activeElement;
  const close = () => { document.removeEventListener('keydown', onKey); overlay.remove(); if (previous && typeof previous.focus === 'function') previous.focus(); };
  const onKey = event => { if (event.key === 'Escape') close(); };
  overlay.addEventListener('click', event => { if (event.target === overlay) close(); });
  document.addEventListener('keydown', onKey);
  document.body.append(overlay);
  overlay.querySelector('#psClose').addEventListener('click', close); overlay.querySelector('#psClose').focus();
  const body = overlay.querySelector('#psBody'), who = overlay.querySelector('#psWho'), full = overlay.querySelector('#psFull');
  const message = text => { body.innerHTML = `<p class="ps-empty">${esc(text)}</p>`; };
  Promise.resolve().then(load).then(context => {
    if (!overlay.isConnected) return;
    who.textContent = [context?.name, context?.file ? `${t('ملف', 'File')} ${context.file}` : ''].filter(Boolean).join(' · ');
    if (context?.noIdentity) return message(t('أكمل رقم الملف أو الهوية أولًا — لا تُربط الخطة بالاسم أو الجوال.', 'Add a file number or national ID first — plans are never matched by name or phone.'));
    if (context?.error) return message(t('تعذر تحميل الخطة. تحقق من الاتصال وحاول مرة أخرى.', 'Could not load the plan. Check the connection and try again.'));
    if (!context?.plan) return message(t('لا توجد خطة علاجية مسعّرة محفوظة لهذا المريض.', 'No costed treatment plan is saved for this patient.'));
    const model = summaryModel(context.plan, lang);
    who.textContent = [context.name || model.patientName, context.file || model.fileNo ? `${t('ملف', 'File')} ${context.file || model.fileNo}` : '', model.planNo ? `${t('خطة', 'Plan')} ${model.planNo}` : ''].filter(Boolean).join(' · ');
    body.innerHTML = summaryHtml(model, lang);
    if (typeof openFull === 'function') { full.hidden = false; full.addEventListener('click', () => { close(); openFull(); }); }
  }).catch(() => { if (overlay.isConnected) message(t('تعذر تحميل الخطة. تحقق من الاتصال وحاول مرة أخرى.', 'Could not load the plan. Check the connection and try again.')); });
  return { close };
}
