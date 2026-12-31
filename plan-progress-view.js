/* تقدم الخطة العلاجية (طلب المالك 2026-12-12): مكوّن مشترك بين صفحة مراجعة الخطط السريعة ولوحة «تقدم الخطة» في شاشة الطبيب.
   - العرض فقط: لا يكتب شيئًا. المنجز يُشتق بـ quickPlanProgress (أوامر الدفع + المنجز بلا دفعة في زيارات المريض نفسه برقم ملف تام).
   - رسم الأسنان هو رسم «مكتمل»/الخطة السريعة نفسه (قالب ui-v2 «progress» المستخرج آليًا من «done» + منطق المسودة BestCareQuickPlan)،
     مع حالة «منجز ✓» (alldone) و«متبقٍ» و«محتمل». لا مكتبات ولا طلبات: البيانات تُمرَّر من المستدعي. */
import { quickPlanProgress, TREATMENT_PHASES, treatmentPhase, treatmentPhaseLabel, procedureDisplayLabel, toothLabel, isJawScope } from './quick-plan-core.js';

export const PROGRESS_ASSET_VERSION = '20261231-link';
// رمز الإجراء في قائمة العيادة ← اسم الإجراء في مسودة الرسم (نفس جدول ui-v2.js / ui-v2-quickplan.js)
export const DRAFT_NAMES = Object.freeze({ 'cosmetic-filling': 'حشوة تجميلية', 'post-rct-filling': 'حشوة بعد علاج العصب', 'root-canal': 'علاج عصب', 'root-canal-retreatment': 'إعادة علاج عصب', 'ceramic-crown': 'تركيب تاج سيراميك', 'implant-crown': 'تاج سيراميك فوق الزرعة', temporary: 'تركيب مؤقت', 'ceramic-veneer': 'فينير سيراميك', 'remove-crown': 'إزالة تاج', 'place-post': 'تركيب وتد', 'remove-post': 'إزالة وتد', extraction: 'خلع', 'implant-surgery': 'زراعة — الجزء الجراحي', 'implant-prosthetic-abutment': 'دعامة زراعة', 'bone-graft': 'تطعيم عظمي', 'sinus-lift': 'رفع جيب أنفي', 'periodontal-treatment': 'علاج لثة', 'prosthesis-old-implant': 'تركيبة على زرعة قديمة', 'implant-removal': 'إزالة زرعة', 'fix-previous-procedure': 'حل مشكلة إجراء سابق' });
const PHASE_NO = { initial: 1, implant: 2, prosthetic: 3, all: 1 };
const FDI = /^[1-4][1-8]$/;
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const codeOf = item => String(item?.procedureId || item?.procedureCode || item?.code || '');

// visits من سجل المريض (patient-profile appointments) بالشكل الذي يقبله quickPlanProgress
export function visitsFromAppointments(appointments = []) {
  return (Array.isArray(appointments) ? appointments : []).map(visit => ({ date: String(visit?.date || ''), entries: [...(Array.isArray(visit?.paymentItems) ? visit.paymentItems : []), ...(Array.isArray(visit?.doneItems) ? visit.doneItems : [])] }));
}

// يوم الرياض لتاريخ إنشاء الخطة (المنجز يُحتسب منذ ذلك اليوم)
export function riyadhDay(ms) {
  const value = Number(ms); if (!Number.isFinite(value) || value <= 0) return '';
  try { const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(value)); const part = type => parts.find(entry => entry.type === type)?.value || ''; return `${part('year')}-${part('month')}-${part('day')}`; } catch { return ''; }
}

/* النموذج: لكل بند حالته (منجز وتاريخه أو متبقٍ)، ولكل سن حالة واحدة:
   done = كل بنوده منجزة · partial = بعضها · remaining = لا شيء منها · possible = بنود محتملة فقط (لا تدخل في العد). */
export function progressModel(items = [], progress = null, optionalItems = []) {
  const list = Array.isArray(items) ? items : [];
  const result = progress && Array.isArray(progress.items) ? progress : { items: list.map(() => ({ done: false, date: '' })) };
  const entries = list.map((item, index) => {
    const tooth = String(item?.toothNumber || '').trim(), state = result.items[index] || {};
    return { index, item, code: codeOf(item), tooth, scope: isJawScope(tooth), phase: treatmentPhase(item?.category), done: Boolean(state.done), date: state.done ? String(state.date || '') : '' };
  });
  const optional = (Array.isArray(optionalItems) ? optionalItems : []).filter(item => codeOf(item)).map(item => ({ item, code: codeOf(item), tooth: String(item?.toothNumber || '').trim(), phase: treatmentPhase(item?.category), optional: true }));
  const teeth = {};
  const slot = tooth => (teeth[tooth] ||= { tooth, entries: [], optional: [], done: 0, total: 0, state: 'possible' });
  entries.filter(entry => FDI.test(entry.tooth)).forEach(entry => { const node = slot(entry.tooth); node.entries.push(entry); node.total += 1; if (entry.done) node.done += 1; });
  optional.filter(entry => FDI.test(entry.tooth)).forEach(entry => slot(entry.tooth).optional.push(entry));
  Object.values(teeth).forEach(node => { node.state = toothState(node); });
  const done = entries.filter(entry => entry.done).length, total = entries.length;
  const phases = TREATMENT_PHASES.map(phase => ({ id: phase.id, done: entries.filter(entry => entry.phase === phase.id && entry.done), remaining: entries.filter(entry => entry.phase === phase.id && !entry.done) })).filter(phase => phase.done.length || phase.remaining.length);
  return { entries, optional, teeth, phases, done, total, remaining: total - done, pct: total ? Math.round(done / total * 100) : 0 };
}
export function toothState(node) {
  if (!node || !node.total) return node && node.optional && node.optional.length ? 'possible' : 'none';
  if (node.done >= node.total) return 'done';
  return node.done > 0 ? 'partial' : 'remaining';
}
/* ربط الخطة المسعّرة المعتمدة بالتقدم (طلب د. يحيى 2026-12-27): مريض بلا خطة سريعة تُعرض له خطته المسعّرة المعتمدة،
   والمنجز يُشتق من أوامر الدفع كما في الخطة السريعة — للعرض فقط، بلا إنشاء خطط ولا كتابة على سجل المريض.
   البند بلا رقم سن يُكرَّر بعدده ويُطابَق بالإجراء والعدد؛ البنود المشمولة (بلا سعر) لا تدخل في العد. */
export const COSTED_APPROVED = Object.freeze(['approved', 'approved_signed']);
export function costedPlanItems(plan) {
  const out = [];
  for (const phase of Array.isArray(plan?.phases) ? plan.phases : []) {
    const category = ['initial', 'implant', 'prosthetic'].includes(phase?.kind) ? phase.kind : '';
    for (const item of Array.isArray(phase?.items) ? phase.items : []) {
      const code = String(item?.code || '').trim();
      if (!code || item?.type === 'included') continue;
      const name = [String(item?.customService || item?.service || '').trim(), String(item?.variant || '').trim()].filter(Boolean).join(' — ');
      const base = { procedureId: code, procedureCode: code, officialName: name || code, officialNameEn: '', category: item?.category || category, source: 'costed' };
      const teeth = [...new Set((Array.isArray(item?.teeth) ? item.teeth : []).map(String).filter(tooth => FDI.test(tooth)))];
      if (teeth.length) teeth.forEach(tooth => out.push({ ...base, toothNumber: tooth }));
      else for (let copy = Math.max(1, Math.min(60, Math.floor(Number(item?.qty) || 1))); copy > 0; copy -= 1) out.push({ ...base, toothNumber: '' });
    }
  }
  return out.slice(0, 120);
}
export function buildCostedProgress(plan, appointments, sinceDate = '') {
  const items = costedPlanItems(plan);
  return progressModel(items, quickPlanProgress(items, visitsFromAppointments(appointments), { sinceDate: /^\d{4}-\d{2}-\d{2}$/.test(String(sinceDate)) ? sinceDate : '', looseTeeth: true }), []);
}
export function buildProgress(plan, appointments) {
  const items = Array.isArray(plan?.items) ? plan.items : [];
  const progress = quickPlanProgress(items, visitsFromAppointments(appointments), { sinceDate: riyadhDay(plan?.createdAt) });
  return progressModel(items, progress, plan?.optionalItems);
}

/* ربط الخطط (طلب د. يحيى 2026-12-31): مطابقة الخطة السريعة مع الخطة المسعّرة مع المنجز بقواعد ثابتة — للعرض فقط، بلا كتابة.
   المفتاح: رمز الإجراء + رقم السن. بند مسعّر بلا سن يُطابَق بالإجراء والعدد. لا ربط بالاسم أو الجوال: البيانات كلها لملف المريض نفسه.
   الناتج قائمة «تحتاج مراجعة» بأسباب محددة: غير مسعّر · مسعّر خارج الخطة السريعة · منجز خارج الخطة · منجز بلا رقم سن. */
export const PLAN_LINK_REASONS = Object.freeze(['unpriced', 'costed_only', 'outside', 'no_tooth']);
export function buildPlanLink(quickPlan, costedPlan, appointments) {
  const quick = (Array.isArray(quickPlan?.items) ? quickPlan.items : []).map(item => ({ item, code: codeOf(item), tooth: String(item?.toothNumber || '').trim() })).filter(entry => entry.code);
  const costed = costedPlan ? costedPlanItems(costedPlan).map(item => ({ item, code: codeOf(item), tooth: String(item.toothNumber || '') })) : [];
  const review = [];
  // 1) السريعة ↔ المسعّرة: تطابق تام بالسن ثم بالإجراء والعدد للبنود المسعّرة بلا سن
  const openCosted = costed.map(entry => ({ ...entry, used: false }));
  let priced = 0;
  const unpriced = [];
  quick.forEach(entry => {
    const hit = openCosted.find(other => !other.used && other.code === entry.code && other.tooth === entry.tooth) || openCosted.find(other => !other.used && other.code === entry.code && !other.tooth);
    if (hit) { hit.used = true; priced += 1; } else unpriced.push(entry);
  });
  if (costedPlan) {
    unpriced.forEach(entry => review.push({ reason: 'unpriced', code: entry.code, tooth: entry.tooth, item: entry.item, date: '' }));
    openCosted.filter(entry => !entry.used).forEach(entry => review.push({ reason: 'costed_only', code: entry.code, tooth: entry.tooth, item: entry.item, date: '' }));
  }
  // 2) المنجز ↔ الخطة (السريعة، وإن لم توجد فالمسعّرة): كل تسجيل يُحتسب لبند واحد
  const sinceDate = riyadhDay(quickPlan?.createdAt), planItems = (quick.length ? quick : costed).map(entry => ({ ...entry, used: false }));
  const records = [];
  visitsFromAppointments(appointments).filter(visit => /^\d{4}-\d{2}-\d{2}$/.test(visit.date) && (!sinceDate || visit.date >= sinceDate)).sort((a, b) => a.date.localeCompare(b.date)).forEach(visit => visit.entries.forEach(entry => {
    const code = String(entry?.code || ''); if (!code) return;
    const teeth = (Array.isArray(entry?.teeth) ? entry.teeth : []).map(String).filter(tooth => FDI.test(tooth));
    if (teeth.length) teeth.forEach(tooth => records.push({ code, tooth, date: visit.date, entry }));
    else for (let copy = Math.max(1, Math.min(99, Math.floor(Number(entry?.quantity) || 1))); copy > 0; copy -= 1) records.push({ code, tooth: '', date: visit.date, entry });
  }));
  let done = 0;
  records.forEach(record => {
    const exact = planItems.find(other => !other.used && other.code === record.code && (FDI.test(other.tooth) ? other.tooth === record.tooth : true));
    if (exact) { exact.used = true; done += 1; return; }
    /* تسجيل بلا رقم سن لبند محدد السن: لا يُحتسب منجزًا (كما في حساب التقدم نفسه) — يُعرض للمراجعة مع الأسنان المحتملة */
    const candidates = !record.tooth ? planItems.filter(other => !other.used && other.code === record.code) : [];
    if (candidates.length) { review.push({ reason: 'no_tooth', code: record.code, tooth: '', item: candidates[0].item, date: record.date, candidates: candidates.map(other => other.tooth).filter(tooth => FDI.test(tooth)) }); return; }
    review.push({ reason: 'outside', code: record.code, tooth: record.tooth, item: { procedureId: record.code, officialName: [record.entry?.name, record.entry?.service, record.entry?.label].map(value => String(value || '').trim()).find(value => value && value !== record.code) || DRAFT_NAMES[record.code] || '' }, date: record.date });
  });
  const linkedById = Boolean(costedPlan && quickPlan?.id && String(costedPlan?.meta?.sourceQuickPlanId || '') === String(quickPlan.id));
  return { hasQuick: quick.length > 0, hasCosted: Boolean(costedPlan), costedStatus: String(costedPlan?.meta?.status || ''), costedPlanNo: String(costedPlan?.meta?.planNo || ''), linkedById,
    quickTotal: quick.length, costedTotal: costed.length, priced, done, remaining: Math.max(0, planItems.length - done), review, ok: review.length === 0 };
}
export function planLinkHtml(link, lang = 'ar') {
  if (!link || (!link.hasQuick && !link.hasCosted)) return '';
  const ar = lang === 'ar', L = (a, e) => ar ? a : e;
  const reason = { unpriced: L('في الخطة السريعة وغير موجود في المسعّرة', 'In the quick plan but missing from the costed plan'), costed_only: L('في المسعّرة وغير موجود في الخطة السريعة', 'In the costed plan but not in the quick plan'), outside: L('منجز خارج الخطة', 'Completed outside the plan'), no_tooth: L('منجز بلا رقم سن — لم يُحتسب في التقدم', 'Completed without a tooth number — not counted in progress') };
  const where = entry => FDI.test(entry.tooth) ? `${L('السن', 'tooth')} <bdi dir="ltr">${esc(entry.tooth)}</bdi>` : entry.tooth ? esc(toothLabel(entry.tooth, lang)) : '';
  const chip = (label, value, tone) => `<span class="pp-link-chip ${tone}"><b>${esc(value)}</b>${esc(label)}</span>`;
  const costedLine = !link.hasCosted ? L('لا توجد خطة مسعّرة لهذا المريض بعد.', 'No costed plan for this patient yet.')
    : `${L('الخطة المسعّرة', 'Costed plan')}${link.costedPlanNo ? ` <bdi dir="ltr">${esc(link.costedPlanNo)}</bdi>` : ''} · ${COSTED_APPROVED.includes(link.costedStatus) ? L('معتمدة', 'approved') : L('غير معتمدة بعد', 'not approved yet')} · ${link.linkedById ? L('مربوطة بهذه الخطة السريعة برقم مرجعي', 'linked to this quick plan by reference') : L('غير منشأة من هذه الخطة السريعة', 'not created from this quick plan')}`;
  const rows = link.review.slice(0, 12).map(entry => `<li class="pp-link-row is-${entry.reason}"><span class="pp-link-what">${esc(procedureDisplayLabel(entry.item, lang) || (ar ? DRAFT_NAMES[entry.code] : '') || entry.code)}${where(entry) ? ` · ${where(entry)}` : ''}${entry.date ? ` · <bdi dir="ltr">${esc(entry.date)}</bdi>` : ''}</span><span class="pp-link-why">${esc(reason[entry.reason] || entry.reason)}${entry.candidates?.length ? ` · ${esc(L('الأسنان المحتملة', 'possible teeth'))}: <bdi dir="ltr">${esc(entry.candidates.join(', '))}</bdi>` : ''}</span></li>`).join('');
  return `<section class="pp-link ${link.ok ? 'is-ok' : 'is-review'}" data-pp-link aria-label="${esc(L('ربط الخطط', 'Plan linking'))}"><header class="pp-link-head"><h3>${esc(L('ربط الخطة السريعة والمسعّرة والمنجز', 'Quick plan, costed plan and completed work'))}</h3><span class="pp-link-badge">${link.ok ? esc(L('✓ مترابطة', '✓ Linked')) : esc(L(`تحتاج مراجعة (${link.review.length})`, `Needs review (${link.review.length})`))}</span></header>
<div class="pp-link-chips">${chip(L('بند في السريعة', 'quick items'), link.quickTotal, 'q')}${link.hasCosted ? chip(L('منها في المسعّرة', 'in the costed plan'), `${link.priced}/${link.quickTotal}`, 'c') : ''}${chip(L('منجز', 'done'), link.done, 'd')}${chip(L('متبقٍ', 'remaining'), link.remaining, 'r')}</div>
<p class="pp-link-note">${costedLine}</p>${rows ? `<ul class="pp-link-list">${rows}</ul>${link.review.length > 12 ? `<p class="pp-link-note">${esc(L(`و${link.review.length - 12} بندًا آخر.`, `and ${link.review.length - 12} more.`))}</p>` : ''}` : ''}</section>`;
}

// ===== الصياغة السريرية الموجزة: المنجز (السن، الإجراء، التاريخ) ثم المتبقي حسب المراحل =====
const joinAr = values => values.length <= 1 ? values.join('') : `${values.slice(0, -1).join('، ')} و${values[values.length - 1]}`;
const joinEn = values => values.length <= 1 ? values.join('') : `${values.slice(0, -1).join(', ')} and ${values[values.length - 1]}`;
const whereOf = (entry, lang) => entry.scope ? toothLabel(entry.tooth, lang) : entry.tooth ? (lang === 'ar' ? `السن ${entry.tooth}` : `tooth #${entry.tooth}`) : '';
// يجمع البنود المتبقية حسب الإجراء: «حشوة تجميلية للأسنان 11 و21»
function groupRemaining(list, lang) {
  const groups = new Map();
  list.forEach(entry => { const label = procedureDisplayLabel(entry.item, lang) || entry.code; const group = groups.get(label) || { label, teeth: [], other: [] }; if (FDI.test(entry.tooth)) group.teeth.push(entry.tooth); else if (entry.tooth) group.other.push(toothLabel(entry.tooth, lang)); else group.other.push(lang === 'ar' ? 'بلا سن' : 'no tooth'); groups.set(label, group); });
  return [...groups.values()].map(group => {
    const teeth = [...group.teeth].sort((a, b) => Number(a) - Number(b));
    const parts = [];
    if (teeth.length) parts.push(lang === 'ar' ? `${teeth.length > 1 ? 'للأسنان' : 'للسن'} ${joinAr(teeth)}` : `on ${teeth.length > 1 ? 'teeth' : 'tooth'} ${joinEn(teeth.map(tooth => `#${tooth}`))}`);
    if (group.other.length) parts.push(`(${group.other.join(lang === 'ar' ? '، ' : ', ')})`);
    return `${group.label}${parts.length ? ` ${parts.join(' ')}` : ''}`;
  });
}
export function progressNoteLines(model, lang = 'ar') {
  if (!model || !model.total) return [];
  const ar = lang === 'ar', lines = [];
  lines.push(ar ? `الموقف الحالي: أُنجز ${model.done} من ${model.total} إجراءً (${model.pct}%)، والمتبقي ${model.remaining}.` : `Current status: ${model.done} of ${model.total} procedures completed (${model.pct}%); ${model.remaining} remaining.`);
  const done = model.entries.filter(entry => entry.done).sort((a, b) => a.date.localeCompare(b.date) || a.index - b.index);
  if (done.length) {
    lines.push(ar ? 'المنجز:' : 'Completed:');
    done.forEach(entry => { const where = whereOf(entry, lang); lines.push(`- ${procedureDisplayLabel(entry.item, lang)}${where ? ` — ${where}` : ''}${entry.date ? ` — ${ar ? `\u2066${entry.date}\u2069` : entry.date}` : ''}`); });
  }
  const remainingPhases = model.phases.filter(phase => phase.remaining.length);
  if (remainingPhases.length) {
    lines.push(ar ? 'المتبقي (حسب المراحل):' : 'Remaining (by phase):');
    remainingPhases.forEach(phase => lines.push(`- ${treatmentPhaseLabel(phase.id, lang)}: ${groupRemaining(phase.remaining, lang).join(ar ? '؛ ' : '; ')}.`));
  } else lines.push(ar ? 'اكتملت جميع إجراءات الخطة.' : 'All planned procedures have been completed.');
  return lines;
}

// ===== الملخص (حلقة + شريط + «أُنجز X من Y» + المتبقي) والقوائم حسب المرحلة =====
const RING_C = 2 * Math.PI * 26;
export function progressSummaryHtml(model, lang = 'ar') {
  const L = (a, e) => lang === 'en' ? e : a;
  if (!model || !model.total) return `<p class="pp-empty">${esc(L('لا بنود في هذه الخطة بعد.', 'No items in this plan yet.'))}</p>`;
  const complete = model.done === model.total;
  return `<div class="pp-summary${complete ? ' is-complete' : ''}" role="group" aria-label="${esc(L(`أُنجز ${model.done} من ${model.total}`, `${model.done} of ${model.total} done`))}">
<svg class="pp-ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" class="pp-ring-track"/><circle cx="32" cy="32" r="26" class="pp-ring-value" stroke-dasharray="${(RING_C * model.pct / 100).toFixed(1)} ${RING_C.toFixed(1)}" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle">${model.pct}%</text></svg>
<div class="pp-summary-text"><strong>${esc(L(`أُنجز ${model.done} من ${model.total}`, `${model.done} of ${model.total} done`))}</strong><span>${esc(complete ? L('اكتملت الخطة ✓', 'Plan complete ✓') : L(`المتبقي ${model.remaining}`, `${model.remaining} remaining`))}</span>
<div class="pp-bar" aria-hidden="true"><i style="width:${model.pct}%"></i></div></div></div>`;
}
export function progressListsHtml(model, lang = 'ar') {
  const L = (a, e) => lang === 'en' ? e : a;
  if (!model || !model.total) return '';
  const row = (entry, done) => { const where = whereOf(entry, lang); return `<li class="${done ? 'is-done' : 'is-remaining'}" data-pp-tooth="${esc(FDI.test(entry.tooth) ? entry.tooth : '')}"><span class="pp-mark" aria-hidden="true">${done ? '✓' : '●'}</span><span class="pp-what"><bdi>${esc(procedureDisplayLabel(entry.item, lang))}</bdi>${where ? ` <small><bdi>${esc(where)}</bdi></small>` : ''}</span>${done ? `<span class="pp-date"><bdi>${esc(entry.date)}</bdi></span>` : `<span class="pp-left">${esc(L('متبقٍ', 'Remaining'))}</span>`}</li>`; };
  const phases = model.phases.map(phase => `<section class="pp-phase phase-${esc(phase.id)}"><h4><span>${esc(treatmentPhaseLabel(phase.id, lang))}</span><small>${esc(L(`${phase.done.length} من ${phase.done.length + phase.remaining.length}`, `${phase.done.length} of ${phase.done.length + phase.remaining.length}`))}</small></h4><ul>${[...phase.done.map(entry => row(entry, true)), ...phase.remaining.map(entry => row(entry, false))].join('')}</ul></section>`).join('');
  const optional = model.optional.length ? `<section class="pp-phase pp-optional"><h4><span>${esc(L('محتمل — يؤكده التنسيق', 'Possible — confirmed by coordination'))}</span><small>${model.optional.length}</small></h4><ul>${model.optional.map(entry => `<li class="is-possible"><span class="pp-mark" aria-hidden="true">◌</span><span class="pp-what"><bdi>${esc(procedureDisplayLabel(entry.item, lang))}</bdi>${entry.tooth ? ` <small><bdi>${esc(toothLabel(entry.tooth, lang))}</bdi></small>` : ''}</span></li>`).join('')}</ul></section>` : '';
  return `<div class="pp-lists">${phases}${optional}</div>`;
}
export function legendHtml(lang = 'ar') {
  const L = (a, e) => lang === 'en' ? e : a;
  return `<ul class="pp-legend" aria-label="${esc(L('مفتاح الألوان', 'Colour key'))}"><li><i class="k-done">✓</i>${esc(L('منجز', 'Done'))} <small lang="${lang === 'en' ? 'ar' : 'en'}">${esc(L('Done', 'منجز'))}</small></li><li><i class="k-partial"></i>${esc(L('أُنجز بعضه', 'Partly done'))} <small lang="${lang === 'en' ? 'ar' : 'en'}">${esc(L('Partly done', 'أُنجز بعضه'))}</small></li><li><i class="k-remaining"></i>${esc(L('متبقٍ', 'Remaining'))} <small lang="${lang === 'en' ? 'ar' : 'en'}">${esc(L('Remaining', 'متبقٍ'))}</small></li><li><i class="k-possible"></i>${esc(L('محتمل', 'Possible'))} <small lang="${lang === 'en' ? 'ar' : 'en'}">${esc(L('Possible', 'محتمل'))}</small></li><li><i class="k-none"></i>${esc(L('خارج الخطة', 'Not in plan'))} <small lang="${lang === 'en' ? 'ar' : 'en'}">${esc(L('Not in plan', 'خارج الخطة'))}</small></li></ul>`;
}

// ===== الرسم: قالب «progress» + منطق المسودة في وضع «مكتمل» (للعرض فقط) =====
// خطوط المنطق: بند لكل إجراء/سن، والمنجز st='done'. بنود الفك الكامل لا تُرسم على سن (تظهر في القوائم).
export function chartLines(model) {
  const lines = [], st = {}; let id = 1;
  (model?.entries || []).forEach(entry => {
    if (!FDI.test(entry.tooth)) return;
    const line = { id: id++, proc: DRAFT_NAMES[entry.code] || procedureDisplayLabel(entry.item, 'ar') || entry.code, code: entry.code, teeth: [Number(entry.tooth)], ph: PHASE_NO[entry.phase] || 1 };
    if (entry.code === 'implant-surgery') line.ref = 'imp'; if (entry.code === 'extraction') line.ref = 'ext';
    lines.push(line); if (entry.done) st[`${line.id}:${entry.tooth}`] = 'done';
  });
  (model?.optional || []).forEach(entry => { if (FDI.test(entry.tooth)) lines.push({ id: id++, proc: DRAFT_NAMES[entry.code] || procedureDisplayLabel(entry.item, 'ar') || entry.code, code: entry.code, teeth: [Number(entry.tooth)], ph: PHASE_NO[entry.phase] || 2, opt: true }); });
  return { lines, st };
}
const TOOTH_LOOK = {
  done: { cls: 'alldone pp-done', ref: '✓', refBg: '#1f9d63' },
  partial: { cls: 'pp-partial', refBg: '#9a5b00' },
  remaining: { cls: 'pp-remaining', ref: '', refBg: 'transparent' },
  possible: { cls: 'pp-possible', ref: '?', refBg: '#9a5b00' }
};
export function decorateTeeth(list, model) {
  return (list || []).map(tooth => {
    const node = model?.teeth?.[String(tooth.n)], state = node ? node.state : 'none', look = TOOTH_LOOK[state];
    const cls = String(tooth.cls || '').split(' ').filter(name => name && name !== 'due' && name !== 'today').join(' ');
    if (!look) return { ...tooth, cls: `${cls} pp-none`, state };
    const ref = state === 'partial' ? `${node.done}/${node.total}` : tooth.ref && state !== 'done' ? tooth.ref : look.ref;
    return { ...tooth, cls: `${cls} ${look.cls}`, ref, refBg: tooth.ref && state !== 'done' && state !== 'partial' ? tooth.refBg : look.refBg, state };
  });
}
// بطاقة السن: إجراءاته وحالتها وتاريخ الإنجاز (بدل أزرار «اليوم» في «مكتمل»)
export function toothCard(model, n, lang = 'ar') {
  const L = (a, e) => lang === 'en' ? e : a, node = model?.teeth?.[String(n)];
  if (!node) return { text: L(`السن ${n} · خارج الخطة`, `Tooth ${n} · not in the plan`), chips: [], tone: '#9fb3a9', fg: '#40544a' };
  const chips = [
    ...node.entries.map(entry => entry.done ? { label: `✓ ${procedureDisplayLabel(entry.item, lang)}${entry.date ? ` · ${entry.date}` : ''}`, bg: '#176344', fg: '#ffffff', bd: '#176344' } : { label: `● ${procedureDisplayLabel(entry.item, lang)} · ${L('متبقٍ', 'remaining')}`, bg: '#fff4df', fg: '#7a4b06', bd: '#d98a00' }),
    ...node.optional.map(entry => ({ label: `◌ ${procedureDisplayLabel(entry.item, lang)} · ${L('محتمل', 'possible')}`, bg: '#fff8ea', fg: '#7a4b06', bd: '#d98a00' }))
  ];
  const head = node.total ? L(`السن ${n} · أُنجز ${node.done} من ${node.total}`, `Tooth ${n} · ${node.done} of ${node.total} done`) : L(`السن ${n} · محتمل`, `Tooth ${n} · possible`);
  return { text: head, chips, tone: node.state === 'done' ? '#1f9d63' : '#d98a00', fg: node.state === 'done' ? '#125c3b' : '#7a4b06' };
}

// تحميل الرسم نفسه عند الحاجة (صفحة المراجعة لا تحمّل ملفات الواجهة v2 مسبقًا) — ملفات محلية فقط (CSP 'self')
const loaded = new Map();
function loadScript(src) {
  if (loaded.has(src)) return loaded.get(src);
  const promise = new Promise((resolve, reject) => { const node = document.createElement('script'); node.src = src; node.onload = () => resolve(); node.onerror = () => { loaded.delete(src); reject(new Error(`load ${src}`)); }; document.head.append(node); });
  loaded.set(src, promise); return promise;
}
export async function ensureChartDeps() {
  if (!window.BestCareEngine) await loadScript('./ui-v2-engine.js?v=20261212-progress');
  if (!window.BestCareTemplates) await loadScript('./ui-v2-templates.js?v=20261212-progress');
  if (!window.BestCareQuickPlan) await loadScript('./ui-v2-quickplan-logic.js?v=20261212-progress');
  const TPL = window.BestCareTemplates;
  if (!TPL?.progress || !window.BestCareEngine || !window.BestCareQuickPlan) throw new Error('chart unavailable');
  // أنماط الرسم نفسها (TPL.css) مقيدة بالمكوّن — مرة واحدة في الصفحة
  if (!document.getElementById('ppChartCss')) { const style = document.createElement('style'); style.id = 'ppChartCss'; style.textContent = TPL.css.split('\n').map(rule => rule.startsWith('@') ? rule : rule.split(',').map(sel => `.pp-chart ${sel.trim()}`).join(',')).join('\n'); document.head.append(style); }
  return { ENGINE: window.BestCareEngine, TPL, Logic: window.BestCareQuickPlan };
}
export function ensureStyles() {
  if (document.getElementById('ppStyles')) return;
  const link = document.createElement('link'); link.id = 'ppStyles'; link.rel = 'stylesheet'; link.href = `./plan-progress-view.css?v=${PROGRESS_ASSET_VERSION}`; document.head.append(link);
}

/* يركّب الرسم في container ويعيد { update(model, lang) }. الضغط على سن يُظهر بطاقته؛ لا يغيّر أي بيانات. */
export async function mountChart(container, model, lang = 'ar') {
  const { ENGINE, TPL, Logic } = await ensureChartDeps();
  const logic = new Logic();
  let current = model, language = lang;
  const reset = () => { const { lines, st } = chartLines(current); logic.state = { lang: language, mode: 'done', lines, sel: [], st, sent: false }; };
  reset();
  const values = () => {
    const vals = logic.renderVals(), L = (a, e) => language === 'en' ? e : a, sel = (logic.state.sel || [])[0];
    const pop = up => { if (!sel || (sel < 30) !== up) return []; const base = (up ? vals.upPop : vals.loPop)[0]; if (!base) return []; const card = toothCard(current, sel, language); return [{ ...base, text: card.text, chips: card.chips, tone: card.tone, fg: card.fg }]; };
    return { ...vals, dir: language === 'en' ? 'ltr' : 'rtl', popDir: language === 'en' ? 'ltr' : 'rtl', closeAria: L('إغلاق', 'Close'),
      upper: decorateTeeth(vals.upper, current), lower: decorateTeeth(vals.lower, current), upPop: pop(true), loPop: pop(false), upBadges: [], loBadges: [], upBand: 'transparent', loBand: 'transparent',
      tUpper: L('الفك العلوي', 'Upper jaw'), tLower: L('الفك السفلي', 'Lower jaw'), selText: L('اضغط السن لعرض إجراءاته', 'Tap a tooth to see its procedures') };
  };
  const view = ENGINE.mount(container, TPL.progress, values);
  logic.onChange = () => view.update();
  return { update(nextModel = current, nextLang = language) { current = nextModel; language = nextLang; reset(); view.update(); } };
}

/* ===== لوحة «تقدم الخطة العلاجية» في شاشة الطبيب =====
   context: { name, file, plan|null, appointments[], error } من الجسر (طلب واحد لكل مصدر عند الفتح فقط، بلا استطلاع).
   actions: { review(plan), record(), addPlan(), close() } */
let panel = null;
export async function openProgressPanel({ load, lang = 'ar', actions = {}, onProgress } = {}) {
  ensureStyles();
  const L = (a, e) => lang === 'en' ? e : a;
  panel?.remove();
  const dialog = document.createElement('dialog'); dialog.className = 'pp-dialog'; dialog.setAttribute('dir', lang === 'en' ? 'ltr' : 'rtl'); dialog.setAttribute('lang', lang); dialog.setAttribute('aria-labelledby', 'ppTitle');
  dialog.innerHTML = `<div class="pp-sheet"><header class="pp-head"><div><p class="pp-eyebrow">${esc(L('الخطة العلاجية', 'Treatment plan'))}</p><h2 id="ppTitle">${esc(L('تقدم الخطة العلاجية', 'Treatment plan progress'))}</h2><p class="pp-who" data-pp-who></p></div><button type="button" class="pp-close" data-pp-close aria-label="${esc(L('إغلاق', 'Close'))}">✕</button></header><div class="pp-body" data-pp-body><p class="pp-loading" role="status">${esc(L('جارٍ تحميل الخطة وما أُنجز منها…', 'Loading the plan and completed work…'))}</p></div><footer class="pp-actions" data-pp-actions></footer></div>`;
  document.body.append(dialog); panel = dialog;
  const close = () => { dialog.close(); dialog.remove(); if (panel === dialog) panel = null; actions.close?.(); };
  dialog.addEventListener('click', event => { if (event.target === dialog || event.target.closest('[data-pp-close]')) close(); });
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  if (typeof dialog.showModal === 'function') dialog.showModal(); else dialog.setAttribute('open', '');
  const body = dialog.querySelector('[data-pp-body]'), foot = dialog.querySelector('[data-pp-actions]');
  let context;
  try { context = await load(); } catch { context = { error: true }; }
  if (!dialog.isConnected) return null;
  dialog.querySelector('[data-pp-who]').innerHTML = context?.name ? `<bdi>${esc(context.name)}</bdi>${context.file ? ` · ${esc(L('ملف', 'File'))} <bdi>${esc(context.file)}</bdi>` : ''}` : '';
  const button = (key, label, primary = false) => `<button type="button" class="pp-btn${primary ? ' primary' : ''}" data-pp-act="${key}">${esc(label)}</button>`;
  foot.addEventListener('click', event => { const key = event.target.closest('[data-pp-act]')?.dataset.ppAct; if (!key) return; const act = actions[key]; close(); act?.(context?.plan || null); });
  if (context?.noFile) {
    body.innerHTML = `<p class="pp-note">${esc(L('يلزم رقم ملف المريض لعرض تقدم الخطة (لا ربط بالاسم أو الجوال).', 'A patient file number is required to show plan progress (no matching by name or phone).'))}</p>`;
    foot.innerHTML = button('addPlan', L('＋ إضافة خطة سريعة', '＋ Add quick plan'), true); return null;
  }
  if (context?.error && !context?.plan) {
    body.innerHTML = `<p class="pp-note pp-error" role="alert">${esc(L('تعذّر تحميل الخطة. أعد المحاولة بعد لحظات.', 'Could not load the plan. Try again shortly.'))}</p>`;
    foot.innerHTML = button('addPlan', L('＋ إضافة خطة سريعة', '＋ Add quick plan')); return null;
  }
  if (!context?.plan) {
    body.innerHTML = `<div class="pp-none-state"><p>${esc(L('لا توجد خطة علاجية سريعة لهذا المريض بعد.', 'This patient has no quick treatment plan yet.'))}</p></div>`;
    foot.innerHTML = button('addPlan', L('＋ إضافة خطة سريعة', '＋ Add quick plan'), true); onProgress?.(null); return null;
  }
  const costed = context.costed === true;
  const model = costed ? buildCostedProgress(context.plan, context.appointments, context.sinceDate)
    : progressModel(context.plan.items || [], quickPlanProgress(context.plan.items || [], visitsFromAppointments(context.appointments), { sinceDate: riyadhDay(context.plan.createdAt) }), context.plan.optionalItems);
  if (costed && !model.total) {
    body.innerHTML = `<div class="pp-none-state"><p>${esc(L('الخطة المسعّرة المعتمدة لا تحتوي إجراءات قابلة للمتابعة.', 'The approved costed plan has no procedures to track.'))}</p></div>`;
    foot.innerHTML = `${actions.costed ? button('costed', L('فتح الخطة المسعّرة', 'Open the costed plan')) : ''}${button('addPlan', L('＋ إضافة خطة سريعة', '＋ Add quick plan'), true)}`; onProgress?.(null); return null;
  }
  onProgress?.({ done: model.done, total: model.total });
  const untoothed = costed ? model.entries.filter(entry => !entry.tooth).length : 0;
  const bd = value => `<bdi dir="ltr">${esc(value)}</bdi>`;
  const sourceNote = costed ? `<p class="pp-note pp-source" role="note">${esc(L('المصدر: الخطة المسعّرة المعتمدة', 'Source: approved costed plan'))}${context.planNo ? ` ${esc(L('رقم', 'no.'))} ${bd(context.planNo)}` : ''}. ${esc(L('المنجز محسوب من أوامر الدفع المسجلة منذ', 'Completed work is derived from payment orders recorded since'))} ${context.sinceDate ? bd(context.sinceDate) : esc(L('إنشاء الخطة', 'the plan was created'))}.${untoothed ? ` ${esc(L(`بنود بلا رقم سن: ${untoothed} — تُطابَق بالإجراء والعدد.`, `${untoothed} item(s) without a tooth number are matched by procedure and count.`))}` : ''}</p>` : '';
  body.innerHTML = `${sourceNote}${context.historyError ? `<p class="pp-note pp-error" role="alert">${esc(L('تعذّر تحميل الزيارات السابقة — قد يكون المنجز ناقصًا.', 'Previous visits could not be loaded — completed work may be incomplete.'))}</p>` : ''}${progressSummaryHtml(model, lang)}${costed ? '' : planLinkHtml(context.costedChecked ? buildPlanLink(context.plan, context.costedPlan || null, context.appointments) : null, lang)}<div class="pp-chart-host" data-pp-chart></div>${legendHtml(lang)}${progressListsHtml(model, lang)}`;
  foot.innerHTML = `${costed ? (actions.costed ? button('costed', L('فتح الخطة المسعّرة', 'Open the costed plan')) : '') : button('review', L('فتح المراجعة الكاملة', 'Open full review'))}${actions.record ? button('record', L('تسجيل منجز (مكتمل)', 'Record completed work'), true) : ''}`;
  if (costed && !Object.keys(model.teeth).length) { body.querySelector('[data-pp-chart]').hidden = true; body.querySelector('.pp-legend')?.setAttribute('hidden', ''); return model; }
  try { await mountChart(body.querySelector('[data-pp-chart]'), model, lang); } catch { body.querySelector('[data-pp-chart]').hidden = true; }
  return model;
}
