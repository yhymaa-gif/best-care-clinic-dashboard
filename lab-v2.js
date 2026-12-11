// «المعمل ضمن مسار التنسيق» بقالب المسودة المعتمد. يقرأ الحالات المحمّلة في lab.js عبر BestCareLabBridge،
// وتغيير المرحلة يمر بمسار التحديث الحالي نفسه. لا يتصل بالخادم مباشرة.
(() => {
  'use strict';
  const ENGINE = window.BestCareEngine, TPL = window.BestCareTemplates, BRIDGE = window.BestCareLabBridge, root = document.getElementById('labV2');
  if (!ENGINE || !TPL || !BRIDGE || !root) return;
  document.body.classList.add('lab-v2');
  const style = document.createElement('style');
  style.textContent = TPL.css.split('\n').map(rule => rule.startsWith('@') ? rule : rule.split(',').map(sel => `.v2-root ${sel.trim()}`).join(',')).join('\n') + `
body.lab-v2{background:#ffffff!important}
body.lab-v2 .v2-root{display:block;font-family:"Best Care Arabic","IBM Plex Sans Arabic",Tahoma,sans-serif}
body.lab-v2 .v2-root button{font-family:inherit;cursor:pointer}
body.lab-v2 .shell>.hero,body.lab-v2 .shell>.stats,body.lab-v2 .shell>.controls,body.lab-v2 .shell>.list-head,body.lab-v2 .shell>.lab-table-card,body.lab-v2 .shell .status-key,body.lab-v2 .shell .pace-legend,body.lab-v2 .shell>.topbar .brand{display:none!important}
body.lab-v2 .shell{max-width:1040px;margin:0 auto;padding:0 20px 20px}
body.lab-v2 .shell>.topbar{justify-content:flex-start;background:none;border:0;box-shadow:none;padding:0}
@media(max-width:860px){.v2-root .v2g-five{grid-template-columns:repeat(2,minmax(0,1fr))!important}.v2-root .v2g-lab{grid-template-columns:minmax(0,1fr)!important}.v2-root .v2g-four{grid-template-columns:repeat(2,minmax(0,1fr))!important}}
@media(max-width:520px){.v2-root>div{padding:12px!important}.v2-root .v2g-four{grid-template-columns:minmax(0,1fr)!important}}`;
  document.head.append(style);
  // مراحل المسودة السبع ← حالات النظام الحالية
  const STAGE_OF = { pending_send: 0, sent_coordination: 0, sent: 1, in_production: 2, returned_lab: 2, ready_at_lab: 3, received_clinic: 4, delivered_coordination: 4, delivered_patient: 5, needs_adjustment: 6 };
  const NEXT = ['sent', 'in_production', 'ready_at_lab', 'received_clinic', 'delivered_patient', '', 'returned_lab'];
  const TONE = ['#7d8f86', '#2e7dd1', '#6b4fb3', '#d98a00', '#1f9d63', '#176344', '#b3261e'];
  const ui = { tab: 'me', previous: new Map() };
  const DAY = 86400000, pad = v => String(v).padStart(2, '0');
  let view = null;
  function values() {
    const snap = BRIDGE.snapshot(), en = snap.lang === 'en', T = (ar, e) => en ? e : ar, now = new Date(), todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const STAGE = [T('لم تُرسل بعد', 'Not sent yet'), T('أُرسلت للمعمل', 'Sent to lab'), T('قيد التصنيع', 'In production'), T('جاهزة لدى المعمل', 'Ready at lab'), T('في العيادة', 'At the clinic'), T('رُكّبت', 'Fitted'), T('تحتاج تعديل', 'Needs adjustment')];
    const BTN = [T('إرسال للمعمل', 'Send to lab'), T('تأكيد بدء التصنيع', 'Confirm production started'), T('المعمل أبلغ أنها جاهزة', 'Lab reports it is ready'), T('استلمتها العيادة', 'Received by the clinic'), T('تأكيد التركيب للمريض', 'Confirm fitting'), '', T('إعادتها للمعمل', 'Return to lab')];
    const cases = snap.cases.filter(item => item.status in STAGE_OF).map(item => ({ ...item, st: STAGE_OF[item.status] }));
    const dayOf = ms => Math.round((new Date(new Date(ms).getFullYear(), new Date(ms).getMonth(), new Date(ms).getDate()).getTime() - todayStart) / DAY);
    const dm = ms => { const d = new Date(ms); return `${d.getDate()}/${d.getMonth() + 1}`; };
    const mine = c => c.st === 0 || c.st === 3 || c.st === 6, atLab = c => c.st === 1 || c.st === 2, here = c => c.st === 4, done = c => c.st === 5;
    const risk = c => c.expectedAt && c.st !== 4 && c.st !== 5 && dayOf(c.expectedAt) <= 2;
    const TABS = [['me', T('تحتاج إجراء منك', 'Needs your action'), '#b26a00', mine], ['lab', T('عند المعمل', 'At the lab'), '#6b4fb3', atLab], ['here', T('في العيادة — للتركيب', 'At clinic — to fit'), '#1f9d63', here], ['done', T('رُكّبت', 'Fitted'), '#176344', done], ['all', T('الكل', 'All'), '#173d30', () => true]];
    const pass = TABS.find(t => t[0] === ui.tab)[3];
    const due = c => {
      if (c.st === 5) return [T('سُلّمت للمريض', 'Delivered to the patient'), '#125c3b'];
      if (!c.expectedAt) return [T('لا موعد متوقع مسجّل لهذه الحالة', 'No expected date recorded for this case'), '#7a4b06'];
      const d = dayOf(c.expectedAt), when = d === 0 ? T('اليوم', 'today') : d === 1 ? T('غدًا', 'tomorrow') : d > 0 ? T(`بعد ${d} أيام`, `in ${d} days`) : T(`فات منذ ${-d} يوم`, `${-d} day(s) ago`);
      if (c.st === 4) return [`✓ ${T('جاهزة — الموعد المتوقع', 'Ready — expected')} ${when} (${dm(c.expectedAt)})`, '#125c3b'];
      return [`${d <= 2 ? '⚠ ' : ''}${T('الموعد المتوقع', 'Expected')} ${when} (${dm(c.expectedAt)})${d <= 2 ? T(' والحالة لم تصل العيادة', ' and the case has not reached the clinic') : ''}`, d <= 2 ? '#8f2418' : '#55695f'];
    };
    const list = cases.filter(pass).sort((a, b) => (a.expectedAt || Infinity) - (b.expectedAt || Infinity)).map(c => {
      const [dueText, dueFg] = due(c), bar = c.st === 6 ? 2 : c.st, prev = ui.previous.get(c.id);
      const teeth = [...new Set(c.items.flatMap(entry => entry.teeth))], sentDays = c.sentAt ? -dayOf(c.sentAt) : 0;
      return { work: c.items.map(entry => entry.quantity > 1 ? `${entry.name} ×${entry.quantity}` : entry.name).join(T('، ', ', ')) || '—', teeth: teeth.length ? `${T('سن', 'Tooth')} ${teeth.join(T('، ', ', '))}` : T('بلا سن محدد', 'No tooth recorded'), shade: c.shade ? `${T('اللون', 'Shade')} ${c.shade}` : T('بلا لون', 'No shade'), stage: STAGE[c.st], tone: TONE[c.st],
        meta: [c.patientName, c.lab, c.sentAt ? `${T('أُرسلت', 'Sent')} ${dm(c.sentAt)} (${sentDays ? T(`منذ ${sentDays} أيام`, `${sentDays} days ago`) : T('اليوم', 'today')})` : ''].filter(Boolean).join(' · '),
        due: dueText, dueFg, bd: risk(c) || c.st === 6 ? '#e0b4ae' : '#e3ebe7', bg: c.st === 5 ? '#f4faf7' : risk(c) ? '#fff7f5' : '#ffffff',
        open: c.st !== 5, closed: c.st === 5, btn: BTN[c.st], btnCls: mine(c) ? 'tb pa' : 'tb',
        next: () => { if (!NEXT[c.st]) return; ui.previous.set(c.id, c.status); BRIDGE.setStatus(c.id, NEXT[c.st]); },
        undo: () => { if (!prev) return; ui.previous.delete(c.id); BRIDGE.setStatus(c.id, prev); }, undoVis: prev && prev !== c.status ? 'visible' : 'hidden',
        adjust: () => { ui.previous.set(c.id, c.status); BRIDGE.setStatus(c.id, 'needs_adjustment'); }, adjVis: c.st === 4 || c.st === 5 ? 'visible' : 'hidden',
        steps: STAGE.slice(0, 6).map((label, i) => ({ label, bar: i <= bar ? TONE[c.st] : '#e3ebe7' })) };
    });
    const nRisk = cases.filter(risk).length, DAYS = en ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    return { cases: list, empty: !list.length,
      tabs: TABS.map(([k, label, tone, f]) => ({ label, tone, n: cases.filter(f).length, on: ui.tab === k, bg: ui.tab === k ? tone : '#ffffff', fg: ui.tab === k ? '#ffffff' : tone, pick: () => { ui.tab = k; view.update(); } })),
      subLine: `${T('اليوم', 'Today')} ${DAYS[now.getDay()]} ${now.getDate()}/${now.getMonth() + 1} · ${T('كل حالة مربوطة بسنّها في خطة المريض', 'each case is linked to its tooth in the patient plan')}${snap.loading ? T(' · جارٍ التحميل…', ' · loading…') : ''}`,
      headText: nRisk ? `⚠ ${nRisk} ${T('حالة موعدها قريب ولم تصل العيادة', 'case(s) due soon and not at the clinic yet')}` : T('✓ لا حالات متأخرة عن موعدها', '✓ No cases behind schedule'), headBg: nRisk ? '#fdecea' : '#e8f6ee', headFg: nRisk ? '#8f2418' : '#125c3b',
      links: [
        { who: T('من الخطة', 'From the plan'), what: T('اختيار تاج أو فينير أو طقم أو قالب يفتح حالة معمل تلقائيًا بسنّها ولونها.', 'Choosing a crown, veneer, denture or tray opens a lab case with its tooth and shade.') },
        { who: T('الاستقبال', 'Reception'), what: T('عند وصول المريض يرى هل وصلت تركيبته العيادة قبل إدخاله.', 'On arrival, reception sees whether the prosthesis has reached the clinic.') },
        { who: T('الطبيب', 'Dentist'), what: T('«مكتمل» للتركيبة يغلق الحالة، ويُنبَّه إن لم تصل العيادة بعد.', '“Complete” for the prosthesis closes the case, with a warning if it has not arrived.') },
        { who: T('خطة المريض', 'Patient plan'), what: T('بجانب كل تركيبة مرحلتها في المعمل وتاريخها.', 'Each prosthesis shows its lab stage and date.') }
      ] };
  }
  view = ENGINE.mount(root, TPL.lab, values);
  window.addEventListener('bestcare:lab-render', () => view.update());
  new MutationObserver(() => view.update()).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
